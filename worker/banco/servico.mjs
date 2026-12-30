// Serviço de alteração do Worker (pacotes P2 e P3 do banco). Cada chamada
// passa, nesta ordem, por: catálogo do código (a operação existe e é de um
// módulo conhecido), identidade emitida pelo próprio Worker (ACE-R01;
// identidade.mjs: sessão, entrada, adaptador, rotina ou, só no teste local,
// a injetada), identidade adequada à classe da operação, UUIDs (CL-3),
// módulo habilitado no ambiente (ADR-B009), validação da entrada, impressão
// digital do conteúdo (I-1), checagem prévia da autorização com a hora do
// Worker e, por fim, o batch único da unidade de trabalho, que decide de novo
// no estado da transação e no instante do banco (ACE-R09). As recusas antes
// do batch são gravadas num batch próprio, com a hora do Worker.
// Classes (ace_operacoes.exige): PERFIL e CONTA_INSTITUCIONAL vêm de uma
// sessão; PUBLICO é só o login (ACE.SESSAO.INICIAR, identidade de entrada);
// SISTEMA vem do adaptador (chamador: 'adaptador') ou de rotina agendada
// (chamador: 'rotina') ou da reação a um fato já confirmado (chamador:
// 'reacao', com causa revalidada). Leituras de dado restrito (le_dado_restrito = 1)
// passam pelo mesmo caminho: o evento e a leitura saem do mesmo batch.
import { lote, primeira, todas } from './d1.mjs';
import { ehUuid, primeiroUuidInvalido } from './uuid.mjs';
import { impressao } from './impressao.mjs';
import { unidadeDeTrabalho, decidir, recusaPrevia, autorizacaoPerfil, autorizacaoMestre, autorizacaoCargo, autorizacaoPeloCargo, autorizacaoConta, autorizacaoRotina, autorizacaoAdaptador, autorizacaoEntrada, autorizacaoReacao } from './unidade.mjs';
import { montarCatalogo, modulosHabilitados, reacoesDe } from './catalogo.mjs';
import { identidadeValida, identidadeDeReacao } from './identidade.mjs';
import {DONO_DA_ATRIBUICAO,guardaPortal,mestreDaConta} from './portal-politica.mjs';
import {MESTRE_ATOR} from './pessoas-regras.mjs';
import {chamados1aLigada} from './ate-regras.mjs';
import {observarAlcance} from './alcance.mjs';
import {chamados1bLigada,condicaoDoAlcance,abrirAlcance,FECHAR_ALCANCE,detalheComAlcance,detalheComCargos,cargoAbre,CARGO_ABRE,SO_MESTRE_VE_COMO} from './modulos/ate/alcance.mjs';
import {alcanceDaOperacao,semDeclaracao,leituraComAlcance,paramsDoAlcance,escritasDoAlcance,alcanceVendoComo} from './modulos/ate/aplicacao.mjs';
import {entradaNasFilas,criacaoNaFila} from './modulos/ate/movimentos.mjs';

const TESTE_LOCAL = 'teste-local';
const ESCRITAS_DE_CADASTRO = new Set(['PES.PESSOA.SALVAR','PES.EMAIL.SALVAR','PES.VINCULO.SALVAR','PES.VINCULO.ENCERRAR','PES.PESSOA.INCORPORAR','PES.FICHA.SALVAR']);
const exigirMestre = (autorizacao, codigo) => { if (ESCRITAS_DE_CADASTRO.has(codigo)) autorizacao.push(['somente_mestre','SOMENTE_MESTRE',() => MESTRE_ATOR]); return autorizacao; };
const CANAL = { sessao: 'API', 'teste-local': 'API', entrada: 'API', adaptador: 'ADAPTADOR', rotina: 'ROTINA_AGENDADA', reacao:'REACAO' };
// Quem pode chamar cada classe.
function adequada(def, identidade) {
  const o = identidade.origem;
  if (def.exige === 'PERFIL' || def.exige === 'CONTA_INSTITUCIONAL') return o === 'sessao' || o === 'teste-local';
  if (def.exige === 'PUBLICO') return o === 'entrada';
  if (def.exige === 'SISTEMA') return o === (def.chamador ?? 'rotina');
  return false;
}

export function criarServico({ env, db, extras = [], agora = () => new Date().toISOString(), novoUuid = () => crypto.randomUUID() }) {
  if (extras.length && env.AMBIENTE !== TESTE_LOCAL) throw new Error('módulos extras só no ambiente de teste local');
  const catalogo = montarCatalogo(extras);
  const habilitados = modulosHabilitados(env, extras);

  // A recusa antes do batch é gravada quando há quem a cite: uma conta (API)
  // ou o canal sem conta (adaptador, rotina). No login sem conta ainda
  // criada, a recusa volta só na resposta (o token já foi conferido).
  async function registrarRecusa(def, base, resultado, motivo, detalhe, canal) {
    if (canal === 'API' && !base.conta) return { resposta: resultado, motivo, antesDoBatch: true, registrada: false, instante: base.agora };
    const r = await lote(db, recusaPrevia({ operacao: def.codigo, resultado, motivo, entidade: def.entidade, p: base, detalhe, canal }));
    return { resposta: resultado, motivo, antesDoBatch: true, registrada: r.ok, instante: base.agora, custo: r.custo };
  }

  // Primeira fase: tudo o que o Worker confere antes do batch. Devolve o
  // plano (a unidade de trabalho montada) ou a resposta de uma recusa.
  async function preparar(codigo, { identidade, execucao_id, dados = {}, ver_como = null }, opcoes = {}) {
    const def = catalogo.get(codigo);
    if (!def) return { resposta: 'FALHA', motivo: 'OPERACAO_DESCONHECIDA' };
    if (!identidadeValida(env, identidade)) return { resposta: 'FALHA', motivo: 'IDENTIDADE_NAO_RESOLVIDA' };
    if (!adequada(def, identidade)) return { resposta: 'FALHA', motivo: 'IDENTIDADE_INADEQUADA' };
    if (opcoes.forcar && env.AMBIENTE !== TESTE_LOCAL) throw new Error('opções forçadas só no ambiente de teste local');
    const canal = CANAL[identidade.origem];
    const horaDoWorker = opcoes.forcar?.agora ?? agora();
    const outra = novoUuid();
    const base = { exec: ehUuid(execucao_id) ? execucao_id : outra, exec_pedida: ehUuid(execucao_id) ? execucao_id : null, conta: identidade.conta ?? null, sessao: identidade.sessao ?? null, agora: horaDoWorker, outra: novoUuid(), impressao: null, entidade: null };
    if (identidade.origem === 'adaptador') Object.assign(base, { cliente: identidade.cliente, conta_execucao: identidade.contaExecucao });
    if (identidade.origem === 'reacao') Object.assign(base,{causa:identidade.causa,causa_operacao:identidade.origemOperacao,causa_entidade:identidade.entidade});
    const recusar = (resultado, motivo, detalhe = {}) => registrarRecusa(def, base, resultado, motivo, detalhe, canal);
    // SEG-003: o valor recusado não vai para a trilha; só o tipo dele.
    if (!ehUuid(execucao_id)) return recusar('RECUSADO', 'UUID_INVALIDO', { campo: 'execucao_id', tipo: execucao_id === null ? 'null' : typeof execucao_id });
    const campo = primeiroUuidInvalido(dados, def.uuids ?? []);
    if (campo) return recusar('RECUSADO', 'UUID_INVALIDO', { campo });
    base.entidade = def.entidadeId ? def.entidadeId(dados) ?? null : null;
    if (!habilitados.has(def.modulo)) return recusar('NEGADO', 'MODULO_NAO_HABILITADO', { modulo: def.modulo });
    // Operação de uma etapa ainda atrás de chave (def.ligada): desligada, recusa
    // antes de validar ou de ler qualquer tabela dela.
    if (def.ligada && !def.ligada(env)) return recusar('NEGADO', 'FUNCAO_DESLIGADA');
    const invalido = def.validar ? await def.validar(dados, {db}) : null;
    // SEG-003: alguns validadores apontam a chave extra que o cliente mandou;
    // a trilha só guarda nome de campo com a forma dos nossos campos.
    if (invalido) return recusar('RECUSADO', /^[A-Z][A-Z0-9_]{2,59}$/.test(invalido.motivo ?? '') ? invalido.motivo : 'CAMPO_INVALIDO', invalido.campo ? { campo: /^[a-z][a-z0-9_.[\]]{0,79}$/.test(String(invalido.campo)) ? invalido.campo : 'CAMPO_NAO_PREVISTO' } : {});
    const conteudo = def.conteudo ? await def.conteudo(dados) : dados;
    base.impressao = await impressao(env.IMPRESSAO_CHAVE, codigo, ver_como === null ? conteudo : { ver_como, conteudo });
    const p = { ...base };
    delete p.agora; delete p.exec_pedida;
    const classe = { modulo: def.modulo, natureza: def.natureza };
    // Chamados, etapa 1B: com a chave ligada, a operação que toca pedido só
    // passa para quem o alcança, conferido na guarda, no instante do banco. O
    // que cada uma alcança vem da declaração dela; sem declaração, não passa.
    const filas = chamados1bLigada(env);
    if (filas && def.exige === 'PERFIL' && semDeclaracao(codigo)) return recusar('NEGADO', 'ALCANCE_NAO_DECLARADO');
    let alcance = filas && def.exige === 'PERFIL' ? alcanceDaOperacao(def, dados) : null;
    // "Ver como" (só do mestre, só leitura): a mesma decisão, com a pessoa
    // escolhida no lugar da conta. O que não é leitura de pedido, recusa.
    if (ver_como !== null) {
      if (!ehUuid(ver_como)) return recusar('RECUSADO', 'UUID_INVALIDO', { campo: 'ver_como' });
      if (!filas) return recusar('NEGADO', 'FUNCAO_DESLIGADA');
      alcance = alcanceVendoComo(def, alcance);
      if (!alcance) return recusar('RECUSADO', 'VER_COMO_SO_LEITURA');
      p.ver_como = ver_como;
    }
    let autorizacao; let candidatas = [];
    if (def.exige === 'PERFIL' && def.autoridade) {
      // Cargo no lugar de perfil (Chamados, etapa 1A): sem atribuição a escolher.
      autorizacao = autorizacaoCargo(codigo, typeof def.autoridade === 'function' ? def.autoridade(dados) : def.autoridade, classe);
      candidatas = [undefined];
    } else if (def.exige === 'PERFIL') {
      autorizacao = autorizacaoPerfil(codigo, def.escopo, classe);
      if(env.PORTAL_REAL==='1')autorizacao.push(guardaPortal(def));
      exigirMestre(autorizacao, codigo);
      // Candidatas: as atribuições não revogadas da conta cujo perfil inclui a
      // operação, de qualquer módulo, da mais recente para a mais antiga. A
      // escolhida é a primeira que passa em todas as condições com a hora do
      // Worker (vigência, perfil ativo, escopo do recurso); a guarda do batch
      // a confere de novo no instante do banco.
      candidatas = opcoes.forcar?.atribuicao ? [opcoes.forcar.atribuicao] : (await todas(db, `SELECT a.id FROM ace_atribuicoes AS a JOIN ace_identidades AS i ON i.id = $conta
          JOIN ace_perfil_operacoes AS po ON po.modulo_codigo = a.modulo_codigo AND po.perfil_codigo = a.perfil_codigo AND po.operacao_codigo = $operacao
          WHERE ${DONO_DA_ATRIBUICAO} AND a.revogada_em IS NULL ORDER BY a.inicio_em DESC, a.id`, { conta: p.conta, operacao: codigo })).linhas.map((l) => l.id);
      if (!candidatas.length) {
        const mestre = (await primeira(db, `SELECT 1 AS ok WHERE ${mestreDaConta}`, { conta: p.conta })).linha;
        if (!mestre && !alcance?.abrePeloCargo) return recusar('NEGADO', 'PERFIL_SEM_OPERACAO');
        autorizacao = mestre ? autorizacaoMestre(codigo, classe) : null;
        if (autorizacao && env.PORTAL_REAL === '1') autorizacao.push(guardaPortal(def));
        if (autorizacao) exigirMestre(autorizacao, codigo);
        // NULL liga o parâmetro e o escopo (unidade da atribuição ausente) vira o instituto inteiro.
        candidatas = [null];
      }
      if (candidatas[0] !== undefined) p.atribuicao = candidatas[0];
    } else if (def.exige === 'CONTA_INSTITUCIONAL') {
      autorizacao = autorizacaoConta(codigo, def.titular, classe);
    } else if (def.exige === 'PUBLICO') {
      autorizacao = autorizacaoEntrada(codigo, classe, env);
    } else if (identidade.origem === 'adaptador') {
      autorizacao = autorizacaoAdaptador(codigo, classe, def.autorizacao ?? []);
    } else if (identidade.origem === 'reacao') {
      autorizacao = autorizacaoReacao(codigo,classe,def.causas ?? []);
    } else {
      autorizacao = autorizacaoRotina(codigo, classe);
    }
    const montado = await def.montar({ dados, p, extras, db, identidade, env, agora: horaDoWorker });
    Object.assign(p, montado.params ?? {});
    // Os jeitos de passar, na ordem: o perfil (ou o papel de mestre), como
    // sempre foi, e o cargo, que abre os serviços do setor sem o menu (CAR-R02).
    // Nos dois, o pedido precisa estar ao alcance.
    if (alcance) Object.assign(p, paramsDoAlcance(alcance));
    const doAlcance = alcance ? [...(alcance.verComo ? SO_MESTRE_VE_COMO : []), ...condicaoDoAlcance(codigo, alcance)] : [];
    const tentativas = autorizacao ? [{ autorizacao: [...autorizacao, ...doAlcance], candidatas: def.exige === 'PERFIL' ? candidatas : [undefined] }] : [];
    if (alcance?.abrePeloCargo) tentativas.push({ peloCargo: true, autorizacao: [...autorizacaoPeloCargo(codigo, def.escopo, classe, cargoAbre(alcance)), ...doAlcance], candidatas: [null] });
    // Checagem prévia: as mesmas condições, com a hora do Worker. Serve para
    // responder logo e escolher a atribuição; nunca autoriza no lugar da guarda.
    let primeiraFalsa = null; let passou = false;
    for (const tentativa of tentativas) {
      const previaSql = `SELECT ${tentativa.autorizacao.map(([nome, , f]) => `${f('$agora')} AS ${nome}`).join(', ')}`;
      for (const atribuicao of tentativa.candidatas) {
        if (atribuicao !== undefined) p.atribuicao = atribuicao;
        const previa = (await primeira(db, previaSql, { ...p, agora: horaDoWorker })).linha;
        const falsa = tentativa.autorizacao.find(([nome]) => previa[nome] !== 1);
        if (!falsa) { passou = true; break; }
        // Quem não exerce cargo naquele setor recebe a recusa de sempre.
        if (tentativa.peloCargo ? previa[CARGO_ABRE[0]] === 1 : !primeiraFalsa) primeiraFalsa = { falsa, atribuicao };
      }
      autorizacao = tentativa.autorizacao;
      if (passou) break;
    }
    if (!passou) {
      if (!primeiraFalsa) return recusar('NEGADO', 'PERFIL_SEM_OPERACAO');
      // Nenhuma candidata vale: a recusa aponta a condição falsa da mais recente.
      if (primeiraFalsa.atribuicao !== undefined) p.atribuicao = primeiraFalsa.atribuicao;
      return recusar('NEGADO', primeiraFalsa.falsa[1], { checagem_previa: true, condicao: primeiraFalsa.falsa[0], ...(candidatas.length > 1 ? { candidatas: candidatas.length } : {}) });
    }
    const { params: _params, devolver, fatosPublicados = [], ...opcoesDaUnidade } = montado;
    if (alcance) Object.assign(opcoesDaUnidade, { alcance: { abrir: abrirAlcance(alcance), fechar: FECHAR_ALCANCE }, detalheSucesso: detalheComAlcance(opcoesDaUnidade.detalheSucesso, alcance), ...(alcance.abrePeloCargo ? { leituras: (opcoesDaUnidade.leituras ?? []).map((l) => leituraComAlcance(l, alcance)), escritas: [...opcoesDaUnidade.escritas, ...escritasDoAlcance(alcance)] } : {}) });
    // Ato de cargo (configuração, chefias, virada): o evento guarda também os
    // cargos em exercício de quem fez, sem deduzir depois (ressalva 03).
    else if (filas && def.autoridade && def.natureza === 'ALTERACAO') opcoesDaUnidade.detalheSucesso = detalheComCargos(opcoesDaUnidade.detalheSucesso);
    // Pedido novo entra na fila do serviço na mesma gravação do envio. Depende
    // só da virada, gravada no banco: vale também no Worker do aluno.
    const novo = def.envio && ['SOL', 'CHA'].includes(def.registroEnvio ?? 'SOL') ? entradaNasFilas(def.registroEnvio ?? 'SOL') : def.criaProcesso === 'MANUAL' ? criacaoNaFila() : def.criaProcesso ? entradaNasFilas('DIP') : [];
    if (novo.length) opcoesDaUnidade.escritas = [...opcoesDaUnidade.escritas, ...novo];
    const uw = unidadeDeTrabalho({ operacao: codigo, autorizacao, entidade: def.entidade, envio: !!def.envio, registroEnvio:def.registroEnvio??'SOL', p, canal, ...opcoesDaUnidade });
    return { plano: { def, uw, horaDoWorker, devolver, fatosPublicados } };
  }

  // Segunda fase: o batch único, a decisão pela classificação e, num
  // sucesso ou numa repetição, a releitura do que ficou gravado (SOL-R05).
  async function executar(plano) {
    const { def, uw } = plano;
    const res = await lote(db, uw.instrucoes);
    const { detalheInterno, ...d } = decidir(res, uw);
    // S-02: só o código da operação e o texto do motor, cortado; o SQL é
    // parametrizado, então nenhum valor do pedido, e-mail ou token vai junto.
    if (detalheInterno) console.error(JSON.stringify({ falha: d.motivo, operacao: def.codigo, erro: String(detalheInterno).slice(0, 300) }));
    const saida = { ...d, custo: res.custo ?? null };
    if (d.resposta === 'SUCESSO' && plano.devolver) saida.devolvido = plano.devolver;
    if (d.resposta === 'SUCESSO' || (d.resposta === 'REPETICAO' && d.registrado === 'SUCESSO')) await depoisDoFato(plano,d.entidade ?? uw.p.entidade);
    if (def.resultado && (d.resposta === 'SUCESSO' || (d.resposta === 'REPETICAO' && d.registrado === 'SUCESSO'))) {
      // O quarto argumento diz se é repetição, com os dados desta execução: quem
      // precisa devolver o resultado da primeira vez, e não o que está gravado
      // agora, refaz a resposta a partir dele.
      saida.resultado = await def.resultado(db, d.entidade ?? uw.p.entidade, d.leituras, { repetida: d.resposta === 'REPETICAO', p: uw.p });
    }
    return saida;
  }

  // DP-19: o fato já está confirmado. Falha no encaminhamento não muda a
  // resposta do protocolo/identificação e fica auditada para reprocessar.
  // A reação não publica outro fato; não há encadeamento de reações.
  async function depoisDoFato(plano,entidade){
    for(const fato of plano.fatosPublicados ?? [])for(const reacao of reacoesDe(fato,extras,'DEPOIS_DO_BATCH')){
      if(!habilitados.has(reacao.modulo))continue;
      let causa;
      try{
        causa=(await primeira(db,"SELECT execucao_id FROM aud_eventos WHERE operacao_codigo=$operacao AND resultado='SUCESSO' AND entidade_id=$entidade ORDER BY (execucao_id=$exec) DESC,seq DESC LIMIT 1",{operacao:plano.def.codigo,entidade,exec:plano.uw.p.exec})).linha?.execucao_id;
        if(!causa)continue;
        const resposta=await alterar(reacao.operacao,{identidade:identidadeDeReacao({causa,origemOperacao:plano.def.codigo,entidade}),execucao_id:novoUuid(),dados:{id:entidade}});
        if(resposta.resposta!=='FALHA')continue;
      }catch{/* registra abaixo sem incluir dados pessoais nem erro do banco */}
      if(causa)try{
        await registrarRecusa(catalogo.get(reacao.operacao),{exec:novoUuid(),outra:novoUuid(),conta:null,sessao:null,agora:agora(),impressao:null,entidade,causa},'FALHA','REACAO_FALHOU',{},'REACAO');
      }catch{/* uma falha da própria auditoria também não desfaz o fato */}
    }
  }

  async function alterar(codigo, pedido, opcoes) {
    const r = await preparar(codigo, pedido, opcoes);
    const resposta = r.plano ? await executar(r.plano) : r;
    // Chamados, etapa 1A: com a chave ligada, conta o que o alcance futuro
    // decidiria. A resposta já está pronta e não muda, nem se a conta falhar.
    // Na 1B a decisão é de verdade e vai no evento: não há mais o que prever.
    if (chamados1aLigada(env) && !chamados1bLigada(env)) await observarAlcance(db, { def: catalogo.get(codigo), dados: pedido.dados ?? {}, identidade: pedido.identidade, resposta, execucao: pedido.execucao_id, agora: agora() });
    return resposta;
  }
  return { preparar, executar, alterar, catalogo, novoUuid, agora };
}
