// Migrations 0081 (chamados, etapa 1A), 0082 (1B) e 0083 (2): instalação limpa e expansão sobre uma
// base preenchida (hipótese D-27: 8 pessoas da equipe e 300 pedidos, todos
// sintéticos), uma por vez. Cada migration só cria: nenhuma linha antiga muda, ninguém ganha
// cargo e nenhum pedido ganha responsável.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cpSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {abrirProxy,configComMigrations,modeloMigrado,novoBanco,pastaTemporaria,wranglerLocal,RAIZ} from './apoio/d1_local.mjs';
import {carregar,sql,um,uuid,AGORA,I,P} from './apoio/cenario.mjs';
import {semear,SETOR,PESSOA} from './apoio/ate.mjs';
const NOVA='0081_ate_cargos_e_configuracao.sql',NOVA_1B='0082_ate_responsabilidade.sql',NOVA_2='0083_cha_chamados.sql';
const DO_CALENDARIO=['index:ins_dias_sem_expediente_dia','table:ins_dias_sem_expediente','trigger:ins_dias_sem_expediente_sem_exclusao'];
const esquema=async db=>Object.fromEntries((await sql(db,"SELECT type||':'||name AS k,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name<>'d1_migrations' AND name NOT LIKE 'teste%' AND name<>'tst_pedidos' ORDER BY 1")).map(x=>[x.k,x.sql]));
async function fotografia(db){
 const linhas={},vinculos={};
 for(const {name} of await sql(db,"SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name<>'d1_migrations' ORDER BY 1")){
  linhas[name]=(await sql(db,`SELECT * FROM "${name}"`)).map(l=>JSON.stringify(l)).sort();vinculos[name]=(await sql(db,`SELECT * FROM pragma_foreign_key_list('${name}')`)).map(l=>JSON.stringify(l)).sort();
 }
 return {linhas,vinculos,esquema:await esquema(db)};
}
async function comBanco(dir,f){const proxy=await abrirProxy(dir);try{return await f(proxy.env.BANCO);}finally{await proxy.dispose();}}

test('0081, 0082 e 0083: expansão sobre base preenchida só acrescenta; contagens, vínculos, índices e gatilhos antigos iguais; o resultado é o da instalação limpa',async t=>{
 const dir=pastaTemporaria('ate-expansao'),antigas=join(dir,'antigas'),config=join(dir,'wrangler.json');t.after(()=>rmSync(dir,{recursive:true,force:true}));
 mkdirSync(antigas);for(const f of readdirSync(join(RAIZ,'migrations')))if(/^\d{4}_.*\.sql$/.test(f)&&f<NOVA)cpSync(join(RAIZ,'migrations',f),join(antigas,f));
 assert.ok(readdirSync(join(RAIZ,'migrations')).includes(NOVA));writeFileSync(config,configComMigrations(antigas));
 const a=wranglerLocal(['d1','migrations','apply','BANCO'],{persistir:dir,config,cwd:dir});assert.equal(a.status,0,a.saida);
 const antes=await comBanco(dir,async db=>{
  assert.equal((await um(db,"SELECT count(*) AS n FROM sqlite_master WHERE name LIKE 'ate_%'")).n,0,'a base ainda não tem a 1A');
  await carregar(db);await semear(db);
  await db.prepare("INSERT INTO sol_solicitacoes(id,tipo_codigo,identidade_id,solicitante_pessoa_id,nome_informado,numero_usp_informado,email_envio,estado_codigo,identificacao_estado,origem,chave_envio,recebido_em,estado_alterado_em) WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<300) SELECT printf('00000000-0000-4000-8000-%012d',700000+i),'TRT',?1,?2,'Pessoa Ficticia Um','1000001','um@exemplo.invalid','PENDENTE','CONFIRMADA','PORTAL','chave-ficticia-'||i,?3,?3 FROM n").bind(I.ALUNO,P.ALUNO,AGORA).run();
  await db.prepare("INSERT INTO trt_pedidos(solicitacao_id,ingresso_ano_informado,email_contato,confirmou_trancamento) SELECT id,2021,'um@exemplo.invalid',1 FROM sol_solicitacoes WHERE tipo_codigo='TRT'").run();
  assert.equal((await um(db,'SELECT count(*) AS n FROM trt_pedidos')).n,300);assert.deepEqual(await sql(db,'PRAGMA foreign_key_check'),[]);
  return fotografia(db);
 });
 cpSync(join(RAIZ,'migrations',NOVA),join(antigas,NOVA));
 const b=wranglerLocal(['d1','migrations','apply','BANCO'],{persistir:dir,config,cwd:dir});assert.equal(b.status,0,b.saida);
 let antes1b;
 await comBanco(dir,async db=>{
  const depois=await fotografia(db);
  // Só três tabelas antigas recebem linhas, e só novas: o módulo, as 13 operações e o registro da migration.
  const novasLinhas={};
  for(const tabela of Object.keys(antes.linhas)){
   const eram=new Set(antes.linhas[tabela]);assert.deepEqual(antes.linhas[tabela].filter(l=>!depois.linhas[tabela].includes(l)),[],tabela+': linha antiga mudou');
   const a=depois.linhas[tabela].filter(l=>!eram.has(l));if(a.length)novasLinhas[tabela]=a.length;
   assert.deepEqual(depois.vinculos[tabela],antes.vinculos[tabela],tabela+': chaves estrangeiras');
  }
  assert.deepEqual(novasLinhas,{ace_operacoes:13,sis_migracoes_registro:1,sis_modulos:1});
  for(const [k,v] of Object.entries(antes.esquema))assert.equal(depois.esquema[k],v,k+' mudou');
  assert.ok(Object.keys(depois.esquema).filter(k=>!(k in antes.esquema)).every(k=>/^(table|index|trigger|view):ate_/.test(k)),'objeto novo fora do prefixo ate_');
  // Nenhuma atribuição automática: cargos, destinos, prazos e histórico vazios; só os catálogos vêm preenchidos.
  const cheias=Object.entries(depois.linhas).filter(([k,v])=>k.startsWith('ate_')&&v.length).map(([k,v])=>[k,v.length]);
  assert.deepEqual(cheias,[['ate_modos_destino',3],['ate_orgaos',1],['ate_parametros_tipos',1],['ate_servicos',11]]);
  assert.equal((await um(db,"SELECT count(*) AS n FROM ace_perfil_operacoes WHERE operacao_codigo LIKE 'ATE.%'")).n,0,'nenhum perfil ganha as operações da 1A');
  assert.deepEqual(await sql(db,'PRAGMA foreign_key_check'),[]);assert.equal((await um(db,'PRAGMA quick_check')).quick_check,'ok');
  // O que a 1A já guarda quando a 1B chega: uma chefia e um destino.
  await db.batch([db.prepare("INSERT INTO ate_chefias(id,unidade_id,papel,pessoa_id,nome_exibido,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'TITULAR',?3,'Chefia fictícia',?4,?4,?3)").bind(uuid(9001),SETOR.GRAD,PESSOA.TITULAR,AGORA),
   db.prepare("INSERT INTO ate_destinos(id,unidade_id,servico_codigo,modo_codigo,pessoa_id,versao,inicio_em,definido_por_pessoa_id) VALUES(?1,?2,'TRT','PESSOA',?3,1,?4,?3)").bind(uuid(9002),SETOR.GRAD,PESSOA.SERVIDORA,AGORA)]);
  antes1b=await fotografia(db);
 });
 cpSync(join(RAIZ,'migrations',NOVA_1B),join(antigas,NOVA_1B));
 const c=wranglerLocal(['d1','migrations','apply','BANCO'],{persistir:dir,config,cwd:dir});assert.equal(c.status,0,c.saida);
 let antes2;
 await comBanco(dir,async db=>{
  const depois=await fotografia(db),novasLinhas={};
  for(const tabela of Object.keys(antes1b.linhas)){
   const eram=new Set(antes1b.linhas[tabela]);assert.deepEqual(antes1b.linhas[tabela].filter(l=>!depois.linhas[tabela].includes(l)),[],tabela+': linha antiga mudou');
   const a=depois.linhas[tabela].filter(l=>!eram.has(l));if(a.length)novasLinhas[tabela]=a.length;
   assert.deepEqual(depois.vinculos[tabela],antes1b.vinculos[tabela],tabela+': chaves estrangeiras');
  }
  const operacoes=(readFileSync(join(RAIZ,'migrations',NOVA_1B),'utf8').match(/^  \('ATE\./gm)??[]).length;
  assert.deepEqual(novasLinhas,{ace_operacoes:operacoes,sis_migracoes_registro:1});
  for(const [k,v] of Object.entries(antes1b.esquema))assert.equal(depois.esquema[k],v,k+' mudou');
  // Fora do módulo, só um índice novo: os concluídos por serviço, para o painel
  // não ler a tabela inteira de pedidos a cada abertura.
  assert.deepEqual(Object.keys(depois.esquema).filter(k=>!(k in antes1b.esquema)&&!/^(table|index|trigger|view):ate_/.test(k)),['index:sol_solicitacoes_concluidas']);
  // As filas nascem vazias e fora de vigor: nenhum pedido ganha responsável.
  for(const tabela of ['ate_itens','ate_movimentos','ate_lotes','ate_consultas','ate_viradas','ate_alcances_em_curso'])assert.deepEqual(depois.linhas[tabela],[],tabela);
  assert.equal((await um(db,"SELECT count(*) AS n FROM ate_vw_fila WHERE servico_codigo='TRT' AND situacao<>'CONCLUIDO'")).n,300,'os 300 pedidos estão na fila do serviço');
  assert.equal((await um(db,"SELECT count(*) AS n FROM ace_perfil_operacoes WHERE operacao_codigo LIKE 'ATE.%'")).n,0,'nenhum perfil ganha as operações da 1B');
  assert.deepEqual(await sql(db,'PRAGMA foreign_key_check'),[]);assert.equal((await um(db,'PRAGMA quick_check')).quick_check,'ok');
  antes2=depois;
 });
 const e=wranglerLocal(['d1','migrations','apply','BANCO'],{persistir:dir});assert.equal(e.status,0,e.saida);
 await comBanco(dir,async db=>{
  const depois=await fotografia(db),novasLinhas={};
  for(const tabela of Object.keys(antes2.linhas)){
   const eram=new Set(antes2.linhas[tabela]);assert.deepEqual(antes2.linhas[tabela].filter(l=>!depois.linhas[tabela].includes(l)),[],tabela+': linha antiga mudou');
   const a=depois.linhas[tabela].filter(l=>!eram.has(l));if(a.length)novasLinhas[tabela]=a.length;
   assert.deepEqual(depois.vinculos[tabela],antes2.vinculos[tabela],tabela+': chaves estrangeiras');
  }
  const operacoes=(readFileSync(join(RAIZ,'migrations',NOVA_2),'utf8').match(/^  \('(ATE|CHA|INS)\.[A-Z_.]+', '(ate|cha|ins)', '(LEITURA|ALTERACAO)'/gm)??[]).length;
  // Entram catálogos, e nenhum pedido, cargo ou permissão: os sete assuntos
  // nascem desligados, e a chave também.
  assert.deepEqual(novasLinhas,{ace_areas_permissao_menus:1,ace_operacoes:operacoes,ate_movimentos_tipos:2,ate_parametros_tipos:3,ate_servicos:7,doc_finalidades_pasta:1,sis_migracoes_registro:1,sis_modulos:1});
  assert.equal((await um(db,"SELECT count(*) AS n FROM ate_servicos WHERE codigo GLOB 'CHA.*' AND ativo=1")).n,0);
  // Só as duas visões do módulo são refeitas, com as mesmas linhas de antes.
  assert.deepEqual(Object.entries(antes2.esquema).filter(([k,v])=>depois.esquema[k]!==v).map(([k])=>k).sort(),['view:ate_vw_conclusoes','view:ate_vw_fila']);
  assert.deepEqual(Object.keys(depois.esquema).filter(k=>!(k in antes2.esquema)&&!/^(table|index|trigger|view):(ate|cha)_/.test(k)).sort(),DO_CALENDARIO);
  for(const tabela of ['cha_chamados','cha_entradas','ate_ciclos','ate_avaliacoes','ins_dias_sem_expediente'])assert.deepEqual(depois.linhas[tabela],[],tabela);
  assert.equal((await um(db,"SELECT count(*) AS n FROM ate_vw_fila WHERE servico_codigo='TRT' AND situacao<>'CONCLUIDO'")).n,300,'os 300 pedidos continuam na fila');
  assert.equal((await um(db,"SELECT count(*) AS n FROM ace_perfil_operacoes WHERE operacao_codigo GLOB 'CHA.*' OR operacao_codigo GLOB 'ATE.*'")).n,0,'nenhum perfil ganha as operações da etapa 2');
  assert.deepEqual(await sql(db,'PRAGMA foreign_key_check'),[]);assert.equal((await um(db,'PRAGMA quick_check')).quick_check,'ok');
  // Aplicar de novo não faz nada; o esquema é o mesmo da instalação limpa.
  const limpo=await novoBanco();try{assert.deepEqual(depois.esquema,await esquema(limpo.db));assert.deepEqual(await sql(limpo.db,'PRAGMA foreign_key_check'),[]);}finally{await limpo.fechar();}
 });
 const d=wranglerLocal(['d1','migrations','apply','BANCO'],{persistir:dir});assert.equal(d.status,0,d.saida);assert.match(d.saida,/No migrations to apply/);
});
