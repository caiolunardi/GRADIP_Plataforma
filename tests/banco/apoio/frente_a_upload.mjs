// Cada thread entra pelo doPost com bytes distintos. A trava e o índice de
// pastas são compartilhados. As chamadas síncronas não usam rede.
import { parentPort, workerData } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { servicosGoogle, carregarAdaptador } from './google_apps.mjs';

const { indice, memoria } = workerData;
const x = new Int32Array(memoria);
const pessoa = indice % 5;
const sim = servicosGoogle({props:{ENVIO_DIRETO:'ABERTO',WORKER_URL:'https://equipe.exemplo.invalid',CLIENTE:'ADAPTADOR_WORKSPACE'}});
const { Drive, Utilities, LockService } = sim.servicos;
const bytes = Buffer.alloc(10*1024*1024,indice);
bytes.write('%PDF-1.4');
const sha = b => createHash('sha256').update(b).digest('hex');
const hash = sha(bytes);
const doc = 'doc-'+indice;
const destino = { pessoa_id:'pessoa-'+pessoa, pasta_nome:'Pasta '+pessoa, pasta_superior_drive_id:'pasta-ficticia' };
const pasta = 'pasta-ficticia-'+pessoa;
// Byte[] em buffers para não alocar seis vetores JS com 10 milhões de números.
Utilities.base64Decode = s => Buffer.from(s,'base64');
Utilities.computeDigest = (_,b) => Array.from(createHash('sha256').update(b).digest());
Utilities.newBlob = b => ({bytes:Buffer.from(b)});
sim.servicos.DriveApp.getFileById = id => ({getBlob:()=>({getBytes:()=>sim.arquivos.get(id).bytes})});

let tentativas=0, liberacoes=0;
LockService.getScriptLock = () => ({
  tryLock(ms) {
    assert.equal(ms,20000);
    assert.equal(++tentativas,1,'aquisição reentrante');
    const fim = Date.now()+ms;
    parentPort.postMessage('tentando');
    while (Atomics.compareExchange(x,0,0,1)!==0) {
      if (Atomics.wait(x,0,1,Math.max(0,fim-Date.now()))==='timed-out') return false;
    }
    // A primeira entrada só prossegue após o ciclo de e-mail do teste.
    parentPort.postMessage('entrou');
    if (Atomics.wait(x,1,0,20000)==='timed-out') throw Error('barreira');
    return true;
  },
  releaseLock() {
    assert.equal(Atomics.exchange(x,0,0),1);
    liberacoes++;
    Atomics.notify(x,0,1);
  },
});
const {list,create} = Drive.Files;
Drive.Files.list = op => op.q.includes("key='gradipPessoa'") ?
  {files:Atomics.load(x,2+pessoa)?[{id:pasta}]:[]} : list(op);
Drive.Files.create = (meta,blob) => {
  assert.equal(Atomics.load(x,0),1);
  if (meta.appProperties.gradipPessoa) {
    assert.equal(meta.appProperties.gradipPessoa,destino.pessoa_id);
    Atomics.add(x,2+pessoa,1);
    return {id:pasta};
  }
  assert.equal(meta.parents[0],pasta);
  assert.equal(meta.appProperties.gradipDocumento,doc);
  return create(meta,blob);
};
sim.web.responder = rota => rota==='bilhetes/usar' ? {resposta:'SUCESSO',resultado:{
  documento_id:doc,transferencia_id:'transf-'+indice,formato:'PDF',tamanho_bytes:bytes.length,sha256:hash,nome_arquivo:'x.pdf',destino,
}} : {resposta:'SUCESSO'};
const { P } = carregarAdaptador(sim);
const contents = JSON.stringify({bilhete:String(indice).repeat(43),conteudo_base64:bytes.toString('base64')});
const r = JSON.parse(P({postData:{type:'text/plain',contents}}).texto);
assert.equal(r.ok,true);
assert.equal(r.documento_id,doc);
assert.equal(liberacoes,1);
assert.equal(sim.conta.criados,1);
assert.deepEqual(sim.web.chamadas.map(c=>c.rota),['bilhetes/usar','bilhetes/concluir']);
const fim = sim.web.chamadas[1].corpo;
assert.equal(fim.sha256,hash);
assert.equal(fim.drive_pasta_id,pasta);
assert.equal(sha(sim.arquivos.get(fim.drive_arquivo_id).bytes),hash);
parentPort.postMessage({doc,hash,pasta,bytes:bytes.length});
