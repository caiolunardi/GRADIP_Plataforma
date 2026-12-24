// Grade horária (B11), recorte das teóricas: telas do docente, da secretaria
// do departamento e do Serviço de Graduação. As regras do horário são as
// mesmas do Worker (shared/grade-horaria/regras.mjs): a tela avisa na hora
// e não apaga o que foi digitado; o servidor confere de novo ao gravar.
import { esc } from '../ui/escape.js';
import {codigoCopiavel} from '../ui/copiar.js';
import { montarLoginGoogle } from '../ui/google-login.js';
import { captureFocus, restoreFocus } from '../ui/focus.js';
import { criarClienteTrt, trtConfig } from './trancamento-total.js';
import * as R from '../../shared/grade-horaria/regras.mjs';

export const PAPEL_DA_ROTA = Object.freeze({ 'fluxo-grade-docente': 'docente', 'fluxo-grade': 'secretaria', 'fluxo-grade-consolidacao': 'graduacao' });
const CONSULTA = { docente: 'GH.DOCENTE.CONSULTAR', secretaria: 'GH.DEPARTAMENTO.CONSULTAR', graduacao: 'GH.GRADUACAO.CONSULTAR' };
const GRAVAR = { docente: 'GH.FICHA.SALVAR', secretaria: 'GH.CONFERENCIA.SALVAR', graduacao: 'GH.TURMA.SALVAR' };
// Operações em que o mestre pode agir "como" outra pessoa (ver como, 07/12/2026).
const COM_COMO = new Set(['GH.DOCENTE.CONSULTAR', 'GH.PARTICIPACAO.SALVAR', 'GH.FICHA.SALVAR', 'GH.DEPARTAMENTO.CONSULTAR', 'GH.CONFERENCIA.SALVAR', 'GH.MINISTRANTE.SALVAR', 'GH.ENTREGA.ENVIAR']);
export const comComo = (codigo, dados, como) => (como && COM_COMO.has(codigo) ? { ...dados, como } : dados);
export const ghHost = (papel) => `<section data-gh-host data-papel="${esc(papel)}" aria-label="Grade horária"><p role="status">Carregando a grade horária…</p></section>`;

export const MENSAGENS = Object.freeze({
  SESSAO_AUSENTE: 'Entre com sua conta para continuar.', SESSAO_INVALIDA: 'Sua sessão terminou. Entre novamente.',
  ACESSO_NAO_LIBERADO: 'Esta tela não foi liberada para o seu perfil. Procure o Serviço de Graduação.',
  FORA_DO_ESCOPO: 'Esta turma ou ação não está no seu escopo (departamento ou ministrante).', PERFIL_SEM_OPERACAO: 'Sua conta não tem permissão para esta ação.',
  SEM_DEPARTAMENTO: 'Sua conta não tem vínculo ativo com um departamento para esta tela.',
  CICLO_NAO_LIBERADO: 'A grade deste semestre ainda não foi liberada aos departamentos.',
  ENTREGA_JA_ENVIADA: 'O departamento já encaminhou a grade. Agora ela é somente para consulta; correções passam pelo Serviço de Graduação.',
  VERSAO_SUPERADA: 'Outra pessoa alterou esta disciplina enquanto você editava. O que você digitou foi mantido; confira a versão atual antes de salvar de novo.',
  GRADE_ALTERADA: 'A grade mudou desde que você abriu esta tela. Atualize e confira de novo.',
  TURMA_OBRIGATORIA: 'O horário e as vagas de Psicologia das obrigatórias são definidos pelo Serviço de Graduação.',
  VER_COMO_SO_MESTRE: 'Só o administrador pode usar o “ver como”.',
  TURMA_NAO_TEORICA: 'Disciplinas práticas seguem fluxo próprio, depois das teóricas.',
  HORARIO_DA_GRADUACAO: 'Este horário foi autorizado pela CG e só o Serviço de Graduação pode alterá-lo.',
  PRAZO_ENCERRADO: 'O prazo de envio terminou. Procure o Serviço de Graduação para prorrogação.',
  PENDENCIAS_NO_DEPARTAMENTO: 'Ainda há disciplinas pendentes no departamento. Resolva as pendências listadas antes de encaminhar.',
  DEPARTAMENTO_SEM_TURMAS: 'Não há disciplinas teóricas do departamento neste semestre.',
  CICLO_JA_EXISTE: 'Já existe grade para este semestre.', CICLO_HISTORICO: 'Grade histórica não é liberada aos departamentos; ela serve de prévia para o ano seguinte.',
  CICLO_JA_LIBERADO: 'A grade já foi liberada; inclua disciplinas só durante a preparação.', DISCIPLINA_JA_NA_GRADE: 'Esta disciplina já está na grade.', DISCIPLINA_FORA_DA_ESTRUTURA: 'A disciplina não está na Estrutura Curricular (ou foi excluída).', ESTRUTURA_SEM_DISCIPLINAS: 'A Estrutura Curricular não tem disciplinas marcadas para a grade neste semestre.',
  TURMA_FECHADA: 'Esta turma está fechada. Reabra antes de alterar.', TURMA_NAO_FECHADA: 'Esta turma não está fechada. Atualize a tela.', TURMA_NAO_OFERECIDA: 'Só dá para fechar uma turma que está sendo oferecida.',
  GRADE_JA_PUBLICADA: 'A grade já foi publicada; altere as turmas uma a uma.', NADA_A_CARREGAR: 'A grade dos departamentos já está carregada.', SEM_PLANILHA: 'Não há grade dos departamentos para este semestre.',
  GRADE_SEM_HORARIOS: 'Ainda não há disciplina oferecida com horário para publicar.', GRADE_NAO_PUBLICADA: 'Esta grade não está publicada. Atualize a tela.',
  PREPARACAO_INCOMPLETA: 'A preparação ainda tem pendências (modalidade, horário ou vagas das obrigatórias).',
  PRAZO_NO_PASSADO: 'Escolha um dia e uma hora de prazo no futuro.', PRAZO_NAO_PRORROGA: 'A prorrogação precisa ser para um momento posterior ao prazo atual.',
  PRATICA_SEM_HORARIO: 'Disciplina prática não recebe dia e horário neste fluxo.', VAGAS_NAO_REGISTRADAS: 'Marque “turma aberta” só depois de registrar as vagas.',
  MINISTRANTE_SEM_VINCULO_DOCENTE: 'Um dos ministrantes escolhidos não tem vínculo docente ativo.',
  SEM_HORARIO: 'Falta informar o dia e o horário.', ENCONTROS_DEMAIS: 'Use no máximo 5 encontros semanais.', ENCONTRO_INVALIDO: 'Um dos encontros está incompleto.',
  FORA_DA_JANELA: 'A aula precisa caber inteira em 08h–12h ou 13h30–18h.', SEGUNDA_RESERVADA: 'Segunda das 13h30 às 18h fica reservada para reuniões institucionais.',
  ENCONTROS_SOBREPOSTOS: 'Dois encontros da mesma disciplina se sobrepõem.', CONFLITO_OBRIGATORIA: 'O horário cruza uma obrigatória do mesmo semestre ideal da Formação de Psicólogo.',
  SEM_CREDITOS_AULA: 'A disciplina está sem créditos-aula na Estrutura Curricular.', DURACAO_DIFERENTE: 'A soma dos encontros precisa ser igual às horas dos créditos-aula.',
  CAMPO_INVALIDO: 'Confira os campos preenchidos.', TURMA_INEXISTENTE: 'A disciplina não foi encontrada. Atualize a tela.',
});
const mensagem = (e) => MENSAGENS[e?.codigo] ?? `${e?.message ?? 'Não foi possível concluir. Tente novamente.'}${e?.codigo ? ` (código ${e.codigo})` : ''}`;
const data = (v) => (v ? new Date(v).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '');
const dia = (v) => (v ? new Date(v).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '');
// Prazo com dia e hora (07/12/2026), sempre no horário de São Paulo.
export const prazoTexto = (v) => (v ? `${dia(v)} às ${new Date(v).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' })}` : '');
const btn = (rotulo, acao, extra = '', classe = 'btn-secondary') => `<button type="button" class="btn ${classe}" data-gh="${acao}" ${extra}>${rotulo}</button>`;
const periodo = (c) => (c ? `${c.ano}/${c.semestre}` : '');
const tipo = (t) => (t.tipo ? R.TIPOS[t.tipo] : 'Outros cursos');
const horarios = (t) => ((t.encontros ?? []).length ? t.encontros.map(R.horario).join(' e ') : 'sem horário');
const nomes = (t) => (t.ministrantes ?? []).map((m) => m.nome + (m.departamento ? ` (${m.departamento})` : '')).join(', ');
const INICIOS = R.JANELAS.flatMap(([i, f]) => { const l = []; for (let m = i; m < f; m += 30) l.push(m); return l; });
const FINS = R.JANELAS.flatMap(([i, f]) => { const l = []; for (let m = i + 30; m <= f; m += 30) l.push(m); return l; });

function aviso(s) {
  return `${s.erro ? `<div class="notice notice-warning" role="alert" tabindex="-1" data-gh-erro>${esc(s.erro)}</div>` : ''}${s.ok ? `<p class="notice notice-info" role="status" tabindex="-1" data-gh-ok>${esc(s.ok)}</p>` : ''}`;
}
function cabecalho(c, papel) {
  if (!c.ciclo) return `<section class="panel"><h2>Grade horária</h2><p>${papel === 'graduacao' ? 'Nenhum semestre criado ainda.' : 'A grade do próximo semestre ainda não foi liberada aos departamentos.'}</p>${btn('Atualizar', 'carregar')}</section>`;
  const prazo = c.ciclo.prazo_envio ? `Prazo de envio: ${prazoTexto(c.ciclo.prazo_envio)} (horário de Brasília).` : '';
  const dep = c.departamento ? ` · ${esc(c.departamento.sigla)}` : '';
  const enviado = papel === 'secretaria' ? (c.entrega ? `<p class="notice notice-info">Encaminhada em ${esc(data(c.entrega.enviada_em))} por ${esc(c.entrega.enviada_por ?? '')}. A grade do departamento agora é somente para consulta.</p>` : '')
    : papel === 'docente' && c.enviado ? '<p class="notice notice-info">O departamento já encaminhou a grade. As fichas agora são somente para consulta.</p>' : '';
  const estado = papel === 'graduacao' && c.publicacao?.vigente && !c.ciclo.historico ? 'Em vigor: publicada para os alunos.' : c.ciclo.historico ? 'Grade histórica (já realizada): serve de prévia para o mesmo semestre do ano seguinte e não é liberada aos departamentos.' : c.ciclo.situacao === 'LIBERADO' ? 'Liberada aos departamentos.' : 'Em preparação pelo Serviço de Graduação.';
  return `<section class="panel gh-cabecalho"><header class="panel-head"><div><h2>Grade horária ${esc(periodo(c.ciclo))}${dep}</h2><p>${estado} ${esc(prazo)}</p></div>${btn('Atualizar', 'carregar')}</header>${enviado}</section>`;
}

// ---------- quadro (grade visual) ----------
export function renderQuadro(quadro, { semestre = '', destaque = null } = {}) {
  const lista = quadro.filter((t) => !semestre || String(t.periodo_psicologo ?? t.periodo_ideal ?? '') === String(semestre));
  const semestres = [...new Set(quadro.map((t) => t.periodo_psicologo ?? t.periodo_ideal).filter(Number.isInteger))].sort((a, b) => a - b);
  const colunas = Object.entries(R.DIAS).map(([d, nome]) => {
    const blocos = lista.flatMap((t) => t.encontros.filter((e) => e.dia === Number(d)).map((e) => ({ t, e }))).sort((a, b) => a.e.inicio - b.e.inicio || a.t.codigo.localeCompare(b.t.codigo));
    const itens = blocos.map(({ t, e }) => `<li class="gh-bloco ${R.ehObrigatoria(t) ? 'gh-obrigatoria' : 'gh-optativa'}${t.id === destaque ? ' gh-destaque' : ''}"><strong>${R.hora(e.inicio)}–${R.hora(e.fim)}</strong> ${codigoCopiavel(t.codigo)} ${esc(t.nome)}<br><small>${esc(tipo(t))}${t.periodo_psicologo ? ` · ${t.periodo_psicologo}º sem. Psicólogo` : t.periodo_ideal ? ` · ${t.periodo_ideal}º sem.` : ''}${t.departamento ? ` · ${esc(t.departamento)}` : ''}</small></li>`).join('');
    return `<section class="gh-dia" aria-label="${nome}"><h4>${nome}</h4>${itens ? `<ul>${itens}</ul>` : '<p class="muted">Sem aulas.</p>'}</section>`;
  }).join('');
  const filtro = `<label class="field gh-filtro"><span>Semestre ideal</span><select data-gh-semestre><option value="">Todos</option>${semestres.map((n) => `<option value="${n}" ${String(n) === String(semestre) ? 'selected' : ''}>${n}º semestre</option>`).join('')}</select></label>`;
  return `<section class="panel" aria-labelledby="gh-quadro-titulo"><h3 id="gh-quadro-titulo">Grade visual</h3><p>Obrigatórias e optativas teóricas com horário (oferta provisória). Segunda das 13h30 às 18h é reservada.</p>${filtro}<div class="gh-quadro">${colunas}</div></section>`;
}

// ---------- ficha (edição) ----------
export function rascunhoDe(t) {
  return { turma_id: t.id, versao: t.versao, oferta: t.oferta ?? '', justificativa: t.justificativa ?? '', encontros: (t.encontros ?? []).map((e) => ({ ...e })), vagas: { ...t.vagas }, conforme: Boolean(t.vagas_conforme_anterior),
    modalidade: t.modalidade ?? '', excecao_cg: Boolean(t.excecao_cg), excecao_cg_registro: t.excecao_cg_registro ?? '', turma_aberta: Boolean(t.turma_aberta), ministrantes: (t.ministrantes ?? []).map((m) => m.pessoa_id) };
}
const completos = (lista) => lista.filter((e) => Number.isInteger(e.dia) && Number.isInteger(e.inicio) && Number.isInteger(e.fim));
// Problemas do rascunho, com as mesmas regras do servidor.
export function problemasDoRascunho(t, r, todas, papel, { historico = false } = {}) {
  const turma = { ...t, modalidade: r.modalidade || t.modalidade };
  if (!R.ehTeorica(turma)) return [];
  if (papel !== 'graduacao' && R.ehObrigatoria(t)) return []; // horário da Graduação, não editável aqui
  if (r.oferta === 'NAO_OFERECIDA' && R.ehOptativa(turma)) return [];
  if (!r.encontros.length) return [];
  if (completos(r.encontros).length !== r.encontros.length) return [{ codigo: 'ENCONTRO_INVALIDO', mensagem: 'Complete o dia, o início e o fim de cada encontro ou retire o encontro vazio.' }];
  if (historico) return []; // grade já realizada: registra o que aconteceu
  const excecaoCg = papel === 'graduacao' ? r.excecao_cg : Boolean(t.excecao_cg);
  // Horário gravado que só passou a cruzar uma obrigatória porque ela mudou
  // depois fica como está (07/12/2026): não impede salvar o resto.
  const mudou = JSON.stringify(completos(r.encontros)) !== JSON.stringify(t.encontros ?? []) || turma.modalidade !== t.modalidade || excecaoCg !== Boolean(t.excecao_cg);
  // Para a Graduação, horário que não mudou não é revalidado (24/12/2026).
  if (papel === 'graduacao' && !mudou) return [];
  return R.problemasDoHorario(turma, completos(r.encontros), todas, { excecaoCg, exigirDuracao: R.ehOptativa(turma) }).filter((p) => mudou || p.codigo !== 'CONFLITO_OBRIGATORIA');
}
const opcoes = (lista, valor, rotulo) => `<option value="">—</option>${lista.map((v) => `<option value="${v}" ${v === valor ? 'selected' : ''}>${rotulo(v)}</option>`).join('')}`;

export function renderFicha(s, papel) {
  const c = s.dados, t = c.turmas.find((x) => x.id === s.aberta), r = s.rascunho;
  if (!t || !r) return '';
  const grad = papel === 'graduacao', obrig = R.ehObrigatoria(t), modalidade = r.modalidade || t.modalidade;
  const editavelHorario = grad || (!obrig && !(t.excecao_cg && !grad));
  const naoOferta = !obrig && r.oferta === 'NAO_OFERECIDA';
  const problemas = problemasDoRascunho(t, r, c.turmas ?? [], papel, { historico: Boolean(c.ciclo?.historico) });
  const exigida = R.duracaoExigida(t);
  const soma = completos(r.encontros).reduce((n, e) => n + e.fim - e.inicio, 0);
  const linhas = r.encontros.map((e, i) => `<div class="field-grid gh-encontro" data-linha="${i}">
    <label class="field"><span>Dia</span><select name="dia" data-linha="${i}" ${editavelHorario ? '' : 'disabled'}>${opcoes([1, 2, 3, 4, 5], e.dia, (d) => R.DIAS[d])}</select></label>
    <label class="field"><span>Início</span><select name="inicio" data-linha="${i}" ${editavelHorario ? '' : 'disabled'}>${opcoes(INICIOS, e.inicio, R.hora)}</select></label>
    <label class="field"><span>Fim</span><select name="fim" data-linha="${i}" ${editavelHorario ? '' : 'disabled'}>${opcoes(FINS, e.fim, R.hora)}</select></label>
    ${editavelHorario ? btn('Retirar encontro', 'retirar-encontro', `data-linha="${i}"`) : ''}</div>`).join('');
  const sugestoes = (s.sugestoes ?? []).map((x) => btn(`${R.DIAS_CURTOS[x.dia]} ${R.hora(x.inicio)}–${R.hora(x.fim)}${x.optativas ? ` · cruza ${x.optativas} optativa(s)` : ''}`, 'usar-sugestao', `data-dia="${x.dia}" data-inicio="${x.inicio}" data-fim="${x.fim}"`)).join(' ');
  const horario = modalidade === 'PRATICA' ? '<p>Prática: sem dia e horário neste fluxo.</p>' : naoOferta ? '' : `<fieldset class="gh-horario"><legend>Dia e horário</legend>
    <p>${exigida ? `A soma dos encontros precisa ser ${exigida / 60} h (créditos-aula). Somados agora: ${soma / 60} h.` : 'Disciplina sem créditos-aula na Estrutura Curricular.'} Pode dividir em mais de um encontro (por exemplo, 2 h na terça e 2 h na quinta).</p>
    ${linhas || '<p class="muted">Sem horário.</p>'}
    ${editavelHorario ? `${r.encontros.length < R.LIMITE_ENCONTROS ? btn('Adicionar encontro', 'adicionar-encontro') : ''}
    <div class="field-grid"><label class="field"><span>Sugerir no dia</span><select name="sugerir_dia"><option value="">Qualquer dia</option>${[1, 2, 3, 4, 5].map((d) => `<option value="${d}" ${String(s.sugerirDia ?? '') === String(d) ? 'selected' : ''}>${R.DIAS[d]}</option>`).join('')}</select></label>
    <label class="field"><span>A partir de</span><select name="sugerir_hora"><option value="">Qualquer hora</option>${INICIOS.map((m) => `<option value="${m}" ${String(s.sugerirHora ?? '') === String(m) ? 'selected' : ''}>${R.hora(m)}</option>`).join('')}</select></label>${btn('Sugerir horários', 'sugerir')}</div>
    ${s.sugestoes ? (sugestoes ? `<div class="gh-sugestoes" role="group" aria-label="Sugestões">${sugestoes}</div>` : '<p>Nenhum horário livre com esses filtros.</p>') : ''}` : ''}
    ${problemas.length ? `<ul class="notice notice-warning" role="alert" data-gh-problemas>${problemas.map((p) => `<li>${esc(p.mensagem)}</li>`).join('')}</ul>` : ''}
  </fieldset>`;
  const extra = (k) => R.PUBLICOS_EXTRAS.includes(k);
  const vagaCampo = ([k, rotulo]) => `<label class="field"><span>Vagas: ${rotulo}${extra(k) ? ' (opcional)' : grad && obrig ? '' : ' *'}</span><input name="vaga_${k}" inputmode="numeric" pattern="[0-9]*" maxlength="3" value="${r.vagas?.[k] ?? ''}" ${r.conforme ? 'disabled' : ''}></label>`;
  const anterior = t.anterior ? `<p>Oferecimento anterior (${esc(t.anterior.periodo.slice(0, 4))}/${esc(t.anterior.periodo.slice(4))}): ${(t.anterior.encontros ?? []).length ? `${esc(t.anterior.encontros.map(R.horario).join(' e '))}; ` : ''}${R.PUBLICOS.map(([k, rot]) => `${rot} ${t.anterior.vagas[k] ?? '—'}`).join(' · ')}.</p>` : '';
  const publicos = obrig && !grad ? R.PUBLICOS.filter(([k]) => extra(k)) : R.PUBLICOS;
  const total = obrig && !grad ? { ...r.vagas, psicologia: t.vagas.psicologia } : r.vagas;
  const capacidade = r.conforme ? '' : R.avisoCapacidade(total);
  const vagas = naoOferta ? '' : `<fieldset><legend>${obrig && !grad ? 'Vagas para outros públicos (opcional)' : 'Vagas'}</legend>${anterior}
    <p class="muted">Vagas para livres USP, intercambistas e 60+ são opcionais: em branco, não há oferta para esse público.</p><div class="field-grid">${publicos.map(vagaCampo).join('')}</div>
    <p class="notice notice-warning" role="status" data-gh-capacidade ${capacidade ? '' : 'hidden'}>${esc(capacidade)}</p>
    ${obrig ? '' : `<label class="field"><input type="checkbox" name="conforme" ${r.conforme ? 'checked' : ''}> Definir vagas conforme oferecimento anterior</label><p class="muted">Com esta marcação as vagas ficam em branco; o Serviço de Graduação confere o oferecimento anterior e registra as vagas.</p>`}</fieldset>`;
  const oferta = obrig ? (grad ? '' : `<p>Obrigatória: horário e ${t.vagas.psicologia ?? '—'} vagas de Psicologia definidos pelo Serviço de Graduação. Se quiser, ofereça vagas a outros públicos.</p>`) : `<fieldset><legend>Será oferecida neste semestre?</legend>
    <label class="field"><input type="radio" name="oferta" value="OFERECIDA" ${r.oferta === 'OFERECIDA' ? 'checked' : ''}> Sim</label>
    <label class="field"><input type="radio" name="oferta" value="NAO_OFERECIDA" ${r.oferta === 'NAO_OFERECIDA' ? 'checked' : ''}> Não</label>
    ${naoOferta ? `<label class="field"><span>Justificativa da não oferta *</span><textarea name="justificativa" maxlength="${R.LIMITE_JUSTIFICATIVA}">${esc(r.justificativa)}</textarea></label>` : ''}</fieldset>`;
  const graduacao = grad ? `<fieldset><legend>Serviço de Graduação</legend>
    <label class="field"><span>Modalidade</span><select name="modalidade">${opcoes(['TEORICA', 'PRATICA'], r.modalidade, (v) => (v === 'TEORICA' ? 'Teórica' : 'Prática'))}</select></label>
    <label class="field"><input type="checkbox" name="excecao_cg" ${r.excecao_cg ? 'checked' : ''}> Horário na segunda à tarde autorizado pela CG</label>
    ${r.excecao_cg ? `<label class="field"><span>Registro da autorização</span><input name="excecao_cg_registro" maxlength="300" value="${esc(r.excecao_cg_registro)}"></label>` : ''}
    <label class="field"><span>Ministrantes</span><select name="ministrantes" multiple size="6">${(c.docentes ?? []).map((d) => `<option value="${esc(d.pessoa_id)}" ${r.ministrantes.includes(d.pessoa_id) ? 'selected' : ''}>${esc(d.nome)}${d.departamento ? ` (${esc(d.departamento)})` : ''}</option>`).join('')}</select></label>
    <label class="field"><input type="checkbox" name="turma_aberta" ${r.turma_aberta ? 'checked' : ''}> Turma aberta no Júpiter</label></fieldset>` : '';
  const sugerido = r.sugerido && !naoOferta ? `<p class="notice notice-info" role="status" data-gh-sugerido>Preenchemos o horário e as vagas do oferecimento anterior como sugestão. Confira, mude o que precisar e salve; nada fica gravado antes disso.</p>` : '';
  const conflito = s.conflito ? `<div class="notice notice-warning" role="alert">Versão atual gravada: ${esc(horarios(t))}; vagas ${R.PUBLICOS.map(([k, rot]) => `${rot} ${t.vagas[k] ?? '—'}`).join(', ')}${t.alterada_por ? `; alterada por ${esc(t.alterada_por)} em ${esc(data(t.alterada_em))}` : ''}. Salvar agora grava o que está na tela por cima dela.</div>` : '';
  const bloqueado = problemas.length > 0 || s.busy;
  return `<dialog class="panel gh-ficha" open tabindex="-1" data-gh-ficha aria-labelledby="gh-ficha-titulo"><h2 id="gh-ficha-titulo">${codigoCopiavel(t.codigo)} ${esc(t.nome)}</h2>
    <p>${esc(tipo(t))}${t.periodo_psicologo ? ` · ${t.periodo_psicologo}º semestre (Psicólogo)` : t.periodo_ideal ? ` · ${t.periodo_ideal}º semestre` : ''} · ${t.creditos_aula ?? '—'} créditos-aula · ${esc(t.departamento ?? R.ROTULO_GRUPO[t.grupo] ?? '')}</p>
    <p>Ministrantes: ${esc(nomes(t) || 'nenhum')}</p>${(t.avisos ?? []).map((a) => `<p class="notice notice-info">${esc(a)}</p>`).join('')}${conflito}
    <form data-gh-form novalidate><fieldset ${s.busy ? 'disabled' : ''}>${oferta}${sugerido}${horario}${vagas}${graduacao}
    <div class="form-footer">${btn('Salvar', 'salvar', bloqueado ? 'disabled' : '', 'btn-primary')} ${btn('Fechar', 'fechar')}</div></fieldset></form></dialog>`;
}

// ---------- listas por papel ----------
function situacao(t, papel) {
  if (R.ehFechada(t)) return `Fechada em ${dia(t.fechada_em)}`;
  if (!R.ehTeorica(t)) return t.modalidade === 'PRATICA' ? 'Prática (fluxo próprio)' : 'Modalidade a definir';
  if (t.oferta === 'NAO_OFERECIDA') return 'Não será oferecida';
  const p = t.pendencias ?? [];
  if (R.ehInter(t) && !(t.ministrantes ?? []).length) return 'Sem ministrante (Serviço de Graduação)';
  if (p.length) return `${p.length} pendência(s)`;
  if (papel === 'graduacao' && t.consolidavel) return 'Recebida';
  return 'Completa';
}
// Turma que os alunos veem ou veriam: teórica oferecida, com horário.
const naGrade = (t) => !R.ehFechada(t) && R.ehTeorica(t) && t.oferta === 'OFERECIDA' && (t.encontros ?? []).length > 0;
function linhaTurma(t, papel, c, s) {
  const enviado = papel === 'secretaria' ? Boolean(c.entrega) : papel === 'docente' ? Boolean(c.enviado) : false;
  const acoes = [], fechada = R.ehFechada(t);
  if (papel === 'docente' && R.ehTeorica(t) && !enviado && !fechada) {
    acoes.push(t.ministro ? btn('Não vou ministrar', 'participar', `data-id="${esc(t.id)}" data-ministra="0"`) : btn('Vou ministrar', 'participar', `data-id="${esc(t.id)}" data-ministra="1"`));
    if (t.ministro && R.ehOptativa(t)) acoes.push(btn('Preencher ficha', 'abrir', `data-id="${esc(t.id)}"`, 'btn-primary'));
    if (t.ministro && R.ehObrigatoria(t)) acoes.push(btn('Vagas para outros públicos', 'abrir', `data-id="${esc(t.id)}"`));
  }
  if (papel === 'secretaria' && R.ehTeorica(t) && !enviado && !fechada && t.conferida_por_mim !== false) {
    if (R.ehOptativa(t)) acoes.push(btn('Conferir ficha', 'abrir', `data-id="${esc(t.id)}"`));
    if (R.ehObrigatoria(t)) acoes.push(btn('Vagas para outros públicos', 'abrir', `data-id="${esc(t.id)}"`));
    acoes.push(`<label class="field gh-inline"><span class="sr-only">Docente para ${esc(t.codigo)}</span><select data-gh-docente="${esc(t.id)}"><option value="">Incluir ministrante…</option>${(c.docentes ?? []).filter((d) => !(t.ministrantes ?? []).some((m) => m.pessoa_id === d.pessoa_id)).map((d) => `<option value="${esc(d.pessoa_id)}">${esc(d.nome)}</option>`).join('')}</select></label>`);
    for (const m of t.ministrantes ?? []) if (m.departamento_id === c.departamento?.id) acoes.push(btn(`Retirar ${esc(m.nome)}`, 'retirar-ministrante', `data-id="${esc(t.id)}" data-pessoa="${esc(m.pessoa_id)}"`));
  }
  if (papel === 'graduacao') {
    const id = `data-id="${esc(t.id)}" aria-label`;
    if (fechada) acoes.push(btn('Reabrir', 'reabrir', `${id}="Reabrir ${esc(t.codigo)}"${s.busy ? ' disabled' : ''}`));
    else {
      acoes.push(btn('Editar', 'abrir', `${id}="Editar ${esc(t.codigo)}"`));
      if (naGrade(t) && !c.ciclo?.historico) acoes.push(btn('Fechar turma', 'preparar-fechamento', `${id}="Fechar turma ${esc(t.codigo)}"`));
    }
  }
  const pend = (t.pendencias ?? []).length ? `<ul class="gh-pendencias">${t.pendencias.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : '';
  const aval = t.situacao470 && t.situacao470.departamentos.length ? `<small>Avais: ${t.situacao470.comAval.length} de ${t.situacao470.departamentos.length}${t.situacao470.pronta ? ' (completa)' : ''}</small>` : '';
  const detalhe = R.PUBLICOS.filter(([k]) => R.PUBLICOS_EXTRAS.includes(k) && Number(t.vagas?.[k]) > 0).map(([k, rot]) => `${t.vagas[k]} ${rot}`).join(', ');
  const vagas = (R.ehOptativa(t) && t.oferta === 'OFERECIDA') || R.ehObrigatoria(t) ? (t.vagas_conforme_anterior ? 'conforme oferecimento anterior' : `${R.vagasTotal(t.vagas)} vagas${detalhe ? ` (${t.vagas.psicologia ?? 0} Psicologia; ${detalhe})` : ''}`) : '';
  const lotada = !t.vagas_conforme_anterior && R.vagasTotal(t.vagas) > R.CAPACIDADE_CONFORTAVEL ? `<br><small class="gh-alerta">acima de ${R.CAPACIDADE_CONFORTAVEL}: confirmar sala</small>` : '';
  const avisos = (t.avisos ?? []).length ? `<ul class="gh-avisos">${t.avisos.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : '';
  const fechamento = fechada && papel === 'graduacao' && t.fechada_motivo ? `<br><small>${esc(t.fechada_motivo)}${t.fechada_por ? ` (${esc(t.fechada_por)})` : ''}</small>` : '';
  return `<tr data-gh-turma="${esc(t.id)}"${fechada ? ' class="gh-fechada"' : ''}><th scope="row">${codigoCopiavel(t.codigo)}<br>${esc(t.nome)}</th><td>${esc(tipo(t))}${t.periodo_psicologo ? `<br><small>${t.periodo_psicologo}º sem. Psicólogo</small>` : ''}</td>
    <td>${esc(R.ehTeorica(t) ? horarios(t) : '—')}${t.excecao_cg ? '<br><small>autorizado pela CG</small>' : ''}</td><td>${esc(nomes(t) || '—')}</td><td>${esc(vagas)}${lotada}${t.turma_aberta ? '<br><small>turma aberta</small>' : ''}</td>
    <td>${esc(situacao(t, papel))}${fechamento}${aval}${pend}${avisos}</td><td class="gh-acoes">${acoes.join(' ')}</td></tr>`;
}
function tabela(turmas, papel, c, s) {
  if (!turmas.length) return '<p>Nenhuma disciplina.</p>';
  const grupos = R.GRUPOS.map((g) => [g, turmas.filter((t) => t.grupo === g)]).filter(([, l]) => l.length);
  return grupos.map(([g, l]) => `<section class="gh-grupo"><h3>${esc(R.ROTULO_GRUPO[g])}</h3><div class="table-wrap"><table class="data-table"><thead><tr><th scope="col">Disciplina</th><th scope="col">Tipo</th><th scope="col">Horário</th><th scope="col">Ministrantes</th><th scope="col">Vagas</th><th scope="col">Situação</th><th scope="col">Ações</th></tr></thead>
    <tbody>${l.map((t) => linhaTurma(t, papel, c, s)).join('')}</tbody></table></div></section>`).join('');
}
function renderSecretaria(s) {
  const c = s.dados;
  const minhas = c.turmas.filter((t) => t.conferida_por_mim);
  const representa = c.turmas.filter((t) => R.ehInter(t) && !t.conferida_por_mim);
  const pendentes = minhas.filter((t) => R.ehTeorica(t) && t.pendencias.length).length;
  const envio = c.entrega ? '' : `<section class="panel"><h3>Encaminhar ao Serviço de Graduação</h3>
    <p>${pendentes ? `Há ${pendentes} disciplina(s) com pendência. O encaminhamento fica disponível quando todas estiverem completas.` : 'Todas as disciplinas do departamento estão completas.'} Depois do envio, a grade do departamento fica somente para consulta, inclusive para os docentes.</p>
    ${s.confirmarEnvio ? `<p class="notice notice-warning" role="alert">Confirma o encaminhamento de ${minhas.filter(R.ehTeorica).length} disciplina(s) teórica(s)?</p>${btn('Confirmar encaminhamento', 'enviar', s.busy ? 'disabled' : '', 'btn-primary')} ${btn('Cancelar', 'cancelar-envio')}`
      : btn('Encaminhar', 'preparar-envio', pendentes || s.busy ? 'disabled' : '', 'btn-primary')}</section>`;
  return `${cabecalho(c, 'secretaria')}${envio}<section class="panel"><h3>Disciplinas do departamento e 470 com docentes do departamento</h3>${tabela(minhas, 'secretaria', c, s)}</section>
    ${representa.length ? `<section class="panel"><h3>Outras interdepartamentais (470)</h3><p>Elas passam a ser conferidas pelo departamento quando um docente dele se declara ministrante.</p>${tabela(representa, 'secretaria', c, s)}</section>` : ''}
    ${renderQuadro(c.quadro, { semestre: s.semestre })}`;
}
function renderDocente(s) {
  const c = s.dados;
  const minhas = c.turmas.filter((t) => t.ministro), outras = c.turmas.filter((t) => !t.ministro);
  return `${cabecalho(c, 'docente')}<section class="panel"><h3>Disciplinas em que você é ministrante</h3><p>Marque “Vou ministrar” nas disciplinas que vai lecionar. Não marcar não significa não oferta. Nas optativas, preencha a ficha: oferta, horário e vagas. Nas obrigatórias, se quiser, ofereça vagas a livres USP, intercambistas e 60+.</p>${tabela(minhas, 'docente', c, s)}</section>
    <section class="panel"><h3>Demais disciplinas do departamento e 470</h3>${tabela(outras, 'docente', c, s)}</section>${renderQuadro(c.quadro, { semestre: s.semestre })}`;
}
// ---------- edição durante o semestre (GH-R16) ----------
const quando = (l) => (l?.length ? l.map(R.horario).join(' e ') : 'sem horário');
const gente = (l) => (l?.length ? l.join(', ') : 'sem ministrante');
export function textoDaMudanca(m) {
  if (m.situacao === 'ENTRA') return `entra na grade (${quando(m.agora.encontros)}; ${gente(m.agora.docentes)})`;
  if (m.situacao === 'SAI') return `sai da grade (era ${quando(m.antes.encontros)})`;
  const partes = [];
  if (quando(m.antes.encontros) !== quando(m.agora.encontros)) partes.push(`horário: de ${quando(m.antes.encontros)} para ${quando(m.agora.encontros)}`);
  if (gente(m.antes.docentes) !== gente(m.agora.docentes)) partes.push(`ministrantes: de ${gente(m.antes.docentes)} para ${gente(m.agora.docentes)}`);
  return partes.join('; ') || 'dados da disciplina atualizados';
}
// O que pode virar turma nova: fechadas, as da grade que não estão sendo
// oferecidas e as da Estrutura que ainda não estão nela.
export function opcoesDeAbertura(c) {
  const grupo = (rotulo, lista) => (lista.length ? `<optgroup label="${rotulo}">${lista.join('')}</optgroup>` : '');
  const op = (valor, x, extra = '') => `<option value="${esc(valor)}">${esc(x.codigo)} · ${esc(x.nome)}${extra ? ` (${esc(extra)})` : ''}</option>`;
  const fora = (c.turmas ?? []).filter((t) => !R.ehFechada(t) && !naGrade(t) && t.modalidade !== 'PRATICA');
  return grupo('Fechadas (reabrir como estavam)', (c.turmas ?? []).filter(R.ehFechada).map((t) => op(`reabrir:${t.id}`, t)))
    + grupo('Na grade, sem turma aberta', fora.map((t) => op(`turma:${t.id}`, t)))
    + grupo('Outras disciplinas da Estrutura', (c.incluiveis ?? []).map((x) => op(`disciplina:${x.disciplina_id}`, x, (x.motivo ?? '').toLocaleLowerCase('pt-BR'))));
}
function renderAbrir(s) {
  const opcoesAbrir = opcoesDeAbertura(s.dados);
  return `<section class="panel" data-gh-abrir><h3>Abrir turma</h3>${opcoesAbrir ? `<form class="field-grid"><label class="field"><span>Disciplina</span><select name="abrir"><option value="">—</option>${opcoesAbrir}</select></label>${btn('Abrir turma', 'abrir-turma', s.busy ? 'disabled' : '', 'btn-primary')}</form>
    <p class="muted">A ficha abre em seguida para o dia, o horário, os ministrantes e as vagas. Disciplina que não aparece aqui precisa ser cadastrada antes na Estrutura Curricular.</p>` : '<p>Todas as disciplinas da Estrutura já estão com turma aberta.</p>'}</section>`;
}
function renderFechamento(s) {
  const t = s.dados?.turmas?.find((x) => x.id === s.fechando);
  if (!t) return '';
  const publicada = Boolean(s.dados.publicacao?.vigente);
  return `<dialog class="panel gh-ficha" open tabindex="-1" data-gh-fechamento aria-labelledby="gh-fechamento-titulo"><h2 id="gh-fechamento-titulo">Fechar turma: ${esc(t.codigo)} ${esc(t.nome)}</h2>
    <p>${esc(horarios(t))} · ${esc(nomes(t) || 'sem ministrante')}</p>
    <p>A turma sai da grade, e a ficha fica guardada para reabrir.${publicada ? ' Os alunos veem a mudança quando você publicar de novo.' : ''}${t.turma_aberta ? ' Ela está marcada como aberta no Júpiter: feche lá também.' : ''}</p>
    <form><label class="field"><span>Motivo *</span><textarea name="motivo" maxlength="${R.LIMITE_MOTIVO}" required>${esc(s.motivo ?? '')}</textarea><small>Só o Serviço de Graduação vê.</small></label>
    <div class="form-footer">${btn('Confirmar fechamento', 'fechar-turma', s.busy ? 'disabled' : '', 'btn-primary')} ${btn('Cancelar', 'cancelar-fechamento')}</div></form></dialog>`;
}
// Grade que os departamentos preencheram na planilha (GH-R17).
function renderCarga(s) {
  const g = s.dados.carga;
  if (!g) return '';
  const lista = (titulo, l) => (l.length ? `<details><summary>${titulo} (${l.length})</summary><ul>${l.map((x) => `<li>${codigoCopiavel(x.codigo)} ${esc(x.nome)}: ${esc(x.motivo)}</li>`).join('')}</ul></details>` : '');
  return `<section class="panel" data-gh-carga><h3>Grade preenchida pelos departamentos</h3>
    <p>${g.aCarregar ? `A planilha dos departamentos tem ${g.total} disciplinas com horário; ${g.aCarregar} ainda não estão nesta grade.` : `Das ${g.total} disciplinas da planilha dos departamentos, ${g.iguais} estão nesta grade.`} O que você já preencheu aqui não é trocado. Confira e depois publique para os alunos.</p>
    ${lista('Não entram pela carga', g.fora)}${lista('Conferir', g.avisos)}
    ${g.aCarregar ? btn('Carregar a grade dos departamentos', 'carregar-planilha', s.busy ? 'disabled' : '', 'btn-primary') : ''}</section>`;
}
function renderGraduacao(s) {
  const c = s.dados;
  const ciclos = (c.ciclos ?? []).map((x) => `<option value="${esc(x.id)}" ${x.id === c.ciclo?.id ? 'selected' : ''}>${esc(x.periodo.slice(0, 4))}/${esc(x.periodo.slice(4))} · ${x.historico ? 'histórico' : x.situacao === 'LIBERADO' ? 'liberado' : 'em preparação'}</option>`).join('');
  const novo = `<form data-gh-novo class="field-grid"><label class="field"><span>Ano</span><input name="ano" inputmode="numeric" maxlength="4" value="${esc(s.novoAno ?? '')}"></label><label class="field"><span>Semestre</span><select name="semestre"><option value="1">1º</option><option value="2">2º</option></select></label>
    <label class="field"><input type="checkbox" name="historico"> Grade já realizada (cadastrar como histórico)</label>${btn('Criar grade do semestre', 'criar')}</form>
    <p class="muted">Se já houver grade do mesmo semestre em anos anteriores (por exemplo, 2026/2 para 2027/2), a nova parte do que foi ministrado nela: horário, vagas e ministrantes; as optativas voltam sem a resposta de oferta, para o docente confirmar. Sem grade anterior, as disciplinas vêm da Estrutura Curricular (marcadas para a grade). Nome, tipo e semestre ideal vêm sempre da Estrutura atual. Obrigatórias novas entram com 70 vagas.</p>
    <p class="muted">Grade histórica: cadastre uma grade já realizada (dia, horário, ministrantes, vagas; nas optativas que não foram dadas, marque “não”). Ela não é liberada aos departamentos e serve de prévia para o ano seguinte.</p>`;
  if (!c.ciclo) return `${cabecalho(c, 'graduacao')}<section class="panel"><h3>Novo semestre</h3>${novo}</section>`;
  const prep = (c.preparacao ?? []).length ? `<ul>${c.preparacao.map((p) => `<li>${codigoCopiavel(p.codigo)}: ${esc(p.motivo)}</li>`).join('')}</ul>` : '<p>Preparação completa.</p>';
  const pend = (c.pendencias ?? []).length ? `<ul>${c.pendencias.map((p) => `<li>${codigoCopiavel(p.codigo)}: ${esc(p.motivo)}</li>`).join('')}</ul>` : '<p>Sem pendências da Graduação.</p>';
  const deps = (c.departamentos ?? []).map((d) => `<tr><th scope="row">${esc(d.sigla ?? '')}</th><td>${d.entrega ? `Encaminhada em ${esc(data(d.entrega.enviada_em))} por ${esc(d.entrega.enviada_por ?? '')}` : 'Aguardando'}</td></tr>`).join('');
  const ehHist = Boolean(c.ciclo.historico);
  const grupos = [[true, 'Marcadas para a grade neste semestre'], [false, 'Outras disciplinas da Estrutura']].map(([m, rot]) => {
    const l = (c.incluiveis ?? []).filter((x) => x.marcada === m);
    return l.length ? `<optgroup label="${rot}">${l.map((x) => `<option value="${esc(x.disciplina_id)}">${esc(x.codigo)} · ${esc(x.nome)}${x.tipo === 'OBRIGATORIA' ? ' (obrigatória)' : ''}${x.motivo ? ` (${esc(x.motivo.toLocaleLowerCase('pt-BR'))})` : ''}</option>`).join('')}</optgroup>` : '';
  }).join('');
  const emVigor = Boolean(c.publicacao?.vigente) && !ehHist;
  const incluir = emVigor ? renderAbrir(s) : c.ciclo.situacao === 'PREPARACAO' ? `<section class="panel"><h3>Incluir disciplina da Estrutura</h3>${grupos ? `<form data-gh-incluir class="field-grid"><label class="field"><span>Disciplina</span><select name="disciplina"><option value="">—</option>${grupos}</select></label>${btn('Incluir na grade', 'incluir')}</form>
    <p class="muted">Use para o que não veio na prévia. Para mudar semestre ideal, nome ou créditos, ajuste a disciplina na Estrutura Curricular.</p>` : '<p>Todas as disciplinas da Estrutura já estão na grade.</p>'}</section>` : '';
  const liberar = `<form data-gh-liberar class="field-grid"><label class="field"><span>${c.ciclo.situacao === 'LIBERADO' ? 'Prorrogar prazo para' : 'Prazo de envio'}</span><input type="datetime-local" name="prazo" value="${esc(s.prazo ?? '')}"><small>Dia e hora (horário de Brasília), por exemplo 15/03 às 12:00.</small></label>${btn(c.ciclo.situacao === 'LIBERADO' ? 'Prorrogar' : 'Liberar aos departamentos', 'liberar', '', 'btn-primary')}</form>`;
  const pub = c.publicacao ?? { publicaveis: 0, vigente: null }, v = pub.vigente;
  const publicar = `<section class="panel" data-gh-publicacao><h3>Grade para os alunos</h3>
    <p>${v ? `Publicada em ${esc(data(v.publicada_em))}${v.publicada_por ? ` por ${esc(v.publicada_por)}` : ''}, com ${v.turmas} disciplina(s).` : 'Os alunos ainda não veem a grade deste semestre.'} A página é aberta, sem login, e mostra só o que for publicado.</p>
    ${v?.desatualizada ? `<div class="notice notice-warning" data-gh-mudancas><p>A grade mudou depois da publicação. Publique de novo para os alunos verem a mudança.</p>${(v.mudancas ?? []).length ? `<ul>${v.mudancas.map((m) => `<li><strong>${esc(m.codigo)}</strong> ${esc(m.nome)}: ${esc(textoDaMudanca(m))}</li>`).join('')}</ul>` : ''}</div>` : ''}
    ${s.confirmarPublicacao ? `<p class="notice notice-warning" role="alert">${s.confirmarPublicacao === 'retirar' ? 'Retirar esta grade da página dos alunos?' : `Publicar ${pub.publicaveis} disciplina(s) teórica(s) oferecida(s) com horário? Qualquer pessoa poderá ver nomes dos ministrantes, dias e horários.`}</p>${btn(s.confirmarPublicacao === 'retirar' ? 'Confirmar retirada' : 'Confirmar publicação', s.confirmarPublicacao, s.busy ? 'disabled' : '', 'btn-primary')} ${btn('Cancelar', 'cancelar-publicacao')}`
      : `${!v || v.desatualizada ? btn(v ? 'Publicar de novo' : 'Publicar para os alunos', 'preparar-publicacao', pub.publicaveis && !s.busy ? '' : 'disabled', 'btn-primary') : ''} ${v ? btn('Retirar', 'preparar-retirada', s.busy ? 'disabled' : '') : ''}`}
    ${pub.publicaveis ? '' : '<p class="muted">Ainda não há disciplina oferecida com horário.</p>'}</section>`;
  return `${cabecalho(c, 'graduacao')}<section class="panel"><div class="field-grid"><label class="field"><span>Semestre</span><select data-gh-ciclo>${ciclos}</select></label></div>
    <details><summary>Criar outro semestre</summary>${novo}</details></section>
    ${emVigor ? publicar : renderCarga(s)}
    ${ehHist || (emVigor && c.ciclo.situacao === 'PREPARACAO') ? '' : `<section class="panel"><h3>${c.ciclo.situacao === 'LIBERADO' ? 'Prazo' : 'Preparação e liberação'}</h3>${c.ciclo.situacao === 'LIBERADO' ? '' : prep}${liberar}</section>`}${incluir}
    ${ehHist ? '' : `<section class="panel"><h3>Pendências do Serviço de Graduação</h3>${pend}</section>
    ${emVigor && c.ciclo.situacao === 'PREPARACAO' ? '' : `<section class="panel"><h3>Envios dos departamentos</h3><div class="table-wrap"><table class="data-table"><thead><tr><th scope="col">Departamento</th><th scope="col">Situação</th></tr></thead><tbody>${deps}</tbody></table></div></section>`}`}${emVigor ? '' : publicar}
    <section class="panel" data-gh-lista><h3>Disciplinas</h3><label class="field gh-filtro"><span>Localizar por código, nome ou docente</span><input type="search" data-gh-busca value="${esc(s.busca ?? '')}"></label>${tabela(c.turmas, 'graduacao', c, s)}</section>${renderQuadro(c.quadro, { semestre: s.semestre })}`;
}
// "Ver como" do mestre: escolhe um docente ou um servidor de departamento e
// vê a tela como ele; o que salvar vale de verdade, com autoria do mestre.
export function renderVerComo(s, papel) {
  const v = s.dados?.ver_como;
  if (!v || papel === 'graduacao') return '';
  const lista = (papel === 'docente' ? v.docentes : v.servidores) ?? [];
  // O aviso só aparece quando a tela carregada já é a da pessoa escolhida.
  const atual = s.como && v.atual === s.como ? lista.find((p) => p.pessoa_id === s.como) : null;
  const opcoesPessoas = lista.map((p) => `<option value="${esc(p.pessoa_id)}" ${p.pessoa_id === s.como ? 'selected' : ''}>${esc(p.departamento ?? '')} · ${esc(p.nome)}${p.cargo ? ` (${esc(p.cargo)})` : ''}</option>`).join('');
  const quem = papel === 'docente' ? 'do docente' : 'da secretaria';
  return `<section class="panel gh-ver-como" aria-label="Ver como"><label class="field"><span>Ver como (só para o administrador)</span><select data-gh-como><option value="">Eu mesmo</option>${opcoesPessoas}</select></label>
    ${atual ? `<p class="notice notice-warning" role="status" data-gh-vendo-como>Você está vendo a tela ${quem} como <strong>${esc(atual.nome)}</strong> (${esc(atual.departamento ?? '')}). O que salvar aqui vale de verdade e fica registrado em seu nome.</p>`
      : `<p class="muted">Escolha ${papel === 'docente' ? 'um docente' : 'uma pessoa da secretaria'} para ver a tela como ela vê e testar o fluxo.</p>`}</section>`;
}
export function renderGh(s, papel) {
  if (s.carregando) return '<p role="status">Carregando a grade horária…</p>';
  if (!s.dados) return `${aviso(s)}<section class="panel"><h2>Acesso à grade horária</h2><p>Entre com a conta habilitada no GRADIP.</p><div data-gh-google></div>${btn('Tentar de novo', 'carregar')}</section>`;
  if (s.trocandoComo || s.comoFalhou) return `${aviso(s)}${renderVerComo(s, papel)}${s.trocandoComo ? '<p role="status">Carregando a tela da pessoa escolhida…</p>' : ''}`;
  const corpo = papel === 'graduacao' ? renderGraduacao(s) : papel === 'secretaria' ? (s.dados.ciclo ? renderSecretaria(s) : cabecalho(s.dados, papel)) : s.dados.ciclo ? renderDocente(s) : cabecalho(s.dados, papel);
  return `${aviso(s)}${renderVerComo(s, papel)}${corpo}${s.aberta ? renderFicha(s, papel) : ''}${s.fechando ? renderFechamento(s) : ''}`;
}

// Optativa marcada como oferecida (07/12/2026): se a ficha está em branco,
// sugere o horário e as vagas do oferecimento anterior; o docente confirma
// ao salvar.
export function sugerirAnterior(t, r) {
  const vazia = !r.encontros.length && R.PUBLICOS.every(([k]) => r.vagas?.[k] === null || r.vagas?.[k] === undefined || r.vagas?.[k] === '');
  if (!t.anterior || !R.ehOptativa(t) || r.oferta !== 'OFERECIDA' || !vazia || r.conforme) return r;
  return { ...r, encontros: R.ehTeorica(t) ? (t.anterior.encontros ?? []).map((e) => ({ ...e })) : [], vagas: { ...t.anterior.vagas }, sugerido: true };
}
// Entrada da ficha para a operação de cada papel.
export function dadosDaFicha(t, r, papel) {
  const d = { turma_id: t.id, versao: r.versao };
  const obrig = R.ehObrigatoria(t);
  // Obrigatória pelo docente ou pela secretaria: só as vagas dos demais públicos.
  if (obrig && papel !== 'graduacao') {
    d.vagas = Object.fromEntries(R.PUBLICOS.map(([k]) => [k, k === 'psicologia' ? (t.vagas?.psicologia ?? null) : (r.vagas?.[k] === '' || r.vagas?.[k] === undefined ? null : r.vagas[k])]));
    return d;
  }
  if (papel === 'graduacao' || !obrig) {
    if (!obrig) d.oferta = r.oferta || null;
    if (!obrig && r.oferta === 'NAO_OFERECIDA') d.justificativa = r.justificativa;
    if (r.oferta !== 'NAO_OFERECIDA' || obrig) {
      if (papel === 'graduacao' || !t.excecao_cg) d.encontros = completos(r.encontros);
      d.vagas = r.conforme ? null : Object.fromEntries(R.PUBLICOS.map(([k]) => [k, r.vagas?.[k] === '' || r.vagas?.[k] === undefined ? null : r.vagas[k]]));
      if (!obrig) d.vagas_conforme_anterior = r.conforme;
    }
  }
  if (papel === 'graduacao') {
    if (r.modalidade) d.modalidade = r.modalidade;
    d.excecao_cg = r.excecao_cg; d.excecao_cg_registro = r.excecao_cg ? r.excecao_cg_registro : null; d.turma_aberta = r.turma_aberta; d.ministrantes = r.ministrantes;
  }
  return d;
}

// Mensagem da criação: de onde veio a prévia e o que ficou de fora.
export function criada(r) {
  const origem = r?.horarios_de ? `a partir do que foi ministrado na grade anterior do mesmo semestre (${r.turmas} disciplinas, ${r.ministrantes ?? 0} ministrante(s))` : `a partir da Estrutura Curricular (${r?.turmas ?? 0} disciplinas)`;
  const fora = (r?.fora ?? []).length ? ` Ficaram de fora: ${r.fora.map((x) => `${x.codigo} (${x.motivo.toLocaleLowerCase('pt-BR')})`).join('; ')}.` : '';
  return `Grade ${r?.historico ? 'histórica ' : ''}do semestre criada ${origem}.${fora}`;
}
export function criarControleGh({ config = trtConfig, onDirty = () => {} } = {}) {
  const api = config.api ? criarClienteTrt(config.api) : null;
  let host, papel = 'docente', abort, geracao = 0, s = { carregando: true };
  function paint() {
    if (!host?.isConnected) return;
    const foco = captureFocus(host);
    host.innerHTML = renderGh(s, papel);
    restoreFocus(host, foco);
    localizar();
    if (!s.dados && !s.carregando) void login();
  }
  // Filtro da lista sem redesenhar, para não perder o que está sendo digitado.
  function localizar() {
    const limpo = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), termo = limpo(s.busca).trim();
    for (const g of host?.querySelectorAll('[data-gh-lista] .gh-grupo') ?? []) {
      let visiveis = 0;
      for (const l of g.querySelectorAll('[data-gh-turma]')) { l.hidden = Boolean(termo) && !limpo([...l.cells].slice(0, 4).map((x) => x.textContent).join(' ')).includes(termo); if (!l.hidden) visiveis += 1; }
      g.hidden = !visiveis;
    }
  }
  function editar(id, { abrindo = false } = {}) {
    const t = s.dados.turmas.find((x) => x.id === id);
    if (!t) return;
    s.aberta = t.id; s.fechando = null; s.rascunho = rascunhoDe(t); s.sugestoes = null; s.conflito = false;
    // Abrir turma: a ficha já vem como oferecida e teórica; nada é gravado antes de salvar.
    if (abrindo) s.rascunho = sugerirAnterior(t, { ...s.rascunho, oferta: 'OFERECIDA', justificativa: '', modalidade: s.rascunho.modalidade || 'TEORICA' });
    paint(); host.querySelector('[data-gh-ficha]')?.focus();
  }
  async function abrirTurma(valor) {
    const [modo, id] = [valor.slice(0, valor.indexOf(':')), valor.slice(valor.indexOf(':') + 1)];
    if (modo === 'turma') return editar(id, { abrindo: true });
    if (modo === 'reabrir') return reabrir(id);
    let nova = null;
    if (await executar('GH.TURMA.INCLUIR', { ciclo_id: s.dados.ciclo.id, disciplina_id: id }, (x) => { nova = x?.id; return `${x?.codigo ?? 'Disciplina'} incluída. Preencha a ficha para abrir a turma.`; }) && nova) editar(nova, { abrindo: true });
  }
  function reabrir(id) {
    const t = s.dados.turmas.find((x) => x.id === id);
    if (t) void executar('GH.TURMA.REABRIR', { turma_id: t.id, versao: t.versao }, `Turma ${t.codigo} reaberta.`);
  }
  async function fecharTurma() {
    const t = s.dados.turmas.find((x) => x.id === s.fechando);
    s.motivo = host.querySelector('[data-gh-fechamento] [name="motivo"]')?.value ?? '';
    if (!t) return;
    if (!s.motivo.trim()) { s.erro = 'Informe o motivo do fechamento.'; paint(); host.querySelector('[data-gh-fechamento] [name="motivo"]')?.focus(); return; }
    if (await executar('GH.TURMA.FECHAR', { turma_id: t.id, versao: t.versao, motivo: s.motivo }, `Turma ${t.codigo} fechada.`)) { s.fechando = null; s.motivo = ''; paint(); host.querySelector('[data-gh-ok]')?.focus(); }
  }
  async function login() {
    const alvo = host?.querySelector('[data-gh-google]');
    if (!alvo || !api) return;
    const stamp = geracao;
    await montarLoginGoogle(alvo, config.googleClient, async (credential) => { try { await api.entrar(credential); if (stamp === geracao) await carregar(); } catch (e) { if (stamp === geracao) { s.erro = mensagem(e); paint(); } } });
  }
  async function carregar({ manterOk = false } = {}) {
    if (!api) { s.carregando = false; s.erro = 'A grade horária fica disponível na versão conectada do portal dos servidores.'; paint(); return; }
    const stamp = geracao;
    s.carregando = !s.dados; if (!manterOk) s.ok = ''; s.erro = '';
    paint();
    try {
      const r = await api.operacao(CONSULTA[papel], comComo(CONSULTA[papel], s.ciclo ? { ciclo_id: s.ciclo } : {}, s.como));
      if (stamp !== geracao) return;
      s.dados = r.resultado; s.comoFalhou = false;
      if (s.aberta && !s.dados.turmas.some((t) => t.id === s.aberta)) { s.aberta = null; s.rascunho = null; }
    } catch (e) {
      if (stamp !== geracao) return;
      s.erro = mensagem(e);
      if (['SESSAO_AUSENTE', 'SESSAO_INVALIDA'].includes(e.codigo)) s.dados = null;
      else if (s.como) s.comoFalhou = true; // não mostra a tela de outra pessoa por engano
    } finally { if (stamp === geracao) { s.carregando = false; s.trocandoComo = false; paint(); } }
  }
  async function executar(codigo, dados, sucesso, { aoFalhar } = {}) {
    if (s.busy) return;
    const stamp = geracao;
    s.busy = true; s.erro = ''; s.ok = ''; paint();
    try {
      const resposta = await api.operacao(codigo, comComo(codigo, dados, s.como));
      if (stamp !== geracao) return;
      await carregar();
      if (stamp !== geracao) return;
      s.ok = typeof sucesso === 'function' ? sucesso(resposta?.resultado) : sucesso;
      return true;
    } catch (e) {
      if (stamp !== geracao) return;
      s.erro = mensagem(e); aoFalhar?.(e);
      return false;
    } finally { if (stamp === geracao) { s.busy = false; paint(); host?.querySelector('[data-gh-erro], [data-gh-ok]')?.focus(); } }
  }
  function lerForm() {
    const f = host.querySelector('[data-gh-form]'), r = s.rascunho;
    if (!f || !r) return;
    const num = (v) => (v === '' || v === undefined ? '' : Number(v));
    const oferta = f.querySelector('[name="oferta"]:checked')?.value; if (oferta) r.oferta = oferta;
    if (f.justificativa) r.justificativa = f.justificativa.value;
    r.encontros = r.encontros.map((e, i) => ({ dia: num(f.querySelector(`[name="dia"][data-linha="${i}"]`)?.value ?? e.dia), inicio: num(f.querySelector(`[name="inicio"][data-linha="${i}"]`)?.value ?? e.inicio), fim: num(f.querySelector(`[name="fim"][data-linha="${i}"]`)?.value ?? e.fim) }));
    if (f.conforme) r.conforme = f.conforme.checked;
    for (const [k] of R.PUBLICOS) { const el = f.querySelector(`[name="vaga_${k}"]`); if (el && !el.disabled) r.vagas[k] = /^\d{1,3}$/.test(el.value.trim()) ? Number(el.value.trim()) : el.value.trim() === '' ? null : el.value; }
    if (f.modalidade) r.modalidade = f.modalidade.value;
    if (f.excecao_cg) r.excecao_cg = f.excecao_cg.checked;
    if (f.excecao_cg_registro) r.excecao_cg_registro = f.excecao_cg_registro.value;
    if (f.turma_aberta) r.turma_aberta = f.turma_aberta.checked;
    if (f.ministrantes) r.ministrantes = [...f.ministrantes.selectedOptions].map((o) => o.value);
    s.sugerirDia = f.sugerir_dia?.value ?? s.sugerirDia; s.sugerirHora = f.sugerir_hora?.value ?? s.sugerirHora;
  }
  const turmaAberta = () => s.dados?.turmas.find((t) => t.id === s.aberta);
  async function salvarFicha() {
    lerForm();
    const t = turmaAberta(), r = s.rascunho;
    if (!t || !r) return;
    if (problemasDoRascunho(t, r, s.dados.turmas, papel, { historico: Boolean(s.dados.ciclo?.historico) }).length) { paint(); return; }
    const invalida = R.PUBLICOS.find(([k]) => r.vagas[k] !== null && !Number.isInteger(r.vagas[k]));
    if (invalida && !r.conforme) { s.erro = `Vagas para ${invalida[1]}: use um número inteiro de 0 a ${R.LIMITE_VAGAS}.`; paint(); return; }
    const ok = await executar(GRAVAR[papel], dadosDaFicha(t, r, papel), 'Ficha salva.', { aoFalhar: (e) => { if (e.codigo === 'VERSAO_SUPERADA') s.conflito = true; } });
    if (ok) { s.aberta = null; s.rascunho = null; s.conflito = false; onDirty(false); paint(); }
    else if (s.conflito) { const atual = turmaAberta(); if (atual) s.rascunho.versao = atual.versao; paint(); }
  }
  return {
    operacaoPendente: () => Boolean(s.busy),
    montar(el, novoPapel = 'docente') {
      if (host === el && papel === novoPapel) return;
      abort?.abort(); geracao += 1; host = el; papel = novoPapel;
      if (!host) return;
      s = { carregando: true };
      abort = new AbortController();
      const o = { signal: abort.signal };
      host.addEventListener('click', (e) => {
        const b = e.target.closest('[data-gh]');
        if (!b || !host.contains(b) || b.disabled) return;
        const a = b.dataset.gh;
        if (a === 'carregar') void carregar();
        else if (a === 'abrir') editar(b.dataset.id);
        else if (a === 'abrir-turma') { const v = host.querySelector('[data-gh-abrir] [name="abrir"]')?.value; if (v) void abrirTurma(v); }
        else if (a === 'reabrir') reabrir(b.dataset.id);
        else if (a === 'preparar-fechamento') { s.fechando = b.dataset.id; s.motivo = ''; s.aberta = null; s.rascunho = null; s.erro = ''; paint(); host.querySelector('[data-gh-fechamento] [name="motivo"]')?.focus(); }
        else if (a === 'cancelar-fechamento') { s.fechando = null; paint(); }
        else if (a === 'fechar-turma') void fecharTurma();
        else if (a === 'carregar-planilha') void executar('GH.GRADE.CARREGAR', { ciclo_id: s.dados.ciclo.id, revisao: s.dados.ciclo.revisao }, (x) => `Grade dos departamentos carregada: ${x?.carregadas ?? 0} disciplinas. Confira a lista e publique para os alunos.`);
        else if (a === 'fechar') { s.aberta = null; s.rascunho = null; s.conflito = false; onDirty(false); paint(); }
        else if (a === 'adicionar-encontro') { lerForm(); s.rascunho.encontros.push({ dia: '', inicio: '', fim: '' }); onDirty(true); paint(); }
        else if (a === 'retirar-encontro') { lerForm(); s.rascunho.encontros.splice(Number(b.dataset.linha), 1); onDirty(true); paint(); }
        else if (a === 'sugerir') { lerForm(); const t = turmaAberta(); s.sugestoes = t ? R.sugestoes(t, s.dados.turmas, { dia: s.sugerirDia ? Number(s.sugerirDia) : null, aPartirDe: s.sugerirHora ? Number(s.sugerirHora) : null }) : []; paint(); }
        else if (a === 'usar-sugestao') { lerForm(); s.rascunho.encontros = [{ dia: Number(b.dataset.dia), inicio: Number(b.dataset.inicio), fim: Number(b.dataset.fim) }]; s.sugestoes = null; onDirty(true); paint(); }
        else if (a === 'salvar') void salvarFicha();
        else if (a === 'participar') void executar('GH.PARTICIPACAO.SALVAR', { turma_id: b.dataset.id, ministra: b.dataset.ministra === '1' }, b.dataset.ministra === '1' ? 'Participação registrada.' : 'Participação retirada.');
        else if (a === 'retirar-ministrante') void executar('GH.MINISTRANTE.SALVAR', { turma_id: b.dataset.id, pessoa_id: b.dataset.pessoa, ministra: false }, 'Ministrante retirado.');
        else if (a === 'preparar-envio') { s.confirmarEnvio = true; paint(); }
        else if (a === 'preparar-publicacao' || a === 'preparar-retirada') { s.confirmarPublicacao = a === 'preparar-retirada' ? 'retirar' : 'publicar'; paint(); }
        else if (a === 'cancelar-publicacao') { s.confirmarPublicacao = null; paint(); }
        else if (a === 'publicar') { s.confirmarPublicacao = null; void executar('GH.GRADE.PUBLICAR', { ciclo_id: s.dados.ciclo.id, revisao: s.dados.ciclo.revisao }, 'Grade publicada para os alunos.'); }
        else if (a === 'retirar') { s.confirmarPublicacao = null; void executar('GH.GRADE.RETIRAR', { ciclo_id: s.dados.ciclo.id }, 'Grade retirada da página dos alunos.'); }
        else if (a === 'cancelar-envio') { s.confirmarEnvio = false; paint(); }
        else if (a === 'enviar') { s.confirmarEnvio = false; void executar('GH.ENTREGA.ENVIAR', { ciclo_id: s.dados.ciclo.id, assinatura: s.dados.assinatura }, 'Grade do departamento encaminhada ao Serviço de Graduação.'); }
        else if (a === 'criar') { const f = host.querySelector('[data-gh-novo]'); const ano = Number(f?.ano.value), semestre = Number(f?.semestre.value), historico = Boolean(f?.historico?.checked); s.novoAno = f?.ano.value; const id = crypto.randomUUID(), anterior = s.ciclo; s.ciclo = id; void executar('GH.CICLO.CRIAR', { id, ano, semestre, ...(historico ? { historico } : {}) }, criada).then((ok) => { if (!ok) s.ciclo = anterior; }); }
        else if (a === 'incluir') { const sel = host.querySelector('[data-gh-incluir] [name="disciplina"]'); if (sel?.value) void executar('GH.TURMA.INCLUIR', { ciclo_id: s.dados.ciclo.id, disciplina_id: sel.value }, (x) => `${x?.codigo ?? 'Disciplina'} incluída na grade.`); }
        else if (a === 'liberar') { const f = host.querySelector('[data-gh-liberar]'); s.prazo = (f?.prazo.value ?? '').slice(0, 16); void executar('GH.CICLO.LIBERAR', { ciclo_id: s.dados.ciclo.id, versao: s.dados.ciclo.versao, prazo: s.prazo }, s.dados.ciclo.situacao === 'LIBERADO' ? 'Prazo prorrogado.' : 'Grade liberada aos departamentos.'); }
      }, o);
      host.addEventListener('change', (e) => {
        if (e.target.matches('[data-gh-semestre]')) { s.semestre = e.target.value; paint(); return; }
        if (e.target.matches('[data-gh-ciclo]')) { s.ciclo = e.target.value; s.aberta = null; s.fechando = null; s.confirmarPublicacao = null; void carregar(); return; }
        if (e.target.matches('[data-gh-como]')) { s.como = e.target.value || null; s.trocandoComo = true; s.aberta = null; s.rascunho = null; s.confirmarEnvio = false; onDirty(false); void carregar(); return; }
        if (e.target.matches('[data-gh-docente]') && e.target.value) { void executar('GH.MINISTRANTE.SALVAR', { turma_id: e.target.dataset.ghDocente, pessoa_id: e.target.value, ministra: true }, 'Ministrante registrado.'); return; }
        if (!e.target.closest('[data-gh-form]')) return;
        lerForm(); onDirty(true);
        if (e.target.name === 'oferta' && turmaAberta()) s.rascunho = sugerirAnterior(turmaAberta(), s.rascunho);
        // Um só encontro: o fim acompanha o início pela duração dos créditos-aula.
        const t = turmaAberta();
        if (e.target.name === 'inicio' && t && s.rascunho.encontros.length === 1) { const fim = R.fimAutomatico(t, s.rascunho.encontros[0].inicio); if (fim) s.rascunho.encontros[0].fim = fim; }
        if (['oferta', 'conforme', 'excecao_cg', 'inicio', 'fim', 'dia', 'modalidade'].includes(e.target.name)) paint();
      }, o);
      // Aviso de sala enquanto digita, sem redesenhar a ficha (um redesenho
      // no blur engoliria o clique em Salvar).
      host.addEventListener('input', (e) => {
        if (e.target.matches('[data-gh-busca]')) { s.busca = e.target.value; localizar(); return; }
        if (!e.target.name?.startsWith('vaga_') || !e.target.closest('[data-gh-form]')) return;
        lerForm(); onDirty(true);
        const t = turmaAberta(), el = host.querySelector('[data-gh-capacidade]');
        if (!t || !el) return;
        const total = R.ehObrigatoria(t) && papel !== 'graduacao' ? { ...s.rascunho.vagas, psicologia: t.vagas.psicologia } : s.rascunho.vagas;
        const texto = s.rascunho.conforme ? '' : R.avisoCapacidade(total);
        el.textContent = texto; el.hidden = !texto;
      }, o);
      host.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (s.aberta || s.fechando)) { s.aberta = null; s.rascunho = null; s.fechando = null; paint(); } }, o);
      host.addEventListener('submit', (e) => e.preventDefault(), o);
      void carregar();
    },
  };
}
