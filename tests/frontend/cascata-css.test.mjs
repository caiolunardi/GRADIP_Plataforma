// P6b — cascata CSS explícita por @layer (CFUX-036).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const main=readFileSync("src/main.js","utf8");
const read=p=>readFileSync("src/"+p.replace(/^\.\//,""),"utf8");
const imports=[...main.matchAll(/import "\.\/([^"]+\.css)";/g)].map(m=>m[1]);
const semComentarios=s=>s.replace(/\/\*[\s\S]*?\*\//g,"").trim();
const ORDEM=["tema","base","modulos","componentes","paginas","v3","ajustes","estados"];
const CAMADA={"design/legacy-theme.css":"tema","styles.css":"base","design/legacy-look.css":"base",
 "design/grade-preview.css":"modulos","design/grade-workflow-preview.css":"modulos",
 "design/auditoria-preview.css":"modulos","design/sidebar-categorias.css":"modulos",
 "design/components-p2.css":"componentes","design/pages-p3.css":"paginas",
 "design/v3-tokens.css":"v3","design/v3-shell.css":"v3","design/v3-components.css":"v3","design/v3-pages.css":"v3",
 "design/v3-conteudo-p6.css":"ajustes","design/a11y-p4.css":"ajustes","design/estados.css":"estados"};

test("P6b: a ordem das camadas é declarada antes de qualquer folha",()=>{
 assert.equal(imports[0],"design/layers.css");
 const decl=semComentarios(read("design/layers.css"));
 assert.equal(decl,"@layer "+ORDEM.join(", ")+";");
});
test("P6b: toda folha importada está inteira dentro da sua camada",()=>{
 const folhas=imports.slice(1);
 assert.deepEqual([...folhas].sort(),Object.keys(CAMADA).sort());
 for(const f of folhas){
  const s=semComentarios(read(f));
  assert.ok(s.startsWith("@layer "+CAMADA[f]+"{"),f+" deveria abrir @layer "+CAMADA[f]);
  assert.ok(s.endsWith("}"),f);
  // Um único bloco de camada por arquivo: nada fica fora dele.
  assert.equal((s.match(/@layer\s+[a-z0-9-]+\s*\{/g)||[]).length,1,f);
 }
 // A ordem de importação respeita a ordem das camadas.
 const pos=folhas.map(f=>ORDEM.indexOf(CAMADA[f]));
 assert.deepEqual(pos,[...pos].sort((a,b)=>a-b));
});
test("P6b: !important só nos usos previstos",()=>{
 const permitidos={"design/components-p2.css":9,"design/estados.css":1,"design/legacy-theme.css":4,"design/grade-preview.css":2};
 for(const f of Object.keys(CAMADA)){
  const n=(semComentarios(read(f)).match(/!important/g)||[]).length;
  assert.equal(n,permitidos[f]||0,f+": "+n+" !important");
 }
});
test("P6b: [hidden], logos por tema e erro de campo definidos uma única vez",()=>{
 const todas=Object.keys(CAMADA).map(f=>semComentarios(read(f))).join("\n");
 assert.equal((todas.match(/(^|[\s,}])\[hidden\]\s*\{/g)||[]).length,1);
 assert.equal((todas.match(/\.logo-dark\s*\{/g)||[]).length,2); // escondida no claro, visível no escuro
 assert.equal((todas.match(/\.field \[aria-invalid="true"\]\s*\{/g)||[]).length,1);
 const estados=read("design/estados.css");
 assert.match(estados,/\[hidden\]\{display:none!important\}/);
 assert.match(estados,/\[data-theme="dark"\] \.logo-dark\{display:block\}/);
});
test("P6b: laboratório carrega a declaração de camadas primeiro",()=>{
 const lab=readFileSync("design-lab.html","utf8");
 const links=[...lab.matchAll(/<link rel="stylesheet" href="\/src\/([^"]+)">/g)].map(m=>m[1]);
 assert.equal(links[0],"design/layers.css");
 assert.ok(links.includes("design/estados.css"));
});
