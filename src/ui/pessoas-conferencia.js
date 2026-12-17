import {CONFERENCIAS_PESSOAS} from '../../shared/pessoas-conferencia.mjs';
import {esc} from './escape.js';

export function renderConferenciaPessoas(s){
 if(!s.conferenciaAberta)return '';
 const itens=CONFERENCIAS_PESSOAS.filter(x=>!x.mestre||s.boot?.mestre);
 const botao=x=>`<button type="button" class="pes-review-item" data-pes="filtrar-conferencia" data-pendencia="${x.codigo}" aria-pressed="${s.pendencia===x.codigo}"><span>${esc(x.titulo)}</span><strong data-pes-contagem="${x.codigo}">—</strong><small>${esc(x.descricao)}</small></button>`;
 return `<section class="pes-review" aria-label="Conferência do cadastro"><header><h3>Conferência do cadastro</h3><button type="button" class="btn btn-secondary" data-pes="filtrar-conferencia" data-pendencia="A_CONFERIR" aria-pressed="${s.pendencia==='A_CONFERIR'}">Ver todas as pendências <span data-pes-contagem="A_CONFERIR">—</span></button></header><p>As contagens consideram a busca, o vínculo e as pessoas que seu acesso permite consultar. Uma pessoa pode aparecer em mais de um grupo.</p><div class="pes-review-grid">${itens.filter(x=>!x.complementar).map(botao).join('')}</div><h4>Informações complementares</h4><p>E-mail alternativo e pasta Drive são opcionais. A ausência desses campos não impede o uso do cadastro.</p><div class="pes-review-grid pes-review-optional">${itens.filter(x=>x.complementar).map(botao).join('')}</div><p class="pes-review-status" data-pes-review-status role="status"></p><div class="pes-review-filter"><span data-pes-filtro-atual></span><button type="button" class="btn btn-secondary" data-pes="filtrar-conferencia" data-pendencia="" ${!s.pendencia?'hidden':''} data-pes-limpar-conferencia>Limpar filtro de conferência</button></div></section>`;
}

export function atualizarConferenciaPessoas(host,s){
 const painel=host?.querySelector('[data-pes-conferencia]');if(!painel||!s.conferenciaAberta)return;
 const resumo=s.lista?.conferencia,atual=CONFERENCIAS_PESSOAS.find(x=>x.codigo===s.pendencia)?.titulo??'Todas as pendências';
 painel.querySelectorAll('[data-pes-contagem]').forEach(el=>{const codigo=el.dataset.pesContagem;el.textContent=s.buscando||s.erroBusca||!resumo?'—':String(codigo==='A_CONFERIR'?resumo.pessoas_a_conferir:resumo.totais[codigo]??0);});
 painel.querySelectorAll('[data-pendencia]').forEach(el=>el.setAttribute('aria-pressed',String(s.pendencia===el.dataset.pendencia)));
 const status=painel.querySelector('[data-pes-review-status]');if(status)status.textContent=s.buscando?'Atualizando conferência…':s.erroBusca?'Não foi possível atualizar a conferência.':resumo?`${resumo.pessoas_a_conferir} pessoa(s) com pendências entre ${resumo.total} cadastro(s) nesta busca.`:'';
 const texto=painel.querySelector('[data-pes-filtro-atual]');if(texto)texto.textContent=s.pendencia?'Filtro aplicado: '+atual: 'Exibindo todos os cadastros desta busca.';
 const limpar=painel.querySelector('[data-pes-limpar-conferencia]');if(limpar)limpar.hidden=!s.pendencia;
}

export function etiquetasConferencia(codigos){
 if(!Array.isArray(codigos))return '';
 const itens=CONFERENCIAS_PESSOAS.filter(x=>codigos.includes(x.codigo));
 return itens.length?`<ul class="pes-review-labels">${itens.map(x=>`<li class="${x.complementar?'pes-review-complementar':''}">${esc(x.titulo)}${x.complementar?' (opcional)':''}</li>`).join('')}</ul>`:'<span class="muted-block">Sem pendências identificadas</span>';
}

// Versão em linha para os cards da lista (um botão não pode conter <ul>).
export function conferenciaEmLinha(codigos){
 if(!Array.isArray(codigos))return '';
 const itens=CONFERENCIAS_PESSOAS.filter(x=>codigos.includes(x.codigo));
 return itens.length?`<span class="pes-cartao-pendencias">${itens.map(x=>`<span class="${x.complementar?'pes-review-complementar':''}">${esc(x.titulo)}${x.complementar?' (opcional)':''}</span>`).join('')}</span>`:'<span>Sem pendências identificadas</span>';
}
