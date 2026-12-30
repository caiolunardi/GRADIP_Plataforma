// Janelas de responsável (Chamados, etapa 1B): passar o pedido a outra pessoa,
// ver por onde ele passou e desfazer. Só apresentação.
import {esc} from './escape.js';
import {renderFichaModal} from './ficha-modal.js';
import {dataBr,dataHora,ultimoDia,br} from './ate.js';

export const plural=(n,um,varios)=>`${n} ${n===1?um:varios}`;
const papelDe=m=>m.autoridade==='MESTRE'?'administração do portal':m.autoridade==='CHEFIA'?(m.cargo==='SUBSTITUTA'?'em substituição à chefia':'chefia'):m.autoridade==='EQUIPE'?'equipe do setor':'';

// Uma linha na ficha do pedido: com quem está, desde quando e o que dá para
// fazer. Vale para todo gerenciador (o servidor manda f.atendimento).
export function faixaAtendimento(f,origem='SOL'){
 const a=f?.atendimento;if(!a)return '';
 const r=a.responsavel,desde=a.desde&&r?` desde ${esc(dataBr(a.desde))}`:'';
 const texto=a.autoridade==='CONSULTA'?'<strong>Só consulta.</strong> Você pode ler este pedido e os arquivos, sem alterar nada.':r?`${r.eu?'<strong>Com você</strong>':`Com <strong>${esc(r.nome)}</strong>`}${desde}`:a.autoridade==='EQUIPE'?'<strong>Da equipe.</strong> Quem atender fica com o pedido.':'<strong>Sem responsável</strong>';
 const dados=`data-origem="${esc(origem)}" data-id="${esc(f.id)}" data-servico="${esc(a.servico)}" data-versao="${esc(a.versao)}" data-nome="${esc(f.nome??'')}"`;
 const move=['CHEFIA','MESTRE'].includes(a.autoridade)||(a.autoridade==='RESPONSAVEL'&&r);
 return `<div class="ficha-atendimento" role="group" aria-label="Quem atende"><p>${texto}</p><span class="ficha-atendimento-acoes">${move?`<button type="button" class="btn btn-secondary btn-compact" data-enc="abrir" data-so-atende ${dados} data-com="${r?1:0}" data-chefia="${a.autoridade==='RESPONSAVEL'?0:1}">${r?'Transferir':'Atribuir'}</button>`:''}<button type="button" class="btn btn-secondary btn-compact" data-enc="historico" ${dados}>Histórico</button></span></div>`;
}

const erroDe=j=>j.erro?`<p class="notice notice-warning" role="alert" tabindex="-1" data-enc-erro>${esc(j.erro)}</p>`:'';
const fechar=(rotulo='Cancelar')=>`<button type="button" class="btn btn-secondary" data-enc="fechar">${rotulo}</button>`;
export function renderEncaminhar(j){
 const n=j.itens.length,um=n===1?j.itens[0]:null,titulo=j.com?'Transferir':'Atribuir';
 const quem=um?.nome||plural(n,'pedido','pedidos');
 if(j.carregando)return renderFichaModal({id:'enc',kicker:titulo,titulo:quem,corpo:'<p role="status">Carregando as pessoas do setor…</p>',carregando:true,janela:false,rotuloFechar:'Fechar'});
 const pessoas=(j.pessoas??[]).filter(p=>!(p.eu&&j.com&&!j.chefia));
 const linha=p=>{const fora=p.ausente_ate?`Fora até ${br(ultimoDia(p.ausente_ate))}${p.cobre?`, com cobertura de ${p.cobre}`:''}`:'',qtd=Number.isInteger(p.para_fazer)?plural(p.para_fazer,'pedido para fazer','pedidos para fazer'):'';
  return `<label class="enc-pessoa"><input type="radio" name="para" value="${esc(p.id)}" ${j.para===p.id?'checked':''}><span><strong>${esc(p.nome)}${p.eu?' (você)':''}</strong>${fora||qtd?`<small>${esc([fora,qtd].filter(Boolean).join(' · '))}</small>`:''}</span></label>`;};
 const devolver=j.com?`<label class="enc-pessoa"><input type="radio" name="para" value="NINGUEM" ${j.para==='NINGUEM'?'checked':''}><span><strong>${j.chefia?'Deixar sem responsável':'Devolver à chefia'}</strong><small>${j.chefia?'Volta para "Sem responsável", no painel.':'O pedido volta para a chefia dar destino.'}</small></span></label>`:'';
 const escolhida=pessoas.find(p=>p.id===j.para);
 const efeito=!j.para?'':`<div class="ate-efeito" role="note" aria-label="O que acontece"><strong>Ao confirmar</strong><ul><li>${esc(j.para==='NINGUEM'?`${plural(n,'pedido fica','pedidos ficam')} sem responsável.`:`${plural(n,'pedido passa','pedidos passam')} para ${escolhida?.eu?'você':escolhida?.nome??'a pessoa escolhida'}.`)}</li><li>Situação, datas e conteúdo não mudam. Quem pediu não recebe aviso.</li>${escolhida?.ausente_ate?`<li>${esc(escolhida.nome)} está fora até ${esc(br(ultimoDia(escolhida.ausente_ate)))}. O pedido espera a volta.</li>`:''}</ul></div>`;
 const corpo=`${erroDe(j)}<form id="enc-form" class="enc-form"><fieldset ${j.busy?'disabled':''}><legend>Para quem</legend><div class="enc-pessoas">${pessoas.map(linha).join('')||'<p class="ate-vazio">Ninguém mais do setor pode atender este serviço. A permissão é dada em Comunidade IPUSP.</p>'}${devolver}</div></fieldset><label class="field"><span>Recado para quem recebe <small>(opcional, só a equipe vê)</small></span><textarea name="recado" maxlength="1000" rows="2" ${j.busy?'disabled':''}>${esc(j.recado??'')}</textarea></label><div data-enc-efeito>${efeito}</div></form>`;
 return renderFichaModal({id:'enc',kicker:titulo,titulo:quem,corpo,rodape:`<div class="trt-actions">${fechar()}<button type="submit" form="enc-form" class="btn btn-primary" ${j.busy||!j.para?'disabled':''}>${j.busy?'Gravando…':j.para==='NINGUEM'?'Confirmar':`${titulo}${n>1?' '+n:''}`}</button></div>`,busy:j.busy,janela:false,rotuloFechar:'Fechar sem salvar'});
}

export function renderHistorico(j){
 const h=j.historico;
 const corpo=j.carregando?'<p role="status">Carregando o histórico…</p>':j.erro?erroDe(j):`${h.atual?.responsavel?`<p>Com <strong>${esc(h.atual.responsavel)}</strong>${h.atual.setor?`, em ${esc(h.atual.setor)}`:''}, desde ${esc(dataHora(h.atual.desde))}.</p>`:'<p>Sem responsável agora.</p>'}${h.movimentos.length?`<ol class="enc-historico">${h.movimentos.map(m=>`<li><time datetime="${esc(m.quando)}">${esc(dataHora(m.quando))}</time><span><strong>${esc(m.texto)}</strong>${m.de||m.para?`<span>${esc([m.de?`de ${m.de}`:'',m.para?`para ${m.para}`:''].filter(Boolean).join(' '))}</span>`:''}${m.recado?`<q>${esc(m.recado)}</q>`:''}<small>${esc([m.autor??(m.autoridade==='SISTEMA'?'Portal':'Outro setor'),papelDe(m)].filter(Boolean).join(', '))}</small></span></li>`).join('')}</ol>`:'<p class="ate-vazio">Este pedido ainda não passou por ninguém.</p>'}`;
 return renderFichaModal({id:'enc',kicker:'Só a equipe vê',titulo:`Por onde passou${j.nome?`: ${j.nome}`:''}`,corpo,rodape:`<div class="trt-actions">${fechar('Fechar')}</div>`,carregando:j.carregando,janela:false,rotuloFechar:'Fechar'});
}
export const renderDesfazer=d=>`<p>${esc(d.texto)}</p>${d.execucao?`<button type="button" class="btn btn-secondary btn-compact" data-enc="desfazer" ${d.busy?'disabled':''}>Desfazer</button>`:''}<button type="button" class="filas-desfazer-fechar" data-enc="dispensar" aria-label="Fechar o aviso">×</button>`;
