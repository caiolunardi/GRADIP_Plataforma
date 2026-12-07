import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {extrairHistoricoTexto,extrairHistoricoPDF} from '../../shared/historico/parser.mjs';
import {analisarComConjuntos,validarExtracao,normalizarExtracao} from '../../shared/historico/regras.mjs';

export const textoHistorico=(hab='100')=>`HISTÓRICO ESCOLAR COMPLETO
Aluno: 1000001 / 0 - Pessoa Fictícia Um
Curso: 47012 / ${hab} - Psicologia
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
export function conjuntoFicticio(extra={}){return {id:'regras-ficticias',estado:'ATIVO',curso_codigo:'47012',habilitacao_codigo:'0100',curriculo_codigo:'470120100991',versao_regras:'1',revisao:1,versao:2,selecao_automatica:0,semestres_minimos:8,semestres_maximos:14,excedente_eletivas_compensa_livres:1,
 requisitos:[{criterio:'OBRIGATORIAS_AULA',campo:'creditosPorTipo.obrigatorias.aula',operador:'>=',valor:100,obrigatorio:1,descricao:'Obrigatórias',unidade:'créditos'},
 {criterio:'ELETIVAS_AULA',campo:'creditosPorTipo.eletivas.aula',operador:'>=',valor:20,obrigatorio:1,descricao:'Eletivas',unidade:'créditos'},
 {criterio:'LIVRES_AULA',campo:'creditosPorTipo.livres.aula',operador:'>=',valor:10,obrigatorio:1,descricao:'Livres',unidade:'créditos'}],
 disciplinas:[{codigo:'PSA9001',nome:'Disciplina Fictícia',tipo:'OBRIGATORIA',grupo_id:null,status_aceitos:'A,T'}],grupos:[],...extra};}
const entrada=()=>({chaveHabilitacao:'bach',nuspRegistro:'1000001',documentoDeOutraHabilitacao:false,dadosExtraidos:extrairHistoricoTexto(textoHistorico())});
const caminho=n=>new URL('./legado/'+n,import.meta.url);
function original(input,c){
 const contexto=vm.createContext({});
 const regras={rulesetId:c.id,versao:c.versao_regras,revisao:c.revisao,estruturaCurricular:c.curriculo_codigo,semestresMinimos:c.semestres_minimos,semestresMaximos:c.semestres_maximos,excedenteEletivasCompensaLivres:c.excedente_eletivas_compensa_livres===1};
 const pacote={requisitosNumericos:c.requisitos.map((r,i)=>({criterio:r.criterio,campoParser:r.campo,operador:r.operador,valor:r.valor,obrigatorio:r.obrigatorio===null?null:r.obrigatorio===1,descricao:r.descricao,unidade:r.unidade,ordem:i+1})),disciplinas:c.disciplinas.map((d,i)=>({sigla:d.codigo,nome:d.nome,tipoRegra:d.tipo,grupoId:d.grupo_id,statusAceitos:(d.status_aceitos??'').split(/[,/;]/).map(s=>s.trim().toUpperCase()).filter(Boolean),ordem:i+1})),grupos:c.grupos.map(g=>({grupoId:g.id,nomeGrupo:g.nome,tipoRegra:g.tipo,valorMinimo:g.valor_minimo,campoSoma:g.campo_soma,unidade:g.unidade}))};
 Object.assign(contexto,{historicoSelecionarRulesetAtivo_:()=>({ruleset:regras}),historicoMontarPacoteRegras_:()=>pacote,historicoLerGuardaAuditoriaRuleset_:()=>({ok:true,temPreparada:false}),historicoCompararGuardasRuleset_:()=>({estavel:true}),historicoNormalizarSigla_:v=>String(v??'').trim().toUpperCase().replace(/\.0$/,''),input});
 vm.runInContext(readFileSync(caminho('HistoricoConfig.gs'),'utf8')+'\n'+readFileSync(caminho('HistoricoMotor.gs'),'utf8')+'\nthis.saida=historicoAvaliarHabilitacao_(input);',contexto);
 return JSON.parse(JSON.stringify(contexto.saida));
}

const casos=[
 ['compensação eletivas/livres',()=>{},'APTO'],
 ['sem compensação',(i,c)=>{c.excedente_eletivas_compensa_livres=0;},'NAO_APTO'],
 ['créditos obrigatórios insuficientes',i=>{i.dadosExtraidos.totais.creditosPorTipo.obrigatorias.aula=99;},'NAO_APTO'],
 ['crédito ausente',i=>{i.dadosExtraidos.totais.creditosPorTipo.obrigatorias.aula=null;},'CONFERIR'],
 ['semestre estruturalmente inconsistente',i=>{i.dadosExtraidos.semestres[0].estruturaInconsistente=true;},'CONFERIR'],
 ['disciplina não encontrada',i=>{i.dadosExtraidos.semestres.forEach(s=>s.disciplinas=[]);},'NAO_APTO'],
 ['situação ilegível',i=>{i.dadosExtraidos.semestres.forEach(s=>s.disciplinas[0].status=null);},'CONFERIR'],
 ['número USP divergente',i=>{i.nuspRegistro='9999999';},'CONFERIR'],
 ['sem número USP',i=>{i.nuspRegistro=null;},'CONFERIR'],
 ['habilitação divergente',i=>{i.chaveHabilitacao='psi';},'CONFERIR'],
 ['Licenciatura permanece manual',i=>{i.chaveHabilitacao='lic';},'CONFERIR'],
 ['extração indisponível',i=>{i.dadosExtraidos={erro:'PDF_SEM_TEXTO',mensagem:'Conferência manual',parserVersion:'HistoricoParser-v1.0.0'};},'CONFERIR'],
 ['configuração de obrigatoriedade ausente',(i,c)=>{c.requisitos[0].obrigatorio=null;},'CONFERIR'],
 ['crédito opcional ausente',(i,c)=>{c.requisitos[0].obrigatorio=0;i.dadosExtraidos.totais.creditosPorTipo.obrigatorias.aula=null;},'APTO'],
 ['operador não reconhecido',(i,c)=>{c.requisitos[0].operador='?';},'CONFERIR'],
 ['lista de situações vazia',(i,c)=>{c.disciplinas[0].status_aceitos=null;},'NAO_APTO'],
];
for(const [nome,mudar,resultado] of casos)test('Paridade do motor: '+nome,()=>{
 const i=entrada(),c=conjuntoFicticio();mudar(i,c);
 const portado=analisarComConjuntos(i,[c]);assert.equal(portado.resultado,resultado);
 assert.deepEqual(portado,original(i,c));
});

test('Parser: o mesmo PDF simulado produz o mesmo objeto no legado e no módulo',async()=>{
 const linhas=textoHistorico().trimEnd().split('\n');
 const pdfjsLib={GlobalWorkerOptions:{},getDocument:()=>({promise:Promise.resolve({numPages:1,getPage:async()=>({getTextContent:async()=>({items:linhas.map((str,i)=>({str,transform:[1,0,0,1,0,10000-i*12],height:10}))})})})})};
 const ctx=vm.createContext({pdfjsLib,window:{},atob,Uint8Array});
 const src=readFileSync(caminho('HistoricoParser.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];vm.runInContext(src,ctx);
 const antigo=await ctx.window.HistoricoParser.extrairDeBase64(btoa('%PDF-1.7'),'ficticio.pdf');
 const novo=await extrairHistoricoPDF(new Uint8Array([37,80,68,70]),pdfjsLib,'ficticio.pdf');
 assert.deepEqual(novo,JSON.parse(JSON.stringify(antigo)));
 assert.equal(validarExtracao(novo),true);
});
test('Sem texto e documento não reconhecido permanecem em conferência',()=>{
 assert.equal(extrairHistoricoTexto('imagem').erro,'PDF_SEM_TEXTO');
 const i=entrada(),c=conjuntoFicticio();
 assert.equal(analisarComConjuntos(i,[]).resultado,'CONFERIR');
 assert.equal(analisarComConjuntos(i,[c,{...c,id:'outro',selecao_automatica:1}]).resultado,'CONFERIR');
});
test('Contrato de extração: números finitos, semestres únicos e contagem recalculada',()=>{
 const d=entrada().dadosExtraidos;assert.equal(validarExtracao(d),true);
 assert.equal(validarExtracao({...d,semestres:[...d.semestres,d.semestres[0]]}),false);
 assert.equal(validarExtracao({...d,totais:{...d.totais,cargaHorariaTotal:Infinity}}),false);
 assert.equal(normalizarExtracao({...d,semestresValidos:999}).semestresValidos,8);
});
