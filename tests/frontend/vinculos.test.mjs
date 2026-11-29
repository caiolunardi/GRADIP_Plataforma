import {test} from 'node:test';
import assert from 'node:assert/strict';
import {codigoVinculo,etiquetaVinculo} from '../../src/ui/vinculo.js';
import {renderPessoas,novaPessoa} from '../../src/modules/pessoas.js';
import {renderConta} from '../../src/ui/account.js';
import {renderModal} from '../../src/pages/render.js';
import {pessoasDemo} from '../../src/modules/catalog.js';

test('Vínculos: reconhece códigos e rótulos legados, sem inferir papel pelo perfil ou portal',()=>{
 for(const [entrada,codigo,nome] of [['ALUNO','ALUNO','Aluno'],['aluna','ALUNO','Aluna'],[' SERVIDORA ','SERVIDOR','Servidora'],['Servidor','SERVIDOR','Servidor'],['docente','DOCENTE','Docente']]){
  assert.equal(codigoVinculo(entrada),codigo);assert.ok(etiquetaVinculo(entrada).includes(`data-vinculo-tipo="${codigo}">${nome}</span>`));
 }
 for(const nome of ['ADMINISTRADOR','LEITOR','EQUIPE','constructor','__proto__'])assert.equal(codigoVinculo(nome),null);
 const outro=etiquetaVinculo('<img src=x onerror=alert(1)>');assert.ok(outro.includes('data-vinculo-tipo="OUTRO"'));assert.ok(outro.includes('&lt;img'));assert.ok(!outro.includes('<img'));
});
test('Pessoas: mantém etiquetas simultâneas na lista e a edição dos três vínculos na ficha',()=>{
 const s={context:{nome:'Nome fictício',email:'fixture@example.invalid',confirmada:1},boot:{editar:1,mestre:0,setores:[]},lista:{total:1,pessoas:[{id:'p',nome:'Pessoa fictícia',email_usp:'fixture@example.invalid',numero_usp:'001',vinculos:['ALUNO','SERVIDOR','DOCENTE']}]},pagina:0};
 const lista=renderPessoas(s);for(const tipo of ['ALUNO','SERVIDOR','DOCENTE'])assert.ok(lista.includes(etiquetaVinculo(tipo)));
 s.draft=novaPessoa();const ficha=renderPessoas(s);for(const tipo of ['ALUNO','SERVIDOR','DOCENTE'])assert.ok(ficha.includes(`data-vinculo="${tipo}"`)&&ficha.includes(etiquetaVinculo(tipo)));
 assert.equal((ficha.match(/data-vinculo="/g)??[]).length,3);
});
test('Conta: etiquetas iguais na identificação e no menu dos dois portais, com cargo e setor preservados',()=>{
 const conta={nome:'Pessoa fictícia',email:'fixture@example.invalid',numero_usp:'001',confirmada:1,mestre:0,vinculos:[{tipo:'SERVIDOR',cargo:'Secretaria <teste>',setor:'Setor fictício'},{tipo:'DOCENTE',cargo:'Professor',setor:'Departamento fictício'}],acessos:[{nome:'Pessoas',perfil:'LEITOR'}]};
 for(const portal of ['ALUNO','EQUIPE'])for(const painel of ['', 'identificacao']){
  const html=renderConta({conta:{...conta,portal},painel});for(const v of conta.vinculos)assert.ok(html.includes(etiquetaVinculo(v.tipo)));
  assert.ok(html.includes('Secretaria &lt;teste&gt;'));assert.ok(html.includes('Setor fictício'));assert.ok(!html.includes(etiquetaVinculo('ALUNO')));
 }
 const html=renderConta({conta:{...conta,portal:'EQUIPE'},painel:'acessos'});assert.ok(html.includes('LEITOR'));assert.ok(!html.includes(etiquetaVinculo('LEITOR')));
});
test('Prévias: ficha de pessoa usa a mesma etiqueta e conserva o rótulo legado',()=>{
 for(const p of pessoasDemo){const html=renderModal({kind:'person',id:p.id});assert.ok(html.includes(etiquetaVinculo(p.vinculo)));}
});
