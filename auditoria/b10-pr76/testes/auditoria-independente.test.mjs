// Provas da auditoria independente da B10. Dados fictícios, banco temporário.
// Não altera a suíte do executor: este arquivo fica fora de tests/estrutura.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import csv from '../../../shared/estrutura/legado-csv.mjs';
import {validarPacote_} from '../../../shared/estrutura/legado-importacao.mjs';
import {contexto,pacote,id,um,sql,P,AGORA} from '../../../tests/estrutura/apoio.mjs';

const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify({resposta:r.resposta,motivo:r.motivo}));return r.resultado;};
const ficha=async(c,d)=>ok(await c.op('EC.ESTRUTURA.CONSULTAR',{id:d})).ficha;
async function importar(c,p=pacote()){
 const v=ok(await c.op('EC.IMPORTACAO.PREVIA',{pacote:p}));
 assert.equal(v.podeGravar,true,JSON.stringify(v.bloqueios));
 ok(await c.op('EC.IMPORTACAO.APLICAR',{id:id(),pacote:p,assinatura:v.assinatura,revisado:false}));
 return v;
}
function linhaCsv(extra){
 const base=['47012 - Psicologia','100 - Psicologia - Bacharelado','470120100262','PSA9001','Disciplina fictícia','4','0','60 (1.5%)','60','0','0','0','Obrigatórias','1','','','',''];
 return Object.assign(base,extra);
}
const cabecalho='Curso;Complemento;Currículo;Disciplina;Nome;Créditos aula;Créditos trabalho;AAC;CH;CE;CP;AACC;Tipo;Período ideal;Tipo de requisito;Disciplina requisito;Versão;Nome';

test('AUD: notação com ponto, aspas abertas e zero de CH não são aceitos como currículo válido',()=>{
 const cientifico=cabecalho+'\n'+linhaCsv({2:'4.7012E+11'}).join(';');
 const lido=csv.lerTexto(cientifico,{arquivo:'excel-ponto.csv'});
 assert.equal(lido.avisos.some(a=>a.nivel==='erro'),true);
 assert.throws(()=>validarPacote_(lido));
 const aberto=cabecalho+'\n'+'47012 - Psicologia;100 - Bacharelado;"470120100262;PSA9001;nome sem fechar';
 const mal=csv.lerTexto(aberto,{arquivo:'aspas.csv'});
 assert.equal(mal.avisos.some(a=>a.nivel==='erro')||mal.disciplinas.length===0,true);
 const zero=cabecalho+'\n'+linhaCsv({8:'0'}).join(';');
 const z=validarPacote_(csv.lerTexto(zero,{arquivo:'zero.csv'}));
 assert.equal(z.disciplinas[0].ch,0);
 const vazio=cabecalho+'\n'+linhaCsv({8:''}).join(';');
 assert.equal(csv.lerTexto(vazio,{arquivo:'vazio.csv'}).avisos.some(a=>a.nivel==='erro'),true);
});

test('AUD: catálogo altera a carga horária efetiva ao mudar créditos e recusa crédito aceito pela estrutura',async t=>{
 const c=await contexto(t),p=pacote();
 await importar(c,p);
 let f=ok(await c.op('EC.ESTRUTURA.CONSULTAR',{})).disciplinas[0];
 ok(await c.op('EC.ESTRUTURA.SALVAR',{id:f.id,versao:f.versao,campos:{ch_total:47,nome:'Nome da estrutura'}}));
 f=await ficha(c,f.id);
 assert.equal(f.ch_total,47);
 assert.equal((await um(c.db,'SELECT ch_total FROM ec_disciplinas WHERE id=?1',f.id)).ch_total,60);
 const catalogo=ok(await c.op('EC.DISCIPLINAS.CONSULTAR',{id:f.id}));
 assert.equal(catalogo.ch_total,47);
 const mesmo={id:f.id,versao:catalogo.versao,codigo:catalogo.codigo,nome:'Nome só pelo catálogo',universo:catalogo.universo,departamento:catalogo.departamento,creditos_aula:catalogo.creditos_aula,creditos_trabalho:catalogo.creditos_trabalho,situacao:catalogo.situacao,link_jupiter:null,codigos_anteriores:[]};
 ok(await c.op('EC.DISCIPLINA.SALVAR',mesmo));
 assert.equal((await ficha(c,f.id)).ch_total,47,'alterar o nome no catálogo não deveria trocar a carga horária');
 const atual=await ficha(c,f.id);
 const troca={...mesmo,versao:atual.versao,nome:atual.nome,creditos_aula:3};
 ok(await c.op('EC.DISCIPLINA.SALVAR',troca));
 const depois=await ficha(c,f.id);
 assert.equal(depois.creditos_aula,3);
 assert.equal(depois.ch_total,45,'o catálogo gravou a conta dos créditos por cima da carga horária 47');
 assert.equal((await um(c.db,'SELECT ch_total FROM ec_disciplinas WHERE id=?1',f.id)).ch_total,60);
 ok(await c.op('EC.ESTRUTURA.SALVAR',{id:f.id,versao:depois.versao,campos:{creditos_aula:100,ch_total:47}}));
 const ampla=await ficha(c,f.id);
 assert.equal(ampla.creditos_aula,100);
 const vista=ok(await c.op('EC.DISCIPLINAS.CONSULTAR',{id:f.id}));
 const recusa=await c.op('EC.DISCIPLINA.SALVAR',{id:f.id,versao:vista.versao,codigo:vista.codigo,nome:'Nome que o catálogo não consegue gravar',universo:vista.universo,departamento:vista.departamento,creditos_aula:100,creditos_trabalho:0,situacao:vista.situacao,link_jupiter:null,codigos_anteriores:[]});
 assert.equal(recusa.motivo,'CREDITOS_INVALIDOS');
 assert.equal((await ficha(c,f.id)).nome,'Nome só pelo catálogo');
});

test('AUD: curso atendido preenchido na ficha da estrutura desfaz a gravação inteira',async t=>{
 const c=await contexto(t);
 await importar(c);
 let f=ok(await c.op('EC.ESTRUTURA.CONSULTAR',{})).disciplinas[0];
 const antes=f.versao;
 const r=await c.op('EC.ESTRUTURA.SALVAR',{id:f.id,versao:f.versao,campos:{nome:'Não deve gravar',curso_atendido:'Curso fictício atendido',observacao_grade:'Também não'}});
 assert.equal(r.resposta,'FALHA',JSON.stringify({resposta:r.resposta,motivo:r.motivo}));
 f=await ficha(c,f.id);
 assert.equal(f.nome,'Disciplina fictícia');
 assert.equal(f.observacao_grade,null);
 assert.equal(f.versao,antes);
 const outra={id:'disc_'+id(),versao:0,novo_codigo:'PSC9009',campos:{nome:'Outro curso fictício',curso_atendido:'Curso fictício atendido',observacao_interna:'Nota interna fictícia'}};
 ok(await c.op('EC.ESTRUTURA.SALVAR',outra));
 const g=await ficha(c,outra.id);
 assert.equal(g.curso_atendido,'Curso fictício atendido');
 assert.equal(g.universo,'IP_PARA_OUTRAS');
});

test('AUD: preparação separa os seis grupos, omite nota interna e preserva habilitação de fora do arquivo',async t=>{
 const c=await contexto(t),p=pacote();
 p.curriculos.push({codigo:'470120000262',habilitacao:'0',habilitacaoNome:'Psicólogo',ano:2026,semestre:2,aacHoras:60});
 p.vinculos.push({curriculo:'470120000262',disciplina:'PSA9001',tipo:'OPTATIVA_LIVRE',periodoIdeal:4});
 p.disciplinas.push({codigo:'4700001',nome:'Interdepartamental fictícia',creditosAula:2,creditosTrabalho:0,ch:30,ce:0,cp:0,atpa:0,naoConfirmados:[]});
 p.vinculos.push({curriculo:'470120100262',disciplina:'4700001',tipo:'OPTATIVA_ELETIVA',periodoIdeal:1});
 p.disciplinas.push({codigo:'0420130',nome:'Numérica fictícia',creditosAula:1,creditosTrabalho:0,ch:15,ce:0,cp:0,atpa:0,naoConfirmados:[]});
 p.vinculos.push({curriculo:'470120100262',disciplina:'0420130',tipo:'OBRIGATORIA',periodoIdeal:1});
 await importar(c,p);
 let f=ok(await c.op('EC.ESTRUTURA.CONSULTAR',{})).disciplinas.find(d=>d.codigo==='PSA9001');
 ok(await c.op('EC.ESTRUTURA.SALVAR',{id:f.id,versao:f.versao,campos:{observacao_grade:'Para a grade',observacao_interna:'Nota interna fictícia'}}));
 f=await ficha(c,f.id);
 ok(await c.op('EC.DISCIPLINAS.MARCAR',{acao:'SELECIONAR',itens:(await sql(c.db,"SELECT id,versao FROM ec_disciplinas WHERE codigo IN ('PSA9001','4700001','0420130')"))}));
 const manual={id:'disc_'+id(),versao:0,novo_codigo:'PSC9008',campos:{nome:'PSC fictícia',semestre_oferecimento:'PRIMEIRO',observacao_interna:'Nota interna de outro curso'},adicionar_grade:true};
 ok(await c.op('EC.ESTRUTURA.SALVAR',manual));
 ok(await c.op('EC.CONFIGURACAO.SALVAR',{ano:2027,semestre:1,versao:1}));
 const prev=ok(await c.op('EC.PREPARACAO.PREVIA',{}));
 const texto=JSON.stringify(prev);
 assert.equal(texto.includes('Nota interna fictícia'),false);
 assert.equal(texto.includes('Nota interna de outro curso'),false);
 assert.equal(texto.includes('Para a grade'),true);
 assert.deepEqual(Object.keys(prev.grupos).sort(),['INTER','OUTRAS','PSA','PSC','PSE','PST']);
 assert.deepEqual(prev.grupos.PSA.map(d=>d.codigo),['PSA9001']);
 assert.deepEqual(prev.grupos.INTER.map(d=>d.codigo),['4700001']);
 assert.deepEqual(prev.grupos.OUTRAS.map(d=>d.codigo),['0420130']);
 assert.deepEqual(prev.grupos.PSC.map(d=>d.codigo),['PSC9008']);
 assert.equal(prev.grupos.PSC[0].tipo,null);
 assert.equal(prev.grupos.PSA[0].nome_completo.includes('Para a grade'),true);
 const soBacharelado=pacote();
 soBacharelado.disciplinas[0].nome='Nome reimportado';
 await importar(c,soBacharelado);
 const ofertas=await sql(c.db,"SELECT curriculo_codigo,tipo,periodo_ideal FROM ec_ofertas WHERE disciplina_id=?1 ORDER BY curriculo_codigo",f.id);
 assert.deepEqual(ofertas.map(o=>o.curriculo_codigo),['470120000262','470120100262']);
 assert.equal(ofertas.find(o=>o.curriculo_codigo==='470120000262').tipo,'LIVRE');
 const deNovo=await ficha(c,f.id);
 assert.equal(deNovo.observacao_interna,'Nota interna fictícia');
 assert.equal(deNovo.selecionada_para_grade,1);
 assert.equal((await um(c.db,'SELECT nome FROM ec_disciplinas WHERE id=?1',f.id)).nome,'Nome reimportado');
 assert.equal(deNovo.nome,'Nome reimportado');
});

test('AUD: zero de carga horária permanece zero; repetição divergente não grava de novo; recibo de revisão tem validade',async t=>{
 const c=await contexto(t),p=pacote();
 await importar(c,p);
 let f=ok(await c.op('EC.ESTRUTURA.CONSULTAR',{})).disciplinas[0];
 ok(await c.op('EC.ESTRUTURA.SALVAR',{id:f.id,versao:f.versao,campos:{ch_total:0}}));
 f=await ficha(c,f.id);
 assert.equal(f.ch_total,0);
 assert.equal((await um(c.db,'SELECT ch_total FROM ec_vw_disciplinas_efetivas WHERE id=?1',f.id)).ch_total,0);
 const v=ok(await c.op('EC.IMPORTACAO.PREVIA',{pacote:p}));
 const dados={id:id(),pacote:p,assinatura:v.assinatura,revisado:false},exec=id();
 ok(await c.op('EC.IMPORTACAO.APLICAR',dados,c.quem.equipe,exec));
 const repetida=await c.op('EC.IMPORTACAO.APLICAR',dados,c.quem.equipe,exec);
 assert.equal(repetida.resposta,'REPETICAO');
 const outra={...dados,pacote:{...p,origem:{...p.origem,arquivo:'outro-nome.csv'}}};
 const divergente=await c.op('EC.IMPORTACAO.APLICAR',outra,c.quem.equipe,exec);
 assert.equal(divergente.motivo,'CONTEUDO_DIVERGENTE');
 assert.equal((await um(c.db,'SELECT count(*) n FROM ec_importacoes')).n,2);
 const pdf={...p,origem:{formato:'pdf',leitura:'ocr',arquivo:'ocr-ficticio.pdf'},disciplinas:[{...p.disciplinas[0],ext:8,versao:2,versaoOrigem:'pdf',naoConfirmados:[]}]};
 const vo=ok(await c.op('EC.IMPORTACAO.PREVIA',{pacote:pdf}));
 assert.equal(vo.revisao.necessaria,true);
 ok(await c.op('EC.IMPORTACAO.REVISAO',{pacote:pdf,assinatura:vo.assinatura,pagina:0}));
 const recibo=await um(c.db,'SELECT entregue_em,expira_em FROM ec_revisao_paginas');
 assert.match(recibo.entregue_em,/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d+Z$/);
 assert.match(recibo.expira_em,/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
 const entregue=Date.parse(recibo.entregue_em),expira=Date.parse(recibo.expira_em);
 assert.equal(Number.isNaN(entregue)||Number.isNaN(expira),false,JSON.stringify(recibo));
 assert.ok(expira-entregue>=6*60*60*1000-2000&&expira-entregue<=6*60*60*1000+2000,JSON.stringify(recibo));
 const msgs=await um(c.db,"SELECT count(*) n FROM int_tarefas WHERE tipo_codigo LIKE 'GMAIL%'");
 const sols=await um(c.db,'SELECT count(*) n FROM sol_solicitacoes');
 assert.equal(msgs.n,0);
 assert.equal(sols.n,0);
});

test('AUD: conta de setor, leitor e menu do catálogo não atravessam a permissão da estrutura',async t=>{
 const c=await contexto(t,{real:true});
 const unidade=(await um(c.db,"SELECT id FROM ins_unidades WHERE sigla='DFT'")).id;
 await c.db.prepare("UPDATE ace_identidades SET unidade_id=?1,vinculacao='MANUAL' WHERE pessoa_id IS NULL").bind(unidade).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,unidade_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'ec','ADMINISTRADOR',?3,?3,?4)").bind(id(),unidade,AGORA,P.EQUIPE).run();
 await c.db.prepare("INSERT INTO ace_portal_acessos(id,unidade_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES(?1,?2,?3,?4,?5)").bind(id(),unidade,'{"estrutura":2,"disciplinas":2}',AGORA,P.EQUIPE).run();
 const p=pacote();
 const setor=await c.op('EC.IMPORTACAO.PREVIA',{pacote:p},c.quem.sem);
 assert.notEqual(setor.resposta,'SUCESSO');
 assert.ok(['ACESSO_NAO_LIBERADO','CONTA_DE_SETOR'].includes(setor.motivo),JSON.stringify(setor));
 assert.equal((await c.op('EC.ESTRUTURA.CONSULTAR',{},c.quem.sem)).resposta,'SUCESSO');
 assert.equal((await c.op('EC.IMPORTACAO.PREVIA',{pacote:p},c.quem.leitor)).resposta,'NEGADO');
 assert.equal((await c.op('EC.PREPARACAO.PREVIA',{},c.quem.leitor)).resposta,'NEGADO');
 assert.equal((await c.op('EC.ESTRUTURA.SALVAR',{id:'disc_'+id(),versao:0,novo_codigo:'PST9009',campos:{nome:'Sem permissão'}},c.quem.sem)).resposta,'NEGADO');
 await c.db.prepare("UPDATE ace_portal_acessos SET regras_json='{\"disciplinas\":2}' WHERE pessoa_id=?1").bind(P.EQUIPE).run();
 assert.equal((await c.op('EC.IMPORTACAO.PREVIA',{pacote:p})).motivo,'ACESSO_NAO_LIBERADO');
 assert.equal((await c.op('EC.DISCIPLINAS.CONSULTAR',{})).resposta,'SUCESSO');
 await c.db.prepare("UPDATE ace_portal_acessos SET regras_json='{\"estrutura\":2}' WHERE pessoa_id=?1").bind(P.EQUIPE).run();
 assert.equal((await c.op('EC.DISCIPLINAS.CONSULTAR',{})).motivo,'ACESSO_NAO_LIBERADO');
 ok(await c.op('EC.IMPORTACAO.PREVIA',{pacote:p}));
});
