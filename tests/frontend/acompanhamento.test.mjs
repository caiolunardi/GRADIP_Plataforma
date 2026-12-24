import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderMeusPedidos} from '../../src/modules/meus-pedidos.js';
import {renderResumoAtendimento,rotaAtendimento} from '../../src/ui/acompanhamento.js';
import {renderPessoas} from '../../src/modules/pessoas.js';
import {resolveRoute} from '../../src/modules/routes.js';
import {renderNavigation} from '../../src/pages/render.js';

test('Meus pedidos: navegação própria, referências do banco e conteúdo escapado',()=>{
 assert.equal(resolveRoute('#/aluno/meus-pedidos','aluno').view,'pedidos');assert.ok(renderNavigation({audience:'aluno',view:'pedidos'}).includes('#/aluno/pedidos'));
 const p={id:'referencia-existente',tipo:'Trancamento total',situacao:'Concluído',recebido_em:'2026-11-29T12:00:00.000Z',ensaio:1,eventos:[{rotulo:'<img src=x>',ocorrido_em:'2026-11-29T12:00:00.000Z'}]},html=renderMeusPedidos({pagina:0,aba:'ABERTA',context:{total:1,pedidos:[p],detalhe:p}});
 assert.ok(html.includes('referencia-existente'));assert.ok(html.includes('COMPROVANTE DE RECEBIMENTO'));assert.ok(!html.includes('Protocolo:'));assert.ok(!html.includes('<img'));assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('JUSTIFICATIVA'));
 assert.ok(renderMeusPedidos({carregando:false}).includes('data-pedidos-google'));assert.ok(!renderMeusPedidos({carregando:false}).includes('Concluído'));assert.ok(!renderMeusPedidos({carregando:false}).includes('role="alert"'),'quem não entrou não vê erro');
});
test('Atendimento: resumo só quando autorizado, sem zeros fabricados e links com filtro canônico',()=>{
 const r={total:5,pendentes:3,concluidos:2,atualizado_em:'2026-11-29T12:00:00.000Z',ensaio:1};assert.ok(renderResumoAtendimento({atendimento:r}).includes('>3</strong>'));assert.ok(renderResumoAtendimento({atendimentoErro:'<script>erro</script>'}).includes('&lt;script&gt;'));assert.ok(!renderResumoAtendimento({}).includes('>0</strong>'));
 const s={context:{portal_acl:1,confirmada:1,menus:{pessoas:1}}};assert.ok(!renderPessoas(s,'portal').includes('Resumo de atendimento'));s.context.menus['gerenciador-trancamento']=1;s.atendimento=r;assert.ok(renderPessoas(s,'portal').includes('Resumo de atendimento'));
 const link=rotaAtendimento('CONCLUIDO');assert.equal(resolveRoute(link,'servidor').canonical,link);assert.equal(resolveRoute(link+'&pessoa=outra','servidor').canonical,link);assert.equal(resolveRoute('#/servidor/gerenciador-trancamento?estado=FORJADO','servidor').canonical,'#/servidor/gerenciador-trancamento');
});

test('Meus pedidos: em andamento e concluídos, com o total de cada lista e o pedido aberto no lugar delas',()=>{
 const p={id:'p1',tipo:'Trancamento parcial de matrícula',protocolo:'TRP-FICTICIO',situacao:'Pendente',estado:'PENDENTE',recebido_em:'2027-03-01T12:34:56.000Z',ensaio:0};
 const c={total:1,resumo:{total:3,abertos:1,encerrados:2},pedidos:[p],detalhe:null,aba:'ABERTA'},html=renderMeusPedidos({pagina:0,aba:'ABERTA',context:c,novidades:1});
 assert.match(html,/data-aba="ABERTA" aria-pressed="true"[^>]*>Em andamento <span[^>]*>1</);assert.match(html,/data-aba="ENCERRADA" aria-pressed="false"[^>]*>Concluídos <span[^>]*>2</);assert.ok(html.includes('novidade'));
 assert.ok(html.includes('Recebido em 01/03/2027, 09:34 · Protocolo TRP-FICTICIO'));assert.ok(!html.includes('data-pedidos-detail'));
 const aberto=renderMeusPedidos({pagina:0,aba:'ABERTA',context:{...c,detalhe:{...p,eventos:[]}}});assert.ok(aberto.includes('Voltar aos pedidos'));assert.ok(!aberto.includes('data-aba='));
 assert.ok(renderMeusPedidos({pagina:0,aba:'ENCERRADA',context:{...c,aba:'ENCERRADA',pedidos:[]}}).includes('Nenhum pedido concluído.'));
 assert.ok(renderMeusPedidos({pagina:0,aba:'ABERTA',context:{total:0,resumo:{total:0},pedidos:[]}}).includes('Você ainda não tem pedidos.'));
});

test('Meus pedidos (TRT-R10): pedido indeferido mostra o motivo escapado, só depois de aberto',()=>{
 const p={id:'00000000-0000-4000-8000-000000000001',tipo:'Trancamento total',protocolo:null,situacao:'Indeferido',estado:'INDEFERIDO',motivo_indeferimento:'Falta <b>assinatura</b>.',recebido_em:'2026-11-30T12:00:00.000Z',alterado_em:'2026-11-30T13:00:00.000Z',ensaio:0};
 const html=renderMeusPedidos({pagina:0,context:{total:1,pedidos:[p],detalhe:{...p,eventos:[{rotulo:'Pedido indeferido',ocorrido_em:'2026-11-30T13:00:00.000Z'}]}}});
 assert.ok(html.includes('Motivo do indeferimento'));assert.ok(html.includes('Falta &lt;b&gt;assinatura&lt;/b&gt;.'));assert.ok(html.includes('Pedido indeferido'));
 assert.ok(!renderMeusPedidos({pagina:0,context:{total:1,pedidos:[{...p,estado:'PENDENTE',situacao:'Pendente'}],detalhe:null}}).includes('Motivo do indeferimento'));
});
