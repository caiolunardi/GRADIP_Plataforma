import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {renderShell} from "../../src/pages/render.js";
import {modulos,perfilDoModulo} from "../../src/modules/catalog.js";

const css=name=>readFileSync("src/design/"+name,"utf8");
const html=()=>readFileSync("design-lab.html","utf8");
const shell=(view="painel-servidores")=>renderShell({
 view,audience:perfilDoModulo(view),navMode:"sidebar",fixedAudience:"servidor",
 grade:{ref:"2027/1"},modal:null
},"<p>Conteúdo de teste</p>");

test("V3: quatro folhas especializadas carregadas por último na ordem contratual",()=>{
 const main=readFileSync("src/main.js","utf8");
 const names=["v3-tokens.css","v3-shell.css","v3-components.css","v3-pages.css"];
 let cursor=main.indexOf("pages-p3.css");
 assert.ok(cursor>=0);
 for(const name of names){
  const at=main.indexOf(name,cursor);
  assert.ok(at>cursor,"Ordem inválida "+name);
  assert.equal(main.split(name).length-1,1);
  cursor=at;
 }
});
test("V3: opt-in explícito e identificação do arquétipo em Shell",()=>{
 const out=shell();
 assert.match(out,/data-design-system="v3"/);
 assert.match(out,/data-page-kind="servers"/);
 assert.match(shell("abertura-form"),/data-page-kind="form"/);
 assert.match(shell("grade"),/data-page-kind="timetable"/);
 assert.match(shell("auditoria"),/data-page-kind="audit-preview"/);
});
test("V3: catálogo tem 33 módulos (entrada única do aluno de 24/12/2026) e preserva as rotas anteriores",()=>{
 assert.equal(modulos.length,33);
 assert.ok(modulos.every(m=>m.id&&m.title&&m.type));
});
test("V3: tokens não sobrescrevem a paleta fonte --gradip- e são temas dinâmicos",()=>{
 const tokens=css("v3-tokens.css");
 assert.match(tokens,/--v3-paper:var\(--gradip-surface\)/);
 assert.match(tokens,/--v3-accent:var\(--gradip-primary\)/);
 assert.match(tokens,/--v3-focus:var\(--gradip-focus\)/);
 assert.match(tokens,/:root\[data-theme="dark"\]/);
 assert.ok(!/--gradip-[a-z-]+\s*:/.test(tokens));
});
test("V3: cores de texto e ação primária do tema institucional têm contraste >=4.5:1",()=>{
 const theme=css("legacy-theme.css");
 const [light,darkPart]=theme.split(':root[data-theme="dark"]');
 assert.ok(light&&darkPart);
 const dark=darkPart.split("html {")[0];
 const token=(scope,name)=>{
  const match=scope.match(new RegExp("--gradip-"+name+":\\s*(#[0-9a-fA-F]{6})"));
  assert.ok(match,"Token ausente "+name);
  return match[1];
 };
 const luminance=value=>{
  const channels=[1,3,5].map(i=>parseInt(value.slice(i,i+2),16)/255);
  return channels.map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4)
   .reduce((sum,v,i)=>sum+v*[0.2126,0.7152,0.0722][i],0);
 };
 const contrast=(a,b)=>{
  const values=[luminance(a),luminance(b)].sort((x,y)=>y-x);
  return (values[0]+0.05)/(values[1]+0.05);
 };
 for(const scope of [light,dark]){
  for(const [foreground,background] of [
   ["text","bg"],["text-muted","surface"],
   ["link","info-bg"],["on-primary","primary"]
  ]){
   const ratio=contrast(token(scope,foreground),token(scope,background));
   assert.ok(ratio>=4.5,foreground+"/"+background+" "+ratio.toFixed(2));
  }
 }
});
test("V3: navegação usa sidebar real existente sem substituir links de módulos",()=>{
 const out=shell("pessoas");
 assert.match(out,/class="sidebar"/);
 assert.match(out,/href="#\/servidor\/pessoas"/);
 assert.match(out,/aria-current="page"/);
 assert.match(out,/Navegação principal/);
});
test("V3: marcas IPUSP e USP permanecem nos arquivos originais, com tema correspondente",()=>{
 const out=shell();
 for(const asset of ["ipusp-azul.svg","ipusp-branco.svg","usp-preto.svg","usp-branco.svg"]){
  assert.ok(out.includes(asset),asset);
 }
 assert.match(out,/class="logo-light"/);
 assert.match(out,/class="logo-dark"/);
});
test("V3: não modifica semântica ARIA de modais, tabs nem campos em CSS",()=>{
 const styles=[css("v3-shell.css"),css("v3-components.css"),css("v3-pages.css")].join("\n");
 assert.match(styles,/\.tabs \[role="tab"\]\[aria-selected="true"\]/);
 assert.match(styles,/\.modal-dialog/);
 assert.match(styles,/:focus-visible/);
 assert.ok(!styles.includes("pointer-events:none!important"));
 assert.ok(!styles.includes("display:none!important"));
});
test("V3: respeita movimento reduzido e largura mobile com estratégia por arquétipo",()=>{
 const styles=[css("v3-shell.css"),css("v3-components.css"),css("v3-pages.css")].join("\n");
 assert.match(styles,/@media\s*\(max-width:790px\)/);
 assert.match(styles,/@media\s*\(max-width:530px\)/);
 assert.match(styles,/prefers-reduced-motion:reduce/);
 assert.match(styles,/data-page-kind="form"/);
 assert.match(styles,/data-page-kind="timetable"/);
});
test("V3: tabelas preservam scroll em região focável e cabeçalhos",()=>{
 const out=shell();
 assert.match(out,/id="main-content"/);
 const styles=css("v3-components.css");
 assert.match(styles,/\.table-scroll/);
 assert.match(styles,/tbody tr:last-child/);
 assert.ok(!styles.includes("table{display:block"));
});
test("V3: arquivo de laboratório não adiciona endpoint de coleta",()=>{
 const s=html();
 assert.match(s,/LABORATÓRIO VISUAL/);
 assert.match(s,/(sem envio|nem envio) de solicitações/i);
 assert.ok(!/\b(fetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon)\b/.test(s));
 assert.ok(!/<form[^>]+action=/.test(s));
 assert.match(s,/addEventListener\("submit"/);
 assert.match(s,/preventDefault\(\)/);
 assert.match(s,/data-lab-row/);
});
test("V3: laboratório permite claro/escuro e sistema, sem mexer no armazenamento do usuário",()=>{
 const s=html();
 assert.match(s,/<option value="system">Sistema<\/option>/);
 assert.match(s,/<option value="light">Claro<\/option>/);
 assert.match(s,/<option value="dark">Escuro<\/option>/);
 assert.match(s,/id="lab-design"/);
 assert.match(s,/<option value="legacy">Base anterior<\/option>/);
 assert.match(s,/removeAttribute\("data-design-system"\)/);

 assert.match(s,/prefers-color-scheme: dark/);
 assert.ok(!s.includes("localStorage"));
 assert.ok(!s.includes("sessionStorage"));
});
test("V3: catálogo visual inclui formulário, gestão, Grade e exemplos institucionais",()=>{
 const s=html();
 for(const label of ["Formulários","Gestão","Grade e Auditoria","Tokens semânticos","Clareza Institucional"]){
  assert.ok(s.includes(label),"Ausente: "+label);
 }
 assert.match(s,/name="viewport"/);
 assert.match(s,/name="robots" content="noindex,nofollow"/);
});
test("V3: laboratório mantém regiões e controles rotulados",()=>{
 const s=html();
 for(const name of ["aria-label=\"Navegação do laboratório\"","id=\"main-content\"","aria-live=\"polite\"","id=\"lab-search\"","<caption class=\"visually-hidden\">"]){
  assert.ok(s.includes(name),"Ausente: "+name);
 }
 assert.match(s,/<th scope="col">/);
});
test("V3: sem importação de bibliotecas visuais, fontes ou rastreadores remotos",()=>{
 const styles=[css("v3-tokens.css"),css("v3-shell.css"),css("v3-components.css"),css("v3-pages.css")].join("\n");
 assert.ok(!/@import\s+url\s*\(\s*https?:/i.test(styles));
 assert.ok(!/https?:\/\//.test(styles));
 assert.ok(!/\b(google-fonts|fontawesome|bootstrap|tailwind)\b/i.test(styles));
 assert.ok(!/@font-face/.test(styles));
});
test("V3: CSS reversible com uma marca e folhas aditivas",()=>{
 const main=readFileSync("src/main.js","utf8");
 const render=readFileSync("src/pages/render.js","utf8");
 assert.equal((render.match(/data-design-system="v3"/g)||[]).length,1);
 assert.equal((main.match(/v3-[a-z-]+\.css/g)||[]).length,4);
 for(const p of ["v3-shell.css","v3-components.css","v3-pages.css"]){
  assert.match(css(p),/data-design-system="v3"/);
 }
});
