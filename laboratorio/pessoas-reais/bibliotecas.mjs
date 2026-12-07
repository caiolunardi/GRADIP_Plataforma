// Confere se as bibliotecas de execução dos portais (as do package-lock.json
// que não são de desenvolvimento nem opcionais, como o OCR e o leitor de PDF
// da Estrutura Curricular) estão instaladas na raiz do repositório, nas
// versões travadas. Código de saída 0: prontas; 3: o operador roda
// `npm ci --omit=dev` na raiz. Fica em Node porque o ConvertFrom-Json do
// PowerShell 5.1 não lê a chave vazia do package-lock.json.
import {readFileSync,existsSync} from 'node:fs';
export function bibliotecasFaltando(raiz){
 const trava=JSON.parse(readFileSync(new URL('package-lock.json',raiz),'utf8')).packages??{};
 return Object.entries(trava).filter(([k,v])=>k.startsWith('node_modules/')&&!v.dev&&!v.optional&&!v.devOptional&&!v.peer).filter(([k,v])=>{
  const f=new URL(k+'/package.json',raiz);
  return !existsSync(f)||JSON.parse(readFileSync(f,'utf8')).version!==v.version;
 }).map(([k])=>k.slice('node_modules/'.length));
}
if(import.meta.url===new URL(process.argv[1],'file://').href||process.argv[1]?.endsWith('bibliotecas.mjs')){
 const faltam=bibliotecasFaltando(new URL('../../',import.meta.url));
 if(faltam.length)console.log('Bibliotecas dos portais ausentes ou em outra versao: '+faltam.join(', '));
 process.exitCode=faltam.length?3:0;
}
