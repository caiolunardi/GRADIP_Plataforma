import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario,P,I,S,UNIDADE,AGORA,uuid,um} from './apoio/cenario.mjs';
import {ENV_TESTE} from './apoio/cenario.mjs';
let n=700000;const novo=()=>uuid(++n);
async function criar(t){const c=await cenario({env:{...ENV_TESTE,PORTAL_REAL:'1'}});t.after(()=>c.fechar());
 await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id IN (?1,?2,?3)").bind(S.EQUIPE,S.GESTOR,S.LEITOR).run();
 await c.db.prepare('INSERT INTO ace_mestres VALUES(?1,?2,?3)').bind(P.GESTOR,I.GESTOR,AGORA).run();
 for(const p of [P.EQUIPE,P.LEITOR,P.GESTOR])await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,'SERVIDOR',?3,'EQUIPE',?4)").bind(novo(),p,UNIDADE,AGORA).run();
 c.op=(codigo,quem,dados,exec=novo())=>c.servico.alterar(codigo,{identidade:quem,execucao_id:exec,dados});
 c.config=(id,tipo,regras,versao=0,quem=c.quem.gestor)=>c.op('ACE.PORTAL.CONFIGURAR',quem,{id,tipo,regras,versao,config_nova_id:novo()});return c;}
test('Portal real: regra ausente nega, setor é herdado e negativa pessoal prevalece',async t=>{const c=await criar(t);
 assert.equal((await c.op('PES.FICHA.ABRIR',c.quem.equipe,{id:P.EQUIPE})).resposta,'NEGADO');
 const a=await c.config(UNIDADE,'SETOR',{pessoas:1});assert.equal(a.resposta,'SUCESSO',JSON.stringify(a));
 // Configuração revoga a sessão antiga; a sessão renovada representa o próximo login.
 await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=NULL,motivo_encerramento=NULL WHERE identidade_id=?1").bind(I.LEITOR).run();
 const b=await c.op('PES.FICHA.ABRIR',c.quem.leitor,{id:P.LEITOR});assert.equal(b.resposta,'SUCESSO',JSON.stringify(b));
 const deny=await c.config(P.LEITOR,'PESSOA',{pessoas:0});assert.equal(deny.resposta,'SUCESSO',JSON.stringify(deny));
 await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=NULL,motivo_encerramento=NULL WHERE identidade_id=?1").bind(I.LEITOR).run();
 assert.equal((await c.op('PES.FICHA.ABRIR',c.quem.leitor,{id:P.LEITOR})).resposta,'NEGADO');
});
test('Portal real: somente consulta não escreve; chave de seção é recusada desde 10/12/2026; mestre não perde acesso',async t=>{const c=await criar(t);
 const a=await c.config(P.LEITOR,'PESSOA',{pessoas:1});assert.equal(a.resposta,'SUCESSO',JSON.stringify(a));
 await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=NULL,motivo_encerramento=NULL WHERE identidade_id=?1").bind(I.LEITOR).run();
 const d={id:novo(),nome:'Pessoa Nova Fictícia',numero_usp:'00111222'};const w=await c.op('PES.PESSOA.SALVAR',c.quem.leitor,d);assert.equal(w.resposta,'NEGADO');assert.equal(await um(c.db,'SELECT id FROM pes_pessoas WHERE id=?1',d.id),null);
 assert.equal((await c.config(P.LEITOR,'PESSOA',{pessoas:2,'secao:atendimento':0},1)).motivo,'CAMPO_INVALIDO','a seção só agrupa: não é regra');
 const zero=await c.config(P.LEITOR,'PESSOA',{pessoas:0},1);assert.equal(zero.resposta,'SUCESSO',JSON.stringify(zero));
 await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=NULL,motivo_encerramento=NULL WHERE identidade_id=?1").bind(I.LEITOR).run();assert.equal((await c.op('PES.FICHA.ABRIR',c.quem.leitor,{id:P.LEITOR})).resposta,'NEGADO');
 assert.equal((await c.config(P.GESTOR,'PESSOA',{pessoas:0})).motivo,'MESTRE_PROTEGIDO');
 assert.equal((await c.op('ACE.PORTAL.CONSULTAR',c.quem.gestor,{id:P.LEITOR,tipo:'PESSOA'})).resposta,'SUCESSO');
});
test('Portal real: alteração de regras após preparar impede escrita no batch, com autoria e versão',async t=>{const c=await criar(t);
 assert.equal((await c.config(P.LEITOR,'PESSOA',{pessoas:2})).resposta,'SUCESSO');await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=NULL,motivo_encerramento=NULL WHERE identidade_id=?1").bind(I.LEITOR).run();
 const id=novo(),r=await c.servico.preparar('PES.PESSOA.SALVAR',{identidade:c.quem.leitor,execucao_id:novo(),dados:{id,nome:'Corrida Fictícia'}});assert.equal(r.resposta,'NEGADO');assert.equal(r.motivo,'SOMENTE_MESTRE');
 assert.equal((await c.config(P.LEITOR,'PESSOA',{pessoas:0},1)).resposta,'SUCESSO');
 await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=NULL,motivo_encerramento=NULL WHERE identidade_id=?1").bind(I.LEITOR).run();
 assert.equal(await um(c.db,'SELECT id FROM pes_pessoas WHERE id=?1',id),null);
 assert.equal((await c.config(P.LEITOR,'PESSOA',{pessoas:2},1)).motivo,'VERSAO_SUPERADA');
 const cfg=await um(c.db,'SELECT versao,atualizada_por_pessoa_id FROM ace_portal_acessos WHERE pessoa_id=?1',P.LEITOR);assert.equal(cfg.versao,2);assert.equal(cfg.atualizada_por_pessoa_id,P.GESTOR);
});
test('Portal real: não mestre não configura, aluno não recebe perfil e regra desconhecida é rejeitada',async t=>{const c=await criar(t);
 assert.equal((await c.config(P.LEITOR,'PESSOA',{pessoas:2},0,c.quem.equipe)).resposta,'NEGADO');
 assert.equal((await c.config(P.ALUNO,'PESSOA',{pessoas:2})).motivo,'DESTINO_INEXISTENTE');
 assert.equal((await c.config(P.LEITOR,'PESSOA',{recurso_inventado:2})).motivo,'CAMPO_INVALIDO');
 assert.equal((await c.config(P.LEITOR,'PESSOA',{pessoas:3})).motivo,'CAMPO_INVALIDO');
 assert.deepEqual((await c.db.prepare('PRAGMA foreign_key_check').all()).results,[]);
});
// Desde o #83 a escrita em Pessoas é só do mestre, e o teste acima deixou de
// alcançar a guarda do portal dentro do batch. Este refaz a corrida com uma
// escrita que o não mestre pode preparar: Disciplinas no nível 2.
test('Portal real: regra retirada depois de preparar impede a escrita de disciplina (menu da Estrutura) no batch',async t=>{
 const c=await cenario({env:{...ENV_TESTE,PORTAL_REAL:'1',MODULOS_HABILITADOS:ENV_TESTE.MODULOS_HABILITADOS+',ec'}});t.after(()=>c.fechar());
 await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id IN (?1,?2,?3)").bind(S.EQUIPE,S.GESTOR,S.LEITOR).run();
 await c.db.prepare('INSERT INTO ace_mestres VALUES(?1,?2,?3)').bind(P.GESTOR,I.GESTOR,AGORA).run();
 for(const p of [P.EQUIPE,P.LEITOR,P.GESTOR])await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,'SERVIDOR',?3,'EQUIPE',?4)").bind(novo(),p,UNIDADE,AGORA).run();
 const config=(regras,versao)=>c.servico.alterar('ACE.PORTAL.CONFIGURAR',{identidade:c.quem.gestor,execucao_id:novo(),dados:{id:P.LEITOR,tipo:'PESSOA',regras,versao,config_nova_id:novo()}});
 const reabrir=()=>c.db.prepare("UPDATE ace_sessoes SET encerrada_em=NULL,motivo_encerramento=NULL WHERE identidade_id=?1").bind(I.LEITOR).run();
 assert.equal((await config({estrutura:2},0)).resposta,'SUCESSO');await reabrir();
 const d={id:'disc_'+novo(),versao:0,codigo:'PSA9701',nome:'Disciplina Fictícia da Corrida',universo:'IP',departamento:'PSA',creditos_aula:4,creditos_trabalho:1,situacao:'ATIVA',link_jupiter:null,codigos_anteriores:[]};
 const r=await c.servico.preparar('EC.DISCIPLINA.SALVAR',{identidade:c.quem.leitor,execucao_id:novo(),dados:d});assert.ok(r.plano,JSON.stringify(r));
 assert.equal((await config({estrutura:0},1)).resposta,'SUCESSO');
 // Reabrir a sessão isola a guarda do portal: a revogação da sessão não é o que nega aqui.
 await reabrir();
 const x=await c.servico.executar(r.plano);assert.equal(x.resposta,'NEGADO',JSON.stringify(x));
 assert.equal(await um(c.db,'SELECT id FROM ec_disciplinas WHERE id=?1',d.id),null);
});
