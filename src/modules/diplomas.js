import {criarTelaB7,mensagemB7} from './b7-tela.js';
import {renderDiplomas} from '../ui/diplomas.js';
import {prepararAnexo,transferirComBilhete,urlDeEnvio} from './anexos.js';
import {lerDocumentoDiplomas,extrairPdfNoNavegador,baixarArquivo,csvDiplomas} from './b7-documentos.js';
import {esc} from '../ui/escape.js';
import {HABILITACOES_COLACAO} from '../../shared/colacao.mjs';
export const diplomasHost=()=>'<section data-diplomas-host class="b7" aria-label="Colação e Diplomas"></section>';
const filtro=s=>({...(s.filtros.periodo?{periodo:s.filtros.periodo}:{}),...(s.filtros.etapa?{etapa:s.filtros.etapa}:{}),busca:s.filtros.busca,pagina:s.filtros.pagina});
const trabalho=f=>Object.fromEntries(['rg_numero','telefone_celular','email_alternativo','procurador_nome','procurador_documento'].map(k=>[k,String(f.get(k)??'')]).concat(['por_procuracao','colacao_antecipada','permanecera_matriculado'].map(k=>[k,f.has(k)])));
const base=c=>({id:c.s.ficha.processo.id,versao:c.s.ficha.processo.versao});
async function abrirFicha(c,id){c.s.ficha=await c.consultar('DIP.PROCESSO.ABRIR',{id});c.s.config=null;c.marcar(false);}
async function lista(c){c.s.lista=await c.consultar('DIP.PROCESSOS.LISTAR',filtro(c.s));c.s.ficha=null;c.s.config=null;c.s.pedidosCol=null;c.s.pedidoCol=null;c.s.versaoCol=null;c.s.selecionados=[];}
async function config(c,periodo){[c.s.config,c.s.colConfig]=await Promise.all([c.consultar('DIP.CONFIGURACAO.CONSULTAR',periodo?{periodo}:{}),c.consultar('COL.CONFIGURACAO.CONSULTAR')]);c.s.ficha=null;}
const aposFicha=async(_r,c)=>abrirFicha(c,c.s.ficha.processo.id);
const validarMotivo=f=>{const m=String(f.get('motivo')??'').trim();if(m.length<3)throw new Error('Informe o motivo (ao menos três caracteres).');return m;};
export function criarControleDiplomas(options={}){
 return criarTelaB7({...options,inicial:()=>({filtros:{periodo:'',etapa:'',busca:'',pagina:0},selecionados:[]}),render:renderDiplomas,
  async carregar(c){await lista(c);c.s.envioUrl=await urlDeEnvio({config:options.config});},
  input(c,t){if(t.dataset.selecao){const a=c.s.selecionados.filter(x=>x!==t.dataset.selecao);if(t.checked)a.push(t.dataset.selecao);c.s.selecionados=a;return;}if(t.closest('form')&&!['filtros','lote','analisar'].includes(t.closest('form').dataset.dipForm))c.marcar();},
  async acao(c,b){const a=b.dataset.b7;
   if(a==='pedidos-col'||a==='col-anterior'||a==='col-proxima'){if(a==='col-anterior'||a==='col-proxima')c.s.paginaCol=(c.s.paginaCol??0)+(a==='col-proxima'?1:-1);c.s.pedidosCol=await c.consultar('COL.PEDIDOS.LISTAR',{pagina:c.s.paginaCol??0});c.s.ficha=null;c.s.config=null;c.s.pedidoCol=null;c.pintar();}
   if(a==='pedido-col'){c.s.pedidoCol=await c.consultar('COL.PEDIDO.ABRIR',{id:b.dataset.id});c.s.versaoCol=null;c.s.numeroVersaoCol=null;c.pintar();}
   if(a==='encaminhar')await c.gravar('DIP.ENCAMINHAMENTO.EXECUTAR',{id:c.s.pedidoCol.id},async(_r,ctx)=>{ctx.s.pedidoCol=await ctx.consultar('COL.PEDIDO.ABRIR',{id:ctx.s.pedidoCol.id});});
   if(a==='col-documento'){const {bytes,documento}=await lerDocumentoDiplomas({api:c.api,id:c.s.pedidoCol.id,documento_id:b.dataset.id,envioUrl:c.s.envioUrl,operacao:'COL.DOCUMENTO.ABRIR'});if(c.atual())baixarArquivo(bytes,documento.nome_arquivo,{PDF:'application/pdf',JPEG:'image/jpeg',PNG:'image/png'}[documento.formato]);}
   if(a==='lista'){await lista(c);c.marcar(false);c.pintar();}
   if(a==='ficha'){await abrirFicha(c,b.dataset.id);c.pintar();}
   if(a==='config'){await config(c);c.pintar();}
   if(a==='anterior'||a==='proxima'){c.s.filtros.pagina+=a==='proxima'?1:-1;await lista(c);c.pintar();}
   if(a==='novo'){c.s.novo=!c.s.novo;c.pintar();}
   if(a==='salvar-dados'){const f=new FormData(b.closest('form'));await c.gravar('DIP.PROCESSO.SALVAR',{...base(c),dados:trabalho(f)},aposFicha);}
   if(a==='desvincular'){const motivo=globalThis.prompt('Motivo da desvinculação (o arquivo será preservado no histórico):');if(!motivo)return;if(motivo.trim().length<3)throw new Error('Informe um motivo com ao menos três caracteres.');await c.gravar('DIP.DOCUMENTO.DESVINCULAR',{...base(c),documento_id:b.dataset.id,motivo},aposFicha);}
   if(a==='documento'){const p=c.s.ficha.processo,stamp=p.id;c.s.busy=true;c.pintar();try{const {bytes,documento}=await lerDocumentoDiplomas({api:c.api,id:p.id,documento_id:b.dataset.id,envioUrl:c.s.envioUrl});if(!c.atual()||c.s.ficha?.processo.id!==stamp)return;baixarArquivo(bytes,documento.nome_arquivo,{PDF:'application/pdf',JPEG:'image/jpeg',PNG:'image/png'}[documento.formato]);}finally{c.s.busy=false;c.pintar();}}
   if(a==='csv'||a==='imprimir'){
    const janela=a==='imprimir'?globalThis.open('','_blank'):null;if(a==='imprimir'&&!janela)throw new Error('Permita a janela de impressão neste navegador.');
    try{const r=await c.consultar('DIP.RELATORIO.GERAR',filtro(c.s));if(a==='csv')baixarArquivo(csvDiplomas(r.processos),'formandos.csv','text/csv;charset=utf-8');else{janela.document.write('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Lista de formandos</title><style>body{font:12pt sans-serif}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:6px}</style><h1>Lista de formandos</h1><p>'+esc(new Date(r.emitido_em).toLocaleString('pt-BR'))+'</p><table><thead><tr><th>Nome</th><th>Número USP</th><th>Colação</th><th>Habilitações</th></tr></thead><tbody>'+r.processos.map(p=>'<tr><td>'+esc(p.nome)+'</td><td>'+esc(p.numero_usp)+'</td><td>'+esc(p.periodo)+'</td><td>'+esc(p.habilitacoes.map(h=>h.nome).join(', '))+'</td></tr>').join('')+'</tbody></table></html>');janela.document.close();janela.print();}}catch(e){janela?.close();throw e;}
   }
   if(a==='repetir-lote'){await executarLote(c);}
  },
  async submit(c,form){if(!form.reportValidity())return;const f=new FormData(form),a=form.dataset.dipForm;
   if(a==='versao-col'){c.s.numeroVersaoCol=Number(f.get('versao'));c.s.versaoCol=await c.consultar('COL.VERSAO.ABRIR',{id:c.s.pedidoCol.id,versao:c.s.numeroVersaoCol});c.pintar();return;}
   if(a==='vincular-pedido'){const candidato=c.s.pedidoCol.processos_candidatos.find(x=>x.id===f.get('processo'));if(!candidato)throw new Error('Selecione o processo da mesma pessoa.');await c.gravar('DIP.PEDIDO.VINCULAR',{id:candidato.id,versao:candidato.versao,solicitacao_id:c.s.pedidoCol.id,versao_pedido:c.s.pedidoCol.versao,motivo:validarMotivo(f)},async(_r,ctx)=>{ctx.s.pedidosCol=null;await abrirFicha(ctx,candidato.id);});return;}
   if(a==='filtros'){c.s.filtros={periodo:String(f.get('periodo')),etapa:String(f.get('etapa')),busca:String(f.get('busca')),pagina:0};await lista(c);c.pintar();return;}
   if(a==='novo'){const habs=HABILITACOES_COLACAO.filter(([cod])=>f.has('hab-'+cod)).map(([codigo])=>({codigo,ano:Number(f.get('ano-'+codigo))}));await c.gravar('DIP.PROCESSO.ADICIONAR',{id:crypto.randomUUID(),numero_usp:String(f.get('numero_usp')),periodo:String(f.get('periodo')),habilitacoes:habs},async(r,ctx)=>{ctx.s.novo=false;await abrirFicha(ctx,r.resultado.id);});return;}
   if(a==='periodo-cerimonia'){await config(c,String(f.get('periodo')));c.marcar(false);c.pintar();return;}
   if(a==='referencia'){await c.gravar('COL.CONFIGURACAO.SALVAR',{periodo:String(f.get('periodo')),versao:c.s.colConfig.versao},async(_r,ctx)=>config(ctx));return;}
   if(a==='config'){const d={versao:c.s.config.configuracao.versao,periodo:c.s.config.configuracao.periodo,cerimonia_versao:c.s.config.configuracao.cerimonia_versao};for(const k of ['modelo_certificado','modelo_oficio','data_colacao','hora_colacao','local_colacao','instrucoes'])d[k]=String(f.get(k)??'').trim()||null;await c.gravar('DIP.CONFIGURACAO.SALVAR',d,async(_r,ctx)=>config(ctx,d.periodo));return;}
   if(a==='signatario'){await c.gravar('DIP.SIGNATARIO.SALVAR',{id:crypto.randomUUID(),nome:String(f.get('nome')),genero:String(f.get('genero')),anterior_id:c.s.config.signatario?.id??null},async(_r,ctx)=>config(ctx));return;}
   if(a==='lote'){if(!c.s.selecionados.length)throw new Error('Selecione ao menos um aluno desta página.');c.s.lote=c.s.lista.processos.filter(p=>c.s.selecionados.includes(p.id)).map(p=>({id:p.id,nome:p.nome,operacao:String(f.get('operacao')),resultado:'Aguardando',exec:crypto.randomUUID()}));await executarLote(c);return;}
   const p=c.s.ficha.processo;
   if(a==='etapa'){const d={...base(c),etapa:p.etapa,acao:'AVANCAR',observacao:String(f.get('observacao')??'')};if(p.etapa==='DADOS_PESSOAIS'){d.dados=trabalho(f);d.documentos_conferidos=f.getAll('conferido');}await c.gravar('DIP.ETAPA.SALVAR',d,aposFicha);}
   if(a==='retorno'){const observacao=String(f.get('observacao')??'').trim();if(observacao.length<3)throw new Error('Informe o motivo do retorno.');await c.gravar('DIP.ETAPA.SALVAR',{...base(c),etapa:String(f.get('etapa')),acao:'RETORNAR',observacao},aposFicha);}
   if(a==='habilitacao'){const k=form.dataset.campo,d={...base(c),habilitacao_id:form.dataset.hab,campo:k,valor:k==='cumpre_requisitos'?String(f.get('valor')):f.get('valor')==='true',motivo:validarMotivo(f)};if(k==='diploma_emitido')d.data_expedicao=String(f.get('data_expedicao'))||null;await c.gravar('DIP.HABILITACAO.SALVAR',d,aposFicha);}
   if(a==='nota')await c.gravar('DIP.NOTA.ACRESCENTAR',{id:p.id,texto:String(f.get('texto'))},aposFicha);
   if(a==='cancelar'){if(!globalThis.confirm('Cancelar este processo? O histórico e os documentos serão preservados.'))return;await c.gravar('DIP.PROCESSO.CANCELAR',{...base(c),motivo:validarMotivo(f)},aposFicha);}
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
async function executarLote(c){c.s.busy=true;c.pintar();try{for(const item of c.s.lote){if(item.concluido)continue;try{
 if(!item.dados){const f=await c.consultar('DIP.PROCESSO.ABRIR',{id:item.id});item.op=['COLACAO','DIPLOMA'].includes(item.operacao)?'DIP.ALUNO.AVISAR':'DIP.DOCUMENTO.GERAR';item.dados={id:item.id,versao:f.processo.versao,...(item.op==='DIP.ALUNO.AVISAR'?{finalidade:item.operacao,reenviar:false}:{documento_id:crypto.randomUUID(),tipo:item.operacao,regenerar:false})};}
 await c.api.operacao(item.op,item.dados,item.exec);item.resultado='Solicitação registrada na fila';item.concluido=true;item.incerto=false;
 }catch(e){item.resultado=mensagemB7(e);item.incerto=e.codigo==='TRANSPORTE';if(item.incerto)break;item.concluido=true;}c.pintar();}}finally{c.s.busy=false;c.pintar();}}
