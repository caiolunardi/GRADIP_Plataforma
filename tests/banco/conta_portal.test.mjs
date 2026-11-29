import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenarioP3,entrar,pedir,ORIGEM_ALUNO,ORIGEM_EQUIPE} from './apoio/p3.mjs';
import {I,P,sql} from './apoio/cenario.mjs';
async function criar(t){const c=await cenarioP3();t.after(()=>c.fechar());c.ler=(cookie,origem=ORIGEM_EQUIPE,corpo={})=>pedir(c.api,'POST','/api/sessao/consultar',{corpo,cookie,origem});return c;}
test('Conta: consulta somente a própria identidade e não aceita alvo fornecido pelo navegador',async t=>{
 const c=await criar(t);assert.equal((await c.ler()).status,401);
 const a=await entrar(c,{sub:'sub-ficticio-1',email:'um@exemplo.invalid'},{origem:ORIGEM_ALUNO});const b=await entrar(c,{sub:'sub-ficticio-2',email:'dois@exemplo.invalid'});
 const um=await c.ler(a.enviar,ORIGEM_ALUNO),dois=await c.ler(b.enviar);assert.equal(um.status,200);assert.equal(dois.status,200);assert.equal(um.corpo.conta.email,'um@exemplo.invalid');assert.equal(dois.corpo.conta.email,'dois@exemplo.invalid');assert.deepEqual(um.corpo.conta.acessos,[]);assert.ok(dois.corpo.conta.acessos.some(a=>a.modulo==='pes'));
 for(const field of ['token','sujeito','bloqueio','credencial'])assert.ok(!JSON.stringify(um.corpo).includes(field));
 assert.equal((await c.ler(a.enviar,ORIGEM_ALUNO,{pessoa_id:P.EQUIPE})).status,400);assert.equal((await c.ler(a.enviar)).status,403);
 assert.equal((await c.ler(b.enviar,'https://intrusa.invalid')).status,403);assert.equal((await pedir(c.api,'POST','/api/sessao/consultar',{cookie:b.enviar,corpo:{},semCsrf:true})).status,403);
});
test('Conta: sessão revogada, vencida ou bloqueada não devolve identificação nem acessos',async t=>{
 const c=await criar(t),a=await entrar(c,{sub:'sub-ficticio-2',email:'dois@exemplo.invalid'});
 await c.db.prepare("UPDATE ace_identidades SET vinculacao='AUTOMATICA' WHERE id=?1").bind(I.EQUIPE).run();const auto=await c.ler(a.enviar);assert.equal(auto.status,200);assert.deepEqual(auto.corpo.conta.acessos,[]);
 await c.db.prepare("UPDATE ace_sessoes SET encerrada_em='2027-03-01T12:00:00.000Z',motivo_encerramento='REVOGACAO' WHERE identidade_id=?1").bind(I.EQUIPE).run();const revogada=await c.ler(a.enviar);assert.equal(revogada.status,401);assert.equal(revogada.corpo.conta,undefined);
 const b=await entrar(c,{sub:'sub-ficticio-1',email:'um@exemplo.invalid'},{origem:ORIGEM_ALUNO});await c.mover('2027-03-02T12:01:00.000Z');const expirada=await c.ler(b.enviar,ORIGEM_ALUNO);assert.equal(expirada.status,401);assert.equal(expirada.corpo.conta,undefined);
 const d=await entrar(c,{sub:'sub-ficticio-1',email:'um@exemplo.invalid'},{origem:ORIGEM_ALUNO});assert.equal(d.status,200);await c.db.prepare("UPDATE ace_identidades SET bloqueada_em='2027-03-02T12:01:00.000Z',bloqueio_motivo='TESTE' WHERE id=?1").bind(I.ALUNO).run();const bloqueada=await c.ler(d.enviar,ORIGEM_ALUNO);assert.equal(bloqueada.status,401);assert.equal(bloqueada.corpo.conta,undefined);
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});
