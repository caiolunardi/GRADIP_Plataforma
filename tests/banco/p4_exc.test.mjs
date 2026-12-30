// Exclusão de disciplinas (B4): formulário e gerenciador pelo Worker, com o
// D1 local e dados fictícios. Decisão por disciplina (EXC-R12).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cenarioP3, ENV_P3, entrar, pedir, ORIGEM_ALUNO } from './apoio/p3.mjs';
import { uuid, P, S, sql, um, INICIO } from './apoio/cenario.mjs';
import { DECLARACAO } from '../../worker/banco/modulos/exc.mjs';

const env={...ENV_P3,MODULOS_HABILITADOS:ENV_P3.MODULOS_HABILITADOS+',trt,hab,ec,exc'};
let serial=760000;
const novo=()=>uuid(++serial);
const DISC_A='disc_'+uuid(761001),DISC_B='disc_'+uuid(761002);
const dados=(extra={})=>({id:novo(),chave_envio:novo(),nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',ingresso_ano:2024,habilitacoes:['0000'],concluira_curso:false,
 disciplinas:[{codigo:'PSA9001',turma:'01'},{codigo:'OLD9002',turma:'2026101'}],observacoes:'OBSERVACAO_RESTRITA_FICTICIA',declarou:true,declaracao_versao:DECLARACAO,...extra});
async function criar(t,{janela=true}={}){const c=await cenarioP3({env});t.after(()=>c.fechar());
 if(janela)await c.db.prepare("INSERT INTO ins_janelas (id,servico_codigo,periodo_letivo_id,abre_em,fecha_em,criada_em,atualizada_em) VALUES (?1,'EXC','20271','2027-02-15T00:00:00.000Z','2027-03-10T23:59:59.999Z',?2,?2)").bind(novo(),INICIO).run();
 const ins="INSERT INTO ec_disciplinas (id,codigo,nome,universo,situacao,origem_registro,criada_em,atualizada_em) VALUES (?1,?2,?3,'IP','ATIVA','MANUAL',?4,?4)";
 await c.db.prepare(ins).bind(DISC_A,'PSA9001','Disciplina Ficticia A',INICIO).run();await c.db.prepare(ins).bind(DISC_B,'PSA9002','Disciplina Ficticia B',INICIO).run();
 await c.db.prepare("INSERT INTO ec_codigos_anteriores (disciplina_id,codigo,registrado_em) VALUES (?1,'OLD9002',?2)").bind(DISC_B,INICIO).run();
 const login=await entrar(c,{sub:'sub-ficticio-exc',email:'um@exemplo.invalid'},{origem:ORIGEM_ALUNO});assert.equal(login.status,200);c.cookie=login.enviar;
 c.chamar=(codigo,d={},exec=novo(),cookie=c.cookie,origem=ORIGEM_ALUNO)=>pedir(c.api,'POST','/api/operacoes/'+codigo,{corpo:{execucao_id:exec,dados:d},cookie,origem});
 c.equipe=async(perfil='ADMINISTRADOR')=>{await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id=?1").bind(S.EQUIPE).run();
  await c.db.prepare("INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'exc',?3,'2027-01-01T00:00:00.000Z','2027-01-01T00:00:00.000Z',?4)").bind(novo(),P.EQUIPE,perfil,P.GESTOR).run();
  return (codigo,dd)=>c.servico.alterar(codigo,{identidade:c.quem.equipe,execucao_id:novo(),dados:dd});};
 return c;}
const passou=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};

test('EXC: migration cria o serviço sazonal fechado, os estados e os perfis (LEITOR só consulta)',async t=>{
 const c=await criar(t,{janela:false});
 assert.deepEqual(await um(c.db,"SELECT regime,ativo FROM ins_servicos WHERE modulo_codigo='exc'"),{regime:'SAZONAL',ativo:1});
 assert.deepEqual((await sql(c.db,"SELECT codigo FROM sol_estados WHERE tipo_codigo='EXC' ORDER BY ordem")).map(x=>x.codigo),['PENDENTE','CONCLUIDO']);
 assert.deepEqual((await sql(c.db,"SELECT operacao_codigo FROM ace_perfil_operacoes WHERE modulo_codigo='exc' AND perfil_codigo='LEITOR' ORDER BY 1")).map(x=>x.operacao_codigo),['EXC.PEDIDOS.LISTAR','EXC.PEDIDO.ABRIR','EXC.RELATORIO.GERAR'].sort());
 const gerenciado=(await sql(c.db,"SELECT operacao_codigo FROM ace_perfil_operacoes WHERE modulo_codigo='exc' AND perfil_codigo='PORTAL_GERENCIADO'")).map(x=>x.operacao_codigo);
 assert.ok(gerenciado.includes('EXC.ITEM.DECIDIR')&&!gerenciado.includes('EXC.PEDIDO.ENVIAR'));
 const boot=await c.chamar('EXC.FORMULARIO.CONSULTAR');assert.equal(boot.status,200,JSON.stringify(boot.corpo));assert.equal(boot.corpo.resultado.aberto,0);
 assert.deepEqual(boot.corpo.resultado.habilitacoes.map(h=>h.codigo),['0000','0100','0200']);
 const fechado=await c.chamar('EXC.PEDIDO.ENVIAR',dados());assert.equal(fechado.corpo.motivo,'SERVICO_FECHADO');
});

test('EXC: envio resolve as disciplinas pelo catálogo (código anterior vira o atual), grava turma, habilitação e observação restrita',async t=>{
 const c=await criar(t),d=dados({habilitacoes:['0000','0200'],disciplinas:[{codigo:'PSA9001',turma:'01'},{codigo:'OLD9002',turma:'2026101'},{codigo:'FLC0999',turma:'A',nome:'Disciplina de Outra Unidade'}]});
 const boot=await c.chamar('EXC.FORMULARIO.CONSULTAR');assert.equal(boot.corpo.resultado.aberto,1);assert.equal(boot.corpo.resultado.encerra_em,'2027-03-10T23:59:59.999Z');
 const r=await c.chamar('EXC.PEDIDO.ENVIAR',d);assert.equal(r.status,200,JSON.stringify(r.corpo));
 assert.deepEqual((await sql(c.db,'SELECT ordem,disciplina_id,codigo_no_envio,nome_no_envio,turma,situacao FROM exc_itens WHERE solicitacao_id=?1 ORDER BY ordem',d.id)),[
  {ordem:1,disciplina_id:DISC_A,codigo_no_envio:'PSA9001',nome_no_envio:'Disciplina Ficticia A',turma:'01',situacao:'PENDENTE'},
  {ordem:2,disciplina_id:DISC_B,codigo_no_envio:'PSA9002',nome_no_envio:'Disciplina Ficticia B',turma:'2026101',situacao:'PENDENTE'},
  {ordem:3,disciplina_id:null,codigo_no_envio:'FLC0999',nome_no_envio:'Disciplina de Outra Unidade',turma:'A',situacao:'PENDENTE'}]);
 assert.equal((await sql(c.db,'SELECT * FROM exc_pedido_habilitacoes WHERE solicitacao_id=?1',d.id)).length,2);
 assert.deepEqual(await um(c.db,'SELECT ingresso_ano_informado,concluira_curso_no_semestre,declarou_ciencia,origem_planilha,ensaio FROM exc_pedidos WHERE solicitacao_id=?1',d.id),{ingresso_ano_informado:2024,concluira_curso_no_semestre:0,declarou_ciencia:1,origem_planilha:0,ensaio:0});
 const msgs=await sql(c.db,'SELECT corpo_texto FROM int_mensagens');assert.equal(msgs.length,1);assert.match(msgs[0].corpo_texto,/Exclusão de disciplinas/);assert.ok(!JSON.stringify(msgs).includes(d.observacoes));
 assert.ok(!JSON.stringify(await sql(c.db,'SELECT * FROM aud_eventos')).includes(d.observacoes));
 const depois=await c.chamar('EXC.FORMULARIO.CONSULTAR');assert.equal(depois.corpo.resultado.pedidos.length,1);assert.deepEqual(depois.corpo.resultado.pendentes.sort(),['FLC0999','PSA9001','PSA9002']);
 assert.equal((await sql(c.db,'PRAGMA foreign_key_check')).length,0);
});

test('EXC: recusa fora do catálogo sem nome, disciplina repetida (inclusive pelo código anterior) e mais de 6',async t=>{
 const c=await criar(t);
 const semNome=await c.chamar('EXC.PEDIDO.ENVIAR',dados({disciplinas:[{codigo:'XYZ1234',turma:'01'}]}));assert.equal(semNome.corpo.motivo,'DISCIPLINA_SEM_NOME');
 const repetida=await c.chamar('EXC.PEDIDO.ENVIAR',dados({disciplinas:[{codigo:'PSA9002',turma:'01'},{codigo:'OLD9002',turma:'02'}]}));assert.equal(repetida.corpo.motivo,'DISCIPLINA_REPETIDA');
 const igual=await c.chamar('EXC.PEDIDO.ENVIAR',dados({disciplinas:[{codigo:'PSA9001',turma:'01'},{codigo:'PSA9001',turma:'02'}]}));assert.equal(igual.status,422);assert.equal(igual.corpo.motivo,'DISCIPLINA_REPETIDA');
 const sete=await c.chamar('EXC.PEDIDO.ENVIAR',dados({disciplinas:Array.from({length:7},(_,i)=>({codigo:'ABC000'+i,turma:'01',nome:'X'}))}));assert.equal(sete.corpo.motivo,'QUANTIDADE_DE_DISCIPLINAS');
 const hab=await c.chamar('EXC.PEDIDO.ENVIAR',dados({habilitacoes:['9999']}));assert.equal(hab.corpo.motivo,'HABILITACAO_INDISPONIVEL');
 assert.equal((await um(c.db,"SELECT count(*) n FROM sol_solicitacoes WHERE tipo_codigo='EXC'")).n,0);
});

test('EXC: decisão por disciplina, conclusão automática, correção e aviso com o resultado de cada uma',async t=>{
 const c=await criar(t),d=dados();assert.equal((await c.chamar('EXC.PEDIDO.ENVIAR',d)).status,200);
 const op=await c.equipe();
 const fila=passou(await op('EXC.PEDIDOS.LISTAR',{}));assert.equal(fila.total,1);assert.equal(fila.pedidos[0].pendentes,2);assert.equal(fila.pedidos[0].disciplinas,'PSA9001, PSA9002');
 let f=passou(await op('EXC.PEDIDO.ABRIR',{id:d.id}));assert.equal(f.disciplinas.length,2);assert.equal(f.observacoes,d.observacoes);
 const curto=await op('EXC.ITEM.DECIDIR',{id:d.id,versao:f.versao,ordem:2,decisao:'INDEFERIDA',motivo:'curto'});assert.equal(curto.motivo,'CAMPO_INVALIDO');
 const um1=passou(await op('EXC.ITEM.DECIDIR',{id:d.id,versao:f.versao,ordem:1,decisao:'EXCLUIDA'}));assert.equal(um1.estado_codigo,'PENDENTE');
 const velho=await op('EXC.ITEM.DECIDIR',{id:d.id,versao:f.versao,ordem:2,decisao:'EXCLUIDA'});assert.equal(velho.motivo,'VERSAO_SUPERADA');
 const de_novo=await op('EXC.ITEM.DECIDIR',{id:d.id,versao:um1.versao,ordem:1,decisao:'EXCLUIDA'});assert.equal(de_novo.motivo,'ITEM_JA_DECIDIDO');
 const cedo=await op('EXC.ALUNO.AVISAR',{id:d.id,versao:um1.versao,modelo:'ATENDIDO'});assert.equal(cedo.motivo,'PEDIDO_NAO_CONCLUIDO');
 const dois=passou(await op('EXC.ITEM.DECIDIR',{id:d.id,versao:um1.versao,ordem:2,decisao:'INDEFERIDA',motivo:'Fora do prazo da retificação.'}));
 assert.equal(dois.estado_codigo,'CONCLUIDO');
 f=passou(await op('EXC.PEDIDO.ABRIR',{id:d.id}));assert.ok(f.concluido_em);assert.deepEqual(f.disciplinas.map(x=>[x.situacao,x.motivo]),[['EXCLUIDA',null],['INDEFERIDA','Fora do prazo da retificação.']]);
 assert.ok(f.eventos.some(e=>e.rotulo==='PSA9001 excluída')&&f.eventos.some(e=>e.rotulo==='Pedido concluído'));
 // Correção (EXC-R13): a disciplina volta a pendente e o pedido também.
 const reaberto=passou(await op('EXC.ITEM.REABRIR',{id:d.id,versao:f.versao,ordem:2}));assert.equal(reaberto.estado_codigo,'PENDENTE');
 assert.deepEqual(await um(c.db,'SELECT situacao,motivo,decidida_em FROM exc_itens WHERE solicitacao_id=?1 AND ordem=2',d.id),{situacao:'PENDENTE',motivo:null,decidida_em:null});
 assert.equal((await um(c.db,'SELECT encerrado_em FROM sol_solicitacoes WHERE id=?1',d.id)).encerrado_em,null);
 const fim=passou(await op('EXC.ITEM.DECIDIR',{id:d.id,versao:reaberto.versao,ordem:2,decisao:'INDEFERIDA',motivo:'A disciplina já teve nota lançada no semestre.'}));assert.equal(fim.estado_codigo,'CONCLUIDO');
 passou(await op('EXC.ALUNO.AVISAR',{id:d.id,versao:fim.versao,modelo:'ATENDIDO'}));
 const aviso=(await sql(c.db,"SELECT corpo_texto FROM int_mensagens WHERE finalidade='EXC.AVISO'"))[0].corpo_texto;
 assert.match(aviso,/Olá, Pessoa\./);assert.match(aviso,/• PSA9001 - Disciplina Ficticia A \(turma 01\): excluída\./);assert.match(aviso,/• PSA9002 - Disciplina Ficticia B \(turma 2026101\): não excluída \(indeferida\)\. Motivo: A disciplina já teve nota lançada no semestre\./);
 const repetido=await op('EXC.ALUNO.AVISAR',{id:d.id,versao:fim.versao,modelo:'ATENDIDO'});assert.ok(['AVISO_RECENTE','AVISO_JA_ENVIADO'].includes(repetido.motivo));
 // A auditoria guarda a decisão, sem o motivo (N2).
 const alteracoes=await sql(c.db,"SELECT campo,valor_novo,valor_omitido FROM aud_alteracoes WHERE tabela='exc_itens' ORDER BY id");
 assert.ok(alteracoes.some(a=>a.campo==='situacao'&&a.valor_novo==='EXCLUIDA'));assert.ok(alteracoes.filter(a=>a.campo==='motivo').every(a=>a.valor_omitido===1&&a.valor_novo===null));
 const rel=passou(await op('EXC.RELATORIO.GERAR',{})).relatorio;assert.equal(rel.total,1);assert.deepEqual(rel.disciplinas,{total:2,pendentes:0,excluidas:1,indeferidas:1});
 const resumo=passou(await op('EXC.PEDIDOS.LISTAR',{resumo:true}));assert.equal(resumo.concluidos,1);assert.equal(resumo.pendentes,0);
 assert.equal((await sql(c.db,'PRAGMA foreign_key_check')).length,0);
});

test('EXC: várias disciplinas num Salvar, com o aviso do resultado opcional no mesmo batch (16/12/2026)',async t=>{
 const c=await criar(t);const op=await c.equipe();
 const avisos=async id=>(await um(c.db,"SELECT count(*) AS n FROM sol_notificacoes WHERE solicitacao_id=?1 AND finalidade='AVISO_CONCLUSAO'",id)).n;
 // Com aviso: as duas decisões, a conclusão e o e-mail com o resultado juntos.
 const d=dados();assert.equal((await c.chamar('EXC.PEDIDO.ENVIAR',d)).status,200);let f=passou(await op('EXC.PEDIDO.ABRIR',{id:d.id}));
 assert.equal((await op('EXC.ITEM.DECIDIR',{id:d.id,versao:f.versao,decisoes:[{ordem:1,decisao:'EXCLUIDA'},{ordem:1,decisao:'EXCLUIDA'}]})).motivo,'CAMPO_INVALIDO');
 assert.equal((await op('EXC.ITEM.DECIDIR',{id:d.id,versao:f.versao,decisoes:[{ordem:1,decisao:'EXCLUIDA'}],avisar:'sim'})).motivo,'CAMPO_INVALIDO');
 assert.equal((await op('EXC.ITEM.DECIDIR',{id:d.id,versao:f.versao,decisoes:[{ordem:1,decisao:'INDEFERIDA',motivo:'curto'}]})).motivo,'CAMPO_INVALIDO','motivo obrigatório');
 assert.equal(passou(await op('EXC.PEDIDOS.LISTAR',{estado:'PENDENTE',pagina:0,termo:'',recebido_de:'',recebido_ate:''})).pedidos.find(x=>x.id===d.id).email,d.email??passou(await op('EXC.PEDIDO.ABRIR',{id:d.id})).email,'a fila traz o e-mail do pedido');assert.match(String(passou(await op('EXC.PEDIDO.ABRIR',{id:d.id})).email),/@/);
 // Aviso só quando a operação decide todas as que faltam.
 assert.equal((await op('EXC.ITEM.DECIDIR',{id:d.id,versao:f.versao,decisoes:[{ordem:1,decisao:'EXCLUIDA'}],avisar:true})).motivo,'ITEM_PENDENTE');
 const r=passou(await op('EXC.ITEM.DECIDIR',{id:d.id,versao:f.versao,decisoes:[{ordem:1,decisao:'EXCLUIDA'},{ordem:2,decisao:'INDEFERIDA',motivo:'Motivo fictício do indeferimento.'}],avisar:true}));
 assert.equal(r.estado_codigo,'CONCLUIDO');assert.equal(r.versao,f.versao+1);assert.equal(await avisos(d.id),1);
 const m=await um(c.db,"SELECT m.corpo_texto FROM int_mensagens AS m JOIN sol_notificacoes AS n ON n.mensagem_id=m.id WHERE n.solicitacao_id=?1 AND n.finalidade='AVISO_CONCLUSAO'",d.id);
 assert.match(m.corpo_texto,/Motivo fictício do indeferimento\./);
 f=passou(await op('EXC.PEDIDO.ABRIR',{id:d.id}));assert.deepEqual(f.disciplinas.map(x=>x.situacao),['EXCLUIDA','INDEFERIDA']);
 // Sem aviso: decide uma, o pedido segue pendente; decide a outra depois, sem e-mail.
 const d2=dados();assert.equal((await c.chamar('EXC.PEDIDO.ENVIAR',d2)).status,200);let f2=passou(await op('EXC.PEDIDO.ABRIR',{id:d2.id}));
 const p1=passou(await op('EXC.ITEM.DECIDIR',{id:d2.id,versao:f2.versao,decisoes:[{ordem:2,decisao:'EXCLUIDA'}],avisar:false}));assert.equal(p1.estado_codigo,'PENDENTE');
 const p2=passou(await op('EXC.ITEM.DECIDIR',{id:d2.id,versao:p1.versao,decisoes:[{ordem:1,decisao:'EXCLUIDA'}]}));assert.equal(p2.estado_codigo,'CONCLUIDO');assert.equal(await avisos(d2.id),0);
});

test('EXC: LEITOR consulta e não decide; decisões simultâneas das duas últimas concluem uma vez',async t=>{
 const c=await criar(t),d=dados();assert.equal((await c.chamar('EXC.PEDIDO.ENVIAR',d)).status,200);
 const leitor=await c.equipe('LEITOR');const f=passou(await leitor('EXC.PEDIDO.ABRIR',{id:d.id}));
 const negado=await leitor('EXC.ITEM.DECIDIR',{id:d.id,versao:f.versao,ordem:1,decisao:'EXCLUIDA'});assert.equal(negado.motivo,'PERFIL_SEM_OPERACAO');
 await c.db.prepare("UPDATE ace_atribuicoes SET perfil_codigo='ADMINISTRADOR' WHERE modulo_codigo='exc'").run();
 const op=(codigo,dd)=>c.servico.alterar(codigo,{identidade:c.quem.equipe,execucao_id:novo(),dados:dd});
 const r=await Promise.all([op('EXC.ITEM.DECIDIR',{id:d.id,versao:f.versao,ordem:1,decisao:'EXCLUIDA'}),op('EXC.ITEM.DECIDIR',{id:d.id,versao:f.versao,ordem:2,decisao:'EXCLUIDA'})]);
 assert.deepEqual(r.map(x=>x.resposta).sort(),['CONFLITO','SUCESSO']);
 assert.equal((await um(c.db,"SELECT count(*) n FROM sol_eventos WHERE solicitacao_id=?1 AND estado_novo_codigo='CONCLUIDO' AND estado_anterior_codigo='PENDENTE'",d.id)).n,0);
});
