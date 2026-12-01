// Importador do histórico da Abertura de Habilitações (B2), no molde do TT
// (historico-trt.mjs): a aba de respostas do formulário anterior (ATUAL) e a
// aba "2021 - 2022" (HISTORICO_2021_2022, só leitura no portal, HAB-R08),
// exportadas em CSV pelo responsável, viram pedidos de origem MIGRACAO. A
// planilha e o CSV nunca entram no Git; o teste usa dados fictícios.
//
// Regras: leitura pelo título da coluna (com a posição do legado só para
// Situação, K, e Observações, J, quando o título vier vazio); ID estável =
// Registro ID quando válido e único, senão HMAC da linha; dado ambíguo vira
// divergência no plano, nunca correção silenciosa. Situação em branco
// (decisão de 01/12/2026): a linha fica de fora como divergência, para o
// responsável decidir; só entra se ele mandar tratá-la como pendente ou
// concluída (semSituacao). Nenhum e-mail sai.
import {createHash,createHmac} from 'node:crypto';
import {sqlValor as q} from './importacao.mjs';
import {lerCsv,instante} from './historico-trt.mjs';

export const ABAS={ATUAL:'Formulário de Abertura de Habilitação (aba de respostas)',HISTORICO_2021_2022:'Formulário de Abertura de Habilitação (aba 2021 - 2022)'};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const sem=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();

// Título -> campo. A ordem importa: "E-mail USP" antes de "Nº USP".
const REGRAS=[
 ['carimbo',n=>n.startsWith('carimbo')||n==='data'||n.startsWith('data do pedido')||n.startsWith('data da solicita')],
 ['email_usp',n=>/^e-?mail usp/.test(n)],
 ['email',n=>/^endereco de e-?mail/.test(n)||n==='e-mail'||n==='email'],
 ['confirmacao',n=>n.startsWith('declaro')||n.startsWith('declaracao')],
 ['nusp',n=>/^(n|no|n[º°o.]|numero)\s*usp$/.test(n)||n==='nusp'],
 ['nome',n=>n==='nome'||n==='nome completo'||n.startsWith('nome do aluno')],
 ['ingresso',n=>n.includes('ingresso')],
 ['trancamento',n=>n.includes('trancamento')],
 ['programa',n=>n.includes('programa')||n.includes('habilita')],
 ['observacoes',n=>n.startsWith('observa')||n.startsWith('comentario')],
 ['situacao',n=>n.includes('situa')],
 ['registro',n=>n==='registro id'],
 ['versao',n=>n==='versao'],
 ['enviado',n=>n==='e-mail enviado'||n==='email enviado'],
 ['conclusao',n=>n.startsWith('data de conclusao')],
];
const POSICAO={observacoes:9,situacao:10};
export function mapearCabecalhoHab(cab,aba){
 const m={};
 cab.forEach((t,i)=>{const n=sem(t);if(!n)return;const chave=REGRAS.find(([,f])=>f(n))?.[0];if(!chave)return;
  if(m[chave]!==undefined)throw new Error('CABECALHO_COLUNA_REPETIDA_'+chave.toUpperCase());m[chave]=i;});
 // Na aba atual, Situação (K) e Observações (J) às vezes vêm sem título.
 if(aba==='ATUAL')for(const [k,i] of Object.entries(POSICAO))if(m[k]===undefined&&i<cab.length&&!sem(cab[i]))m[k]=i;
 const falta=['carimbo','nome','programa',...(aba==='ATUAL'?['situacao']:[])].filter(k=>m[k]===undefined);
 if(m.email===undefined&&m.email_usp===undefined)falta.push('email');
 if(falta.length)throw new Error('CABECALHO_SEM_'+falta.map(x=>x.toUpperCase()).join('_'));
 return m;
}

// A coluna I do legado guarda os dois programas na mesma célula.
export function programasDoTexto(v){
 const n=sem(v),p=[];
 if(n.includes('bacharel'))p.push('BACHARELADO');
 if(n.includes('licenciat'))p.push('LICENCIATURA');
 return p;
}
export function estadoDaSituacao(v){
 const n=sem(v);
 if(!n)return 'VAZIA';
 if(n.includes('indefer'))return 'INDEFERIDO';
 if(n.includes('pendente'))return 'PENDENTE';
 if(n.includes('conclu')||n.includes('atendid')||n.includes('aberta'))return 'CONCLUIDO';
 return null;
}

const idDerivado=(segredo,partes)=>{const h=createHmac('sha256',segredo).update('hab-v2|'+partes.join('|')).digest('hex');return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-'+'89ab'[parseInt(h[16],16)%4]+h.slice(17,20)+'-'+h.slice(20,32);};

// Plano: linhas -> pedidos e divergências. retrato = {pessoas:[{id,numero_usp}],
// emails:[{endereco,pessoa_id}], existentes:[ids já no banco]}.
export function planejarHistoricoHab(csv,{segredo,retrato,lote,aba='ATUAL',semSituacao=null}){
 if(typeof segredo!=='string'||segredo.length<32)throw new Error('SEGREDO_DA_MIGRACAO_AUSENTE');
 if(!ABAS[aba])throw new Error('ABA_DESCONHECIDA');
 if(![null,'PENDENTE','CONCLUIDO'].includes(semSituacao))throw new Error('SEM_SITUACAO_INVALIDO');
 const [cab,...corpo]=lerCsv(csv);if(!cab)throw new Error('CSV_VAZIO');
 const col=mapearCabecalhoHab(cab,aba),val=(l,k)=>col[k]===undefined?'':String(l[col[k]]??'').trim();
 const porNusp=new Map(retrato.pessoas.filter(p=>p.numero_usp).map(p=>[p.numero_usp,p.id]));
 const porEmail=new Map(retrato.emails.map(e=>[e.endereco.toLowerCase(),e.pessoa_id]));
 const nuspDaPessoa=new Map(retrato.pessoas.map(p=>[p.id,p.numero_usp??null]));
 const existentes=new Set(retrato.existentes??[]),usados=new Set();
 const pedidos=[],divergencias=[];let ignoradas=0;
 const div=(linha,codigo,extra={})=>divergencias.push({linha,codigo,...extra});
 corpo.forEach((l,i)=>{const linha=i+2;
  const nome=val(l,'nome');if(!nome){ignoradas++;return;}
  let estado=estadoDaSituacao(val(l,'situacao')),vazia=false;
  if(estado===null)return div(linha,'SITUACAO_DESCONHECIDA');
  if(estado==='VAZIA'){
   if(semSituacao==='PENDENTE'){estado='PENDENTE';div(linha,'SITUACAO_VAZIA_TRATADA_COMO_PENDENTE',{aviso:true});}
   else if(semSituacao==='CONCLUIDO'){estado='CONCLUIDO';vazia=true;div(linha,'SITUACAO_VAZIA_TRATADA_COMO_CONCLUIDA',{aviso:true});}
   else return div(linha,'SITUACAO_VAZIA');
  }
  const recebido=instante(val(l,'carimbo'));if(!recebido)return div(linha,'CARIMBO_INVALIDO');
  const usp=val(l,'email_usp').toLowerCase(),outro=val(l,'email').toLowerCase();
  const valido=e=>EMAIL.test(e)&&e.length>=6&&e.length<=254;
  const email=valido(usp)?usp:valido(outro)?outro:null;
  if(!email)return div(linha,'EMAIL_INVALIDO');
  if(usp&&!valido(usp))div(linha,'EMAIL_USP_INVALIDO',{aviso:true});
  const confirmacao=sem(val(l,'confirmacao'));
  if(col.confirmacao!==undefined&&confirmacao&&confirmacao!=='sim')return div(linha,'SEM_DECLARACAO');
  const programas=programasDoTexto(val(l,'programa'));
  if(!programas.length)div(linha,'PROGRAMA_NAO_IDENTIFICADO',{aviso:true});
  const nuspBruto=val(l,'nusp').replace(/\D/g,''),nusp=nuspBruto&&nuspBruto.length<=15?nuspBruto:null;
  if(val(l,'nusp')&&!nusp)div(linha,'NUSP_INVALIDO',{aviso:true});
  const anoTxt=val(l,'ingresso'),ano=/^\d{4}$/.test(anoTxt)&&+anoTxt>=1900&&+anoTxt<=2200?+anoTxt:null;
  if(anoTxt&&ano===null)div(linha,'INGRESSO_INVALIDO',{aviso:true});
  const tr=sem(val(l,'trancamento')),trancamento=tr==='sim'?1:tr==='nao'?0:null;
  if(tr&&trancamento===null)div(linha,'TRANCAMENTO_AMBIGUO',{aviso:true});
  let observacoes=val(l,'observacoes')||null;
  if(observacoes&&observacoes.length>2000){observacoes=observacoes.slice(0,2000);div(linha,'OBSERVACOES_CORTADAS',{aviso:true});}
  const reg=val(l,'registro').toLowerCase();let id;
  if(reg&&UUID.test(reg)&&!usados.has(reg))id=reg;
  else{if(reg)div(linha,UUID.test(reg)?'REGISTRO_ID_REPETIDO':'REGISTRO_ID_INVALIDO',{aviso:true});id=idDerivado(segredo,[aba,val(l,'carimbo'),email,nusp??'',linha]);}
  if(usados.has(id))return div(linha,'LINHA_REPETIDA');
  usados.add(id);
  let encerrado=null,semData=false,aviso=null;
  if(estado!=='PENDENTE'){encerrado=instante(val(l,'conclusao'));
   if(!encerrado){if(!vazia)div(linha,'CONCLUSAO_SEM_DATA',{aviso:true});encerrado=recebido;semData=true;}
   if(encerrado<recebido){div(linha,'CONCLUSAO_ANTES_DO_PEDIDO',{aviso:true});encerrado=recebido;}}
  const env=val(l,'enviado');
  if(env){aviso=instante(env.replace(/^enviando.*$/i,''));if(!aviso)div(linha,/^enviando/i.test(env)?'AVISO_INTERROMPIDO':'AVISO_SEM_DATA',{aviso:true});}
  // Identificação: Nº USP primeiro, depois o e-mail; discordância fica pendente.
  const pN=nusp?porNusp.get(nusp)??null:null,pE=porEmail.get(email)??(valido(outro)?porEmail.get(outro)??null:null);
  let pessoa=null,motivo=null;
  if(pN&&(!pE||pE===pN))pessoa=pN;
  else if(pN&&pE)motivo='CONFLITO_NUSP';
  else if(pE)(nusp&&nuspDaPessoa.get(pE)&&nuspDaPessoa.get(pE)!==nusp)?motivo='CONFLITO_NUSP':pessoa=pE;
  else motivo='SEM_CADASTRO';
  if(motivo)div(linha,'IDENTIFICACAO_'+motivo,{aviso:true});
  if(existentes.has(id)){div(linha,'JA_IMPORTADA',{aviso:true});return;}
  pedidos.push({linha,id,aba,estado,recebido,encerrado,semData,aviso,email,nome:pessoa?null:nome.slice(0,500),nusp,ano,trancamento,declarou:confirmacao==='sim'?1:0,programas,observacoes,pessoa,motivo});
 });
 const conta=k=>pedidos.filter(p=>p.estado===k).length;
 const porPrograma=c=>pedidos.filter(p=>p.programas.includes(c)).length;
 const resumo={fonte:ABAS[aba],aba,lote,linhas:corpo.length,ignoradas_sem_nome:ignoradas,a_importar:pedidos.length,pendentes:conta('PENDENTE'),concluidos:conta('CONCLUIDO'),indeferidos:conta('INDEFERIDO'),
  bacharelado:porPrograma('BACHARELADO'),licenciatura:porPrograma('LICENCIATURA'),sem_programa:pedidos.filter(p=>!p.programas.length).length,
  identificados:pedidos.filter(p=>p.pessoa).length,identificacao_pendente:pedidos.filter(p=>!p.pessoa).length,
  recusadas:divergencias.filter(d=>!d.aviso).length,ja_importadas:divergencias.filter(d=>d.codigo==='JA_IMPORTADA').length,
  divergencias:Object.fromEntries([...new Set(divergencias.map(d=>d.codigo))].map(c=>[c,divergencias.filter(d=>d.codigo===c).length]))};
 return {pedidos,divergencias,resumo};
}

// SQL idempotente de um pedido: tudo guardado pela ausência do evento MIGRADA,
// que é gravado por último. Nenhuma tarefa ou mensagem da fila int.
export function sqlPedidoHistoricoHab(p,{lote,agora}){
 const id=q(p.id),chave=q('mig-hab-'+createHash('sha256').update(p.id).digest('hex').slice(0,24));
 const novo=`NOT EXISTS(SELECT 1 FROM sol_eventos WHERE solicitacao_id=${id} AND tipo_evento_codigo='MIGRADA')`;
 const encerrado=p.estado!=='PENDENTE',versao=encerrado?2:1,alterado=p.encerrado??p.recebido;
 const ev=(tipo,em,ant,novo_,v,vis,det=null)=>`INSERT INTO sol_eventos(solicitacao_id,tipo_codigo,tipo_evento_codigo,ocorrido_em,estado_anterior_codigo,estado_novo_codigo,versao_solicitacao,ator_pessoa_id,execucao_id,visivel_titular,detalhe) SELECT ${id},'HAB','${tipo}',${q(em)},${q(ant)},${q(novo_)},${v},NULL,NULL,${vis},${q(det)} WHERE ${novo}`;
 return [
  `INSERT INTO sol_solicitacoes(id,tipo_codigo,protocolo,chave_envio,envio_impressao,origem,identidade_id,email_envio,solicitante_pessoa_id,identificacao_estado,identificacao_motivo_codigo,pessoa_provavel_id,nome_informado,numero_usp_informado,periodo_letivo_id,janela_id,recebido_em,estado_codigo,estado_alterado_em,encerrado_em,versao) SELECT ${id},'HAB',NULL,${chave},NULL,'MIGRACAO',NULL,${q(p.email)},${q(p.pessoa)},${q(p.pessoa?'CONFIRMADA':'PENDENTE')},${q(p.motivo)},NULL,${q(p.nome)},${q(p.nusp)},NULL,NULL,${q(p.recebido)},${q(p.estado)},${q(alterado)},${q(encerrado?p.encerrado:null)},${versao} WHERE NOT EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=${id})`,
  `INSERT INTO hab_pedidos(solicitacao_id,tipo_codigo,ingresso_ano_informado,realizou_trancamento_total,declarou_ciencia,ciente_pedido_pendente,origem_planilha,ensaio) SELECT ${id},'HAB',${q(p.ano)},${q(p.trancamento)},${p.declarou},0,${q(p.aba)},0 WHERE ${novo} AND NOT EXISTS(SELECT 1 FROM hab_pedidos WHERE solicitacao_id=${id})`,
  ...p.programas.map(g=>`INSERT INTO hab_pedido_programas(solicitacao_id,programa_codigo) SELECT ${id},${q(g)} WHERE ${novo} AND NOT EXISTS(SELECT 1 FROM hab_pedido_programas WHERE solicitacao_id=${id} AND programa_codigo=${q(g)})`),
  ...(p.observacoes?[`INSERT INTO sol_textos_restritos(solicitacao_id,campo,revisao,texto,registrado_em) SELECT ${id},'OBSERVACOES',1,${q(p.observacoes)},${q(p.recebido)} WHERE ${novo} AND NOT EXISTS(SELECT 1 FROM sol_textos_restritos WHERE solicitacao_id=${id} AND campo='OBSERVACOES')`]:[]),
  ev('RECEBIDA',p.recebido,null,'PENDENTE',1,1),
  ...(encerrado?[ev('ESTADO_ALTERADO',p.encerrado,'PENDENTE',p.estado,2,1,p.semData?'Data de conclusão não registrada no legado; usada a data do pedido.':null)]:[]),
  ...(p.aviso?[ev('AVISO_ENVIADO',p.aviso,null,null,versao,1)]:[]),
  ev('MIGRADA',agora,null,null,versao,0,`${ABAS[p.aba]}, linha ${p.linha}, lote ${String(lote).slice(0,12)}`),
 ];
}
