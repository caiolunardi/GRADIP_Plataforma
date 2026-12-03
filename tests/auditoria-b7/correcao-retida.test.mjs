// Auditoria B7: correção cujo encaminhamento encontra a conferência já
// marcada não reescreve a ficha. O gatilho só existe neste teste e simula
// a janela entre gravar a versão e a reação.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contextoCol,envioCol} from '../banco/apoio/colacao.mjs';
import {um} from '../banco/apoio/cenario.mjs';

test('auditoria: correção retida preserva a ficha e a resposta não explica a retenção',async t=>{
 const c=await contextoCol(t),d=envioCol();
 assert.equal((await c.op('COL.PEDIDO.ENVIAR',d)).resposta,'SUCESSO');
 const antes=await um(c.db,'SELECT rg_numero FROM dip_processos WHERE solicitacao_id=?1',d.id);
 await c.db.prepare(`CREATE TRIGGER aud_conf_retida AFTER INSERT ON col_versoes WHEN NEW.versao>1 BEGIN UPDATE col_pedidos SET conferencia_iniciada_em='2027-03-01T12:00:00.000Z' WHERE solicitacao_id=NEW.solicitacao_id; END`).run();
 const versao=(await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',d.id)).versao;
 const corrigido={...d,chave_envio:'correcao-auditoria-'+d.id.slice(0,8),versao,anexos:[],reutilizados:d.anexos.map(a=>({documento_id:a.id,tipo_codigo:a.tipo_codigo})),dados:{...d.dados,rg_numero:'RG RETIDO NA AUDITORIA'}};
 const r=await c.op('COL.PEDIDO.CORRIGIR',corrigido);
 assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));
 assert.equal((await um(c.db,'SELECT rg_numero FROM dip_processos WHERE solicitacao_id=?1',d.id)).rg_numero,antes.rg_numero);
 assert.equal((await um(c.db,'SELECT rg_numero FROM col_versoes WHERE solicitacao_id=?1 ORDER BY versao DESC LIMIT 1',d.id)).rg_numero,'RG RETIDO NA AUDITORIA');
 assert.equal((await um(c.db,'SELECT count(*) n FROM col_versoes WHERE solicitacao_id=?1',d.id)).n,2);
 const enc=await um(c.db,'SELECT resultado,motivo_codigo FROM dip_encaminhamentos WHERE solicitacao_id=?1 ORDER BY id DESC LIMIT 1',d.id);
 assert.deepEqual(enc,{resultado:'CORRECAO_RETIDA',motivo_codigo:'CONFERENCIA_INICIADA'});
 assert.equal(JSON.stringify(r).includes('CORRECAO_RETIDA'),true,'a resposta ao aluno precisa dizer que a correção não entrou na ficha');
});

test('auditoria: correção que aponta divergência não reescreve a ficha',async t=>{
 const c=await contextoCol(t),d=envioCol();
 assert.equal((await c.op('COL.PEDIDO.ENVIAR',d)).resposta,'SUCESSO');
 const antes=await um(c.db,'SELECT rg_numero FROM dip_processos WHERE solicitacao_id=?1',d.id);
 const versao=(await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',d.id)).versao;
 const corrigido={...d,chave_envio:'divergencia-auditoria-'+d.id.slice(0,8),versao,anexos:[],reutilizados:d.anexos.map(a=>({documento_id:a.id,tipo_codigo:a.tipo_codigo})),dados:{...d.dados,divergencia:true,rg_numero:'RG COM DIVERGENCIA'}};
 const r=await c.op('COL.PEDIDO.CORRIGIR',corrigido);
 assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));
 assert.equal((await um(c.db,'SELECT rg_numero FROM dip_processos WHERE solicitacao_id=?1',d.id)).rg_numero,antes.rg_numero);
 const enc=await um(c.db,'SELECT resultado FROM dip_encaminhamentos WHERE solicitacao_id=?1 ORDER BY id DESC LIMIT 1',d.id);
 assert.equal(enc.resultado,'CORRECAO_RETIDA');
});
