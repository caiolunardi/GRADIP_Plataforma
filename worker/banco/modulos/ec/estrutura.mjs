import {instrucoesPeriodo} from '../ins.mjs';
import {MARCA,INSTANTE,ATOR,PERFIL_USADO} from '../../unidade.mjs';
import {mestreDaConta,nivelMenuSql} from '../../portal-politica.mjs';
import {todas} from '../../d1.mjs';
import {sha256Hex} from '../../impressao.mjs';
import {ID_DISCIPLINA} from '../../../../shared/disciplinas.mjs';
import {CODIGO,disciplinaEfetiva,departamento,normalizar,TIPOS,semestreDasOfertas} from '../../../../shared/estrutura/contrato.mjs';
import {AJUSTAVEIS,LOCAIS,validarEdicao} from '../../../../shared/estrutura/ficha.mjs';
import {planoUnidade_} from '../../../../shared/estrutura/legado-unidade.mjs';
import {BASE_EC,parseEc} from './importacao-estrutura.mjs';
import {retratoEstrutura} from './base-estrutura.mjs';
const leitura='SELECT $resultado AS dados WHERE '+MARCA;
const baseIgual=['base','PREVIA_DESATUALIZADA','EXISTS(SELECT 1 FROM ec_estado WHERE id=1 AND revisao=$base AND config_versao=$config_versao)'];
const autor=['autor','CONTA_DE_SETOR',ATOR+' IS NOT NULL'];
const paramsBase=r=>({base:r.estado.revisao,config_versao:r.estado.config_versao});
const invalido=()=>({motivo:'CAMPO_INVALIDO'});
const simples=(d,campos)=>Object.keys(d).some(k=>!campos.includes(k));
const jsonCampo=(x,k)=>"json_extract("+x+",'$."+k+"')";
const valoresOferta=a=>JSON.stringify(a.map(({curriculo_codigo,tipo,periodo_ideal})=>({curriculo_codigo,tipo,periodo_ideal})).sort((a,b)=>a.curriculo_codigo.localeCompare(b.curriculo_codigo)));
export function efetivas(r){const ajustes=new Map(r.ec_ajustes_disciplina.map(a=>[a.disciplina_id,a])),ofertas=new Map(),ajustadas=new Map();for(const [lista,mapa] of [[r.ec_ofertas,ofertas],[r.ec_ajustes_oferta,ajustadas]])for(const o of lista){const l=mapa.get(o.disciplina_id)??[];l.push(o);mapa.set(o.disciplina_id,l);}return r.ec_disciplinas.map(d=>disciplinaEfetiva(d,ajustes.get(d.id),ajustadas.get(d.id)??[],ofertas.get(d.id)??[],r.ec_curriculos,r.ins_habilitacoes));}
const resumo=d=>({...d,origem:d.dados_jupiter?'estrutura':d.universo==='IP_PARA_OUTRAS'?'outros':'catalogo'});
function campoDepartamento(codigo,dep){const d=dep??departamento(codigo);return {departamento:d,departamento_tipo:['PSA','PSC','PSE','PST'].includes(d)?'DEPARTAMENTO':d==='Interdepartamental'?'INTERDEPARTAMENTAL':'OUTRA_UNIDADE'};}
const atualizar="atualizada_em="+INSTANTE+',atualizada_por_pessoa_id='+ATOR+',versao=versao+1';
const historia=(campo,antes,depois)=>'INSERT INTO ec_historico(disciplina_id,operacao,campo,valor_anterior,valor_novo,origem,pessoa_id,registrado_em) SELECT $entidade,\'ALTERADA\',\''+campo+'\','+antes+','+depois+",'FICHA',"+ATOR+','+INSTANTE+' WHERE '+MARCA;
const MODALIDADES={TEORICA:'TEORICA',PRATICA:'PRATICA'};
const idLivre=['id','VERSAO_SUPERADA','NOT EXISTS(SELECT 1 FROM ec_disciplinas WHERE id=$entidade)'];
const codigoLivre=['codigo','CODIGO_EM_USO',"NOT EXISTS(SELECT 1 FROM ec_disciplinas WHERE codigo=$codigo AND id<>$entidade AND situacao<>'SUBSTITUIDA') AND NOT EXISTS(SELECT 1 FROM ec_codigos_anteriores WHERE codigo=$codigo AND disciplina_id<>$entidade)"];
function inserirOutras(nomeParametro='$novas'){
 const keys=['id','codigo','nome','departamento','departamento_tipo','creditos_aula','creditos_trabalho','ch_total','ativacao_jupiter','desativacao_jupiter'];
 return 'INSERT INTO ec_disciplinas('+keys.join(',')+',universo,situacao,origem_registro,prefixo,criada_em,criada_por_pessoa_id,atualizada_em,atualizada_por_pessoa_id) SELECT '+keys.map(k=>jsonCampo('x.value',k)).join(',')+",'IP_PARA_OUTRAS','ATIVA','Cadastro B10',substr("+jsonCampo('x.value','codigo')+',1,3),'+INSTANTE+','+ATOR+','+INSTANTE+','+ATOR+' FROM json_each('+nomeParametro+') x WHERE '+MARCA;
}
export async function montarEdicao(c){
 const r=await retratoEstrutura(c.db),d=c.dados,atual=r.ec_disciplinas.find(x=>x.id===d.id),efetiva=efetivas(r).find(x=>x.id===d.id);
 const params={...paramsBase(r),versao:d.versao,codigo:d.novo_codigo??atual?.codigo??'',antes:JSON.stringify(efetiva??null),depois:JSON.stringify(d)},precondicao=[baseIgual,autor];
 if(d.versao===0){
  const registro={id:d.id,codigo:d.novo_codigo,...d.campos,...campoDepartamento(d.novo_codigo,d.campos.departamento)};
  if(d.adicionar_grade&&d.campos.semestre_oferecimento)params.selecionar=1;params.novas=JSON.stringify([registro]);for(const k of [...AJUSTAVEIS,...LOCAIS])params[k]=d.campos[k]??null;
  return {params,precondicao:[...precondicao,idLivre,codigoLivre,['oferta','OFERTA_INVALIDA',d.oferta?.length?'0':'1']],escritas:[inserirOutras(),...(params.selecionar?['UPDATE ec_disciplinas SET selecionada_para_grade=1 WHERE id=$entidade AND '+MARCA]:[]),...[...AJUSTAVEIS,...LOCAIS].filter(k=>Object.hasOwn(d.campos,k)).map(k=>'UPDATE ec_disciplinas SET '+k+'=$'+k+' WHERE id=$entidade AND '+MARCA),historia('cadastro','NULL','$depois')],};
 }
 precondicao.push(['versao','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM ec_disciplinas WHERE id=$entidade AND versao=$versao)'],['editavel','DISCIPLINA_SUBSTITUIDA',atual&&atual.situacao!=='SUBSTITUIDA'?'1':'0']);
 const escritas=[],campos={...d.campos};
 let cursoRecusado=false;
 if(Object.hasOwn(campos,'curso_atendido')&&campos.curso_atendido!=null&&atual?.universo!=='IP_PARA_OUTRAS'){delete campos.curso_atendido;cursoRecusado=true;const pedido={...d,campos:{...campos}};params.depois=JSON.stringify(pedido);}
 let ajuste={...r.ec_ajustes_disciplina.find(x=>x.disciplina_id===d.id)},trocarOferta=false,ofertas=[];
 if(d.oferta!==undefined||d.restaurar){
  const jupiter=r.ec_ofertas.filter(o=>o.disciplina_id===d.id&&r.ec_curriculos.find(x=>x.codigo===o.curriculo_codigo)?.vigente);
  ofertas=d.oferta??jupiter;
  const atualOferta=efetiva?.oferta,mesma=valoresOferta(ofertas)===valoresOferta(atualOferta?.ofertas??[]),igualJupiter=valoresOferta(ofertas)===valoresOferta(jupiter);
  precondicao.push(['oferta_ativa','OFERTA_INVALIDA',ofertas.every(o=>r.ec_curriculos.some(k=>k.codigo===o.curriculo_codigo&&k.vigente))?'1':'0'],['pendencias','OFERTA_A_REVISAR',!atualOferta?.pendentes.length||d.descartar_revisao||!d.restaurar&&mesma?'1':'0'],['restauracao','PREVIA_DESATUALIZADA',!d.restaurar||d.oferta===undefined||igualJupiter?'1':'0']);
  // Preservar vínculos antigos quando a tela enviou a mesma oferta efetiva.
  if(d.restaurar||!mesma||d.descartar_revisao||!ajuste.oferta_ajustada){trocarOferta=true;ajuste.oferta_ajustada=d.restaurar||igualJupiter?0:1;}
 }
 if(d.restaurar)for(const k of [...AJUSTAVEIS,'departamento_tipo','departamento_id'])ajuste[k]=null;
 for(const k of AJUSTAVEIS)if(Object.hasOwn(campos,k))ajuste[k]=campos[k]===atual?.[k]?null:campos[k];
 if(atual?.dados_jupiter&&Object.hasOwn(campos,'departamento')){const dep=ajuste.departamento;ajuste.departamento_tipo=dep==null?null:campoDepartamento(atual.codigo,dep).departamento_tipo;ajuste.departamento_id=ajuste.departamento_tipo==='DEPARTAMENTO'?r.ins_unidades.find(u=>u.sigla.toUpperCase()===dep.toUpperCase()&&u.ambito==='IPUSP'&&!u.encerrada_em)?.id??null:null;}
 if(atual?.dados_jupiter&&Object.hasOwn(campos,'semestre_oferecimento')&&ajuste.semestre_oferecimento===semestreDasOfertas(trocarOferta?ajuste.oferta_ajustada?ofertas:r.ec_ofertas.filter(o=>o.disciplina_id===d.id&&r.ec_curriculos.find(x=>x.codigo===o.curriculo_codigo)?.vigente):efetiva?.oferta.ofertas??[]))ajuste.semestre_oferecimento=null;
 if(atual?.dados_jupiter){
  const ks=[...AJUSTAVEIS,'departamento_tipo','departamento_id','oferta_ajustada'];params.ajuste=JSON.stringify(ajuste);
  escritas.push('INSERT INTO ec_ajustes_disciplina(disciplina_id,'+ks.join(',')+',alterado_em,alterado_por_pessoa_id) SELECT $entidade,'+ks.map(k=>k==='oferta_ajustada'?"coalesce("+jsonCampo('$ajuste',k)+',0)':jsonCampo('$ajuste',k)).join(',')+','+INSTANTE+','+ATOR+' WHERE '+MARCA+' ON CONFLICT(disciplina_id) DO UPDATE SET '+ks.map(k=>k+'=excluded.'+k).join(',')+',alterado_em=excluded.alterado_em,alterado_por_pessoa_id=excluded.alterado_por_pessoa_id');
 }else{
  precondicao.push(['oferta_manual','OFERTA_INVALIDA',d.oferta?.length||d.restaurar?'0':'1']);
  precondicao.push(['nome_manual','CODIGO_OU_NOME_INVALIDO',Object.hasOwn(campos,'nome')&&campos.nome===null?'0':'1']);
  if(atual?.universo!=='IP_PARA_OUTRAS'&&Object.hasOwn(campos,'semestre_oferecimento')){params.semestre_manual=campos.semestre_oferecimento;escritas.push('INSERT INTO ec_ajustes_disciplina(disciplina_id,semestre_oferecimento,alterado_em,alterado_por_pessoa_id) SELECT $entidade,$semestre_manual,'+INSTANTE+','+ATOR+' WHERE '+MARCA+' ON CONFLICT(disciplina_id) DO UPDATE SET semestre_oferecimento=excluded.semestre_oferecimento,alterado_em=excluded.alterado_em,alterado_por_pessoa_id=excluded.alterado_por_pessoa_id');}
  const ks=AJUSTAVEIS.filter(k=>Object.hasOwn(campos,k)&&(k!=='semestre_oferecimento'||atual?.universo==='IP_PARA_OUTRAS'));for(const k of ks)params[k]=campos[k];
  if(ks.length)escritas.push('UPDATE ec_disciplinas SET '+ks.map(k=>k+'=$'+k).join(',')+' WHERE id=$entidade AND '+MARCA);
 }
 if(trocarOferta){params.ofertas=JSON.stringify(ajuste.oferta_ajustada?ofertas:[]);escritas.push('DELETE FROM ec_ajustes_oferta WHERE disciplina_id=$entidade AND '+MARCA,'INSERT INTO ec_ajustes_oferta(disciplina_id,curriculo_codigo,tipo,periodo_ideal,alterado_em,alterado_por_pessoa_id) SELECT $entidade,'+['curriculo_codigo','tipo','periodo_ideal'].map(k=>jsonCampo('x.value',k)).join(',')+','+INSTANTE+','+ATOR+' FROM json_each($ofertas) x WHERE '+MARCA);}
 for(const k of LOCAIS)if(Object.hasOwn(campos,k)){params[k]=campos[k];escritas.push('UPDATE ec_disciplinas SET '+k+'=$'+k+' WHERE id=$entidade AND '+MARCA);}
 if(d.adicionar_grade){const sem=atual?.dados_jupiter?ajuste.semestre_oferecimento??semestreDasOfertas(trocarOferta?ajuste.oferta_ajustada?ofertas:r.ec_ofertas.filter(o=>o.disciplina_id===d.id&&r.ec_curriculos.find(x=>x.codigo===o.curriculo_codigo)?.vigente):efetiva?.oferta.ofertas??[]):Object.hasOwn(campos,'semestre_oferecimento')?campos.semestre_oferecimento:efetiva?.semestre_efetivo;if(sem&&atual?.situacao!=='EXCLUIDA')escritas.push('UPDATE ec_disciplinas SET selecionada_para_grade=1 WHERE id=$entidade AND '+MARCA);}
 escritas.push('DELETE FROM ec_ajustes_disciplina WHERE disciplina_id=$entidade AND oferta_ajustada=0 AND '+[...AJUSTAVEIS,'departamento_tipo','departamento_id'].map(k=>k+' IS NULL').join(' AND ')+' AND '+MARCA,'UPDATE ec_disciplinas SET '+atualizar+' WHERE id=$entidade AND '+MARCA,historia('ajustes','$antes','$depois'));
 return {params,precondicao,escritas,leituras:["SELECT json_object('curso_atendido_recusado',"+(cursoRecusado?1:0)+') AS dados WHERE '+MARCA]};
}
 const resultadoFicha=async(db,id)=>(await todas(db,'SELECT id,codigo,versao,selecionada_para_grade FROM ec_disciplinas WHERE id=$id',{id})).linhas[0]??null;
async function resultadoSalvar(db,id,leituras){
 const row=await resultadoFicha(db,id);if(!row)return null;
 const aviso=leituras?.[0]?.dados?JSON.parse(leituras[0].dados):{};
 return aviso.curso_atendido_recusado?{...row,recusa:{campo:'curso_atendido',motivo:'CURSO_ATENDIDO_SO_IP_PARA_OUTRAS'}}:row;
}
async function unidade(c){const r=await retratoEstrutura(c.db),p=planoUnidade_({codigos:Object.fromEntries([...r.ec_disciplinas.map(d=>d.codigo),...r.ec_codigos_anteriores.map(a=>a.codigo)].map(c=>[c,true]))},c.dados.texto,c.dados.arquivo);p.assinatura=await sha256Hex(new TextEncoder().encode(p.assinatura));return {r,p};}
const validarUnidade=(d,incluir=false)=>simples(d,incluir?['texto','arquivo','assinatura','codigos']:['texto','arquivo'])||typeof d.texto!=='string'||d.texto.length>2000000||typeof d.arquivo!=='string'||d.arquivo.length>255||incluir&&(!/^[0-9a-f]{64}$/.test(d.assinatura??'')||!Array.isArray(d.codigos)||!d.codigos.length||d.codigos.length>5000||d.codigos.some(x=>!CODIGO.test(x))||new Set(d.codigos).size!==d.codigos.length)?invalido():null;
export const operacoesEstrutura=[
 {...BASE_EC,codigo:'EC.ESTRUTURA.CONSULTAR',natureza:'LEITURA',entidade:'ec_disciplinas',entidadeId:d=>d.id??null,
 validar:d=>{
 const campos=['id','termo','universo','situacao','habilitacao','tipo','semestre','diferentes','a_revisar','selecionada','pagina','periodo','origem','importacao','modalidade'];
 if(simples(d,campos)||d.id!==undefined&&!ID_DISCIPLINA.test(d.id)||d.termo!==undefined&&(typeof d.termo!=='string'||d.termo.length>100)||d.pagina!==undefined&&(!Number.isInteger(d.pagina)||d.pagina<0||d.pagina>10000))return invalido();
 for(const k of ['diferentes','a_revisar','selecionada'])if(d[k]!==undefined&&typeof d[k]!=='boolean')return invalido();
 for(const [k,re] of [['universo',/^(IP|IP_PARA_OUTRAS|OUTRA_PARA_IP)$/],['situacao',/^(ATIVA|FORA_DA_ESTRUTURA_ATUAL|EXCLUIDA|SUBSTITUIDA)$/],['habilitacao',/^[0-9a-f-]{36}$/],['tipo',/^(OBRIGATORIA|ELETIVA|LIVRE)$/],['semestre',/^(PRIMEIRO|SEGUNDO|AMBOS|NENHUM)$/],['periodo',/^(IMPAR|PAR|NENHUM|[1-9]|1[0-9]|20)$/],['origem',/^(estrutura|outros|catalogo)$/],['importacao',/^[0-9a-f-]{36}$/],['modalidade',/^(TEORICA|PRATICA|NENHUMA)$/]])if(d[k]!==undefined&&(typeof d[k]!=='string'||d[k]!==''&&!re.test(d[k])))return invalido();return null;
 },
 montar:async c=>{
  const r=await retratoEstrutura(c.db),d=c.dados,modelos=efetivas(r),ajustes=new Map(r.ec_ajustes_disciplina.map(a=>[a.disciplina_id,a])),editor=c.env.PORTAL_REAL==='1'?'('+nivelMenuSql('estrutura')+'>=2 AND ('+mestreDaConta+' OR '+PERFIL_USADO+"<>'LEITOR'))":'('+mestreDaConta+' OR '+PERFIL_USADO+"<>'LEITOR')";
  const filtro=x=>(!d.id||d.id===x.id)&&(!d.termo||normalizar(x.codigo+' '+x.nome+' '+r.ec_codigos_anteriores.filter(a=>a.disciplina_id===x.id).map(a=>a.codigo).join(' ')).includes(normalizar(d.termo)))&&(!d.universo||d.universo===x.universo)&&(!d.situacao||d.situacao===x.situacao)&&(!(d.tipo||d.habilitacao||d.periodo)||x.oferta.ofertas.some(o=>(!d.tipo||o.tipo===d.tipo)&&(!d.habilitacao||r.ec_curriculos.find(k=>k.codigo===o.curriculo_codigo)?.habilitacao_id===d.habilitacao)&&(!d.periodo||(d.periodo==='IMPAR'?o.periodo_ideal%2===1:d.periodo==='PAR'?o.periodo_ideal!=null&&o.periodo_ideal%2===0:d.periodo==='NENHUM'?o.periodo_ideal==null:o.periodo_ideal===Number(d.periodo)))))&&(!d.semestre||(d.semestre==='NENHUM'?!x.semestre_efetivo:d.semestre==='AMBOS'?x.semestre_efetivo==='AMBOS':x.semestre_efetivo===d.semestre||x.semestre_efetivo==='AMBOS'))&&(!d.origem||resumo(x).origem===d.origem)&&(!d.modalidade||(d.modalidade==='NENHUMA'?!x.modalidade:x.modalidade===d.modalidade))&&(!d.diferentes||new Set(x.oferta.ofertas.map(o=>o.tipo+'|'+o.periodo_ideal)).size>1)&&(!d.a_revisar||x.oferta.pendentes.length)&&(!d.selecionada||x.selecionada_para_grade);
  const historico=(await todas(c.db,'SELECT * FROM ec_importacoes ORDER BY realizada_em DESC,id LIMIT 100')).linhas;
  let detalhes=null;if(d.importacao){const registro=(await todas(c.db,'SELECT detalhes_json FROM ec_importacoes WHERE id=$id',{id:d.importacao})).linhas[0];if(registro){const partes=(await todas(c.db,'SELECT conteudo FROM ec_importacao_partes WHERE importacao_id=$id ORDER BY numero',{id:d.importacao})).linhas;const livro=JSON.parse(partes.length?partes.map(p=>p.conteudo).join(''):registro.detalhes_json);const itens=Object.entries(livro.mudancas??{}).flatMap(([tipo,lista])=>lista.map(item=>({tipo,...item}))),pagina=d.pagina??0;detalhes={id:d.importacao,pagina,total:itens.length,itens:itens.slice(pagina*100,(pagina+1)*100),revisao:livro.revisao?{necessaria:livro.revisao.necessaria,total:livro.revisao.itens.length}:null,concordancia:livro.concordancia};}}
  const periodo=r.estado.periodo_grade?(await todas(c.db,'SELECT id,ano,semestre FROM ins_periodos_letivos WHERE id=$p',{p:r.estado.periodo_grade})).linhas[0]:null;
  const formar=admin=>{let lista=modelos.filter(x=>x.universo!=='EXTERNA'&&(admin||!['EXCLUIDA','SUBSTITUIDA'].includes(x.situacao))).filter(filtro).sort((a,b)=>a.codigo.localeCompare(b.codigo)||a.id.localeCompare(b.id));const total=lista.length,pagina=Math.min(d.pagina??0,Math.max(0,Math.ceil(total/50)-1));
   const ficha=d.id&&lista[0]?{...resumo(lista[0]),jupiter:r.ec_disciplinas.find(x=>x.id===d.id),ajuste:ajustes.get(d.id)??null,oferta_guardada:r.ec_ajustes_oferta.filter(x=>x.disciplina_id===d.id),oferta_jupiter:r.ec_ofertas.filter(x=>x.disciplina_id===d.id&&r.ec_curriculos.find(k=>k.codigo===x.curriculo_codigo)?.vigente),requisitos:r.ec_requisitos.filter(x=>x.disciplina_id===d.id&&r.ec_curriculos.find(k=>k.codigo===x.curriculo_codigo)?.vigente),anteriores:r.ec_codigos_anteriores.filter(x=>x.disciplina_id===d.id).map(x=>x.codigo)}:null;
   return {editar:admin,detalhes,base:r.estado.revisao,config:{...r.estado,periodo},total,pagina,filtradas:lista.filter(x=>x.situacao!=='SUBSTITUIDA').map(({id,versao})=>({id,versao})),disciplinas:d.id?[]:lista.slice(pagina*50,(pagina+1)*50).map(resumo),ficha,curriculos:r.ec_curriculos,habilitacoes:r.ins_habilitacoes,importacoes:historico.map(({detalhes_json,...x})=>x),contagens:{total:modelos.length,selecionadas:modelos.filter(x=>x.selecionada_para_grade&&x.situacao!=='EXCLUIDA'&&x.situacao!=='SUBSTITUIDA').length,a_revisar:modelos.filter(x=>x.oferta.pendentes.length).length}};};
  return {params:{...paramsBase(r),admin:JSON.stringify(formar(true)),leitor:JSON.stringify(formar(false))},precondicao:[baseIgual],escritas:[],leituras:['SELECT CASE WHEN '+editor+' THEN $admin ELSE $leitor END AS dados WHERE '+MARCA]};
 },resultado:parseEc},
 {...BASE_EC,codigo:'EC.ESTRUTURA.SALVAR',natureza:'ALTERACAO',entidade:'ec_disciplinas',entidadeId:d=>d.id,validar:async(d,ctx)=>{
  let gravados;if(ctx?.db&&typeof d?.id==='string'){const linha=(await todas(ctx.db,'SELECT creditos_aula,creditos_trabalho FROM ec_vw_disciplinas_efetivas WHERE id=$id',{id:d.id})).linhas[0];if(linha)gravados=linha;}
  return validarEdicao(d,{gravados});
 },montar:montarEdicao,resultado:resultadoSalvar},
 {...BASE_EC,codigo:'EC.DISCIPLINAS.MARCAR',natureza:'ALTERACAO',entidade:'ec_disciplinas',entidadeId:()=>null,
 validar:d=>simples(d,['itens','acao'])||!['SELECIONAR','REMOVER','EXCLUIR','RESTAURAR',...Object.keys(MODALIDADES)].includes(d.acao)||!Array.isArray(d.itens)||!d.itens.length||d.itens.length>5000||new Set(d.itens.map(x=>x.id)).size!==d.itens.length||d.itens.some(x=>!x||Object.keys(x).some(k=>!['id','versao'].includes(k))||!ID_DISCIPLINA.test(x.id??'')||!Number.isInteger(x.versao))?invalido():null,
 montar:async c=>{
 const r=await retratoEstrutura(c.db),d=c.dados,selecionar=d.acao==='SELECIONAR',modalidade=MODALIDADES[d.acao]??null,itens=d.itens.map(i=>r.ec_disciplinas.find(x=>x.id===i.id)),ef=new Map(efetivas(r).map(x=>[x.id,x]));
 const recusadas=selecionar?itens.filter(x=>x&&(!ef.get(x.id)?.semestre_efetivo||x.situacao==='EXCLUIDA')).map(x=>({id:x.id,versao:x.versao,codigo:x.codigo,motivo:x.situacao==='EXCLUIDA'?'DISCIPLINA_EXCLUIDA':'SEMESTRE_NAO_INFORMADO'})):[],idsRecusados=new Set(recusadas.map(x=>x.id)),elegiveis=d.itens.filter(x=>!idsRecusados.has(x.id));
 return {params:{...paramsBase(r),itens:JSON.stringify(d.itens),elegiveis:JSON.stringify(elegiveis),n:d.itens.length,...(modalidade?{modalidade}:{}),resultado:JSON.stringify({alteradas:elegiveis.length,recusadas})},precondicao:[baseIgual,autor,['versao','VERSAO_SUPERADA',"(SELECT count(*) FROM ec_disciplinas d JOIN json_each($itens) x ON d.id=json_extract(x.value,'$.id') AND d.versao=json_extract(x.value,'$.versao'))=$n"],['alvo','DISCIPLINA_INDISPONIVEL',itens.every(x=>x&&x.universo!=='EXTERNA'&&x.situacao!=='SUBSTITUIDA')?'1':'0']],
 escritas:modalidade?[
  // Modalidade em lote (09/12/2026), com o valor anterior no histórico. A
  // grade em preparação lê a modalidade daqui (gh.seguirEstrutura).
  "INSERT INTO ec_historico(disciplina_id,operacao,campo,valor_anterior,valor_novo,origem,pessoa_id,registrado_em) SELECT id,'ALTERADA','modalidade',modalidade,$modalidade,'FICHA',"+ATOR+','+INSTANTE+" FROM ec_disciplinas WHERE id IN(SELECT json_extract(value,'$.id') FROM json_each($elegiveis)) AND modalidade IS NOT $modalidade AND "+MARCA,
  'UPDATE ec_disciplinas SET modalidade=$modalidade,'+atualizar+" WHERE id IN(SELECT json_extract(value,'$.id') FROM json_each($elegiveis)) AND "+MARCA]:['UPDATE ec_disciplinas SET '+(d.acao==='EXCLUIR'?"situacao='EXCLUIDA',selecionada_para_grade=0,":d.acao==='RESTAURAR'?"situacao=CASE WHEN na_estrutura_atual=1 OR universo='IP_PARA_OUTRAS' THEN 'ATIVA' ELSE 'FORA_DA_ESTRUTURA_ATUAL' END,":'selecionada_para_grade='+(selecionar?1:0)+',')+atualizar+" WHERE id IN(SELECT json_extract(value,'$.id') FROM json_each($elegiveis)) AND "+MARCA],leituras:[leitura]};},resultado:parseEc},
 {...BASE_EC,codigo:'EC.LISTA_UNIDADE.PREVIA',natureza:'LEITURA',nivelMenu:2,entidade:'ec_disciplinas',entidadeId:()=>null,validar:d=>validarUnidade(d),montar:async c=>{const {r,p}=await unidade(c);return {params:{...paramsBase(r),resultado:JSON.stringify(p)},precondicao:[baseIgual],escritas:[],leituras:[leitura]};},resultado:parseEc},
 {...BASE_EC,codigo:'EC.LISTA_UNIDADE.INCLUIR',natureza:'ALTERACAO',entidade:'ec_disciplinas',entidadeId:()=>null,validar:d=>validarUnidade(d,true),montar:async c=>{const {r,p}=await unidade(c),d=c.dados,novas=p.novas.filter(x=>d.codigos.includes(x.codigo)).map(x=>({id:'disc_'+crypto.randomUUID(),codigo:x.codigo,nome:x.nome,...campoDepartamento(x.codigo,x.departamento),creditos_aula:x.creditosAula,creditos_trabalho:x.creditosTrabalho,ch_total:x.ch,ativacao_jupiter:x.ativacao?x.ativacao.split('/').reverse().join('-'):null,desativacao_jupiter:x.desativacao?x.desativacao.split('/').reverse().join('-'):null}));return {params:{...paramsBase(r),novas:JSON.stringify(novas),n:novas.length},precondicao:[baseIgual,autor,['previa','PREVIA_DESATUALIZADA',p.assinatura===d.assinatura?'1':'0'],['codigos','CODIGO_EM_USO',novas.length===d.codigos.length?'1':'0']],escritas:[inserirOutras()],leituras:["SELECT json_object('incluidas',$n) AS dados WHERE "+MARCA]};},resultado:parseEc},
 {...BASE_EC,codigo:'EC.CONFIGURACAO.SALVAR',natureza:'ALTERACAO',entidade:'ec_estado',entidadeId:()=>null,validar:d=>simples(d,['ano','semestre','versao'])||!Number.isInteger(d.ano)||d.ano<2000||d.ano>2200||![1,2].includes(d.semestre)||!Number.isInteger(d.versao)?invalido():null,
 montar:({dados:d})=>({params:{ano:d.ano,semestre:d.semestre,periodo:String(d.ano)+d.semestre,versao:d.versao},precondicao:[autor,['config','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM ec_estado WHERE id=1 AND config_versao=$versao)']],escritas:[...instrucoesPeriodo(),"UPDATE ec_estado SET periodo_grade=(SELECT id FROM ins_periodos_letivos WHERE ano=$ano AND semestre=$semestre),config_versao=config_versao+1 WHERE id=1 AND "+MARCA],leituras:["SELECT json_object('ano',$ano,'semestre',$semestre) AS dados WHERE "+MARCA]}),resultado:parseEc},
 {...BASE_EC,codigo:'EC.PREPARACAO.PREVIA',natureza:'LEITURA',entidade:'ec_disciplinas',entidadeId:()=>null,validar:d=>Object.keys(d).length?invalido():null,
 montar:async c=>{const r=await retratoEstrutura(c.db),periodo=r.estado.periodo_grade?(await todas(c.db,'SELECT ano,semestre FROM ins_periodos_letivos WHERE id=$p',{p:r.estado.periodo_grade})).linhas[0]:null,grupos=Object.fromEntries(['PSA','PSC','PSE','PST','INTER','OUTRAS'].map(g=>[g,[]])),pendentes=[];let fora_semestre=0;
 for(const d of efetivas(r).filter(x=>x.selecionada_para_grade&&!['EXCLUIDA','SUBSTITUIDA'].includes(x.situacao)&&x.universo!=='EXTERNA')){
  if(d.oferta.pendentes.length)pendentes.push({id:d.id,codigo:d.codigo,motivo:'Oferta com vínculos a revisar'});
  if(!d.semestre_efetivo){pendentes.push({id:d.id,codigo:d.codigo,motivo:'Sem semestre de oferecimento'});continue;}
  if(periodo&&d.semestre_efetivo!=='AMBOS'&&d.semestre_efetivo!==(periodo.semestre===1?'PRIMEIRO':'SEGUNDO')){fora_semestre++;continue;}
  const grupo=/^(PSA|PSC|PSE|PST)/.exec(d.codigo)?.[1]??(d.codigo.startsWith('470')?'INTER':'OUTRAS');
  grupos[grupo].push({id:d.id,versao:d.versao,modalidade:d.modalidade,periodos:d.oferta.ofertas.map(o=>({habilitacao:r.ins_habilitacoes.find(h=>h.id===r.ec_curriculos.find(k=>k.codigo===o.curriculo_codigo)?.habilitacao_id)?.nome_curto??o.curriculo_codigo,periodo_ideal:o.periodo_ideal,tipo:o.tipo})),codigo:d.codigo,nome:d.nome,nome_completo:d.nome+(d.observacao_grade?' – '+d.observacao_grade:''),observacao_grade:d.observacao_grade,tipo:d.universo==='IP_PARA_OUTRAS'?null:d.tipo_principal,periodo_ideal:d.universo==='IP_PARA_OUTRAS'?null:d.periodo_ideal,creditos_aula:d.creditos_aula});
 }
 for(const g of Object.values(grupos))g.sort((a,b)=>((Object.keys(TIPOS).indexOf(a.tipo)<0?99:Object.keys(TIPOS).indexOf(a.tipo))-(Object.keys(TIPOS).indexOf(b.tipo)<0?99:Object.keys(TIPOS).indexOf(b.tipo)))||((a.periodo_ideal??99)-(b.periodo_ideal??99))||a.codigo.localeCompare(b.codigo));
 const resultado={periodo,grupos,pendentes,fora_semestre,total:Object.values(grupos).reduce((n,g)=>n+g.length,0),publicacao_disponivel:false};return {params:{...paramsBase(r),resultado:JSON.stringify(resultado)},precondicao:[baseIgual,['periodo','PERIODO_NAO_CONFIGURADO',periodo?'1':'0']],escritas:[],leituras:[leitura]};},resultado:parseEc},
 {...BASE_EC,codigo:'EC.DISCIPLINA.TROCAR_CODIGO',natureza:'ALTERACAO',entidade:'ec_disciplinas',entidadeId:d=>d.id,
 validar:d=>simples(d,['id','versao','codigo','modo','nova_id','nome'])||!ID_DISCIPLINA.test(d.id??'')||!Number.isInteger(d.versao)||!CODIGO.test(d.codigo??'')||!['MESMA','NOVA'].includes(d.modo)||d.modo==='MESMA'&&(d.nova_id!==undefined||d.nome!==undefined)||d.modo==='NOVA'&&(!ID_DISCIPLINA.test(d.nova_id??'')||typeof d.nome!=='string'||d.nome.trim().length<2||d.nome.length>300)?invalido():null,
 montar:async c=>{const r=await retratoEstrutura(c.db),d=c.dados,atual=r.ec_disciplinas.find(x=>x.id===d.id),escritas=[],params={...paramsBase(r),versao:d.versao,codigo:d.codigo,nova_id:d.nova_id??null,nome:d.nome??null,antes:atual?.codigo??null};
 if(d.modo==='MESMA')escritas.push('INSERT INTO ec_codigos_anteriores(disciplina_id,codigo,registrado_em) SELECT id,codigo,'+INSTANTE+' FROM ec_disciplinas WHERE id=$entidade AND '+MARCA+' ON CONFLICT DO NOTHING','DELETE FROM ec_codigos_anteriores WHERE disciplina_id=$entidade AND codigo=$codigo AND '+MARCA,'UPDATE ec_disciplinas SET codigo=$codigo,prefixo=substr($codigo,1,3),'+atualizar+' WHERE id=$entidade AND '+MARCA);
 else escritas.push('INSERT INTO ec_disciplinas(id,codigo,nome,universo,departamento,departamento_tipo,prefixo,situacao,origem_registro,criada_em,criada_por_pessoa_id,atualizada_em,atualizada_por_pessoa_id) SELECT $nova_id,$codigo,$nome,universo,departamento,departamento_tipo,substr($codigo,1,3),\'ATIVA\',\'Nova identidade B10\','+INSTANTE+','+ATOR+','+INSTANTE+','+ATOR+' FROM ec_disciplinas WHERE id=$entidade AND '+MARCA,'UPDATE ec_disciplinas SET situacao=\'SUBSTITUIDA\',substituida_por_id=$nova_id,selecionada_para_grade=0,'+atualizar+' WHERE id=$entidade AND '+MARCA);
 escritas.push(historia('codigo','$antes','$codigo'));
 return {params,precondicao:[baseIgual,autor,codigoLivre,['alias_nova','CODIGO_EM_USO',d.modo==='NOVA'?'NOT EXISTS(SELECT 1 FROM ec_codigos_anteriores WHERE codigo=$codigo)':'1'],['versao','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM ec_disciplinas WHERE id=$entidade AND versao=$versao)'],['alteracao','CODIGO_INVALIDO',atual&&atual.codigo!==d.codigo&&atual.situacao!=='SUBSTITUIDA'?'1':'0'],['nova_id','VERSAO_SUPERADA',d.modo==='NOVA'?'NOT EXISTS(SELECT 1 FROM ec_disciplinas WHERE id=$nova_id)':'1']],escritas,leituras:["SELECT json_object('id',CASE WHEN $nova_id IS NULL THEN $entidade ELSE $nova_id END) AS dados WHERE "+MARCA]};},resultado:parseEc},
];
