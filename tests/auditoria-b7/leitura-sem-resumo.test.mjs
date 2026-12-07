// Auditoria B7: a fachada real do Web App só devolve bytes quando o
// Worker autorizou e o resumo confere. Drive simulado; nenhum serviço Google.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {servicosGoogle,carregarAdaptador} from '../banco/apoio/google_apps.mjs';

const leitura='L'.repeat(43);
const bytes=Buffer.from('%PDF-1.4\nDocumento ficticio da auditoria');
const hash=b=>createHash('sha256').update(b).digest('hex');

function preparar(resultado){
 const sim=servicosGoogle({props:{WORKER_URL:'https://worker.fixture.invalid',CLIENTE:'ADAPTADOR_WORKSPACE'}});
 sim.arquivos.set('arquivo-ficticio-auditoria',{id:'arquivo-ficticio-auditoria',bytes});
 sim.web.responder=()=>({resposta:'SUCESSO',resultado});
 const {P}=carregarAdaptador(sim);
 return {sim,post:d=>JSON.parse(P({postData:{contents:JSON.stringify(d)}}).texto)};
}

test('auditoria: leitura com resumo conferido entrega os bytes e não o identificador do arquivo',()=>{
 const c=preparar({documento_id:'documento-ficticio',drive_arquivo_id:'arquivo-ficticio-auditoria',formato:'PDF',sha256:hash(bytes),tamanho_bytes:bytes.length});
 const r=c.post({leitura});
 assert.equal(r.ok,true);
 assert.deepEqual(Buffer.from(r.conteudo_base64,'base64'),bytes);
 assert.equal(Object.hasOwn(r,'drive_arquivo_id'),false);
});

test('auditoria: resumo divergente não entrega bytes',()=>{
 const c=preparar({documento_id:'documento-ficticio',drive_arquivo_id:'arquivo-ficticio-auditoria',formato:'PDF',sha256:'ab'.repeat(32),tamanho_bytes:bytes.length});
 const r=c.post({leitura});
 assert.equal(r.ok,false);
 assert.equal(Object.hasOwn(r,'conteudo_base64'),false);
});

test('auditoria: autorização sem resumo não entrega bytes',()=>{
 for(const sha of [null,undefined,'']){
  const c=preparar({documento_id:'documento-ficticio',drive_arquivo_id:'arquivo-ficticio-auditoria',formato:'PDF',sha256:sha,tamanho_bytes:bytes.length});
  const r=c.post({leitura});
  assert.equal(r.ok,false,JSON.stringify({sha,r}));
  assert.equal(Object.hasOwn(r,'conteudo_base64'),false);
 }
});

test('auditoria: o corpo não escolhe o arquivo; identificador solto não é lido',()=>{
 const c=preparar({documento_id:'documento-ficticio',drive_arquivo_id:'arquivo-ficticio-auditoria',formato:'PDF',sha256:hash(bytes),tamanho_bytes:bytes.length});
 const r=c.post({drive_arquivo_id:'arquivo-ficticio-auditoria',leitura});
 assert.equal(r.ok,false);
 assert.equal(c.sim.web.chamadas.length,0);
});
