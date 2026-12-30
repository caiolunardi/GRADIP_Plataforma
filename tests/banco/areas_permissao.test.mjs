import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario,P,I,S,UNIDADE,uuid,um,sql,AGORA,ENV_TESTE} from './apoio/cenario.mjs';
import {MENUS_PORTAL} from '../../shared/portal-acessos.mjs';
let n=770000;const novo=()=>uuid(++n);
async function criar(t){const c=await cenario({env:{...ENV_TESTE}});t.after(()=>c.fechar());
 await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id IN (?1,?2)").bind(S.GESTOR,S.EQUIPE).run();
 for(const p of [P.GESTOR,P.EQUIPE])await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,cargo,origem,registrado_em) VALUES (?1,?2,'SERVIDOR',?3,'Cargo fictício','EQUIPE',?4)").bind(novo(),p,UNIDADE,AGORA).run();
 await c.db.prepare('INSERT INTO ace_mestres VALUES (?1,?2,?3)').bind(P.GESTOR,I.GESTOR,AGORA).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'ace','ADMINISTRADOR',?3,?3,?2)").bind(novo(),P.EQUIPE,AGORA).run();
 c.chamar=(op,d={},quem=c.quem.gestor,exec=novo())=>c.servico.alterar(op,{identidade:quem,execucao_id:exec,dados:d});return c;}
const passou=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
const nomes=r=>r.areas.map(a=>a.nome);

test('Áreas de permissão: quatro áreas iniciais cobrem os 20 menus da ficha, sem auditoria (menu de 10/12/2026 e “Outros assuntos”)',async t=>{
 const c=await criar(t),r=passou(await c.chamar('ACE.AREAS.CONSULTAR'));
 assert.deepEqual(nomes(r),['Atendimento aos alunos','Currículo e grade','Financeiro','Administração']);
 const menus=r.areas.flatMap(a=>a.menus),esperados=MENUS_PORTAL.map(m=>m.id).filter(id=>id!=='auditoria');
 assert.equal(menus.length,20);assert.deepEqual([...menus].sort(),[...esperados].sort());
 assert.deepEqual(r.areas[1].menus,['estrutura','regras-curriculares','fluxo-grade-docente','fluxo-grade','fluxo-grade-consolidacao','grade']);
});

test('Áreas de permissão: criar, mover menu entre áreas, renomear, ordenar e excluir sem mexer em acesso',async t=>{
 const c=await criar(t),antes=await sql(c.db,'SELECT * FROM ace_atribuicoes ORDER BY id'),portal=await sql(c.db,'SELECT * FROM ace_portal_acessos ORDER BY id');
 const id=novo();let r=passou(await c.chamar('ACE.AREA.SALVAR',{id,versao:0,nome:'Secretarias',menus:['fluxo-grade','grade']}));
 const nova=r.areas.find(a=>a.id===id);assert.deepEqual(nova.menus,['fluxo-grade','grade']);assert.equal(nova.ordem,4);
 const curr=r.areas.find(a=>a.nome==='Currículo e grade');assert.ok(!curr.menus.includes('grade')&&!curr.menus.includes('fluxo-grade'),'menu sai da área anterior');
 r=passou(await c.chamar('ACE.AREA.SALVAR',{id,versao:1,nome:'Secretarias de departamento',menus:['fluxo-grade']}));
 assert.deepEqual(r.areas.find(a=>a.id===id).menus,['fluxo-grade']);assert.equal((await um(c.db,"SELECT area_id FROM ace_areas_permissao_menus WHERE menu_id='grade'")).area_id,null,'desmarcado vai para Sem área');
 assert.equal((await c.chamar('ACE.AREA.SALVAR',{id,versao:1,nome:'Outra',menus:[]})).motivo,'VERSAO_SUPERADA');
 assert.equal((await c.chamar('ACE.AREA.SALVAR',{id:novo(),versao:0,nome:'financeiro',menus:[]})).motivo,'AREA_NOME_EM_USO');
 for(const d of [{nome:' x',menus:[]},{nome:'Ok',menus:['auditoria']},{nome:'Ok',menus:['pessoas','pessoas']},{nome:'Ok',menus:['inexistente']}])assert.notEqual((await c.chamar('ACE.AREA.SALVAR',{id:novo(),versao:0,...d})).resposta,'SUCESSO');
 const ordem=[...r.areas].reverse().map(a=>a.id);r=passou(await c.chamar('ACE.AREAS.ORDENAR',{ids:ordem}));assert.deepEqual(r.areas.map(a=>a.id),ordem);
 assert.equal((await c.chamar('ACE.AREAS.ORDENAR',{ids:ordem.slice(1)})).motivo,'VERSAO_SUPERADA');
 const fin=r.areas.find(a=>a.nome==='Financeiro');r=passou(await c.chamar('ACE.AREA.EXCLUIR',{id:fin.id,versao:fin.versao}));
 assert.ok(!r.areas.some(a=>a.id===fin.id));assert.equal((await um(c.db,"SELECT count(*) n FROM ace_areas_permissao_menus WHERE menu_id IN ('painel-financeiro','financeiro') AND area_id IS NULL")).n,2);
 assert.ok((await um(c.db,'SELECT excluida_em FROM ace_areas_permissao WHERE id=?1',fin.id)).excluida_em,'área excluída fica marcada, não apagada');
 passou(await c.chamar('ACE.AREA.SALVAR',{id:novo(),versao:0,nome:'Financeiro',menus:['financeiro']}));
 assert.deepEqual(await sql(c.db,'SELECT * FROM ace_atribuicoes ORDER BY id'),antes);assert.deepEqual(await sql(c.db,'SELECT * FROM ace_portal_acessos ORDER BY id'),portal);
 assert.ok((await um(c.db,"SELECT count(*) n FROM aud_alteracoes WHERE tabela='ace_areas_permissao_menus' AND campo='area_id'")).n>=4);
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('Áreas de permissão: só o mestre consulta e altera',async t=>{
 const c=await criar(t);
 for(const [op,d] of [['ACE.AREAS.CONSULTAR',{}],['ACE.AREA.SALVAR',{id:novo(),versao:0,nome:'Indevida',menus:[]}]])assert.notEqual((await c.chamar(op,d,c.quem.equipe)).resposta,'SUCESSO');
 assert.notEqual((await c.chamar('ACE.AREAS.CONSULTAR',{},c.quem.aluno)).resposta,'SUCESSO');
});
