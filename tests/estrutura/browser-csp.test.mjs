// S-03 (auditoria de segurança de 02/12/2026): a CSP que o portal publicado
// manda (laboratorio/trt-demo/worker.mjs) não pode quebrar o PDF.js nem o OCR,
// que rodam em workers da própria origem e compilam WebAssembly. O servidor
// local do Vite responde com os mesmos cabeçalhos; nenhuma rede externa.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {CABECALHOS_DE_SEGURANCA} from '../../laboratorio/trt-demo/worker.mjs';

// PDF mínimo de uma página com texto (Helvetica), só para o PDF.js abrir.
function pdfMinimo(){
 const conteudo='BT /F1 18 Tf 72 720 Td (Disciplina ficticia) Tj ET';
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',`<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 let t='%PDF-1.4\n';const off=[];objs.forEach((o,i)=>{off.push(t.length);t+=`${i+1} 0 obj\n${o}\nendobj\n`;});
 const x=t.length;t+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n${off.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
 return Buffer.from(t,'latin1').toString('base64');
}

test('CSP do portal: PDF.js e OCR (tesseract, WebAssembly) funcionam sem violação',{timeout:180000},async t=>{
 const server=await createServer({configFile:'vite.config.mjs',envDir:'/tmp/sem-ambiente-csp',server:{host:'127.0.0.1',port:4591,strictPort:true,headers:CABECALHOS_DE_SEGURANCA,hmr:false},logLevel:'warn'});
 await server.listen();t.after(()=>server.close());
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});t.after(()=>browser.close());
 const p=await browser.newPage();
 const violacoes=[];
 p.on('console',m=>{if(/Content Security Policy|Refused to/i.test(m.text()))violacoes.push(m.text());});
 await p.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const resposta=await p.goto('http://127.0.0.1:4591/');
 assert.equal(resposta.headers()['content-security-policy'],CABECALHOS_DE_SEGURANCA['content-security-policy']);
 await p.evaluate(()=>document.addEventListener('securitypolicyviolation',e=>{(window.__csp??=[]).push(e.violatedDirective+' '+e.blockedURI);}));
 const texto=await p.evaluate(async b=>{
  const pdfjs=await import('/node_modules/pdfjs-dist/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc='/node_modules/pdfjs-dist/build/pdf.worker.min.mjs';
  const doc=await pdfjs.getDocument({data:Uint8Array.from(atob(b),c=>c.charCodeAt(0)),isEvalSupported:false}).promise;
  const pg=await doc.getPage(1);return (await pg.getTextContent()).items.map(i=>i.str).join(' ');
 },pdfMinimo());
 assert.match(texto,/Disciplina ficticia/);
 const ocr=await p.evaluate(async()=>{
  // O mesmo módulo que a tela usa, com o caminho que o Vite deu ao pacote.
  const fonte=await (await fetch('/src/modules/estrutura-leitura.js')).text();
  const m=await import(/import\(["']([^"']*tesseract[^"']*)["']\)/.exec(fonte)[1]);const createWorker=m.createWorker??m.default.createWorker;
  const w=await createWorker('por',1,{workerPath:new URL('/ocr-b10/worker.min.js',location.origin).href,corePath:new URL('/ocr-b10/core',location.origin).href,langPath:new URL('/ocr-b10',location.origin).href,gzip:false,cacheMethod:'none',workerBlobURL:false});
  const c=document.createElement('canvas');c.width=900;c.height=160;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';x.font='64px serif';x.fillText('PSICOLOGIA 2027',30,105);
  const r=await w.recognize(c);await w.terminate();return r.data.text;
 });
 assert.match(ocr.toUpperCase(),/PSICOLOGIA/);
 assert.deepEqual([...violacoes,...(await p.evaluate(()=>window.__csp??[]))],[]);
});
