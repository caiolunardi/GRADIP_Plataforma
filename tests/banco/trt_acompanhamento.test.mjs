import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenarioP3,ENV_P3,entrar,pedir,ORIGEM_ALUNO} from './apoio/p3.mjs';
import {P,I,S,uuid,um,sql,AGORA} from './apoio/cenario.mjs';
import {DECLARACAO} from '../../worker/banco/modulos/trt.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
let n=790000;const novo=()=>uuid(++n);
const dados=()=>({id:novo(),chave_envio:novo(),nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',ingresso_ano:2026,email_contato:'contato@exemplo.invalid',justificativa:'JUSTIFICATIVA_RESTRITA_NAO_MOSTRAR',confirmou:true,ciente_pendente:true,declaracao_versao:DECLARACAO});
async function preparar(t,real=false){const c=await cenarioP3({env:{...ENV_P3,MODULOS_HABILITADOS:ENV_P3.MODULOS_HABILITADOS+',trt',...(real?{PORTAL_REAL:'1'}:{})}});t.after(()=>c.fechar());
 await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES('contato@exemplo.invalid',?1,'OUTRO',0,'EQUIPE',?2)").bind(P.ALUNO,AGORA).run();
 await c.db.prepare("INSERT INTO ins_servicos(codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES('TRT_ENSAIO','Ensaio de acompanhamento','CONTINUO','trt',1,?1)").bind(AGORA).run();
 c.cookie=(await entrar(c,{sub:'sub-ficticio-1',email:'um@exemplo.invalid'},{origem:ORIGEM_ALUNO})).enviar;
 c.chamar=(codigo,d={},cookie=c.cookie)=>pedir(c.api,'POST','/api/operacoes/'+codigo,{corpo:{execucao_id:novo(),dados:d},cookie,origem:ORIGEM_ALUNO});
 c.proprios=(d={},cookie=c.cookie)=>c.chamar('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,...d},cookie);
 await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id IN (?1,?2)").bind(S.EQUIPE,S.LEITOR).run();
 c.atribuicao=novo();await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'trt','ADMINISTRADOR',?3,?3,?4)").bind(c.atribuicao,P.EQUIPE,'2027-01-01T00:00:00.000Z',P.GESTOR).run();
 c.equipe=(codigo,d={})=>c.servico.alterar(codigo,{identidade:c.quem.equipe,execucao_id:novo(),dados:d});return c;
}
const sucesso=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};

test('Acompanhamento: paginação própria, comprovante persistido, conclusão/reabertura e histórico público',async t=>{
 const c=await preparar(t),ids=[];for(let j=0;j<21;j++){const d=dados();const r=await c.chamar('TRT.PEDIDO.ENVIAR',d);assert.equal(r.status,200,JSON.stringify(r.corpo));ids.push(d.id);}
 const mensagens=(await um(c.db,'SELECT count(*) n FROM int_mensagens')).n;
 const a=await c.proprios(),b=await c.proprios({pagina:1});assert.equal(a.status,200);assert.equal(a.corpo.resultado.total,21);assert.equal(a.corpo.resultado.pedidos.length,20);assert.equal(b.corpo.resultado.pedidos.length,1);assert.equal(new Set([...a.corpo.resultado.pedidos,...b.corpo.resultado.pedidos].map(p=>p.id)).size,21);
 sucesso(await c.equipe('TRT.PEDIDO.CONCLUIR',{id:ids[0],versao:1}));sucesso(await c.equipe('TRT.PEDIDO.REABRIR',{id:ids[0],versao:2}));
 await c.db.prepare("INSERT INTO sol_eventos(solicitacao_id,tipo_codigo,tipo_evento_codigo,ocorrido_em,versao_solicitacao,visivel_titular,detalhe) VALUES(?1,'TRT','RECIBO_ENVIADO',?2,3,0,'DETALHE_INTERNO_NAO_MOSTRAR')").bind(ids[0],AGORA).run();
 await c.db.prepare("INSERT INTO sol_eventos(solicitacao_id,tipo_codigo,tipo_evento_codigo,ocorrido_em,versao_solicitacao,visivel_titular,detalhe) VALUES(?1,'TRT','NOTA_ACRESCENTADA',?2,3,1,'NOTA_FORA_DO_ESCOPO_NAO_MOSTRAR')").bind(ids[0],AGORA).run();
 const f=(await c.proprios({pedido_id:ids[0]})).corpo.resultado.detalhe;assert.equal(f.id,ids[0]);assert.equal(f.protocolo,null);assert.equal(f.situacao,'Pendente');assert.deepEqual(f.eventos.map(e=>e.rotulo),['Pedido recebido','Atendimento concluído','Pedido reaberto']);
 const gravado=await um(c.db,'SELECT recebido_em FROM sol_solicitacoes WHERE id=?1',ids[0]);assert.equal(f.recebido_em,gravado.recebido_em);
 const texto=JSON.stringify(f);for(const segredo of ['JUSTIFICATIVA_RESTRITA','DETALHE_INTERNO','NOTA_FORA_DO_ESCOPO','email_envio','identificacao_motivo','ator_pessoa_id','execucao_id','responsavel'])assert.ok(!texto.includes(segredo),segredo);
 sucesso(await c.equipe('TRT.PEDIDO.CONCLUIR',{id:ids[1],versao:1}));const concluidos=(await c.proprios({estado:'CONCLUIDO'})).corpo.resultado;assert.equal(concluidos.total,1);assert.equal(concluidos.pedidos[0].id,ids[1]);assert.equal(concluidos.resumo.concluidos,1);assert.equal(concluidos.resumo.pendentes,20);
 // As duas abas da página Pedidos (24/12/2026).
 const abertos=(await c.proprios({estado:'ABERTA'})).corpo.resultado,encerrados=(await c.proprios({estado:'ENCERRADA'})).corpo.resultado;assert.equal(abertos.total,20);assert.equal(encerrados.total,1);assert.equal(encerrados.pedidos[0].id,ids[1]);assert.deepEqual([abertos.resumo.abertos,abertos.resumo.encerrados],[20,1]);
 assert.equal((await um(c.db,'SELECT count(*) n FROM int_mensagens')).n,mensagens);assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('Acompanhamento: outra conta, portal errado, parâmetros injetados e revogação não expõem pedidos',async t=>{
 const c=await preparar(t),d=dados();assert.equal((await c.chamar('TRT.PEDIDO.ENVIAR',d)).status,200);
 await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES('outro-acompanhamento@exemplo.invalid',?1,'OUTRO',0,'EQUIPE',?2)").bind(P.OUTRA,AGORA).run();
 const outro=await entrar(c,{sub:'outro-acompanhamento',email:'outro-acompanhamento@exemplo.invalid'},{origem:ORIGEM_ALUNO});assert.equal(outro.status,200,JSON.stringify(outro.corpo));
 assert.equal((await c.proprios({},outro.enviar)).corpo.resultado.total,0);
 const indisponivel=await c.proprios({pedido_id:d.id},outro.enviar),inexistente=await c.proprios({pedido_id:novo()},outro.enviar);assert.equal(indisponivel.status,403);assert.equal(indisponivel.corpo.motivo,inexistente.corpo.motivo);assert.ok(!indisponivel.corpo.resultado);
 for(const extra of [{identidade_id:I.ALUNO},{pessoa_id:P.ALUNO},{acompanhamento:'true'},{acompanhamento:false,pedido_id:d.id},{pedido_id:'invalido'},{estado:"' OR 1=1"},{pagina:-1}])assert.equal((await c.proprios(extra)).status,422);
 const semSessao=await pedir(c.api,'POST','/api/operacoes/TRT.FORMULARIO.CONSULTAR',{corpo:{execucao_id:novo(),dados:{acompanhamento:true}},origem:ORIGEM_ALUNO});assert.equal(semSessao.status,401);
 await c.db.prepare("UPDATE ace_sessoes SET portal='ALUNO' WHERE id=?1").bind(S.ALUNO).run();
 const plano=await c.servico.preparar('TRT.FORMULARIO.CONSULTAR',{identidade:c.quem.aluno,execucao_id:novo(),dados:{acompanhamento:true,pedido_id:d.id}});assert.ok(plano.plano);
 await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=?1,motivo_encerramento='SAIDA' WHERE id=?2").bind(AGORA,S.ALUNO).run();const revogado=await c.servico.executar(plano.plano);assert.equal(revogado.resposta,'NEGADO');assert.equal(revogado.resultado,undefined);
 const equipe=await c.servico.alterar('TRT.FORMULARIO.CONSULTAR',{identidade:c.quem.equipe,execucao_id:novo(),dados:{acompanhamento:true}});assert.equal(equipe.resposta,'NEGADO');
});

test('Acompanhamento: aluno da base real pode consultar vazio e continua impedido de abrir/enviar o ensaio',async t=>{
 const c=await preparar(t,true),r=await c.proprios();assert.equal(r.status,200);assert.equal(r.corpo.resultado.total,0);assert.equal(r.corpo.resultado.pode_solicitar,0);
 assert.equal((await c.chamar('TRT.FORMULARIO.CONSULTAR')).corpo.motivo,'CONTA_NAO_ADMITIDA');const envio=await c.chamar('TRT.PEDIDO.ENVIAR',dados());assert.notEqual(envio.status,200);assert.ok(!envio.corpo.resultado);assert.equal((await um(c.db,"SELECT count(*) n FROM sol_solicitacoes WHERE tipo_codigo='TRT'")).n,0);
});

test('Resumo da equipe: contagens reais sem fichas; matriz e revogação são reconferidas no batch',async t=>{
 const c=await preparar(t),d=dados();assert.equal((await c.chamar('TRT.PEDIDO.ENVIAR',d)).status,200);
 const r=sucesso(await c.equipe('TRT.PEDIDOS.LISTAR',{resumo:true}));assert.equal(r.pendentes,1);assert.equal(r.concluidos,0);assert.equal(r.total,1);assert.ok(!JSON.stringify(r).includes('Pessoa'));assert.ok(!('pedidos' in r));
 sucesso(await c.equipe('TRT.PEDIDO.CONCLUIR',{id:d.id,versao:1}));assert.equal(sucesso(await c.equipe('TRT.PEDIDOS.LISTAR',{resumo:true})).concluidos,1);
 const servico=criarServico({env:{...c.env,PORTAL_REAL:'1'},db:c.db,agora:()=>AGORA});const ler=()=>servico.alterar('TRT.PEDIDOS.LISTAR',{identidade:c.quem.equipe,execucao_id:novo(),dados:{resumo:true}});
 assert.equal((await ler()).motivo,'ACESSO_NAO_LIBERADO');
 await c.db.prepare("INSERT INTO ace_portal_acessos(id,pessoa_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES(?1,?2,'{\"gerenciador-trancamento\":1}',?3,?4)").bind(novo(),P.EQUIPE,AGORA,P.GESTOR).run();assert.equal(sucesso(await ler()).concluidos,1);
 const plano=await servico.preparar('TRT.PEDIDOS.LISTAR',{identidade:c.quem.equipe,execucao_id:novo(),dados:{resumo:true}});assert.ok(plano.plano);
 await c.db.prepare("UPDATE ace_portal_acessos SET regras_json='{\"gerenciador-trancamento\":0}' WHERE pessoa_id=?1").bind(P.EQUIPE).run();const negado=await servico.executar(plano.plano);assert.equal(negado.resposta,'NEGADO');assert.equal(negado.resultado,undefined);
 assert.equal((await c.chamar('TRT.PEDIDOS.LISTAR',{resumo:true})).status,403);assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('Fila TRT: busca no banco combina nome sem acento, USP, referência e dias completos de Brasília',async t=>{
 const c=await preparar(t),ids=[];
 for(let j=0;j<4;j++){const d=dados();assert.equal((await c.chamar('TRT.PEDIDO.ENVIAR',d)).status,200);ids.push(d.id);}
 await c.db.prepare("UPDATE pes_pessoas SET nome='Ágata Dávila',nome_normalizado='agata davila',numero_usp='00550066' WHERE id=?1").bind(P.ALUNO).run();
 const datas=['2027-02-28T02:59:59.999Z','2027-02-28T03:00:00.000Z','2027-03-01T02:59:59.999Z','2027-03-01T03:00:00.000Z'];
 for(let j=0;j<4;j++)await c.db.prepare('UPDATE sol_solicitacoes SET recebido_em=?1 WHERE id=?2').bind(datas[j],ids[j]).run();
 await c.db.prepare("UPDATE sol_solicitacoes SET solicitante_pessoa_id=NULL,identificacao_estado='PENDENTE',identificacao_motivo_codigo='DIVERGENCIA_APONTADA',nome_informado=?1 WHERE id=?2").bind('ÓSCAR 100%_\\',ids[1]).run();
 await c.db.prepare("UPDATE sol_solicitacoes SET protocolo='TRT-20271-00001' WHERE id=?1").bind(ids[2]).run();
 const fila=async d=>sucesso(await c.equipe('TRT.PEDIDOS.LISTAR',d));
 assert.equal((await fila({termo:'agata'})).total,3);assert.equal((await fila({termo:'DÁVILA'})).total,3);
 assert.equal((await fila({termo:'OSCAR'})).pedidos[0].id,ids[1]);
 for(const termo of ['%','_','\\']){const r=await fila({termo});assert.equal(r.total,1,termo);assert.equal(r.pedidos[0].id,ids[1]);}
 assert.equal((await fila({termo:'00550066'})).total,3);assert.equal((await fila({termo:ids[2].slice(-12)})).pedidos[0].id,ids[2]);
 assert.equal((await fila({termo:'20271-00001'})).pedidos[0].protocolo,'TRT-20271-00001');
 const periodo={recebido_de:'2027-02-28',recebido_ate:'2027-02-28'};
 assert.deepEqual((await fila(periodo)).pedidos.map(p=>p.id),ids.slice(1,3));
 assert.equal((await fila({...periodo,termo:'agata'})).total,1);
 assert.equal((await fila({recebido_de:'2027-03-01'})).total,1);assert.equal((await fila({recebido_ate:'2027-02-27'})).total,1);
 assert.equal((await fila({termo:"' OR 1=1 --"})).total,0);
 assert.equal((await fila({resumo:true,...periodo,termo:'nao encontrado'})).total,4);
 const trilha=JSON.stringify(await sql(c.db,"SELECT detalhe_json FROM aud_eventos WHERE operacao_codigo='TRT.PEDIDOS.LISTAR'"));
 for(const termo of ['OSCAR','DÁVILA','00550066','JUSTIFICATIVA_RESTRITA'])assert.ok(!trilha.includes(termo));
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('Fila TRT: datas inválidas e parâmetros estranhos são recusados sem ampliar a consulta',async t=>{
 const c=await preparar(t);
 for(const d of [{recebido_de:'2027-02-29'},{recebido_ate:'2027-04-31'},{recebido_de:'2027-03-02',recebido_ate:'2027-03-01'},{recebido_de:7},{recebido_ate:null},{recebido_de:'01/03/2027'},{recebido_de:"2027-03-01' OR 1=1"}]){
  const r=await c.equipe('TRT.PEDIDOS.LISTAR',d);assert.equal(r.resposta,'RECUSADO',JSON.stringify(d));assert.equal(r.motivo,'PERIODO_INVALIDO');assert.equal(r.resultado,undefined);
 }
 for(const d of [{termo:'x'.repeat(101)},{termo:3},{termo:'nome\n'},{estado:'TODOS'},{pagina:0.5},{pagina:null},{pessoa_id:P.ALUNO}])assert.equal((await c.equipe('TRT.PEDIDOS.LISTAR',d)).motivo,'CAMPO_INVALIDO');
 assert.equal(sucesso(await c.equipe('TRT.PEDIDOS.LISTAR',{recebido_de:'2028-02-29'})).total,0);
 assert.equal((await c.chamar('TRT.PEDIDOS.LISTAR',{termo:'Pessoa'})).status,403);
});

test('Fila TRT: paginação e total usam o mesmo filtro em mais de cinquenta registros',async t=>{
 const c=await preparar(t),d=dados();assert.equal((await c.chamar('TRT.PEDIDO.ENVIAR',d)).status,200);
 const colunas=(await sql(c.db,'PRAGMA table_info(sol_solicitacoes)')).map(x=>x.name);
 for(let j=0;j<52;j++){
  const id=novo(),chave=novo();
  await c.db.prepare(`INSERT INTO sol_solicitacoes(${colunas.join(',')}) SELECT ${colunas.map(x=>x==='id'?'?1':x==='chave_envio'?'?2':x).join(',')} FROM sol_solicitacoes WHERE id=?3`).bind(id,chave,d.id).run();
  await c.db.prepare("INSERT INTO trt_pedidos(solicitacao_id,tipo_codigo,ingresso_ano_informado,email_contato,confirmou_trancamento,ciente_pedido_pendente,ensaio) VALUES(?1,'TRT',2026,'contato@exemplo.invalid',1,1,0)").bind(id).run();
 }
 const a=sucesso(await c.equipe('TRT.PEDIDOS.LISTAR',{termo:'Ficticia',pagina:0})),b=sucesso(await c.equipe('TRT.PEDIDOS.LISTAR',{termo:'Ficticia',pagina:1}));
 assert.equal(a.total,53);assert.equal(a.pedidos.length,50);assert.equal(b.total,53);assert.equal(b.pedidos.length,3);assert.equal(new Set([...a.pedidos,...b.pedidos].map(p=>p.id)).size,53);
 sucesso(await c.equipe('TRT.PEDIDO.CONCLUIR',{id:d.id,versao:1}));assert.equal(sucesso(await c.equipe('TRT.PEDIDOS.LISTAR',{termo:'Ficticia'})).total,52);assert.equal(sucesso(await c.equipe('TRT.PEDIDOS.LISTAR',{termo:'Ficticia',estado:'CONCLUIDO'})).total,1);
});

test('Histórico da equipe: responsáveis reais, versão, limite explícito e revalidação da sessão',async t=>{
 const c=await preparar(t),d=dados();assert.equal((await c.chamar('TRT.PEDIDO.ENVIAR',d)).status,200);
 sucesso(await c.equipe('TRT.PEDIDO.CONCLUIR',{id:d.id,versao:1}));sucesso(await c.equipe('TRT.PEDIDO.REABRIR',{id:d.id,versao:2}));
 await c.db.prepare("INSERT INTO sol_eventos(solicitacao_id,tipo_codigo,tipo_evento_codigo,ocorrido_em,versao_solicitacao,visivel_titular,detalhe) VALUES(?1,'TRT','NOTA_ACRESCENTADA',?2,3,0,'NOTA_INTERNA_FORA_DO_HISTORICO')").bind(d.id,AGORA).run();
 const f=sucesso(await c.equipe('TRT.PEDIDO.ABRIR',{id:d.id}));assert.equal(f.eventos_total,3);assert.equal(f.versao,3);
 assert.deepEqual(f.eventos.map(e=>e.rotulo),['Pedido recebido','Atendimento concluído','Pedido reaberto']);assert.deepEqual(f.eventos.map(e=>e.responsavel),['Pessoa Ficticia Um','Pessoa Ficticia Dois','Pessoa Ficticia Dois']);
 for(const e of f.eventos){assert.ok(Number.isFinite(Date.parse(e.ocorrido_em)));assert.deepEqual(Object.keys(e).sort(),['ocorrido_em','responsavel','rotulo']);}
 assert.ok(!JSON.stringify(f).includes('NOTA_INTERNA'));assert.ok(!JSON.stringify(f.eventos).includes(d.justificativa));
 for(let j=0;j<101;j++)await c.db.prepare("INSERT INTO sol_eventos(solicitacao_id,tipo_codigo,tipo_evento_codigo,ocorrido_em,estado_novo_codigo,versao_solicitacao,visivel_titular) VALUES(?1,'TRT','ESTADO_ALTERADO',?2,'PENDENTE',3,1)").bind(d.id,AGORA).run();
 const limitado=sucesso(await c.equipe('TRT.PEDIDO.ABRIR',{id:d.id}));assert.equal(limitado.eventos_total,104);assert.equal(limitado.eventos.length,100);assert.equal(limitado.eventos[99].responsavel,null);
 const plano=await c.servico.preparar('TRT.PEDIDO.ABRIR',{identidade:c.quem.equipe,execucao_id:novo(),dados:{id:d.id}}),fila=await c.servico.preparar('TRT.PEDIDOS.LISTAR',{identidade:c.quem.equipe,execucao_id:novo(),dados:{termo:'Pessoa'}});assert.ok(plano.plano);assert.ok(fila.plano);
 await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=?1,motivo_encerramento='SAIDA' WHERE id=?2").bind(AGORA,S.EQUIPE).run();for(const p of [plano,fila]){const negado=await c.servico.executar(p.plano);assert.equal(negado.resposta,'NEGADO');assert.equal(negado.resultado,undefined);}
});

test('Acompanhamento: as contas de login da mesma pessoa veem os mesmos pedidos (auditoria 30/11, Meus pedidos)',async t=>{
 const c=await preparar(t),d=dados();assert.equal((await c.chamar('TRT.PEDIDO.ENVIAR',d)).status,200);
 const dona=await um(c.db,"SELECT identidade_id,(SELECT pessoa_id FROM ace_identidades WHERE id=s.identidade_id) AS pessoa_id FROM sol_solicitacoes AS s WHERE id=?1",d.id);assert.ok(dona.pessoa_id);
 await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES('segunda-conta@exemplo.invalid',?1,'OUTRO',0,'EQUIPE',?2)").bind(P.OUTRA,AGORA).run();
 await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES('conta-de-outra@exemplo.invalid',?1,'OUTRO',0,'EQUIPE',?2)").bind(P.LEITOR,AGORA).run();
 const segunda=await entrar(c,{sub:'segunda-conta-mesma-pessoa',email:'segunda-conta@exemplo.invalid'},{origem:ORIGEM_ALUNO});assert.equal(segunda.status,200,JSON.stringify(segunda.corpo));
 const estranha=await entrar(c,{sub:'conta-de-outra-pessoa',email:'conta-de-outra@exemplo.invalid'},{origem:ORIGEM_ALUNO});assert.equal(estranha.status,200,JSON.stringify(estranha.corpo));
 assert.equal((await c.proprios({},segunda.enviar)).corpo.resultado.total,0);
 await c.db.prepare("UPDATE ace_identidades SET pessoa_id=?1,vinculacao='AUTOMATICA' WHERE sujeito='segunda-conta-mesma-pessoa'").bind(dona.pessoa_id).run();
 const lista=(await c.proprios({},segunda.enviar)).corpo.resultado;assert.equal(lista.total,1);assert.equal(lista.pedidos[0].id,d.id);assert.equal(lista.resumo.pendentes,1);
 const detalhe=await c.proprios({pedido_id:d.id},segunda.enviar);assert.equal(detalhe.status,200,JSON.stringify(detalhe.corpo));assert.equal(detalhe.corpo.resultado.detalhe.id,d.id);
 assert.equal((await c.proprios({},estranha.enviar)).corpo.resultado.total,0);assert.equal((await c.proprios({pedido_id:d.id},estranha.enviar)).status,403);
 assert.equal((await c.proprios({})).corpo.resultado.total,1);
});

test('Relatórios da equipe (B1, TRT.RELATORIO.GERAR): total, situação, ingresso e ano/mês em Brasília; pedidos de ensaio fora das contagens',async t=>{
 const c=await preparar(t),ids=[];
 for(const ingresso of [2024,2024,2025]){const d={...dados(),ingresso_ano:ingresso};assert.equal((await c.chamar('TRT.PEDIDO.ENVIAR',d)).status,200);ids.push(d.id);}
 sucesso(await c.equipe('TRT.PEDIDO.CONCLUIR',{id:ids[0],versao:1}));
 // Recebido às 01:00Z de 1º/12 = 22:00 de 30/11 em Brasília.
 await c.db.prepare("UPDATE sol_solicitacoes SET recebido_em='2026-12-01T01:00:00.000Z' WHERE id=?1").bind(ids[2]).run();
 const r=sucesso(await c.equipe('TRT.RELATORIO.GERAR',{})).relatorio;
 assert.equal(r.total,3);assert.equal(r.pendentes,2);assert.equal(r.concluidos,1);
 assert.deepEqual(r.por_ingresso,[{chave:'2025',total:1},{chave:'2024',total:2}]);
 assert.ok(r.por_mes.some(m=>m.chave==='2026-11'),JSON.stringify(r.por_mes));assert.ok(!r.por_mes.some(m=>m.chave==='2026-12'),JSON.stringify(r.por_mes));
 assert.ok(!JSON.stringify(r).includes('Pessoa Ficticia'));
 await c.db.prepare('UPDATE trt_pedidos SET ensaio=1 WHERE solicitacao_id=?1').bind(ids[1]).run();
 assert.equal(sucesso(await c.equipe('TRT.RELATORIO.GERAR',{})).relatorio.total,2);
 assert.equal((await c.equipe('TRT.RELATORIO.GERAR',{termo:'x'})).resposta,'RECUSADO');
 assert.equal((await c.chamar('TRT.RELATORIO.GERAR',{})).status,403);
});

test('Aviso ao aluno (B1, TRT.ALUNO.AVISAR): separado do Concluir, sem "atendido" antes da conclusão, reenvio só confirmado',async t=>{
 const c=await preparar(t),d=dados();assert.equal((await c.chamar('TRT.PEDIDO.ENVIAR',d)).status,200);
 const aviso=(x)=>c.equipe('TRT.ALUNO.AVISAR',{id:d.id,versao:1,...x});
 // Pendente: o aviso de atendimento é recusado (defeito G6 do legado); o livre é aceito.
 const cedo=await aviso({modelo:'ATENDIDO'});assert.equal(cedo.resposta,'CONFLITO',JSON.stringify(cedo));assert.equal(cedo.motivo,'PEDIDO_NAO_CONCLUIDO');
 for(const ruim of [{modelo:'LIVRE'},{modelo:'LIVRE',texto:'curto'},{modelo:'LIVRE',texto:'x'.repeat(2001)},{modelo:'OUTRO'},{modelo:'ATENDIDO',texto:'não cabe'},{modelo:'ATENDIDO',destinatario:'outro@exemplo.invalid'}])assert.equal((await aviso(ruim)).resposta,'RECUSADO',JSON.stringify(ruim));
 sucesso(await aviso({modelo:'LIVRE',texto:'Falta assinar o requerimento na secretaria.'}));
 const livre=await um(c.db,"SELECT m.assunto,m.corpo_texto AS corpo,m.responder_para,(SELECT group_concat(papel||':'||endereco) FROM int_mensagem_destinatarios WHERE mensagem_id=m.id) AS dest FROM sol_notificacoes AS n JOIN int_mensagens AS m ON m.id=n.mensagem_id WHERE n.solicitacao_id=?1 AND n.finalidade='AVISO'",d.id);
 assert.equal(livre.assunto,'Trancamento Total de Matrícula');assert.ok(livre.corpo.startsWith('Olá, Pessoa.'),livre.corpo);assert.ok(livre.corpo.includes('Falta assinar o requerimento'));assert.ok(!livre.corpo.includes('JUSTIFICATIVA'));
 assert.ok(livre.dest.includes('PARA:um@exemplo.invalid'),livre.dest);assert.ok(livre.dest.includes('CC:contato@exemplo.invalid'),livre.dest);
 // Concluir e então avisar o atendimento; a versão do pedido sobe só com o Concluir.
 sucesso(await c.equipe('TRT.PEDIDO.CONCLUIR',{id:d.id,versao:1}));
 assert.equal((await aviso({modelo:'ATENDIDO'})).motivo,'VERSAO_SUPERADA');
 const recente=await c.equipe('TRT.ALUNO.AVISAR',{id:d.id,versao:2,modelo:'ATENDIDO'});assert.equal(recente.motivo,'AVISO_RECENTE');
 await c.db.prepare("UPDATE sol_notificacoes SET criada_em='2026-01-01T00:00:00.000Z' WHERE solicitacao_id=?1").bind(d.id).run();
 sucesso(await c.equipe('TRT.ALUNO.AVISAR',{id:d.id,versao:2,modelo:'ATENDIDO'}));
 const atendido=await um(c.db,"SELECT m.corpo_texto AS corpo FROM sol_notificacoes AS n JOIN int_mensagens AS m ON m.id=n.mensagem_id WHERE n.solicitacao_id=?1 AND n.finalidade='AVISO_CONCLUSAO'",d.id);
 assert.ok(atendido.corpo.includes('foi atendido pelo Serviço de Graduação'),atendido.corpo);assert.match(atendido.corpo,/enviado em \d{2}\/\d{2}\/\d{4}, foi atendido/);assert.ok(atendido.corpo.includes('Jupiterweb (https://uspdigital.usp.br/jupiterweb/)'),atendido.corpo);assert.ok(!atendido.corpo.includes(d.id),atendido.corpo);
 const recibo=await um(c.db,"SELECT m.assunto,m.corpo_texto AS corpo FROM sol_notificacoes AS n JOIN int_mensagens AS m ON m.id=n.mensagem_id WHERE n.solicitacao_id=?1 AND n.finalidade='RECIBO'",d.id);
 assert.ok(recibo,'sem recibo');{assert.equal(recibo.assunto,'Pedido recebido');for(const trecho of ['Recebemos o seu pedido de Trancamento total de matrícula.','Você receberá um aviso assim que seu pedido for processado.','Esta mensagem é automática, por favor não responda.','Instituto de Psicologia da USP'])assert.ok(recibo.corpo.includes(trecho),recibo.corpo);}assert.ok(!/trancad[ao]/i.test(atendido.corpo.replace('trancamento','')),atendido.corpo);
 await c.db.prepare("UPDATE sol_notificacoes SET criada_em='2026-01-01T00:00:00.000Z' WHERE solicitacao_id=?1").bind(d.id).run();
 assert.equal((await c.equipe('TRT.ALUNO.AVISAR',{id:d.id,versao:2,modelo:'ATENDIDO'})).motivo,'AVISO_JA_ENVIADO');
 sucesso(await c.equipe('TRT.ALUNO.AVISAR',{id:d.id,versao:2,modelo:'ATENDIDO',reenviar:true}));
 const det=sucesso(await c.equipe('TRT.PEDIDO.ABRIR',{id:d.id}));assert.equal(det.avisos.length,3);assert.equal(det.versao,2);
 // Aluno não avisa; pedido de ensaio não recebe aviso.
 assert.equal((await c.chamar('TRT.ALUNO.AVISAR',{id:d.id,versao:2,modelo:'LIVRE',texto:'Tentativa do aluno.'})).status,403);
 await c.db.prepare('UPDATE trt_pedidos SET ensaio=1 WHERE solicitacao_id=?1').bind(d.id).run();
 await c.db.prepare("UPDATE sol_notificacoes SET criada_em='2026-01-01T00:00:00.000Z' WHERE solicitacao_id=?1").bind(d.id).run();
 assert.equal((await c.equipe('TRT.ALUNO.AVISAR',{id:d.id,versao:2,modelo:'LIVRE',texto:'Mensagem de teste em ensaio.'})).motivo,'AVISO_EM_ENSAIO');
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('Indeferimento (TRT-R10, 0051): motivo obrigatório vai por e-mail e fica visível ao aluno; reabrir volta a pendente',async t=>{
 const c=await preparar(t),d=dados();assert.equal((await c.chamar('TRT.PEDIDO.ENVIAR',d)).status,200);
 const motivo='Falta a assinatura do orientador no requerimento.';
 for(const ruim of [{},{motivo:'curto'},{motivo:'x'.repeat(2001)},{motivo,extra:1},{motivo,versao:0}])assert.equal((await c.equipe('TRT.PEDIDO.INDEFERIR',{id:d.id,versao:1,...ruim})).resposta,'RECUSADO',JSON.stringify(ruim));
 assert.equal((await c.chamar('TRT.PEDIDO.INDEFERIR',{id:d.id,versao:1,motivo})).status,403);
 sucesso(await c.equipe('TRT.PEDIDO.INDEFERIR',{id:d.id,versao:1,motivo:'  '+motivo+'  '}));
 assert.equal((await um(c.db,'SELECT estado_codigo e,encerrado_em IS NOT NULL fim,versao FROM sol_solicitacoes WHERE id=?1',d.id)).e,'INDEFERIDO');
 const m=await um(c.db,"SELECT m.assunto,m.corpo_texto AS corpo,(SELECT group_concat(papel||':'||endereco) FROM int_mensagem_destinatarios WHERE mensagem_id=m.id) AS dest,t.estado FROM sol_notificacoes AS n JOIN int_mensagens AS m ON m.id=n.mensagem_id JOIN int_tarefas AS t ON t.id=m.tarefa_id WHERE n.solicitacao_id=?1 AND n.finalidade='AVISO_REJEICAO'",d.id);
 assert.equal(m.assunto,'Trancamento Total de Matrícula');assert.equal(m.estado,'PENDENTE');
 assert.match(m.corpo,/^Olá, Pessoa\.\n\nSeu pedido de trancamento total de matrícula, enviado em \d{2}\/\d{2}\/\d{4}, foi indeferido pelo Serviço de Graduação\.\n\nMotivo: Falta a assinatura do orientador no requerimento\.\n\nAtenciosamente,/);
 assert.ok(m.dest.includes('PARA:um@exemplo.invalid')&&m.dest.includes('CC:contato@exemplo.invalid'),m.dest);
 // Indeferido não conclui; o aluno vê a situação e o motivo; a equipe vê o motivo e o aviso.
 assert.equal((await c.equipe('TRT.PEDIDO.CONCLUIR',{id:d.id,versao:2})).motivo,'ESTADO_NAO_PERMITE');
 assert.equal((await c.equipe('TRT.PEDIDO.INDEFERIR',{id:d.id,versao:2,motivo})).motivo,'ESTADO_NAO_PERMITE');
 const f=(await c.proprios({pedido_id:d.id})).corpo.resultado.detalhe;assert.equal(f.situacao,'Indeferido');assert.equal(f.motivo_indeferimento,motivo);assert.deepEqual(f.eventos.map(e=>e.rotulo),['Pedido recebido','Pedido indeferido']);
 assert.equal((await c.proprios({estado:'INDEFERIDO'})).corpo.resultado.resumo.indeferidos,1);
 const ficha=sucesso(await c.equipe('TRT.PEDIDO.ABRIR',{id:d.id}));assert.equal(ficha.motivo_indeferimento,motivo);assert.deepEqual(ficha.avisos.map(a=>a.finalidade),['AVISO_REJEICAO']);assert.equal(ficha.eventos.at(-1).rotulo,'Pedido indeferido');
 assert.equal(sucesso(await c.equipe('TRT.RELATORIO.GERAR',{})).relatorio.indeferidos,1);
 assert.equal(sucesso(await c.equipe('TRT.PEDIDOS.LISTAR',{estado:'INDEFERIDO'})).total,1);
 // Reabrir o indeferido volta a pendente e some o motivo da tela do aluno.
 sucesso(await c.equipe('TRT.PEDIDO.REABRIR',{id:d.id,versao:2}));
 const reaberto=(await c.proprios({pedido_id:d.id})).corpo.resultado.detalhe;assert.equal(reaberto.situacao,'Pendente');assert.equal(reaberto.motivo_indeferimento,null);
 // Pedido de ensaio: muda de estado e guarda o motivo, sem e-mail.
 const e=dados();assert.equal((await c.chamar('TRT.PEDIDO.ENVIAR',e)).status,200);await c.db.prepare('UPDATE trt_pedidos SET ensaio=1 WHERE solicitacao_id=?1').bind(e.id).run();
 const antes=(await um(c.db,'SELECT count(*) n FROM int_mensagens')).n;sucesso(await c.equipe('TRT.PEDIDO.INDEFERIR',{id:e.id,versao:1,motivo}));
 assert.equal((await um(c.db,'SELECT count(*) n FROM int_mensagens')).n,antes);assert.equal((await um(c.db,'SELECT estado_codigo e FROM sol_solicitacoes WHERE id=?1',e.id)).e,'INDEFERIDO');
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('Central de notificações: o resumo orienta o trabalho só com contagens e instantes',async t=>{
 const c=await preparar(t),d1=dados(),d2=dados();for(const d of [d1,d2])assert.equal((await c.chamar('TRT.PEDIDO.ENVIAR',d)).status,200);
 const resumo=async()=>sucesso(await c.equipe('TRT.PEDIDOS.LISTAR',{resumo:true}));
 let r=await resumo();assert.equal(r.pendentes,2);assert.match(r.pendente_mais_antigo_em,/^\d{4}-\d{2}-\d{2}T/);assert.ok(r.pendente_mais_recente_em>=r.pendente_mais_antigo_em);
 assert.equal(r.pendentes_sem_identificacao,0);assert.equal(r.concluidos_sem_aviso,0);assert.equal(r.avisos_nao_entregues,0);assert.equal(r.avisos_nao_entregues_estado,null);
 for(const segredo of ['Pessoa','JUSTIFICATIVA','contato@',d1.id,d2.id])assert.ok(!JSON.stringify(r).includes(segredo),segredo);
 // Concluído sem o aviso de atendimento vira tarefa; o aviso a encerra.
 sucesso(await c.equipe('TRT.PEDIDO.CONCLUIR',{id:d1.id,versao:1}));r=await resumo();assert.equal(r.pendentes,1);assert.equal(r.concluidos_sem_aviso,1);
 sucesso(await c.equipe('TRT.ALUNO.AVISAR',{id:d1.id,versao:2,modelo:'ATENDIDO'}));r=await resumo();assert.equal(r.concluidos_sem_aviso,0);
 // O último e-mail ao aluno falhou: a central aponta a situação do pedido.
 await c.db.prepare("UPDATE int_mensagens SET estado='FALHOU' WHERE id IN (SELECT mensagem_id FROM sol_notificacoes WHERE solicitacao_id=?1 AND finalidade='AVISO_CONCLUSAO')").bind(d1.id).run();
 r=await resumo();assert.equal(r.avisos_nao_entregues,1);assert.equal(r.avisos_nao_entregues_estado,'CONCLUIDO');
 // Pedido concluído há mais de 30 dias sem aviso não volta a cobrar a equipe.
 await c.db.prepare("DELETE FROM sol_notificacoes WHERE solicitacao_id=?1 AND finalidade='AVISO_CONCLUSAO'").bind(d1.id).run();
 r=await resumo();assert.equal(r.avisos_nao_entregues,0);assert.equal(r.concluidos_sem_aviso,1);
 await c.db.prepare("UPDATE sol_solicitacoes SET estado_alterado_em='2026-01-01T00:00:00.000Z' WHERE id=?1").bind(d1.id).run();
 r=await resumo();assert.equal(r.concluidos_sem_aviso,0);
});
