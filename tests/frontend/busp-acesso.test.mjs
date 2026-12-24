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

test('Gerenciador BUSP compacto (16/12/2026): cartões, filtro com rótulo ao lado, janela com uma decisão e um Salvar',()=>{
 const pedido={id:'abcdef12-0000-4000-8000-000000000002',protocolo:'abcdef12',nome:'Pessoa Fictícia Dois',numero_usp:'1000002',email:'dois@exemplo.invalid',caso:'ROUBO_FURTO',estado:'PENDENTE_ANALISE',recebido_em:'2026-12-16T12:00:00.000Z',versao:1};
 const fila=renderBusp({modo:'graduacao',lista:'PENDENTE_ANALISE',context:{pedidos:[pedido]}});
 assert.match(fila,/class="ger-cartao" data-trt="abrir"/);
 assert.match(fila,/<span>Lista<\/span><select id="busp-lista"/);
 assert.match(fila,/dois@exemplo\.invalid/);
 assert.doesNotMatch(fila,/data-busp="lista"/);
 const ficha=renderBusp({modo:'graduacao',lista:'PENDENTE_ANALISE',context:{pedidos:[pedido]},ficha:{...pedido,situacao:'Pendente de Análise',anexos:[]},decisao:null});
 assert.match(ficha,/role="dialog"/);
 assert.match(ficha,/value="EMITIR"/);
 assert.match(ficha,/value="CANCELAR"/);
 assert.match(ficha,/data-busp="salvar" disabled/);
 assert.match(ficha,/Avisar o aluno por e-mail/);
 const cancelar=renderBusp({modo:'graduacao',lista:'PENDENTE_ANALISE',context:{pedidos:[pedido]},ficha:{...pedido,anexos:[]},decisao:'CANCELAR',motivo:'<b>x</b>'});
 assert.match(cancelar,/id="busp-motivo"/);
 assert.match(cancelar,/&lt;b&gt;x&lt;\/b&gt;/);
 // 24/12/2026: o pedido não atendido também avisa o aluno, com o motivo; a equipe pode desmarcar.
 assert.match(cancelar,/name="avisar_aluno" checked/);assert.match(cancelar,/recebe um e-mail com o motivo escrito acima/);
 const semAviso=renderBusp({modo:'graduacao',lista:'AGUARDANDO_FINANCEIRO',context:{pedidos:[]},ficha:{...pedido,caso:'PERDA_EXTRAVIO',estado:'AGUARDANDO_FINANCEIRO',anexos:[]},decisao:'CANCELAR',avisarAluno:false});
 assert.match(semAviso,/o aluno não recebe e-mail do cancelamento/);assert.doesNotMatch(semAviso,/name="avisar_aluno" checked/);
 // Perda ou extravio aguardando o financeiro: só o cancelamento.
 const perda=renderBusp({modo:'graduacao',lista:'AGUARDANDO_FINANCEIRO',context:{pedidos:[]},ficha:{...pedido,caso:'PERDA_EXTRAVIO',estado:'AGUARDANDO_FINANCEIRO',anexos:[]}});
 assert.doesNotMatch(perda,/value="EMITIR"/);
 const emitido=renderBusp({modo:'graduacao',lista:'AVISADOS',context:{pedidos:[]},ficha:{...pedido,estado:'EMITIDO',aviso_retirada_em:'2026-12-16T13:00:00.000Z',anexos:[]}});
 assert.match(emitido,/Reenviar aviso/);
 assert.match(emitido,/data-busp="avisar" disabled/);
 const fin=renderBusp({modo:'financeiro',aba:'pendentes',context:{pedidos:[pedido]},ficha:{...pedido,caso:'PERDA_EXTRAVIO',estado:'AGUARDANDO_FINANCEIRO',cpf:'529.982.247-25'}});
 assert.match(fin,/<form id="busp-financeiro">/);
 assert.match(fin,/type="submit" form="busp-financeiro"/);
 assert.match(fin,/<span>Situação<\/span><select id="busp-aba"/);
});
