// Diagnósticos de unidade em Node (sem DOM) importando os módulos REAIS de src/ em modo somente leitura.
// Objetivo: verificar contratos de escape, roteamento e sumidouros de HTML com entradas sintéticas.
// Uso: node docs/auditorias/frontend-grok/scripts/05-unidade-contratos.mjs  (a partir da raiz do repositório)
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const imp = p => import(path.join(raiz, p));
const R = []; const reg = (id, desc, obs, ok) => { R.push({ id, desc, observado: obs, veredito: ok }); console.log(ok.padEnd(6), id, desc, "=>", JSON.stringify(obs).slice(0, 300)); };
const { esc, renderPage, renderModal } = await imp("src/pages/render.js");
const { resolveRoute } = await imp("src/modules/routes.js");
const wf = await imp("src/modules/grade-workflow-preview.js");
const grade = await imp("src/modules/grade-preview.js");
const aud = await imp("src/modules/auditoria-preview.js");
const cat = await imp("src/modules/catalog.js");
const PAYLOAD = '"><img src=x onerror=alert(1)>';
// U01 esc
const casos = ["<", ">", "&", '"', "'", null, undefined, 0, PAYLOAD];
reg("U01", "esc() escapa os 5 caracteres de contexto HTML e trata null/undefined", casos.map(c => [String(c), esc(c)]), esc(PAYLOAD).includes("<") ? "FALHA" : "OK");
// U02 roteamento
const rotas = { "": null, "#/": null, "#/aluno/abertura-form": null, "#/aluno/pessoas": null, "#/servidor/pessoas": "aluno", "#/aluno/%ZZ": null, "#/aluno/hasOwnProperty": null, "#/aluno/__proto__": null, "#/servidor/auditoria?x=1": "servidor" };
reg("U02", "resolveRoute(): entradas válidas, cruzadas, malformadas e nomes de protótipo", Object.fromEntries(Object.entries(rotas).map(([h, f]) => [h + (f ? " [fixo=" + f + "]" : ""), resolveRoute(h, f)])), "OBS");
// U03 sumidouros não escapados no fluxo da grade (entrada sintética no id/semestre — campos que no futuro virão do backend)
// U03a robustez: renomear um id de fixture usado de forma fixa pela tela do docente
const sx = wf.makeGradeFlowState(); sx.disciplines[0].id = "PSA1200-RENOMEADA";
let crash = null; try { wf.renderGradeFlowPreview("fluxo-grade-docente", sx); } catch (e) { crash = String(e).slice(0, 160); }
reg("U03a", "Fluxo docente: renderização com uma disciplina cujo id difere da lista fixa ['PSA1200','PSA2811','PSA2411']", { excecao: crash }, crash ? "FALHA" : "OK");
const s = wf.makeGradeFlowState();
s.disciplines[1].id = PAYLOAD; s.disciplines[1].semestre = PAYLOAD; s.review = PAYLOAD;
const sinks = {};
for (const v of wf.fluxoViews) { const html = wf.renderGradeFlowPreview(v, s); sinks[v] = (html.match(/<img src=x onerror/g) || []).length; }
reg("U03", "Fluxo da grade: id/semestre com HTML sintético chegam crus ao markup? (ocorrências de <img onerror> por tela)", sinks, Object.values(sinks).some(n => n > 0) ? "FALHA" : "OK");
// U04 campos digitáveis pelo usuário no fluxo docente são escapados
const s2 = wf.makeGradeFlowState(); Object.assign(s2.disciplines[0], { docente: PAYLOAD, sala: PAYLOAD, comentario: PAYLOAD, inicio: PAYLOAD, fim: PAYLOAD, dia: PAYLOAD });
const s2h = {}; for (const v of wf.fluxoViews) s2h[v] = (wf.renderGradeFlowPreview(v, s2).match(/<img src=x onerror/g) || []).length;
reg("U04", "Fluxo da grade: campos digitáveis (docente, sala, comentário, horários, dia) com HTML sintético", s2h, Object.values(s2h).some(n => n > 0) ? "FALHA" : "OK");
// U05 render.js: dados de catálogo com HTML sintético (simulando futura origem backend)
const p0 = cat.pessoasDemo[0]; const bak = { ...p0 }; Object.assign(p0, { id: PAYLOAD, nome: PAYLOAD });
const d0 = cat.disciplinasDemo[0]; const bakd = { ...d0 }; Object.assign(d0, { periodo: PAYLOAD, creditos: PAYLOAD });
const st = v => ({ view: v, audience: "servidor", tab: "", grade: grade.gradeDefaults(), workflow: wf.makeGradeFlowState(), audit: aud.makeAuditPreviewState() });
const r5 = { pessoas: (renderPage(st("pessoas")).match(/<img src=x onerror/g) || []).length, diplomas: (renderPage(st("diplomas")).match(/<img src=x onerror/g) || []).length, estrutura: (renderPage(st("estrutura")).match(/<img src=x onerror/g) || []).length, modalPessoa: (renderModal({ kind: "person", id: PAYLOAD }).match(/<img src=x onerror/g) || []).length };
Object.assign(p0, bak); Object.assign(d0, bakd);
reg("U05", "render.js: id/nome de pessoa e período/créditos de disciplina com HTML sintético", r5, Object.values(r5).some(n => n > 0) ? "FALHA" : "OK");
// U06 auditoria: campos de evento com HTML sintético
const e0 = aud.eventosAuditoriaDemo[0]; const bake = JSON.parse(JSON.stringify(e0)); Object.assign(e0, { id: PAYLOAD, autor: PAYLOAD, nota: PAYLOAD, mudancas: [[PAYLOAD, PAYLOAD, PAYLOAD]] });
const as = aud.makeAuditPreviewState(); as.id = PAYLOAD;
const r6 = (aud.renderAuditPreview(as).match(/<img src=x onerror/g) || []).length; Object.assign(e0, bake);
reg("U06", "Central de Auditoria: id/autor/nota/mudanças com HTML sintético", { ocorrencias: r6 }, r6 ? "FALHA" : "OK");
// U07 grade: nome/docente/sala com HTML sintético na ficha e nos cartões
const g = grade.gradeFiltrada({ ref: "2026/2", semestre: "todos" })[0]; const bakg = { ...g }; Object.assign(g, { nome: PAYLOAD, docentes: PAYLOAD, sala: PAYLOAD, aba: PAYLOAD });
const gs = { grade: { ref: "2026/2", semestre: "todos", tipo: "todos", dia: "todos", visual: "semana", heatSlot: g.dia + "|" + g.inicio.slice(0, 2).replace(/^0/, "") }, audience: "aluno" };
const r7 = { quadro: (grade.renderGradePreview(gs).match(/<img src=x onerror/g) || []).length, ficha: (grade.renderGradeModal({ gradeRef: "2026/2", id: [g.codigo, g.dia, g.inicio].join("|") }).match(/<img src=x onerror/g) || []).length };
Object.assign(g, bakg);
reg("U07", "Grade: nome/docentes/sala/aba com HTML sintético no quadro, mapa e ficha", r7, (r7.quadro || r7.ficha) ? "FALHA" : "OK");
// U08 funções de escape duplicadas
reg("U08", "Implementações de escape independentes (render.js esc, grade-preview esc, workflow escapeHtml, auditoria esc)", { observacao: "4 cópias com a mesma regex; ver arquivo B. Apenas render.esc é exportada." }, "OBS");
// U09 calcularMapaCalor: intervalo [h, h+1) e semântica
const mapa = grade.calcularMapaCalor([{ dia: "Segunda", inicio: "08:00", fim: "10:00" }, { dia: "Segunda", inicio: "09:30", fim: "10:00" }, { dia: "Segunda", inicio: "13:30", fim: "14:00" }]);
reg("U09", "Mapa de calor: contagem por hora cheia (08h, 09h, 13h, 10h)", { "08": mapa.celulas["Segunda|8"].length, "09": mapa.celulas["Segunda|9"].length, "10": mapa.celulas["Segunda|10"].length, "13": mapa.celulas["Segunda|13"].length, pico: mapa.pico }, (mapa.celulas["Segunda|9"].length === 2 && mapa.celulas["Segunda|10"].length === 0) ? "OK" : "FALHA");
// U10 runGradeFlowAction: entradas inválidas
const fake = (o) => ({ id: "wf-docente-form", dataset: { courseId: "PSA1200" }, _o: o });
global.FormData = class { constructor(f) { this.o = f._o; } get(k) { return this.o[k] ?? null; } };
const s3 = wf.makeGradeFlowState();
const r10 = {
  vagasNegativas: wf.runGradeFlowAction(s3, "submit-teacher", "PSA1200", fake({ oferta: "sim", dia: "Terça-feira", inicio: "14:30", fim: "17:30", docente: "X", vagas: "-1", vagasLivres: "0", vagasIntercambio: "0" })),
  vagasFracionarias: wf.runGradeFlowAction(s3, "submit-teacher", "PSA1200", fake({ oferta: "sim", dia: "Terça-feira", inicio: "14:30", fim: "17:30", docente: "X", vagas: "1.5", vagasLivres: "0", vagasIntercambio: "0" })),
  vagasVazias: wf.runGradeFlowAction(s3, "submit-teacher", "PSA1200", fake({ oferta: "sim", dia: "Terça-feira", inicio: "14:30", fim: "17:30", docente: "X", vagas: "", vagasLivres: "", vagasIntercambio: "" })),
  fimAntesInicio: wf.runGradeFlowAction(s3, "submit-teacher", "PSA1200", fake({ oferta: "sim", dia: "Terça-feira", inicio: "14:30", fim: "08:00", docente: "X", vagas: "1", vagasLivres: "0", vagasIntercambio: "0" })),
  diaForaDaLista: wf.runGradeFlowAction(s3, "submit-teacher", "PSA1200", fake({ oferta: "sim", dia: "Domingo", inicio: "14:30", fim: "17:30", docente: "X", vagas: "1", vagasLivres: "0", vagasIntercambio: "0" })),
  formularioDeOutraDisciplina: wf.runGradeFlowAction(s3, "submit-teacher", "PSA2811", fake({})),
  acaoDesconhecida: wf.runGradeFlowAction(s3, "apagar-tudo", "PSA1200", null),
};
r10.estadoAposDiaForaDaLista = s3.disciplines[0].dia;
reg("U10", "Fluxo docente: validações de vagas, horário, dia e ação desconhecida", r10, "OBS");
writeFileSync(path.join(raiz, "docs/auditorias/frontend-grok/evidencias/05-unidade-contratos.json"), JSON.stringify({ meta: { data: new Date().toISOString(), node: process.version }, testes: R }, null, 1));
