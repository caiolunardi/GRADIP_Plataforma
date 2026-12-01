import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderMeusPedidos} from '../../src/modules/meus-pedidos.js';
import {renderResumoAtendimento,rotaAtendimento} from '../../src/ui/acompanhamento.js';
import {renderPessoas} from '../../src/modules/pessoas.js';
import {resolveRoute} from '../../src/modules/routes.js';
import {renderNavigation} from '../../src/pages/render.js';

test('Meus pedidos: navegação própria, referências do banco e conteúdo escapado',()=>{
 assert.equal(resolveRoute('#/aluno/meus-pedidos','aluno').view,'meus-pedidos');assert.ok(renderNavigation({audience:'aluno',view:'meus-pedidos'}).includes('#/aluno/meus-pedidos'));
 const p={id:'referencia-existente',tipo:'Trancamento total',situacao:'Concluído',recebido_em:'2026-11-29T12:00:00.000Z',ensaio:1,eventos:[{rotulo:'<img src=x>',ocorrido_em:'2026-11-29T12:00:00.000Z'}]},html=renderMeusPedidos({pagina:0,filtro:'',context:{total:1,pedidos:[p],detalhe:p}});
 assert.ok(html.includes('referencia-existente'));assert.ok(html.includes('COMPROVANTE DE RECEBIMENTO'));assert.ok(!html.includes('Protocolo:'));assert.ok(!html.includes('<img'));assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('JUSTIFICATIVA'));
 assert.ok(renderMeusPedidos({carregando:false}).includes('data-pedidos-google'));assert.ok(!renderMeusPedidos({carregando:false}).includes('Concluído'));
});
test('Atendimento: resumo só quando autorizado, sem zeros fabricados e links com filtro canônico',()=>{
 const r={total:5,pendentes:3,concluidos:2,atualizado_em:'2026-11-29T12:00:00.000Z',ensaio:1};assert.ok(renderResumoAtendimento({atendimento:r}).includes('>3</strong>'));assert.ok(renderResumoAtendimento({atendimentoErro:'<script>erro</script>'}).includes('&lt;script&gt;'));assert.ok(!renderResumoAtendimento({}).includes('>0</strong>'));
 const s={context:{portal_acl:1,confirmada:1,menus:{pessoas:1}}};assert.ok(!renderPessoas(s,'portal').includes('Resumo de atendimento'));s.context.menus['gerenciador-trancamento']=1;s.atendimento=r;assert.ok(renderPessoas(s,'portal').includes('Resumo de atendimento'));
 const link=rotaAtendimento('CONCLUIDO');assert.equal(resolveRoute(link,'servidor').canonical,link);assert.equal(resolveRoute(link+'&pessoa=outra','servidor').canonical,link);assert.equal(resolveRoute('#/servidor/gerenciador-trancamento?estado=FORJADO','servidor').canonical,'#/servidor/gerenciador-trancamento');
});

test('Meus pedidos (TRT-R10): pedido indeferido mostra o motivo escapado; filtro de indeferidos',()=>{
 const p={id:'00000000-0000-4000-8000-000000000001',tipo:'Trancamento total',protocolo:null,situacao:'Indeferido',estado:'INDEFERIDO',motivo_indeferimento:'Falta <b>assinatura</b>.',recebido_em:'2026-11-30T12:00:00.000Z',alterado_em:'2026-11-30T13:00:00.000Z',ensaio:0};
 const html=renderMeusPedidos({filtro:'',pagina:0,context:{total:1,pedidos:[p],detalhe:{...p,eventos:[{rotulo:'Pedido indeferido',ocorrido_em:'2026-11-30T13:00:00.000Z'}]}}});
 assert.ok(html.includes('Motivo do indeferimento'));assert.ok(html.includes('Falta &lt;b&gt;assinatura&lt;/b&gt;.'));assert.ok(html.includes('Pedido indeferido'));assert.ok(html.includes('value="INDEFERIDO"'));
 assert.ok(!renderMeusPedidos({filtro:'',pagina:0,context:{total:1,pedidos:[{...p,estado:'PENDENTE',situacao:'Pendente'}],detalhe:null}}).includes('Motivo do indeferimento'));
});
