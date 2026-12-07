import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {bibliotecasFaltando} from './bibliotecas.mjs';
test('operador: confere as bibliotecas de execução dos portais pelo package-lock.json',t=>{
 const d=mkdtempSync(join(tmpdir(),'gradip-bib-'));t.after(()=>rmSync(d,{recursive:true,force:true}));
 const pacote=(nome,versao)=>{mkdirSync(join(d,'node_modules',nome),{recursive:true});writeFileSync(join(d,'node_modules',nome,'package.json'),JSON.stringify({name:nome,version:versao}));};
 writeFileSync(join(d,'package-lock.json'),JSON.stringify({packages:{'':{name:'raiz'},'node_modules/ocr':{version:'7.0.0'},'node_modules/pdf':{version:'6.5.438'},'node_modules/vite':{version:'7.1.0',dev:true},'node_modules/canvas':{version:'1.0.0',optional:true}}}));
 const raiz=pathToFileURL(d+'/');
 assert.deepEqual(bibliotecasFaltando(raiz),['ocr','pdf']);
 pacote('ocr','7.0.0');pacote('pdf','6.0.0');
 assert.deepEqual(bibliotecasFaltando(raiz),['pdf'],'versão diferente da travada também conta');
 pacote('pdf','6.5.438');
 assert.deepEqual(bibliotecasFaltando(raiz),[],'dev e opcionais não são exigidas');
});
