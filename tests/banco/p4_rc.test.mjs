// Regras curriculares (B6): conjuntos, ativação, correção com revisão,
// cópia e a consulta da contagem do aluno, com o D1 local e dados fictícios.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario,P,S,UNIDADE,uuid,um,sql,AGORA,ENV_TESTE} from './apoio/cenario.mjs';
import {PARSER_VERSION,ENGINE_VERSION,analisarComConjuntos} from '../../shared/historico/regras.mjs';
import {calcularContagem} from '../../shared/regras-curriculares.mjs';
import {regrasPublicas} from '../../worker/banco/modulos/rc.mjs';
import {criarDemonstracao,MARCA_REAL} from '../../laboratorio/trt-demo/worker.mjs';

let n=880000;const novo=()=>uuid(++n);
const CUR_BACH='470120100991',CUR_BACH2='470120100992',CUR_PSI='470120000991';
async function criar(t){
 const c=await cenario({env:{...ENV_TESTE,MODULOS_HABILITADOS:ENV_TESTE.MODULOS_HABILITADOS+',trt,hab,ec,rc'}});t.after(()=>c.fechar());
 await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id IN (?1,?2,?3)").bind(S.EQUIPE,S.GESTOR,S.LEITOR).run();
 for(const p of [P.EQUIPE,P.GESTOR,P.LEITOR])await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,cargo,origem,registrado_em) VALUES (?1,?2,'SERVIDOR',?3,'Cargo fictício','EQUIPE',?4)").bind(novo(),p,UNIDADE,AGORA).run();
 const atribuir=(p,m,perfil)=>c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,?3,?4,?5,?5,?6)").bind(novo(),p,m,perfil,AGORA,P.GESTOR).run();
 await atribuir(P.EQUIPE,'rc','ADMINISTRADOR');await atribuir(P.LEITOR,'rc','LEITOR');
 c.hab=Object.fromEntries((await sql(c.db,"SELECT h.codigo_jupiter AS k,h.id FROM ins_habilitacoes AS h JOIN ins_cursos AS u ON u.id=h.curso_id WHERE u.codigo_jupiter='47012'")).map(x=>[x.k,x.id]));
 const curso=(await um(c.db,"SELECT id FROM ins_cursos WHERE codigo_jupiter='47012'")).id;
 for(const [cod,h] of [[CUR_BACH,'0100'],[CUR_BACH2,'0100'],[CUR_PSI,'0000']])await c.db.prepare('INSERT INTO ec_curriculos(codigo,curso_id,habilitacao_id,vigente,atualizado_em) VALUES (?1,?2,?3,1,?4)').bind(cod,curso,c.hab[h],AGORA).run();
 await c.db.prepare("INSERT INTO ec_disciplinas(id,codigo,nome,universo,situacao,origem_registro,criada_em,atualizada_em,versao) VALUES ('disc_'||?1,'PSA9001','Disciplina Fictícia Um','IP','ATIVA','Cadastro manual',?2,?2,1)").bind(novo(),AGORA).run();
 c.chamar=(op,d={},quem=c.quem.equipe,exec=novo())=>c.servico.alterar(op,{identidade:quem,execucao_id:exec,dados:d});
 return c;
}
const passou=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
function conjunto(c,extra={}){
 const g=novo();
 return {id:novo(),versao:0,habilitacao_id:c.hab['0100'],curriculo_codigo:CUR_BACH,versao_regras:'1',vigencia_inicio:null,vigencia_fim:null,selecao_automatica:0,criterio_selecao:null,
  semestres_minimos:8,semestres_maximos:14,excedente_eletivas_compensa_livres:1,observacao:'Nota interna fictícia',
  requisitos:[
   {id:novo(),criterio:'OBRIGATORIAS_AULA',rotulo:'Créditos-aula obrigatórios',campo:'creditosPorTipo.obrigatorias.aula',operador:'>=',valor:100,unidade:'créditos',obrigatorio:1,descricao:null},
   {id:novo(),criterio:'ELETIVAS_AULA',rotulo:'Créditos-aula eletivos',campo:'creditosPorTipo.eletivas.aula',operador:'>=',valor:20,unidade:'créditos',obrigatorio:1,descricao:null},
   {id:novo(),criterio:'LIVRES_AULA',rotulo:'Créditos-aula livres',campo:'creditosPorTipo.livres.aula',operador:'>=',valor:10,unidade:'créditos',obrigatorio:1,descricao:null}],
  grupos:[{id:g,nome:'Optativas fictícias',tipo:'MIN_COUNT',valor_minimo:1,unidade:'disciplinas',campo_soma:null,observacao:null}],
  disciplinas:[{id:novo(),codigo:'PSA9001',tipo:'OBRIGATORIA',grupo_id:null,nome_informado:null,status_aceitos:null,ordem:1,observacao:null},
   {id:novo(),codigo:'XYZ0001',tipo:'GRUPO',grupo_id:g,nome_informado:'Disciplina de outra unidade',status_aceitos:null,ordem:2,observacao:null}],
  ...extra};
}

test('RC: migration 0058 cria tabelas vazias, campos do leitor, operações e perfis (LEITOR só consulta)',async t=>{
 const c=await criar(t);
 assert.equal((await um(c.db,'SELECT count(*) n FROM rc_conjuntos')).n,0);
 assert.equal((await um(c.db,"SELECT tipo_credito FROM rc_campos_parser WHERE codigo='creditosPorTipo.eletivas.aula'")).tipo_credito,'ELETIVA');
 const ops=async p=>(await sql(c.db,"SELECT operacao_codigo FROM ace_perfil_operacoes WHERE modulo_codigo='rc' AND perfil_codigo=?1 ORDER BY 1",p)).map(x=>x.operacao_codigo);
 assert.deepEqual(await ops('LEITOR'),['RC.CONJUNTOS.CONSULTAR']);
 assert.deepEqual(await ops('ADMINISTRADOR'),['RC.CONJUNTO.ATIVAR','RC.CONJUNTO.COPIAR','RC.CONJUNTO.INATIVAR','RC.CONJUNTO.SALVAR','RC.CONJUNTOS.CONSULTAR']);
 assert.deepEqual(await ops('PORTAL_GERENCIADO'),await ops('ADMINISTRADOR'));
 assert.deepEqual(await um(c.db,"SELECT exige,natureza FROM ace_operacoes WHERE codigo='RC.CONTAGEM.CONSULTAR'"),{exige:'CONTA_INSTITUCIONAL',natureza:'LEITURA'});
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('RC: rascunho salvo incompleto, lista de pendências, ativação e contagem do aluno só com o ATIVO',async t=>{
 const c=await criar(t),d=conjunto(c,{semestres_maximos:null});
 assert.deepEqual(passou(await c.chamar('RC.CONJUNTO.SALVAR',d)),{id:d.id,estado:'RASCUNHO',versao:1,revisao:1});
 const f=passou(await c.chamar('RC.CONJUNTOS.CONSULTAR',{id:d.id}));
 assert.deepEqual(f.erros,['Informe os semestres máximos.']);
 assert.equal(f.conjunto.disciplinas[0].nome,'Disciplina Fictícia Um','nome vem do catálogo');assert.equal(f.conjunto.disciplinas[0].no_catalogo,1);assert.equal(f.conjunto.disciplinas[1].nome,'Disciplina de outra unidade');
 assert.equal((await c.chamar('RC.CONJUNTO.ATIVAR',{id:d.id,versao:1})).motivo,'CONJUNTO_INCOMPLETO');
 assert.deepEqual(passou(await c.chamar('RC.CONTAGEM.CONSULTAR',{},c.quem.aluno)),{conjuntos:[]},'RC-R01: rascunho não aparece ao aluno');
 passou(await c.chamar('RC.CONJUNTO.SALVAR',{...d,versao:1,semestres_maximos:14}));
 assert.equal((await c.chamar('RC.CONJUNTO.SALVAR',{...d,versao:1})).motivo,'VERSAO_SUPERADA');
 assert.deepEqual(passou(await c.chamar('RC.CONJUNTO.ATIVAR',{id:d.id,versao:2})),{id:d.id,estado:'ATIVO',versao:3,revisao:1});
 const a=passou(await c.chamar('RC.CONTAGEM.CONSULTAR',{},c.quem.aluno)).conjuntos;
 assert.equal(a.length,1);assert.equal(a[0].habilitacao,'Bacharelado em Psicologia');assert.equal(a[0].curriculo_codigo,CUR_BACH);
 assert.ok(!JSON.stringify(a).includes('Nota interna'),'RC-R07: observação interna não vai ao aluno');
 assert.deepEqual(a[0].disciplinas,[{codigo:'PSA9001',nome:'Disciplina Fictícia Um'}]);assert.deepEqual(a[0].grupos[0].disciplinas,[{codigo:'XYZ0001',nome:'Disciplina de outra unidade'}]);
 // A conta do navegador sobre o que a consulta entrega: sobra de eletivas cobre livres (RC-R03).
 const r=calcularContagem(a[0],{requisitos:{[d.requisitos[0].id]:'100',[d.requisitos[1].id]:'28',[d.requisitos[2].id]:'4'},disciplinas:{PSA9001:true,XYZ0001:true}});
 assert.equal(r.situacao,'CUMPRIDO',JSON.stringify(r));assert.equal(r.requisitos[2].situacao,'OK_COMPENSADO');
 assert.equal((await c.chamar('RC.CONJUNTO.SALVAR',{...d,versao:3})).motivo,'MOTIVO_OBRIGATORIO');
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('RC-R06/R09: correção do ATIVO exige motivo, mantém escopo, guarda revisão e não deixa incompleto',async t=>{
 const c=await criar(t),d=conjunto(c);passou(await c.chamar('RC.CONJUNTO.SALVAR',d));passou(await c.chamar('RC.CONJUNTO.ATIVAR',{id:d.id,versao:1}));
 assert.equal((await c.chamar('RC.CONJUNTO.SALVAR',{...d,versao:2,curriculo_codigo:CUR_BACH2,motivo:'Troca indevida'})).motivo,'ATIVO_NAO_MUDA_HABILITACAO_NEM_CURRICULO');
 assert.equal((await c.chamar('RC.CONJUNTO.SALVAR',{...d,versao:2,semestres_minimos:null,motivo:'Apagar mínimo'})).motivo,'ATIVO_FICARIA_INCOMPLETO');
 const req=d.requisitos.map((r,i)=>i===1?{...r,valor:24}:r);
 assert.deepEqual(passou(await c.chamar('RC.CONJUNTO.SALVAR',{...d,versao:2,requisitos:req,motivo:'Valor de eletivas corrigido conforme o Júpiter'})),{id:d.id,estado:'ATIVO',versao:3,revisao:2});
 const rev=await um(c.db,'SELECT revisao,revisao_anterior,motivo,registrada_por_pessoa_id,copia_antes_json,copia_depois_json,execucao_id FROM rc_revisoes WHERE conjunto_id=?1',d.id);
 assert.equal(rev.revisao,2);assert.equal(rev.revisao_anterior,1);assert.equal(rev.registrada_por_pessoa_id,P.EQUIPE);assert.ok(rev.execucao_id);
 assert.equal(JSON.parse(rev.copia_antes_json).requisitos[1].valor,20);assert.equal(JSON.parse(rev.copia_depois_json).requisitos[1].valor,24);
 const f=passou(await c.chamar('RC.CONJUNTOS.CONSULTAR',{id:d.id}));assert.equal(f.revisoes.length,1);assert.equal(f.revisoes[0].motivo,'Valor de eletivas corrigido conforme o Júpiter');
 // Retirar um requisito e trocar o critério entre linhas não esbarra no índice (RC-R10).
 const troca=[{...d.requisitos[1],criterio:'LIVRES_AULA',rotulo:'Livres',campo:'creditosPorTipo.livres.aula'},{...d.requisitos[2],criterio:'ELETIVAS_AULA',rotulo:'Eletivas',campo:'creditosPorTipo.eletivas.aula'}];
 passou(await c.chamar('RC.CONJUNTO.SALVAR',{...d,versao:3,requisitos:troca,motivo:'Reorganização fictícia'}));
 assert.deepEqual((await sql(c.db,'SELECT criterio,ativo FROM rc_requisitos_numericos WHERE conjunto_id=?1 ORDER BY ativo,criterio',d.id)).map(x=>x.criterio+x.ativo),['OBRIGATORIAS_AULA0','ELETIVAS_AULA1','LIVRES_AULA1']);
 passou(await c.chamar('RC.CONJUNTO.INATIVAR',{id:d.id,versao:4}));
 assert.equal((await c.chamar('RC.CONJUNTO.SALVAR',{...d,versao:5,motivo:'Depois de inativo'})).motivo,'CONJUNTO_INATIVO');
 assert.equal((await c.chamar('RC.CONJUNTO.INATIVAR',{id:d.id,versao:5})).motivo,'CONJUNTO_INATIVO');
});

test('RC-R08/R09: cópia como nova versão; ativar a nova inativa a anterior; currículos diferentes convivem',async t=>{
 const c=await criar(t),d=conjunto(c);passou(await c.chamar('RC.CONJUNTO.SALVAR',d));passou(await c.chamar('RC.CONJUNTO.ATIVAR',{id:d.id,versao:1}));
 const v2=novo();passou(await c.chamar('RC.CONJUNTO.COPIAR',{id:v2,origem_id:d.id}));
 const f=passou(await c.chamar('RC.CONJUNTOS.CONSULTAR',{id:v2})).conjunto;
 assert.equal(f.estado,'RASCUNHO');assert.equal(f.versao_regras,'2');assert.equal(f.copiado_de_id,d.id);assert.equal(f.requisitos.length,3);
 assert.ok(f.requisitos.every(r=>!d.requisitos.some(o=>o.id===r.id)),'identificadores novos');
 assert.equal(f.disciplinas[1].grupo_id,f.grupos[0].id,'a disciplina segue o grupo copiado');
 const outro=novo();passou(await c.chamar('RC.CONJUNTO.COPIAR',{id:outro,origem_id:d.id,curriculo_codigo:CUR_BACH2}));
 passou(await c.chamar('RC.CONJUNTO.ATIVAR',{id:outro,versao:1}));
 passou(await c.chamar('RC.CONJUNTO.ATIVAR',{id:v2,versao:1}));
 const estados=Object.fromEntries((await sql(c.db,'SELECT id,estado FROM rc_conjuntos')).map(x=>[x.id,x.estado]));
 assert.deepEqual(estados,{[d.id]:'INATIVO',[v2]:'ATIVO',[outro]:'ATIVO'});
 assert.equal(JSON.parse((await um(c.db,"SELECT detalhe_json AS d FROM aud_eventos WHERE operacao_codigo='RC.CONJUNTO.ATIVAR' ORDER BY seq DESC")).d).substituiu,d.id);
 // Rascunho descartado (RC-R11) e currículo de outra habilitação.
 const r=conjunto(c);passou(await c.chamar('RC.CONJUNTO.SALVAR',r));passou(await c.chamar('RC.CONJUNTO.INATIVAR',{id:r.id,versao:1}));
 assert.equal((await c.chamar('RC.CONJUNTO.SALVAR',conjunto(c,{curriculo_codigo:CUR_PSI}))).motivo,'CURRICULO_DE_OUTRA_HABILITACAO');
 const lista=passou(await c.chamar('RC.CONJUNTOS.CONSULTAR',{}));assert.equal(lista.conjuntos.length,4);assert.equal(lista.conjuntos[0].estado,'ATIVO');assert.ok(lista.campos.length>=10);
});

test('RC: LEITOR só consulta; campo do leitor inexistente e id de outro conjunto são recusados',async t=>{
 const c=await criar(t),d=conjunto(c);
 assert.equal((await c.chamar('RC.CONJUNTO.SALVAR',d,c.quem.leitor)).motivo,'PERFIL_SEM_OPERACAO');
 assert.equal((await c.chamar('RC.CONJUNTO.SALVAR',{...d,requisitos:[{...d.requisitos[0],campo:'campoInventado'}]})).motivo,'CAMPO_DO_HISTORICO_INEXISTENTE');
 assert.equal((await c.chamar('RC.CONJUNTO.SALVAR',{...d,requisitos:[d.requisitos[0],{...d.requisitos[1],criterio:'OBRIGATORIAS_AULA'}]})).motivo,'CRITERIO_REPETIDO');
 passou(await c.chamar('RC.CONJUNTO.SALVAR',d));
 const outro=conjunto(c);outro.requisitos[0].id=d.requisitos[0].id;
 assert.equal((await c.chamar('RC.CONJUNTO.SALVAR',outro)).motivo,'ID_DE_OUTRO_CONJUNTO');
 assert.equal(passou(await c.chamar('RC.CONJUNTOS.CONSULTAR',{},c.quem.leitor)).conjuntos.length,1);
});

test('RC: a conferência da GRADIP Bridge recebe as regras completas e o tipo no currículo, sem observação interna',async t=>{
 const c=await criar(t),d=conjunto(c);d.disciplinas[0].status_aceitos='A,DI';d.disciplinas[0].observacao='Nota da disciplina';
 passou(await c.chamar('RC.CONJUNTO.SALVAR',d));
 assert.deepEqual(passou(await c.chamar('RC.CONTAGEM.CONSULTAR',{conferencia:true})).conjuntos,[],'RC-R01: rascunho não entra');
 passou(await c.chamar('RC.CONJUNTO.ATIVAR',{id:d.id,versao:1}));
 await c.db.prepare("INSERT INTO ec_ofertas(curriculo_codigo,disciplina_id,tipo) SELECT ?1,id,'OBRIGATORIA' FROM ec_disciplinas WHERE codigo='PSA9001'").bind(CUR_BACH).run();
 const r=passou(await c.chamar('RC.CONTAGEM.CONSULTAR',{conferencia:true})),x=r.conjuntos[0];
 assert.equal(r.leitor,PARSER_VERSION);assert.equal(r.motor,ENGINE_VERSION);assert.equal(r.conjuntos.length,1);
 assert.equal(x.curso_codigo,'47012');assert.equal(x.habilitacao_codigo,'0100');assert.deepEqual(x.ofertas,[{codigo:'PSA9001',nome:'Disciplina Fictícia Um',tipo:'OBRIGATORIA'}]);
 assert.deepEqual(x.disciplinas[0],{codigo:'PSA9001',nome:'Disciplina Fictícia Um',tipo:'OBRIGATORIA',grupo_id:null,status_aceitos:'A,DI'});
 assert.equal(x.requisitos[0].obrigatorio,1);assert.ok(!/Nota /.test(JSON.stringify(r)),'observações internas não saem');
 // O motor do Gerenciador de Diplomas aceita a mesma forma.
 const totais={creditosObtidos:{aula:130,trabalho:0,total:130},creditosPorTipo:{obrigatorias:{aula:100,trabalho:0},eletivas:{aula:20,trabalho:0},livres:{aula:10,trabalho:0}}};
 const disc=sigla=>({sigla,nome:'Fictícia',au:4,tr:0,status:'A'});
 const lido={documento:{nusp:'00000000',nome:'Pessoa Fictícia',cursoCodigoDocumento:'47012',habilitacaoCodigoDocumento:'100'},semestres:Array.from({length:8},(_,i)=>({ano:2020+(i>>1),semestre:i%2+1,trancamentoTotal:false,estruturaInconsistente:false,disciplinas:[disc('PSA9001'),disc('XYZ0001')]})),semestresValidos:8,totais,avisos:[],camposNaoReconhecidos:[],parserVersion:PARSER_VERSION};
 const a=analisarComConjuntos({chaveHabilitacao:'bach',nuspRegistro:'00000000',dadosExtraidos:lido},r.conjuntos);
 assert.equal(a.rulesetId,d.id,JSON.stringify(a.motivos));assert.equal(a.detalhes.disciplinasObrigatoriasEspecificas[0].situacao,'CUMPRIDA');
 for(const dados of [{conferencia:false},{conferencia:1},{numero_usp:'00000000'}])assert.equal((await c.chamar('RC.CONTAGEM.CONSULTAR',dados)).motivo,'CAMPO_INVALIDO');
});

test('RC-R13: a contagem sem login recebe só as regras ativas, só no portal do aluno e só por GET',async t=>{
 const c=await criar(t),d=conjunto(c);passou(await c.chamar('RC.CONJUNTO.SALVAR',d));
 assert.deepEqual(await regrasPublicas(c.db),{conjuntos:[]},'RC-R01: rascunho não aparece');
 passou(await c.chamar('RC.CONJUNTO.ATIVAR',{id:d.id,versao:1}));
 await c.db.exec(`CREATE TABLE demo_congregacao(id INTEGER PRIMARY KEY,marca TEXT); INSERT INTO demo_congregacao VALUES(1,'${MARCA_REAL}');`);
 const worker=criarDemonstracao({agora:()=>AGORA}),env={BANCO:c.db,AMBIENTE:MARCA_REAL,PORTAL_REAL:'1',DEMO_PORTAL:'ALUNO',GOOGLE_CLIENTES:'ficticio.apps.googleusercontent.com',PILOTO_CONTAS:'ensaio@exemplo.invalid',DOMINIOS_PERMITIDOS:'usp.br',IMPRESSAO_CHAVE:'chave-ficticia-somente-do-ensaio-000001'};
 const pedir=(p='',o={},e=env)=>worker.fetch(new Request('https://aluno.exemplo.invalid/api/catalogo/regras'+p,o),e);
 const eventos=(await um(c.db,'SELECT count(*) n FROM aud_eventos')).n,r=await pedir();assert.equal(r.status,200);const texto=await r.text();
 // A mesma projeção que a conta logada recebe, sem observação interna nem pessoa.
 assert.deepEqual(JSON.parse(texto),passou(await c.chamar('RC.CONTAGEM.CONSULTAR',{},c.quem.aluno)));assert.equal(JSON.parse(texto).conjuntos.length,1);
 assert.ok(!/Nota interna|observacao|pessoa|e-?mail/i.test(texto));assert.equal(r.headers.get('set-cookie'),null);
 assert.equal((await pedir('?conjunto=1')).status,400);assert.equal((await pedir('',{method:'POST',body:'{}'})).status,405);
 assert.equal((await pedir('',{headers:{origin:'https://outro.exemplo.invalid'}})).status,403);assert.equal((await pedir('',{},{...env,DEMO_PORTAL:'EQUIPE'})).status,404);
 assert.ok((await um(c.db,'SELECT count(*) n FROM aud_eventos')).n-eventos<=1,'a consulta pública não grava evento');
 await c.db.prepare("UPDATE demo_congregacao SET marca='ALVO_ERRADO'").run();assert.equal((await pedir()).status,503);
});
