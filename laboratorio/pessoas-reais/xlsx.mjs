// Leitor mínimo de .xlsx (Arquivo > Fazer download > Microsoft Excel do
// Planilhas Google), sem dependência nova: abre o ZIP pelo diretório
// central, descompacta com zlib e lê as abas como texto. Devolve os valores
// como aparecem nas células (número como o Excel grava, texto como está),
// sem fórmulas nem formatação. Só para o operador, que roda no PC do
// responsável; o arquivo nunca entra no Git.
import {inflateRawSync} from 'node:zlib';

const fail=m=>{throw new Error(m);};
function entradas(buf){
 let fim=-1;for(let i=buf.length-22;i>=Math.max(0,buf.length-65557);i--)if(buf.readUInt32LE(i)===0x06054b50){fim=i;break;}
 if(fim<0)fail('XLSX_INVALIDO');
 const total=buf.readUInt16LE(fim+10);let p=buf.readUInt32LE(fim+16);const mapa=new Map();
 for(let n=0;n<total;n++){
  if(buf.readUInt32LE(p)!==0x02014b50)fail('XLSX_INVALIDO');
  const metodo=buf.readUInt16LE(p+10),comprimido=buf.readUInt32LE(p+20),nomeLen=buf.readUInt16LE(p+28),extraLen=buf.readUInt16LE(p+30),comLen=buf.readUInt16LE(p+32),local=buf.readUInt32LE(p+42);
  const nome=buf.toString('utf8',p+46,p+46+nomeLen);
  mapa.set(nome,()=>{const ini=local+30+buf.readUInt16LE(local+26)+buf.readUInt16LE(local+28),dados=buf.subarray(ini,ini+comprimido);
   if(metodo===0)return dados.toString('utf8');if(metodo===8)return inflateRawSync(dados).toString('utf8');fail('XLSX_COMPRESSAO_NAO_SUPORTADA');});
  p+=46+nomeLen+extraLen+comLen;
 }
 return mapa;
}
const entidades=s=>s.replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi,(_,e)=>e[0]==='#'?String.fromCodePoint(e[1].toLowerCase()==='x'?parseInt(e.slice(2),16):Number(e.slice(1))):{lt:'<',gt:'>',amp:'&',quot:'"',apos:"'"}[e.toLowerCase()]);
const atributo=(tag,nome)=>{const m=new RegExp('\\s'+nome+'="([^"]*)"').exec(tag);return m?entidades(m[1]):null;};
// Texto de <si> ou <is>: junta os <t> (com ou sem formatação por trechos).
const textoRico=x=>[...x.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t(?:\s[^>]*)?\/>/g)].map(m=>entidades(m[1]??'')).join('');
const coluna=ref=>{const l=/^([A-Z]+)/.exec(ref)[1];let n=0;for(const c of l)n=n*26+c.charCodeAt(0)-64;return n-1;};

// Lê todas as abas: {nomeDaAba: [[célula, ...], ...]}, em ordem de linhas.
export function lerXlsx(bytes){
 const buf=Buffer.from(bytes);if(buf.readUInt32LE(0)!==0x04034b50)fail('XLSX_INVALIDO');
 const z=entradas(buf),ler=n=>{const f=z.get(n);if(!f)fail('XLSX_SEM_'+n.toUpperCase().replace(/[^A-Z]/g,'_'));return f();};
 const livro=ler('xl/workbook.xml'),rels=ler('xl/_rels/workbook.xml.rels');
 const alvos=new Map([...rels.matchAll(/<Relationship\b[^>]*>/g)].map(m=>[atributo(m[0],'Id'),atributo(m[0],'Target')]));
 const compartilhadas=z.has('xl/sharedStrings.xml')?[...ler('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m=>textoRico(m[1])):[];
 const abas={};
 for(const m of livro.matchAll(/<sheet\b[^>]*\/?>/g)){
  const nome=atributo(m[0],'name'),alvo=alvos.get(atributo(m[0],'r:id'));if(!nome||!alvo)continue;
  const caminho=alvo.startsWith('/')?alvo.slice(1):'xl/'+alvo.replace(/^\.\//,'');
  const xml=ler(caminho),linhas=[];
  for(const r of xml.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)){
   const linha=[];
   for(const c of (r[1]??'').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
    const tag='<c'+c[1]+'>',ref=atributo(tag,'r'),tipo=atributo(tag,'t'),corpo=c[2]??'';
    const v=/<v>([\s\S]*?)<\/v>/.exec(corpo)?.[1];
    let valor='';
    if(tipo==='s')valor=compartilhadas[Number(v)]??'';
    else if(tipo==='inlineStr')valor=textoRico(/<is>([\s\S]*?)<\/is>/.exec(corpo)?.[1]??'');
    else if(tipo==='b')valor=v==='1'?'TRUE':'FALSE';
    else valor=v===undefined?'':entidades(v);
    linha[ref?coluna(ref):linha.length]=valor;
   }
   const atual=atributo('<row'+r[0].slice(4),'r');
   if(atual)linhas[Number(atual)-1]=Array.from(linha,x=>x??'');else linhas.push(Array.from(linha,x=>x??''));
  }
  abas[nome]=Array.from(linhas,x=>x??[]);
 }
 return abas;
}
export const ehXlsx=bytes=>bytes.length>4&&Buffer.from(bytes).readUInt32LE(0)===0x04034b50;
