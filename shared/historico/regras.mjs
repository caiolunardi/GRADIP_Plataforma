// Adapta a forma do banco B6 ao contrato do motor acadêmico legado.
// O chamador captura os conjuntos numa única leitura e revalida as versões
// no batch que registra o resultado. Nenhuma regra vem da página.
import {avaliarHabilitacao} from './motor-legado.mjs';
import {ENGINE_VERSION, PARSER_VERSION} from './config.mjs';

export {ENGINE_VERSION, PARSER_VERSION};
export const chaveHabilitacao = codigo => ({'0000':'psi','0100':'bach','0200':'lic'})[String(codigo).padStart(4,'0')] ?? null;
const codigo = v => String(v ?? '').replace(/^0+(?=\d)/,'');
export function adaptarConjunto(c) {
  return {
    rulesetId:c.id, versao:c.versao_regras, revisao:c.revisao,
    estruturaCurricular:c.curriculo_codigo,
    semestresMinimos:c.semestres_minimos, semestresMaximos:c.semestres_maximos,
    excedenteEletivasCompensaLivres:c.excedente_eletivas_compensa_livres===1,
  };
}
export function adaptarPacote(c) {
  return {
    requisitosNumericos:c.requisitos.map((r,i)=>({criterio:r.criterio,rotulo:r.rotulo,campoParser:r.campo,operador:r.operador,valor:r.valor,unidade:r.unidade,obrigatorio:r.obrigatorio===null?null:r.obrigatorio===1,descricao:r.descricao,ordem:i+1})),
    disciplinas:c.disciplinas.map((d,i)=>({sigla:d.codigo,nome:d.nome,tipoRegra:d.tipo,grupoId:d.grupo_id,statusAceitos:String(d.status_aceitos??'').split(/[,/;]/).map(s=>s.trim().toUpperCase()).filter(Boolean),ordem:i+1})),
    grupos:c.grupos.map(g=>({grupoId:g.id,nomeGrupo:g.nome,tipoRegra:g.tipo,valorMinimo:g.valor_minimo,unidade:g.unidade,campoSoma:g.campo_soma})),
  };
}
export function analisarComConjuntos(input, conjuntos) {
  // Seleção sem ambiguidade: o curso vem do PDF, e a habilitação da análise.
  // Mais de um candidato continua CONFERIR; não há desempate heurístico.
  const selecionar=(curso,hab)=>{
    const candidatos=conjuntos.filter(c=>c.estado==='ATIVO'&&codigo(c.curso_codigo)===codigo(curso)&&codigo(c.habilitacao_codigo)===codigo(hab));
    const escolhido=candidatos.length===1?candidatos[0]:null;
    return escolhido?{ruleset:adaptarConjunto(escolhido)}:{ruleset:null,motivoIndisponivel:candidatos.length?'Há mais de um conjunto de regras possível. A equipe precisa conferir a seleção curricular.':'Não há conjunto de regras ativo para este curso e habilitação.'};
  };
  return avaliarHabilitacao(input,{
    selecionar,
    guarda:id=>({ok:conjuntos.some(c=>c.id===id),temPreparada:false}),
    pacote:id=>adaptarPacote(conjuntos.find(c=>c.id===id)),
    compararGuardas:()=>({estavel:true}),
  });
}

// O número de semestres é derivado novamente no servidor. O contrato não
// aceita números não finitos nem listas ilimitadas vindas do navegador.
export function validarExtracao(d) {
  if(!d||typeof d!=='object'||Array.isArray(d))return false;
  if(d.parserVersion!==PARSER_VERSION)return false;
  if(d.erro)return ['PDF_SEM_TEXTO','ERRO_ESTRUTURAL'].includes(d.erro)&&typeof d.mensagem==='string'&&d.mensagem.length<=1000;
  if(!d.documento||!Array.isArray(d.semestres)||d.semestres.length>160||!d.totais||!Array.isArray(d.avisos)||!Array.isArray(d.camposNaoReconhecidos))return false;
  const json=JSON.stringify(d);
  if(json.length>180000)return false;
  const numero=v=>v===null||(typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1000000);
  for(const s of d.semestres){
    if(!s||!Number.isInteger(s.ano)||s.ano<1900||s.ano>2200||![1,2].includes(s.semestre)||typeof s.trancamentoTotal!=='boolean'||typeof s.estruturaInconsistente!=='boolean'||!Array.isArray(s.disciplinas)||s.disciplinas.length>250)return false;
    for(const x of s.disciplinas)if(!x||typeof x.sigla!=='string'||x.sigla.length>20||!numero(x.au)||!numero(x.tr)||['ch','ce','cp','ext'].some(k=>x[k]!==undefined&&!numero(x[k]))||(x.status!==null&&(typeof x.status!=='string'||x.status.length>10)))return false;
  }
  const vistos=new Set();for(const s of d.semestres){const k=s.ano+'/'+s.semestre;if(vistos.has(k))return false;vistos.add(k);}
  function conferir(o,profundidade=0){if(profundidade>5)return false;return Object.values(o).every(v=>v&&typeof v==='object'&&!Array.isArray(v)?conferir(v,profundidade+1):numero(v));}
  return conferir(d.totais)&&d.avisos.every(v=>typeof v==='string'&&v.length<=2000)&&d.camposNaoReconhecidos.every(v=>typeof v==='string'&&v.length<=150);
}
export function normalizarExtracao(d) {
  return d.erro?d:{...d,semestresValidos:d.semestres.filter(s=>!s.trancamentoTotal).length};
}
