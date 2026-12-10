import {test} from 'node:test';
import assert from 'node:assert/strict';
import {destinoDoPortal,funcionalidadesDe,regrasDasFuncionalidades} from '../../shared/portal-acessos.mjs';
import {renderBusp} from '../../src/modules/busp.js';

test('Entrada (10/12/2026): um subsistema abre direto; vários, a Central de notificações; só a grade, a página da Grade horária',()=>{
 const so={portal_acl:true,confirmada:true,menus:{'painel-financeiro':2}};
 assert.equal(destinoDoPortal(so),'painel-financeiro');
 assert.deepEqual(funcionalidadesDe(so).map(f=>f.id),['painel-financeiro']);
 const duas={portal_acl:true,confirmada:true,menus:{'painel-financeiro':2,'gerenciador-busp':1}};
 assert.equal(destinoDoPortal(duas),'central-notificacoes');
 assert.equal(destinoDoPortal({...so,mestre:true}),'central-notificacoes');
 assert.equal(destinoDoPortal({portal_acl:true,confirmada:true,menus:{}}),'central-notificacoes');
 assert.equal(destinoDoPortal({portal_acl:true,confirmada:false,menus:{'painel-financeiro':2}}),'painel-servidores');
 assert.equal(destinoDoPortal({portal_acl:true,confirmada:true,menus:{'fluxo-grade':2,'fluxo-grade-docente':1}}),'grade-horaria');
 assert.equal(destinoDoPortal({portal_acl:true,confirmada:true,menus:{'fluxo-grade':2,financeiro:2}}),'fluxo-grade','menu em preparação não conta');
 const regras=regrasDasFuncionalidades(['painel-financeiro']);
 assert.deepEqual(regras,{'painel-financeiro':2},'sem chave de seção');
});

test('Telas da 2ª via mostram aluno, gerenciador e painel sem dados reais',()=>{
 const aluno=renderBusp({modo:'aluno',context:{aberto:1,nome:'Pessoa Fictícia Um',numero_usp:'1000001',email:'um@exemplo.invalid',taxa:'R$ 18,38',pedidos:[]},caso:'DEFEITO'});
 assert.match(aluno,/Cartão com defeito/);assert.match(aluno,/não gera pedido/);assert.ok(!aluno.includes('id="busp-form"'));
 const perda=renderBusp({modo:'aluno',context:{aberto:1,nome:'Pessoa Fictícia Um',numero_usp:'1000001',email:'um@exemplo.invalid',taxa:'R$ 18,38',pedidos:[]},caso:'PERDA_EXTRAVIO'});
 assert.match(perda,/R\$ 18,38/);assert.match(perda,/Serviço Técnico de Apoio Financeiro/);assert.ok(!perda.includes('5 minutos'));assert.ok(!perda.includes('1 minuto'));
 const comPedido=renderBusp({modo:'aluno',context:{aberto:1,nome:'Pessoa Fictícia Um',numero_usp:'1000001',email:'um@exemplo.invalid',pedidos:[{id:'abcdef12-0000-4000-8000-000000000001',situacao:'Aguardando o Serviço Técnico de Apoio Financeiro',estado:'AGUARDANDO_FINANCEIRO',caso:'PERDA_EXTRAVIO',versao:1}]},caso:null});
 assert.match(comPedido,/Declaro que não realizei o pagamento \(Pix\)/);assert.match(comPedido,/não faz devolução/);
 const fin=renderBusp({modo:'financeiro',aba:'pendentes',context:{pedidos:[]}});
 assert.match(fin,/Painel BUSP/);
});
