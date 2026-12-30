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
// Um clique no nome já passa o pedido (J-02, J-09): quem erra usa "Desfazer".
export function renderEncaminhar(j){
 const n=j.itens.length,um=n===1?j.itens[0]:null,titulo=j.com?'Transferir':'Atribuir';
 const quem=um?.nome||plural(n,'pedido','pedidos');
 if(j.carregando)return renderFichaModal({id:'enc',kicker:titulo,titulo:quem,corpo:'<p role="status">Carregando as pessoas do setor…</p>',carregando:true,janela:false,rotuloFechar:'Fechar'});
 const pessoas=(j.pessoas??[]).filter(p=>!(p.eu&&j.com&&!j.chefia)),travado=j.busy?'disabled':'';
 const linha=p=>{const fora=p.ausente_ate?`Fora até ${br(ultimoDia(p.ausente_ate))}${p.cobre?`, com cobertura de ${p.cobre}`:''}. O pedido espera a volta.`:'',qtd=Number.isInteger(p.para_fazer)?`${p.para_fazer} para fazer`:'';
  return `<li><button type="button" class="enc-pessoa" data-enc="para" data-para="${esc(p.id)}" ${travado}><span><strong>${esc(p.nome)}${p.eu?' (você)':''}</strong>${fora?`<small>${esc(fora)}</small>`:''}</span>${j.busy&&j.para===p.id?'<small>Gravando…</small>':qtd?`<small>${esc(qtd)}</small>`:''}</button></li>`;};
 const devolver=j.com?`<button type="button" class="btn btn-secondary" data-enc="para" data-para="NINGUEM" ${travado}>${j.busy&&j.para==='NINGUEM'?'Gravando…':j.chefia?'Deixar sem responsável':'Devolver à chefia'}</button>`:'';
 const corpo=`${erroDe(j)}<p class="ate-nota">Clique em quem vai receber. Vale na hora, e dá para desfazer. Situação e datas não mudam, e quem pediu não recebe aviso.</p>${pessoas.length?`<ul class="enc-pessoas" aria-label="Para quem">${pessoas.map(linha).join('')}</ul>`:'<p class="ate-vazio">Ninguém mais do setor pode atender este serviço. A permissão é dada em Comunidade IPUSP.</p>'}<details class="ate-mais enc-recado" ${j.recadoAberto||j.recado?'open':''}><summary>Deixar um recado (opcional)</summary><label class="field"><span>Escreva antes de escolher a pessoa <small>(só a equipe vê)</small></span><textarea name="recado" maxlength="1000" rows="2" ${travado}>${esc(j.recado??'')}</textarea></label></details>`;
 return renderFichaModal({id:'enc',kicker:titulo,titulo:quem,corpo,rodape:devolver?`<div class="trt-actions">${devolver}</div>`:'',busy:j.busy,janela:false,rotuloFechar:'Fechar sem salvar'});
}

export function renderHistorico(j){
 const h=j.historico;
 const corpo=j.carregando?'<p role="status">Carregando o histórico…</p>':j.erro?erroDe(j):`${h.atual?.responsavel?`<p>Com <strong>${esc(h.atual.responsavel)}</strong>${h.atual.setor?`, em ${esc(h.atual.setor)}`:''}, desde ${esc(dataHora(h.atual.desde))}.</p>`:'<p>Sem responsável agora.</p>'}${h.movimentos.length?`<ol class="enc-historico">${h.movimentos.map(m=>`<li><time datetime="${esc(m.quando)}">${esc(dataHora(m.quando))}</time><span><strong>${esc(m.texto)}</strong>${m.de||m.para?`<span>${esc([m.de?`de ${m.de}`:'',m.para?`para ${m.para}`:''].filter(Boolean).join(' '))}</span>`:''}${m.recado?`<q>${esc(m.recado)}</q>`:''}<small>${esc([m.autor??(m.autoridade==='SISTEMA'?'Portal':'Outro setor'),papelDe(m)].filter(Boolean).join(', '))}</small></span></li>`).join('')}</ol>`:'<p class="ate-vazio">Este pedido ainda não passou por ninguém.</p>'}`;
 return renderFichaModal({id:'enc',kicker:'Só a equipe vê',titulo:`Por onde passou${j.nome?`: ${j.nome}`:''}`,corpo,rodape:`<div class="trt-actions">${fechar('Fechar')}</div>`,carregando:j.carregando,janela:false,rotuloFechar:'Fechar'});
}
export const renderDesfazer=d=>`<p>${esc(d.texto)}</p>${d.execucao?`<button type="button" class="btn btn-secondary btn-compact" data-enc="desfazer" ${d.busy?'disabled':''}>Desfazer</button>`:''}<button type="button" class="filas-desfazer-fechar" data-enc="dispensar" aria-label="Fechar o aviso">×</button>`;
