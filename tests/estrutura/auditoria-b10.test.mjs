// Regressão dos achados B10-AUD-001 e B10-AUD-002, com a faixa decidida em 05/12/2026.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validarEdicao} from '../../shared/estrutura/ficha.mjs';
import {contexto,pacote,id,um} from './apoio.mjs';

const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify({resposta:r.resposta,motivo:r.motivo}));return r.resultado;};
const ficha=async(c,d)=>ok(await c.op('EC.ESTRUTURA.CONSULTAR',{id:d.id??d})).ficha;
async function importar(c,p=pacote()){
 const v=ok(await c.op('EC.IMPORTACAO.PREVIA',{pacote:p}));
 assert.equal(v.podeGravar,true,JSON.stringify(v.bloqueios));
 ok(await c.op('EC.IMPORTACAO.APLICAR',{id:id(),pacote:p,assinatura:v.assinatura,revisado:false}));
 return ok(await c.op('EC.ESTRUTURA.CONSULTAR',{})).disciplinas[0];
}
function salvarCatalogo(vista,extra={}){
 return {id:vista.id,versao:vista.versao,codigo:vista.codigo,nome:vista.nome,universo:vista.universo,departamento:vista.departamento,situacao:vista.situacao,link_jupiter:null,codigos_anteriores:[],...extra};
}

test('B10: catálogo não grava crédito nem carga; a Estrutura aceita 99, recusa 100 alterado e conserva legado e 47 h',async t=>{
 assert.equal(validarEdicao({id:'disc_00000000-0000-4000-8000-000000000001',versao:1,campos:{creditos_aula:99}}),null);
 assert.equal(validarEdicao({id:'disc_00000000-0000-4000-8000-000000000001',versao:1,campos:{creditos_aula:100}}).motivo,'CREDITOS_FORA_DA_FAIXA');
 assert.equal(validarEdicao({id:'disc_00000000-0000-4000-8000-000000000001',versao:1,campos:{creditos_aula:100,nome:'Nome'}},{gravados:{creditos_aula:100}}),null);
 const c=await contexto(t);
 let f=await importar(c);
 ok(await c.op('EC.ESTRUTURA.SALVAR',{id:f.id,versao:f.versao,campos:{ch_total:47}}));
 f=await ficha(c,f);
 assert.equal(f.ch_total,47);
 assert.equal(f.creditos_aula,4);
 const catalogo=ok(await c.op('EC.DISCIPLINAS.CONSULTAR',{id:f.id}));
 assert.equal(catalogo.ch_total,47);
 assert.equal(catalogo.creditos_aula,4);
 const pedido=ok(await c.op('EC.DISCIPLINA.SALVAR',salvarCatalogo(catalogo,{nome:'Nome só pelo catálogo',creditos_aula:3,creditos_trabalho:1,ch_total:45})));
 assert.equal(pedido.recusa.motivo,'CREDITOS_SO_NA_ESTRUTURA');
 assert.deepEqual(pedido.recusa.campos,['creditos_aula','creditos_trabalho','ch_total']);
 f=await ficha(c,f);
 assert.equal(f.nome,'Nome só pelo catálogo');
 assert.equal(f.creditos_aula,4);
 assert.equal(f.creditos_trabalho,0);
 assert.equal(f.ch_total,47,'a carga de 47 h permanece');
 assert.equal((await um(c.db,'SELECT ch_total FROM ec_disciplinas WHERE id=?1',f.id)).ch_total,60);
 ok(await c.op('EC.ESTRUTURA.SALVAR',{id:f.id,versao:f.versao,campos:{creditos_aula:99}}));
 f=await ficha(c,f);
 assert.equal(f.creditos_aula,99);
 assert.equal(f.ch_total,47);
 const recusa=await c.op('EC.ESTRUTURA.SALVAR',{id:f.id,versao:f.versao,campos:{creditos_aula:100,nome:'Não entra'}});
 assert.equal(recusa.motivo,'CREDITOS_FORA_DA_FAIXA');
 f=await ficha(c,f);
 assert.equal(f.creditos_aula,99);
 assert.equal(f.nome,'Nome só pelo catálogo');
 assert.equal(f.ch_total,47);
 await c.db.prepare('UPDATE ec_disciplinas SET creditos_aula=100 WHERE id=?1').bind(f.id).run();
 await c.db.prepare('UPDATE ec_ajustes_disciplina SET creditos_aula=NULL WHERE disciplina_id=?1').bind(f.id).run();
 f=await ficha(c,f);
 assert.equal(f.creditos_aula,100);
 ok(await c.op('EC.ESTRUTURA.SALVAR',{id:f.id,versao:f.versao,campos:{creditos_aula:100,nome:'Nome com crédito legado',observacao_grade:'Observação junto do legado'}}));
 f=await ficha(c,f);
 assert.equal(f.creditos_aula,100);
 assert.equal(f.nome,'Nome com crédito legado');
 assert.equal(f.observacao_grade,'Observação junto do legado');
 assert.equal(f.ch_total,47);
});

test('B10-AUD-002: curso atendido fora do universo permitido não desfaz o resto da ficha',async t=>{
 const c=await contexto(t);
 await importar(c);
 let f=ok(await c.op('EC.ESTRUTURA.CONSULTAR',{})).disciplinas[0];
 const antes=f.versao;
 const r=await c.op('EC.ESTRUTURA.SALVAR',{id:f.id,versao:f.versao,campos:{nome:'Nome que permanece',curso_atendido:'Curso fictício atendido',observacao_grade:'Observação que permanece'}});
 assert.equal(r.resposta,'SUCESSO',JSON.stringify({resposta:r.resposta,motivo:r.motivo}));
 assert.deepEqual(r.resultado.recusa,{campo:'curso_atendido',motivo:'CURSO_ATENDIDO_SO_IP_PARA_OUTRAS'});
 f=await ficha(c,f.id);
 assert.equal(f.nome,'Nome que permanece');
 assert.equal(f.observacao_grade,'Observação que permanece');
 assert.equal(f.curso_atendido,null);
 assert.equal(f.versao>antes,true);
 const outra={id:'disc_'+id(),versao:0,novo_codigo:'PSC9009',campos:{nome:'Outro curso fictício',curso_atendido:'Curso fictício atendido',observacao_interna:'Nota interna fictícia'}};
 ok(await c.op('EC.ESTRUTURA.SALVAR',outra));
 const g=await ficha(c,outra.id);
 assert.equal(g.curso_atendido,'Curso fictício atendido');
 assert.equal(g.universo,'IP_PARA_OUTRAS');
 assert.equal(g.observacao_interna,'Nota interna fictícia');
});
