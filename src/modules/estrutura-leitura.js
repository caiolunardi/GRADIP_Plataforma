import csv from '../../shared/estrutura/legado-csv.mjs';
import pdf from '../../shared/estrutura/legado-pdf.mjs';
import {criarFontePdf} from './estrutura-fontes-pdf.js';
export function textoCsv(bytes){try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{return new TextDecoder('windows-1252').decode(bytes);}}
export async function lerArquivoEstrutura(arquivo,{sinal={},aoProgredir=()=>{},porUnidade=false}={}){
 if(!arquivo||arquivo.size<1||arquivo.size>30*1024*1024)throw new Error('Escolha um arquivo de até 30 MiB.');
 const bytes=new Uint8Array(await arquivo.arrayBuffer());
 if(porUnidade)return {texto:textoCsv(bytes),arquivo:arquivo.name};
 if(/\.csv$/i.test(arquivo.name))return csv.lerBytes(bytes,arquivo.name);
 if(!/\.pdf$/i.test(arquivo.name)||new TextDecoder().decode(bytes.subarray(0,5))!=='%PDF-')throw new Error('Selecione o CSV ou PDF exportado do Júpiter.');
 const [pdfjs,{default:workerSrc}]=await Promise.all([import('pdfjs-dist/build/pdf.mjs'),import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);pdfjs.GlobalWorkerOptions.workerSrc=workerSrc;
 const ler=criarFontePdf(pdfjs,async()=>{const {createWorker}=await import('tesseract.js');return createWorker('por',1,{workerPath:new URL('/ocr-b10/worker.min.js',location.origin).href,corePath:new URL('/ocr-b10/core',location.origin).href,langPath:new URL('/ocr-b10',location.origin).href,gzip:false,cacheMethod:'none',workerBlobURL:false});});
 const {paginas,modo}=await ler(bytes,{sinal,aoProgredir});
 return pdf.analisar(paginas,{modo,arquivo:arquivo.name,tamanhoBytes:bytes.length});
}
