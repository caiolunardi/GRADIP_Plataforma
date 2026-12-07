// Conta de setor (secretaria) no portal real com LOGIN_EMAIL_ALTERNATIVO=1.
// O #83 levou todo login @usp.br da base real para a rota CADASTRO, que só
// admitia pessoa com contato atual: a conta de setor deixou de entrar.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {novoBanco} from '../../tests/banco/apoio/d1_local.mjs';
import {fixtureGoogle} from '../../tests/trt/piloto-google-fixture.mjs';
import {criarDemonstracao,MARCA_REAL} from '../trt-demo/worker.mjs';
import {fixture,loteFicticio,cadastroFicticio} from './fixture-local.mjs';
import {planejar,hash,sqlInicio,sqlLimpeza,montarCarga,sqlFecho} from './importacao.mjs';

test('Login de setor no portal real: conta do setor entra na equipe; setor encerrado e outro sujeito não',{timeout:120000},async t=>{
 const banco=await novoBanco();t.after(()=>banco.fechar());const db=banco.db,g=await fixtureGoogle(),z=await fixture({db}),lote=structuredClone(loteFicticio);
 const plano=planejar(lote,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(lote))});await z.run(sqlInicio(plano));await z.run(sqlLimpeza(plano));await z.run(montarCarga(plano));await z.run(sqlFecho(plano));
 const env={AMBIENTE:MARCA_REAL,PORTAL_REAL:'1',LOGIN_EMAIL_ALTERNATIVO:'1',PESSOAS_ATIVO:'1',GOOGLE_CLIENTES:cadastroFicticio.google_client_id,PILOTO_CONTAS:cadastroFicticio.email,DOMINIOS_PERMITIDOS:'usp.br',IMPRESSAO_CHAVE:'chave-exclusiva-da-fixture-local-0000000000000',BANCO:db};const worker=criarDemonstracao({buscarChaves:g.g.buscar});
 const login=async(email,sub)=>{const host='https://equipe.fixture.invalid';const r=await worker.fetch(new Request(host+'/api/sessao',{method:'POST',headers:{origin:host,'content-type':'application/json','x-gradip-requisicao':'1'},body:JSON.stringify({credencial:await g.token({aud:cadastroFicticio.google_client_id,email,sub,hd:'usp.br'})})}),{...env,DEMO_PORTAL:'EQUIPE'});return {status:r.status,json:await r.json()};};
 const setor=await db.prepare("SELECT c.unidade_id FROM ins_contatos_setor c WHERE c.email='setor.ensaio@usp.br'").first();assert.ok(setor?.unidade_id);
 const r=await login('setor.ensaio@usp.br','setor-local');assert.equal(r.status,200,JSON.stringify(r.json));
 const i=await db.prepare("SELECT pessoa_id,unidade_id,vinculacao FROM ace_identidades WHERE sujeito='setor-local'").first();assert.deepEqual({...i},{pessoa_id:null,unidade_id:setor.unidade_id,vinculacao:'AUTOMATICA'});
 assert.equal((await login('setor.ensaio@usp.br','setor-local')).status,200,'segundo login da mesma conta');
 // Outro sujeito com o mesmo e-mail não herda a conta do setor.
 assert.notEqual((await login('setor.ensaio@usp.br','outro-sujeito')).status,200);
 // Setor encerrado não abre sessão.
 await db.prepare("UPDATE ins_unidades SET encerrada_em='2026-01-02' WHERE id=?1").bind(setor.unidade_id).run();
 assert.notEqual((await login('setor.ensaio@usp.br','setor-local')).status,200);
 // E-mail fora do cadastro e fora dos setores continua recusado.
 assert.notEqual((await login('fora.da.base@usp.br','fora-local')).status,200);
});
