// Carga da planilha DISCIPLINAS no catálogo (B3, EC-R20 e EC-R23). O
// arquivo .xlsx baixado do Planilhas Google traz todas as abas: DISCIPLINAS
// (cadastro, cargas e grade), OFERTA_HABILITACAO (tipo e período em cada
// currículo, com os requisitos) e HISTORICO. Um CSV só da aba DISCIPLINAS
// também é aceito, e aí a oferta fica como está. O arquivo vira um plano: novas,
// alteradas (com o antes e o depois de cada campo), iguais e divergências.
// Nada é corrigido em silêncio: linha com dado inválido ou ambíguo fica de
// fora, com o motivo. Disciplina que não veio no arquivo não é apagada nem
// alterada. A planilha e o CSV nunca entram no Git; o teste usa dados
// fictícios.
import {sqlValor as q} from './importacao.mjs';
import {lerCsv,instante} from './historico-trt.mjs';
import {CODIGO,ID_DISCIPLINA,UNIVERSOS,SITUACOES,normalizarCodigo,codigosDoTexto,cargaHoraria,totalCreditos} from '../../shared/disciplinas.mjs';
import {lerXlsx,ehXlsx} from './xlsx.mjs';

export const FONTE='Planilha DISCIPLINAS';
const sem=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
// Títulos lidos pelo nome (a planilha avisa: "dá para reordenar, não renomeie").
const TITULOS={id:'disciplina_id',codigo:'codigo',anteriores:'codigos_anteriores',versao_jupiter:'versao',nome:'nome',universo:'universo',departamento:'departamento',prefixo:'prefixo',
 creditos_aula:'creditos_aula',creditos_trabalho:'creditos_trabalho',creditos_total:'creditos_total',ch_total:'ch_total',situacao:'situacao',substituida_por:'substituida_por',
 link_jupiter:'link_jupiter',origem_registro:'origem_registro',criada_em:'criada_em',
 ce_estagio:'ce_estagio',cp_praticas:'cp_praticas',ext_extensao:'ext_extensao',atpa:'atpa',semestre_oferecimento:'semestre_oferecimento',na_estrutura_atual:'na_estrutura_atual',
 na_grade:'na_grade',unidade_atendida:'unidade_atendida',curso_atendido:'curso_atendido',modalidade:'modalidade',observacao_grade:'observacao_grade',observacao_interna:'observacao_interna',
 ativacao_jupiter:'ativacao_jupiter',desativacao_jupiter:'desativacao_jupiter'};
const OBRIGATORIOS=['id','codigo','nome','universo','situacao','creditos_aula','creditos_trabalho'];
export function mapearCabecalhoDisciplinas(cab){
 const n=cab.map(sem),m={};
 for(const [campo,titulo] of Object.entries(TITULOS)){const i=n.indexOf(titulo);if(i<0)continue;if(n.indexOf(titulo,i+1)>=0)throw new Error('CABECALHO_COLUNA_REPETIDA_'+titulo.toUpperCase());m[campo]=i;}
 const falta=OBRIGATORIOS.filter(k=>m[k]===undefined);
 if(falta.length)throw new Error('CABECALHO_SEM_'+falta.map(k=>TITULOS[k].toUpperCase()).join('_')+(n.includes('curriculo')||n.includes('operacao')?'_ABA_ERRADA':''));
 return m;
}
const rotulo=(mapa,v)=>{const s=sem(v);if(!s)return null;for(const [k,r] of Object.entries(mapa))if(sem(k)===s||sem(k.replaceAll('_',' '))===s||sem(r)===s)return k;return undefined;};
// "4", "4.0" e "4,0" valem 4; vazio é NULL (zero não é vazio, EC-R13).
export function inteiro(v){const s=String(v??'').trim();if(!s)return null;const x=/^(\d{1,4})(?:[.,]0+)?$/.exec(s);return x?Number(x[1]):undefined;}
const texto=(v,max)=>{const s=String(v??'').replace(/\s+/g,' ').trim();return !s?null:s.length>max?undefined:s;};

// Data em número de série (como o .xlsx do Planilhas Google grava datas)
// vira texto no horário de Brasília, para instante() e para as colunas que
// guardam a data no formato de origem.
const serial=v=>{const s=String(v??'').trim();if(!/^\d{5}(?:\.\d+)?$/.test(s))return null;const d=new Date(Date.UTC(1899,11,30)+Math.round(Number(s)*86400)*1000);return d;};
const doisDig=n=>String(n).padStart(2,'0');
const dataHora=v=>{const d=serial(v);return d?`${d.getUTCFullYear()}-${doisDig(d.getUTCMonth()+1)}-${doisDig(d.getUTCDate())} ${doisDig(d.getUTCHours())}:${doisDig(d.getUTCMinutes())}:${doisDig(d.getUTCSeconds())}`:String(v??'').trim().replace(/(\d{2}:\d{2}:\d{2})\.\d+$/,'$1');};
const dataCurta=v=>{const d=serial(v);return d?`${doisDig(d.getUTCDate())}/${doisDig(d.getUTCMonth()+1)}/${d.getUTCFullYear()}`:String(v??'').trim();};
const simNao=v=>{const s=sem(v);return !s?null:['sim','s','true','1','x'].includes(s)?1:['nao','n','false','0'].includes(s)?0:undefined;};
const DEPARTAMENTOS_IP=new Set(['PSA','PSC','PSE','PST']);
const tipoDepartamento=d=>!d?null:DEPARTAMENTOS_IP.has(d.toUpperCase())?'DEPARTAMENTO':sem(d)==='interdepartamental'?'INTERDEPARTAMENTAL':sem(d)==='outra unidade'?'OUTRA_UNIDADE':undefined;
const SEMESTRES={PRIMEIRO:'1º semestre',SEGUNDO:'2º semestre',AMBOS:'1º e 2º semestres'};
const semestre=v=>{const s=sem(v).replace(/[ºo°]/g,'');if(!s)return null;if(/^1 (semestre|sem)?$/.test(s)||s==='1'||s==='primeiro')return 'PRIMEIRO';if(/^2 (semestre|sem)?$/.test(s)||s==='2'||s==='segundo')return 'SEGUNDO';if(/1.*e.*2/.test(s)||s==='ambos')return 'AMBOS';return undefined;};
const MODALIDADES={TEORICA:'Teórica',PRATICA:'Prática'};
const TIPOS={OBRIGATORIA:'Obrigatória',ELETIVA:'Optativa eletiva',LIVRE:'Optativa livre'};
const tipoOferta=v=>{const s=sem(v);return !s?null:s.startsWith('obrigat')?'OBRIGATORIA':/eletiv/.test(s)?'ELETIVA':/livre/.test(s)?'LIVRE':undefined;};

// Campos que a carga grava e compara, na ordem da ficha. Os da segunda
// parte do B3 (migration 0055) só entram quando a coluna veio no arquivo:
// um CSV antigo, sem elas, não apaga o que já está na base.
export const CAMPOS_BASICOS=['codigo','versao_jupiter','nome','universo','departamento','prefixo','creditos_aula','creditos_trabalho','creditos_total','ch_total','situacao','substituida_por_id','link_jupiter','origem_registro'];
export const CAMPOS_COMPLETOS=['departamento_tipo','ce_estagio','cp_praticas','ext_extensao','atpa','semestre_oferecimento','na_estrutura_atual','selecionada_para_grade','curso_atendido','modalidade','observacao_grade','observacao_interna','ativacao_jupiter','desativacao_jupiter'];
export const CAMPOS=[...CAMPOS_BASICOS,...CAMPOS_COMPLETOS];
// Coluna da planilha que alimenta cada campo completo (departamento_tipo sai de departamento).
const COLUNA_DO_CAMPO={departamento_tipo:'departamento',selecionada_para_grade:'na_grade'};

// Lê o arquivo (.xlsx com as abas ou CSV da aba DISCIPLINAS).
export function lerPlanilha(entrada){
 if(typeof entrada==='string')return {disciplinas:lerCsv(entrada),ofertas:null,historico:null,formato:'CSV'};
 if(ehXlsx(entrada)){const a=lerXlsx(entrada),aba=n=>Object.entries(a).find(([k])=>sem(k)===sem(n))?.[1]??null;
  const d=aba('DISCIPLINAS');if(!d)throw new Error('XLSX_SEM_ABA_DISCIPLINAS');return {disciplinas:d,ofertas:aba('OFERTA_HABILITACAO'),historico:aba('HISTORICO'),formato:'XLSX'};}
 return {disciplinas:lerCsv(Buffer.from(entrada).toString('utf8')),ofertas:null,historico:null,formato:'CSV'};
}
const vazia=l=>!l||l.every(c=>!String(c??'').trim());

// retrato = {disciplinas, anteriores, ofertas?, requisitos?, curriculos?, habilitacoes?}.
export function planejarDisciplinas(entrada,{retrato,lote}){
 const arq=lerPlanilha(entrada),linhas=arq.disciplinas.filter((l,i)=>i===0||!vazia(l));if(!linhas.length||vazia(linhas[0]))throw new Error('CSV_VAZIO');
 const m=mapearCabecalhoDisciplinas(linhas[0]),corpo=arq.disciplinas.slice(1);
 const presentes=new Set(CAMPOS_COMPLETOS.filter(k=>m[COLUNA_DO_CAMPO[k]??k]!==undefined));
 const campos=[...CAMPOS_BASICOS,...CAMPOS_COMPLETOS.filter(k=>presentes.has(k))];
 const divergencias=[],avisos=[];const div=(linha,codigo,extra={})=>divergencias.push({linha,codigo,...extra});const aviso=(linha,codigo,extra={})=>avisos.push({linha,codigo,...extra});
 const base=new Map(retrato.disciplinas.map(d=>[d.id,d])),porCodigo=new Map(retrato.disciplinas.filter(d=>d.situacao!=='SUBSTITUIDA').map(d=>[d.codigo,d.id]));
 const anterioresBase=new Map();for(const a of retrato.anteriores){if(!anterioresBase.has(a.disciplina_id))anterioresBase.set(a.disciplina_id,new Set());anterioresBase.get(a.disciplina_id).add(a.codigo);}
 const donoAnteriorBase=new Map();for(const a of retrato.anteriores){const s=donoAnteriorBase.get(a.codigo)??new Set();s.add(a.disciplina_id);donoAnteriorBase.set(a.codigo,s);}
 const lidas=[];let naoVazias=0;
 corpo.forEach((l,i)=>{
  const linha=i+2,cel=k=>m[k]===undefined?'':String(l?.[m[k]]??'').trim();
  if(!cel('id')&&!cel('codigo')&&!cel('nome'))return;
  naoVazias++;
  const id=cel('id').toLowerCase(),codigo=normalizarCodigo(cel('codigo'));
  if(!ID_DISCIPLINA.test(id))return div(linha,'ID_INVALIDO',{codigo_disciplina:codigo||null});
  if(!CODIGO.test(codigo))return div(linha,'CODIGO_INVALIDO',{id});
  const d=(c,extra={})=>div(linha,c,{id,codigo_disciplina:codigo,...extra});
  const nome=texto(cel('nome'),300);if(!nome||nome.length<2)return d('NOME_INVALIDO');
  const universo=rotulo(UNIVERSOS,cel('universo'));if(!universo)return d('UNIVERSO_DESCONHECIDO',{valor:cel('universo')});
  const situacao=rotulo(SITUACOES,cel('situacao'));if(!situacao)return d('SITUACAO_DESCONHECIDA',{valor:cel('situacao')});
  const n={};for(const k of ['versao_jupiter','creditos_aula','creditos_trabalho','creditos_total','ch_total','ce_estagio','cp_praticas','ext_extensao','atpa']){n[k]=inteiro(cel(k));if(n[k]===undefined)return d('NUMERO_INVALIDO',{campo:TITULOS[k],valor:cel(k)});}
  if(n.creditos_aula===null||n.creditos_trabalho===null)return d('CREDITOS_AUSENTES');
  const total=totalCreditos(n.creditos_aula,n.creditos_trabalho),ch=cargaHoraria(n.creditos_aula,n.creditos_trabalho);
  if(n.creditos_total!==null&&n.creditos_total!==total)return d('CREDITOS_TOTAL_DIVERGENTE',{aula:n.creditos_aula,trabalho:n.creditos_trabalho,total:n.creditos_total});
  if(n.ch_total!==null&&n.ch_total!==ch)aviso(linha,'CARGA_HORARIA_DIFERENTE_DO_CALCULO',{codigo_disciplina:codigo,planilha:n.ch_total,calculada:ch});
  const t={departamento:texto(cel('departamento'),60),prefixo:texto(cel('prefixo'),10),origem_registro:texto(cel('origem_registro'),120),curso_atendido:texto(cel('curso_atendido'),200),
   observacao_grade:texto(cel('observacao_grade'),2000),observacao_interna:texto(cel('observacao_interna'),2000),ativacao_jupiter:texto(dataCurta(cel('ativacao_jupiter')),20),desativacao_jupiter:texto(dataCurta(cel('desativacao_jupiter')),20)};
  const longo=Object.keys(t).find(k=>t[k]===undefined);if(longo)return d('TEXTO_LONGO_DEMAIS',{campo:longo});
  const departamento_tipo=tipoDepartamento(t.departamento);if(departamento_tipo===undefined)aviso(linha,'DEPARTAMENTO_SEM_TIPO',{codigo_disciplina:codigo,valor:t.departamento});
  const na_estrutura_atual=simNao(cel('na_estrutura_atual')),na_grade=simNao(cel('na_grade'));
  if(na_estrutura_atual===undefined||na_grade===undefined)return d('SIM_OU_NAO_INVALIDO',{campo:na_estrutura_atual===undefined?'na_estrutura_atual':'na_grade'});
  const modalidade=rotulo(MODALIDADES,cel('modalidade'));if(modalidade===undefined)return d('MODALIDADE_DESCONHECIDA',{valor:cel('modalidade')});
  const sem_planilha=semestre(cel('semestre_oferecimento'));if(sem_planilha===undefined)return d('SEMESTRE_DESCONHECIDO',{valor:cel('semestre_oferecimento')});
  if(t.curso_atendido&&universo!=='IP_PARA_OUTRAS')return d('CURSO_ATENDIDO_SO_IP_PARA_OUTRAS');
  if(cel('unidade_atendida'))aviso(linha,'UNIDADE_ATENDIDA_FICA_PARA_O_B10',{codigo_disciplina:codigo,valor:cel('unidade_atendida')});
  let link=texto(cel('link_jupiter'),500);if(link===undefined||(link&&!/^https:\/\/[^\s<>"]+$/.test(link))){aviso(linha,'LINK_JUPITER_IGNORADO',{codigo_disciplina:codigo});link=null;}
  const anteriores=codigosDoTexto(cel('anteriores'));
  if(anteriores.some(c=>!CODIGO.test(c)))return d('CODIGO_ANTERIOR_INVALIDO');
  if(anteriores.includes(codigo))return d('CODIGO_ANTERIOR_IGUAL_AO_ATUAL');
  lidas.push({linha,id,codigo,nome,universo,situacao,...t,departamento_tipo:departamento_tipo??null,link_jupiter:link,versao_jupiter:n.versao_jupiter,creditos_aula:n.creditos_aula,creditos_trabalho:n.creditos_trabalho,
   creditos_total:n.creditos_total??total,ch_total:n.ch_total??ch,ce_estagio:n.ce_estagio,cp_praticas:n.cp_praticas,ext_extensao:n.ext_extensao,atpa:n.atpa,
   // EC-R07: o semestre fica gravado só na disciplina do IP para outros cursos; nas demais ele sai da oferta e o da planilha é conferido.
   semestre_oferecimento:universo==='IP_PARA_OUTRAS'?sem_planilha:null,semestre_planilha:sem_planilha,
   na_estrutura_atual:na_estrutura_atual??0,selecionada_para_grade:na_grade??0,modalidade:modalidade??null,
   anteriores,substituida_por:cel('substituida_por'),criada_em:instante(dataHora(cel('criada_em')))});
 });
 // Repetições dentro do arquivo: as linhas envolvidas ficam todas de fora.
 const conta=(f)=>{const c=new Map();for(const x of lidas)for(const v of f(x))c.set(v,(c.get(v)??0)+1);return c;};
 const ids=conta(x=>[x.id]),codigos=conta(x=>[x.codigo]);
 const anterioresNoArquivo=new Map();for(const x of lidas)for(const a of x.anteriores){const s=anterioresNoArquivo.get(a)??new Set();s.add(x.id);anterioresNoArquivo.set(a,s);}
 const idDoCodigoNoArquivo=new Map(lidas.map(x=>[x.codigo,x.id]));
 const validas=[];
 for(const x of lidas){
  const d=(codigo,extra={})=>div(x.linha,codigo,{id:x.id,codigo_disciplina:x.codigo,...extra});
  if(ids.get(x.id)>1){d('ID_REPETIDO_NO_ARQUIVO');continue;}
  if(codigos.get(x.codigo)>1){d('CODIGO_REPETIDO_NO_ARQUIVO');continue;}
  const dono=porCodigo.get(x.codigo);if(dono&&dono!==x.id){d('CODIGO_DE_OUTRA_DISCIPLINA_NA_BASE');continue;}
  // Código atual citado como anterior por outra linha do arquivo: quem erra
  // é a outra linha (recusada abaixo); na base, o anterior já gravado vale.
  const antigoDeOutra=[...(donoAnteriorBase.get(x.codigo)??[])].some(o=>o!==x.id);if(antigoDeOutra){d('CODIGO_E_ANTERIOR_DE_OUTRA');continue;}
  const conflito=x.anteriores.find(a=>(porCodigo.get(a)&&porCodigo.get(a)!==x.id)||(idDoCodigoNoArquivo.get(a)&&idDoCodigoNoArquivo.get(a)!==x.id)||[...(anterioresNoArquivo.get(a)??[]),...(donoAnteriorBase.get(a)??[])].some(o=>o!==x.id));
  if(conflito){d('CODIGO_ANTERIOR_EM_USO',{anterior:conflito});continue;}
  let substituida_por_id=null;
  if(x.situacao==='SUBSTITUIDA'){const ref=x.substituida_por.trim();const alvo=ID_DISCIPLINA.test(ref.toLowerCase())?ref.toLowerCase():(idDoCodigoNoArquivo.get(normalizarCodigo(ref))??porCodigo.get(normalizarCodigo(ref)));
   if(!alvo||alvo===x.id||(!base.has(alvo)&&!ids.has(alvo))){d('SUBSTITUTA_NAO_LOCALIZADA');continue;}substituida_por_id=alvo;}
  validas.push({...x,substituida_por_id});
 }
 const aceitas=new Set(validas.map(x=>x.id));
 const finais=[];
 for(const x of validas){
  // Substituta que ficou de fora derruba a substituída (a chave estrangeira não fecharia).
  if(x.substituida_por_id&&!aceitas.has(x.substituida_por_id)&&!base.has(x.substituida_por_id)){div(x.linha,'SUBSTITUTA_NAO_LOCALIZADA',{id:x.id,codigo_disciplina:x.codigo});aceitas.delete(x.id);continue;}
  finais.push(x);
 }
 const oferta=arq.ofertas?planejarOfertas(arq.ofertas,{retrato,aceitas:new Map(finais.map(x=>[x.id,x])),base,porCodigo,div,aviso}):null;
 const disciplinas=[];
 for(const x of finais){
  const atual=base.get(x.id),jaTem=anterioresBase.get(x.id)??new Set();
  const anteriores=new Set(x.anteriores);if(atual&&atual.codigo!==x.codigo)anteriores.add(atual.codigo);// EC-R03
  const novosAnteriores=[...anteriores].filter(a=>!jaTem.has(a)).sort();
  const valores=Object.fromEntries(campos.map(k=>[k,x[k]]));
  const o=oferta?.porDisciplina.get(x.id)??null;
  // EC-R07: fora do IP para outros cursos, o semestre da planilha deve bater com o calculado pela oferta.
  if(o&&x.universo!=='IP_PARA_OUTRAS'&&x.semestre_planilha&&o.semestre&&o.semestre!==x.semestre_planilha)aviso(x.linha,'SEMESTRE_DIFERENTE_DA_OFERTA',{codigo_disciplina:x.codigo,planilha:SEMESTRES[x.semestre_planilha],pela_oferta:SEMESTRES[o.semestre]});
  if(!atual){disciplinas.push({acao:'NOVA',id:x.id,linha:x.linha,valores,criada_em:x.criada_em,anteriores_novos:novosAnteriores,oferta:o});continue;}
  const mudancas=campos.filter(k=>(atual[k]??null)!==(valores[k]??null)).map(k=>({campo:k,antes:atual[k]??null,depois:valores[k]??null}));
  if(novosAnteriores.length)mudancas.push({campo:'codigos_anteriores',antes:[...jaTem].sort().join(', ')||null,depois:[...new Set([...jaTem,...novosAnteriores])].sort().join(', ')});
  if(o?.mudou_oferta)mudancas.push({campo:'oferta',antes:o.resumo_antes,depois:o.resumo_depois});
  if(o?.mudou_requisitos)mudancas.push({campo:'requisitos',antes:o.requisitos_antes,depois:o.requisitos_depois});
  disciplinas.push({acao:mudancas.length?'ALTERADA':'IGUAL',id:x.id,linha:x.linha,versao:atual.versao,valores,mudancas,anteriores_novos:novosAnteriores,oferta:o});
 }
 // Substitutas antes das substituídas, para a chave estrangeira.
 disciplinas.sort((a,b)=>(a.valores.substituida_por_id?1:0)-(b.valores.substituida_por_id?1:0));
 const quantos=a=>disciplinas.filter(x=>x.acao===a).length;
 const historico=resumoHistorico(arq.historico);
 if(historico?.alteracoes)aviso(null,'HISTORICO_DA_PLANILHA_COM_ALTERACOES_NAO_IMPORTADAS',{quantas:historico.alteracoes});
 const resumo={fonte:FONTE,formato:arq.formato,lote,linhas:naoVazias,
  novas:quantos('NOVA'),alteradas:quantos('ALTERADA'),iguais:quantos('IGUAL'),recusadas:divergencias.filter(x=>!x.aba).length,avisos:avisos.length,
  na_base_fora_do_arquivo:retrato.disciplinas.filter(d=>!lidas.some(x=>x.id===d.id)).length,
  por_universo:Object.fromEntries(Object.keys(UNIVERSOS).map(u=>[u,disciplinas.filter(x=>x.valores.universo===u).length])),
  por_situacao:Object.fromEntries(Object.keys(SITUACOES).map(s=>[s,disciplinas.filter(x=>x.valores.situacao===s).length])),
  com_codigos_anteriores:disciplinas.filter(x=>x.anteriores_novos.length).length,
  colunas_completas:presentes.size===CAMPOS_COMPLETOS.length?'TODAS':[...presentes],
  oferta:oferta?oferta.resumo:'ABA_OFERTA_HABILITACAO_AUSENTE_OFERTA_NAO_MEXIDA',
  historico_planilha:historico,
  divergencias:Object.fromEntries([...new Set(divergencias.map(d=>d.codigo))].map(c=>[c,divergencias.filter(d=>d.codigo===c).length])),
  campos_alterados:Object.fromEntries([...new Set(disciplinas.flatMap(x=>(x.mudancas??[]).map(y=>y.campo)))].map(c=>[c,disciplinas.filter(x=>x.mudancas?.some(y=>y.campo===c)).length]))};
 return {disciplinas,divergencias,avisos,resumo,curriculos_novos:oferta?.curriculos_novos??[],campos};
}

function resumoHistorico(linhas){
 if(!linhas?.length)return null;const cab=linhas[0].map(sem),op=cab.indexOf('operacao');if(op<0)return null;
 const corpo=linhas.slice(1).filter(l=>!vazia(l));
 return {linhas:corpo.length,criacoes:corpo.filter(l=>sem(l[op])==='criada').length,alteracoes:corpo.filter(l=>sem(l[op])!=='criada').length};
}

// Aba OFERTA_HABILITACAO (EC-R23): para cada disciplina aceita, a oferta e
// os requisitos nos currículos que vieram no arquivo passam a ser os do
// arquivo. Linha recusada de uma disciplina deixa a oferta dela como está.
const OFERTA_TITULOS={id:'disciplina_id',codigo:'codigo',curriculo:'curriculo',curso:'curso',habilitacao_codigo:'habilitacao_codigo',habilitacao:'habilitacao',tipo:'tipo',periodo:'periodo_ideal',semestre:'semestre_oferecimento',ajustada:'oferta_ajustada',requisitos:'requisitos_resumo'};
const lista=s=>[...s].sort().join(',');
// requisitos_resumo: "A", "A e B", "(A ou B)", "(A ou B) e C". Mesmo grupo =
// alternativas ("ou"); grupos diferentes valem todos ("e") (EC-R11).
// Devolve [{codigo,grupo,relacao}] (vazio sem requisito) ou undefined.
export function lerRequisitos(v){
 const s=String(v??'').replace(/\s+/g,' ').trim();if(!s)return [];
 const termos=s.split(/\s+e\s+/i),itens=[];
 for(const [g,termo] of termos.entries()){
  let x=termo.trim();const parenteses=/^\((.*)\)$/.exec(x);if(parenteses)x=parenteses[1];
  if(/[()]/.test(x))return undefined;
  const brutas=x.split(/\s+ou\s+/i).map(c=>c.trim());if(brutas.some(c=>!/^[A-Za-z0-9]+$/.test(c)))return undefined;
  const alternativas=brutas.map(normalizarCodigo);
  if(alternativas.some(c=>!CODIGO.test(c)))return undefined;
  if(alternativas.length>1&&termos.length>1&&!parenteses)return undefined;
  for(const c of alternativas)itens.push({codigo:c,grupo:g+1,relacao:alternativas.length>1?'OU':termos.length>1?'E':'UNICO'});
 }
 return new Set(itens.map(i=>i.codigo)).size===itens.length?itens:undefined;
}
const chaveReq=l=>lista(l.map(r=>`${r.grupo}:${r.codigo}:${r.relacao}`));
const textoReq=l=>{const g=new Map();for(const r of l){const a=g.get(r.grupo)??[];a.push(r.codigo);g.set(r.grupo,a);}return [...g.keys()].sort((a,b)=>a-b).map(k=>g.get(k).length>1?`(${g.get(k).join(' ou ')})`:g.get(k)[0]).join(' e ');};
function planejarOfertas(linhas,{retrato,aceitas,base,porCodigo,div,aviso}){
 const cab=(linhas[0]??[]).map(sem),m={};for(const [k,tt] of Object.entries(OFERTA_TITULOS)){const i=cab.indexOf(tt);if(i>=0)m[k]=i;}
 const falta=['id','curriculo','tipo'].filter(k=>m[k]===undefined);if(falta.length)throw new Error('ABA_OFERTA_SEM_'+falta.map(k=>OFERTA_TITULOS[k].toUpperCase()).join('_'));
 const habs=retrato.habilitacoes??[],curriculosBase=new Map((retrato.curriculos??[]).map(c=>[c.codigo,c]));
 const habDoCurriculo=c=>curriculosBase.get(c)?.habilitacao_id?habs.find(h=>h.id===curriculosBase.get(c).habilitacao_id):habs.find(h=>h.curso_codigo===c.slice(0,5)&&h.codigo_jupiter===c.slice(5,9));
 const dv=(linha,codigo,extra={})=>div(linha,codigo,{aba:'OFERTA_HABILITACAO',...extra});
 const recusadas=new Set(),lidas=[],curriculosNoArquivo=new Set();
 linhas.slice(1).forEach((l,i)=>{
  if(vazia(l))return;const linha=i+2,cel=k=>m[k]===undefined?'':String(l[m[k]]??'').trim();
  const id=cel('id').toLowerCase(),codigo=normalizarCodigo(cel('codigo')),curriculo=cel('curriculo').replace(/\.0+$/,'');
  const d=(c,extra={})=>{dv(linha,c,{id,codigo_disciplina:codigo||null,curriculo,...extra});if(ID_DISCIPLINA.test(id))recusadas.add(id);};
  if(!ID_DISCIPLINA.test(id))return dv(linha,'ID_INVALIDO',{codigo_disciplina:codigo||null});
  if(!/^\d{12}$/.test(curriculo))return d('CURRICULO_INVALIDO');
  curriculosNoArquivo.add(curriculo);
  const disc=aceitas.get(id);if(!disc)return dv(linha,base.has(id)?'OFERTA_DE_DISCIPLINA_RECUSADA':'OFERTA_SEM_DISCIPLINA',{id,codigo_disciplina:codigo||null,curriculo});
  if(codigo&&codigo!==disc.codigo)return d('OFERTA_COM_OUTRO_CODIGO',{codigo_na_disciplina:disc.codigo});
  const curso=cel('curso');if(curso&&!curso.startsWith(curriculo.slice(0,5)))return d('CURRICULO_INCOERENTE',{curso});
  const hc=cel('habilitacao_codigo').replace(/\.0+$/,'');if(hc&&(!/^\d{1,4}$/.test(hc)||hc.padStart(4,'0')!==curriculo.slice(5,9)))return d('CURRICULO_INCOERENTE',{habilitacao_codigo:hc});
  if(!habDoCurriculo(curriculo))return d('HABILITACAO_NAO_CADASTRADA',{curso:curriculo.slice(0,5),habilitacao:curriculo.slice(5,9)});
  const tipo=tipoOferta(cel('tipo'));if(!tipo)return d('TIPO_DESCONHECIDO',{valor:cel('tipo')});
  const periodo=inteiro(cel('periodo'));if(periodo===undefined||(periodo!==null&&(periodo<1||periodo>20)))return d('PERIODO_INVALIDO',{valor:cel('periodo')});
  if(simNao(cel('ajustada'))===1)return d('OFERTA_AJUSTADA_FICA_PARA_O_B10');
  const requisitos=lerRequisitos(cel('requisitos'));if(!requisitos)return d('REQUISITO_INVALIDO',{valor:cel('requisitos')});
  const s=semestre(cel('semestre'));const calc=periodo===null?null:periodo%2?'PRIMEIRO':'SEGUNDO';
  if(s&&calc&&s!==calc)aviso(linha,'SEMESTRE_DA_OFERTA_DIFERENTE_DO_PERIODO',{aba:'OFERTA_HABILITACAO',codigo_disciplina:disc.codigo,curriculo,periodo,planilha:cel('semestre')});
  lidas.push({linha,id,curriculo,tipo,periodo_ideal:periodo,requisitos});
 });
 const chave=x=>x.curriculo+'|'+x.id,repetidas=new Map();for(const x of lidas)repetidas.set(chave(x),(repetidas.get(chave(x))??0)+1);
 for(const x of lidas)if(repetidas.get(chave(x))>1){dv(x.linha,'OFERTA_REPETIDA',{id:x.id,curriculo:x.curriculo});recusadas.add(x.id);}
 for(const id of recusadas)if(aceitas.has(id))aviso(null,'OFERTA_DA_DISCIPLINA_NAO_ATUALIZADA',{aba:'OFERTA_HABILITACAO',codigo_disciplina:aceitas.get(id).codigo});
 // Currículos que ainda não existem na base são criados (vigentes), se a habilitação estiver cadastrada.
 const curriculos_novos=[...curriculosNoArquivo].filter(c=>!curriculosBase.has(c)&&habDoCurriculo(c)).sort().map(c=>{const h=habDoCurriculo(c);return {codigo:c,curso_id:h.curso_id,habilitacao_id:h.id};});
 const rotuloCurriculo=c=>habDoCurriculo(c)?.nome_curto??c,ordemHab=c=>habDoCurriculo(c)?.ordem_principal??99;
 const resumoOferta=l=>l.length?[...l].sort((a,b)=>ordemHab(a.curriculo)-ordemHab(b.curriculo)||a.curriculo.localeCompare(b.curriculo)).map(o=>`${rotuloCurriculo(o.curriculo)}: ${TIPOS[o.tipo]}${o.periodo_ideal?`, ${o.periodo_ideal}º período`:''}`).join('; '):null;
 const resumoRequisitos=l=>{const r=[...l].filter(o=>o.requisitos.length).sort((a,b)=>ordemHab(a.curriculo)-ordemHab(b.curriculo)||a.curriculo.localeCompare(b.curriculo)).map(o=>`${rotuloCurriculo(o.curriculo)}: ${textoReq(o.requisitos)}`);return r.length?r.join('; '):null;};
 const ofertasBase=new Map();for(const o of retrato.ofertas??[]){const l=ofertasBase.get(o.disciplina_id)??[];l.push(o);ofertasBase.set(o.disciplina_id,l);}
 const reqBase=new Map();for(const r of retrato.requisitos??[]){const k=r.curriculo_codigo+'|'+r.disciplina_id,l=reqBase.get(k)??[];l.push({codigo:r.requisito_codigo,grupo:r.grupo??null,relacao:r.relacao});reqBase.set(k,l);}
 // Requisito aponta a disciplina do catálogo (arquivo ou base) com aquele código atual, quando há.
 const idDoCodigo=new Map([...porCodigo]);for(const x of aceitas.values())idDoCodigo.set(x.codigo,x.id);
 const porDisciplina=new Map();let ofertasLidas=0,requisitosLidos=0;
 const grupos=new Map();for(const x of lidas){if(recusadas.has(x.id))continue;const l=grupos.get(x.id)??[];l.push(x);grupos.set(x.id,l);}
 for(const id of aceitas.keys()){
  if(recusadas.has(id))continue;
  const desejadas=grupos.get(id)??[];
  // Só os currículos que vieram no arquivo; os demais ficam como estão.
  const atuais=(ofertasBase.get(id)??[]).filter(o=>curriculosNoArquivo.has(o.curriculo_codigo)).map(o=>({curriculo:o.curriculo_codigo,tipo:o.tipo,periodo_ideal:o.periodo_ideal??null,requisitos:reqBase.get(o.curriculo_codigo+'|'+id)??[]}));
  if(!desejadas.length&&!atuais.length)continue;
  const mapaAtual=new Map(atuais.map(o=>[o.curriculo,o]));
  const novas=[],alteradas=[],removidas=atuais.filter(o=>!desejadas.some(x=>x.curriculo===o.curriculo)).map(o=>o.curriculo);
  const requisitosTrocados=[];
  for(const x of desejadas){const a=mapaAtual.get(x.curriculo);
   if(!a)novas.push(x);else if(a.tipo!==x.tipo||(a.periodo_ideal??null)!==(x.periodo_ideal??null))alteradas.push(x);
   if(!a?x.requisitos.length:chaveReq(a.requisitos)!==chaveReq(x.requisitos))requisitosTrocados.push(x.curriculo);}
  for(const c of removidas)if(mapaAtual.get(c).requisitos.length)requisitosTrocados.push(c);
  const desejadasOrd=desejadas;
  ofertasLidas+=desejadas.length;requisitosLidos+=desejadas.reduce((s,x)=>s+x.requisitos.length,0);
  const periodos=desejadas.map(x=>x.periodo_ideal).filter(p=>p!==null),sems=new Set(periodos.map(p=>p%2?'PRIMEIRO':'SEGUNDO'));
  porDisciplina.set(id,{curriculos:[...curriculosNoArquivo].sort(),desejadas:desejadasOrd,novas,alteradas,removidas,requisitos_trocados:[...new Set(requisitosTrocados)].sort(),
   requisitos:desejadasOrd.flatMap(x=>x.requisitos.map(r=>({curriculo:x.curriculo,...r,disciplina_id:idDoCodigo.get(r.codigo)??null}))).filter(r=>requisitosTrocados.includes(r.curriculo)),
   semestre:sems.size===2?'AMBOS':sems.size?[...sems][0]:null,
   mudou_oferta:Boolean(novas.length||alteradas.length||removidas.length),mudou_requisitos:requisitosTrocados.length>0,
   resumo_antes:resumoOferta(atuais),resumo_depois:resumoOferta(desejadasOrd),requisitos_antes:resumoRequisitos(atuais),requisitos_depois:resumoRequisitos(desejadasOrd)});
 }
 const soma=k=>[...porDisciplina.values()].reduce((s,o)=>s+o[k].length,0);
 const resumo={linhas:linhas.slice(1).filter(l=>!vazia(l)).length,curriculos:[...curriculosNoArquivo].sort(),curriculos_novos:curriculos_novos.map(c=>c.codigo),
  disciplinas_com_oferta:porDisciplina.size,ofertas_no_arquivo:ofertasLidas,requisitos_no_arquivo:requisitosLidos,
  ofertas_novas:soma('novas'),ofertas_alteradas:soma('alteradas'),ofertas_removidas:soma('removidas'),disciplinas_com_requisitos_trocados:[...porDisciplina.values()].filter(o=>o.mudou_requisitos).length,
  disciplinas_sem_oferta_atualizada:[...recusadas].filter(id=>aceitas.has(id)).length};
 return {porDisciplina,curriculos_novos,resumo};
}

const historico=(id,carga,agora,{campo=null,antes=null,depois=null}={})=>`INSERT INTO ec_historico (disciplina_id,operacao,campo,valor_anterior,valor_novo,origem,importacao_id,registrado_em) SELECT ${q(id)},${q(campo?'ALTERADA':'CRIADA')},${q(campo)},${q(antes===null?null:String(antes).slice(0,2000))},${q(depois===null?null:String(depois).slice(0,2000))},'IMPORTACAO',${q(carga)},${q(agora)}`;
export function sqlCarga({carga,lote,resumo,agora,curriculos_novos=[]}){
 return [`INSERT INTO ec_cargas (id,origem,arquivo_sha256,linhas,novas,alteradas,iguais,recusadas,importada_em) VALUES (${q(carga)},'PLANILHA_DISCIPLINAS',${q(lote)},${resumo.linhas},${resumo.novas},${resumo.alteradas},${resumo.iguais},${resumo.recusadas},${q(agora)})`,
  ...curriculos_novos.map(c=>`INSERT INTO ec_curriculos (codigo,curso_id,habilitacao_id,vigente,atualizado_em) VALUES (${q(c.codigo)},${q(c.curso_id)},${q(c.habilitacao_id)},1,${q(agora)}) ON CONFLICT(codigo) DO NOTHING`)];
}
// Oferta de uma disciplina: tira os requisitos que mudam, aplica a oferta
// e deixa a gravação dos requisitos para sqlRequisitos, depois de todas as
// disciplinas (o requisito pode ser uma disciplina de outro grupo).
function sqlOferta(x,guarda){
 const o=x.oferta;if(!o)return [];const w=` WHERE ${guarda}`;
 return [
  ...o.requisitos_trocados.map(c=>`DELETE FROM ec_requisitos WHERE curriculo_codigo=${q(c)} AND disciplina_id=${q(x.id)} AND ${guarda}`),
  ...o.removidas.map(c=>`DELETE FROM ec_ofertas WHERE curriculo_codigo=${q(c)} AND disciplina_id=${q(x.id)} AND ${guarda}`),
  ...[...o.novas,...o.alteradas].map(y=>`INSERT INTO ec_ofertas (curriculo_codigo,disciplina_id,tipo,periodo_ideal) SELECT ${q(y.curriculo)},${q(x.id)},${q(y.tipo)},${q(y.periodo_ideal)}${w} ON CONFLICT(curriculo_codigo,disciplina_id) DO UPDATE SET tipo=excluded.tipo,periodo_ideal=excluded.periodo_ideal`)];
}
export function sqlRequisitos(lista){
 return lista.flatMap(x=>(x.oferta?.requisitos??[]).map(r=>`INSERT INTO ec_requisitos (curriculo_codigo,disciplina_id,requisito_codigo,requisito_disciplina_id,tipo_requisito,grupo,relacao) SELECT ${q(r.curriculo)},${q(x.id)},${q(r.codigo)},(SELECT id FROM ec_disciplinas WHERE id=${q(r.disciplina_id)}),'Não informado',${r.grupo},${q(r.relacao)} WHERE EXISTS (SELECT 1 FROM ec_ofertas WHERE curriculo_codigo=${q(r.curriculo)} AND disciplina_id=${q(x.id)}) AND NOT EXISTS (SELECT 1 FROM ec_requisitos WHERE curriculo_codigo=${q(r.curriculo)} AND disciplina_id=${q(x.id)} AND requisito_codigo=${q(r.codigo)})`));
}
// Instruções de uma disciplina. A alteração só vale se a versão ainda é a
// do plano: senão nada dela é gravado e a conferência final acusa.
export function sqlDisciplina(x,{carga,agora}){
 const v=x.valores,campos=Object.keys(v),ant=a=>`INSERT INTO ec_codigos_anteriores (disciplina_id,codigo,registrado_em) SELECT ${q(x.id)},${q(a)},${q(agora)} WHERE EXISTS (SELECT 1 FROM ec_disciplinas WHERE id=${q(x.id)} AND importacao_id=${q(carga)}) ON CONFLICT DO NOTHING`;
 if(x.acao==='NOVA')return [
  `INSERT INTO ec_disciplinas (id,${campos.join(',')},importacao_id,criada_em,atualizada_em,versao) VALUES (${q(x.id)},${campos.map(k=>q(v[k])).join(',')},${q(carga)},${q(x.criada_em??agora)},${q(agora)},1)`,
  historico(x.id,carga,agora),...x.anteriores_novos.map(ant),...sqlOferta(x,`EXISTS (SELECT 1 FROM ec_disciplinas WHERE id=${q(x.id)} AND importacao_id=${q(carga)})`)];
 if(x.acao!=='ALTERADA')return [];
 const mesma=`EXISTS (SELECT 1 FROM ec_disciplinas WHERE id=${q(x.id)} AND versao=${x.versao})`;
 return [
  ...x.mudancas.map(m=>historico(x.id,carga,agora,m)+` WHERE ${mesma}`),
  ...sqlOferta(x,mesma),
  `UPDATE ec_disciplinas SET ${campos.map(k=>`${k}=${q(v[k])}`).join(',')},importacao_id=${q(carga)},atualizada_em=${q(agora)},atualizada_por_pessoa_id=NULL,versao=versao+1 WHERE id=${q(x.id)} AND versao=${x.versao}`,
  ...x.anteriores_novos.map(ant)];
}
