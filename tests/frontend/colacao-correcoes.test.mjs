import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderColacao,novoRascunhoCol} from '../../src/modules/colacao.js';
import {renderMeusPedidos} from '../../src/modules/meus-pedidos.js';
import {avisoCorrecaoRetida} from '../../shared/colacao.mjs';
test('Colação: remetente de pedido confirmado a outra pessoa vê protocolo sem formulário, dados ou retomada de anexo',()=>{
 const html=renderColacao({context:{pedido_somente_acompanhamento:{protocolo:'PCG-FICTICIO',situacao:'Em análise'}},draft:{rg_numero:'RG QUE NÃO DEVE APARECER'}});assert.match(html,/PCG-FICTICIO/);assert.match(html,/contas vinculadas à pessoa confirmada/);assert.ok(!html.includes('RG QUE NÃO DEVE APARECER'));assert.ok(!html.includes('<form'));
});
test('Colação: retenção aparece no formulário e no acompanhamento sem apresentar a versão como aplicada',()=>{
 const d=novoRascunhoCol(),p={id:'ficticio',protocolo:'PCG-FICTICIO',periodo:'20271',versao_conteudo:2,situacao:'Em análise',ensaio:0,anexos:[],encaminhamento:'CORRECAO_RETIDA',motivo_encaminhamento:'DIVERGENCIA_APONTADA'};
 const html=renderColacao({context:{pedido:p,pedido_somente_acompanhamento:{protocolo:'PCG-DE-OUTRA-PESSOA',situacao:'Em análise'},periodo:'20271',aberto:true,pode_enviar:true,reutilizaveis:[]},draft:d,reutilizados:[],preparados:[]});assert.ok(html.includes(avisoCorrecaoRetida('DIVERGENCIA_APONTADA')));assert.ok(html.includes('id="colacao-form"'));assert.ok(!html.includes('PCG-DE-OUTRA-PESSOA'));
 const meus=renderMeusPedidos({context:{pedidos:[],total:1,detalhe:{servico:'COL',tipo:'Colação de grau',protocolo:'PCG-FICTICIO',encaminhamento_colacao:'CORRECAO_RETIDA',motivo_encaminhamento_colacao:'CONFERENCIA_INICIADA',eventos:[]}},pagina:0});assert.ok(meus.includes(avisoCorrecaoRetida('CONFERENCIA_INICIADA')));
});
