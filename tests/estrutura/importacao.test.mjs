import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contexto,pacote,id,um,sql} from './apoio.mjs';
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
async function importar(c,p){const previa=ok(await c.op('EC.IMPORTACAO.PREVIA',{pacote:p}));assert.equal(previa.podeGravar,true,JSON.stringify(previa));return c.op('EC.IMPORTACAO.APLICAR',{id:id(),pacote:p,assinatura:previa.assinatura,revisado:false});}
test('B10: prévia não altera o catálogo; confirmação é atômica e conserva currículo e disciplina',async t=>{
 const c=await contexto(t),p=pacote(),previa=ok(await c.op('EC.IMPORTACAO.PREVIA',{pacote:p}));
 assert.match(previa.assinatura,/^[0-9a-f]{64}$/);assert.equal(previa.totais.novas,1);assert.equal((await um(c.db,'SELECT count(*) n FROM ec_disciplinas')).n,0);
 const d={id:id(),pacote:p,assinatura:previa.assinatura,revisado:false},exec=id();ok(await c.op('EC.IMPORTACAO.APLICAR',d,c.quem.equipe,exec));
 assert.equal((await c.op('EC.IMPORTACAO.APLICAR',d,c.quem.equipe,exec)).resposta,'REPETICAO');assert.equal((await um(c.db,'SELECT count(*) n FROM ec_importacoes')).n,1);
 assert.equal((await um(c.db,'SELECT codigo FROM ec_curriculos')).codigo,'470120100262');assert.equal((await um(c.db,'SELECT creditos_total FROM ec_disciplinas')).creditos_total,4);assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});
test('B10: falha em qualquer etapa desfaz todas as escritas da importação',async t=>{
 const c=await contexto(t);await c.db.exec("CREATE TRIGGER falha_b10 BEFORE INSERT ON ec_importacoes BEGIN SELECT RAISE(ABORT,'falha local'); END;");
 const r=await importar(c,pacote());assert.equal(r.resposta,'FALHA');assert.equal((await um(c.db,'SELECT count(*) n FROM ec_disciplinas')).n,0);assert.equal((await um(c.db,'SELECT count(*) n FROM ec_curriculos')).n,0);
});
test('B10: pacote alterado e base alterada depois da prévia não são aplicados',async t=>{
 const c=await contexto(t),p=pacote(),v=ok(await c.op('EC.IMPORTACAO.PREVIA',{pacote:p}));p.disciplinas[0].nome='Alteração após prévia';
 assert.equal((await c.op('EC.IMPORTACAO.APLICAR',{id:id(),pacote:p,assinatura:v.assinatura,revisado:false})).motivo,'PREVIA_DESATUALIZADA');ok(await importar(c,p));
 assert.equal((await c.op('EC.IMPORTACAO.APLICAR',{id:id(),pacote:p,assinatura:v.assinatura,revisado:false})).motivo,'PREVIA_DESATUALIZADA');
});
test('B10: leitor e aluno não importam; permissão do menu Estrutura é conferida separadamente do Catálogo',async t=>{
 const c=await contexto(t,{real:true}),p=pacote();assert.equal((await c.op('EC.IMPORTACAO.PREVIA',{pacote:p},c.quem.leitor)).resposta,'NEGADO');assert.equal((await c.op('EC.IMPORTACAO.PREVIA',{pacote:p},c.quem.aluno)).resposta,'NEGADO');ok(await importar(c,p));assert.equal((await c.op('EC.DISCIPLINAS.CONSULTAR',{},c.quem.equipe)).motivo,'ACESSO_NAO_LIBERADO');
});
