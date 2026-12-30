import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cenarioP3, ENV_P3, entrar, pedir, ORIGEM_ALUNO } from './apoio/p3.mjs';
import { uuid, P, I, S, AGORA, sql, um, relogio } from './apoio/cenario.mjs';
import { DECLARACAO } from '../../worker/banco/modulos/trt.mjs';

const env={...ENV_P3,MODULOS_HABILITADOS:ENV_P3.MODULOS_HABILITADOS+',trt'};
let serial=600000;
const novo=()=>uuid(++serial);
const dados=(extra={})=>({id:novo(),chave_envio:novo(),nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',ingresso_ano:2026,email_contato:'contato@exemplo.invalid',justificativa:'TEXTO_RESTRITO_FICTICIO_NAO_COPIAR',confirmou:true,ciente_pendente:false,declaracao_versao:DECLARACAO,divergencia:false,...extra});
async function criar(t){const c=await cenarioP3({env});t.after(()=>c.fechar());await c.db.prepare("INSERT INTO ins_servicos (codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES ('TRT_SERVICO','Trancamento total','CONTINUO','trt',1,'2027-01-01T00:00:00.000Z')").run();
 await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES('contato@exemplo.invalid',?1,'OUTRO',0,'EQUIPE','2027-01-01T00:00:00.000Z')").bind(P.ALUNO).run();
 const login=await entrar(c,{sub:'sub-ficticio-1',email:'um@exemplo.invalid'},{origem:ORIGEM_ALUNO});assert.equal(login.status,200);c.cookie=login.enviar;
 c.chamar=(codigo,d={},exec=novo(),cookie=c.cookie,origem=ORIGEM_ALUNO)=>pedir(c.api,'POST','/api/operacoes/'+codigo,{corpo:{execucao_id:exec,dados:d},cookie,origem});return c;}
const quantidade=async c=>(await um(c.db,"SELECT count(*) AS n FROM sol_solicitacoes WHERE tipo_codigo='TRT'")).n;
test('TRT: pré-carrega o ingresso do vínculo de aluno ativo do titular',async t=>{
 const c=await criar(t),v=novo();
 await c.db.prepare("INSERT INTO pes_vinculos (id,pessoa_id,tipo_codigo,origem,registrado_em) VALUES (?1,?2,'ALUNO','EQUIPE','2027-01-01T00:00:00.000Z')").bind(v,P.ALUNO).run();
 await c.db.prepare('INSERT INTO pes_vinculos_aluno (vinculo_id,ingresso_ano,ingresso_semestre) VALUES (?1,2024,1)').bind(v).run();
 assert.equal((await c.chamar('TRT.FORMULARIO.CONSULTAR')).corpo.resultado.ingresso_ano,2024);
 await c.db.prepare("UPDATE pes_vinculos SET encerrado_em='2027-02-01',motivo_encerramento='Encerramento fictício' WHERE id=?1").bind(v).run();
 assert.equal((await c.chamar('TRT.FORMULARIO.CONSULTAR')).corpo.resultado.ingresso_ano,null);
});

test('TRT: envio HTTP atômico, declaração, titular, recibo/CC e justificativa restrita',async t=>{
 const c=await criar(t),d=dados();const boot=await c.chamar('TRT.FORMULARIO.CONSULTAR');assert.equal(boot.status,200);assert.equal(boot.corpo.resultado.nome,d.nome_informado);assert.equal(boot.corpo.resultado.aberto,1);
 const r=await c.chamar('TRT.PEDIDO.ENVIAR',d);assert.equal(r.status,200,JSON.stringify(r.corpo));assert.equal(r.corpo.resultado.id,d.id);
 const pedido=await um(c.db,'SELECT * FROM sol_solicitacoes WHERE id=?1',d.id);assert.equal(pedido.identidade_id,I.ALUNO);assert.equal(pedido.email_envio,'um@exemplo.invalid');assert.equal(pedido.declaracao_versao,DECLARACAO);assert.equal(pedido.estado_codigo,'PENDENTE');
 assert.equal((await um(c.db,'SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=?1',d.id)).texto,d.justificativa);
 const dest=await sql(c.db,'SELECT endereco,papel FROM int_mensagem_destinatarios ORDER BY papel');assert.deepEqual(dest.map(x=>[x.endereco,x.papel]),[['contato@exemplo.invalid','CC'],['um@exemplo.invalid','PARA']]);
 const msgs=await sql(c.db,'SELECT corpo_texto FROM int_mensagens');assert.equal(msgs.length,1);assert.ok(!JSON.stringify(msgs).includes(d.justificativa));
 assert.ok(!JSON.stringify(await sql(c.db,'SELECT * FROM aud_eventos')).includes(d.justificativa));assert.ok(!JSON.stringify(await sql(c.db,'SELECT * FROM aud_alteracoes')).includes(d.justificativa));
 const after=await c.chamar('TRT.FORMULARIO.CONSULTAR');assert.equal(after.corpo.resultado.pedidos.length,1);assert.equal(after.corpo.resultado.pendente,1);assert.ok(!JSON.stringify(after.corpo).includes(d.justificativa));
 assert.equal((await sql(c.db,'PRAGMA foreign_key_check')).length,0);assert.equal((await um(c.db,'SELECT count(*) n FROM sis_execucoes_em_curso')).n,0);
});

test('TRT: perda de resposta e repetição mantêm um só pedido, evento de recebimento e mensagem',async t=>{
 const c=await criar(t),d=dados(),exec=novo();const a=await c.chamar('TRT.PEDIDO.ENVIAR',d,exec);assert.equal(a.status,200);
 const b=await c.chamar('TRT.PEDIDO.ENVIAR',d,exec);assert.equal(b.corpo.resposta,'REPETICAO');assert.equal(b.corpo.resultado.id,d.id);
 const novaExec=await c.chamar('TRT.PEDIDO.ENVIAR',d);assert.equal(novaExec.corpo.resposta,'REPETICAO');assert.equal(novaExec.corpo.resultado.id,d.id);
 const mudou=await c.chamar('TRT.PEDIDO.ENVIAR',{...d,justificativa:'outro texto'},exec);assert.equal(mudou.status,422);assert.equal(mudou.corpo.motivo,'CONTEUDO_DIVERGENTE');
 assert.equal(await quantidade(c),1);assert.equal((await um(c.db,'SELECT count(*) n FROM int_mensagens')).n,1);assert.equal((await um(c.db,"SELECT count(*) n FROM sol_eventos WHERE tipo_evento_codigo='RECEBIDA'")).n,1);
});

test('TRT: dois envios concorrentes exigem ciência do pedido pendente dentro do batch',async t=>{
 const c=await criar(t);const a=dados(),b=dados();const r=await Promise.all([c.chamar('TRT.PEDIDO.ENVIAR',a),c.chamar('TRT.PEDIDO.ENVIAR',b)]);
 assert.deepEqual(r.map(x=>x.status).sort(),[200,409]);assert.equal(r.find(x=>x.status===409).corpo.motivo,'PEDIDO_PENDENTE');assert.equal(await quantidade(c),1);
 const confirmado=await c.chamar('TRT.PEDIDO.ENVIAR',dados({ciente_pendente:true,email_contato:'um@exemplo.invalid'}));assert.equal(confirmado.status,200);assert.equal(await quantidade(c),2);assert.equal((await um(c.db,"SELECT count(*) n FROM int_mensagem_destinatarios WHERE papel='CC'")).n,1);
});

test('TRT: confirmação, versão da declaração, ano, campos injetados e limites são conferidos no servidor',async t=>{
 const c=await criar(t);
 for(const extra of [{confirmou:false},{declaracao_versao:'antiga'},{ingresso_ano:1999},{ingresso_ano:2028},{email_contato:'x\r\nBcc: outro@exemplo.invalid'},{nome_informado:''},{numero_usp_informado:'12x'},{justificativa:'x'.repeat(4001)},{email_envio:'outra@exemplo.invalid'},{solicitante_pessoa_id:P.OUTRA}]){
  const r=await c.chamar('TRT.PEDIDO.ENVIAR',dados(extra));assert.ok([409,422].includes(r.status),JSON.stringify({extra,r}));
 }
 assert.equal(await quantidade(c),0);assert.equal((await um(c.db,'SELECT count(*) n FROM int_mensagens')).n,0);
 const r=await c.chamar('TRT.PEDIDO.ENVIAR',dados({justificativa:'x'.repeat(4000)}));assert.equal(r.status,200);
});

test('TRT: serviço fechado e sessão revogada entre preparação e batch impedem qualquer gravação',async t=>{
 const c=await criar(t);await c.db.prepare("UPDATE ins_servicos SET ativo=0 WHERE modulo_codigo='trt'").run();
 const fechado=await c.chamar('TRT.PEDIDO.ENVIAR',dados());assert.equal(fechado.corpo.motivo,'SERVICO_FECHADO');await c.db.prepare("UPDATE ins_servicos SET ativo=1 WHERE modulo_codigo='trt'").run();
 await c.db.prepare("UPDATE ace_sessoes SET portal='ALUNO' WHERE id=?1").bind(S.ALUNO).run();
 const plano=await c.servico.preparar('TRT.PEDIDO.ENVIAR',{identidade:c.quem.aluno,execucao_id:novo(),dados:dados()});assert.ok(plano.plano);
 await c.db.prepare("UPDATE ace_sessoes SET encerrada_em='2027-03-01T12:00:00.000Z',motivo_encerramento='SAIDA' WHERE id=?1").bind(S.ALUNO).run();
 const r=await c.servico.executar(plano.plano);assert.equal(r.resposta,'NEGADO');assert.equal(r.motivo,'SESSAO_INVALIDA');assert.equal(await quantidade(c),0);
});

test('TRT: solicitações próprias não vazam entre contas; aluno não lê a fila nem justificativas da equipe',async t=>{
 const c=await criar(t);const d=dados();assert.equal((await c.chamar('TRT.PEDIDO.ENVIAR',d)).status,200);
 await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES('novo-trt@exemplo.invalid',?1,'OUTRO',0,'EQUIPE',?2)").bind(P.OUTRA,AGORA).run();
 const outro=await entrar(c,{sub:'sub-novo-trt',email:'novo-trt@exemplo.invalid'},{origem:ORIGEM_ALUNO});assert.equal(outro.status,200,JSON.stringify(outro.corpo));
 const boot=await c.chamar('TRT.FORMULARIO.CONSULTAR',{},novo(),outro.enviar);assert.equal(boot.corpo.resultado.pedidos.length,0);assert.equal(boot.corpo.resultado.pendente,0);
 for(const codigo of ['TRT.PEDIDOS.LISTAR','TRT.PEDIDO.ABRIR','TRT.PEDIDO.CONCLUIR']){const r=await c.chamar(codigo,codigo==='TRT.PEDIDOS.LISTAR'?{}:{id:d.id,versao:1});assert.equal(r.status,403);}
 const nenhuma=await pedir(c.api,'POST','/api/operacoes/TRT.FORMULARIO.CONSULTAR',{corpo:{execucao_id:novo(),dados:{}},origem:ORIGEM_ALUNO});assert.equal(nenhuma.status,401);
});

test('TRT: equipe autorizada lê com auditoria e conclui/reabre com controle de versão',async t=>{
 const c=await criar(t);const d=dados();assert.equal((await c.chamar('TRT.PEDIDO.ENVIAR',d)).status,200);
 await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id=?1").bind(S.EQUIPE).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'trt','ADMINISTRADOR','2027-01-01T00:00:00.000Z','2027-01-01T00:00:00.000Z',?3)").bind(novo(),P.EQUIPE,P.GESTOR).run();
 const operar=(codigo,dd)=>c.servico.alterar(codigo,{identidade:c.quem.equipe,execucao_id:novo(),dados:dd});
 const ficha=await operar('TRT.PEDIDO.ABRIR',{id:d.id});assert.equal(ficha.resposta,'SUCESSO');assert.equal(ficha.resultado.justificativa,d.justificativa);
 assert.equal((await um(c.db,"SELECT count(*) n FROM aud_eventos WHERE operacao_codigo='TRT.PEDIDO.ABRIR' AND resultado='SUCESSO'")).n,1);
 const fim=await operar('TRT.PEDIDO.CONCLUIR',{id:d.id,versao:1});assert.equal(fim.resposta,'SUCESSO');assert.equal(fim.resultado.estado_codigo,'CONCLUIDO');
 assert.equal((await operar('TRT.PEDIDO.REABRIR',{id:d.id,versao:1})).motivo,'VERSAO_SUPERADA');
 assert.equal((await operar('TRT.PEDIDO.REABRIR',{id:d.id,versao:2})).resposta,'SUCESSO');
 assert.equal((await um(c.db,'SELECT encerrado_em FROM sol_solicitacoes WHERE id=?1',d.id)).encerrado_em,null);
 assert.equal((await um(c.db,"SELECT count(*) n FROM sol_eventos WHERE solicitacao_id=?1 AND tipo_evento_codigo='ESTADO_ALTERADO'",d.id)).n,2);
});

test('TRT: fechamento numa operação com aviso opcional (revisão de UX de 16/12/2026)',async t=>{
 const c=await criar(t);
 await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id=?1").bind(S.EQUIPE).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'trt','ADMINISTRADOR','2027-01-01T00:00:00.000Z','2027-01-01T00:00:00.000Z',?3)").bind(novo(),P.EQUIPE,P.GESTOR).run();
 const operar=(codigo,dd)=>c.servico.alterar(codigo,{identidade:c.quem.equipe,execucao_id:novo(),dados:dd});
 const avisos=async(id,f)=>(await um(c.db,'SELECT count(*) AS n FROM sol_notificacoes WHERE solicitacao_id=?1 AND finalidade=?2',id,f)).n;
 const enviar=async()=>{const d=dados({ciente_pendente:true});assert.equal((await c.chamar('TRT.PEDIDO.ENVIAR',d)).status,200);return d;};
 // Deferir com aviso: conclusão e e-mail no mesmo batch, com cópia ao contato cadastrado.
 const d=await enviar();
 assert.equal((await operar('TRT.PEDIDO.CONCLUIR',{id:d.id,versao:1,avisar:'sim'})).motivo,'CAMPO_INVALIDO');
 assert.equal((await operar('TRT.PEDIDO.CONCLUIR',{id:d.id,versao:1,avisar:true})).resposta,'SUCESSO');
 const s=await um(c.db,'SELECT estado_codigo,encerrado_em FROM sol_solicitacoes WHERE id=?1',d.id);assert.equal(s.estado_codigo,'CONCLUIDO');assert.ok(s.encerrado_em);
 assert.equal(await avisos(d.id,'AVISO_CONCLUSAO'),1);
 const m=await um(c.db,"SELECT m.id,m.corpo_texto FROM int_mensagens AS m JOIN sol_notificacoes AS n ON n.mensagem_id=m.id WHERE n.solicitacao_id=?1 AND n.finalidade='AVISO_CONCLUSAO'",d.id);
 assert.match(m.corpo_texto,/foi atendido pelo Serviço de Graduação/);
 const dest=await sql(c.db,'SELECT endereco,papel FROM int_mensagem_destinatarios WHERE mensagem_id=?1 ORDER BY papel',m.id);assert.deepEqual(dest.map(x=>[x.endereco,x.papel]),[['contato@exemplo.invalid','CC'],['um@exemplo.invalid','PARA']]);
 const ficha=(await operar('TRT.PEDIDO.ABRIR',{id:d.id})).resultado;assert.equal(ficha.concluido_em,s.encerrado_em);
 // Deferir sem aviso (ou sem o campo, como antes): só conclui.
 const d2=await enviar();assert.equal((await operar('TRT.PEDIDO.CONCLUIR',{id:d2.id,versao:1,avisar:false})).resposta,'SUCESSO');assert.equal(await avisos(d2.id,'AVISO_CONCLUSAO'),0);
 // Indeferir sem aviso: sem e-mail, mas o motivo fica para o aluno em Meus pedidos.
 const d3=await enviar();
 assert.equal((await operar('TRT.PEDIDO.INDEFERIR',{id:d3.id,versao:1,motivo:'MOTIVO_FICTICIO_SEM_EMAIL',avisar:1})).motivo,'CAMPO_INVALIDO');
 assert.equal((await operar('TRT.PEDIDO.INDEFERIR',{id:d3.id,versao:1,motivo:'MOTIVO_FICTICIO_SEM_EMAIL',avisar:false})).resposta,'SUCESSO');
 assert.equal(await avisos(d3.id,'AVISO_REJEICAO'),0);
 const meus=(await c.chamar('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,pedido_id:d3.id})).corpo.resultado;
 assert.equal(meus.detalhe.motivo_indeferimento,'MOTIVO_FICTICIO_SEM_EMAIL');
 // Indeferir com aviso (padrão, também sem o campo): igual a antes.
 const d4=await enviar();assert.equal((await operar('TRT.PEDIDO.INDEFERIR',{id:d4.id,versao:1,motivo:'MOTIVO_FICTICIO_COM_EMAIL'})).resposta,'SUCESSO');
 assert.equal(await avisos(d4.id,'AVISO_REJEICAO'),1);
 // A fila devolve o e-mail do pedido e a data de conclusão para os cartões.
 const fila=(await operar('TRT.PEDIDOS.LISTAR',{estado:'CONCLUIDO'})).resultado;const p=fila.pedidos.find(x=>x.id===d.id);
 assert.equal(p.email,'um@exemplo.invalid');assert.equal(p.concluido_em,s.encerrado_em);
});

test('TRT: falha no subtipo desfaz pedido, texto restrito, auditoria e recibo no mesmo batch',async t=>{
 const c=await criar(t);await c.db.exec("CREATE TRIGGER falha_trt BEFORE INSERT ON trt_pedidos BEGIN SELECT RAISE(ABORT, 'falha sintética'); END;");
 const r=await c.chamar('TRT.PEDIDO.ENVIAR',dados());assert.notEqual(r.status,200);assert.equal(await quantidade(c),0);
 for(const tab of ['sol_textos_restritos','int_mensagens','sol_notificacoes','sis_execucoes_em_curso'])assert.equal((await um(c.db,`SELECT count(*) n FROM ${tab}`)).n,0,tab);
});
