// Formulário e gerenciador da Matrícula dos Intercambistas (B9).
// Português e inglês na mesma tela, como o cartão e os e-mails do legado.
import { podeAtenderPedido } from './filas-estado.js';
import { faixaAtendimento } from '../ui/encaminhar.js';
import { esc } from '../ui/escape.js';
import {nuspCopiavel,codigosCopiaveis} from '../ui/copiar.js';
import { montarLoginGoogle } from '../ui/google-login.js';
import { captureFocus, restoreFocus } from '../ui/focus.js';
import { criarClienteTrt, trtConfig } from './trancamento-total.js';
import { renderFichaModal, renderDadosFicha, emJanelaSeparada, urlJanelaPorId, abrirJanelaSeparada, janelaSeparadaAberta, focarJanelaSeparada, avisarOutrasJanelas, aoMensagemAtendimento } from '../ui/ficha-modal.js';
import { pedidoDaRota, semPedidoNaRota } from './gerenciador-rota.js';
import { seloDoPedido, renderCartoesPedidos } from '../ui/gerenciador-compacto.js';
import { LIMITE_DISCIPLINAS, TEXTOS_ALUNO as T, junto, mensagemAluno } from '../../shared/intercambio-texto.mjs';

export const mixHost = (modo = 'aluno') => `<section data-mix-host data-modo="${modo}" aria-label="${junto(T.titulo)}"><p role="status">${junto(T.carregando)}</p></section>`;
const btn = (rotulo, acao, extra = '') => `<button type="button" class="btn btn-secondary" data-mix="${acao}" ${extra}>${rotulo}</button>`;
const data = (v) => (v ? new Date(v).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '');

export function renderMixEstatico() {
  return `<section class="panel" lang="pt"><h2>${junto(T.titulo).replace('&', '&amp;')}</h2><p>${T.publico.pt} ${T.publico.en}</p><p>${T.janelas.pt}</p><p>${T.janelas.en}</p></section>`;
}

function aviso(s) {
  return s.erro ? `<div class="notice notice-warning" role="alert" tabindex="-1" data-mix-error>${esc(s.erro)}</div>` : '';
}
function ok(s) {
  return s.ok ? `<p class="notice notice-info" role="status" tabindex="-1" data-mix-ok>${esc(s.ok)}</p>` : '';
}

export function renderMix(s, modo = 'aluno') {
  if (s.carregando) return `<p role="status">${junto(T.carregando)}</p>`;
  if (!s.context) {
    const titulo = modo === 'aluno' ? junto(T.entrar) : 'Acesso da equipe';
    const ajuda = modo === 'aluno' ? `${T.entrarAjuda.pt} ${T.entrarAjuda.en}` : 'Use a conta habilitada no GRADIP.';
    return `${aviso(s)}<section class="panel"><h2>${titulo}</h2><p>${ajuda}</p><div data-mix-google></div>${btn(modo === 'aluno' ? junto(T.tentar) : 'Tentar de novo', 'carregar')}</section>`;
  }
  return modo === 'equipe' ? renderEquipe(s) : renderAluno(s);
}

function renderAluno(s) {
  const c = s.context;
  const d = s.draft;
  const aberto = d.modalidade === 'EXCLUSAO' ? c.exclusao_aberta === 1 : c.inclusao_aberta === 1;
  const linhas = (d.disciplinas ?? []).map((item, i) => `<div class="field-grid mix-linha"><label class="field"><span>${T.disciplina.pt} ${i + 1} / ${T.disciplina.en} ${i + 1}</span><input name="codigo" data-linha="${i}" maxlength="80" value="${esc(item.codigo)}" placeholder="${junto(T.codigoPlaceholder)}" required></label><label class="field"><span>${junto(T.turma)}</span><input name="turma" data-linha="${i}" maxlength="20" value="${esc(item.turma)}" placeholder="${junto(T.turmaPlaceholder)}"></label>${btn(junto(T.remover), 'remover', `data-linha="${i}"`)}</div>`).join('');
  const caixas = (c.matriculadas ?? []).map((m) => `<label class="trt-check"><input type="checkbox" name="excluir" value="${esc(m.chave)}" data-codigo="${esc(m.codigo)}" data-turma="${esc(m.turma ?? '')}" ${m.exclusao_pendente ? 'disabled' : ''} ${(d.excluir ?? []).includes(m.chave) ? 'checked' : ''}> ${esc(m.codigo)}${m.turma ? ` — ${T.turmaMin.pt} ${esc(m.turma)} / ${T.turmaMin.en} ${esc(m.turma)}` : ''}${m.exclusao_pendente ? ` — ${junto(T.exclusaoPendente)}` : ''}</label>`).join('') || `<p>${junto(T.semMatricula)}</p>`;
  const itensRecibo = (s.recibo?.disciplinas ?? []).map((item) => `<li>${esc(item.codigo)}${item.turma ? ` — ${T.turmaMin.pt} ${esc(item.turma)} / ${T.turmaMin.en} ${esc(item.turma)}` : ''} · ${junto(T.emAnalise)}</li>`).join('');
  const recibo = s.recibo ? `<section class="panel" data-mix-receipt tabindex="-1"><h2>${junto(T.reciboTitulo)}</h2><p>${junto(T.protocolo)} <strong class="mono">${esc(s.recibo.protocolo ?? s.recibo.id)}</strong></p>${itensRecibo ? `<ul>${itensRecibo}</ul>` : ''}<p>${T.reciboAjuda.pt} ${T.reciboAjuda.en}</p>${btn(junto(T.novo), 'novo')}</section>` : '';
  return `${aviso(s)}${ok(s)}${recibo}<p class="notice notice-info" role="status">${esc(c.selo?.statusTexto ?? '')}<br>${esc(c.selo?.statusTextoEn ?? '')}</p>
    <form data-mix-form class="mix-form" novalidate><fieldset ${s.busy ? 'disabled' : ''}>
      <section class="panel"><h2>${junto(T.identificacao)}</h2>
        <p>${junto(T.email)} <strong>${esc(c.email ?? '')}</strong></p>
        <div class="field-grid mix-identificacao"><label class="field"><span>${junto(T.nome)}</span><input name="nome" maxlength="200" value="${esc(d.nome)}" placeholder="${junto(T.nomePlaceholder)}" ${c.cadastro && c.nome ? 'readonly' : ''} required></label>
        <label class="field"><span>${junto(T.numero)}</span><input name="numero_usp" inputmode="numeric" maxlength="15" value="${esc(d.numero)}" placeholder="${junto(T.numeroPlaceholder)}" ${c.numero_usp ? 'readonly' : ''} required></label></div>
      </section>
      <section class="panel"><h2>${junto(T.tipo)}</h2>
        <div class="mix-escolha"><label class="trt-check"><input type="radio" name="modalidade" value="INCLUSAO" ${d.modalidade !== 'EXCLUSAO' ? 'checked' : ''}> ${junto(T.inclusao)}</label>
        <label class="trt-check"><input type="radio" name="modalidade" value="EXCLUSAO" ${d.modalidade === 'EXCLUSAO' ? 'checked' : ''}> ${junto(T.exclusao)}</label></div>
      </section>
      <section class="panel"><h2>${junto(T.disciplinas)}</h2>
        ${d.modalidade === 'EXCLUSAO' ? caixas : `${linhas}${btn(junto(T.adicionar), 'adicionar')}`}
        ${(c.pendentes_inclusao ?? []).length && d.modalidade !== 'EXCLUSAO' ? `<p>${junto(T.jaEmAnalise)}: ${esc(c.pendentes_inclusao.join(', '))}</p>` : ''}
        <label class="field"><span>${junto(T.observacoes)}</span><textarea name="observacoes" maxlength="2000" rows="3" placeholder="${junto(T.notasPlaceholder)}">${esc(d.observacoes ?? '')}</textarea></label>
        <p>${T.ajuda.pt} ${T.ajuda.en}</p>
      </section>
      <div class="form-footer"><button type="button" class="btn btn-primary" data-mix="enviar" ${aberto && !s.busy ? '' : 'disabled'}>${aberto ? junto(T.enviar) : junto(T.fechado)}</button></div>
    </fieldset></form>`;
}

// Gerenciador no padrão compacto (revisão de UX de 16/12/2026): fila em
// cartões, filtros com o rótulo ao lado, ficha na janela sobreposta com a
// decisão de cada disciplina, "Avisar o aluno por e-mail" e um Salvar. As
// regras são as do legado: decisão por disciplina, motivo obrigatório na
// recusa e o resultado por e-mail na mesma gravação (agora opcional).
const ABAS_MIX = { INCLUSAO: 'Inclusões pendentes / Pending additions', EXCLUSAO: 'Exclusões pendentes / Pending removals', CONCLUIDOS: 'Concluídos / Completed' };
const itemTexto = (d) => d.codigo + (d.turma ? ' — turma ' + d.turma : '');

function renderFilaMix(s) {
  const c = s.context, aba = s.aba ?? 'INCLUSAO';
  if (aba === 'CONCLUIDOS') {
    const alunos = (c.alunos ?? []).map((a) => `<li class="ger-cartao ger-cartao-estatico"><span class="ger-cartao-texto"><strong class="ger-cartao-nome">${esc(a.nome ?? 'Nome não informado')}</strong><span class="ger-cartao-linha">Nº USP ${esc(a.numero_usp ?? 'não informado')} · ${esc(a.quantidade)} disciplina(s)</span>${(a.disciplinas ?? []).map((d) => `<span class="ger-cartao-linha">${esc(d.modalidade === 'EXCLUSAO' ? 'Exclusão' : 'Inclusão')} · ${codigosCopiaveis(d.codigo)} · ${esc(SITUACAO_ITEM[d.situacao] ?? d.situacao)}${d.motivo ? ' · ' + esc(d.motivo) : ''}</span>`).join('')}${a.email ? `<span class="ger-cartao-email">${esc(a.email)}</span>` : ''}</span></li>`).join('');
    return alunos ? `<ul class="ger-cartoes" aria-label="Concluídos">${alunos}</ul>` : '<p>Nenhum concluído encontrado. / No completed requests.</p>';
  }
  const cartoes = renderCartoesPedidos((c.pedidos ?? []).map((p) => ({
    id: p.id, nome: p.nome,
    linha: `Nº USP ${p.numero_usp ?? 'não informado'} · ${(p.disciplinas ?? []).filter((d) => d.situacao === 'PENDENTE').map(itemTexto).join('; ')} · pedido em ${data(p.recebido_em)}${p.nomes_divergentes ? ' · nome ou Nº USP divergente neste e-mail' : ''}`,
    email: p.email, selo: seloDoPedido({ estado: 'PENDENTE', identificacao: p.identificacao === 'PENDENTE' ? 'PENDENTE' : 'CONFIRMADA' }),
  })), { aria: ABAS_MIX[aba], busy: s.busy });
  return cartoes || '<p>Nenhum pendente nesta fila. / Nothing pending in this queue.</p>';
}

function renderEquipe(s) {
  const c = s.context;
  const aba = s.aba ?? 'INCLUSAO';
  const contagem = `${c.inclusao_alunos ?? c.inclusao ?? 0} aluno(s) na inclusão, ${c.inclusao ?? 0} disciplina(s); ${c.exclusao_alunos ?? c.exclusao ?? 0} aluno(s) na exclusão, ${c.exclusao ?? 0} disciplina(s).`;
  const opcao = (v) => `<option value="${v}" ${aba === v ? 'selected' : ''}>${ABAS_MIX[v]}</option>`;
  const busca = aba === 'CONCLUIDOS' ? `<label class="field trt-queue-search" for="mix-termo"><span>Buscar / Search</span><input id="mix-termo" type="search" name="termo" minlength="2" maxlength="100" value="${esc(s.termo ?? '')}" placeholder="Nome, Nº USP ou e-mail"></label><div class="trt-actions">${btn('Buscar / Search', 'buscar')}</div>` : '';
  return `<div data-mix-queue-message>${s.ficha ? '' : aviso(s) + ok(s)}</div><section class="panel trt-fila-compacta"><div class="trt-linha-titulo"><h2>Matrícula dos intercambistas / Exchange enrollment</h2>${btn('Atualizar / Refresh', 'carregar', s.busy ? 'disabled' : '')}</div>${aba === 'CONCLUIDOS' ? '' : `<p class="trt-section-hint">${esc(contagem)}</p>`}
    <form data-mix-busca><fieldset class="trt-queue-filters" ${s.busy ? 'disabled' : ''}><legend class="visually-hidden">Filtrar / Filter</legend><label class="field" for="mix-aba"><span>Fila / Queue</span><select id="mix-aba" name="aba" data-mix-filtro>${opcao('INCLUSAO')}${opcao('EXCLUSAO')}${opcao('CONCLUIDOS')}</select></label>${busca}</fieldset></form>
    <div data-mix-resultados>${renderFilaMix(s)}</div></section><div data-mix-ficha>${s.ficha ? renderFicha(s) : ''}</div>`;
}

const SITUACAO_ITEM = { PENDENTE: 'Pendente', DEFERIDO: 'Deferida', INDEFERIDO: 'Indeferida' };
function renderFicha(s) {
  const f = s.ficha, exclusao = f.modalidade === 'EXCLUSAO', travado = Boolean(s.busy) || !podeAtenderPedido(f);
  const pend = (f.disciplinas ?? []).filter((d) => d.situacao === 'PENDENTE');
  const escolhidas = pend.filter((d) => s.decisoes?.[d.ordem]).length;
  const itens = (f.disciplinas ?? []).map((d) => {
    const cab = `<div class="ger-item-cabeca"><strong>${codigosCopiaveis(d.codigo)}</strong><span class="ger-item-linha">${d.turma ? 'Turma ' + esc(d.turma) : 'Turma não informada'}</span></div>`;
    if (d.situacao !== 'PENDENTE') return `<li class="ger-item ger-item-decidido">${cab}<div class="ger-item-resultado"><span class="ficha-selo ficha-selo-${d.situacao === 'INDEFERIDO' ? 'indeferido' : 'concluido'}">${esc(SITUACAO_ITEM[d.situacao] ?? d.situacao)}</span>${d.decidida_em ? `<small class="ger-item-quando">${esc(data(d.decidida_em))}</small>` : ''}</div>${d.motivo ? `<p class="ger-item-motivo trt-justificativa">Motivo / Reason: ${esc(d.motivo)}</p>` : ''}</li>`;
    const escolha = s.decisoes?.[d.ordem];
    const opcao = (v, rotulo) => `<label class="ger-decisao"><input type="radio" name="decisao-${d.ordem}" data-ordem="${d.ordem}" value="${v}" ${escolha === v ? 'checked' : ''} ${travado ? 'disabled' : ''}><span><strong>${rotulo}</strong></span></label>`;
    const motivo = escolha === 'INDEFERIDO' ? `<label class="field" for="mix-motivo-${d.ordem}"><span>Motivo / Reason</span><input id="mix-motivo-${d.ordem}" name="motivo-${d.ordem}" data-ordem="${d.ordem}" maxlength="500" value="${esc(s.motivos?.[d.ordem] ?? '')}" ${travado ? 'disabled' : ''}></label>` : '';
    return `<li class="ger-item">${cab}<fieldset class="ger-decisoes ger-decisoes-item" ${travado ? 'disabled' : ''}><legend class="visually-hidden">Decisão sobre ${esc(d.codigo)}</legend>${opcao('DEFERIDO', exclusao ? 'Excluir / Remove' : 'Incluir / Add')}${opcao('INDEFERIDO', exclusao ? 'Não excluir / Do not remove' : 'Não incluir / Do not add')}${escolha ? `<button type="button" class="btn btn-secondary" data-mix="desmarcar" data-ordem="${d.ordem}" ${travado ? 'disabled' : ''}>Desmarcar</button>` : ''}</fieldset>${motivo}</li>`;
  }).join('');
  const avisa = s.avisarAluno !== false && !f.ensaio;
  const avisar = pend.length ? `<label class="ger-avisar"><input type="checkbox" name="avisar_aluno" ${avisa ? 'checked' : ''} ${travado || f.ensaio ? 'disabled' : ''}><span><strong>Avisar o aluno por e-mail / Email the student</strong><small>${esc(f.ensaio ? 'No ensaio, nenhum e-mail é enviado.' : avisa ? 'O aluno recebe o e-mail, em português e inglês, com o resultado das disciplinas decididas neste Salvar.' : 'Desmarcado: o aluno não recebe e-mail desta decisão.')}</small></span></label>` : '';
  const dados = renderDadosFicha([
    ['Pedido / Request', esc(exclusao ? 'Exclusão de disciplinas' : 'Inclusão de disciplinas')],
    ['E-mail', esc(f.email ?? 'Não informado')],
    ['Recebido em', esc(data(f.recebido_em))],
    ['Identificação', esc(f.identificacao ?? '')],
    f.observacoes ? ['Observações do aluno (acesso restrito)', esc(f.observacoes), { largo: true, classe: 'trt-justificativa' }] : null,
  ]);
  const corpo = `${aviso(s)}${ok(s)}${f.ensaio ? '<p class="notice notice-info">Ensaio de apresentação. Este atendimento não efetiva um ato acadêmico.</p>' : ''}${faixaAtendimento(f)}${dados}<section class="ger-atendimento" aria-labelledby="mix-atendimento-titulo"><h3 id="mix-atendimento-titulo" class="ger-atendimento-titulo">${pend.length ? 'Atendimento' : 'Disciplinas'}</h3><ol class="ger-itens">${itens}</ol>${avisar}</section>`;
  const rodape = `<div class="trt-actions"><button type="button" class="btn btn-secondary" data-mix="fechar" ${s.busy ? 'disabled' : ''}>Fechar / Close</button>${pend.length ? `<button type="button" class="btn btn-primary" data-mix="salvar" ${travado || !escolhidas ? 'disabled' : ''}>Salvar / Save</button>` : ''}</div>`;
  const sub = `${f.numero_usp ? nuspCopiavel(f.numero_usp) : ''} <span class="ficha-selo ficha-selo-${pend.length ? 'pendente' : 'concluido'}">${pend.length ? 'Pendente' : 'Concluído'}</span>`;
  return renderFichaModal({ id: 'mix-ficha', kicker: 'Matrícula de intercambista / Exchange enrollment', titulo: f.nome ? `Pedido de ${f.nome}` : 'Pedido sem nome informado', subtitulo: sub, corpo, rodape, busy: s.busy });
}

export function criarControleMix({ config = trtConfig, onDirty = () => {} } = {}) {
  const api = config.api ? criarClienteTrt(config.api) : null;
  let host, modo = 'aluno', abort, geracao = 0;
  let s = { carregando: true, draft: { modalidade: 'INCLUSAO', disciplinas: [{ codigo: '', turma: '' }], excluir: [] }, aba: 'INCLUSAO', termo: '' };
  function paint() {
    if (!host?.isConnected) return;
    const foco = captureFocus(host);
    host.innerHTML = renderMix(s, modo);
    restoreFocus(host, foco);
    if (!s.context && !s.carregando) void login();
  }
  async function login() {
    const alvo = host?.querySelector('[data-mix-google]');
    if (!alvo || !api) return;
    const stamp = geracao;
    await montarLoginGoogle(alvo, config.googleClient, async (credential) => { try { await api.entrar(credential); if (stamp === geracao) await carregar(); } catch (e) { if (stamp === geracao) { s.erro = modo === 'aluno' ? mensagemAluno(e.codigo) : e.message; paint(); } } }, () => stamp === geracao);
  }
  async function carregar() {
    if (!api) { s.carregando = false; s.erro = modo === 'aluno' ? junto(T.indisponivel) : 'O serviço conectado não está disponível neste ambiente.'; paint(); return; }
    const stamp = geracao;
    s.carregando = !s.context;
    s.erro = '';
    paint();
    try {
      const r = modo === 'equipe'
        ? await api.operacao('MIX.PEDIDOS.LISTAR', s.aba === 'CONCLUIDOS' ? { aba: 'CONCLUIDOS', termo: s.termo ?? '' } : { aba: s.aba })
        : await api.operacao('MIX.FORMULARIO.CONSULTAR', {});
      if (stamp !== geracao) return;
      s.context = r.resultado;
      if (modo === 'aluno' && s.context) {
        s.draft.nome = s.draft.nome || s.context.nome || '';
        s.draft.numero = s.draft.numero || s.context.numero_usp || '';
      }
    } catch (e) {
      if (stamp !== geracao) return;
      s.erro = modo === 'aluno' ? mensagemAluno(e.codigo) : e.message;
      if (['SESSAO_AUSENTE', 'SESSAO_INVALIDA'].includes(e.codigo)) s.context = null;
    } finally { if (stamp === geracao) { s.carregando = false; paint(); } }
  }
  function lerAluno(form) {
    const modalidade = form.querySelector('[name="modalidade"]:checked')?.value ?? 'INCLUSAO';
    const disciplinas = [...form.querySelectorAll('[name="codigo"]')].map((el) => ({ codigo: el.value, turma: form.querySelector(`[name="turma"][data-linha="${el.dataset.linha}"]`)?.value ?? '' }));
    s.draft = { ...s.draft, modalidade, nome: form.nome?.value ?? s.draft.nome, numero: form.numero_usp?.value ?? s.draft.numero, observacoes: form.observacoes?.value ?? '', disciplinas: disciplinas.length ? disciplinas : s.draft.disciplinas, excluir: [...form.querySelectorAll('[name="excluir"]:checked')].map((el) => el.value) };
  }
  async function enviar() {
    const form = host.querySelector('[data-mix-form]');
    if (!form || s.busy) return;
    lerAluno(form);
    const d = s.draft;
    const disciplinas = d.modalidade === 'EXCLUSAO'
      ? [...form.querySelectorAll('[name="excluir"]:checked')].map((el) => ({ codigo: el.dataset.codigo, turma: el.dataset.turma || undefined }))
      : d.disciplinas.filter((x) => x.codigo.trim()).map((x) => ({ codigo: x.codigo, ...(x.turma.trim() ? { turma: x.turma } : {}) }));
    const dados = { modalidade: d.modalidade, disciplinas, ...(d.observacoes?.trim() ? { observacoes: d.observacoes } : {}), ...(!s.context.nome ? { nome_informado: d.nome } : {}), ...(!s.context.numero_usp ? { numero_usp_informado: d.numero } : {}) };
    s.intencao = s.intencao ?? api.intencao(dados);
    s.intencao.dados = { ...s.intencao.dados, ...dados };
    const stamp = geracao;
    s.busy = true; s.erro = ''; paint();
    try {
      const r = await api.operacao('MIX.PEDIDO.ENVIAR', s.intencao.dados, s.intencao.execucao_id);
      if (stamp !== geracao) return;
      s.recibo = { ...r.resultado, disciplinas }; s.intencao = null; s.draft = { modalidade: d.modalidade, disciplinas: [{ codigo: '', turma: '' }], excluir: [], nome: s.context.nome || d.nome, numero: s.context.numero_usp || d.numero };
      onDirty(false);
      await carregar();
    } catch (e) { if (stamp === geracao) { s.erro = mensagemAluno(e.codigo); if (e.codigo !== 'TRANSPORTE') s.intencao = null; } }
    finally { if (stamp === geracao) { s.busy = false; paint(); host.querySelector('[data-mix-receipt], [data-mix-error]')?.focus(); } }
  }
  async function abrir(id) {
    try {
      if (s.ficha?.id !== id) { s.decisoes = {}; s.motivos = {}; s.avisarAluno = true; }
      s.ok = ''; s.ultimoPedido = id;
      s.ficha = (await api.operacao('MIX.PEDIDO.ABRIR', { id })).resultado; s.erro = ''; paint(); host.querySelector('[data-trt-detail]')?.focus();
    } catch (err) { s.erro = modo === 'aluno' ? mensagemAluno(err.codigo) : err.message; paint(); }
  }
  // Janela separada (16/12/2026): a principal atualiza a fila quando a
  // separada salva, e os pedidos escolhidos na fila abrem na separada.
  aoMensagemAtendimento((m) => {
    if (m?.servico !== 'MIX' || modo !== 'equipe' || !host?.isConnected || !s.context || s.busy) return;
    if (m.tipo === 'atualizado' && !emJanelaSeparada()) void carregar();
    if (m.tipo === 'abrir' && emJanelaSeparada() && m.id) void abrir(m.id);
  });
  async function salvar() {
    const f = s.ficha;
    if (!f || s.busy) return;
    const decisoes = [];
    for (const item of f.disciplinas ?? []) {
      if (item.situacao !== 'PENDENTE') continue;
      const resultado = s.decisoes?.[item.ordem];
      if (!resultado) continue;
      const motivo = (s.motivos?.[item.ordem] ?? '').trim();
      if (resultado === 'INDEFERIDO' && !motivo) { s.erro = `Escreva o motivo de ${item.codigo}. / Write the reason for ${item.codigo}.`; paint(); return; }
      decisoes.push({ ordem: item.ordem, resultado, ...(resultado === 'INDEFERIDO' ? { motivo } : {}) });
    }
    if (!decisoes.length) { s.erro = 'Marque ao menos uma disciplina. / Mark at least one course.'; paint(); return; }
    const avisar = s.avisarAluno !== false && !f.ensaio;
    const stamp = geracao;
    s.busy = true; s.erro = ''; s.ok = ''; paint();
    try {
      const r = await api.operacao('MIX.DECISOES.SALVAR', { id: f.id, versao: f.versao, decisoes, avisar });
      if (stamp !== geracao) return;
      s.decisoes = {}; s.motivos = {}; s.avisarAluno = true;
      const texto = f.ensaio ? 'Decisão registrada. / Decision saved.' : avisar ? 'Decisão registrada e aviso colocado na fila de envio. / Decision saved and notice queued.' : 'Decisão registrada sem aviso ao aluno. / Decision saved; the student was not emailed.';
      globalThis.dispatchEvent?.(new Event('gradip-atendimento-alterado'));
      avisarOutrasJanelas({ tipo: 'atualizado', servico: 'MIX' });
      // A confirmação aparece só com a ficha já reaberta, para o Fechar não
      // disputar com a recarga.
      s.context = (await api.operacao('MIX.PEDIDOS.LISTAR', s.aba === 'CONCLUIDOS' ? { aba: 'CONCLUIDOS', termo: s.termo ?? '' } : { aba: s.aba })).resultado;
      if (stamp !== geracao) return;
      s.ficha = (await api.operacao('MIX.PEDIDO.ABRIR', { id: f.id })).resultado;
      s.ok = texto;
    } catch (e) { if (stamp === geracao) s.erro = e.message; }
    finally { if (stamp === geracao) { s.busy = false; paint(); host.querySelector('[data-mix-error], [data-trt-detail]')?.focus(); } }
  }
  return {
    operacaoPendente: () => Boolean(s.busy),
    montar(el, papel = 'aluno') {
      if (host === el && modo === papel) return;
      abort?.abort(); geracao += 1; host = el; modo = papel;
      if (!host) return;
      s = { carregando: true, draft: { modalidade: 'INCLUSAO', disciplinas: [{ codigo: '', turma: '' }], excluir: [] }, aba: 'INCLUSAO', termo: '', decisoes: {}, motivos: {}, avisarAluno: true };
      abort = new AbortController();
      const o = { signal: abort.signal };
      host.addEventListener('click', (e) => {
        const b = e.target.closest('[data-mix],[data-trt]');
        if (!b || !host.contains(b) || b.disabled) return;
        const a = b.dataset.mix ?? (b.dataset.trt === 'voltar' ? 'fechar' : b.dataset.trt);
        if (a === 'carregar') void carregar();
        else if (a === 'adicionar' && (s.draft.disciplinas ?? []).length < LIMITE_DISCIPLINAS) { lerAluno(host.querySelector('[data-mix-form]')); s.draft.disciplinas.push({ codigo: '', turma: '' }); onDirty(true); paint(); }
        else if (a === 'remover') { lerAluno(host.querySelector('[data-mix-form]')); s.draft.disciplinas = s.draft.disciplinas.filter((_, i) => i !== Number(b.dataset.linha)); if (!s.draft.disciplinas.length) s.draft.disciplinas = [{ codigo: '', turma: '' }]; paint(); }
        else if (a === 'enviar') void enviar();
        else if (a === 'novo') { s.recibo = null; paint(); }
        else if (a === 'aba') { s.aba = b.dataset.aba; s.ficha = null; s.termo = ''; void carregar(); }
        else if (a === 'abrir' && !emJanelaSeparada() && janelaSeparadaAberta() && !b.closest('[data-ficha-modal]') && b.dataset.id) { avisarOutrasJanelas({ tipo: 'abrir', servico: 'MIX', id: b.dataset.id }); focarJanelaSeparada(); }
        else if (a === 'abrir') void abrir(b.dataset.id);
        else if (a === 'janela' && s.ficha) { const id = s.ficha.id; if (abrirJanelaSeparada(urlJanelaPorId('#/servidor/gerenciador-intercambio', id))) { s.ficha = null; s.ok = ''; paint(); host.querySelector(`[data-trt="abrir"][data-id="${id}"]`)?.focus(); } else { s.erro = 'O navegador bloqueou a janela separada. Permita janelas deste portal e tente de novo.'; paint(); } }
        else if (a === 'fechar' && emJanelaSeparada()) globalThis.close?.();
        else if (a === 'fechar') { s.ficha = null; s.ok = ''; paint(); host.querySelector(`[data-trt="abrir"][data-id="${s.ultimoPedido}"]`)?.focus(); }
        else if (a === 'desmarcar') { delete s.decisoes[Number(b.dataset.ordem)]; paint(); host.querySelector(`[name="decisao-${b.dataset.ordem}"]`)?.focus(); }
        else if (a === 'salvar' || a === 'buscar') { if (a === 'buscar') s.termo = host.querySelector('[name="termo"]')?.value ?? ''; if (a === 'salvar') void salvar(); else void carregar(); }
      }, o);
      host.addEventListener('change', (e) => {
        const t = e.target;
        if (t.name === 'modalidade') { s.draft.modalidade = t.value; paint(); return; }
        if (modo !== 'equipe' || s.busy) return;
        if (t.matches('[data-mix-filtro]')) { s.aba = t.value; s.ficha = null; s.termo = ''; s.ok = ''; void carregar(); return; }
        if (/^decisao-\d+$/.test(t.name)) { s.decisoes[Number(t.dataset.ordem)] = t.value; s.erro = ''; paint(); host.querySelector(`[name="${t.name}"][value="${t.value}"]`)?.focus(); return; }
        if (t.name === 'avisar_aluno') { s.avisarAluno = t.checked; paint(); host.querySelector('[name="avisar_aluno"]')?.focus(); }
      }, o);
      host.addEventListener('input', (e) => { const t = e.target; if (modo === 'equipe' && /^motivo-\d+$/.test(t.name)) s.motivos[Number(t.dataset.ordem)] = t.value; }, o);
      host.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.matches('[data-mix-busca]')) { s.termo = e.target.termo?.value ?? ''; void carregar(); } else void enviar(); }, o);
      // Pedido no endereço (janela separada): abre a ficha depois da fila.
      const alvo = modo === 'equipe' ? pedidoDaRota() : null, stamp = geracao;
      void carregar().then(() => { if (alvo && stamp === geracao && host?.isConnected && s.context) { globalThis.history?.replaceState(null, '', semPedidoNaRota()); return abrir(alvo); } });
    },
  };
}
