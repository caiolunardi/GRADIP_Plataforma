// Exercita o doPost e a fachada reais; a conta e o Drive são simulados.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {servicosGoogle,carregarAdaptador} from '../banco/apoio/google_apps.mjs';

const leitura='L'.repeat(43),bytes=Buffer.from('%PDF-1.4\nDocumento sintético da B7');
const hash=b=>createHash('sha256').update(b).digest('hex');
function preparar(){
 const sim=servicosGoogle({props:{WORKER_URL:'https://worker.fixture.invalid',CLIENTE:'ADAPTADOR_WORKSPACE'}});
 sim.arquivos.set('arquivo-ficticio-leitura',{id:'arquivo-ficticio-leitura',bytes});
 sim.web.responder=()=>({resposta:'SUCESSO',resultado:{documento_id:'documento-ficticio',drive_arquivo_id:'arquivo-ficticio-leitura',formato:'PDF',sha256:hash(bytes),tamanho_bytes:bytes.length}});
 const {P}=carregarAdaptador(sim);
 return {sim,post:d=>JSON.parse(P({postData:{contents:JSON.stringify(d)}}).texto)};
}
test('B7: Web App lê somente o arquivo devolvido pela autorização e entrega os bytes com hash sem expor o ID do Drive',()=>{
 const c=preparar(),r=c.post({leitura});assert.equal(r.ok,true);assert.equal(r.documento_id,'documento-ficticio');assert.equal(r.sha256,hash(bytes));assert.equal(r.tamanho_bytes,bytes.length);assert.deepEqual(Buffer.from(r.conteudo_base64,'base64'),bytes);assert.equal(Object.hasOwn(r,'drive_arquivo_id'),false);
 assert.equal(c.sim.web.chamadas.length,1);assert.equal(c.sim.web.chamadas[0].rota,'documentos/ler');assert.equal(c.sim.web.chamadas[0].comToken,true);
});
test('B7: leitura recusada, conteúdo alterado e arquivo acima do limite não entregam bytes',()=>{
 for(const caso of ['sem_autorizacao','conteudo_alterado','arquivo_grande']){
  const c=preparar();if(caso==='sem_autorizacao')c.sim.web.responder=()=>({resposta:'RECUSA',motivo:'LEITURA_INDISPONIVEL'});
  if(caso==='conteudo_alterado')c.sim.arquivos.get('arquivo-ficticio-leitura').bytes=Buffer.from('%PDF-1.4\nOutra versão');
  if(caso==='arquivo_grande')c.sim.arquivos.get('arquivo-ficticio-leitura').bytes=Buffer.alloc(10*1024*1024+1);
  const r=c.post({leitura});assert.equal(r.ok,false,caso);assert.equal(Object.hasOwn(r,'conteudo_base64'),false,caso);
 }
});
test('B7: leitor não aceita referência direta de arquivo nem mistura campos de envio e leitura',()=>{
 for(const d of [{drive_arquivo_id:'arquivo-ficticio-leitura'},{leitura,drive_arquivo_id:'arquivo-ficticio-leitura'},{leitura:'curto'},{}]){
  const c=preparar(),r=c.post(d);assert.equal(r.ok,false);assert.equal(c.sim.web.chamadas.length,0);
 }
});

test('B7-AUD-001: autorização sem tamanho válido, resumo malformado ou tamanho divergente não entrega bytes',()=>{
 for(const dados of [{sha256:'curto'},{tamanho_bytes:null},{tamanho_bytes:0},{tamanho_bytes:bytes.length+1}]){
  const c=preparar();c.sim.web.responder=()=>({resposta:'SUCESSO',resultado:{documento_id:'documento-ficticio',drive_arquivo_id:'arquivo-ficticio-leitura',formato:'PDF',sha256:hash(bytes),tamanho_bytes:bytes.length,...dados}});
  const r=c.post({leitura});assert.equal(r.ok,false,JSON.stringify(dados));assert.equal(Object.hasOwn(r,'conteudo_base64'),false);
 }
});

// Conferência na hora do uso (08/12/2026): arquivo ausente ou na lixeira é
// avisado ao Worker (documentos/ausente) com o mesmo bilhete; falha passageira
// do Drive não marca nada.
test('Leitura: arquivo ausente ou na lixeira avisa o Worker e não entrega bytes; falha passageira não avisa',()=>{
 for(const caso of ['ausente','lixeira','passageira']){
  const c=preparar(),a=c.sim.arquivos.get('arquivo-ficticio-leitura');
  c.sim.web.responder=rota=>rota==='documentos/ausente'?{resposta:'SUCESSO',resultado:{estado:'INDISPONIVEL'}}:{resposta:'SUCESSO',resultado:{documento_id:'documento-ficticio',drive_arquivo_id:'arquivo-ficticio-leitura',formato:'PDF',sha256:hash(bytes),tamanho_bytes:bytes.length}};
  if(caso==='ausente')c.sim.arquivos.delete('arquivo-ficticio-leitura');
  if(caso==='lixeira')a.lixeira=true;
  if(caso==='passageira'){const get=c.sim.servicos.Drive.Files.get;c.sim.servicos.Drive.Files.get=()=>{throw new Error('Rate Limit Exceeded (ficticio)');};c.restaurar=()=>{c.sim.servicos.Drive.Files.get=get;};}
  const r=c.post({leitura});assert.equal(r.ok,false,caso);assert.equal(Object.hasOwn(r,'conteudo_base64'),false,caso);
  const avisos=c.sim.web.chamadas.filter(x=>x.rota==='documentos/ausente');
  if(caso==='passageira'){assert.equal(avisos.length,0);assert.equal(r.erro,'LEITURA_INDISPONIVEL');continue;}
  assert.equal(r.erro,'ARQUIVO_AUSENTE',caso);assert.equal(avisos.length,1,caso);
  assert.deepEqual(Object.keys(avisos[0].corpo).sort(),['codigo','execucao_id','leitura']);assert.equal(avisos[0].corpo.leitura,leitura);
  assert.equal(avisos[0].corpo.codigo,caso==='ausente'?'ARQUIVO_AUSENTE':'ARQUIVO_NA_LIXEIRA');assert.equal(avisos[0].comToken,true);
 }
});
