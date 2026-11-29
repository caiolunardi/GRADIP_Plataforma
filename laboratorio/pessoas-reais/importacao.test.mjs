import {test} from 'node:test';
const agora='2026-11-29T12:00:00.000Z';
import assert from 'node:assert/strict';
import {novoBanco} from '../../tests/banco/apoio/d1_local.mjs';
import {sqlCadastro,sqlConfirmacao} from '../trt-demo/cadastro-google.mjs';
import {sqlVinculoAdministrador} from '../trt-demo/pessoas-admin.mjs';
import {planejar,validarLote,montarCarga,sqlInicio,sqlFecho,sqlLimpeza,conferirCarga,TABELAS_RETRATO,MESTRE,hash,idEstavel} from './importacao.mjs';
import {fixture,cadastroFicticio,loteFicticio} from './fixture-local.mjs';
test('Importação: atualiza mestre sem trocar identidade, preserva conflitos, retoma e não repete após fecho',async t=>{
 const b=await novoBanco();t.after(()=>b.fechar());const f=await fixture(b),lote=structuredClone(loteFicticio);lote.setores.push({sigla:'DFT',nome:'Departamento Fictício',tipo:'DEPARTAMENTO',emails:[]});const p=planejar(lote,await f.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(loteFicticio))});await f.run(sqlInicio(p));await f.run(sqlLimpeza(p));const carga=montarCarga(p);await f.run(carga.slice(0,12));await f.run(carga);assert.deepEqual(conferirCarga(p,await f.retrato()),{pessoas:3,vinculos:3,setores:2,caixas:1,pastas:3});assert.equal((await b.db.prepare('SELECT count(*) n FROM ace_atribuicoes WHERE revogada_em IS NULL').first()).n,1);await f.run(sqlFecho(p));
 await b.db.prepare("UPDATE pes_pessoas SET nome='Edição posterior' WHERE numero_usp='000002'").run();await f.run(carga);assert.equal((await b.db.prepare("SELECT nome FROM pes_pessoas WHERE numero_usp='000002'").first()).nome,'Edição posterior');assert.deepEqual((await b.db.prepare('PRAGMA foreign_key_check').all()).results,[]);
});
test('Importação: alvos ambíguos, dados inválidos e cadastro desconhecido param antes de montar escrita',async t=>{
 assert.throws(()=>validarLote({...loteFicticio,pessoas:[...loteFicticio.pessoas,loteFicticio.pessoas[0]]}),/PESSOA_INVALIDA/);
 const b=await novoBanco();t.after(()=>b.fechar());const f=await fixture(b);await f.run([`INSERT INTO pes_pessoas(id,nome,nome_normalizado,numero_usp,origem,criada_em,atualizada_em) VALUES('${idEstavel('unknown')}','Outra pessoa','outra pessoa','98765','EQUIPE','${agora}','${agora}')`]);assert.throws(()=>planejar(loteFicticio,{...Object.fromEntries(TABELAS_RETRATO.map(k=>[k,[]])),ace_mestres:[]},{emailMestre:cadastroFicticio.email,loteHash:hash('a')}),/MESTRE/);
 const r=await f.retrato();assert.throws(()=>planejar(loteFicticio,r,{emailMestre:cadastroFicticio.email,loteHash:hash('a')}),/NAO_CLASSIFICADO/);assert.equal((await b.db.prepare('SELECT count(*) n FROM pes_importacoes').first()).n,0);
});
test('Importação: remove contatos de persona fictícia e arquiva seu ator sem apagar auditoria',async t=>{
 const b=await novoBanco();t.after(()=>b.fechar());const f=await fixture(b),fake=idEstavel('persona-antiga'),evento=idEstavel('evento-antigo');await f.run([`INSERT INTO pes_pessoas(id,nome,nome_normalizado,numero_usp,origem,criada_em,atualizada_em) VALUES('${fake}','Persona Fictícia','persona ficticia','999999','EQUIPE','${agora}','${agora}')`,`INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES('persona@exemplo.invalid','${fake}','OUTRO',1,'EQUIPE','${agora}')`,`INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,ator_pessoa_id,canal) VALUES('${evento}','${agora}','PES.PESSOA.SALVAR','SUCESSO','${fake}','MIGRACAO')`]);
 const p=planejar(loteFicticio,await f.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash('fixture-arquivo')});assert.deepEqual(p.excluidas,[fake]);await f.run(sqlInicio(p));await f.run(sqlLimpeza(p));await f.run(montarCarga(p));conferirCarga(p,await f.retrato());assert.ok((await b.db.prepare('SELECT arquivada_em FROM pes_pessoas WHERE id=?1').bind(fake).first()).arquivada_em);assert.equal((await b.db.prepare('SELECT count(*) n FROM pes_emails WHERE pessoa_id=?1').bind(fake).first()).n,0);assert.equal((await b.db.prepare('SELECT count(*) n FROM aud_eventos WHERE execucao_id=?1').bind(evento).first()).n,1);assert.deepEqual((await b.db.prepare('PRAGMA foreign_key_check').all()).results,[]);
});
