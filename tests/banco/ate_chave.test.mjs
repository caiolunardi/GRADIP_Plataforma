// A chave da etapa 1A (CHAMADOS_1A) e a volta por ela. Desligada, ausente ou
// com qualquer outro valor: nenhuma operação ATE responde, o portal não
// mostra nada novo, a trava do Financeiro não entra e nada é observado.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1A,ENV_1A,SETOR,PESSOA,EDITA_TUDO,sql,um,AGORA} from './apoio/ate.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
import {ALCANCE} from '../../worker/banco/alcance-declaracoes.mjs';
import {chamados1bLigada} from '../../worker/banco/modulos/ate/alcance.mjs';
import {montarCatalogo} from '../../worker/banco/catalogo.mjs';
import {chamados1aLigada} from '../../worker/banco/ate-regras.mjs';
import {criarDemonstracao,MARCA_REAL} from '../../laboratorio/trt-demo/worker.mjs';
import {VARS_FIXAS,configBase} from '../../laboratorio/pessoas-reais/portais.mjs';
const ok=(r,m)=>{assert.equal(r.resposta,'SUCESSO',(m??'')+' '+JSON.stringify(r));return r.resultado;};
const doTipo=tipo=>[...montarCatalogo().values()].filter(o=>o.modulo==='ate'&&ALCANCE.get(o.codigo).tipo===tipo).map(o=>o.codigo).sort();
// Os avisos do setor (etapa 2) são ato de cargo, mas dependem da chave da 1B.
const DA_ETAPA_2=['ATE.AVISO.GRAVAR'];
const OPS=doTipo('CARGO').filter(x=>!DA_ETAPA_2.includes(x)),OPS_1B=[...doTipo('FILAS'),...DA_ETAPA_2];
const TABELAS=['ate_chefias','ate_chefia_historico','ate_servicos_setor','ate_destinos','ate_prazos','ate_parametros','ate_afastamentos','ate_pareceristas','ate_autorizacoes_externas','ate_historico'];
const linhasDe=async db=>{const nomes=(await sql(db,"SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'ate_%' ORDER BY 1")).map(x=>x.name),o={};for(const n of nomes)o[n]=(await sql(db,`SELECT * FROM ${n}`)).map(l=>JSON.stringify(l)).sort();return o;};

test('A chave nasce desligada: só o valor exato "observacao" liga, e a publicação não a leva sozinha',()=>{
 for(const v of [undefined,null,'','0','1','true','desligada','OBSERVACAO','Observacao',' observacao','observacao ','bloqueio',true,1])assert.equal(chamados1aLigada({CHAMADOS_1A:v}),false,JSON.stringify(v));
 assert.equal(chamados1aLigada({}),false);assert.equal(chamados1aLigada(undefined),false);assert.equal(chamados1aLigada({CHAMADOS_1A:'observacao'}),true);
 // O que toda publicação grava não tem a chave; ela só existe se o responsável a puser na configuração privada.
 assert.ok(!('CHAMADOS_1A' in VARS_FIXAS));assert.ok(!('CHAMADOS_1A' in configBase({conta:'c',id:'i',vars:{}}).vars));
 // Ligada no ar, a publicação seguinte a conserva: o publicar.mjs repassa as variáveis lidas da versão atual.
 assert.equal(configBase({conta:'c',id:'i',vars:{CHAMADOS_1A:'observacao'}}).vars.CHAMADOS_1A,'observacao');
});

test('Desligada, todas as operações da 1A recusam antes de ler qualquer coisa, a trava não entra e o que já foi gravado fica guardado',async t=>{
 const c=await cenario1A(t);const {id,r}=await c.chefia();ok(r);
 ok(await c.op('ATE.DESTINO.GRAVAR','TITULAR',{unidade_id:SETOR.GRAD,itens:[{id:c.novo(),versao:0,servico:'TRT',modo:'PESSOA',pessoa_id:PESSOA.SERVIDORA}]}));
 const antes=await linhasDe(c.db);assert.equal(OPS.length,13);
 for(const valor of [undefined,'desligada']){
  const s=criarServico({env:{...ENV_1A,CHAMADOS_1A:valor},db:c.db,agora:()=>AGORA});
  for(const codigo of OPS)for(const quem of ['MESTRE','TITULAR']){const x=await s.alterar(codigo,{identidade:c.conta[quem],execucao_id:c.novo(),dados:{}});assert.deepEqual([x.resposta,x.motivo,x.resultado??null],['NEGADO','FUNCAO_DESLIGADA',null],codigo+' '+quem);}
  // A permissão que a trava recusaria com a chave ligada passa como sempre passou.
  const dar=async servico=>{const v=(await um(c.db,'SELECT versao FROM ace_portal_acessos WHERE pessoa_id=?1',PESSOA.TITULAR))?.versao??0;return servico.alterar('ACE.PORTAL.CONFIGURAR',{identidade:c.conta.MESTRE,execucao_id:c.novo(),dados:{id:PESSOA.TITULAR,tipo:'PESSOA',regras:{...EDITA_TUDO,'gerenciador-busp':0,'painel-financeiro':1},versao:v,config_nova_id:c.novo()}});};
  if(valor===undefined){const ligada=await dar(c.servico);assert.deepEqual([ligada.resposta,ligada.motivo],['CONFLITO','CARGO_DO_OUTRO_LADO']);}
  ok(await dar(s));await c.reabrir();
 }
 assert.deepEqual(await linhasDe(c.db),antes,'nenhuma linha da 1A criada, mudada ou apagada');
 // Ligar de novo encontra tudo como estava. A chefia que ganhou o outro lado com a chave desligada fica sem exercício até o mestre resolver.
 const m=ok(await c.op('ATE.CARGOS.CONSULTAR','MESTRE',{}));const ch=m.chefias.find(x=>x.id===id);assert.ok(ch);assert.equal(ch.incompativel,1);
 const negada=await c.op('ATE.CONFIG.CONSULTAR','TITULAR',{unidade_id:SETOR.GRAD});assert.deepEqual([negada.resposta,negada.motivo],['NEGADO','SEM_CARGO_NO_SETOR']);
 await c.regras({pessoa:PESSOA.TITULAR},EDITA_TUDO);ok(await c.op('ATE.CONFIG.CONSULTAR','TITULAR',{unidade_id:SETOR.GRAD}));
});

test('Portal: desligada, o contexto não muda e a operação responde como desconhecida; ligada, só o portal da equipe enxerga',async t=>{
 const c=await cenario1A(t,{semearAcessos:false});
 await c.db.exec(`CREATE TABLE demo_congregacao(id INTEGER PRIMARY KEY,marca TEXT); INSERT INTO demo_congregacao VALUES(1,'${MARCA_REAL}');`);
 const w=criarDemonstracao({agora:()=>AGORA}),base={BANCO:c.db,AMBIENTE:MARCA_REAL,PORTAL_REAL:'1',PESSOAS_ATIVO:'1',FORMULARIOS_ATIVO:'1',GOOGLE_CLIENTES:'ficticio.apps.googleusercontent.com',PILOTO_CONTAS:'ensaio@exemplo.invalid',DOMINIOS_PERMITIDOS:'usp.br',IMPRESSAO_CHAVE:'chave-ficticia-somente-do-ensaio-000001'};
 const origem='https://portal.exemplo.invalid',contexto=async e=>(await w.fetch(new Request(origem+'/__demo/contexto'),{...base,...e})).json();
 const chamar=async(codigo,e)=>{const r=await w.fetch(new Request(origem+'/api/operacoes/'+codigo,{method:'POST',headers:{origin:origem,'content-type':'application/json','x-gradip-requisicao':'1'},body:JSON.stringify({execucao_id:c.novo(),dados:{}})}),{...base,...e});return [r.status,(await r.json()).erro??null];};
 const antes=await contexto({DEMO_PORTAL:'EQUIPE'});assert.ok(!('chamados_1a' in antes));
 for(const CHAMADOS_1A of ['','desligada','1'])assert.deepEqual(await contexto({DEMO_PORTAL:'EQUIPE',CHAMADOS_1A}),antes);
 assert.deepEqual(await contexto({DEMO_PORTAL:'EQUIPE',CHAMADOS_1A:'observacao'}),{...antes,chamados_1a:'OBSERVACAO'});
 assert.deepEqual(await contexto({DEMO_PORTAL:'ALUNO',CHAMADOS_1A:'observacao'}),await contexto({DEMO_PORTAL:'ALUNO'}),'o portal do aluno nem sabe da chave');
 for(const codigo of OPS){
  assert.deepEqual(await chamar(codigo,{DEMO_PORTAL:'EQUIPE'}),[404,'OPERACAO_FORA_DO_PILOTO'],codigo);
  assert.deepEqual(await chamar(codigo,{DEMO_PORTAL:'ALUNO',CHAMADOS_1A:'observacao'}),[404,'OPERACAO_FORA_DO_PILOTO'],codigo+' aluno');
  const [status]=await chamar(codigo,{DEMO_PORTAL:'EQUIPE',CHAMADOS_1A:'observacao'});assert.equal(status,401,codigo+': aceita a rota e pede sessão');
 }
 // Etapa 1B: só com a própria chave, que não vale sem a da 1A.
 const as1b={CHAMADOS_1A:'observacao',CHAMADOS_1B:'ligada'};
 for(const v of [undefined,'','1','LIGADA','ligada ',true])assert.equal(chamados1bLigada({CHAMADOS_1A:'observacao',CHAMADOS_1B:v}),false);
 assert.equal(chamados1bLigada({CHAMADOS_1B:'ligada'}),false);assert.equal(chamados1bLigada(as1b),true);
 assert.ok(!('CHAMADOS_1B' in VARS_FIXAS));assert.equal(configBase({conta:'c',id:'i',vars:{CHAMADOS_1B:'ligada'}}).vars.CHAMADOS_1B,'ligada');
 assert.deepEqual(await contexto({DEMO_PORTAL:'EQUIPE',CHAMADOS_1B:'ligada'}),antes);
 assert.deepEqual(await contexto({DEMO_PORTAL:'EQUIPE',...as1b}),{...antes,chamados_1a:'OBSERVACAO',chamados_1b:'LIGADA'});
 assert.deepEqual(await contexto({DEMO_PORTAL:'ALUNO',...as1b}),await contexto({DEMO_PORTAL:'ALUNO'}));
 for(const codigo of OPS_1B){
  for(const e of [{DEMO_PORTAL:'EQUIPE',CHAMADOS_1A:'observacao'},{DEMO_PORTAL:'EQUIPE',CHAMADOS_1B:'ligada'},{DEMO_PORTAL:'ALUNO',...as1b}])assert.deepEqual(await chamar(codigo,e),[404,'OPERACAO_FORA_DO_PILOTO'],codigo);
  assert.equal((await chamar(codigo,{DEMO_PORTAL:'EQUIPE',...as1b}))[0],401,codigo);
 }
});
