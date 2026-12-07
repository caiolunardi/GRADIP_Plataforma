import {formatoDoConteudo,LIMITE_BYTES} from './anexos.js';
const hash=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
const erro=c=>Object.assign(new Error('Não foi possível ler o documento. Abra-o novamente ou confira o arquivo com a equipe.'),{codigo:c});
export async function lerDocumentoDiplomas({api,id,documento_id,envioUrl,fetchImpl=globalThis.fetch,operacao='DIP.DOCUMENTO.ABRIR'}){
 if(!envioUrl)throw erro('ENVIO_DESLIGADO');
 const r=await api.operacao(operacao,{id,documento_id}),d=r.resultado;
 if(!r.devolvido?.leitura||!d)throw erro('LEITURA_INDISPONIVEL');
 const resp=await fetchImpl(envioUrl,{method:'POST',credentials:'omit',redirect:'follow',headers:{'content-type':'text/plain;charset=utf-8'},body:JSON.stringify({leitura:r.devolvido.leitura})});
 const j=await resp.json();if(!j.ok||j.documento_id!==documento_id)throw erro(j.erro??'LEITURA_INDISPONIVEL');
 if(typeof j.conteudo_base64!=='string'||j.conteudo_base64.length>Math.ceil(LIMITE_BYTES/3)*4)throw erro('ARQUIVO_GRANDE_DEMAIS');
 let bytes;try{bytes=Uint8Array.from(atob(j.conteudo_base64),c=>c.charCodeAt(0));}catch{throw erro('CONTEUDO_DIVERGENTE');}
 if(!bytes.length||bytes.length>LIMITE_BYTES||bytes.length!==d.tamanho_bytes||bytes.length!==j.tamanho_bytes||formatoDoConteudo(bytes)!==d.formato||await hash(bytes)!==d.sha256)throw erro('CONTEUDO_DIVERGENTE');
 return {bytes,documento:d};
}
export async function extrairPdfNoNavegador(bytes,nome){
 const [pdfjs,{default:workerSrc},{extrairHistoricoPDF}]=await Promise.all([import('pdfjs-dist/build/pdf.mjs'),import('pdfjs-dist/build/pdf.worker.min.mjs?url'),import('../../shared/historico/parser.mjs')]);
 pdfjs.GlobalWorkerOptions.workerSrc=workerSrc;
 return extrairHistoricoPDF(bytes,pdfjs,nome);
}
export function baixarArquivo(bytes,nome,mime='application/pdf'){
 const url=URL.createObjectURL(new Blob([bytes],{type:mime})),a=document.createElement('a');a.href=url;a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function csvDiplomas(processos){const q=v=>'"'+String(v??'').replaceAll('"','""').replace(/^[=+\-@\t\r]/,"'$&")+'"';return '\ufeff'+[['Nome','Número USP','Colação','Etapa','Habilitações','Diploma expedido'],...processos.map(p=>[p.nome,p.numero_usp,p.periodo,p.etapa,p.habilitacoes.map(h=>h.nome+' ('+h.ano+')').join('; '),p.diploma_expedido?'Sim':'Não'])].map(l=>l.map(q).join(';')).join('\r\n');}
