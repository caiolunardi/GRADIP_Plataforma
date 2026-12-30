import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario,ENV_TESTE,P,I,S,AGORA,uuid,um,sql,relogio,UNIDADE} from './apoio/cenario.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
import {catalogoPublico} from '../../worker/banco/ins-formularios.mjs';
import {criarDemonstracao,MARCA_REAL} from '../../laboratorio/trt-demo/worker.mjs';
import {DECLARACAO} from '../../worker/banco/modulos/trt.mjs';
let n=870000;const novo=()=>uuid(++n);
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
const janela=(sem=1,extra={})=>({id:novo(),periodo:'2027'+sem,versao:0,abertura:sem===1?'2027-03-01T09:00':'2027-07-01T08:00',encerramento:sem===1?'2027-03-10T23:59':'2027-07-10T23:59',...extra});
const dados=(extra={})=>({codigo:'TRT_TESTE',versao:1,regime:'SAZONAL',ativo:true,ano:2027,janelas:[janela()],...extra});
async function criar(t){const c=await cenario({env:{...ENV_TESTE,MODULOS_HABILITADOS:ENV_TESTE.MODULOS_HABILITADOS+',trt'}});t.after(()=>c.fechar());
 await c.db.prepare("INSERT INTO ins_servicos(codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES('TRT_TESTE','Trancamento fictício','CONTINUO','trt',1,?1)").bind(AGORA).run();
 await c.db.prepare("UPDATE ace_sessoes SET portal=CASE WHEN id=?1 THEN 'ALUNO' ELSE 'EQUIPE' END WHERE id IN(?1,?2,?3,?4)").bind(S.ALUNO,S.EQUIPE,S.LEITOR,S.SEM).run();
 await c.db.prepare("INSERT INTO ace_portal_acessos(id,pessoa_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES(?1,?2,'{\"formularios\":2}',?3,?4)").bind(novo(),P.EQUIPE,AGORA,P.GESTOR).run();
 c.admin=criarServico({env:{...c.env,PORTAL_REAL:'1'},db:c.db,agora:()=>AGORA});
 c.op=(codigo,d={},identidade=c.quem.equipe,exec=novo())=>c.admin.alterar(codigo,{identidade,execucao_id:exec,dados:d});
 return c;
}

test('Formulários: consulta delegada e gravação agregada por semestre com UTC, autoria e histórico preservado',async t=>{
 const c=await criar(t),antes=ok(await c.op('INS.CADASTROS.CONSULTAR'));assert.equal(antes.editar,1);assert.equal(antes.ano,2027);assert.deepEqual(antes.formularios.map(f=>f.id),['trancamento-total','trancamento-parcial','intercambio-exclusao','intercambio-inclusao','abertura-form','exclusao-form','colacao-form','busp-form'],'B8 e B9: BUSP e as duas janelas de intercambistas');assert.equal(antes.formularios[0].regime,'CONTINUO');
 const d=dados({janelas:[janela(1),janela(2)]}),r=ok(await c.op('INS.SERVICO.SALVAR',d));const f=r.formularios[0];assert.equal(f.versao,2);assert.equal(f.regime,'SAZONAL');assert.equal(f.janelas.length,2);assert.equal(f.janelas[0].abre_em,'2027-03-01T12:00:00.000Z');assert.equal(f.janelas[0].fecha_em,'2027-03-11T02:59:59.999Z');assert.equal(f.historico[0].responsavel,'Pessoa Ficticia Dois');
 const a=await sql(c.db,"SELECT campo,valor_novo,valor_omitido FROM aud_alteracoes WHERE tabela IN('ins_servicos','ins_janelas')");assert.ok(a.some(x=>x.campo==='regime'&&x.valor_novo==='SAZONAL'));assert.ok(a.some(x=>x.campo==='fecha_em'&&x.valor_novo.endsWith('59.999Z')));assert.ok(a.every(x=>x.valor_omitido===0));
 const continuo=ok(await c.op('INS.SERVICO.SALVAR',dados({versao:2,regime:'CONTINUO',janelas:[]})));assert.equal(continuo.formularios[0].janelas.length,2);assert.equal(continuo.formularios[0].historico.length,2);assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('Formulários: calendário inválido é recusado antes de qualquer alteração',async t=>{
 const c=await criar(t);
 for(const d of [dados({janelas:[janela(1,{abertura:'2027-02-29T08:00'})]}),dados({janelas:[janela(1,{encerramento:'2027-02-28T08:00'})]}),dados({janelas:[janela(1,{abertura:'2027-03-01T24:00'})]}),dados({janelas:[janela(1,{periodo:'20261'})]}),dados({janelas:[janela(1),janela(1)]}),dados({regime:'INVENTADO'}),dados({pessoa_id:P.GESTOR}),dados({janelas:[janela(1,{encerramento:''})]})]){const r=await c.op('INS.SERVICO.SALVAR',d);assert.equal(r.resposta,'RECUSADO',JSON.stringify(d));}
 const r=await c.op('INS.SERVICO.SALVAR',dados({janelas:[]}));assert.equal(r.motivo,'JANELA_OBRIGATORIA');assert.equal((await um(c.db,"SELECT versao FROM ins_servicos WHERE codigo='TRT_TESTE'")).versao,1);assert.equal((await um(c.db,"SELECT count(*) n FROM ins_janelas WHERE servico_codigo='TRT_TESTE'")).n,0);
});

test('Formulários: sobreposição inclusive com outro ano, remoção de histórico e injeção de serviço são impedidas',async t=>{
 const c=await criar(t),a=janela(1);ok(await c.op('INS.SERVICO.SALVAR',dados({janelas:[a]})));
 const outra=janela(2,{abertura:'2027-03-01T10:00',encerramento:'2027-03-12T10:00'});assert.equal((await c.op('INS.SERVICO.SALVAR',dados({versao:2,janelas:[outra]}))).motivo,'JANELAS_SOBREPOSTAS');
 const transicao=janela(1,{periodo:'20281',abertura:'2027-03-02T10:00',encerramento:'2027-03-03T10:00'});assert.equal((await c.op('INS.SERVICO.SALVAR',dados({ano:2028,versao:2,janelas:[transicao]}))).motivo,'JANELAS_SOBREPOSTAS');
 assert.equal((await c.op('INS.SERVICO.SALVAR',dados({versao:2,janelas:[{id:a.id,periodo:a.periodo,versao:1,remover:true}]}))).motivo,'JANELA_COM_HISTORICO');
 assert.equal((await c.op('INS.SERVICO.SALVAR',dados({codigo:'TST_SERVICO'}))).motivo,'FORMULARIO_NAO_CONFIGURAVEL');
 const faltante=await c.op('INS.SERVICO.SALVAR',dados({versao:2,janelas:[janela(1,{id:a.id,periodo:a.periodo,versao:2})]}));assert.equal(faltante.motivo,'VERSAO_SUPERADA');
});

test('Formulários: cancelamento futuro é explícito, preserva o outro semestre e mantém auditoria',async t=>{
 const c=await criar(t),a=janela(1),b=janela(2);ok(await c.op('INS.SERVICO.SALVAR',dados({janelas:[a,b]})));
 const r=ok(await c.op('INS.SERVICO.SALVAR',dados({versao:2,janelas:[{id:b.id,periodo:b.periodo,versao:1,remover:true}]})));assert.equal(r.formularios[0].janelas.length,1);assert.equal(r.formularios[0].janelas[0].id,a.id);
 assert.equal((await um(c.db,"SELECT count(*) n FROM aud_alteracoes WHERE tabela='ins_janelas' AND operacao_registro='EXCLUSAO'")).n,3);
});

test('Formulários: duas edições disputam versão; repetição confirma a mesma gravação',async t=>{
 const c=await criar(t),d=dados(),exec=novo(),a=await c.admin.preparar('INS.SERVICO.SALVAR',{identidade:c.quem.equipe,execucao_id:exec,dados:d}),b=await c.admin.preparar('INS.SERVICO.SALVAR',{identidade:c.quem.equipe,execucao_id:novo(),dados:dados()});assert.ok(a.plano);assert.ok(b.plano);
 const r=await Promise.all([c.admin.executar(a.plano),c.admin.executar(b.plano)]);assert.equal(r.filter(x=>x.resposta==='SUCESSO').length,1);assert.equal(r.find(x=>x.resposta!=='SUCESSO').motivo,'VERSAO_SUPERADA');
 const repetido=await c.op('INS.SERVICO.SALVAR',d,c.quem.equipe,exec);assert.equal(repetido.resposta,'REPETICAO');assert.equal((await um(c.db,"SELECT count(*) n FROM ins_janelas WHERE servico_codigo='TRT_TESTE'")).n,1);
});

test('Formulários: falha no segundo semestre desfaz calendário, semestre institucional e sucesso auditado',async t=>{
 const c=await criar(t);await c.db.exec("CREATE TRIGGER falha_segundo BEFORE INSERT ON ins_janelas WHEN NEW.servico_codigo='TRT_TESTE' AND NEW.periodo_letivo_id='20272' BEGIN SELECT RAISE(ABORT,'falha controlada'); END;");
 const r=await c.op('INS.SERVICO.SALVAR',dados({janelas:[janela(1),janela(2)]}));assert.equal(r.resposta,'FALHA');assert.equal((await um(c.db,"SELECT versao FROM ins_servicos WHERE codigo='TRT_TESTE'")).versao,1);assert.equal((await um(c.db,"SELECT count(*) n FROM ins_janelas WHERE servico_codigo='TRT_TESTE'")).n,0);assert.equal(await um(c.db,"SELECT id FROM ins_periodos_letivos WHERE id='20272'"),null);assert.equal((await um(c.db,"SELECT count(*) n FROM aud_eventos WHERE operacao_codigo='INS.SERVICO.SALVAR' AND resultado='SUCESSO'")).n,0);
});

test('Formulários: leitura, escrita e demais operações ins mantêm escopos distintos; revogação vale no batch',async t=>{
 const c=await criar(t);await c.db.prepare("UPDATE ace_atribuicoes SET perfil_codigo='PORTAL_GERENCIADO' WHERE modulo_codigo='ins'").run();await c.db.prepare("UPDATE ace_portal_acessos SET regras_json='{\"formularios\":1}' WHERE pessoa_id=?1").bind(P.EQUIPE).run();assert.equal(ok(await c.op('INS.CADASTROS.CONSULTAR')).editar,0);assert.equal((await c.op('INS.SERVICO.SALVAR',dados())).motivo,'ACESSO_NAO_LIBERADO');
 const fora=await c.op('INS.HABILITACAO.SALVAR',{id:novo(),curso_id:uuid(61),nome:'Habilitação fictícia',nome_curto:'Fictícia'});assert.equal(fora.motivo,'PERFIL_SEM_OPERACAO');
 assert.equal((await c.op('INS.CADASTROS.CONSULTAR',{},c.quem.aluno)).resposta,'NEGADO');
 await c.db.prepare("UPDATE ace_portal_acessos SET regras_json='{\"formularios\":2}' WHERE pessoa_id=?1").bind(P.EQUIPE).run();const p=await c.admin.preparar('INS.SERVICO.SALVAR',{identidade:c.quem.equipe,execucao_id:novo(),dados:dados()});assert.ok(p.plano);
 await c.db.prepare("UPDATE ace_portal_acessos SET regras_json='{\"formularios\":0}' WHERE pessoa_id=?1").bind(P.EQUIPE).run();assert.equal((await c.admin.executar(p.plano)).motivo,'ACESSO_NAO_LIBERADO');assert.equal((await um(c.db,"SELECT versao FROM ins_servicos WHERE codigo='TRT_TESTE'")).versao,1);
});

test('Catálogo público: projeção mínima, ensaio explícito, guardas de alvo/origem/rota e falha fechada',async t=>{
 const c=await criar(t),x=await catalogoPublico(c.db,AGORA);assert.equal(x.formularios[0].estado,'ENSAIO_RESTRITO');assert.equal(x.formularios.length,8);assert.equal(x.formularios.find(f=>f.id==='abertura-form').estado,'ENSAIO_RESTRITO','B2: serviço HAB da 0052, contínuo e ativo');assert.equal(x.formularios.find(f=>f.id==='exclusao-form').estado,'SEM_PERIODO','B4: serviço EXC da 0056, sazonal e sem janela');assert.equal(x.formularios.find(f=>f.id==='trancamento-parcial').estado,'SEM_PERIODO','B5: serviço TRP da 0057, sazonal e sem janela');assert.equal(x.formularios.find(f=>f.id==='busp-form').estado,'SEM_PERIODO','B8: serviço BUSP da 0065, sazonal e sem janela');assert.equal(x.formularios.find(f=>f.id==='intercambio-inclusao').estado,'SEM_PERIODO','B9: inclusão sazonal, fechada até haver janela');assert.equal(x.formularios.find(f=>f.id==='intercambio-exclusao').estado,'SEM_PERIODO','B9: exclusão sazonal, fechada até haver janela');assert.ok(x.formularios.filter(f=>!['trancamento-total','trancamento-parcial','abertura-form','exclusao-form','colacao-form','busp-form','intercambio-inclusao','intercambio-exclusao'].includes(f.id)).every(f=>f.estado==='EM_PREPARACAO'));assert.equal(x.formularios.find(f=>f.id==='colacao-form').estado,'DESATIVADO','B7: colação nasce desativada, antes da configuração');for(const s of ['TRT_TESTE','execucao','email','pessoa_id',I.ALUNO])assert.ok(!JSON.stringify(x).includes(s));
 await c.db.exec(`CREATE TABLE demo_congregacao(id INTEGER PRIMARY KEY,marca TEXT); INSERT INTO demo_congregacao VALUES(1,'${MARCA_REAL}');`);
 const worker=criarDemonstracao({agora:()=>AGORA}),env={BANCO:c.db,AMBIENTE:MARCA_REAL,PORTAL_REAL:'1',DEMO_PORTAL:'ALUNO',FORMULARIOS_ATIVO:'1',GOOGLE_CLIENTES:'ficticio.apps.googleusercontent.com',PILOTO_CONTAS:'ensaio@exemplo.invalid',DOMINIOS_PERMITIDOS:'usp.br',IMPRESSAO_CHAVE:'chave-ficticia-somente-do-ensaio-000001'};
 const req=(p='',o={})=>new Request('https://aluno.exemplo.invalid/api/catalogo/formularios'+p,o);const r=await worker.fetch(req(),env);assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal((await r.json()).formularios[0].estado,'ENSAIO_RESTRITO');
 assert.equal((await worker.fetch(req('',{headers:{origin:'https://outro.exemplo.invalid'}}),env)).status,403);assert.equal((await worker.fetch(req('?codigo=privado'),env)).status,400);assert.equal((await worker.fetch(req('',{method:'POST'}),env)).status,405);
 assert.equal((await worker.fetch(req(),{...env,DEMO_PORTAL:'EQUIPE'})).status,404);assert.equal((await worker.fetch(req(),{...env,FORMULARIOS_ATIVO:'0'})).status,404);
 await c.db.prepare("UPDATE demo_congregacao SET marca='ALVO_ERRADO'").run();assert.equal((await worker.fetch(req(),env)).status,503);
});

test('Calendário aplicado ao envio: minuto final, recusa após o prazo, histórico preservado e ensaio só do mestre',async t=>{
 const c=await criar(t);await c.db.prepare('INSERT INTO ace_mestres VALUES(?1,?2,?3)').bind(P.ALUNO,I.ALUNO,AGORA).run();await c.db.prepare("UPDATE ace_sessoes SET expira_em='2028-01-01T00:00:00.000Z'").run();
 const j=janela(1,{encerramento:'2027-03-01T09:01'});ok(await c.op('INS.SERVICO.SALVAR',dados({janelas:[j]})));
 const final='2027-03-01T12:01:59.999Z';assert.equal((await catalogoPublico(c.db,final)).formularios[0].estado,'ENSAIO_RESTRITO');
 const enviar=(quem=c.quem.aluno)=>c.op('TRT.PEDIDO.ENVIAR',{id:novo(),chave_envio:'formulario-'+novo(),nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',ingresso_ano:null,email_contato:'um@exemplo.invalid',confirmou:true,ciente_pendente:true,declaracao_versao:DECLARACAO},quem);
 await relogio(c.db,final);ok(await enviar());assert.equal((await um(c.db,'SELECT janela_id FROM sol_solicitacoes')).janela_id,j.id);assert.equal((await um(c.db,'SELECT ensaio FROM trt_pedidos')).ensaio,1);
 await relogio(c.db,'2027-03-01T12:02:00.000Z');assert.equal((await enviar()).motivo,'SERVICO_FECHADO');assert.equal((await catalogoPublico(c.db,'2027-03-01T12:02:00.000Z')).formularios[0].estado,'ENCERRADO');
 const desligado=ok(await c.op('INS.SERVICO.SALVAR',dados({versao:2,ativo:false,janelas:[]})));assert.equal(desligado.formularios[0].estado,'DESATIVADO');const proprio=ok(await c.op('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true},c.quem.aluno));assert.ok(proprio);assert.equal((await um(c.db,'SELECT count(*) n FROM sol_solicitacoes')).n,1);assert.equal((await um(c.db,'SELECT count(*) n FROM int_mensagens')).n,0);
 await relogio(c.db,AGORA);ok(await c.op('INS.SERVICO.SALVAR',dados({versao:3,regime:'CONTINUO',janelas:[]})));await c.db.prepare("UPDATE ace_sessoes SET portal='ALUNO' WHERE id=?1").bind(S.LEITOR).run();assert.notEqual((await enviar(c.quem.leitor)).resposta,'SUCESSO');assert.equal((await um(c.db,'SELECT count(*) n FROM sol_solicitacoes')).n,1);
});

test('Catálogo: distingue programação futura, ausência de configuração e falha de leitura sem liberar recebimento',async t=>{
 const c=await criar(t);ok(await c.op('INS.SERVICO.SALVAR',dados({janelas:[janela(2)]})));const p=(await catalogoPublico(c.db,AGORA)).formularios[0];assert.equal(p.estado,'PROGRAMADO');assert.equal(p.proxima_abertura,'2027-07-01T11:00:00.000Z');
 // O aluno vê o período inteiro da próxima janela, não só a abertura (24/12/2026).
 const fim=(await um(c.db,"SELECT fecha_em FROM ins_janelas WHERE servico_codigo='TRT_TESTE'")).fecha_em;assert.equal(p.proximo_encerramento,fim);assert.ok(p.proximo_encerramento>p.proxima_abertura);assert.equal(p.encerra_em,null);
 await c.db.prepare("UPDATE ins_servicos SET ativo=0 WHERE codigo='TRT_TESTE'").run();assert.equal((await catalogoPublico(c.db,AGORA)).formularios[0].visivel,false);
 await c.db.prepare("DELETE FROM ins_janelas WHERE servico_codigo='TRT_TESTE'").run();await c.db.prepare("DELETE FROM ins_servicos WHERE codigo='TRT_TESTE'").run();assert.equal((await catalogoPublico(c.db,AGORA)).formularios[0].estado,'SEM_CONFIGURACAO');
 await assert.rejects(catalogoPublico({prepare(){throw new Error('falha fictícia');}},AGORA));
});

test('Formulários: conta de setor com atribuição gerenciada consulta, mas continua impedida de escrever',async t=>{
 const c=await criar(t);await c.db.prepare("UPDATE ace_identidades SET unidade_id=?1,vinculacao='MANUAL' WHERE id=?2").bind(UNIDADE,I.SEM).run();
 await c.db.prepare("INSERT INTO ace_portal_acessos(id,unidade_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES(?1,?2,'{\"formularios\":2}',?3,?4)").bind(novo(),UNIDADE,AGORA,P.GESTOR).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,unidade_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'ins','PORTAL_GERENCIADO',?3,?3,?4)").bind(novo(),UNIDADE,AGORA,P.GESTOR).run();
 assert.equal(ok(await c.op('INS.CADASTROS.CONSULTAR',{},c.quem.sem)).editar,0);assert.equal((await c.op('INS.SERVICO.SALVAR',dados(),c.quem.sem)).motivo,'CONTA_DE_SETOR');assert.equal((await um(c.db,"SELECT versao FROM ins_servicos WHERE codigo='TRT_TESTE'")).versao,1);
});
