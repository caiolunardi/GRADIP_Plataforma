// Inventário do alcance das operações (chamados, etapa 1A; G-01 e AT-12).
//   node scripts/inventario-alcance.mjs            confere e mostra o resumo
//   node scripts/inventario-alcance.mjs --gravar   regrava docs/chamados/etapa-1a/INVENTARIO_ALCANCE.md
// Percorre o catálogo de verdade (montarCatalogo) e os registros de
// ace_operacoes num D1 local descartável, criado só com as migrations.
import {writeFileSync,mkdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {ALCANCE,SO_NO_BANCO} from '../worker/banco/alcance-declaracoes.mjs';
const RAIZ=join(dirname(fileURLToPath(import.meta.url)),'..');
export const DESTINO=join('docs','chamados','etapa-1a','INVENTARIO_ALCANCE.md');

export function conferirInventario({catalogo,registros}){
 const problemas=[],banco=new Map(registros.map(r=>[r.codigo,r]));
 for(const [codigo,op] of catalogo){
  if(!ALCANCE.has(codigo))problemas.push(`${codigo}: sem alcance declarado`);
  const b=banco.get(codigo);
  if(!b)problemas.push(`${codigo}: não existe em ace_operacoes`);
  else if(b.exige!==op.exige||b.natureza!==op.natureza||b.modulo_codigo!==op.modulo)problemas.push(`${codigo}: exigência, natureza ou módulo diferente no banco`);
 }
 for(const codigo of ALCANCE.keys())if(!catalogo.has(codigo))problemas.push(`${codigo}: declarada sem operação no catálogo`);
 const soNoBanco=registros.filter(r=>!catalogo.has(r.codigo)).sort((a,b)=>a.codigo<b.codigo?-1:1);
 for(const r of soNoBanco)if(!SO_NO_BANCO[r.codigo])problemas.push(`${r.codigo}: só existe no banco e não está explicada`);
 for(const codigo of Object.keys(SO_NO_BANCO))if(!soNoBanco.some(r=>r.codigo===codigo)&&!catalogo.has(codigo))problemas.push(`${codigo}: explicada, mas não existe no banco`);
 return {problemas,soNoBanco};
}
const contar=(xs,f)=>{const m=new Map();for(const x of xs)m.set(f(x),(m.get(f(x))??0)+1);return [...m].sort((a,b)=>a[0]<b[0]?-1:1);};
const linha=xs=>`| ${xs.join(' | ')} |`;
const localizar=d=>d.localizar?`${{SOLICITACAO:'pedido',PROCESSO:'processo de diploma',VERSAO_COLACAO:'versão do pedido de colação'}[d.localizar.objeto]} em \`${d.localizar.campo}\`${d.outroPedido?`; ${d.outroPedido.servico} em \`${d.outroPedido.campo}\``:''}${d.cria?`; cria processo ${d.cria}`:''}`:d.relatorio?'relatório':'';
export function relatorioDoInventario({catalogo,registros}){
 const {soNoBanco}=conferirInventario({catalogo,registros});const ops=[...catalogo.values()].sort((a,b)=>a.codigo<b.codigo?-1:1);
 const antes=ops.filter(o=>o.modulo!=='ate');const por=(lista,campo)=>contar(lista,o=>o[campo]).map(([k,n])=>`${n} ${k}`).join(', ');
 const grupos=['PEDIDO','CONJUNTO','CONFIGURACAO','MESTRE','CARGO','FILAS','TITULAR','SISTEMA','DISPENSA'];
 const saida=['# Inventário do alcance das operações','',
  '> Gerado por `node scripts/inventario-alcance.mjs --gravar`. Não edite à mão: o teste `tests/banco/alcance_inventario.test.mjs` compara.','',
  '## Contagens','',linha(['Origem','Total','Por exigência']),linha(['---','---:','---']),
  linha(['Catálogo do código (`montarCatalogo()`)',ops.length,por(ops,'exige')]),
  linha(['Sem as operações dos chamados',antes.length,por(antes,'exige')]),
  ...[['Operações da 1A (`ATE.*`)','CARGO'],['Operações da 1B (`ATE.*`)','FILAS']].map(([nome,tipo])=>{const xs=ops.filter(o=>o.modulo==='ate'&&ALCANCE.get(o.codigo)?.tipo===tipo);return linha([nome,xs.length,por(xs,'exige')]);}),
  linha(['Registros em `ace_operacoes`',registros.length,por(registros,'exige')]),
  linha(['Só no banco, sem código',soNoBanco.length,por(soNoBanco,'exige')]),'',
  'A referência histórica de 189 operações (148 `PERFIL`, 27 `CONTA_INSTITUCIONAL`, 1 `PUBLICO` e 13 `SISTEMA`) é a linha "Sem as operações dos chamados". As "4 só no SQL" da arquitetura são só as de `CONTA_INSTITUCIONAL`; contando todas as exigências, os registros sem código são os da última linha.','',
  linha(['Tipo de alcance','Operações','Observada na 1A']),linha(['---','---:','---']),
  ...grupos.map(g=>linha([g,ops.filter(o=>ALCANCE.get(o.codigo)?.tipo===g).length,['PEDIDO','CONJUNTO','CONFIGURACAO','MESTRE'].includes(g)?'sim':'não']))];
 for(const g of grupos){
  const doGrupo=ops.filter(o=>ALCANCE.get(o.codigo)?.tipo===g);saida.push('',`## ${g}`,'');
  if(['PEDIDO','CONJUNTO','CONFIGURACAO'].includes(g)){saida.push(linha(['Operação','Natureza','Serviço','Como acha o pedido ou o conjunto']),linha(['---','---','---','---']),...doGrupo.map(o=>{const d=ALCANCE.get(o.codigo);return linha([`\`${o.codigo}\``,o.natureza,d.servicos.join(' e ')+(d.servicoPelaModalidade?' (o da modalidade)':''),localizar(d)||'menu do serviço']);}));}
  else for(const [porque] of contar(doGrupo,o=>ALCANCE.get(o.codigo).porque))saida.push(`- ${porque} ${doGrupo.filter(o=>ALCANCE.get(o.codigo).porque===porque).map(o=>`\`${o.codigo}\``).join(', ')}`);
 }
 saida.push('','## Só no banco','','Chamar uma destas pela API responde `OPERACAO_DESCONHECIDA`. "Toca pedido" marca as que precisam de alcance de verdade no dia em que ganharem código.','',linha(['Registro','Exige','Ativa','Situação','Toca pedido','Por quê']),linha(['---','---','---','---','---','---']),
  ...soNoBanco.map(r=>{const x=SO_NO_BANCO[r.codigo]??{};return linha([`\`${r.codigo}\``,r.exige,r.ativa?'sim':'não',x.uso??'SEM EXPLICAÇÃO',x.tocaPedido?'sim':'não',x.porque??'']);}),'');
 return saida.join('\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {montarCatalogo}=await import('../worker/banco/catalogo.mjs');const {novoBanco}=await import('../tests/banco/apoio/d1_local.mjs');
 const b=await novoBanco();
 try{
  const registros=(await b.db.prepare('SELECT codigo,modulo_codigo,natureza,exige,ativa FROM ace_operacoes ORDER BY codigo').all()).results,catalogo=montarCatalogo();
  const {problemas,soNoBanco}=conferirInventario({catalogo,registros});
  if(process.argv.includes('--gravar')){mkdirSync(dirname(join(RAIZ,DESTINO)),{recursive:true});writeFileSync(join(RAIZ,DESTINO),relatorioDoInventario({catalogo,registros}));}
  console.log(JSON.stringify({catalogo:catalogo.size,declaradas:ALCANCE.size,registros:registros.length,so_no_banco:soNoBanco.length,problemas}));
  process.exitCode=problemas.length?1:0;
 }finally{await b.fechar();}
}
