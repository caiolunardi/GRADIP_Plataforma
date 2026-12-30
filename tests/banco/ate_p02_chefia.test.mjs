// P-02 (chamados, etapa 1A): as suítes existentes dos sete formulários, sem
// nenhuma mudança nos testes, com a conta da equipe em exercício de chefia e
// a chave em observação. A conta é montada em apoio/perfil_chefia.mjs, só com
// a variável de ambiente que este arquivo passa ao processo filho.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readdirSync,readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {RAIZ,modeloMigrado} from './apoio/d1_local.mjs';
const SUITES=readdirSync(join(RAIZ,'tests','banco')).filter(f=>/^p4_(trt|trp|exc|hab|col|busp|mix)(_[a-z_]+)?\.test\.mjs$/.test(f)).sort();

test('P-02: as suítes dos sete formulários passam sem alteração com a conta de chefia, e o perfil é exercitado em todos os serviços',{skip:process.env.GRADIP_PERFIL_CHEFIA==='1'},async()=>{
 assert.deepEqual([...new Set(SUITES.map(f=>f.slice(3,-9).split('_')[0]))].sort(),['busp','col','exc','hab','mix','trp','trt'],'as sete suítes existem');
 const pasta=mkdtempSync(join(tmpdir(),'gradip-p02-')),prova=join(pasta,'prova.jsonl');
 try{
  // Sem NODE_TEST_CONTEXT, o filho é uma execução de testes comum, com placar próprio.
  const {NODE_TEST_CONTEXT:_,...env}=process.env;
  const {codigo,saida}=await new Promise((ok,erro)=>{
   const p=spawn(process.execPath,['--no-warnings','--test','--test-reporter=tap','--test-timeout=600000',...SUITES.map(f=>join('tests','banco',f))],{cwd:RAIZ,env:{...env,GRADIP_MODELO:modeloMigrado(),GRADIP_PERFIL_CHEFIA:'1',GRADIP_PERFIL_CHEFIA_PROVA:prova}});
   let saida='';p.stdout.on('data',d=>saida+=d);p.stderr.on('data',d=>saida+=d);p.on('error',erro);p.on('close',codigo=>ok({codigo,saida}));
  });
  const placar=Object.fromEntries([...saida.matchAll(/^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$/gm)].map(m=>[m[1],Number(m[2])]));
  assert.equal(codigo,0,saida.split('\n').filter(l=>/^\s*(not ok|error:|expected:|actual:)/.test(l)).slice(0,40).join('\n'));
  // Todos os testes escritos nos arquivos rodaram; nenhum pulado.
  const escritos=SUITES.reduce((n,f)=>n+[...readFileSync(join(RAIZ,'tests','banco',f),'utf8').matchAll(/^\s*test\(/gm)].length,0);
  assert.ok(placar.tests>=escritos&&escritos>0,JSON.stringify({placar,escritos}));assert.deepEqual([placar.pass,placar.fail,placar.skipped,placar.cancelled,placar.todo],[placar.tests,0,0,0,0]);
  const linhas=readFileSync(prova,'utf8').trim().split('\n').map(l=>JSON.parse(l));
  for(const servico of ['TRT','TRP','EXC','HAB','COL','BUSP','MIX_INC','MIX_EXC']){
   const doServico=linhas.filter(l=>l.servico_codigo===servico&&l.decisao==='PERMITIRIA'&&l.motivo==='CHEFIA'&&l.resposta_atual==='SUCESSO');
   assert.ok(doServico.length,'a chefia não agiu em '+servico);
  }
  assert.ok(new Set(linhas.map(l=>l.operacao_codigo)).size>=30,'poucas operações com a conta de chefia');
  assert.ok(!linhas.some(l=>['RECUSARIA','FILTRARIA','SEM_DADOS'].includes(l.decisao)),'a chefia seria barrada em alguma operação do próprio setor');
 }finally{rmSync(pasta,{recursive:true,force:true});}
});
