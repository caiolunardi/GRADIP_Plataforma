// Colação como no Apps Script (pedido de 23/12/2026): primeiro a escolha da
// colação, depois as quatro etapas em abas com a lista de alunos. O pedido do
// formulário e a ficha abrem na janela arrastável dos demais gerenciadores.
import {podeAtenderPedido} from '../modules/filas-estado.js';
import {faixaAtendimento} from './encaminhar.js';
import {esc} from './escape.js';
import {nuspCopiavel} from './copiar.js';
import {seloPsi} from './selo-psi.js';
import {renderFichaModal,renderDadosFicha} from './ficha-modal.js';
import {botao,campo,check,opcoes} from '../modules/b7-tela.js';
import {formulariosIdentificacao} from '../modules/identificacao.js';
import {ETAPAS_DIPLOMAS,HABILITACOES_COLACAO} from '../../shared/colacao.mjs';
import {data,dia,select,area,submit,colacaoTexto,habilitacoesTexto,nomeHabilitacao,seloDocumento,seloPedidoCol,seloDoProcesso,seloPsiDoProcesso,encaminhamentoTexto,MOTIVO_ENCAMINHAMENTO,recolhido,bloco} from './diplomas-partes.js';

const ROTULOS={DADOS_PESSOAIS:['Dados Pessoais','Alunos pendentes de conferência','Confira os dados pessoais e os documentos antes de liberar.'],
 HISTORICO_ESCOLAR:['Histórico Escolar','Histórico escolar e contagem de créditos','Confira se o aluno cumpre os requisitos de cada habilitação pedida.'],
 COLACAO_ENCERRAMENTO:['Colação de Grau','Encerramento de programa e colação de grau','Marque a colação realizada e emita o certificado de conclusão.'],
 DIPLOMA:['Emissão de Diploma','Emissão de diploma','Marque o diploma emitido, gere o ofício e avise o aluno por e-mail.']};
const LOTES={COLACAO_ENCERRAMENTO:[['CERTIFICADO_CONCLUSAO','Gerar certificados'],['COLACAO','Convocar para a colação']],DIPLOMA:[['OFICIO_COLACAO','Gerar ofícios'],['DIPLOMA','Avisar sobre o diploma']]};
export const temLote=etapa=>Object.hasOwn(LOTES,etapa);
const plural=(n,um,varios)=>`${n} ${n===1?um:varios}`;
const busca=(valor,dica)=>`<label class="field trt-queue-search"><span class="visually-hidden">Buscar</span><input name="busca" type="search" value="${esc(valor??'')}" maxlength="100" placeholder="${esc(dica)}" autocomplete="off"></label>`;
const cartaoPedido=(p,{colacao=false}={})=>`<li class="dip-cartao"><button type="button" class="ger-cartao" data-b7="pedido-col" data-id="${esc(p.id)}"><span class="visually-hidden">Conferir pedido de </span><span class="ger-cartao-texto"><strong class="ger-cartao-nome">${esc(p.dados.nome_informado)}${p.ensaio?' (ensaio)':''}</strong><span class="ger-cartao-linha">Nº USP ${esc(p.dados.numero_usp_informado||'não informado')} · ${esc(p.protocolo)}${colacao?` · colação ${esc(colacaoTexto(p.periodo))}`:` · enviado em ${esc(data(p.recebido_em))}`}</span></span>${seloPedidoCol(p)}</button></li>`;
const paginas=(pagina,total,antes,depois,rotulo='')=>total>50?`<div class="b7-actions">${botao('Anteriores'+rotulo,antes,pagina?'':'disabled')}${botao('Próximos'+rotulo,depois,(pagina+1)*50<total?'':'disabled')}</div>`:'';

function cartaoAluno(p,s,{etapa=''}={}){
 const nomeEtapa=etapa?'':` · etapa ${esc(ROTULOS[p.etapa]?.[0]??p.etapa)} · colação ${esc(colacaoTexto(p.periodo))}`;
 return `<li class="dip-cartao">${s.lista.editar&&temLote(etapa)?`<input type="checkbox" data-selecao="${esc(p.id)}" aria-label="Selecionar ${esc(p.nome)}" ${s.selecionados.includes(p.id)?'checked':''}>`:''}<button type="button" class="ger-cartao" data-b7="ficha" data-id="${esc(p.id)}"><span class="visually-hidden">Abrir ficha de </span><span class="ger-cartao-texto"><strong class="ger-cartao-nome">${esc(p.nome)}${p.ensaio?' (ensaio)':''}</strong><span class="ger-cartao-linha">Nº USP ${esc(p.numero_usp??'não informado')} · ${esc(habilitacoesTexto(p.habilitacoes))}${nomeEtapa}</span></span>${seloPsi(seloPsiDoProcesso(p))}${p.antecipada?'<span class="ficha-selo dip-antecipada">Antecipada</span>':''}${seloDoProcesso(p)}</button></li>`;
}

// --- 1. Escolha da colação -------------------------------------------------
function resumoColacao(c){
 const partes=[c.pedidos?plural(c.pedidos,'pedido novo','pedidos novos'):'',c.andamento?plural(c.andamento,'aluno em andamento','alunos em andamento'):'',c.expedidos?plural(c.expedidos,'diploma emitido','diplomas emitidos'):'',c.data_colacao?'cerimônia em '+dia(c.data_colacao):''].filter(Boolean);
 return partes.join(' · ')||'Nenhum aluno ainda';
}
export function renderEscolhaColacao(s){
 const l=s.lista??{processos:[],colacoes:[],total:0},buscando=Boolean(s.filtros.busca);
 const cartoes=(l.colacoes??[]).map(c=>`<li><button type="button" class="ger-cartao dip-colacao${c.referencia?' dip-colacao-atual':''}" data-b7="colacao" data-periodo="${esc(c.periodo)}"><span class="ger-cartao-texto"><strong class="ger-cartao-nome">${esc(colacaoTexto(c.periodo))}</strong><span class="ger-cartao-linha">${esc(resumoColacao(c))}</span></span>${c.referencia?'<span class="ficha-selo ficha-selo-concluido">Colação atual</span>':''}</button></li>`).join('');
 const achados=!buscando?'':`<p role="status" class="trt-section-hint">${plural(l.total,'aluno encontrado','alunos encontrados')} em todas as colações</p>${l.processos.length?`<ul class="ger-cartoes dip-cartoes" aria-label="Alunos encontrados">${l.processos.map(p=>cartaoAluno(p,s)).join('')}</ul>`:''}${paginas(s.filtros.pagina,l.total,'anterior','proxima')}`;
 return `<section class="dip-escolha"><header><h2>Selecione a colação de grau</h2><p>Escolha qual colação você quer trabalhar</p></header>${cartoes?`<ul class="ger-cartoes dip-colacoes" aria-label="Colações">${cartoes}</ul>`:'<p class="dip-vazio">Nenhuma colação ainda. Adicione a primeira abaixo.</p>'}${l.editar?`<div class="dip-nova">${botao('+ Adicionar nova colação','nova-colacao','data-so-chefia')}</div>`:''}<form data-dip-form="filtros" class="dip-busca">${busca(s.filtros.busca,'Procurar um aluno em todas as colações')}<button class="btn btn-secondary" type="submit">Procurar</button></form><div data-dip-resultados>${achados}</div><div class="dip-atalhos">${botao('Todos os pedidos recebidos','pedidos-col')}${botao('Configurações','config','data-so-chefia')}</div></section>`;
}
export function renderNovaColacao(s){
 const ano=new Date().getFullYear(),lock=s.busy||s.intencao;
 const corpo=`<form data-dip-form="nova-colacao" id="dip-nova-colacao"><fieldset class="b7-fields" ${lock?'disabled':''}><legend class="visually-hidden">Nova colação</legend><div class="field-grid">${campo('ano','Ano *',ano,'number',`required min="${ano-10}" max="${ano+10}"`)}${select('semestre','Semestre *',[['1','1º semestre'],['2','2º semestre']],new Date().getMonth()<6?'1':'2')}${campo('data_colacao','Data da cerimônia','','date')}${campo('hora_colacao','Horário','','time')}</div>${campo('local_colacao','Local da cerimônia','','text','maxlength="500"')}<p class="trt-section-hint">A cerimônia pode ficar para depois, em Configurações. O prazo dos alunos continua em Formulários e períodos.</p></fieldset></form>`;
 return renderFichaModal({id:'dip-nova',titulo:'Adicionar nova colação',corpo,rodape:`<div class="trt-actions">${botao('Cancelar','fechar')}<button class="btn btn-primary" type="submit" form="dip-nova-colacao" ${lock?'disabled':''}>Criar colação</button></div>`,busy:lock,janela:false,fechar:'data-b7="fechar"',rotuloFechar:'Fechar'});
}

// --- 2. Etapas e alunos da colação -----------------------------------------
export const totalDaEtapa=(s,etapa)=>(s.lista?.etapas?.[etapa]??0)+(etapa==='DADOS_PESSOAIS'&&!s.filtros.antecipada?s.entradaCol?.total??0:0);
export const renderAbasColacao=s=>ETAPAS_DIPLOMAS.map(([e],i)=>`<button type="button" class="dip-aba" data-b7="etapa" data-etapa="${e}" aria-pressed="${s.filtros.etapa===e}"><span>${i+1}. ${ROTULOS[e][0]}</span><span class="dip-aba-n">${totalDaEtapa(s,e)}<span class="visually-hidden"> aluno(s)</span></span></button>`).join('');
export function renderResultadosColacao(s){
 const l=s.lista,f=s.filtros,etapa=f.etapa,entrada=etapa==='DADOS_PESSOAIS'&&!f.antecipada?s.entradaCol:null,lote=l.editar&&temLote(etapa)&&l.processos.length;
 const todos=lote&&l.processos.every(p=>s.selecionados.includes(p.id));
 const barra=`<div class="dip-barra"><button type="button" class="dip-chip" data-b7="antecipada" aria-pressed="${Boolean(f.antecipada)}">Só colação antecipada (${l.antecipadas??0})</button>${lote?`<label class="dip-todos"><input type="checkbox" data-selecao-todos ${todos?'checked':''}> Selecionar todos${l.total>50?' desta página':''}</label>`:''}</div>`;
 const pedidos=entrada?.total?`<section class="dip-entrada" data-dip-entrada aria-labelledby="dip-entrada-titulo"><h3 id="dip-entrada-titulo">Chegaram pelo formulário e esperam a equipe <small>${plural(entrada.total,'pedido','pedidos')}</small></h3><ul class="ger-cartoes dip-cartoes">${entrada.pedidos.map(p=>cartaoPedido(p)).join('')}</ul>${paginas(s.paginaEntrada??0,entrada.total,'entrada-anterior','entrada-proxima',' pedidos')}</section>`:'';
 const titulo=pedidos&&l.processos.length?'<h3 class="dip-entrada-titulo">Em conferência</h3>':'';
 const alunos=l.processos.length?`${titulo}<ul class="ger-cartoes dip-cartoes" aria-label="Alunos desta etapa">${l.processos.map(p=>cartaoAluno(p,s,{etapa})).join('')}</ul>`:pedidos?'':`<p class="dip-vazio">${f.busca||f.antecipada?'Nenhum aluno desta etapa com este filtro.':'Nenhum aluno nesta etapa.'}</p>`;
 const acoes=lote&&s.selecionados.length?`<form data-dip-form="lote" class="dip-lote"><strong role="status">${plural(s.selecionados.length,'aluno selecionado','alunos selecionados')}</strong><label class="field"><span class="visually-hidden">Com os selecionados</span><select name="operacao">${opcoes(LOTES[etapa],s.operacaoLote)}</select></label>${submit('Executar')}</form>`:'';
 return `${barra}${pedidos}${alunos}${paginas(f.pagina,l.total,'anterior','proxima')}${acoes}`;
}
export function renderColacao(s){
 const l=s.lista,f=s.filtros,[,titulo,sub]=ROTULOS[f.etapa],n=totalDaEtapa(s,f.etapa);
 const lote=s.lote?.length?`<section class="panel dip-resultado-lote"><h3>Resultado por aluno</h3><ul>${s.lote.map(x=>`<li>${esc(x.nome)}: ${esc(x.resultado)}</li>`).join('')}</ul>${s.lote.some(x=>x.incerto)?botao('Confirmar item sem resposta','repetir-lote'):''}</section>`:'';
 return `<div class="dip-tela"><p class="dip-qual">Colação <strong>${esc(colacaoTexto(f.periodo))}</strong> ${botao('trocar','colacoes','aria-label="Trocar de colação"')}</p><header class="panel dip-cabeca"><div><h2>${esc(titulo)}</h2><p>${esc(sub)}</p></div><div class="dip-cabeca-acoes">${l.editar?botao('+ Adicionar aluno','novo'):''}<span class="dip-total" data-dip-total title="Alunos nesta etapa">${n}</span></div></header><div class="dip-abas" role="group" aria-label="Etapas da colação" data-dip-abas>${renderAbasColacao(s)}</div><form data-dip-form="filtros" class="dip-busca">${busca(f.busca,'Buscar por nome ou nº USP…')}</form>${lote}<div data-dip-resultados>${renderResultadosColacao(s)}</div><div class="dip-atalhos">${botao('Lista de formandos (CSV)','csv','data-so-chefia')}${botao('Imprimir lista','imprimir')}${botao('Pedidos recebidos','pedidos-col')}${botao('Configurações','config','data-so-chefia')}</div>${s.busy?'<p role="status">Concluindo a operação…</p>':''}</div>`;
}
export function renderNovoAluno(s){
 const lock=s.busy||s.intencao,l=s.lista;
 const corpo=`<form data-dip-form="novo" id="dip-novo-aluno"><fieldset class="b7-fields" ${lock?'disabled':''}><legend class="visually-hidden">Novo aluno</legend><div class="field-grid">${campo('numero_usp','Número USP *','','text','required pattern="[0-9]{1,15}" inputmode="numeric"')}${select('periodo','Colação',(l.colacoes??[]).map(c=>[c.periodo,colacaoTexto(c.periodo)]),s.filtros.periodo)}</div><p class="trt-section-hint">O aluno precisa estar no cadastro de Pessoas. Marque o que ele concluiu e o ano.</p>${HABILITACOES_COLACAO.map(([cod,nome])=>`<div class="dip-hab-linha">${check('hab-'+cod,nome,false)}<label class="field"><span class="visually-hidden">Ano de conclusão — ${esc(nome)}</span><input name="ano-${cod}" type="number" min="1950" max="2200" placeholder="Ano"></label></div>`).join('')}</fieldset></form>`;
 return renderFichaModal({id:'dip-novo',kicker:'Colação '+colacaoTexto(s.filtros.periodo),titulo:'Adicionar aluno',corpo,rodape:`<div class="trt-actions">${botao('Cancelar','fechar')}<button class="btn btn-primary" type="submit" form="dip-novo-aluno" ${lock?'disabled':''}>Adicionar</button></div>`,busy:lock,janela:false,fechar:'data-b7="fechar"',rotuloFechar:'Fechar'});
}

// --- 3. Pedidos recebidos --------------------------------------------------
const estadosPedidos=[['','Todas as situações'],['AGUARDANDO_IDENTIFICACAO','Conferir identificação'],['RECEBIDO','Recebido'],['ENCAMINHADO','Encaminhado'],['BLOQUEADO','Parado: conferir'],['REJEITADO_IDENTIFICACAO','Identificação rejeitada'],['CANCELADO','Cancelado'],['CONCLUIDO','Concluído']];
export function renderPedidosCol(s){
 const l=s.pedidosCol,colacoes=(s.lista?.colacoes??[]).map(c=>[c.periodo,colacaoTexto(c.periodo)]);
 return `<div class="dip-tela"><p class="dip-qual">${botao('Voltar às colações','lista')}</p><section class="panel trt-fila-compacta"><h2>Pedidos recebidos de colação</h2><form data-dip-form="filtros-col" class="dip-filtros"><fieldset class="trt-queue-filters"><legend class="visually-hidden">Filtrar</legend>${select('periodo','Colação',[['','Todas'],...colacoes],s.filtros.periodo)}${select('estado','Situação',estadosPedidos,s.estadoCol)}${busca(s.filtros.busca,'Nome ou nº USP')}<div class="trt-actions"><button class="btn btn-secondary" type="submit">Filtrar pedidos</button></div></fieldset></form><p role="status" class="trt-section-hint">${plural(l.total,'pedido','pedidos')}${l.total>50?` · página ${(s.paginaCol??0)+1}`:''}</p>${l.pedidos.length?`<ul class="ger-cartoes dip-cartoes" aria-label="Pedidos recebidos">${l.pedidos.map(p=>cartaoPedido(p,{colacao:true})).join('')}</ul>`:'<p>Nenhum pedido encontrado com estes filtros.</p>'}${paginas(s.paginaCol??0,l.total,'col-anterior','col-proxima')}</section></div>`;
}
const simNao=v=>v===null||v===undefined?'—':v?'Sim':'Não';
export function renderPedidoCol(s){
 const p=s.pedidoCol,v=s.versaoCol??p,d=v.dados,lock=s.busy||s.intencao,pendente=p.identificacao==='PENDENTE',editar=s.lista?.editar&&podeAtenderPedido(p);
 const naFila=pendente?(s.fila?.pendentes??[]).find(x=>x.id===p.id):null;
 const lista=f=>(d.habilitacoes??[]).filter(h=>h.situacao===f).map(nomeHabilitacao).join(', ');
 const identificacao=!pendente?'':p.pode_identificar?bloco('Quem é este aluno?',`<p class="trt-section-hint">O que ele digitou não muda o cadastro. Confira os documentos e escolha a pessoa certa; depois disso o pedido segue sozinho para a etapa 1.</p>${naFila?formulariosIdentificacao(s,naFila):'<p>A fila de identificação não trouxe este pedido. Atualize o pedido.</p>'}`,'data-dip-identificacao'):'<p class="notice notice-warning">A identificação ainda não foi confirmada. Peça a conferência a alguém com permissão de edição de Pessoas.</p>';
 const motivo=MOTIVO_ENCAMINHAMENTO[p.motivo_encaminhamento];
 const candidatos=(p.processos_candidatos??[]).filter(x=>!x.solicitacao_id);
 const vincular=editar&&p.estado==='BLOQUEADO'&&candidatos.length?bloco('Vincular ao aluno que a equipe já incluiu',`<form data-dip-form="vincular-pedido"><p class="trt-section-hint">Só aceita a mesma pessoa e a mesma colação. Se a conferência já começou, os dados da ficha ficam como estão.</p>${select('processo','Aluno já incluído',[['','Selecione'],...candidatos.map(x=>[x.id,x.nome+' — '+colacaoTexto(p.periodo)])],null)}${area('motivo','Motivo da vinculação *')}${submit('Vincular pedido')}</form>`):'';
 const versoes=(p.versoes??[]).length>1?`<form data-dip-form="versao-col" class="dip-versoes">${select('versao','Versão do pedido',p.versoes.map(x=>[x.versao,`Versão ${x.versao} — ${data(x.enviada_em)}`]),s.numeroVersaoCol??p.versao_conteudo)}<button class="btn btn-secondary" type="submit">Ver esta versão</button></form>`:'';
 const dados=renderDadosFicha([['Nome',esc(d.nome_informado)],['Nº USP',d.numero_usp_informado?nuspCopiavel(d.numero_usp_informado):'—'],['Ingresso',esc(d.ingresso_ano_informado??'—')],['RG',esc(d.rg_numero??'—')],['Celular',esc(d.telefone_celular??'—')],['E-mail declarado',esc(d.email_alternativo??'—')],['Concluiu',esc(lista('CONCLUIDA')||'—')],lista('PENDENTE')?['Continua em',esc(lista('PENDENTE'))]:null,['Colação antecipada',simNao(d.colacao_antecipada)],['Por procuração',d.por_procuracao?esc(['Sim',d.procurador_nome,d.procurador_documento].filter(Boolean).join(' · ')):simNao(d.por_procuracao)],d.divergencia_apontada?['Divergência apontada',esc(d.divergencia_apontada),{largo:true}]:null,d.observacoes?['Observações',esc(d.observacoes),{largo:true}]:null]);
 const anexos=`<ul class="dip-docs">${v.anexos.map(a=>`<li><span><strong>${esc(a.campo)}</strong><small>${esc(a.nome_arquivo)}</small></span>${seloDocumento(a)}${a.estado==='NO_DRIVE'?botao('Abrir anexo','col-documento',`data-id="${esc(a.id)}"`):''}</li>`).join('')||'<li>Nenhum anexo neste pedido.</li>'}</ul>`;
 const encaminhamentos=(p.encaminhamentos??[]).length?recolhido('Histórico do encaminhamento',`<ul>${p.encaminhamentos.map(e=>`<li>${esc(encaminhamentoTexto(e))}</li>`).join('')}</ul>`):'';
 const corpo=`<div data-dip-pedido>${faixaAtendimento({id:p.id,nome:d.nome_informado,atendimento:p.atendimento})}${motivo?`<p class="notice notice-info">${esc(motivo)}</p>`:''}<fieldset class="b7-fields" ${lock?'disabled':''}><legend class="visually-hidden">Conferência do pedido</legend>${bloco('O que o aluno enviou',versoes+dados)}${bloco('Documentos',anexos)}${identificacao}${vincular}${encaminhamentos}</fieldset></div>`;
 const rodape=`<div class="trt-actions">${botao('Fechar','fechar',lock?'disabled':'')}${botao('Atualizar pedido','atualizar-pedido',lock?'disabled':'')}${editar&&p.identificacao==='CONFIRMADA'&&!p.processo_id?botao('Tentar encaminhar de novo','encaminhar',lock?'disabled':''):''}${p.processo_id?botao('Abrir ficha do aluno','ficha',`data-id="${esc(p.processo_id)}" ${lock?'disabled':''}`).replace('btn-secondary','btn-primary'):''}</div>`;
 return renderFichaModal({id:'dip-pedido',kicker:`Pedido de colação · ${p.protocolo}`,titulo:d.nome_informado??p.protocolo,subtitulo:`<span>Colação ${esc(colacaoTexto(p.periodo))}</span><span>recebido em ${esc(data(p.recebido_em))}</span>${seloPedidoCol(p)}`,corpo,rodape,busy:lock,janela:false,fechar:'data-b7="fechar"',rotuloFechar:'Voltar à lista'});
}
