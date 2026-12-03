import {test} from 'node:test';
import assert from 'node:assert/strict';
import {um,sql,AGORA} from './apoio/cenario.mjs';
import {contextoCol,envioCol,novoIdCol as id} from './apoio/colacao.mjs';
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};

test('COL: protocolo persistido, versões e anexos no mesmo batch; mesma chave não duplica',async t=>{
 const c=await contextoCol(t),d=envioCol();
 const r=ok(await c.op('COL.PEDIDO.ENVIAR',d));
 assert.equal(r.protocolo,'PCG-20271-00001');assert.equal(r.identificacao_estado,'CONFIRMADA');
 assert.equal((await um(c.db,'SELECT count(*) n FROM col_versoes')).n,1);
 assert.equal((await um(c.db,'SELECT count(*) n FROM col_documentos')).n,2);
 const repetida=await c.op('COL.PEDIDO.ENVIAR',d);assert.equal(repetida.resposta,'REPETICAO');assert.equal(repetida.resultado.protocolo,r.protocolo);
 assert.equal((await c.op('COL.PEDIDO.ENVIAR',{...d,dados:{...d.dados,rg_numero:'OUTRO'}})).motivo,'CHAVE_ENVIO_DIVERGENTE');
 assert.equal((await c.op('COL.PEDIDO.ENVIAR',envioCol())).motivo,'PEDIDO_ATIVO_EXISTENTE');
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('COL: ausência de cadastro protocola no prazo e não cria pessoa nem atribui anexos ao número declarado',async t=>{
 const c=await contextoCol(t),d=envioCol(),antes=(await um(c.db,'SELECT count(*) n FROM pes_pessoas')).n;
 const r=ok(await c.op('COL.PEDIDO.ENVIAR',d,c.quem.sem));assert.equal(r.identificacao_estado,'PENDENTE');
 assert.equal((await um(c.db,'SELECT count(*) n FROM pes_pessoas')).n,antes);
 assert.deepEqual((await sql(c.db,'SELECT pessoa_id FROM doc_documentos')).map(x=>x.pessoa_id),[null,null]);
 const proprio=ok(await c.op('COL.FORMULARIO.ABRIR',{},c.quem.sem));assert.equal(proprio.pedido.protocolo,r.protocolo);assert.equal(proprio.identidade,null);
 assert.equal(ok(await c.op('COL.FORMULARIO.ABRIR',{},c.quem.aluno)).pedido,null,'o titular do número declarado não vê o pedido pendente');
 assert.equal((await c.op('COL.PEDIDO.CORRIGIR',{...d,versao:1},c.quem.aluno)).motivo,'FORA_DO_ESCOPO');
});

test('COL: prazo e semestre explícito são conferidos no batch sem gravação parcial',async t=>{
 const c=await contextoCol(t),d=envioCol();
 await c.db.prepare("INSERT INTO ins_periodos_letivos(id,ano,semestre,criado_em) VALUES('20262',2026,2,?1)").bind(AGORA).run();
 assert.equal((await c.op('COL.PEDIDO.ENVIAR',{...d,periodo:'20262'})).motivo,'COLACAO_ALTERADA');
 await c.db.prepare("UPDATE ins_servicos SET ativo=0 WHERE codigo='COL'").run();
 assert.equal((await c.op('COL.PEDIDO.ENVIAR',d)).motivo,'SERVICO_FECHADO');
 assert.equal((await um(c.db,'SELECT count(*) n FROM col_versoes')).n,0);
 assert.equal((await um(c.db,'SELECT count(*) n FROM doc_documentos')).n,0);
});

test('COL: correção cria versão; mantém anteriores e a chave idempotente; conferência fecha a correção',async t=>{
 const c=await contextoCol(t),d=envioCol();const recebido=ok(await c.op('COL.PEDIDO.ENVIAR',d));
 // Reutilização da própria versão, inclusive com a identificação pendente,
 // não depende de adivinhar identificador nem do cadastro declarado.
 const cor={...d,chave_envio:'correcao-'+id(),versao:recebido.versao,dados:{...d.dados,rg_numero:'RG-CORRIGIDO'},anexos:[],reutilizados:d.anexos.map(a=>({documento_id:a.id,tipo_codigo:a.tipo_codigo}))};
 ok(await c.op('COL.PEDIDO.CORRIGIR',cor));
 assert.equal((await um(c.db,'SELECT versao_conteudo_atual n FROM col_pedidos')).n,2);
 assert.equal((await um(c.db,"SELECT rg_numero FROM col_versoes WHERE versao=1")).rg_numero,'RG-FICTICIO');
 assert.equal((await c.op('COL.PEDIDO.CORRIGIR',cor)).resposta,'REPETICAO');
 await c.db.prepare('UPDATE col_pedidos SET conferencia_iniciada_em=?1').bind(AGORA).run();
 const versaoAtual=(await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',d.id)).versao;
 assert.equal((await c.op('COL.PEDIDO.CORRIGIR',{...cor,chave_envio:'mais-'+id(),versao:versaoAtual,dados:{...cor.dados,rg_numero:'MAIS'}})).motivo,'CONFERENCIA_INICIADA');
 assert.equal((await um(c.db,'SELECT count(*) n FROM col_versoes')).n,2);
});
