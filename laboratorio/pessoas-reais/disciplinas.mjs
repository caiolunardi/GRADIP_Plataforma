// Carga da planilha DISCIPLINAS no catálogo mínimo (B3, EC-R20). A aba
// DISCIPLINAS, exportada em CSV pelo responsável, vira um plano: novas,
// alteradas (com o antes e o depois de cada campo), iguais e divergências.
// Nada é corrigido em silêncio: linha com dado inválido ou ambíguo fica de
// fora, com o motivo. Disciplina que não veio no arquivo não é apagada nem
// alterada. A planilha e o CSV nunca entram no Git; o teste usa dados
// fictícios.
import {sqlValor as q} from './importacao.mjs';
import {lerCsv,instante} from './historico-trt.mjs';
import {CODIGO,ID_DISCIPLINA,UNIVERSOS,SITUACOES,normalizarCodigo,codigosDoTexto,cargaHoraria,totalCreditos} from '../../shared/disciplinas.mjs';

export const FONTE='Planilha DISCIPLINAS (aba DISCIPLINAS)';
const sem=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
// Títulos lidos pelo nome (a planilha avisa: "dá para reordenar, não renomeie").
const TITULOS={id:'disciplina_id',codigo:'codigo',anteriores:'codigos_anteriores',versao_jupiter:'versao',nome:'nome',universo:'universo',departamento:'departamento',prefixo:'prefixo',
 creditos_aula:'creditos_aula',creditos_trabalho:'creditos_trabalho',creditos_total:'creditos_total',ch_total:'ch_total',situacao:'situacao',substituida_por:'substituida_por',
 link_jupiter:'link_jupiter',origem_registro:'origem_registro',criada_em:'criada_em'};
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

// Campos que a carga grava e compara, na ordem da ficha.
export const CAMPOS=['codigo','versao_jupiter','nome','universo','departamento','prefixo','creditos_aula','creditos_trabalho','creditos_total','ch_total','situacao','substituida_por_id','link_jupiter','origem_registro'];

// retrato = {disciplinas:[linhas de ec_disciplinas], anteriores:[{disciplina_id,codigo}]}.
export function planejarDisciplinas(csv,{retrato,lote}){
 const linhas=lerCsv(csv);if(!linhas.length)throw new Error('CSV_VAZIO');
 const m=mapearCabecalhoDisciplinas(linhas[0]),corpo=linhas.slice(1);
 const divergencias=[],avisos=[];const div=(linha,codigo,extra={})=>divergencias.push({linha,codigo,...extra});const aviso=(linha,codigo,extra={})=>avisos.push({linha,codigo,...extra});
 const base=new Map(retrato.disciplinas.map(d=>[d.id,d])),porCodigo=new Map(retrato.disciplinas.filter(d=>d.situacao!=='SUBSTITUIDA').map(d=>[d.codigo,d.id]));
 const anterioresBase=new Map();for(const a of retrato.anteriores){if(!anterioresBase.has(a.disciplina_id))anterioresBase.set(a.disciplina_id,new Set());anterioresBase.get(a.disciplina_id).add(a.codigo);}
 const donoAnteriorBase=new Map();for(const a of retrato.anteriores){const s=donoAnteriorBase.get(a.codigo)??new Set();s.add(a.disciplina_id);donoAnteriorBase.set(a.codigo,s);}
 const lidas=[];let naoVazias=0;
 corpo.forEach((l,i)=>{
  const linha=i+2,cel=k=>m[k]===undefined?'':String(l[m[k]]??'').trim();
  if(!cel('id')&&!cel('codigo')&&!cel('nome'))return;
  naoVazias++;
  const id=cel('id').toLowerCase(),codigo=normalizarCodigo(cel('codigo'));
  if(!ID_DISCIPLINA.test(id))return div(linha,'ID_INVALIDO',{codigo_disciplina:codigo||null});
  if(!CODIGO.test(codigo))return div(linha,'CODIGO_INVALIDO',{id});
  const nome=texto(cel('nome'),300);if(!nome||nome.length<2)return div(linha,'NOME_INVALIDO',{id,codigo_disciplina:codigo});
  const universo=rotulo(UNIVERSOS,cel('universo'));if(!universo)return div(linha,'UNIVERSO_DESCONHECIDO',{id,codigo_disciplina:codigo,valor:cel('universo')});
  const situacao=rotulo(SITUACOES,cel('situacao'));if(!situacao)return div(linha,'SITUACAO_DESCONHECIDA',{id,codigo_disciplina:codigo,valor:cel('situacao')});
  const n={};for(const k of ['versao_jupiter','creditos_aula','creditos_trabalho','creditos_total','ch_total']){n[k]=inteiro(cel(k));if(n[k]===undefined)return div(linha,'NUMERO_INVALIDO',{id,codigo_disciplina:codigo,campo:TITULOS[k],valor:cel(k)});}
  if(n.creditos_aula===null||n.creditos_trabalho===null)return div(linha,'CREDITOS_AUSENTES',{id,codigo_disciplina:codigo});
  const total=totalCreditos(n.creditos_aula,n.creditos_trabalho),ch=cargaHoraria(n.creditos_aula,n.creditos_trabalho);
  if(n.creditos_total!==null&&n.creditos_total!==total)return div(linha,'CREDITOS_TOTAL_DIVERGENTE',{id,codigo_disciplina:codigo,aula:n.creditos_aula,trabalho:n.creditos_trabalho,total:n.creditos_total});
  if(n.ch_total!==null&&n.ch_total!==ch)aviso(linha,'CARGA_HORARIA_DIFERENTE_DO_CALCULO',{codigo_disciplina:codigo,planilha:n.ch_total,calculada:ch});
  const departamento=texto(cel('departamento'),60),prefixo=texto(cel('prefixo'),10),origem=texto(cel('origem_registro'),120);
  if(departamento===undefined||prefixo===undefined||origem===undefined)return div(linha,'TEXTO_LONGO_DEMAIS',{id,codigo_disciplina:codigo});
  let link=texto(cel('link_jupiter'),500);if(link===undefined||(link&&!/^https:\/\/[^\s<>"]+$/.test(link))){aviso(linha,'LINK_JUPITER_IGNORADO',{codigo_disciplina:codigo});link=null;}
  const anteriores=codigosDoTexto(cel('anteriores'));
  if(anteriores.some(c=>!CODIGO.test(c)))return div(linha,'CODIGO_ANTERIOR_INVALIDO',{id,codigo_disciplina:codigo});
  if(anteriores.includes(codigo))return div(linha,'CODIGO_ANTERIOR_IGUAL_AO_ATUAL',{id,codigo_disciplina:codigo});
  lidas.push({linha,id,codigo,nome,universo,situacao,departamento,prefixo,link_jupiter:link,origem_registro:origem,versao_jupiter:n.versao_jupiter,creditos_aula:n.creditos_aula,creditos_trabalho:n.creditos_trabalho,
   creditos_total:n.creditos_total??total,ch_total:n.ch_total??ch,anteriores,substituida_por:cel('substituida_por'),criada_em:instante(cel('criada_em'))});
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
 // Substituta que ficou de fora derruba a substituída (a chave estrangeira não fecharia).
 const aceitas=new Set(validas.map(x=>x.id));
 const disciplinas=[];
 for(const x of validas){
  if(x.substituida_por_id&&!aceitas.has(x.substituida_por_id)&&!base.has(x.substituida_por_id)){div(x.linha,'SUBSTITUTA_NAO_LOCALIZADA',{id:x.id,codigo_disciplina:x.codigo});continue;}
  const atual=base.get(x.id),jaTem=anterioresBase.get(x.id)??new Set();
  const anteriores=new Set(x.anteriores);if(atual&&atual.codigo!==x.codigo)anteriores.add(atual.codigo);// EC-R03
  const novosAnteriores=[...anteriores].filter(a=>!jaTem.has(a)).sort();
  const valores=Object.fromEntries(CAMPOS.map(k=>[k,x[k]]));
  if(!atual){disciplinas.push({acao:'NOVA',id:x.id,linha:x.linha,valores,criada_em:x.criada_em,anteriores_novos:novosAnteriores});continue;}
  const mudancas=CAMPOS.filter(k=>(atual[k]??null)!==(valores[k]??null)).map(k=>({campo:k,antes:atual[k]??null,depois:valores[k]??null}));
  if(novosAnteriores.length)mudancas.push({campo:'codigos_anteriores',antes:[...jaTem].sort().join(', ')||null,depois:[...new Set([...jaTem,...novosAnteriores])].sort().join(', ')});
  disciplinas.push({acao:mudancas.length?'ALTERADA':'IGUAL',id:x.id,linha:x.linha,versao:atual.versao,valores,mudancas,anteriores_novos:novosAnteriores});
 }
 // Substitutas antes das substituídas, para a chave estrangeira.
 disciplinas.sort((a,b)=>(a.valores.substituida_por_id?1:0)-(b.valores.substituida_por_id?1:0));
 const quantos=a=>disciplinas.filter(x=>x.acao===a).length;
 const resumo={fonte:FONTE,lote,linhas:naoVazias,
  novas:quantos('NOVA'),alteradas:quantos('ALTERADA'),iguais:quantos('IGUAL'),recusadas:divergencias.length,avisos:avisos.length,
  na_base_fora_do_arquivo:retrato.disciplinas.filter(d=>!lidas.some(x=>x.id===d.id)).length,
  por_universo:Object.fromEntries(Object.keys(UNIVERSOS).map(u=>[u,disciplinas.filter(x=>x.valores.universo===u).length])),
  por_situacao:Object.fromEntries(Object.keys(SITUACOES).map(s=>[s,disciplinas.filter(x=>x.valores.situacao===s).length])),
  com_codigos_anteriores:disciplinas.filter(x=>x.anteriores_novos.length).length,
  divergencias:Object.fromEntries([...new Set(divergencias.map(d=>d.codigo))].map(c=>[c,divergencias.filter(d=>d.codigo===c).length])),
  campos_alterados:Object.fromEntries([...new Set(disciplinas.flatMap(x=>(x.mudancas??[]).map(y=>y.campo)))].map(c=>[c,disciplinas.filter(x=>x.mudancas?.some(y=>y.campo===c)).length]))};
 return {disciplinas,divergencias,avisos,resumo};
}

const historico=(id,carga,agora,{campo=null,antes=null,depois=null}={})=>`INSERT INTO ec_historico (disciplina_id,operacao,campo,valor_anterior,valor_novo,origem,importacao_id,registrado_em) SELECT ${q(id)},${q(campo?'ALTERADA':'CRIADA')},${q(campo)},${q(antes===null?null:String(antes))},${q(depois===null?null:String(depois))},'IMPORTACAO',${q(carga)},${q(agora)}`;
export function sqlCarga({carga,lote,resumo,agora}){
 return [`INSERT INTO ec_cargas (id,origem,arquivo_sha256,linhas,novas,alteradas,iguais,recusadas,importada_em) VALUES (${q(carga)},'PLANILHA_DISCIPLINAS',${q(lote)},${resumo.linhas},${resumo.novas},${resumo.alteradas},${resumo.iguais},${resumo.recusadas},${q(agora)})`];
}
// Instruções de uma disciplina. A alteração só vale se a versão ainda é a
// do plano: senão nada dela é gravado e a conferência final acusa.
export function sqlDisciplina(x,{carga,agora}){
 const v=x.valores,ant=a=>`INSERT INTO ec_codigos_anteriores (disciplina_id,codigo,registrado_em) SELECT ${q(x.id)},${q(a)},${q(agora)} WHERE EXISTS (SELECT 1 FROM ec_disciplinas WHERE id=${q(x.id)} AND importacao_id=${q(carga)}) ON CONFLICT DO NOTHING`;
 if(x.acao==='NOVA')return [
  `INSERT INTO ec_disciplinas (id,${CAMPOS.join(',')},importacao_id,criada_em,atualizada_em,versao) VALUES (${q(x.id)},${CAMPOS.map(k=>q(v[k])).join(',')},${q(carga)},${q(x.criada_em??agora)},${q(agora)},1)`,
  historico(x.id,carga,agora),...x.anteriores_novos.map(ant)];
 if(x.acao!=='ALTERADA')return [];
 const mesma=`EXISTS (SELECT 1 FROM ec_disciplinas WHERE id=${q(x.id)} AND versao=${x.versao})`;
 return [
  ...x.mudancas.map(m=>historico(x.id,carga,agora,m)+` WHERE ${mesma}`),
  `UPDATE ec_disciplinas SET ${CAMPOS.map(k=>`${k}=${q(v[k])}`).join(',')},importacao_id=${q(carga)},atualizada_em=${q(agora)},atualizada_por_pessoa_id=NULL,versao=versao+1 WHERE id=${q(x.id)} AND versao=${x.versao}`,
  ...x.anteriores_novos.map(ant)];
}
