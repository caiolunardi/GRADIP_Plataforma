// Expressao autocontida para o navegador e os controles Node; dados sinteticos.
(() => {
 const imagens={"PNG":"iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGNkCp7KwMDAxMDAwMDAAAAKjwDuQUzXoAAAAABJRU5ErkJggg==","JPEG":"/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAACAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDgaKKK+qPlj//Z"};
 const MiB=1024*1024,limite=10*MiB;
 const casos=Object.freeze([
  {caso:'PNG',formato:'PNG',ext:'png',aceito:true},
  {caso:'JPEG',formato:'JPEG',ext:'jpg',aceito:true},
  {caso:'HTML_PDF',formato:'PDF',ext:'pdf',aceito:false,erro:'FORMATO_NAO_ACEITO'},
  {caso:'PDF_1M',formato:'PDF',ext:'pdf',aceito:true,tamanho:MiB},
  {caso:'PDF_5M',formato:'PDF',ext:'pdf',aceito:true,tamanho:5*MiB},
  {caso:'PDF_99M',formato:'PDF',ext:'pdf',aceito:true,tamanho:Math.floor(9.9*MiB)},
  {caso:'EXCESSO_101M',formato:'PDF',ext:'pdf',aceito:false,tamanho:Math.ceil(10.1*MiB),erro:'ARQUIVO_GRANDE_DEMAIS'}
 ]);
 function pdf(alvo){
  let pad=0;
  for(let tentativa=0;tentativa<8;tentativa++){
   const stream='BT /F1 12 Tf 40 780 Td (GRADIP HOMOLOGACAO - documento ficticio sem dados pessoais) Tj ET\n%'+ 'x'.repeat(pad)+'\n';
   const objetos=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream'];
   let s='%PDF-1.4\n';const offs=[];
   objetos.forEach((o,i)=>{offs.push(s.length);s+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
   const x=s.length;s+='xref\n0 6\n0000000000 65535 f \n';offs.forEach(o=>{s+=String(o).padStart(10,'0')+' 00000 n \n';});
   s+='trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF\n';
   if(s.length===alvo)return new TextEncoder().encode(s);
   pad+=alvo-s.length;if(pad<0)throw Error('PDF_ALVO_INVALIDO');
  }
  throw Error('PDF_TAMANHO_NAO_ATINGIDO');
 }
 function gerar(c){
  if(c.caso==='PNG'||c.caso==='JPEG')return Uint8Array.from(atob(imagens[c.caso]),x=>x.charCodeAt(0));
  if(c.caso==='HTML_PDF')return new TextEncoder().encode('<!doctype html><html><body>GRADIP HOMOLOGACAO - arquivo ficticio HTML, nao PDF.</body></html>');
  if(!casos.some(x=>x.caso===c.caso&&x.tamanho===c.tamanho))throw Error('CASO_INVALIDO');
  return pdf(c.tamanho);
 }
 function base64(bytes){const partes=[];for(let i=0;i<bytes.length;i+=32768)partes.push(String.fromCharCode(...bytes.subarray(i,i+32768)));return btoa(partes.join(''));}
 function nome(c,id){return 'GRADIP - Formatos P3 - '+c.caso+' - '+id.slice(0,8)+'.'+c.ext;}
 function validarTamanho(bytes){return bytes.length>limite?'ARQUIVO_GRANDE_DEMAIS':null;}
 return Object.freeze({casos,gerar,base64,nome,limite,validarTamanho});
})()
