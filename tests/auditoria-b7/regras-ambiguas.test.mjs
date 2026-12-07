// Auditoria B7: o motor não escolhe sozinho entre conjuntos ativos.
// Dados fictícios. Não consulta serviço externo.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extrairHistoricoTexto} from '../../shared/historico/parser.mjs';
import {analisarComConjuntos,normalizarExtracao} from '../../shared/historico/regras.mjs';

const texto=`HISTÓRICO ESCOLAR COMPLETO
Aluno: 1000001 / 0 - Pessoa Fictícia Um
Curso: 47012 / 100 - Psicologia
Bacharelado
${Array.from({length:8},(_,i)=>`${2021+Math.floor(i/2)} ${i%2+1}º. Semestre
PSA9001 Disciplina Fictícia 4 0 A
Créditos acumulados no Semestre 4 0`).join('\n')}
Créditos obtidos: aula: 100 trabalho: 0 total: 100 Média ponderada: 8,0
Obrigatórias 100 0
Opt. Eletivas 28 0
Opt. Livres 4 0
Carga Horária Total: 1500 h (Estágio: 0 h)
Carga horária total de EXT: 20
Carga Horária em AAC: 10
`;
const conjunto=(extra={})=>({id:'regras-ficticias',estado:'ATIVO',curso_codigo:'47012',habilitacao_codigo:'0100',curriculo_codigo:'470120100991',versao_regras:'1',revisao:1,versao:2,selecao_automatica:0,semestres_minimos:8,semestres_maximos:14,excedente_eletivas_compensa_livres:1,
 requisitos:[{criterio:'OBRIGATORIAS_AULA',campo:'creditosPorTipo.obrigatorias.aula',operador:'>=',valor:100,obrigatorio:1,descricao:'Obrigatórias',unidade:'créditos'},
  {criterio:'ELETIVAS_AULA',campo:'creditosPorTipo.eletivas.aula',operador:'>=',valor:20,obrigatorio:1,descricao:'Eletivas',unidade:'créditos'},
  {criterio:'LIVRES_AULA',campo:'creditosPorTipo.livres.aula',operador:'>=',valor:10,obrigatorio:1,descricao:'Livres',unidade:'créditos'}],
 disciplinas:[{codigo:'PSA9001',nome:'Disciplina Fictícia',tipo:'OBRIGATORIA',grupo_id:null,status_aceitos:'A,T'}],grupos:[],...extra});

const entrada=()=>({chaveHabilitacao:'bach',nuspRegistro:'1000001',documentoDeOutraHabilitacao:false,dadosExtraidos:extrairHistoricoTexto(texto)});

test('auditoria: um conjunto ativo apto continua apto; zero não é ausência',()=>{
 const i=entrada();
 assert.equal(analisarComConjuntos(i,[conjunto()]).resultado,'APTO');
 i.dadosExtraidos.totais.creditosPorTipo.obrigatorias.aula=0;
 assert.equal(analisarComConjuntos(i,[conjunto()]).resultado,'NAO_APTO');
 i.dadosExtraidos.totais.creditosPorTipo.obrigatorias.aula=null;
 assert.equal(analisarComConjuntos(i,[conjunto()]).resultado,'CONFERIR');
});

test('auditoria: dois conjuntos ativos não desempatam pelo mais novo nem pelo primeiro',()=>{
 const i=entrada();
 const frouxo=conjunto({id:'conjunto-antigo',revisao:1,requisitos:conjunto().requisitos.map(r=>({...r,valor:1}))});
 const rigido=conjunto({id:'conjunto-novo',revisao:9,requisitos:conjunto().requisitos.map(r=>({...r,valor:9000}))});
 assert.equal(analisarComConjuntos(i,[frouxo]).resultado,'APTO','controle: o conjunto único frouxo aprova');
 assert.equal(analisarComConjuntos(i,[rigido]).resultado,'NAO_APTO','controle: o conjunto único rígido recusa');
 for(const ordem of [[rigido,frouxo],[frouxo,rigido]]){
  const r=analisarComConjuntos(i,ordem);
  assert.equal(r.resultado,'CONFERIR');
  assert.equal(r.rulesetId,null);
 }
 const inflado=normalizarExtracao({...i.dadosExtraidos,semestresValidos:999});
 assert.equal(inflado.semestresValidos,i.dadosExtraidos.semestres.filter(s=>!s.trancamentoTotal).length);
});
