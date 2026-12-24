import test from "node:test";
import assert from "node:assert/strict";
import {definirGradesPublicadas,gradeDefaults,lerSemestreSalvo,renderGradeModal,renderGradePreview,rolarCard,salvarSemestre} from "../../src/modules/grade-preview.js";
import {aulasDaGrade,criarCargaDaGrade} from "../../src/modules/grade-publicada.js";

const tela=(audience,grade={})=>renderGradePreview({audience,grade:{...gradeDefaults(false),...grade}});
test("Grade em tela cheia: a volta leva cada público ao seu portal",()=>{
 assert.match(tela("aluno"),/data-grade-voltar href="#\/aluno\/painel-solicitacoes"/);
 assert.match(tela("servidor"),/data-grade-voltar href="#\/servidor\/grade-horaria"/);
});
test("Grade: o aviso de prévia não oficial continua na tela",()=>{
 assert.match(tela("aluno"),/não oficial/);assert.match(tela("aluno",{ref:"2026/2"}),/fictício/i);
});
test("Grade no portal conectado sem publicação: só o aviso, sem prévia nem cenário fictício",()=>{
 for(const publico of ["aluno","servidor"])for(const carga of ["carregando","ok","erro"]){
  const html=tela(publico,{carga});assert.ok(!/fictício|não oficial|prévia|grade-detail|data-grade-filter/i.test(html),publico+" "+carga);
  assert.equal(/A grade horária ainda não foi publicada/.test(html),carga==="ok");assert.match(html,/data-grade-voltar/);
 }
});
test("Grade: último semestre salvo é relido, e valor inválido ou armazenamento bloqueado são ignorados",()=>{
 const m=new Map(),a={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
 assert.deepEqual(lerSemestreSalvo(a),{});
 salvarSemestre(a,{ref:"2027/1",semestre:"5"});assert.deepEqual(lerSemestreSalvo(a),{ref:"2027/1",semestre:"5"});
 for(const v of ["2027/1|99","2030/1|1","lixo",""]){for(const k of m.keys())m.set(k,v);assert.deepEqual(lerSemestreSalvo(a),{});}
 const ruim={getItem(){throw Error();},setItem(){throw Error();}};
 assert.doesNotThrow(()=>salvarSemestre(ruim,{ref:"2027/1",semestre:"1"}));assert.deepEqual(lerSemestreSalvo(ruim),{});assert.deepEqual(lerSemestreSalvo(null),{});
});
test("Card: o rolinho só é consumido enquanto há texto a mostrar naquele sentido",()=>{
 const b={scrollHeight:200,clientHeight:100,scrollTop:0};
 assert.equal(rolarCard(b,-30),false);assert.equal(rolarCard(b,30),true);assert.equal(b.scrollTop,30);
 b.scrollTop=100;assert.equal(rolarCard(b,30),false);assert.equal(rolarCard(b,-30),true);
 assert.equal(rolarCard({scrollHeight:100,clientHeight:100,scrollTop:0},30),false);
});
test("Grade publicada: troca a prévia, mostra um card por encontro e escapa o texto",async()=>{
 const turma={codigo:"PSX1",nome:"<b>Fictícia</b>",tipo:"ELETIVA",semestre:2,grupo:"INTER",creditos:4,docentes:["Pessoa Fictícia"],encontros:[{dia:1,inicio:480,fim:600},{dia:5,inicio:810,fim:930}]};
 const mudou=[],pedidos=[],carga=criarCargaDaGrade({config:{api:"https://portal.exemplo.invalid"},aoMudar:x=>mudou.push(x),fetchImpl:async(...a)=>{pedidos.push(a);return pedidos.length===1?{ok:false}:{ok:true,json:async()=>({grades:[{periodo:"2027/2",publicada_em:"2027-05-10T12:00:00.000Z",turmas:[turma]}]})};}});
 await carga.carregar();await carga.carregar();await carga.carregar();
 assert.deepEqual(mudou.map(x=>x.carga),["carregando","erro","carregando","ok"]);assert.deepEqual([pedidos.length,typeof pedidos[0][0],pedidos[0][1].credentials],[2,"string","omit"]);
 assert.deepEqual(aulasDaGrade({turmas:[turma]}).map(a=>[a.tipo,a.dia,a.inicio,a.fim]),[["Eletiva","Segunda","08:00","10:00"],["Eletiva","Sexta","13:30","15:30"]]);
 try{
  definirGradesPublicadas(mudou.at(-1).grades);const html=tela("aluno",{ref:"2027/2",semestre:"2"});
  assert.equal(html.match(/data-action="grade-detail"/g).length,2);assert.match(html,/<strong>1 disciplina</);assert.match(html,/Publicada pelo Serviço de Graduação em 10\/05\/2027/);assert.ok(!/fictício|não oficial|<b>Fict/.test(html));
  assert.match(renderGradeModal({gradeRef:"2027/2",id:"PSX1|Segunda|08:00"}),/Publicada pela Graduação/);
 }finally{definirGradesPublicadas([]);}
 assert.match(tela("aluno",{carga:"erro"}),/data-action="grade-recarregar"/);assert.match(tela("aluno"),/não oficial/);
});
