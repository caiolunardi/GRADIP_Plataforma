// Formulário e gerenciador da Matrícula dos Intercambistas (B9).
// Português e inglês na mesma tela, como o cartão e os e-mails do legado.
import { esc } from '../ui/escape.js';
import {nuspCopiavel,codigosCopiaveis} from '../ui/copiar.js';
import { montarLoginGoogle } from '../ui/google-login.js';
import { captureFocus, restoreFocus } from '../ui/focus.js';
import { criarClienteTrt, trtConfig } from './trancamento-total.js';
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
  const linhas = (d.disciplinas ?? []).map((item, i) => `<div class="field-grid"><label class="field"><span>${T.disciplina.pt} ${i + 1} / ${T.disciplina.en} ${i + 1}</span><input name="codigo" data-linha="${i}" maxlength="80" value="${esc(item.codigo)}" placeholder="${junto(T.codigoPlaceholder)}" required></label><label class="field"><span>${junto(T.turma)}</span><input name="turma" data-linha="${i}" maxlength="20" value="${esc(item.turma)}" placeholder="${junto(T.turmaPlaceholder)}"></label>${btn(junto(T.remover), 'remover', `data-linha="${i}"`)}</div>`).join('');
  const caixas = (c.matriculadas ?? []).map((m) => `<label class="field"><input type="checkbox" name="excluir" value="${esc(m.chave)}" data-codigo="${esc(m.codigo)}" data-turma="${esc(m.turma ?? '')}" ${m.exclusao_pendente ? 'disabled' : ''} ${(d.excluir ?? []).includes(m.chave) ? 'checked' : ''}> ${esc(m.codigo)}${m.turma ? ` — ${T.turmaMin.pt} ${esc(m.turma)} / ${T.turmaMin.en} ${esc(m.turma)}` : ''}${m.exclusao_pendente ? ` — ${junto(T.exclusaoPendente)}` : ''}</label>`).join('') || `<p>${junto(T.semMatricula)}</p>`;
  const itensRecibo = (s.recibo?.disciplinas ?? []).map((item) => `<li>${esc(item.codigo)}${item.turma ? ` — ${T.turmaMin.pt} ${esc(item.turma)} / ${T.turmaMin.en} ${esc(item.turma)}` : ''} · ${junto(T.emAnalise)}</li>`).join('');
  const recibo = s.recibo ? `<section class="panel" data-mix-receipt tabindex="-1"><h2>${junto(T.reciboTitulo)}</h2><p>${junto(T.protocolo)} <strong class="mono">${esc(s.recibo.protocolo ?? s.recibo.id)}</strong></p>${itensRecibo ? `<ul>${itensRecibo}</ul>` : ''}<p>${T.reciboAjuda.pt} ${T.reciboAjuda.en}</p>${btn(junto(T.novo), 'novo')}</section>` : '';
  return `${aviso(s)}${ok(s)}${recibo}<p class="notice notice-info" role="status">${esc(c.selo?.statusTexto ?? '')}<br>${esc(c.selo?.statusTextoEn ?? '')}</p>
    <form data-mix-form novalidate><fieldset ${s.busy ? 'disabled' : ''}>
      <section class="panel"><h2>${junto(T.identificacao)}</h2>
        <p>${junto(T.email)} <strong>${esc(c.email ?? '')}</strong></p>
        <label class="field"><span>${junto(T.nome)}</span><input name="nome" maxlength="200" value="${esc(d.nome)}" placeholder="${junto(T.nomePlaceholder)}" ${c.cadastro && c.nome ? 'readonly' : ''} required></label>
        <label class="field"><span>${junto(T.numero)}</span><input name="numero_usp" inputmode="numeric" maxlength="15" value="${esc(d.numero)}" placeholder="${junto(T.numeroPlaceholder)}" ${c.numero_usp ? 'readonly' : ''} required></label>
      </section>
      <section class="panel"><h2>${junto(T.tipo)}</h2>
        <label class="field"><input type="radio" name="modalidade" value="INCLUSAO" ${d.modalidade !== 'EXCLUSAO' ? 'checked' : ''}> ${junto(T.inclusao)}</label>
        <label class="field"><input type="radio" name="modalidade" value="EXCLUSAO" ${d.modalidade === 'EXCLUSAO' ? 'checked' : ''}> ${junto(T.exclusao)}</label>
      </section>
      <section class="panel"><h2>${junto(T.disciplinas)}</h2>
        ${d.modalidade === 'EXCLUSAO' ? caixas : `${linhas}${btn(junto(T.adicionar), 'adicionar')}`}
        ${(c.pendentes_inclusao ?? []).length && d.modalidade !== 'EXCLUSAO' ? `<p>${junto(T.jaEmAnalise)}: ${esc(c.pendentes_inclusao.join(', '))}</p>` : ''}
        <label class="field"><span>${junto(T.observacoes)}</span><textarea name="observacoes" maxlength="2000" placeholder="${junto(T.notasPlaceholder)}">${esc(d.observacoes ?? '')}</textarea></label>
        <p>${T.ajuda.pt} ${T.ajuda.en}</p>
      </section>
      <div class="form-footer">${btn(aberto ? junto(T.enviar) : junto(T.fechado), 'enviar', aberto && !s.busy ? '' : 'disabled')}</div>
    </fieldset></form>`;
}

function renderEquipe(s) {
  const c = s.context;
  const aba = s.aba ?? 'INCLUSAO';
  const contagem = `${c.inclusao_alunos ?? c.inclusao ?? 0} alunos na inclusão, ${c.inclusao ?? 0} disciplinas; ${c.exclusao_alunos ?? c.exclusao ?? 0} alunos na exclusão, ${c.exclusao ?? 0} disciplinas.`;
  const pedidos = (c.pedidos ?? []).map((p) => `<article class="panel"><h3>${esc(p.nome ?? 'Sem nome')}</h3><p>Nº USP ${p.numero_usp ? nuspCopiavel(p.numero_usp) : '—'} · ${esc(p.email)}</p><p>Protocolo / Protocol <span class="mono">${esc(p.protocolo ?? p.id)}</span></p><p>${codigosCopiaveis((p.disciplinas ?? []).filter((d) => d.situacao === 'PENDENTE').map((d) => d.codigo + (d.turma ? ' — turma ' + d.turma : '')).join('; '))}</p><p>${esc(data(p.recebido_em))}${p.nomes_divergentes ? ' · Nome ou Nº USP divergente neste e-mail / Conflicting name or USP number' : ''}${p.identificacao === 'PENDENTE' ? ' · Identificação não confirmada no cadastro / Identity not confirmed' : ''}</p>${btn('Decidir / Decide', 'abrir', `data-id="${esc(p.id)}"`)}</article>`).join('') || '<p>Nenhum pendente nesta aba. / Nothing pending on this tab.</p>';
  const alunos = (c.alunos ?? []).map((a) => `<article class="panel"><h3>${esc(a.nome ?? '')}</h3><p>Nº USP ${a.numero_usp ? nuspCopiavel(a.numero_usp) : '—'} · ${esc(a.email)} · ${a.quantidade} disciplina(s)</p><ul>${(a.disciplinas ?? []).map((d) => `<li>${esc(d.protocolo ?? '')} · ${esc(d.modalidade)} · ${codigosCopiaveis(d.codigo)} · ${esc(d.situacao)}${d.motivo ? ' · ' + esc(d.motivo) : ''}</li>`).join('')}</ul></article>`).join('') || '<p>Nenhum concluído encontrado. / No completed requests.</p>';
  const ficha = s.ficha ? renderFicha(s) : '';
  return `${aviso(s)}${ok(s)}<section class="panel"><header class="panel-head"><div><h2>Matrícula dos intercambistas / Exchange enrollment</h2><p>${esc(contagem)}</p></div>${btn('Atualizar / Refresh', 'carregar')}</header>
    <div class="b7-actions" role="tablist">${btn('Inclusões pendentes / Pending additions', 'aba', `data-aba="INCLUSAO" ${aba === 'INCLUSAO' ? 'aria-current="page"' : ''}`)}${btn('Exclusões pendentes / Pending removals', 'aba', `data-aba="EXCLUSAO" ${aba === 'EXCLUSAO' ? 'aria-current="page"' : ''}`)}${btn('Concluídos / Completed', 'aba', `data-aba="CONCLUIDOS" ${aba === 'CONCLUIDOS' ? 'aria-current="page"' : ''}`)}</div>
    ${aba === 'CONCLUIDOS' ? `<form data-mix-busca><label class="field"><span>Buscar nome, Nº USP ou e-mail / Search</span><input name="termo" minlength="2" value="${esc(s.termo ?? '')}"></label>${btn('Buscar / Search', 'buscar')}</form>${alunos}` : pedidos}
  </section>${ficha}`;
}

function renderFicha(s) {
  const f = s.ficha;
  const itens = (f.disciplinas ?? []).map((d) => `<fieldset><legend>${codigosCopiaveis(d.codigo)}${d.turma ? ' — turma ' + esc(d.turma) : ''}</legend>${d.situacao === 'PENDENTE' ? `<label><input type="radio" name="decisao-${d.ordem}" value="DEFERIDO"> ${f.modalidade === 'EXCLUSAO' ? 'Excluir / Remove' : 'Incluir / Add'}</label> <label><input type="radio" name="decisao-${d.ordem}" value="INDEFERIDO"> ${f.modalidade === 'EXCLUSAO' ? 'Não excluir / Do not remove' : 'Não incluir / Do not add'}</label><label class="field"><span>Motivo / Reason</span><input name="motivo-${d.ordem}" maxlength="500"></label>` : `<p>${esc(d.situacao)}${d.motivo ? ' · ' + esc(d.motivo) : ''}</p>`}</fieldset>`).join('');
  return `<dialog class="panel" open data-mix-dialog aria-labelledby="mix-dialog-title"><h2 id="mix-dialog-title">${esc(f.nome ?? '')}</h2><p>Protocolo / Protocol <span class="mono">${esc(f.protocolo ?? '')}</span> · ${esc(f.email ?? '')}</p>${f.observacoes ? `<p>${esc(f.observacoes)}</p>` : ''}<form data-mix-decisao>${itens}<div class="form-footer">${btn('Salvar / Save', 'salvar')}${btn('Fechar / Close', 'fechar')}</div></form></dialog>`;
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
  async function salvar() {
    const form = host.querySelector('[data-mix-decisao]');
    if (!form || !s.ficha || s.busy) return;
    const decisoes = [];
    for (const item of s.ficha.disciplinas ?? []) {
      if (item.situacao !== 'PENDENTE') continue;
      const resultado = form.querySelector(`[name="decisao-${item.ordem}"]:checked`)?.value;
      if (!resultado) continue;
      const motivo = form.querySelector(`[name="motivo-${item.ordem}"]`)?.value ?? '';
      decisoes.push({ ordem: item.ordem, resultado, ...(resultado === 'INDEFERIDO' ? { motivo } : {}) });
    }
    if (!decisoes.length) { s.erro = 'Marque ao menos uma disciplina. / Mark at least one course.'; paint(); return; }
    const stamp = geracao;
    s.busy = true; s.erro = ''; paint();
    try {
      const r = await api.operacao('MIX.DECISOES.SALVAR', { id: s.ficha.id, versao: s.ficha.versao, decisoes });
      if (stamp !== geracao) return;
      s.ficha = null; s.ok = r.resultado?.avisos ? 'Decisão registrada e aviso colocado na fila. / Decision saved and notice queued.' : 'Decisão registrada. / Decision saved.';
      globalThis.dispatchEvent?.(new Event('gradip-atendimento-alterado'));
      await carregar();
    } catch (e) { if (stamp === geracao) s.erro = e.message; }
    finally { if (stamp === geracao) { s.busy = false; paint(); } }
  }
  return {
    operacaoPendente: () => Boolean(s.busy),
    montar(el, papel = 'aluno') {
      if (host === el && modo === papel) return;
      abort?.abort(); geracao += 1; host = el; modo = papel;
      if (!host) return;
      s = { carregando: true, draft: { modalidade: 'INCLUSAO', disciplinas: [{ codigo: '', turma: '' }], excluir: [] }, aba: 'INCLUSAO', termo: '' };
      abort = new AbortController();
      const o = { signal: abort.signal };
      host.addEventListener('click', (e) => {
        const b = e.target.closest('[data-mix]');
        if (!b || !host.contains(b)) return;
        const a = b.dataset.mix;
        if (a === 'carregar') void carregar();
        else if (a === 'adicionar' && (s.draft.disciplinas ?? []).length < LIMITE_DISCIPLINAS) { lerAluno(host.querySelector('[data-mix-form]')); s.draft.disciplinas.push({ codigo: '', turma: '' }); onDirty(true); paint(); }
        else if (a === 'remover') { lerAluno(host.querySelector('[data-mix-form]')); s.draft.disciplinas = s.draft.disciplinas.filter((_, i) => i !== Number(b.dataset.linha)); if (!s.draft.disciplinas.length) s.draft.disciplinas = [{ codigo: '', turma: '' }]; paint(); }
        else if (a === 'enviar') void enviar();
        else if (a === 'novo') { s.recibo = null; paint(); }
        else if (a === 'aba') { s.aba = b.dataset.aba; s.ficha = null; s.termo = ''; void carregar(); }
        else if (a === 'abrir') void (async () => { try { s.ficha = (await api.operacao('MIX.PEDIDO.ABRIR', { id: b.dataset.id })).resultado; s.erro = ''; paint(); host.querySelector('[data-mix-dialog]')?.focus(); } catch (err) { s.erro = modo === 'aluno' ? mensagemAluno(err.codigo) : err.message; paint(); } })();
        else if (a === 'fechar') { s.ficha = null; paint(); }
        else if (a === 'salvar' || a === 'buscar') { if (a === 'buscar') s.termo = host.querySelector('[name="termo"]')?.value ?? ''; if (a === 'salvar') void salvar(); else void carregar(); }
      }, o);
      host.addEventListener('change', (e) => { if (e.target.name === 'modalidade') { s.draft.modalidade = e.target.value; paint(); } }, o);
      host.addEventListener('keydown', (e) => { if (e.key === 'Escape' && s.ficha) { s.ficha = null; paint(); } }, o);
      host.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.matches('[data-mix-decisao]')) void salvar(); else if (e.target.matches('[data-mix-busca]')) { s.termo = e.target.termo?.value ?? ''; void carregar(); } else void enviar(); }, o);
      void carregar();
    },
  };
}
