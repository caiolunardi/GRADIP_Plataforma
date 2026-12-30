// Confer�ncia independente dos res�duos do mandato 11, s� dados fict�cios.
// Uso: node provas_aceite_m11.mjs <checkout> [rotulo]. Sem Google ou D1 remoto.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
const repo = resolve(process.argv[2]);
const rotulo = process.argv[3] || 'corrigido';
if(!/^[a-z0-9-]+$/.test(rotulo)) throw Error('Rotulo invalido');
const { servicosGoogle, carregarAdaptador } = await import(pathToFileURL(join(repo,'tests/banco/apoio/google_apps.mjs')).href);
const resultados = [];
async function caso(id, f) {
  try { const obs = await f(); resultados.push({id,ok:true,...obs}); }
  catch(e) { resultados.push({id,ok:false,erro:e.message}); }
}
const baseT = { id:'00000000-0000-4000-8000-000000098001', tipo_codigo:'DOCS.DOCUMENTO.GERAR', payload:{modelo:'modelo-ficticio',pasta_drive_id:'pasta-ficticia',nome:'Documento ficticio'} };
for(const [id, campos] of [['DOC-PARCIAL',{NOME:'Pessoa ficticia'}],['DOC-VAZIO',{}]]) {
  await caso(id, () => {
    const s=servicosGoogle();const {N,g}=carregarAdaptador(s);
    const t={...baseT,payload:{...baseT.payload,campos}};
    const r=N.executar(g,t);
    assert.equal(r.resultado,'FALHA_DEFINITIVA');assert.equal(r.erro?.codigo,'CAMPOS_AUSENTES');
    const copias=[...s.arquivos.values()].filter(a=>a.appProperties?.gradipTarefa===t.id);
    assert.equal(copias.length,1);assert.equal(copias[0].appProperties.gradipEstado,'COPIA');
    assert.equal(copias[0].corpo,'Declaramos que {{NOME}} cursa {{CURSO}} desde {{ANO}}.');
    assert.equal(N.executar(g,t).resultado,'FALHA_DEFINITIVA');
    assert.equal([...s.arquivos.values()].filter(a=>a.appProperties?.gradipTarefa===t.id).length,1);
    return {resposta:r.resultado,codigo:r.erro.codigo,marca:'COPIA',copias:1,corpo_intacto:true};
  });
}
await caso('DOC-COMPLETO-REPETIDO',()=>{
  const s=servicosGoogle();const {N,g}=carregarAdaptador(s);
  const t={...baseT,payload:{...baseT.payload,campos:{NOME:'Pessoa ficticia',CURSO:'Curso ficticio',ANO:'2027'}}};
  const a=N.executar(g,t), antes={...s.conta}, b=N.executar(g,t);
  assert.equal(a.resultado,'SUCESSO');assert.equal(b.resultado,'SUCESSO');assert.equal(a.retorno.drive_arquivo_id,b.retorno.drive_arquivo_id);
  const salvo=s.arquivos.get(a.retorno.drive_arquivo_id);
  assert.equal(salvo.appProperties.gradipEstado,'PRONTO');assert.equal(salvo.corpo,'Declaramos que Pessoa ficticia cursa Curso ficticio desde 2027.');
  assert.deepEqual(s.conta,antes);
  return {resposta:'SUCESSO',marca:'PRONTO',copias:1,repeticao_sem_nova_chamada:true};
});
const linha={tem_0042:0,em_execucao:0,vigentes:0,vencidas:0,emails:0,ultima_reserva_ate:null,tratamento_registrado:0,agora:'2027-03-01T12:00:00.000Z'};
const env=(r)=>JSON.stringify([{success:true,results:[r]}]);
const entradas=[
 ['PF-OK',env(linha),0,'OK'],
 ['PF-JA-APLICADA',env({...linha,tem_0042:1}),0,'JA_APLICADA'],
 ['PF-PARADA',env({...linha,em_execucao:1,vigentes:1,ultima_reserva_ate:'2027-03-01T12:05:00.000Z'}),3,'PARADA'],
 ['PF-TRATAR',env({...linha,em_execucao:1,vencidas:1,emails:1,ultima_reserva_ate:'2027-03-01T11:59:00.000Z'}),4,'TRATAR'],
 ['PF-SUCCESS-FALSO',JSON.stringify({success:false,results:[linha]}),2,'RECUSADO'],
 ['PF-SEM-SUCCESS',JSON.stringify({results:[linha]}),2,'RECUSADO'],
 ['PF-LINHA-INCOMPLETA',env({vigentes:0}),2,'RECUSADO'],
 ['PF-STRING-ZERO',env({...linha,tem_0042:'0',em_execucao:1,vigentes:1,ultima_reserva_ate:'2027-03-01T12:05:00.000Z'}),2,'RECUSADO'],
 ['PF-DOIS-ENVELOPES',JSON.stringify([{success:true,results:[linha]},{success:true,results:[linha]}]),2,'RECUSADO'],
 ['PF-DUAS-LINHAS',JSON.stringify([{success:true,results:[linha,linha]}]),2,'RECUSADO'],
 ['PF-SEM-LINHA',JSON.stringify([{success:true,results:[]}]),2,'RECUSADO'],
 ['PF-CONTAGEM-INCOERENTE',env({...linha,em_execucao:2,vigentes:1,ultima_reserva_ate:'2027-03-01T12:05:00.000Z'}),2,'RECUSADO'],
 ['PF-CONTAGEM-NEGATIVA',env({...linha,emails:-1}),2,'RECUSADO'],
 ['PF-VAZIO','',2,'RECUSADO'],
 ['PF-ERRO-WRANGLER',JSON.stringify({error:{text:'Erro ficticio'}}),2,'RECUSADO'],
];
const dir=join(import.meta.dirname,'entradas-'+rotulo);mkdirSync(dir,{recursive:true});
for(const [id,texto,saida,situacao] of entradas)await caso(id,()=>{
  const p=join(dir,id+'.json');writeFileSync(p,texto);
  const r=spawnSync(process.execPath,['--no-warnings',join(repo,'docs/banco/homologacao/p3_preflight.mjs'),'--resultado',p],{encoding:'utf8',windowsHide:true,timeout:30000});
  assert.equal(r.status,saida,`Saida CLI esperada ${saida}; obtida ${r.status}`);
  const b=JSON.parse(r.stdout);assert.equal(b.situacao,situacao);assert.equal(b.saida,saida);
  if(situacao==='RECUSADO')assert.match(b.orientacao,/N�o aplique/);
  return {saida:r.status,situacao:b.situacao,motivo:b.motivo??null};
});
const resumo={casos:resultados.length,passam:resultados.filter(r=>r.ok).length,falham:resultados.filter(r=>!r.ok).length,rotulo,somente_local:true};
const arquivo=join(import.meta.dirname,'provas_'+rotulo+'.jsonl');
writeFileSync(arquivo,resultados.map(r=>JSON.stringify(r)).join('\n')+'\n'+JSON.stringify({resumo})+'\n');
console.log(JSON.stringify({resumo}));
process.exitCode=resumo.falham?1:0;
