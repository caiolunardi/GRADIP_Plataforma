import {test} from 'node:test';import assert from 'node:assert/strict';
import {contexto,pacote,id,um,sql} from './apoio.mjs';
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
async function importar(c,p=pacote()){const v=ok(await c.op('EC.IMPORTACAO.PREVIA',{pacote:p}));assert.equal(v.podeGravar,true,JSON.stringify(v));ok(await c.op('EC.IMPORTACAO.APLICAR',{id:id(),pacote:p,assinatura:v.assinatura,revisado:false}));return (await c.op('EC.ESTRUTURA.CONSULTAR',{})).resultado.disciplinas[0];}
const ficha=async(c,d)=>ok(await c.op('EC.ESTRUTURA.CONSULTAR',{id:d.id})).ficha;
async function salvar(c,d,campos,extra={}){const f=await ficha(c,d);return c.op('EC.ESTRUTURA.SALVAR',{id:d.id,versao:f.versao,campos,...extra});}
test('B10: ajustes separados sobrevivem à reimportação; catálogo aluno e equipe usam os mesmos valores',async t=>{
 const c=await contexto(t),d=await importar(c);ok(await salvar(c,d,{nome:'Nome ajustado',creditos_aula:3,ch_total:47,observacao_interna:'Só interna',observacao_grade:'Para a grade'}));
 assert.equal((await um(c.db,'SELECT nome FROM ec_disciplinas')).nome,'Disciplina fictícia');let f=await ficha(c,d);assert.equal(f.nome,'Nome ajustado');assert.equal(f.ch_total,47);
 await importar(c);f=await ficha(c,d);assert.equal(f.nome,'Nome ajustado');assert.equal(f.observacao_grade,'Para a grade');
 const a=ok(await c.op('EC.CATALOGO.CONSULTAR',{codigos:['PSA9001']},c.quem.aluno));assert.equal(a.disciplinas[0].nome,'Nome ajustado');
 const b=ok(await c.op('EC.DISCIPLINAS.CONSULTAR',{id:d.id}));assert.equal(b.nome,f.nome);assert.equal(b.creditos_aula,3);
});
test('B10: retirada explícita de oferta, ajuste do semestre, restauração e seleção persistida',async t=>{
 const c=await contexto(t),d=await importar(c);ok(await salvar(c,d,{}, {oferta:[]}));let f=await ficha(c,d);assert.deepEqual(f.oferta.ofertas,[]);assert.equal(f.semestre_efetivo,null);
 let r=await c.op('EC.DISCIPLINAS.MARCAR',{itens:[{id:f.id,versao:f.versao}],acao:'SELECIONAR'});assert.equal(r.resposta,'SUCESSO');assert.equal(r.resultado.alteradas,0);assert.equal(r.resultado.recusadas[0].motivo,'SEMESTRE_NAO_INFORMADO');assert.equal((await ficha(c,d)).selecionada_para_grade,0);
 ok(await salvar(c,d,{semestre_oferecimento:'AMBOS'}));f=await ficha(c,d);ok(await c.op('EC.DISCIPLINAS.MARCAR',{itens:[{id:f.id,versao:f.versao}],acao:'SELECIONAR'}));
 assert.equal((await c.op('EC.PREPARACAO.PREVIA',{})).motivo,'PERIODO_NAO_CONFIGURADO');ok(await c.op('EC.CONFIGURACAO.SALVAR',{ano:2027,semestre:2,versao:1}));
 const prev=ok(await c.op('EC.PREPARACAO.PREVIA',{}));assert.equal(prev.total,1);assert.equal(prev.publicacao_disponivel,false);
 ok(await salvar(c,d,{}, {restaurar:true}));f=await ficha(c,d);assert.equal(f.oferta.ofertas.length,1);assert.equal(f.semestre_efetivo,'PRIMEIRO');assert.equal(ok(await c.op('EC.PREPARACAO.PREVIA',{})).total,0);
});
test('B10: leitor não vê excluídas, aluno não entra e versão antiga não grava',async t=>{
 const c=await contexto(t,{real:true}),d=await importar(c),f=await ficha(c,d);ok(await c.op('EC.DISCIPLINAS.MARCAR',{itens:[{id:f.id,versao:f.versao}],acao:'EXCLUIR'}));
 const l=ok(await c.op('EC.ESTRUTURA.CONSULTAR',{id:d.id},c.quem.leitor));assert.equal(l.editar,false);assert.equal(l.ficha,null);
 assert.equal((await c.op('EC.ESTRUTURA.CONSULTAR',{},c.quem.aluno)).resposta,'NEGADO');assert.equal((await c.op('EC.ESTRUTURA.SALVAR',{id:f.id,versao:f.versao,campos:{nome:'Outro nome'}})).motivo,'VERSAO_SUPERADA');
});
test('B10: lista por unidade valida linhas, inclui só escolhidas e não reaproveita excluídas nem aliases',async t=>{
 const c=await contexto(t);const texto='Disciplina;Nome;Ativação;Desativação;Tipo;Créditos aula;Créditos trabalho\nPSA9002;Outra fictícia;01/01/2026;;;3.000;0\nPSA9003;Inválida;;;;2abc;0\nPSA9004;Escolha futura;;;;2;0';
 const v=ok(await c.op('EC.LISTA_UNIDADE.PREVIA',{texto,arquivo:'unidade.csv'}));assert.equal(v.novas.length,2);assert.equal(v.totalInvalidas,1);
 ok(await c.op('EC.LISTA_UNIDADE.INCLUIR',{texto,arquivo:'unidade.csv',assinatura:v.assinatura,codigos:['PSA9002']}));const d=await um(c.db,'SELECT * FROM ec_disciplinas');assert.equal(d.ch_total,45);assert.equal(d.universo,'IP_PARA_OUTRAS');assert.equal(d.selecionada_para_grade,0);
 const outra=ok(await c.op('EC.LISTA_UNIDADE.PREVIA',{texto,arquivo:'unidade.csv'}));assert.deepEqual(outra.novas.map(d=>d.codigo),['PSA9004']);assert.equal(outra.conhecidas,1);
 assert.equal((await c.op('EC.LISTA_UNIDADE.INCLUIR',{texto,arquivo:'unidade.csv',assinatura:v.assinatura,codigos:['PSA9004']})).motivo,'PREVIA_DESATUALIZADA');
});
test('B10: cadastro manual, mesma identidade com alias e identidade nova sem reescrever o passado',async t=>{
 const c=await contexto(t),d={id:'disc_'+id(),versao:0,novo_codigo:'PSC9001',campos:{nome:'Manual fictícia',creditos_aula:2,semestre_oferecimento:'PRIMEIRO',observacao_grade:'Observação'}};
 ok(await c.op('EC.ESTRUTURA.SALVAR',d));let f=await ficha(c,d);assert.equal(f.observacao_grade,'Observação');
 ok(await c.op('EC.DISCIPLINA.TROCAR_CODIGO',{id:f.id,versao:f.versao,codigo:'PSC9002',modo:'MESMA'}));f=await ficha(c,d);assert.deepEqual(f.anteriores,['PSC9001']);assert.equal(f.id,d.id);
 const nova='disc_'+id();ok(await c.op('EC.DISCIPLINA.TROCAR_CODIGO',{id:f.id,versao:f.versao,codigo:'PSC9003',modo:'NOVA',nova_id:nova,nome:'Disciplina distinta'}));
 const anterior=await um(c.db,'SELECT * FROM ec_disciplinas WHERE id=?1',d.id);assert.equal(anterior.situacao,'SUBSTITUIDA');assert.equal(anterior.substituida_por_id,nova);assert.equal((await um(c.db,'SELECT codigo FROM ec_disciplinas WHERE id=?1',nova)).codigo,'PSC9003');assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});
test('B10: a ficha do catálogo preserva o Júpiter e mostra o mesmo semestre; cadastro manual compartilhado continua editável',async t=>{
 const c=await contexto(t),d=await importar(c);ok(await salvar(c,d,{semestre_oferecimento:'AMBOS'}));const f=ok(await c.op('EC.DISCIPLINAS.CONSULTAR',{id:d.id}));assert.equal(f.completo.semestre_oferecimento,'AMBOS');
 ok(await c.op('EC.DISCIPLINA.SALVAR',{id:f.id,versao:f.versao,codigo:'PSA9002',nome:'Nome pelo catálogo',universo:f.universo,departamento:f.departamento,creditos_aula:f.creditos_aula,creditos_trabalho:f.creditos_trabalho,situacao:f.situacao,link_jupiter:null,codigos_anteriores:[]}));
 const j=await um(c.db,'SELECT nome,codigo FROM ec_disciplinas WHERE id=?1',d.id);assert.equal(j.nome,'Disciplina fictícia');assert.equal(j.codigo,'PSA9002');const b10=await ficha(c,d);assert.equal(b10.nome,'Nome pelo catálogo');assert.deepEqual(b10.anteriores,['PSA9001']);
 const manual={id:'disc_'+id(),versao:0,codigo:'PSC9003',nome:'Manual do catálogo',universo:'IP',departamento:'PSC',creditos_aula:2,creditos_trabalho:0,situacao:'ATIVA',link_jupiter:null,codigos_anteriores:[]};ok(await c.op('EC.DISCIPLINA.SALVAR',manual));ok(await salvar(c,manual,{semestre_oferecimento:'PRIMEIRO',nome:'Manual editada no B10'}));const comum=await ficha(c,manual);assert.equal(comum.semestre_efetivo,'PRIMEIRO');assert.equal(comum.nome,'Manual editada no B10');assert.equal((await um(c.db,'SELECT semestre_oferecimento FROM ec_disciplinas WHERE id=?1',manual.id)).semestre_oferecimento,null);
});
