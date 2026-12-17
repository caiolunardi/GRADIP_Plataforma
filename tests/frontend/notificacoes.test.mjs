import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tarefasAtendimento,totalTarefas,totalPorModulo,renderCentralConta,renderTarefasPainel,proximoPassoTrt,haQuanto,rotaTrt,novidadesAluno,ultimaDecisaoAluno} from '../../src/ui/notificacoes.js';
import {renderConta} from '../../src/ui/account.js';
import {renderGuiaTrt,renderFichaTrt} from '../../src/ui/trt-gerenciador.js';
import {renderResumoAtendimento} from '../../src/ui/acompanhamento.js';
import {resolveRoute} from '../../src/modules/routes.js';

const AGORA=Date.parse('2026-12-01T12:00:00.000Z');
const base={total:3,pendentes:2,concluidos:1,indeferidos:0,atualizado_em:'2026-12-01T12:00:00.000Z',pendente_mais_antigo_em:'2026-11-29T12:00:00.000Z',pendente_mais_recente_em:'2026-12-01T11:00:00.000Z',pendentes_sem_identificacao:0,concluidos_sem_aviso:0,avisos_nao_entregues:0,avisos_nao_entregues_estado:null};

test('Central: tarefas dizem o que fazer, levam à fila certa e não somam duas vezes',()=>{
 assert.deepEqual(tarefasAtendimento(null),[]);assert.deepEqual(tarefasAtendimento({}),[]);
 let t=tarefasAtendimento(base,{agora:AGORA});assert.equal(t.length,1);assert.equal(t[0].titulo,'2 pedidos de trancamento total aguardam atendimento');assert.ok(t[0].detalhe.includes('há 2 dias'));assert.equal(t[0].rota,'#/servidor/gerenciador-trancamento?estado=PENDENTE');assert.equal(t[0].novo,false);
 t=tarefasAtendimento({...base,pendentes:1},{agora:AGORA});assert.equal(t[0].titulo,'1 pedido de trancamento total aguarda atendimento');assert.equal(t[0].acao,'Atender o pedido');
 t=tarefasAtendimento({...base,pendentes_sem_identificacao:1,concluidos_sem_aviso:1,avisos_nao_entregues:1,avisos_nao_entregues_estado:'INDEFERIDO'},{agora:AGORA});
 assert.deepEqual(t.map(x=>x.id),['trt-pendentes','trt-identificacao','trt-avisos-falhos','trt-sem-aviso']);// Selo = pedidos pendentes, igual à fila da Central (16/12/2026): e-mail falho e concluído sem aviso ficam listados, sem somar.
 assert.equal(totalTarefas(t),2);assert.deepEqual(totalPorModulo(t),{'gerenciador-trancamento':2});assert.deepEqual(t.map(x=>x.pedidos),[2,0,0,0]);
 assert.equal(t[2].rota,rotaTrt('INDEFERIDO'));assert.equal(t[3].rota,rotaTrt('CONCLUIDO'));for(const x of t)assert.equal(resolveRoute(x.rota,'servidor').canonical,x.rota);
 assert.equal(rotaTrt("' OR 1=1"),rotaTrt('PENDENTE'));
 assert.equal(tarefasAtendimento(base,{visto:'2026-11-30T00:00:00.000Z',agora:AGORA})[0].novo,true);assert.equal(tarefasAtendimento(base,{visto:'2026-12-01T11:00:00.000Z',agora:AGORA})[0].novo,false);
 assert.deepEqual(tarefasAtendimento({...base,pendentes:0,concluidos:5}),[]);
});
test('Central: tempo relativo em português',()=>{
 assert.equal(haQuanto('2026-12-01T11:59:30.000Z',AGORA),'agora há pouco');assert.equal(haQuanto('2026-12-01T11:30:00.000Z',AGORA),'há 30 minutos');assert.equal(haQuanto('2026-12-01T11:00:00.000Z',AGORA),'há 1 hora');assert.equal(haQuanto('2026-11-30T12:00:00.000Z',AGORA),'há 1 dia');assert.equal(haQuanto('invalido',AGORA),'');
});
test('Central no perfil: selo no avatar, lista de tarefas, estado em dia e erro escapado',()=>{
 const conta={nome:'Servidora Ficticia',email:'servidora@example.invalid',portal:'EQUIPE',confirmada:1,mestre:1,vinculos:[],acessos:[]};
 const tarefas=tarefasAtendimento(base,{agora:AGORA});
 const html=renderConta({conta,painel:'',notificacoes:{ativo:true,resumo:base,tarefas}});
 assert.ok(html.includes('data-account-badge>2<'));assert.ok(html.includes('2 pendências para fazer'));assert.ok(html.includes('Para fazer'));assert.ok(html.includes('data-notif-link'));assert.ok(html.indexOf('Para fazer')<html.indexOf('Minha identificação'));
 const emDia=renderConta({conta,painel:'',notificacoes:{ativo:true,resumo:{...base,pendentes:0},tarefas:[]}});assert.ok(emDia.includes('Tudo em dia'));assert.ok(!emDia.includes('data-account-badge'));
 assert.ok(!renderConta({conta,painel:'',notificacoes:{ativo:false,tarefas:[]}}).includes('Para fazer'));
 assert.ok(!renderConta({conta,painel:'identificacao',notificacoes:{ativo:true,resumo:base,tarefas}}).includes('Para fazer'));
 assert.ok(renderCentralConta({ativo:true,erro:'<b>falha</b>',tarefas:[]}).includes('&lt;b&gt;'));
 assert.ok(renderCentralConta({ativo:true,carregando:true,tarefas:[]}).includes('Consultando'));
});
test('Painel: bloco "O que precisa de você" acima dos números',()=>{
 const html=renderResumoAtendimento({atendimento:base});assert.ok(html.includes('O que precisa de você'));assert.ok(html.indexOf('O que precisa de você')<html.indexOf('atendimento-grid'));assert.ok(html.includes('>2</strong>'));
 assert.ok(renderTarefasPainel([]).includes('Tudo em dia'));
});
test('Gerenciador: guia da fila e próximo passo do pedido',()=>{
 const pedidos=[{id:'00000000-0000-4000-8000-000000000001',nome:'Aluno <Um>',recebido_em:'2026-11-29T12:00:00.000Z',estado:'PENDENTE',identificacao:'CONFIRMADA'},{id:'00000000-0000-4000-8000-000000000002',nome:'Aluno Dois',recebido_em:'2026-11-30T12:00:00.000Z',estado:'PENDENTE',identificacao:'CONFIRMADA'}];
 const s={filtro:'PENDENTE',pagina:0,context:{total:2,editar:1,pedidos}};
 const guia=renderGuiaTrt(s);assert.ok(guia.includes('2 pedidos aguardam atendimento'));assert.ok(guia.includes('Abrir o mais antigo'));assert.ok(guia.includes(`data-id="${pedidos[0].id}"`));assert.ok(!guia.includes('Aluno'));
 assert.equal(renderGuiaTrt({...s,termo:'x'}),'');assert.equal(renderGuiaTrt({...s,filtro:'CONCLUIDO'}),'');assert.ok(renderGuiaTrt({...s,context:{total:0,pedidos:[]}}).includes('Tudo em dia'));
 assert.ok(renderGuiaTrt({...s,context:{...s.context,editar:0}}).includes('Seu acesso permite consultar'));
 const ficha={id:pedidos[0].id,nome:'Aluno',estado:'PENDENTE',identificacao:'CONFIRMADA',ensaio:0,avisos:[],eventos:[]};
 assert.equal(proximoPassoTrt(ficha).nivel,'acao');assert.equal(proximoPassoTrt({...ficha,identificacao:'PENDENTE'}).nivel,'atencao');
 const concl={...ficha,estado:'CONCLUIDO'};assert.equal(proximoPassoTrt(concl).botaoAviso,true);assert.equal(proximoPassoTrt({...concl,ensaio:1}).nivel,'feito');
 assert.equal(proximoPassoTrt({...concl,avisos:[{finalidade:'AVISO_CONCLUSAO',estado:'CONCLUIDA'}]}).nivel,'feito');assert.equal(proximoPassoTrt({...concl,avisos:[{finalidade:'AVISO_CONCLUSAO',estado:'FALHA_DEFINITIVA'}]}).nivel,'atencao');
 assert.equal(proximoPassoTrt(ficha,{editar:false}).nivel,'info');
 // Fechamento com aviso opcional (16/12/2026): deferido sem e-mail oferece o aviso na ficha.
 const html=renderFichaTrt({...s,ficha:concl});assert.ok(html.includes('Situação'));assert.ok(html.includes('Pedido deferido sem aviso por e-mail'));assert.ok(html.includes('Avisar que o pedido foi atendido'));assert.ok(!html.includes('Abrir o próximo pendente'));
});

test('Aluno: novidades de pedidos atendidos ou indeferidos, lidas ao abrir Meus pedidos',()=>{
 const pedido=(id,estado,alterado_em)=>({id,estado,alterado_em,recebido_em:'2026-11-20T12:00:00.000Z',ensaio:0});
 const c={atualizado_em:'2026-12-01T12:00:00.000Z',pedidos:[pedido('a','CONCLUIDO','2026-11-30T12:00:00.000Z'),pedido('b','INDEFERIDO','2026-12-01T10:00:00.000Z'),pedido('c','PENDENTE','2026-12-01T11:00:00.000Z'),pedido('d','CONCLUIDO','2026-09-01T12:00:00.000Z')]};
 const n=novidadesAluno(c,{agora:AGORA});assert.deepEqual(n.map(x=>x.id),['aluno-b','aluno-a']);assert.equal(n[0].titulo,'Seu pedido de trancamento total foi indeferido');assert.equal(n[0].acao,'Ver o motivo');assert.equal(n[1].titulo,'Seu pedido de trancamento total foi atendido');
 for(const x of n){assert.equal(x.rota,'#/aluno/meus-pedidos');assert.equal(resolveRoute(x.rota,'aluno').canonical,x.rota);}
 assert.deepEqual(totalPorModulo(n),{'meus-pedidos':2});assert.equal(ultimaDecisaoAluno(c),'2026-12-01T10:00:00.000Z');
 assert.deepEqual(novidadesAluno(c,{visto:ultimaDecisaoAluno(c),agora:AGORA}),[]);assert.deepEqual(novidadesAluno(null),[]);
 const conta={nome:'Aluna Ficticia',email:'aluna@example.invalid',portal:'ALUNO',vinculos:[],acessos:[]};
 const html=renderConta({conta,painel:'',notificacoes:{ativo:true,publico:'ALUNO',resumo:c,tarefas:n}});assert.ok(html.includes('Novidades'));assert.ok(html.includes('2 novidades'));assert.ok(!html.includes('Para fazer'));
 assert.ok(renderCentralConta({ativo:true,publico:'ALUNO',resumo:c,tarefas:[]}).includes('Nenhuma novidade'));
});
