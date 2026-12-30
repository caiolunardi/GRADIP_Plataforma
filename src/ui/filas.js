// Central de atendimento (Chamados, etapa 1B): "Minha fila", o painel do setor
// e a fila aberta. Só apresentação. O servidor manda apenas o que a pessoa
// alcança; nada aqui esconde dado.
import {esc} from './escape.js';
import {haQuanto,itemTarefa,tarefasDosEnvios} from './notificacoes.js';
import {dataBr,br,ultimoDia} from './ate.js';
import {plural} from './encaminhar.js';
import {icon} from './icons.js';
import {dia} from './chamado-textos.js';

// Os serviços como a fila os conhece: nome na tela, menu e onde o pedido abre.
// central: na janela da própria Central; rota: na página do serviço.
export const SERVICOS_DA_FILA={
 TRT:{nome:'Trancamento total',menu:'gerenciador-trancamento',central:'TRT'},
 TRP:{nome:'Trancamento parcial',menu:'gerenciador-trancamento-parcial',central:'TRP'},
 EXC:{nome:'Exclusão de disciplinas',menu:'gerenciador-exclusao',central:'EXC'},
 HAB:{nome:'Abertura de habilitação',menu:'gerenciador-habilitacoes',central:'HAB'},
 MIX_INC:{nome:'Intercambistas, inclusão',menu:'gerenciador-intercambio',central:'MIX'},
 MIX_EXC:{nome:'Intercambistas, exclusão',menu:'gerenciador-intercambio',central:'MIX'},
 BUSP:{nome:'2ª via do BUSP',menu:'gerenciador-busp',central:'BUSP'},
 'BUSP.FINANCEIRO':{nome:'BUSP, etapa da Contabilidade',menu:'painel-financeiro',central:'BUSP_FIN'},
 COL:{nome:'Pedido de colação',menu:'diplomas',rota:id=>`#/servidor/diplomas?aba=pedidos&pedido=${id}`},
 DIP:{nome:'Processo de diploma',menu:'diplomas',rota:id=>`#/servidor/diplomas?processo=${id}`},
 'SOL.IDENTIFICACAO':{nome:'Identificação a conferir',menu:'pessoas',rota:id=>`#/servidor/central-notificacoes?identificacao=${id}`},
};
// Gerenciadores que pedem a situação no endereço para abrir um pedido.
const COM_ESTADO=new Set(['gerenciador-trancamento','gerenciador-trancamento-parcial','gerenciador-exclusao','gerenciador-habilitacoes']);
// Os assuntos dos chamados (etapa 2) são cadastrados pela chefia: o nome vem do
// servidor, junto com a fila. Todos abrem na mesma conversa.
const assuntos=new Map(),ehChamado=c=>/^CHA\./.test(c??'');
export const TODOS_OS_ASSUNTOS='CHA.*';
export function lembrarAssuntos(servicos){for(const s of servicos??[])if(ehChamado(s.codigo)&&s.nome)assuntos.set(s.codigo,s.nome);}
export const servicoDaFila=c=>SERVICOS_DA_FILA[c]??(ehChamado(c)?{nome:assuntos.get(c)??'Outros assuntos',menu:'gerenciador-chamados',central:'CHA'}:undefined);
export const nomeDoServico=c=>servicoDaFila(c)?.nome??c;
export const chaveDaLinha=l=>`${l.origem}|${l.id}|${l.servico}`;
export function destinoDaLinha(l){const s=servicoDaFila(l.servico);return {central:s?.central??null,rota:s?.rota?.(l.id,l)??(s?`#/servidor/${s.menu}?${COM_ESTADO.has(s.menu)?`estado=${l.situacao==='CONCLUIDO'?'CONCLUIDO':'PENDENTE'}&`:''}pedido=${l.id}`:null)};}

const GUIAS=[['FAZER','Para fazer','fazer'],['ESPERA','Em espera','espera'],['CONCLUIDO','Concluídos',null],['CONSULTA','Só consulta','consulta']];
const btn=(acao,texto,extra='',tipo='secondary')=>`<button type="button" class="btn btn-${tipo} btn-compact" data-fila="${acao}" ${extra}>${esc(texto)}</button>`;

// ---- O que o chamado diz antes de abrir (4.2; CMP-R04, PRZ-R09) ----
// Sempre ícone e palavra, além da cor. Formulário não tem prazo nem conversa.
const sinal=(classe,nome,texto)=>`<span class="fila-sinal fila-sinal-${classe}">${icon(nome,14)}${esc(texto)}</span>`;
export function sinaisDoPedido(l){
 const c=l.chamado,z=l.prazo,aberto=l.situacao!=='CONCLUIDO',s=[];if(!c&&!z)return '';
 if(aberto&&z?.cobrou)s.push(sinal('urgente','bell','Cobrou'));
 if(aberto&&z?.atrasado)s.push(sinal('urgente','circle-alert','Atrasado'));
 if(aberto&&c?.reaberto)s.push(sinal('novo','refresh-cw','Reabriu'));
 else if(aberto&&c?.resposta_nova)s.push(sinal('novo','message-circle-more','Resposta nova'));
 if(aberto&&c?.complementos)s.push(sinal('novo','plus',plural(c.complementos,'complemento','complementos')));
 if(c?.restrito)s.push(sinal('calmo','lock','Restrito'));
 return s.length?`<span class="fila-sinais">${s.join('')}</span>`:'';
}
export function prazoDoPedido(l){
 const z=l.prazo,c=l.chamado;if(!z||l.situacao==='CONCLUIDO')return '';
 if(z.parado)return 'Prazo parado até o solicitante responder';
 const ate=!z.data?'':z.atrasado?`Venceu em ${dia(z.data)}`:`Responder até ${dia(z.data)}`;
 return [ate,c?.area?`aguarda ${c.area}`:'',c?.lembrete&&l.situacao==='ESPERA'?`volta em ${dia(c.lembrete)}`:''].filter(Boolean).join(' · ');
}

// ---- Um pedido ----
export function cartaoDoPedido(l,{agora=Date.now(),marcar=false,marcado=false,mudou=false,mover='',daPessoa=false}={}){
 const {rota}=destinoDaLinha(l),chave=esc(chaveDaLinha(l)),prazo=prazoDoPedido(l);
 // Atribuir não é atender: com responsável, o cartão diz se alguém já começou.
 const aberto=['FAZER','ESPERA'].includes(l.situacao)&&!l.sem_responsavel&&!l.consulta_ate&&(daPessoa||'sem_responsavel' in l),andamento=aberto?(l.em_atendimento?'atendendo':'atribuido'):'';
 const etiqueta=l.situacao==='ESPERA'?['ficha-selo-atencao','Em espera: '+l.estado]:l.situacao==='CONCLUIDO'?['ficha-selo-concluido',l.estado]:andamento?[`fila-selo-${andamento}`,andamento==='atendendo'?'Em atendimento':'Só atribuído']:['ficha-selo-pendente',l.estado];
 // Quando a marca ocupa a etiqueta, a etapa do serviço vai para o texto.
 const etapa=andamento&&l.situacao==='FAZER'&&l.estado!=='Pendente'?l.estado:'';
 const quando=l.situacao==='CONCLUIDO'?`Concluído em ${dataBr(l.encerrado_em)}`:`Recebido ${haQuanto(l.recebido_em,agora)}, em ${dataBr(l.recebido_em)}`;
 const com=l.consulta_ate?`Só para consulta, até ${br(ultimoDia(l.consulta_ate))}`:l.sem_responsavel?'Da equipe: quem atender fica com ele':daPessoa&&l.desde?`Com esta pessoa desde ${dataBr(l.desde)}`:l.desde&&'sem_responsavel' in l?`Com você desde ${dataBr(l.desde)}`:'';
 return `<li class="fila-linha${marcar?' fila-com-marca':''}${mover?' fila-com-botao':''}${marcado?' fila-marcada':''}${mudou?' fila-mudou':''}${andamento?` fila-${andamento}`:''}" data-linha="${chave}" ${mover?'draggable="true"':''}>${marcar?`<label class="fila-marca"><input type="checkbox" data-fila="marcar" data-chave="${chave}" aria-label="Selecionar o pedido de ${esc(l.nome??'pessoa sem nome')}" ${marcado?'checked':''}></label>`:''}<a class="ger-cartao fila-cartao" draggable="false" href="${esc(rota??'#')}" data-fila="abrir" data-chave="${chave}"><span class="ger-cartao-texto"><span class="central-servico">${esc(nomeDoServico(l.servico))}${l.importado?' · veio da planilha':''}</span><strong class="ger-cartao-nome">${esc(l.nome??'Sem nome')}</strong><span class="ger-cartao-linha">${esc([l.numero_usp?`Nº USP ${l.numero_usp}`:'',l.chamado?.protocolo,l.resumo,etapa].filter(Boolean).join(' · '))}</span>${prazo?`<span class="ger-cartao-linha">${esc(prazo)}</span>`:''}<span class="ger-cartao-linha">${esc(quando)}</span>${sinaisDoPedido(l)}${com?`<span class="ger-cartao-linha">${esc(com)}</span>`:''}${l.recado?`<span class="fila-recado"><strong>Recado:</strong> ${esc(l.recado)}</span>`:''}${mudou?'<span class="fila-recado"><strong>Mudou enquanto você escolhia.</strong></span>':''}</span><span class="ficha-selo ${etiqueta[0]}">${esc(etiqueta[1])}</span></a>${mover?`<button type="button" class="btn btn-secondary btn-compact fila-mover" data-fila="mover" data-chave="${chave}" aria-label="${esc(mover)} o pedido de ${esc(l.nome??'pessoa sem nome')}">${esc(mover)}</button>`:''}</li>`;
}
function paginas(total,pagina,por=30){
 const ultima=Math.max(0,Math.ceil(total/por)-1);if(!ultima)return '';
 return `<nav class="fila-paginas" aria-label="Páginas">${btn('pagina','Anteriores',`data-pagina="${pagina-1}" ${pagina<=0?'disabled':''}`)}<span>Página ${pagina+1} de ${ultima+1}</span>${btn('pagina','Próximos',`data-pagina="${pagina+1}" ${pagina>=ultima?'disabled':''}`)}</nav>`;
}
function filtros(f,servicos,rotulo){
 return `<div class="fila-filtros"><label class="field"><span class="visually-hidden">Serviço</span><select data-fila-filtro="servico" id="fila-servico"><option value="">Todos os serviços</option>${servicos.filter(s=>ehChamado(s.codigo)).length>1?`<option value="${TODOS_OS_ASSUNTOS}" ${f.servico===TODOS_OS_ASSUNTOS?'selected':''}>Outros assuntos, todos</option>`:''}${servicos.map(s=>`<option value="${esc(s.codigo)}" ${f.servico===s.codigo?'selected':''}>${esc(nomeDoServico(s.codigo))}</option>`).join('')}</select></label><label class="field"><span class="visually-hidden">Buscar</span><input type="search" id="fila-termo" data-fila-filtro="termo" maxlength="100" value="${esc(f.termo)}" placeholder="Nome, número USP ou protocolo" aria-label="${esc(rotulo)}"></label></div>`;
}
const nada=(f,texto)=>f.termo||f.servico?`<p class="notif-vazio"><strong>Nada encontrado</strong><small>Nenhum pedido com ${f.termo?`"${esc(f.termo)}"`:'este serviço'} aqui.</small></p>${btn('limpar','Limpar a busca')}`:`<p class="notif-vazio notif-em-dia"><strong>Tudo em dia</strong><small>${esc(texto)}</small></p>`;
const guias=(lista,atual,n)=>`<div class="fila-guias" role="group" aria-label="O que mostrar">${lista.map(([k,nome,campo])=>`<button type="button" class="central-filtro" data-fila="situacao" data-situacao="${k}" aria-pressed="${atual===k}">${nome}${campo&&n?` <span class="central-filtro-n">${esc(n[campo]??0)}</span>`:''}</button>`).join('')}</div>`;

// ---- Minha fila ----
export function renderMinha(s,agora){
 const m=s.minha,f=s.filtro;if(!m)return '<p role="status">Carregando a sua fila…</p>';
 const lista=GUIAS.filter(([k])=>k!=='CONSULTA'||m.consulta>0||f.situacao==='CONSULTA');
 const vazio={FAZER:'Nenhum pedido espera por você agora.',ESPERA:'Nada em espera.',CONCLUIDO:'Nenhum pedido concluído com você.',CONSULTA:'Nenhum pedido liberado para consulta.'}[f.situacao];
 const itens=m.pedidos.map(l=>cartaoDoPedido(l,{agora,mover:s.vendo||l.sem_responsavel||l.consulta_ate?'':'Transferir',daPessoa:Boolean(s.vendo)})).join('');
 return `<section class="panel fila-painel" aria-labelledby="fila-titulo" aria-busy="${s.carregando}"><div class="trt-linha-titulo"><h2 id="fila-titulo" tabindex="-1">Minha fila</h2>${guias(lista,f.situacao,m)}${filtros(f,m.servicos??[],'Buscar na minha fila')}${btn('atualizar',s.carregando?'Atualizando…':'Atualizar',s.carregando?'aria-disabled="true"':'')}</div><p role="status" class="visually-hidden">${plural(m.total,'pedido','pedidos')}</p>${itens?`<ul class="fila-cartoes" aria-label="Minha fila">${itens}</ul>`:nada(f,vazio)}${paginas(m.total,f.pagina)}</section>`;
}

// ---- Painel do setor ----
const LIVRE='LIVRE';
function cartaoDaPessoa(p,{aberta,agora}){
 const n=p.pendencias,fora=p.ausente_ate?`Fora até ${br(ultimoDia(p.ausente_ate))}${p.cobre?`. Cobertura: ${p.cobre}`:', sem cobertura'}`:'';
 return `<li><button type="button" class="ger-cartao fila-pessoa${p.id===LIVRE?' fila-livre':''}" data-fila="pessoa" data-pessoa="${esc(p.id)}" data-servicos="${esc((p.servicos??[]).join(' '))}" aria-pressed="${aberta}"><span class="ger-cartao-texto"><strong class="ger-cartao-nome">${esc(p.nome)}</strong><span class="ger-cartao-linha">${esc(n.espera?`${n.espera} em espera`:'Nada em espera')}</span>${n.atrasados||n.respostas?`<span class="fila-sinais">${n.atrasados?sinal('urgente','circle-alert',plural(n.atrasados,'atrasado','atrasados')):''}${n.respostas?sinal('novo','message-circle-more',plural(n.respostas,'resposta nova','respostas novas')):''}</span>`:''}<span class="ger-cartao-linha">${esc(n.mais_antigo?`O mais antigo chegou ${haQuanto(n.mais_antigo,agora)}`:'Nada para fazer')}</span>${fora?`<span class="ger-cartao-linha fila-fora">${esc(fora)}</span>`:''}</span><span class="fila-numero"><b>${esc(n.fazer)}</b><small>para fazer</small></span></button></li>`;
}
export function pessoasDoPainel(p){
 const eu=p.pessoas.find(x=>x.eu),outras=p.pessoas.filter(x=>!x.eu);
 return [{id:LIVRE,nome:'Sem responsável',pendencias:p.sem_responsavel,servicos:null},...(eu?[{...eu,nome:'Comigo'}]:[]),...outras];
}
export function renderPainel(s,agora){
 const p=s.painel;if(!p)return '<p role="status">Carregando o painel do setor…</p>';
 const setor=p.setores.find(x=>x.id===p.setor)??p.setores[0],lista=pessoasDoPainel(p),aberta=lista.find(x=>x.id===s.pessoa)??lista[0],f=s.filtro,q=s.fila;
 const escolher=p.setores.length>1?`<label class="field fila-setor"><span>Setor</span><select data-fila-filtro="setor" id="fila-setor">${p.setores.map(x=>`<option value="${esc(x.id)}" ${x.id===p.setor?'selected':''}>${esc(x.sigla)}${x.cargo?'':' (como administração)'}</option>`).join('')}</select></label>`:'';
 const substitui=setor?.cargo==='SUBSTITUTA'?`<p class="notice notice-info">Você está em substituição à chefia de ${esc(setor.sigla)}${setor.cargo_ate?` até ${esc(br(ultimoDia(setor.cargo_ate)))}`:''}. O que você fizer aqui fica registrado assim.</p>`:'';
 const titulo=aberta.id===LIVRE?'Sem responsável':aberta.eu?'Comigo':`Fila de ${aberta.nome}`,mover=aberta.id===LIVRE?'Atribuir':'Transferir',situacoes=[['FAZER','Para fazer','fazer'],['ESPERA','Em espera','espera'],...(aberta.id===LIVRE?[]:[['CONCLUIDO','Concluídos',null]])];
 const concluidos=f.situacao==='CONCLUIDO',podeMarcar=!concluidos&&!s.vendo;
 const itens=q?q.pedidos.map(l=>cartaoDoPedido(l,{agora,marcar:podeMarcar,marcado:s.sel.has(chaveDaLinha(l)),mudou:s.mudaram.has(chaveDaLinha(l)),mover:s.vendo?'':mover,daPessoa:aberta.id!==LIVRE})).join(''):'';
 const n=s.sel.size,barra=n?`<div class="fila-lote" role="group" aria-label="Pedidos selecionados"><strong>${plural(n,'selecionado','selecionados')}</strong>${btn('mover-lote',mover,'','primary')}${p.pessoas.some(x=>x.eu)&&!aberta.eu?btn('ficar','Ficar comigo'):''}${aberta.id===LIVRE?'':btn('soltar','Deixar sem responsável')}${btn('desmarcar','Limpar seleção')}</div>`:podeMarcar&&q?.pedidos.length?`<div class="fila-lote">${btn('todos',q.total>q.pedidos.length?`Selecionar ${Math.min(q.total,100)}${q.total>100?` dos ${q.total}`:''}`:'Selecionar todos')}</div>`:'';
 return `${substitui}<section class="panel fila-painel" aria-labelledby="painel-titulo"><div class="trt-linha-titulo"><h2 id="painel-titulo">Setor ${esc(setor?.sigla??p.sigla)}</h2><span class="fila-topo">${escolher}${btn('atualizar',s.carregando?'Atualizando…':'Atualizar',s.carregando?'aria-disabled="true"':'')}</span></div><p class="ate-nota">Clique num cartão para abrir a fila. Para passar um pedido, arraste-o até o cartão da pessoa ou use o botão do pedido.</p><ul class="fila-pessoas" aria-label="Pendências por pessoa">${lista.map(x=>cartaoDaPessoa(x,{aberta:x.id===aberta.id,agora})).join('')}</ul></section>
<section class="panel fila-painel" aria-labelledby="fila-titulo" aria-busy="${s.carregando}"><div class="trt-linha-titulo"><h2 id="fila-titulo" tabindex="-1">${esc(titulo)}</h2>${barra}</div>${aberta.ausente_ate?`<p class="ate-nota">Fora até ${esc(br(ultimoDia(aberta.ausente_ate)))}. ${aberta.cobre?`Os pedidos novos vão para ${esc(aberta.cobre)}.`:'Sem cobertura, os pedidos novos ficam sem responsável.'}</p>`:''}<div class="fila-barra">${guias(situacoes,f.situacao,aberta.pendencias)}${filtros(f,setor?.servicos??[],'Buscar nesta fila')}</div>${q?`<p role="status" class="visually-hidden">${plural(q.total,'pedido','pedidos')} em ${esc(titulo)}</p>${itens?`<ul class="fila-cartoes" aria-label="${esc(titulo)}">${itens}</ul>`:nada(f,aberta.id===LIVRE?'Todo pedido tem quem cuide.':'Nada nesta fila.')}${paginas(q.total,f.pagina)}`:'<p role="status">Carregando a fila…</p>'}</section>`;
}

// ---- Moldura da página ----
export function renderFilas(s,agora=Date.now()){
 const chefia=s.chefia,vistas=[...(chefia?[['painel','Painel do setor']]:[]),['minha','Minha fila'],...(chefia?[['anteriores','Pedidos anteriores']]:[])];
 const troca=vistas.length>1?`<div class="fila-vistas" role="group" aria-label="Visão">${vistas.map(([k,n])=>`<button type="button" class="btn ${s.ver===k?'btn-primary':'btn-secondary'}" data-fila="ver" data-ver="${k}" aria-pressed="${s.ver===k}">${n}</button>`).join('')}</div>`:'';
 const grupos={};for(const p of s.pessoasVerComo??[])(grupos[p.setor]??=[]).push(p);
 const comoOutra=s.mestre?`<label class="field fila-ver-como"><span>Ver como</span><select id="fila-ver-como" data-fila-filtro="ver-como"><option value="">Minha própria visão</option>${Object.entries(grupos).map(([setor,ps])=>`<optgroup label="${esc(setor)}">${ps.map(p=>`<option value="${esc(p.id)}" ${s.vendo?.id===p.id?'selected':''}>${esc(p.nome)}${p.cargo?` (${p.cargo==='TITULAR'?'chefia':'substitui a chefia'})`:''}</option>`).join('')}</optgroup>`).join('')}</select></label>`:'';
 const registrar=s.chamados&&!s.vendo&&!s.semPessoa?`<button type="button" class="btn btn-secondary btn-compact" data-registrar-chamado data-so-atende>${icon('plus',15)}Registrar pedido</button>`:'';
 const atalhos=chefia&&!s.vendo?'<a class="btn btn-secondary btn-compact" href="#/servidor/servicos-destinos?aba=afastamentos">Afastamentos</a><a class="btn btn-secondary btn-compact" href="#/servidor/servicos-destinos">Distribuição</a>':'';
 const topo=troca||comoOutra||registrar?`<div class="fila-cabeca">${troca}<span class="fila-topo">${registrar}${atalhos}${comoOutra}</span></div>`:'';
 const lida=s.ver==='painel'?s.painel:s.minha,avisos=`${s.erro?`<p class="notice notice-warning" role="alert" tabindex="-1" data-fila-erro>${esc(s.erro)}${lida?'':' '+btn('atualizar','Tentar de novo')}</p>`:''}${s.semConexao?`<p class="notice notice-warning" role="status">Não foi possível atualizar agora. O que aparece é de ${esc(s.semConexao)}. ${btn('atualizar','Tentar de novo')}</p>`:''}${s.novidade?`<p class="notice notice-info fila-novidade" role="status">Há novidades na fila. ${btn('atualizar','Atualizar')}</p>`:''}`;
 const emails=s.semPessoa||s.ver==='anteriores'?[]:tarefasDosEnvios(s.envios,{agora});
 const envios=emails.length?`<ul class="notif-lista fila-envios" aria-label="E-mails para conferir">${emails.map(x=>itemTarefa(x)).join('')}</ul>`:'';
 return `${topo}${avisos}${envios}${s.semPessoa?'<section class="panel"><h2>Conta do setor</h2><p>Os pedidos aparecem na conta de cada pessoa da equipe. Entre com a sua conta pessoal para ver a sua fila.</p></section>':s.ver==='anteriores'||(s.erro&&!lida&&!s.carregando)?'':s.ver==='painel'?renderPainel(s,agora):renderMinha(s,agora)}`;
}
// Faixa fixa enquanto o mestre vê como outra pessoa.
export const renderFaixaVerComo=v=>`<span><strong>Vendo como ${esc(v.nome)}</strong>${v.setor?` (${esc(v.setor)})`:''}. Só leitura: nada do que você clicar altera um pedido.</span><button type="button" class="btn btn-secondary btn-compact" data-ver-como="sair">Voltar a ver como eu</button>`;
