import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filtrarIndice,indiceAtende,normalizarBusca} from '../../src/modules/pessoas-indice.js';
import {filaUnica,rotaDoPedido,renderCentral} from '../../src/ui/central-notificacoes.js';
import {renderCentralConta,LIMITE_POPUP} from '../../src/ui/notificacoes.js';
import {renderIdentificacao,identificacaoHost} from '../../src/modules/identificacao.js';
import {pessoasHost} from '../../src/modules/pessoas.js';
import {resolveRoute} from '../../src/modules/routes.js';
import {pedidoDaRota,semPedidoNaRota} from '../../src/modules/gerenciador-rota.js';

const ID='00000000-0000-4000-8000-000000000001',ID2='00000000-0000-4000-8000-000000000002';

test('Pessoas: busca instantânea no índice segue os critérios do banco',()=>{
 const indice={completo:1,gerado_em:'2026-12-07T12:00:00.000Z',pessoas:[
  {id:'a',nome:'Ana Júlia Souza',nome_normalizado:'ana julia souza',numero_usp:'0012345',email_usp:'ana@usp.br',vinculos:['ALUNO'],ingresso:'2024/1'},
  {id:'b',nome:'Bruno Lima',nome_normalizado:'bruno lima',numero_usp:'777',email_usp:null,vinculos:['SERVIDOR','DOCENTE'],ingresso:null},
  ...Array.from({length:60},(_,i)=>({id:'x'+i,nome:'Xavier '+i,nome_normalizado:'xavier '+String(i).padStart(2,'0'),numero_usp:String(9000+i),vinculos:['ALUNO'],ingresso:'2025'}))]};
 assert.equal(normalizarBusca('  JÚLIA  '),'julia');
 assert.deepEqual(filtrarIndice(indice,{termo:'júlia'}).pessoas.map(p=>p.id),['a']);
 assert.deepEqual(filtrarIndice(indice,{termo:'0012345'}).pessoas.map(p=>p.id),['a'],'número USP igual');
 assert.equal(filtrarIndice(indice,{termo:'12345'}).total,0,'número USP não é busca parcial, como no banco');
 assert.deepEqual(filtrarIndice(indice,{termo:'ANA@usp.br'}).pessoas.map(p=>p.id),['a']);
 assert.deepEqual(filtrarIndice(indice,{tipo:'DOCENTE'}).pessoas.map(p=>p.id),['b']);
 assert.deepEqual(filtrarIndice(indice,{ingresso_ano:2024,ingresso_semestre:1}).pessoas.map(p=>p.id),['a']);
 assert.equal(filtrarIndice(indice,{ingresso_ano:2024,ingresso_semestre:2}).total,0);
 const p1=filtrarIndice(indice,{pagina:1});assert.equal(p1.total,62);assert.equal(p1.pessoas.length,12);assert.equal(filtrarIndice(indice,{pagina:9}).pagina,1,'página além do fim volta à última');
 assert.equal(indiceAtende(indice,{termo:'ana'}),true);assert.equal(indiceAtende(indice,{termo:'a@b'}),false,'e-mail vai ao banco');
 assert.equal(indiceAtende(indice,{conferencia:true}),false);assert.equal(indiceAtende({...indice,completo:0}),false);
});

test('Pessoas não traz a conferência de pedidos; cada gerenciador traz só a do seu serviço',()=>{
 assert.ok(!pessoasHost().includes('data-identificacao-host'));
 assert.ok(identificacaoHost('HAB').includes('data-tipo="HAB"'));assert.ok(identificacaoHost('<x>').includes('data-tipo=""'));
 const fila={total:2,pendentes:[{id:ID,tipo:'Abertura de habilitação',nome_informado:'Fulana',email_envio:'f@x.invalid'}]};
 assert.equal(renderIdentificacao({tipo:'HAB',semAcesso:true,fila}),'','sem permissão de Pessoas não aparece');
 assert.equal(renderIdentificacao({tipo:'HAB',fila:{total:0,pendentes:[]}}),'','sem pendentes não aparece');
 const recolhido=renderIdentificacao({tipo:'HAB',fila,pagina:0});assert.ok(recolhido.includes('2 pedidos aguardam'));assert.ok(!recolhido.includes('Fulana'));
 assert.ok(renderIdentificacao({tipo:'HAB',fila,pagina:0,aberto:true,buscas:{}}).includes('Fulana'));
});

test('Central: fila única do mais antigo, link para a ficha no gerenciador',()=>{
 const filas={HAB:{total:3,pedidos:[{id:ID,nome:'B',recebido_em:'2026-12-02T10:00:00Z',estado:'PENDENTE'}]},TRT:{total:1,pedidos:[{id:ID2,nome:'A <b>',recebido_em:'2026-12-01T10:00:00Z',estado:'PENDENTE'}]},XYZ:{total:1,pedidos:[{id:'z'}]}};
 assert.deepEqual(filaUnica(filas).map(p=>p.nome),['A <b>','B']);assert.deepEqual(filaUnica(filas,{servico:'HAB'}).map(p=>p.nome),['B']);
 assert.equal(rotaDoPedido('HAB',ID),'#/servidor/gerenciador-habilitacoes?estado=PENDENTE&pedido='+ID);assert.equal(rotaDoPedido('HAB','x'),null);
 const html=renderCentral({filas,servico:''},{ativo:true,tarefas:[]},Date.parse('2026-12-07T12:00:00Z'));
 assert.ok(html.includes('A &lt;b&gt;'));assert.ok(html.includes('Mais 2 pedidos de abertura de habilitação'));assert.ok(html.includes('pedido='+ID2));
});

test('Popup do perfil: três tarefas e o caminho para a central',()=>{
 const tarefas=Array.from({length:5},(_,i)=>({id:'t'+i,modulo:'m',nivel:'acao',quantidade:1,titulo:'Tarefa '+i,detalhe:'',acao:'Abrir',rota:'#/servidor/x'}));
 const html=renderCentralConta({ativo:true,publico:'EQUIPE',tarefas,resumo:{}});
 assert.equal(LIMITE_POPUP,3);assert.equal((html.match(/notif-item/g)??[]).length,3);assert.ok(html.includes('Ver todas (5) na Central de notificações'));assert.ok(html.includes('#/servidor/central-notificacoes'));
 assert.ok(renderCentralConta({ativo:true,publico:'EQUIPE',tarefas:tarefas.slice(0,2),resumo:{}}).includes('Abrir a Central de notificações'));
 const aluno=renderCentralConta({ativo:true,publico:'ALUNO',tarefas,resumo:{}});assert.equal((aluno.match(/notif-item/g)??[]).length,3);assert.ok(aluno.includes('Ver mais 2 em Meus pedidos'));
});

test('Rotas: o gerenciador recebe o pedido da central e o endereço o descarta depois',()=>{
 assert.equal(resolveRoute('#/servidor/gerenciador-habilitacoes?estado=PENDENTE&pedido='+ID).canonical,'#/servidor/gerenciador-habilitacoes?estado=PENDENTE&pedido='+ID);
 assert.equal(resolveRoute('#/servidor/gerenciador-habilitacoes?estado=PENDENTE&pedido=x').canonical,'#/servidor/gerenciador-habilitacoes?estado=PENDENTE');
 assert.equal(pedidoDaRota('#/servidor/gerenciador-exclusao?estado=PENDENTE&pedido='+ID),ID);assert.equal(pedidoDaRota('#/servidor/x?pedido=1'),null);
 assert.equal(semPedidoNaRota('#/servidor/gerenciador-exclusao?estado=PENDENTE&pedido='+ID),'#/servidor/gerenciador-exclusao?estado=PENDENTE');
 assert.equal(resolveRoute('#/servidor/central-notificacoes').view,'central-notificacoes');
});

// 2ª via do BUSP na central (07/12/2026): tarefas do resumo e fila da análise.
import {tarefasAtendimento as tarefasBusp} from '../../src/ui/notificacoes.js';
import {filaUnica as filaBusp,rotaDoPedido as rotaBusp} from '../../src/ui/central-notificacoes.js';
test('BUSP entra nas tarefas e na fila única',()=>{
 const t=tarefasBusp({servico:'BUSP',analise:2,emissao:0,financeiro:1,sem_aviso:1});
 assert.deepEqual(t.map(x=>x.id),['busp-analise','busp-sem-aviso']);
 assert.equal(t[0].titulo,'2 pedidos de 2ª via do BUSP aguardam análise');
 assert.ok(t.every(x=>x.modulo==='gerenciador-busp'&&x.rota==='#/servidor/gerenciador-busp'));
 const id='8067011b-2a09-4f31-8fab-b3cdfb7d318e';
 const fila=filaBusp({BUSP:{total:1,pedidos:[{id,estado:'PENDENTE_ANALISE',caso:'ROUBO_FURTO',recebido_em:'2026-12-08T02:44:44.000Z'},{id:'x',estado:'CANCELADO'}]}});
 assert.equal(fila.length,1);assert.equal(fila[0].servico,'BUSP');
 assert.equal(rotaBusp('BUSP',id),'#/servidor/gerenciador-busp?pedido='+id);
});
test('Contabilidade recebe a tarefa da perda/extravio',()=>{
 const [t]=tarefasBusp({servico:'BUSP_FIN',aba:'pendentes',total:1,pedidos:[]});
 assert.equal(t.modulo,'painel-financeiro');assert.equal(t.titulo,'1 pedido de 2ª via do BUSP aguarda a Contabilidade');
 assert.deepEqual(tarefasBusp({servico:'BUSP_FIN',total:0}),[]);
});

test('Central como entrada única (16/12/2026): pendentes por serviço numa linha, fila em cards clicáveis e pedido aberto na própria página',()=>{
 const filas={HAB:{total:1,pedidos:[{id:ID,nome:'Pessoa <Um>',numero_usp:'1000001',programas:'Licenciatura',recebido_em:'2026-12-02T10:00:00Z',estado:'PENDENTE'}]},TRT:{total:0,pedidos:[]}};
 const html=renderCentral({filas,servico:''},{ativo:true,tarefas:[]},Date.parse('2026-12-07T12:00:00Z'));
 assert.ok(html.indexOf('Pedidos pendentes')<html.indexOf('Para fazer'),'a fila vem antes das demais tarefas');
 assert.match(html,/aria-label="Pendentes por serviço"/);
 assert.match(html,/<ul class="ger-cartoes central-cartoes"/);
 assert.match(html,/class="ger-cartao central-cartao"/);
 assert.match(html,/data-central="abrir" data-servico="HAB" data-id="/);
 assert.match(html,/Pessoa &lt;Um&gt;/);
 assert.ok(!html.includes('target="_blank"'),'o portal não abre abas sozinho');
 const vazia=renderCentral({filas:{TRT:{total:0,pedidos:[]}},servico:''},{ativo:true,tarefas:[]});
 assert.match(vazia,/Nenhum pedido pendente nesta fila/);
 const aviso=renderCentral({filas,servico:'',avisoEmbutido:{texto:'Não foi possível abrir o pedido aqui.',rota:'#/servidor/gerenciador-habilitacoes?estado=PENDENTE&pedido='+ID}},{ativo:true,tarefas:[]});
 assert.match(aviso,/Abrir no gerenciador/);
});

// Janela separada também nos Intercambistas e no BUSP (16/12/2026), com o
// botão como ícone discreto.
import {urlJanelaPorId,renderFichaModal} from '../../src/ui/ficha-modal.js';
test('Janela separada: rota por id e ícone discreto',()=>{
 for(const g of ['gerenciador-intercambio','gerenciador-busp']){
  const url=urlJanelaPorId('#/servidor/'+g,ID);
  assert.equal(url,`#/servidor/${g}?pedido=${ID}&janela=1`);
  assert.equal(resolveRoute(url).canonical,url);
  assert.equal(resolveRoute(`#/servidor/${g}?pedido=x&janela=2`).canonical,'#/servidor/'+g);
 }
 assert.equal(urlJanelaPorId('#/servidor/gerenciador-busp','x'),null);
 const html=renderFichaModal({id:'t',titulo:'Pedido'});
 assert.match(html,/<button type="button" class="ficha-modal-destacar" data-trt="janela" aria-label="Abrir em janela separada"[^>]*><svg/);
 assert.ok(!/>Abrir em janela separada</.test(html));
 assert.ok(!renderFichaModal({id:'t',titulo:'Pedido',janela:false}).includes('data-trt="janela"'));
});

// Selo do avatar = fila da Central (decisão de 16/12/2026): cada pedido que
// espera a equipe está na fila, e só eles somam no selo, no menu e no "Para fazer".
import {totalTarefas as totalSelo,totalPorModulo as porModuloSelo} from '../../src/ui/notificacoes.js';
import {consultasDaFila} from '../../src/ui/central-notificacoes.js';
test('Selo igual à fila: Colação, Intercambistas e Contabilidade na Central; só pedidos somam',()=>{
 const t=[
  ...tarefasBusp({servico:'TRT',pendentes:1,concluidos_sem_aviso:2,avisos_nao_entregues:1}),
  ...tarefasBusp({servico:'HAB',pendentes:2,pendentes_sem_identificacao:1}),
  ...tarefasBusp({servico:'COL',pendentes:7,identificacoes:1,bloqueados:1,falhas:1}),
  ...tarefasBusp({servico:'MIX',pendentes:5,pedidos_pendentes:2}),
  ...tarefasBusp({servico:'BUSP',analise:1,emissao:1,sem_aviso:3}),
  ...tarefasBusp({servico:'BUSP_FIN',total:1}),
 ];
 assert.equal(totalSelo(t),1+2+2+2+2+1);
 assert.deepEqual(porModuloSelo(t),{'gerenciador-trancamento':1,'gerenciador-habilitacoes':2,diplomas:2,'gerenciador-intercambio':2,'gerenciador-busp':2,'painel-financeiro':1});
 assert.ok(t.find(x=>x.id==='mix-pendentes').titulo.startsWith('5 disciplinas'),'o título dos Intercambistas segue em disciplinas');
 // A fila soma as mesmas leituras.
 assert.deepEqual(consultasDaFila('BUSP').map(d=>d.lista),['PENDENTE_ANALISE','PENDENTE_EMISSAO']);
 assert.deepEqual(consultasDaFila('COL').map(d=>d.estado),['AGUARDANDO_IDENTIFICACAO','BLOQUEADO']);
 assert.deepEqual(consultasDaFila('MIX').map(d=>d.aba),['INCLUSAO','EXCLUSAO']);
 assert.deepEqual(consultasDaFila('TRT'),[{estado:'PENDENTE',pagina:0}]);
 const filas={
  COL:{total:2,pedidos:[{id:ID,estado:'AGUARDANDO_IDENTIFICACAO',identificacao:'PENDENTE',recebido_em:'2026-12-01T10:00:00Z',dados:{nome_informado:'Pessoa Colação',numero_usp_informado:'1000003'}},{id:ID2,estado:'BLOQUEADO',recebido_em:'2026-12-03T10:00:00Z',dados:{nome_informado:'Outra'}}]},
  MIX:{total:1,pedidos:[{id:'00000000-0000-4000-8000-000000000003',modalidade:'EXCLUSAO',nome:'Exchange',identificacao:'CONFIRMADA',recebido_em:'2026-12-02T10:00:00Z'}]},
  BUSP_FIN:{total:1,pedidos:[{id:'00000000-0000-4000-8000-000000000004',estado:'AGUARDANDO_FINANCEIRO',nome:'Perda',recebido_em:'2026-12-04T10:00:00Z'}]},
 };
 assert.deepEqual(filaUnica(filas).map(p=>p.nome),['Pessoa Colação','Exchange','Outra','Perda']);
 const html=renderCentral({filas,servico:''},{ativo:true,tarefas:t},Date.parse('2026-12-07T12:00:00Z'));
 assert.match(html,/Todos <span class="central-filtro-n">4<\/span>/);
 assert.match(html,new RegExp(`href="#/servidor/diplomas\\?aba=pedidos&amp;pedido=${ID}" data-central="ir" data-servico="COL"`));
 assert.match(html,/Encaminhamento bloqueado/);assert.match(html,/Nº USP 1000003/);
 assert.match(html,/data-central="abrir" data-servico="MIX"/);assert.match(html,/Exclusão · recebido/);
 assert.match(html,/href="#\/servidor\/painel-financeiro" data-central="ir" data-servico="BUSP_FIN"/);
 for(const [sv,id] of [['COL',ID],['MIX',ID],['BUSP_FIN',ID]])assert.equal(resolveRoute(rotaDoPedido(sv,id),'servidor').invalid,undefined);
});
