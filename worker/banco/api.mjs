// API HTTP do Worker do banco (pacote P3; ACE-R01, ACE-R02, ACE-R09;
// AUTENTICACAO_E_PERMISSOES.md, seções 2 e 3; INTEGRACOES_GOOGLE.md, seção 2).
// Só este arquivo emite as identidades de sessão, de entrada e do adaptador,
// e só depois de conferir de onde elas vêm (teste de arquitetura):
//   POST   /api/sessao                      login: token do Google no corpo;
//   DELETE /api/sessao                      saída;
//   POST   /api/operacoes/<CODIGO>          operação de PERFIL ou CONTA_INSTITUCIONAL;
//   POST   /api/navegacao                   eventos de página (DP-10);
//   POST   /api/adaptador/marcas/conferir  limpeza de marcas confirmadas (leitura);
//   POST   /api/adaptador/reservar          reserva de tarefas (I-4);
//   POST   /api/adaptador/concluir          conclusão de uma tentativa;
//   POST   /api/adaptador/bilhetes/usar     bilhete do envio direto (DP-08 c);
//   POST   /api/adaptador/bilhetes/concluir conclusão do envio direto.
// A checagem prévia da API só forma a resposta; quem decide é a guarda do
// batch. Nenhum token, cookie, termo de busca ou corpo vai para o log.
import { criarServico } from './servico.mjs';
import { criarVerificador, lista, politicaDeEntrada, rotaDeEntrada } from './google.mjs';
import { identidadeDaSessao, identidadeDeEntrada, identidadeDoAdaptador } from './identidade.mjs';
import { conferirRequisicao, prazos, novoToken, resumoDoToken, tokenDoCookie, cookieDaSessao, cookieApagado } from './sessao.mjs';
import { sessaoPeloToken, contaDoSujeito, tocarSessao, registrarEntradaRecusada, contaDaPropriaSessao } from './modulos/ace.mjs';
import { limparEventoDeNavegacao, instrucoesDeNavegacao } from './modulos/aud.mjs';
import { candidatas, reservadas, conferirMarcas, LIMITE_RESERVA } from './modulos/int.mjs';
import { resumoDoBilhete, bilhetePeloResumo } from './modulos/doc.mjs';
import { lote, primeira } from './d1.mjs';
import {leituraPeloToken} from './modulos/doc/doc-leitura.mjs';
import {chamados1bLigada} from './modulos/ate/alcance.mjs';

const LIMITE_CORPO = 64 * 1024;
const LIMITE_NAVEGACAO = 50;
const STATUS = { SUCESSO: 200, REPETICAO: 200, NEGADO: 403, CONFLITO: 409, RECUSADO: 422, FALHA: 400 };
const CLIENTE = /^[A-Z][A-Z0-9_]{2,59}$/;
// Prefixo do módulo com 2 a 4 letras (EC, PES, TRT, BUSP...).
const CODIGO = /^[A-Z]{2,4}\.[A-Z0-9_]+\.[A-Z0-9_]+$/;

let verificadorPadrao = null;

export function criarApi({ env, db = env.BANCO, extras = [], verificador, agora = () => new Date().toISOString(), novoUuid = () => crypto.randomUUID() }) {
  const servico = criarServico({ env, db, extras, agora, novoUuid });
  const google = verificador ?? (verificadorPadrao ??= criarVerificador());
  const prazo = prazos(env);

  const json = (corpo, status = 200, cabecalhos = {}) => new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...cabecalhos } });
  const erro = (status, motivo, cabecalhos) => json({ erro: motivo }, status, cabecalhos);
  const cors = (origem) => (origem ? { 'access-control-allow-origin': origem, 'access-control-allow-credentials': 'true', vary: 'Origin' } : {});
  const resposta = (r, extra = {}, cabecalhos = {}) => json({ resposta: r.resposta, motivo: r.motivo ?? null, instante: r.instante ?? null, ...(r.resultado !== undefined ? { resultado: r.resultado } : {}), ...(r.registrado ? { registrado: r.registrado } : {}), ...(r.devolvido ? { devolvido: r.devolvido } : {}), ...extra }, STATUS[r.resposta] ?? 500, cabecalhos);

  async function corpo(request,limite=LIMITE_CORPO) {
    const texto = await request.text();
    if (texto.length > limite) return { erro: 'CORPO_GRANDE_DEMAIS' };
    if (!texto) return { valor: {} };
    try { const v = JSON.parse(texto); return v && typeof v === 'object' && !Array.isArray(v) ? { valor: v } : { erro: 'CORPO_INVALIDO' }; } catch { return { erro: 'CORPO_INVALIDO' }; }
  }

  // Sessão do cookie. Só falta de sessão para o token responde aqui; sessão
  // encerrada, expirada ou de conta bloqueada segue para o serviço, que a
  // recusa e registra a recusa (checagem prévia e guarda do batch).
  async function resolverSessao(request, portal) {
    const token = tokenDoCookie(request.headers.get('cookie'));
    if (!token) return { erro: [401, 'SESSAO_AUSENTE'] };
    const s = await sessaoPeloToken(db, await resumoDoToken(token));
    if (!s) return { erro: [401, 'SESSAO_AUSENTE'] };
    if (s.portal !== null && s.portal !== portal) return { erro: [403, 'PORTAL_DIVERGENTE'] };
    const agoraW = agora();
    const aberta = s.encerrada_em === null && agoraW < s.expira_em && s.bloqueada_em === null;
    if (aberta) await tocarSessao(db, s.sessao, agoraW, prazo.ultimoUso);
    return { sessao: s, aberta, identidade: identidadeDaSessao({ conta: s.conta, sessao: s.sessao, portal: s.portal }) };
  }

  // O público do login dos portais (cliente "Aplicativo da Web") e o do
  // adaptador (cliente OAuth do projeto do Apps Script) são clientes
  // diferentes; o mesmo valor nas duas listas é erro de configuração e as
  // duas entradas falham fechadas (P3-NB-03).
  const publicosMisturados = [...lista(env.ADAPTADOR_AUDIENCIAS)].some((a) => lista(env.GOOGLE_CLIENTES).has(a));

  // Política de entrada (mandato 12): a conferência do token e a decisão de
  // quem entra são separadas; configuração ambígua recusa todo login.
  const politica = politicaDeEntrada(env);

  async function login(request, origem, portal) {
    const c = await corpo(request);
    if (c.erro) return erro(400, c.erro, cors(origem));
    if (publicosMisturados || !politica.ok) return erro(500, 'CONFIGURACAO_INVALIDA', cors(origem));
    const v = await google.verificar(c.valor.credencial, { audiencias: lista(env.GOOGLE_CLIENTES) });
    // Só a recusa de um token assinado pelo Google é registrada; o forjado
    // não vira linha no banco.
    if (!v.ok) {
      if (v.assinada) await registrarEntradaRecusada(db, { portal, motivo: v.motivo, dominio: v.dominio });
      return erro(401, v.motivo, cors(origem));
    }
    const rota = rotaDeEntrada(v, politica);
    if (!rota.ok) {
      await registrarEntradaRecusada(db, { portal, motivo: rota.motivo, dominio: rota.dominio });
      return erro(401, rota.motivo, cors(origem));
    }
    const existente = await contaDoSujeito(db, v.sujeito);
    const identidade = identidadeDeEntrada({ sujeito: v.sujeito, email: v.email, dominio: v.dominio, rota: rota.rota, portal, conta: existente?.id ?? null });
    const token = novoToken();
    const r = await servico.alterar('ACE.SESSAO.INICIAR', { identidade, execucao_id: novoUuid(), dados: { portal, sessao: novoUuid(), conta: novoUuid(), token_hash: await resumoDoToken(token), minutos: prazo[portal] } });
    // Gmail sem admissão e sem conta: a recusa não tem conta que a cite em
    // aud_eventos; fica em ace_entradas_recusadas, como a de domínio, sem
    // domínio (a 0041 só aceita aqueles cinco motivos). A resposta diz o motivo.
    if (r.resposta === 'NEGADO' && r.motivo === 'CONTA_NAO_ADMITIDA' && !existente) await registrarEntradaRecusada(db, { portal, motivo: 'DOMINIO_NAO_PERMITIDO', dominio: null });
    if (r.resposta !== 'SUCESSO') return resposta(r, {}, cors(origem));
    const s = r.resultado;
    return json({ resposta: 'SUCESSO', portal: s.portal, expira_em: s.expira_em, vinculacao: s.vinculacao, vinculada: s.pessoa_id !== null || s.unidade_id !== null }, 200, { ...cors(origem), 'set-cookie': cookieDaSessao(token, s.expira_em, r.instante) });
  }

  async function consultarConta(request,origem,portal){
    const c=await corpo(request);if(c.erro)return erro(400,c.erro,cors(origem));
    if(Object.keys(c.valor).length)return erro(400,'CAMPO_INVALIDO',cors(origem));
    const s=await resolverSessao(request,portal);
    if(s.erro)return erro(s.erro[0],s.erro[1],cors(origem));
    if(!s.aberta)return erro(401,'SESSAO_INVALIDA',cors(origem));
    const conta=await contaDaPropriaSessao(db,s.sessao.sessao,s.sessao.conta,portal,agora(),env.PORTAL_REAL==='1',chamados1bLigada(env));
    return conta?json({resposta:'SUCESSO',conta},200,cors(origem)):erro(401,'SESSAO_INVALIDA',cors(origem));
  }

  async function sair(request, origem, portal) {
    const s = await resolverSessao(request, portal);
    if (s.erro) return erro(s.erro[0], s.erro[1], { ...cors(origem), 'set-cookie': cookieApagado() });
    const todas = new URL(request.url).searchParams.get('todas') === '1';
    const r = await servico.alterar('ACE.SESSAO.ENCERRAR', { identidade: s.identidade, execucao_id: novoUuid(), dados: { sessao: s.sessao.sessao, ...(todas ? { todas: true } : {}) } });
    return resposta(r, {}, { ...cors(origem), 'set-cookie': cookieApagado() });
  }

  async function operacao(request, origem, portal, codigo) {
    const def = servico.catalogo.get(codigo);
    if (!def || !(def.exige === 'PERFIL' || def.exige === 'CONTA_INSTITUCIONAL')) return erro(404, 'OPERACAO_DESCONHECIDA', cors(origem));
    const s = await resolverSessao(request, portal);
    if (s.erro) return erro(s.erro[0], s.erro[1], cors(origem));
    const c = await corpo(request,/^EC\.(IMPORTACAO\.(PREVIA|REVISAO|APLICAR)|LISTA_UNIDADE\.(PREVIA|INCLUIR))$/.test(codigo)?16*1024*1024:codigo==='DIP.HISTORICO.ANALISAR'?256*1024:LIMITE_CORPO);
    if (c.erro) return erro(400, c.erro, cors(origem));
    const r = await servico.alterar(codigo, { identidade: s.identidade, execucao_id: c.valor.execucao_id, dados: c.valor.dados ?? {}, ver_como: c.valor.ver_como ?? null });
    return resposta(r, {}, cors(origem));
  }

  async function navegacao(request, origem, portal) {
    const s = await resolverSessao(request, portal);
    if (s.erro) return erro(s.erro[0], s.erro[1], cors(origem));
    if (!s.aberta) return erro(401, 'SESSAO_INVALIDA', cors(origem));
    const c = await corpo(request);
    if (c.erro) return erro(400, c.erro, cors(origem));
    const brutos = Array.isArray(c.valor.eventos) ? c.valor.eventos.slice(0, LIMITE_NAVEGACAO) : [];
    let descartados = Array.isArray(c.valor.eventos) ? Math.max(0, c.valor.eventos.length - LIMITE_NAVEGACAO) : 1;
    const eventos = [];
    for (const e of brutos) { const l = limparEventoDeNavegacao(e); descartados += l.descartados; if (l.evento) eventos.push(l.evento); }
    if (!eventos.length) return json({ aceitos: 0, descartados }, 202, cors(origem));
    const r = await lote(db, instrucoesDeNavegacao(eventos, { conta: s.sessao.conta, sessao: s.sessao.sessao }));
    return json({ aceitos: r.ok ? r.mudancas.reduce((a, b) => a + b, 0) : 0, descartados }, r.ok ? 202 : 500, cors(origem));
  }

  // O mesmo critério de CLIENTE_ATIVO (unidade.mjs), para as respostas que
  // saem sem batch (fila vazia, bilhete inexistente).
  const clienteAutorizado = async (cliente, conta) => !!(await primeira(db, 'SELECT 1 AS ok FROM int_clientes WHERE codigo = $cliente AND ativo = 1 AND conta_execucao IS NOT NULL AND conta_execucao = $conta', { cliente, conta })).linha;

  // Adaptador: token de identidade da conta de execução (ScriptApp
  // .getIdentityToken), público em ADAPTADOR_AUDIENCIAS, sem exigir domínio;
  // a guarda confere no banco que o e-mail é a conta registrada do cliente.
  async function adaptador(request, rota) {
    const auth = request.headers.get('authorization') ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (publicosMisturados) return erro(500, 'CONFIGURACAO_INVALIDA');
    const v = await google.verificar(token, { audiencias: lista(env.ADAPTADOR_AUDIENCIAS) });
    if (!v.ok) return erro(401, v.motivo);
    const cliente = request.headers.get('x-gradip-cliente') ?? '';
    if (!CLIENTE.test(cliente)) return erro(400, 'CLIENTE_AUSENTE');
    const identidade = identidadeDoAdaptador({ cliente, contaExecucao: v.email });
    // Até 500 pares (chave de 46 bytes, valor de até 208). Só esta rota
    // precisa de mais de 64 KiB. O portal real usa uma marca própria em AMBIENTE.
    const conferir = rota === 'marcas/conferir';
    const c = await corpo(request, conferir ? 160 * 1024 : LIMITE_CORPO);
    if (c.erro) return erro(400, c.erro);
    const b = c.valor;
    if (conferir) {
      const ambiente = env.PORTAL_REAL === '1' ? 'producao' : env.AMBIENTE === 'teste-local' ? 'homologacao' : env.AMBIENTE;
      if (cliente !== 'ADAPTADOR_WORKSPACE' || !['homologacao', 'producao'].includes(ambiente) || b.ambiente !== ambiente)
        return erro(403, 'CLIENTE_NAO_AUTORIZADO');
      const r = await conferirMarcas(db, cliente, v.email, b);
      if (r.erro) return erro(r.erro === 'CLIENTE_NAO_AUTORIZADO' ? 403 : 400, r.erro);
      return json({ resposta: 'SUCESSO', execucao_id: b.execucao_id, confirmadas: r.confirmadas });
    }
    if(rota==='documentos/ler'){
      if(Object.keys(b).some(k=>!['execucao_id','leitura'].includes(k)))return erro(400,'CAMPO_INVALIDO');
      const leitura=await leituraPeloToken(db,b.leitura);
      if(!leitura)return erro(403,'LEITURA_INDISPONIVEL');
      return resposta(await servico.alterar('DOC.LEITURA.USAR',{identidade,execucao_id:b.execucao_id,dados:{leitura_id:leitura.id}}));
    }
    // Conferência na hora do uso: o arquivo do bilhete recém-usado não está no Drive.
    if(rota==='documentos/ausente'){
      if(Object.keys(b).some(k=>!['execucao_id','leitura','codigo'].includes(k)))return erro(400,'CAMPO_INVALIDO');
      const leitura=await leituraPeloToken(db,b.leitura);
      if(!leitura)return erro(403,'LEITURA_INDISPONIVEL');
      return resposta(await servico.alterar('DOC.LEITURA.AUSENTE',{identidade,execucao_id:b.execucao_id,dados:{leitura_id:leitura.id,codigo:b.codigo}}));
    }
    if (rota === 'reservar') {
      const limite = Number.isInteger(b.limite) && b.limite >= 1 && b.limite <= LIMITE_RESERVA ? b.limite : LIMITE_RESERVA;
      const lista_ = await candidatas(db, cliente, agora(), limite);
      // SEG-005: fila vazia também confere o cliente e a conta de execução,
      // para que um token de outra conta não receba SUCESSO. A guarda do
      // batch continua sendo quem decide quando há tarefa.
      if (!lista_.length) {
        if (!(await clienteAutorizado(cliente, v.email))) return json({ resposta: 'NEGADO', motivo: 'CLIENTE_NAO_AUTORIZADO', instante: null }, 403);
        return json({ resposta: 'SUCESSO', tarefas: [] });
      }
      const reservas = lista_.map(() => novoUuid());
      const r = await servico.alterar('INT.TAREFA.RESERVAR', { identidade, execucao_id: b.execucao_id, dados: { candidatas: lista_.map((t) => ({ id: t.id, versao: t.versao })), reservas } });
      return resposta(r, r.resposta === 'SUCESSO' ? { tarefas: await reservadas(db, reservas) } : {});
    }
    if (rota === 'concluir') {
      const r = await servico.alterar('INT.TAREFA.CONCLUIR', { identidade, execucao_id: b.execucao_id, dados: { tarefa_id: b.tarefa_id, reserva_id: b.reserva_id, resultado: b.resultado, retorno: b.retorno ?? null, erro: b.erro ?? null } });
      return resposta(r);
    }
    if (rota === 'bilhetes/usar') {
      if (typeof b.bilhete !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(b.bilhete)) return erro(400, 'BILHETE_INVALIDO');
      const h = await resumoDoBilhete(b.bilhete);
      const achado = await bilhetePeloResumo(db, h);
      // SEG-002: bilhete que não existe (o Web App é aberto e qualquer um
      // pode inventar um) não vira evento na trilha nem batch: o cliente é
      // conferido e a recusa sai daqui. Bilhete existente segue para a guarda.
      if (!achado) {
        if (!(await clienteAutorizado(cliente, v.email))) return json({ resposta: 'NEGADO', motivo: 'CLIENTE_NAO_AUTORIZADO', instante: null }, 403);
        return json({ resposta: 'CONFLITO', motivo: 'BILHETE_INEXISTENTE', instante: null }, 409);
      }
      const r = await servico.alterar('DOC.BILHETE.USAR', { identidade, execucao_id: b.execucao_id, dados: { token_hash: h, bilhete_id: achado?.id ?? null, transferencia: novoUuid() } });
      return resposta(r);
    }
    if (rota === 'bilhetes/concluir') {
      const r = await servico.alterar('DOC.BILHETE.CONCLUIR', { identidade, execucao_id: b.execucao_id, dados: { documento_id: b.documento_id, transferencia_id: b.transferencia_id, sha256: b.sha256, drive_arquivo_id: b.drive_arquivo_id ?? null, ...(b.drive_pasta_id !== undefined ? { drive_pasta_id: b.drive_pasta_id } : {}), ...(b.pasta_nova !== undefined ? { pasta_nova: b.pasta_nova } : {}) } });
      return resposta(r);
    }
    return erro(404, 'ROTA_DESCONHECIDA');
  }

  async function fetch(request) {
    const url = new URL(request.url);
    const caminho = url.pathname.replace(/\/+$/, '');
    if (caminho.startsWith('/api/adaptador/')) {
      if (request.method !== 'POST') return erro(405, 'METODO_NAO_PERMITIDO');
      return adaptador(request, caminho.slice('/api/adaptador/'.length));
    }
    if (!caminho.startsWith('/api/')) return erro(404, 'ROTA_DESCONHECIDA');
    if (request.method === 'OPTIONS') {
      const origem = (request.headers.get('origin') ?? '').toLowerCase();
      const ok = conferirRequisicao(new Request(request.url, { method: 'GET', headers: { origin: origem, 'x-gradip-requisicao': '1' } }), env).ok;
      return new Response(null, { status: ok ? 204 : 403, headers: ok ? { ...cors(origem), 'access-control-allow-methods': 'POST, DELETE', 'access-control-allow-headers': 'content-type, x-gradip-requisicao', 'access-control-max-age': '600' } : {} });
    }
    const csrf = conferirRequisicao(request, env);
    if (!csrf.ok) return erro(403, csrf.motivo);
    const { portal, origem } = csrf;
    if (caminho === '/api/sessao/consultar' && request.method === 'POST') return consultarConta(request, origem, portal);
    if (caminho === '/api/sessao' && request.method === 'POST') return login(request, origem, portal);
    if (caminho === '/api/sessao' && request.method === 'DELETE') return sair(request, origem, portal);
    if (caminho === '/api/navegacao' && request.method === 'POST') return navegacao(request, origem, portal);
    const m = /^\/api\/operacoes\/([A-Z0-9_.]+)$/.exec(caminho);
    if (m && request.method === 'POST' && CODIGO.test(m[1])) return operacao(request, origem, portal, m[1]);
    return erro(404, 'ROTA_DESCONHECIDA', cors(origem));
  }
  return { fetch, servico };
}
