import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario,ENV_TESTE,P,I,S,AGORA,uuid,um,sql} from './apoio/cenario.mjs';
import {envioCol} from './apoio/colacao.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
import {FORMULARIOS} from '../../shared/formularios-periodos.mjs';

let n=950000;const id=()=>uuid(++n);
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
const dados=(codigo,versao=1,extra={})=>({codigo,versao,regime:'SAZONAL',ativo:true,ano:2027,janelas:[{id:id(),periodo:'20271',versao:0,abertura:'2027-03-01T08:00',encerramento:'2027-03-10T23:59'}],...extra});
async function preparar(t){
 const c=await cenario({env:{...ENV_TESTE,PORTAL_REAL:'1',MODULOS_HABILITADOS:ENV_TESTE.MODULOS_HABILITADOS+',trt,hab,exc,trp,col,dip,rc,ec'}});t.after(()=>c.fechar());
 await c.db.prepare("UPDATE ace_sessoes SET portal=CASE WHEN id IN(?1,?2,?3) THEN 'ALUNO' ELSE 'EQUIPE' END").bind(S.ALUNO,S.SEM,S.DUP).run();
 await c.db.prepare("INSERT INTO ace_portal_acessos(id,pessoa_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES(?1,?2,'{\"formularios\":2,\"diplomas\":2}',?3,?2)").bind(id(),P.EQUIPE,AGORA).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'dip','ADMINISTRADOR',?3,?3,?2)").bind(id(),P.EQUIPE,AGORA).run();
 const servico=criarServico({db:c.db,env:c.env,agora:()=>AGORA});c.servico=servico;c.op=(codigo,d={},identidade=c.quem.equipe,execucao=id())=>servico.alterar(codigo,{identidade,execucao_id:execucao,dados:d});
 return c;
}

test('COL: configuração inicial por operação salva calendário e referência e mantém o envio em ensaio exclusivo do mestre',async t=>{
 const c=await preparar(t);assert.equal((await um(c.db,"SELECT ativo FROM ins_servicos WHERE codigo='COL'")).ativo,0);assert.equal((await um(c.db,'SELECT periodo_letivo_id FROM col_configuracao WHERE id=1')).periodo_letivo_id,null);
 const d=dados('COL'),r=ok(await c.op('INS.SERVICO.SALVAR',d)),f=r.formularios.find(x=>x.codigo==='COL');assert.equal(f.estado,'SEM_PERIODO','Sem referência, o calendário ainda não abre a Colação');assert.equal(f.ensaio,1);assert.equal(f.janelas[0].abre_em,'2027-03-01T11:00:00.000Z');assert.equal(f.historico[0].responsavel,'Pessoa Ficticia Dois');
 ok(await c.op('COL.CONFIGURACAO.SALVAR',{periodo:'20271',versao:1}));
 await c.db.prepare('INSERT INTO ace_mestres VALUES(?1,?2,?3)').bind(P.ALUNO,I.ALUNO,AGORA).run();
 const mestre=ok(await c.op('COL.FORMULARIO.ABRIR',{},c.quem.aluno));assert.equal(mestre.periodo,'20271');assert.equal(mestre.aberto,1);assert.equal(mestre.pode_enviar,1);assert.equal(mestre.ensaio,1);
 const outra=ok(await c.op('COL.FORMULARIO.ABRIR',{},c.quem.sem));assert.equal(outra.pode_enviar,0);
 const outroEnvio=await c.op('COL.PEDIDO.ENVIAR',envioCol(),c.quem.sem);assert.notEqual(outroEnvio.resposta,'SUCESSO');
 const envio=envioCol();ok(await c.op('COL.PEDIDO.ENVIAR',envio,c.quem.aluno));assert.equal((await um(c.db,'SELECT ensaio FROM col_pedidos WHERE solicitacao_id=?1',envio.id)).ensaio,1);assert.equal((await um(c.db,'SELECT janela_id FROM sol_solicitacoes WHERE id=?1',envio.id)).janela_id,d.janelas[0].id);assert.equal((await um(c.db,'SELECT count(*) n FROM int_mensagens')).n,0);assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('Formulários: todo módulo configurável da consulta aceita salvar; módulo fora do catálogo continua recusado',async t=>{
 const c=await preparar(t);
 for(const f of FORMULARIOS.filter(x=>x.configuravel)){
  let s=await um(c.db,'SELECT codigo,versao FROM ins_servicos WHERE modulo_codigo=?1 ORDER BY codigo LIMIT 1',f.modulo);
  if(!s){s={codigo:'CAL_'+f.modulo.toUpperCase(),versao:1};await c.db.prepare("INSERT INTO ins_servicos(codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES(?1,'Serviço fictício','CONTINUO',?2,0,?3)").bind(s.codigo,f.modulo,AGORA).run();}
  const r=ok(await c.op('INS.SERVICO.SALVAR',dados(s.codigo,s.versao,{regime:'CONTINUO',ativo:false,janelas:[]})));assert.equal(r.formularios.find(x=>x.codigo===s.codigo).versao,s.versao+1,f.modulo);
 }
 const antes=await um(c.db,"SELECT versao FROM ins_servicos WHERE codigo='TST_SERVICO'");assert.equal((await c.op('INS.SERVICO.SALVAR',dados('TST_SERVICO',antes.versao,{regime:'CONTINUO',janelas:[]}))).motivo,'FORMULARIO_NAO_CONFIGURAVEL');assert.equal((await um(c.db,"SELECT versao FROM ins_servicos WHERE codigo='TST_SERVICO'")).versao,antes.versao);
});

test('COL: calendário mantém permissão de edição, revogação no batch e conflito de versão',async t=>{
 const c=await preparar(t),d=dados('COL');
 await c.db.prepare("UPDATE ace_portal_acessos SET regras_json='{\"formularios\":1,\"diplomas\":2}' WHERE pessoa_id=?1").bind(P.EQUIPE).run();assert.equal((await c.op('INS.SERVICO.SALVAR',d)).motivo,'ACESSO_NAO_LIBERADO');
 await c.db.prepare("UPDATE ace_portal_acessos SET regras_json='{\"formularios\":2,\"diplomas\":2}' WHERE pessoa_id=?1").bind(P.EQUIPE).run();const p=await c.servico.preparar('INS.SERVICO.SALVAR',{identidade:c.quem.equipe,execucao_id:id(),dados:d});assert.ok(p.plano);
 await c.db.prepare("UPDATE ace_portal_acessos SET regras_json='{\"formularios\":0,\"diplomas\":2}' WHERE pessoa_id=?1").bind(P.EQUIPE).run();assert.equal((await c.servico.executar(p.plano)).motivo,'ACESSO_NAO_LIBERADO');assert.equal((await um(c.db,"SELECT versao FROM ins_servicos WHERE codigo='COL'")).versao,1);
 await c.db.prepare("UPDATE ace_portal_acessos SET regras_json='{\"formularios\":2,\"diplomas\":2}' WHERE pessoa_id=?1").bind(P.EQUIPE).run();ok(await c.op('INS.SERVICO.SALVAR',d));assert.equal((await c.op('INS.SERVICO.SALVAR',dados('COL'))).motivo,'VERSAO_SUPERADA');assert.equal((await um(c.db,"SELECT count(*) n FROM ins_janelas WHERE servico_codigo='COL'")).n,1);
});
