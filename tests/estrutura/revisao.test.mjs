import {test} from 'node:test';import assert from 'node:assert/strict';
import {contexto,pacote,id,um,sql,P,AGORA} from './apoio.mjs';import {parSintetico} from './legado/pacotes_sinteticos.cjs';
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
const previa=async(c,p)=>ok(await c.op('EC.IMPORTACAO.PREVIA',{pacote:p}));
async function aplicar(c,p){const v=await previa(c,p);assert.equal(v.podeGravar,true,JSON.stringify(v));return ok(await c.op('EC.IMPORTACAO.APLICAR',{id:id(),pacote:p,assinatura:v.assinatura,revisado:false}));}
test('B10 OCR: 1.102 valores e doze páginas completas, recibos da mesma conta, confirmação e registro sem corte',{timeout:120000},async t=>{
 const c=await contexto(t),p=parSintetico(pacote(),551);await aplicar(c,p.csv);const v=await previa(c,p.pdfOcr);assert.equal(v.revisao.total,1102);assert.equal(v.revisao.necessaria,true);
 const dados={id:id(),pacote:p.pdfOcr,assinatura:v.assinatura,revisado:false};assert.equal((await c.op('EC.IMPORTACAO.APLICAR',dados)).motivo,'REVISAO_PENDENTE');dados.revisado=true;assert.equal((await c.op('EC.IMPORTACAO.APLICAR',dados)).motivo,'REVISAO_INCOMPLETA');
 const entregues=[];for(let pagina=0;pagina<12;pagina++){const r=ok(await c.op('EC.IMPORTACAO.REVISAO',{pacote:p.pdfOcr,assinatura:v.assinatura,pagina}));assert.equal(r.pagina,pagina);assert.equal(r.paginas,12);entregues.push(...r.itens);}
 assert.equal(entregues.length,1102);assert.equal(new Set(entregues.map(x=>x.codigo+'|'+x.campo)).size,1102);
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'ec','ADMINISTRADOR',?3,?3,?4)").bind(id(),P.GESTOR,AGORA,P.EQUIPE).run();
 assert.equal((await c.op('EC.IMPORTACAO.APLICAR',dados,c.quem.gestor)).motivo,'REVISAO_INCOMPLETA');ok(await c.op('EC.IMPORTACAO.APLICAR',dados));
 const livro=(await sql(c.db,'SELECT conteudo FROM ec_importacao_partes WHERE importacao_id=?1 ORDER BY numero',dados.id)).map(x=>x.conteudo).join('');assert.equal(JSON.parse(livro).revisao.itens.length,1102);assert.equal((await um(c.db,'SELECT valores_revisados FROM ec_importacoes WHERE id=?1',dados.id)).valores_revisados,1102);assert.equal((await um(c.db,'SELECT count(*) n FROM ec_disciplinas')).n,551);assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});
test('B10 OCR: número incerto não define estrutura; revisão expirada ou pacote alterado não aplica',async t=>{
 const c=await contexto(t),{csv,pdfOcr}=parSintetico(pacote(),1);pdfOcr.disciplinas[0].naoConfirmados=['creditosAula'];let v=await previa(c,pdfOcr);assert.equal(v.podeGravar,false);assert.equal((await um(c.db,'SELECT count(*) n FROM ec_disciplinas')).n,0);
 await aplicar(c,csv);pdfOcr.disciplinas[0].naoConfirmados=[];v=await previa(c,pdfOcr);ok(await c.op('EC.IMPORTACAO.REVISAO',{pacote:pdfOcr,assinatura:v.assinatura,pagina:0}));await c.db.exec("UPDATE ec_revisao_paginas SET expira_em='2000-01-01T00:00:00.000Z'");assert.equal((await c.op('EC.IMPORTACAO.APLICAR',{id:id(),pacote:pdfOcr,assinatura:v.assinatura,revisado:true})).motivo,'REVISAO_INCOMPLETA');
 pdfOcr.disciplinas[0].ext=2;assert.equal((await c.op('EC.IMPORTACAO.REVISAO',{pacote:pdfOcr,assinatura:v.assinatura,pagina:0})).motivo,'PREVIA_DESATUALIZADA');
});
test('B10: PDF complementa números e nome sem sobrepor CSV; grupos OU do PDF sobrevivem ao CSV seguinte',async t=>{
 const c=await contexto(t),p=pacote();p.requisitos=[{curriculo:'470120100262',disciplina:'PSA9001',requisito:'PSA9002',tipo:'Requisito',grupo:null,versao:1,nome:'Pré-requisito fictício'},{curriculo:'470120100262',disciplina:'PSA9001',requisito:'PSA9003',tipo:'Requisito',grupo:null,versao:1,nome:'Outra alternativa'}];await aplicar(c,p);
 const pdf=structuredClone(p);pdf.origem={formato:'pdf',leitura:'texto',arquivo:'complemento.pdf',paginas:1};pdf.disciplinas[0].nome='Nome truncado';pdf.disciplinas[0].creditosAula=5;pdf.disciplinas[0].ch=75;pdf.disciplinas[0].ext=15;pdf.requisitos.forEach(r=>r.grupo=1);await aplicar(c,pdf);
 let d=await um(c.db,"SELECT * FROM ec_disciplinas WHERE codigo='PSA9001'");assert.equal(d.nome,'Disciplina fictícia');assert.equal(d.creditos_aula,4);assert.equal(d.ext_extensao,15);await aplicar(c,p);assert.deepEqual((await sql(c.db,'SELECT grupo,relacao FROM ec_requisitos')).map(x=>[x.grupo,x.relacao]),[[1,'OU'],[1,'OU']]);
});
test('B10: sucessão de currículo preserva ID, seleção e lista ajustada antiga; currículo anterior não volta',async t=>{
 const c=await contexto(t),p=pacote();await aplicar(c,p);let f=ok(await c.op('EC.ESTRUTURA.CONSULTAR',{})).disciplinas[0];ok(await c.op('EC.ESTRUTURA.SALVAR',{id:f.id,versao:f.versao,campos:{nome:'Ajustado'},oferta:[{curriculo_codigo:p.curriculos[0].codigo,tipo:'ELETIVA',periodo_ideal:2}]}));f=ok(await c.op('EC.ESTRUTURA.CONSULTAR',{id:f.id})).ficha;ok(await c.op('EC.DISCIPLINAS.MARCAR',{acao:'SELECIONAR',itens:[{id:f.id,versao:f.versao}]}));
 const novo=structuredClone(p),cod='470120100271';novo.curriculos[0]={...novo.curriculos[0],codigo:cod,ano:2027,semestre:1};novo.vinculos[0].curriculo=cod;await aplicar(c,novo);const atual=ok(await c.op('EC.ESTRUTURA.CONSULTAR',{id:f.id})).ficha;
 assert.equal(atual.id,f.id);assert.equal(atual.nome,'Ajustado');assert.equal(atual.selecionada_para_grade,1);assert.equal(atual.oferta.ofertas[0].curriculo_codigo,cod);assert.equal(atual.oferta.ofertas[0].tipo,'ELETIVA');assert.equal(atual.oferta_guardada[0].curriculo_codigo,'470120100262');assert.equal((await um(c.db,"SELECT substituido_por_codigo FROM ec_curriculos WHERE codigo='470120100262'")).substituido_por_codigo,cod);
 assert.equal((await previa(c,p)).podeGravar,false);
});
test('B10: revogação após preparação e mudança de base recusam o mesmo plano no batch',async t=>{
 const c=await contexto(t),p=pacote(),v=await previa(c,p),dados={id:id(),pacote:p,assinatura:v.assinatura,revisado:false};let prep=await c.servico.preparar('EC.IMPORTACAO.APLICAR',{identidade:c.quem.equipe,execucao_id:id(),dados});assert.ok(prep.plano);await c.db.prepare("UPDATE ace_atribuicoes SET revogada_em=?1,revogada_por_pessoa_id=?2,motivo_revogacao='Ensaio de revogação local' WHERE modulo_codigo='ec' AND pessoa_id=?2").bind(AGORA,P.EQUIPE).run();const r=await c.servico.executar(prep.plano);assert.equal(r.resposta,'NEGADO');assert.equal((await um(c.db,'SELECT count(*) n FROM ec_disciplinas')).n,0);
});
