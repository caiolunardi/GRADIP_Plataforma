// Comparação observável com as fontes originais. Recebe um checkout somente
// de leitura do legado; não arquiva fontes nem executa Google/Sheets.
import {readFileSync} from 'node:fs';import {resolve,join} from 'node:path';import vm from 'node:vm';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import csv from '../shared/estrutura/legado-csv.mjs';import pdf from '../shared/estrutura/legado-pdf.mjs';
import {validarPacote_,planejarImportacao_,montarPrevia_} from '../shared/estrutura/legado-importacao.mjs';import {planoUnidade_} from '../shared/estrutura/legado-unidade.mjs';
import {pacote} from '../tests/estrutura/apoio.mjs';import {itensDaPagina} from '../tests/estrutura/legado/jupiter_sintetico.cjs';
const raiz=process.argv[2];if(!raiz)throw new Error('Uso: node scripts/comparar-legado-b10.mjs /caminho/do/checkout-legado');
const manifesto=JSON.parse(readFileSync(new URL('../docs/estrutura/PROVENIENCIA.json',import.meta.url),'utf8')),ctx=vm.createContext({console,TextDecoder,TextEncoder,Uint8Array,Date,Intl});
for(const nome of ['Configuracao.gs','Esquema.gs','Utilidades.gs','Importacao.gs','Preparacao.gs','LeitorComum.html','LeitorCsv.html','LeitorPdf.html']){
 const path='sistemas/estrutura-curricular/src/'+nome,fonte=readFileSync(join(resolve(raiz),path),'utf8'),esperado=manifesto.fontes?.[path];if(esperado)assert.equal(createHash('sha256').update(fonte).digest('hex'),esperado,'Fonte divergente: '+path);
 vm.runInContext(fonte.replace(/^<script>\s*/,'').replace(/\s*<\/script>\s*$/,''),ctx,{filename:path});
}
// Adaptadores de plataforma, não regras acadêmicas: data e hash são
// conferidos pelo Worker em testes próprios; base de códigos vem do catálogo.
ctx.hashTexto_=s=>s;ctx.formatarData_=d=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo'}).format(d);ctx.formatarDataHora_=d=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}).format(d);ctx.codigosEfetivos_=c=>c.codigos;
const canon=x=>JSON.parse(JSON.stringify(x));let total=0;const igual=(nome,a,b)=>{assert.deepEqual(canon(a),canon(b),nome);total++;console.log('OK '+nome);};
const texto=csv.CABECALHO.join(';')+'\n'+['47012 - Psicologia','100 - Psicologia - Bacharelado','470120100262','PSA9001','Disciplina fictícia',4,0,'60 (1.5%)',60,0,0,0,'Obrigatórias',1,'','','',''].join(';');
igual('CSV por posição e normalização',csv.lerTexto(texto,{arquivo:'sintetico.csv'}),ctx.LeitorCsvJupiter.lerTexto(texto,{arquivo:'sintetico.csv'}));
const paginas=[1,2,3].map(numero=>({numero,largura:595,altura:842,tokens:itensDaPagina(numero).map(i=>({texto:i.texto,x0:i.x,x1:i.x+i.texto.length*i.tam*.5,y0:i.y-i.tam,y1:i.y,conf:100}))}));
igual('PDF com geometria, números e requisitos',pdf.analisar(paginas,{modo:'texto',arquivo:'sintetico.pdf'}),ctx.LeitorPdfJupiter.analisar(paginas,{modo:'texto',arquivo:'sintetico.pdf'}));
let base={versao:1,impressao:{sistema:'1'},disciplinas:{},curriculos:{},vinculos:[],requisitos:[]};const data=new Date('2026-12-04T15:00:00.000Z');
for(const [nome,p] of [['primeira carga CSV',pacote()],['reimportação CSV',pacote()],['complemento PDF',{...pacote(),origem:{formato:'pdf',leitura:'texto',arquivo:'sintetico.pdf'},disciplinas:[{...pacote().disciplinas[0],ext:15,versao:2,versaoOrigem:'pdf'}]}]]){
 const normal=validarPacote_(p);igual('validação '+nome,normal,ctx.validarPacote_(p));const novo=planejarImportacao_(normal,canon(base),data),antigo=ctx.planejarImportacao_(ctx.validarPacote_(p),canon(base),data);igual('plano '+nome,novo,antigo);igual('prévia '+nome,montarPrevia_(novo,normal),ctx.montarPrevia_(antigo,ctx.validarPacote_(p)));base={...base,...canon(novo.final)};
}
for(const texto of ['Disciplina;Nome;Ativação;Créditos aula\nPST9002;Nome fictício;;3.000','Disciplina;Nome;Ativação;Créditos aula\nPST9002;Inválido;;2abc','Disciplina;Nome;Ativação\nPST9002;"nome\nPSA9003;linha falsa;\nfinal";'])igual('lista de unidade '+total,planoUnidade_({codigos:{}},texto,'unidade.csv'),ctx.planoUnidade_({codigos:{}},texto,'unidade.csv'));
console.log(JSON.stringify({comparacoes:total,resultado:'IDENTICO',commit_legado:manifesto.commit,adaptadores:['hash retornado como conteúdo canônico para comparação','formatadores de data Intl','índice de códigos do catálogo']}));
