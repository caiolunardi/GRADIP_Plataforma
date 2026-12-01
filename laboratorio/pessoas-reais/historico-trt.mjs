// Importador do histórico do Trancamento Total (B1): a aba de respostas da
// planilha usada pelo gerenciador v1.0 (exportada em CSV pelo responsável)
// vira pedidos de origem MIGRACAO no portal. A planilha e o CSV nunca entram
// no Git; o teste usa dados fictícios.
//
// Regras (ESTRATEGIA_MIGRACAO_LEGADO.md): leitura pelo título da coluna;
// ID estável = Registro ID do legado quando válido e único, senão HMAC da
// linha com o segredo da migração; dado ambíguo vira divergência, nunca
// correção silenciosa; nenhum e-mail sai (nada entra na fila int).
// A linhagem fica no evento MIGRADA de cada pedido (linha e lote), sem
// copiar conteúdo; o plano completo fica na pasta privada do operador.
import {createHash,createHmac} from 'node:crypto';
import {sqlValor as q} from './importacao.mjs';

export const FONTE='Gerenciador do Trancamento Total v1.0 (planilha de respostas)';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const sem=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();

// CSV do Google Planilhas (RFC 4180): vírgula ou ponto e vírgula, aspas
// duplas, quebra de linha dentro de campo, BOM opcional.
export function lerCsv(texto){
 const s=String(texto).replace(/^﻿/,'');
 const primeira=s.slice(0,s.search(/\r?\n|$/));
 const sep=(primeira.match(/;/g)?.length??0)>(primeira.match(/,/g)?.length??0)?';':',';
 const linhas=[];let campo='',linha=[],aspas=false;
 for(let i=0;i<s.length;i++){const c=s[i];
  if(aspas){if(c==='"'){if(s[i+1]==='"'){campo+='"';i++;}else aspas=false;}else campo+=c;continue;}
  if(c==='"'){aspas=true;continue;}
  if(c===sep){linha.push(campo);campo='';continue;}
  if(c==='\r')continue;
  if(c==='\n'){linha.push(campo);linhas.push(linha);linha=[];campo='';continue;}
  campo+=c;}
 if(aspas)throw new Error('CSV_ASPAS_ABERTAS');
 if(campo!==''||linha.length){linha.push(campo);linhas.push(linha);}
 return linhas.filter(l=>l.some(c=>c.trim()!==''));
}

// Títulos aceitos por coluna (acento, caixa e espaços não importam).
const COLUNAS={
 situacao:['situacao'],carimbo:['carimbo de data/hora','carimbo de data hora'],email:['endereco de e-mail','endereco de email','e-mail'],
 nome:['nome completo','nome'],nusp:['numero usp','n usp','no usp','nº usp','n° usp'],ingresso:['ano de ingresso'],contato:['e-mail para contato','email para contato'],
 justificativa:['justificativa'],registro:['registro id'],versao:['versao'],conclusao:['data de conclusao'],enviado:['e-mail enviado','email enviado'],
};
const OBRIGATORIAS=['situacao','carimbo','email','nome','nusp','confirmacao'];
export function mapearCabecalho(cab){
 const m={},vistos=new Map();
 cab.forEach((t,i)=>{const n=sem(t);
  let chave=Object.entries(COLUNAS).find(([,v])=>v.map(sem).includes(n))?.[0];
  if(!chave&&n.startsWith('esta ciente'))chave='confirmacao';
  if(!chave)return;
  if(vistos.has(chave))throw new Error('CABECALHO_COLUNA_REPETIDA_'+chave.toUpperCase());
  vistos.set(chave,i);m[chave]=i;});
 const falta=OBRIGATORIAS.filter(k=>m[k]===undefined);
 if(falta.length)throw new Error('CABECALHO_SEM_'+falta.map(x=>x.toUpperCase()).join('_'));
 return m;
}

// Data da planilha (horário de Brasília, sem horário de verão desde 2019):
// dd/mm/aaaa [hh:mm[:ss]] ou ISO. Devolve UTC ISO ou null.
export function instante(v){
 const s=String(v??'').trim();if(!s)return null;
 let x=/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s);
 let y,mo,d,h=0,mi=0,se=0;
 if(x){[d,mo,y,h,mi,se]=[x[1],x[2],x[3],x[4]??0,x[5]??0,x[6]??0].map(Number);}
 else if((x=/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(s))){[y,mo,d,h,mi,se]=[x[1],x[2],x[3],x[4]??0,x[5]??0,x[6]??0].map(Number);}
 else return null;
 const t=Date.UTC(y,mo-1,d,h+3,mi,se),c=new Date(t-3*3600e3);
 if(c.getUTCFullYear()!==y||c.getUTCMonth()!==mo-1||c.getUTCDate()!==d||h>23||mi>59||se>59)return null;
 return new Date(t).toISOString();
}

const idDerivado=(segredo,partes)=>{const h=createHmac('sha256',segredo).update('trt-v1.0|'+partes.join('|')).digest('hex');return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-'+'89ab'[parseInt(h[16],16)%4]+h.slice(17,20)+'-'+h.slice(20,32);};

// Plano: linhas -> pedidos e divergências. retrato = {pessoas:[{id,numero_usp}],
// emails:[{endereco,pessoa_id}], existentes:[ids já no banco]}.
export function planejarHistorico(csv,{segredo,retrato,lote}){
 if(typeof segredo!=='string'||segredo.length<32)throw new Error('SEGREDO_DA_MIGRACAO_AUSENTE');
 const [cab,...corpo]=lerCsv(csv);if(!cab)throw new Error('CSV_VAZIO');
 const col=mapearCabecalho(cab),val=(l,k)=>col[k]===undefined?'':String(l[col[k]]??'').trim();
 const porNusp=new Map(retrato.pessoas.filter(p=>p.numero_usp).map(p=>[p.numero_usp,p.id]));
 const porEmail=new Map(retrato.emails.map(e=>[e.endereco.toLowerCase(),e.pessoa_id]));
 const nuspDaPessoa=new Map(retrato.pessoas.map(p=>[p.id,p.numero_usp??null]));
 const existentes=new Set(retrato.existentes??[]),usados=new Set();
 const pedidos=[],divergencias=[];let ignoradas=0;
 const div=(linha,codigo,extra={})=>divergencias.push({linha,codigo,...extra});
 corpo.forEach((l,i)=>{const linha=i+2;
  const nome=val(l,'nome');if(!nome){ignoradas++;return;}
  const sit=sem(val(l,'situacao')),estado=sit.includes('conclu')?'CONCLUIDO':(sit===''||sit.includes('pendente'))?'PENDENTE':null;
  if(!estado)return div(linha,'SITUACAO_DESCONHECIDA');
  const recebido=instante(val(l,'carimbo'));if(!recebido)return div(linha,'CARIMBO_INVALIDO');
  const email=val(l,'email').toLowerCase();if(!EMAIL.test(email)||email.length<6||email.length>254)return div(linha,'EMAIL_INVALIDO');
  if(sem(val(l,'confirmacao'))!=='sim')return div(linha,'SEM_CONFIRMACAO');
  const nuspBruto=val(l,'nusp').replace(/\D/g,''),nusp=nuspBruto&&nuspBruto.length<=15?nuspBruto:null;
  if(val(l,'nusp')&&!nusp)div(linha,'NUSP_INVALIDO',{aviso:true});
  const anoTxt=val(l,'ingresso'),ano=/^\d{4}$/.test(anoTxt)&&+anoTxt>=1900&&+anoTxt<=2200?+anoTxt:null;
  if(anoTxt&&ano===null)div(linha,'INGRESSO_INVALIDO',{aviso:true});
  const contatoTxt=val(l,'contato').toLowerCase(),contato=contatoTxt&&EMAIL.test(contatoTxt)&&contatoTxt.length<=254?contatoTxt:null;
  if(contatoTxt&&!contato)div(linha,'CONTATO_INVALIDO',{aviso:true});
  let justificativa=val(l,'justificativa')||null;
  if(justificativa&&justificativa.length>4000){justificativa=justificativa.slice(0,4000);div(linha,'JUSTIFICATIVA_CORTADA',{aviso:true});}
  const reg=val(l,'registro').toLowerCase();let id;
  if(reg&&UUID.test(reg)&&!usados.has(reg))id=reg;
  else{if(reg)div(linha,UUID.test(reg)?'REGISTRO_ID_REPETIDO':'REGISTRO_ID_INVALIDO',{aviso:true});id=idDerivado(segredo,[val(l,'carimbo'),email,nusp??'',linha]);}
  if(usados.has(id))return div(linha,'LINHA_REPETIDA');
  usados.add(id);
  let concluido=null,aviso=null;
  let semData=false;
  if(estado==='CONCLUIDO'){concluido=instante(val(l,'conclusao'));if(!concluido){div(linha,'CONCLUSAO_SEM_DATA',{aviso:true});concluido=recebido;semData=true;}
   if(concluido<recebido){div(linha,'CONCLUSAO_ANTES_DO_PEDIDO',{aviso:true});concluido=recebido;}}
  const env=val(l,'enviado');
  if(env){aviso=instante(env.replace(/^enviando.*$/i,''));if(!aviso)div(linha,/^enviando/i.test(env)?'AVISO_INTERROMPIDO':'AVISO_SEM_DATA',{aviso:true});}
  // Identificação: Nº USP primeiro, depois o e-mail; discordância fica pendente.
  const pN=nusp?porNusp.get(nusp)??null:null,pE=porEmail.get(email)??null;
  let pessoa=null,motivo=null;
  if(pN&&(!pE||pE===pN))pessoa=pN;
  else if(pN&&pE)motivo='CONFLITO_NUSP';
  else if(pE)(nusp&&nuspDaPessoa.get(pE)&&nuspDaPessoa.get(pE)!==nusp)?motivo='CONFLITO_NUSP':pessoa=pE;
  else motivo='SEM_CADASTRO';
  if(motivo)div(linha,'IDENTIFICACAO_'+motivo,{aviso:true});
  if(existentes.has(id)){div(linha,'JA_IMPORTADA',{aviso:true});return;}
  pedidos.push({linha,id,estado,recebido,concluido,semData,aviso,email,nome:pessoa?null:nome.slice(0,500),nusp,ano,contato,justificativa,pessoa,motivo});
 });
 const conta=k=>pedidos.filter(p=>p.estado===k).length;
 const resumo={fonte:FONTE,lote,linhas:corpo.length,ignoradas_sem_nome:ignoradas,a_importar:pedidos.length,pendentes:conta('PENDENTE'),concluidos:conta('CONCLUIDO'),
  identificados:pedidos.filter(p=>p.pessoa).length,identificacao_pendente:pedidos.filter(p=>!p.pessoa).length,
  recusadas:divergencias.filter(d=>!d.aviso).length,ja_importadas:divergencias.filter(d=>d.codigo==='JA_IMPORTADA').length,
  divergencias:Object.fromEntries([...new Set(divergencias.map(d=>d.codigo))].map(c=>[c,divergencias.filter(d=>d.codigo===c).length]))};
 return {pedidos,divergencias,resumo};
}

// SQL idempotente de um pedido: tudo guardado pela ausência do evento MIGRADA,
// que é gravado por último. Nenhuma tarefa ou mensagem da fila int.
export function sqlPedidoHistorico(p,{lote,agora}){
 const id=q(p.id),chave=q('mig-trt-'+createHash('sha256').update(p.id).digest('hex').slice(0,24));
 const novo=`NOT EXISTS(SELECT 1 FROM sol_eventos WHERE solicitacao_id=${id} AND tipo_evento_codigo='MIGRADA')`;
 const versao=p.estado==='CONCLUIDO'?2:1,alterado=p.concluido??p.recebido;
 const ev=(tipo,em,ant,novo_,v,vis,det=null)=>`INSERT INTO sol_eventos(solicitacao_id,tipo_codigo,tipo_evento_codigo,ocorrido_em,estado_anterior_codigo,estado_novo_codigo,versao_solicitacao,ator_pessoa_id,execucao_id,visivel_titular,detalhe) SELECT ${id},'TRT','${tipo}',${q(em)},${q(ant)},${q(novo_)},${v},NULL,NULL,${vis},${q(det)} WHERE ${novo}`;
 return [
  `INSERT INTO sol_solicitacoes(id,tipo_codigo,protocolo,chave_envio,envio_impressao,origem,identidade_id,email_envio,solicitante_pessoa_id,identificacao_estado,identificacao_motivo_codigo,pessoa_provavel_id,nome_informado,numero_usp_informado,periodo_letivo_id,janela_id,recebido_em,estado_codigo,estado_alterado_em,encerrado_em,versao) SELECT ${id},'TRT',NULL,${chave},NULL,'MIGRACAO',NULL,${q(p.email)},${q(p.pessoa)},${q(p.pessoa?'CONFIRMADA':'PENDENTE')},${q(p.motivo)},NULL,${q(p.nome)},${q(p.nusp)},NULL,NULL,${q(p.recebido)},${q(p.estado)},${q(alterado)},${q(p.estado==='CONCLUIDO'?p.concluido:null)},${versao} WHERE NOT EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=${id})`,
  `INSERT INTO trt_pedidos(solicitacao_id,tipo_codigo,ingresso_ano_informado,email_contato,confirmou_trancamento,ciente_pedido_pendente,ensaio) SELECT ${id},'TRT',${q(p.ano)},${q(p.contato)},1,0,0 WHERE ${novo} AND NOT EXISTS(SELECT 1 FROM trt_pedidos WHERE solicitacao_id=${id})`,
  ...(p.justificativa?[`INSERT INTO sol_textos_restritos(solicitacao_id,campo,revisao,texto,registrado_em) SELECT ${id},'JUSTIFICATIVA',1,${q(p.justificativa)},${q(p.recebido)} WHERE ${novo} AND NOT EXISTS(SELECT 1 FROM sol_textos_restritos WHERE solicitacao_id=${id} AND campo='JUSTIFICATIVA')`]:[]),
  ev('RECEBIDA',p.recebido,null,'PENDENTE',1,1),
  ...(p.estado==='CONCLUIDO'?[ev('ESTADO_ALTERADO',p.concluido,'PENDENTE','CONCLUIDO',2,1,p.semData?'Data de conclusão não registrada no legado; usada a data do pedido.':null)]:[]),
  ...(p.aviso?[ev('AVISO_ENVIADO',p.aviso,null,null,versao,1)]:[]),
  ev('MIGRADA',agora,null,null,versao,0,`${FONTE}, linha ${p.linha}, lote ${String(lote).slice(0,12)}`),
 ];
}
