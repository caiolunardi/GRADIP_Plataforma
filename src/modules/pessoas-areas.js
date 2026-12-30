// Áreas de permissão (pedido do responsável em 09/12/2026). As áreas só
// agrupam as permissões na ficha de Pessoas; o administrador mestre cria,
// edita, reordena e exclui. Nenhuma área concede ou retira acesso.
import {esc} from '../ui/escape.js';
import {MENUS_PORTAL} from '../../shared/portal-acessos.mjs';
import {menuOferecido} from '../ui/menus-com-chave.js';

// Os mesmos menus que a ficha sempre ofereceu: tudo, menos o painel
// geral (destino, não permissão) e a auditoria (só do mestre).
const DA_FICHA=MENUS_PORTAL.filter(m=>!['painel-servidores','auditoria'].includes(m.id));
export const menusDaFicha=()=>DA_FICHA.filter(m=>menuOferecido(m.id));
const visiveis=ids=>{const v=new Set(menusDaFicha().map(m=>m.id));return (ids??[]).filter(id=>v.has(id));};
export const nomeDoMenu=id=>DA_FICHA.find(m=>m.id===id)?.nome??id;

// Cada menu aparece uma vez: na área que o contém ou em "Sem área". Sem
// áreas carregadas, todos ficam num grupo só.
export function gruposDaFicha(areas){
 const usados=new Set(),grupos=[];
 for(const a of areas??[]){const menus=visiveis(a.menus).filter(id=>!usados.has(id));menus.forEach(id=>usados.add(id));grupos.push({id:a.id,nome:a.nome,menus});}
 const sem=menusDaFicha().map(m=>m.id).filter(id=>!usados.has(id));
 grupos.push({id:'',nome:areas?.length?'Sem área':'Permissões',menus:sem});
 return grupos.filter(g=>g.menus.length);
}
export function areaDoMenu(areas,id){return (areas??[]).find(a=>(a.menus??[]).includes(id))??null;}

const pilula=(id,on,attrs,extra='')=>`<button type="button" class="perm-pilula" aria-pressed="${on?'true':'false'}" ${attrs}><span class="perm-marca" aria-hidden="true">${on?'✓':''}</span><span class="perm-texto">${esc(nomeDoMenu(id))}${extra}</span></button>`;

export function renderPermissoesFicha({areas,marcadas=[],erroAreas='',gerenciar=false}){
 const sel=new Set(visiveis(marcadas)),grupos=gruposDaFicha(areas);
 return `<section class="perm-ficha" data-pes-permissoes aria-labelledby="perm-titulo"><header class="perm-cab"><h3 id="perm-titulo">Permissões neste cadastro</h3><span class="perm-resumo" data-perm-resumo aria-live="polite">${sel.size} de ${menusDaFicha().length} permissões</span>${gerenciar?'<button type="button" class="btn btn-secondary perm-gerenciar" data-pes="gerenciar-areas">Gerenciar áreas</button>':''}</header>
 <p class="perm-dica">Só o administrador concede. Clique numa permissão para ligar ou desligar.</p>${erroAreas?`<p class="notice notice-warning">${esc(erroAreas)}</p>`:''}
 ${grupos.map((g,i)=>{const k=g.menus.filter(id=>sel.has(id)).length,todas=k===g.menus.length,rot=`perm-area-${i}`;
  return `<div class="perm-area" role="group" aria-labelledby="${rot}"><div class="perm-area-cab"><h4 id="${rot}">${esc(g.nome)}</h4><span class="perm-cont">${k} de ${g.menus.length}</span><button type="button" class="perm-todas" data-pes="perm-todas" data-area="${esc(g.id)}" aria-label="${todas?'Desmarcar todas':'Marcar todas'} em ${esc(g.nome)}">${todas?'Desmarcar todas':'Marcar todas'}</button></div><div class="perm-grade">${g.menus.map(id=>pilula(id,sel.has(id),`data-pes="perm" data-perm="${esc(id)}"`)).join('')}</div></div>`;}).join('')}</section>`;
}

// Liga ou desliga uma permissão, ou todas as de um grupo, sem mexer no resto.
export function alternarPermissao(marcadas,id){return marcadas.includes(id)?marcadas.filter(x=>x!==id):[...marcadas,id];}
export function alternarGrupo(marcadas,areas,areaId){
 const g=gruposDaFicha(areas).find(x=>x.id===areaId);if(!g)return marcadas;
 const todas=g.menus.every(id=>marcadas.includes(id));
 return todas?marcadas.filter(id=>!g.menus.includes(id)):[...marcadas,...g.menus.filter(id=>!marcadas.includes(id))];
}

export function renderGerenciarAreas({areas=[],edicao=null,busy=false,carregando=false}){
 const travar=busy||carregando?'disabled':'';
 const semArea=menusDaFicha().map(m=>m.id).filter(id=>!areaDoMenu(areas,id));
 const cartao=({menus,...a},i)=>{a.menus=visiveis(menus);return `<li class="area-cartao" data-area-id="${esc(a.id)}"><div class="area-ordem"><button type="button" class="btn btn-secondary area-mover" data-pes="area-subir" data-id="${esc(a.id)}" aria-label="Subir ${esc(a.nome)}" ${i===0||busy?'disabled':''}>↑</button><button type="button" class="btn btn-secondary area-mover" data-pes="area-descer" data-id="${esc(a.id)}" aria-label="Descer ${esc(a.nome)}" ${i===areas.length-1||busy?'disabled':''}>↓</button></div>
  <div class="area-corpo"><h4>${esc(a.nome)} <span class="perm-cont">· ${a.menus.length} ${a.menus.length===1?'permissão':'permissões'}</span></h4>${a.menus.length?`<ul class="area-chips">${a.menus.map(id=>`<li>${esc(nomeDoMenu(id))}</li>`).join('')}</ul>`:'<p class="perm-dica">Nenhuma permissão nesta área.</p>'}</div>
  <div class="area-acoes"><button type="button" class="btn btn-secondary" data-pes="area-editar" data-id="${esc(a.id)}" aria-label="Editar ${esc(a.nome)}" ${travar}>Editar</button><button type="button" class="btn btn-secondary area-excluir" data-pes="area-excluir" data-id="${esc(a.id)}" aria-label="Excluir ${esc(a.nome)}" ${travar}>Excluir</button></div></li>`;};
 const lista=`<section class="panel area-lista"><header class="panel-head"><div><h2>Áreas de permissão</h2><p>As áreas só organizam as permissões na ficha de Pessoas. Ninguém ganha nem perde acesso por mudar uma área.</p></div><div class="pes-actions"><button type="button" class="btn btn-primary" data-pes="area-nova" ${travar}>Nova área</button><button type="button" class="btn btn-secondary" data-pes="voltar-ficha" ${travar}>Voltar à ficha</button></div></header>
  ${carregando?'<p role="status">Carregando as áreas…</p>':`<ol class="area-cartoes">${areas.map(cartao).join('')}</ol>
  <div class="area-cartao area-sem"><div class="area-corpo"><h4>Sem área <span class="perm-cont">· ${semArea.length} ${semArea.length===1?'permissão':'permissões'}</span></h4>${semArea.length?`<ul class="area-chips">${semArea.map(id=>`<li>${esc(nomeDoMenu(id))}</li>`).join('')}</ul>`:''}<p class="perm-dica">Permissões novas ou de áreas excluídas aparecem aqui até você colocá-las numa área.</p></div></div>`}</section>`;
 if(!edicao)return `<div class="areas-tela">${lista}</div>`;
 const sel=new Set(edicao.menus);
 const editor=`<section class="panel area-editor" aria-labelledby="area-editor-titulo"><h2 id="area-editor-titulo" tabindex="-1" data-area-editor>${edicao.versao?'Editar área':'Nova área'}</h2><form id="area-form" novalidate><fieldset ${travar} class="pes-fields"><label class="field"><span>Nome da área *</span><input name="area_nome" aria-label="Nome da área *" value="${esc(edicao.nome)}" maxlength="80" required></label>
  <h3 class="area-subtitulo">Permissões desta área</h3><div class="perm-grade perm-grade-2">${gruposDaFicha(areas).flatMap(g=>g.menus).map(id=>({id})).map(m=>{const outra=areaDoMenu(areas,m.id),aqui=sel.has(m.id);return pilula(m.id,aqui,`data-pes="area-perm" data-perm="${esc(m.id)}"`,!aqui&&outra&&outra.id!==edicao.id?`<small class="perm-de">em ${esc(outra.nome)}</small>`:'');}).join('')}</div>
  <p class="area-aviso">Cada permissão fica em uma área só. Marcar uma que está em outra área a traz para cá. Ao excluir uma área, as permissões dela vão para “Sem área”; ninguém perde acesso.</p>
  <div class="pes-actions"><button type="submit" class="btn btn-primary">${busy?'Salvando…':'Salvar área'}</button><button type="button" class="btn btn-secondary" data-pes="area-cancelar">Cancelar</button></div></fieldset></form></section>`;
 return `<div class="areas-tela areas-tela-edicao">${lista}${editor}</div>`;
}

// Nova ordem depois de subir ou descer uma área.
export function moverArea(areas,id,delta){const ids=areas.map(a=>a.id),i=ids.indexOf(id),j=i+delta;if(i<0||j<0||j>=ids.length)return null;[ids[i],ids[j]]=[ids[j],ids[i]];return ids;}

// Mensagens dos códigos do cadastro de Pessoas e das áreas que o cliente
// comum não traduzia. Sem tradução, a mensagem genérica vem com o código,
// para que um erro novo possa ser diagnosticado pelo print.
export const MENSAGENS_PESSOAS={
 CAMPO_INVALIDO:'Algum campo da ficha não foi aceito. Confira os dados e tente de novo.',
 VINCULO_INVALIDO:'Confira os vínculos marcados.',
 FORA_DO_ESCOPO:'A ficha precisa manter um vínculo no setor que você administra.',
 VINCULO_DE_OUTRA_PESSOA:'Este vínculo já pertence a outro cadastro. Atualize a ficha e tente de novo.',
 PASTA_EM_TRANSFERENCIA:'Há anexos sendo transferidos para a pasta desta pessoa. Aguarde alguns minutos e tente de novo.',
 TELEFONE_INVALIDO:'Confira o telefone.',
 TELEFONE_REPETIDO:'Use dois telefones diferentes.',
 DESTINO_INEXISTENTE:'Para conceder permissão, a pessoa precisa de um vínculo ativo de servidor ou docente.',
 PERFIL_JA_VIGENTE:'A 2ª via do BUSP (Graduação) e o Painel BUSP (Financeiro) não podem ficar na mesma pessoa.',
 AREA_NOME_EM_USO:'Já existe uma área com esse nome.',
 AREA_NOME_INVALIDO:'Informe um nome de área com 2 a 80 caracteres, sem espaços nas pontas.',
 FALHA_NO_BANCO:'O banco recusou a gravação e nada foi salvo. Tente de novo; se continuar, envie um print desta mensagem.',
};
export function mensagemPessoas(e){
 if(e?.codigo&&MENSAGENS_PESSOAS[e.codigo])return MENSAGENS_PESSOAS[e.codigo];
 const m=e?.message??String(e);
 return e?.codigo&&/^Não foi possível concluir/.test(m)?`${m} (código ${e.codigo})`:m;
}
