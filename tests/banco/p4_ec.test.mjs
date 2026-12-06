// Catálogo mínimo de disciplinas (B3) e filtro/exportação de Pessoas pelo
// Worker, com o D1 local e dados fictícios.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario,P,I,S,UNIDADE,uuid,um,sql,AGORA,ENV_TESTE} from './apoio/cenario.mjs';

let n=720000;const novo=()=>uuid(++n);
const disc=()=>'disc_'+novo();
const ficha=(extra={})=>({id:disc(),versao:0,codigo:'PSA'+String(n).slice(-4),nome:'Disciplina Fictícia de Psicologia',universo:'IP',departamento:'PSA',creditos_aula:4,creditos_trabalho:1,situacao:'ATIVA',link_jupiter:null,codigos_anteriores:[],...extra});
async function criar(t){const c=await cenario({env:{...ENV_TESTE,MODULOS_HABILITADOS:ENV_TESTE.MODULOS_HABILITADOS+',trt,hab,ec'}});t.after(()=>c.fechar());
 await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id IN (?1,?2,?3)").bind(S.EQUIPE,S.GESTOR,S.LEITOR).run();
 for(const p of [P.EQUIPE,P.GESTOR,P.LEITOR])await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,cargo,origem,registrado_em) VALUES (?1,?2,'SERVIDOR',?3,'Cargo fictício','EQUIPE',?4)").bind(novo(),p,UNIDADE,AGORA).run();
 const atribuir=(p,m,perfil)=>c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,?3,?4,?5,?5,?6)").bind(novo(),p,m,perfil,AGORA,P.GESTOR).run();
 await atribuir(P.EQUIPE,'ec','ADMINISTRADOR');await atribuir(P.LEITOR,'ec','LEITOR');
 await c.db.prepare('INSERT INTO ace_mestres (pessoa_id, identidade_id, registrada_em) VALUES (?1, ?2, ?3)').bind(P.EQUIPE, I.EQUIPE, AGORA).run();
 c.chamar=(op,d={},quem=c.quem.equipe,exec=novo())=>c.servico.alterar(op,{identidade:quem,execucao_id:exec,dados:d});return c;}
const passou=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};

test('EC: migration 0053 cria o catálogo vazio, as operações e os perfis (LEITOR só consulta)',async t=>{
 const c=await criar(t);
 assert.equal((await um(c.db,'SELECT count(*) n FROM ec_disciplinas')).n,0);
 const ops=async p=>(await sql(c.db,"SELECT operacao_codigo FROM ace_perfil_operacoes WHERE modulo_codigo='ec' AND perfil_codigo=?1 ORDER BY 1",p)).map(x=>x.operacao_codigo);
 const administrativas=['EC.DISCIPLINA.SALVAR','EC.DISCIPLINAS.CONSULTAR','EC.ESTRUTURA.CONSULTAR','EC.ESTRUTURA.SALVAR','EC.IMPORTACAO.PREVIA','EC.IMPORTACAO.REVISAO','EC.IMPORTACAO.APLICAR','EC.LISTA_UNIDADE.PREVIA','EC.LISTA_UNIDADE.INCLUIR','EC.DISCIPLINAS.MARCAR','EC.DISCIPLINA.TROCAR_CODIGO','EC.PREPARACAO.PREVIA','EC.CONFIGURACAO.SALVAR'].sort();
 assert.deepEqual(await ops('ADMINISTRADOR'),administrativas);
 assert.deepEqual(await ops('LEITOR'),['EC.DISCIPLINAS.CONSULTAR','EC.ESTRUTURA.CONSULTAR']);
 assert.deepEqual(await ops('PORTAL_GERENCIADO'),administrativas);
 assert.deepEqual(await um(c.db,"SELECT exige,natureza FROM ace_operacoes WHERE codigo='EC.CATALOGO.CONSULTAR'"),{exige:'CONTA_INSTITUCIONAL',natureza:'LEITURA'});
 assert.equal((await um(c.db,"SELECT count(*) n FROM ace_perfil_operacoes WHERE operacao_codigo='PES.PESSOAS.EXPORTAR'")).n>=2,true);
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('EC: cadastro manual, alteração com histórico, troca de código guarda o anterior e repetição não duplica',async t=>{
 const c=await criar(t),d=ficha({codigo:'PSA9001'}),exec=novo();
 const r=passou(await c.chamar('EC.DISCIPLINA.SALVAR',d,c.quem.equipe,exec));assert.equal(r.id,d.id);assert.equal(r.codigo,'PSA9001');assert.equal(r.versao,1);assert.equal(r.recusa.motivo,'CREDITOS_SO_NA_ESTRUTURA');
 assert.equal((await c.chamar('EC.DISCIPLINA.SALVAR',d,c.quem.equipe,exec)).resposta,'REPETICAO');
 const g=await um(c.db,'SELECT * FROM ec_disciplinas WHERE id=?1',d.id);
 assert.equal(g.creditos_aula,null);assert.equal(g.ch_total,null);assert.equal(g.origem_registro,'Cadastro manual');assert.equal(g.criada_por_pessoa_id,P.EQUIPE);
 const e=passou(await c.chamar('EC.DISCIPLINA.SALVAR',{...d,versao:1,codigo:'PSA9002',nome:'Disciplina Fictícia Renomeada',creditos_trabalho:2}));assert.equal(e.versao,2);assert.equal(e.recusa.motivo,'CREDITOS_SO_NA_ESTRUTURA');assert.equal((await um(c.db,'SELECT creditos_aula FROM ec_disciplinas WHERE id=?1',d.id)).creditos_aula,null);
 assert.deepEqual((await sql(c.db,'SELECT codigo FROM ec_codigos_anteriores WHERE disciplina_id=?1',d.id)).map(x=>x.codigo),['PSA9001'],'EC-R03: o código antigo vira anterior');
 const h=await sql(c.db,"SELECT campo,valor_anterior,valor_novo FROM ec_historico WHERE disciplina_id=?1 AND operacao='ALTERADA' ORDER BY id",d.id);
 assert.deepEqual(h.map(x=>x.campo),['codigo','nome','codigos_anteriores']);
 assert.deepEqual(h[0],{campo:'codigo',valor_anterior:'PSA9001',valor_novo:'PSA9002'});
 assert.equal((await c.chamar('EC.DISCIPLINA.SALVAR',{...d,versao:1,nome:'Obsoleta'})).motivo,'VERSAO_SUPERADA');
 const f=passou(await c.chamar('EC.DISCIPLINAS.CONSULTAR',{id:d.id}));assert.equal(f.codigo,'PSA9002');assert.deepEqual(f.codigos_anteriores,['PSA9001']);assert.equal(f.historico.length,4);assert.equal(f.historico.at(-1).operacao,'CRIADA');assert.equal(f.editar,1);
 // Retirar o anterior registrado por engano: sai da tabela e fica no histórico.
 passou(await c.chamar('EC.DISCIPLINA.SALVAR',{...d,versao:2,codigo:'PSA9002',nome:'Disciplina Fictícia Renomeada',creditos_trabalho:2,codigos_anteriores:[]}));
 assert.equal((await um(c.db,'SELECT count(*) n FROM ec_codigos_anteriores')).n,0);
 assert.deepEqual(await um(c.db,"SELECT valor_anterior,valor_novo FROM ec_historico WHERE campo='codigos_anteriores' ORDER BY id DESC"),{valor_anterior:'PSA9001',valor_novo:null});
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('EC-R02: código único, inclusive contra código anterior de outra disciplina; concorrência grava uma só',async t=>{
 const c=await criar(t),a=ficha({codigo:'PSA9101',codigos_anteriores:['PSA9100']});passou(await c.chamar('EC.DISCIPLINA.SALVAR',a));
 assert.equal((await c.chamar('EC.DISCIPLINA.SALVAR',ficha({codigo:'PSA9101'}))).motivo,'CODIGO_EM_USO');
 assert.equal((await c.chamar('EC.DISCIPLINA.SALVAR',ficha({codigo:'PSA9100'}))).motivo,'CODIGO_ANTERIOR_DE_OUTRA');
 assert.equal((await c.chamar('EC.DISCIPLINA.SALVAR',ficha({codigo:'PSA9102',codigos_anteriores:['PSA9101']}))).motivo,'CODIGO_ANTERIOR_EM_USO');
 assert.equal((await c.chamar('EC.DISCIPLINA.SALVAR',ficha({codigo:'psa9103'}))).motivo,'CODIGO_INVALIDO');
 assert.equal((await c.chamar('EC.DISCIPLINA.SALVAR',ficha({situacao:'SUBSTITUIDA'}))).motivo,'CAMPO_INVALIDO');
 const r=await Promise.all([c.chamar('EC.DISCIPLINA.SALVAR',ficha({codigo:'PSA9200'})),c.chamar('EC.DISCIPLINA.SALVAR',ficha({codigo:'PSA9200'}))]);
 assert.deepEqual(r.map(x=>x.resposta).sort(),['CONFLITO','SUCESSO']);assert.equal((await um(c.db,"SELECT count(*) n FROM ec_disciplinas WHERE codigo='PSA9200'")).n,1);
});

test('EC: lista com busca sem acento, código anterior e filtros; leitor consulta e não grava',async t=>{
 const c=await criar(t);
 passou(await c.chamar('EC.DISCIPLINA.SALVAR',ficha({codigo:'PSA9301',nome:'Psicologia da Aprendizagem',codigos_anteriores:['PSA0301']})));
 passou(await c.chamar('EC.DISCIPLINA.SALVAR',ficha({codigo:'MAE9302',nome:'Estatística Fictícia',universo:'OUTRA_PARA_IP',departamento:'Outra unidade'})));
 passou(await c.chamar('EC.DISCIPLINA.SALVAR',ficha({codigo:'PSC9303',nome:'Excluída Fictícia',situacao:'EXCLUIDA'})));
 const l=d=>c.chamar('EC.DISCIPLINAS.CONSULTAR',d);
 assert.equal(passou(await l({})).total,3);
 assert.deepEqual(passou(await l({termo:'estatistica'})).disciplinas.map(x=>x.codigo),['MAE9302']);
 assert.deepEqual(passou(await l({termo:'psa0301'})).disciplinas.map(x=>x.codigo),['PSA9301'],'busca pelo código anterior');
 assert.deepEqual(passou(await l({universo:'OUTRA_PARA_IP'})).disciplinas.map(x=>x.codigo),['MAE9302']);
 const ativas=passou(await l({situacao:'ATIVA'}));assert.equal(ativas.total,2);assert.equal(ativas.contagens.situacao.EXCLUIDA,1);assert.equal(ativas.ultima_carga,null);
 assert.equal(passou(await l({termo:'100%_'})).total,0);
 assert.equal((await l({pagina:-1})).motivo,'CAMPO_INVALIDO');
 assert.equal(passou(await c.chamar('EC.DISCIPLINAS.CONSULTAR',{},c.quem.leitor)).total,3);
 assert.equal((await c.chamar('EC.DISCIPLINA.SALVAR',ficha(),c.quem.leitor)).resposta,'NEGADO');
 assert.ok(!JSON.stringify(await sql(c.db,"SELECT detalhe_json FROM aud_eventos WHERE operacao_codigo='EC.DISCIPLINAS.CONSULTAR'")).includes('estatistica'),'o termo não vai para a trilha');
});

test('EC-R21: consulta dos formulários devolve só o necessário e traduz o código anterior',async t=>{
 const c=await criar(t);
 passou(await c.chamar('EC.DISCIPLINA.SALVAR',ficha({codigo:'PSA9401',nome:'Disciplina Atual',codigos_anteriores:['PSA0401']})));
 passou(await c.chamar('EC.DISCIPLINA.SALVAR',ficha({codigo:'PSA9402',nome:'Disciplina Fora',situacao:'FORA_DA_ESTRUTURA_ATUAL'})));
 await c.db.prepare("UPDATE ec_disciplinas SET creditos_aula=4, creditos_trabalho=1, creditos_total=5 WHERE codigo IN ('PSA9401','PSA9402')").run();
 const r=passou(await c.chamar('EC.CATALOGO.CONSULTAR',{codigos:['psa 0401','PSA9402','XYZ9999']},c.quem.aluno));
 assert.deepEqual(r.disciplinas,[
  {codigo_informado:'PSA0401',encontrada:1,codigo:'PSA9401',nome:'Disciplina Atual',creditos_aula:4,creditos_trabalho:1,ativa:1,pelo_codigo_anterior:1},
  {codigo_informado:'PSA9402',encontrada:1,codigo:'PSA9402',nome:'Disciplina Fora',creditos_aula:4,creditos_trabalho:1,ativa:0,pelo_codigo_anterior:0},
  {codigo_informado:'XYZ9999',encontrada:0,codigo:null,nome:null,creditos_aula:null,creditos_trabalho:null,ativa:0,pelo_codigo_anterior:0}]);
 assert.ok(!JSON.stringify(r).includes('versao')&&!JSON.stringify(r).includes('disc_'),'sem id nem dados internos');
 assert.equal((await c.chamar('EC.CATALOGO.CONSULTAR',{codigos:Array.from({length:11},(_,i)=>'PSA00'+(10+i))},c.quem.aluno)).motivo,'CAMPO_INVALIDO');
});

test('PES: filtro por ano e semestre de ingresso e exportação inteira com os mesmos filtros (PES-R09)',async t=>{
 const c=await criar(t);
 const pessoa=async(nome,ano,sem)=>{const id=novo();passou(await c.chamar('PES.FICHA.SALVAR',{id,versao:0,nome,numero_usp:String(n),email_usp:`fixture-${n}@usp.br`,email_alternativo:'',drive_pasta_id:'',pasta_nova_id:novo(),vinculos:[{id:novo(),tipo_codigo:'ALUNO',ingresso_ano:ano,ingresso_semestre:sem}]}));return id;};
 await pessoa('Aluna Ingressante Um',2025,1);await pessoa('Aluno Ingressante Dois',2025,2);await pessoa('Aluna Antiga',2019,1);
 const l=d=>c.chamar('PES.PESSOAS.LISTAR',d);
 const de2025=passou(await l({ingresso_ano:2025}));assert.equal(de2025.total,2);assert.deepEqual(de2025.pessoas.map(p=>p.ingresso).sort(),['2025/1','2025/2']);
 assert.deepEqual(passou(await l({ingresso_ano:2025,ingresso_semestre:2})).pessoas.map(p=>p.nome),['Aluno Ingressante Dois']);
 assert.equal(passou(await l({ingresso_ano:2025,termo:'um',resumo:true})).total,1,'a conferência respeita o ingresso');
 assert.equal((await l({ingresso_semestre:1})).motivo,'INGRESSO_INVALIDO');
 const x=passou(await c.chamar('PES.PESSOAS.EXPORTAR',{tipo:'ALUNO',ingresso_ano:2025}));
 assert.equal(x.total,2);assert.deepEqual(x.pessoas.map(p=>p.nome),['Aluna Ingressante Um','Aluno Ingressante Dois']);assert.equal(x.pessoas[0].vinculos,'ALUNO');assert.match(x.pessoas[0].email_usp,/@usp\.br$/);assert.ok(x.gerado_em);
 const ev=await um(c.db,"SELECT detalhe_json FROM aud_eventos WHERE operacao_codigo='PES.PESSOAS.EXPORTAR' AND resultado='SUCESSO'");assert.deepEqual(JSON.parse(ev.detalhe_json),{total:2,tipo:'ALUNO',ingresso_ano:2025,ingresso_semestre:null,busca:0});
 assert.equal((await c.chamar('PES.PESSOAS.EXPORTAR',{pagina:0})).motivo,'CAMPO_INVALIDO','a exportação não é paginada');
});

test('EC: migration 0055 traz o curso e as três habilitações; a ficha mostra cargas, oferta por habilitação e requisitos',async t=>{
 const c=await criar(t);
 assert.deepEqual(await sql(c.db,"SELECT h.codigo_jupiter,h.nome_curto,h.ordem_principal FROM ins_habilitacoes AS h JOIN ins_cursos AS u ON u.id=h.curso_id WHERE u.codigo_jupiter='47012' ORDER BY 3"),
  [{codigo_jupiter:'0000',nome_curto:'Psicólogo',ordem_principal:1},{codigo_jupiter:'0100',nome_curto:'Bacharelado',ordem_principal:2},{codigo_jupiter:'0200',nome_curto:'Licenciatura',ordem_principal:3}]);
 const a=ficha(),b=ficha({codigo:'PSA8801'});passou(await c.chamar('EC.DISCIPLINA.SALVAR',a));passou(await c.chamar('EC.DISCIPLINA.SALVAR',b));
 const hab=async cod=>(await um(c.db,"SELECT h.id,h.curso_id FROM ins_habilitacoes AS h JOIN ins_cursos AS u ON u.id=h.curso_id WHERE u.codigo_jupiter='47012' AND h.codigo_jupiter=?1",cod));
 for(const [cur,cod] of [['470120000271','0000'],['470120100271','0100']]){const h=await hab(cod);await c.db.prepare("INSERT INTO ec_curriculos (codigo,curso_id,habilitacao_id,vigente,atualizado_em) VALUES (?1,?2,?3,1,?4)").bind(cur,h.curso_id,h.id,AGORA).run();}
 await c.db.batch([
  c.db.prepare("UPDATE ec_disciplinas SET cp_praticas=30,na_estrutura_atual=1,selecionada_para_grade=1,modalidade='PRATICA' WHERE id=?1").bind(a.id),
  c.db.prepare("INSERT INTO ec_ofertas (curriculo_codigo,disciplina_id,tipo,periodo_ideal) VALUES ('470120100271',?1,'ELETIVA',4),('470120000271',?1,'OBRIGATORIA',3)").bind(a.id),
  c.db.prepare("INSERT INTO ec_requisitos (curriculo_codigo,disciplina_id,requisito_codigo,requisito_disciplina_id,tipo_requisito,grupo,relacao) VALUES ('470120000271',?1,'PSA8801',?2,'Não informado',1,'OU'),('470120000271',?1,'XYZ0001',NULL,'Não informado',1,'OU')").bind(a.id,b.id)]);
 const f=passou(await c.chamar('EC.DISCIPLINAS.CONSULTAR',{id:a.id}));
 assert.equal(f.completo.cp_praticas,30);assert.equal(f.completo.modalidade,'PRATICA');assert.equal(f.completo.selecionada_para_grade,1);
 assert.deepEqual(f.ofertas.map(o=>[o.habilitacao,o.tipo,o.periodo_ideal,o.semestre]),[['Psicólogo','OBRIGATORIA',3,1],['Bacharelado','ELETIVA',4,2]],'pela precedência das habilitações (EC-R06)');
 assert.deepEqual(f.ofertas[0].requisitos,[{codigo:'PSA8801',grupo:1,relacao:'OU',nome:b.nome},{codigo:'XYZ0001',grupo:1,relacao:'OU',nome:null}]);
 // A ficha salva pela equipe não apaga os campos que vieram da planilha.
 passou(await c.chamar('EC.DISCIPLINA.SALVAR',{...a,versao:1,nome:'Nome Alterado na Ficha'}));
 assert.deepEqual(await um(c.db,'SELECT cp_praticas,modalidade FROM ec_disciplinas WHERE id=?1',a.id),{cp_praticas:30,modalidade:'PRATICA'});
});
