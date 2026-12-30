// A chave de entrada, os assuntos, as respostas prontas, os avisos do setor e
// o calendário (Chamados, etapa 2). K-02, K-03, K-09; T-04, T-05; F-01 a F-04.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cenarioCha,ok,recusa,um,sql,PESSOA,SETOR} from './apoio/cha.mjs';

const novo=extra=>({unidade_id:SETOR.GRAD,codigo:null,versao:0,nome:'Assunto fictício',orientacao:null,publico:'CADASTRO',restrito:false,ativo:true,formularios:[],pessoas:[],...extra});

test('Com a chave desligada, nada dos chamados existe para ninguém',async t=>{
 const c=await cenarioCha(t,{posicao:'DESLIGADA'});
 assert.deepEqual(recusa((await c.abrir()).r),['CONFLITO','CHAMADOS_FECHADOS']);
 assert.deepEqual(ok(await c.aluno('CHA.FORMULARIO.CONSULTAR',{})),{posicao:'DESLIGADA',cadastro:1,assuntos:[]});
 assert.notEqual((await c.op('CHA.CHAMADO.REGISTRAR','TITULAR',{id:c.novo(),solicitante:{nome:'Fulano Fictício'},assunto:null,resumo:'Assunto',mensagem:'Texto',canal:null})).resposta,'SUCESSO');
 assert.deepEqual(recusa(await c.op('CHA.ASSUNTO.GRAVAR','TITULAR',novo())),['CONFLITO','CHAMADOS_DESLIGADOS']);
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM ate_servicos WHERE codigo GLOB 'CHA.*' AND ativo=1")).n,0);
 const conf=ok(await c.op('ATE.CONFIG.CONSULTAR','TITULAR',{unidade_id:SETOR.GRAD}));assert.ok(!JSON.stringify(conf).includes('CHA.'),'assunto na configuração da 1A');assert.deepEqual(conf.parametros.map(p=>p.codigo),['PRAZO_SETOR']);
});

test('F-01/F-03: a chave é do mestre, tem três posições e não desliga com pedido aberto',async t=>{
 const c=await cenarioCha(t,{posicao:'DESLIGADA'});
 assert.notEqual((await c.chave('EQUIPE','TITULAR')).resposta,'SUCESSO');
 ok(await c.chave('EQUIPE'),'equipe');assert.deepEqual(recusa((await c.abrir()).r),['CONFLITO','CHAMADOS_FECHADOS']);
 assert.deepEqual(recusa(await c.chave('EQUIPE')),['CONFLITO','ENTRADA_SEM_MUDANCA']);
 ok(await c.chave('ABERTA'),'aberta');const id=await c.novoChamado();
 assert.deepEqual(recusa(await c.chave('DESLIGADA')),['CONFLITO','CHAMADOS_ABERTOS']);
 assert.deepEqual(recusa(await c.virar(false)),['CONFLITO','CHAMADOS_LIGADOS']);
 // Fechar a entrada não tranca quem já pediu.
 ok(await c.chave('EQUIPE'),'fechar a entrada');ok(await c.aluno('CHA.PEDIDO.COMPLEMENTAR',{id,texto:'Mais um dado.',anexos:[]}),'complementar');
 ok(await c.responder(id,'CONCLUIR'),'concluir');ok(await c.chave('DESLIGADA'),'desligar');ok(await c.virar(false),'filas');
 // O que passou continua legível para quem pediu.
 assert.equal((await c.meu(id)).situacao_publica,'Concluído');
 const h=ok(await c.op('CHA.ENTRADA.CONSULTAR','MESTRE',{}));assert.equal(h.posicao,'DESLIGADA');assert.equal(h.historico.length,4);
});

test('F-02: não abre enquanto um assunto não tem setor com chefia',async t=>{
 const c=await cenarioCha(t,{posicao:'DESLIGADA',chefias:false,virada:false});
 assert.notEqual((await c.chave('EQUIPE')).resposta,'SUCESSO');
});

test('K-02: assuntos: criar, mudar, desativar e o assunto fixo',async t=>{
 const c=await cenarioCha(t),g=(d,q='TITULAR')=>c.op('CHA.ASSUNTO.GRAVAR',q,d);
 assert.notEqual((await g(novo(),'CONTADORA')).resposta,'SUCESSO');
 const r=ok(await g(novo({nome:'Prova 2',orientacao:'Leia antes.',formularios:['TRT']})),'criar');assert.deepEqual(r,{codigo:'CHA.PROVA_DOIS',versao:1});
 assert.deepEqual(recusa(await g(novo({nome:'Prova 2'}))),['CONFLITO','ASSUNTO_EXISTENTE']);
 const id=await c.novoChamado({assunto:r.codigo});
 assert.deepEqual(ok(await g(novo({codigo:r.codigo,versao:1,nome:'Provas',ativo:false}))),{codigo:r.codigo,versao:2});
 assert.deepEqual(recusa((await c.abrir({assunto:r.codigo})).r),['CONFLITO','ASSUNTO_INDISPONIVEL']);
 // O pedido aberto continua com a equipe.
 ok(await c.responder(id),'responder');
 assert.deepEqual(recusa(await g(novo({codigo:r.codigo,versao:1,nome:'Provas'}))),['CONFLITO','VERSAO_SUPERADA']);
 assert.deepEqual(recusa(await g(novo({codigo:'CHA.OUTRO',versao:1,nome:'Outro assunto, ou não sei',publico:'TODOS',ativo:false}))),['CONFLITO','ASSUNTO_FIXO']);
 // Só equipe: some do formulário e o portal recusa.
 assert.deepEqual(recusa((await c.abrir({assunto:'CHA.MATRICULA'})).r),['CONFLITO','ASSUNTO_INDISPONIVEL']);
 const trilha=await sql(c.db,"SELECT campo,valor_anterior AS a,valor_novo AS b FROM aud_alteracoes WHERE tabela='cha_assuntos' AND registro_id=?1 ORDER BY id",r.codigo);assert.ok(trilha.some(x=>x.campo==='ativo'&&x.a==='1'&&x.b==='0'),JSON.stringify(trilha));
 const conf=ok(await c.op('CHA.CONFIG.CONSULTAR','TITULAR',{unidade_id:SETOR.GRAD}));assert.equal(conf.assuntos.find(a=>a.codigo===r.codigo).abertos,1);
});

test('K-09: resposta pronta fica registrada sozinha na mensagem',async t=>{
 const c=await cenarioCha(t),p={id:c.novo(),versao:0,unidade_id:SETOR.GRAD,titulo:'Atestado',texto:'O atestado sai no Júpiter.',assunto:'CHA.OUTRO',ativa:true};
 ok(await c.op('CHA.PRONTA.GRAVAR','TITULAR',p),'criar');
 assert.deepEqual(recusa(await c.op('CHA.PRONTA.GRAVAR','TITULAR',{...p,id:c.novo(),titulo:'atestado'})),['CONFLITO','TITULO_REPETIDO']);
 const id=await c.novoChamado(),v=ok(await c.ver(id));assert.deepEqual(v.prontas.map(x=>x.titulo),['Atestado']);
 ok(await c.responder(id,'NADA','TITULAR',{texto:p.texto,prontas:[p.id]}),'responder');
 ok(await c.op('CHA.PRONTA.GRAVAR','TITULAR',{...p,versao:1,texto:'Outro texto.'}),'mudar');
 const m=ok(await c.ver(id)).mensagens.at(-1);assert.equal(m.texto,p.texto);assert.deepEqual(m.prontas,['Atestado']);
 assert.equal((await um(c.db,'SELECT pronta_versao AS v FROM cha_mensagem_prontas')).v,1);
 assert.deepEqual(recusa(await c.responder(id,'NADA','TITULAR',{prontas:[c.novo()]})),['CONFLITO','RESPOSTA_PRONTA_INEXISTENTE']);
});

test('T-04/T-05: dia sem expediente cadastrado depois recalcula os prazos abertos, e retirado devolve',async t=>{
 const c=await cenarioCha(t),id=await c.novoChamado(),fechado=await c.novoChamado(),k=await c.ciclo(id);ok(await c.responder(fechado,'CONCLUIR'),'fechado');
 const dia=c.novo();assert.notEqual((await c.op('INS.DIAS.GRAVAR','TITULAR',{incluir:[{id:dia,dia:'2027-03-10',descricao:'Feriado fictício'}],retirar:[]})).resposta,'SUCESSO');
 ok(await c.op('INS.DIAS.GRAVAR','MESTRE',{incluir:[{id:dia,dia:'2027-03-10',descricao:'Feriado fictício'}],retirar:[]}),'cadastrar');
 const d=await c.ciclo(id);assert.ok(d.prazo_em>k.prazo_em);assert.equal(d.prazo_original,k.prazo_em);
 assert.equal((await c.ciclo(fechado)).prazo_em,k.prazo_em,'o encerrado não muda');
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM ate_prazos_historico WHERE origem_id=?1",id)).n,1);
 assert.deepEqual(recusa(await c.op('INS.DIAS.GRAVAR','MESTRE',{incluir:[{id:c.novo(),dia:'2027-03-10',descricao:'De novo'}],retirar:[]})),['CONFLITO','DIA_REPETIDO']);
 assert.equal(ok(await c.op('INS.DIAS.CONSULTAR','TITULAR',{})).dias.length,1);
 ok(await c.op('INS.DIAS.GRAVAR','MESTRE',{incluir:[],retirar:[dia]}),'retirar');assert.equal((await c.ciclo(id)).prazo_em,k.prazo_em);
});

test('K-03: prazos de cobrança, reabertura e lembrete por setor, só com os chamados ligados',async t=>{
 const c=await cenarioCha(t),conf=ok(await c.op('ATE.CONFIG.CONSULTAR','TITULAR',{unidade_id:SETOR.GRAD}));
 assert.deepEqual(conf.parametros.map(p=>p.codigo).sort(),['COBRANCA','LEMBRETE_AREA','PRAZO_SETOR','REABERTURA']);
 ok(await c.op('ATE.PARAMETRO.GRAVAR','TITULAR',{unidade_id:SETOR.GRAD,itens:[{id:c.novo(),versao:0,parametro:'REABERTURA',valor:3}]}),'reabertura em 3 dias');
 const id=await c.novoChamado();ok(await c.responder(id,'CONCLUIR'));assert.equal((await c.ciclo(id)).reabrir_ate,'2027-03-04');
});
