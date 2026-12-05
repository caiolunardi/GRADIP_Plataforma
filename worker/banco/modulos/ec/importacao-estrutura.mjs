import {MARCA,INSTANTE,ATOR} from '../../unidade.mjs';
import {todas} from '../../d1.mjs';
import {ehUuid} from '../../uuid.mjs';
import {validarPacote_} from '../../../../shared/estrutura/legado-importacao.mjs';
import {INFO} from '../../../../shared/estrutura/contrato.mjs';
import {retratoEstrutura,planejarEstrutura,registrosDoPlano} from './base-estrutura.mjs';
export const BASE_EC={exige:'PERFIL',escopo:"EXISTS(SELECT 1 FROM ace_sessoes WHERE id=$sessao AND portal='EQUIPE')",menu:'estrutura'};
export const parseEc=(_db,_id,l)=>l?.[0]?JSON.parse(l[0].dados):null;
const j=(x,k)=>"json_extract("+x+",'$."+k+"')";
const erro=motivo=>({motivo});
export function validarImportacao(d,{aplicar=false,revisao=false}={}){
 const campos=aplicar?['id','pacote','assinatura','revisado']:revisao?['pacote','assinatura','pagina']:['pacote'];
 if(Object.keys(d).some(k=>!campos.includes(k)))return erro('CAMPO_INVALIDO');
 if((aplicar||revisao)&&!/^[0-9a-f]{64}$/.test(d.assinatura??''))return erro('PREVIA_INVALIDA');
 if(aplicar&&(!ehUuid(d.id)||typeof d.revisado!=='boolean'))return erro('CAMPO_INVALIDO');
 if(revisao&&(!Number.isInteger(d.pagina)||d.pagina<0||d.pagina>69))return erro('PAGINA_INVALIDA');
 try{validarPacote_(d.pacote);}catch(e){return erro(e.codigo??'PACOTE_INVALIDO');}
 return null;
}
async function contexto(c){
 const r=await retratoEstrutura(c.db),p=await planejarEstrutura(c.dados.pacote,r,new Date(c.agora));
 const atuais=new Set(r.ec_disciplinas.filter(d=>d.situacao!=='SUBSTITUIDA').map(d=>d.codigo));
 const ocupados=new Map(r.ec_disciplinas.filter(d=>d.situacao==='SUBSTITUIDA'?!atuais.has(d.codigo):['IP_PARA_OUTRAS','EXTERNA'].includes(d.universo)).map(d=>[d.codigo,d]));
 for(const d of p.p.disciplinas)if(ocupados.has(d.codigo))p.plano.bloqueios.push('O código '+d.codigo+' já pertence a outro cadastro ou foi substituído. Confira sua identidade antes de importar.');
 p.previa.bloqueios=p.plano.bloqueios;p.previa.podeGravar=!p.plano.bloqueios.length;
 return {r,...p};
}
const estadoIgual=['base','PREVIA_DESATUALIZADA','EXISTS(SELECT 1 FROM ec_estado WHERE id=1 AND revisao=$base)'];
const pre=(ctx,d)=>[estadoIgual,['assinatura','PREVIA_DESATUALIZADA',d.assinatura===ctx.plano.assinatura?'1':'0'],['bloqueios','IMPORTACAO_BLOQUEADA',ctx.plano.bloqueios.length?'0':'1']];
const leituraResultado='SELECT $resultado AS dados WHERE '+MARCA;
function sqlDaImportacao(){
 const campos=['dados_jupiter','id','codigo','nome','universo','departamento','departamento_tipo','prefixo','creditos_aula','creditos_trabalho','creditos_total','ch_total','ce_estagio','cp_praticas','ext_extensao','atpa','versao_jupiter','na_estrutura_atual','situacao','origem_registro','criada_em','criada_por_pessoa_id','atualizada_em','atualizada_por_pessoa_id'];
 const v=Object.fromEntries(campos.map(k=>[k,j('x.value',k)]));
 v.universo="CASE WHEN "+j('x.value','departamento')+" IN('PSA','PSC','PSE','PST','Interdepartamental') THEN 'IP' ELSE 'OUTRA_PARA_IP' END";
 v.departamento_tipo="CASE WHEN "+j('x.value','departamento')+" IN('PSA','PSC','PSE','PST') THEN 'DEPARTAMENTO' WHEN "+j('x.value','departamento')+"='Interdepartamental' THEN 'INTERDEPARTAMENTAL' ELSE 'OUTRA_UNIDADE' END";
 v.creditos_total=j('x.value','creditos_aula')+'+'+j('x.value','creditos_trabalho');
 v.situacao="CASE WHEN "+j('x.value','na_estrutura_atual')+"=1 THEN 'ATIVA' ELSE 'FORA_DA_ESTRUTURA_ATUAL' END";
 v.dados_jupiter='1';v.origem_registro="'Júpiter (B10)'";v.criada_em=v.atualizada_em=INSTANTE;v.criada_por_pessoa_id=v.atualizada_por_pessoa_id=ATOR;
 const atualizaveis=['dados_jupiter','nome','departamento','departamento_tipo','prefixo','creditos_aula','creditos_trabalho','creditos_total','ch_total','ce_estagio','cp_praticas','ext_extensao','atpa','versao_jupiter','na_estrutura_atual','atualizada_em','atualizada_por_pessoa_id'];
 const disciplinas='INSERT INTO ec_disciplinas('+campos.join(',')+') SELECT '+campos.map(k=>v[k]).join(',')+' FROM json_each($disciplinas) x WHERE '+MARCA+' ON CONFLICT(id) DO UPDATE SET '+atualizaveis.map(k=>k+'=excluded.'+k).join(',')+",situacao=CASE WHEN ec_disciplinas.situacao IN('EXCLUIDA','SUBSTITUIDA') THEN ec_disciplinas.situacao ELSE excluded.situacao END,versao=ec_disciplinas.versao+1";
 const cc=['codigo','curso_id','habilitacao_id','vigente','substituido_por_codigo','substituido_em',...new Set(Object.values(INFO)),'info_pdf_em'];
 const curriculos='INSERT INTO ec_curriculos('+cc.join(',')+',atualizado_em) SELECT '+cc.map(k=>j('x.value',k)).join(',')+','+INSTANTE+' FROM json_each($curriculos) x WHERE '+MARCA+' ON CONFLICT(codigo) DO UPDATE SET '+cc.filter(k=>k!=='codigo').map(k=>k+'=excluded.'+k).join(',')+',atualizado_em=excluded.atualizado_em';
 const ativos="SELECT value FROM json_each($ativos)";
 return [disciplinas,curriculos,
  'DELETE FROM ec_requisitos WHERE curriculo_codigo IN('+ativos+') AND '+MARCA,
  'DELETE FROM ec_ofertas WHERE curriculo_codigo IN('+ativos+') AND '+MARCA,
  'INSERT INTO ec_ofertas(curriculo_codigo,disciplina_id,tipo,periodo_ideal) SELECT '+['curriculo_codigo','disciplina_id','tipo','periodo_ideal'].map(k=>j('x.value',k)).join(',')+' FROM json_each($ofertas) x WHERE '+MARCA,
  'INSERT INTO ec_requisitos(curriculo_codigo,disciplina_id,requisito_codigo,requisito_disciplina_id,tipo_requisito,versao_requisito,grupo,relacao) SELECT '+['curriculo_codigo','disciplina_id','requisito_codigo','requisito_disciplina_id','tipo_requisito','versao_requisito','grupo','relacao'].map(k=>j('x.value',k)).join(',')+' FROM json_each($requisitos) x WHERE '+MARCA,
 ];
}
const escritasImportacao=sqlDaImportacao();
function dividirLista(lista){const partes=[];let grupo=[],tamanho=2;for(const x of lista){const n=JSON.stringify(x).length+1;if(tamanho+n>180000&&grupo.length){partes.push(grupo);grupo=[];tamanho=2;}grupo.push(x);tamanho+=n;}partes.push(grupo);return partes;}
function materializar(reg,params){let sql=escritasImportacao.slice();for(const [nome,lista] of Object.entries(reg)){const partes=dividirLista(lista);partes.forEach((l,i)=>params[nome+i]=JSON.stringify(l));sql=sql.flatMap(s=>s.includes('json_each($'+nome+')')?s.startsWith('DELETE ')?[s.replaceAll('json_each($'+nome+')','json_each($'+nome+')')]:partes.map((_l,i)=>s.replaceAll('$'+nome,'$'+nome+i)):[s]);}return sql;}

export const operacoesImportacao=[
 {...BASE_EC,codigo:'EC.IMPORTACAO.PREVIA',natureza:'LEITURA',entidade:'ec_importacoes',entidadeId:()=>null,nivelMenu:2,validar:d=>validarImportacao(d),
  montar:async c=>{const {r,previa}=await contexto(c);return {params:{base:r.estado.revisao,resultado:JSON.stringify(previa)},precondicao:[estadoIgual],escritas:[],leituras:[leituraResultado]};},resultado:parseEc},
 {...BASE_EC,codigo:'EC.IMPORTACAO.REVISAO',natureza:'ALTERACAO',entidade:'ec_revisao_paginas',entidadeId:()=>null,validar:d=>validarImportacao(d,{revisao:true}),
  montar:async c=>{const ctx=await contexto(c),itens=ctx.plano.revisao.itens,total=itens.length,paginas=Math.max(1,Math.ceil(total/100)),pagina=c.dados.pagina;
   return {params:{base:ctx.r.estado.revisao,assinatura:ctx.plano.assinatura,pagina,resultado:JSON.stringify({pagina,paginas,total,itens:itens.slice(pagina*100,(pagina+1)*100)})},precondicao:[...pre(ctx,c.dados),['pagina','PAGINA_INVALIDA',pagina<paginas?'1':'0']],
    escritas:['DELETE FROM ec_revisao_paginas WHERE expira_em<='+INSTANTE+' AND '+MARCA,'INSERT INTO ec_revisao_paginas(identidade_id,assinatura,pagina,entregue_em,expira_em) SELECT $conta,$assinatura,$pagina,'+INSTANTE+",strftime('%Y-%m-%dT%H:%M:%fZ',"+INSTANTE+",'+6 hours') WHERE "+MARCA+' ON CONFLICT(identidade_id,assinatura,pagina) DO UPDATE SET entregue_em=excluded.entregue_em,expira_em=excluded.expira_em'],leituras:[leituraResultado]};
  },resultado:parseEc},
 {...BASE_EC,codigo:'EC.IMPORTACAO.APLICAR',natureza:'ALTERACAO',entidade:'ec_importacoes',entidadeId:d=>d.id,validar:d=>validarImportacao(d,{aplicar:true}),
  montar:async c=>{
   const ctx=await contexto(c),{plano,p,r}=ctx,reg=registrosDoPlano(plano,r,()=>crypto.randomUUID()),m=plano.mudancas;
   const paginas=Math.max(1,Math.ceil(plano.revisao.itens.length/100)),precisa=plano.revisao.necessaria;
   const detalhes={mudancas:m,revisao:plano.revisao,infoConferencia:plano.infoConferencia,concordancia:plano.concordancia,arquivo:p.origem};
   const mudancas=Object.entries(m).flatMap(([tipo,lista])=>lista.map(x=>({tipo,disciplina_id:reg.disciplinas.find(d=>d.codigo===x.codigo)?.id??null,curriculo_codigo:null,campo:x.campo??null,antes:JSON.stringify(x.antes??x.base??null).slice(0,2000),depois:JSON.stringify(x.depois??x.arquivo??x).slice(0,2000)})));
   const params={ativos:JSON.stringify(reg.curriculos.filter(c=>c.vigente).map(c=>c.codigo)),curriculos_ids:JSON.stringify(p.curriculos.map(c=>c.codigo)),base:r.estado.revisao,assinatura:plano.assinatura,paginas,revisados:precisa?plano.revisao.itens.length:0,arquivo:p.origem.arquivo,formato:p.origem.formato.toUpperCase(),leitura:p.origem.leitura,modo:plano.curriculos.every(x=>x.modo==='complemento')?'COMPLEMENTO':'COMPLETA',n:p.disciplinas.length,novas:m.novas.length,alteradas:m.alteradas.length,sairam:m.sairam.length,voltaram:m.voltaram.length,ofertas_alteradas:m.ofertas.length,nreq:p.requisitos.length,avisos:plano.avisos.length,detalhes:JSON.stringify({fragmentado:true}),mudancas:JSON.stringify(mudancas),...Object.fromEntries(Object.entries(reg).map(([k,v])=>[k,JSON.stringify(v)]))};
   const inteiro=JSON.stringify(detalhes),partes=[];for(let n=0;n<inteiro.length;n+=200000){const chave='detalhe'+partes.length;params[chave]=inteiro.slice(n,n+200000);partes.push('INSERT INTO ec_importacao_partes(importacao_id,numero,conteudo) SELECT $entidade,'+partes.length+',$'+chave+' WHERE '+MARCA);}
   const materializadas=materializar(reg,params);const lotesMudancas=dividirLista(mudancas).map((l,i)=>{params['mudancas'+i]=JSON.stringify(l);return 'INSERT INTO ec_alteracoes_importacao(importacao_id,disciplina_id,curriculo_codigo,tipo,campo,antes,depois) SELECT $entidade,'+['disciplina_id','curriculo_codigo','tipo','campo','antes','depois'].map(k=>j('value',k)).join(',')+' FROM json_each($mudancas'+i+') WHERE '+MARCA;});
   return {params,precondicao:[...pre(ctx,c.dados),['revisao_confirmada','REVISAO_PENDENTE',!precisa||c.dados.revisado?'1':'0'],['paginas_entregues','REVISAO_INCOMPLETA',!precisa?'1':'(SELECT count(*) FROM ec_revisao_paginas WHERE identidade_id=$conta AND assinatura=$assinatura AND expira_em>'+INSTANTE+' AND pagina<$paginas)=$paginas']],
    detalheSucesso:"json_object('disciplinas',$n,'novas',$novas,'alteradas',$alteradas)",
    escritas:[...materializadas,
     'INSERT INTO ec_importacoes(id,realizada_em,realizada_por_pessoa_id,arquivo_nome,formato,leitura,modo,previa_assinatura,valores_revisados,disciplinas,novas,alteradas,sairam,voltaram,ofertas_alteradas,requisitos,avisos,detalhes_json) SELECT $entidade,'+INSTANTE+','+ATOR+',$arquivo,$formato,$leitura,$modo,$assinatura,$revisados,$n,$novas,$alteradas,$sairam,$voltaram,$ofertas_alteradas,$nreq,$avisos,$detalhes WHERE '+MARCA,
     ...partes,
     'INSERT INTO ec_importacao_curriculos(importacao_id,curriculo_codigo) SELECT $entidade,value FROM json_each($curriculos_ids) WHERE '+MARCA,
     ...lotesMudancas,
    ]};
  },resultado:async(db,id)=>(await todas(db,'SELECT id,arquivo_nome,disciplinas,novas,alteradas,realizada_em FROM ec_importacoes WHERE id=$id',{id})).linhas[0]??null},
];
