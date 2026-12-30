#!/usr/bin/env node
// Monta a pasta que o Chrome e o Brave carregam: fontes da extensão, leitor e
// motor do portal (shared/historico) e PDF.js. Nada é editado na cópia.
//   node extensao/montar.mjs [saída]     (padrão: dist/gradip-bridge)
import {cpSync,mkdirSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const RAIZ=fileURLToPath(new URL('..',import.meta.url));
export const LEITOR=['parser.mjs','regras.mjs','config.mjs','motor-legado.mjs'];
export function montar(saida=join(RAIZ,'dist/gradip-bridge')){
 rmSync(saida,{recursive:true,force:true});mkdirSync(join(saida,'pdfjs'),{recursive:true});mkdirSync(join(saida,'historico'));
 cpSync(join(RAIZ,'extensao/bridge'),saida,{recursive:true});
 for(const f of LEITOR)cpSync(join(RAIZ,'shared/historico',f),join(saida,'historico',f));
 for(const f of ['pdf.min.mjs','pdf.worker.min.mjs'])cpSync(join(RAIZ,'node_modules/pdfjs-dist/build',f),join(saida,'pdfjs',f));
 cpSync(join(RAIZ,'public/licenses/pdfjs-dist-LICENSE'),join(saida,'pdfjs/LICENSE'));
 return saida;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log(montar(process.argv[2]?resolve(process.argv[2]):undefined));
