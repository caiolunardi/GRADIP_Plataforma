// A página "Outros assuntos" da equipe (Chamados, etapa 2): os pedidos que
// estão com a pessoa e as avaliações do atendimento. Só apresentação.
import {esc} from './escape.js';
import {icon} from './icons.js';
import {cartaoDoPedido} from './filas.js';
import {plural} from './chamado-textos.js';

const btn=(acao,texto,extra='',tipo='secondary')=>`<button type="button" class="btn btn-${tipo} btn-compact" data-chp="${acao}" ${extra}>${texto}</button>`;
export const botaoRegistrar=()=>`<button type="button" class="btn btn-primary btn-compact" data-registrar-chamado data-so-atende>${icon('plus',16)}Registrar pedido</button>`;
const erroDe=(s,acao)=>s.erro?`<p class="notice notice-warning" role="alert" tabindex="-1" data-chp-erro>${esc(s.erro)} ${btn(acao,'Tentar de novo')}</p>`:'';
const GUIAS=[['FAZER','Para fazer','fazer'],['ESPERA','Em espera','espera'],['CONCLUIDO','Concluídos',null]];

function pedidos(s,agora){
 const m=s.lista,f=s.filtro,itens=m?.pedidos.map(l=>cartaoDoPedido(l,{agora,mover:s.vendo||l.sem_responsavel||l.consulta_ate?'':'Transferir'})).join('');
 const vazio=f.termo?`<p class="notif-vazio"><strong>Nada encontrado</strong><small>Nenhum pedido com “${esc(f.termo)}” aqui.</small></p>${btn('limpar','Limpar a busca')}`:`<p class="notif-vazio notif-em-dia"><strong>Tudo em dia</strong><small>${{FAZER:'Nenhum pedido espera por você agora.',ESPERA:'Nada em espera.',CONCLUIDO:'Nenhum pedido concluído com você.'}[f.situacao]}</small></p>`;
 const ultima=m?Math.max(0,Math.ceil(m.total/30)-1):0;
 return `<section class="panel fila-painel" aria-labelledby="chp-titulo" aria-busy="${s.carregando}"><div class="trt-linha-titulo"><h2 id="chp-titulo" tabindex="-1">Pedidos com você</h2><div class="fila-guias" role="group" aria-label="O que mostrar">${GUIAS.map(([k,nome,campo])=>`<button type="button" class="central-filtro" data-chp="situacao" data-situacao="${k}" aria-pressed="${f.situacao===k}">${nome}${campo&&m&&Number.isInteger(m[campo])&&s.contar?` <span class="central-filtro-n">${m[campo]}</span>`:''}</button>`).join('')}</div><div class="fila-filtros chp-busca"><label class="field"><span class="visually-hidden">Buscar</span><input type="search" id="chp-termo" maxlength="100" value="${esc(f.termo)}" placeholder="Nome, número USP ou protocolo" aria-label="Buscar nos pedidos com você"></label></div>${btn('atualizar',s.carregando?'Atualizando…':'Atualizar',s.carregando?'aria-disabled="true"':'')}</div>${erroDe(s,'atualizar')}${s.chefia?'<p class="ate-nota">Os pedidos do setor inteiro ficam no <a href="#/servidor/central-notificacoes?ver=painel">painel do setor</a>.</p>':''}${!m?s.erro?'':'<p role="status">Carregando os pedidos…</p>':itens?`<p role="status" class="visually-hidden">${plural(m.total,'pedido','pedidos')}</p><ul class="fila-cartoes" aria-label="Pedidos com você">${itens}</ul>`:vazio}${ultima?`<nav class="fila-paginas" aria-label="Páginas">${btn('pagina','Anteriores',`data-pagina="${f.pagina-1}" ${f.pagina<=0?'disabled':''}`)}<span>Página ${f.pagina+1} de ${ultima+1}</span>${btn('pagina','Próximos',`data-pagina="${f.pagina+1}" ${f.pagina>=ultima?'disabled':''}`)}</nav>`:''}</section>`;
}

// ---- Avaliações ----
// Quantas de cada nota, e nada de média: o portal guarda o fato (D-63).
export function barrasDasNotas(porNota,total){
 return `<ul class="chp-notas" aria-label="Quantas de cada nota">${[5,4,3,2,1].map(n=>{const q=porNota?.[n]??0;return `<li><span class="chp-nota-rotulo">${plural(n,'estrela','estrelas')}</span><span class="chp-nota-barra" aria-hidden="true"><i style="width:${total?Math.round(q*100/total):0}%"></i></span><span class="chp-nota-n">${q}</span></li>`;}).join('')}</ul>`;
}
const estrelas=n=>`<span class="cha-estrelas-feitas" aria-hidden="true">${'★'.repeat(n)}<span>${'★'.repeat(5-n)}</span></span><span class="visually-hidden">${plural(n,'estrela','estrelas')}</span>`;
export const nomeDoMes=m=>/^\d{4}-\d{2}$/.test(m??'')?`${m.slice(5)}/${m.slice(0,4)}`:'';
function meuResumo(r){
 if(!r)return '';
 return `<section class="panel chp-resumo" aria-labelledby="chp-resumo-titulo"><h2 id="chp-resumo-titulo">O seu resumo</h2>${r.respostas?`<p>${plural(r.respostas,'avaliação','avaliações')} de atendimentos que terminaram com você.</p>${barrasDasNotas(r.por_nota,r.respostas)}`:`<p>Ainda não há avaliações suficientes. O resumo aparece a partir de ${r.minimo} respostas.</p>`}<p class="cha-dica">Só você vê este resumo. Ele muda de ${r.minimo} em ${r.minimo} respostas, para não revelar a nota de ninguém.</p></section>`;
}
const escolha=(id,rotulo,campo,opcoes,atual,todos)=>`<label class="field"><span>${rotulo}</span><select id="${id}" data-chp-filtro="${campo}"><option value="">${todos}</option>${opcoes.map(o=>`<option value="${esc(o.codigo??o.id)}" ${(o.codigo??o.id)===atual?'selected':''}>${esc(o.nome)}</option>`).join('')}</select></label>`;
function daChefia(s){
 const a=s.avaliacoes,f=s.av;if(!s.chefia)return '';
 const setores=s.setores?.length>1?`<label class="field"><span>Setor</span><select id="chp-setor" data-chp-filtro="setor">${s.setores.map(x=>`<option value="${esc(x.id)}" ${x.id===f.setor?'selected':''}>${esc(x.sigla)}</option>`).join('')}</select></label>`:'';
 const filtros=a?`<div class="chp-filtros">${setores}<label class="field"><span>De</span><input type="month" id="chp-de" data-chp-filtro="de" value="${esc(f.de)}"></label><label class="field"><span>Até</span><input type="month" id="chp-ate" data-chp-filtro="ate" value="${esc(f.ate)}"></label>${escolha('chp-servico','Assunto','servico',a.servicos,f.servico,'Todos')}${escolha('chp-desfecho','Como terminou','desfecho',a.desfechos,f.desfecho,'Todos')}${escolha('chp-pessoa','Quem atendeu','responsavel',a.pessoas,f.responsavel,'Todos')}</div>`:'';
 const ultima=a?Math.max(0,Math.ceil(a.total/30)-1):0;
 const corpo=!a?s.erroAv?`<p class="notice notice-warning" role="alert" tabindex="-1" data-chp-erro>${esc(s.erroAv)} ${btn('avaliacoes','Tentar de novo')}</p>`:'<p role="status">Carregando as avaliações…</p>':`${s.erroAv?`<p class="notice notice-warning" role="alert" tabindex="-1" data-chp-erro>${esc(s.erroAv)}</p>`:''}${filtros}<p role="status"><strong>${plural(a.total,'avaliação','avaliações')}</strong> de ${plural(a.convites,'atendimento convidado','atendimentos convidados')} a avaliar.</p>${a.total?`${barrasDasNotas(a.por_nota,a.total)}<ul class="chp-avaliacoes" aria-label="Avaliações">${a.avaliacoes.map(x=>`<li><p>${estrelas(x.nota)} <strong>${esc(x.servico)}</strong> <span class="cha-dica">${esc(x.desfecho)}, ${nomeDoMes(x.mes)}</span></p>${x.comentario?`<q>${esc(x.comentario)}</q>`:''}</li>`).join('')}</ul>${ultima?`<nav class="fila-paginas" aria-label="Páginas das avaliações">${btn('av-pagina','Anteriores',`data-pagina="${f.pagina-1}" ${f.pagina<=0?'disabled':''}`)}<span>Página ${f.pagina+1} de ${ultima+1}</span>${btn('av-pagina','Próximas',`data-pagina="${f.pagina+1}" ${f.pagina>=ultima?'disabled':''}`)}</nav>`:''}`:'<p class="ate-vazio">Nenhuma avaliação com estes filtros.</p>'}<p class="cha-dica">Sem protocolo e sem o nome de quem avaliou. Assuntos restritos ficam fora.</p>`;
 return `<section class="panel" aria-labelledby="chp-av-titulo" aria-busy="${Boolean(s.lendoAv)}"><div class="trt-linha-titulo"><h2 id="chp-av-titulo" tabindex="-1">Avaliações do setor</h2>${a?.total?btn('planilha',s.baixando?'Preparando…':'Baixar planilha',s.baixando?'disabled':''):''}</div>${corpo}</section>`;
}
export function renderPaginaChamados(s,agora=Date.now()){
 if(s.desligado)return '<section class="panel"><h2>Outros assuntos</h2><p>Os pedidos de “Outros assuntos” estão desligados no momento.</p></section>';
 if(s.semPessoa)return '<section class="panel"><h2>Conta do setor</h2><p>Os pedidos aparecem na conta de cada pessoa da equipe. Entre com a sua conta pessoal.</p></section>';
 const troca=`<div class="fila-cabeca"><div class="fila-vistas" role="group" aria-label="Visão">${[['pedidos','Pedidos'],['avaliacoes','Avaliações']].map(([k,n])=>`<button type="button" class="btn ${s.ver===k?'btn-primary':'btn-secondary'}" data-chp="ver" data-ver="${k}" aria-pressed="${s.ver===k}">${n}</button>`).join('')}</div><span class="fila-topo">${s.vendo?'':botaoRegistrar()}</span></div>`;
 return `${troca}${s.ok?`<p class="notice notice-info" role="status">${esc(s.ok)}</p>`:''}${s.ver==='avaliacoes'?meuResumo(s.resumo)+daChefia(s):pedidos(s,agora)}`;
}
// Uma linha por avaliação. O que começa como fórmula vira texto.
export function planilhaDasAvaliacoes(l){
 const q=v=>'"'+String(v??'').replaceAll('"','""').replace(/^[=+\-@\t\r]/,"'$&")+'"';
 return '\ufeff'+[['Mês','Assunto','Como terminou','Nota','Comentário'],...l.map(x=>[nomeDoMes(x.mes),x.servico,x.desfecho,x.nota,x.comentario])].map(r=>r.map(q).join(';')).join('\r\n')+'\r\n';
}
