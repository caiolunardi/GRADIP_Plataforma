// "Outros assuntos" e "O meu pedido", do lado de quem pede (Chamados, etapa 2;
// arquitetura, 10.1 e 11.1). Só desenha: quem busca, envia e guarda o que foi
// escrito é src/modules/chamado-aluno.js. A palavra é sempre "pedido".
import {esc} from './escape.js';
import {icon} from './icons.js';
import {dia,quando,tamanho,plural,FORMULARIOS,LIMITE_DA_MENSAGEM,LIMITE_DO_RESUMO,LIMITE_DE_ARQUIVOS,LIMITE_DO_COMENTARIO} from './chamado-textos.js';
import {ACEITOS} from '../modules/anexos.js';

export const chamadoHost=()=>'<div data-chamado-host class="cha-pagina"><section class="panel"><p role="status">Carregando…</p></section></div>';
export const ROTA_PEDIDOS='#/aluno/pedidos',ROTA_OUTROS='#/pedidos/outros';
export const rotaDoPedido=id=>'#/pedidos/'+id;
export const rotaSobre=(origem,id)=>`${ROTA_OUTROS}?sobre=${origem}.${id}`;
const voltar=(texto='Voltar aos pedidos',href=ROTA_PEDIDOS)=>`<a class="aluno-back" href="${href}">${icon('chevron-right',16)}${texto}</a>`;
const botao=(texto,acao,{tipo='secondary',extra=''}={})=>`<button type="button" class="btn btn-${tipo}" data-cha="${acao}" ${extra}>${texto}</button>`;
export const caixa=(tom,nome,forte,texto='',extra='')=>`<div class="cha-caixa cha-${tom}" ${extra}>${icon(nome,20)}<div><strong>${forte}</strong>${texto?` <span>${texto}</span>`:''}</div></div>`;
const alerta=s=>s.erro?`<p class="notice notice-warning" role="alert" tabindex="-1" data-cha-erro>${esc(s.erro)}</p>`:'';

// ---- Entrar: o que já foi escrito continua na tela ----
export const renderEntrar=s=>`<section class="panel cha-entrar" aria-label="Entrar">${s.erro?alerta(s):`<p>${s.escrito?'Entre de novo para continuar. O que você escreveu está guardado aqui.':'Entre com sua conta Google cadastrada para continuar.'}</p>`}<div data-cha-google></div></section>`;

// ---- Arquivos ----
export function renderArquivos(s,{desabilitado=false}={}){
 if(s.envio===null)return '<p class="cha-dica">O envio de arquivos está fechado no momento. Você pode mandar só o texto.</p>';
 const lista=s.arquivos??[],cheio=lista.length>=LIMITE_DE_ARQUIVOS;
 return `<div class="cha-arquivos">${lista.length?`<ul class="cha-arquivos-lista">${lista.map((a,i)=>`<li>${icon('file-text',17)}<span class="cha-arquivo-nome">${esc(a.nome)}</span><small>${tamanho(a.anexo.tamanho_bytes)}</small>${botao(`Ver<span class="visually-hidden"> ${esc(a.nome)}</span>`,'ver-escolhido',{tipo:'outline',extra:`data-i="${i}"`})}${botao(`Retirar<span class="visually-hidden"> ${esc(a.nome)}</span>`,'retirar',{tipo:'outline',extra:`data-i="${i}" ${desabilitado?'disabled':''}`})}</li>`).join('')}</ul>`:''}
<label class="btn btn-outline cha-anexar${desabilitado||cheio||s.lendo?' cha-anexar-fechado':''}">${icon('file-text',17)}<span>${s.lendo?'Lendo o arquivo…':cheio?`Limite de ${LIMITE_DE_ARQUIVOS} arquivos`:'Anexar arquivo'}</span><input type="file" class="visually-hidden" data-cha-arquivo multiple accept="${ACEITOS}" aria-describedby="cha-arquivos-ajuda" ${desabilitado||cheio||s.lendo?'disabled':''}></label>
<p class="cha-dica" id="cha-arquivos-ajuda">Opcional. PDF, JPG ou PNG, até 10 MB cada, até ${LIMITE_DE_ARQUIVOS} por envio.</p>${s.erroArquivo?`<p class="cha-campo-erro" role="alert">${esc(s.erroArquivo)}</p>`:''}</div>`;
}
const area=(id,rotulo,valor,{dica='',erro='',linhas=6,desabilitado=false}={})=>`<div class="field cha-campo"><label for="${id}">${rotulo}</label>${dica?`<small id="${id}-dica">${dica}</small>`:''}<textarea id="${id}" name="texto" rows="${linhas}" maxlength="${LIMITE_DA_MENSAGEM}" ${desabilitado?'readonly':''} aria-invalid="${Boolean(erro)}" aria-describedby="${dica?id+'-dica ':''}${id}-erro">${esc(valor??'')}</textarea><small class="cha-campo-erro" id="${id}-erro">${esc(erro)}</small></div>`;
const textoDoEnvio=(s,texto)=>s.incerto?'Confirmar o envio':s.enviando?'Enviando…':texto;
const avisoIncerto=s=>s.incerto?'<p class="notice notice-warning" role="alert" tabindex="-1" data-cha-erro>Não deu para confirmar se o envio chegou. Confirme abaixo: se ele já chegou, não será repetido.</p>':'';

// ---- Sobre o que é? (CHA-R04, CHA-R05, CHA-R19) ----
export function renderEscolha(s){
 const lista=s.formulario.assuntos,termo=(s.busca??'').trim().toLowerCase(),filtrados=termo?lista.filter(a=>(a.nome+' '+(a.orientacao??'')).toLowerCase().includes(termo)):lista;
 return `${voltar()}${alerta(s)}<section class="panel" aria-labelledby="cha-assunto-titulo"><h2 id="cha-assunto-titulo" tabindex="-1" data-cha-foco>Sobre o que é?</h2>
${lista.length>8?`<div class="field cha-campo"><label for="cha-busca">Buscar assunto</label><input type="search" id="cha-busca" value="${esc(s.busca??'')}" autocomplete="off"></div>`:''}
<ul class="cha-assuntos ger-cartoes" aria-label="Assuntos">${filtrados.map(a=>`<li><button type="button" class="ger-cartao" data-cha="assunto" data-codigo="${esc(a.codigo)}"><span class="ger-cartao-texto"><strong class="ger-cartao-nome">${esc(a.nome)}</strong>${a.orientacao?`<span class="ger-cartao-linha">${esc(a.orientacao)}</span>`:''}</span>${icon('chevron-right',18)}</button></li>`).join('')}</ul>${filtrados.length?'':`<p role="status">Nenhum assunto com “${esc(s.busca)}”. ${botao('Limpar busca','limpar-busca',{tipo:'outline'})}</p>`}</section>`;
}
export function renderComFormulario(s,a){
 const abertos=a.formularios.filter(f=>FORMULARIOS[f]);
 return `${voltar('Trocar o assunto',ROTA_OUTROS)}<section class="panel" aria-labelledby="cha-assunto-titulo"><h2 id="cha-assunto-titulo" tabindex="-1" data-cha-foco>${esc(a.nome)}</h2>${caixa('info','info','Este pedido tem formulário próprio.','É por ele que o pedido entra direto no atendimento.')}${a.orientacao?`<p>${esc(a.orientacao)}</p>`:''}<div class="cha-acoes">${abertos.map((f,i)=>`<a class="btn btn-${i?'secondary':'primary'}" href="#/aluno/${FORMULARIOS[f].view}">Ir para ${esc(FORMULARIOS[f].nome)}</a>`).join('')}${botao('Minha dúvida é outra','outra-duvida',{tipo:'outline'})}</div></section>`;
}

// ---- Escrever ----
export function renderEscrever(s,a){
 const e=s.erros??{},travado=s.enviando||s.incerto,sobre=s.sobre;
 const topo=sobre?`${voltar()}<section class="panel" aria-labelledby="cha-assunto-titulo"><h2 id="cha-assunto-titulo" tabindex="-1" data-cha-foco>${sobre.origem==='SOL'?'Perguntar sobre o pedido':'Novo pedido sobre um anterior'}</h2>${caixa('info','book-open',esc(sobre.titulo)+'.',sobre.origem==='SOL'?`${esc(sobre.situacao)}. O resultado não muda com a pergunta.`:'O prazo para reabrir aquele pedido terminou. Este nasce ligado a ele e tem protocolo próprio.')}`
  :`${voltar('Trocar o assunto',ROTA_OUTROS)}<section class="panel" aria-labelledby="cha-assunto-titulo"><h2 id="cha-assunto-titulo" tabindex="-1" data-cha-foco>${esc(a.nome)}</h2>${a.orientacao?caixa('info','info',esc(a.orientacao)):''}`;
 return `${topo}${alerta(s)}${avisoIncerto(s)}<form data-cha-form="novo" novalidate>
${sobre?'':`<div class="field cha-campo"><label for="cha-resumo">Resumo em uma linha</label><input type="text" id="cha-resumo" name="resumo" maxlength="${LIMITE_DO_RESUMO}" value="${esc(s.resumo??'')}" ${travado?'readonly':''} aria-invalid="${Boolean(e.resumo)}" aria-describedby="cha-resumo-erro"><small class="cha-campo-erro" id="cha-resumo-erro">${esc(e.resumo??'')}</small></div>`}
${area('cha-texto',sobre?.origem==='SOL'?'A sua pergunta':'Mensagem',s.texto,{erro:e.texto,linhas:8,desabilitado:travado})}
${renderArquivos(s,{desabilitado:travado})}
<div class="cha-acoes cha-acoes-fim"><span class="cha-progresso" role="status">${esc(s.progresso??'')}</span><button type="submit" class="btn btn-primary" ${s.enviando||s.lendo?'disabled':''}>${textoDoEnvio(s,'Enviar pedido')}</button></div></form></section>`;
}

// ---- Protocolo e data na mesma tela; arquivo que não subiu ----
export const renderNaoSubiram=(lista,ocupado)=>lista.length?`<div class="cha-caixa cha-atencao" role="alert">${icon('circle-help',20)}<div><strong>${lista.length===1?`Um arquivo não subiu: ${esc(lista[0].nome)}.`:`${lista.length} arquivos não subiram: ${lista.map(x=>esc(x.nome)).join(', ')}.`}</strong> <span>${lista[0].mensagem?esc(lista[0].mensagem)+' ':''}O pedido já está registrado.</span><p>${botao(ocupado?'Enviando…':'Tentar de novo','tentar-arquivos',{extra:ocupado?'disabled':''})}</p></div></div>`:'';
export function renderRecibo(s){
 const r=s.recibo;
 return `<section class="panel cha-recibo" aria-labelledby="cha-recibo-titulo"><h2 id="cha-recibo-titulo" tabindex="-1" data-cha-foco>Pedido recebido</h2>${caixa('ok','check',`O número é ${esc(r.protocolo)}.`)}<p class="cha-resumo-do-pedido">${esc(r.resumo)}</p>${r.resposta_ate?`<p><strong>Resposta até ${dia(r.resposta_ate)}.</strong> Até lá, é só aguardar. Avisamos por e-mail quando houver resposta.</p>`:'<p>É só aguardar. Avisamos por e-mail quando houver resposta.</p>'}<p class="cha-dica">Faltou alguma coisa? Acrescente no próprio pedido, quantas vezes precisar.</p>${s.progresso?`<p role="status">${esc(s.progresso)}</p>`:''}${renderNaoSubiram(s.naoSubiram??[],s.enviando)}${!s.progresso&&!(s.naoSubiram??[]).length&&r.arquivos?`<p class="cha-dica">${plural(r.arquivos,'arquivo recebido','arquivos recebidos')}.</p>`:''}<div class="cha-acoes"><a class="btn btn-primary" href="${rotaDoPedido(r.id)}">Abrir o pedido</a><a class="btn btn-secondary" href="${ROTA_PEDIDOS}">Voltar aos pedidos</a></div></section>`;
}

// ---- O meu pedido: a primeira linha é a situação e a data (PRZ-R10) ----
export function caixaDaSituacao(p){
 const z=p.prazo??{},ate=dia(z.data);
 if(p.situacao==='ENCERRADO'){
  if(p.situacao_publica==='Cancelado')return caixa('info','info',`Você cancelou este pedido em ${dia(p.encerrado_em)}.`,p.pode.reabrir?`Se mudar de ideia, responda até ${dia(z.reabrir_ate)} e o pedido volta a abrir.`:'Se precisar, faça um novo.');
  return caixa('ok','check',`Concluído em ${dia(p.encerrado_em)}.`,p.pode.reabrir?`Se faltou algo, responda até ${dia(z.reabrir_ate)} e o pedido volta a abrir.`:z.reabrir_ate?`O prazo para reabrir terminou em ${dia(z.reabrir_ate)}.`:'');
 }
 if(p.situacao==='AGUARDANDO_SOLICITANTE')return caixa('atencao','circle-help','Precisamos de você.','Responda para continuarmos. O prazo está parado até a sua resposta.');
 if(z.vencido)return caixa('vencido','bell',`O prazo passou em ${ate}.`,p.pode.cobrar?'Você pode cobrar a resposta. A equipe recebe na hora.':z.cobrou_em?`Você cobrou em ${dia(z.cobrou_em)}, e o pedido está no alto da fila.${z.cobrar_de?` Dá para cobrar de novo a partir de ${dia(z.cobrar_de)}.`:''}`:'');
 if(z.nova_data?.data)return caixa('info','calendar-days',`Nova data: ${dia(z.nova_data.data)}.`,`A equipe precisa de mais tempo. ${esc(z.nova_data.frase??'')}`);
 return caixa('info','info',`${esc(p.situacao_publica)}.${ate?` Resposta até ${ate}.`:''}`,'É só aguardar. Avisamos por e-mail quando houver resposta.');
}
function arquivo(d,s){
 const estado=d.estado==='NO_DRIVE'?'':d.estado==='AGUARDANDO_TRANSFERENCIA'?(d.reenviar?'Não chegou ainda':'Não chegou'):d.estado==='FALHA_TRANSFERENCIA'?'Não chegou':'Indisponível';
 const acao=d.estado==='NO_DRIVE'?botao(`${s.abrindo===d.id?'Abrindo…':'Ver'}<span class="visually-hidden"> ${esc(d.nome)}</span>`,'abrir-arquivo',{tipo:'outline',extra:`data-id="${esc(d.id)}" ${s.abrindo?'disabled':''}`})
  :d.reenviar&&s.envio!==null?`<label class="btn btn-outline cha-anexar${s.enviando?' cha-anexar-fechado':''}"><span>${s.reenviando===d.id?'Enviando…':'Enviar de novo'}</span><span class="visually-hidden"> ${esc(d.nome)}. Escolha o mesmo arquivo.</span><input type="file" class="visually-hidden" data-cha-reenviar="${esc(d.id)}" accept="${ACEITOS}" ${s.enviando?'disabled':''}></label>`:'';
 return `<li>${icon('file-text',17)}<span class="cha-arquivo-nome">${esc(d.nome)}</span><small>${esc(tamanho(d.tamanho))}${estado?` · <strong>${estado}</strong>`:''}</small>${acao}</li>`;
}
const mensagem=(m,s)=>`<li class="cha-mensagem ${m.de==='VOCE'?'cha-minha':'cha-equipe'}"><p class="cha-autor"><strong>${esc(m.autor)}</strong> <time datetime="${esc(m.enviada_em)}">${quando(m.enviada_em)}</time>${m.natureza==='COMPLEMENTO'?' · acrescentado':m.natureza==='REABERTURA'?' · reabriu o pedido':''}</p><p class="cha-texto">${esc(m.texto)}</p>${m.arquivos?.length?`<ul class="cha-arquivos-lista">${m.arquivos.map(d=>arquivo(d,s)).join('')}</ul>`:''}</li>`;

const CAMPOS={
 responder:{rotulo:'Sua resposta',enviar:'Enviar resposta'},
 reabrir:{rotulo:'Sua resposta',enviar:'Responder e reabrir',voltar:true},
 complementar:{rotulo:'O que você quer acrescentar?',enviar:'Acrescentar',dica:'Serve para completar o pedido. A data da resposta não muda.',voltar:true},
};
export function campoAberto(p,acao){return p.pode.responder?'responder':acao==='complementar'&&p.pode.complementar?acao:acao==='reabrir'&&p.pode.reabrir?acao:null;}
function escrever(s,tipo){
 const c=CAMPOS[tipo],travado=s.enviando||s.incerto;
 return `<form class="panel cha-escrever" data-cha-form="${tipo}" novalidate>${avisoIncerto(s)}${area('cha-texto',c.rotulo,s.texto,{dica:c.dica??'',erro:s.erros?.texto,linhas:5,desabilitado:travado})}${renderArquivos(s,{desabilitado:travado})}<div class="cha-acoes cha-acoes-fim"><span class="cha-progresso" role="status">${esc(s.progresso??'')}</span>${c.voltar&&!travado?botao('Voltar','fechar-campo'):''}<button type="submit" class="btn btn-primary" ${s.enviando||s.lendo?'disabled':''}>${textoDoEnvio(s,c.enviar)}</button></div></form>`;
}
function acoes(p,s,campo){
 if(campo)return escrever(s,campo);
 const o=s.enviando?'disabled':'',b=[];
 if(p.pode.cobrar)b.push(botao('Cobrar resposta','cobrar',{tipo:'primary',extra:o}));
 if(p.pode.complementar)b.push(botao('Acrescentar informação ou arquivo','abrir-campo',{extra:`data-campo="complementar" ${o}`}));
 if(p.pode.reabrir)b.push(botao('Responder e reabrir','abrir-campo',{extra:`data-campo="reabrir" ${o}`}));
 if(p.pode.novo_sobre)b.push(`<a class="btn btn-primary" href="${rotaSobre('CHA',p.id)}">Fazer novo pedido sobre este</a>`);
 return b.length?`<div class="cha-acoes">${b.join('')}</div>${p.pode.complementar&&!p.prazo?.vencido?'<p class="cha-dica">Acompanhe por aqui. O prazo é igual em todos os canais.</p>':''}`:'';
}
// A avaliação é do atendimento, não da pessoa (SAT-R): guarda o fato e só.
export function renderAvaliacao(p,s){
 const v=p.avaliacao;if(!v)return '';
 if(v.feita)return `<section class="panel cha-avaliacao" aria-label="Sua avaliação"><p>${estrelas(v.feita.nota)} <span>Você avaliou este atendimento com ${plural(v.feita.nota,'estrela','estrelas')}. Obrigado.</span></p></section>`;
 if(!p.pode.avaliar||s.depois||!v.pergunta)return '';
 const nota=s.nota??0,o=s.enviando?'disabled':'';
 return `<form class="panel cha-avaliacao" data-cha-form="avaliar" novalidate><fieldset ${o}><legend>${esc(v.pergunta.pt)}</legend><div class="cha-estrelas">${[1,2,3,4,5].map(n=>`<label class="${n<=nota?'cha-estrela-cheia':''}"><input type="radio" name="nota" value="${n}" ${n===nota?'checked':''} class="visually-hidden"><span aria-hidden="true">★</span><span class="visually-hidden">${plural(n,'estrela','estrelas')}</span></label>`).join('')}</div></fieldset>
<div class="field cha-campo"><label for="cha-comentario">Quer contar mais? <span class="trt-optional">Opcional</span></label><textarea id="cha-comentario" name="comentario" rows="3" maxlength="${LIMITE_DO_COMENTARIO}" ${o}>${esc(s.comentario??'')}</textarea></div>
<p class="cha-dica">A chefia do Serviço pode ler sua resposta. Ela não aparece no pedido nem muda o andamento dele.</p>${s.erros?.nota?`<p class="cha-campo-erro" role="alert">${esc(s.erros.nota)}</p>`:''}
<div class="cha-acoes"><button type="submit" class="btn btn-primary" ${o}>Enviar avaliação</button>${botao('Agora não','depois',{extra:o})}</div></form>`;
}
const estrelas=n=>`<span class="cha-estrelas-feitas" aria-hidden="true">${'★'.repeat(n)}<span>${'★'.repeat(5-n)}</span></span>`;

export function renderPedido(s){
 const p=s.pedido,campo=campoAberto(p,s.campo);
 const cancelar=!p.pode.cancelar||campo==='complementar'?'':s.cancelando?`<section class="panel cha-cancelar" role="group" aria-labelledby="cha-cancelar-titulo"><h3 id="cha-cancelar-titulo" tabindex="-1" data-cha-cancelar>Cancelar este pedido?</h3><p>A equipe para de trabalhar nele. Nada é apagado: ele continua na sua lista.</p><div class="cha-acoes">${botao('Sim, cancelar','cancelar',{tipo:'primary',extra:s.enviando?'disabled':''})}${botao('Voltar','nao-cancelar')}</div></section>`:`<p><button type="button" class="cha-link" data-cha="pedir-cancelamento" ${s.enviando?'disabled':''}>Cancelar este pedido</button></p>`;
 return `${voltar()}${alerta(s)}<article class="cha-pedido" aria-labelledby="cha-pedido-titulo"><header class="panel cha-cabeca"><h2 id="cha-pedido-titulo" tabindex="-1" data-cha-foco>${esc(p.resumo)}</h2><p class="cha-dica">${esc(p.assunto)} · ${esc(p.protocolo)} · aberto em ${dia(p.recebido_em)}</p>${caixaDaSituacao(p)}${p.registrado?'<p class="cha-dica">Este pedido foi registrado pela equipe, a partir de um atendimento.</p>':''}${renderNaoSubiram(s.naoSubiram??[],s.enviando)}</header>
<section class="panel cha-conversa" aria-labelledby="cha-conversa-titulo"><h3 id="cha-conversa-titulo">Conversa</h3><ol>${p.mensagens.map(m=>mensagem(m,s)).join('')}</ol></section>
${s.avisoFeito?`<p class="notice notice-info" role="status">${esc(s.avisoFeito)}</p>`:''}${acoes(p,s,campo)}${renderAvaliacao(p,s)}
<details class="panel cha-historico"><summary>Andamento do pedido</summary><ol class="pedido-timeline">${p.linha_do_tempo.map(e=>`<li><strong>${esc(e.texto)}</strong><time datetime="${esc(e.em)}">${quando(e.em)}</time></li>`).join('')}</ol></details>${cancelar}</article>`;
}
export const renderNaoEncontrado=()=>`<section class="panel" aria-labelledby="cha-nao"><h2 id="cha-nao" tabindex="-1" data-cha-foco>Pedido não encontrado</h2><p>Confira se você entrou com a mesma conta usada para fazer o pedido.</p><p><a class="btn btn-primary" href="${ROTA_PEDIDOS}">Ver os meus pedidos</a></p></section>`;
export const renderFechado=s=>`${voltar()}<section class="panel" aria-labelledby="cha-fechado"><h2 id="cha-fechado" tabindex="-1" data-cha-foco>Outros assuntos</h2><p>${s.semCadastro?'Esta conta ainda não está ligada a um cadastro do Instituto. Procure o Serviço de Graduação.':'Este canal não está aberto no momento. Os formulários continuam na página de pedidos.'}</p></section>`;
export const renderFalha=s=>`${voltar()}<section class="panel">${alerta(s)}${botao('Tentar novamente','recarregar')}</section>`;
