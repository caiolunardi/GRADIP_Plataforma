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
 assert.equal(matches.length,11);
 const original=matches.slice(0,7);
 for(const c of original.slice(1,4))assert.ok(ratio(c,"#101e28")>=4.5,c);
 for(const c of [original[0],...original.slice(4)])assert.ok(ratio(c,"#f8fafc")>=4.5,c);
});
test("P4-RN06 fluxo colaborativo: tipos e chip informativo no claro têm contraste AA",()=>{
 const cssText=css();
 const expected=[
  [".wf-type.wf-obrigatoria","#095f3a","#1f9c61",0.13],
  [".wf-type.wf-eletiva","#185799","#347ed5",0.13],
  [".wf-type.wf-livre","#8e276b","#cf4d9b",0.13],
  [".wf-chip.wf-chip-info","#184f87","#2574d2",0.10]
 ];
 const luma=hex=>[0.2126,0.7152,0.0722].reduce((sum,k,i)=>{
  const v=parseInt(hex.slice(1+2*i,3+2*i),16)/255;
  return sum+k*(v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
 },0);
 const contrast=(a,b)=>(Math.max(luma(a),luma(b))+0.05)/(Math.min(luma(a),luma(b))+0.05);
 const blend=(a,b,alpha)=>"#"+[1,3,5].map(i=>
  Math.round(parseInt(a.slice(i,i+2),16)*alpha+parseInt(b.slice(i,i+2),16)*(1-alpha))
   .toString(16).padStart(2,"0")).join("");
 for(const [selector,color,paint,alpha] of expected){
  const declaration=new RegExp(selector.replaceAll(".","\\.")+"\\{color:"+color+";\\}");
  assert.match(cssText,declaration);
  const background=blend(paint,blend(paint,"#ffffff",alpha),alpha);
  assert.ok(contrast(color,background)>=4.5,selector+" não alcança 4.5:1");
 }
 assert.match(cssText,/:root:not\(\[data-theme="dark"\]\) \.app-shell\[data-design-system="v3"\] \.wf-page/);
});
