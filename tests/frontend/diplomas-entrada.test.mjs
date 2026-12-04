import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tarefasAtendimento,totalPorModulo} from '../../src/ui/notificacoes.js';
import {resolveRoute} from '../../src/modules/routes.js';
import {renderListaDiplomas,renderPedidosCol} from '../../src/ui/diplomas.js';
const id='00000000-0000-4000-8000-000000000123';
const pedido={id,protocolo:'PCG-FICTICIO',periodo:'20262',situacao:'Aguardando identificação',estado:'AGUARDANDO_IDENTIFICACAO',identificacao:'PENDENTE',versao_conteudo:1,dados:{nome_informado:'Pessoa <Fictícia>',numero_usp_informado:'123'},anexos:[],versoes:[]};
const s=()=>({filtros:{periodo:'20262',etapa:'',busca:'',pagina:0},lista:{processos:[],periodos:['20262'],total:0,editar:1},entradaCol:{pedidos:[pedido],total:1},selecionados:[],paginaCol:0});

test('Diplomas: notificação de identificação abre pedidos no gerenciador e conta no seu menu',()=>{
 const tarefas=tarefasAtendimento({servico:'COL',pendentes:0,identificacoes:1,bloqueados:0,falhas:0});
 assert.deepEqual(totalPorModulo(tarefas),{diplomas:1});assert.equal(tarefas[0].rota,'#/servidor/diplomas?aba=pedidos&estado=AGUARDANDO_IDENTIFICACAO');assert.equal(resolveRoute(tarefas[0].rota,'servidor').canonical,tarefas[0].rota);
});
test('Diplomas: link direto conserva somente os parâmetros válidos para pedidos',()=>{
 const rota='#/servidor/diplomas?aba=pedidos&estado=BLOQUEADO&pedido='+id;
 assert.equal(resolveRoute(rota+'&ignorado=1','servidor').canonical,rota);assert.equal(resolveRoute('#/servidor/diplomas?aba=fora&estado=FORA&pedido=invalido','servidor').canonical,'#/servidor/diplomas');assert.equal(resolveRoute(rota,'aluno').invalid,true);
});
test('Diplomas: entrada sem processo aparece junto dos filtros do gerenciador, com protocolo e nome escapado',()=>{
 const h=renderListaDiplomas(s());assert.match(h,/Pedidos aguardando encaminhamento/);assert.match(h,/PCG-FICTICIO/);assert.match(h,/Pessoa &lt;Fictícia&gt;/);assert.match(h,/data-b7="pedido-col"/);assert.match(h,/Aguardando identificação/);
});
test('Diplomas: detalhe permite conferir identificação no próprio gerenciador conforme autorização',()=>{
 const estado={...s(),pedidosCol:{pedidos:[pedido],total:1},pedidoCol:{...pedido,pode_identificar:1}};
 let h=renderPedidosCol(estado);assert.match(h,/Conferir identificação/);assert.doesNotMatch(h,/Reprocessar encaminhamento/);
 h=renderPedidosCol({...estado,pedidoCol:{...pedido,pode_identificar:0}});assert.doesNotMatch(h,/data-b7="identificar-col"/);assert.match(h,/permissão de edição de Pessoas/);
});
