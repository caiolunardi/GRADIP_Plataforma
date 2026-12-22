import test from "node:test";
import assert from "node:assert/strict";
import {gradeDefaults,lerSemestreSalvo,renderGradePreview,rolarCard,salvarSemestre} from "../../src/modules/grade-preview.js";

const tela=(audience,grade={})=>renderGradePreview({audience,grade:{...gradeDefaults(false),...grade}});
test("Grade em tela cheia: a volta leva cada público ao seu portal",()=>{
 assert.match(tela("aluno"),/data-grade-voltar href="#\/aluno\/painel-solicitacoes"/);
 assert.match(tela("servidor"),/data-grade-voltar href="#\/servidor\/grade-horaria"/);
});
test("Grade: o aviso de prévia não oficial continua na tela",()=>{
 assert.match(tela("aluno"),/não oficial/);assert.match(tela("aluno",{ref:"2026/2"}),/fictício/i);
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
