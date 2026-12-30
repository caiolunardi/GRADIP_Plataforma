// Abertura de Habilitações (B2): formulário e gerenciador pelo Worker,
// com o D1 local e dados fictícios.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cenarioP3, ENV_P3, entrar, pedir, ORIGEM_ALUNO } from './apoio/p3.mjs';
import { uuid, P, S, AGORA, sql, um } from './apoio/cenario.mjs';
import { DECLARACAO } from '../../worker/banco/modulos/hab.mjs';

const env={...ENV_P3,MODULOS_HABILITADOS:ENV_P3.MODULOS_HABILITADOS+',trt,hab'};
let serial=700000;
const novo=()=>uuid(++serial);
const dados=(extra={})=>({id:novo(),chave_envio:novo(),nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',ingresso_ano:2024,realizou_trancamento:false,programas:['LICENCIATURA'],observacoes:'OBSERVACAO_RESTRITA_FICTICIA',declarou:true,ciente_pendente:false,declaracao_versao:DECLARACAO,divergencia:false,...extra});
async function criar(t){const c=await cenarioP3({env});t.after(()=>c.fechar());
 const login=await entrar(c,{sub:'sub-ficticio-hab',email:'um@exemplo.invalid'},{origem:ORIGEM_ALUNO});assert.equal(login.status,200);c.cookie=login.enviar;
 c.chamar=(codigo,d={},exec=novo(),cookie=c.cookie,origem=ORIGEM_ALUNO)=>pedir(c.api,'POST','/api/operacoes/'+codigo,{corpo:{execucao_id:exec,dados:d},cookie,origem});
 c.equipe=async(perfil='ADMINISTRADOR')=>{await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id=?1").bind(S.EQUIPE).run();
  await c.db.prepare("INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'hab',?3,'2027-01-01T00:00:00.000Z','2027-01-01T00:00:00.000Z',?4)").bind(novo(),P.EQUIPE,perfil,P.GESTOR).run();
  return (codigo,dd)=>c.servico.alterar(codigo,{identidade:c.quem.equipe,execucao_id:novo(),dados:dd});};
 return c;}
const quantidade=async c=>(await um(c.db,"SELECT count(*) AS n FROM sol_solicitacoes WHERE tipo_codigo='HAB'")).n;

test('HAB: migration cria o serviço contínuo, os dois programas em ordem e os estados com Indeferido',async t=>{
 const c=await criar(t);
 assert.deepEqual((await sql(c.db,'SELECT codigo,nome FROM hab_programas ORDER BY ordem')).map(x=>x.codigo),['BACHARELADO','LICENCIATURA']);
 assert.deepEqual((await sql(c.db,"SELECT codigo FROM sol_estados WHERE tipo_codigo='HAB' ORDER BY ordem")).map(x=>x.codigo),['PENDENTE','CONCLUIDO','INDEFERIDO']);
 assert.deepEqual(await um(c.db,"SELECT regime,ativo FROM ins_servicos WHERE modulo_codigo='hab'"),{regime:'CONTINUO',ativo:1});
 // Critério único de pendência: só PENDENTE pede ação da equipe (HAB-R11).
 assert.deepEqual((await sql(c.db,"SELECT codigo FROM sol_estados WHERE tipo_codigo='HAB' AND requer_acao_equipe=1")).map(x=>x.codigo),['PENDENTE']);
 const gerenciado=(await sql(c.db,"SELECT operacao_codigo FROM ace_perfil_operacoes WHERE modulo_codigo='hab' AND perfil_codigo='PORTAL_GERENCIADO' ORDER BY 1")).map(x=>x.operacao_codigo);
 assert.ok(gerenciado.includes('HAB.PEDIDO.CONCLUIR')&&gerenciado.includes('HAB.NOTA.ACRESCENTAR')&&!gerenciado.includes('HAB.PEDIDO.ENVIAR'));
 assert.deepEqual((await sql(c.db,"SELECT operacao_codigo FROM ace_perfil_operacoes WHERE modulo_codigo='hab' AND perfil_codigo='LEITOR' ORDER BY 1")).map(x=>x.operacao_codigo),['HAB.PEDIDOS.LISTAR','HAB.PEDIDO.ABRIR','HAB.RELATORIO.GERAR'].sort());
});

test('HAB: envio atômico com programas, observação restrita, recibo e consulta própria',async t=>{
 const c=await criar(t),d=dados({programas:['LICENCIATURA','BACHARELADO']});
 const boot=await c.chamar('HAB.FORMULARIO.CONSULTAR');assert.equal(boot.status,200,JSON.stringify(boot.corpo));
 assert.equal(boot.corpo.resultado.aberto,1);assert.deepEqual(boot.corpo.resultado.programas.map(p=>p.codigo),['BACHARELADO','LICENCIATURA']);assert.deepEqual(boot.corpo.resultado.pendentes,[]);
 const r=await c.chamar('HAB.PEDIDO.ENVIAR',d);assert.equal(r.status,200,JSON.stringify(r.corpo));assert.equal(r.corpo.resultado.id,d.id);
 const pedido=await um(c.db,'SELECT * FROM sol_solicitacoes WHERE id=?1',d.id);assert.equal(pedido.estado_codigo,'PENDENTE');assert.equal(pedido.declaracao_versao,DECLARACAO);
 assert.deepEqual(await um(c.db,'SELECT ingresso_ano_informado,realizou_trancamento_total,declarou_ciencia,origem_planilha,ensaio FROM hab_pedidos WHERE solicitacao_id=?1',d.id),{ingresso_ano_informado:2024,realizou_trancamento_total:0,declarou_ciencia:1,origem_planilha:null,ensaio:0});
 assert.deepEqual((await sql(c.db,'SELECT programa_codigo FROM hab_pedido_programas WHERE solicitacao_id=?1 ORDER BY 1',d.id)).map(x=>x.programa_codigo),['BACHARELADO','LICENCIATURA']);
 assert.equal((await um(c.db,"SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=?1 AND campo='OBSERVACOES'",d.id)).texto,d.observacoes);
 const msgs=await sql(c.db,'SELECT assunto,corpo_texto FROM int_mensagens');assert.equal(msgs.length,1);assert.match(msgs[0].corpo_texto,/Abertura de habilitação/);assert.ok(!JSON.stringify(msgs).includes(d.observacoes));
 assert.ok(!JSON.stringify(await sql(c.db,'SELECT * FROM aud_eventos')).includes(d.observacoes));
 const depois=await c.chamar('HAB.FORMULARIO.CONSULTAR');assert.equal(depois.corpo.resultado.pedidos.length,1);assert.deepEqual(depois.corpo.resultado.pendentes.sort(),['BACHARELADO','LICENCIATURA']);
 assert.ok(!JSON.stringify(depois.corpo).includes(d.observacoes));
 assert.equal((await sql(c.db,'PRAGMA foreign_key_check')).length,0);
});

test('HAB: pendente do mesmo programa exige ciência no batch; de outro programa, não (HAB-R03)',async t=>{
 const c=await criar(t);assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',dados({programas:['LICENCIATURA']}))).status,200);
 const outro=await c.chamar('HAB.PEDIDO.ENVIAR',dados({programas:['BACHARELADO']}));assert.equal(outro.status,200,JSON.stringify(outro.corpo));
 const repetido=await c.chamar('HAB.PEDIDO.ENVIAR',dados({programas:['LICENCIATURA','BACHARELADO']}));assert.equal(repetido.status,409);assert.equal(repetido.corpo.motivo,'PEDIDO_PENDENTE');
 const ciente=await c.chamar('HAB.PEDIDO.ENVIAR',dados({programas:['LICENCIATURA'],ciente_pendente:true}));assert.equal(ciente.status,200);
 assert.equal(await quantidade(c),3);assert.equal((await um(c.db,'SELECT count(*) n FROM hab_pedidos WHERE ciente_pedido_pendente=1')).n,1);
 // Concorrência: dois envios do mesmo programa ao mesmo tempo, um só passa.
 const c2=await criar(t);const r=await Promise.all([c2.chamar('HAB.PEDIDO.ENVIAR',dados()),c2.chamar('HAB.PEDIDO.ENVIAR',dados())]);
 assert.deepEqual(r.map(x=>x.status).sort(),[200,409]);assert.equal(await quantidade(c2),1);
});

test('HAB: declaração, versão, ano, programas, campos injetados e limites conferidos no servidor',async t=>{
 const c=await criar(t);
 for(const extra of [{declarou:false},{declaracao_versao:'antiga'},{ingresso_ano:1999},{ingresso_ano:2028},{ingresso_ano:null},{programas:[]},{programas:['MESTRADO']},{programas:['BACHARELADO','BACHARELADO']},{realizou_trancamento:'Sim'},{nome_informado:''},{numero_usp_informado:'12x'},{observacoes:'x'.repeat(2001)},{email_envio:'outra@exemplo.invalid'},{solicitante_pessoa_id:P.OUTRA},{origem_planilha:'HISTORICO_2021_2022'}]){
  const r=await c.chamar('HAB.PEDIDO.ENVIAR',dados(extra));assert.ok([409,422].includes(r.status),JSON.stringify({extra,r}));
 }
 assert.equal(await quantidade(c),0);assert.equal((await um(c.db,'SELECT count(*) n FROM int_mensagens')).n,0);
 await c.db.prepare("UPDATE hab_programas SET ativo=0 WHERE codigo='BACHARELADO'").run();
 assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',dados({programas:['BACHARELADO']}))).corpo.motivo,'PROGRAMA_INDISPONIVEL');
 assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',dados({observacoes:'x'.repeat(2000)}))).status,200);
 await c.db.prepare("UPDATE ins_servicos SET ativo=0 WHERE modulo_codigo='hab'").run();
 assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',dados({ciente_pendente:true}))).corpo.motivo,'SERVICO_FECHADO');
});

test('HAB: pedidos não vazam entre contas e aluno não lê a fila',async t=>{
 const c=await criar(t);const d=dados();assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',d)).status,200);
 await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES('novo-hab@exemplo.invalid',?1,'OUTRO',0,'EQUIPE',?2)").bind(P.OUTRA,AGORA).run();
 const outro=await entrar(c,{sub:'sub-novo-hab',email:'novo-hab@exemplo.invalid'},{origem:ORIGEM_ALUNO});assert.equal(outro.status,200,JSON.stringify(outro.corpo));
 const boot=await c.chamar('HAB.FORMULARIO.CONSULTAR',{},novo(),outro.enviar);assert.equal(boot.corpo.resultado.pedidos.length,0);assert.deepEqual(boot.corpo.resultado.pendentes,[]);
 for(const codigo of ['HAB.PEDIDOS.LISTAR','HAB.PEDIDO.ABRIR','HAB.PEDIDO.CONCLUIR','HAB.NOTA.ACRESCENTAR']){const r=await c.chamar(codigo,codigo==='HAB.PEDIDOS.LISTAR'?{}:codigo==='HAB.NOTA.ACRESCENTAR'?{id:d.id,texto:'nota'}:codigo==='HAB.PEDIDO.ABRIR'?{id:d.id}:{id:d.id,versao:1});assert.equal(r.status,403,codigo);}
 const nenhuma=await pedir(c.api,'POST','/api/operacoes/HAB.FORMULARIO.CONSULTAR',{corpo:{execucao_id:novo(),dados:{}},origem:ORIGEM_ALUNO});assert.equal(nenhuma.status,401);
});

test('HAB: data de conclusão é a do registro; reabrir apaga e a nova vale; histórico guarda todas (HAB-R05)',async t=>{
 const c=await criar(t);const d=dados();assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',d)).status,200);
 const operar=await c.equipe();
 const ficha=await operar('HAB.PEDIDO.ABRIR',{id:d.id});assert.equal(ficha.resposta,'SUCESSO');assert.equal(ficha.resultado.observacoes,d.observacoes);assert.deepEqual(ficha.resultado.programas.map(p=>p.codigo),['LICENCIATURA']);assert.equal(ficha.resultado.realizou_trancamento,0);
 const fim=await operar('HAB.PEDIDO.CONCLUIR',{id:d.id,versao:1});assert.equal(fim.resposta,'SUCESSO');
 const primeira=(await um(c.db,'SELECT encerrado_em FROM sol_solicitacoes WHERE id=?1',d.id)).encerrado_em;assert.ok(primeira);
 assert.equal((await operar('HAB.PEDIDO.ABRIR',{id:d.id})).resultado.concluido_em,primeira);
 assert.equal((await operar('HAB.PEDIDO.REABRIR',{id:d.id,versao:1})).motivo,'VERSAO_SUPERADA');
 assert.equal((await operar('HAB.PEDIDO.REABRIR',{id:d.id,versao:2})).resposta,'SUCESSO');
 assert.equal((await um(c.db,'SELECT encerrado_em FROM sol_solicitacoes WHERE id=?1',d.id)).encerrado_em,null);
 assert.equal((await operar('HAB.PEDIDO.CONCLUIR',{id:d.id,versao:3})).resposta,'SUCESSO');
 const ab=await operar('HAB.PEDIDO.ABRIR',{id:d.id});
 assert.equal(ab.resultado.concluido_em,(await um(c.db,'SELECT encerrado_em FROM sol_solicitacoes WHERE id=?1',d.id)).encerrado_em);
 assert.deepEqual(ab.resultado.eventos.map(e=>e.rotulo),['Pedido recebido','Conclusão registrada','Pedido reaberto','Conclusão registrada']);
 assert.ok(ab.resultado.eventos.slice(1).every(e=>e.responsavel));
});

test('HAB: nota interna só acrescenta, com autor, sem mudar versão nem aparecer ao aluno',async t=>{
 const c=await criar(t);const d=dados();assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',d)).status,200);
 const operar=await c.equipe();
 assert.equal((await operar('HAB.NOTA.ACRESCENTAR',{id:d.id,texto:'  NOTA_INTERNA_FICTICIA  '})).resposta,'SUCESSO');
 assert.equal((await operar('HAB.NOTA.ACRESCENTAR',{id:d.id,texto:'x'.repeat(2001)})).motivo,'TEXTO_LONGO_DEMAIS');
 assert.equal((await operar('HAB.NOTA.ACRESCENTAR',{id:d.id,texto:'   '})).motivo,'CAMPO_INVALIDO');
 const ficha=(await operar('HAB.PEDIDO.ABRIR',{id:d.id})).resultado;assert.equal(ficha.versao,1);assert.equal(ficha.notas.length,1);assert.equal(ficha.notas[0].texto,'NOTA_INTERNA_FICTICIA');assert.ok(ficha.notas[0].autor);
 const aluno=await c.chamar('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,pedido_id:d.id});assert.equal(aluno.status,200,JSON.stringify(aluno.corpo));
 assert.ok(!JSON.stringify(aluno.corpo).includes('NOTA_INTERNA_FICTICIA'));assert.ok(!JSON.stringify(aluno.corpo).includes(d.observacoes));
 const leitor=await criar(t);const dl=dados();assert.equal((await leitor.chamar('HAB.PEDIDO.ENVIAR',dl)).status,200);const ler=await leitor.equipe('LEITOR');
 assert.equal((await ler('HAB.PEDIDO.ABRIR',{id:dl.id})).resposta,'SUCESSO');assert.notEqual((await ler('HAB.NOTA.ACRESCENTAR',{id:dl.id,texto:'nota'})).resposta,'SUCESSO');assert.notEqual((await ler('HAB.PEDIDO.CONCLUIR',{id:dl.id,versao:1})).resposta,'SUCESSO');
});

test('HAB: aviso separado do concluir, com os programas no texto; indeferir manda o motivo',async t=>{
 const c=await criar(t);const d=dados({programas:['BACHARELADO','LICENCIATURA']});assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',d)).status,200);
 const operar=await c.equipe();
 assert.equal((await operar('HAB.ALUNO.AVISAR',{id:d.id,versao:1,modelo:'ATENDIDO'})).motivo,'PEDIDO_NAO_CONCLUIDO');
 assert.equal((await operar('HAB.PEDIDO.CONCLUIR',{id:d.id,versao:1})).resposta,'SUCESSO');
 const encerrado=(await um(c.db,'SELECT encerrado_em FROM sol_solicitacoes WHERE id=?1',d.id)).encerrado_em;
 const aviso=await operar('HAB.ALUNO.AVISAR',{id:d.id,versao:2,modelo:'ATENDIDO'});assert.equal(aviso.resposta,'SUCESSO',JSON.stringify(aviso));
 const m=await um(c.db,"SELECT m.assunto,m.corpo_texto FROM int_mensagens AS m JOIN sol_notificacoes AS n ON n.mensagem_id=m.id WHERE n.finalidade='AVISO_CONCLUSAO'");
 assert.equal(m.assunto,'Abertura de Habilitação');assert.match(m.corpo_texto,/as habilitações de Bacharelado em Psicologia e Licenciatura em Psicologia foram abertas conforme solicitado/);assert.match(m.corpo_texto,/Instituto de Psicologia da USP/);
 // O aviso não muda a data de conclusão (HAB-R05).
 assert.equal((await um(c.db,'SELECT encerrado_em FROM sol_solicitacoes WHERE id=?1',d.id)).encerrado_em,encerrado);
 assert.equal((await operar('HAB.ALUNO.AVISAR',{id:d.id,versao:2,modelo:'ATENDIDO'})).motivo,'AVISO_RECENTE');
 const d2=dados({programas:['LICENCIATURA'],ciente_pendente:true});assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',d2)).status,200);
 assert.equal((await operar('HAB.PEDIDO.INDEFERIR',{id:d2.id,versao:1,motivo:'curto'})).motivo,'CAMPO_INVALIDO');
 assert.equal((await operar('HAB.PEDIDO.INDEFERIR',{id:d2.id,versao:1,motivo:'MOTIVO_FICTICIO_DO_INDEFERIMENTO'})).resposta,'SUCESSO');
 const ind=await um(c.db,"SELECT m.corpo_texto FROM int_mensagens AS m JOIN sol_notificacoes AS n ON n.mensagem_id=m.id WHERE n.finalidade='AVISO_REJEICAO'");
 assert.match(ind.corpo_texto,/abertura de habilitação \(Licenciatura em Psicologia\).*indeferido/s);assert.match(ind.corpo_texto,/Motivo: MOTIVO_FICTICIO_DO_INDEFERIMENTO/);
 const meus=(await c.chamar('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,pedido_id:d2.id})).corpo.resultado;
 assert.equal(meus.detalhe.motivo_indeferimento,'MOTIVO_FICTICIO_DO_INDEFERIMENTO');assert.equal(meus.detalhe.tipo,'Abertura de habilitação');assert.equal(meus.detalhe.programas,'Licenciatura em Psicologia');
 assert.equal(meus.total,2);assert.equal(meus.resumo.indeferidos,1);
});

test('HAB: fechamento numa operação com aviso opcional (revisão de UX de 16/12/2026)',async t=>{
 const c=await criar(t);const operar=await c.equipe();
 const avisos=async(id,f)=>(await um(c.db,'SELECT count(*) AS n FROM sol_notificacoes WHERE solicitacao_id=?1 AND finalidade=?2',id,f)).n;
 // Deferir com aviso: conclusão e e-mail no mesmo batch.
 const d=dados({programas:['BACHARELADO']});assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',d)).status,200);
 assert.equal((await operar('HAB.PEDIDO.CONCLUIR',{id:d.id,versao:1,avisar:'sim'})).motivo,'CAMPO_INVALIDO');
 assert.equal((await operar('HAB.PEDIDO.CONCLUIR',{id:d.id,versao:1,avisar:true})).resposta,'SUCESSO');
 const s=await um(c.db,'SELECT estado_codigo,encerrado_em FROM sol_solicitacoes WHERE id=?1',d.id);assert.equal(s.estado_codigo,'CONCLUIDO');assert.ok(s.encerrado_em);
 assert.equal(await avisos(d.id,'AVISO_CONCLUSAO'),1);
 const m=await um(c.db,"SELECT m.corpo_texto FROM int_mensagens AS m JOIN sol_notificacoes AS n ON n.mensagem_id=m.id WHERE n.solicitacao_id=?1 AND n.finalidade='AVISO_CONCLUSAO'",d.id);
 assert.match(m.corpo_texto,/a habilitação de Bacharelado em Psicologia foi aberta conforme solicitado/);
 // Deferir sem aviso: só conclui.
 const d2=dados({programas:['LICENCIATURA']});assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',d2)).status,200);
 assert.equal((await operar('HAB.PEDIDO.CONCLUIR',{id:d2.id,versao:1,avisar:false})).resposta,'SUCESSO');assert.equal(await avisos(d2.id,'AVISO_CONCLUSAO'),0);
 // Indeferir sem aviso: sem e-mail, mas o motivo fica para o aluno em Meus pedidos.
 const d3=dados({programas:['BACHARELADO'],ciente_pendente:true});assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',d3)).status,200);
 assert.equal((await operar('HAB.PEDIDO.INDEFERIR',{id:d3.id,versao:1,motivo:'MOTIVO_FICTICIO_SEM_EMAIL',avisar:1})).motivo,'CAMPO_INVALIDO');
 assert.equal((await operar('HAB.PEDIDO.INDEFERIR',{id:d3.id,versao:1,motivo:'MOTIVO_FICTICIO_SEM_EMAIL',avisar:false})).resposta,'SUCESSO');
 assert.equal(await avisos(d3.id,'AVISO_REJEICAO'),0);
 const meus=(await c.chamar('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,pedido_id:d3.id})).corpo.resultado;
 assert.equal(meus.detalhe.motivo_indeferimento,'MOTIVO_FICTICIO_SEM_EMAIL');
 // Indeferir com aviso explícito: igual ao padrão.
 const d4=dados({programas:['LICENCIATURA'],ciente_pendente:true});assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',d4)).status,200);
 assert.equal((await operar('HAB.PEDIDO.INDEFERIR',{id:d4.id,versao:1,motivo:'MOTIVO_FICTICIO_COM_EMAIL',avisar:true})).resposta,'SUCESSO');
 assert.equal(await avisos(d4.id,'AVISO_REJEICAO'),1);
});

test('HAB: pedido da planilha 2021–2022 é só leitura (HAB-R08)',async t=>{
 const c=await criar(t);const id=novo();
 await c.db.batch([
  c.db.prepare("INSERT INTO sol_solicitacoes (id,tipo_codigo,chave_envio,origem,email_envio,solicitante_pessoa_id,identificacao_estado,recebido_em,estado_codigo,estado_alterado_em,encerrado_em,versao) VALUES (?1,'HAB','mig-hab-ficticia','MIGRACAO','um@exemplo.invalid',?2,'CONFIRMADA','2022-03-01T12:00:00.000Z','CONCLUIDO','2022-03-10T12:00:00.000Z','2022-03-10T12:00:00.000Z',2)").bind(id,P.ALUNO),
  c.db.prepare("INSERT INTO hab_pedidos (solicitacao_id,tipo_codigo,origem_planilha) VALUES (?1,'HAB','HISTORICO_2021_2022')").bind(id),
  c.db.prepare("INSERT INTO hab_pedido_programas VALUES (?1,'BACHARELADO')").bind(id),
 ]);
 const operar=await c.equipe();
 assert.equal((await operar('HAB.PEDIDO.ABRIR',{id})).resultado.somente_leitura,1);
 for(const [codigo,dd] of [['HAB.PEDIDO.REABRIR',{id,versao:2}],['HAB.NOTA.ACRESCENTAR',{id,texto:'nota'}],['HAB.ALUNO.AVISAR',{id,versao:2,modelo:'ATENDIDO'}]])assert.equal((await operar(codigo,dd)).motivo,'PEDIDO_SOMENTE_LEITURA',codigo);
 // O pedido importado da mesma pessoa aparece no formulário dela, mas não bloqueia (está concluído).
 const boot=(await c.chamar('HAB.FORMULARIO.CONSULTAR')).corpo.resultado;assert.equal(boot.pedidos.length,1);assert.deepEqual(boot.pendentes,[]);
});

test('HAB: fila, resumo e relatórios contam só o estado PENDENTE e somam por programa',async t=>{
 const c=await criar(t);
 const a=dados({programas:['BACHARELADO','LICENCIATURA']}),b=dados({programas:['LICENCIATURA'],ciente_pendente:true,ingresso_ano:2022});
 assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',a)).status,200);assert.equal((await c.chamar('HAB.PEDIDO.ENVIAR',b)).status,200);
 const operar=await c.equipe();assert.equal((await operar('HAB.PEDIDO.CONCLUIR',{id:a.id,versao:1})).resposta,'SUCESSO');
 const fila=await operar('HAB.PEDIDOS.LISTAR',{estado:'PENDENTE'});assert.equal(fila.resultado.total,1);assert.equal(fila.resultado.pedidos[0].programas,'Licenciatura em Psicologia');
 assert.equal((await operar('HAB.PEDIDOS.LISTAR',{estado:'CONCLUIDO',programa:'BACHARELADO'})).resultado.total,1);
 assert.equal((await operar('HAB.PEDIDOS.LISTAR',{estado:'PENDENTE',programa:'BACHARELADO'})).resultado.total,0);
 assert.equal((await operar('HAB.PEDIDOS.LISTAR',{estado:'PENDENTE',termo:'um@exemplo'})).resultado.total,1);
 assert.equal((await operar('HAB.PEDIDOS.LISTAR',{programa:'MESTRADO'})).motivo,'CAMPO_INVALIDO');
 const resumo=(await operar('HAB.PEDIDOS.LISTAR',{resumo:true})).resultado;assert.equal(resumo.pendentes,1);assert.equal(resumo.concluidos,1);assert.equal(resumo.concluidos_sem_aviso,1);assert.equal(resumo.servico,'HAB');
 const rel=(await operar('HAB.RELATORIO.GERAR',{})).resultado.relatorio;assert.equal(rel.total,2);
 assert.deepEqual(rel.por_programa.map(x=>[x.codigo,x.total]),[['BACHARELADO',1],['LICENCIATURA',2]]);
 assert.ok(rel.por_programa.reduce((n,x)=>n+x.total,0)>rel.total);
 assert.deepEqual(rel.por_ingresso.map(x=>[x.chave,x.total]),[['2024',1],['2022',1]]);assert.equal(rel.origens.portal,2);assert.equal(rel.sem_programa,0);
 assert.ok(!JSON.stringify(rel).includes('Pessoa'));
});
