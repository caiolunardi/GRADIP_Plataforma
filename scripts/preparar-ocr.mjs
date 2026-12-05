import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {mkdirSync,copyFileSync,readdirSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url);
// Todos os recursos do OCR ficam na própria publicação. Nenhum arquivo do
// usuário é enviado para um reconhecedor externo.
export function prepararOcr(){
 const raiz=new URL('../public/ocr-b10/',import.meta.url),core=dirname(require.resolve('tesseract.js-core/package.json'));
 mkdirSync(new URL('core/',raiz),{recursive:true});
 for(const nome of readdirSync(core))if(/\.(js|wasm)$/.test(nome)||nome==='LICENSE')copyFileSync(join(core,nome),new URL('core/'+nome,raiz));
 const tess=dirname(require.resolve('tesseract.js/package.json'));
 copyFileSync(join(tess,'dist/worker.min.js'),new URL('worker.min.js',raiz));copyFileSync(join(tess,'LICENSE.md'),new URL('LICENSE.tesseract.txt',raiz));
 const modelo=readFileSync(new URL('por.traineddata',raiz));
 if(createHash('sha256').update(modelo).digest('hex')!=='c4932b937207a9514b7514d518b931a99938c02a28a5a5a553f8599ed58b7deb')throw new Error('Modelo português do OCR diverge da referência do legado.');
}
