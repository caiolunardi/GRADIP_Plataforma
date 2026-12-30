// Leitura do PDF no próprio computador, com o mesmo leitor do Gerenciador de
// Diplomas (shared/historico/parser.mjs). Nenhuma regra acadêmica mora aqui.
import {agruparItensEmLinhas,extrairHistoricoTexto} from './historico/parser.mjs';

export const LIMITE_PDF=10*1024*1024;

// Um PDF do Júpiter pode trazer vários históricos em sequência. Cada página
// repete Aluno e Curso no cabeçalho, e é isso que separa um do outro: alunos e
// habilitações nunca se misturam.
export function separarHistoricos(paginas){
 const grupos=[];
 for(const texto of paginas){
  const aluno=texto.match(/Aluno:\s*(\d+)\s*\/\s*(\d+)/),curso=texto.match(/Curso:\s*(\d+)\s*\/\s*(\d+)/);
  if(!aluno||!curso){if(!grupos.length)return {erro:'Este PDF não parece ser um histórico escolar do Júpiter.'};grupos.at(-1).texto+='\n'+texto;continue;}
  const chave=[...aluno.slice(1),...curso.slice(1)].join('/'),g=grupos.find(x=>x.chave===chave);
  if(g)g.texto+='\n'+texto;else grupos.push({chave,texto});
 }
 return grupos.length?{grupos}:{erro:'O PDF está vazio.'};
}

export async function lerPdf(bytes,pdfjs){
 let tarefa;
 try{
  tarefa=pdfjs.getDocument({data:bytes,isEvalSupported:false});const pdf=await tarefa.promise;
  if(pdf.numPages>200)return {erro:'O arquivo passa de 200 páginas. Gere menos históricos por vez.'};
  const paginas=[];
  for(let n=1;n<=pdf.numPages;n++)paginas.push(agruparItensEmLinhas((await (await pdf.getPage(n)).getTextContent()).items).join('\n'));
  const {grupos,erro}=separarHistoricos(paginas);
  if(erro)return {erro};
  return {historicos:grupos.map(g=>extrairHistoricoTexto(g.texto))};
 }catch{return {erro:'Não consegui ler este PDF. Gere o histórico de novo no Júpiter.'};}
 finally{await tarefa?.destroy();}
}
