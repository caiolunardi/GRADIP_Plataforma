// "Pedidos anteriores" (Chamados, etapa 1B; HIS-R01 a R14, DPL-R01 a R11): o
// que já existia quando as filas por pessoa começaram. Só apresentação. Nada
// recebe responsável sozinho: a chefia escolhe, vê a prévia e confirma.
import {esc} from './escape.js';
import {abas,tabela,botao,campo,campoData,opcao,opcoesDePessoas,vazio,avisosDaTela,semDados,janela,dataBr,br,ultimoDia} from './ate.js';
import {haQuanto} from './notificacoes.js';
import {nomeDoServico,chaveDaLinha,destinoDaLinha} from './filas.js';
import {plural} from './encaminhar.js';

export const ABAS=[['abertos','Abertos'],['concluidos','Concluídos'],['diplomas','Diplomas']];
const ETAPAS=[['DADOS_PESSOAIS','Dados pessoais'],['HISTORICO_ESCOLAR','Histórico escolar'],['COLACAO_ENCERRAMENTO','Colação e encerramento']];
export const nomeDaColacao=c=>`${String(c).slice(0,4)}/${String(c).slice(4)}`;
const select=(nome,rotulo,opcoes,atual)=>campo(nome,rotulo,`<select data-ate-campo="${nome}" id="ant-${nome}">${opcoes.map(([v,t])=>opcao(v,t,atual)).join('')}</select>`);
const data=(nome,rotulo,atual)=>campo(nome,rotulo,`<input type="date" data-ate-campo="${nome}" id="ant-${nome}" value="${esc(atual)}">`);
const busca=atual=>campo('termo','Buscar',`<input type="search" data-ate-campo="termo" id="ant-termo" maxlength="100" value="${esc(atual)}" placeholder="Nome, número USP ou protocolo">`);
const ATRIBUICAO=[['TODOS','Todos'],['SEM','Sem responsável'],['COM','Com responsável'],['CONSULTA','Liberados para consulta']];

function abertos(s,agora){
 const l=s.dados.resumo.formularios;
 return `<p class="ate-nota">Pedidos que já estavam abertos quando as filas começaram e ainda não têm responsável. A equipe só os vê depois que você disser de quem são.</p>${l.length?tabela(['Formulário','Abertos','Mais antigo','Quem recebe os novos',''],l.map(x=>({celulas:[`<strong>${esc(nomeDoServico(x.servico))}</strong>`,esc(x.abertos),esc(x.mais_antigo?`${haQuanto(x.mais_antigo,agora)}, em ${dataBr(x.mais_antigo)}`:''),x.recebe?esc(x.recebe.nome):'A chefia distribui',botao('atribuir-abertos','Escolher responsável',{extra:`data-servico="${esc(x.servico)}"`,rotulo:`Escolher responsável para ${nomeDoServico(x.servico)}`})]})),'Pedidos abertos sem responsável, por formulário'):vazio('Nenhum pedido aberto espera responsável.')}`;
}
const comQuem=l=>[l.responsavel?`<strong>${esc(l.responsavel.nome)}</strong>`:'Sem responsável',...(l.consultas??[]).map(k=>`<small>${esc(k.pessoa)} consulta até ${esc(br(ultimoDia(k.fim)))} ${botao('encerrar-consulta','Encerrar',{extra:`data-chave="${esc(chaveDaLinha(l))}" data-id="${esc(k.id)}"`,rotulo:`Encerrar a consulta de ${k.pessoa}`})}</small>`)].join('');
function listaDe(s,dip){
 const q=s.dados.lista;if(!q)return '<p role="status">Carregando os pedidos…</p>';
 const n=s.sel.size,todos=q.pedidos.length>0&&q.pedidos.every(l=>s.sel.has(chaveDaLinha(l))),comDono=[...s.sel.values()].filter(l=>l.responsavel).length;
 const acoes=`<div class="fila-lote" role="group" aria-label="Ações">${n?`<strong>${plural(n,'selecionado','selecionados')}</strong>${botao('atribuir-selecao','Atribuir',{tipo:'primary'})}${comDono===n?botao('retirar-selecao','Retirar responsável'):''}${botao('desmarcar','Limpar seleção')}`:q.total?botao('atribuir-filtro',`Atribuir ${q.total===1?'o pedido':`os ${q.total}`} desta lista`):''}</div>`;
 const linhas=q.pedidos.map(l=>{const c=esc(chaveDaLinha(l)),nome=l.nome??'Sem nome';return {atributos:`data-linha="${c}"`,celulas:[
  `<label class="fila-marca"><input type="checkbox" data-ate-campo="marcar" data-chave="${c}" aria-label="Selecionar ${esc(nome)}" ${s.sel.has(chaveDaLinha(l))?'checked':''}></label>`,
  `<a href="${esc(destinoDaLinha(l).rota??'#')}"><strong>${esc(nome)}</strong></a><small>${esc([l.numero_usp?`Nº USP ${l.numero_usp}`:'',dip?'':l.resumo].filter(Boolean).join(' · '))}</small>`,
  dip?esc(l.situacao==='CONCLUIDO'?`Expedido em ${dataBr(l.encerrado_em)}`:l.etapa??l.estado):`${esc(l.estado)}<small>${esc(l.situacao==='CONCLUIDO'?`em ${dataBr(l.encerrado_em)}${l.decidido_por?`, por ${l.decidido_por}`:''}`:`recebido em ${dataBr(l.recebido_em)}`)}${l.importado?' · veio da planilha':''}</small>`,
  comQuem(l),
  `<button type="button" class="btn btn-secondary btn-compact" data-enc="historico" data-origem="${esc(l.origem)}" data-id="${esc(l.id)}" data-servico="${esc(l.servico)}" data-nome="${esc(nome)}" data-versao="${esc(l.versao)}">Histórico</button>`]};});
 const ultima=Math.max(0,Math.ceil(q.total/30)-1),p=s.filtro.pagina;
 return `${acoes}${linhas.length?`<label class="fila-marca ant-todos"><input type="checkbox" data-ate-campo="marcar-todos" ${todos?'checked':''}><span>Selecionar esta página</span></label>${tabela(['','Pessoa',dip?'Etapa':'Situação','Com quem está',''],linhas,dip?'Processos de diploma':'Pedidos')}`:vazio('Nada encontrado com estes filtros.')}${ultima?`<nav class="fila-paginas" aria-label="Páginas">${botao('pagina','Anteriores',{extra:`data-pagina="${p-1}" ${p<=0?'disabled':''}`})}<span>Página ${p+1} de ${ultima+1}</span>${botao('pagina','Próximos',{extra:`data-pagina="${p+1}" ${p>=ultima?'disabled':''}`})}</nav>`:''}`;
}
function concluidos(s){
 const f=s.filtro,servicos=s.dados.resumo.servicos.filter(x=>x.codigo!=='DIP');if(!servicos.length)return vazio('Nenhum formulário deste setor.');
 return `<p class="ate-nota">Pedidos já concluídos continuam com a chefia. Dê um responsável a quem deve responder por eles, ou libere só a consulta, com data para terminar.</p><div class="fila-filtros ant-filtros">${select('servico','Formulário',servicos.map(x=>[x.codigo,nomeDoServico(x.codigo)]),f.servico)}${select('atribuicao','Com quem está',ATRIBUICAO,f.atribuicao)}${select('origem','Origem',[['','Portal e planilha'],['PORTAL','Portal'],['PLANILHA','Veio da planilha']],f.origem)}${data('de','Recebido de',f.de)}${data('ate','até',f.ate)}${busca(f.termo)}</div>${listaDe(s,false)}`;
}
function diplomas(s){
 const l=s.dados.resumo.colacoes,f=s.filtro;
 if(!s.colacao)return `<p class="ate-nota">Cada processo de diploma tem o próprio responsável. Ele não segue quem cuidou do pedido de colação.</p>${l.length?tabela(['Colação','Em andamento','Sem responsável','Expedidos','Pedidos de colação estão com',''],l.map(x=>({celulas:[`<strong>${esc(nomeDaColacao(x.colacao))}</strong>`,esc(x.em_andamento),esc(x.sem_responsavel),esc(x.expedidos),esc(x.pedidos_com.map(q=>`${q.nome} (${q.pedidos})`).join(', ')||'Ninguém ainda'),botao('abrir-colacao','Abrir',{extra:`data-id="${esc(x.colacao)}"`,rotulo:`Abrir a colação ${nomeDaColacao(x.colacao)}`})]})),'Processos de diploma por colação'):vazio('Nenhum processo de diploma.')}`;
 return `<div class="trt-linha-titulo"><h3>Colação ${esc(nomeDaColacao(s.colacao))}</h3>${botao('sair-colacao','Todas as colações')}</div><div class="fila-filtros ant-filtros">${select('situacao','Situação',[['ANDAMENTO','Em andamento'],['EXPEDIDOS','Expedidos'],['TODOS','Todos']],f.situacao)}${select('etapa','Etapa',[['','Todas'],...ETAPAS],f.etapa)}${select('atribuicao','Com quem está',ATRIBUICAO,f.atribuicao)}${busca(f.termo)}</div>${listaDe(s,true)}`;
}

// ---- Janela: para quem, para quê e o que vai acontecer ----
const FORA={COM_RESPONSAVEL:n=>`${plural(n,'pedido já tem','pedidos já têm')} responsável e ${n===1?'fica':'ficam'} como ${n===1?'está':'estão'}.`,JA_CONSULTA:n=>`${plural(n,'pedido já está liberado','pedidos já estão liberados')} para essa pessoa.`,COLACAO_COM_RESPONSAVEL:n=>`${plural(n,'pedido de colação já tem','pedidos de colação já têm')} responsável e ${n===1?'fica':'ficam'} como ${n===1?'está':'estão'}.`,COLACAO_JA_CONSULTA:n=>`${plural(n,'pedido de colação já está liberado','pedidos de colação já estão liberados')} para essa pessoa.`,NAO_ENCONTRADO:n=>`${plural(n,'pedido não foi encontrado','pedidos não foram encontrados')} e ${n===1?'fica':'ficam'} de fora.`};
export function linhasDaPrevia(p){
 const por=p.por_servico.map(x=>`${x.pedidos} de ${nomeDoServico(x.servico)}${x.abertos&&x.abertos<x.pedidos?` (${plural(x.abertos,'aberto','abertos')})`:''}`).join(', '),resto=p.total-Math.min(p.total,p.parte);
 return [p.quantidade?(p.finalidade==='CONSULTAR'?`${p.pessoa.nome} poderá ler ${plural(p.quantidade,'pedido','pedidos')} e os arquivos, sem alterar nada, até ${br(ultimoDia(p.fim))}.`:`${plural(p.quantidade,'pedido passa','pedidos passam')} a ter ${p.pessoa.nome} como responsável.`):'Nenhum pedido muda com esta escolha.',p.quantidade&&por?`Por formulário: ${por}.`:'',...p.fora.map(x=>FORA[x.motivo]?.(x.pedidos)??''),resto>0?`Vão os ${p.parte} mais antigos agora. Depois de confirmar, repita para os outros ${resto}.`:'','Situação, datas, decisões e mensagens não mudam. Ninguém recebe e-mail.'].filter(Boolean);
}
function janelaAtribuir(s){
 const j=s.janela,c=j.campos,p=j.previa,consulta=c.finalidade==='CONSULTAR';
 const pessoas=(j.pessoas??[]).map(x=>({...x,rotulo:`${x.nome}${x.eu?' (você)':''}${j.recebe===x.id?' · recebe os novos':''}${x.ausente_ate?` · fora até ${br(ultimoDia(x.ausente_ate))}`:''}`}));
 const previa=j.carregando?'<p role="status">Conferindo os pedidos…</p>':p?`<div class="ate-efeito" role="note" aria-label="O que acontece ao confirmar"><strong>Ao confirmar</strong><ul>${linhasDaPrevia(p).map(l=>`<li>${esc(l)}</li>`).join('')}</ul></div>`:'<p class="ate-nota">Escolha a pessoa para ver o que acontece.</p>';
 return janela(s,{id:'atribuir',kicker:'Pedidos anteriores',titulo:j.titulo,confirmar:p?.quantidade?`Confirmar ${plural(p.quantidade,'pedido','pedidos')}`:'Confirmar',semSalvar:!p?.quantidade,corpo:`${campo('pessoa_id','Para quem',`<select name="pessoa_id">${opcoesDePessoas(pessoas,c.pessoa_id)}</select>`)}${j.soCuidar?'':campo('finalidade','Para quê',`<select name="finalidade">${opcao('CUIDAR','Ser responsável: responde pelos pedidos',c.finalidade)}${opcao('CONSULTAR','Só consultar, com data para terminar',c.finalidade)}</select>`)}${consulta?campoData('consulta_ate','Pode consultar até',c.consulta_ate,{min:s.hoje,obrigatorio:true}):''}${j.dip?`<label class="trt-check ant-colacao"><input type="checkbox" name="com_colacao" ${c.com_colacao?'checked':''}><span>Levar junto o pedido de colação de cada pessoa</span></label>`:''}<div class="ant-previa" data-ate-parcial="previa">${previa}</div>`});
}
function janelaRetirar(s){
 const j=s.janela,n=j.itens.length;
 return janela(s,{id:'retirar',kicker:'Pedidos anteriores',titulo:j.o_que==='CONSULTA'?'Encerrar a consulta':'Retirar o responsável',confirmar:j.o_que==='CONSULTA'?'Encerrar':'Retirar',corpo:`<div class="ate-efeito"><strong>Ao confirmar</strong><ul><li>${esc(j.o_que==='CONSULTA'?`${j.pessoa} deixa de ver o pedido de ${j.nome} na hora.`:`${plural(n,'pedido fica','pedidos ficam')} sem responsável. ${n===1?'Se estiver aberto, aparece':'Os abertos aparecem'} em "Sem responsável", no painel.`)}</li><li>O histórico guarda quem esteve com ${n===1?'o pedido':'cada pedido'}.</li></ul></div>`});
}
export function renderAnteriores(s,agora=Date.now()){
 if(!s.dados)return semDados(s,'os pedidos anteriores');
 const corpo={abertos:()=>abertos(s,agora),concluidos:()=>concluidos(s),diplomas:()=>diplomas(s)}[s.aba]();
 return `<section class="panel fila-painel" aria-labelledby="ant-titulo" aria-busy="${s.carregando}"><h2 id="ant-titulo" tabindex="-1">Pedidos anteriores</h2>${avisosDaTela(s)}${abas(ABAS,s.aba,'ant',corpo,'Pedidos anteriores')}</section>${s.janela?(s.janela.tipo==='retirar'?janelaRetirar(s):janelaAtribuir(s)):''}`;
}
