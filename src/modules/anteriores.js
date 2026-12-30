// Controle de "Pedidos anteriores" (Chamados, etapa 1B). Usa o comportamento
// comum das telas de cargo (criarTelaAte): releitura depois de cada gravação,
// repetição segura do envio e aviso de recusa sem perder as escolhas.
import {trtConfig} from './trancamento-total.js';
import {criarTelaAte,diaDe} from '../ui/ate.js';
import {renderAnteriores,ABAS,nomeDaColacao} from '../ui/anteriores.js';
import {chaveDaLinha,nomeDoServico} from '../ui/filas.js';
import {plural} from '../ui/encaminhar.js';
import {mensagemDeMovimento,LIMITE_DO_LOTE} from './encaminhar.js';

const FILTRO={servico:'',situacao:'ANDAMENTO',atribuicao:'TODOS',origem:'',de:'',ate:'',etapa:'',termo:'',pagina:0};
export const MENSAGENS={PREVIA_SUPERADA:'Algum pedido mudou depois da prévia. Nada foi gravado. A prévia foi refeita: confira e confirme de novo.',VERSAO_SUPERADA:'Algum pedido mudou depois da prévia. Nada foi gravado. A prévia foi refeita: confira e confirme de novo.',PEDIDO_COM_RESPONSAVEL:'Outra pessoa da chefia já deu um responsável a um destes pedidos. Nada foi gravado. A prévia foi refeita.',CONSULTA_JA_LIBERADA:'Essa pessoa já pode consultar um destes pedidos. Nada foi gravado. A prévia foi refeita.',CONSULTA_ENCERRADA:'Esta consulta já tinha terminado. A lista foi atualizada.',DATA_FORA_DO_PRAZO:'Escolha uma data de hoje em diante, em até um ano.'};
for(const c of ['PESSOA_SEM_ACESSO','PEDIDO_NAO_ENCONTRADO','PEDIDO_SEM_RESPONSAVEL','SETORES_DIFERENTES','EXIGE_CHEFIA','LOTE_GRANDE_DEMAIS','FILAS_DESLIGADAS','VER_COMO_SO_LEITURA'])MENSAGENS[c]=mensagemDeMovimento({codigo:c});
const resultado=async(api,op,d)=>(await api.operacao(op,d)).resultado;
const limpo=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==''&&v!==undefined));
// O filtro da tela na forma que o servidor aceita, sem a atribuição (que só
// vale para listar: a prévia sempre deixa de fora quem já tem responsável).
export function filtroDaTela(s){
 const f=s.filtro,termo=f.termo.trim();
 return s.aba==='diplomas'?limpo({aba:'DIPLOMAS',colacao:s.colacao,situacao:f.situacao,etapa:f.etapa,termo}):limpo({aba:'PEDIDOS',servico:f.servico,situacao:'CONCLUIDOS',origem:f.origem,de:f.de,ate:f.ate,termo});
}
const comLista=s=>s.aba==='concluidos'?Boolean(s.filtro.servico):s.aba==='diplomas'&&Boolean(s.colacao);
const itemDe=({origem,id,servico,versao})=>({origem,id,servico,versao});

export function criarTelaAnteriores({agora=()=>Date.now()}={}){
 let espera=null,vez=0;
 const relerLista=ctx=>{ctx.s.sel.clear();void ctx.carregar();};
 // A prévia vem do servidor a cada mudança de pessoa, finalidade ou data.
 async function prever(ctx){
  const j=ctx.s.janela,c=j?.campos;if(j?.tipo!=='atribuir')return;const minha=++vez;j.previa=null;
  if(!c.pessoa_id||(c.finalidade==='CONSULTAR'&&!c.consulta_ate)){j.carregando=false;ctx.paint();return;}
  j.carregando=true;ctx.paint();
  try{const p=await resultado(ctx.api,'ATE.ANTERIORES.PREVER',{...(j.itens?{itens:j.itens.map(({origem,id,servico})=>({origem,id,servico}))}:{filtro:j.filtro}),pessoa_id:c.pessoa_id,finalidade:c.finalidade,...(c.finalidade==='CONSULTAR'?{consulta_ate:c.consulta_ate}:{}),...(j.dip&&c.com_colacao?{com_colacao:true}:{})});if(minha!==vez||ctx.s.janela!==j)return;j.previa=p;ctx.s.erro='';}
  catch(e){if(minha!==vez||ctx.s.janela!==j)return;ctx.s.erro=MENSAGENS[e.codigo]??mensagemDeMovimento(e);}
  j.carregando=false;ctx.paint();
 }
 async function abrirAtribuir(ctx,b,j){
  ctx.abrir({tipo:'atribuir',campos:{finalidade:'CUIDAR',pessoa_id:'',consulta_ate:diaDe(new Date(agora()+ctx.s.dados.resumo.dias_de_consulta*86400000).toISOString()),com_colacao:false},...j},b);const minha=ctx.s.janela;
  try{const r=await resultado(ctx.api,'ATE.DESTINO.LISTAR',{servicos:[j.servico]});if(ctx.s.janela!==minha)return;minha.pessoas=r.pessoas;}catch(e){if(ctx.s.janela!==minha)return;ctx.s.erro=mensagemDeMovimento(e);}
  ctx.paint();ctx.focar('#ate-form select');
 }
 return {
  id:'anteriores',
  inicial:()=>({aba:'abertos',dados:null,carregando:true,erro:'',ok:'',erroCarga:'',janela:null,filtro:{...FILTRO},colacao:null,sel:new Map(),hoje:diaDe(new Date(agora()).toISOString())}),
  abas:()=>ABAS,render:s=>renderAnteriores(s,agora()),
  async carregar(api,s){
   const resumo=await resultado(api,'ATE.ANTERIORES.CONSULTAR',{aba:'RESUMO'});
   if(s.aba==='concluidos'&&!s.filtro.servico)s.filtro.servico=resumo.servicos.find(x=>x.codigo!=='DIP')?.codigo??'';
   if(!comLista(s))return {resumo,lista:null};
   let lista=await resultado(api,'ATE.ANTERIORES.CONSULTAR',{...filtroDaTela(s),atribuicao:s.filtro.atribuicao,pagina:s.filtro.pagina});
   if(!lista.pedidos.length&&lista.total&&s.filtro.pagina){s.filtro.pagina=0;lista=await resultado(api,'ATE.ANTERIORES.CONSULTAR',{...filtroDaTela(s),atribuicao:s.filtro.atribuicao,pagina:0});}
   return {resumo,lista};
  },
  // O que foi escolhido e saiu da lista não continua escolhido às escondidas.
  aoCarregar(s){if(!s.dados.lista)return;const agoraNa=new Map(s.dados.lista.pedidos.map(l=>[chaveDaLinha(l),l]));for(const [k,l] of s.sel)if(agoraNa.has(k))s.sel.set(k,agoraNa.get(k));else if(l.pagina===undefined)s.sel.delete(k);},
  descartar(s){s.sel.clear();s.colacao=null;s.filtro={...FILTRO};},
  aoTrocarAba:ctx=>ctx.carregar(),
  aoMudar(el,ctx){
   const s=ctx.s,nome=el.dataset.ateCampo;
   if(nome==='marcar'||nome==='marcar-todos'){
    for(const l of nome==='marcar'?s.dados.lista.pedidos.filter(x=>chaveDaLinha(x)===el.dataset.chave):s.dados.lista.pedidos){if(!el.checked)s.sel.delete(chaveDaLinha(l));else if(s.sel.size<LIMITE_DO_LOTE)s.sel.set(chaveDaLinha(l),l);}
    ctx.paint();return;
   }
   s.filtro[nome]=el.value;s.filtro.pagina=0;clearTimeout(espera);
   if(el.type==='search'||el.type==='date')espera=setTimeout(()=>relerLista(ctx),350);else relerLista(ctx);
  },
  aoMudarJanela(el,ctx){if(ctx.s.janela?.tipo!=='atribuir')return;clearTimeout(espera);if(el.type==='date')espera=setTimeout(()=>void prever(ctx),350);else void prever(ctx);},
  acoes:{
   'atribuir-abertos'(b,ctx){const servico=b.dataset.servico,x=ctx.s.dados.resumo.formularios.find(f=>f.servico===servico);void abrirAtribuir(ctx,b,{titulo:`${nomeDoServico(servico)}: pedidos abertos`,servico,soCuidar:true,recebe:x?.recebe?.id,filtro:{aba:'PEDIDOS',servico,situacao:'ABERTOS'}});},
   'atribuir-filtro'(b,ctx){const s=ctx.s,dip=s.aba==='diplomas';void abrirAtribuir(ctx,b,{titulo:dip?`Colação ${nomeDaColacao(s.colacao)}`:nomeDoServico(s.filtro.servico),servico:dip?'DIP':s.filtro.servico,dip,filtro:filtroDaTela(s)});},
   'atribuir-selecao'(b,ctx){const itens=[...ctx.s.sel.values()];if(itens.length)void abrirAtribuir(ctx,b,{titulo:plural(itens.length,'pedido selecionado','pedidos selecionados'),servico:itens[0].servico,dip:ctx.s.aba==='diplomas',itens});},
   'retirar-selecao'(b,ctx){ctx.abrir({tipo:'retirar',o_que:'RESPONSAVEL',itens:[...ctx.s.sel.values()].map(itemDe)},b);},
   'encerrar-consulta'(b,ctx){const l=ctx.s.dados.lista.pedidos.find(x=>chaveDaLinha(x)===b.dataset.chave),k=l?.consultas.find(x=>x.id===b.dataset.id);if(k)ctx.abrir({tipo:'retirar',o_que:'CONSULTA',pessoa:k.pessoa,nome:l.nome??'pessoa sem nome',itens:[{...itemDe(l),consulta:k.id}]},b);},
   desmarcar(_b,ctx){ctx.s.sel.clear();ctx.paint();},
   pagina(b,ctx){ctx.s.filtro.pagina=Math.max(0,Number(b.dataset.pagina));void ctx.carregar().then(()=>ctx.focar('#ant-titulo'));},
   'abrir-colacao'(b,ctx){ctx.s.colacao=b.dataset.id;ctx.s.filtro={...FILTRO};ctx.s.sel.clear();void ctx.carregar();},
   'sair-colacao'(_b,ctx){ctx.s.colacao=null;ctx.s.sel.clear();void ctx.carregar();},
  },
  enviar(_form,ctx){
   const s=ctx.s,j=s.janela;
   if(j.tipo==='retirar'){void ctx.salvar('ATE.ANTERIORES.RETIRAR',{o_que:j.o_que,itens:j.itens},{ok:j.o_que==='CONSULTA'?'Consulta encerrada.':`${plural(j.itens.length,'pedido ficou','pedidos ficaram')} sem responsável.`,mensagens:MENSAGENS,aoConcluir:()=>s.sel.clear()});return;}
   const p=j.previa,c=j.campos;if(!p?.quantidade||j.carregando)return;
   let recusa='';const resto=p.total-Math.min(p.total,p.parte),dados={itens:p.itens,pessoa_id:c.pessoa_id,finalidade:c.finalidade,...(c.finalidade==='CONSULTAR'?{consulta_ate:c.consulta_ate}:{}),...(j.filtro?{filtro:j.filtro}:{}),...(j.dip&&c.com_colacao?{com_colacao:true}:{})};
   void ctx.salvar(j.dip?'ATE.DIPLOMAS.ATRIBUIR':'ATE.ANTERIORES.ATRIBUIR',dados,{ok:`${c.finalidade==='CONSULTAR'?`${p.pessoa.nome} já pode consultar ${plural(p.quantidade,'pedido','pedidos')}.`:`${plural(p.quantidade,'pedido agora tem','pedidos agora têm')} ${p.pessoa.nome} como responsável.`}${resto>0?` Faltam ${resto}: repita para continuar.`:''}`,mensagens:MENSAGENS,aoConcluir:()=>s.sel.clear(),aoRecusar:({texto})=>{recusa=texto;return texto;}}).then(async feito=>{
    // Recusa certa: refaz a prévia e mantém a explicação. Resposta incerta não
    // passa por aqui: confirmar de novo repete a mesma gravação.
    if(feito||!recusa||ctx.s.janela!==j)return;await prever(ctx);if(ctx.s.janela===j){ctx.s.erro=recusa;ctx.paint();ctx.focar('[data-ate-erro]');}});
  },
 };
}
export function criarControleAnteriores({config=trtConfig,cliente}={}){
 return criarTelaAte({config,cliente,tela:criarTelaAnteriores(),aoGravar:()=>globalThis.dispatchEvent?.(new Event('gradip-atendimento-alterado'))});
}
