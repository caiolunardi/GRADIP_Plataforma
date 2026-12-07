import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contextoCol,envioCol,novoIdCol as id} from './apoio/colacao.mjs';
import {prepararDip} from './apoio/diplomas.mjs';
import {um,sql,AGORA,I} from './apoio/cenario.mjs';
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
const historicos=['HISTORICO_PSI','HISTORICO_BACH','HISTORICO_LIC'];
const arquivo=tipo_codigo=>({id:id(),tipo_codigo,formato:'PDF',tamanho_bytes:100,sha256:'c'.repeat(64)});
const reusos=d=>d.anexos.map(a=>({documento_id:a.id,tipo_codigo:a.tipo_codigo}));
async function corrigir(c,dados,extra={}){return {...c.envio,chave_envio:'correcao-'+id(),versao:(await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',c.envio.id)).versao,dados:{...c.envio.dados,...dados},anexos:[],reutilizados:reusos(c.envio),...extra};}

test('COL: aluno não envia nenhum dos três históricos pelo pedido, nem junto dos documentos pessoais válidos',async t=>{
 const c=await contextoCol(t);for(const tipo of historicos){const d=envioCol();d.anexos.push(arquivo(tipo));assert.equal((await c.op('COL.PEDIDO.ENVIAR',d)).motivo,'CAMPO_INVALIDO');assert.equal(await um(c.db,'SELECT id FROM sol_solicitacoes WHERE id=?1',d.id),null);}assert.equal((await um(c.db,"SELECT count(*) n FROM doc_documentos WHERE tipo_codigo LIKE 'HISTORICO_%'")).n,0);
});

test('COL: correção recusa histórico novo, reuso explícito e reuso de histórico declarado como RG',async t=>{
 const c=await prepararDip(t),h=c.historico;
 assert.equal((await c.op('COL.PEDIDO.CORRIGIR',await corrigir(c,{rg_numero:'RG CORRIGIDO'},{anexos:[arquivo('HISTORICO_BACH')]}))).motivo,'CAMPO_INVALIDO');
 assert.equal((await c.op('COL.PEDIDO.CORRIGIR',await corrigir(c,{rg_numero:'RG CORRIGIDO'},{reutilizados:[...reusos(c.envio),{documento_id:h.id,tipo_codigo:h.tipo_codigo}]}))).motivo,'CAMPO_INVALIDO');
 assert.equal((await c.op('COL.PEDIDO.CORRIGIR',await corrigir(c,{rg_numero:'RG CORRIGIDO'},{reutilizados:[{documento_id:h.id,tipo_codigo:'RG'},reusos(c.envio)[1]]}))).motivo,'DOCUMENTO_NAO_REUTILIZAVEL');
 assert.equal((await um(c.db,'SELECT versao_conteudo_atual n FROM col_pedidos')).n,1);assert.equal((await um(c.db,'SELECT retirado_em FROM dip_processo_documentos WHERE documento_id=?1',h.id)).retirado_em,null);
});

test('COL: consulta do aluno lista só RG/certidão e bilhete de histórico fica a cargo da equipe',async t=>{
 const c=await prepararDip(t),h=c.historico,r=ok(await c.op('COL.FORMULARIO.ABRIR',{}));assert.deepEqual(r.pedido.anexos.map(a=>a.tipo_codigo).sort(),['CERTIDAO','RG']);assert.ok(r.reutilizaveis.every(a=>['RG','CERTIDAO'].includes(a.tipo_codigo)));assert.equal(r.email,(await um(c.db,'SELECT email_login FROM ace_identidades WHERE id=?1',I.ALUNO)).email_login);
 await c.db.prepare("UPDATE doc_documentos SET estado='AGUARDANDO_TRANSFERENCIA',drive_arquivo_id=NULL,transferido_em=NULL,armazenamento_temporario_ref='retomada-ficticia' WHERE id=?1").bind(h.id).run();assert.equal((await c.op('DOC.ANEXO.LIBERAR',{documento_id:h.id})).motivo,'FORA_DO_ESCOPO');assert.equal((await c.op('DIP.DOCUMENTO.RETOMAR',{id:c.processo,versao:(await c.ficha()).processo.versao,documento_id:h.id})).resposta,'NEGADO');ok(await c.mudar('DIP.DOCUMENTO.RETOMAR',{documento_id:h.id}));
});

test('COL: correção de RG conserva o histórico anexado pela equipe e seus bytes',async t=>{
 const c=await prepararDip(t),h=c.historico,antes=await um(c.db,'SELECT sha256,origem,estado FROM doc_documentos WHERE id=?1',h.id);ok(await c.op('COL.PEDIDO.CORRIGIR',await corrigir(c,{rg_numero:'RG CORRIGIDO'})));assert.deepEqual(await um(c.db,'SELECT sha256,origem,estado FROM doc_documentos WHERE id=?1',h.id),antes);assert.deepEqual(await um(c.db,'SELECT origem,retirado_em FROM dip_processo_documentos WHERE documento_id=?1',h.id),{origem:'EQUIPE',retirado_em:null});assert.equal((await um(c.db,'SELECT count(*) n FROM col_documentos WHERE documento_id=?1',h.id)).n,0);
});

test('COL: histórico aceito pela versão anterior permanece na equipe, sem reuso ou retomada pelo aluno',async t=>{
 const c=await prepararDip(t),h=c.historico;
 // Estado histórico produzido pelo código anterior à correção, sem alterar o produto.
 await c.db.prepare("UPDATE doc_documentos SET origem='ENVIO_TITULAR' WHERE id=?1").bind(h.id).run();await c.db.prepare("UPDATE dip_processo_documentos SET origem='PEDIDO' WHERE documento_id=?1").bind(h.id).run();await c.db.prepare("INSERT INTO col_documentos(solicitacao_id,versao,tipo_codigo,ordem,documento_id,origem) VALUES(?1,1,?2,3,?3,'ENVIADO')").bind(c.envio.id,h.tipo_codigo,h.id).run();await c.db.prepare('INSERT INTO doc_solicitacao_documentos(solicitacao_id,documento_id,ordem,ligado_em) VALUES(?1,?2,3,?3)').bind(c.envio.id,h.id,AGORA).run();
 assert.equal((await c.op('DOC.ANEXO.LIBERAR',{documento_id:h.id})).motivo,'FORA_DO_ESCOPO');const r=ok(await c.op('COL.FORMULARIO.ABRIR',{}));assert.equal(r.pedido.anexos.length,2);assert.ok(!r.reutilizaveis.some(x=>x.documento_id===h.id));assert.equal(ok(await c.op('COL.VERSAO.ABRIR',{id:c.envio.id,versao:1},c.quem.equipe)).anexos.length,3);
 ok(await c.op('COL.PEDIDO.CORRIGIR',await corrigir(c,{rg_numero:'RG CORRIGIDO'})));assert.equal((await um(c.db,'SELECT retirado_em FROM dip_processo_documentos WHERE documento_id=?1',h.id)).retirado_em,null);assert.equal(ok(await c.op('COL.VERSAO.ABRIR',{id:c.envio.id,versao:1},c.quem.equipe)).anexos.length,3);assert.equal(ok(await c.op('COL.VERSAO.ABRIR',{id:c.envio.id,versao:2},c.quem.equipe)).anexos.length,2);assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('COL: descrição da divergência fica na versão e na fila; alterar, repetir e limpar conserva as versões anteriores',async t=>{
 const c=await contextoCol(t),d=envioCol();d.dados.divergencia_apontada='Meu nome precisa de conferência.';c.envio=d;ok(await c.op('COL.PEDIDO.ENVIAR',d));assert.equal((await um(c.db,'SELECT identificacao_estado FROM sol_solicitacoes WHERE id=?1',d.id)).identificacao_estado,'PENDENTE');assert.equal((await um(c.db,'SELECT divergencia FROM col_versoes WHERE solicitacao_id=?1',d.id)).divergencia,1);
 assert.equal(ok(await c.op('SOL.IDENTIFICACAO.FILA_CONSULTAR',{pagina:0},c.quem.equipe)).pendentes.find(p=>p.id===d.id).divergencia_apontada,d.dados.divergencia_apontada);
 const cor=await corrigir(c,{divergencia_apontada:'O sobrenome foi digitado de outra forma.'}),execucao=id();ok(await c.op('COL.PEDIDO.CORRIGIR',cor,c.quem.aluno,execucao));assert.equal((await c.op('COL.PEDIDO.CORRIGIR',cor,c.quem.aluno,execucao)).resposta,'REPETICAO');
 assert.equal(ok(await c.op('COL.VERSAO.ABRIR',{id:d.id,versao:1},c.quem.equipe)).dados.divergencia_apontada,d.dados.divergencia_apontada);assert.equal(ok(await c.op('COL.FORMULARIO.ABRIR',{})).pedido.dados.divergencia_apontada,cor.dados.divergencia_apontada);
 ok(await c.op('COL.PEDIDO.CORRIGIR',await corrigir(c,{divergencia_apontada:'',divergencia:false})));assert.equal(ok(await c.op('COL.FORMULARIO.ABRIR',{})).pedido.dados.divergencia_apontada,'');assert.equal(ok(await c.op('SOL.IDENTIFICACAO.FILA_CONSULTAR',{pagina:0},c.quem.equipe)).pendentes.find(p=>p.id===d.id).divergencia_apontada,'');assert.deepEqual((await sql(c.db,"SELECT revisao,texto FROM sol_textos_restritos WHERE solicitacao_id=?1 AND campo='DIVERGENCIA_APONTADA' ORDER BY revisao",d.id)).map(x=>x.revisao),[1,2]);
});

test('COL: campo de divergência vazio mantém a igualdade do conteúdo antigo e não fabrica nova versão',async t=>{
 const c=await contextoCol(t),d=envioCol();c.envio=d;ok(await c.op('COL.PEDIDO.ENVIAR',d));assert.equal((await c.op('COL.PEDIDO.CORRIGIR',await corrigir(c,{divergencia_apontada:''}))).motivo,'SEM_ALTERACOES');assert.equal((await um(c.db,'SELECT count(*) n FROM col_versoes')).n,1);
});

test('COL: descrição maior que mil caracteres ou de tipo inválido é recusada sem registrar pedido',async t=>{
 const c=await contextoCol(t);for(const valor of ['x'.repeat(1001),123,{texto:'incorreto'}]){const d=envioCol();d.dados.divergencia_apontada=valor;assert.equal((await c.op('COL.PEDIDO.ENVIAR',d)).motivo,'CAMPO_INVALIDO');assert.equal(await um(c.db,'SELECT id FROM sol_solicitacoes WHERE id=?1',d.id),null);}
});
