// Página "Central de notificações" do portal dos servidores (pedido do
// responsável em 07/12/2026). Duas partes:
// 1. "Para fazer": as mesmas tarefas do popup do perfil, todas, sem corte.
// 2. "Fila de pedidos": os pedidos pendentes de cada serviço que a pessoa
//    pode abrir, do mais antigo para o mais novo. Cada item leva direto à
//    ficha no gerenciador correspondente; nada é decidido aqui.
import {esc} from './escape.js';
import {haQuanto,dataCurta,totalTarefas,itemTarefa} from './notificacoes.js';

export const ROTA_CENTRAL='#/servidor/central-notificacoes';
// Serviços com fila individual: os gerenciadores que abrem uma ficha pelo id.
export const SERVICOS_FILA={
 TRT:{nome:'Trancamento total',op:'TRT.PEDIDOS.LISTAR',menu:'gerenciador-trancamento'},
 HAB:{nome:'Abertura de habilitação',op:'HAB.PEDIDOS.LISTAR',menu:'gerenciador-habilitacoes',detalhe:p=>p.programas},
 EXC:{nome:'Exclusão de disciplinas',op:'EXC.PEDIDOS.LISTAR',menu:'gerenciador-exclusao',detalhe:p=>p.disciplinas},
 TRP:{nome:'Trancamento parcial',op:'TRP.PEDIDOS.LISTAR',menu:'gerenciador-trancamento-parcial',detalhe:p=>p.disciplinas},
 // 2ª via do BUSP: só a análise cabe à Graduação; a emissão vem depois e a perda espera a Contabilidade.
 BUSP:{nome:'2ª via do BUSP',op:'BUSP.PEDIDOS.LISTAR',menu:'gerenciador-busp',dados:{lista:'PENDENTE_ANALISE',pagina:0},pendente:p=>p.estado==='PENDENTE_ANALISE'||p.estado==='PENDENTE_EMISSAO',detalhe:p=>({ROUBO_FURTO:'Roubo/Furto',PERDA_EXTRAVIO:'Perda/Extravio'})[p.caso]},
};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const rotaDoPedido=(sv,id)=>UUID.test(id??'')&&SERVICOS_FILA[sv]?`#/servidor/${SERVICOS_FILA[sv].menu}?${SERVICOS_FILA[sv].dados?'':'estado=PENDENTE&'}pedido=${id}`:null;

// Junta as filas dos serviços numa só, do pedido mais antigo para o mais novo.
export function filaUnica(filas,{servico=''}={}){
 return Object.entries(filas??{}).filter(([sv,f])=>SERVICOS_FILA[sv]&&f&&(!servico||servico===sv))
  .flatMap(([sv,f])=>(f.pedidos??[]).filter(p=>SERVICOS_FILA[sv].pendente?SERVICOS_FILA[sv].pendente(p):p.estado===undefined||p.estado==='PENDENTE').map(p=>({...p,servico:sv})))
  .sort((a,b)=>String(a.recebido_em??'').localeCompare(String(b.recebido_em??''))||String(a.id).localeCompare(String(b.id)));
}

const chip=(sv,rotulo,n,ativo)=>`<button type="button" class="central-filtro" data-central="filtrar" data-servico="${esc(sv)}" aria-pressed="${ativo}">${esc(rotulo)} <span class="central-filtro-n">${esc(n)}</span></button>`;

function renderTarefas(n){
 const tarefas=n?.tarefas??[];
 if(!n?.ativo)return '<p class="notif-vazio">Entre com uma conta da equipe para ver o que aguarda você.</p>';
 if(n.erro&&!tarefas.length)return `<p class="notif-vazio" role="alert">${esc(n.erro)}</p>`;
 if(n.carregando&&!tarefas.length)return '<p class="notif-vazio" role="status">Consultando o que precisa de você…</p>';
 if(!tarefas.length)return '<p class="notif-vazio notif-em-dia"><strong>Tudo em dia</strong><small>Nenhum pedido aguarda a equipe agora.</small></p>';
 return `<ul class="notif-lista">${tarefas.map(x=>itemTarefa(x)).join('')}</ul>`;
}

function renderFila(s,agora){
 const servicos=Object.keys(s.filas??{}).filter(sv=>SERVICOS_FILA[sv]);
 if(s.carregandoFila&&!servicos.length)return '<p role="status">Carregando a fila de pedidos…</p>';
 if(!servicos.length)return '<p>Nenhum gerenciador com fila de pedidos foi liberado para esta conta.</p>';
 const itens=filaUnica(s.filas,{servico:s.servico});
 const total=servicos.reduce((t,sv)=>t+(s.filas[sv]?.total??0),0);
 const chips=`<div class="central-filtros" role="group" aria-label="Filtrar por serviço">${chip('','Todos',total,!s.servico)}${servicos.map(sv=>chip(sv,SERVICOS_FILA[sv].nome,s.filas[sv]?.total??0,s.servico===sv)).join('')}</div>`;
 const restantes=servicos.filter(sv=>!s.servico||s.servico===sv).map(sv=>[sv,(s.filas[sv]?.total??0)-(s.filas[sv]?.pedidos?.length??0)]).filter(([,n])=>n>0);
 const lista=itens.length?`<ol class="central-fila">${itens.map(p=>{const rota=rotaDoPedido(p.servico,p.id),extra=SERVICOS_FILA[p.servico].detalhe?.(p);return `<li class="central-pedido"><a href="${esc(rota??'#')}" data-central-pedido><span class="central-servico">${esc(SERVICOS_FILA[p.servico].nome)}</span><strong>${esc(p.nome??'Sem nome')}</strong><span class="central-meta">${esc(p.protocolo??String(p.id).slice(0,8))}${p.numero_usp?' · Nº USP '+esc(p.numero_usp):''}${extra?' · '+esc(extra):''}</span><span class="central-meta">Recebido ${esc(haQuanto(p.recebido_em,agora))} (${esc(dataCurta(p.recebido_em))})${p.identificacao&&p.identificacao!=='CONFIRMADA'?' · <span class="central-alerta">identificação a conferir</span>':''}</span><span class="notif-acao">Abrir no gerenciador →</span></a></li>`;}).join('')}</ol>`:'<p class="notif-vazio notif-em-dia"><strong>Nenhum pedido pendente</strong><small>Os gerenciadores liberados para você estão em dia.</small></p>';
 const mais=restantes.map(([sv,n])=>`<p class="central-mais">Mais ${esc(n)} ${n===1?'pedido':'pedidos'} de ${esc(SERVICOS_FILA[sv].nome.toLowerCase())} na <a href="#/servidor/${esc(SERVICOS_FILA[sv].menu)}?estado=PENDENTE">fila do gerenciador</a>.</p>`).join('');
 const erros=Object.entries(s.errosFila??{}).map(([sv,e])=>`<p class="notice notice-warning" role="alert">${esc(SERVICOS_FILA[sv]?.nome??sv)}: ${esc(e)}</p>`).join('');
 return `${erros}${chips}<p role="status" class="central-contagem">${itens.length} ${itens.length===1?'pedido':'pedidos'} na fila${s.servico?' de '+esc(SERVICOS_FILA[s.servico].nome.toLowerCase()):''}</p>${lista}${mais}`;
}

export function renderCentral(s,n,agora=Date.now()){
 const total=totalTarefas(n?.tarefas??[]);
 return `<section class="panel central-notif" aria-labelledby="central-tarefas"><header class="panel-head"><div><h2 id="central-tarefas">Para fazer${total?` <span class="notif-total">${esc(total)}</span>`:''}</h2><p>Resumo por serviço. Cada item leva ao gerenciador correspondente.</p></div><button type="button" class="btn btn-secondary" data-central="atualizar" ${s.carregandoFila?'aria-disabled="true"':''}>${s.carregandoFila?'Atualizando…':'Atualizar'}</button></header>${renderTarefas(n)}</section>
<section class="panel central-notif" aria-labelledby="central-fila" aria-busy="${Boolean(s.carregandoFila)}"><h2 id="central-fila">Fila de pedidos</h2><p>Pedidos pendentes dos gerenciadores liberados para você, do mais antigo para o mais novo. O atendimento é feito na ficha do pedido, dentro do gerenciador.</p>${renderFila(s,agora)}</section>`;
}
