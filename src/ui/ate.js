// Peças comuns das telas da etapa 1A dos chamados (Cargos e Serviços e
// destinos): datas, situações, mensagens e o aviso do que já vale.
import {esc} from './escape.js';
import {captureFocus,restoreFocus} from './focus.js';
import {nextTabId} from './tabs.js';
import {renderFichaModal} from './ficha-modal.js';
import {criarClienteTrt} from '../modules/trancamento-total.js';
import {filas} from '../modules/filas-estado.js';

// ---- Datas ----
// A tela mostra e pede dias em Brasília; a API troca instantes em UTC. O
// "até" inclui o dia inteiro na tela e é exclusivo no banco (meia-noite do dia
// seguinte). Brasília está em -03:00 o ano todo desde 2019.
const FUSO='America/Sao_Paulo';
export const diaDe=iso=>iso?new Date(iso).toLocaleDateString('en-CA',{timeZone:FUSO}):'';
export const ultimoDia=iso=>iso?diaDe(new Date(Date.parse(iso)-1).toISOString()):'';
export const inicioDoDia=dia=>new Date(dia+'T00:00:00-03:00').toISOString();
export const fimDoDia=dia=>new Date(Date.parse(inicioDoDia(dia))+86400000).toISOString();
// Hoje vai como "agora" (null): meia-noite de hoje já passou.
export const inicioEscolhido=(dia,hoje)=>!dia||dia===hoje?null:inicioDoDia(dia);
// O que já começou não muda de início: a janela mostra e envia o que está
// gravado, mesmo que outra data tenha sido escolhida antes de começar.
export const inicioEditado=(x,campos)=>!x||x.situacao==='PROGRAMADA'?campos.inicio:undefined;
export const br=dia=>dia?dia.split('-').reverse().join('/'):'';
export const dataBr=iso=>br(diaDe(iso));
export const dataHora=iso=>iso?dataBr(iso)+' às '+new Date(iso).toLocaleTimeString('pt-BR',{timeZone:FUSO,hour:'2-digit',minute:'2-digit'}).replace(':','h'):'';
export const periodo=(inicio,fim)=>fim?`de ${dataBr(inicio)} a ${br(ultimoDia(fim))}`:`desde ${dataBr(inicio)}, sem data para terminar`;

// ---- Situações e papéis ----
const SITUACAO={EM_EXERCICIO:['Em vigor','ok'],PROGRAMADA:['Programada','info'],ENCERRADA:['Encerrada','warning']};
export const selo=(situacao,rotulo)=>{const [nome,cor]=SITUACAO[situacao]??[situacao,'info'];return `<span class="state state-${cor}">${esc(rotulo??nome)}</span>`;};
export const PAPEL={MESTRE:'administração do portal',TITULAR:'chefia',SUBSTITUTA:'em substituição à chefia'};

// ---- Cargo registrado, mas sem efeito ----
// O servidor diz por que o cargo não vale (impedimento), sem dizer qual serviço
// ou regra. no_setor e incompativel olham o período inteiro e avisam antes.
const SEM_EFEITO={
 SEM_VINCULO:['Sem vínculo ativo neste setor. O cargo fica sem efeito até o vínculo voltar.','falta o vínculo ativo no setor'],
 CHEFIA_FORA_DO_PERIODO:['Está fora do período da chefia que substitui. A substituição fica sem efeito até as datas serem ajustadas.','as datas da substituição estão fora do período da chefia'],
 BLOQUEIO_PESSOAL:['Tem bloqueio em um serviço do setor. A substituição fica sem efeito. Use Trocar pessoa, em Serviços e destinos, ou peça à administração do portal para rever o bloqueio em Comunidade IPUSP.','há um bloqueio seu em um serviço do setor'],
 FUNCOES_INCOMPATIVEIS:['Tem acesso dos dois lados da 2ª via do BUSP (Graduação e Financeiro). O cargo fica sem efeito até isso ser resolvido.','há acesso dos dois lados da 2ª via do BUSP'],
};
const causaDe=c=>c.impedimento??(c.no_setor===0?'SEM_VINCULO':c.incompativel?'FUNCOES_INCOMPATIVEIS':null);
export const alertaDoCargo=c=>{const texto=SEM_EFEITO[causaDe(c)]?.[0];return texto?`<small class="ate-alerta">${esc(texto)}</small>`:'';};
export const porqueSemEfeito=c=>SEM_EFEITO[c.impedimento]?.[1]??'falta o vínculo ativo no setor ou há acesso dos dois lados da 2ª via do BUSP';
export const emEfeito=c=>c.situacao==='EM_EXERCICIO'&&!c.impedimento;
export const seloDoCargo=c=>c.situacao==='EM_EXERCICIO'&&c.impedimento?'<span class="state state-warning">Sem efeito</span>':selo(c.situacao);

// ---- Mensagens das recusas ----
const TRAVA='Graduação e Contabilidade não podem ficar com a mesma pessoa na 2ª via do BUSP. Ela tem cargo ou permissão do outro lado.';
export const MENSAGENS={
 TRANSPORTE:'Não foi possível confirmar a gravação. Suas escolhas continuam aqui. Tente de novo: se a primeira tentativa tiver sido gravada, nada se repete.',
 VERSAO_SUPERADA:'Outra pessoa mudou esta configuração enquanto você editava. A lista foi atualizada e as suas escolhas continuam na tela. Confira e salve de novo.',
 SESSAO_AUSENTE:'Sua sessão terminou. Entre de novo para continuar.',SESSAO_INVALIDA:'Sua sessão terminou. Entre de novo para continuar.',
 FUNCAO_DESLIGADA:'Esta parte do portal está desligada no momento. O que já foi gravado continua guardado.',OPERACAO_FORA_DO_PILOTO:'Esta parte do portal está desligada no momento. O que já foi gravado continua guardado.',
 SOMENTE_MESTRE:'Só a administração do portal pode fazer isto.',SEM_CARGO_NO_SETOR:'Você não está em exercício na chefia deste setor.',SUBSTITUTA_NAO_DELEGA:'Quem está em substituição não indica outra pessoa. Só a chefia ou a administração do portal.',
 CHEFIA_JA_OCUPADA:'O setor já tem chefia nesse período. Encerre a atual ou escolha outra data.',FUNCOES_INCOMPATIVEIS:TRAVA,CHEFIA_INCOMPATIVEL:TRAVA+' Troque a chefia do setor antes.',
 SUBSTITUICAO_ANTES_DA_CHEFIA:'Há substituição marcada para antes do novo início da chefia. Mude ou encerre a substituição em Serviços e destinos e depois mude o início aqui.',
 PESSOA_FORA_DO_SETOR:'A pessoa não tem vínculo ativo neste setor.',PESSOA_INEXISTENTE:'Esta pessoa não está mais no cadastro.',PESSOA_SEM_VINCULO:'A pessoa não tem vínculo ativo de servidor ou docente.',
 PESSOA_SEM_ACESSO:'Pessoa sem acesso: ela precisa da permissão de alterar no menu do serviço, em Comunidade IPUSP.',BLOQUEIO_PESSOAL:'A pessoa tem bloqueio em um dos serviços do setor. Escolha outra pessoa ou peça à administração do portal para rever o bloqueio em Comunidade IPUSP.',
 PESSOA_AFASTADA:'A pessoa tem afastamento nesse período.',PERIODO_INVALIDO:'Confira as datas: o fim precisa ser depois do início e não pode já ter passado.',INICIO_RETROATIVO:'O início não pode ser antes de hoje.',INICIO_JA_PASSOU:'O início escolhido não vale mais, porque o período já começou ou a data já passou. A lista foi atualizada. Confira o período nesta janela e confirme de novo.',
 CARGO_INEXISTENTE:'Este cargo não existe mais. A lista foi atualizada.',CARGO_ENCERRADO:'Este cargo já terminou. A lista foi atualizada.',CHEFIA_INEXISTENTE:'A chefia deste setor já terminou. A lista foi atualizada.',FORA_DO_PERIODO_DA_CHEFIA:'A substituição precisa caber no período da chefia.',
 CHEFIA_DE_OUTRA_PESSOA:'Quem indica a substituição é a própria chefia daquele período ou a administração do portal.',SUBSTITUTA_E_A_TITULAR:'Escolha outra pessoa: esta já é a chefia.',SUBSTITUTA_NAO_MUDOU:'Escolha outra pessoa: esta já está na substituição.',SUBSTITUICAO_JA_EXISTE:'Já existe substituição nesse período. Na aba Substituição da chefia, use Trocar pessoa para colocar outra no lugar ou Mudar para ajustar as datas.',
 AFASTAMENTO_DEPENDE:'O afastamento da chefia depende desta substituição. Para colocar outra pessoa no lugar, use Trocar pessoa. Para encerrar ou encurtar, mude ou encerre o afastamento antes.',
 SEM_MUDANCA:'O serviço já está neste setor.',SERVICO_INEXISTENTE:'Este serviço não está mais disponível.',SETOR_INEXISTENTE:'Este setor foi desativado.',SERVICO_DE_OUTRO_SETOR:'Este serviço passou para outro setor. A lista foi atualizada.',
 AUTORIZACAO_JA_EXISTE:'A pessoa já tem esta autorização nesse período.',AUTORIZACAO_ENCERRADA:'Esta autorização já terminou. A lista foi atualizada.',
 ORGAO_INEXISTENTE:'Este órgão não está disponível.',TITULAR_INEXISTENTE:'A pessoa titular não está mais em vigor neste órgão.',PARECERISTA_JA_CADASTRADA:'Esta pessoa já é parecerista deste órgão nesse período.',PARECERISTA_ENCERRADA:'Este cadastro já terminou. A lista foi atualizada.',SO_TITULAR_SE_AFASTA:'O afastamento é só da pessoa titular.',
 PRAZO_INVALIDO:'O prazo precisa ser um número inteiro de dias úteis, de 1 a 365.',VALOR_FORA_DO_LIMITE:'O valor está fora do limite permitido.',CALENDARIO_NAO_SE_APLICA:'Este serviço não tem calendário próprio.',
 AFASTAMENTO_EXIGE_SUBSTITUICAO:'Quem está na chefia só se afasta com uma substituição que valha no período todo, em cada período de chefia, neste e nos outros setores. Se falta alguma, está sem efeito ou é mais curta, ajuste antes na aba Substituição da chefia: Indicar substituição, Trocar pessoa ou Mudar.',AFASTAMENTO_JA_EXISTE:'A pessoa já tem afastamento nesse período.',PESSOA_EM_SUBSTITUICAO:'A pessoa está em substituição à chefia nesse período. Encerre ou troque a substituição antes.',
 COBERTURA_FORA_DO_SETOR:'Quem cobre precisa ser outra pessoa, com vínculo ativo neste setor.',COBERTURA_AFASTADA:'Quem cobre também tem afastamento nesse período.',SUBSTITUICAO_SEM_CHEFIA:'A pessoa não ocupa a chefia deste setor nesse período.',AFASTAMENTO_INEXISTENTE:'Este afastamento não existe mais. A lista foi atualizada.',AFASTAMENTO_ENCERRADO:'Este afastamento já terminou. A lista foi atualizada.',
 COBERTURA_MUDOU:'Nada foi salvo. O período a cobrir na chefia mudou enquanto esta janela estava aberta. A lista foi atualizada. Confira as datas e confirme de novo.',
 TELA_DESATUALIZADA:'Nada foi salvo. Esta página foi aberta antes de uma atualização do portal. Recarregue a página no navegador, confira as datas e confirme de novo.',
 SERVICO_SEM_CHEFIA:'Nada mudou. Há tipo de pedido sem setor ou sem chefia em exercício. Acerte nas abas Chefias e Setor de cada serviço e tente de novo.',VIRADA_SEM_MUDANCA:'As filas já estavam assim. A lista foi atualizada.',CHAMADOS_LIGADOS:'Os chamados estão ligados. Desligue “Outros assuntos” antes de voltar ao modo anterior.',
 CAMPO_INVALIDO:'Preencha todos os campos obrigatórios.',
};
export const mensagem=e=>MENSAGENS[e.codigo]??e.message??'Não foi possível concluir.';

// Se a releitura depois da recusa também falha, nada do que está na janela é
// novo: a frase não pode dizer que a lista foi atualizada.
export const semReleitura=texto=>`${texto.replace(/\s*A lista foi atualizada[^.]*\./g,'')} Não foi possível atualizar a lista, então o que aparece aqui pode estar desatualizado. Suas escolhas continuam nesta tela. Confirme de novo para tentar outra vez.`;

// ---- Gravação ----
// Depois de uma resposta incerta, a mesma gravação repete o mesmo
// execucao_id: se a primeira entrou, o servidor devolve a repetição.
export function criarGravador(api,novoId=()=>crypto.randomUUID()){
 let incerta=null;
 return async(operacao,dados)=>{
  const chave=operacao+JSON.stringify(dados),execucao=incerta?.chave===chave?incerta.execucao:novoId();
  try{const r=await api.operacao(operacao,dados,execucao);incerta=null;return {...r,execucao};}
  catch(e){incerta=e.codigo==='TRANSPORTE'?{chave,execucao}:null;throw e;}
 };
}

// A repetição devolve o recibo da primeira vez. Se o que a tela acabou de ler
// tem versão mais nova que a do recibo, alguém mudou depois: o recibo não pode
// passar por estado atual.
const NA_LISTA=['chefias','afastamentos','pareceristas','autorizacoes'];
const VERSAO_ATUAL={'ATE.SERVICO.SETOR':(d,x)=>d.servicos?.find(s=>s.codigo===x.servico)?.versao,'ATE.DESTINO.GRAVAR':(d,i)=>d.servicos?.find(s=>s.codigo===i.servico)?.destino.versao,'ATE.PRAZO.GRAVAR':(d,i)=>d.servicos?.find(s=>s.codigo===i.servico)?.prazo.versao,'ATE.PARAMETRO.GRAVAR':(d,i)=>d.parametros?.find(p=>p.codigo===i.parametro)?.versao};
export function mudouDepois(operacao,dados,recibo,atual){
 if(!recibo||!atual)return false;
 const versao=x=>(VERSAO_ATUAL[operacao]??((d,r)=>NA_LISTA.flatMap(k=>d[k]??[]).find(i=>i.id===r.id)?.versao))(atual,x);
 if(!recibo.itens)return versao(dados)>recibo.versao;
 return dados.itens.some(i=>versao(i)>recibo.itens.find(r=>(r.servico??r.parametro)===(i.servico??i.parametro))?.versao);
}

// ---- Pedaços de tela ----
export const opcao=(valor,texto,atual,extra='')=>`<option value="${esc(valor)}" ${String(valor)===String(atual??'')?'selected':''} ${extra}>${esc(texto)}</option>`;
export const campo=(nome,rotulo,controle,dica='')=>`<label class="field"><span>${esc(rotulo)}</span>${controle}${dica?`<small>${esc(dica)}</small>`:''}</label>`;
export const campoData=(nome,rotulo,valor,{min='',max='',obrigatorio=false,travado=false,dica=''}={})=>campo(nome,rotulo,`<input type="date" name="${nome}" aria-label="${esc(rotulo)}" value="${esc(valor??'')}" ${min?`min="${esc(min)}"`:''} ${max?`max="${esc(max)}"`:''} ${obrigatorio?'required':''} ${travado?'disabled':''}>`,dica);
export const botao=(acao,texto,{tipo='secondary',extra='',rotulo=''}={})=>`<button type="button" class="btn btn-${tipo} btn-compact" data-ate="${acao}" ${rotulo?`aria-label="${esc(rotulo)}"`:''} ${extra}>${esc(texto)}</button>`;
export const vazio=texto=>`<p class="ate-vazio">${esc(texto)}</p>`;
export function abas(lista,atual,escopo,html,rotulo){
 return `<div class="tabs ate-abas" role="tablist" aria-label="${esc(rotulo)}">${lista.map(([id,nome])=>`<button type="button" role="tab" id="${escopo}-aba-${id}" aria-controls="${escopo}-painel" aria-selected="${id===atual}" tabindex="${id===atual?0:-1}" data-ate="aba" data-aba="${id}">${esc(nome)}</button>`).join('')}</div><section class="ate-painel" role="tabpanel" id="${escopo}-painel" aria-labelledby="${escopo}-aba-${atual}" tabindex="0">${html}</section>`;
}
// Tabela que vira cartões no celular: cada célula leva o nome da coluna.
export function tabela(colunas,linhas,rotulo){
 return `<table class="ate-tabela"><caption class="visually-hidden">${esc(rotulo)}</caption><thead><tr>${colunas.map(c=>`<th scope="col">${c?esc(c):'<span class="visually-hidden">Ações</span>'}</th>`).join('')}</tr></thead><tbody>${linhas.map(({celulas,atributos=''})=>`<tr ${atributos}>${celulas.map((c,i)=>`${i?'<td':'<th scope="row"'} data-rotulo="${esc(colunas[i])}">${c}${i?'</td>':'</th>'}`).join('')}</tr>`).join('')}</tbody></table>`;
}
// O que já vale, o que só é observado e o que fica para a próxima etapa. Com as
// filas por pessoa ligadas (etapa 1B), o destino e o acesso passam a valer.
const AVISO_COM_FILAS=`<div class="ate-etapa" role="note" aria-label="O que já vale nesta etapa"><p><strong>Já vale:</strong> o pedido novo vai para quem está escolhido aqui, cada pessoa vê os pedidos que estão com ela, e a chefia vê os do setor inteiro.</p><p><strong>Só na próxima etapa:</strong> contar o prazo e avisar o que está perto de vencer.</p></div>`;
export const avisoDaEtapa=()=>filas().ligada?AVISO_COM_FILAS:`<div class="ate-etapa" role="note" aria-label="O que já vale nesta etapa"><p><strong>Já vale:</strong> os cargos, os destinos, os prazos e os afastamentos ficam guardados, com histórico de quem mudou.</p><p><strong>Em observação:</strong> o portal anota onde a regra nova mudaria o acesso. Ninguém ganha nem perde acesso aos pedidos.</p><p><strong>Só na próxima etapa:</strong> mandar o pedido novo para a pessoa escolhida, contar o prazo e mostrar a cada um só a sua fila.</p></div>`;

// ---- Histórico em frases ----
const NOME_PRAZO=j=>j?.modo==='PROPRIO'?`${j.dias} dias úteis`:j?.modo==='CALENDARIO'?'o calendário do serviço':'o prazo do setor';
const destino=(j,nome)=>j?.modo==='PESSOA'?nome??'pessoa retirada do cadastro':j?.modo==='EQUIPE_DO_SETOR'?'qualquer pessoa do setor':'a chefia distribui';
const VERBO={INCLUIU:'Registrou',ALTEROU:'Mudou',ENCERROU:'Encerrou',INCORPOROU:'Juntou cadastros em'};
const OBJETO={CHEFIA:'a chefia',SUBSTITUICAO:'a substituição',AFASTAMENTO:'o afastamento',PARECERISTA:'o cadastro de parecerista',AUTORIZACAO:'a autorização para conferir identidade'};
export function fraseDoHistorico(h,nomeDoServico=c=>c){
 const servico=h.servico?nomeDoServico(h.servico):'';
 if(h.registro==='DESTINO')return `Destino de ${servico}: de "${destino(h.anterior,h.pessoa_anterior)}" para "${destino(h.novo,h.pessoa_nova)}".`;
 if(h.registro==='PRAZO')return `Prazo de ${servico}: de "${NOME_PRAZO(h.anterior)}" para "${NOME_PRAZO(h.novo)}".`;
 if(h.registro==='PARAMETRO')return `Prazo do setor: de ${h.anterior?.valor} para ${h.novo?.valor} dias úteis.`;
 if(h.registro==='SERVICO_SETOR')return `Setor de ${servico}: de ${h.setor_anterior??'nenhum'} para ${h.setor??'nenhum'}.`;
 const datas=h.novo?.inicio?`, ${periodo(h.novo.inicio,h.novo.fim)}`:'';
 const outraNaChefia=h.registro==='AFASTAMENTO'&&h.anterior?.substituicao&&h.novo?.substituicao&&h.anterior.substituicao!==h.novo.substituicao;
 return `${VERBO[h.acao]??h.acao} ${OBJETO[h.registro]??h.registro.toLowerCase()} de ${h.pessoa??'pessoa retirada do cadastro'}${datas}${h.cobertura?`, com cobertura de ${h.cobertura}`:''}${outraNaChefia?', com outra pessoa na substituição da chefia':''}.`;
}
export function historico(lista,nomeDoServico,comSetor=false){
 if(!lista.length)return vazio('Nada foi mudado ainda.');
 return tabela(['Quando','O que mudou','Quem mudou'],lista.map(h=>({celulas:[esc(dataHora(h.quando)),(comSetor&&h.setor?`<strong>${esc(h.setor)}</strong> `:'')+esc(fraseDoHistorico(h,nomeDoServico)),`${esc(h.autor??'')}<small>${esc(PAPEL[h.papel]??'')}</small>`]})),'Histórico, do mais recente para o mais antigo');
}

// ---- Pessoas nas listas ----
export function opcoesDePessoas(pessoas,atual,primeira='Escolha a pessoa'){
 const falta=atual&&!pessoas.some(p=>p.id===atual);
 return `${primeira===null?'':opcao('',primeira,atual)}${falta?opcao(atual,'Pessoa que saiu do cadastro',atual):''}${pessoas.map(p=>opcao(p.id,p.rotulo??p.nome,atual,p.impedida?'disabled':'')).join('')}`;
}
// O que vai acontecer, dito antes de salvar (CFG-R08).
export const efeito=linhas=>`<div class="ate-efeito" role="note" aria-label="O que acontece ao salvar" data-ate-parcial="efeito"><strong>Ao salvar</strong><ul>${linhas.filter(Boolean).map(l=>`<li>${esc(l)}</li>`).join('')}</ul></div>`;

// ---- Comportamento comum das duas telas ----
// tela: {id, render(s), carregar(api,s), acoes:{nome(b,ctx)}, enviar(ctx)}
//  - render devolve o HTML da página; a janela vem de s.janela.
//  - carregar lê do servidor e preenche s.dados; o rascunho não é tocado.
//  - acoes: cliques em [data-ate]; enviar: envio do formulário da janela.
export function criarTelaAte({config,tela,onDirty=()=>{},aoGravar=()=>{},cliente}){
 const api=cliente??criarClienteTrt(config.api),gravar=criarGravador(api);
 let host=null,abort=null,geracao=0,s=tela.inicial();
 const temRascunho=()=>Boolean(s.janela?.mudou)||Boolean(tela.temRascunho?.(s));
 const avisarRascunho=()=>onDirty(temRascunho());
 function paint(){
  if(!host?.isConnected)return;
  const foco=captureFocus(host);host.innerHTML=tela.render(s);
  if(s.busy)host.querySelectorAll('button,input,select').forEach(el=>{el.disabled=true;});
  restoreFocus(host,foco);
 }
 const focar=seletor=>{const el=host?.querySelector(seletor);el?.focus();return Boolean(el);};
 // Digitar numa data ou num número não pode trocar o campo por outro igual (o
 // cursor voltaria ao começo): só as partes marcadas são refeitas.
 function pintarParciais(){
  const novo=document.createElement('template');novo.innerHTML=tela.render(s);
  for(const el of novo.content.querySelectorAll('[data-ate-parcial]')){
   const atual=host.querySelector(`[data-ate-parcial="${el.dataset.ateParcial}"]`);
   if(atual&&atual.innerHTML!==el.innerHTML)atual.innerHTML=el.innerHTML;
  }
 }
 const foraDeAlcance=e=>['SESSAO_AUSENTE','SESSAO_INVALIDA','SEM_CARGO_NO_SETOR','SOMENTE_MESTRE','OPERACAO_FORA_DO_PILOTO','FUNCAO_DESLIGADA'].includes(e.codigo);
 async function carregar({inicio=false}={}){
  const vez=++geracao;s.carregando=true;s.erroCarga='';if(inicio)s.dados=null;paint();
  try{const d=await tela.carregar(api,s);if(vez===geracao){s.dados=d;tela.aoCarregar?.(s);}}
  catch(e){if(vez===geracao){s.erroCarga=mensagem(e);if(foraDeAlcance(e))s.dados=null;}}
  finally{if(vez===geracao){s.carregando=false;paint();}}
 }
 // Grava uma mudança. Na recusa, as escolhas continuam na tela; se o que está
 // gravado mudou no meio-tempo, a lista é relida e a pessoa confere de novo.
 // aoRecusar, com a lista relida: tira da janela a escolha que perdeu a
 // validade e devolve a explicação, ou null se tudo continua valendo.
 async function salvar(operacao,dados,{ok,aoConcluir=()=>{},novoId=null,jaGravado=()=>false,mensagens={},aoRecusar=()=>null}){
  if(s.busy)return false;
  s.busy=true;s.erro='';s.ok='';paint();let feito=false,repetido=null;
  try{const r=await gravar(operacao,dados);feito=true;if(r?.resposta==='REPETICAO')repetido=r.resultado??{};}
  catch(e){
   s.erro=mensagens[e.codigo]??mensagem(e);
   if(e.codigo!=='TRANSPORTE'){let relida=false;
    try{s.dados=await tela.carregar(api,s);tela.aoCarregar?.(s);relida=true;}catch(e2){if(foraDeAlcance(e2)){s.dados=null;s.erroCarga=mensagem(e2);}else s.erro=semReleitura(s.erro);}
    if(novoId&&jaGravado(novoId)){feito=true;s.erro='';ok='A primeira tentativa já tinha sido gravada, e é ela que vale. O que você mudou depois não foi salvo. Confira na lista.';}
    else if(relida&&s.dados)s.erro=aoRecusar({codigo:e.codigo,texto:s.erro,dados,novoId:()=>crypto.randomUUID()})??s.erro;}
  }
  if(feito){aoConcluir();s.janela=null;s.ok=ok;avisarRascunho();aoGravar(operacao);
   try{s.dados=await tela.carregar(api,s);tela.aoCarregar?.(s);}catch(e){s.erroCarga=mensagem(e);if(foraDeAlcance(e))s.dados=null;}
   if(repetido)s.ok=`${ok} A primeira tentativa já tinha entrado, então nada foi repetido.${mudouDepois(operacao,dados,repetido,s.dados)?' Depois dela houve outra mudança, e a tela mostra a mais nova.':''}`;}
  s.busy=false;paint();focar(feito?'[data-ate-ok]':'[data-ate-erro]');return feito;
 }
 const largar=()=>!temRascunho()||globalThis.confirm('Você tem mudanças que ainda não foram salvas. Quer descartá-las?');
 let volta=null;
 const ctx={get s(){return s;},api,paint,pintarParciais,carregar,salvar,avisarRascunho,largar,focar,novoId:()=>crypto.randomUUID(),
  abrir(janela,b){s.erro='';s.ok='';s.janela={campos:{},mudou:false,...janela};volta=b?['ate','id','servico'].filter(k=>b.dataset[k]).map(k=>`[data-${k}="${CSS.escape(b.dataset[k])}"]`).join(''):null;paint();if(!focar('#ate-form :is(select,input):not([disabled])'))focar('.ficha-modal-caixa');},
  fechar(){if(s.janela?.mudou&&!globalThis.confirm('Descartar o que você preencheu?'))return;s.janela=null;s.erro='';avisarRascunho();paint();if(volta)focar(volta);},
  descartar(){tela.descartar?.(s);s.janela=null;s.erro='';avisarRascunho();},
 };
 function trocarAba(id){if(id===s.aba)return;if(!largar())return;ctx.descartar();s.aba=id;s.ok='';paint();void tela.aoTrocarAba?.(ctx);}
 function ligar(){
  const o={signal:abort.signal};
  host.addEventListener('click',e=>{
   if(s.busy)return;
   if(e.target.closest('[data-trt="voltar"]')){ctx.fechar();return;}
   const b=e.target.closest('[data-ate]');if(!b||b.disabled)return;
   const nome=b.dataset.ate;
   if(nome==='aba')return trocarAba(b.dataset.aba);
   if(nome==='fechar')return ctx.fechar();
   if(nome==='recarregar')return void carregar({inicio:!s.dados});
   tela.acoes[nome]?.(b,ctx);
  },o);
  host.addEventListener('keydown',e=>{
   const aba=e.target.closest?.('[data-ate="aba"]');if(!aba||s.busy)return;
   const alvo=nextTabId(tela.abas(s).map(([id])=>({id})),aba.dataset.aba,e.key);
   if(alvo&&alvo!==aba.dataset.aba){e.preventDefault();trocarAba(alvo);focar(`[data-aba="${s.aba}"]`);}
  },o);
  const mudou=e=>{
   if(s.busy)return;const el=e.target;
   if(s.janela&&el.name&&el.closest('.ficha-modal')){
    s.janela.campos[el.name]=el.type==='checkbox'?el.checked:el.value;s.janela.mudou=true;avisarRascunho();
    if(el.tagName==='SELECT'||el.type==='checkbox')paint();else pintarParciais();
    tela.aoMudarJanela?.(el,ctx);
    return;
   }
   if(el.dataset.ateCampo)tela.aoMudar(el,ctx);
  };
  const porEscolha=el=>el.tagName==='SELECT'||['checkbox','radio'].includes(el.type);
  host.addEventListener('input',e=>{if(!porEscolha(e.target))mudou(e);},o);
  host.addEventListener('change',e=>{if(porEscolha(e.target))mudou(e);},o);
  host.addEventListener('submit',e=>{e.preventDefault();if(s.busy||!e.target.reportValidity())return;tela.enviar(e.target,ctx);},o);
 }
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{geracao++;s=tela.inicial();s.carregando=false;onDirty(false);});
 return {
  operacaoPendente:()=>Boolean(s.busy),pintar:paint,
  montar(el){
   if(host===el)return;abort?.abort();geracao++;host=el;
   if(!host){s=tela.inicial();return;}
   abort=new AbortController();s=tela.inicial();ligar();void carregar({inicio:true});
  },
 };
}
export function avisosDaTela(s){
 return `${s.erro&&!s.janela?`<p class="notice notice-warning" role="alert" tabindex="-1" data-ate-erro>${esc(s.erro)}</p>`:''}${s.ok?`<p class="notice notice-info" role="status" tabindex="-1" data-ate-ok>${esc(s.ok)}</p>`:''}${s.erroCarga&&s.dados?`<p class="notice notice-warning" role="alert">${esc(s.erroCarga)} ${botao('recarregar','Atualizar')}</p>`:''}`;
}
export function semDados(s,titulo){
 if(s.carregando)return `<p role="status">Carregando ${esc(titulo)}…</p>`;
 return `<section class="panel"><h2>Não foi possível abrir</h2><p role="alert">${esc(s.erroCarga||'Entre com sua conta para abrir esta tela.')}</p>${botao('recarregar','Tentar de novo')}</section>`;
}
export function janela(s,{id,kicker,titulo,subtitulo='',corpo,confirmar,perigo=false,semSalvar=false}){
 const erro=s.erro?`<p class="notice notice-warning" role="alert" tabindex="-1" data-ate-erro>${esc(s.erro)}</p>`:'';
 return renderFichaModal({id:'ate-'+id,kicker,titulo,subtitulo:esc(subtitulo),janela:false,busy:s.busy,rotuloFechar:'Fechar sem salvar',
  corpo:`${erro}<form id="ate-form" class="field-grid ate-form" data-janela="${id}" novalidate>${corpo}</form>`,
  rodape:`<div class="ate-rodape">${botao('fechar','Cancelar',{extra:'data-fechar'})}${semSalvar?'':`<button type="submit" form="ate-form" class="btn btn-${perigo?'secondary ate-perigo':'primary'}">${esc(confirmar)}</button>`}</div>`});
}
