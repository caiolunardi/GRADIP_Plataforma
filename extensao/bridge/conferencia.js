// Junta o histórico lido, as regras ativas do portal e o motor do Gerenciador
// de Diplomas num resultado pronto para a tela. Funções puras, sem navegador.
// A decisão é sempre do motor; aqui só se monta o que falta, o que está em
// curso e quais disciplinas formam cada número.
import {analisarComConjuntos,chaveHabilitacao,ENGINE_VERSION,PARSER_VERSION} from './historico/regras.mjs';
export {ENGINE_VERSION,PARSER_VERSION};

export const AVISO='O sistema pode errar. Recomendo conferência manual.';
const OBTIDA=new Set(['A','AE','DS','DI']),EM_CURSO=new Set(['MA']);
const SITUACOES={A:'aprovação',AE:'aproveitamento',DS:'dispensa',DI:'dispensa',MA:'em curso',T:'trancamento',RN:'reprovação por nota',RF:'reprovação por frequência',RA:'reprovação por nota e frequência'};
const TIPOS={obrigatorias:'OBRIGATORIA',eletivas:'ELETIVA',livres:'LIVRE'};
const NOMES={psi:'Psicólogo',bach:'Bacharelado',lic:'Licenciatura'};
const HORAS={cargaHorariaEstagio:'ce',cargaHorariaEXT:'ext',cargaHorariaCP:'cp',cargaHorariaTotal:'ch'};
const sigla=v=>String(v??'').trim().toUpperCase();
const soma=(l,campo)=>l.reduce((t,d)=>t+(d[campo]??0),0);
const valor=(o,caminho)=>String(caminho??'').split('.').reduce((x,k)=>x?.[k],o)??null;

// Cada disciplina do histórico com a situação e o tipo no currículo. O PDF não
// imprime o tipo: o que não está no currículo é tratado como optativa livre.
export function classificar(extracao,conjunto){
 const tipos=new Map((conjunto?.ofertas??[]).map(o=>[sigla(o.codigo),o.tipo])),lista=[];
 for(const d of conjunto?.disciplinas??[])if(d.tipo==='OBRIGATORIA'&&!tipos.has(sigla(d.codigo)))tipos.set(sigla(d.codigo),'OBRIGATORIA');
 for(const s of extracao.semestres??[])for(const d of s.disciplinas??[]){
  // Atividade extensionista (AEX) não tem situação nem crédito, só horas.
  const atividade=/^AEX/.test(sigla(d.sigla));
  const situacao=OBTIDA.has(d.status)||(atividade&&!d.status)?'OBTIDA':EM_CURSO.has(d.status)?'EM_CURSO':d.status?'NAO_OBTIDA':'SEM_SITUACAO';
  lista.push({...d,sigla:sigla(d.sigla),periodo:`${s.ano}/${s.semestre}`,situacao,texto:situacao==='SEM_SITUACAO'?'situação não lida':atividade&&!d.status?'atividade de extensão':SITUACOES[d.status]??`situação ${d.status}`,tipo:atividade?'ATIVIDADE':tipos.get(sigla(d.sigla))??'LIVRE'});
 }
 return lista;
}

// Requisito numérico pronto para a tela. "considerado" já traz a sobra de
// eletivas que cobre as livres, quando a regra permite.
function requisito(a,regra,totais,lista){
 const campo=regra?.campo??'',[,tipo,parte]=/^creditosPorTipo\.(\w+)\.(aula|trabalho)$/.exec(campo)??[];
 const coluna=tipo?(parte==='aula'?'au':'tr'):HORAS[campo]??null;
 const doNumero=!coluna?[]:lista.filter(d=>tipo?d.tipo===TIPOS[tipo]:(d[coluna]??0)>0);
 const obtido=a.valorObtido??valor(totais,campo),considerado=a.compensacao?.livresConsideradas??obtido;
 const cumprido=a.situacao==='CUMPRIDO',minimo=a.operador==='>='||a.operador==='>';
 const emCurso=coluna?soma(doNumero.filter(d=>d.situacao==='EM_CURSO'),coluna):0;
 return {criterio:a.criterio,rotulo:regra?.rotulo??a.descricao,unidade:a.unidade??'',tipo:tipo??null,parte:parte??null,campo,coluna,exigido:a.valorExigido,operador:a.operador,obtido,considerado,
  compensado:a.compensacao&&a.compensacao.livresConsideradas>a.compensacao.livresObtidasBruto?a.compensacao.livresConsideradas-a.compensacao.livresObtidasBruto:0,
  cumprido,conferir:!cumprido&&a.situacao!=='NAO_CUMPRIDO',falta:cumprido||!minimo||considerado===null?null:Math.max(0,a.valorExigido-considerado),emCurso,
  somaDasDisciplinas:coluna?soma(doNumero.filter(d=>d.situacao==='OBTIDA'),coluna):null};
}

// Os totais impressos precisam fechar entre si. Se não fecham, a leitura não
// merece um APTO.
export function problemasDaLeitura(e){
 const p=[],t=e.totais,tipos=Object.values(t.creditosPorTipo);
 for(const [k,nome] of [['aula','aula'],['trabalho','trabalho']]){
  if(tipos.some(x=>x[k]===null)||t.creditosObtidos[k]===null){p.push(`Não li todos os totais de créditos ${nome}.`);continue;}
  const s=tipos.reduce((n,x)=>n+x[k],0);if(s!==t.creditosObtidos[k])p.push(`Os créditos ${nome} por tipo somam ${s}, mas o total impresso é ${t.creditosObtidos[k]}.`);
 }
 if(!e.semestres.length)p.push('Não encontrei nenhum semestre no histórico.');
 return p;
}

// P-10: penúltimo semestre mínimo ou depois, ou o que está em curso cobre o
// que falta.
function concluinte(r,semestresMinimos){
 if(r.resultado==='APTO')return null;
 const coberto=x=>x.cumprido||(x.falta!==null&&x.falta<=x.emCurso);
 const pendentes=r.requisitos.filter(x=>!x.cumprido).length+r.obrigatoriasPendentes.length+r.grupos.filter(g=>!g.cumprido).length;
 const temEmCurso=r.disciplinas.some(d=>d.situacao==='EM_CURSO');
 if(temEmCurso&&pendentes&&r.requisitos.every(coberto)&&r.obrigatoriasPendentes.every(d=>d.emCurso)&&r.grupos.every(g=>g.cumprido))return 'O que está em curso cobre os créditos, as horas e as disciplinas que faltam.';
 if(semestresMinimos&&r.semestres.feitos!==null&&r.semestres.feitos>=semestresMinimos-1)return `Já tem ${r.semestres.feitos} semestres; o mínimo é ${semestresMinimos}.`;
 return null;
}

export function conferir(extracao,conjuntos){
 if(!extracao||extracao.erro)return {erro:extracao?.mensagem??'Não consegui ler este histórico.'};
 const doc=extracao.documento,chave=chaveHabilitacao(doc.habilitacaoCodigoDocumento);
 const aluno={nome:doc.nome,nusp:doc.nusp,curso:`${doc.cursoCodigoDocumento??'?'}/${doc.habilitacaoCodigoDocumento??'?'}`,habilitacao:NOMES[chave]??doc.habilitacaoNomeDocumento??'Habilitação não identificada'};
 const base={aluno,resultado:'CONFERIR',motivos:[],requisitos:[],grupos:[],obrigatoriasPendentes:[],naoCursadas:[],disciplinas:classificar(extracao,null),semestres:{feitos:extracao.semestresValidos,minimo:null,maximo:null,cumprido:false},concluinte:null,avisos:extracao.avisos,regra:null};
 if(!chave)return {...base,motivos:['Não há regra no portal para esta habilitação.']};
 const m=analisarComConjuntos({chaveHabilitacao:chave,nuspRegistro:doc.nusp,dadosExtraidos:extracao,documentoDeOutraHabilitacao:false,incluirNaoImplementada:true},conjuntos);
 if(!m.detalhes)return {...base,motivos:m.motivos.map(x=>x.mensagem)};
 const conjunto=conjuntos.find(c=>c.id===m.rulesetId),d=m.detalhes,disciplinas=classificar(extracao,conjunto);
 const avaliados=[d.creditosObrigatorios,d.creditosEletivas,d.creditosLivres,d.estagio,d.aac,d.ext,...d.outrosRequisitosNumericos].filter(Boolean);
 const porCodigo=new Map(disciplinas.map(x=>[x.sigla,x]));
 const r={...base,resultado:m.resultado,disciplinas,
  requisitos:conjunto.requisitos.flatMap(q=>{const a=avaliados.find(x=>x.criterio===q.criterio);return a?[requisito(a,q,extracao.totais,disciplinas)]:[];}),
  obrigatoriasPendentes:d.disciplinasObrigatoriasEspecificas.filter(x=>x.situacao!=='CUMPRIDA').map(x=>({sigla:x.sigla,nome:x.nome,emCurso:porCodigo.has(sigla(x.sigla))&&disciplinas.some(y=>y.sigla===sigla(x.sigla)&&y.situacao==='EM_CURSO')})),
  grupos:d.gruposDisciplinas.map(g=>({nome:g.nomeGrupo,cumprido:g.situacao==='CUMPRIDO',conferir:g.indisponivel,membros:g.membros.map(x=>({sigla:x.sigla,nome:x.nome,cumprida:x.situacao==='CUMPRIDA'}))})),
  semestres:{feitos:d.tempoCurso.semestresValidos,minimo:d.tempoCurso.semestresMinimos,maximo:d.tempoCurso.semestresMaximos,cumprido:d.tempoCurso.situacao==='CUMPRIDO'},
  regra:{curriculo:conjunto.curriculo_codigo,versao:conjunto.versao_regras,revisao:conjunto.revisao,revisadaEm:conjunto.ultima_revisao_em}};
 // Obrigatórias do currículo que não aparecem com aprovação nem em curso.
 const feitas=new Set(disciplinas.filter(x=>x.situacao==='OBTIDA'||x.situacao==='EM_CURSO').map(x=>x.sigla));
 r.naoCursadas=(conjunto.ofertas??[]).filter(o=>o.tipo==='OBRIGATORIA'&&!feitas.has(sigla(o.codigo))).map(o=>({sigla:sigla(o.codigo),nome:o.nome}));
 // O motor já diz por que mandou conferir; número que falta aparece no cartão.
 r.motivos=m.motivos.filter(x=>x.severidade==='BLOQUEIO').map(x=>x.mensagem);
 const problemas=problemasDaLeitura(extracao);
 if(problemas.length){r.resultado='CONFERIR';r.motivos.unshift(...problemas);}
 r.concluinte=concluinte(r,r.semestres.minimo);
 r.pendencias=r.requisitos.filter(x=>!x.cumprido).length+r.obrigatoriasPendentes.length+r.grupos.filter(g=>!g.cumprido).length+(r.semestres.cumprido?0:1);
 return r;
}

// Quanto do curso foi cumprido, para o cérebro. A porcentagem central conta os
// créditos exigidos, tipo por tipo: sobra em um não esconde falta em outro (a
// compensação que a regra permite já vem em "considerado"). Só chega a 100 quem
// está APTO. Sem os totais de créditos, devolve null e nada é desenhado.
const REGIAO=[['obrigatorias','Obrigatórias'],['eletivas','Eletivas'],['livres','Livres'],['estagio','Estágio','cargaHorariaEstagio'],['ext','Extensão','cargaHorariaEXT'],['aac','AAC','cargaHorariaAAC']];
const br=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2});
export function progresso(r){
 const medir=qs=>{
  const exigido=soma(qs,'exigido'),feito=qs.reduce((n,q)=>n+Math.min(q.considerado,q.exigido),0),falta=qs.reduce((n,q)=>n+Math.max(0,q.exigido-q.considerado),0),emCurso=qs.reduce((n,q)=>n+Math.min(q.emCurso,Math.max(0,q.exigido-q.considerado)),0);
  return {exigido,falta,cru:exigido?feito/exigido*100:100,curso:exigido?emCurso/exigido*100:0};
 };
 const creditos=(r.requisitos??[]).filter(q=>q.tipo&&q.exigido>0);
 if(!creditos.length||creditos.some(q=>q.considerado===null))return null;
 const regioes=REGIAO.flatMap(([chave,nome,campo])=>{
  const qs=r.requisitos.filter(q=>(campo?q.campo===campo:q.tipo===chave)&&q.exigido>0);if(!qs.length)return [];
  if(qs.some(q=>q.considerado===null))return [{chave,nome,pct:0,emCurso:0,cumprido:false,naoLido:true,texto:'não achei no histórico'}];
  const m=medir(qs),cumprido=qs.every(q=>q.cumprido);
  return [{chave,nome,pct:cumprido?100:Math.min(99,Math.floor(m.cru)),emCurso:Math.floor(m.curso),cumprido,texto:cumprido?'cumprido':m.falta?`faltam ${br(m.falta)}${campo?' h':''}`:'conferir'}];
 });
 const m=medir(creditos),apto=r.resultado==='APTO';
 return {pct:apto?100:Math.min(99,Math.floor(m.cru)),emCurso:Math.floor(m.curso),falta:apto?'nada falta':m.falta?`${m.falta===1?'falta 1 crédito':`faltam ${br(m.falta)} créditos`}`:'créditos completos',regioes};
}

// Disciplinas que formam um número da tela, separadas pela situação.
export function abrirNumero(r,{tipo,coluna}){
 const lista=r.disciplinas.filter(d=>tipo?d.tipo===TIPOS[tipo]:(d[coluna]??0)>0);
 return {obtidas:lista.filter(d=>d.situacao==='OBTIDA'),emCurso:lista.filter(d=>d.situacao==='EM_CURSO'),outras:lista.filter(d=>d.situacao==='NAO_OBTIDA'||d.situacao==='SEM_SITUACAO')};
}
