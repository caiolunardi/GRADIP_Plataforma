import {test} from 'node:test';
import assert from 'node:assert/strict';
import {criterioDoCampo,novoConjunto,dadosDoConjunto,renderRegras} from '../../src/modules/regras-curriculares.js';
import {renderContagem,habilitacoesDaContagem} from '../../src/modules/contagem-creditos.js';
import {calcularContagem,errosDoConjunto} from '../../shared/regras-curriculares.mjs';

const conjunto={id:'c1',estado:'ATIVO',habilitacao_id:'h1',habilitacao:'Bacharelado <Psicologia>',curriculo_codigo:'470120100991',semestres_minimos:10,semestres_maximos:18,excedente_eletivas_compensa_livres:1,
 requisitos:[{id:'r1',criterio:'ELETIVAS_AULA',rotulo:'Eletivas',campo:'creditosPorTipo.eletivas.aula',operador:'>=',valor:20,unidade:'créditos'},{id:'r2',criterio:'LIVRES_AULA',rotulo:'Livres',campo:'creditosPorTipo.livres.aula',operador:'>=',valor:10,unidade:'créditos'}],
 grupos:[{id:'g1',nome:'Ênfase',tipo:'ONE_OF',valor_minimo:1,disciplinas:[{codigo:'PSA9001'},{codigo:'PSA9002'}]}],
 disciplinas:[{codigo:'PSA9100',nome:'Obrigatória fictícia'}]};

test('RC: critério gerado a partir do campo do histórico',()=>{
 assert.equal(criterioDoCampo('creditosPorTipo.eletivas.aula'),'ELETIVAS_AULA');
 assert.equal(criterioDoCampo('cargaHorariaEstagio'),'CH_ESTAGIO');
 assert.equal(criterioDoCampo(''),'');
});

test('RC: dadosDoConjunto converte a tela no payload e recusa campo inválido',()=>{
 const d={...novoConjunto({habilitacoes:[{id:'7f0c3a52-1b2d-4c3e-9f4a-5b6c7d8e9f01'}]}),curriculo_codigo:'470120100991',semestres_minimos:'10',semestres_maximos:'18',excedente_eletivas_compensa_livres:'1',
  requisitos:[{id:'r1',criterio:'',rotulo:' Eletivas ',campo:'creditosPorTipo.eletivas.aula',operador:'>=',valor:'20,5',unidade:'créditos',obrigatorio:1}],
  disciplinas:[{id:'d1',codigo:' psa 9100 ',tipo:'OBRIGATORIA'}]};
 const {dados,erro}=dadosDoConjunto(d);
 assert.equal(erro,undefined);
 assert.equal(dados.requisitos[0].criterio,'ELETIVAS_AULA');assert.equal(dados.requisitos[0].valor,20.5);assert.equal(dados.requisitos[0].rotulo,'Eletivas');
 assert.equal(dados.disciplinas[0].codigo,'PSA9100');assert.equal(dados.semestres_minimos,10);assert.equal(dados.excedente_eletivas_compensa_livres,1);
 assert.equal(dados.motivo,undefined,'rascunho não leva motivo');
 assert.ok(dadosDoConjunto({...d,semestres_minimos:'dez'}).erro);
 assert.ok(dadosDoConjunto({...d,semestres_minimos:'20'}).erro,'mínimo maior que máximo');
});

test('RC: pendências de um conjunto incompleto',()=>{
 const e=errosDoConjunto({...conjunto,requisitos:[],grupos:[],disciplinas:[],semestres_minimos:null,excedente_eletivas_compensa_livres:null});
 assert.ok(e.length>=2);assert.ok(e.every(x=>typeof x==='string'));
});

test('RC: telas escapam texto cadastrado e não mostram lista sem conta',()=>{
 const html=renderRegras({context:{conjuntos:[{id:'c1',estado:'ATIVO',habilitacao:'<b>X</b>',curriculo_codigo:'470120100991'}],editar:false}});
 assert.ok(!html.includes('<b>X</b>'));assert.ok(html.includes('&lt;b&gt;X&lt;/b&gt;'));assert.ok(!html.includes('Novo conjunto'),'LEITOR não cria');
 assert.ok(renderRegras({}).includes('Entre com sua conta'));
});

test('Contagem: compensação de eletivas nos livres só quando o currículo permite',()=>{
 const ent={requisitos:{r1:'25',r2:'6'},disciplinas:{PSA9100:true,PSA9002:true}};
 const r=calcularContagem(conjunto,ent);
 const livres=r.requisitos.find(x=>x.id==='r2');
 assert.equal(livres.situacao,'OK_COMPENSADO');assert.equal(livres.compensado,4);
 const sem=calcularContagem({...conjunto,excedente_eletivas_compensa_livres:0},ent);
 assert.equal(sem.requisitos.find(x=>x.id==='r2').situacao,'FALTA');assert.equal(sem.avisos.length,0);
 const indef=calcularContagem({...conjunto,excedente_eletivas_compensa_livres:null},ent);
 assert.equal(indef.requisitos.find(x=>x.id==='r2').situacao,'FALTA');assert.equal(indef.avisos.length,1);
 assert.equal(r.grupos[0].situacao,'OK');
 const vazio=calcularContagem(conjunto,{});
 assert.equal(vazio.requisitos[0].falta,20);assert.equal(vazio.disciplinas[0].cumprida,false);
});

test('Contagem: tela do aluno agrupa por habilitação, escapa e mostra resultado sem envio',()=>{
 assert.equal(habilitacoesDaContagem([conjunto,{...conjunto,id:'c2'}]).length,1);
 const s={conjuntos:[conjunto],marcadas:{h1:true},curriculo:{},entradas:{requisitos:{},disciplinas:{},grupos:{}},resultado:[[conjunto,calcularContagem(conjunto,{})]]};
 const html=renderContagem(s);
 assert.ok(!html.includes('<Psicologia>'));assert.ok(html.includes('Nada foi enviado'));assert.ok(!/<form/.test(html));
 assert.ok(renderContagem({conjuntos:[],marcadas:{},curriculo:{}}).includes('ainda não foram publicadas'));
 assert.ok(renderContagem({}).includes('Entre com sua conta'));
});
