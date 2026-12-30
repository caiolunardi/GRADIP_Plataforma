// Trancamento parcial (B5): formulário e gerenciador pelo Worker, com o D1
// local e dados fictícios. Decisão por disciplina (TRP-R06), em ordem de
// preferência.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cenarioP3, ENV_P3, entrar, pedir, ORIGEM_ALUNO } from './apoio/p3.mjs';
import { uuid, P, S, sql, um, INICIO } from './apoio/cenario.mjs';
import { DECLARACAO } from '../../worker/banco/modulos/trp.mjs';

const env={...ENV_P3,MODULOS_HABILITADOS:ENV_P3.MODULOS_HABILITADOS+',trt,hab,ec,exc,trp'};
let serial=770000;
const novo=()=>uuid(++serial);
const DISC_A='disc_'+uuid(771001),DISC_B='disc_'+uuid(771002);
const dados=(extra={})=>({id:novo(),chave_envio:novo(),nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',creditos:24,abaixo_minimo:false,concluira_curso:false,
 disciplinas:[{codigo:'PSA9001'},{codigo:'OLD9002'}],justificativa:'JUSTIFICATIVA_RESTRITA_FICTICIA',declarou:true,declaracao_versao:DECLARACAO,...extra});
async function criar(t,{janela=true}={}){const c=await cenarioP3({env});t.after(()=>c.fechar());
 if(janela)await c.db.prepare("INSERT INTO ins_janelas (id,servico_codigo,periodo_letivo_id,abre_em,fecha_em,criada_em,atualizada_em) VALUES (?1,'TRP','20271','2027-02-20T00:00:00.000Z','2027-03-20T23:59:59.999Z',?2,?2)").bind(novo(),INICIO).run();
 const ins="INSERT INTO ec_disciplinas (id,codigo,nome,universo,situacao,origem_registro,criada_em,atualizada_em) VALUES (?1,?2,?3,'IP','ATIVA','MANUAL',?4,?4)";
 await c.db.prepare(ins).bind(DISC_A,'PSA9001','Disciplina Ficticia A',INICIO).run();await c.db.prepare(ins).bind(DISC_B,'PSA9002','Disciplina Ficticia B',INICIO).run();
 await c.db.prepare("INSERT INTO ec_codigos_anteriores (disciplina_id,codigo,registrado_em) VALUES (?1,'OLD9002',?2)").bind(DISC_B,INICIO).run();
 const login=await entrar(c,{sub:'sub-ficticio-trp',email:'um@exemplo.invalid'},{origem:ORIGEM_ALUNO});assert.equal(login.status,200);c.cookie=login.enviar;
 c.chamar=(codigo,d={},exec=novo(),cookie=c.cookie,origem=ORIGEM_ALUNO)=>pedir(c.api,'POST','/api/operacoes/'+codigo,{corpo:{execucao_id:exec,dados:d},cookie,origem});
 c.equipe=async(perfil='ADMINISTRADOR')=>{await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id=?1").bind(S.EQUIPE).run();
  await c.db.prepare("INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'trp',?3,'2027-01-01T00:00:00.000Z','2027-01-01T00:00:00.000Z',?4)").bind(novo(),P.EQUIPE,perfil,P.GESTOR).run();
  return (codigo,dd)=>c.servico.alterar(codigo,{identidade:c.quem.equipe,execucao_id:novo(),dados:dd});};
 return c;}
const passou=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};

test('TRP: migration cria o serviço sazonal fechado, os estados e os perfis (LEITOR só consulta)',async t=>{
 const c=await criar(t,{janela:false});
 assert.deepEqual(await um(c.db,"SELECT regime,ativo FROM ins_servicos WHERE modulo_codigo='trp'"),{regime:'SAZONAL',ativo:1});
 assert.deepEqual((await sql(c.db,"SELECT codigo FROM sol_estados WHERE tipo_codigo='TRP' ORDER BY ordem")).map(x=>x.codigo),['PENDENTE','CONCLUIDO']);
 assert.deepEqual((await sql(c.db,"SELECT operacao_codigo FROM ace_perfil_operacoes WHERE modulo_codigo='trp' AND perfil_codigo='LEITOR' ORDER BY 1")).map(x=>x.operacao_codigo),['TRP.PEDIDOS.LISTAR','TRP.PEDIDO.ABRIR','TRP.RELATORIO.GERAR'].sort());
 const gerenciado=(await sql(c.db,"SELECT operacao_codigo FROM ace_perfil_operacoes WHERE modulo_codigo='trp' AND perfil_codigo='PORTAL_GERENCIADO'")).map(x=>x.operacao_codigo);
 assert.ok(gerenciado.includes('TRP.ITEM.DECIDIR')&&!gerenciado.includes('TRP.PEDIDO.ENVIAR'));
 const boot=await c.chamar('TRP.FORMULARIO.CONSULTAR');assert.equal(boot.status,200,JSON.stringify(boot.corpo));assert.equal(boot.corpo.resultado.aberto,0);
 const fechado=await c.chamar('TRP.PEDIDO.ENVIAR',dados());assert.equal(fechado.corpo.motivo,'SERVICO_FECHADO');
});

test('TRP: envio guarda a ordem de preferência pelo catálogo, as respostas do aluno, a justificativa restrita e permite novo pedido',async t=>{
 const c=await criar(t),d=dados({abaixo_minimo:true,concluira_curso:true,disciplinas:[{codigo:'OLD9002'},{codigo:'PSA9001'},{codigo:'FLC0999',nome:'Disciplina de Outra Unidade'}]});
 const boot=await c.chamar('TRP.FORMULARIO.CONSULTAR');assert.equal(boot.corpo.resultado.aberto,1);
 assert.equal(boot.corpo.resultado.abre_em,'2027-02-20T00:00:00.000Z');assert.equal(boot.corpo.resultado.encerra_em,'2027-03-20T23:59:59.999Z');
 const r=await c.chamar('TRP.PEDIDO.ENVIAR',d);assert.equal(r.status,200,JSON.stringify(r.corpo));
 assert.deepEqual((await sql(c.db,'SELECT ordem,disciplina_id,codigo_no_envio,nome_no_envio,situacao FROM trp_itens WHERE solicitacao_id=?1 ORDER BY ordem',d.id)),[
  {ordem:1,disciplina_id:DISC_B,codigo_no_envio:'PSA9002',nome_no_envio:'Disciplina Ficticia B',situacao:'PENDENTE'},
  {ordem:2,disciplina_id:DISC_A,codigo_no_envio:'PSA9001',nome_no_envio:'Disciplina Ficticia A',situacao:'PENDENTE'},
  {ordem:3,disciplina_id:null,codigo_no_envio:'FLC0999',nome_no_envio:'Disciplina de Outra Unidade',situacao:'PENDENTE'}]);
 assert.deepEqual(await um(c.db,'SELECT creditos_matriculados,ficara_abaixo_minimo_creditos,concluira_curso_no_semestre,declarou_ciencia,origem_planilha,ensaio FROM trp_pedidos WHERE solicitacao_id=?1',d.id),{creditos_matriculados:24,ficara_abaixo_minimo_creditos:1,concluira_curso_no_semestre:1,declarou_ciencia:1,origem_planilha:0,ensaio:0});
 assert.equal((await um(c.db,"SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=?1 AND campo='JUSTIFICATIVA'",d.id)).texto,d.justificativa);
 const msgs=await sql(c.db,'SELECT corpo_texto FROM int_mensagens');assert.equal(msgs.length,1);assert.match(msgs[0].corpo_texto,/Trancamento parcial de matrícula/);assert.ok(!JSON.stringify(msgs).includes(d.justificativa));
 assert.ok(!JSON.stringify(await sql(c.db,'SELECT * FROM aud_eventos')).includes(d.justificativa));
 // TRP-R03: outro pedido no prazo é aceito, mesmo com disciplina já pedida.
 const outro=await c.chamar('TRP.PEDIDO.ENVIAR',dados({disciplinas:[{codigo:'PSA9001'}],justificativa:undefined}));assert.equal(outro.status,200,JSON.stringify(outro.corpo));
 const depois=await c.chamar('TRP.FORMULARIO.CONSULTAR');assert.equal(depois.corpo.resultado.pedidos.length,2);assert.ok(depois.corpo.resultado.pendentes.includes('PSA9001'));
 assert.equal((await sql(c.db,'PRAGMA foreign_key_check')).length,0);
});

test('TRP: recusa créditos fora de 1 a 99, resposta ausente, fora do catálogo sem nome, repetida (inclusive pelo código anterior) e mais de 6',async t=>{
 const c=await criar(t);
 for(const creditos of [0,100,12.5])assert.equal((await c.chamar('TRP.PEDIDO.ENVIAR',dados({creditos}))).corpo.motivo,'CAMPO_INVALIDO',String(creditos));
 assert.equal((await c.chamar('TRP.PEDIDO.ENVIAR',dados({abaixo_minimo:undefined}))).corpo.motivo,'CAMPO_INVALIDO');
 const semNome=await c.chamar('TRP.PEDIDO.ENVIAR',dados({disciplinas:[{codigo:'XYZ1234'}]}));assert.equal(semNome.corpo.motivo,'DISCIPLINA_SEM_NOME');
 const repetida=await c.chamar('TRP.PEDIDO.ENVIAR',dados({disciplinas:[{codigo:'PSA9002'},{codigo:'OLD9002'}]}));assert.equal(repetida.corpo.motivo,'DISCIPLINA_REPETIDA');
 const sete=await c.chamar('TRP.PEDIDO.ENVIAR',dados({disciplinas:Array.from({length:7},(_,i)=>({codigo:'ABC000'+i,nome:'X'}))}));assert.equal(sete.corpo.motivo,'QUANTIDADE_DE_DISCIPLINAS');
 const longa=await c.chamar('TRP.PEDIDO.ENVIAR',dados({justificativa:'a'.repeat(4001)}));assert.equal(longa.corpo.motivo,'TEXTO_LONGO_DEMAIS');
 assert.equal((await um(c.db,"SELECT count(*) n FROM sol_solicitacoes WHERE tipo_codigo='TRP'")).n,0);
});

test('TRP: decisão por disciplina, conclusão automática, correção e aviso com o resultado de cada uma',async t=>{
 const c=await criar(t),d=dados();assert.equal((await c.chamar('TRP.PEDIDO.ENVIAR',d)).status,200);
 const op=await c.equipe();
 const fila=passou(await op('TRP.PEDIDOS.LISTAR',{}));assert.equal(fila.total,1);assert.equal(fila.pedidos[0].pendentes,2);assert.equal(fila.pedidos[0].disciplinas,'PSA9001, PSA9002');
 let f=passou(await op('TRP.PEDIDO.ABRIR',{id:d.id}));assert.equal(f.disciplinas.length,2);assert.equal(f.justificativa,d.justificativa);assert.equal(f.creditos,24);assert.equal(f.abaixo_minimo,0);
 const um1=passou(await op('TRP.ITEM.DECIDIR',{id:d.id,versao:f.versao,ordem:1,decisao:'TRANCADA'}));assert.equal(um1.estado_codigo,'PENDENTE');
 const de_novo=await op('TRP.ITEM.DECIDIR',{id:d.id,versao:um1.versao,ordem:1,decisao:'TRANCADA'});assert.equal(de_novo.motivo,'ITEM_JA_DECIDIDO');
 const excluida=await op('TRP.ITEM.DECIDIR',{id:d.id,versao:um1.versao,ordem:2,decisao:'EXCLUIDA'});assert.equal(excluida.motivo,'CAMPO_INVALIDO');
 const cedo=await op('TRP.ALUNO.AVISAR',{id:d.id,versao:um1.versao,modelo:'ATENDIDO'});assert.equal(cedo.motivo,'PEDIDO_NAO_CONCLUIDO');
 const dois=passou(await op('TRP.ITEM.DECIDIR',{id:d.id,versao:um1.versao,ordem:2,decisao:'INDEFERIDA',motivo:'Ficaria com menos de 12 créditos-aula.'}));assert.equal(dois.estado_codigo,'CONCLUIDO');
 f=passou(await op('TRP.PEDIDO.ABRIR',{id:d.id}));assert.ok(f.concluido_em);assert.deepEqual(f.disciplinas.map(x=>[x.situacao,x.motivo]),[['TRANCADA',null],['INDEFERIDA','Ficaria com menos de 12 créditos-aula.']]);
 assert.ok(f.eventos.some(e=>e.rotulo==='PSA9001 trancada')&&f.eventos.some(e=>e.rotulo==='Pedido concluído'));
 const reaberto=passou(await op('TRP.ITEM.REABRIR',{id:d.id,versao:f.versao,ordem:2}));assert.equal(reaberto.estado_codigo,'PENDENTE');
 assert.deepEqual(await um(c.db,'SELECT situacao,motivo,decidida_em FROM trp_itens WHERE solicitacao_id=?1 AND ordem=2',d.id),{situacao:'PENDENTE',motivo:null,decidida_em:null});
 const fim=passou(await op('TRP.ITEM.DECIDIR',{id:d.id,versao:reaberto.versao,ordem:2,decisao:'INDEFERIDA',motivo:'Ficaria com menos de 12 créditos-aula.'}));assert.equal(fim.estado_codigo,'CONCLUIDO');
 passou(await op('TRP.ALUNO.AVISAR',{id:d.id,versao:fim.versao,modelo:'ATENDIDO'}));
 const aviso=(await sql(c.db,"SELECT assunto,corpo_texto FROM int_mensagens WHERE finalidade='TRP.AVISO'"))[0];
 assert.equal(aviso.assunto,'Trancamento parcial de matrícula');
 assert.match(aviso.corpo_texto,/Olá, Pessoa\./);assert.match(aviso.corpo_texto,/• PSA9001 - Disciplina Ficticia A: trancada\./);assert.match(aviso.corpo_texto,/• PSA9002 - Disciplina Ficticia B: não trancada \(indeferida\)\. Motivo: Ficaria com menos de 12 créditos-aula\./);
 assert.match(aviso.corpo_texto,/histórico escolar/);
 const rel=passou(await op('TRP.RELATORIO.GERAR',{})).relatorio;assert.equal(rel.total,1);assert.deepEqual(rel.disciplinas,{total:2,pendentes:0,trancadas:1,indeferidas:1});
 const resumo=passou(await op('TRP.PEDIDOS.LISTAR',{resumo:true}));assert.equal(resumo.concluidos,1);assert.equal(resumo.servico,'TRP');
 assert.equal((await sql(c.db,'PRAGMA foreign_key_check')).length,0);
});

test('TRP: várias disciplinas num Salvar, com o aviso do resultado opcional no mesmo batch (16/12/2026)',async t=>{
 const c=await criar(t);const op=await c.equipe();
 const avisos=async id=>(await um(c.db,"SELECT count(*) AS n FROM sol_notificacoes WHERE solicitacao_id=?1 AND finalidade='AVISO_CONCLUSAO'",id)).n;
 // Com aviso: as duas decisões, a conclusão e o e-mail com o resultado juntos.
 const d=dados();assert.equal((await c.chamar('TRP.PEDIDO.ENVIAR',d)).status,200);let f=passou(await op('TRP.PEDIDO.ABRIR',{id:d.id}));
 assert.equal((await op('TRP.ITEM.DECIDIR',{id:d.id,versao:f.versao,decisoes:[{ordem:1,decisao:'TRANCADA'},{ordem:1,decisao:'TRANCADA'}]})).motivo,'CAMPO_INVALIDO');
 assert.equal((await op('TRP.ITEM.DECIDIR',{id:d.id,versao:f.versao,decisoes:[{ordem:1,decisao:'TRANCADA'}],avisar:'sim'})).motivo,'CAMPO_INVALIDO');
 assert.equal((await op('TRP.ITEM.DECIDIR',{id:d.id,versao:f.versao,decisoes:[{ordem:1,decisao:'INDEFERIDA',motivo:'curto'}]})).motivo,'CAMPO_INVALIDO','motivo obrigatório');
 assert.equal(passou(await op('TRP.PEDIDOS.LISTAR',{estado:'PENDENTE',pagina:0,termo:'',recebido_de:'',recebido_ate:''})).pedidos.find(x=>x.id===d.id).email,d.email??passou(await op('TRP.PEDIDO.ABRIR',{id:d.id})).email,'a fila traz o e-mail do pedido');assert.match(String(passou(await op('TRP.PEDIDO.ABRIR',{id:d.id})).email),/@/);
 // Aviso só quando a operação decide todas as que faltam.
 assert.equal((await op('TRP.ITEM.DECIDIR',{id:d.id,versao:f.versao,decisoes:[{ordem:1,decisao:'TRANCADA'}],avisar:true})).motivo,'ITEM_PENDENTE');
 const r=passou(await op('TRP.ITEM.DECIDIR',{id:d.id,versao:f.versao,decisoes:[{ordem:1,decisao:'TRANCADA'},{ordem:2,decisao:'INDEFERIDA',motivo:'Motivo fictício do indeferimento.'}],avisar:true}));
 assert.equal(r.estado_codigo,'CONCLUIDO');assert.equal(r.versao,f.versao+1);assert.equal(await avisos(d.id),1);
 const m=await um(c.db,"SELECT m.corpo_texto FROM int_mensagens AS m JOIN sol_notificacoes AS n ON n.mensagem_id=m.id WHERE n.solicitacao_id=?1 AND n.finalidade='AVISO_CONCLUSAO'",d.id);
 assert.match(m.corpo_texto,/Motivo fictício do indeferimento\./);
 f=passou(await op('TRP.PEDIDO.ABRIR',{id:d.id}));assert.deepEqual(f.disciplinas.map(x=>x.situacao),['TRANCADA','INDEFERIDA']);
 // Sem aviso: decide uma, o pedido segue pendente; decide a outra depois, sem e-mail.
 const d2=dados();assert.equal((await c.chamar('TRP.PEDIDO.ENVIAR',d2)).status,200);let f2=passou(await op('TRP.PEDIDO.ABRIR',{id:d2.id}));
 const p1=passou(await op('TRP.ITEM.DECIDIR',{id:d2.id,versao:f2.versao,decisoes:[{ordem:2,decisao:'TRANCADA'}],avisar:false}));assert.equal(p1.estado_codigo,'PENDENTE');
 const p2=passou(await op('TRP.ITEM.DECIDIR',{id:d2.id,versao:p1.versao,decisoes:[{ordem:1,decisao:'TRANCADA'}]}));assert.equal(p2.estado_codigo,'CONCLUIDO');assert.equal(await avisos(d2.id),0);
});

test('TRP: LEITOR consulta e não decide; decisões simultâneas das duas últimas concluem uma vez',async t=>{
 const c=await criar(t),d=dados();assert.equal((await c.chamar('TRP.PEDIDO.ENVIAR',d)).status,200);
 const leitor=await c.equipe('LEITOR');const f=passou(await leitor('TRP.PEDIDO.ABRIR',{id:d.id}));
 const negado=await leitor('TRP.ITEM.DECIDIR',{id:d.id,versao:f.versao,ordem:1,decisao:'TRANCADA'});assert.equal(negado.motivo,'PERFIL_SEM_OPERACAO');
 await c.db.prepare("UPDATE ace_atribuicoes SET perfil_codigo='ADMINISTRADOR' WHERE modulo_codigo='trp'").run();
 const op=(codigo,dd)=>c.servico.alterar(codigo,{identidade:c.quem.equipe,execucao_id:novo(),dados:dd});
 const r=await Promise.all([op('TRP.ITEM.DECIDIR',{id:d.id,versao:f.versao,ordem:1,decisao:'TRANCADA'}),op('TRP.ITEM.DECIDIR',{id:d.id,versao:f.versao,ordem:2,decisao:'TRANCADA'})]);
 assert.deepEqual(r.map(x=>x.resposta).sort(),['CONFLITO','SUCESSO']);
});
