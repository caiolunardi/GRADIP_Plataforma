// P6 — conteúdo e hierarquia: contratos de texto e estrutura das telas.
import test from "node:test";
import assert from "node:assert/strict";
import { modulos,perfilDoModulo,formIds,byId } from "../../src/modules/catalog.js";
import { gradeDefaults } from "../../src/modules/grade-preview.js";
import { makeGradeFlowState } from "../../src/modules/grade-workflow-preview.js";
import { makeAuditPreviewState } from "../../src/modules/auditoria-preview.js";
import { renderPage,renderShell } from "../../src/pages/render.js";

const state=(view,tab="")=>({view,audience:perfilDoModulo(view),fixedAudience:null,
 navMode:"sidebar",grade:gradeDefaults(false),workflow:makeGradeFlowState(),
 audit:makeAuditPreviewState(),tab,modal:null,rows:0});
const shell=view=>{const s=state(view);return renderShell(s,renderPage(s));};
const routes=modulos.filter(m=>m.id!=="inicio").map(m=>m.id);

test("P6: nenhuma tela exibe jargão de implementação ao usuário",()=>{
 const proibidos=[/Componentes compartilhados/,/Componentes reutilizados/,/Centralizada/,/folha de estilos/i,/navegação centralizada/i,/mesmo layout/i];
 for(const id of routes){
  const html=shell(id);
  for(const re of proibidos)assert.doesNotMatch(html,re,id+" contém "+re);
 }
});
test("P6: Painel do Aluno orienta o pedido em três passos, sem métricas do protótipo",()=>{
 const html=renderPage(state("painel-solicitacoes"));
 assert.doesNotMatch(html,/class="metrics"/);
 assert.equal((html.match(/<li><strong>/g)||[]).length,3);
 assert.match(html,/class="how-steps"/);
 assert.match(html,/Nesta prévia, nada é enviado/);
});
test("P6: cada formulário lista o que o estudante vai precisar, a partir dos próprios campos",()=>{
 for(const id of formIds){
  const html=renderPage(state(id));
  assert.match(html,/<h3>O que você vai precisar<\/h3>/,id);
  const fields=byId[id].sections.flatMap(s=>s.fields||[]);
  const obrig=fields.filter(f=>f.type!=="checkbox"&&f.type!=="file"&&f.label.includes("*"));
  for(const f of obrig)assert.match(html,new RegExp("<li>"+f.label.replace(/\s*\*\s*$/,"").replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"</li>"),id+": "+f.label);
 }
});
test("P6: cabeçalho mostra o portal, agrupa preferências e não repete versão",()=>{
 const aluno=shell("abertura-form"),serv=shell("pessoas");
 assert.match(aluno,/<strong>Portal do Aluno<\/strong>/);
 assert.match(serv,/<strong>Portal dos Servidores<\/strong>/);
 assert.match(aluno,/<details class="prefs-menu">[\s\S]*id="theme-control"[\s\S]*data-action="toggle-layout"[\s\S]*<\/details>/);
 assert.match(aluno,/<label class="theme-label" for="theme-control">Aparência<\/label>/);
 assert.doesNotMatch(aluno,/Laboratório V\d/);
 // A troca de público só aparece no laboratório, dentro das preferências.
 const fixo={...state("abertura-form"),fixedAudience:"aluno"};
 assert.doesNotMatch(renderShell(fixo,renderPage(fixo)),/Trocar visualização beta/);
});
test("P6: Grade, Fluxo e Auditoria não têm segundo sobretítulo competindo com o H1",()=>{
 for(const id of ["grade","grade-aluno","fluxo-grade","fluxo-grade-docente","auditoria"]){
  const html=renderPage(state(id));
  assert.doesNotMatch(html,/class="(gp-eyebrow|wf-kicker)"/,id);
  assert.doesNotMatch(html,/GOVERNANÇA · TRANSPARÊNCIA OPERACIONAL/,id);
  assert.equal((shell(id).match(/<h1[\s>]/g)||[]).length,1,id);
 }
});
