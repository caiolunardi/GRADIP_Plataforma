import {test} from 'node:test';
import assert from 'node:assert/strict';
import {criterioDoCampo,novoConjunto,dadosDoConjunto,renderRegras} from '../../src/modules/regras-curriculares.js';
import {renderContagem,curriculosDe,habilitacoesDe,formularios,entradasDe,progressoDaContagem} from '../../src/modules/contagem-creditos.js';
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

const estado=x=>({conjuntos:[conjunto],curriculo:'',habilitacoes:[],resultado:false,valores:{},disciplinas:{},grupos:{},...x});

test('Contagem: escolhe o currículo, depois as habilitações, e só então abrem os campos',()=>{
 const c=(id,habilitacao_id,habilitacao,curriculo_codigo)=>({...conjunto,id,habilitacao_id,habilitacao,curriculo_codigo});
 const conjuntos=[c('a','h1','Bacharelado em Psicologia','470120100262'),c('b','h1','Bacharelado em Psicologia','470120100271'),c('d','h2','Formação de Psicólogo(a)','470120000271'),c('e','h3','Licenciatura em Psicologia','470120200271')];
 assert.deepEqual(curriculosDe(conjuntos),[{id:'47012271',nome:'2027/1'},{id:'47012262',nome:'2026/2'}]);
 assert.equal(curriculosDe([c('x','h1','B','470120100993')])[0].nome,'47012993','semestre fora de 1 e 2 fica só com o código');
 assert.deepEqual(curriculosDe([conjuntos[1],c('y','h1','B','470110100271')]).map(x=>x.nome),['2027/1 (curso 47012)','2027/1 (curso 47011)'],'mesmo ano em dois cursos');
 const inicio=renderContagem(estado({conjuntos}));assert.ok(!inicio.includes('data-cc-hab')&&!inicio.includes('data-cc-campo'));
 const s=estado({conjuntos,curriculo:'47012271'});assert.deepEqual(habilitacoesDe(s).map(x=>x.id),['d','b','e']);
 const marcar=renderContagem(s);assert.equal(marcar.match(/data-cc-hab=/g).length,3);assert.ok(!marcar.includes('data-cc-campo')&&!marcar.includes('data-cc="calcular"'));
 // Psicólogo e Bacharelado no mesmo formulário; Licenciatura no dela.
 s.habilitacoes=['h1','h2','h3'];assert.deepEqual(formularios(s).map(x=>[x.id,x.conjuntos.map(y=>y.id)]),[['psicologia',['d','b']],['licenciatura',['e']]]);
 const html=renderContagem(s);assert.equal(html.match(/data-cc-form="psicologia"/g).length,2,'um campo de cada, sem repetir');assert.equal(html.match(/data-cc-form="licenciatura"/g).length,2);
 s.valores={psicologia:{'creditosPorTipo.eletivas.aula':'25'}};
 assert.equal(entradasDe(s,conjuntos[1]).requisitos.r1,'25');assert.equal(entradasDe(s,conjuntos[2]).requisitos.r1,'25');assert.equal(entradasDe(s,conjuntos[3]).requisitos.r1,undefined);
});

test('Contagem: tela escapa e mostra os mínimos só no resultado, sem envio nem login',()=>{
 const s=estado({curriculo:'47012991',habilitacoes:['h1']}),antes=renderContagem(s);
 assert.ok(!/semestres|0 de 20/.test(antes),'mínimos só depois da conta');assert.ok(antes.includes('Não precisa entrar'));
 const html=renderContagem({...s,resultado:true});
 assert.ok(html.includes('0 de 20')&&html.includes('Faltam 20')&&html.includes('de 10 a 18 semestres'));
 assert.ok(!html.includes('<Psicologia>'));assert.ok(html.includes('Nada foi enviado'));assert.ok(!/<form/.test(html));assert.ok(!html.includes('google'));
 assert.ok(renderContagem(estado({conjuntos:[]})).includes('ainda não foram publicadas'));
 assert.ok(renderContagem({}).includes('Tentar novamente'));
});

test('Contagem: progresso do cérebro segue os créditos e só chega a 100 com tudo cumprido',()=>{
 const p=ent=>progressoDaContagem(conjunto,calcularContagem(conjunto,ent));
 const vazio=p({});assert.equal(vazio.pct,0);assert.equal(vazio.falta,'faltam 30 créditos');assert.deepEqual(vazio.regioes.map(r=>r.chave),['eletivas','livres']);
 // Sobra de eletivas só entra nos livres pela compensação do currículo.
 const meio=p({requisitos:{r1:'25',r2:'0'}});assert.equal(meio.pct,83);assert.equal(meio.falta,'faltam 5 créditos');assert.equal(meio.regioes[1].texto,'faltam 5');
 const creditos={requisitos:{r1:'20',r2:'10'}};assert.equal(p(creditos).pct,99,'faltam disciplinas');assert.equal(p(creditos).falta,'créditos completos');
 const tudo=p({...creditos,disciplinas:{PSA9100:true,PSA9001:true}});assert.equal(tudo.pct,100);assert.equal(tudo.falta,'nada falta');
 // Obrigatórias são exatas: número maior que o exigido pede conferência.
 const exato={...conjunto,requisitos:[{id:'r1',rotulo:'Obrigatórias',campo:'creditosPorTipo.obrigatorias.aula',tipo_credito:'OBRIGATORIA',operador:'=',valor:20},{id:'h1',rotulo:'Estágio',campo:'cargaHorariaEstagio',operador:'>=',valor:200}]};
 const e=progressoDaContagem(exato,calcularContagem(exato,{requisitos:{r1:'22',h1:'50'}}));assert.equal(e.pct,99);assert.equal(e.regioes[0].texto,'conferir');assert.equal(e.regioes[1].texto,'faltam 150 h');
 assert.equal(progressoDaContagem({requisitos:[]},calcularContagem({requisitos:[]},{})),null);
});
