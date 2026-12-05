// Regressão dos achados B10-AUD-001 e B10-AUD-002. Dados fictícios.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cargaNaGravacaoDoCatalogo,creditoAceitoNaFicha} from '../../shared/disciplinas.mjs';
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
 return {id:vista.id,versao:vista.versao,codigo:vista.codigo,nome:vista.nome,universo:vista.universo,departamento:vista.departamento,creditos_aula:vista.creditos_aula,creditos_trabalho:vista.creditos_trabalho,situacao:vista.situacao,link_jupiter:null,codigos_anteriores:[],...extra};
}

test('B10-AUD-001: carga derivada acompanha o crédito; carga própria e crédito legado não se perdem',async t=>{
 assert.deepEqual(cargaNaGravacaoDoCatalogo(60,{aula:4,trabalho:0},{aula:3,trabalho:0}),{ch:45,recalcular:true});
 assert.deepEqual(cargaNaGravacaoDoCatalogo(47,{aula:4,trabalho:0},{aula:3,trabalho:0}),{ch:47,recalcular:false});
 assert.equal(creditoAceitoNaFicha(100,100),true);
 assert.equal(creditoAceitoNaFicha(100,4),false);
 assert.equal(creditoAceitoNaFicha(100,undefined),false);
 const c=await contexto(t);
 let f=await importar(c);
 const vistaInicial=ok(await c.op('EC.DISCIPLINAS.CONSULTAR',{id:f.id}));
 ok(await c.op('EC.DISCIPLINA.SALVAR',salvarCatalogo(vistaInicial,{creditos_aula:3})));
 f=await ficha(c,f);
 assert.equal(f.creditos_aula,3);
 assert.equal(f.ch_total,45,'carga que era a conta dos créditos acompanha a troca');
 ok(await c.op('EC.ESTRUTURA.SALVAR',{id:f.id,versao:f.versao,campos:{creditos_aula:4,ch_total:47,nome:'Nome da estrutura'}}));
 f=await ficha(c,f);
 assert.equal(f.ch_total,47);
 assert.equal((await um(c.db,'SELECT ch_total FROM ec_disciplinas WHERE id=?1',f.id)).ch_total,60);
 let catalogo=ok(await c.op('EC.DISCIPLINAS.CONSULTAR',{id:f.id}));
 assert.equal(catalogo.ch_total,47);
 ok(await c.op('EC.DISCIPLINA.SALVAR',salvarCatalogo(catalogo,{nome:'Nome só pelo catálogo'})));
 assert.equal((await ficha(c,f.id)).ch_total,47);
 f=await ficha(c,f);
 catalogo=ok(await c.op('EC.DISCIPLINAS.CONSULTAR',{id:f.id}));
 ok(await c.op('EC.DISCIPLINA.SALVAR',salvarCatalogo(catalogo,{creditos_aula:3})));
 f=await ficha(c,f);
 assert.equal(f.creditos_aula,3);
 assert.equal(f.ch_total,47,'trocar o crédito no catálogo não apaga a carga gravada pela estrutura');
 assert.equal((await um(c.db,'SELECT ch_total FROM ec_disciplinas WHERE id=?1',f.id)).ch_total,60);
 ok(await c.op('EC.ESTRUTURA.SALVAR',{id:f.id,versao:f.versao,campos:{creditos_aula:100,ch_total:47}}));
 f=await ficha(c,f);
 assert.equal(f.creditos_aula,100);
 const ampla=ok(await c.op('EC.DISCIPLINAS.CONSULTAR',{id:f.id}));
 assert.equal(ampla.creditos_aula,100);
 assert.equal(ampla.ch_total,47);
 const gravado=ok(await c.op('EC.DISCIPLINA.SALVAR',salvarCatalogo(ampla,{nome:'Nome que o catálogo consegue gravar',creditos_aula:100,creditos_trabalho:0})));
 f=await ficha(c,f);
 assert.equal(f.nome,'Nome que o catálogo consegue gravar');
 assert.equal(f.creditos_aula,100);
 assert.equal(f.ch_total,47);
 assert.equal(gravado.versao>ampla.versao,true);
 const recusa=await c.op('EC.DISCIPLINA.SALVAR',salvarCatalogo({...ampla,versao:f.versao,nome:f.nome},{creditos_aula:101}));
 assert.equal(recusa.motivo,'CREDITOS_INVALIDOS');
 assert.equal((await ficha(c,f.id)).nome,'Nome que o catálogo consegue gravar');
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
