// CHAMADOS-IMP-A01. Fachada e núcleo do Apps Script sob node:vm.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { servicosGoogle, carregarAdaptador, simples } from './apoio/google_apps.mjs';

const uuid = i => '0000aaaa-1234-4000-8000-' + String(i).padStart(12,'0');
const props = { WORKER_URL:'https://equipe.exemplo.invalid', CLIENTE:'ADAPTADOR_WORKSPACE', DESTINOS_PERMITIDOS:'um@exemplo.invalid' };
const sucesso = { resposta:'SUCESSO' };
const tarefa = i => ({
  id:uuid(i+100000), reserva_id:uuid(i+200000), reservada_ate:'2099-01-01T00:00:00.000Z', tipo_codigo:'GMAIL.MENSAGEM.ENVIAR', tentativas:1, payload:{},
  mensagem:{ id:uuid(i), estado:'PRONTA', assunto:'Aviso', corpo_texto:'Texto', destinatarios:[{papel:'PARA',endereco:'um@exemplo.invalid'}] },
});
function montar(extra = {}) {
  const sim = servicosGoogle({props:{...props,...extra}});
  return {sim,...carregarAdaptador(sim)};
}
const chave = i => 'gradip_msg_' + uuid(i);
const resposta = (p, confirmadas=p.marcas) => ({...sucesso,execucao_id:p.execucao_id,confirmadas});

test('AT-05A | rascunho, nome, PARA, CC, CCO, Reply-To opcional e replay da confirmação', () => {
  const {N,g,sim} = montar({ AMBIENTE:'producao', NOME_REMETENTE:'Equipe fictícia' });
  for (const i of [1,2]) {
    const t = tarefa(i);
    t.mensagem.destinatarios.push({papel:'PARA',endereco:'dois@exemplo.invalid'},{papel:'CC',endereco:'copia@exemplo.invalid'},{papel:'CCO',endereco:'oculta@exemplo.invalid'});
    if (i===2) t.mensagem.responder_para = 'equipe@exemplo.usp.br';
    const id = 'mensagem-ficticia-'+i;
    assert.deepEqual(simples(N.executar(g,t)),{resultado:'SUCESSO',retorno:{gmail_mensagem_id:id},erro:null});
    assert.deepEqual(simples(N.executar(g,t).retorno),{gmail_mensagem_id:id,ja_enviada:true});
    assert.deepEqual(sim.rascunhos[i-1],{para:'um@exemplo.invalid,dois@exemplo.invalid',assunto:'Aviso',texto:'Texto',
      opcoes:{ name:'Equipe fictícia',cc:'copia@exemplo.invalid',bcc:'oculta@exemplo.invalid',...(i===2?{replyTo:'equipe@exemplo.usp.br'}:{}) }});
  }
  assert.equal(sim.conta.enviados,2);
});

test('REV-01 | reenvio autorizado, segunda gravação sem espaço, três apresentações resultam em um único envio', () => {
  const {sim,N,g} = montar();
  sim.props.set(chave(1),'ENVIANDO');
  const gravar = g.propriedades.gravar;
  g.propriedades.gravar=(k,v)=>{ if (v.startsWith('ENVIADA:')) throw Error('quota'); gravar(k,v); };
  const resultados = [1,2,3].map(i => N.executar(g,{...tarefa(1),payload:{reenvio_autorizado:true},tentativas:i,reserva_id:uuid(i)}));
  assert.deepEqual(resultados.map(x=>x.resultado),['SUCESSO','INCERTO','INCERTO']);
  assert.equal(resultados[0].retorno.gmail_mensagem_id,'mensagem-ficticia-1');
  assert.equal(sim.conta.enviados,1);
});

test('AT-14A | erro, HTTP não 200, envelope inválido, troca, par extra, repetido ou divergente preservam o lote', async () => {
  const {sim,N,g,ciclo,logs} = montar();
  sim.props.set(chave(1),'ENVIADA:abc');
  sim.props.set(chave(2),'ENVIADA:def');
  const invalido = { chave:chave(3),valor:'ENVIADA:abc' };
  for (const produzir of [()=>null,()=>{throw Error('offline');},()=>Promise.reject(Error('offline')),
    p=>({...resposta(p),execucao_id:uuid(0)}), p=>({...resposta(p),resposta:'FALHA'}), p=>({...resposta(p),texto:'intruso'}),
    p=>resposta(p,[p.marcas[0],invalido]), p=>resposta(p,[p.marcas[0],p.marcas[0]]), p=>resposta(p,[p.marcas[0],null]),
    p=>resposta(p,[p.marcas[0],{...p.marcas[1],valor:'ENVIADA:outro'}]), p=>resposta(p,'abc')]) {
    await N.ciclo(g,(rota,p)=>rota==='marcas/conferir'?produzir(p):{...sucesso,tarefas:[]},randomUUID);
    assert.equal(sim.props.get(chave(1)),'ENVIADA:abc');
    assert.equal(sim.props.get(chave(2)),'ENVIADA:def');
  }
  sim.servicos.UrlFetchApp.fetch = (_,op) => ({getResponseCode:()=>503,getContentText:()=>JSON.stringify(resposta(JSON.parse(op.payload)))});
  ciclo();
  assert.equal(sim.props.get(chave(1)),'ENVIADA:abc');
  assert.ok(!logs.join('').includes('ENVIADA:'));
});

test('AT-14A | 502 pares em grupos 500+2, releitura, teto 200, continuação e pausa diária', () => {
  const {sim,ciclo} = montar();
  for (let i=0;i<502;i++) sim.props.set(chave(i),'ENVIADA:gmail-'+i);
  const intocadas = { gradip_msg_outra:'ENVIADA:ok', [chave(502)]:'ENVIANDO', [chave(503)]:'ENVIADA:', [chave(504)]:'ENVIADA: a', [chave(505)]:'ENVIANDO:'+uuid(5) };
  for (const [k,v] of Object.entries(intocadas)) sim.props.set(k,v);
  const tamanhos = [], protegidas = [];
  sim.web.responder = (rota,p) => {
    if (rota==='reservar') return {...sucesso,tarefas:[]};
    protegidas.push(sim.usuario.presa);
    tamanhos.push(p.marcas.length);
    if (tamanhos.length===1) { sim.props.set(chave(0),'ENVIANDO'); return resposta(p, [p.marcas[0]]); }
    return resposta(p);
  };
  ciclo();
  assert.deepEqual(tamanhos,[500,2]);
  assert.equal(sim.props.get(chave(0)),'ENVIANDO');
  assert.equal(sim.props.has(chave(501)),false);
  for (const [k,v] of Object.entries(intocadas)) assert.equal(sim.props.get(k),v);
  assert.ok(protegidas.every(Boolean));
  for (const c of sim.web.chamadas) assert.ok(c.comToken && c.cliente==='ADAPTADOR_WORKSPACE');
  // Mesmo dia, sob pressão de espaço, deve limpar primeiro e continuar até acabar.
  for (let i=0;i<56;i++) sim.props.set('outra'+i,'a'.repeat(8000));
  const contar = () => [...sim.props.values()].filter(v=>v.startsWith('ENVIADA:gmail-')).length;
  for (const n of [299,99,0]) { ciclo(); assert.equal(contar(),n); }
  const fim = tamanhos.length;
  ciclo();
  assert.equal(tamanhos.length,fim);
});

test('AT-14A | as chaves e valores em UTF-8 contam, há reserva para dez ids de 200 bytes, log sem conteúdo', () => {
  const {sim,ciclo,ensaio,logs} = montar();
  sim.props.set(chave(1),'ENVIANDO');
  for (let i=0;i<59;i++) sim.props.set('🧪'.repeat(5)+i,'ã'.repeat(4000));
  sim.props.set('último','a'.repeat(4000));
  const usados = [...sim.props].reduce((a,[k,v])=>a+Buffer.byteLength(k+v),0);
  assert.ok(usados<480000 && usados+10*255>480000);
  ciclo(); ensaio();
  assert.equal(sim.web.chamadas.length,0);
  assert.equal(logs.filter(x=>x==='ARMAZENAMENTO_CHEIO').length,2);
  assert.ok(!logs.join('').includes('@') && !logs.join('').includes('🧪'));
  assert.equal(sim.props.get(chave(1)),'ENVIANDO');
  assert.equal(sim.usuario.liberacoes,2);
});

test('AT-14A | reserva fora do contrato ou vencida durante a gravação nunca chega ao Gmail', () => {
  const {sim,ciclo,g,N} = montar();
  for (const r of [{resposta:'NEGADO',tarefas:[tarefa(1)]}, {...sucesso,tarefas:[{...tarefa(1),reserva_id:null}]},
    {...sucesso,tarefas:[{...tarefa(1),reservada_ate:'inválida'}]}, {...sucesso,tarefas:Array(11).fill(tarefa(1))}]) {
    sim.web.responder = () => r;
    ciclo();
  }
  assert.equal(sim.web.chamadas.length,4);
  const original=g.propriedades.gravar;
  g.propriedades.gravar=(k,v)=>{ original(k,v); g.agora=()=>tarefa(2).reservada_ate; };
  assert.equal(N.executar(g,tarefa(2)).resultado,'INCERTO');
  assert.equal(sim.conta.enviados,0);
});

test('AUD-A01-01 | reserva inválida entre duas válidas não interrompe o ciclo nem o ensaio', () => {
  for (const perderConclusao of [false,true]) {
    const {sim,ciclo,ensaio,logs} = montar();
    const invalida = tarefa(2);
    invalida.mensagem.estado = 'CANCELADA';
    const tarefas = [tarefa(1),invalida,tarefa(3)];
    sim.web.responder = rota => rota==='reservar' ? {...sucesso,tarefas} : sucesso;
    if (perderConclusao) ensaio();
    else ciclo();

    assert.equal(sim.conta.enviados,2);
    assert.equal(sim.props.get(chave(1)),'ENVIADA:mensagem-ficticia-1');
    assert.equal(sim.props.has(chave(2)),false);
    assert.equal(sim.props.get(chave(3)),'ENVIADA:mensagem-ficticia-2');
    const conclusoes = sim.web.chamadas.filter(c=>c.rota==='concluir');
    assert.deepEqual(conclusoes.map(c=>[c.corpo.tarefa_id,c.corpo.reserva_id,c.corpo.resultado]),
      perderConclusao ? [] : [tarefas[0],tarefas[2]].map(t=>[t.id,t.reserva_id,'SUCESSO']));
    assert.equal(logs.filter(l=>l==='RESERVA_INVALIDA').length,1);
    assert.ok(!logs.join('').includes('@') && !logs.join('').includes('0000aaaa-'));
  }
});

test('REV-10 | ensaio, ciclo, timeout e exceções liberam apenas a trava adquirida', () => {
  const {sim,ciclo,ensaio,N,g} = montar();
  sim.usuario.ocupada=true;
  ciclo(); ensaio();
  assert.equal(sim.web.chamadas.length,0);
  assert.equal(sim.usuario.liberacoes,0);
  sim.usuario.ocupada=false;
  sim.web.responder = () => ({...sucesso,tarefas:[tarefa(1)]});
  ensaio();
  assert.deepEqual(sim.web.chamadas.map(c=>c.rota),['reservar']);
  assert.equal(sim.conta.enviados,1);
  sim.web.responder = () => { throw Error('offline'); };
  ciclo();
  assert.equal(sim.usuario.presa,false);
  assert.deepEqual(sim.usuario.esperas,[1000,1000,1000,1000]);
  const pasta = { id:uuid(2),tipo_codigo:'DRIVE.PASTA.CRIAR',payload:{pasta_superior_drive_id:'pasta-ficticia',nome:'Pasta'} };
  sim.trava.ocupada=true;
  assert.equal(N.executar(g,pasta).resultado,'FALHA_REPROCESSAVEL');
  assert.equal(sim.trava.liberacoes,0);
  sim.trava.ocupada=false;
  sim.falhas.criarDepois=1;
  assert.equal(N.executar(g,pasta).resultado,'FALHA_REPROCESSAVEL');
  assert.equal(N.executar(g,pasta).retorno.reaproveitada,true);
  assert.equal(sim.trava.presa,false);
  assert.deepEqual(sim.trava.esperas,[20000,20000,20000]);
  assert.equal(sim.conta.criados,1);
  assert.throws(montar({AMBIENTE:'producao'}).ensaio,/homologação/);
});

test('REV-10 | mover reaproveita a pasta e solta a trava antes de mover', () => {
  const {sim,N,g} = montar();
  const destino = {pasta_superior_drive_id:'pasta-ficticia',pessoa_id:uuid(55),pasta_nome:'Fictícia'};
  const id = g.drive.criarArquivo('pasta-ficticia','x',Buffer.from('x'),{});
  const mover = g.drive.mover;
  let presa;
  g.drive.mover = (...args) => { presa=sim.trava.presa; mover(...args); };
  const t = {tipo_codigo:'DRIVE.ARQUIVO.MOVER',payload:{drive_arquivo_id:id,destino}};
  sim.trava.ocupada=true;
  assert.equal(N.executar(g,t).erro.codigo,'ADAPTADOR_OCUPADO');
  sim.trava.ocupada=false;
  const pasta=N.executar(g,t).retorno.drive_pasta_id;
  assert.equal(presa,false);
  assert.equal(N.executar(g,t).retorno.drive_pasta_id,pasta);
  assert.equal(sim.arquivos.get(id).pai,pasta);
  assert.equal(sim.conta.criados,2);
});

// F-11. Oráculo externo ao adaptador: diário de entregas pelo assunto único,
// callback e hora do envio. O Worker simulado não lê as propriedades do script.
for (const volume of [80,160]) test('F-11 | 60 dias, três offline, ' + volume + ' mensagens/dia', t => {
  const {sim,N,g,logs} = montar();
  const fila=[], entregues=new Set(), confirmacoes=new Map(), incertas=new Set();
  const diaMs=86400000, inicio=Date.UTC(2027,0,1), offline = dia => dia>=42 && dia<=44;
  const bytes = () => [...sim.props].reduce((n,[k,v])=>n+Buffer.byteLength(k+v),0);
  const diarios=[];
  let dia, agora, pico=0, retomada=0, consultas=0, saidas=0;
  g.agora = () => new Date(agora).toISOString();
  g.gmail.enviar = m => {
    saidas++;
    entregues.add(m.assunto);
    if (incertas.has(m.assunto)) throw Error('Gmail sem resposta após entrega');
    return 'g'+m.assunto.padStart(15,'0');
  };
  const chamar = (rota,p) => {
    if (offline(dia)) return null;
    if (rota==='reservar') return {...sucesso,tarefas:fila.splice(0,10)};
    if (rota==='concluir') {
      const numero=Number(p.tarefa_id.slice(-12))-100000;
      if (incertas.has(String(numero))) assert.equal(p.resultado,'INCERTO');
      else {
        assert.equal(p.resultado,'SUCESSO');
        assert.equal(p.retorno.gmail_mensagem_id,'g'+String(numero).padStart(15,'0'));
        assert.equal(confirmacoes.has(chave(numero)),false);
        confirmacoes.set(chave(numero),{hora:agora,id:p.retorno.gmail_mensagem_id});
      }
      return sucesso;
    }
    consultas++;
    return resposta(p,p.marcas.filter(m=>{
      const registro=confirmacoes.get(m.chave);
      return registro && agora-registro.hora>35*diaMs && m.valor==='ENVIADA:'+registro.id;
    }));
  };
  // A fila cresce também nos dias offline. Um disparo por minuto enquanto
  // há trabalho. A limpeza de cada dia antecede a primeira reserva.
  for (dia=1;dia<=60;dia++) {
    for (let i=1;i<=volume;i++) {
      const n=(dia-1)*volume+i;
      const nova=tarefa(n);
      nova.mensagem.assunto=String(n);
      fila.push(nova);
      if ([8,20].includes(dia) && i===1) incertas.add(String(n));
    }
    let ciclos=0;
    do {
      agora=inicio+(dia-1)*diaMs+ciclos*60000;
      N.ciclo(g,chamar,randomUUID);
      pico=Math.max(pico,bytes());
      assert.ok(++ciclos<=100,'fila parou');
    } while (!offline(dia) && fila.length);
    if (dia===45) retomada=ciclos;
    diarios.push(bytes());
    assert.equal(fila.length,offline(dia)?(dia-41)*volume:0);
    for (const n of incertas) assert.equal(sim.props.get(chave(Number(n))),'ENVIANDO');
  }
  assert.equal(saidas,volume*60);
  assert.equal(entregues.size,saidas);
  assert.equal(confirmacoes.size,volume*60-incertas.size);
  assert.equal(logs.includes('ARMAZENAMENTO_CHEIO'),false);
  assert.equal(retomada,4*volume/10);
  assert.equal(diarios[59],diarios[58]);
  // No dia 40 as duas incertezas ainda estão dentro da janela. Depois
  // ficam fora dela, protegidas, e outras duas marcas confirmadas entram.
  assert.equal(diarios[59]-diarios[39],incertas.size*Buffer.byteLength(chave(0)+'ENVIADA:g000000000000000'));
  const limite=inicio+(60-1-35)*diaMs;
  for (const [k,v] of confirmacoes) assert.equal(sim.props.has(k),v.hora>=limite);
  assert.equal(sim.props.size,Object.keys(props).length+1+1+36*volume+incertas.size);
  assert.ok(consultas>0 && pico<480000);
  t.diagnostic(JSON.stringify({volume,entregues:entregues.size,confirmadas:confirmacoes.size,incertas:incertas.size,
    pico_bytes:pico,dia40:diarios[39],dia60:diarios[59],fila_offline:3*volume,ciclos_retomada:retomada,consultas}));
});

test('AT-04A | cinco pessoas, dois arquivos da mesma pessoa, 10 MiB cada e Gmail durante upload', {timeout:60000}, async t => {
  const {Worker} = await import('node:worker_threads');
  const memoria = new SharedArrayBuffer(7*4);
  const x = new Int32Array(memoria); // trava, barreira do teste, cinco contadores de pastas
  const {sim,ciclo} = montar();
  let tentando=0, dentro=0, concluiuDurante=false;
  sim.web.responder = rota => {
    if (rota==='reservar') return {...sucesso,tarefas:[tarefa(800)]};
    concluiuDurante=rota==='concluir' && Atomics.load(x,0)===1;
    return sucesso;
  };
  sim.servicos.LockService.getScriptLock=()=>({tryLock:()=>false});
  const resultados = await Promise.all(Array.from({length:6},(_,indice)=>new Promise((resolve,reject)=>{
    const w = new Worker(new URL('./apoio/frente_a_upload.mjs',import.meta.url),{workerData:{indice,memoria}});
    t.after(()=>w.terminate());
    let final;
    w.on('error',reject);
    w.on('exit',code=>code===0 && final?resolve(final):reject(Error('Upload incompleto '+indice)));
    w.on('message',m=>{
      if (m==='tentando') tentando++;
      else if (m==='entrou') dentro++;
      else final=m;
      if (tentando===6 && dentro===1 && !Atomics.load(x,1)) {
        ciclo();
        Atomics.store(x,1,1);
        Atomics.notify(x,1);
      }
    });
  })));
  assert.ok(concluiuDurante);
  assert.equal(sim.conta.enviados,1);
  assert.equal(dentro,6);
  assert.deepEqual([...x],[0,1,1,1,1,1,1]);
  assert.equal(resultados[0].pasta,resultados[5].pasta);
  assert.equal(new Set(resultados.map(r=>r.doc)).size,6);
  assert.equal(new Set(resultados.map(r=>r.hash)).size,6);
  assert.equal(resultados.reduce((n,r)=>n+r.bytes,0),60*1024*1024);
});
