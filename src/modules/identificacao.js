import {criarTelaB7,botao,campo,opcoes,check} from './b7-tela.js';
import {nuspCopiavel} from '../ui/copiar.js';
import {lerDocumentoDiplomas,baixarArquivo} from './b7-documentos.js';
import {urlDeEnvio} from './anexos.js';
import {esc} from '../ui/escape.js';
// A conferência fica no gerenciador do próprio serviço (decisão do
// responsável em 07/12/2026): cada página consulta só os pedidos do seu tipo
// e não aparece para quem não tem a permissão de edição em Pessoas.
export const TIPOS_IDENTIFICACAO={TRT:'trancamento total',HAB:'abertura de habilitação',EXC:'exclusão de disciplinas',TRP:'trancamento parcial',MIX:'matrícula dos intercambistas'};
export const identificacaoHost=tipo=>`<section data-identificacao-host data-tipo="${Object.hasOwn(TIPOS_IDENTIFICACAO,tipo)?tipo:''}" class="b7" aria-label="Pedidos aguardando identificação"></section>`;
const SEM_ACESSO=['ACESSO_NAO_LIBERADO','PERFIL_SEM_OPERACAO','FORA_DO_ESCOPO','MODULO_NAO_HABILITADO','OPERACAO_DESCONHECIDA'];
// Busca do cadastro e decisão de um pedido: a fila abaixo e a janela do
// pedido em Colação e Diplomas usam os mesmos formulários.
export const formulariosIdentificacao=(s,p)=>`${p.candidato?`<p class="notice notice-info">Cadastro com o número USP informado: ${esc(p.candidato.nome)}. A coincidência do número não confirma a identidade.</p>`:''}${p.divergencia_apontada?`<p class="notice notice-warning"><strong>Divergência apontada:</strong> ${esc(p.divergencia_apontada)}</p>`:''}<form data-identificacao="buscar" data-id="${esc(p.id)}">${campo('termo','Buscar pessoa pelo nome ou número USP',s.buscas?.[p.id]?.termo,'search','maxlength="100"')}<button class="btn btn-secondary" type="submit">Buscar cadastro</button></form><form data-identificacao="decidir" data-id="${esc(p.id)}"><label class="field"><span>Decisão *</span><select name="decisao">${opcoes([['','Selecione'],['VINCULADA','Vincular a cadastro existente'],['PESSOA_CRIADA','Criar cadastro de aluno e vincular'],['REJEITADA','Rejeitar identificação']],null)}</select></label><label class="field"><span>Cadastro existente</span><select name="pessoa_id">${opcoes([['','Selecione após conferir'],...(p.candidato?[[p.candidato.id,p.candidato.nome+' — '+p.candidato.numero_usp]]:[]),...(s.buscas?.[p.id]?.pessoas??[]).filter(x=>x.id!==p.candidato?.id).map(x=>[x.id,x.nome+' — '+(x.numero_usp??'Sem Nº USP')])],null)}</select></label>${check('trocar_email','Confirmo que a conta '+p.email_envio+' pertence à pessoa selecionada e deve virar seu e-mail principal.',false)}<details><summary>Dados para criar um cadastro novo</summary><div class="field-grid">${campo('nome','Nome confirmado',p.nome_informado,'text','maxlength="500"')}${campo('numero_usp','Número USP confirmado',p.numero_usp_informado,'text','pattern="[0-9]{1,15}" maxlength="15"')}${campo('ingresso_ano','Ano de ingresso confirmado',p.ingresso_ano_informado,'number','min="1950" max="2200"')}<label class="field"><span>Semestre de ingresso</span><select name="ingresso_semestre">${opcoes([['','Não confirmado'],['1','1º'],['2','2º']],null)}</select></label></div><p>Não crie outra pessoa se o cadastro já existe. O semestre não confirmado será preservado como desconhecido.</p></details><label class="field"><span>Motivo da decisão *</span><textarea name="motivo" required minlength="3" maxlength="300" rows="3"></textarea></label><button type="submit" class="btn btn-primary">Registrar decisão</button></form>`;
const VOLTAR=`<div class="b7-actions">${botao('← Voltar à fila','fechar')}</div>`;
export function renderIdentificacao(s){if(s.semAcesso&&s.pedido)return VOLTAR+'<p class="notice notice-warning">Este pedido não está com você. Ele pode ter passado para outra pessoa.</p>';if(s.semAcesso||(s.tipo&&!s.fila?.total&&!s.ok))return '';const fila=s.fila??{pendentes:[],total:0},lock=s.busy||s.intencao,titulo=s.pedido?'Conferir a identificação':s.tipo?'Pedidos de '+esc(TIPOS_IDENTIFICACAO[s.tipo])+' aguardando identificação':'Pedidos aguardando identificação';
 // No gerenciador, o quadro começa recolhido: a fila de atendimento vem primeiro.
 if(s.tipo&&!s.aberto)return `<section class="panel" id="identificacao-pedidos"><h2>${titulo}</h2><p role="status">${fila.total} ${fila.total===1?'pedido aguarda':'pedidos aguardam'} a conferência da identificação. Enquanto isso, ${fila.total===1?'ele não pode ser atendido':'eles não podem ser atendidos'}.</p><div class="b7-actions">${botao('Conferir identificações','alternar','aria-expanded="false" aria-controls="identificacao-pedidos"')}</div></section>`;
 return `${s.pedido?VOLTAR:''}<section class="panel" id="identificacao-pedidos"><h2>${titulo}</h2>${s.tipo?`<div class="b7-actions">${botao('Recolher conferência','alternar','aria-expanded="true" aria-controls="identificacao-pedidos"')}</div>`:''}<p>A declaração do aluno não altera o cadastro. Confira os documentos, selecione a pessoa correta ou crie o cadastro explicitamente.</p>${s.pedido?'':`<p role="status">${fila.total} pedido(s) · página ${s.pagina+1}</p>`}<fieldset class="b7-fields" ${lock?'disabled':''}><legend>Conferência da identificação</legend>${fila.pendentes.map(p=>`<article class="b7-analise"><h3>${esc(p.protocolo??p.id)} — ${esc(p.tipo)}</h3><dl><dt>Nome declarado</dt><dd>${esc(p.nome_informado)}</dd><dt>Número USP declarado</dt><dd>${nuspCopiavel(p.numero_usp_informado)}</dd><dt>Ingresso declarado</dt><dd>${esc(p.ingresso_ano_informado??'Não informado')}</dd><dt>Conta que enviou</dt><dd>${esc(p.email_envio)}</dd></dl><ul>${(p.anexos??[]).map(a=>`<li>${esc(a.nome)} — ${esc(a.estado)} ${a.estado==='NO_DRIVE'?botao('Abrir anexo','anexo',`data-id="${esc(a.id)}" data-pedido="${esc(p.id)}"`):''}</li>`).join('')}</ul>${formulariosIdentificacao(s,p)}</article>`).join('')}${!fila.pendentes.length&&!s.carregando?`<p>${s.pedido?'Este pedido não aguarda mais a conferência da identificação.':'Nenhum pedido aguarda identificação.'}</p>`:''}${s.pedido?'':`<div class="b7-actions">${botao('Anterior','anterior',s.pagina?'':'disabled')}${botao('Próxima','proxima',(s.pagina+1)*50<fila.total?'':'disabled')}${botao('Atualizar fila','atualizar')}</div>`}</fieldset></section>`;}
// As mesmas operações atendem a fila de Pessoas e a conferência de um
// pedido dentro de Diplomas. A autorização continua pertencendo a Pessoas.
export async function carregarFilaIdentificacao(c,id){
 c.s.fila=await c.consultar('SOL.IDENTIFICACAO.FILA_CONSULTAR',{pagina:c.s.pagina??0,...(id?{id}:{}),...(c.s.tipo?{tipo:c.s.tipo}:{})});
}
export async function acaoIdentificacao(c,b,{id}={}){
 if(b.dataset.b7==='alternar'){c.s.aberto=!c.s.aberto;c.pintar();c.host?.querySelector('[data-b7=alternar]')?.focus();return;}
 if(b.dataset.b7==='anterior'||b.dataset.b7==='proxima')c.s.pagina+=b.dataset.b7==='proxima'?1:-1;
 if(['atualizar','anterior','proxima'].includes(b.dataset.b7)){await carregarFilaIdentificacao(c,id);c.pintar();return;}
 if(b.dataset.b7==='anexo'){const {bytes,documento}=await lerDocumentoDiplomas({api:c.api,id:b.dataset.pedido,documento_id:b.dataset.id,envioUrl:c.s.envioUrl,operacao:'SOL.IDENTIFICACAO.ANEXO_ABRIR'});if(c.atual())baixarArquivo(bytes,documento.nome_arquivo,{PDF:'application/pdf',JPEG:'image/jpeg',PNG:'image/png'}[documento.formato]);}
}
export async function enviarIdentificacao(c,form,{id:pedidoId,apos}={}){
 if(!form.reportValidity())return;const f=new FormData(form),id=form.dataset.id;
 if(form.dataset.identificacao==='buscar'){const termo=String(f.get('termo')),r=await c.consultar('PES.PESSOAS.LISTAR',{termo,pagina:0});c.s.buscas[id]={termo,pessoas:r.pessoas};c.pintar();return;}
 const p=c.s.fila.pendentes.find(x=>x.id===id),decisao=String(f.get('decisao'));
 if(!p||!['VINCULADA','PESSOA_CRIADA','REJEITADA'].includes(decisao))throw new Error('Selecione a decisão de identificação.');
 const d={id:crypto.randomUUID(),solicitacao_id:p.id,versao:p.versao,decisao,motivo:String(f.get('motivo'))};
 if(decisao==='VINCULADA'){if(!f.get('pessoa_id'))throw new Error('Selecione o cadastro correto.');d.pessoa_id=String(f.get('pessoa_id'));d.trocar_email=f.has('trocar_email');}
 if(decisao==='PESSOA_CRIADA'){d.pessoa_id=crypto.randomUUID();d.cadastro={nome:String(f.get('nome')),numero_usp:String(f.get('numero_usp')),ingresso_ano:Number(f.get('ingresso_ano')),ingresso_semestre:f.get('ingresso_semestre')?Number(f.get('ingresso_semestre')):null};}
 await c.gravar('SOL.IDENTIFICACAO.DECIDIR',d,async(r,ctx)=>{await carregarFilaIdentificacao(ctx,pedidoId);ctx.s.ok=ctx.s.pedido?'Decisão registrada. Volte à sua fila para continuar.':ctx.s.tipo?'Decisão registrada. Com a identificação confirmada, o pedido pode ser atendido na fila acima.':'Decisão registrada. Pedidos confirmados são encaminhados ao gerenciador de Diplomas.';globalThis.dispatchEvent?.(new Event('gradip-identificacao-decidida'));if(apos)await apos(r,ctx);});
}
// Aberta pela fila da pessoa (data-pedido), mostra só aquele pedido e o botão
// de voltar, que avisa quem abriu (aoFechar).
export function criarControleIdentificacao(options={}){let fechar=()=>{};const tela=criarTelaB7({...options,exibirLogin:false,inicial:()=>({pagina:0,buscas:{}}),render:renderIdentificacao,
 async carregar(c){c.s.tipo=c.host?.dataset.tipo||'';c.s.pedido=c.host?.dataset.pedido||'';c.s.semAcesso=false;
  try{await carregarFilaIdentificacao(c,c.s.pedido);}catch(e){if(SEM_ACESSO.includes(e.codigo)){c.s.semAcesso=true;return;}throw e;}
  c.s.envioUrl=await urlDeEnvio({config:options.config});},
 input(c,t){if(t.closest('[data-identificacao=decidir]'))c.marcar();},
 acao:(c,b)=>b.dataset.b7==='fechar'?fechar():acaoIdentificacao(c,b,{id:c.s.pedido}),submit:(c,form)=>enviarIdentificacao(c,form,{id:c.s.pedido}),
 });
 return {...tela,aoFechar(fn){fechar=fn;}};}
