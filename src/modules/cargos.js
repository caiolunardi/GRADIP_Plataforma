import {esc} from '../ui/escape.js';
import {trtConfig} from './trancamento-total.js';
import {filas,chaveDasFilas} from './filas-estado.js';
import {haQuanto} from '../ui/notificacoes.js';
import {nomeDoServico as nomeNaFila} from '../ui/filas.js';
import {criarTelaAte,mensagem,avisosDaTela,semDados,janela,avisoDaEtapa,abas,tabela,vazio,botao,campo,campoData,opcao,opcoesDePessoas,efeito,selo,seloDoCargo,alertaDoCargo,historico,periodo,dataBr,dataHora,diaDe,ultimoDia,br,inicioEscolhido,inicioEditado,inicioDoDia,fimDoDia} from '../ui/ate.js';

// Cargos (chamados, etapa 1A): tela da administração do portal. Define a
// chefia de cada setor, o setor que cuida de cada serviço, os pareceristas e
// as autorizações, e mostra o que a regra nova mudaria. Nada aqui dá ou tira
// acesso a pedido.
export const cargosHost=()=>'<section data-cargos-host aria-label="Cargos"><p role="status">Carregando os cargos…</p></section>';
const ABAS=[['chefias','Chefias'],['servicos','Setor de cada serviço'],['pareceristas','Pareceristas'],['autorizacoes','Autorizações'],['observacao','Observação'],['historico','Histórico']];
// A aba das filas só existe com a segunda chave do Worker (etapa 1B).
const abasDaTela=()=>chaveDasFilas()?[...ABAS.slice(0,4),['filas','Filas por pessoa'],...ABAS.slice(4)]:ABAS;
const MUDAR_SETOR=()=>filas().ligada?'Os pedidos abertos vão junto: ficam com quem está, se a pessoa também atende no setor novo, ou vão para "Sem responsável" dele.':'Os pedidos continuam onde estão.';
const ACESSO=()=>filas().ligada?'A chefia vê e distribui todos os pedidos do setor.':'O acesso aos pedidos não muda para ninguém.';
const abertas=l=>l.filter(x=>x.situacao!=='ENCERRADA');
const doSetor=(d,u)=>d.pessoas.filter(p=>p.setores.includes(u));
const hojeDe=d=>diaDe(d.agora);
const amanhaDe=d=>diaDe(fimDoDia(hojeDe(d)));
const nomeDoServico=d=>c=>d.servicos.find(s=>s.codigo===c)?.nome??c;

// ---- Chefias ----
function linhaDeChefia(u,c,d){
 const subs=abertas(d.chefias).filter(x=>x.papel==='SUBSTITUTA'&&x.titular_chefia_id===c.id);
 return {atributos:`data-chefia="${esc(c.id)}"`,celulas:[`${esc(u.sigla)}<small>${esc(u.nome)}</small>`,
  `<strong>${esc(c.pessoa??'Pessoa retirada do cadastro')}</strong><small>${esc(c.nome??'')}</small>${alertaDoCargo(c)}${subs.map(x=>`<small>Substituição: ${esc(x.pessoa)}, ${esc(periodo(x.inicio,x.fim))}</small>${alertaDoCargo(x)}`).join('')}`,
  esc(periodo(c.inicio,c.fim)),seloDoCargo(c),
  `${botao('editar-chefia','Mudar',{extra:`data-id="${esc(c.id)}"`,rotulo:`Mudar a chefia de ${u.sigla}`})} ${botao('encerrar-chefia','Encerrar',{extra:`data-id="${esc(c.id)}"`,rotulo:`Encerrar a chefia de ${u.sigla}`})}`]};
}
function chefias(d){
 const titulares=abertas(d.chefias).filter(c=>c.papel==='TITULAR');
 const linhas=u=>{const lista=titulares.filter(c=>c.unidade_id===u.id).sort((a,b)=>a.inicio.localeCompare(b.inicio));
  const definir=(texto)=>botao('nova-chefia',texto,{extra:`data-id="${esc(u.id)}"`,rotulo:`${texto} de ${u.sigla}`});
  if(!lista.length)return [{atributos:`data-setor="${esc(u.sigla)}"`,celulas:[`${esc(u.sigla)}<small>${esc(u.nome)}</small>`,`Sem chefia${u.servicos&&!u.precisa_chefia?'<small>Qualquer pessoa do setor atende. Os pedidos não dependem de chefia.</small>':u.servicos?`<small class="ate-alerta">Recebe ${u.servicos===1?'1 tipo de pedido':u.servicos+' tipos de pedido'}. ${filas().ligada?'Sem chefia, ninguém distribui os pedidos.':'A próxima etapa exige chefia aqui.'}</small>`:''}`,'','',definir('Definir chefia')]}];
  const r=lista.map(c=>linhaDeChefia(u,c,d));
  if(!lista.some(c=>!c.fim)){r.at(-1).celulas[4]+=' '+definir('Programar a próxima chefia');}
  return r;};
 const cols=['Setor','Chefia','Período','Situação',''];
 const comPedido=d.setores.filter(u=>u.servicos||titulares.some(c=>c.unidade_id===u.id)),outros=d.setores.filter(u=>!comPedido.includes(u));
 const passadas=d.chefias.filter(c=>c.situacao==='ENCERRADA');
 return `<p class="ate-nota">A chefia configura os destinos, os prazos, os afastamentos e a própria substituição do setor dela. ${filas().ligada?'Ela também vê e distribui todos os pedidos do setor.':'O cargo não muda o acesso aos pedidos.'}</p>
 ${comPedido.length?tabela(cols,comPedido.flatMap(linhas),'Chefia dos setores que recebem pedidos'):vazio('Nenhum setor recebe pedidos ainda. Defina o setor de cada serviço na aba ao lado.')}
 ${outros.length?`<details class="ate-mais"><summary>Outros setores (${outros.length})</summary>${tabela(cols,outros.flatMap(linhas),'Chefia dos outros setores')}</details>`:''}
 ${passadas.length?`<details class="ate-mais"><summary>Cargos encerrados (${passadas.length})</summary>${tabela(['Setor','Pessoa','Período','Cargo'],passadas.map(c=>({celulas:[esc(d.setores.find(u=>u.id===c.unidade_id)?.sigla??'Setor desativado'),esc(c.pessoa??''),`de ${esc(dataHora(c.inicio))} a ${esc(dataHora(c.fim))}`,c.papel==='TITULAR'?'Chefia':'Substituição']})),'Cargos encerrados')}</details>`:''}`;
}
function janelaChefia(s){
 const d=s.dados,j=s.janela,v=j.campos,c=j.tipo==='editar-chefia'?d.chefias.find(x=>x.id===j.id):null,u=d.setores.find(x=>x.id===(c?.unidade_id??j.unidade));
 const programada=c?.situacao==='PROGRAMADA',pessoas=u?doSetor(d,u.id):[];
 const quem=c?c.pessoa:pessoas.find(p=>p.id===v.pessoa)?.nome;
 const inicio=inicioEditado(c,v)??(c?diaDe(c.inicio):hojeDe(d)),fim=v.fim??(c?ultimoDia(c.fim):'');
 // Substituição que ficaria antes da chefia: o servidor recusa, e a tela avisa antes.
 const antes=programada&&inicio?abertas(d.chefias).filter(x=>x.titular_chefia_id===c.id&&inicio>diaDe(c.inicio)&&x.inicio<inicioDoDia(inicio)):[];
 const cortadas=c?abertas(d.chefias).filter(x=>x.titular_chefia_id===c.id&&fim&&x.fim>fimDoDia(fim)):[];
 return janela(s,{id:'chefia',kicker:'Chefias',titulo:c?`Mudar a chefia de ${u?.sigla??''}`:`Definir a chefia de ${u?.sigla??''}`,subtitulo:c?`${c.pessoa}. Gravado agora: ${periodo(c.inicio,c.fim)}.`:u?.nome??'',confirmar:c?'Salvar mudança':'Definir chefia',
  corpo:`${c?'':campo('pessoa','Pessoa',`<select name="pessoa" aria-label="Pessoa" required>${opcoesDePessoas(pessoas,v.pessoa)}</select>`,pessoas.length?'Aparece quem tem vínculo ativo de servidor ou docente neste setor. O vínculo é cadastrado em Comunidade IPUSP.':'Ninguém tem vínculo ativo neste setor. Cadastre o vínculo em Comunidade IPUSP.')}
  ${campo('nome','Nome do cargo',`<input name="nome" aria-label="Nome do cargo" value="${esc(v.nome??c?.nome??`Chefia de ${u?.sigla??''}`)}" required minlength="2" maxlength="80">`)}
  ${campoData('inicio','Começa em',inicio,{min:c?(programada?amanhaDe(d):''):hojeDe(d),obrigatorio:true,travado:Boolean(c)&&!programada,dica:c&&!programada?'Já começou, então não muda mais.':c?'De amanhã em diante. Para começar hoje, encerre este cargo e defina outro.':'Hoje vale a partir de agora.'})}
  ${campoData('fim','Último dia (opcional)',fim,{min:hojeDe(d),dica:'Sem data, vale até você encerrar.'})}
  ${efeito(antes.length?[`Deste jeito não dá para salvar: a substituição de ${antes.map(x=>`${x.pessoa} começa em ${dataBr(x.inicio)}`).join(' e a de ')}, antes do novo início da chefia.`,'Mude ou encerre a substituição em Serviços e destinos e depois mude o início aqui.']:[`${quem??'A pessoa escolhida'} ${c?'continua':'fica'} na chefia de ${u?.sigla??''}, ${fim?`de ${br(inicio)} a ${br(fim)}`:`a partir de ${br(inicio)}, sem data para terminar`}.`,cortadas.length?`A substituição de ${cortadas.map(x=>x.pessoa).join(' e ')} termina junto com a chefia.`:'',ACESSO()])}`});
}

// ---- Setor de cada serviço ----
function servicos(s){
 const d=s.dados;
 return `<p class="ate-nota">O setor escolhido é o que configura o destino e o prazo daquele tipo de pedido. Mudar aqui vale a partir da hora em que você salvar. ${MUDAR_SETOR()} O que o setor anterior configurou fica guardado.</p>
 ${tabela(['Tipo de pedido','Setor responsável','Vale desde',''],d.servicos.map(x=>{const novo=s.setores[x.codigo],mudou=novo&&novo!==x.unidade_id;
  return {atributos:`data-servico-linha="${esc(x.codigo)}"`,celulas:[esc(x.nome),`<select id="ate-setor-${esc(x.codigo)}" data-ate-campo="setor" data-servico="${esc(x.codigo)}" aria-label="Setor responsável por ${esc(x.nome)}">${d.setores.map(u=>opcao(u.id,`${u.sigla} · ${u.nome}`,novo??x.unidade_id??'')).join('')}${x.unidade_id?'':opcao('','Sem setor',novo??'')}</select>${mudou?`<small>Gravado agora: ${esc(d.setores.find(u=>u.id===x.unidade_id)?.sigla??'sem setor')}</small>`:''}`,
   x.inicial?'Valor inicial do portal':esc(dataHora(x.inicio)),`<button type="button" class="btn btn-primary btn-compact" data-ate="salvar-setor" data-servico="${esc(x.codigo)}" aria-label="Salvar o setor de ${esc(x.nome)}" ${mudou?'':'disabled'}>Salvar</button>`]};}),'Setor responsável por cada tipo de pedido')}`;
}

// ---- Pareceristas ----
const CONDICAO={TITULAR:'Titular',SUBSTITUTA:'Substituição'};
function pareceristas(d){
 const lista=d.pareceristas,vivas=abertas(lista),velhas=lista.filter(x=>x.situacao==='ENCERRADA');
 const linha=x=>({atributos:`data-parecerista="${esc(x.id)}"`,celulas:[`<strong>${esc(x.pessoa??'Pessoa retirada do cadastro')}</strong><small>${esc(d.orgaos.find(o=>o.codigo===x.orgao)?.nome??x.orgao)}</small>`,`${CONDICAO[x.condicao]}${x.titular?`<small>de ${esc(x.titular)}</small>`:''}`,esc(periodo(x.inicio,x.fim)),`${selo(x.situacao)}${x.afastada_inicio?`<small>Em afastamento ${esc(periodo(x.afastada_inicio,x.afastada_fim))}</small>`:''}`,
  x.situacao==='ENCERRADA'?'':`${botao('editar-parecerista','Mudar',{extra:`data-id="${esc(x.id)}"`,rotulo:`Mudar o cadastro de ${x.pessoa}`})} ${botao('encerrar-parecerista','Encerrar',{extra:`data-id="${esc(x.id)}"`,rotulo:`Encerrar o cadastro de ${x.pessoa}`})}`]});
 const cols=['Pessoa','Condição','Período','Situação',''];
 return `<div class="ate-topo"><p class="ate-nota">Aqui fica só o cadastro de quem poderá dar parecer. O pedido de parecer chega numa etapa seguinte. O parecer vai para a equipe, e só a equipe responde a quem pediu. Ser parecerista não dá acesso a nenhum pedido.</p><button type="button" class="btn btn-primary" data-ate="novo-parecerista">Cadastrar parecerista</button></div>
 ${vivas.length?tabela(cols,vivas.map(linha),'Pareceristas em vigor ou programados'):vazio('Nenhum parecerista cadastrado.')}${velhas.length?`<details class="ate-mais"><summary>Encerrados (${velhas.length})</summary>${tabela(cols,velhas.map(linha),'Pareceristas encerrados')}</details>`:''}`;
}
function janelaParecerista(s){
 const d=s.dados,j=s.janela,v=j.campos,x=j.tipo==='editar-parecerista'?d.pareceristas.find(p=>p.id===j.id):null,programada=x?.situacao==='PROGRAMADA';
 const orgao=v.orgao??x?.orgao??d.orgaos[0]?.codigo,condicao=v.condicao??x?.condicao??'TITULAR',inicio=inicioEditado(x,v)??(x?diaDe(x.inicio):hojeDe(d)),fim=v.fim??(x?ultimoDia(x.fim):'');
 const titulares=abertas(d.pareceristas).filter(p=>p.condicao==='TITULAR'&&p.orgao===orgao),quem=x?.pessoa??d.pessoas.find(p=>p.id===v.pessoa)?.nome;
 return janela(s,{id:'parecerista',kicker:'Pareceristas',titulo:x?'Mudar o cadastro de parecerista':'Cadastrar parecerista',subtitulo:x?`${x.pessoa}. Gravado agora: ${periodo(x.inicio,x.fim)}.`:'',confirmar:x?'Salvar mudança':'Cadastrar',
  corpo:`${x?'':`${campo('orgao','Órgão',`<select name="orgao" aria-label="Órgão" required>${d.orgaos.map(o=>opcao(o.codigo,o.nome,orgao)).join('')}</select>`)}
  ${campo('pessoa','Pessoa',`<select name="pessoa" aria-label="Pessoa" required>${opcoesDePessoas(d.pessoas,v.pessoa)}</select>`,'Aparece quem tem vínculo ativo de servidor ou docente.')}
  ${campo('condicao','Condição',`<select name="condicao" aria-label="Condição">${opcao('TITULAR','Titular',condicao)}${opcao('SUBSTITUTA','Substituição de uma pessoa titular',condicao)}</select>`)}
  ${condicao==='SUBSTITUTA'?campo('titular','Substitui quem',`<select name="titular" aria-label="Substitui quem" required>${opcao('','Escolha a pessoa titular',v.titular)}${titulares.map(t=>opcao(t.id,t.pessoa,v.titular)).join('')}</select>`,titulares.length?'':'Cadastre primeiro a pessoa titular.'):''}`}
  ${campoData('inicio','Começa em',inicio,{min:x?(programada?amanhaDe(d):''):hojeDe(d),obrigatorio:true,travado:Boolean(x)&&!programada,dica:x&&!programada?'Já começou, então não muda mais.':''})}
  ${campoData('fim','Último dia',fim,{min:hojeDe(d),obrigatorio:true,dica:'O mandato precisa ter data para terminar.'})}
  ${x?.condicao==='TITULAR'?campoData('af_inicio','Em afastamento a partir de (opcional)',v.af_inicio??diaDe(x.afastada_inicio))+campoData('af_fim','Último dia do afastamento',v.af_fim??ultimoDia(x.afastada_fim)):''}
  ${efeito([`${quem??'A pessoa escolhida'} fica no cadastro de pareceristas${fim?`, de ${br(inicio)} a ${br(fim)}`:''}.`,'Ninguém recebe aviso, pedido ou acesso agora. O cadastro só será usado quando a etapa dos pareceres existir.'])}`});
}

// ---- Autorizações ----
function autorizacoes(d){
 const vivas=abertas(d.autorizacoes),velhas=d.autorizacoes.filter(x=>x.situacao==='ENCERRADA');
 const linha=x=>({atributos:`data-autorizacao="${esc(x.id)}"`,celulas:[`<strong>${esc(x.pessoa??'Pessoa retirada do cadastro')}</strong>`,'Conferir identidade',esc(periodo(x.inicio,x.fim)),selo(x.situacao),x.situacao==='ENCERRADA'?'':`${botao('editar-autorizacao','Mudar',{extra:`data-id="${esc(x.id)}"`,rotulo:`Mudar a autorização de ${x.pessoa}`})} ${botao('encerrar-autorizacao','Encerrar',{extra:`data-id="${esc(x.id)}"`,rotulo:`Encerrar a autorização de ${x.pessoa}`})}`]});
 const cols=['Pessoa','Autorização','Período','Situação',''];
 return `<div class="ate-topo"><p class="ate-nota">Quem poderá conferir a identidade de quem pede sem ter conta da USP. Fica registrada para a etapa dos solicitantes externos e hoje não muda nada no portal.</p><button type="button" class="btn btn-primary" data-ate="nova-autorizacao">Dar autorização</button></div>
 ${vivas.length?tabela(cols,vivas.map(linha),'Autorizações em vigor ou programadas'):vazio('Ninguém tem esta autorização.')}${velhas.length?`<details class="ate-mais"><summary>Encerradas (${velhas.length})</summary>${tabela(cols,velhas.map(linha),'Autorizações encerradas')}</details>`:''}`;
}
function janelaAutorizacao(s){
 const d=s.dados,j=s.janela,v=j.campos,x=j.tipo==='editar-autorizacao'?d.autorizacoes.find(p=>p.id===j.id):null,inicio=v.inicio??(x?diaDe(x.inicio):hojeDe(d)),fim=v.fim??(x?ultimoDia(x.fim):''),quem=x?.pessoa??d.pessoas.find(p=>p.id===v.pessoa)?.nome;
 return janela(s,{id:'autorizacao',kicker:'Autorizações',titulo:x?'Mudar a autorização':'Dar autorização para conferir identidade',subtitulo:x?`${x.pessoa}. Gravado agora: ${periodo(x.inicio,x.fim)}.`:'',confirmar:x?'Salvar mudança':'Dar autorização',
  corpo:`${x?'':campo('pessoa','Pessoa',`<select name="pessoa" aria-label="Pessoa" required>${opcoesDePessoas(d.pessoas,v.pessoa)}</select>`)}
  ${campoData('inicio','Começa em',inicio,{min:x?'':hojeDe(d),obrigatorio:true,travado:Boolean(x),dica:x?'O início não muda.':''})}${campoData('fim','Último dia (opcional)',fim,{min:hojeDe(d),dica:'Sem data, vale até você encerrar.'})}
  ${efeito([`${quem??'A pessoa escolhida'} fica com a autorização registrada, ${fim?`de ${br(inicio)} a ${br(fim)}`:`a partir de ${br(inicio)}`}.`,'Hoje nada muda no portal. Ela será usada quando a etapa dos solicitantes externos existir.'])}`});
}

// ---- Encerrar (chefia, parecerista, autorização) ----
const ENCERRAR={
 'encerrar-chefia':{operacao:'ATE.CHEFIA.GRAVAR',lista:d=>d.chefias,titulo:'Encerrar a chefia',ok:'Chefia encerrada.',efeitos:(d,x)=>[`${x.pessoa} deixa a chefia de ${d.setores.find(u=>u.id===x.unidade_id)?.sigla??''} agora.`,abertas(d.chefias).some(c=>c.titular_chefia_id===x.id)?'A substituição ligada a esta chefia também termina.':'',filas().ligada?'O setor fica sem chefia até você definir outra. Os pedidos sem responsável esperam por ela ou por você.':'O setor fica sem chefia até você definir outra. O acesso aos pedidos não muda.']},
 'encerrar-parecerista':{operacao:'ATE.PARECERISTA.GRAVAR',lista:d=>d.pareceristas,titulo:'Encerrar o cadastro',ok:'Cadastro encerrado.',efeitos:(d,x)=>[`${x.pessoa} sai do cadastro de pareceristas agora.`,'O histórico continua guardado.']},
 'encerrar-autorizacao':{operacao:'ATE.AUTORIZACAO.GRAVAR',lista:d=>d.autorizacoes,titulo:'Encerrar a autorização',ok:'Autorização encerrada.',efeitos:(d,x)=>[`${x.pessoa} fica sem a autorização agora.`,'O histórico continua guardado.']},
};
function janelaEncerrar(s){
 const j=s.janela,def=ENCERRAR[j.tipo],x=def.lista(s.dados).find(i=>i.id===j.id),aberto=x&&x.situacao!=='ENCERRADA';
 return janela(s,{id:'encerrar',kicker:'Cargos',titulo:def.titulo,subtitulo:x?.pessoa??'',confirmar:'Encerrar agora',perigo:true,semSalvar:!aberto,corpo:aberto?efeito(def.efeitos(s.dados,x)):'<p>Já estava encerrado. Não há nada a fazer.</p>'});
}

// ---- Observação ----
const DECISAO={PERMITIRIA:['Continuaria igual','ok','A regra nova deixaria a pessoa fazer o que ela já faz.'],RECUSARIA:['Passaria a ser recusado','warning','Hoje funciona. Com a regra nova, seria recusado.'],FILTRARIA:['Veria só a própria fila','info','A lista de hoje mostra todos os pedidos. A nova mostraria só os da pessoa.'],SEM_DADOS:['Falta informação','info','Não dá para dizer o que a regra nova faria. O motivo diz o que falta.'],JA_NEGADO:['Já é recusado hoje','info','O portal recusou, com ou sem a regra nova.']};
const MOTIVO={
 CHEFIA:['Quem fez está na chefia do setor.','Nada a fazer.'],MESTRE:['Quem fez é a administração do portal.','Nada a fazer.'],PROCESSO_NOVO:['A pessoa abriu um processo novo.','Nada a fazer.'],DESTINO_PREVISTO:['O pedido iria para esta pessoa.','Nada a fazer.'],FILA_DO_SETOR:['O pedido fica aberto para qualquer pessoa do setor.','Nada a fazer.'],
 FORA_DO_SETOR:['O pedido fica com o setor, e a pessoa não tem vínculo nele.','Se ela atende pelo setor, cadastre o vínculo em Comunidade IPUSP.'],
 DESTINO_DE_OUTRA_PESSOA:['O pedido iria para outra pessoa.','Se quem atendeu é quem deve atender, mude o destino em Serviços e destinos.'],SOMENTE_LEITURA:['A permissão da pessoa no serviço é só de consulta.','Se ela atende pedidos, dê a permissão de alterar em Comunidade IPUSP.'],CONTA_DE_SETOR:['Foi usada a conta do setor, que não é de uma pessoa.','Combine que cada pessoa entre com a própria conta.'],EXCLUSIVA_DO_MESTRE:['Só a administração do portal fará isto.','Esperado.'],EXIGE_CHEFIA:['Só a chefia do setor fará isto.','Esperado. Se a pessoa precisa fazer, avalie um cargo.'],SO_A_PROPRIA_FILA:['A lista passará a mostrar só os pedidos da pessoa.','Esperado.'],
 SERVICO_SEM_SETOR:['O serviço está sem setor.','Configurar: aba Setor de cada serviço.'],SETOR_SEM_CHEFIA:['O setor está sem chefia em exercício.','Configurar: aba Chefias.'],RESPONSAVEL_NAO_REGISTRADO:['O pedido ainda não tem responsável. Só a próxima etapa grava isso.','Esperado enquanto a chefia distribui. Se já deveria ter destino, configure em Serviços e destinos.'],
 PEDIDO_NAO_LOCALIZADO:['O pedido não foi encontrado na hora de medir.','Investigar: pode ser defeito da medição.'],OPERACAO_SEM_DECLARACAO:['A operação é nova e não foi classificada.','Investigar: defeito do sistema, avisar quem desenvolve.'],
 CHEFIA_SEM_MENU:['Quem está na chefia não tem permissão neste serviço.','A regra nova abriria este acesso. Confira se é o que você quer antes da próxima etapa.'],
};
const PAPEL_OBS={TITULAR:'Chefia',SUBSTITUTA:'Substituição da chefia',MESTRE:'Administração',SERVIDOR:'Servidor(a)',CONTA_DE_SETOR:'Conta de setor'};
const COLUNAS_OBS=['O que a regra nova faria','Por quê','O que fazer','Quem','Onde','Vezes'];
const ORDEM_OBS=['RECUSARIA','SEM_DADOS','FILTRARIA','JA_NEGADO','PERMITIRIA'];
const numero=n=>n.toLocaleString('pt-BR');
const quantas=(n,um,varias)=>`${numero(n)} ${n===1?um:varias}`;
// Os totais vêm prontos do servidor e somam o período inteiro. A lista chega em
// partes, na ordem do servidor, e cada parte traz os totais daquele momento.
// Chegar ao fim não prova que tudo está na tela: com o portal em uso, uma linha
// nova pode entrar antes do ponto em que a leitura está, e uma já lida pode
// somar mais ocorrências. Por isso, cada decisão que a leitura já percorreu
// inteira é conferida com o resumo, em linhas e em ocorrências. As contagens só
// crescem, então a sobra do resumo é o que falta na lista.
export function diferencasDaLista(o){
 const percorridas=o.proxima?Math.max(ORDEM_OBS.indexOf(o.proxima.decisao),0):ORDEM_OBS.length;
 return ORDEM_OBS.slice(0,percorridas).map(decisao=>{const lidas=o.linhas.filter(l=>l.decisao===decisao);return {decisao,linhas:o.grupos[decisao]-lidas.length,ocorrencias:o.totais[decisao]-lidas.reduce((n,l)=>n+l.quantidade,0)};}).filter(x=>x.linhas||x.ocorrencias);
}
const oQueFalta=({decisao,linhas,ocorrencias})=>{const nome=`"${DECISAO[decisao][0]}"`;
 if(linhas>0)return `há ${quantas(linhas,'linha','linhas')} de ${nome} que ainda não ${linhas===1?'aparece':'aparecem'} na lista`;
 if(!linhas&&ocorrencias>0)return `há ${quantas(ocorrencias,'ocorrência','ocorrências')} a mais em linhas de ${nome} que já estão na tela`;
 return `os números de ${nome} não batem com a lista`;
};
const juntarFrases=l=>l.length>1?`${l.slice(0,-1).join(', ')} e ${l.at(-1)}`:l[0];
function observacao(s){
 const o=s.observacao,seletor=`<div class="ate-dias" role="group" aria-label="Período da observação">${[[1,'Hoje'],[7,'7 dias'],[30,'30 dias']].map(([n,t])=>`<button type="button" class="btn btn-secondary btn-compact" data-ate="dias" data-dias="${n}" aria-pressed="${s.dias===n}">${t}</button>`).join('')}${botao('atualizar-observacao','Atualizar')}</div>`;
 const intro='<p class="ate-nota">A cada atendimento, o portal anota o que a regra nova faria. É só uma contagem: não guarda pedido, nome, e-mail nem texto, e não muda a resposta para ninguém.</p>';
 if(s.erroObservacao)return `${intro}${seletor}<p class="notice notice-warning" role="alert">${esc(s.erroObservacao)}</p>`;
 if(!o)return `${intro}${seletor}<p role="status">Carregando a observação…</p>`;
 if(!o.ocorrencias)return `${intro}${seletor}${vazio(`Nada foi observado desde ${br(o.desde)}.`)}`;
 const grupos=ORDEM_OBS.reduce((n,k)=>n+o.grupos[k],0),faltam=grupos-o.linhas.length,velha=diferencasDaLista(o),iguais=o.linhas.filter(l=>l.decisao==='PERMITIRIA'),notar=o.linhas.filter(l=>l.decisao!=='PERMITIRIA'),notarTudo=grupos-o.grupos.PERMITIRIA;
 const linha=l=>{const m=MOTIVO[l.motivo]??['O portal já recusa este caso hoje.','Nada muda.'];
  return {atributos:`data-decisao-linha="${esc(l.decisao)}"`,celulas:[`<span class="state state-${DECISAO[l.decisao]?.[1]??'info'}">${esc(DECISAO[l.decisao]?.[0]??l.decisao)}</span>`,esc(m[0]),esc(m[1]),esc(PAPEL_OBS[l.papel]??l.papel),`${esc(l.servico==='-'?'':nomeDoServico(s.dados)(l.servico))}<small>${esc(l.operacao)}</small>`,`${numero(l.quantidade)}<small>última em ${esc(dataHora(l.ultima_em))}</small>`]};};
 const janelaLida=o.desde===o.ate?`em ${br(o.desde)}`:`de ${br(o.desde)} a ${br(o.ate)}`;
 const estado=velha.length?`<strong>Lista desatualizada:</strong> ${faltam>0?`${numero(o.linhas.length)} de ${quantas(grupos,'linha','linhas')} na tela.`:'as linhas estão na tela, mas com números antigos.'}`:o.proxima?`<strong>Lista parcial:</strong> ${numero(o.linhas.length)} de ${quantas(grupos,'linha','linhas')}. ${notar.length<notarTudo?`Ainda ${notarTudo-notar.length===1?'falta 1 linha':`faltam ${numero(notarTudo-notar.length)} linhas`} do que mudaria para alguém.`:'O que mudaria para alguém já está todo aqui. Falta só o que continuaria igual.'} Os totais acima já somam o período inteiro.`:`<strong>Lista completa:</strong> ${quantas(grupos,'linha','linhas')}.`;
 const continuar=o.proxima?`${s.erroMais?`<p class="notice notice-warning" role="alert">${esc(s.erroMais)} O que já apareceu continua na tela.</p>`:''}<div class="ate-continua">${botao('mais-observacao',s.buscandoMais?'Carregando mais linhas…':s.erroMais?'Tentar de novo':`Mostrar mais ${numero(Math.min(100,Math.max(faltam,1)))}`,{extra:`id="ate-obs-mais" aria-disabled="${Boolean(s.buscandoMais)}"`})}</div>`:s.maisDeUmaParte&&!velha.length?`<p class="ate-nota" tabindex="-1" data-ate-fim>Fim da lista. Todas as ${numero(grupos)} linhas do período estão na tela.</p>`:'';
 const alerta=velha.length?`<div class="notice notice-warning ate-desatualizada" role="alert" tabindex="-1" data-ate-desatualizada><p>O painel recebeu novos registros durante a leitura. No resumo, ${esc(juntarFrases(velha.map(oQueFalta)))}. Atualize para conferir.</p>${botao('atualizar-observacao','Atualizar a lista')}</div>`:'';
 return `${intro}${seletor}<ul class="ate-totais" aria-label="Totais ${esc(janelaLida)}">${ORDEM_OBS.map(k=>`<li data-decisao="${k}"><strong>${numero(o.totais[k])}</strong><span>${esc(DECISAO[k][0])}</span><small>${esc(DECISAO[k][2])}</small></li>`).join('')}</ul>
 <p class="ate-nota" role="status" data-ate-lista>${quantas(o.ocorrencias,'ocorrência','ocorrências')} ${janelaLida}. ${estado}${s.mudouLendo&&o.proxima&&!velha.length?' Os números subiram durante a leitura, porque o portal está em uso. A tela confere tudo no fim da lista.':''}</p>${alerta}
 ${notar.length?tabela(COLUNAS_OBS,notar.map(linha),'Observação por operação'):velha.length?'':vazio('Nada a conferir neste período: a regra nova deixaria tudo igual.')}${o.grupos.PERMITIRIA?`<details class="ate-mais" data-ate-iguais ${s.iguaisAberto?'open':''}><summary>Continuaria igual (${numero(o.grupos.PERMITIRIA)})</summary>${iguais.length<o.grupos.PERMITIRIA?`<p class="ate-nota">${iguais.length?`Aqui estão ${numero(iguais.length)} de ${numero(o.grupos.PERMITIRIA)}.`:'Estas linhas vêm no fim da lista.'} Para ver as outras, ${o.proxima?'use o botão abaixo':'atualize a lista'}.</p>`:''}${iguais.length?tabela(COLUNAS_OBS,iguais.map(linha),'O que continuaria igual, por operação'):''}</details>`:''}${continuar}`;
}

// ---- Filas por pessoa (etapa 1B): ligar, conferir e voltar ----
const soma=(l,k)=>l.reduce((n,x)=>n+(x[k]??0),0);
function filasPorPessoa(s){
 const v=s.virada;
 if(s.erroVirada)return `<p class="notice notice-warning" role="alert">${esc(s.erroVirada)}</p>${botao('atualizar-virada','Tentar de novo')}`;
 if(!v)return '<p role="status">Carregando a situação das filas…</p>';
 const de=new Map(v.abertos.map(a=>[a.servico,a])),faltam=v.servicos.filter(x=>!x.pronto),atual=v.historico[0];
 const linhas=v.servicos.map(x=>{const a=de.get(x.codigo)??{fazer:0,espera:0,com_responsavel:0,sem_responsavel:0,mais_antigo:null};
  return {atributos:`data-fila-servico="${esc(x.codigo)}"`,celulas:[esc(nomeNaFila(x.codigo)),esc(x.setor??'Sem setor'),x.pronto?`<span class="state state-ok">Pronto</span><small>${x.aberto_a_equipe?'Qualquer pessoa do setor atende':'A chefia distribui'}</small>`:`<span class="state state-warning">Falta ${x.setor?'chefia':'setor'}</span>`,`${esc(a.fazer)} para fazer<small>${esc(a.espera)} em espera</small>`,`${esc(a.com_responsavel)} com responsável<small>${esc(a.sem_responsavel)} sem responsável</small>`,esc(a.mais_antigo?haQuanto(a.mais_antigo,Date.parse(v.agora)):'')]};});
 const hist=v.historico.length?`<details class="ate-mais"><summary>Quando ligou e voltou (${v.historico.length})</summary>${tabela(['Quando','O que mudou','Quem mudou','Nas filas naquela hora'],v.historico.map(h=>({celulas:[esc(dataHora(h.quando)),h.ligada?'Ligou as filas por pessoa':'Voltou ao modo anterior',esc(h.autor??''),esc(soma(Object.values(h.contagem??{}),'fazer')+soma(Object.values(h.contagem??{}),'espera'))]})),'Histórico das filas por pessoa')}</details>`:'';
 return `<div class="ate-topo"><p class="ate-nota" data-virada="${v.ligada?1:0}"><strong>${v.ligada?`Filas ligadas desde ${esc(dataHora(atual?.quando))}.`:'Filas desligadas.'}</strong> ${v.ligada?'Cada pessoa vê os pedidos que estão com ela, e a chefia vê os do setor inteiro.':'Hoje cada pessoa vê todos os pedidos do serviço em que tem permissão. Ao ligar, cada uma passa a ver só os que estão com ela.'}</p><span class="fila-topo">${botao('atualizar-virada','Atualizar')}${v.ligada?botao('voltar-filas','Voltar ao modo anterior'):`<button type="button" class="btn btn-primary btn-compact" data-ate="ligar-filas" ${faltam.length?'disabled':''}>Ligar as filas</button>`}</span></div>
 ${faltam.length?`<p class="notice notice-warning" role="note">Antes de ligar, falta acertar: ${esc(faltam.map(x=>nomeNaFila(x.codigo)).join(', '))}. Todo tipo de pedido precisa de um setor e de uma chefia em exercício, ou ficar com "Qualquer pessoa do setor".</p>`:''}
 ${tabela(['Tipo de pedido','Setor','Situação','Abertos','Com quem estão','Mais antigo'],linhas,'O que cada fila tem agora')}
 <p class="ate-nota">Total: ${soma(v.abertos,'fazer')+soma(v.abertos,'espera')} nas filas, ${soma(v.abertos,'sem_responsavel')} sem responsável. A 2ª via do BUSP conta uma vez em cada etapa, na Graduação e na Contabilidade.</p>${hist}`;
}
function janelaVirada(s){
 const v=s.virada,ligar=s.janela.tipo==='ligar-filas',sem=soma(v?.abertos??[],'sem_responsavel');
 return janela(s,{id:'virada',kicker:'Filas por pessoa',titulo:ligar?'Ligar as filas por pessoa':'Voltar ao modo anterior',confirmar:ligar?'Ligar agora':'Voltar agora',perigo:!ligar,corpo:efeito(ligar?[
  'Na mesma hora, cada pessoa passa a ver só os pedidos que estão com ela. A chefia vê os do setor inteiro.',
  'O pedido novo vai para quem está escolhido em Serviços e destinos.',
  `O que já está aberto sem dono (${sem} nas filas) fica em "Sem responsável", para a chefia dar destino. Ninguém recebe pedido antigo sozinho.`,
  'Quem está com o portal aberto percebe a mudança ao abrir a próxima tela. Ninguém recebe e-mail.',
  'Você pode voltar ao modo anterior a qualquer hora, nesta mesma aba.']:[
  'Na mesma hora, cada pessoa volta a ver todos os pedidos do serviço em que tem permissão.',
  'Nada se perde: quem está com cada pedido e o histórico ficam guardados e valem de novo se você religar.',
  'Pedidos que chegarem enquanto as filas estiverem desligadas entram em "Sem responsável" quando você religar.'])});
}
const VIRADAS=['ligar-filas','voltar-filas'];

export function renderCargos(s){
 if(!s.dados)return semDados(s,'os cargos');
 const d=s.dados;
 const html={chefias:()=>chefias(d),servicos:()=>servicos(s),pareceristas:()=>pareceristas(d),autorizacoes:()=>autorizacoes(d),filas:()=>filasPorPessoa(s),observacao:()=>observacao(s),historico:()=>historico(d.historico,nomeDoServico(d),true)}[s.aba]();
 const j=s.janela?.tipo,modal=!j?'':VIRADAS.includes(j)?janelaVirada(s):ENCERRAR[j]?janelaEncerrar(s):j.endsWith('chefia')?janelaChefia(s):j.endsWith('parecerista')?janelaParecerista(s):janelaAutorizacao(s);
 return `${avisosDaTela(s)}${avisoDaEtapa()}<section class="panel ate-tela">${abas(abasDaTela(),s.aba,'cargos',html,'Partes da tela de cargos')}</section>${modal}`;
}

// ---- Envio ----
const montarFim=dia=>dia?fimDoDia(dia):null;
function enviarChefia(s){
 const j=s.janela,v=j.campos,d=s.dados;
 if(j.tipo==='nova-chefia'){const u=d.setores.find(x=>x.id===j.unidade);return ['ATE.CHEFIA.GRAVAR',{acao:'CONCEDER',id:j.id,versao:0,unidade_id:j.unidade,pessoa_id:v.pessoa,nome_exibido:(v.nome??`Chefia de ${u.sigla}`).trim(),inicio:inicioEscolhido(v.inicio??hojeDe(d),hojeDe(d)),fim:montarFim(v.fim)},'Chefia definida.'];}
 const c=d.chefias.find(x=>x.id===j.id),comeca=inicioEditado(c,v);
 return ['ATE.CHEFIA.GRAVAR',{acao:'ALTERAR',id:c.id,versao:c.versao,nome_exibido:(v.nome??c.nome).trim(),inicio:comeca&&comeca!==diaDe(c.inicio)?inicioDoDia(comeca):null,fim:v.fim===undefined?c.fim:montarFim(v.fim)},'Mudança salva.'];
}
function enviarParecerista(s){
 const j=s.janela,v=j.campos,d=s.dados;
 if(j.tipo==='novo-parecerista'){const condicao=v.condicao??'TITULAR';return ['ATE.PARECERISTA.GRAVAR',{acao:'CADASTRAR',id:j.id,versao:0,orgao:v.orgao??d.orgaos[0].codigo,pessoa_id:v.pessoa,condicao,titular_id:condicao==='SUBSTITUTA'?v.titular:null,inicio:inicioEscolhido(v.inicio??hojeDe(d),hojeDe(d)),fim:montarFim(v.fim)},'Parecerista no cadastro.'];}
 const x=d.pareceristas.find(p=>p.id===j.id),comeca=inicioEditado(x,v),afi=v.af_inicio??diaDe(x.afastada_inicio),aff=v.af_fim??ultimoDia(x.afastada_fim);
 return ['ATE.PARECERISTA.GRAVAR',{acao:'ALTERAR',id:x.id,versao:x.versao,inicio:comeca&&comeca!==diaDe(x.inicio)?inicioDoDia(comeca):null,fim:v.fim===undefined?x.fim:montarFim(v.fim),afastada_inicio:afi?inicioDoDia(afi):null,afastada_fim:aff?fimDoDia(aff):null},'Mudança salva.'];
}
function enviarAutorizacao(s){
 const j=s.janela,v=j.campos,d=s.dados;
 if(j.tipo==='nova-autorizacao')return ['ATE.AUTORIZACAO.GRAVAR',{acao:'CONCEDER',id:j.id,versao:0,pessoa_id:v.pessoa,tipo:'CONFERIR_IDENTIDADE',inicio:inicioEscolhido(v.inicio??hojeDe(d),hojeDe(d)),fim:montarFim(v.fim)},'Autorização registrada.'];
 const x=d.autorizacoes.find(p=>p.id===j.id);
 return ['ATE.AUTORIZACAO.GRAVAR',{acao:'ALTERAR',id:x.id,versao:x.versao,fim:v.fim===undefined?x.fim:montarFim(v.fim)},'Mudança salva.'];
}
// Cada leitura do começo ganha um número. A resposta ou a falha de uma leitura
// antiga (outro período, outra sessão) não entra na tela da nova.
const erroAoLer=e=>e.codigo==='TRANSPORTE'?'Não foi possível carregar a observação. Confira sua conexão e tente de novo.':mensagem(e);
async function lerObservacao(ctx,dados){
 const {resultado}=await ctx.api.operacao('ATE.OBSERVACAO.CONSULTAR',dados);
 if(!resultado)throw Object.assign(new Error(),{codigo:'TRANSPORTE'});
 return resultado;
}
async function carregarObservacao(ctx){
 const s=ctx.s,vez=++s.leituraObs,atual=()=>ctx.s===s&&s.leituraObs===vez;
 Object.assign(s,{observacao:null,erroObservacao:'',erroMais:'',buscandoMais:false,maisDeUmaParte:false,mudouLendo:false,iguaisAberto:false});ctx.paint();
 try{const r=await lerObservacao(ctx,{dias:s.dias});if(!atual())return;s.observacao=r;}catch(e){if(!atual())return;s.erroObservacao=erroAoLer(e);}
 ctx.paint();
}
async function maisObservacao(ctx){
 const s=ctx.s,antes=s.observacao,vez=s.leituraObs,atual=()=>ctx.s===s&&s.leituraObs===vez;
 if(!antes?.proxima||s.buscandoMais)return;
 // Redesenhar fecharia o grupo que a pessoa abriu.
 const lembrarAberto=()=>{s.iguaisAberto=Boolean(globalThis.document?.querySelector('[data-cargos-host] [data-ate-iguais]')?.open);};
 lembrarAberto();s.buscandoMais=true;s.erroMais='';ctx.paint();
 try{const r=await lerObservacao(ctx,{dias:s.dias,depois:antes.proxima});if(!atual())return;
  s.mudouLendo||=r.ocorrencias!==antes.ocorrencias;s.maisDeUmaParte=true;s.observacao={...r,linhas:[...antes.linhas,...r.linhas]};}
 catch(e){if(!atual())return;s.erroMais=erroAoLer(e);}
 lembrarAberto();s.buscandoMais=false;const focado=globalThis.document?.activeElement?.id==='ate-obs-mais';ctx.paint();
 // O botão some no fim da lista: o foco vai para o aviso ou para o fim dela.
 if(focado&&!s.observacao.proxima&&!ctx.focar('[data-ate-desatualizada]'))ctx.focar('[data-ate-fim]');
}
async function carregarVirada(ctx){
 const s=ctx.s,vez=++s.leituraVirada,atual=()=>ctx.s===s&&s.leituraVirada===vez;s.erroVirada='';
 try{const r=(await ctx.api.operacao('ATE.VIRADA.CONSULTAR',{})).resultado;if(!atual())return;s.virada=r;}catch(e){if(!atual())return;s.erroVirada=e.codigo==='TRANSPORTE'?'Não foi possível carregar a situação das filas. Confira sua conexão.':mensagem(e);}
 ctx.paint();
}
const novo=tipo=>(b,ctx)=>ctx.abrir({tipo,id:ctx.novoId()},b);
const existente=tipo=>(b,ctx)=>ctx.abrir({tipo,id:b.dataset.id},b);
export const telaCargos={
 inicial:()=>({carregando:true,dados:null,aba:'chefias',janela:null,setores:{},idsSetor:{},virada:null,erroVirada:'',leituraVirada:0,dias:7,observacao:null,erroObservacao:'',leituraObs:0,buscandoMais:false,erroMais:'',maisDeUmaParte:false,mudouLendo:false,iguaisAberto:false}),
 abas:abasDaTela,render:renderCargos,
 carregar:async api=>(await api.operacao('ATE.CARGOS.CONSULTAR')).resultado,
 // O que já está gravado deixa de ser mudança pendente.
 aoCarregar(s){for(const x of s.dados.servicos)if(s.setores[x.codigo]===x.unidade_id)delete s.setores[x.codigo];},
 temRascunho:s=>Object.keys(s.setores).length>0,
 descartar(s){s.setores={};s.idsSetor={};},
 aoTrocarAba:ctx=>ctx.s.aba==='filas'?carregarVirada(ctx):ctx.s.aba==='observacao'&&!ctx.s.observacao?carregarObservacao(ctx):undefined,
 acoes:{
  'nova-chefia':(b,ctx)=>ctx.abrir({tipo:'nova-chefia',id:ctx.novoId(),unidade:b.dataset.id},b),'editar-chefia':existente('editar-chefia'),'encerrar-chefia':existente('encerrar-chefia'),
  'novo-parecerista':novo('novo-parecerista'),'editar-parecerista':existente('editar-parecerista'),'encerrar-parecerista':existente('encerrar-parecerista'),
  'nova-autorizacao':novo('nova-autorizacao'),'editar-autorizacao':existente('editar-autorizacao'),'encerrar-autorizacao':existente('encerrar-autorizacao'),
  'salvar-setor'(b,ctx){const s=ctx.s,x=s.dados.servicos.find(i=>i.codigo===b.dataset.servico),unidade=s.setores[x.codigo],id=s.idsSetor[x.codigo]??=ctx.novoId();void ctx.salvar('ATE.SERVICO.SETOR',{id,servico:x.codigo,unidade_id:unidade,versao:x.versao},{mensagens:{FUNCOES_INCOMPATIVEIS:'Um setor não pode cuidar das duas etapas da 2ª via do BUSP. Graduação e Contabilidade ficam em setores diferentes.'},ok:`${x.nome} agora é do setor ${s.dados.setores.find(u=>u.id===unidade)?.sigla}.`,aoConcluir(){delete s.setores[x.codigo];delete s.idsSetor[x.codigo];}});},
  'ligar-filas':(b,ctx)=>ctx.abrir({tipo:'ligar-filas'},b),'voltar-filas':(b,ctx)=>ctx.abrir({tipo:'voltar-filas'},b),'atualizar-virada':(_b,ctx)=>{ctx.s.ok='';void carregarVirada(ctx);},
  dias(b,ctx){ctx.s.dias=Number(b.dataset.dias);void carregarObservacao(ctx);},
  'atualizar-observacao':(_b,ctx)=>void carregarObservacao(ctx),'mais-observacao':(_b,ctx)=>void maisObservacao(ctx),
 },
 aoMudar(el,ctx){const s=ctx.s,x=s.dados.servicos.find(i=>i.codigo===el.dataset.servico);if(el.value===x.unidade_id)delete s.setores[x.codigo];else s.setores[x.codigo]=el.value;ctx.avisarRascunho();ctx.paint();},
 enviar(_form,ctx){
  const s=ctx.s,j=s.janela,fim=ENCERRAR[j.tipo];
  // A resposta relê a aba, com ou sem recusa: a versão nova vale na próxima tentativa.
  if(VIRADAS.includes(j.tipo)){const ligada=j.tipo==='ligar-filas';return void ctx.salvar('ATE.VIRADA.GRAVAR',{ligada,versao:s.virada.versao},{ok:ligada?'Filas ligadas. Confira os pedidos sem responsável na Central de atendimento.':'As filas voltaram ao modo anterior.'}).then(()=>carregarVirada(ctx));}
  if(fim){const x=fim.lista(s.dados).find(i=>i.id===j.id);return void ctx.salvar(fim.operacao,{acao:'ENCERRAR',id:x.id,versao:x.versao},{ok:fim.ok});}
  const [operacao,dados,ok]=j.tipo.endsWith('chefia')?enviarChefia(s):j.tipo.endsWith('parecerista')?enviarParecerista(s):enviarAutorizacao(s);
  const nova=dados.versao===0;
  void ctx.salvar(operacao,dados,{ok,novoId:nova?dados.id:null,jaGravado:id=>[...(s.dados?.chefias??[]),...(s.dados?.pareceristas??[]),...(s.dados?.autorizacoes??[])].some(x=>x.id===id)});
 },
};
export const criarControleCargos=({config=trtConfig,onDirty,aoGravar,cliente}={})=>criarTelaAte({config,tela:telaCargos,onDirty,aoGravar,cliente});
