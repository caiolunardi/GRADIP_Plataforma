import {normalizeQuery} from './page-filters.js';

// Busca local, em todas as seções; não envia dados nem substitui o input.
export function filtrarServicosAluno(host,termo){
 if(!host)return 0;const q=normalizeQuery(termo);let total=0;
 host.dataset.buscando=String(Boolean(q));
 for(const grupo of host.querySelectorAll('[data-aluno-grupo]')){
  let visiveis=0;for(const item of grupo.querySelectorAll('[data-aluno-servico]')){
   const mostrar=item.dataset.catalogoOculto!=='true'&&(!q||normalizeQuery(item.dataset.searchable).includes(q));item.hidden=!mostrar;if(mostrar)visiveis++;
  }
  grupo.hidden=q?visiveis===0:grupo.dataset.alunoGrupo!==host.dataset.secao;
  if(!grupo.hidden)total+=visiveis;
  grupo.querySelector('[data-aluno-titulo]').hidden=!q&&host.dataset.tituloInicial!=='true';
 }
 host.querySelector('[data-aluno-contador]').textContent=q?`${total} serviço(s) encontrado(s) em todas as seções. Apague a busca para voltar à seção escolhida.`:`${total} serviço(s) nesta seção.`;
 host.querySelector('[data-aluno-vazio]').hidden=total!==0;
 return total;
}
