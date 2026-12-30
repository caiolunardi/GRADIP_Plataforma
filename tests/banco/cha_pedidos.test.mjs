// "Outros assuntos" de ponta a ponta (Chamados, etapa 2): abrir, perguntar,
// responder, concluir, reabrir e cancelar, com prazo e e-mail de verdade no
// banco. J-05, J-06, J-13; E-01 a E-05; T-01 a T-06; C-05 a C-07.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cenarioCha,ok,recusa,um,sql,AGORA,PESSOA} from './apoio/cha.mjs';

test('E-01/T-01: o pedido abre com protocolo, prazo e recibo, e cai na fila do setor',async t=>{
 const c=await cenarioCha(t);
 const f=ok(await c.aluno('CHA.FORMULARIO.CONSULTAR',{}));
 assert.equal(f.posicao,'ABERTA');assert.equal(f.cadastro,1);
 assert.deepEqual(f.assuntos.map(a=>a.codigo),['CHA.FORMADO','CHA.CANCELAMENTO','CHA.ENCERRAMENTO','CHA.DISCIPLINA','CHA.OUTRO']);
 assert.deepEqual(f.assuntos.find(a=>a.codigo==='CHA.DISCIPLINA').formularios.sort(),['EXC','TRP']);
 const {id,r}=await c.abrir();const x=ok(r);
 assert.equal(x.protocolo,'CHA-20271-00001');assert.match(x.resposta_ate,/^\d{4}-\d\d-\d\d$/);
 const k=await c.ciclo(id);assert.equal(k.prazo_em,x.resposta_ate);assert.equal(k.prazo_dias,10);
 assert.deepEqual((await c.eventos(id)).map(e=>e.tipo),['ABERTO']);
 const a=await c.avisos(id);assert.deepEqual(a.map(m=>[m.finalidade,m.estado]),[['RECIBO','PRONTA']]);
 assert.ok(a[0].texto.includes('/pedidos/'+id),a[0].texto);assert.ok(!a[0].texto.includes('fictício do pedido'));
 const m=await c.meu(id);
 assert.equal(m.situacao_publica,'Recebido');assert.deepEqual(m.pode,{responder:0,complementar:1,cobrar:0,cancelar:1,reabrir:0,novo_sobre:0,avaliar:0});
 assert.equal(m.mensagens.length,1);assert.equal(m.mensagens[0].autor,'Você');
 // A chefia vê na fila; quem não atende, não.
 const v=ok(await c.ver(id));assert.equal(v.editar,1);assert.equal(v.atendimento.responsavel,null);assert.equal(v.mensagens[0].nova,1);
 assert.equal((await c.ver(id,'SERVIDORA')).resposta,'NEGADO');
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM ate_vw_fila WHERE origem='CHA' AND origem_id=?1",id)).n,1);
});

test('J-05: pergunta, resposta, conclusão, reabertura e segunda conclusão no mesmo pedido',async t=>{
 const c=await cenarioCha(t),id=await c.novoChamado(),k0=await c.ciclo(id);
 ok(await c.responder(id,'AGUARDAR'),'perguntar');
 assert.equal((await c.cha(id)).situacao,'AGUARDANDO_SOLICITANTE');assert.equal((await c.meu(id)).situacao_publica,'Precisamos de você');
 assert.deepEqual((await c.meu(id)).pode.responder,1);assert.equal((await c.meu(id)).prazo.parado,1);
 // Quem respondeu passou a ser o responsável (DIS-R06).
 assert.equal((await c.item(id,'CHA.OUTRO','CHA'))?.pessoa??null,PESSOA.TITULAR);
 await c.andar(7);
 ok(await c.aluno('CHA.PEDIDO.RESPONDER',{id,texto:'Aqui está.',anexos:[],espera:'PERGUNTA'}),'responder');
 const k1=await c.ciclo(id);assert.ok(k1.prazo_em>k0.prazo_em,`${k1.prazo_em} depois de ${k0.prazo_em}`);assert.equal(k1.prazo_original,k0.prazo_em);
 assert.deepEqual(recusa(await c.aluno('CHA.PEDIDO.RESPONDER',{id,texto:'De novo.',anexos:[],espera:'PERGUNTA'})),['CONFLITO','PERGUNTA_JA_RESPONDIDA']);
 ok(await c.responder(id,'CONCLUIR'),'concluir');
 let m=await c.meu(id);assert.equal(m.situacao_publica,'Concluído');assert.equal(m.pode.reabrir,1);assert.equal(m.pode.avaliar,1);assert.ok(m.prazo.reabrir_ate);
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM ate_vw_fila WHERE origem='CHA' AND origem_id=?1 AND situacao<>'CONCLUIDO'",id)).n,0);
 await c.andar(3);
 ok(await c.aluno('CHA.PEDIDO.RESPONDER',{id,texto:'Ainda não resolveu.',anexos:[],espera:'REABERTURA'}),'reabrir');
 const x=await c.cha(id);assert.equal(x.ciclo,2);assert.equal(x.situacao,'ABERTO');assert.equal(x.encerrado_em,null);
 assert.equal((await c.ciclo(id)).desfecho_codigo,'ATENDIDO');assert.equal((await c.ciclo(id,2)).encerrado_em,null);
 // Volta para quem atendia (4.5).
 assert.equal((await c.item(id,'CHA.OUTRO','CHA')).pessoa,PESSOA.TITULAR);
 ok(await c.responder(id,'CONCLUIR'),'concluir de novo');
 assert.deepEqual((await c.eventos(id)).map(e=>e.tipo),['ABERTO','PERGUNTADO','RESPOSTA_RECEBIDA','CONCLUIDO','REABERTO','CONCLUIDO']);
 assert.deepEqual((await c.avisos(id)).map(a=>a.finalidade),['RECIBO','PERGUNTA','CONCLUIDO','CONCLUIDO']);
 // Passados os dez dias corridos, só um pedido novo sobre este.
 await c.andar(11);m=await c.meu(id);assert.equal(m.pode.reabrir,0);assert.equal(m.pode.novo_sobre,1);
 assert.deepEqual(recusa(await c.aluno('CHA.PEDIDO.RESPONDER',{id,texto:'Tarde.',anexos:[],espera:'REABERTURA'})),['CONFLITO','REABERTURA_ENCERRADA']);
 const outro=await c.novoChamado({relacionado:{origem:'CHA',id}});assert.equal((await c.cha(outro)).relacionado_id,id);
 assert.equal(ok(await c.ver(outro)).ligados[0].tipo,'SOBRE');
});

test('C-05/C-06: mensagem que chegou no meio e versão superada não gravam nada',async t=>{
 const c=await cenarioCha(t),id=await c.novoChamado(),v=await c.visto(id);
 ok(await c.aluno('CHA.PEDIDO.COMPLEMENTAR',{id,texto:'Mais um dado.',anexos:[]}),'complementar');
 const antes=await c.cha(id);
 assert.deepEqual(recusa(await c.op('CHA.CHAMADO.RESPONDER','TITULAR',{id,...v,texto:'Resposta.',depois:'NADA'})),['CONFLITO','MENSAGEM_NOVA']);
 assert.deepEqual(await c.cha(id),antes);
 const w=await c.visto(id);ok(await c.op('CHA.CHAMADO.ANOTAR','TITULAR',{id,texto:'Nota interna fictícia.'}),'anotar');
 // A nota não muda a versão: quem escreve não perde o texto.
 ok(await c.op('CHA.CHAMADO.RESPONDER','TITULAR',{id,...w,texto:'Resposta.',depois:'NADA'}),'responder');
 assert.deepEqual(recusa(await c.op('CHA.CHAMADO.PREVISAO','TITULAR',{id,versao:w.versao,data:'2027-06-01',frase:'Nova data.'})),['CONFLITO','VERSAO_SUPERADA']);
 // Quem pediu não vê a nota em lugar nenhum.
 assert.ok(!JSON.stringify(await c.meu(id)).includes('Nota interna'));assert.ok(JSON.stringify(ok(await c.ver(id))).includes('Nota interna'));
});

test('T-07/T-13: nova data, cobrança e outra área',async t=>{
 const c=await cenarioCha(t),id=await c.novoChamado(),k=await c.ciclo(id);
 assert.deepEqual(recusa(await c.aluno('CHA.PEDIDO.COBRAR',{id,vista:1})),['CONFLITO','COBRANCA_INDISPONIVEL']);
 ok(await c.op('CHA.CHAMADO.PREVISAO','TITULAR',{id,versao:1,data:'2027-04-15',frase:'Esperamos um documento.'}),'previsão');
 let m=await c.meu(id);assert.equal(m.prazo.data,'2027-04-15');assert.equal(m.prazo.prometida,k.prazo_em);assert.equal(m.prazo.nova_data.frase,'Esperamos um documento.');
 ok(await c.op('CHA.CHAMADO.AGUARDAR_AREA','TITULAR',{id,versao:(await c.cha(id)).versao,area:'Seção fictícia',lembrete:null}),'outra área');
 const x=await c.cha(id);assert.equal(x.situacao,'AGUARDANDO_AREA');assert.ok(x.lembrete_em);assert.equal((await c.meu(id)).situacao_publica,'Em atendimento');
 assert.ok(!JSON.stringify(await c.meu(id)).includes('Seção fictícia'));
 await c.ir('2027-04-16T12:00:00.000Z');
 m=await c.meu(id);assert.equal(m.pode.cobrar,1);ok(await c.aluno('CHA.PEDIDO.COBRAR',{id,vista:m.vista}),'cobrar');
 assert.deepEqual(recusa(await c.aluno('CHA.PEDIDO.COBRAR',{id,vista:m.vista})),['CONFLITO','COBRANCA_INDISPONIVEL']);
 const v=ok(await c.ver(id));assert.equal(v.prazo.cobrancas.length,1);assert.equal(v.prazo.atrasado,1);
});

test('E-05: concluir de outra forma exige o que cada desfecho pede',async t=>{
 const c=await cenarioCha(t),id=await c.novoChamado(),outro=await c.novoChamado();
 const enc=async(desfecho,extra={})=>c.op('CHA.CHAMADO.ENCERRAR','TITULAR',{id,...(await c.visto(id)),desfecho,...extra});
 assert.deepEqual(recusa(await enc('ORIENTADO')),['CONFLITO','FALTA_O_LINK']);
 assert.deepEqual(recusa(await enc('NAO_ATENDIDO')),['CONFLITO','FALTA_EXPLICAR']);
 assert.deepEqual(recusa(await enc('DUPLICADO')),['CONFLITO','PRINCIPAL_INVALIDO']);
 assert.deepEqual(recusa(await enc('DUPLICADO',{principal_id:id})),['CONFLITO','PRINCIPAL_INVALIDO']);
 assert.deepEqual(recusa(await enc('CANCELADO')),['CONFLITO','DESFECHO_INEXISTENTE']);
 const v=ok(await c.ver(id));assert.deepEqual(v.outros.map(o=>o.id),[outro]);
 ok(await enc('DUPLICADO',{principal_id:outro}),'duplicado');
 assert.equal((await c.cha(id)).principal_id,outro);assert.equal((await c.meu(id)).pode.avaliar,0);
 ok(await c.op('CHA.CHAMADO.REABRIR','TITULAR',{id,versao:(await c.cha(id)).versao}),'reabrir pela equipe');
 assert.equal((await c.cha(id)).principal_id,null);
});

test('E-04: quem pediu cancela, e nada é apagado',async t=>{
 const c=await cenarioCha(t),id=await c.novoChamado();
 ok(await c.responder(id),'resposta');
 assert.deepEqual(recusa(await c.aluno('CHA.PEDIDO.CANCELAR',{id,vista:1})),['CONFLITO','MENSAGEM_NOVA']);
 ok(await c.aluno('CHA.PEDIDO.CANCELAR',{id,vista:2}),'cancelar');
 const m=await c.meu(id);assert.equal(m.situacao_publica,'Cancelado');assert.equal(m.mensagens.length,2);assert.equal(m.pode.avaliar,1);
 assert.deepEqual((await c.avisos(id)).map(a=>[a.finalidade,a.estado]),[['RECIBO','PRONTA'],['RESPOSTA','CANCELADA']]);
 assert.deepEqual(recusa(await c.responder(id)),['CONFLITO','CHAMADO_ENCERRADO']);
});
