import {criarTelaB7,mensagemB7} from './b7-tela.js';
import {carregarFilaIdentificacao,acaoIdentificacao,enviarIdentificacao} from './identificacao.js';
import {renderDiplomas} from '../ui/diplomas.js';
import {renderAbasColacao,renderResultadosColacao,totalDaEtapa} from '../ui/diplomas-colacao.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {prepararAnexo,transferirComBilhete,urlDeEnvio} from './anexos.js';
import {lerDocumentoDiplomas,extrairPdfNoNavegador,baixarArquivo,csvDiplomas} from './b7-documentos.js';
import {esc} from '../ui/escape.js';
import {ETAPAS_DIPLOMAS,HABILITACOES_COLACAO} from '../../shared/colacao.mjs';
export const diplomasHost=()=>'<section data-diplomas-host class="b7" aria-label="Colação e Diplomas"></section>';
const filtro=s=>({...(s.filtros.periodo?{periodo:s.filtros.periodo}:{}),...(s.filtros.etapa?{etapa:s.filtros.etapa}:{}),...(s.filtros.antecipada?{antecipada:true}:{}),busca:s.filtros.busca,pagina:s.filtros.pagina});
// A lista de formandos é da colação inteira, e não só da aba aberta.
const filtroRelatorio=s=>s.filtros.periodo?{periodo:s.filtros.periodo}:{};
const ROTA='#/servidor/diplomas';
const trabalho=f=>Object.fromEntries(['rg_numero','telefone_celular','email_alternativo','procurador_nome','procurador_documento'].map(k=>[k,String(f.get(k)??'')]).concat(['por_procuracao','colacao_antecipada','permanecera_matriculado'].map(k=>[k,f.has(k)])));
const base=c=>({id:c.s.ficha.processo.id,versao:c.s.ficha.processo.versao});
const filtroCol=(s,{entrada=false}={})=>({...(s.filtros.periodo?{periodo:s.filtros.periodo}:{}),busca:s.filtros.busca,pagina:entrada?s.paginaEntrada??0:s.paginaCol??0,...(entrada?{sem_processo:true}:s.estadoCol?{estado:s.estadoCol}:{})});
const consultarListas=c=>Promise.all([c.consultar('DIP.PROCESSOS.LISTAR',filtro(c.s)),c.consultar('COL.PEDIDOS.LISTAR',filtroCol(c.s,{entrada:true}))]);
async function atualizarListas(c){[c.s.lista,c.s.entradaCol]=await consultarListas(c);}
const marcarRota=s=>globalThis.history?.replaceState(null,'',ROTA+(s.pedidosCol?'?aba=pedidos'+(s.estadoCol?'&estado='+s.estadoCol:''):s.filtros.periodo?'?colacao='+s.filtros.periodo:''));
const fecharJanela=s=>{s.ficha=null;s.pedidoCol=null;s.versaoCol=null;s.numeroVersaoCol=null;s.novo=false;s.novaColacao=false;};
async function abrirFicha(c,id){const ficha=await c.consultar('DIP.PROCESSO.ABRIR',{id});fecharJanela(c.s);c.s.ficha=ficha;c.marcar(false);}
async function lista(c){await atualizarListas(c);fecharJanela(c.s);c.s.config=null;c.s.pedidosCol=null;c.s.selecionados=[];}
async function pedidosCol(c){c.s.pedidosCol=await c.consultar('COL.PEDIDOS.LISTAR',filtroCol(c.s));c.s.config=null;}
// O pedido abre sobre a tela em que foi clicado; a identificação pendente já
// vem junto, sem outro clique.
async function abrirPedido(c,id){
 const pedido=await c.consultar('COL.PEDIDO.ABRIR',{id});fecharJanela(c.s);c.s.pedidoCol=pedido;c.s.fila=null;
 if(pedido.identificacao==='PENDENTE'&&pedido.pode_identificar){c.s.pagina=0;await carregarFilaIdentificacao(c,id);}
 c.marcar(false);
}
async function atualizarBase(c){await atualizarListas(c);if(c.s.pedidosCol)await pedidosCol(c);}
async function aposPedido(_r,c){const id=c.s.pedidoCol.id;await atualizarBase(c);await abrirPedido(c,id);}
async function config(c,periodo){c.s.config=await c.consultar('DIP.CONFIGURACAO.CONSULTAR',periodo?{periodo}:{});fecharJanela(c.s);c.s.pedidosCol=null;}
const semFiltro=s=>{s.filtros={...s.filtros,busca:'',pagina:0,antecipada:false};s.paginaEntrada=0;s.selecionados=[];s.lote=null;};
// Abre a colação na primeira etapa que tem gente; vazia, fica na primeira.
async function abrirColacao(c,periodo){
 semFiltro(c.s);c.s.filtros.periodo=periodo;c.s.filtros.etapa='DADOS_PESSOAIS';await lista(c);
 const etapa=ETAPAS_DIPLOMAS.map(([e])=>e).find(e=>totalDaEtapa(c.s,e)>0);
 if(etapa&&etapa!=='DADOS_PESSOAIS'){c.s.filtros.etapa=etapa;await lista(c);}
}
// Redesenha só as abas e a lista: a busca continua com o cursor no lugar.
function pintarResultados(c){
 const s=c.s,host=c.host,alvo=host?.querySelector('[data-dip-resultados]'),abas=host?.querySelector('[data-dip-abas]');if(!alvo||!abas||!s.filtros.periodo)return c.pintar();
 const foco=captureFocus(host);alvo.innerHTML=renderResultadosColacao(s);abas.innerHTML=renderAbasColacao(s);host.querySelector('[data-dip-total]').textContent=totalDaEtapa(s,s.filtros.etapa);restoreFocus(host,foco);
}
let esperaBusca;
function buscarAoDigitar(c,termo){
 clearTimeout(esperaBusca);const s=c.s,pedido=s.pedidoBusca=(s.pedidoBusca??0)+1;s.filtros.busca=termo;s.filtros.pagina=0;s.paginaEntrada=0;s.selecionados=[];
 const vale=()=>c.s===s&&s.pedidoBusca===pedido&&c.atual()&&!s.busy&&!s.ficha&&!s.pedidoCol&&!s.config&&!s.pedidosCol;
 esperaBusca=setTimeout(async()=>{if(!vale())return;try{const [l,e]=await consultarListas(c);if(!vale())return;s.lista=l;s.entradaCol=e;pintarResultados(c);}catch(e){if(vale()){s.erro=mensagemB7(e);c.pintar();}}},300);
}
function inicial(){const q=new URLSearchParams(globalThis.location?.hash.split('?')[1]??'');return {filtros:{periodo:'',etapa:'',busca:'',pagina:0,antecipada:false},abrirColacao:/^\d{4}[12]$/.test(q.get('colacao')??'')?q.get('colacao'):'',selecionados:[],paginaCol:0,paginaEntrada:0,estadoCol:q.get('estado')??'',abrirPedidos:q.get('aba')==='pedidos',abrirPedidoId:q.get('pedido'),abrirProcessoId:q.get('processo'),pagina:0,buscas:{}};}
const aposFicha=async(_r,c)=>abrirFicha(c,c.s.ficha.processo.id);
const validarMotivo=f=>{const m=String(f.get('motivo')??'').trim();if(m.length<3)throw new Error('Informe o motivo (ao menos três caracteres).');return m;};
export function criarControleDiplomas(options={}){
 return criarTelaB7({...options,inicial,render:renderDiplomas,
  async carregar(c){if(c.s.abrirColacao)await abrirColacao(c,c.s.abrirColacao);else await lista(c);c.s.envioUrl=await urlDeEnvio({config:options.config});if(c.s.abrirPedidos||c.s.abrirPedidoId)await pedidosCol(c);if(c.s.abrirPedidoId)await abrirPedido(c,c.s.abrirPedidoId);if(c.s.abrirProcessoId)await abrirFicha(c,c.s.abrirProcessoId);},
  input(c,t,tipo){if(t.closest('[data-identificacao=buscar]'))return;if(t.dataset.selecao){const a=c.s.selecionados.filter(x=>x!==t.dataset.selecao);if(t.checked)a.push(t.dataset.selecao);c.s.selecionados=a;pintarResultados(c);return;}
   if('selecaoTodos' in t.dataset){c.s.selecionados=t.checked?c.s.lista.processos.map(p=>p.id):[];pintarResultados(c);return;}
   if(t.name==='busca'&&t.closest('[data-dip-form=filtros]')){if(tipo==='input'&&c.s.filtros.periodo)buscarAoDigitar(c,t.value);return;}
   if(t.name==='operacao'){c.s.operacaoLote=t.value;return;}if(t.closest('form')&&!['filtros','filtros-col','versao-col','lote','analisar'].includes(t.closest('form').dataset.dipForm))c.marcar();},
  async acao(c,b){const a=b.dataset.b7;
   if(b.closest('[data-dip-identificacao]')){await acaoIdentificacao(c,b,{id:c.s.pedidoCol.id});return;}
   if(a==='fechar'){const volta=c.s.ficha?.processo.id??c.s.pedidoCol?.id??null;await atualizarBase(c);fecharJanela(c.s);c.s.focoVolta=volta;marcarRota(c.s);c.marcar(false);c.pintar();return;}
   if(a==='colacao'){await abrirColacao(c,b.dataset.periodo);marcarRota(c.s);c.pintar();return;}
   if(a==='colacoes'){semFiltro(c.s);c.s.filtros.periodo='';c.s.filtros.etapa='';await lista(c);marcarRota(c.s);c.pintar();return;}
   if(a==='etapa'){c.s.filtros.etapa=b.dataset.etapa;c.s.filtros.pagina=0;await lista(c);c.pintar();return;}
   if(a==='antecipada'){c.s.filtros.antecipada=!c.s.filtros.antecipada;c.s.filtros.pagina=0;await lista(c);c.pintar();return;}
   if(a==='entrada-anterior'||a==='entrada-proxima'){c.s.paginaEntrada+=(a==='entrada-proxima'?1:-1);await atualizarListas(c);c.pintar();return;}
   if(a==='pedidos-col'||a==='col-anterior'||a==='col-proxima'){if(a==='pedidos-col'){c.s.paginaCol=0;c.s.estadoCol='';}else c.s.paginaCol+=(a==='col-proxima'?1:-1);await pedidosCol(c);marcarRota(c.s);c.pintar();}
   if(a==='pedido-col'){await abrirPedido(c,b.dataset.id);c.pintar();}
   if(a==='atualizar-pedido'){await aposPedido(null,c);c.pintar();}
   if(a==='encaminhar')await c.gravar('DIP.ENCAMINHAMENTO.EXECUTAR',{id:c.s.pedidoCol.id},aposPedido);
   if(a==='col-documento'){const {bytes,documento}=await lerDocumentoDiplomas({api:c.api,id:c.s.pedidoCol.id,documento_id:b.dataset.id,envioUrl:c.s.envioUrl,operacao:'COL.DOCUMENTO.ABRIR'});if(c.atual())baixarArquivo(bytes,documento.nome_arquivo,{PDF:'application/pdf',JPEG:'image/jpeg',PNG:'image/png'}[documento.formato]);}
   if(a==='lista'){await lista(c);marcarRota(c.s);c.marcar(false);c.pintar();}
   if(a==='ficha'){await abrirFicha(c,b.dataset.id);c.pintar();}
   if(a==='config'){await config(c);c.pintar();}
   if(a==='anterior'||a==='proxima'){c.s.filtros.pagina+=a==='proxima'?1:-1;await lista(c);c.pintar();}
   if(a==='novo'){c.s.novo=true;c.pintar();}
   if(a==='nova-colacao'){c.s.novaColacao=true;c.pintar();}
   if(a==='salvar-dados'){const f=new FormData(b.closest('form'));await c.gravar('DIP.PROCESSO.SALVAR',{...base(c),dados:trabalho(f)},aposFicha);}
   if(a==='desvincular'){const motivo=globalThis.prompt('Motivo da desvinculação (o arquivo será preservado no histórico):');if(!motivo)return;if(motivo.trim().length<3)throw new Error('Informe um motivo com ao menos três caracteres.');await c.gravar('DIP.DOCUMENTO.DESVINCULAR',{...base(c),documento_id:b.dataset.id,motivo},aposFicha);}
   if(a==='documento'){const p=c.s.ficha.processo,stamp=p.id;c.s.busy=true;c.pintar();try{const {bytes,documento}=await lerDocumentoDiplomas({api:c.api,id:p.id,documento_id:b.dataset.id,envioUrl:c.s.envioUrl});if(!c.atual()||c.s.ficha?.processo.id!==stamp)return;baixarArquivo(bytes,documento.nome_arquivo,{PDF:'application/pdf',JPEG:'image/jpeg',PNG:'image/png'}[documento.formato]);}finally{c.s.busy=false;c.pintar();}}
   if(a==='csv'||a==='imprimir'){
    const janela=a==='imprimir'?globalThis.open('','_blank'):null;if(a==='imprimir'&&!janela)throw new Error('Permita a janela de impressão neste navegador.');
    try{const r=await c.consultar('DIP.RELATORIO.GERAR',filtroRelatorio(c.s));if(a==='csv')baixarArquivo(csvDiplomas(r.processos),'formandos.csv','text/csv;charset=utf-8');else{janela.document.write('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Lista de formandos</title><style>body{font:12pt sans-serif}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:6px}</style><h1>Lista de formandos</h1><p>'+esc(new Date(r.emitido_em).toLocaleString('pt-BR'))+'</p><table><thead><tr><th>Nome</th><th>Número USP</th><th>Colação</th><th>Habilitações</th></tr></thead><tbody>'+r.processos.map(p=>'<tr><td>'+esc(p.nome)+'</td><td>'+esc(p.numero_usp)+'</td><td>'+esc(p.periodo)+'</td><td>'+esc(p.habilitacoes.map(h=>h.nome).join(', '))+'</td></tr>').join('')+'</tbody></table></html>');janela.document.close();janela.print();}}catch(e){janela?.close();throw e;}
   }
   if(a==='repetir-lote'){await executarLote(c);}
  },
  async submit(c,form){if(form.dataset.identificacao){await enviarIdentificacao(c,form,{id:c.s.pedidoCol.id,apos:aposPedido});return;}if(!form.reportValidity())return;const f=new FormData(form),a=form.dataset.dipForm;
   if(a==='versao-col'){c.s.numeroVersaoCol=Number(f.get('versao'));c.s.versaoCol=await c.consultar('COL.VERSAO.ABRIR',{id:c.s.pedidoCol.id,versao:c.s.numeroVersaoCol});c.pintar();return;}
   if(a==='vincular-pedido'){const candidato=c.s.pedidoCol.processos_candidatos.find(x=>x.id===f.get('processo'));if(!candidato)throw new Error('Selecione o processo da mesma pessoa.');await c.gravar('DIP.PEDIDO.VINCULAR',{id:candidato.id,versao:candidato.versao,solicitacao_id:c.s.pedidoCol.id,versao_pedido:c.s.pedidoCol.versao,motivo:validarMotivo(f)},async(_r,ctx)=>abrirFicha(ctx,candidato.id));return;}
   if(a==='filtros-col'){c.s.filtros.periodo=String(f.get('periodo'));c.s.filtros.busca=String(f.get('busca'));c.s.paginaCol=0;c.s.paginaEntrada=0;c.s.estadoCol=String(f.get('estado'));await pedidosCol(c);marcarRota(c.s);c.pintar();return;}
   if(a==='filtros'){c.s.paginaEntrada=0;clearTimeout(esperaBusca);c.s.filtros={...c.s.filtros,busca:String(f.get('busca')),pagina:0};await lista(c);c.pintar();return;}
   if(a==='nova-colacao'){
    const periodo=String(f.get('ano'))+String(f.get('semestre')),atual=(await c.consultar('DIP.CONFIGURACAO.CONSULTAR',{periodo})).configuracao;
    await c.gravar('DIP.CONFIGURACAO.SALVAR',{versao:atual.versao,periodo,cerimonia_versao:0,nova:true,modelo_certificado:atual.modelo_certificado,modelo_oficio:atual.modelo_oficio,data_colacao:String(f.get('data_colacao'))||null,hora_colacao:String(f.get('hora_colacao'))||null,local_colacao:String(f.get('local_colacao')).trim()||null,instrucoes:null},async(_r,ctx)=>{await abrirColacao(ctx,periodo);marcarRota(ctx.s);ctx.s.ok='Colação criada.';});return;
   }
   if(a==='novo'){const habs=HABILITACOES_COLACAO.filter(([cod])=>f.has('hab-'+cod)).map(([codigo])=>({codigo,ano:Number(f.get('ano-'+codigo))}));await c.gravar('DIP.PROCESSO.ADICIONAR',{id:crypto.randomUUID(),numero_usp:String(f.get('numero_usp')),periodo:String(f.get('periodo')),habilitacoes:habs},async(r,ctx)=>{await atualizarListas(ctx);await abrirFicha(ctx,r.resultado.id);});return;}
   if(a==='periodo-cerimonia'){await config(c,String(f.get('periodo')));c.marcar(false);c.pintar();return;}
   if(a==='config'){const d={versao:c.s.config.configuracao.versao,periodo:c.s.config.configuracao.periodo,cerimonia_versao:c.s.config.configuracao.cerimonia_versao};for(const k of ['modelo_certificado','modelo_oficio','data_colacao','hora_colacao','local_colacao','instrucoes'])d[k]=String(f.get(k)??'').trim()||null;await c.gravar('DIP.CONFIGURACAO.SALVAR',d,async(_r,ctx)=>config(ctx,d.periodo));return;}
   if(a==='signatario'){await c.gravar('DIP.SIGNATARIO.SALVAR',{id:crypto.randomUUID(),nome:String(f.get('nome')),genero:String(f.get('genero')),anterior_id:c.s.config.signatario?.id??null},async(_r,ctx)=>config(ctx));return;}
   if(a==='lote'){if(!c.s.selecionados.length)throw new Error('Selecione ao menos um aluno desta página.');c.s.lote=c.s.lista.processos.filter(p=>c.s.selecionados.includes(p.id)).map(p=>({id:p.id,nome:p.nome,operacao:String(f.get('operacao')),resultado:'Aguardando',exec:crypto.randomUUID()}));await executarLote(c);return;}
   const p=c.s.ficha.processo;
   if(a==='etapa'){const d={...base(c),etapa:p.etapa,acao:'AVANCAR',observacao:String(f.get('observacao')??'')};if(p.etapa==='DADOS_PESSOAIS'){d.dados=trabalho(f);d.documentos_conferidos=f.getAll('conferido');}await c.gravar('DIP.ETAPA.SALVAR',d,aposFicha);}
   if(a==='retorno'){const observacao=String(f.get('observacao')??'').trim();if(observacao.length<3)throw new Error('Informe o motivo do retorno.');await c.gravar('DIP.ETAPA.SALVAR',{...base(c),etapa:String(f.get('etapa')),acao:'RETORNAR',observacao},aposFicha);}
   if(a==='habilitacao'){const k=form.dataset.campo,d={...base(c),habilitacao_id:form.dataset.hab,campo:k,valor:k==='cumpre_requisitos'?String(f.get('valor')):f.get('valor')==='true',motivo:validarMotivo(f)};if(k==='diploma_emitido')d.data_expedicao=String(f.get('data_expedicao'))||null;await c.gravar('DIP.HABILITACAO.SALVAR',d,aposFicha);}
   if(a==='nota')await c.gravar('DIP.NOTA.ACRESCENTAR',{id:p.id,texto:String(f.get('texto'))},aposFicha);
   if(a==='cancelar'){if(!globalThis.confirm('Cancelar este processo? O histórico e os documentos serão preservados.'))return;await c.gravar('DIP.PROCESSO.CANCELAR',{...base(c),motivo:validarMotivo(f),avisar:f.has('avisar')},aposFicha);}
   if(a==='gerar')await c.gravar('DIP.DOCUMENTO.GERAR',{...base(c),documento_id:crypto.randomUUID(),tipo:String(f.get('tipo')),regenerar:f.has('regenerar'),...(f.has('regenerar')?{motivo:validarMotivo(f)}:{})},aposFicha);
   if(a==='avisar')await c.gravar('DIP.ALUNO.AVISAR',{...base(c),finalidade:p.etapa==='DIPLOMA'?'DIPLOMA':'COLACAO',reenviar:f.has('reenviar')},aposFicha);
   if(a==='analisar'){
    const documento_id=String(f.get('documento')),habilitacoes=f.getAll('habilitacao'),d=p.documentos.find(d=>d.id===documento_id);if(!d||!habilitacoes.length)throw new Error('Selecione o histórico e ao menos uma habilitação.');
    c.s.busy=true;c.pintar();let extracao;try{const {bytes}=await lerDocumentoDiplomas({api:c.api,id:p.id,documento_id,envioUrl:c.s.envioUrl});extracao=await extrairPdfNoNavegador(bytes,d.nome_arquivo);}finally{c.s.busy=false;}
    if(!c.atual())return;await c.gravar('DIP.HISTORICO.ANALISAR',{...base(c),documento_id,documento_versao:d.versao,extracao,habilitacoes},aposFicha);
   }
   if(a==='confirmar-analises'){const analises=f.getAll('analise').map(Number);if(!analises.length)throw new Error('Selecione as análises que você conferiu.');await c.gravar('DIP.HISTORICO.CONFIRMAR',{...base(c),analises,observacao:String(f.get('observacao')??'')},aposFicha);}
   if(a==='retomar-arquivo'){
    const d=p.documentos.find(x=>x.id===form.dataset.id),preparado=await prepararAnexo(f.get('arquivo'),d.tipo_codigo,{novoId:()=>d.id});if(preparado.anexo.sha256!==d.sha256||preparado.anexo.tamanho_bytes!==d.tamanho_bytes||preparado.anexo.formato!==d.formato)throw new Error('Escolha o mesmo arquivo registrado. Para outro conteúdo, use Anexar ou substituir documento.');
    await c.gravar('DIP.DOCUMENTO.RETOMAR',{...base(c),documento_id:d.id},async(r,ctx)=>{await transferirComBilhete({preparado,bilhete:r.devolvido?.bilhete,envioUrl:ctx.s.envioUrl});await aposFicha(r,ctx);ctx.s.ok='Anexo recebido.';});
   }
   if(a==='upload'){
    const arquivo=f.get('arquivo');if(!arquivo?.size)throw new Error('Escolha um arquivo.');const preparado=await prepararAnexo(arquivo,String(f.get('tipo')));
    await c.gravar('DIP.DOCUMENTO.ENVIAR',{...base(c),anexo:preparado.anexo,substitui_documento_id:String(f.get('substitui'))||null},async(r,ctx)=>{try{await transferirComBilhete({preparado,bilhete:r.devolvido?.bilhete,envioUrl:ctx.s.envioUrl});ctx.s.ok='Documento recebido.';}catch(e){ctx.s.ok='O documento foi registrado, mas o envio não foi confirmado. Use Retomar envio com o mesmo arquivo para concluir a transferência.';ctx.s.erro=mensagemB7(e);}await aposFicha(r,ctx);});
   }
  },
 });
}
// As execuções são conservadas item a item; resposta incerta interrompe o
// lote e a retomada confirma a mesma execução antes de seguir aos demais.
// Primeiro abre todos: se algum passou para outra pessoa, nada é gravado e a
// lista diz qual (DPL-R08, H-16).
export async function executarLote(c){
 c.s.busy=true;c.pintar();const falhar=(item,e)=>{item.resultado=mensagemB7(e);item.incerto=e.codigo==='TRANSPORTE';if(!item.incerto)item.concluido=true;};
 try{
  for(const item of c.s.lote){if(item.concluido||item.dados)continue;try{
   const f=await c.consultar('DIP.PROCESSO.ABRIR',{id:item.id});item.op=['COLACAO','DIPLOMA'].includes(item.operacao)?'DIP.ALUNO.AVISAR':'DIP.DOCUMENTO.GERAR';item.incerto=false;
   item.dados={id:item.id,versao:f.processo.versao,...(item.op==='DIP.ALUNO.AVISAR'?{finalidade:item.operacao,reenviar:false}:{documento_id:crypto.randomUUID(),tipo:item.operacao,regenerar:false})};
  }catch(e){falhar(item,e);if(item.incerto)return;item.fora=e.codigo==='PEDIDO_NAO_ENCONTRADO';}}
  if(c.s.lote.some(x=>x.fora)){for(const item of c.s.lote)Object.assign(item,{concluido:true,resultado:item.fora?'Não está mais com você. Tire da seleção e tente de novo.':'Nada foi gravado.'});return;}
  for(const item of c.s.lote){if(item.concluido)continue;try{await c.api.operacao(item.op,item.dados,item.exec);item.resultado='Solicitação registrada na fila';item.concluido=true;item.incerto=false;}catch(e){falhar(item,e);if(item.incerto)break;}c.pintar();}
 }finally{c.s.busy=false;c.pintar();}
}
