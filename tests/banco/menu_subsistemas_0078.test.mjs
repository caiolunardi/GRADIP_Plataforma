// Migration 0078 (menu dos servidores reorganizado, 10/12/2026): o limite
// das seções antigas vai para dentro dos menus e ninguém ganha nem perde
// acesso; a Estrutura curricular fica com o maior entre ela e o Catálogo.
// Regras sorteadas, aplicadas no esquema da 0077 (com chaves "secao:"), e
// conferidas conta por conta pelo cálculo de laboratorio/pessoas-reais.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cenario,P,UNIDADE,uuid,sql,AGORA} from './apoio/cenario.mjs';
import {dividirSql} from '../../docs/banco/ensaios/p1-local/sql.mjs';
import {SECOES_ATE_0077,lerBase,acessosEfetivos,diferencasDeAcesso} from '../../laboratorio/pessoas-reais/acessos-efetivos.mjs';
import {MENUS_PORTAL,RECURSOS_PORTAL} from '../../shared/portal-acessos.mjs';

const MIGRATION=readFileSync(new URL('../../migrations/0078_ace_menu_subsistemas.sql',import.meta.url),'utf8');
// Só o corpo: o registro em sis_migracoes_registro já entrou no cenário.
const CORPO=dividirSql(MIGRATION).filter(s=>!/sis_migracoes_registro/.test(s));
let n=780000;const novo=()=>uuid(++n);

// Gerador simples e reprodutível.
function sorteio(semente){let x=semente>>>0||1;return ()=>{x^=x<<13;x>>>=0;x^=x>>17;x^=x<<5;x>>>=0;return x/4294967296;};}
function regrasSorteadas(r){
 const chaves=[...Object.keys(SECOES_ATE_0077).map(s=>'secao:'+s),...Object.values(SECOES_ATE_0077).flat()];
 return Object.fromEntries(chaves.filter(()=>r()<0.35).map(k=>[k,Math.floor(r()*3)]));
}

async function preparar(t){
 const c=await cenario();t.after(()=>c.fechar());
 for(const p of [P.EQUIPE,P.LEITOR])await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,cargo,origem,registrado_em) VALUES (?1,?2,'SERVIDOR',?3,'Cargo fictício','EQUIPE',?4)").bind(novo(),p,UNIDADE,AGORA).run();
 c.consultaSync=async q=>sql(c.db,q);
 return c;
}
async function base(c){
 const linhas={};
 for(const q of ['SELECT pessoa_id,unidade_id,regras_json FROM ace_portal_acessos ORDER BY id',
  'SELECT i.id,i.pessoa_id,i.unidade_id FROM ace_identidades AS i WHERE NOT EXISTS (SELECT 1 FROM ace_mestres AS m WHERE m.identidade_id=i.id) ORDER BY i.id',
  "SELECT v.pessoa_id,v.unidade_id FROM pes_vinculos AS v JOIN ins_unidades AS u ON u.id=v.unidade_id WHERE v.tipo_codigo IN ('SERVIDOR','DOCENTE') AND v.encerrado_em IS NULL AND u.encerrada_em IS NULL ORDER BY 1,2"])linhas[q]=await sql(c.db,q);
 return lerBase(q=>linhas[q]);
}
async function gravarRegras(c,{setor,pessoais}){
 await c.db.prepare('DELETE FROM ace_portal_acessos').run();
 if(setor)await c.db.prepare('INSERT INTO ace_portal_acessos(id,unidade_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES (?1,?2,?3,?4,?5)').bind(novo(),UNIDADE,JSON.stringify(setor),AGORA,P.GESTOR).run();
 for(const [pessoa,regras] of Object.entries(pessoais))await c.db.prepare('INSERT INTO ace_portal_acessos(id,pessoa_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES (?1,?2,?3,?4,?5)').bind(novo(),pessoa,JSON.stringify(regras),AGORA,P.GESTOR).run();
}
async function aplicar(c){for(const s of CORPO)await c.db.prepare(s).run();}

test('0078: regras sorteadas dão, conta por conta, o mesmo acesso de antes (Estrutura = maior entre ela e o Catálogo)',async t=>{
 const c=await preparar(t);
 for(let i=1;i<=60;i++){
  const r=sorteio(i*7919);
  const caso={setor:r()<0.85?regrasSorteadas(r):null,pessoais:Object.fromEntries([P.EQUIPE,P.LEITOR,P.ALUNO].filter(()=>r()<0.7).map(p=>[p,regrasSorteadas(r)]))};
  await gravarRegras(c,caso);
  const antes=acessosEfetivos(await base(c),'antigo');
  await aplicar(c);
  const depois=acessosEfetivos(await base(c),'novo');
  assert.deepEqual(diferencasDeAcesso(antes,depois),[],'caso '+i+': '+JSON.stringify(caso));
  // Nenhuma chave fora do catálogo novo sobra no banco.
  for(const l of await sql(c.db,'SELECT regras_json FROM ace_portal_acessos'))for(const k of Object.keys(JSON.parse(l.regras_json)))assert.ok(RECURSOS_PORTAL.has(k),'caso '+i+': sobrou '+k);
 }
});

test('0078: casos conhecidos (limite da seção pessoal e do setor, regra pessoal que libera a seção, fusão do Catálogo)',async t=>{
 const c=await preparar(t);
 await gravarRegras(c,{setor:{'secao:atendimento':1,pessoas:2,'gerenciador-trancamento':2,estrutura:2,disciplinas:1,'secao:grade-colaborativa':0,'fluxo-grade':2},
  pessoais:{[P.LEITOR]:{'secao:atendimento':2,'gerenciador-exclusao':1,'secao:formacao':0,diplomas:2},[P.EQUIPE]:{disciplinas:2,'fluxo-grade-revisao':2}}});
 const antes=acessosEfetivos(await base(c),'antigo');
 await aplicar(c);
 // Zeros explícitos (o limite 0 da seção levado ao menu) equivalem à ausência no setor.
 const semZeros=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==0));
 const regras=Object.fromEntries((await sql(c.db,'SELECT coalesce(pessoa_id,unidade_id) AS alvo,regras_json,versao FROM ace_portal_acessos')).map(l=>[l.alvo,{...JSON.parse(l.regras_json),_v:l.versao}]));
 assert.deepEqual(semZeros(regras[UNIDADE]),{pessoas:1,'gerenciador-trancamento':1,estrutura:2,_v:2});
 // Leitor: a seção pessoal liberada vale sobre o limite do setor.
 assert.equal(regras[P.LEITOR].pessoas,2);assert.equal(regras[P.LEITOR]['gerenciador-trancamento'],2);assert.equal(regras[P.LEITOR].diplomas,0);
 assert.deepEqual(regras[P.EQUIPE],{estrutura:2,_v:2});
 const depois=acessosEfetivos(await base(c),'novo');
 assert.deepEqual(diferencasDeAcesso(antes,depois),[]);
});

test('0078: áreas de permissão sem Catálogo e sem Conferência, Currículo e grade na ordem do menu novo',async t=>{
 const c=await preparar(t);
 const menus=(await sql(c.db,"SELECT menu_id FROM ace_areas_permissao_menus WHERE area_id='a7ea0001-0000-4000-8000-000000000002' ORDER BY ordem")).map(l=>l.menu_id);
 assert.deepEqual(menus,['estrutura','regras-curriculares','fluxo-grade-docente','fluxo-grade','fluxo-grade-consolidacao','grade']);
 const todos=(await sql(c.db,'SELECT menu_id FROM ace_areas_permissao_menus')).map(l=>l.menu_id);
 for(const id of todos)assert.ok(MENUS_PORTAL.some(m=>m.id===id),id);
});
