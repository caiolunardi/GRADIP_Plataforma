import {esc} from '../ui/escape.js';
import {trtConfig} from './trancamento-total.js';
import {filas} from './filas-estado.js';
import {LIMITE_DO_LOTE} from './encaminhar.js';
import {plural} from '../ui/encaminhar.js';
import {criarTelaAte,avisosDaTela,semDados,janela,avisoDaEtapa,abas,tabela,vazio,botao,campo,campoData,opcao,opcoesDePessoas,efeito,selo,seloDoCargo,alertaDoCargo,porqueSemEfeito,emEfeito,historico,periodo,dataHora,dataBr,diaDe,ultimoDia,br,inicioEscolhido,inicioEditado,inicioDoDia,fimDoDia} from '../ui/ate.js';

// Serviços e destinos (chamados, etapa 1A): tela da chefia de um setor, de quem
// a substitui e da administração do portal. Guarda para quem irá cada pedido
// novo, os prazos, os afastamentos e a substituição. Com as filas
// por pessoa (1B) ligadas, o afastamento pode levar a fila junto.
export const servicosDestinosHost=()=>'<section data-servicos-destinos-host aria-label="Serviços e destinos"><p role="status">Carregando os serviços do setor…</p></section>';
const ABAS=[['distribuicao','Distribuição'],['prazos','Prazos'],['afastamentos','Afastamentos'],['substituicao','Substituição da chefia'],['historico','Histórico']];
const hojeDe=d=>diaDe(d.agora),amanhaDe=d=>diaDe(fimDoDia(hojeDe(d)));
const acessoDaSubstituta=()=>filas().ligada?'No período, ela também vê e distribui os pedidos do setor.':'O acesso aos pedidos não muda para ninguém.';
const nomeDoServico=d=>c=>d.servicos.find(s=>s.codigo===c)?.nome??c;
const pessoaDe=(d,id)=>d.pessoas.find(p=>p.id===id);
const titularDe=d=>d.chefias.find(c=>c.papel==='TITULAR'&&c.situacao==='EM_EXERCICIO')??d.chefias.find(c=>c.papel==='TITULAR');
const substituicoes=d=>d.chefias.filter(c=>c.papel==='SUBSTITUTA');
// Cada titular indica quem a substitui; a substituição de uma chefia futura é
// dela ou da administração. chefia: a linha da titular. A mesma pessoa pode ter
// mais de uma nomeação no setor (a renovação), cada uma com a sua substituição.
const chefiaDe=(d,sub)=>d.chefias.find(c=>c.id===sub?.titular_chefia_id);
const nomeacoesDe=(d,pessoa)=>d.chefias.filter(c=>c.papel==='TITULAR'&&c.pessoa_id===pessoa);
// O papel no setor descreve o cargo em exercício. A conta pode continuar
// sendo mestre enquanto exerce a chefia ou substitui alguém (CAR-R04).
const dadosDoSetor=s=>s.dados&&{...s.dados,mestre:s.meus?.mestre===1||s.dados.papel==='MESTRE'};
const podeIndicar=(d,chefia)=>d.mestre||(d.papel==='TITULAR'&&Boolean(chefia)&&chefia.pessoa_id===titularDe(d)?.pessoa_id);

// ---- Qual setor abrir ----
// Só cargo em exercício abre o painel. Programado ou terminado vira aviso.
export function setoresDaConta(meus){
 if(!meus)return [];
 const daPessoa=meus.cargos.filter(c=>c.exerce).map(c=>({id:c.unidade_id,sigla:c.sigla,nome:c.setor}));
 const lista=[...daPessoa,...(meus.mestre?meus.setores:[])];
 return lista.filter((u,i)=>lista.findIndex(x=>x.id===u.id)===i);
}
export function avisosDeCargo(meus){
 return meus.cargos.flatMap(c=>{
  const setor=`${c.sigla} · ${c.setor}`;
  if(c.situacao==='PROGRAMADA'&&c.impedimento)return [`${c.papel==='SUBSTITUTA'?'Sua substituição':'Seu cargo'} em ${setor} está para começar em ${dataBr(c.inicio)}, mas ficaria sem efeito: ${porqueSemEfeito(c)}. Fale com a administração do portal.`];
  if(c.situacao==='PROGRAMADA')return [c.papel==='SUBSTITUTA'?`${periodo(c.inicio,c.fim).replace(/^de/,'De')} você substitui a chefia de ${setor}. O painel do setor aparece aqui no primeiro dia.`:`Você assume a chefia de ${setor} em ${dataBr(c.inicio)}. O painel do setor aparece aqui nesse dia.`];
  if(c.situacao==='EM_EXERCICIO'&&!c.exerce)return [`${c.papel==='SUBSTITUTA'?'Sua substituição':'Seu cargo'} em ${setor} está sem efeito: ${porqueSemEfeito(c)}. Fale com a administração do portal.`];
  // Encerrada: só avisa se nada mais vale para a pessoa naquele setor.
  if(c.situacao==='ENCERRADA'&&!meus.cargos.some(x=>x.unidade_id===c.unidade_id&&x.situacao!=='ENCERRADA')&&meus.cargos.find(x=>x.unidade_id===c.unidade_id)===c)return [c.inicio===c.fim?`${c.papel==='SUBSTITUTA'?'A sua substituição':'A sua chefia'} em ${setor} foi encerrada antes de começar.`:c.papel==='SUBSTITUTA'?`A sua substituição em ${setor} terminou em ${dataHora(c.fim)}. O que você configurou continua valendo.`:`A sua chefia em ${setor} terminou em ${dataHora(c.fim)}.`];
  return [];
 });
}

// ---- Distribuição ----
export function hojeIria(x,d){
 const p=x.previsto,destino=x.destino.pessoa??'A pessoa escolhida',ate=pessoaDe(d,x.destino.pessoa_id)?.afastada_ate;
 if(p.motivo==='DIRETO')return ['ok',p.nome,''];
 if(p.motivo==='COBERTURA')return ['ok',p.nome,`Cobre ${destino}${ate?` até ${br(ultimoDia(ate))}`:''}.`];
 if(p.motivo==='EQUIPE_DO_SETOR')return ['ok','Todo o setor','Qualquer pessoa do setor com a permissão de alterar pode atender.'];
 return ['warning','Sem responsável',{SETOR_SEM_QUEM_ATENDA:'Ninguém do setor tem a permissão de alterar este serviço. Ela é dada a cada pessoa, em Comunidade IPUSP.',CHEFIA_DISTRIBUI:'A chefia escolhe quem atende.',PESSOA_SEM_ACESSO:`Pessoa sem acesso: ${destino} não pode alterar este serviço ou saiu do setor.`,AFASTADA_SEM_COBERTURA:`${destino} está em afastamento e ninguém cobre.`,COBERTURA_SEM_ACESSO:`${destino} está em afastamento e quem cobre é uma pessoa sem acesso.`,COBERTURA_AFASTADA:`${destino} e quem cobre estão em afastamento.`,SERVICO_SEM_SETOR:'O serviço está sem setor.'}[p.motivo]??''];
}
// O valor da lista: o modo, ou a pessoa quando o destino é direto.
const SEM_PESSOA={CHEFIA_DISTRIBUI:'A chefia distribui',EQUIPE_DO_SETOR:'Qualquer pessoa do setor'};
const valorDoDestino=x=>x.destino.modo==='PESSOA'?x.destino.pessoa_id:x.destino.modo;
const rotuloDestino=(d,modo,id)=>SEM_PESSOA[modo]??pessoaDe(d,id)?.nome??'Pessoa que saiu do setor';
function distribuicao(s){
 const d=s.dados;
 if(!d.servicos.length)return vazio('Este setor não recebe nenhum tipo de pedido. Quem define isso é a administração do portal, em Cargos.');
 const mudancas=d.servicos.filter(x=>s.destinos[x.codigo]);
 const linhas=d.servicos.map(x=>{
  const v=s.destinos[x.codigo]??valorDoDestino(x),[cor,quem,porque]=hojeIria(x,d);
  const pode=d.pessoas.filter(p=>p.edita.includes(x.codigo)),semAcesso=d.pessoas.filter(p=>!p.edita.includes(x.codigo));
  const saiu=!SEM_PESSOA[v]&&!pessoaDe(d,v);
  return {atributos:`data-servico-linha="${esc(x.codigo)}"`,celulas:[esc(x.nome),
   `<select id="ate-destino-${esc(x.codigo)}" data-ate-campo="destino" data-servico="${esc(x.codigo)}" aria-label="Pedido novo de ${esc(x.nome)} vai para">${Object.entries(SEM_PESSOA).map(([k,t])=>opcao(k,t,v)).join('')}${pode.length?`<optgroup label="Pessoas do setor">${pode.map(p=>opcao(p.id,p.nome+(p.afastada_ate?` (em afastamento até ${br(ultimoDia(p.afastada_ate))})`:''),v)).join('')}</optgroup>`:''}${semAcesso.length||saiu?`<optgroup label="Pessoa sem acesso">${semAcesso.map(p=>opcao(p.id,`${p.nome} · Pessoa sem acesso`,v,'disabled')).join('')}${saiu?opcao(v,`${x.destino.pessoa??'Pessoa que saiu do setor'} · Pessoa sem acesso`,v,'disabled'):''}</optgroup>`:''}</select>`,
   `<span class="state state-${cor}">${esc(quem)}</span>${porque?`<small>${esc(porque)}</small>`:''}`,x.destino.inicio?esc(dataHora(x.destino.inicio)):'Valor inicial']};});
 return `<p class="ate-nota">Escolha para quem vai cada tipo de pedido novo. Em "Qualquer pessoa do setor", o pedido fica aberto para todos e não espera a chefia. Só pode atender quem tem a permissão de alterar no serviço, dada em Comunidade IPUSP.</p>${tabela(['Tipo de pedido','Pedido novo vai para','Hoje iria para','Vale desde'],linhas,'Destino dos pedidos novos')}
 ${mudancas.length?efeito([...mudancas.map(x=>{const v=s.destinos[x.codigo];return `${x.nome}: de "${rotuloDestino(d,x.destino.modo,x.destino.pessoa_id)}" para "${rotuloDestino(d,SEM_PESSOA[v]?v:'PESSOA',v)}".`;}),'Vale para os pedidos novos. Os que já chegaram não mudam de mão.']):''}
 <div class="ate-salvar"><p>Vale para os pedidos novos.${filas().ligada?'':' A distribuição automática só começa na próxima etapa.'}</p>${mudancas.length?botao('desfazer','Desfazer'):''}<button type="button" class="btn btn-primary" data-ate="salvar-destinos" ${mudancas.length?'':'disabled'}>Salvar distribuição</button></div>`;
}

// ---- Prazos ----
const prazoAtual=x=>({modo:x.prazo.modo,dias:x.prazo.dias??''});
const mesmoPrazo=(a,b)=>a.modo===b.modo&&(a.modo!=='PROPRIO'||Number(a.dias)===Number(b.dias));
const textoPrazo=(p,setor)=>p.modo==='PROPRIO'?`${p.dias||'?'} dias úteis`:p.modo==='CALENDARIO'?'o calendário do serviço':`o do setor (${setor} dias úteis)`;
const prazoDoSetor=d=>d.parametros.find(p=>p.codigo==='PRAZO_SETOR');
function resumoPrazos(s){
 const d=s.dados,t=prazoDoSetor(d),novo=s.prazoSetor,muda=d.servicos.filter(x=>s.prazos[x.codigo]);
 return `<div data-ate-parcial="prazos">${novo!==null?efeito([`Prazo do setor: de ${t.valor} para ${novo||'?'} dias úteis.`,'Vale para os pedidos novos.']):''}${muda.length?efeito([...muda.map(x=>`${x.nome}: de "${textoPrazo(prazoAtual(x),t.valor)}" para "${textoPrazo(s.prazos[x.codigo],t.valor)}".`),'Vale para os pedidos novos.']):''}</div>`;
}
function prazos(s){
 const d=s.dados,t=prazoDoSetor(d),novo=s.prazoSetor;
 return `<p class="ate-nota">O prazo conta dias úteis a partir do recebimento. Nesta etapa ele só fica guardado: a contagem e os avisos chegam depois, e valem para os pedidos novos.</p>
 <form id="ate-prazo-setor" class="ate-linha" novalidate><label class="field" for="ate-prazo-geral"><span>Prazo do setor, em dias úteis</span><input id="ate-prazo-geral" type="number" inputmode="numeric" step="1" min="${t.minimo}" max="${t.maximo}" required data-ate-campo="prazo-setor" value="${esc(novo??t.valor)}"></label><button type="submit" class="btn btn-primary" data-envio="prazo-setor">Salvar prazo do setor</button><small>${t.versao?`Vale desde ${esc(dataHora(t.inicio))}.`:`Valor inicial: ${t.padrao} dias úteis.`}</small></form>
 ${d.servicos.length?`<form id="ate-prazo-servicos" novalidate>${tabela(['Tipo de pedido','Prazo','Vale desde'],d.servicos.map(x=>{const v=s.prazos[x.codigo]??prazoAtual(x);
  return {atributos:`data-servico-linha="${esc(x.codigo)}"`,celulas:[esc(x.nome),`<span class="ate-prazo"><select id="ate-prazo-modo-${esc(x.codigo)}" data-ate-campo="prazo-modo" data-servico="${esc(x.codigo)}" aria-label="Prazo de ${esc(x.nome)}">${x.segue_calendario?opcao('CALENDARIO','Segue o calendário do serviço',v.modo):''}${opcao('SETOR',`O do setor (${t.valor} dias úteis)`,v.modo)}${opcao('PROPRIO','Próprio',v.modo)}</select>${v.modo==='PROPRIO'?`<input id="ate-prazo-dias-${esc(x.codigo)}" type="number" inputmode="numeric" step="1" min="1" max="365" required data-ate-campo="prazo-dias" data-servico="${esc(x.codigo)}" aria-label="Dias úteis de ${esc(x.nome)}" value="${esc(v.dias)}"> <span>dias úteis</span>`:''}</span>`,x.prazo.inicio?esc(dataHora(x.prazo.inicio)):'Valor inicial']};}),'Prazo de cada tipo de pedido')}
 ${resumoPrazos(s)}<div class="ate-salvar"><p>Colação e diplomas seguem o próprio calendário enquanto você não escolher outro prazo.</p>${botao('desfazer','Desfazer')}<button type="submit" class="btn btn-primary" data-envio="prazos">Salvar prazos dos serviços</button></div></form>`:resumoPrazos(s)}`;
}

// ---- Afastamentos ----
// Quem substitui a chefia durante o afastamento: uma pessoa por nomeação que ele
// atravessa. Sem nenhuma em aberto, a que ficou registrada já terminou.
const naChefiaDurante=(d,a)=>substituicoes(d).filter(c=>chefiaDe(d,c)?.pessoa_id===a.pessoa_id&&c.inicio<a.fim&&a.inicio<c.fim);
function afastamentos(d){
 return `<div class="ate-topo"><p class="ate-nota">Durante o afastamento, o pedido novo da pessoa vai para quem cobre. Sem ninguém cobrindo, ele fica sem responsável para a chefia distribuir. O portal não pergunta o motivo.</p><button type="button" class="btn btn-primary" data-ate="novo-afastamento">Registrar afastamento</button></div>
 ${d.afastamentos.length?tabela(['Pessoa','Período','Quem cobre','Situação',''],d.afastamentos.map(a=>{const naChefia=naChefiaDurante(d,a);return {atributos:`data-afastamento="${esc(a.id)}"`,celulas:[`<strong>${esc(a.pessoa??'Pessoa retirada do cadastro')}</strong>`,esc(periodo(a.inicio,a.fim)),`${esc(a.cobertura??'Ninguém')}${naChefia.map(c=>`<small>Na chefia${naChefia.length>1?`, ${esc(periodo(c.inicio,c.fim))}`:''}: ${esc(c.pessoa??'pessoa retirada do cadastro')}</small>${alertaDoCargo(c)}`).join('')||(a.substituicao_id?'<small>Na chefia: substituição já encerrada</small>':'')}`,selo(a.situacao),`${naChefia.filter(c=>c.impedimento).map(c=>botaoTrocar(d,c)+' ').join('')}${botao('editar-afastamento','Mudar',{extra:`data-id="${esc(a.id)}"`,rotulo:`Mudar o afastamento de ${a.pessoa}`})} ${botao('encerrar-afastamento','Encerrar',{extra:`data-id="${esc(a.id)}"`,rotulo:`Encerrar o afastamento de ${a.pessoa}`})}`]};}),'Afastamentos em vigor ou programados'):vazio('Nenhum afastamento em vigor ou programado.')}
 <p class="ate-nota">Na volta, nada é transferido: o que foi para outra pessoa continua com ela.</p>`;
}
// Quem está na chefia só se afasta com uma substituição que valha no período
// todo, em cada nomeação que o afastamento atravessa. Para cada uma: o trecho
// que falta cumprir e quem já substitui nele.
const REGRA_DA_CHEFIA='Quem está na chefia só se afasta com uma substituição que valha no período todo.';
const noDia=(d,dia)=>dia>hojeDe(d)?inicioDoDia(dia):d.agora;
const intervalo=(de,ate)=>de===ate?`Em ${br(de)}`:`De ${br(de)} a ${br(ate)}`;
const doTrecho=p=>intervalo(diaDe(p.de),ultimoDia(p.ate));
// Os instantes do afastamento como vão ser gravados: o dia que a pessoa não
// mudou continua sendo o instante que já está gravado.
const instantesDoAfastamento=(d,a,inicio,fim)=>({inicio:a&&inicio===diaDe(a.inicio)?a.inicio:noDia(d,inicio),fim:a&&fim===ultimoDia(a.fim)?a.fim:fimDoDia(fim)});
function trechosDaChefia(d,pessoa,{inicio,fim:termino}){
 const comeco=inicio>d.agora?inicio:d.agora;
 return nomeacoesDe(d,pessoa).map(t=>{
  const de=comeco>t.inicio?comeco:t.inicio,ate=t.fim&&t.fim<termino?t.fim:termino;
  const x=substituicoes(d).filter(c=>c.titular_chefia_id===t.id&&c.inicio<ate&&de<c.fim).sort((p,q)=>p.inicio<q.inicio?-1:1)[0];
  return {t,de,ate,x,inteira:Boolean(x)&&x.inicio<=de&&x.fim>=ate};
 }).filter(p=>p.de<p.ate);
}
// Pelas datas da janela, diz o que falta: indicar alguém para um trecho (pede)
// ou, se há mais a acertar, o que fazer com cada um. a: o afastamento que muda,
// se houver. Só fala deste setor; os outros, quem confere é o servidor.
function coberturaDaChefia(d,pessoa,inicio,fim,a){
 if(!nomeacoesDe(d,pessoa).length)return null;
 if(!inicio||!fim)return {texto:`${REGRA_DA_CHEFIA} Preencha as datas para ver se já há uma.`};
 const quando=instantesDoAfastamento(d,a,inicio,fim),trechos=trechosDaChefia(d,pessoa,quando),gravado=Boolean(a)&&quando.inicio>=a.inicio&&quando.fim<=a.fim;
 if(!trechos.length)return null;
 const quem=x=>`A substituição de ${x.pessoa??'pessoa retirada do cadastro'}, ${periodo(x.inicio,x.fim)},`;
 const pendentes=trechos.filter(p=>!p.inteira||(p.x.impedimento&&!gravado)),pode=trechos.every(p=>podeIndicar(d,p.t));
 if(pendentes.length===1&&!pendentes[0].x&&pode)return {pede:pendentes[0],ajuda:trechos.length>1?`${doTrecho(pendentes[0])}, ninguém substitui a chefia: escolha quem fica. ${trechos.filter(p=>p.x).map(p=>`${doTrecho(p)}, já há a substituição de ${p.x.pessoa??'pessoa retirada do cadastro'}.`).join(' ')}`:REGRA_DA_CHEFIA};
 if(trechos.length===1){
  const {x,inteira}=trechos[0];
  if(!x)return {texto:`${REGRA_DA_CHEFIA} A substituição é indicada pela própria chefia ou pela administração do portal.`};
  if(x.impedimento&&gravado)return {texto:`${quem(x)} está sem efeito. O afastamento continua registrado. Para colocar outra pessoa, use Trocar pessoa.`};
  if(x.impedimento)return {impede:true,texto:`Deste jeito não dá para salvar. ${quem(x)} está sem efeito. Use Trocar pessoa antes${inteira?'':', com o período todo'}, e depois volte aqui.`};
  return inteira?{texto:`${quem(x)} já cobre este afastamento neste setor.`}:{impede:true,texto:`Deste jeito não dá para salvar. ${quem(x)} não cobre o período todo. Mude as datas dela em Substituição da chefia e depois volte aqui.`};
 }
 if(pendentes.length)return {impede:true,texto:`Deste jeito não dá para salvar. O afastamento passa por ${trechos.length} períodos de chefia, e cada um precisa de uma substituição que valha nele. ${pode?'Acerte antes em Substituição da chefia e depois volte aqui:':'Quem acerta é a própria chefia ou a administração do portal, em Substituição da chefia:'}`,
  itens:pendentes.map(({x,inteira,...p})=>`${doTrecho(p)}, ${!x?'ninguém substitui. Use Indicar substituição.':x.impedimento?`a substituição de ${x.pessoa??'pessoa retirada do cadastro'} está sem efeito. Use Trocar pessoa${inteira?'':', com o período todo'}.`:`a substituição de ${x.pessoa??'pessoa retirada do cadastro'} não cobre o período todo. Use Mudar para acertar as datas.`}`)};
 return {texto:`O afastamento passa por ${trechos.length} períodos de chefia. Neste setor, cada um já tem quem substitua:`,itens:trechos.map(p=>`${doTrecho(p)}, ${p.x.pessoa??'pessoa retirada do cadastro'}${p.x.impedimento?', hoje sem efeito. O afastamento continua registrado. Para colocar outra pessoa, use Trocar pessoa':''}.`)};
}
// A indicação vai com a nomeação e o trecho que a janela mostrou: o servidor
// grava exatamente isso ou recusa. O trecho que já chegou vale de agora em diante.
const trechoEnviado=(d,p)=>({titular_chefia_id:p.t.id,inicio:p.de<=d.agora?null:p.de,fim:p.ate});
// O afastamento da janela aberta, como ela mostra agora.
function doFormulario(s){
 const d=dadosDoSetor(s),j=s.janela,v=j.campos,a=j.tipo==='editar-afastamento'?d.afastamentos.find(x=>x.id===j.id):null;
 const pessoa=a?.pessoa_id??v.pessoa,inicio=inicioEditado(a,v)??(a?diaDe(a.inicio):hojeDe(d)),fim=v.fim??(a?ultimoDia(a.fim):'');
 const cobertura=v.cobertura??a?.cobertura_pessoa_id??'',abertos=d.filas?.[pessoa]??0,jaVale=a?a.situacao!=='PROGRAMADA'||inicio===hojeDe(d):inicio===hojeDe(d);
 return {a,pessoa,inicio,fim,cobertura,abertos,jaVale,levar:Boolean(v.levar_fila)&&Boolean(cobertura)&&jaVale&&abertos>0&&abertos<=LIMITE_DO_LOTE,daChefia:coberturaDaChefia(d,pessoa,inicio,fim,a)};
}
// A fila que já está com a pessoa só vai junto se a chefia pedir (DIS-R05).
function filaJunto(d,v,{cobertura,abertos,jaVale,levar}){
 if(!abertos)return '';const quem=pessoaDe(d,cobertura)?.nome;
 if(!jaVale)return `<p class="ate-nota">${plural(abertos,'pedido está','pedidos estão')} com ela agora. Quando o afastamento começar, dá para passar a fila pelo painel do setor.</p>`;
 if(abertos>LIMITE_DO_LOTE)return `<p class="ate-nota">${abertos} pedidos estão com ela. Acima de ${LIMITE_DO_LOTE}, passe a fila em partes, pelo painel do setor.</p>`;
 return quem?`<label class="ate-marcar"><input type="checkbox" name="levar_fila" ${levar?'checked':''}><span>Passar também ${abertos===1?'o pedido que está':`os ${abertos} pedidos que estão`} com ela para ${esc(quem)}</span></label>`:`<p class="ate-nota">${plural(abertos,'pedido está','pedidos estão')} com ela. Escolha quem cobre para poder passar a fila junto.</p>`;
}
// Depois de uma recusa, com a lista já relida: a pessoa indicada só continua
// escolhida se a nomeação e o trecho que ela cobriria ainda são os mesmos. Se
// não são, a indicação sai, a janela diz o que mudou e quem confirma escolhe
// de novo.
const DA_COBERTURA=['AFASTAMENTO_EXIGE_SUBSTITUICAO','COBERTURA_MUDOU','SUBSTITUICAO_JA_EXISTE','SUBSTITUICAO_SEM_CHEFIA'];
function conferirIndicacao(s,{codigo,texto,dados,novoId}){
 const d=dadosDoSetor(s),j=s.janela,enviada=dados.substituicao;
 if(!j||outroSetor(s)||sumiu(s))return null;
 if(dados.acao==='INDICAR'){
  const t=nomeacaoNoDia(d,j.campos.inicio??hojeDe(d));if(t?.id===dados.titular_chefia_id)return null;
  delete j.campos.pessoa;
  return `${texto} A chefia destas datas não é mais a que estava nesta janela, e a escolha de ${pessoaDe(d,dados.pessoa_id)?.nome??'quem substituiria'} foi retirada. ${t?`A que aparece agora é a de ${t.pessoa}, ${periodo(t.inicio,t.fim)}.`:'Não há uma chefia para a qual você possa indicar alguém nessa data.'} Confira, escolha a pessoa e confirme de novo.`;
 }
 if(!enviada)return null;
 j.idSubstituicao=novoId();
 const {pessoa,daChefia}=doFormulario(s),falta=daChefia?.pede,agora=falta&&trechoEnviado(d,falta),comecou=x=>x===null||x<=d.agora;
 const mesmo=Boolean(agora)&&agora.titular_chefia_id===enviada.titular_chefia_id&&agora.fim===enviada.fim&&(agora.inicio===enviada.inicio||(comecou(agora.inicio)&&comecou(enviada.inicio)));
 const escolhida=podeSubstituir(d,[pessoa]).find(p=>p.id===enviada.pessoa_id),nome=pessoaDe(d,enviada.pessoa_id)?.nome??'quem estava escolhido';
 if(mesmo&&escolhida&&!escolhida.impedida)return null;
 delete j.campos.substituta;
 const antes=DA_COBERTURA.includes(codigo)?'Nada foi salvo.':texto;
 if(mesmo)return `${antes} A indicação de ${nome} foi retirada, porque a pessoa não pode mais substituir a chefia. Escolha outra e confirme de novo.`;
 return `${antes} O período a cobrir na chefia mudou enquanto esta janela estava aberta. A indicação de ${nome}, ${enviada.inicio===null?`até ${br(ultimoDia(enviada.fim))}`:periodo(enviada.inicio,enviada.fim)}, não serve mais e foi retirada. ${falta?`Agora falta quem fique na chefia ${doTrecho(falta).toLowerCase()}. Escolha a pessoa e confirme de novo.`:daChefia?'Veja abaixo como ficou a chefia nestas datas e confirme de novo.':'Nestas datas, a pessoa não está mais na chefia deste setor. Confira e confirme de novo.'}`;
}
const avisoDaCobertura=({impede,texto,itens=[]})=>{const classe=impede?'notice notice-warning':'ate-nota';return itens.length?`<div class="${classe}"><p>${esc(texto)}</p><ul>${itens.map(i=>`<li>${esc(i)}</li>`).join('')}</ul></div>`:`<p class="${classe}">${esc(texto)}</p>`;};
function janelaAfastamento(s){
 const d=s.dados,v=s.janela.campos,form=doFormulario(s),{a,pessoa,inicio,fim,cobertura,abertos,levar,daChefia}=form,programado=a?.situacao==='PROGRAMADA';
 const nome=a?.pessoa??pessoaDe(d,pessoa)?.nome,substituta=daChefia?.pede?v.substituta:'';
 const subst=daChefia?.pede?campo('substituta','Quem substitui na chefia',`<select name="substituta" aria-label="Quem substitui na chefia" required>${opcao('','Escolha a pessoa',v.substituta)}${opcoesDaSubstituta(d,pessoa,v.substituta)}</select>`,daChefia.ajuda):daChefia?avisoDaCobertura(daChefia):'';
 return janela(s,{id:'afastamento',kicker:'Afastamentos',titulo:a?'Mudar o afastamento':'Registrar afastamento',subtitulo:a?`${a.pessoa}. Gravado agora: ${periodo(a.inicio,a.fim)}.`:'',confirmar:a?'Salvar mudança':'Registrar',
  corpo:`${a?'':campo('pessoa','Quem se afasta',`<select name="pessoa" aria-label="Quem se afasta" required>${opcoesDePessoas(d.pessoas,v.pessoa)}</select>`)}
  ${campoData('inicio','Começa em',inicio,{min:a?(programado?amanhaDe(d):''):'',obrigatorio:true,travado:Boolean(a)&&!programado,dica:a&&!programado?'Já começou, então não muda mais.':'Hoje vale a partir de agora.'})}
  ${campoData('fim','Último dia fora',fim,{min:hojeDe(d),obrigatorio:true})}
  ${campo('cobertura','Quem cobre (opcional)',`<select name="cobertura" aria-label="Quem cobre (opcional)">${opcoesDePessoas(d.pessoas.filter(p=>p.id!==pessoa),cobertura,'Ninguém: a chefia distribui')}</select>`,'Para receber o pedido, quem cobre também precisa da permissão de alterar no serviço.')}
  <div data-ate-parcial="fila">${filaJunto(d,v,form)}</div>
  <div data-ate-parcial="substituta">${subst}</div>
  ${efeito([`${nome??'A pessoa escolhida'} fica em afastamento${fim?` de ${br(inicio)} a ${br(fim)}`:''}.`,cobertura?`Pedidos novos destinados a ela iriam para ${pessoaDe(d,cobertura)?.nome??'quem cobre'}, se tiver acesso ao serviço.`:'Pedidos novos destinados a ela ficariam sem responsável, para a chefia distribuir.',substituta?`${pessoaDe(d,substituta)?.nome} substitui a chefia ${doTrecho(daChefia.pede).toLowerCase()}.`:'',levar?`${abertos===1?'O pedido que está':`Os ${abertos} pedidos que estão`} com ela agora ${abertos===1?'passa':'passam'} para ${pessoaDe(d,cobertura)?.nome} ao confirmar. Na volta, nada retorna sozinho.`:'Os pedidos que já estão com ela continuam com ela.'])}`});
}

// ---- Substituição da chefia ----
const podeSubstituir=(d,fora)=>d.pessoas.filter(p=>!fora.includes(p.id)).map(p=>({...p,impedida:p.bloqueio||(d.servicos.length>0&&!p.edita.length),rotulo:p.bloqueio?`${p.nome} · com bloqueio em um serviço do setor`:d.servicos.length&&!p.edita.length?`${p.nome} · Pessoa sem acesso`:p.nome}));
const opcoesDaSubstituta=(d,titular,atual,anterior)=>opcoesDePessoas(podeSubstituir(d,[titular,anterior]),atual,null);
const botaoTrocar=(d,c)=>podeIndicar(d,chefiaDe(d,c))?botao('trocar-substituicao','Trocar pessoa',{extra:`data-id="${esc(c.id)}"`,rotulo:`Trocar pessoa da substituição de ${c.pessoa}`}):'';
// A substituição que nasce na aba é da nomeação em que ela começa.
function nomeacaoNoDia(d,dia){
 const quando=noDia(d,dia);
 return d.chefias.find(c=>c.papel==='TITULAR'&&c.inicio<=quando&&(!c.fim||quando<c.fim)&&podeIndicar(d,c));
}
// A data muda sem recriar a janela. Atualize a chefia e as opções juntas,
// sem oferecer a nova titular como substituta de si mesma.
function campoIndicacao(d,t,pessoa){
 const aviso=t?`Chefia: ${t.pessoa}, ${periodo(t.inicio,t.fim)}.`:'Escolha uma data em que você possa indicar uma substituição para a chefia.';
 const controle=`<select name="pessoa" aria-label="Quem substitui" required>${opcao('','Escolha a pessoa',pessoa)}${t?opcoesDaSubstituta(d,t.pessoa_id,pessoa):''}</select>`;
 return `<div data-ate-parcial="indicacao"><p class="ate-nota" role="status">${esc(aviso)}</p>${campo('pessoa','Quem substitui',controle,'Precisa de vínculo ativo no setor e da permissão de alterar em pelo menos um serviço dele.')}</div>`;
}
function substituicao(d){
 const t=titularDe(d),lista=substituicoes(d),indica=podeIndicar(d,t);
 const seguintes=d.mestre?d.chefias.filter(c=>c.papel==='TITULAR'&&c.pessoa_id!==t?.pessoa_id):[];
 return `<div class="ate-topo"><p class="ate-nota">${t?`Chefia: <strong>${esc(t.pessoa)}</strong>, ${esc(nomeacoesDe(d,t.pessoa_id).map(c=>periodo(c.inicio,c.fim)).join('; depois, '))}. ${seguintes.map(c=>`Chefia programada: <strong>${esc(c.pessoa)}</strong>, ${esc(periodo(c.inicio,c.fim))}.`).join(' ')}`:'Este setor está sem chefia. A administração do portal define a chefia em Cargos.'} Quem substitui pode configurar o setor junto com a chefia. Só a chefia titular ou a administração do portal pode indicar outra pessoa.</p>${t&&indica?'<button type="button" class="btn btn-primary" data-ate="nova-substituicao">Indicar substituição</button>':''}</div>
 ${lista.length?tabela(['Quem substitui','Período','Situação',''],lista.map(c=>({atributos:`data-substituicao="${esc(c.id)}"`,celulas:[`<strong>${esc(c.pessoa??'Pessoa retirada do cadastro')}</strong>${alertaDoCargo(c)}`,esc(periodo(c.inicio,c.fim)),seloDoCargo(c),podeIndicar(d,chefiaDe(d,c))?`${botaoTrocar(d,c)} ${botao('editar-substituicao','Mudar',{extra:`data-id="${esc(c.id)}"`,rotulo:`Mudar a substituição de ${c.pessoa}`})} ${botao('encerrar-substituicao','Encerrar',{extra:`data-id="${esc(c.id)}"`,rotulo:`Encerrar a substituição de ${c.pessoa}`})}`:'']})),'Substituições em vigor ou programadas'):vazio('Nenhuma substituição em vigor ou programada.')}
 ${indica?'':'<p class="ate-nota">Só a chefia ou a administração do portal indica, muda ou encerra uma substituição.</p>'}`;
}
function janelaSubstituicao(s){
 const d=dadosDoSetor(s),j=s.janela,v=j.campos,c=j.tipo==='editar-substituicao'?d.chefias.find(x=>x.id===j.id):null,programada=c?.situacao==='PROGRAMADA';
 const inicio=inicioEditado(c,v)??(c?diaDe(c.inicio):hojeDe(d)),t=c?chefiaDe(d,c):nomeacaoNoDia(d,inicio),fim=v.fim??(c?ultimoDia(c.fim):'');
 const pessoa=t&&v.pessoa!==t.pessoa_id?v.pessoa:null,quem=c?.pessoa??pessoaDe(d,pessoa)?.nome;
 return janela(s,{id:'substituicao',kicker:'Substituição da chefia',titulo:c?'Mudar a substituição':'Indicar quem substitui a chefia',subtitulo:c?`${c.pessoa}. Gravado agora: ${periodo(c.inicio,c.fim)}.`:'',confirmar:c?'Salvar mudança':'Indicar',
  corpo:`${c?'':campoIndicacao(d,t,pessoa)}
  ${campoData('inicio','Começa em',inicio,{min:c?(programada?amanhaDe(d):''):hojeDe(d),obrigatorio:true,travado:Boolean(c)&&!programada,dica:c&&!programada?'Já começou, então não muda mais.':'Hoje vale a partir de agora.'})}
  ${campoData('fim','Último dia',fim,{min:hojeDe(d),obrigatorio:true})}
  ${efeito([`${quem??'A pessoa escolhida'} passa a configurar os destinos, os prazos e os afastamentos do setor${fim?`, de ${br(inicio)} a ${br(fim)}`:''}. Termina sozinho no fim do último dia.`,!c&&t&&nomeacoesDe(d,t.pessoa_id).length>1?`Vale na chefia ${periodo(t.inicio,t.fim)}, e precisa caber nela. Cada período de chefia tem a sua substituição.`:'','A chefia continua podendo fazer tudo no período.',acessoDaSubstituta()])}`});
}

// ---- Trocar quem substitui ----
// Uma gravação só: a pessoa anterior sai, a nova assume e o afastamento da
// chefia continua valendo. A janela diz tudo o que muda antes de salvar.
const diaVizinho=(dia,n)=>diaDe(new Date(Date.parse(inicioDoDia(dia))+n*86400000).toISOString());
const ligadosA=(d,c)=>d.afastamentos.filter(a=>a.substituicao_id===c.id);
function janelaTroca(s){
 const d=s.dados,j=s.janela,v=j.campos,c=d.chefias.find(x=>x.id===j.id),t=chefiaDe(d,c),ligados=ligadosA(d,c),programada=c.situacao==='PROGRAMADA';
 const comeco=programada?diaDe(c.inicio):hojeDe(d),termino=ultimoDia(c.fim),inicio=inicioEditado(c,v)??comeco,fim=v.fim??termino,nova=pessoaDe(d,v.pessoa)?.nome??'A pessoa escolhida';
 const dias=(lista,qual)=>lista.map(qual).sort(),primeiroFora=dias(ligados,a=>diaDe(a.inicio))[0],ultimoFora=dias(ligados,a=>ultimoDia(a.fim)).at(-1);
 return janela(s,{id:'troca',kicker:'Substituição da chefia',titulo:'Trocar quem substitui a chefia',subtitulo:`Agora: ${c.pessoa}, ${periodo(c.inicio,c.fim)}.`,confirmar:'Trocar pessoa',
  corpo:`${campo('pessoa','Quem passa a substituir',`<select name="pessoa" aria-label="Quem passa a substituir" required>${opcao('','Escolha a pessoa',v.pessoa)}${opcoesDaSubstituta(d,t?.pessoa_id,v.pessoa,c.pessoa_id)}</select>`,'Precisa de vínculo ativo no setor e da permissão de alterar em pelo menos um serviço dele.')}
  ${campoData('inicio','Começa em',inicio,{min:programada?amanhaDe(d):'',max:programada?primeiroFora:'',obrigatorio:true,travado:!programada,dica:programada?'':'A substituição já começou, então a troca vale a partir de agora.'})}
  ${campoData('fim','Último dia',fim,{min:ultimoFora??hojeDe(d),max:ultimoDia(t?.fim),obrigatorio:true})}
  ${efeito([programada?`A substituição de ${c.pessoa} nem começa.`:`${c.pessoa} deixa a substituição agora. O que já foi configurado continua valendo.`,
   `${nova} substitui a chefia ${programada?`de ${br(inicio)}`:'de agora'}${fim?` a ${br(fim)}`:''}.`,
   ...ligados.map(a=>`O afastamento de ${a.pessoa}, ${periodo(a.inicio,a.fim)}, continua valendo, com ${v.pessoa?nova:'a nova pessoa'} na chefia.`),
   programada&&inicio>comeco?`${intervalo(comeco,diaVizinho(inicio,-1))}, ninguém substitui a chefia.`:'',fim&&fim<termino?`${intervalo(diaVizinho(fim,1),termino)}, ninguém substitui a chefia.`:'',
   c.impedimento==='BLOQUEIO_PESSOAL'?`O bloqueio de ${c.pessoa} continua como está.`:'',acessoDaSubstituta()])}`});
}
// Outra pessoa encerrou ou trocou a linha enquanto a janela estava aberta.
const EXISTENTE=/^(editar|trocar)-/;
const sumiu=s=>EXISTENTE.test(s.janela?.tipo??'')&&![...s.dados.chefias,...s.dados.afastamentos].some(x=>x.id===s.janela.id);
// A janela é do setor em que foi aberta. Se a pessoa deixou de cuidar dele, a
// página passa para outro setor, e o que foi preenchido não vai junto.
const outroSetor=s=>s.janela?.unidade!==undefined&&s.janela.unidade!==s.unidade;
const janelaOutroSetor=s=>janela(s,{id:'outro-setor',kicker:'Serviços e destinos',titulo:'Esta janela era de outro setor',semSalvar:true,corpo:'<p>Nada foi salvo. Você deixou de cuidar daquele setor enquanto esta janela estava aberta, e a página agora mostra outro. Feche a janela e, se for o caso, comece de novo.</p>'});
const janelaSumiu=s=>janela(s,{id:'sumiu',kicker:'Serviços e destinos',titulo:'Este registro já terminou',semSalvar:true,corpo:'<p>Ele foi encerrado ou trocado enquanto esta janela estava aberta. Feche e confira a lista atualizada.</p>'});

// ---- Encerrar ----
const ENCERRAR={
 'encerrar-afastamento':{operacao:'ATE.AFASTAMENTO.GRAVAR',lista:d=>d.afastamentos,titulo:'Encerrar o afastamento',ok:'Afastamento encerrado.',efeitos:x=>[`${x.pessoa} volta agora.`,'Os pedidos novos voltam a ir para ela conforme a distribuição. O que foi para outra pessoa não é transferido de volta.']},
 'encerrar-substituicao':{operacao:'ATE.CHEFIA.SUBSTITUIR',lista:d=>d.chefias,titulo:'Encerrar a substituição',ok:'Substituição encerrada.',efeitos:x=>[`${x.pessoa} deixa de configurar o setor agora.`,'O que já foi configurado continua valendo.']},
};
function janelaEncerrar(s){
 const j=s.janela,def=ENCERRAR[j.tipo],x=def.lista(s.dados).find(i=>i.id===j.id);
 return janela(s,{id:'encerrar',kicker:'Serviços e destinos',titulo:def.titulo,subtitulo:x?.pessoa??'',confirmar:'Encerrar agora',perigo:true,semSalvar:!x,corpo:x?efeito(def.efeitos(x)):'<p>Já estava encerrado. Não há nada a fazer.</p>'});
}

// ---- Página ----
function cabecalho(s,d){
 const lista=setoresDaConta(s.meus),meu=s.meus.cargos.find(c=>c.exerce&&c.unidade_id===s.unidade);
 const papel=d?.papel==='TITULAR'?`Você está na chefia deste setor ${meu?periodo(meu.inicio,meu.fim):''}.`:d?.papel==='SUBSTITUTA'?`Você está substituindo a chefia deste setor ${meu?periodo(meu.inicio,meu.fim):''}.${d.mestre?' Você mantém os poderes de administração do portal.':''}`:d?.papel==='MESTRE'?'Você está vendo como administração do portal.':'';
 const setor=lista.find(u=>u.id===s.unidade);
 return `<div class="ate-topo ate-setor">${lista.length>1?`<label class="field" for="ate-unidade"><span>Setor</span><select id="ate-unidade" data-ate-campo="unidade">${lista.map(u=>opcao(u.id,`${u.sigla} · ${u.nome}`,s.unidade)).join('')}</select></label>`:`<h2>${esc(setor?`${setor.sigla} · ${setor.nome}`:'')}</h2>`}<p>${esc(papel)}</p></div>${d&&!d.chefias.some(emEfeito)&&d.servicos.some(x=>x.destino.modo!=='EQUIPE_DO_SETOR')?'<p class="notice notice-warning" role="note">Este setor está sem chefia em exercício. O que for configurado fica guardado, '+(filas().ligada?'mas falta quem distribua os pedidos sem responsável':'mas a próxima etapa exige uma chefia aqui')+', a não ser que todos os tipos de pedido fiquem com "Qualquer pessoa do setor".</p>':''}${d?coberturaAAjustar(d):''}`;
}
// A chefia vê em qualquer aba que a cobertura dela não vale; o motivo fica na
// linha da substituição.
function coberturaAAjustar(d){
 const nomes=d.papel==='SUBSTITUTA'&&!d.mestre?[]:substituicoes(d).filter(c=>c.impedimento).map(c=>c.pessoa??'pessoa retirada do cadastro');
 return nomes.length?`<p class="notice notice-warning" role="note">A substituição da chefia por ${esc(nomes.join(' e por '))} está sem efeito. Veja o motivo em Substituição da chefia e use Trocar pessoa.</p>`:'';
}
export function renderServicosDestinos(s){
 if(!s.meus)return semDados(s,'os serviços do setor');
 const avisos=avisosDeCargo(s.meus).map(t=>`<p class="notice notice-info" role="note">${esc(t)}</p>`).join('');
 if(!setoresDaConta(s.meus).length)return `${avisosDaTela(s)}${avisos}<section class="panel"><h2>Nenhum setor para configurar agora</h2><p>${s.meus.cargos.length?'Esta tela abre o painel do setor enquanto o seu cargo estiver em vigor.':'Esta tela é da chefia de cada setor e de quem a substitui. Você não tem um cargo registrado.'}</p></section>`;
 if(!s.dados)return `${avisos}${cabecalho(s)}${semDados(s,'os serviços do setor')}`;
 const d=dadosDoSetor(s),j=s.janela?.tipo;
 const html={distribuicao:()=>distribuicao(s),prazos:()=>prazos(s),afastamentos:()=>afastamentos(d),substituicao:()=>substituicao(d),historico:()=>historico(d.historico,nomeDoServico(d))}[s.aba]();
 const modal=!j?'':outroSetor(s)?janelaOutroSetor(s):ENCERRAR[j]?janelaEncerrar(s):sumiu(s)?janelaSumiu(s):j==='trocar-substituicao'?janelaTroca(s):j.endsWith('afastamento')?janelaAfastamento(s):janelaSubstituicao(s);
 return `${avisosDaTela(s)}${avisos}${avisoDaEtapa()}<section class="panel ate-tela">${cabecalho(s,d)}${abas(ABAS,s.aba,'destinos',html,'Partes da configuração do setor')}</section>${modal}`;
}

// ---- Envio ----
// A lista já foi relida quando estas frases aparecem: a janela mostra como a
// substituição está agora, e a pessoa confirma de novo.
const RECUSAS_DA_TROCA={AFASTAMENTO_DEPENDE:'Com estas datas, um afastamento da chefia ficaria sem substituição. Aumente o período da troca e confirme de novo.',
 INICIO_JA_PASSOU:'A substituição começou enquanto esta janela estava aberta. A lista foi atualizada: agora a troca vale a partir da gravação. Confira o período e confirme de novo.',
 INICIO_RETROATIVO:'A data escolhida para começar já passou. A lista foi atualizada. Confira o período e confirme de novo.'};
function enviarJanela(s){
 const j=s.janela,v=j.campos,d=dadosDoSetor(s),unidade_id=d.setor.id;
 if(j.tipo.endsWith('afastamento')){
  const {a,inicio,fim,daChefia,levar,abertos}=doFormulario(s),fila=levar?{levar_fila:abertos}:{},substituicao=daChefia?.pede&&v.substituta?{id:j.idSubstituicao,pessoa_id:v.substituta,...trechoEnviado(d,daChefia.pede)}:null;
  if(!a)return ['ATE.AFASTAMENTO.GRAVAR',{acao:'REGISTRAR',id:j.id,versao:0,unidade_id,pessoa_id:v.pessoa,inicio:inicioEscolhido(inicio,hojeDe(d)),fim:fimDoDia(fim),cobertura_pessoa_id:v.cobertura||null,substituicao,...fila},levar?`Afastamento registrado, e ${plural(abertos,'pedido passou','pedidos passaram')} para quem cobre.`:'Afastamento registrado.'];
  return ['ATE.AFASTAMENTO.GRAVAR',{acao:'ALTERAR',id:a.id,versao:a.versao,unidade_id,inicio:inicio!==diaDe(a.inicio)?inicioDoDia(inicio):null,fim:instantesDoAfastamento(d,a,inicio,fim).fim,cobertura_pessoa_id:(v.cobertura??a.cobertura_pessoa_id)||null,substituicao,...fila},levar?`Mudança salva, e ${plural(abertos,'pedido passou','pedidos passaram')} para quem cobre.`:'Mudança salva.'];
 }
 const c=EXISTENTE.test(j.tipo)?d.chefias.find(x=>x.id===j.id):null,escolhido=inicioEditado(c,v),comecaEm=c&&escolhido&&escolhido!==diaDe(c.inicio)?inicioDoDia(escolhido):null,terminaEm=c&&(v.fim?fimDoDia(v.fim):c.fim);
 if(j.tipo==='trocar-substituicao')return ['ATE.CHEFIA.SUBSTITUIR',{acao:'TROCAR',id:c.id,versao:c.versao,unidade_id,nova_id:j.idSubstituicao,pessoa_id:v.pessoa,inicio:comecaEm,fim:terminaEm,afastamentos:ligadosA(d,c).map(a=>({id:a.id,versao:a.versao}))},'Pessoa trocada na substituição da chefia.'];
 if(!c){
  const inicio=v.inicio??hojeDe(d),t=nomeacaoNoDia(d,inicio);
  if(!t||!v.pessoa||v.pessoa===t.pessoa_id)return null;
  return ['ATE.CHEFIA.SUBSTITUIR',{acao:'INDICAR',id:j.id,versao:0,unidade_id,titular_chefia_id:t.id,pessoa_id:v.pessoa,inicio:inicioEscolhido(inicio,hojeDe(d)),fim:fimDoDia(v.fim)},'Substituição indicada.'];
 }
 return ['ATE.CHEFIA.SUBSTITUIR',{acao:'ALTERAR',id:c.id,versao:c.versao,unidade_id,inicio:comecaEm,fim:terminaEm},'Mudança salva.'];
}
const RECUSAS_DA_FILA={FILA_MUDOU:'A fila dela mudou enquanto esta janela estava aberta. Nada foi salvo. Confira a quantidade e confirme de novo.',
 PESSOA_SEM_ACESSO:'Quem cobre não pode atender todos os pedidos que estão com ela. Nada foi salvo. Escolha outra pessoa, ou desmarque a passagem da fila e distribua pelo painel do setor.'};
// Quantos pedidos abertos estão com cada pessoa. Sem isso, a tela só não
// oferece passar a fila junto.
const lerFilas=async(api,setor)=>{if(!filas().ligada||!setor)return null;try{const p=(await api.operacao('ATE.PAINEL.CONSULTAR',{setor})).resultado;return Object.fromEntries(p.pessoas.map(x=>[x.id,x.pendencias.fazer+x.pendencias.espera]));}catch{return null;}};
const novo=tipo=>(b,ctx)=>ctx.abrir({tipo,id:ctx.novoId(),idSubstituicao:ctx.novoId(),unidade:ctx.s.unidade},b);
const existente=tipo=>(b,ctx)=>ctx.abrir({tipo,id:b.dataset.id,idSubstituicao:ctx.novoId(),unidade:ctx.s.unidade},b);
// Um id por linha nova, o mesmo nas novas tentativas do mesmo rascunho.
const idDe=(s,k,ctx)=>s.ids[k]??=ctx.novoId();
export const telaServicosDestinos={
 inicial:()=>({carregando:true,meus:null,dados:null,unidade:null,aba:/[?&]aba=afastamentos(&|$)/.test(globalThis.location?.hash??'')?'afastamentos':'distribuicao',janela:null,destinos:{},prazos:{},prazoSetor:null,ids:{}}),
 abas:()=>ABAS,render:renderServicosDestinos,
 async carregar(api,s){
  s.meus=(await api.operacao('ATE.CARGOS.MEUS')).resultado;
  const lista=setoresDaConta(s.meus);if(!lista.some(u=>u.id===s.unidade))s.unidade=lista[0]?.id??null;
  if(!s.unidade)return null;
  const [r,porPessoa]=await Promise.all([api.operacao('ATE.CONFIG.CONSULTAR',{unidade_id:s.unidade}),s.aba==='afastamentos'?lerFilas(api,s.unidade):null]);
  return {...r.resultado,filas:porPessoa};
 },
 // O que já está gravado, ou saiu do setor, deixa de ser mudança pendente.
 aoCarregar(s){
  const d=s.dados;if(!d)return;
  for(const k of Object.keys(s.destinos)){const x=d.servicos.find(i=>i.codigo===k);if(!x||s.destinos[k]===valorDoDestino(x))delete s.destinos[k];}
  for(const k of Object.keys(s.prazos)){const x=d.servicos.find(i=>i.codigo===k);if(!x||mesmoPrazo(s.prazos[k],prazoAtual(x)))delete s.prazos[k];}
  if(s.prazoSetor!==null&&Number(s.prazoSetor)===prazoDoSetor(d).valor)s.prazoSetor=null;
 },
 async aoTrocarAba(ctx){const s=ctx.s,d=s.dados;if(s.aba!=='afastamentos'||!d||d.filas)return;const porPessoa=await lerFilas(ctx.api,d.setor.id);if(porPessoa&&ctx.s.dados===d){d.filas=porPessoa;if(ctx.s.janela)ctx.pintarParciais();}},
 temRascunho:s=>Object.keys(s.destinos).length>0||Object.keys(s.prazos).length>0||s.prazoSetor!==null,
 descartar(s){s.destinos={};s.prazos={};s.prazoSetor=null;s.ids={};},
 acoes:{
  desfazer(_b,ctx){ctx.descartar();ctx.paint();},
  'salvar-destinos'(_b,ctx){const s=ctx.s,itens=s.dados.servicos.filter(x=>s.destinos[x.codigo]).map(x=>{const v=s.destinos[x.codigo],direto=!SEM_PESSOA[v];return {id:idDe(s,'D'+x.codigo,ctx),servico:x.codigo,versao:x.destino.versao,modo:direto?'PESSOA':v,pessoa_id:direto?v:null};});if(itens.length)void ctx.salvar('ATE.DESTINO.GRAVAR',{unidade_id:s.dados.setor.id,itens},{ok:'Distribuição salva. Vale para os pedidos novos.',aoConcluir(){s.destinos={};s.ids={};}});},
  'novo-afastamento':novo('novo-afastamento'),'editar-afastamento':existente('editar-afastamento'),'encerrar-afastamento':existente('encerrar-afastamento'),
  'nova-substituicao':novo('nova-substituicao'),'editar-substituicao':existente('editar-substituicao'),'trocar-substituicao':existente('trocar-substituicao'),'encerrar-substituicao':existente('encerrar-substituicao'),
 },
 aoMudar(el,ctx){
  const s=ctx.s,d=s.dados,campo=el.dataset.ateCampo,x=d?.servicos.find(i=>i.codigo===el.dataset.servico);
  if(campo==='unidade'){if(!ctx.largar()){ctx.paint();return;}ctx.descartar();s.unidade=el.value;s.ok='';void ctx.carregar({inicio:true});return;}
  if(campo==='destino'){if(el.value===valorDoDestino(x))delete s.destinos[x.codigo];else s.destinos[x.codigo]=el.value;ctx.avisarRascunho();ctx.paint();return;}
  if(campo==='prazo-setor')s.prazoSetor=el.value!==''&&Number(el.value)===prazoDoSetor(d).valor?null:el.value;
  else{const v={...(s.prazos[x.codigo]??prazoAtual(x)),...(campo==='prazo-modo'?{modo:el.value}:{dias:el.value})};if(mesmoPrazo(v,prazoAtual(x)))delete s.prazos[x.codigo];else s.prazos[x.codigo]=v;}
  ctx.avisarRascunho();if(campo==='prazo-modo')ctx.paint();else ctx.pintarParciais();
 },
 enviar(form,ctx){
  const s=ctx.s,d=s.dados,unidade_id=d.setor.id;
  if(form.id==='ate-prazo-setor'){if(s.prazoSetor===null){s.ok='O prazo do setor já é este.';ctx.paint();return;}
   return void ctx.salvar('ATE.PARAMETRO.GRAVAR',{unidade_id,itens:[{id:idDe(s,'P',ctx),parametro:'PRAZO_SETOR',versao:prazoDoSetor(d).versao,valor:Number(s.prazoSetor)}]},{ok:'Prazo do setor salvo. Vale para os pedidos novos.',aoConcluir(){s.prazoSetor=null;delete s.ids.P;}});}
  if(form.id==='ate-prazo-servicos'){
   const itens=d.servicos.filter(x=>s.prazos[x.codigo]).map(x=>{const v=s.prazos[x.codigo];return {id:idDe(s,'Z'+x.codigo,ctx),servico:x.codigo,versao:x.prazo.versao,modo:v.modo,dias:v.modo==='PROPRIO'?Number(v.dias):null};});
   if(!itens.length){s.ok='Nenhum prazo foi mudado.';ctx.paint();return;}
   return void ctx.salvar('ATE.PRAZO.GRAVAR',{unidade_id,itens},{ok:'Prazos salvos. Valem para os pedidos novos.',aoConcluir(){s.prazos={};s.ids={};}});}
  if(outroSetor(s)||sumiu(s))return;
  const j=s.janela,fim=ENCERRAR[j.tipo];
  if(fim){const x=fim.lista(d).find(i=>i.id===j.id);return void ctx.salvar(fim.operacao,{acao:'ENCERRAR',id:x.id,versao:x.versao,unidade_id},{ok:fim.ok});}
  const envio=enviarJanela(s);if(!envio)return;
  const [operacao,dados,ok]=envio;
  void ctx.salvar(operacao,dados,{ok,mensagens:dados.acao==='TROCAR'?RECUSAS_DA_TROCA:dados.levar_fila?RECUSAS_DA_FILA:{},aoRecusar:recusa=>conferirIndicacao(s,recusa),novoId:dados.nova_id??(dados.versao===0?dados.id:null),jaGravado:id=>[...(s.dados?.chefias??[]),...(s.dados?.afastamentos??[])].some(x=>x.id===id)});
 },
};
export const criarControleServicosDestinos=({config=trtConfig,onDirty,aoGravar,cliente}={})=>criarTelaAte({config,tela:telaServicosDestinos,onDirty,aoGravar,cliente});
