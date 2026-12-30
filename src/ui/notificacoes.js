// Central de notificações do portal dos servidores.
// As tarefas saem do resumo do atendimento (só contagens e instantes, sem
// nomes): cada uma diz o que aconteceu, o que fazer e leva ao lugar certo.
import {esc} from './escape.js';

const ROTA_PEDIDOS='#/aluno/pedidos';
const ROTA_TRT='#/servidor/gerenciador-trancamento';
export const rotaTrt=estado=>ROTA_TRT+'?estado='+(['CONCLUIDO','INDEFERIDO'].includes(estado)?estado:'PENDENTE');
const ROTA_HAB='#/servidor/gerenciador-habilitacoes';
export const rotaHab=estado=>ROTA_HAB+'?estado='+(['CONCLUIDO','INDEFERIDO'].includes(estado)?estado:'PENDENTE');
const ROTA_EXC='#/servidor/gerenciador-exclusao';
export const rotaExc=estado=>ROTA_EXC+'?estado='+(estado==='CONCLUIDO'?'CONCLUIDO':'PENDENTE');
const ROTA_MIX='#/servidor/gerenciador-intercambio';
export const rotaMix=()=>ROTA_MIX;
const ROTA_TRP='#/servidor/gerenciador-trancamento-parcial';
export const rotaTrp=estado=>ROTA_TRP+'?estado='+(estado==='CONCLUIDO'?'CONCLUIDO':'PENDENTE');
// Serviços com central de tarefas: trancamento total (B1) e abertura de
// habilitações (B2). O resumo da habilitação traz servico:'HAB'.
const SERVICOS={
 TRT:{prefixo:'trt',modulo:'gerenciador-trancamento',rota:rotaTrt,um:'pedido de trancamento total',varios:'pedidos de trancamento total',fazer:'Abra o pedido, confira os dados e registre a conclusão ou indefira com o motivo.'},
 EXC:{prefixo:'exc',modulo:'gerenciador-exclusao',rota:rotaExc,sufixo:' (exclusão)',um:'pedido de exclusão de disciplinas',varios:'pedidos de exclusão de disciplinas',fazer:'Abra o pedido, faça a exclusão no Júpiter e registre cada disciplina como excluída ou indeferida.',aviso:'Avisar o resultado ao aluno'},
 TRP:{prefixo:'trp',modulo:'gerenciador-trancamento-parcial',rota:rotaTrp,sufixo:' (trancamento parcial)',um:'pedido de trancamento parcial',varios:'pedidos de trancamento parcial',fazer:'Abra o pedido, faça o trancamento no Júpiter na ordem de preferência e registre cada disciplina como trancada ou indeferida.',aviso:'Avisar o resultado ao aluno'},
 HAB:{prefixo:'hab',modulo:'gerenciador-habilitacoes',rota:rotaHab,um:'pedido de abertura de habilitação',varios:'pedidos de abertura de habilitação',fazer:'Abra o pedido, abra o programa no Júpiter e registre a conclusão ou indefira com o motivo.'},
 MIX:{prefixo:'mix',modulo:'gerenciador-intercambio',rota:()=>ROTA_MIX,um:'disciplina pendente de matrícula de intercambista',varios:'disciplinas pendentes de matrícula de intercambista',fazer:'Abra o card, decida cada disciplina e salve. O aviso ao aluno sai na mesma gravação.'},
};
// Filas por pessoa (etapa 1B): o que está com a pessoa, por serviço, e, para a
// chefia, o que ainda não tem responsável. Só números; nada de um colega.
const NOMES_DA_FILA={TRT:['trancamento total','gerenciador-trancamento'],TRP:['trancamento parcial','gerenciador-trancamento-parcial'],EXC:['exclusão de disciplinas','gerenciador-exclusao'],HAB:['abertura de habilitação','gerenciador-habilitacoes'],MIX_INC:['intercambistas, inclusão','gerenciador-intercambio'],MIX_EXC:['intercambistas, exclusão','gerenciador-intercambio'],BUSP:['2ª via do BUSP','gerenciador-busp'],'BUSP.FINANCEIRO':['BUSP, etapa da Contabilidade','painel-financeiro'],COL:['colação de grau','diplomas'],DIP:['processos de diploma','diplomas'],'SOL.IDENTIFICACAO':['identificação a conferir','pessoas'],'CHA.*':['outros assuntos','gerenciador-chamados']};
// Os assuntos dos chamados contam juntos: a chefia cria quantos quiser.
export function juntarAssuntos(lista,campos){
 const saida=[];let todos=null;
 for(const x of lista??[]){if(!/^CHA\./.test(x.servico)){saida.push(x);continue;}if(!todos){todos={...x,servico:'CHA.*'};saida.push(todos);continue;}for(const c of campos)todos[c]=(todos[c]??0)+(x[c]??0);if(x.mais_antigo&&(!todos.mais_antigo||x.mais_antigo<todos.mais_antigo))todos.mais_antigo=x.mais_antigo;}
 return saida;
}
export function tarefasDaFila({minha,painel}={},{agora=Date.now()}={}){
 const desde=iso=>iso?`O mais antigo chegou ${haQuanto(iso,agora)} (${dataCurta(iso)}).`:'',livre=painel?.sem_responsavel,t=[];
 if(livre?.fazer>0)t.push({id:'fila-livre',modulo:'central-notificacoes',nivel:'atencao',quantidade:livre.fazer,pedidos:livre.fazer,novo:false,titulo:livre.fazer===1?'1 pedido sem responsável':`${livre.fazer} pedidos sem responsável`,detalhe:`${desde(livre.mais_antigo)} Diga quem vai atender.`.trim(),acao:'Abrir o painel do setor',rota:'#/servidor/central-notificacoes?ver=painel'});
 // Só a administração recebe: o setor parou de ter quem distribua (G-21).
 for(const sigla of minha?.sem_chefia??[])t.push({id:'sem-chefia-'+sigla,modulo:'cargos',nivel:'atencao',quantidade:1,pedidos:0,novo:false,titulo:`${sigla} está sem chefia em exercício`,detalhe:'Os pedidos novos esperam em "Sem responsável". Indique a chefia ou distribua você, no painel do setor.',acao:'Abrir Cargos',rota:'#/servidor/cargos'});
 for(const x of juntarAssuntos(minha?.por_servico,['fazer'])){const [nome,modulo]=NOMES_DA_FILA[x.servico]??[x.servico,'central-notificacoes'];t.push({id:'fila-'+x.servico,modulo,nivel:'acao',quantidade:x.fazer,pedidos:x.fazer,novo:false,titulo:`${x.fazer} ${x.fazer===1?'pedido':'pedidos'} para você: ${nome}`,detalhe:desde(x.mais_antigo),acao:'Abrir a minha fila',rota:'#/servidor/central-notificacoes?ver=minha&servico='+x.servico});}
 const envios=tarefasDosEnvios(minha?.envios,{agora}),parado=x=>x.id==='envio-parado';
 return [...envios.filter(parado),...t,...envios.filter(x=>!parado(x))];
}
// E-mails (etapa 1B): a fila parada, que atrasa todos os avisos, e o que não
// chegou nos pedidos que a pessoa atende ou chefia. Não são pedidos na fila, por
// isso não entram nos números do menu.
export function tarefasDosEnvios(e,{agora=Date.now()}={}){
 const t=[],juntar=(id,quantidade,titulo,detalhe,acao='',rota='',nivel='atencao')=>t.push({id,modulo:'central-notificacoes',nivel,quantidade,pedidos:0,novo:false,titulo,detalhe,acao,rota});
 if(e?.parado_desde)juntar('envio-parado',1,'Os e-mails do portal estão parados',`O mais antigo espera ${haQuanto(e.parado_desde,agora)} (${dataCurta(e.parado_desde)}). O atendimento continua normal, e os avisos saem quando o envio voltar.`);
 for(const x of juntarAssuntos(e?.servicos,['falhas','sem_aviso'])){
  const [nome,modulo]=NOMES_DA_FILA[x.servico]??[x.servico,'central-notificacoes'],sv=SERVICOS[x.servico.split('_')[0]],falhas=inteiro(x.falhas),sem=inteiro(x.sem_aviso),busp=x.servico==='BUSP';
  if(falhas)juntar('aviso-falhou-'+x.servico,falhas,`${falhas===1?'1 pedido com e-mail que não chegou':`${falhas} pedidos com e-mail que não chegou`}: ${nome}`,x.servico==='DIP'?'Aviso ou documento que falhou. Confira na ficha do processo antes de pedir outro.':x.servico==='CHA.*'?'No pedido, aparece “O e-mail não saiu”. A mensagem continua no portal. Tente de novo por lá.':'No pedido, o aviso aparece como "Não enviado" ou "Envio não confirmado". Confira o contato e envie de novo.','Abrir os pedidos',sv?sv.rota(x.falhas_estado):'#/servidor/'+modulo);
  if(sem)juntar('sem-aviso-'+x.servico,sem,busp?`${sem===1?'1 cartão emitido':`${sem} cartões emitidos`} sem aviso de retirada: ${nome}`:`${sem===1?'1 pedido concluído':`${sem} pedidos concluídos`} sem aviso a quem pediu: ${nome}`,busp?'Abra o pedido em Aguardando aviso e avise o aluno da retirada.':'Abra o pedido em Concluídos e avise quem pediu. Conta os últimos 30 dias.','Avisar',sv?sv.rota('CONCLUIDO'):'#/servidor/'+modulo,'acao');
 }
 if(e?.portal>0)juntar('envios-do-portal',e.portal,`${e.portal===1?'1 e-mail do portal não saiu':`${e.portal} e-mails do portal não saíram`} nos últimos 7 dias`,'Conta recibos e avisos de todos os setores. Só a administração vê este número.');
 return t;
}
const plural=(n,um,varios)=>`${n} ${n===1?um:varios}`;
const inteiro=v=>Number.isInteger(v)&&v>=0?v:0;

export function haQuanto(iso,agora=Date.now()){
 const t=Date.parse(iso??'');if(!Number.isFinite(t))return '';
 const min=Math.max(0,Math.floor((agora-t)/60000));
 if(min<2)return 'agora há pouco';
 if(min<60)return `há ${min} minutos`;
 const h=Math.floor(min/60);if(h<24)return h===1?'há 1 hora':`há ${h} horas`;
 const d=Math.floor(h/24);return d===1?'há 1 dia':`há ${d} dias`;
}
export const dataCurta=iso=>{const t=Date.parse(iso??'');return Number.isFinite(t)?new Date(t).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';};

// Tarefas de um serviço, da mais urgente para a informativa.
// nivel: 'acao' (cabe à equipe agir) ou 'atencao' (algo impede o trabalho).
// Cada tarefa da equipe diz quantos pedidos pendentes representa (pedidos):
// é o que o selo do avatar, o menu e o "Para fazer" somam, iguais à fila da
// Central (decisão de 16/12/2026). Tarefas que não são pedidos na fila
// (e-mail não entregue, concluído sem aviso, processos em andamento) ficam
// listadas, com pedidos:0.
export function tarefasAtendimento(r,opcoes={}){return tarefasDoResumo(r,opcoes).map(x=>({...x,pedidos:x.pedidos??0}));}
function tarefasDoResumo(r,{visto=null,agora=Date.now()}={}){
 if(r?.servico==='COL')return [
  [r.pendentes,'col-processos','Processos de colação aguardam conferência','Abra as fichas e prossiga pelas quatro etapas.',''],
  [r.identificacoes,'col-identificacoes','Pedidos de colação aguardam identificação','Abra o pedido em Diplomas e confira a identificação com a permissão de edição de Pessoas.','?aba=pedidos&estado=AGUARDANDO_IDENTIFICACAO'],
  [r.bloqueados,'col-bloqueados','Pedidos de colação têm encaminhamento bloqueado','Abra Pedidos recebidos para conferir o bloqueio e resolver a vinculação.','?aba=pedidos&estado=BLOQUEADO'],
  [r.falhas,'col-falhas','Tarefas de documentos ou avisos falharam','Confira a situação da tarefa na ficha antes de solicitar outra versão ou envio.',''],
 ].filter(([n])=>Number.isInteger(n)&&n>0).map(([n,id,titulo,detalhe,consulta])=>({id,modulo:'diplomas',nivel:'acao',quantidade:n,pedidos:['col-identificacoes','col-bloqueados'].includes(id)?n:0,novo:false,titulo:n+' — '+titulo,detalhe,acao:'Conferir pendências',rota:'#/servidor/diplomas'+consulta}));
 // 2ª via do BUSP (B8): o resumo traz contagens por etapa (BUSP.PEDIDOS.LISTAR com resumo).
 // Contabilidade: pedidos de perda/extravio que esperam recibo e recolhimento (BUSP.FINANCEIRO.LISTAR).
 if(r?.servico==='BUSP_FIN'){const n=inteiro(r.total);return n?[{id:'busp-financeiro',modulo:'painel-financeiro',nivel:'acao',quantidade:n,pedidos:n,novo:false,titulo:n===1?'1 pedido de 2ª via do BUSP aguarda a Contabilidade':`${n} pedidos de 2ª via do BUSP aguardam a Contabilidade`,detalhe:'Perda ou extravio: gere o Pix, anexe o recibo e o recolhimento e confirme no Painel do BUSP.',acao:'Abrir o Painel do BUSP',rota:'#/servidor/painel-financeiro'}]:[];}
 if(r?.servico==='BUSP')return [
  [r.analise,'busp-analise','pedido de 2ª via do BUSP aguarda análise','pedidos de 2ª via do BUSP aguardam análise','Abra o pedido, confira o boletim e emita no Júpiter ou cancele com o motivo.','Analisar'],
  [r.emissao,'busp-emissao','pedido de 2ª via do BUSP aguarda emissão','pedidos de 2ª via do BUSP aguardam emissão','A Contabilidade confirmou o pagamento. Emita no Júpiter e marque como emitido.','Emitir'],
  [r.sem_aviso,'busp-sem-aviso','2ª via emitida sem aviso de retirada','2ª vias emitidas sem aviso de retirada','Abra o pedido em Aguardando aviso e avise o aluno da retirada.','Avisar'],
 ].filter(([n])=>Number.isInteger(n)&&n>0).map(([n,id,um,varios,detalhe,acao])=>({id,modulo:'gerenciador-busp',nivel:'acao',quantidade:n,pedidos:id==='busp-sem-aviso'?0:n,novo:false,titulo:`${n} ${n===1?um:varios}`,detalhe,acao,rota:'#/servidor/gerenciador-busp'}));
 if(!r||!Number.isInteger(r.pendentes))return [];
 const sv=SERVICOS[r.servico]??SERVICOS.TRT,id=x=>sv.prefixo+'-'+x;
 const t=[],pend=inteiro(r.pendentes),semId=Math.min(pend,inteiro(r.pendentes_sem_identificacao)),semAviso=inteiro(r.concluidos_sem_aviso),falhas=inteiro(r.avisos_nao_entregues);
 if(pend){
  const quando=r.pendente_mais_antigo_em?`O ${pend===1?'pedido chegou':'mais antigo chegou'} ${haQuanto(r.pendente_mais_antigo_em,agora)} (${dataCurta(r.pendente_mais_antigo_em)}).`:'';
  // Intercambistas contam disciplinas no título; na fila, cada pedido é um card.
  t.push({id:id('pendentes'),modulo:sv.modulo,nivel:'acao',quantidade:pend,pedidos:r.servico==='MIX'?inteiro(r.pedidos_pendentes):pend,
   novo:Boolean(visto&&r.pendente_mais_recente_em&&r.pendente_mais_recente_em>visto),
   titulo:pend===1?`1 ${sv.um} aguarda atendimento`:`${pend} ${sv.varios} aguardam atendimento`,
   detalhe:`${quando} ${sv.fazer}`.trim(),
   acao:pend===1?'Atender o pedido':'Atender a partir do mais antigo',rota:sv.rota('PENDENTE')});
 }
 if(semId)t.push({id:id('identificacao'),modulo:sv.modulo,nivel:'atencao',quantidade:semId,
  titulo:`${plural(semId,'pedido precisa','pedidos precisam')} da identificação conferida${sv.prefixo==='hab'?' (habilitação)':sv.sufixo??''}`,
  detalhe:'Enquanto a identificação não for confirmada, não dá para concluir nem indeferir. A conferência fica no fim da página do gerenciador, para quem tem permissão de edição em Pessoas.',
  acao:'Conferir a identificação',rota:sv.rota('PENDENTE')});
 if(falhas)t.push({id:id('avisos-falhos'),modulo:sv.modulo,nivel:'atencao',quantidade:falhas,
  titulo:(falhas===1?'1 e-mail ao aluno não foi entregue':`${falhas} e-mails a alunos não foram entregues`)+(sv.prefixo==='hab'?' (habilitação)':sv.sufixo??''),
  detalhe:'No pedido, o aviso aparece como "Não enviado" ou "Envio não confirmado". Confira o contato e envie de novo.',
  acao:'Abrir os pedidos',rota:sv.rota(r.avisos_nao_entregues_estado)});
 if(semAviso)t.push({id:id('sem-aviso'),modulo:sv.modulo,nivel:'acao',quantidade:semAviso,
  titulo:(semAviso===1?'1 atendimento concluído sem aviso ao aluno':`${semAviso} atendimentos concluídos sem aviso ao aluno`)+(sv.prefixo==='hab'?' (habilitação)':sv.sufixo??''),
  detalhe:`Abra o pedido em Concluídos e use "${sv.prefixo==='hab'?'Avisar que a habilitação foi aberta':sv.aviso??'Avisar que o pedido foi atendido'}". Conta os últimos 30 dias.`,
  acao:'Ver concluídos',rota:sv.rota('CONCLUIDO')});
 return t;
}
// Equipe: soma os pedidos pendentes (a conferência de identificação é um
// subconjunto deles e vem com pedidos:0). Aluno: soma as novidades.
const contagem=x=>x.pedidos??x.quantidade;
export const totalTarefas=tarefas=>tarefas.reduce((n,x)=>n+contagem(x),0);
export function totalPorModulo(tarefas){const m={};for(const x of tarefas){const n=contagem(x);if(n)m[x.modulo]=(m[x.modulo]??0)+n;}return m;}

// Sem lugar para abrir (e-mails parados), o item é só um aviso.
export function itemTarefa(x,extra=''){
 const [abre,fecha]=x.rota?[`<a href="${esc(x.rota)}" ${extra}>`,'</a>']:['<div>','</div>'];
 return `<li class="notif-item notif-${x.nivel}">${abre}<span class="notif-marca" aria-hidden="true"></span><span class="notif-texto"><strong>${esc(x.titulo)}${x.novo?' <span class="notif-novo">Novo</span>':''}</strong><small>${esc(x.detalhe)}</small>${x.acao?`<span class="notif-acao">${esc(x.acao)} →</span>`:''}</span>${fecha}</li>`;
}

// Seção do popup do perfil. No aluno, "Novidades"; na equipe, "Para fazer".
// O popup mostra só as três primeiras; o restante fica na Central de
// notificações (equipe) ou em Meus pedidos (aluno), para não rolar o popup.
export const LIMITE_POPUP=3;
export function renderCentralConta(n){
 if(!n?.ativo)return '';
 const aluno=n.publico==='ALUNO',tarefas=n.tarefas??[],total=totalTarefas(tarefas);
 const vazio=aluno?'<p class="notif-vazio"><strong>Nenhuma novidade</strong><small>Quando o Serviço de Graduação responder um pedido seu, o aviso aparece aqui.</small></p>':`<p class="notif-vazio notif-em-dia"><strong>Tudo em dia</strong><small>${n.filas?'Nenhum pedido espera por você agora.':'Nenhum pedido aguarda a equipe agora.'}</small></p>`;
 const corpo=n.erro&&!n.resumo?`<p class="notif-vazio" role="alert">${esc(n.erro)}</p>`:n.carregando&&!n.resumo?`<p class="notif-vazio" role="status">${aluno?'Consultando seus pedidos…':'Consultando o que precisa de você…'}</p>`:tarefas.length?`<ul class="notif-lista">${tarefas.slice(0,LIMITE_POPUP).map(x=>itemTarefa(x,'data-notif-link')).join('')}</ul>`:vazio;
 const resto=tarefas.length-Math.min(tarefas.length,LIMITE_POPUP);
 const verTodas=aluno?(resto?`<a class="notif-ver-todas" href="${ROTA_PEDIDOS}" data-notif-link>Ver mais ${resto} em Meus pedidos →</a>`:''):`<a class="notif-ver-todas" href="#/servidor/central-notificacoes" data-notif-link>${resto?`Ver todas (${tarefas.length}) na ${n.filas?'Central de atendimento':'Central de notificações'}`:`Abrir a ${n.filas?'Central de atendimento':'Central de notificações'}`} →</a>`;
 const quando=n.resumo?.atualizado_em?`Atualizado às ${esc(new Date(n.resumo.atualizado_em).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'}))}`:'';
 return `<section class="notif-central" aria-labelledby="notif-titulo"><header class="notif-cabeca"><h2 id="notif-titulo">${aluno?'Novidades':'Para fazer'}${total?` <span class="notif-total">${total}</span>`:''}</h2><button type="button" class="notif-atualizar" data-notif="atualizar" aria-disabled="${Boolean(n.carregando)}">${n.carregando?'Atualizando…':'Atualizar'}</button></header>${corpo}${verTodas}${quando?`<p class="notif-rodape">${quando}${n.resumo?.ensaio&&!aluno?' · ensaio de apresentação':''}</p>`:''}</section>`;
}

// Bloco "O que precisa de você" do Painel dos Servidores.
export function renderTarefasPainel(tarefas){
 if(!tarefas.length)return '<div class="notif-painel notif-painel-vazio"><strong>Tudo em dia</strong><span>Nenhum pedido aguarda a equipe agora.</span></div>';
 return `<div class="notif-painel"><h3>O que precisa de você</h3><ul class="notif-lista">${tarefas.map(x=>itemTarefa(x)).join('')}</ul></div>`;
}

// Próximo passo de um pedido aberto no gerenciador do Trancamento total
// (fechamento com aviso opcional, revisão de UX de 16/12/2026).
export function proximoPassoTrt(f,{editar=true}={}){
 if(!f)return null;
 const avisos=f.avisos??[],ultimo=avisos.at(-1),falhou=['FALHOU','ENVIO_INCERTO','FALHA_DEFINITIVA'].includes(ultimo?.estado);
 const atendido=avisos.some(a=>a.finalidade==='AVISO_CONCLUSAO');
 if(!editar)return {nivel:'info',texto:'Seu acesso permite consultar este pedido. O atendimento é feito por quem tem permissão de edição.'};
 if(f.estado==='PENDENTE'&&f.identificacao!=='CONFIRMADA')return {nivel:'atencao',texto:'A identificação deste pedido ainda não foi confirmada. Enquanto isso, não dá para concluir nem indeferir. A conferência fica no quadro “Pedidos aguardando identificação”, no fim desta página, para quem tem permissão de edição em Pessoas.'};
 if(f.estado==='PENDENTE')return {nivel:'acao',texto:'Efetive o trancamento conforme o procedimento da equipe. Depois escolha Deferir ou Indeferir em "Atendimento", decida se o aluno recebe e-mail e clique em Salvar.'};
 if(falhou)return {nivel:'atencao',texto:'O último e-mail ao aluno não foi entregue. Confira o contato e envie de novo pela aba "E-mails".'};
 if(f.estado==='CONCLUIDO'&&!f.ensaio&&!atendido)return {nivel:'feito',texto:'Pedido deferido sem aviso por e-mail. Se quiser avisar o aluno agora, use o botão abaixo.',botaoAviso:true};
 if(f.estado==='INDEFERIDO')return {nivel:'feito',texto:f.ensaio?'Pedido de ensaio indeferido. Nenhum e-mail é enviado no ensaio.':'Pedido indeferido. Reabra só se a decisão mudar.'};
 return {nivel:'feito',texto:f.ensaio?'Ensaio concluído. Pedidos de ensaio não enviam e-mail.':'Conclusão registrada. Reabra só para corrigir um engano: a nova conclusão passa a valer como data de conclusão.'};
}

// Portal do aluno: novidades dos próprios pedidos (atendido ou indeferido).
// Sem visita registrada, mostra as decisões dos últimos 30 dias.
const JANELA_ALUNO=30*24*3600*1000;
const DECISAO={CONCLUIDO:{titulo:'Seu pedido de trancamento total foi atendido',detalhe:'O Serviço de Graduação registrou o atendimento em',acao:'Ver o pedido'},INDEFERIDO:{titulo:'Seu pedido de trancamento total foi indeferido',detalhe:'O Serviço de Graduação registrou a decisão em',acao:'Ver o motivo'}};
const DECISAO_HAB={CONCLUIDO:{...DECISAO.CONCLUIDO,titulo:'Seu pedido de abertura de habilitação foi atendido'},INDEFERIDO:{...DECISAO.INDEFERIDO,titulo:'Seu pedido de abertura de habilitação foi indeferido'}};
const DECISAO_EXC={CONCLUIDO:{titulo:'Seu pedido de exclusão de disciplinas foi analisado',detalhe:'O Serviço de Graduação registrou o resultado em',acao:'Ver o resultado'}};
const DECISAO_TRP={CONCLUIDO:{titulo:'Seu pedido de trancamento parcial foi analisado',detalhe:'O Serviço de Graduação registrou o resultado em',acao:'Ver o resultado'}};
const DECISAO_COL={CONCLUIDO:{...DECISAO.CONCLUIDO,titulo:'Seu pedido de colação de grau foi atendido'}};
const DECISAO_MIX={CONCLUIDO:{titulo:'Seu pedido de disciplinas foi analisado / Your course request was reviewed',detalhe:'O Serviço de Graduação registrou o resultado em',acao:'Ver o resultado'}};
const POR_SERVICO={HAB:DECISAO_HAB,EXC:DECISAO_EXC,TRP:DECISAO_TRP,COL:DECISAO_COL,MIX:DECISAO_MIX};
const decisao=p=>(POR_SERVICO[p.servico]??DECISAO)[p.estado]??DECISAO[p.estado];
export function novidadesAluno(c,{visto=null,agora=Date.now()}={}){
 const desde=visto??new Date(agora-JANELA_ALUNO).toISOString();
 return (c?.pedidos??[]).filter(p=>DECISAO[p.estado]&&p.alterado_em&&p.alterado_em>desde)
  .sort((a,b)=>b.alterado_em.localeCompare(a.alterado_em))
  .map(p=>({id:'aluno-'+p.id,modulo:'pedidos',nivel:p.estado==='INDEFERIDO'?'atencao':'acao',quantidade:1,novo:false,
   titulo:decisao(p).titulo,detalhe:`${decisao(p).detalhe} ${dataCurta(p.alterado_em)} (${haQuanto(p.alterado_em,agora)}).`,acao:decisao(p).acao,rota:ROTA_PEDIDOS}));
}
export const ultimaDecisaoAluno=c=>(c?.pedidos??[]).filter(p=>DECISAO[p.estado]&&p.alterado_em).map(p=>p.alterado_em).sort().at(-1)??null;
