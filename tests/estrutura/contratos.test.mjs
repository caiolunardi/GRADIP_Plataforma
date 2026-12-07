import {test} from 'node:test';import assert from 'node:assert/strict';
import csv from '../../shared/estrutura/legado-csv.mjs';import pdf from '../../shared/estrutura/legado-pdf.mjs';
import {validarPacote_,conferirInfoCurriculo_} from '../../shared/estrutura/legado-importacao.mjs';
import {planoUnidade_,creditoDaUnidade_} from '../../shared/estrutura/legado-unidade.mjs';
import {ofertaEfetiva} from '../../shared/estrutura/contrato.mjs';
import {itensDaPagina} from './legado/jupiter_sintetico.cjs';
const r=['47012 - Psicologia','100 - Psicologia - Bacharelado','470120100262','0420130','Nome completo; com separador',4,1,'60 (1.5%)',90,0,0,0,'Obrigatórias',1,'Requisito','PSA9002',2,'Outro nome'];
function conteudo(linhas=[r]){return csv.CABECALHO.join(';')+'\n'+linhas.map(l=>l.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n');}
test('B10 CSV: posições repetidas, zeros à esquerda e requisitos sem multiplicar oferta',()=>{const p=validarPacote_(csv.lerTexto(conteudo([r,[...r.slice(0,15),'PSA9003',3,'Terceiro nome']]),{arquivo:'ficticio.csv'}));assert.equal(p.disciplinas[0].codigo,'0420130');assert.equal(p.disciplinas[0].nome,'Nome completo; com separador');assert.equal(p.vinculos.length,1);assert.equal(p.requisitos.length,2);assert.equal(p.disciplinas[0].ch,90);assert.equal(p.curriculos[0].aacHoras,60);});
test('B10 CSV: decodificação Windows-1252 e recusa de currículo com dígitos perdidos pelo Excel',()=>{const l=[...r];l[4]='Psicologia clínica';const bytes=Uint8Array.from(Buffer.from(conteudo([l]),'latin1'));assert.equal(validarPacote_(csv.lerBytes(bytes,'ficticio.csv')).disciplinas[0].nome,l[4]);l[2]='4,7012E+11';assert.throws(()=>validarPacote_(csv.lerTexto(conteudo([l]),{arquivo:'excel.csv'})));});
test('B10 PDF: tabela com geometria reconhece ofertas, valores e requisitos alternativos',()=>{
 const paginas=[1,2,3].map(numero=>({numero,largura:595,altura:842,tokens:itensDaPagina(numero).map(i=>({texto:i.texto,x0:i.x,x1:i.x+i.texto.length*i.tam*0.50,y0:i.y-i.tam,y1:i.y,conf:100}))}));
 const p=validarPacote_(pdf.analisar(paginas,{modo:'texto',arquivo:'sintetico.pdf'}));assert.equal(p.curriculos[0].codigo,'990010100261');assert.ok(p.disciplinas.length>=4);assert.ok(p.requisitos.some(r=>r.grupo!=null));assert.ok(p.disciplinas.some(d=>d.ext>0));
});
for(const v of ['3.000','0002.0000','0','9999.000'])test('B10 unidade aceita inteiro decimal exato '+v,()=>assert.equal(creditoDaUnidade_(v).valor,Number(v)));
for(const v of ['2abc','-1','1.0000000000000000001','NaN','+2','1e1','10000'])test('B10 unidade recusa sem arredondar '+v,()=>assert.ok(creditoDaUnidade_(v).erro));
test('B10 unidade: linha dentro de aspas nunca vira disciplina; registo multilinha inteiro recusado',()=>{const p=planoUnidade_({codigos:{}},'Disciplina;Nome;Ativação;Créditos aula\nPSA9001;"nome\nPSA9002;parece disciplina;;2\ncontinuação";;2\nPSA9003;Nome correto;;2','teste.csv');assert.deepEqual(p.novas.map(d=>d.codigo),['PSA9003']);assert.equal(p.totalInvalidas,1);});
test('B10 oferta: sucessão usa vínculo antigo sem regravá-lo; conflitos e ciclos não adotam oferta oficial',()=>{
 const c=(codigo,vigente,sucessor=null)=>({codigo,vigente,substituido_por_codigo:sucessor,curso_id:'c',habilitacao_id:'h'}),d={id:'d'},a={oferta_ajustada:1},o=(cur,tipo='ELETIVA',periodo=1)=>({disciplina_id:'d',curriculo_codigo:cur,tipo,periodo_ideal:periodo});
 let v=ofertaEfetiva(d,a,[o('antigo')],[],[c('antigo',0,'novo'),c('novo',1)]);assert.equal(v.ofertas[0].curriculo_codigo,'novo');assert.equal(v.ofertas[0].original,'antigo');
 v=ofertaEfetiva(d,a,[o('antigo'),o('mais-antigo','LIVRE')],[o('novo')],[c('antigo',0,'novo'),c('mais-antigo',0,'novo'),c('novo',1)]);assert.equal(v.pendentes.length,2);assert.equal(v.ofertas.length,0);
 v=ofertaEfetiva(d,a,[o('a')],[o('novo')],[c('a',0,'b'),c('b',0,'a'),c('novo',1)]);assert.equal(v.ofertas.length,0);assert.match(v.pendentes[0].motivo,/circular/);
});
test('B10 currículo: cálculo incoerente não é promovido a informação confirmada',()=>{const r=conferirInfoCurriculo_({chAulaObrigatoria:60,chTrabalhoObrigatoria:30,chObrigatoria:1}, {aula:60,trab:30},60);assert.ok(!Object.hasOwn(r.aceitos,'chObrigatoria'));});
