import {test} from 'node:test';
import assert from 'node:assert/strict';
import {destinoDoPortal,funcionalidadesDe,regrasDasFuncionalidades} from '../../shared/portal-acessos.mjs';
import {renderBusp,renderAreaContabilidade} from '../../src/modules/busp.js';

test('Contabilidade: uma funcionalidade abre o painel; duas da área abrem a área; o administrador fica no painel geral',()=>{
 const so={portal_acl:true,confirmada:true,menus:{'painel-financeiro':2,'secao:contabilidade':2}};
 assert.equal(destinoDoPortal(so),'painel-financeiro');
 assert.deepEqual(funcionalidadesDe(so).map(f=>f.id),['painel-financeiro']);
 const duas={portal_acl:true,confirmada:true,menus:{'painel-financeiro':2,'gerenciador-busp':1}};
 assert.equal(destinoDoPortal(duas),'painel-servidores');
 assert.equal(destinoDoPortal({...so,mestre:true}),'painel-servidores');
 assert.equal(destinoDoPortal({portal_acl:true,confirmada:true,menus:{}}),'painel-servidores');
 const regras=regrasDasFuncionalidades(['painel-financeiro']);
 assert.equal(regras['painel-financeiro'],2);
 assert.equal(regras['secao:contabilidade'],2);
});

test('Telas da 2ª via mostram aluno, gerenciador, painel e a área sem dados reais',()=>{
 const aluno=renderBusp({modo:'aluno',context:{aberto:1,nome:'Pessoa Fictícia Um',numero_usp:'1000001',email:'um@exemplo.invalid',taxa:'R$ 18,38',pedidos:[]},caso:'DEFEITO'});
 assert.match(aluno,/Cartão com defeito/);assert.match(aluno,/não gera pedido/);assert.ok(!aluno.includes('id="busp-form"'));
 const perda=renderBusp({modo:'aluno',context:{aberto:1,nome:'Pessoa Fictícia Um',numero_usp:'1000001',email:'um@exemplo.invalid',taxa:'R$ 18,38',pedidos:[]},caso:'PERDA_EXTRAVIO'});
 assert.match(perda,/R\$ 18,38/);assert.match(perda,/Serviço Técnico de Apoio Financeiro/);assert.ok(!perda.includes('5 minutos'));assert.ok(!perda.includes('1 minuto'));
 const comPedido=renderBusp({modo:'aluno',context:{aberto:1,nome:'Pessoa Fictícia Um',numero_usp:'1000001',email:'um@exemplo.invalid',pedidos:[{id:'abcdef12-0000-4000-8000-000000000001',situacao:'Aguardando o Serviço Técnico de Apoio Financeiro',estado:'AGUARDANDO_FINANCEIRO',caso:'PERDA_EXTRAVIO',versao:1}]},caso:null});
 assert.match(comPedido,/Declaro que não realizei o pagamento \(Pix\)/);assert.match(comPedido,/não faz devolução/);
 const fin=renderBusp({modo:'financeiro',aba:'pendentes',context:{pedidos:[]}});
 assert.match(fin,/Painel do BUSP \(Contabilidade\)/);
 const area=renderAreaContabilidade({menus:{'painel-financeiro':2}});
 assert.match(area,/Comprovante de pagamento da 2ª via de diploma/);
 assert.match(area,/ainda não disponível/);
});
