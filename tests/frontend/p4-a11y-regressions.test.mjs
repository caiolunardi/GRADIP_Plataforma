import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderGradePreview, gradeDefaults } from "../../src/modules/grade-preview.js";

const grade=(visual)=>renderGradePreview({audience:"aluno",grade:{
 ...gradeDefaults(visual==="agenda"),ref:"2026/2",semestre:"2",visual
}});
const cards=(html)=>[...html.matchAll(/<button type="button" class="gp-aula[^"]*"[^>]*>[\s\S]*?<\/button>/g)].map(m=>m[0]);
const css=()=>readFileSync("src/design/a11y-p4.css","utf8");

test("P4-RN01 Grade: nomes de botões vêm de seus textos visíveis, sem aria-label divergente",()=>{
 for(const visual of ["agenda","semana"]){
  const buttons=cards(grade(visual));
  assert.ok(buttons.length>=5);
  for(const card of buttons){
   assert.doesNotMatch(card,/aria-label=/);
   assert.match(card,/data-action="grade-detail"/);
   assert.match(card,/class="gp-aula-hora"/);
   assert.match(card,/class="gp-aula-natureza"/);
   assert.match(card,/<strong>/);
   assert.match(card,/class="gp-aula-codigo"/);
   assert.match(card,/class="gp-aula-aba"/);
  }
 }
});
test("P4-RN02 a folha corretiva carrega depois da V3 e não modifica tokens globais",()=>{
 const main=readFileSync("src/main.js","utf8"),s=css();
 assert.ok(main.indexOf('import "./design/a11y-p4.css";')>main.indexOf('import "./design/v3-pages.css";'));
 assert.doesNotMatch(s,/--gradip-[a-z-]+\s*:/);
 assert.doesNotMatch(s,/body\s*\{[^}]*overflow-x:\s*hidden/);
});
test("P4-RN03 Auditoria: grid minmax(0,1fr) e tabela com overflow interno",()=>{
 const s=css();
 assert.match(s,/\.aud-screen\{\s*min-width:0;\s*grid-template-columns:minmax\(0,1fr\)/);
 assert.match(s,/\.aud-main\{\s*min-width:0;\s*grid-template-columns:minmax\(0,1fr\)/);
 assert.match(s,/\.aud-table-wrap\{[\s\S]*?width:100%;[\s\S]*?overflow-x:auto/);
 assert.match(s,/\.aud-table-wrap\{[\s\S]*?contain:layout paint;/);
 // Confirmar que o breakpoint inferior não reintroduz o mínimo automático
 // de grid-template-columns:1fr do CSS legado.
 assert.match(s,/@media\s*\(max-width:1150px\)\{[\s\S]*?\.aud-columns\{\s*grid-template-columns:minmax\(0,1fr\)/);
 assert.match(s,/@media\s*\(max-width:650px\)\{[\s\S]*?\.aud-side\{\s*grid-template-columns:minmax\(0,1fr\)/);
});
test("P4-RN04 correções de contraste são específicas aos temas",()=>{
 const s=css();
 assert.match(s,/:root\[data-theme="dark"\].*\.gp-aula\.gp-obrigatoria/);
 assert.match(s,/:root:not\(\[data-theme="dark"\]\).*\.wf-mini-lesson\.wf-obrigatoria/);
 assert.match(s,/\.aud-status\.aud-deny\{\s*color:#704000;/);
});
test("P4-RN05 cores corretivas têm contraste de texto >= 4.5 nos fundos representativos",()=>{
 const luma=hex=>[.2126,.7152,.0722].reduce((sum,k,i)=>{
  const channel=parseInt(hex.slice(1+i*2,3+i*2),16)/255;
  const v=channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;
  return sum+k*v;
 },0);
 const ratio=(a,b)=>{const x=luma(a),y=luma(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 const matches=[...css().matchAll(/\bcolor:(#[a-f0-9]{6})/gi)].map(m=>m[1]);
 assert.equal(matches.length,7);
 for(const c of matches.slice(1,4))assert.ok(ratio(c,"#101e28")>=4.5,c);
 for(const c of [matches[0],...matches.slice(4)])assert.ok(ratio(c,"#f8fafc")>=4.5,c);
});
