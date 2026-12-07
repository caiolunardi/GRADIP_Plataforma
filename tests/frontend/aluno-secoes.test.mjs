import {test} from 'node:test';
import assert from 'node:assert/strict';
import {secoesAluno,secaoDoAluno,itemAtivoAluno} from '../../src/modules/aluno-secoes.js';
import {byId,perfilDoModulo,rotaModulo} from '../../src/modules/catalog.js';
import {resolveRoute} from '../../src/modules/routes.js';
import {renderPage,renderNavigation,renderModal} from '../../src/pages/render.js';
import {filtrarServicosAluno} from '../../src/ui/aluno-secoes.js';

test('Aluno: categorias no menu e no móvel, com formulários antigos acessíveis por seus links',()=>{
 const s={audience:'aluno',view:'trancamento-total'},nav=renderNavigation(s);for(const secao of secoesAluno)assert.ok(nav.includes(rotaModulo(secao.view)));
 assert.ok(!nav.includes('href="#/aluno/trancamento-total"'));assert.ok(nav.includes('href="#/aluno/grade-aluno"'));
 for(const id of ['trancamento-total','trancamento-parcial','abertura-form','colacao-form','exclusao-form','busp-form','intercambio-form','contagem-creditos']){assert.equal(perfilDoModulo(id),'aluno');assert.equal(resolveRoute(rotaModulo(id),'aluno').view,id);assert.ok(secaoDoAluno(id));}
 assert.equal(itemAtivoAluno('colacao-form'),'formacao-conclusao');assert.equal(itemAtivoAluno('grade-aluno'),'grade-aluno');assert.equal(secaoDoAluno('pessoas'),null);
 const modal=renderModal({kind:'navigation',navigationState:s});assert.ok(modal.includes('Formação e conclusão'));assert.ok(!modal.includes('href="#/aluno/trancamento-total"'));
});
test('Aluno: serviços adicionais são prévias sem formulário, envio, cálculo ou link operacional externo',()=>{
 assert.equal(byId['contagem-creditos'].type,'contagem');
 for(const id of ['busp-form','contagem-creditos']){const html=renderPage({view:id,audience:'aluno'});if(id!=='contagem-creditos')assert.equal(byId[id].type,'service-preview');assert.ok(html.includes('Serviço em preparação'));assert.ok(html.includes('aluno-back')||id==='contagem-creditos');assert.ok(!/<form|data-trt-host|data-action="demo-submit"|https:\/\//.test(html));}
{const html=renderPage({view:'intercambio-form',audience:'aluno'});assert.equal(byId['intercambio-form'].type,'form');assert.ok(html.includes('Course Add'));assert.ok(html.includes('aluno-back'));assert.ok(html.includes('janelas de inclusão'));}
 const h=renderPage({view:'atendimento-online',audience:'aluno'});assert.ok(h.includes('WhatsApp'));assert.ok(!h.includes('wa.me'));assert.ok(h.includes('Em preparação'));
});
test('Aluno: busca em todas as seções reconhece acentos e limpar retorna à seção escolhida',()=>{
 const groups=[['painel-solicitacoes',['Trancamento total','Grade horária']],['formacao-conclusao',['Contagem de créditos']],['beneficios-servicos',['2ª via do BUSP']]].map(([id,texts])=>({dataset:{alunoGrupo:id},hidden:false,header:{hidden:false},items:texts.map(t=>({dataset:{searchable:t},hidden:false})),querySelectorAll(){return this.items;},querySelector(){return this.header;}}));
 const count={textContent:''},empty={hidden:true};const host={dataset:{secao:'beneficios-servicos',tituloInicial:'false'},querySelectorAll:()=>groups,querySelector:k=>k==='[data-aluno-contador]'?count:empty};
 assert.equal(filtrarServicosAluno(host,'CREDITOS'),1);assert.equal(groups[1].hidden,false);assert.equal(groups[2].hidden,true);assert.ok(count.textContent.includes('todas as seções'));
 assert.equal(filtrarServicosAluno(host,'inexistente'),0);assert.equal(empty.hidden,false);
 assert.equal(filtrarServicosAluno(host,''),1);assert.equal(groups[2].hidden,false);assert.equal(groups[0].hidden,true);assert.equal(groups[1].hidden,true);assert.equal(empty.hidden,true);assert.equal(groups[2].header.hidden,true);
});
