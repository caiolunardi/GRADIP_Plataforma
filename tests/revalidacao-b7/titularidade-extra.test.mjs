// Revalidação: a decisão humana não liga a conta remetente ao cadastro,
// e, enquanto a identificação está pendente, outra conta não corrige.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contextoCol,envioCol,novoIdCol as id} from '../banco/apoio/colacao.mjs';
import {I,P,um} from '../banco/apoio/cenario.mjs';

const correcao=(d,versao)=>({...d,chave_envio:'reval-'+id(),versao,anexos:[],reutilizados:d.anexos.map(a=>({documento_id:a.id,tipo_codigo:a.tipo_codigo})),dados:{...d.dados,rg_numero:'RG DE OUTRA CONTA'}});

test('revalidação: pendência restringe a correção ao remetente e a vinculação não adota a conta',async t=>{
 const c=await contextoCol(t),d=envioCol();
 assert.equal((await c.op('COL.PEDIDO.ENVIAR',d,c.quem.sem)).resposta,'SUCESSO');
 const aberto=await c.op('COL.FORMULARIO.ABRIR',{},c.quem.sem);
 assert.equal(aberto.resposta,'SUCESSO');
 const versao=aberto.resultado.pedido.versao;
 const alheia=await c.op('COL.PEDIDO.CORRIGIR',correcao(d,versao),c.quem.aluno);
 assert.equal(alheia.motivo,'FORA_DO_ESCOPO');
 assert.equal((await um(c.db,'SELECT count(*) n FROM col_versoes WHERE solicitacao_id=?1',d.id)).n,1);
 const s=await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',d.id);
 assert.equal((await c.op('SOL.IDENTIFICACAO.DECIDIR',{id:id(),solicitacao_id:d.id,versao:s.versao,decisao:'VINCULADA',pessoa_id:P.ALUNO,motivo:'Conferência fictícia da revalidação'},c.quem.equipe)).resposta,'SUCESSO');
 assert.equal((await um(c.db,'SELECT pessoa_id,vinculacao FROM ace_identidades WHERE id=?1',I.SEM)).pessoa_id,null);
 assert.equal((await um(c.db,'SELECT vinculacao FROM ace_identidades WHERE id=?1',I.SEM)).vinculacao,'PENDENTE');
});
