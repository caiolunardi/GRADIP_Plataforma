// Todo card do aluno que nasce em "Consultando prazo…" precisa ser atualizado
// pelo catálogo; senão fica preso no selo (caso da 2ª via do BUSP, 07/12/2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const ler=f=>readFileSync(new URL('../../'+f,import.meta.url),'utf8');
const lista=(texto,re)=>JSON.parse(texto.match(re)[1].replaceAll("'",'"'));
test('cards com selo de prazo são todos atualizados pelo catálogo',()=>{
 const comSelo=lista(ler('src/pages/render.js'),/const teste=(\[[^\]]*\])\.includes\(m\.id\)/);
 const nativos=lista(ler('src/modules/catalogo-formularios.js'),/const NATIVOS=(\[[^\]]*\]);/);
 // O intercambista tem selo composto (inclusão + exclusão), tratado à parte.
 for(const id of comSelo.filter(id=>id!=='intercambio-form'))assert.ok(nativos.includes(id),id);
 assert.ok(ler('src/modules/catalogo-formularios.js').includes("data-id=\"intercambio-form\""));
});
