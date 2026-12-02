// Carga da planilha REGRAS_CURRICULARES nos conjuntos de regras (B6,
// RC-R12). O .xlsx baixado do Planilhas Google traz as abas CURRICULOS,
// REQUISITOS_NUMERICOS, DISCIPLINAS, GRUPOS_REGRAS e DICIONARIO. Cada
// ruleset_id vira um conjunto com o mesmo id. O arquivo vira um plano:
// conjuntos novos, conjuntos que já estão na base (não são tocados) e
// recusados, com o motivo. Nada é corrigido em silêncio: um conjunto com
// qualquer linha inválida ou ambígua fica inteiro de fora. Linhas com
// ativo = NAO não entram (só contadas). A planilha nunca entra no Git; o
// teste usa dados fictícios.
import {sqlValor as q} from './importacao.mjs';
import {lerXlsx,ehXlsx} from './xlsx.mjs';
import {validarConjunto,errosDoConjunto,normalizarCodigo} from '../../shared/regras-curriculares.mjs';

const sem=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const txt=v=>{const s=String(v??'').replace(/\s+/g,' ').trim();return s||null;};
const vazia=l=>!l||l.every(c=>!String(c??'').trim());

export const ABAS={curriculos:'CURRICULOS',requisitos:'REQUISITOS_NUMERICOS',disciplinas:'DISCIPLINAS',grupos:'GRUPOS_REGRAS',dicionario:'DICIONARIO'};
const COLUNAS={
 curriculos:['ruleset_id','curso_codigo','habilitacao_codigo','estrutura_curricular','status'],
 requisitos:['requisito_id','ruleset_id','criterio','operador','valor'],
 disciplinas:['regra_disciplina_id','ruleset_id','sigla','tipo_regra'],
 grupos:['grupo_id','ruleset_id','nome_grupo','tipo_regra'],
 dicionario:['dominio','codigo']};

// Critérios do legado (HistoricoMotor) que já dizem o campo do leitor,
// quando nem a linha nem o DICIONARIO trazem campo_parser.
export const CAMPO_DO_CRITERIO={OBRIGATORIAS_AULA:'creditosPorTipo.obrigatorias.aula',ELETIVAS_AULA:'creditosPorTipo.eletivas.aula',LIVRES_AULA:'creditosPorTipo.livres.aula',
 ESTAGIO:'cargaHorariaEstagio',AAC:'cargaHorariaAAC',EXT:'cargaHorariaEXT'};

// Operador do legado (código do DICIONARIO ou símbolo), como interpretarOperador_.
export function operadorDoLegado(codigo,rotulo=''){
 const simb={'>=':'>=','=>':'>=','≥':'>=','>':'>','=':'=','==':'=','<=':'<=','=<':'<=','≤':'<=','<':'<'};
 const c=String(codigo??'').trim(),r=String(rotulo??'').trim();
 if(simb[c])return simb[c];if(simb[r])return simb[r];
 const t=sem(c+' '+r).replace(/[_-]/g,' ');
 if(/\bgte\b|\bge\b|maior (ou )?igual|minimo|pelo menos/.test(t))return '>=';
 if(/\blte\b|\ble\b|menor (ou )?igual|maximo/.test(t))return '<=';
 if(/\bgt\b|maior que|\bmaior\b/.test(t))return '>';
 if(/\blt\b|menor que|\bmenor\b/.test(t))return '<';
 if(/\beq\b|igual/.test(t))return '=';
 return null;
}
// SIM/NAO; vazio = null; qualquer outra coisa = undefined (recusa).
export const simNao=v=>{const s=sem(v);return !s?null:['sim','s','true','1','x'].includes(s)?1:['nao','n','false','0'].includes(s)?0:undefined;};
const ativoLinha=v=>simNao(v)!==0;
const numero=v=>{const s=String(v??'').trim().replace(',','.');if(!s)return null;const n=Number(s);return Number.isFinite(n)?n:undefined;};
const inteiro=v=>{const n=numero(v);return n===null?null:n===undefined||!Number.isInteger(n)||n<1||n>99?undefined:n;};
// Data em número de série do .xlsx, dd/mm/aaaa ou aaaa-mm-dd -> aaaa-mm-dd.
export function dataLegado(v){
 const s=String(v??'').trim();if(!s)return null;
 let y,m,d,x;
 if(/^\d{5}(?:\.\d+)?$/.test(s)){const t=new Date(Date.UTC(1899,11,30)+Math.floor(Number(s))*86400000);y=t.getUTCFullYear();m=t.getUTCMonth()+1;d=t.getUTCDate();}
 else if((x=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s)))[d,m,y]=[x[1],x[2],x[3]].map(Number);
 else if((x=/^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(s)))[y,m,d]=[x[1],x[2],x[3]].map(Number);
 else return undefined;
 const t=new Date(Date.UTC(y,m-1,d));if(t.getUTCFullYear()!==y||t.getUTCMonth()!==m-1||t.getUTCDate()!==d)return undefined;
 return `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
}
// campo_soma do legado: vazio, "au", "aula" ou "creditos_aula" somam
// créditos-aula (padrão do motor); "tr", "trabalho" ou "creditos_trabalho",
// créditos-trabalho. Um campo_parser do DICIONARIO também é aceito.
export function campoSoma(v){
 const s=sem(v).replace(/[^a-z.]/g,'');if(!s)return 'AULA';
 if(['au','aula','creditosaula','creditos.aula'].includes(s)||/\.aula$/.test(s))return 'AULA';
 if(['tr','trabalho','creditostrabalho','creditos.trabalho'].includes(s)||/\.trabalho$/.test(s))return 'TRABALHO';
 return undefined;
}

function tabela(linhas,chave){
 const corpo=(linhas??[]).filter((l,i)=>i===0||!vazia(l));if(!corpo.length||vazia(corpo[0]))throw new Error('ABA_VAZIA_'+ABAS[chave]);
 const cab=corpo[0].map(c=>sem(c).replace(/ /g,'_')),m={};
 cab.forEach((c,i)=>{if(!c)return;if(m[c]!==undefined)throw new Error('CABECALHO_COLUNA_REPETIDA_'+ABAS[chave]+'_'+c.toUpperCase());m[c]=i;});
 const falta=COLUNAS[chave].filter(c=>m[c]===undefined);if(falta.length)throw new Error('ABA_'+ABAS[chave]+'_SEM_'+falta.join('_').toUpperCase());
 // Número da linha como na planilha (cabeçalho = 1).
 return (linhas??[]).slice(1).map((l,i)=>vazia(l)?null:{linha:i+2,get:k=>m[k]===undefined?'':String(l[m[k]]??'').trim()}).filter(Boolean);
}

export function lerRegras(bytes){
 if(!ehXlsx(bytes))throw new Error('REGRAS_EXIGE_XLSX_COM_TODAS_AS_ABAS');
 const a=lerXlsx(bytes),aba=n=>Object.entries(a).find(([k])=>sem(k)===sem(n))?.[1];
 const r={};for(const [k,n] of Object.entries(ABAS)){const l=aba(n);if(!l)throw new Error('XLSX_SEM_ABA_'+n);r[k]=tabela(l,k);}
 return r;
}

// retrato = {conjuntos:[{id}], ativos:[{id,habilitacao_id,curriculo_codigo}], campos:[{codigo,ativo}],
//  habilitacoes:[{id,codigo_jupiter,curso_codigo,nome_curto}], curriculos:[{codigo,habilitacao_id}],
//  disciplinas:[{id,codigo,situacao}], itens:[{lista,id}] (ids de requisitos, grupos e disciplinas de regra já na base)}.
export function planejarRegras(bytes,{retrato}){
 const t=lerRegras(bytes);
 const campos=new Set(retrato.campos.filter(c=>c.ativo!==0).map(c=>c.codigo));
 const existentes=new Set(retrato.conjuntos.map(c=>c.id));
 const curriculos=new Map(retrato.curriculos.map(c=>[c.codigo,c]));
 const porCodigo=new Map(retrato.disciplinas.filter(d=>d.situacao!=='SUBSTITUIDA').map(d=>[d.codigo,d.id]));
 const habDe=(curso,cod)=>{const c=String(cod).replace(/\.0+$/,'');if(!/^\d{1,4}$/.test(c)||!/^\d{5}$/.test(curso))return null;const hs=retrato.habilitacoes.filter(h=>h.curso_codigo===curso&&h.codigo_jupiter===c.padStart(4,'0'));return hs.length===1?hs[0]:null;};
 // DICIONARIO: rótulo e campo_parser dos critérios; rótulo dos operadores.
 const criterios={},operadores={};
 for(const d of t.dicionario){if(!ativoLinha(d.get('ativo')))continue;const dom=d.get('dominio').toUpperCase(),cod=d.get('codigo');
  if(dom==='CRITERIO_NUMERICO'){const m=/campo_parser\s*=\s*([^\s;]+)/i.exec(d.get('descricao'));criterios[cod.toUpperCase()]={rotulo:txt(d.get('rotulo')),campo:m?m[1]:null};}
  else if(dom==='OPERADOR')operadores[cod]=d.get('rotulo');}
 const doConjunto=(lista,id)=>lista.filter(l=>l.get('ruleset_id')===id);
 const ignoradas={requisitos:0,grupos:0,disciplinas:0};
 const vistos=new Set(),conjuntos=[],itensBase=new Set((retrato.itens??[]).map(x=>x.lista+'|'+x.id)),itensArquivo=new Map();
 for(const c of t.curriculos){
  const id=c.get('ruleset_id'),motivos=[],m=(motivo,extra={})=>motivos.push({motivo,...extra});
  const item={id,linha:c.linha,habilitacao:null,curriculo_codigo:null,estado_planilha:c.get('status').toUpperCase(),motivos,avisos:[]};
  conjuntos.push(item);
  if(!id){m('RULESET_ID_VAZIO');item.acao='RECUSADO';continue;}
  if(vistos.has(id)){m('RULESET_ID_REPETIDO');item.acao='RECUSADO';continue;}vistos.add(id);
  if(existentes.has(id)){item.acao='JA_EXISTE';continue;}
  const curso=c.get('curso_codigo').replace(/\.0+$/,''),hab=habDe(curso,c.get('habilitacao_codigo'));
  if(!hab)m('HABILITACAO_NAO_CADASTRADA',{curso,habilitacao:c.get('habilitacao_codigo')});
  item.habilitacao=hab?.nome_curto??txt(c.get('habilitacao_nome'));
  const est=c.get('estrutura_curricular').replace(/\.0+$/,'');let curriculo=null;
  // A planilha do legado pode trazer a estrutura como o texto do Júpiter,
  // "47012 - 100 (Psicologia - Bacharelado) - 01/01/2022": vale quando curso
  // e habilitação conferem com as colunas da linha e a habilitação tem um
  // único currículo no catálogo; o plano mostra a ligação feita.
  const texto=/^(\d{5})\s*-\s*(\d{1,4})\b/.exec(est);
  if(est&&!/^\d{12}$/.test(est)&&texto){
   const doHab=hab?retrato.curriculos.filter(x=>x.habilitacao_id===hab.id):[];
   if(!hab||texto[1]!==curso||texto[2].padStart(4,'0')!==hab.codigo_jupiter)m('ESTRUTURA_CURRICULAR_DE_OUTRA_HABILITACAO',{estrutura:est});
   else if(!doHab.length)m('CURRICULO_NAO_CADASTRADO',{estrutura:est});
   else if(doHab.length>1)m('ESTRUTURA_EM_TEXTO_COM_MAIS_DE_UM_CURRICULO',{estrutura:est,curriculos:doHab.map(x=>x.codigo)});
   else{curriculo=doHab[0].codigo;item.avisos.push({aviso:'ESTRUTURA_EM_TEXTO_LIGADA_AO_CURRICULO',estrutura:est,curriculo});}
  }
  else if(est){if(!/^\d{12}$/.test(est))m('ESTRUTURA_CURRICULAR_NAO_E_CODIGO_DE_12_DIGITOS',{estrutura:est});
   else if(!curriculos.has(est))m('CURRICULO_NAO_CADASTRADO',{estrutura:est});
   else if(hab&&curriculos.get(est).habilitacao_id!==hab.id)m('CURRICULO_DE_OUTRA_HABILITACAO',{estrutura:est});
   else curriculo=est;}
  item.curriculo_codigo=curriculo??(est||null);
  if(!['ATIVO','INATIVO','RASCUNHO'].includes(item.estado_planilha))m('STATUS_INVALIDO',{status:c.get('status')});
  const leia=(campo,f,v=c.get(campo))=>{const r=f(v);if(r===undefined)m('VALOR_INVALIDO',{campo,valor:v});return r??null;};
  const d={id,versao:0,habilitacao_id:hab?.id??'00000000-0000-4000-8000-000000000000',curriculo_codigo:curriculo,versao_regras:txt(c.get('versao'))?.replace(/\.0+$/,'')??null,
   vigencia_inicio:leia('vigencia_inicio',dataLegado),vigencia_fim:leia('vigencia_fim',dataLegado),selecao_automatica:leia('selecao_automatica',simNao)??0,criterio_selecao:txt(c.get('criterio_selecao')),
   semestres_minimos:leia('semestres_minimos',inteiro),semestres_maximos:leia('semestres_maximos',inteiro),excedente_eletivas_compensa_livres:leia('excedente_eletivas_compensa_livres',simNao),observacao:txt(c.get('observacao')),
   requisitos:[],grupos:[],disciplinas:[]};
  for(const r of doConjunto(t.requisitos,id)){
   if(!ativoLinha(r.get('ativo'))){ignoradas.requisitos++;continue;}
   const criterio=r.get('criterio').toUpperCase(),dic=criterios[criterio];
   const campo=r.get('campo_parser')||dic?.campo||CAMPO_DO_CRITERIO[criterio]||'';
   if(!campo)m('CRITERIO_SEM_CAMPO_DO_HISTORICO',{linha_requisito:r.linha,criterio});
   else if(!campos.has(campo))m('CAMPO_DO_HISTORICO_DESCONHECIDO',{linha_requisito:r.linha,criterio,campo});
   const operador=operadorDoLegado(r.get('operador'),operadores[r.get('operador')]);
   if(!operador)m('OPERADOR_NAO_RECONHECIDO',{linha_requisito:r.linha,operador:r.get('operador')});
   const valor=numero(r.get('valor'));if(valor===null||valor===undefined)m('VALOR_INVALIDO',{linha_requisito:r.linha,campo:'valor',valor:r.get('valor')});
   const obrig=simNao(r.get('obrigatorio'));if(obrig===undefined)m('VALOR_INVALIDO',{linha_requisito:r.linha,campo:'obrigatorio'});
   d.requisitos.push({id:r.get('requisito_id'),criterio,rotulo:dic?.rotulo??retrato.campos.find(x=>x.codigo===campo)?.rotulo??criterio,campo,operador,valor:valor??0,unidade:txt(r.get('unidade')),obrigatorio:obrig??1,descricao:txt(r.get('descricao')),
    ordem:Math.max(0,Math.trunc(numero(r.get('ordem'))||0)),observacao:txt(r.get('observacao'))});
  }
  const gruposInativos=new Set();
  for(const g of doConjunto(t.grupos,id)){
   if(!ativoLinha(g.get('ativo'))){ignoradas.grupos++;gruposInativos.add(g.get('grupo_id'));continue;}
   const tipo=g.get('tipo_regra').toUpperCase(),vm=numero(g.get('valor_minimo'));
   if(vm===undefined)m('VALOR_INVALIDO',{linha_grupo:g.linha,campo:'valor_minimo'});
   const soma=tipo==='MIN_CREDITS'?campoSoma(g.get('campo_soma')):null;if(soma===undefined)m('CAMPO_SOMA_NAO_RECONHECIDO',{linha_grupo:g.linha,campo_soma:g.get('campo_soma')});
   d.grupos.push({id:g.get('grupo_id'),nome:txt(g.get('nome_grupo'))??'',tipo,valor_minimo:vm??null,unidade:txt(g.get('unidade')),campo_soma:soma??null,observacao:txt(g.get('observacao'))});
  }
  const ordenadas=doConjunto(t.disciplinas,id).filter(x=>{if(ativoLinha(x.get('ativo')))return true;ignoradas.disciplinas++;return false;})
   .sort((a,b)=>(numero(a.get('ordem'))||0)-(numero(b.get('ordem'))||0)||a.get('sigla').localeCompare(b.get('sigla'),'pt-BR'));
  for(const [i,x] of ordenadas.entries()){
   // Sigla só de dígitos vem do .xlsx como número (4701784.0).
   const codigo=normalizarCodigo(x.get('sigla').replace(/^(\d+)\.0+$/,'$1')),tipo=x.get('tipo_regra').toUpperCase(),grupo=tipo==='GRUPO'?x.get('grupo_id')||null:null;
   if(grupo&&gruposInativos.has(grupo))m('DISCIPLINA_EM_GRUPO_INATIVO',{linha_disciplina:x.linha,codigo});
   const disciplina_id=porCodigo.get(codigo)??null;
   d.disciplinas.push({id:x.get('regra_disciplina_id'),codigo,tipo,grupo_id:grupo,disciplina_id,nome_informado:disciplina_id?null:txt(x.get('nome')),status_aceitos:txt(x.get('status_aceitos')),ordem:i+1,observacao:txt(x.get('observacao'))});
  }
  for(const [lista,its] of [['requisitos',d.requisitos],['grupos',d.grupos],['disciplinas',d.disciplinas]])for(const x of its){
   if(itensBase.has(lista+'|'+x.id))m('ID_DE_ITEM_JA_USADO_NA_BASE',{lista,id:x.id});
   const k=lista+'|'+x.id;if(itensArquivo.has(k)&&itensArquivo.get(k)!==id)m('ID_DE_ITEM_REPETIDO_EM_OUTRO_CONJUNTO',{lista,id:x.id,outro:itensArquivo.get(k)});itensArquivo.set(k,id);
  }
  // A forma do gerenciador (limites e ids) só é conferida quando nada antes recusou.
  const v=motivos.length?null:validarConjunto({...d,requisitos:d.requisitos.map(({ordem,observacao,...r})=>r),disciplinas:d.disciplinas.map(({disciplina_id,...x})=>x)});
  if(v)m(v.motivo==='CAMPO_INVALIDO'?'VALOR_INVALIDO':v.motivo,{campo:v.campo});
  item.contagem={requisitos:d.requisitos.length,grupos:d.grupos.length,disciplinas:d.disciplinas.length,fora_do_catalogo:d.disciplinas.filter(x=>!x.disciplina_id).length};
  if(motivos.length){item.acao='RECUSADO';continue;}
  // Conjunto ATIVO incompleto entra como RASCUNHO, para a equipe completar
  // e ativar no portal; aluno nenhum vê regra incompleta (RC-R08).
  let estado=item.estado_planilha;
  const pendencias=errosDoConjunto({...d,disciplinas:d.disciplinas.map(x=>({...x,nome:x.disciplina_id?'catálogo':null}))},{campos});
  if(estado==='ATIVO'&&pendencias.length){estado='RASCUNHO';item.avisos.push({aviso:'ATIVO_INCOMPLETO_ENTRA_COMO_RASCUNHO',pendencias});}
  item.estado=estado;item.acao='NOVO';item.dados=d;item.habilitacao_id=hab.id;
 }
 // Um ATIVO por habilitação e currículo: dois ATIVOS no arquivo, ou um
 // ATIVO que colidiria com outro já ativo na base, ficam de fora.
 const chave=x=>x.habilitacao_id+'|'+(x.dados?.curriculo_codigo??x.curriculo_codigo??'');
 const ativosBase=new Map(retrato.ativos.map(a=>[a.habilitacao_id+'|'+(a.curriculo_codigo??''),a.id]));
 const novosAtivos=conjuntos.filter(x=>x.acao==='NOVO'&&x.estado==='ATIVO'),contagemChave=new Map();
 for(const x of novosAtivos)contagemChave.set(chave(x),(contagemChave.get(chave(x))??0)+1);
 for(const x of novosAtivos){
  if(contagemChave.get(chave(x))>1){x.motivos.push({motivo:'DOIS_ATIVOS_PARA_O_MESMO_CURRICULO',curriculo:x.dados.curriculo_codigo});x.acao='RECUSADO';}
  else if(ativosBase.has(chave(x))){x.motivos.push({motivo:'JA_HA_ATIVO_NA_BASE_PARA_O_CURRICULO',conjunto_na_base:ativosBase.get(chave(x))});x.acao='RECUSADO';}
 }
 for(const x of conjuntos)if(x.acao==='RECUSADO'){delete x.dados;}
 const n=a=>conjuntos.filter(x=>x.acao===a).length;
 const novos=conjuntos.filter(x=>x.acao==='NOVO');
 const resumo={conjuntos_na_planilha:conjuntos.length,novos:n('NOVO'),ja_na_base:n('JA_EXISTE'),recusados:n('RECUSADO'),
  novos_ativos:novos.filter(x=>x.estado==='ATIVO').length,novos_rascunhos:novos.filter(x=>x.estado==='RASCUNHO').length,novos_inativos:novos.filter(x=>x.estado==='INATIVO').length,
  ativos_rebaixados_a_rascunho:novos.filter(x=>x.avisos.some(a=>a.aviso==='ATIVO_INCOMPLETO_ENTRA_COMO_RASCUNHO')).length,estruturas_em_texto:conjuntos.filter(x=>x.avisos.some(a=>a.aviso==='ESTRUTURA_EM_TEXTO_LIGADA_AO_CURRICULO')).length,linhas_inativas_ignoradas:ignoradas,
  requisitos:novos.reduce((s,x)=>s+x.contagem.requisitos,0),grupos:novos.reduce((s,x)=>s+x.contagem.grupos,0),disciplinas:novos.reduce((s,x)=>s+x.contagem.disciplinas,0),
  disciplinas_fora_do_catalogo:novos.reduce((s,x)=>s+x.contagem.fora_do_catalogo,0)};
 return {resumo,conjuntos};
}

// SQL de um conjunto novo. Cada comando só grava se o conjunto ainda não
// existe na base (o primeiro) ou se foi gravado nesta carga (os outros):
// uma base que mudou entre o plano e a carga não é sobrescrita.
export function sqlConjunto(x,{agora}){
 const d=x.dados,id=q(d.id),daCarga=`EXISTS (SELECT 1 FROM rc_conjuntos WHERE id=${id} AND origem='PLANILHA' AND criado_em=${q(agora)})`;
 return [
  `INSERT INTO rc_conjuntos (id,habilitacao_id,curriculo_codigo,versao_regras,vigencia_inicio,vigencia_fim,estado,selecao_automatica,criterio_selecao,semestres_minimos,semestres_maximos,excedente_eletivas_compensa_livres,observacao,origem,copiado_de_id,criado_em,criado_por_pessoa_id,revisao,ultima_revisao_em,ultima_revisao_por_pessoa_id,versao) SELECT ${id},${q(d.habilitacao_id)},${q(d.curriculo_codigo)},${q(d.versao_regras)},${q(d.vigencia_inicio)},${q(d.vigencia_fim)},${q(x.estado)},${d.selecao_automatica},${q(d.criterio_selecao)},${q(d.semestres_minimos)},${q(d.semestres_maximos)},${q(d.excedente_eletivas_compensa_livres)},${q(d.observacao)},'PLANILHA',NULL,${q(agora)},NULL,1,${q(agora)},NULL,1 WHERE NOT EXISTS (SELECT 1 FROM rc_conjuntos WHERE id=${id})`+(x.estado==='ATIVO'?` AND NOT EXISTS (SELECT 1 FROM rc_conjuntos WHERE estado='ATIVO' AND habilitacao_id=${q(d.habilitacao_id)} AND curriculo_codigo IS ${q(d.curriculo_codigo)})`:''),
  ...d.requisitos.map(r=>`INSERT INTO rc_requisitos_numericos (id,conjunto_id,criterio,rotulo,campo_parser_codigo,operador,valor,unidade,obrigatorio,descricao,ordem,ativo,observacao) SELECT ${q(r.id)},${id},${q(r.criterio)},${q(r.rotulo)},${q(r.campo)},${q(r.operador)},${r.valor},${q(r.unidade)},${r.obrigatorio},${q(r.descricao)},${r.ordem},1,${q(r.observacao)} WHERE ${daCarga}`),
  ...d.grupos.map(g=>`INSERT INTO rc_grupos (id,conjunto_id,nome,tipo_regra,valor_minimo,unidade,campo_soma,ativo,observacao) SELECT ${q(g.id)},${id},${q(g.nome)},${q(g.tipo)},${q(g.valor_minimo)},${q(g.unidade)},${q(g.campo_soma)},1,${q(g.observacao)} WHERE ${daCarga}`),
  ...d.disciplinas.map(x=>`INSERT INTO rc_disciplinas_regra (id,conjunto_id,codigo,disciplina_id,nome_informado,tipo_regra,grupo_id,status_aceitos,ativo,ordem,observacao) SELECT ${q(x.id)},${id},${q(x.codigo)},${q(x.disciplina_id)},${q(x.nome_informado)},${q(x.tipo)},${q(x.grupo_id)},${q(x.status_aceitos)},1,${x.ordem},${q(x.observacao)} WHERE ${daCarga}`)];
}
