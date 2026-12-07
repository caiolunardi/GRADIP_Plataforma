import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contextoCol,envioCol,novoIdCol as id} from './apoio/colacao.mjs';
import {P,um,sql} from './apoio/cenario.mjs';
import {identidadeDeReacao} from '../../worker/banco/identidade.mjs';
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
const falharDip=db=>db.prepare("CREATE TRIGGER falha_ficticia_dip BEFORE INSERT ON dip_processos BEGIN SELECT RAISE(ABORT,'Falha local de encaminhamento'); END").run();

test('DP-19: falha no encaminhamento preserva protocolo e anexos e permite reprocessar sem novo pedido',async t=>{
 const c=await contextoCol(t),d=envioCol();await falharDip(c.db);const exec=id();ok(await c.op('COL.PEDIDO.ENVIAR',d,c.quem.aluno,exec));
 assert.equal((await um(c.db,'SELECT count(*) n FROM sol_solicitacoes')).n,1);assert.equal((await um(c.db,'SELECT count(*) n FROM col_versoes')).n,1);assert.equal((await um(c.db,'SELECT count(*) n FROM doc_documentos')).n,2);assert.equal((await um(c.db,'SELECT count(*) n FROM dip_processos')).n,0);
 const falha=await um(c.db,"SELECT canal,causa_execucao_id,motivo_codigo FROM aud_eventos WHERE resultado='FALHA' AND operacao_codigo='DIP.ENCAMINHAMENTO.AUTOMATICO'");assert.deepEqual(falha,{canal:'REACAO',causa_execucao_id:exec,motivo_codigo:'REACAO_FALHOU'});
 await c.db.prepare('DROP TRIGGER falha_ficticia_dip').run();ok(await c.op('DIP.ENCAMINHAMENTO.EXECUTAR',{id:d.id},c.quem.equipe));
 assert.equal((await um(c.db,'SELECT count(*) n FROM dip_processos')).n,1);assert.equal((await um(c.db,'SELECT estado_codigo FROM sol_solicitacoes WHERE id=?1',d.id)).estado_codigo,'ENCAMINHADO');assert.equal((await c.op('COL.PEDIDO.ENVIAR',d,c.quem.aluno,exec)).resposta,'REPETICAO');assert.equal((await um(c.db,'SELECT count(*) n FROM dip_processos')).n,1);
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});
test('DP-19: falha no processo não desfaz a identificação humana; repetir a decisão recupera o encaminhamento',async t=>{
 const c=await contextoCol(t),d=envioCol();ok(await c.op('COL.PEDIDO.ENVIAR',d,c.quem.sem));await falharDip(c.db);
 const s=await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',d.id),exec=id(),decisao={id:id(),solicitacao_id:d.id,versao:s.versao,decisao:'VINCULADA',pessoa_id:P.ALUNO,motivo:'Titularidade conferida no cenário local'};
 ok(await c.op('SOL.IDENTIFICACAO.DECIDIR',decisao,c.quem.equipe,exec));assert.equal((await um(c.db,'SELECT identificacao_estado FROM sol_solicitacoes WHERE id=?1',d.id)).identificacao_estado,'CONFIRMADA');assert.equal((await um(c.db,'SELECT count(*) n FROM dip_processos')).n,0);
 await c.db.prepare('DROP TRIGGER falha_ficticia_dip').run();assert.equal((await c.op('SOL.IDENTIFICACAO.DECIDIR',decisao,c.quem.equipe,exec)).resposta,'REPETICAO');assert.equal((await um(c.db,'SELECT count(*) n FROM dip_processos')).n,1);
 const e=await um(c.db,"SELECT canal,causa_execucao_id,ator_identidade_id FROM aud_eventos WHERE operacao_codigo='DIP.ENCAMINHAMENTO.AUTOMATICO' AND resultado='SUCESSO' ORDER BY seq DESC LIMIT 1");assert.deepEqual(e,{canal:'REACAO',causa_execucao_id:exec,ator_identidade_id:null});
});
test('DP-19: sessão não chama operação automática e causa de outro pedido não autoriza encaminhamento',async t=>{
 const c=await contextoCol(t),d=envioCol(),exec=id();ok(await c.op('COL.PEDIDO.ENVIAR',d,c.quem.aluno,exec));
 assert.equal((await c.op('DIP.ENCAMINHAMENTO.AUTOMATICO',{id:d.id},c.quem.equipe)).motivo,'IDENTIDADE_INADEQUADA');
 const outro=id(),quem=identidadeDeReacao({causa:exec,origemOperacao:'COL.PEDIDO.ENVIAR',entidade:d.id});const r=await c.op('DIP.ENCAMINHAMENTO.AUTOMATICO',{id:outro},quem);assert.equal(r.motivo,'CAUSA_DA_REACAO_INVALIDA');assert.equal((await um(c.db,'SELECT count(*) n FROM dip_processos')).n,1);assert.equal(await um(c.db,'SELECT id FROM dip_processos WHERE solicitacao_id=?1',outro),null);
});
