import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tarefasAtendimento,totalPorModulo} from '../../src/ui/notificacoes.js';
import {resolveRoute} from '../../src/modules/routes.js';
import {renderDiplomas} from '../../src/ui/diplomas.js';
import {seloPsi} from '../../src/ui/selo-psi.js';
import {renderCartoesPedidos} from '../../src/ui/gerenciador-compacto.js';
const id='00000000-0000-4000-8000-000000000123';
const pedido={id,protocolo:'PCG-FICTICIO',periodo:'20262',situacao:'Aguardando identificação',estado:'AGUARDANDO_IDENTIFICACAO',identificacao:'PENDENTE',versao_conteudo:1,dados:{nome_informado:'Pessoa <Fictícia>',numero_usp_informado:'123'},anexos:[],versoes:[]};
const s=()=>({filtros:{periodo:'20262',etapa:'DADOS_PESSOAIS',busca:'',pagina:0},lista:{processos:[],periodos:['20262'],colacoes:[{periodo:'20262',referencia:1,andamento:3,expedidos:0,pedidos:1,data_colacao:null}],etapas:{},antecipadas:0,total:0,editar:1},entradaCol:{pedidos:[pedido],total:1},selecionados:[],paginaCol:0});

test('Diplomas: notificação de identificação abre pedidos no gerenciador e conta no seu menu',()=>{
 const tarefas=tarefasAtendimento({servico:'COL',pendentes:0,identificacoes:1,bloqueados:0,falhas:0});
 assert.deepEqual(totalPorModulo(tarefas),{diplomas:1});assert.equal(tarefas[0].rota,'#/servidor/diplomas?aba=pedidos&estado=AGUARDANDO_IDENTIFICACAO');assert.equal(resolveRoute(tarefas[0].rota,'servidor').canonical,tarefas[0].rota);
});
test('Diplomas: link direto conserva somente os parâmetros válidos para pedidos',()=>{
 const rota='#/servidor/diplomas?aba=pedidos&estado=BLOQUEADO&pedido='+id;
 assert.equal(resolveRoute(rota+'&ignorado=1','servidor').canonical,rota);assert.equal(resolveRoute('#/servidor/diplomas?aba=fora&estado=FORA&pedido=invalido','servidor').canonical,'#/servidor/diplomas');assert.equal(resolveRoute(rota,'aluno').invalid,true);
});
test('Diplomas: link da colação volta direto para ela e não se mistura com os pedidos',()=>{
 assert.equal(resolveRoute('#/servidor/diplomas?colacao=20262','servidor').canonical,'#/servidor/diplomas?colacao=20262');assert.equal(resolveRoute('#/servidor/diplomas?colacao=20263','servidor').canonical,'#/servidor/diplomas');
 assert.equal(resolveRoute('#/servidor/diplomas?aba=pedidos&colacao=20262','servidor').canonical,'#/servidor/diplomas?aba=pedidos');
});
test('Diplomas: a entrada é a escolha da colação, com o semestre por extenso',()=>{
 const h=renderDiplomas({...s(),filtros:{...s().filtros,periodo:'',etapa:''}});assert.match(h,/Selecione a colação de grau/);assert.match(h,/2026 — 2º semestre/);assert.match(h,/1 pedido novo · 3 alunos em andamento/);assert.match(h,/Adicionar nova colação/);assert.doesNotMatch(h,/dip-abas/);
});
test('Diplomas: pedido sem processo aparece na etapa 1 da colação e soma na contagem, com nome escapado',()=>{
 const h=renderDiplomas(s());assert.match(h,/Chegaram pelo formulário/);assert.match(h,/PCG-FICTICIO/);assert.match(h,/Pessoa &lt;Fictícia&gt;/);assert.match(h,/data-b7="pedido-col"/);assert.match(h,/Conferir identificação/);assert.match(h,/data-dip-total[^>]*>1</);
 const outra=s();outra.filtros.etapa='DIPLOMA';assert.doesNotMatch(renderDiplomas(outra),/PCG-FICTICIO/);
});
test('Diplomas: o card mostra habilitações, situação e o selo de quem pode colar grau no Psicólogo',()=>{
 const hab=(codigo,cumpre)=>({codigo,nome:codigo,situacao:'CONCLUIDA',cumpre_requisitos:cumpre});
 const linha=(etapa,habilitacoes)=>{const e=s();e.filtros.etapa=etapa;e.lista.processos=[{id,nome:'Pessoa Fictícia',numero_usp:'123',periodo:'20262',etapa,habilitacoes}];e.lista.total=1;return renderDiplomas(e);};
 let h=linha('HISTORICO_ESCOLAR',[hab('0100','APTO'),hab('0000','APTO')]);assert.match(h,/Formação de Psicólogo\(a\) \+ Bacharelado/);assert.match(h,/>Apto</);assert.match(h,/selo-psi/);assert.doesNotMatch(h,/data-selecao=/);
 h=linha('HISTORICO_ESCOLAR',[hab('0100','APTO'),hab('0000','NAO_APTO')]);assert.match(h,/Não apto/);assert.doesNotMatch(h,/selo-psi/);
 h=linha('COLACAO_ENCERRAMENTO',[hab('0200','APTO')]);assert.match(h,/data-selecao=/);assert.doesNotMatch(h,/selo-psi/);
});
test('Selo do psi: só para os valores do servidor, com texto para leitor de tela, e nos cards dos outros gerenciadores',()=>{
 assert.equal(seloPsi(null),'');assert.equal(seloPsi('constructor'),'');assert.match(seloPsi('ENCERRADO'),/visually-hidden">Já encerrou a Formação de Psicólogo/);
 const h=renderCartoesPedidos([{id,nome:'A',linha:'x',selo:'',psi:'APTO'},{id,nome:'B',linha:'y',selo:''}],{aria:'Fila'});assert.equal(h.match(/class="selo-psi"/g).length,1);
});
test('Diplomas: o pedido abre na janela com a identificação pronta, conforme a autorização, sem códigos do banco',()=>{
 const naFila={id,protocolo:pedido.protocolo,nome_informado:'Pessoa',numero_usp_informado:'123',email_envio:'ficticio@usp.br',anexos:[]};
 const estado={...s(),buscas:{},fila:{pendentes:[naFila],total:1},pedidoCol:{...pedido,pode_identificar:1,anexos:[{id,campo:'RG',nome_arquivo:'rg.pdf',estado:'NO_DRIVE'}]}};
 let h=renderDiplomas(estado);assert.match(h,/role="dialog"/);assert.match(h,/data-identificacao="decidir"/);assert.match(h,/Recebido/);assert.doesNotMatch(h,/NO_DRIVE|AGUARDANDO_IDENTIFICACAO<|Tentar encaminhar/);
 h=renderDiplomas({...estado,pedidoCol:{...pedido,pode_identificar:0}});assert.doesNotMatch(h,/data-identificacao=/);assert.match(h,/permissão de edição de Pessoas/);
});
