// Carga da planilha REGRAS_CURRICULARES (B6, RC-R12) com dados fictícios:
// curso 47999, currículos inventados e disciplinas TST.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {criarXlsx} from './xlsx-ficticio.mjs';
import {planejarRegras,operadorDoLegado,campoSoma,dataLegado,simNao} from './regras.mjs';
import {importarRegras} from './regras-operacao.mjs';
import {novoBanco} from '../../tests/banco/apoio/d1_local.mjs';
import {calcularContagem} from '../../shared/regras-curriculares.mjs';

const CC=['ruleset_id','curso_codigo','habilitacao_codigo','habilitacao_nome','estrutura_curricular','versao','vigencia_inicio','vigencia_fim','status','selecao_automatica','criterio_selecao','observacao','semestres_minimos','semestres_maximos','excedente_eletivas_compensa_livres','revisao','ultima_revisao_em','ultima_revisao_por'];
const CR=['requisito_id','ruleset_id','criterio','campo_parser','operador','valor','unidade','obrigatorio','descricao','ordem','ativo','observacao'];
const CD=['regra_disciplina_id','ruleset_id','sigla','nome','tipo_regra','grupo_id','status_aceitos','ativo','ordem','observacao'];
const CG=['grupo_id','ruleset_id','nome_grupo','tipo_regra','valor_minimo','unidade','campo_soma','ativo','observacao'];
const CDIC=['dominio','codigo','rotulo','descricao','ativo'];
const l=(cab,o)=>cab.map(c=>o[c]??'');
const CUR={a:'479990100991',a2:'479990100992',b:'479990200991'};
const cur=(id,o)=>l(CC,{ruleset_id:id,curso_codigo:'47999',habilitacao_nome:'Fictícia',versao:1,status:'ATIVO',semestres_minimos:8,semestres_maximos:14,excedente_eletivas_compensa_livres:'SIM',...o});
const CURRICULOS=[CC,
 cur('RS-A-V2',{habilitacao_codigo:'100',estrutura_curricular:CUR.a,versao:2,observacao:'Nota interna fictícia',vigencia_inicio:'01/03/2024'}),
 cur('RS-A-V1',{habilitacao_codigo:'100',estrutura_curricular:CUR.a,status:'INATIVO'}),
 cur('RS-A2-V1',{habilitacao_codigo:'100',estrutura_curricular:CUR.a2,excedente_eletivas_compensa_livres:''}),
 cur('RS-B-V1',{habilitacao_codigo:'200',estrutura_curricular:CUR.b,excedente_eletivas_compensa_livres:'NAO'}),
 cur('RS-C-V1',{habilitacao_codigo:'300',estrutura_curricular:'479990300991'}),
 cur('RS-D-V1',{habilitacao_codigo:'100',estrutura_curricular:'EST-D',status:'RASCUNHO'}),
 cur('RS-E-V1',{habilitacao_codigo:'200',estrutura_curricular:CUR.b,status:'RASCUNHO'})];
const req=(id,rs,criterio,valor,o={})=>l(CR,{requisito_id:id,ruleset_id:rs,criterio,operador:'GTE',valor,unidade:'créditos',ativo:'SIM',...o});
const REQUISITOS=[CR,
 req('R1','RS-A-V2','OBRIGATORIAS_AULA',138,{ordem:10}),req('R2','RS-A-V2','ELETIVAS_AULA',15,{ordem:20}),req('R3','RS-A-V2','LIVRES_AULA',47,{ordem:30}),
 req('R4','RS-A-V2','ESTAGIO',500,{unidade:'horas',ordem:40}),req('R5','RS-A-V2','AAC',60,{unidade:'horas',ativo:'NAO'}),
 req('R6','RS-B-V1','ELETIVAS_AULA',20),req('R7','RS-B-V1','LIVRES_AULA',10,{operador:'>='}),
 req('R11','RS-A2-V1','OBRIGATORIAS_AULA',150),
 req('R12','RS-A-V1','OBRIGATORIAS_AULA',130),
 req('R8','RS-E-V1','CREDITOS_NOVOS',10),req('R9','RS-E-V1','AAC',60,{operador:'XYZ'})];
const DISCIPLINAS=[CD,
 l(CD,{regra_disciplina_id:'D1',ruleset_id:'RS-A-V2',sigla:'TST0001',nome:'Disciplina Teste Um',tipo_regra:'OBRIGATORIA',ativo:'SIM',ordem:10}),
 l(CD,{regra_disciplina_id:'D2',ruleset_id:'RS-A-V2',sigla:'tst 0002',nome:'Disciplina Teste Dois',tipo_regra:'OBRIGATORIA',ativo:'SIM',ordem:20}),
 l(CD,{regra_disciplina_id:'D3',ruleset_id:'RS-A-V2',sigla:'TST0010',nome:'Optativa A',tipo_regra:'GRUPO',grupo_id:'G1',ativo:'SIM'}),
 l(CD,{regra_disciplina_id:'D4',ruleset_id:'RS-A-V2',sigla:'TST0011',nome:'Optativa B',tipo_regra:'GRUPO',grupo_id:'G1',ativo:'SIM'}),
 l(CD,{regra_disciplina_id:'D6',ruleset_id:'RS-A-V2',sigla:'TST0099',nome:'Inativa',tipo_regra:'OBRIGATORIA',ativo:'NAO'}),
 l(CD,{regra_disciplina_id:'D8',ruleset_id:'RS-B-V1',sigla:'4701784.0',nome:'Trabalho fictício',tipo_regra:'OBRIGATORIA',ativo:'SIM'}),
 l(CD,{regra_disciplina_id:'D7',ruleset_id:'RS-A-V2',sigla:'TST0020',nome:'Prática',tipo_regra:'GRUPO',grupo_id:'G2',ativo:'SIM'})];
const GRUPOS=[CG,
 l(CG,{grupo_id:'G1',ruleset_id:'RS-A-V2',nome_grupo:'Optativas de teste',tipo_regra:'MIN_COUNT',valor_minimo:2,unidade:'disciplinas',ativo:'SIM'}),
 l(CG,{grupo_id:'G2',ruleset_id:'RS-A-V2',nome_grupo:'Práticas de teste',tipo_regra:'MIN_CREDITS',valor_minimo:8,unidade:'créditos',campo_soma:'creditos_aula',ativo:'SIM'})];
const DIC=[CDIC,
 l(CDIC,{dominio:'CRITERIO_NUMERICO',codigo:'OBRIGATORIAS_AULA',rotulo:'Créditos-aula obrigatórios',descricao:'campo_parser=creditosPorTipo.obrigatorias.aula',ativo:'SIM'}),
 l(CDIC,{dominio:'CRITERIO_NUMERICO',codigo:'ELETIVAS_AULA',rotulo:'Créditos-aula eletivos',descricao:'campo_parser=creditosPorTipo.eletivas.aula',ativo:'SIM'}),
 l(CDIC,{dominio:'CRITERIO_NUMERICO',codigo:'LIVRES_AULA',rotulo:'Créditos-aula livres',descricao:'campo_parser=creditosPorTipo.livres.aula',ativo:'SIM'}),
 l(CDIC,{dominio:'CRITERIO_NUMERICO',codigo:'ESTAGIO',rotulo:'Estágio',descricao:'',ativo:'SIM'}),
 l(CDIC,{dominio:'CRITERIO_NUMERICO',codigo:'CREDITOS_NOVOS',rotulo:'Critério inventado',descricao:'campo_parser=campoQueNaoExiste',ativo:'SIM'}),
 l(CDIC,{dominio:'OPERADOR',codigo:'GTE',rotulo:'Maior ou igual (>=)',ativo:'SIM'})];
const planilha=(extra={})=>criarXlsx({CURRICULOS,REQUISITOS_NUMERICOS:REQUISITOS,DISCIPLINAS,GRUPOS_REGRAS:GRUPOS,DICIONARIO:DIC,...extra});
const HABS=[{id:'00000000-0000-4000-8000-000000047991',codigo_jupiter:'0100',nome_curto:'Bacharelado',curso_codigo:'47999'},{id:'00000000-0000-4000-8000-000000047992',codigo_jupiter:'0200',nome_curto:'Licenciatura',curso_codigo:'47999'}];
const CAMPOS=['creditosPorTipo.obrigatorias.aula','creditosPorTipo.eletivas.aula','creditosPorTipo.livres.aula','cargaHorariaEstagio','cargaHorariaAAC'].map(codigo=>({codigo,rotulo:codigo,ativo:1}));
const retrato=(x={})=>({conjuntos:[],ativos:[],campos:CAMPOS,habilitacoes:HABS,curriculos:[{codigo:CUR.a,habilitacao_id:HABS[0].id},{codigo:CUR.a2,habilitacao_id:HABS[0].id},{codigo:CUR.b,habilitacao_id:HABS[1].id}],
 disciplinas:[{id:'disc_1',codigo:'TST0001',situacao:'ATIVA'},{id:'disc_2',codigo:'TST0002',situacao:'ATIVA'}],itens:[],...x});

test('Regras: conversões do legado (operador, campo_soma, datas, SIM/NAO)',()=>{
 assert.equal(operadorDoLegado('GTE'),'>=');assert.equal(operadorDoLegado('X','Maior ou igual (>=)'),'>=');assert.equal(operadorDoLegado('LT'),'<');assert.equal(operadorDoLegado('XYZ','Operador desconhecido'),null);
 assert.equal(campoSoma(''),'AULA');assert.equal(campoSoma('tr'),'TRABALHO');assert.equal(campoSoma('creditos_trabalho'),'TRABALHO');assert.equal(campoSoma('horas'),undefined);
 assert.equal(dataLegado('01/03/2024'),'2024-03-01');assert.equal(dataLegado(45352),'2024-03-01');assert.equal(dataLegado('31/02/2024'),undefined);assert.equal(dataLegado(''),null);
 assert.equal(simNao('Não'),0);assert.equal(simNao('SIM'),1);assert.equal(simNao(''),null);assert.equal(simNao('talvez'),undefined);
});

test('Regras: plano com novos, recusados pelo motivo e ativo incompleto como rascunho',()=>{
 const p=planejarRegras(planilha(),{retrato:retrato()});
 const por=Object.fromEntries(p.conjuntos.map(x=>[x.id,x]));
 assert.equal(por['RS-A-V2'].acao,'NOVO');assert.equal(por['RS-A-V2'].estado,'ATIVO');
 const a=por['RS-A-V2'].dados;
 assert.deepEqual(a.requisitos.map(r=>[r.criterio,r.campo,r.operador]),[['OBRIGATORIAS_AULA','creditosPorTipo.obrigatorias.aula','>='],['ELETIVAS_AULA','creditosPorTipo.eletivas.aula','>='],['LIVRES_AULA','creditosPorTipo.livres.aula','>='],['ESTAGIO','cargaHorariaEstagio','>=']]);
 assert.equal(a.requisitos[3].rotulo,'Estágio');assert.equal(a.vigencia_inicio,'2024-03-01');assert.equal(a.excedente_eletivas_compensa_livres,1);
 assert.deepEqual(a.disciplinas.map(d=>[d.codigo,d.disciplina_id,d.nome_informado]),[['TST0010',null,'Optativa A'],['TST0011',null,'Optativa B'],['TST0020',null,'Prática'],['TST0001','disc_1',null],['TST0002','disc_2',null]]);
 assert.equal(a.grupos.find(g=>g.id==='G2').campo_soma,'AULA');
 assert.equal(por['RS-A-V1'].estado,'INATIVO');
 assert.equal(por['RS-A2-V1'].estado,'RASCUNHO','sem resposta da compensação não ativa');assert.equal(por['RS-A2-V1'].avisos[0].aviso,'ATIVO_INCOMPLETO_ENTRA_COMO_RASCUNHO');
 assert.equal(por['RS-B-V1'].estado,'ATIVO');assert.deepEqual(por['RS-B-V1'].dados.disciplinas.map(d=>d.codigo),['4701784'],'sigla numérica do .xlsx');
 assert.deepEqual(por['RS-C-V1'].motivos.map(m=>m.motivo),['HABILITACAO_NAO_CADASTRADA','CURRICULO_NAO_CADASTRADO']);
 assert.deepEqual(por['RS-D-V1'].motivos.map(m=>m.motivo),['ESTRUTURA_CURRICULAR_NAO_E_CODIGO_DE_12_DIGITOS']);
 assert.deepEqual(por['RS-E-V1'].motivos.map(m=>m.motivo),['CAMPO_DO_HISTORICO_DESCONHECIDO','OPERADOR_NAO_RECONHECIDO']);
 assert.equal(por['RS-E-V1'].dados,undefined,'recusado não leva dados ao SQL');
 assert.deepEqual({novos:p.resumo.novos,recusados:p.resumo.recusados,ativos:p.resumo.novos_ativos,rebaixados:p.resumo.ativos_rebaixados_a_rascunho},{novos:4,recusados:3,ativos:2,rebaixados:1});
 assert.deepEqual(p.resumo.linhas_inativas_ignoradas,{requisitos:1,grupos:0,disciplinas:1});
 // Já na base: não é tocado; ATIVO que colidiria com outro da base: recusado.
 const b=planejarRegras(planilha(),{retrato:retrato({conjuntos:[{id:'RS-A-V2'}],ativos:[{id:'OUTRO',habilitacao_id:HABS[1].id,curriculo_codigo:CUR.b}],itens:[{lista:'requisitos',id:'R11'}]})});
 const pb=Object.fromEntries(b.conjuntos.map(x=>[x.id,x]));
 assert.equal(pb['RS-A-V2'].acao,'JA_EXISTE');assert.equal(pb['RS-B-V1'].motivos[0].motivo,'JA_HA_ATIVO_NA_BASE_PARA_O_CURRICULO');assert.equal(pb['RS-A2-V1'].motivos[0].motivo,'ID_DE_ITEM_JA_USADO_NA_BASE');
 // Dois ATIVOS do mesmo currículo no arquivo: os dois ficam de fora.
 const dois=planejarRegras(planilha({CURRICULOS:[...CURRICULOS,cur('RS-B-V2',{habilitacao_codigo:'200',estrutura_curricular:CUR.b,excedente_eletivas_compensa_livres:'NAO'})],REQUISITOS_NUMERICOS:[...REQUISITOS,req('R20','RS-B-V2','ELETIVAS_AULA',5)]}),{retrato:retrato()});
 assert.deepEqual(dois.conjuntos.filter(x=>x.motivos.some(m=>m.motivo==='DOIS_ATIVOS_PARA_O_MESMO_CURRICULO')).map(x=>x.id),['RS-B-V1','RS-B-V2']);
 // Estrutura como o texto do Júpiter (planilha do legado): liga ao único currículo da habilitação.
 const txt=planejarRegras(planilha({CURRICULOS:[CC,cur('RS-B-V1',{habilitacao_codigo:'200',estrutura_curricular:'47999 - 200 (Fictício - Licenciatura) - 01/01/2022',excedente_eletivas_compensa_livres:'NAO'}),
  cur('RS-A-V2',{habilitacao_codigo:'100',estrutura_curricular:'47999 - 100 (Fictício - Bacharelado) - 01/01/2022'}),cur('RS-X-V1',{habilitacao_codigo:'200',estrutura_curricular:'47999 - 100 (Outra) - 01/01/2022'})]}),{retrato:retrato()});
 const pt=Object.fromEntries(txt.conjuntos.map(x=>[x.id,x]));
 assert.equal(pt['RS-B-V1'].acao,'NOVO');assert.equal(pt['RS-B-V1'].dados.curriculo_codigo,CUR.b);assert.deepEqual(pt['RS-B-V1'].avisos.map(a=>a.aviso),['ESTRUTURA_EM_TEXTO_LIGADA_AO_CURRICULO']);
 assert.deepEqual(pt['RS-A-V2'].motivos.map(m=>m.motivo),['ESTRUTURA_EM_TEXTO_COM_MAIS_DE_UM_CURRICULO'],'Bacharelado fictício tem dois currículos: não adivinha');
 assert.deepEqual(pt['RS-X-V1'].motivos.map(m=>m.motivo),['ESTRUTURA_CURRICULAR_DE_OUTRA_HABILITACAO']);
 assert.equal(txt.resumo.estruturas_em_texto,1);assert.equal(txt.resumo.ativos_rebaixados_a_rascunho,0);
 assert.throws(()=>planejarRegras(criarXlsx({CURRICULOS}),{retrato:retrato()}),/XLSX_SEM_ABA_REQUISITOS_NUMERICOS/);
 assert.throws(()=>planejarRegras(Buffer.from('a,b\n1,2'),{retrato:retrato()}),/REGRAS_EXIGE_XLSX/);
});

test('Regras no operador: backup, carga, repetição sem mudança e contagem com o conjunto carregado',{timeout:180000},async t=>{
 const banco=await novoBanco();t.after(()=>banco.fechar());const db=banco.db,agora='2026-12-01T20:00:00.000Z';
 await db.batch(["INSERT INTO ins_cursos (id,codigo_jupiter,nome,criado_em) VALUES ('00000000-0000-4000-8000-000000047999','47999','Curso Fictício','2026-12-01T00:00:00.000Z')",
  ...HABS.map((h,i)=>`INSERT INTO ins_habilitacoes (id,curso_id,codigo_jupiter,nome,nome_curto,ordem_principal,criada_em) VALUES ('${h.id}','00000000-0000-4000-8000-000000047999','${h.codigo_jupiter}','${h.nome_curto} fictício','${h.nome_curto}',${i+20},'${agora}')`),
  ...[[CUR.a,0],[CUR.a2,0],[CUR.b,1]].map(([c,i])=>`INSERT INTO ec_curriculos (codigo,curso_id,habilitacao_id,vigente,atualizado_em) VALUES ('${c}','00000000-0000-4000-8000-000000047999','${HABS[i].id}',1,'${agora}')`)].map(s=>db.prepare(s)));
 const dir=mkdtempSync(join(tmpdir(),'gradip-regras-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const arq=join(dir,'Regras.xlsx');writeFileSync(arq,planilha());
 let backups=0;const ctx={arquivo:arq,saida:dir,agora:()=>agora,consulta:async s=>(await db.prepare(s).all()).results,sql:async(nome,l)=>{await db.batch(l.map(x=>db.prepare(x)));},wr:async a=>{backups++;writeFileSync(a[5],'-- rc_conjuntos '+'x'.repeat(1200));}};
 const plano=await importarRegras({...ctx,executar:false});
 assert.equal(plano.regras,'PLANO');assert.equal(plano.escritas_remotas,0);assert.equal(backups,0);assert.equal(plano.recusados.length,3);
 assert.equal((await db.prepare('SELECT count(*) AS n FROM rc_conjuntos').first()).n,0);
 const r=await importarRegras({...ctx,executar:true});
 assert.equal(r.regras,'OK');assert.equal(r.gravados,4);assert.equal(r.ativos_na_base,2);assert.equal(backups,1);assert.equal(r.emails_enviados,0);
 assert.deepEqual((await db.prepare("SELECT id,estado,origem FROM rc_conjuntos ORDER BY id").all()).results.map(x=>[x.id,x.estado,x.origem]),[['RS-A-V1','INATIVO','PLANILHA'],['RS-A-V2','ATIVO','PLANILHA'],['RS-A2-V1','RASCUNHO','PLANILHA'],['RS-B-V1','ATIVO','PLANILHA']]);
 assert.deepEqual((await db.prepare("SELECT codigo,disciplina_id IS NOT NULL AS na_base FROM rc_disciplinas_regra WHERE conjunto_id='RS-A-V2' ORDER BY ordem").all()).results.map(x=>x.na_base),[0,0,0,0,0],'catálogo vazio: todas fora');
 assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results,[]);
 const de_novo=await importarRegras({...ctx,executar:true});assert.equal(de_novo.regras,'NADA_A_IMPORTAR');assert.equal(de_novo.ja_na_base,4);assert.equal(backups,1);
 // O motor da contagem lê o conjunto carregado como o Worker o devolve.
 const c={excedente_eletivas_compensa_livres:1,requisitos:(await db.prepare("SELECT id,rotulo,campo_parser_codigo AS campo,operador,valor,unidade FROM rc_requisitos_numericos WHERE conjunto_id='RS-A-V2' ORDER BY ordem").all()).results,grupos:[],disciplinas:[]};
 const res=calcularContagem(c,{requisitos:{R1:138,R2:30,R3:32,R4:500}});
 assert.equal(res.requisitos.find(x=>x.id==='R3').situacao,'OK_COMPENSADO');
});
