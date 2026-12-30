// Entrada única do aluno (24/12/2026): menu, endereços antigos, página Pedidos,
// período dos formulários e Atendimento online.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {VIEW_PEDIDOS,tiposDePedido,viewAtualDoAluno,itemAtivoAluno} from '../../src/modules/aluno-pedidos.js';
import {byId,perfilDoModulo,rotaModulo} from '../../src/modules/catalog.js';
import {resolveRoute} from '../../src/modules/routes.js';
import {renderPage,renderNavigation,renderModal} from '../../src/pages/render.js';
import {renderAtendimento,noHorario,linkWhatsApp,ATENDIMENTO} from '../../src/modules/atendimento.js';
import {qrWhatsApp} from '../../src/modules/atendimento-qr.js';
import {periodoAluno,periodoIntercambio} from '../../shared/formularios-periodos.mjs';

const enderecos=html=>[...html.matchAll(/href="(#\/aluno\/[^"]+)"/g)].map(x=>x[1]);

test('Aluno: menu com Pedidos, Informações acadêmicas e Atendimento online, também no celular',()=>{
 const s={audience:'aluno',view:'trancamento-total'},nav=renderNavigation(s);
 assert.deepEqual(enderecos(nav),['#/aluno/pedidos','#/aluno/grade-aluno','#/aluno/contagem-creditos','#/aluno/atendimento-online']);
 assert.match(nav,/Informações acadêmicas/i);
 assert.match(nav,/aria-current="page"[^>]*>[\s\S]*?Pedidos/,'formulário aberto mantém Pedidos aceso');
 assert.deepEqual(enderecos(renderModal({kind:'navigation',navigationState:s})),enderecos(nav));
 assert.equal(itemAtivoAluno('colacao-form'),VIEW_PEDIDOS);assert.equal(itemAtivoAluno('grade-aluno'),'grade-aluno');
});

test('Aluno: endereços antigos levam a Pedidos e os dos formulários não mudam',()=>{
 for(const id of ['painel-solicitacoes','meus-pedidos','formacao-conclusao','beneficios-servicos','intercambistas']){assert.equal(viewAtualDoAluno(id),'pedidos');const r=resolveRoute('#/aluno/'+id,'aluno');assert.equal(r.view,'pedidos',id);assert.equal(r.canonical,'#/aluno/pedidos',id);}
 for(const id of ['trancamento-total','trancamento-parcial','abertura-form','colacao-form','exclusao-form','busp-form','intercambio-form','contagem-creditos','grade-aluno','atendimento-online']){assert.equal(perfilDoModulo(id),'aluno');assert.equal(resolveRoute(rotaModulo(id),'aluno').view,id);}
 assert.equal(resolveRoute('#/aluno/pedidos','aluno').view,'pedidos');
});

test('Pedidos: todo formulário do aluno está na lista, e "Outros" ainda não aparece',()=>{
 const html=renderPage({view:'pedidos',audience:'aluno'});
 for(const t of tiposDePedido){assert.ok(byId[t.id],t.id);assert.ok(html.includes(`data-id="${t.id}"`),t.id);}
 assert.equal((html.match(/data-aluno-servico /g)??[]).length,tiposDePedido.length);
 assert.ok(!/>\s*outros/i.test(html));assert.match(html,/Não achou o que precisa\?[\s\S]*#\/aluno\/atendimento-online/);
 // Todo cartão precisa ser atualizado pelo catálogo de períodos; o dos intercambistas é composto.
 const catalogo=readFileSync(new URL('../../src/modules/catalogo-formularios.js',import.meta.url),'utf8');
 const nativos=JSON.parse(catalogo.match(/const NATIVOS=(\[[^\]]*\]);/)[1].replaceAll("'",'"'));
 assert.deepEqual([...nativos,'intercambio-form'].sort(),tiposDePedido.map(t=>t.id).sort());assert.ok(catalogo.includes("cartao('intercambio-form')"));
});

test('Pedidos: formulários abertos por eles voltam para Pedidos',()=>{
 for(const t of tiposDePedido){const html=renderPage({view:t.id,audience:'aluno'});assert.match(html,/class="aluno-back" href="#\/aluno\/pedidos"/,t.id);}
 const mix=renderPage({view:'intercambio-form',audience:'aluno'});assert.ok(mix.includes('Course Add'));assert.ok(mix.includes('janelas de inclusão'));
});

test('Período do formulário: datas completas na hora de Brasília, e a hora só quando ela importa',()=>{
 const f={estado:'PROGRAMADO',proxima_abertura:'2027-04-05T03:00:00.000Z',proximo_encerramento:'2027-04-10T02:59:59.999Z',encerra_em:null};
 assert.equal(periodoAluno(f),'Disponível de 05/04/2027 a 09/04/2027');
 assert.equal(periodoAluno({...f,proxima_abertura:'2027-04-05T12:00:00.000Z',proximo_encerramento:'2027-04-09T20:30:59.999Z'}),'Disponível de 05/04/2027, às 9h a 09/04/2027, às 17h30');
 assert.equal(periodoAluno({...f,proximo_encerramento:null}),'Disponível a partir de 05/04/2027');
 assert.equal(periodoAluno({estado:'ABERTO',encerra_em:null}),'Recebe pedidos o ano todo');
 assert.equal(periodoAluno({estado:'ABERTO',encerra_em:'2027-04-10T02:59:59.999Z'}),'Recebe até 09/04/2027');
 for(const estado of ['SEM_PERIODO','SEM_CONFIGURACAO','DESATIVADO'])assert.equal(periodoAluno({estado}),'Período ainda não divulgado');
 assert.match(periodoAluno({estado:'ENCERRADO'}),/^Período encerrado/);
 assert.deepEqual(periodoIntercambio(f),['disponível de 05/04/2027 a 09/04/2027','available 5 Apr 2027 to 9 Apr 2027']);
 assert.deepEqual(periodoIntercambio({estado:'SEM_PERIODO'}),['período ainda não divulgado','dates not announced yet']);
});

test('Atendimento online: WhatsApp das 9h às 17h, balcão das 14h às 18h e o mesmo link no botão e no QR code',()=>{
 const html=renderAtendimento(new Date('2027-03-01T15:00:00.000Z'));
 assert.match(html,/id="atendimento-whatsapp"[\s\S]*?das 9h às 17h/);assert.match(html,/id="atendimento-balcao"[\s\S]*?das 14h às 18h/);
 assert.ok(html.includes(`href="${linkWhatsApp()}"`));
 assert.match(html,/cancelamento de matrícula/);assert.match(html,/encerramento de habilitação/);assert.ok(html.includes('mailto:'+ATENDIMENTO.email));
 assert.ok(html.includes('Agora é horário de atendimento.'));assert.ok(renderAtendimento(new Date('2027-03-01T21:00:00.000Z')).includes('fora do horário'));
 // Desenho lido com o jsQR em 24/12/2026: devolve exatamente este endereço. Mudou um, gere e leia o outro.
 assert.equal(createHash('sha256').update(qrWhatsApp.match(/stroke="#000000" d="([^"]+)"/)[1]).digest('hex'),'2ffcfae510c46915e16ed1907b5fb3f8ee0de078d9e56b83b36c845abd4c9342');
 assert.equal(linkWhatsApp(),'https://wa.me/551130914177?text=Ol%C3%A1!%20Sou%20aluno(a)%20de%20gradua%C3%A7%C3%A3o%20do%20IPUSP.%0ANome%20completo%3A%0AN%C2%BA%20USP%3A%0AAssunto%3A');
 // Segunda, 01/03/2027, e domingo, 07/03/2027, na hora de São Paulo.
 for(const [instante,dentro] of [['2027-03-01T11:59:00Z',false],['2027-03-01T12:00:00Z',true],['2027-03-01T19:59:00Z',true],['2027-03-01T20:00:00Z',false],['2027-03-07T15:00:00Z',false]])assert.equal(noHorario(new Date(instante)),dentro,instante);
});

test('Aluno: serviços sem conexão são prévias sem formulário, envio, cálculo ou link operacional externo',()=>{
 for(const id of ['busp-form','contagem-creditos']){const html=renderPage({view:id,audience:'aluno'});assert.ok(html.includes('Serviço em preparação'));assert.ok(!/<form|data-trt-host|data-action="demo-submit"|https:\/\//.test(html));}
});
