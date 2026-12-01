// Gerador de .xlsx fictício para os testes do operador (nunca lê planilha real).
import {crc32} from 'node:zlib';

// .xlsx mínimo (ZIP sem compressão), como o do Planilhas Google: textos em
// sharedStrings, números como valor e datas em número de série.
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const col=i=>{let s='';i++;while(i){const r=(i-1)%26;s=String.fromCharCode(65+r)+s;i=Math.floor((i-1)/26);}return s;};
export function criarXlsx(abas){
 const textos=[],idx=new Map(),str=v=>{if(!idx.has(v)){idx.set(v,textos.length);textos.push(v);}return idx.get(v);};
 const arquivos={'[Content_Types].xml':'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>',
  'xl/workbook.xml':`<?xml version="1.0"?><workbook xmlns:r="r"><sheets>${Object.keys(abas).map((n,i)=>`<sheet name="${esc(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`,
  'xl/_rels/workbook.xml.rels':`<?xml version="1.0"?><Relationships>${Object.keys(abas).map((n,i)=>`<Relationship Id="rId${i+1}" Target="worksheets/sheet${i+1}.xml"/>`).join('')}</Relationships>`};
 Object.values(abas).forEach((linhas,i)=>{arquivos[`xl/worksheets/sheet${i+1}.xml`]=`<?xml version="1.0"?><worksheet><sheetData>${linhas.map((l,r)=>`<row r="${r+1}">${l.map((v,c)=>v===''||v===null||v===undefined?'':typeof v==='number'?`<c r="${col(c)}${r+1}"><v>${v}</v></c>`:`<c r="${col(c)}${r+1}" t="s"><v>${str(String(v))}</v></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;});
 arquivos['xl/sharedStrings.xml']=`<?xml version="1.0"?><sst>${textos.map(t=>`<si><t xml:space="preserve">${esc(t)}</t></si>`).join('')}</sst>`;
 const partes=[],central=[];let off=0;
 for(const [nome,conteudo] of Object.entries(arquivos)){
  const n=Buffer.from(nome),d=Buffer.from(conteudo),c=crc32(d);
  const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt32LE(c,14);h.writeUInt32LE(d.length,18);h.writeUInt32LE(d.length,22);h.writeUInt16LE(n.length,26);
  const e=Buffer.alloc(46);e.writeUInt32LE(0x02014b50,0);e.writeUInt16LE(20,4);e.writeUInt16LE(20,6);e.writeUInt32LE(c,16);e.writeUInt32LE(d.length,20);e.writeUInt32LE(d.length,24);e.writeUInt16LE(n.length,28);e.writeUInt32LE(off,42);
  partes.push(h,n,d);central.push(e,n);off+=30+n.length+d.length;
 }
 const cd=Buffer.concat(central),fim=Buffer.alloc(22);fim.writeUInt32LE(0x06054b50,0);fim.writeUInt16LE(Object.keys(arquivos).length,8);fim.writeUInt16LE(Object.keys(arquivos).length,10);fim.writeUInt32LE(cd.length,12);fim.writeUInt32LE(off,16);
 return Buffer.concat([...partes,cd,fim]);
}
