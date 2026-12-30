// A conversa de um chamado, do lado da equipe (Chamados, etapa 2; arquitetura,
// 10.2 e 11.3). Só desenha: quem lê, grava e guarda os rascunhos é
// src/modules/chamado-equipe.js. "Resposta ao solicitante" e "Nota interna" são
// abas separadas, com cor, ícone e botão próprios, e nunca dividem o texto.
import {esc} from './escape.js';
import {icon} from './icons.js';
import {renderFichaModal,renderDadosFicha} from './ficha-modal.js';
import {faixaAtendimento} from './encaminhar.js';
import {caixa} from './pedido-chamado.js';
import {dia,quando,tamanho,LIMITE_DA_MENSAGEM} from './chamado-textos.js';

export const chamadosHost=()=>'<div data-chamados-host class="cha-equipe-pagina"><section class="panel"><p role="status">Carregando…</p></section></div>';
export const ROTA_CHAMADOS='#/servidor/gerenciador-chamados';
export const SITUACOES={ABERTO:'Com a equipe',AGUARDANDO_SOLICITANTE:'Aguardando o solicitante',AGUARDANDO_AREA:'Aguardando outra área',ENCERRADO:'Concluído'};
const botao=(texto,acao,{tipo='secondary',extra='',icone='',pequeno=false}={})=>`<button type="button" class="btn btn-${tipo}${pequeno?' btn-compact':''}" data-conv="${acao}" ${extra}>${icone?icon(icone,16):''}${esc(texto)}</button>`;

// ---- O fio: mensagens e notas, na ordem em que aconteceram ----
const arquivo=(d,s)=>`<li>${icon(d.natureza==='PESSOAL'?'lock':'file-text',17)}<span class="cha-arquivo-nome">${esc(d.nome)}</span><small>${esc(tamanho(d.tamanho))}${d.estado==='NO_DRIVE'?'':` · <strong>${d.estado==='AGUARDANDO_TRANSFERENCIA'||d.estado==='FALHA_TRANSFERENCIA'?'Ainda não chegou':'Indisponível'}</strong>`}</small>${d.estado==='NO_DRIVE'?`<button type="button" class="btn btn-outline btn-compact" data-conv="arquivo" data-id="${esc(d.id)}" ${s.abrindo?'disabled':''}>${s.abrindo===d.id?'Abrindo…':'Ver'}<span class="visually-hidden"> ${esc(d.nome)}</span></button>`:''}</li>`;
const NATUREZA={COMPLEMENTO:'acrescentou',REABERTURA:'reabriu o pedido',PERGUNTA:'perguntou'};
export function fioDaConversa(c){
 return [...c.mensagens.map(m=>({...m,tipo:'MENSAGEM',em:m.enviada_em})),...c.notas.map(n=>({...n,tipo:'NOTA'}))].sort((a,b)=>a.em<b.em?-1:a.em>b.em?1:0);
}
function mensagem(m,s){
 if(m.tipo==='NOTA')return `<li class="cha-mensagem cha-nota"><p class="cha-autor">${icon('sticky-note',15)}<strong>Nota interna</strong> ${esc(m.autor)}, <time datetime="${esc(m.em)}">${quando(m.em)}</time></p><p class="cha-texto">${esc(m.texto)}</p></li>`;
 const dele=m.de==='SOLICITANTE',detalhe=NATUREZA[m.natureza];
 return `<li class="cha-mensagem ${dele?'cha-dele':'cha-da-equipe'}${m.nova?' cha-nova':''}" ${m.nova?'data-cha-nova':''}><p class="cha-autor">${m.nova?'<span class="ficha-selo ficha-selo-atencao">Nova</span> ':''}<strong>${esc(m.autor)}</strong> <time datetime="${esc(m.enviada_em)}">${quando(m.enviada_em)}</time>${detalhe?` · ${detalhe}`:''}</p><p class="cha-texto">${esc(m.texto)}</p>${m.arquivos?.length?`<ul class="cha-arquivos-lista">${m.arquivos.map(d=>arquivo(d,s)).join('')}</ul>`:''}${m.prontas?.length?`<p class="cha-dica">Com a resposta pronta ${m.prontas.map(p=>`“${esc(p)}”`).join(', ')}.</p>`:''}</li>`;
}

// ---- Prazo e e-mails ----
export function textoDoPrazo(c){
 const z=c.prazo??{};
 if(c.situacao==='ENCERRADO')return `Concluído em ${dia(c.encerrado_em)}${z.desfecho?`: ${esc(z.desfecho)}`:''}`;
 if(z.parado)return 'Parado até o solicitante responder';
 if(!z.data)return 'Sem data prometida';
 return `Até ${dia(z.data)}${z.nova_data?.data?` (nova data; a prometida era ${dia(z.prometida)})`:''}`;
}
const NOMES_DOS_AVISOS={RECIBO:'de recebimento',PERGUNTA:'da pergunta',RESPOSTA:'da resposta',CONCLUIDO:'da conclusão',PREVISAO:'da nova data',COM_A_EQUIPE:'de que a equipe recebeu',TRANSFERIDO:'da transferência'};
function emails(c,s,pode){
 return c.emails.filter(m=>['FALHOU','ENVIO_INCERTO'].includes(m.estado)||m.espera).map(m=>{
  const nome=NOMES_DOS_AVISOS[m.finalidade]??'deste pedido';
  if(m.estado==='PRONTA')return caixa('info','mail','O e-mail ainda não saiu.',`O aviso ${nome} está na fila há mais de meia hora. Ele sai sozinho.`);
  const incerto=m.estado==='ENVIO_INCERTO',perguntar=incerto&&s.reenvio===m.id;
  return `<div class="cha-caixa ${incerto?'cha-atencao':'cha-vencido'}">${icon('mail',20)}<div><strong>${incerto?'Não deu para saber se o e-mail saiu.':'O e-mail não saiu.'}</strong> <span>O aviso ${nome} pode não ter chegado. A mensagem continua no portal.</span>${pode&&m.pode_reenviar?`<p>${perguntar?`Se o primeiro tiver chegado, a pessoa recebe dois. ${botao('Enviar mesmo assim','reenviar',{pequeno:true,extra:`data-id="${esc(m.id)}" data-confirmar="1" ${s.ocupado?'disabled':''}`})}`:botao('Tentar de novo','reenviar',{pequeno:true,extra:`data-id="${esc(m.id)}" ${s.ocupado?'disabled':''}`})}</p>`:''}</div></div>`;
 }).join('');
}

// ---- Escrever ----
const ROTULO_RETIDA={NADA:'Enviar mesmo assim',AGUARDAR:'Enviar e aguardar mesmo assim',CONCLUIR:'Enviar e concluir mesmo assim'};
const FAZENDO={NADA:'Enviando…',AGUARDAR:'Enviando…',CONCLUIR:'Concluindo…',NOTA:'Guardando…'};
export function renderEscrever(c,s,{soNota=false}={}){
 const nota=soNota||s.aba==='nota',r=s.rascunho,trava=s.ocupado||r.incerto,o=s.ocupado?'disabled':'',prontas=c.prontas??[];
 const aba=(id,nome,icone)=>`<button type="button" role="tab" id="cha-aba-${id}" aria-controls="cha-aba-painel" aria-selected="${id==='nota'?nota:!nota}" tabindex="${(id==='nota'?nota:!nota)?0:-1}" data-conv="aba" data-aba="${id}" data-ficha-aba="${id}" ${o}>${icon(icone,16)}${nome}</button>`;
 const retida=!nota&&r.retida?`<div class="cha-caixa cha-atencao" role="alert" tabindex="-1" data-conv-retida>${icon('circle-alert',20)}<div><strong>Chegou uma mensagem nova.</strong> <span>A sua resposta não foi enviada e continua aqui. Leia a mensagem nova na conversa e decida.</span></div></div>`:'';
 const incerto=r.incerto?'<p class="notice notice-warning" role="alert" tabindex="-1" data-conv-erro>Não deu para confirmar se chegou. Confirme abaixo: se já chegou, não será repetido.</p>':'';
 const botoes=r.incerto?botao(s.ocupado?'Confirmando…':'Confirmar o envio','confirmar',{tipo:'primary',extra:o})
  :nota?botao(s.ocupado?FAZENDO.NOTA:'Guardar nota','anotar',{tipo:'primary',icone:'sticky-note',extra:o})
  :r.retida?`${botao('Descartar','descartar',{extra:o})}${botao(s.ocupado?FAZENDO[r.retida]:ROTULO_RETIDA[r.retida],'mesmo-assim',{tipo:'primary',icone:'send',extra:o})}`
  :`${c.situacao==='AGUARDANDO_SOLICITANTE'?'':botao(s.ocupado==='AGUARDAR'?FAZENDO.AGUARDAR:'Enviar e aguardar','enviar',{extra:`data-depois="AGUARDAR" ${o}`})}${botao(s.ocupado==='CONCLUIR'?FAZENDO.CONCLUIR:'Enviar e concluir','enviar',{extra:`data-depois="CONCLUIR" ${o}`})}${botao(s.ocupado==='NADA'?FAZENDO.NADA:'Enviar','enviar',{tipo:'primary',icone:'send',extra:`data-depois="NADA" ${o}`})}`;
 const lista=!nota&&prontas.length&&!r.retida&&!r.incerto?`<label class="cha-prontas"><span class="visually-hidden">Respostas prontas</span><select id="cha-pronta" data-conv-pronta ${o}><option value="">Respostas prontas</option>${prontas.map(p=>`<option value="${esc(p.id)}">${esc(p.titulo)}</option>`).join('')}</select></label>`:'';
 return `<div class="cha-escrever-equipe${nota?' cha-escrever-nota':''}"><div class="ficha-abas-lista" role="tablist" aria-label="O que escrever">${soNota?'':aba('resp','Resposta ao solicitante','message-circle-more')}${aba('nota','Nota interna','sticky-note')}</div><div role="tabpanel" id="cha-aba-painel" aria-labelledby="cha-aba-${nota?'nota':'resp'}">${retida}${incerto}
<label class="visually-hidden" for="cha-equipe-texto">${nota?'Nota interna':'Resposta ao solicitante'}</label><textarea id="cha-equipe-texto" name="texto" rows="5" maxlength="${LIMITE_DA_MENSAGEM}" ${trava?'readonly':''} aria-invalid="${Boolean(s.erroTexto)}" aria-describedby="cha-equipe-ajuda cha-equipe-erro">${esc(r.texto)}</textarea><small class="cha-campo-erro" id="cha-equipe-erro">${esc(s.erroTexto??'')}</small>
<p class="cha-dica" id="cha-equipe-ajuda">${nota?`${icon('lock',14)} Só a equipe vê. Quem pediu não recebe nada.`:c.solicitante.avisa?'Quem pediu lê no portal e recebe um aviso por e-mail, sem o texto.':'<strong>Esta pessoa não tem conta no portal.</strong> A resposta fica registrada aqui, mas nada é enviado: responda também pelo canal por onde ela falou.'} Ctrl + Enter ${nota?'guarda':'envia'}.</p>
<div class="cha-acoes">${lista}<span class="cha-acoes-dir">${botoes}</span></div></div></div>`;
}

// ---- O que é menos comum, no lugar do campo de escrever ----
const voltar=s=>botao('Voltar','fechar-painel',{extra:s.ocupado?'disabled':''});
const pe=(s,texto,fazendo='Gravando…')=>`<div class="cha-acoes cha-acoes-fim">${voltar(s)}<button type="submit" class="btn btn-primary" ${s.ocupado?'disabled':''}>${s.ocupado?fazendo:s.painel.incerto?'Confirmar':texto}</button></div>`;
const campo=(id,rotulo,controle,dica='')=>`<div class="field cha-campo"><label for="${id}">${rotulo}</label>${dica?`<small id="${id}-dica">${dica}</small>`:''}${controle}</div>`;
const DESFECHOS={ATENDIDO:'Sem mensagem nova. O solicitante recebe só o aviso de conclusão.',ORIENTADO:'O caso é de um formulário ou de outro serviço, e o link já está na conversa.',NAO_ATENDIDO:'A conversa precisa ter ao menos uma mensagem ao solicitante.',DUPLICADO:'Você aponta o pedido principal, da mesma pessoa.'};
const PAINEIS={
 previsao:{titulo:'Nova data',corpo:(c,s,d)=>`<p class="cha-dica">O solicitante recebe a data nova e a sua frase. A data prometida continua guardada e conta para o atraso.</p>${campo('conv-data','Nova data',`<input type="date" id="conv-data" name="data" value="${esc(d.data??'')}" required>`)}${campo('conv-frase','O que dizer ao solicitante',`<textarea id="conv-frase" name="frase" rows="3" maxlength="500" required>${esc(d.frase??'')}</textarea>`)}${pe(s,'Avisar e salvar')}`},
 area:{titulo:'Aguardar outra área',corpo:(c,s,d)=>`<p class="cha-dica">O pedido vai para “Em espera” e volta sozinho no dia do lembrete. O prazo do solicitante continua contando.</p>${campo('conv-area','Que área? <span class="trt-optional">Opcional</span>',`<input type="text" id="conv-area" name="area" maxlength="120" value="${esc(d.area??'')}">`)}${campo('conv-lembrete','Lembrar em',`<input type="date" id="conv-lembrete" name="lembrete" value="${esc(d.lembrete??'')}">`)}${pe(s,'Aguardar')}`},
 assunto:{titulo:'Mudar o assunto',corpo:(c,s,d)=>`<p class="cha-dica">A data e a situação não mudam. Fica com quem está, se essa pessoa também atende o assunto novo. Se não, vai para quem cuida dele.</p>${campo('conv-assunto','Assunto novo',`<select id="conv-assunto" name="assunto" required><option value="">Escolha</option>${c.assuntos.filter(a=>a.codigo!==c.assunto.codigo).map(a=>`<option value="${esc(a.codigo)}" ${d.assunto===a.codigo?'selected':''}>${esc(a.nome)}${a.setor&&a.setor!==c.assunto.setor?` (${esc(a.setor)})`:''}</option>`).join('')}</select>`)}${s.pessoasDoAssunto?.length?campo('conv-pessoa','Passar direto para <span class="trt-optional">Opcional</span>',`<select id="conv-pessoa" name="pessoa_id"><option value="">Quem cuida do assunto</option>${s.pessoasDoAssunto.map(p=>`<option value="${esc(p.id)}" ${d.pessoa_id===p.id?'selected':''}>${esc(p.nome)}${p.ausente_ate?' (fora)':''}</option>`).join('')}</select>`):''}${pe(s,'Mudar o assunto')}`},
 desfecho:{titulo:'Concluir de outra forma',corpo:(c,s,d)=>`<fieldset class="cha-opcoes"><legend class="visually-hidden">Como termina</legend>${c.desfechos.map(x=>`<label><input type="radio" name="desfecho" value="${esc(x.codigo)}" ${d.desfecho===x.codigo?'checked':''}><span><strong>${esc(x.nome)}</strong><small>${DESFECHOS[x.codigo]??''}</small></span></label>`).join('')}</fieldset>${d.desfecho==='DUPLICADO'?c.outros.length?campo('conv-principal','Pedido principal',`<select id="conv-principal" name="principal_id"><option value="">Escolha</option>${c.outros.map(x=>`<option value="${esc(x.id)}" ${d.principal_id===x.id?'selected':''}>${esc(x.protocolo)}: ${esc(x.resumo)}</option>`).join('')}</select>`):'<p class="notice notice-warning">Não há outro pedido desta pessoa que você possa apontar.</p>':''}${pe(s,'Concluir','Concluindo…')}`},
};
export const PAINEIS_DA_CONVERSA=Object.keys(PAINEIS);
export function renderPainelDaConversa(c,s){
 const p=PAINEIS[s.painel?.tipo];if(!p)return '';
 return `<form class="cha-painel" data-conv-form="${s.painel.tipo}" novalidate aria-labelledby="conv-painel-titulo"><h3 id="conv-painel-titulo" tabindex="-1">${p.titulo}</h3>${s.painel.erro?`<p class="notice notice-warning" role="alert" tabindex="-1" data-conv-erro>${esc(s.painel.erro)}</p>`:''}${p.corpo(c,s,s.painel.dados)}</form>`;
}

// ---- Dados e outras ações ----
const LIGADO={SOBRE:'Pergunta sobre',FORMULARIO:'Pergunta sobre',DEPOIS:'Veio depois deste',PRINCIPAL:'Duplicado de',DUPLICADO:'Duplicado deste'};
function dados(c,s,pode){
 const q=c.solicitante,aberto=c.situacao!=='ENCERRADO',o=s.ocupado?'disabled':'';
 const linhas=[['Prazo',textoDoPrazo(c)],['Quem pediu',`${esc(q.nome??'Sem nome')}${q.numero_usp?`, nº USP ${esc(q.numero_usp)}`:''}`],q.email?['E-mail',esc(q.email)]:null,['Recebido',quando(c.recebido_em)],c.registrado_por?['Registrado por',`${esc(c.registrado_por)}${c.canal?` (${esc(c.canal)})`:''}`]:null,c.assunto.restrito?['Assunto restrito',`${icon('lock',14)} Só quem cuida dele alcança`]:null,...c.ligados.map(l=>[LIGADO[l.tipo]??'Ligado a',l.tipo==='FORMULARIO'?esc(l.protocolo??''):`<a href="${ROTA_CHAMADOS}?pedido=${esc(l.id)}">${esc(l.protocolo)}</a>`]),c.prazo?.cobrancas?.length?['Cobranças',c.prazo.cobrancas.map(dia).join(', ')]:null];
 const acoes=!pode?'':aberto?`${c.situacao==='ABERTO'||c.situacao==='AGUARDANDO_AREA'?'':botao('Retomar','retomar',{icone:'refresh-cw',pequeno:true,extra:o})}${c.situacao==='ABERTO'?botao('Aguardar outra área','painel',{icone:'clock',pequeno:true,extra:`data-painel="area" ${o}`}):''}${botao('Nova data','painel',{icone:'calendar-days',pequeno:true,extra:`data-painel="previsao" ${o}`})}${botao('Mudar o assunto','painel',{icone:'list-checks',pequeno:true,extra:`data-painel="assunto" ${o}`})}${botao('Concluir de outra forma','painel',{icone:'check',pequeno:true,extra:`data-painel="desfecho" ${o}`})}`:botao('Reabrir','reabrir',{icone:'refresh-cw',pequeno:true,extra:o});
 const hist=c.historico.map(h=>`<li><time datetime="${esc(h.em)}">${quando(h.em)}</time><span><strong>${esc(h.texto)}</strong>${h.detalhe?`<span>${esc(/^\d{4}-\d{2}-\d{2}$/.test(h.detalhe)?dia(h.detalhe):h.detalhe)}</span>`:''}<small>${esc([h.quem??'Alguém da equipe',h.mestre?'administração do portal':h.cargo==='TITULAR'?'chefia':h.cargo==='SUBSTITUTA'?'em substituição à chefia':''].filter(Boolean).join(', '))}</small></span></li>`).reverse().join('');
 return `<aside class="cha-lado" aria-label="Dados e outras ações">${renderDadosFicha(linhas)}${acoes?`<div class="cha-lado-acoes">${acoes}</div>`:''}<details class="cha-historico" data-conv-historico ${s.historicoAberto?'open':''}><summary>O que aconteceu</summary><ol class="enc-historico">${hist}</ol></details></aside>`;
}

export function renderEspera(c,s,pode){
 if(c.situacao!=='AGUARDANDO_AREA')return '';
 const o=s.ocupado?'disabled':'',d=s.area??{area:c.area??'',lembrete:c.lembrete??''};
 return `<form class="cha-espera" data-conv-form="espera" novalidate><p><strong>${icon('clock',16)} Aguardando outra área</strong> desde ${dia(c.desde)}. ${c.lembrete?`Volta para “Para fazer” em ${dia(c.lembrete)}.`:''}</p>${pode?`<div class="cha-espera-campos"><label class="field"><span>Área</span><input type="text" id="conv-espera-area" name="area" maxlength="120" placeholder="Opcional" value="${esc(d.area)}" ${o}></label><label class="field"><span>Lembrar em</span><input type="date" id="conv-espera-lembrete" name="lembrete" value="${esc(d.lembrete)}" ${o}></label><button type="submit" class="btn btn-secondary btn-compact" ${o}>Salvar</button>${botao('Retomar','retomar',{pequeno:true,extra:o})}</div>`:''}</form>`;
}

// O pedido mudou de mãos com o texto na tela (SRV-10.2).
export function renderPerdeu(s){
 const p=s.perdeu,onde=p.nome?`Este pedido passou para ${esc(p.nome)}.`:p.outro_setor?'Este pedido passou para outro setor.':'Este pedido não está mais com você.';
 return renderFichaModal({id:'conv',kicker:'Outros assuntos',titulo:s.titulo||'Pedido',janela:false,classe:'cha-ficha',corpo:`<div role="alert" tabindex="-1" data-conv-erro>${caixa('atencao','circle-alert',onde,p.texto?'A sua resposta não foi enviada. O texto está aqui para copiar.':'Nada foi gravado.')}</div>${p.texto?`<label class="visually-hidden" for="conv-perdido">O texto que você escreveu</label><textarea id="conv-perdido" rows="6" readonly>${esc(p.texto)}</textarea>`:''}`,rodape:`<div class="trt-actions">${p.texto?botao(p.copiado?'Copiado':'Copiar o texto','copiar'):''}${botao('Voltar à fila','fechar',{tipo:'primary'})}</div>`});
}

export function renderConversa(s){
 if(s.perdeu)return renderPerdeu(s);
 if(!s.chamado)return renderFichaModal({id:'conv',kicker:'Outros assuntos',titulo:s.titulo||'Pedido',corpo:s.erro?`<p class="notice notice-warning" role="alert" tabindex="-1" data-conv-erro>${esc(s.erro)}</p>${s.semPedido?'':botao('Tentar de novo','recarregar')}`:'<p role="status">Abrindo o pedido…</p>',carregando:!s.erro,janela:false,classe:'cha-ficha'});
 const c=s.chamado,pode=s.pode,aberto=c.situacao!=='ENCERRADO',z=c.prazo??{};
 const selos=`<span class="ficha-selo ${aberto?c.situacao==='ABERTO'?'ficha-selo-pendente':'ficha-selo-atencao':'ficha-selo-concluido'}">${esc(aberto?SITUACOES[c.situacao]:z.desfecho??'Concluído')}</span>${aberto&&z.atrasado?` <span class="ficha-selo ficha-selo-vencido">${icon('circle-alert',13)}Atrasado</span>`:''}`;
 const avisos=`${s.erro?`<p class="notice notice-warning" role="alert" tabindex="-1" data-conv-erro>${esc(s.erro)}</p>`:''}${s.ok?`<p class="notice notice-info" role="status">${esc(s.ok)}</p>`:''}`;
 const embaixo=!pode?`<p class="cha-dica cha-so-leitura">${icon('eye',16)} ${c.atendimento?.autoridade==='CONSULTA'?'Você pode ler este pedido, sem alterar nada.':'Só leitura.'}</p>`
  :s.painel?renderPainelDaConversa(c,s)
  :aberto?renderEscrever(c,s)
  :`<p class="cha-dica cha-so-leitura">${icon('check',16)} ${textoDoPrazo(c)}.${z.reabrir_ate?` Se o solicitante responder até ${dia(z.reabrir_ate)}, volta para a fila.`:''}</p>${s.notaDepois?renderEscrever(c,s,{soNota:true}):`<div class="cha-acoes">${botao('Escrever nota interna','nota-depois',{icone:'sticky-note',pequeno:true})}</div>`}`;
 const corpo=`${faixaAtendimento({id:c.id,nome:c.solicitante.nome,atendimento:c.atendimento},'CHA')}${avisos}<div class="cha-dois"><div class="cha-coluna"><section class="cha-conversa cha-fio" aria-label="Conversa" tabindex="0" data-conv-fio><ol>${fioDaConversa(c).map(m=>mensagem(m,s)).join('')}</ol>${emails(c,s,pode)}</section>${renderEspera(c,s,pode)}${embaixo}</div>${dados(c,s,pode)}</div>`;
 return renderFichaModal({id:'conv',kicker:c.assunto.nome,titulo:c.resumo,subtitulo:`${esc(c.protocolo)} · ${esc(c.solicitante.nome??'Sem nome')} ${selos}`,corpo,busy:Boolean(s.ocupado),classe:'cha-ficha'});
}
