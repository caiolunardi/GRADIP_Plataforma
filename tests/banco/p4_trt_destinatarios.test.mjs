// S-01: destinatários do TRT são conferidos no D1 local, inclusive na fila
// anterior à correção. Google e endereços são inteiramente fictícios.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenarioP3,ENV_P3,entrar,pedir,adaptador,ligarAdaptador,ORIGEM_ALUNO} from './apoio/p3.mjs';
import {P,S,AGORA,uuid,sql,um} from './apoio/cenario.mjs';
import {DECLARACAO} from '../../worker/banco/modulos/trt.mjs';
import {servicosGoogle,carregarAdaptador,simples} from './apoio/google_apps.mjs';
let n=930000;const novo=()=>uuid(++n);
const dados=email=>({id:novo(),chave_envio:novo(),nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',ingresso_ano:2026,email_contato:email,confirmou:true,ciente_pendente:true,declaracao_versao:DECLARACAO});
async function preparar(t){
 const c=await cenarioP3({env:{...ENV_P3,MODULOS_HABILITADOS:ENV_P3.MODULOS_HABILITADOS+',trt'}});t.after(()=>c.fechar());
 await c.db.prepare("INSERT INTO ins_servicos(codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES('TRT_CONTATOS','TRT ficticio','CONTINUO','trt',1,?1)").bind(AGORA).run();
 const login=await entrar(c,{sub:'sub-ficticio-1',email:'um@exemplo.invalid'},{origem:ORIGEM_ALUNO});assert.equal(login.status,200);
 c.aluno=(codigo,d)=>pedir(c.api,'POST','/api/operacoes/'+codigo,{origem:ORIGEM_ALUNO,cookie:login.enviar,corpo:{execucao_id:novo(),dados:d}});
 await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id=?1").bind(S.EQUIPE).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'trt','ADMINISTRADOR','2027-01-01T00:00:00.000Z',?3,?4)").bind(novo(),P.EQUIPE,AGORA,P.GESTOR).run();
 c.equipe=(codigo,d)=>c.servico.alterar(codigo,{identidade:c.quem.equipe,execucao_id:novo(),dados:d});
 c.contato=(email,pessoa=P.ALUNO)=>c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES(?1,?2,'OUTRO',0,'EQUIPE',?3)").bind(email,pessoa,AGORA).run();
 c.atual=async email=>{await c.db.prepare('INSERT INTO pes_contatos(pessoa_id,email_usp,email_alternativo) VALUES(?1,?2,?3) ON CONFLICT(pessoa_id) DO UPDATE SET email_alternativo=excluded.email_alternativo').bind(P.ALUNO,'um@exemplo.invalid',email).run();};
 return c;
}
async function tresMensagens(c,email){
 const d=dados(email);assert.equal((await c.aluno('TRT.PEDIDO.ENVIAR',d)).status,200);
 assert.equal((await c.equipe('TRT.ALUNO.AVISAR',{id:d.id,versao:1,modelo:'LIVRE',texto:'Orientacao ficticia enviada pela equipe.'})).resposta,'SUCESSO');
 assert.equal((await c.equipe('TRT.PEDIDO.INDEFERIR',{id:d.id,versao:1,motivo:'Motivo ficticio exclusivo deste pedido.'})).resposta,'SUCESSO');
 return (await sql(c.db,'SELECT m.id,n.finalidade FROM int_mensagens m JOIN sol_notificacoes n ON n.mensagem_id=m.id WHERE n.solicitacao_id=?1',d.id));
}
for(const tipo of ['livre','outra_pessoa','historico'])test(`S-01: recibo, aviso e indeferimento não copiam contato ${tipo}`,async t=>{
 const c=await preparar(t),email='contato@provedor.invalid';
 if(tipo==='outra_pessoa')await c.contato(email,P.OUTRA);
 if(tipo==='historico'){await c.contato(email);await c.atual(null);}
 const mensagens=await tresMensagens(c,email);assert.equal(mensagens.length,3);
 const dest=await sql(c.db,'SELECT endereco,papel FROM int_mensagem_destinatarios');
 assert.equal(dest.length,3);assert.ok(dest.every(d=>d.papel==='PARA'&&d.endereco==='um@exemplo.invalid'));
});

test('S-01: contato alternativo atual da mesma pessoa recebe as três cópias, sem restrição de domínio',async t=>{
 const c=await preparar(t),email='alternativo@provedor.invalid';await c.contato(email);await c.atual(email);
 const mensagens=await tresMensagens(c,email);assert.equal(mensagens.length,3);
 assert.equal((await um(c.db,"SELECT count(*) n FROM int_mensagem_destinatarios WHERE papel='CC' AND endereco=?1",email)).n,3);
 assert.equal((await um(c.db,"SELECT count(*) n FROM int_mensagem_destinatarios WHERE papel='PARA'")).n,3);
 await ligarAdaptador(c.db);const reserva=await adaptador(c,'reservar',{execucao_id:novo()});assert.equal(reserva.status,200);
 assert.equal(reserva.corpo.tarefas.filter(t=>t.mensagem?.destinatarios.some(d=>d.papel==='CC'&&d.endereco===email)).length,3);
 const s=servicosGoogle({props:{AMBIENTE:'producao'}}),{N,g}=carregarAdaptador(s);
 assert.equal(simples(N.executar(g,reserva.corpo.tarefas[0])).resultado,'SUCESSO');assert.equal(s.rascunhos[0].opcoes.cc,email);
});

test('S-01: e-mail do login não recebe cópia duplicada',async t=>{
 const c=await preparar(t);await tresMensagens(c,'um@exemplo.invalid');
 assert.equal((await um(c.db,"SELECT count(*) n FROM int_mensagem_destinatarios WHERE papel='CC'")).n,0);
});

test('S-01: alteração de contato entre preparação e batch impede a cópia',async t=>{
 const c=await preparar(t),email='alternativo@provedor.invalid';await c.contato(email);await c.atual(email);
 await c.db.prepare("UPDATE ace_sessoes SET portal='ALUNO' WHERE id=?1").bind(S.ALUNO).run();
 const p=await c.servico.preparar('TRT.PEDIDO.ENVIAR',{identidade:c.quem.aluno,execucao_id:novo(),dados:dados(email)});assert.ok(p.plano);
 await c.atual(null);
 const r=await c.servico.executar(p.plano);assert.equal(r.resposta,'SUCESSO');
 assert.equal((await um(c.db,"SELECT count(*) n FROM int_mensagem_destinatarios WHERE papel='CC'")).n,0);
});

for(const legado of [false,true])test(`S-01: reserva filtra CC ${legado?'antigo da fila':'revogado depois do recebimento'} e o adaptador de produção só recebe destinatários autorizados`,async t=>{
 const c=await preparar(t),email='contato@provedor.invalid';
 if(!legado){await c.contato(email);await c.atual(email);}
 const d=dados(email);assert.equal((await c.aluno('TRT.PEDIDO.ENVIAR',d)).status,200);
 const m=await um(c.db,'SELECT mensagem_id FROM sol_notificacoes WHERE solicitacao_id=?1',d.id);
 if(legado)await c.db.prepare("INSERT OR IGNORE INTO int_mensagem_destinatarios(mensagem_id,endereco,papel) VALUES(?1,?2,'CC')").bind(m.mensagem_id,email).run();
 else await c.atual(null);
 await ligarAdaptador(c.db);const r=await adaptador(c,'reservar',{execucao_id:novo()});assert.equal(r.status,200);
 const tarefa=r.corpo.tarefas.find(x=>x.mensagem?.id===m.mensagem_id);assert.ok(tarefa);
 assert.deepEqual(tarefa.mensagem.destinatarios,[{endereco:'um@exemplo.invalid',papel:'PARA'}]);
 const s=servicosGoogle({props:{AMBIENTE:'producao'}}),{N,g}=carregarAdaptador(s);
 const enviado=simples(N.executar(g,tarefa));assert.equal(enviado.resultado,'SUCESSO');assert.equal(s.rascunhos.length,1);
 assert.equal(s.rascunhos[0].para,'um@exemplo.invalid');assert.ok(!s.rascunhos[0].opcoes.cc);
 // O histórico anterior permanece; é a remessa ao adaptador que é filtrada.
 assert.equal((await um(c.db,"SELECT count(*) n FROM int_mensagem_destinatarios WHERE mensagem_id=?1 AND papel='CC'",m.mensagem_id)).n,1);
});

test('S-01: filtro de remessa do TRT não altera a política de cópia dos outros módulos',async t=>{
 const c=await preparar(t),d=dados('um@exemplo.invalid');assert.equal((await c.aluno('TRT.PEDIDO.ENVIAR',d)).status,200);
 const m=await um(c.db,'SELECT mensagem_id FROM sol_notificacoes WHERE solicitacao_id=?1',d.id);
 await c.db.prepare("INSERT INTO int_mensagem_destinatarios(mensagem_id,endereco,papel) VALUES(?1,'contato-de-outro-fluxo@provedor.invalid','CC')").bind(m.mensagem_id).run();
 await c.db.prepare("UPDATE int_mensagens SET modulo_codigo='tst' WHERE id=?1").bind(m.mensagem_id).run();
 await c.db.prepare("UPDATE int_tarefas SET modulo_codigo='tst' WHERE entidade_id=?1").bind(m.mensagem_id).run();
 await ligarAdaptador(c.db);const r=await adaptador(c,'reservar',{execucao_id:novo()});assert.equal(r.status,200);
 const mensagem=r.corpo.tarefas.find(x=>x.mensagem?.id===m.mensagem_id)?.mensagem;assert.ok(mensagem);
 assert.ok(mensagem.destinatarios.some(d=>d.papel==='CC'&&d.endereco==='contato-de-outro-fluxo@provedor.invalid'));
});
