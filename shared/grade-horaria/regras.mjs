// Grade horária (B11), recorte das disciplinas teóricas. Regras puras,
// comuns ao navegador e ao Worker: o navegador avisa na hora sem apagar a
// digitação e o Worker aplica as mesmas funções antes de gravar e ao
// encaminhar (guia docs/grade-horaria/FLUXO_E_CONTRATOS_GRADE_HORARIA.md,
// §§9.1, 9.3, 9.4, 9.6, 9.8, 9.9, 9.10 e 9.11, todos DECIDIDO pelo Caio).
// Nada aqui lê banco, rede ou relógio.

export const DIAS = Object.freeze({ 1: 'Segunda', 2: 'Terça', 3: 'Quarta', 4: 'Quinta', 5: 'Sexta' });
export const DIAS_CURTOS = Object.freeze({ 1: 'Seg', 2: 'Ter', 3: 'Qua', 4: 'Qui', 5: 'Sex' });
// §9.11: 08h–12h e 13h30–18h, em minutos desde a meia-noite.
export const JANELAS = Object.freeze([[480, 720], [810, 1080]]);
// §9.9: segunda-feira, 13h30–18h, reservada para CG, Congregação e CTA.
export const RESERVA_SEGUNDA = Object.freeze({ dia: 1, inicio: 810, fim: 1080 });
// §9.3: a divisão em encontros é do docente; o limite só evita lixo.
export const LIMITE_ENCONTROS = 5;
export const PUBLICOS = Object.freeze([
  ['psicologia', 'alunos de Psicologia'],
  ['fora', 'livres USP (alunos de fora)'],
  ['intercambistas', 'intercambistas'],
  ['sessenta', '60+'],
]);
// Vagas de Psicologia são obrigatórias na optativa; as dos demais públicos
// (livres USP, intercambistas, 60+) o docente oferece se quiser e podem ir
// em branco (decisão de 07/12/2026). Nas obrigatórias, Psicologia é da
// Graduação (70) e o docente pode acrescentar os demais públicos.
export const PUBLICOS_EXTRAS = Object.freeze(['fora', 'intercambistas', 'sessenta']);
export const LIMITE_VAGAS = 999; // só sanidade da entrada; não é limite de sala.
// Aviso, sem bloquear (07/12/2026): acima de 75–80 alunos a reserva de sala fica difícil.
export const CAPACIDADE_CONFORTAVEL = 75;
export const avisoCapacidade = (v) => (vagasTotal(v) > CAPACIDADE_CONFORTAVEL
  ? `Total de ${vagasTotal(v)} vagas. Turmas acima de 75–80 alunos ficam desconfortáveis e a reserva de sala com a Assistência Acadêmica fica difícil. O sistema não impede; confirme com a Assistência Acadêmica.` : '');
export const LIMITE_JUSTIFICATIVA = 2000;
export const LIMITE_MOTIVO = 300; // fechamento de turma

export const GRUPOS = Object.freeze(['PSA', 'PSC', 'PSE', 'PST', 'INTER', 'OUTRAS']);
export const ROTULO_GRUPO = Object.freeze({ PSA: 'PSA', PSC: 'PSC', PSE: 'PSE', PST: 'PST', INTER: 'Interdepartamentais (470)', OUTRAS: 'Outras unidades' });
export const TIPOS = Object.freeze({ OBRIGATORIA: 'Obrigatória', ELETIVA: 'Optativa eletiva', LIVRE: 'Optativa livre' });

export const ehOptativa = (t) => t?.tipo === 'ELETIVA' || t?.tipo === 'LIVRE';
export const ehObrigatoria = (t) => t?.tipo === 'OBRIGATORIA';
export const ehTeorica = (t) => t?.modalidade === 'TEORICA';
// Fechada pela Graduação depois de oferecida (GH-R16): sai da grade, dos
// conflitos e das pendências; a ficha fica guardada para reabrir.
export const ehFechada = (t) => Boolean(t?.fechada_em);
export const ehInter = (t) => t?.grupo === 'INTER';

export function minutos(hhmm) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm ?? '').trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}
export const hora = (min) => (Number.isInteger(min) ? `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}` : '');
export const horario = (e) => `${DIAS[e.dia] ?? '?'} ${hora(e.inicio)}–${hora(e.fim)}`;
export const cruzam = (a, b) => a.dia === b.dia && a.inicio < b.fim && b.inicio < a.fim;

// §9.1: fim = início + horas dos créditos-aula (um crédito-aula, uma hora).
export function duracaoExigida(t) {
  return Number.isInteger(t?.creditos_aula) && t.creditos_aula > 0 ? t.creditos_aula * 60 : null;
}
export const fimAutomatico = (t, inicio) => (Number.isInteger(inicio) && duracaoExigida(t) ? inicio + duracaoExigida(t) : null);

// Obrigatórias que bloqueiam (§9.1, decisão de 06/12): só as da Formação de
// Psicólogo, pelo semestre ideal do Psicólogo, teóricas e com horário.
export function bloqueantes(turmas) {
  return turmas.filter((t) => !ehFechada(t) && t.tipo_psicologo === 'OBRIGATORIA' && Number.isInteger(t.periodo_psicologo) && ehTeorica(t) && (t.encontros ?? []).length);
}
// Optativas com horário visível (oferta provisória, §9.5); a não oferta
// sai do quadro (§9.6).
export function optativasComHorario(turmas) {
  return turmas.filter((t) => !ehFechada(t) && ehOptativa(t) && ehTeorica(t) && t.oferta !== 'NAO_OFERECIDA' && (t.encontros ?? []).length);
}

const encontroBemFormado = (e) => e && Number.isInteger(e.dia) && e.dia >= 1 && e.dia <= 5 && Number.isInteger(e.inicio) && Number.isInteger(e.fim) && e.inicio >= 0 && e.fim <= 1440 && e.fim > e.inicio;
export const dentroDaJanela = (e) => JANELAS.some(([i, f]) => e.inicio >= i && e.fim <= f);
export const naReservaDeSegunda = (e) => cruzam(e, RESERVA_SEGUNDA);

// Problemas do horário de uma turma. Cada item: {codigo, encontro, mensagem,
// obrigatoria?}. excecaoCg só vale quando quem grava é a Graduação (§9.9);
// exigirDuracao vale para as optativas (§9.1 e §9.3).
export function problemasDoHorario(turma, encontros, todas = [], { excecaoCg = false, exigirDuracao = ehOptativa(turma) } = {}) {
  const lista = [];
  if (!Array.isArray(encontros) || !encontros.length) return [{ codigo: 'SEM_HORARIO', encontro: null, mensagem: 'Falta informar o dia e o horário.' }];
  if (encontros.length > LIMITE_ENCONTROS) lista.push({ codigo: 'ENCONTROS_DEMAIS', encontro: null, mensagem: `Use no máximo ${LIMITE_ENCONTROS} encontros semanais.` });
  encontros.forEach((e, i) => {
    if (!encontroBemFormado(e)) { lista.push({ codigo: 'ENCONTRO_INVALIDO', encontro: i, mensagem: `Encontro ${i + 1}: informe dia, início e fim válidos.` }); return; }
    if (!dentroDaJanela(e)) lista.push({ codigo: 'FORA_DA_JANELA', encontro: i, mensagem: `Encontro ${i + 1} (${horario(e)}): a aula precisa caber inteira em 08h–12h ou 13h30–18h.` });
    if (naReservaDeSegunda(e) && !excecaoCg) lista.push({ codigo: 'SEGUNDA_RESERVADA', encontro: i, mensagem: `Encontro ${i + 1} (${horario(e)}): segunda das 13h30 às 18h fica reservada para reuniões institucionais.` });
    for (let j = 0; j < i; j++) if (encontroBemFormado(encontros[j]) && cruzam(e, encontros[j])) lista.push({ codigo: 'ENCONTROS_SOBREPOSTOS', encontro: i, mensagem: `Os encontros ${j + 1} e ${i + 1} se sobrepõem.` });
    // §9.1: optativa não cruza obrigatória do Psicólogo do mesmo semestre ideal.
    if (ehOptativa(turma) && Number.isInteger(turma.periodo_psicologo)) {
      for (const b of bloqueantes(todas)) {
        if (b.id === turma.id || b.periodo_psicologo !== turma.periodo_psicologo) continue;
        const choque = b.encontros.find((x) => cruzam(e, x));
        if (choque) lista.push({ codigo: 'CONFLITO_OBRIGATORIA', encontro: i, obrigatoria: { id: b.id, codigo: b.codigo, nome: b.nome, departamento: b.departamento ?? ROTULO_GRUPO[b.grupo] ?? '', horario: horario(choque) },
          mensagem: `Encontro ${i + 1} (${horario(e)}) cruza a obrigatória ${b.codigo} – ${b.nome} (${b.departamento ?? ROTULO_GRUPO[b.grupo] ?? ''}, ${b.periodo_psicologo}º semestre, ${horario(choque)}).` });
      }
    }
  });
  if (exigirDuracao && encontros.every(encontroBemFormado)) {
    const exigida = duracaoExigida(turma);
    const soma = encontros.reduce((n, e) => n + (e.fim - e.inicio), 0);
    if (exigida === null) lista.push({ codigo: 'SEM_CREDITOS_AULA', encontro: null, mensagem: 'A disciplina está sem créditos-aula na Estrutura Curricular; a Graduação precisa corrigir antes.' });
    else if (soma !== exigida) lista.push({ codigo: 'DURACAO_DIFERENTE', encontro: null, mensagem: `A soma dos encontros (${soma / 60} h) precisa ser igual às ${exigida / 60} h dos créditos-aula.` });
  }
  return lista;
}

const vazio = (v) => v === null || v === undefined || v === '';
export const vagasTotal = (v) => PUBLICOS.reduce((n, [k]) => n + (Number.isInteger(v?.[k]) ? v[k] : 0), 0);

// O que falta, por turma, para o encaminhamento do departamento (§9.4,
// §9.6, §9.10). Só teóricas: as práticas seguem fluxo próprio (§9.2).
// Devolve mensagens legíveis, no formato pedido ("Falta informar o
// ministrante", "Faltam vagas para 60+", "Falta justificar a não oferta").
export function pendenciasDaTurma(t, todas = []) {
  if (!ehTeorica(t) || ehFechada(t)) return [];
  const sem = !(t.ministrantes ?? []).length;
  if (ehInter(t) && sem && !(ehOptativa(t) && t.oferta === 'NAO_OFERECIDA')) return []; // §9.10: pendência da Graduação.
  const p = [];
  if (ehObrigatoria(t)) {
    if (sem) p.push('Falta informar o ministrante');
    return p;
  }
  if (!ehOptativa(t)) return p;
  if (t.oferta === 'NAO_OFERECIDA') {
    if (!String(t.justificativa ?? '').trim()) p.push('Falta justificar a não oferta');
    return p;
  }
  if (t.oferta !== 'OFERECIDA') { p.push('Falta responder se será oferecida'); return p; }
  if (sem) p.push('Falta informar o ministrante');
  // O horário é validado ao ser gravado. Se depois a Graduação mudar uma
  // obrigatória e ela passar a cruzar este horário, fica o conflito, sem
  // pendência (decisão de 07/12/2026): ver conflitosPosteriores.
  for (const x of problemasDoHorario(t, t.encontros ?? [], todas, { excecaoCg: Boolean(t.excecao_cg) })) if (x.codigo !== 'CONFLITO_OBRIGATORIA') p.push(x.codigo === 'SEM_HORARIO' ? 'Falta informar o dia e o horário' : x.mensagem);
  if (!t.vagas_conforme_anterior) {
    if (vazio(t.vagas?.psicologia)) p.push('Faltam vagas para alunos de Psicologia');
    else if (vagasTotal(t.vagas) === 0) p.push('A oferta está sem nenhuma vaga: informe as vagas ou marque “Definir vagas conforme oferecimento anterior”');
  }
  return p;
}

// Optativas gravadas que passaram a cruzar uma obrigatória (a obrigatória
// mudou depois): aviso, não pendência.
export function conflitosPosteriores(t, todas = []) {
  if (ehFechada(t) || !ehOptativa(t) || !ehTeorica(t) || t.oferta === 'NAO_OFERECIDA' || !(t.encontros ?? []).length) return [];
  return problemasDoHorario(t, t.encontros, todas, { excecaoCg: true, exigirDuracao: false }).filter((x) => x.codigo === 'CONFLITO_OBRIGATORIA');
}

// Departamentos representados pelos ministrantes de uma turma (§9.10):
// dois docentes do mesmo departamento contam como um.
export const departamentosDaTurma = (t) => [...new Set((t.ministrantes ?? []).map((m) => m.departamento_id).filter(Boolean))];

// A quem cabe conferir a turma: o departamento dono ou, na 470, os
// departamentos representados.
export function conferidaPor(t, departamento) {
  if (!departamento) return false;
  return ehInter(t) ? departamentosDaTurma(t).includes(departamento) : t.departamento_id === departamento;
}

// §9.10: a 470 só segue para a consolidação quando todos os departamentos
// representados deram aval e algum aval é sobre a versão atual dos dados
// departamentais (mudança depois de um envio: basta o aval de quem mudou).
export function situacao470(t, avais = []) {
  const deps = departamentosDaTurma(t);
  const daTurma = avais.filter((a) => a.turma_id === t.id);
  const comAval = deps.filter((d) => daTurma.some((a) => a.departamento_id === d));
  const versaoAtual = daTurma.some((a) => a.versao_departamental === t.versao_departamental);
  return { departamentos: deps, comAval, faltam: deps.filter((d) => !comAval.includes(d)), pronta: deps.length > 0 && comAval.length === deps.length && versaoAtual };
}

// §9.8: sugestões de um encontro único com a duração inteira, em passos de
// meia hora (PROPOSTA do §9.11 para o seletor), dentro das janelas, fora da
// reserva de segunda e sem cruzar obrigatória do mesmo semestre ideal.
// Sobreposição com outras optativas só ordena.
export function sugestoes(turma, todas, { dia = null, aPartirDe = null, limite = 12 } = {}) {
  const d = duracaoExigida(turma);
  if (!d) return [];
  const outras = optativasComHorario(todas).filter((o) => o.id !== turma.id);
  const lista = [];
  for (const di of dia ? [dia] : [1, 2, 3, 4, 5]) {
    for (const [ji, jf] of JANELAS) {
      for (let ini = ji; ini + d <= jf; ini += 30) {
        if (Number.isInteger(aPartirDe) && ini < aPartirDe) continue;
        const e = { dia: di, inicio: ini, fim: ini + d };
        if (problemasDoHorario(turma, [e], todas, { exigirDuracao: false }).length) continue;
        const cruza = outras.filter((o) => o.encontros.some((x) => cruzam(e, x)));
        lista.push({ ...e, optativas: cruza.length, codigos: cruza.map((o) => o.codigo) });
      }
    }
  }
  return lista.sort((a, b) => a.optativas - b.optativas || a.dia - b.dia || a.inicio - b.inicio).slice(0, limite);
}

// Validação comum da entrada de horários e vagas (Worker e navegador).
export function lerEncontros(lista) {
  if (!Array.isArray(lista) || lista.length > LIMITE_ENCONTROS) return null;
  const r = [];
  for (const e of lista) {
    if (!e || typeof e !== 'object' || Array.isArray(e) || Object.keys(e).some((k) => !['dia', 'inicio', 'fim'].includes(k))) return null;
    if (!encontroBemFormado(e)) return null;
    r.push({ dia: e.dia, inicio: e.inicio, fim: e.fim });
  }
  return r.sort((a, b) => a.dia - b.dia || a.inicio - b.inicio);
}
export function lerVagas(v) {
  if (v === null || v === undefined) return { psicologia: null, fora: null, intercambistas: null, sessenta: null };
  if (typeof v !== 'object' || Array.isArray(v) || Object.keys(v).some((k) => !PUBLICOS.some(([p]) => p === k))) return null;
  const r = {};
  for (const [k] of PUBLICOS) {
    const x = v[k];
    if (vazio(x)) r[k] = null;
    else if (Number.isInteger(x) && x >= 0 && x <= LIMITE_VAGAS) r[k] = x;
    else return null;
  }
  return r;
}
export const textoLimpo = (s) => (typeof s === 'string' ? s.trim() : '');
export const textoValido = (s, max) => typeof s === 'string' && s.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s);
