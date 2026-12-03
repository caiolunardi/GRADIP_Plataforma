// PDF sintético reproduzível, sem cadastro ou histórico de pessoa real.
// O texto WinAnsi é extraído pelo PDF.js real nos testes do navegador.
export function pdfFicticio(linhas=['Documento fictício']){
 const literal=s=>String(s).replace(/([\\()])/g,'\\$1');
 const stream='BT /F1 10 Tf 35 800 Td 13 TL\n'+linhas.map((s,i)=>(i?'T* ':'')+'('+literal(s)+') Tj').join('\n')+'\nET';
 const objetos=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Length '+Buffer.byteLength(stream,'latin1')+' >>\nstream\n'+stream+'\nendstream'];
 let corpo='%PDF-1.4\n',offsets=[0];for(const [i,o] of objetos.entries()){offsets.push(Buffer.byteLength(corpo,'latin1'));corpo+=(i+1)+' 0 obj\n'+o+'\nendobj\n';}
 const xref=Buffer.byteLength(corpo,'latin1');corpo+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return Buffer.from(corpo,'latin1');
}
export const linhasHistorico=(nusp='000002',codigo='100')=>['HISTÓRICO ESCOLAR COMPLETO','Aluno: '+nusp+' / 0 - Aluna Fictícia','Curso: 47012 / '+codigo+' - Psicologia',codigo==='100'?'Bacharelado':'Psicólogo',...Array.from({length:8},(_,i)=>[`${2021+Math.floor(i/2)} ${i%2+1}º. Semestre`,'PSA9001 Disciplina Fictícia 4 0 A','Créditos acumulados no Semestre 4 0']).flat(),'Créditos obtidos: aula: 132 trabalho: 0 total: 132 Média ponderada: 8,0','Obrigatórias 100 0','Opt. Eletivas 28 0','Opt. Livres 4 0','Carga Horária Total: 1500 h (Estágio: 0 h)','Carga horária total de EXT: 20','Carga Horária em AAC: 10'];
