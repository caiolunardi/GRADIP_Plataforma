// Importadores do histórico da Exclusão de disciplinas (B4, -HistoricoExc) e
// do Trancamento parcial (B5, -HistoricoTrp), no molde do TT e da HAB
// (historico-trt.mjs, historico-hab.mjs): a planilha de respostas do legado,
// exportada em CSV pelo responsável, vira pedidos de origem MIGRACAO com uma
// linha por disciplina em exc_itens/trp_itens. A planilha e o CSV nunca
// entram no Git; os testes usam dados fictícios.
//
// Fontes do legado (acervo/legado-apps-script, fixado em 01f944d):
// - Exclusão: sistemas/exclusao-disciplinas/formulario/src/Codigo.gs. Uma
//   linha por disciplina, colunas por POSIÇÃO (A–T), porque o Painel e o
//   gerenciador leem assim. Linhas com o mesmo Pedido ID (L) formam um
//   pedido; linhas antigas sem Pedido ID são um pedido cada. T = Situação,
//   "conclu" = resolvido (mesmo critério do Painel).
// - Trancamento parcial: sistemas/trancamento-parcial/formulario/src/Codigo.gs.
//   Uma linha por pedido, colunas pelo TÍTULO, "Disciplina 1" a "Disciplina 6"
//   ("CÓDIGO - Nome"); o gerenciador acrescenta Observações, Data de
//   Conclusão, Registro ID, Versão e E-mail Enviado.
//
// Decisões aplicadas: o legado só marca o pedido inteiro como concluído, sem
// resultado por disciplina. "Concluído" vira EXCLUIDA (Exclusão, como diz o
// DDL 20_exc.sql) ou TRANCADA (Parcial), com decidida_por NULL (item migrado)
// e a data de conclusão do legado, ou a do pedido com aviso. Situação sem
// "conclu" = pendente (critério do Painel). Dado ambíguo vira divergência no
// plano, nunca correção silenciosa. Nenhum e-mail sai.
import {createHash,createHmac} from 'node:crypto';
import {sqlValor as q} from './importacao.mjs';
import {lerCsv,instante} from './historico-trt.mjs';
import {CODIGO,normalizarCodigo} from '../../shared/disciplinas.mjs';

export const FONTES={
 EXC:'Formulário de Exclusão de Disciplinas (planilha de respostas)',
 TRP:'Formulário de Trancamento Parcial de Matrícula (planilha de respostas)',
};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LIMITE=6;
const sem=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const simNao=v=>{const n=sem(v);return n.startsWith('sim')?1:n.startsWith('nao')?0:null;};
const concluida=v=>sem(v).includes('conclu');

// "CÓDIGO - Nome" (o formulário grava assim). As respostas antigas eram
// texto livre: "PSC2733 Atendimento", "(PSA3312) Nome", "Nome - PSA2411",
// "Nome (CAP0273)", "PSE 1646 - NOME", "4703792 6 Nome" (número solto da
// versão logo depois do código). O código é a sigla de 3 letras + 4
// dígitos ou o número de 7 dígitos, em qualquer posição.
const CODIGO_NO_TEXTO=/(?:^|[^A-Za-z0-9])([A-Za-z]{3})\s?(\d{4})(?![A-Za-z0-9])|(?:^|[^A-Za-z0-9])(\d{7})(?![A-Za-z0-9])/;
export function disciplinaDoTexto(v){
 const s=String(v??'').trim();if(!s)return null;
 const m=CODIGO_NO_TEXTO.exec(s);
 const codigo=m?normalizarCodigo(m[3]??(m[1]+m[2])):'';
 if(!m||!CODIGO.test(codigo))return {invalida:true,texto:s.slice(0,300)};
 const inicio=m.index+(/^[A-Za-z0-9]/.test(m[0])?0:1);
 let resto=(s.slice(0,inicio)+' '+s.slice(m.index+m[0].length)).replace(/\(\s*\)/g,' ');
 if(inicio<=1)resto=resto.replace(/^[\s()]*\d\s+(?=\D)/,' ');
 const nome=resto.replace(/^[\s()\-–—:]+|[\s()\-–—:]+$/g,'').replace(/\s+/g,' ').slice(0,300)||null;
 return {codigo,nome};
}

// Coluna G da Exclusão: as opções numa célula, separadas por " + ".
export function habilitacoesDoTexto(v){
 const n=sem(v),h=[];
 if(n.includes('psicolog')&&(n.includes('forma')||n.includes('psicologo')))h.push('0000');
 if(n.includes('bacharel'))h.push('0100');
 if(n.includes('licenciat'))h.push('0200');
 return h;
}

const idDerivado=(segredo,tipo,partes)=>{const h=createHmac('sha256',segredo).update(tipo.toLowerCase()+'-legado|'+partes.join('|')).digest('hex');return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-'+'89ab'[parseInt(h[16],16)%4]+h.slice(17,20)+'-'+h.slice(20,32);};

// Exclusão: posições fixas do legado (0 = A).
const EXC_COL={carimbo:0,email:1,nusp:2,nome:3,ingresso:5,curso:6,concluira:7,ciencia:8,disciplina:9,turma:10,pedido:11,observacoes:15,situacao:19};
export function conferirCabecalhoExc(cab){
 if(!sem(cab[0]).startsWith('carimbo')||!sem(cab[1]).includes('e-mail')&&!sem(cab[1]).includes('email'))throw new Error('CABECALHO_EXC_FORA_DA_POSICAO');
 if(cab.length<=EXC_COL.situacao)throw new Error('CABECALHO_EXC_SEM_SITUACAO_T');
 return EXC_COL;
}

// Trancamento parcial: pelo título (os mesmos que o formulário e o gerenciador leem).
const TRP_REGRAS=[
 ['situacao',n=>n.startsWith('situacao')],
 ['carimbo',n=>n.startsWith('carimbo')],
 ['email',n=>/^endereco de e-?mail/.test(n)],
 ['nusp',n=>/^(n|no|n[º°o.]|numero)\s*usp$/.test(n)],
 ['nome',n=>n==='nome'||n==='nome completo'],
 ['creditos',n=>n.startsWith('numero de creditos')],
 ['menos12',n=>n.startsWith('apos o trancamento')],
 ['concluira',n=>n.startsWith('voce concluira')],
 ['justificativa',n=>n==='justificativa'],
 ['ciencia',n=>n.startsWith('declaro estar ciente')],
 ['observacoes',n=>n.startsWith('observa')],
 ['conclusao',n=>n.startsWith('data de conclusao')],
 ['registro',n=>n==='registro id'],
 ['enviado',n=>n==='e-mail enviado'||n==='email enviado'],
];
export function mapearCabecalhoTrp(cab){
 const m={disciplinas:[]};
 cab.forEach((t,i)=>{const n=sem(t);if(!n)return;
  const d=/^disciplina ([1-6])$/.exec(n);if(d){m.disciplinas[Number(d[1])-1]=i;return;}
  const chave=TRP_REGRAS.find(([,f])=>f(n))?.[0];if(!chave)return;
  if(m[chave]!==undefined)throw new Error('CABECALHO_COLUNA_REPETIDA_'+chave.toUpperCase());m[chave]=i;});
 const falta=['situacao','carimbo','email','nome'].filter(k=>m[k]===undefined);
 if(!m.disciplinas.some(x=>x!==undefined))falta.push('disciplinas');
 if(falta.length)throw new Error('CABECALHO_SEM_'+falta.map(x=>x.toUpperCase()).join('_'));
 return m;
}

function identificar(retrato){
 const porNusp=new Map(retrato.pessoas.filter(p=>p.numero_usp).map(p=>[p.numero_usp,p.id]));
 const porEmail=new Map(retrato.emails.map(e=>[e.endereco.toLowerCase(),e.pessoa_id]));
 const nuspDaPessoa=new Map(retrato.pessoas.map(p=>[p.id,p.numero_usp??null]));
 // Nº USP primeiro, depois o e-mail; discordância fica pendente (como no TT).
 return (nusp,email)=>{const pN=nusp?porNusp.get(nusp)??null:null,pE=porEmail.get(email)??null;
  if(pN&&(!pE||pE===pN))return {pessoa:pN,motivo:null};
  if(pN&&pE)return {pessoa:null,motivo:'CONFLITO_NUSP'};
  if(pE)return nusp&&nuspDaPessoa.get(pE)&&nuspDaPessoa.get(pE)!==nusp?{pessoa:null,motivo:'CONFLITO_NUSP'}:{pessoa:pE,motivo:null};
  return {pessoa:null,motivo:'SEM_CADASTRO'};};
}

// Campos comuns de um pedido (primeira linha do grupo). Devolve o pedido ou
// null quando a linha é recusada (a divergência já foi registrada).
function basico(div,linha,v,quem){
 const nome=v('nome');
 const recebido=instante(v('carimbo'));if(!recebido){div(linha,'CARIMBO_INVALIDO');return null;}
 const email=v('email').toLowerCase();if(!EMAIL.test(email)||email.length<6||email.length>254){div(linha,'EMAIL_INVALIDO');return null;}
 const nuspBruto=v('nusp').replace(/\D/g,''),nusp=nuspBruto&&nuspBruto.length<=15?nuspBruto:null;
 if(v('nusp')&&!nusp)div(linha,'NUSP_INVALIDO',{aviso:true});
 const {pessoa,motivo}=quem(nusp,email);
 if(motivo)div(linha,'IDENTIFICACAO_'+motivo,{aviso:true});
 return {linha,recebido,email,nusp,pessoa,motivo,nome:pessoa?null:nome.slice(0,500)};
}

function itensDe(div,linha,textos){
 const itens=[],vistos=new Set();
 for(const {texto,turma,linha:l=linha} of textos){
  const d=disciplinaDoTexto(texto);if(!d)continue;
  if(d.invalida){div(l,'DISCIPLINA_SEM_CODIGO');return null;}
  if(vistos.has(d.codigo)){div(l,'DISCIPLINA_REPETIDA',{aviso:true});continue;}
  vistos.add(d.codigo);
  let t=turma==null?null:String(turma).trim().replace(/[\u0000-\u001f\u007f]/g,'')||null;
  if(t&&t.length>20){t=t.slice(0,20);div(l,'TURMA_CORTADA',{aviso:true});}
  itens.push({codigo:d.codigo,nome:d.nome,turma:t});
 }
 if(!itens.length){div(linha,'SEM_DISCIPLINA');return null;}
 if(itens.length>LIMITE){div(linha,'MAIS_DE_6_DISCIPLINAS');return null;}
 return itens;
}

function texto(div,linha,v,limite,codigo){let t=v||null;if(t&&t.length>limite){t=t.slice(0,limite);div(linha,codigo,{aviso:true});}return t;}

function conclusao(div,linha,p,estado,dataTexto){
 if(estado!=='CONCLUIDO')return {concluido:null,semData:false};
 let c=instante(dataTexto??''),semData=false;
 if(!c){if(dataTexto)div(linha,'CONCLUSAO_DATA_INVALIDA',{aviso:true});else div(linha,'CONCLUSAO_SEM_DATA',{aviso:true});c=p.recebido;semData=true;}
 if(c<p.recebido){div(linha,'CONCLUSAO_ANTES_DO_PEDIDO',{aviso:true});c=p.recebido;}
 return {concluido:c,semData};
}

function resumir(tipo,{pedidos,divergencias,corpo,ignoradas,lote}){
 const conta=k=>pedidos.filter(p=>p.estado===k).length;
 return {fonte:FONTES[tipo],lote,linhas:corpo,ignoradas_sem_nome:ignoradas,a_importar:pedidos.length,pendentes:conta('PENDENTE'),concluidos:conta('CONCLUIDO'),
  conclusao_com_data_do_pedido:pedidos.filter(p=>p.semData).length,
  disciplinas:pedidos.reduce((n,p)=>n+p.itens.length,0),disciplinas_decididas:pedidos.reduce((n,p)=>n+p.itens.filter(i=>i.decidida).length,0),
  identificados:pedidos.filter(p=>p.pessoa).length,identificacao_pendente:pedidos.filter(p=>!p.pessoa).length,
  recusadas:divergencias.filter(d=>!d.aviso).length,ja_importadas:divergencias.filter(d=>d.codigo==='JA_IMPORTADA').length,
  divergencias:Object.fromEntries([...new Set(divergencias.map(d=>d.codigo))].map(c=>[c,divergencias.filter(d=>d.codigo===c).length]))};
}

// retrato = {pessoas:[{id,numero_usp}], emails:[{endereco,pessoa_id}], existentes:[ids já no banco]}.
export function planejarHistoricoExc(csv,{segredo,retrato,lote}){
 if(typeof segredo!=='string'||segredo.length<32)throw new Error('SEGREDO_DA_MIGRACAO_AUSENTE');
 const [cab,...corpo]=lerCsv(csv);if(!cab)throw new Error('CSV_VAZIO');
 const col=conferirCabecalhoExc(cab),quem=identificar(retrato),existentes=new Set(retrato.existentes??[]);
 const pedidos=[],divergencias=[],div=(linha,codigo,extra={})=>divergencias.push({linha,codigo,...extra});
 let ignoradas=0;
 // Agrupa pelo Pedido ID (L); sem ele, a linha é o pedido.
 const grupos=new Map();
 corpo.forEach((l,i)=>{const linha=i+2,v=k=>String(l[col[k]]??'').trim();
  if(!v('nome')&&!v('disciplina')){ignoradas++;return;}
  const pid=v('pedido').toLowerCase();
  if(pid&&!UUID.test(pid))div(linha,'PEDIDO_ID_INVALIDO',{aviso:true});
  const chave=pid&&UUID.test(pid)?pid:'linha:'+linha;
  if(!grupos.has(chave))grupos.set(chave,[]);grupos.get(chave).push({linha,v});});
 for(const [chave,linhas] of grupos){
  const {linha,v}=linhas[0];
  const p=basico(div,linha,v,quem);if(!p)continue;
  for(const o of linhas.slice(1))if(o.v('email').toLowerCase()!==p.email||o.v('nusp').replace(/\D/g,'')!==(p.nusp??''))div(o.linha,'LINHA_DO_PEDIDO_DIVERGENTE',{aviso:true});
  const itens=itensDe(div,linha,linhas.map(o=>({texto:o.v('disciplina'),turma:o.v('turma'),linha:o.linha})));if(!itens)continue;
  // Situação por disciplina (T de cada linha); o pedido conclui com todas.
  const decididas=new Map(linhas.map(o=>[disciplinaDoTexto(o.v('disciplina'))?.codigo,concluida(o.v('situacao'))]));
  for(const it of itens)it.decidida=decididas.get(it.codigo)===true;
  const estado=itens.every(i=>i.decidida)?'CONCLUIDO':'PENDENTE';
  const id=chave.startsWith('linha:')?idDerivado(segredo,'EXC',[v('carimbo'),p.email,p.nusp??'',v('disciplina'),linha]):chave;
  // A planilha da Exclusão não tem data de conclusão: a decisão migrada leva a
  // data do pedido, com a nota no evento (contada no resumo, não como divergência).
  const algumaDecidida=itens.some(i=>i.decidida),concluido=algumaDecidida?p.recebido:null,semData=algumaDecidida;
  const anoTxt=v('ingresso'),ano=/^\d{4}$/.test(anoTxt)&&+anoTxt>=1900&&+anoTxt<=2200?+anoTxt:null;
  if(anoTxt&&ano===null)div(linha,'INGRESSO_INVALIDO',{aviso:true});
  const habilitacoes=habilitacoesDoTexto(v('curso'));
  if(v('curso')&&!habilitacoes.length)div(linha,'HABILITACAO_NAO_RECONHECIDA',{aviso:true});
  const concluira=simNao(v('concluira'));
  if(v('concluira')&&concluira===null)div(linha,'CONCLUIRA_CURSO_INVALIDO',{aviso:true});
  if(existentes.has(id)){div(linha,'JA_IMPORTADA',{aviso:true});continue;}
  pedidos.push({...p,tipo:'EXC',id,estado,concluido,semData,aviso:null,itens,ano,habilitacoes,concluira,ciencia:sem(v('ciencia'))?1:0,
   textos:{OBSERVACOES:texto(div,linha,v('observacoes'),4000,'OBSERVACOES_CORTADAS')}});
 }
 return {pedidos,divergencias,resumo:resumir('EXC',{pedidos,divergencias,corpo:corpo.length,ignoradas,lote})};
}

export function planejarHistoricoTrp(csv,{segredo,retrato,lote}){
 if(typeof segredo!=='string'||segredo.length<32)throw new Error('SEGREDO_DA_MIGRACAO_AUSENTE');
 const [cab,...corpo]=lerCsv(csv);if(!cab)throw new Error('CSV_VAZIO');
 const col=mapearCabecalhoTrp(cab),quem=identificar(retrato),existentes=new Set(retrato.existentes??[]),usados=new Set();
 const pedidos=[],divergencias=[],div=(linha,codigo,extra={})=>divergencias.push({linha,codigo,...extra});
 let ignoradas=0;
 corpo.forEach((l,i)=>{const linha=i+2,v=k=>col[k]===undefined?'':String(l[col[k]]??'').trim();
  if(!v('nome')){ignoradas++;return;}
  const p=basico(div,linha,v,quem);if(!p)return;
  const itens=itensDe(div,linha,col.disciplinas.map(c=>c===undefined?null:{texto:String(l[c]??'').trim(),turma:null}).filter(Boolean));if(!itens)return;
  const estado=concluida(v('situacao'))?'CONCLUIDO':'PENDENTE';
  for(const it of itens)it.decidida=estado==='CONCLUIDO';
  const reg=v('registro').toLowerCase();let id;
  if(reg&&UUID.test(reg)&&!usados.has(reg))id=reg;
  else{if(reg)div(linha,UUID.test(reg)?'REGISTRO_ID_REPETIDO':'REGISTRO_ID_INVALIDO',{aviso:true});id=idDerivado(segredo,'TRP',[v('carimbo'),p.email,p.nusp??'',linha]);}
  if(usados.has(id))return div(linha,'LINHA_REPETIDA');
  usados.add(id);
  const {concluido,semData}=conclusao(div,linha,p,estado,v('conclusao'));
  const credTxt=v('creditos').replace(/\D/g,''),creditos=credTxt&&+credTxt>=1&&+credTxt<=99?+credTxt:null;
  if(v('creditos')&&creditos===null)div(linha,'CREDITOS_INVALIDOS',{aviso:true});
  const menos12=simNao(v('menos12')),concluira=simNao(v('concluira'));
  let aviso=null;const env=v('enviado');
  if(env){aviso=instante(env.replace(/^enviando.*$/i,''));if(!aviso)div(linha,/^enviando/i.test(env)?'AVISO_INTERROMPIDO':'AVISO_SEM_DATA',{aviso:true});}
  if(existentes.has(id)){div(linha,'JA_IMPORTADA',{aviso:true});return;}
  pedidos.push({...p,tipo:'TRP',id,estado,concluido,semData,aviso,itens,creditos,menos12,concluira,ciencia:sem(v('ciencia'))?1:0,
   textos:{JUSTIFICATIVA:texto(div,linha,v('justificativa'),4000,'JUSTIFICATIVA_CORTADA'),OBSERVACOES:texto(div,linha,v('observacoes'),4000,'OBSERVACOES_CORTADAS')}});
 });
 return {pedidos,divergencias,resumo:resumir('TRP',{pedidos,divergencias,corpo:corpo.length,ignoradas,lote})};
}

// Disciplina do catálogo para um código (o mesmo critério do envio, EXC-R04).
const disciplinaDoCodigo=c=>`coalesce((SELECT id FROM ec_disciplinas WHERE codigo=${c} AND situacao<>'SUBSTITUIDA'),
 (SELECT id FROM ec_disciplinas WHERE codigo=${c} ORDER BY atualizada_em DESC LIMIT 1),
 (SELECT min(disciplina_id) FROM ec_codigos_anteriores WHERE codigo=${c} HAVING count(DISTINCT disciplina_id)=1))`;

// SQL idempotente de um pedido: tudo guardado pela ausência do evento
// MIGRADA, gravado por último. Nenhuma tarefa ou mensagem da fila int.
export function sqlPedidoItens(p,{lote,agora}){
 const T=p.tipo,t=T.toLowerCase(),id=q(p.id),chave=q('mig-'+t+'-'+createHash('sha256').update(p.id).digest('hex').slice(0,24));
 const novo=`NOT EXISTS(SELECT 1 FROM sol_eventos WHERE solicitacao_id=${id} AND tipo_evento_codigo='MIGRADA')`;
 const versao=p.estado==='CONCLUIDO'?2:1,alterado=p.concluido&&p.estado==='CONCLUIDO'?p.concluido:p.recebido,decidido=T==='EXC'?'EXCLUIDA':'TRANCADA';
 const ev=(tipo,em,ant,novo_,v,vis,det=null)=>`INSERT INTO sol_eventos(solicitacao_id,tipo_codigo,tipo_evento_codigo,ocorrido_em,estado_anterior_codigo,estado_novo_codigo,versao_solicitacao,ator_pessoa_id,execucao_id,visivel_titular,detalhe) SELECT ${id},'${T}','${tipo}',${q(em)},${q(ant)},${q(novo_)},${v},NULL,NULL,${vis},${q(det)} WHERE ${novo}`;
 const subtipo=T==='EXC'
  ?`INSERT INTO exc_pedidos(solicitacao_id,tipo_codigo,ingresso_ano_informado,concluira_curso_no_semestre,declarou_ciencia,origem_planilha,ensaio) SELECT ${id},'EXC',${q(p.ano)},${q(p.concluira)},${p.ciencia},1,0 WHERE ${novo} AND NOT EXISTS(SELECT 1 FROM exc_pedidos WHERE solicitacao_id=${id})`
  :`INSERT INTO trp_pedidos(solicitacao_id,tipo_codigo,creditos_matriculados,ficara_abaixo_minimo_creditos,concluira_curso_no_semestre,declarou_ciencia,origem_planilha,ensaio) SELECT ${id},'TRP',${q(p.creditos)},${q(p.menos12)},${q(p.concluira)},${p.ciencia},1,0 WHERE ${novo} AND NOT EXISTS(SELECT 1 FROM trp_pedidos WHERE solicitacao_id=${id})`;
 const itens=p.itens.map((it,k)=>{const c=q(it.codigo),dec=it.decidida;
  return `INSERT INTO ${t}_itens(solicitacao_id,ordem,disciplina_id,codigo_no_envio,nome_no_envio,${T==='EXC'?'turma,':''}situacao,decidida_em,decidida_por_pessoa_id) SELECT ${id},${k+1},d.id,coalesce(d.codigo,${c}),coalesce(d.nome,${q(it.nome)},${c}),${T==='EXC'?q(it.turma)+',':''}${q(dec?decidido:'PENDENTE')},${q(dec?(p.concluido??p.recebido):null)},NULL FROM (SELECT 1) LEFT JOIN ec_disciplinas AS d ON d.id=${disciplinaDoCodigo(c)} WHERE ${novo} AND NOT EXISTS(SELECT 1 FROM ${t}_itens WHERE solicitacao_id=${id} AND ordem=${k+1})`;});
 const habs=T==='EXC'?p.habilitacoes.map(h=>`INSERT INTO exc_pedido_habilitacoes(solicitacao_id,habilitacao_id) SELECT ${id},h.id FROM ins_habilitacoes AS h JOIN ins_cursos AS c ON c.id=h.curso_id WHERE c.codigo_jupiter='47012' AND h.codigo_jupiter=${q(h)} AND ${novo} AND NOT EXISTS(SELECT 1 FROM exc_pedido_habilitacoes WHERE solicitacao_id=${id} AND habilitacao_id=h.id)`):[];
 const textos=Object.entries(p.textos).filter(([,v])=>v).map(([campo,v])=>`INSERT INTO sol_textos_restritos(solicitacao_id,campo,revisao,texto,registrado_em) SELECT ${id},'${campo}',1,${q(v)},${q(p.recebido)} WHERE ${novo} AND NOT EXISTS(SELECT 1 FROM sol_textos_restritos WHERE solicitacao_id=${id} AND campo='${campo}')`);
 const nota=p.semData?'Data de conclusão não registrada no legado; usada a data do pedido.':null;
 return [
  `INSERT INTO sol_solicitacoes(id,tipo_codigo,protocolo,chave_envio,envio_impressao,origem,identidade_id,email_envio,solicitante_pessoa_id,identificacao_estado,identificacao_motivo_codigo,pessoa_provavel_id,nome_informado,numero_usp_informado,periodo_letivo_id,janela_id,recebido_em,estado_codigo,estado_alterado_em,encerrado_em,versao) SELECT ${id},'${T}',NULL,${chave},NULL,'MIGRACAO',NULL,${q(p.email)},${q(p.pessoa)},${q(p.pessoa?'CONFIRMADA':'PENDENTE')},${q(p.motivo)},NULL,${q(p.nome)},${q(p.nusp)},NULL,NULL,${q(p.recebido)},${q(p.estado)},${q(alterado)},${q(p.estado==='CONCLUIDO'?p.concluido:null)},${versao} WHERE NOT EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=${id})`,
  subtipo,...habs,...itens,...textos,
  ev('RECEBIDA',p.recebido,null,'PENDENTE',1,1),
  ...(p.estado==='CONCLUIDO'?[ev('ESTADO_ALTERADO',p.concluido,'PENDENTE','CONCLUIDO',2,1,nota)]:[]),
  ...(p.aviso?[ev('AVISO_ENVIADO',p.aviso,null,null,versao,1)]:[]),
  ev('MIGRADA',agora,null,null,versao,0,`${FONTES[T]}, linha ${p.linha}, lote ${String(lote).slice(0,12)}`),
 ];
}
