import {test} from 'node:test';
import assert from 'node:assert/strict';
import {novoBanco} from '../banco/apoio/d1_local.mjs';
import {fixtureGoogle} from '../trt/piloto-google-fixture.mjs';
import {criarDemonstracao,MARCA_REAL} from '../../laboratorio/trt-demo/worker.mjs';
import {prepararBaseRealB7,cadastroFicticio,VARS_B7} from './portal-fixture.mjs';
import {envioCol} from '../banco/apoio/colacao.mjs';
async function preparar(t){const c=await novoBanco();t.after(()=>c.fechar());await prepararBaseRealB7(c.db);const g=await fixtureGoogle(),w=criarDemonstracao({buscarChaves:g.g.buscar});
 const env={...VARS_B7,AMBIENTE:MARCA_REAL,PORTAL_REAL:'1',LOGIN_EMAIL_ALTERNATIVO:'1',PESSOAS_ATIVO:'1',FORMULARIOS_ATIVO:'1',BANCO:c.db,GOOGLE_CLIENTES:cadastroFicticio.google_client_id,PILOTO_CONTAS:cadastroFicticio.email,DOMINIOS_PERMITIDOS:'usp.br',IMPRESSAO_CHAVE:'chave-ficticia-de-entrada-colacao-00000000000'};
 const req=async(portal,path,d,cookie,extra={})=>{const host=portal==='ALUNO'?'https://aluno.fixture.invalid':'https://equipe.fixture.invalid',r=await w.fetch(new Request(host+path,{method:'POST',headers:{origin:host,'content-type':'application/json','x-gradip-requisicao':'1',...(cookie?{cookie}:{})},body:JSON.stringify(d)}),{...env,...extra,DEMO_PORTAL:portal});return {status:r.status,json:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};};
 const login=async(email,sub,portal='ALUNO',extra={},claims={})=>req(portal,'/api/sessao',{credencial:await g.token({email,sub,aud:cadastroFicticio.google_client_id,hd:email.endsWith('@usp.br')?'usp.br':undefined,...claims})},null,extra);
 const op=(codigo,d,cookie,portal='ALUNO')=>req(portal,'/api/operacoes/'+codigo,{execucao_id:crypto.randomUUID(),dados:d},cookie);
 return {...c,req,login,op};
}
test('B7: entrada exige cadastro, liberação, Workspace verificado e conta pessoal',async t=>{
 const c=await preparar(t);
 const fechado=await c.login('nova.ensaio@usp.br','sem-cadastro','ALUNO',{COL_LIBERADO:'0'});assert.equal(fechado.status,401);assert.equal(fechado.json.erro,'ALUNO_NAO_CADASTRADO');
 for(const [email,portal,claims] of [['desconhecido@gmail.com','ALUNO',{}],['nova.ensaio@usp.br','EQUIPE',{}],['setor.ensaio@usp.br','ALUNO',{}],['falsa.ensaio@usp.br','ALUNO',{hd:undefined}],['invalida.ensaio@usp.br','ALUNO',{email_verified:false}]]){const r=await c.login(email,email,portal,{},claims);assert.equal(r.status,401,JSON.stringify(r));assert.equal(r.cookie,undefined);}
 // Decisão de 07/12/2026: liberar a Colação não abre a entrada para quem está fora do cadastro.
 const a=await c.login('nova.ensaio@usp.br','sem-cadastro');assert.equal(a.status,401,JSON.stringify(a));assert.equal(a.json.erro,'ALUNO_NAO_CADASTRADO');assert.equal(a.cookie,undefined);
 assert.equal((await c.db.prepare("SELECT count(*) n FROM ace_identidades WHERE email_login='nova.ensaio@usp.br'").first()).n,0);
});
test('B7: e-mail institucional fora do cadastro não protocola colação nem cria pessoa',async t=>{
 const c=await preparar(t),antes=await c.db.prepare('SELECT count(*) n FROM pes_pessoas').first(),pedidos=await c.db.prepare('SELECT count(*) n FROM sol_solicitacoes').first();
 const a=await c.login('nova.ensaio@usp.br','nova-a'),b=await c.login('outra.ensaio@usp.br','nova-b');
 assert.equal(a.status,401);assert.equal(a.json.erro,'ALUNO_NAO_CADASTRADO');assert.equal(b.status,401);assert.equal(b.json.erro,'ALUNO_NAO_CADASTRADO');
 assert.equal((await c.db.prepare("SELECT count(*) n FROM ace_identidades WHERE email_login IN ('nova.ensaio@usp.br','outra.ensaio@usp.br')").first()).n,0);
 assert.equal((await c.db.prepare('SELECT count(*) n FROM pes_pessoas').first()).n,antes.n);
 assert.equal((await c.db.prepare('SELECT count(*) n FROM sol_solicitacoes').first()).n,pedidos.n);
 assert.equal((await c.db.prepare('SELECT count(*) n FROM dip_processos').first()).n,0);
});

test('B7: pessoa cadastrada sem vínculo de aluno ativo entra só para a Colação, e só pelo Workspace USP',async t=>{
 const c=await preparar(t),pessoa=(await c.db.prepare("SELECT id FROM pes_pessoas WHERE numero_usp='000002'").first()).id;
 await c.db.prepare("UPDATE pes_vinculos SET encerrado_em='2026-11-30' WHERE pessoa_id=?1 AND tipo_codigo='ALUNO'").bind(pessoa).run();
 const fechado=await c.login('aluna.ensaio@usp.br','aluna-sem-vinculo','ALUNO',{COL_LIBERADO:'0'});assert.equal(fechado.status,401);assert.equal(fechado.json.erro,'ALUNO_NAO_CADASTRADO');
 const falso=await c.login('aluna.ensaio@usp.br','aluna-sem-vinculo','ALUNO',{},{hd:undefined});assert.equal(falso.status,401,JSON.stringify(falso));assert.equal(falso.cookie,undefined);
 const a=await c.login('aluna.ensaio@usp.br','aluna-sem-vinculo');assert.equal(a.status,200,JSON.stringify(a));
 assert.equal((await c.db.prepare("SELECT pessoa_id FROM ace_identidades WHERE email_login='aluna.ensaio@usp.br'").first()).pessoa_id,pessoa);
 assert.equal((await c.op('COL.FORMULARIO.ABRIR',{},a.cookie)).status,200);
 const outro=await c.op('TRT.PEDIDO.ENVIAR',{},a.cookie);assert.equal(outro.status,403);assert.equal(outro.json.erro,'ACESSO_RESTRITO_A_COLACAO');
});

test('B7: confirmação de pedido feito pelo Gmail cadastrado preserva o contato USP dos avisos',async t=>{
 const c=await preparar(t),pessoa=(await c.db.prepare("SELECT id FROM pes_pessoas WHERE numero_usp='000002'").first()).id;
 const alternativo='aluna.fixture@gmail.com';
 await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES(?1,?2,'OUTRO',0,'EQUIPE','2026-12-03T00:00:00.000Z')").bind(alternativo,pessoa).run();
 await c.db.prepare('UPDATE pes_contatos SET email_alternativo=?1 WHERE pessoa_id=?2').bind(alternativo,pessoa).run();
 const a=await c.login(alternativo,'aluna-google-alternativo'),root=await c.login(cadastroFicticio.email,'sujeito-local-ficticio','EQUIPE');assert.equal(a.status,200,JSON.stringify(a));
 const d=envioCol({periodo:'20262'});Object.assign(d.dados,{numero_usp_informado:'000002',ingresso_ano_informado:2023,divergencia:true});d.dados.habilitacoes[0].ano=2026;assert.equal((await c.op('COL.PEDIDO.ENVIAR',d,a.cookie)).status,200);
 const s=await c.db.prepare('SELECT versao,identificacao_estado FROM sol_solicitacoes WHERE id=?1').bind(d.id).first();assert.equal(s.identificacao_estado,'PENDENTE');
 const r=await c.op('SOL.IDENTIFICACAO.DECIDIR',{id:crypto.randomUUID(),solicitacao_id:d.id,versao:s.versao,decisao:'VINCULADA',pessoa_id:pessoa,trocar_email:true,motivo:'Titularidade do login alternativo conferida'},root.cookie,'EQUIPE');assert.equal(r.status,200,JSON.stringify(r));
 assert.deepEqual(await c.db.prepare('SELECT email_usp,email_alternativo FROM pes_contatos WHERE pessoa_id=?1').bind(pessoa).first(),{email_usp:'aluna.ensaio@usp.br',email_alternativo:alternativo});
 assert.equal((await c.login(alternativo,'aluna-google-alternativo')).status,200);
 assert.equal((await c.login('aluna.ensaio@usp.br','aluna-google-usp')).status,200);
 assert.deepEqual((await c.db.prepare('PRAGMA foreign_key_check').all()).results,[]);
});

test('B7: pedido criado no ensaio continua ensaio após liberar o serviço, inclusive na rejeição',async t=>{
 for(const decisao of ['VINCULADA','REJEITADA'])await t.test(decisao,async st=>{
  const c=await preparar(st),a=await c.login(cadastroFicticio.email,'sujeito-local-ficticio','ALUNO',{COL_LIBERADO:'0'});assert.equal(a.status,200,JSON.stringify(a));
  const d=envioCol({periodo:'20262'});Object.assign(d.dados,{numero_usp_informado:'000002',ingresso_ano_informado:2023});d.dados.habilitacoes[0].ano=2026;
  const r=await c.req('ALUNO','/api/operacoes/COL.PEDIDO.ENVIAR',{execucao_id:crypto.randomUUID(),dados:d},a.cookie,{COL_LIBERADO:'0'});assert.equal(r.status,200,JSON.stringify(r));
  assert.equal((await c.db.prepare('SELECT ensaio FROM col_pedidos WHERE solicitacao_id=?1').bind(d.id).first()).ensaio,1);
  const root=await c.login(cadastroFicticio.email,'sujeito-local-ficticio','EQUIPE'),pessoa=(await c.db.prepare("SELECT id FROM pes_pessoas WHERE numero_usp='000002'").first()).id,s=await c.db.prepare('SELECT versao FROM sol_solicitacoes WHERE id=?1').bind(d.id).first();
  const dec=await c.op('SOL.IDENTIFICACAO.DECIDIR',{id:crypto.randomUUID(),solicitacao_id:d.id,versao:s.versao,decisao,...(decisao==='VINCULADA'?{pessoa_id:pessoa}:{}),motivo:'Conferência de um protocolo fictício de ensaio'},root.cookie,'EQUIPE');assert.equal(dec.status,200,JSON.stringify(dec));
  if(decisao==='VINCULADA')assert.equal((await c.db.prepare('SELECT ensaio FROM dip_processos WHERE solicitacao_id=?1').bind(d.id).first()).ensaio,1);
  assert.equal((await c.db.prepare('SELECT count(*) n FROM int_mensagens').first()).n,0,'liberar o serviço não transforma ensaio antigo em e-mail real');
  assert.deepEqual((await c.db.prepare('PRAGMA foreign_key_check').all()).results,[]);
 });
});
