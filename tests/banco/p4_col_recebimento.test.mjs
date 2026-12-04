import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario,ENV_TESTE,P,I,S,AGORA,uuid,um,sql} from './apoio/cenario.mjs';
import {envioCol} from './apoio/colacao.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
let n=960000;const id=()=>uuid(++n),ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
const configuracao=(extra={})=>({periodo:'20262',versao:1,recebimento:{versao:1,ativo:true,janela:{id:id(),versao:0,abertura:'2026-12-01T09:00',encerramento:'2027-04-01T23:59'}},...extra});
async function preparar(t){
 const c=await cenario({env:{...ENV_TESTE,PORTAL_REAL:'1',MODULOS_HABILITADOS:ENV_TESTE.MODULOS_HABILITADOS+',trt,hab,exc,trp,col,dip,rc,ec'}});t.after(()=>c.fechar());
 await c.db.prepare("UPDATE ace_sessoes SET portal=CASE WHEN id IN(?1,?2,?3) THEN 'ALUNO' ELSE 'EQUIPE' END").bind(S.ALUNO,S.SEM,S.DUP).run();
 await c.db.prepare("INSERT INTO ace_portal_acessos(id,pessoa_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES(?1,?2,'{\"formularios\":2,\"diplomas\":2}',?3,?2)").bind(id(),P.EQUIPE,AGORA).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'dip','ADMINISTRADOR',?3,?3,?2)").bind(id(),P.EQUIPE,AGORA).run();
 const servico=criarServico({db:c.db,env:c.env,agora:()=>AGORA});c.servico=servico;c.op=(codigo,d={},identidade=c.quem.equipe,execucao=id())=>servico.alterar(codigo,{identidade,execucao_id:execucao,dados:d});return c;
}

test('COL: abertura em dezembro, encerramento em janeiro e semestre da colação são salvos juntos sem período prévio',async t=>{
 const c=await preparar(t),d=configuracao();d.recebimento.janela.encerramento='2027-01-20T23:59';assert.equal(await um(c.db,"SELECT id FROM ins_periodos_letivos WHERE id='20262'"),null);
 const r=ok(await c.op('COL.CONFIGURACAO.SALVAR',d));assert.equal(r.periodo,'20262');assert.equal(r.versao,2);assert.equal(r.recebimento.versao,2);assert.equal(r.recebimento.ativo,1);assert.equal(r.recebimento.janelas.length,1);assert.equal(r.recebimento.janelas[0].abre_em,'2026-12-01T12:00:00.000Z');assert.equal(r.recebimento.janelas[0].fecha_em,'2027-01-21T02:59:59.999Z');assert.equal(r.recebimento.janelas[0].periodo,'20262');assert.equal(r.historico[0].periodo,'20262');assert.equal(r.historico[0].responsavel,'Pessoa Ficticia Dois');
 const l=ok(await c.op('COL.CONFIGURACAO.CONSULTAR'));assert.deepEqual(l.recebimento,r.recebimento);assert.equal(l.periodo,'20262');assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('COL: ano da habilitação vem do semestre configurado no servidor, inclusive com ano enviado diferente ou ausente',async t=>{
 const c=await preparar(t);ok(await c.op('COL.CONFIGURACAO.SALVAR',configuracao()));await c.db.prepare('INSERT INTO ace_mestres VALUES(?1,?2,?3)').bind(P.ALUNO,I.ALUNO,AGORA).run();
 const d=envioCol({periodo:'20262'});d.dados.habilitacoes[0].ano=2099;ok(await c.op('COL.PEDIDO.ENVIAR',d,c.quem.aluno));assert.equal((await um(c.db,'SELECT ano_conclusao FROM col_versao_habilitacoes WHERE solicitacao_id=?1',d.id)).ano_conclusao,2026);
 const atual=ok(await c.op('COL.FORMULARIO.ABRIR',{},c.quem.aluno)),novo={...d,chave_envio:'nova-'+id(),versao:atual.pedido.versao,dados:{...d.dados,rg_numero:'RG CORRIGIDO',habilitacoes:[{codigo:'0100',situacao:'CONCLUIDA'}]},anexos:[],reutilizados:d.anexos.map(x=>({documento_id:x.id,tipo_codigo:x.tipo_codigo}))};ok(await c.op('COL.PEDIDO.CORRIGIR',novo,c.quem.aluno));assert.deepEqual((await sql(c.db,'SELECT versao,ano_conclusao FROM col_versao_habilitacoes WHERE solicitacao_id=?1 ORDER BY versao',d.id)).map(x=>[x.versao,x.ano_conclusao]),[[1,2026],[2,2026]]);
 const duplicada={...novo,chave_envio:'duplicada-'+id(),versao:(await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',d.id)).versao,dados:{...novo.dados,habilitacoes:[{codigo:'0100',situacao:'CONCLUIDA'},{codigo:'0100',situacao:'PENDENTE',ano:null}]}};assert.equal((await c.op('COL.PEDIDO.CORRIGIR',duplicada,c.quem.aluno)).motivo,'HABILITACAO_INVALIDA');
});

test('COL: falha ao salvar a referência desfaz calendário, período novo e versão do serviço',async t=>{
 const c=await preparar(t);await c.db.exec("CREATE TRIGGER falha_referencia BEFORE UPDATE ON col_configuracao BEGIN SELECT RAISE(ABORT,'falha controlada'); END;");assert.equal((await c.op('COL.CONFIGURACAO.SALVAR',configuracao())).resposta,'FALHA');assert.deepEqual(await um(c.db,"SELECT ativo,versao FROM ins_servicos WHERE codigo='COL'"),{ativo:0,versao:1});assert.equal((await um(c.db,"SELECT count(*) n FROM ins_janelas WHERE servico_codigo='COL'")).n,0);assert.equal(await um(c.db,"SELECT id FROM ins_periodos_letivos WHERE id='20262'"),null);assert.equal((await um(c.db,'SELECT periodo_letivo_id FROM col_configuracao WHERE id=1')).periodo_letivo_id,null);
});

test('COL: referência alterada entre preparo e execução não deixa calendário parcialmente salvo',async t=>{
 const c=await preparar(t),d=configuracao(),p=await c.servico.preparar('COL.CONFIGURACAO.SALVAR',{identidade:c.quem.equipe,execucao_id:id(),dados:d});assert.ok(p.plano);ok(await c.op('COL.CONFIGURACAO.SALVAR',{periodo:'20271',versao:1}));assert.equal((await c.servico.executar(p.plano)).motivo,'VERSAO_SUPERADA');assert.deepEqual(await um(c.db,"SELECT ativo,versao FROM ins_servicos WHERE codigo='COL'"),{ativo:0,versao:1});assert.equal((await um(c.db,"SELECT count(*) n FROM ins_janelas WHERE servico_codigo='COL'")).n,0);
});

test('COL: configuração completa exige edição de Formulários e de Diplomas, sem ampliar autorização',async t=>{
 const c=await preparar(t);await c.db.prepare("UPDATE ace_portal_acessos SET regras_json='{\"formularios\":1,\"diplomas\":2}' WHERE pessoa_id=?1").bind(P.EQUIPE).run();assert.equal(ok(await c.op('COL.CONFIGURACAO.CONSULTAR')).editar_recebimento,0);assert.equal((await c.op('COL.CONFIGURACAO.SALVAR',configuracao())).motivo,'ACESSO_NAO_LIBERADO');
 await c.db.prepare("UPDATE ace_portal_acessos SET regras_json='{\"formularios\":2,\"diplomas\":1}' WHERE pessoa_id=?1").bind(P.EQUIPE).run();assert.equal((await c.op('COL.CONFIGURACAO.SALVAR',configuracao())).motivo,'ACESSO_NAO_LIBERADO');assert.equal((await um(c.db,"SELECT versao FROM ins_servicos WHERE codigo='COL'")).versao,1);
});

test('COL: trocar semestre não reutiliza a janela aberta da referência anterior; calendário antigo e pedidos ficam preservados',async t=>{
 const c=await preparar(t),primeira=configuracao();ok(await c.op('COL.CONFIGURACAO.SALVAR',primeira));await c.db.prepare('INSERT INTO ace_mestres VALUES(?1,?2,?3)').bind(P.ALUNO,I.ALUNO,AGORA).run();
 const pedido=envioCol({periodo:'20262'});ok(await c.op('COL.PEDIDO.ENVIAR',pedido,c.quem.aluno));
 const seguinte=configuracao({periodo:'20271',versao:2,recebimento:{versao:2,ativo:true,janela:{id:id(),versao:0,abertura:'2027-05-01T08:00',encerramento:'2027-05-31T23:59'}}});ok(await c.op('COL.CONFIGURACAO.SALVAR',seguinte));
 assert.equal(ok(await c.op('COL.FORMULARIO.ABRIR',{},c.quem.aluno)).aberto,0);
 const lista=ok(await c.op('INS.CADASTROS.CONSULTAR')).formularios.find(x=>x.codigo==='COL');assert.equal(lista.estado,'PROGRAMADO');assert.equal(lista.proxima_abertura,'2027-05-01T11:00:00.000Z');assert.equal(lista.encerra_em,null);
 const {catalogoPublico}=await import('../../worker/banco/ins-formularios.mjs'),publico=(await catalogoPublico(c.db,AGORA)).formularios.find(x=>x.id==='colacao-form');assert.equal(publico.estado,'PROGRAMADO');assert.equal(publico.encerra_em,null);assert.equal(publico.proxima_abertura,lista.proxima_abertura);
 assert.equal((await c.op('COL.PEDIDO.ENVIAR',envioCol(),c.quem.aluno)).motivo,'SERVICO_FECHADO');assert.equal((await um(c.db,'SELECT colacao_periodo_id FROM col_pedidos WHERE solicitacao_id=?1',pedido.id)).colacao_periodo_id,'20262');assert.equal((await um(c.db,'SELECT ano_conclusao FROM col_versao_habilitacoes WHERE solicitacao_id=?1',pedido.id)).ano_conclusao,2026);
 const salva=ok(await c.op('COL.CONFIGURACAO.CONSULTAR'));assert.equal(salva.recebimento.janelas.length,2);assert.equal(salva.historico.length,2);
 ok(await c.op('COL.CONFIGURACAO.SALVAR',{periodo:'20262',versao:3,recebimento:{versao:3,ativo:true,janela:{...primeira.recebimento.janela,versao:1}}}));assert.equal(ok(await c.op('COL.FORMULARIO.ABRIR',{},c.quem.aluno)).aberto,1);assert.equal((await um(c.db,'SELECT count(*) n FROM col_versoes')).n,1);
});

test('COL: confirmação da mesma gravação é única e permissão revogada após preparo recusa a configuração inteira',async t=>{
 const c=await preparar(t),d=configuracao(),execucao=id();ok(await c.op('COL.CONFIGURACAO.SALVAR',d,c.quem.equipe,execucao));const repetida=await c.op('COL.CONFIGURACAO.SALVAR',d,c.quem.equipe,execucao);assert.equal(repetida.resposta,'REPETICAO');assert.equal(repetida.registrado,'SUCESSO');assert.equal((await um(c.db,"SELECT count(*) n FROM aud_eventos WHERE operacao_codigo='COL.CONFIGURACAO.SALVAR' AND resultado='SUCESSO'")).n,1);
 const nova={...d,versao:2,recebimento:{...d.recebimento,versao:2,janela:{...d.recebimento.janela,versao:1,encerramento:'2027-04-02T23:59'}}},p=await c.servico.preparar('COL.CONFIGURACAO.SALVAR',{identidade:c.quem.equipe,execucao_id:id(),dados:nova});assert.ok(p.plano);
 await c.db.prepare("UPDATE ace_portal_acessos SET regras_json='{\"formularios\":1,\"diplomas\":2}' WHERE pessoa_id=?1").bind(P.EQUIPE).run();assert.equal((await c.servico.executar(p.plano)).motivo,'ACESSO_NAO_LIBERADO');assert.equal((await um(c.db,'SELECT versao FROM col_configuracao WHERE id=1')).versao,2);assert.equal((await um(c.db,"SELECT versao FROM ins_servicos WHERE codigo='COL'")).versao,2);
});

test('COL: prazo inválido ou semestre fora do contrato não grava parte da configuração',async t=>{
 const c=await preparar(t),d=configuracao();for(const payload of [{...d,periodo:'2026/2'},{...d,periodo:'20263'},{...d,recebimento:{...d.recebimento,janela:{...d.recebimento.janela,encerramento:'2026-11-01T00:00'}}},{...d,recebimento:{...d.recebimento,janela:{...d.recebimento.janela,abertura:''}}}])assert.notEqual((await c.op('COL.CONFIGURACAO.SALVAR',payload)).resposta,'SUCESSO');assert.equal((await um(c.db,'SELECT versao FROM col_configuracao WHERE id=1')).versao,1);assert.equal((await um(c.db,"SELECT count(*) n FROM ins_janelas WHERE servico_codigo='COL'")).n,0);
});
