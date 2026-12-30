import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario,relogio,P,I,S,UNIDADE,uuid,um,sql,AGORA,ENV_TESTE} from './apoio/cenario.mjs';
let n=710000;const novo=()=>uuid(++n);
const ficha=(extra={})=>({id:novo(),versao:0,nome:'Estudante Fictícia',numero_usp:String(n),email_usp:`fixture-${n}@usp.br`,email_alternativo:'',drive_pasta_id:'',pasta_nova_id:novo(),vinculos:[{id:novo(),tipo_codigo:'ALUNO',ingresso_ano:2024,ingresso_semestre:1}],...extra});
async function criar(t){const c=await cenario({env:{...ENV_TESTE,MODULOS_HABILITADOS:ENV_TESTE.MODULOS_HABILITADOS+',trt'}});t.after(()=>c.fechar());
 await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id IN (?1,?2,?3)").bind(S.EQUIPE,S.GESTOR,S.LEITOR).run();
 for(const p of [P.EQUIPE,P.GESTOR,P.LEITOR])await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,cargo,origem,registrado_em) VALUES (?1,?2,'SERVIDOR',?3,'Cargo fictício','EQUIPE',?4)").bind(novo(),p,UNIDADE,AGORA).run();
 await c.db.prepare('INSERT INTO ace_mestres VALUES (?1,?2,?3)').bind(P.GESTOR,I.GESTOR,AGORA).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'ins','ADMINISTRADOR',?3,?3,?2)").bind(novo(),P.GESTOR,AGORA).run();
 c.chamar=(op,d={},quem=c.quem.gestor,exec=novo())=>c.servico.alterar(op,{identidade:quem,execucao_id:exec,dados:d});return c;}
const passou=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};

test('Pessoas: ficha completa, atualização, histórico de contatos e repetição sem duplicar',async t=>{
 const c=await criar(t),d=ficha({numero_usp:'0009876',email_alternativo:'alternativo@example.invalid',drive_pasta_id:'pasta-ficticia-12345'}),exec=novo();
 const f=passou(await c.chamar('PES.FICHA.SALVAR',d,c.quem.gestor,exec));assert.equal(f.numero_usp,'0009876');assert.equal(f.vinculos[0].ingresso_ano,2024);assert.equal(f.drive_pasta_id,d.drive_pasta_id);assert.equal(f.versao,1);
 const repetido=await c.chamar('PES.FICHA.SALVAR',d,c.quem.gestor,exec);assert.equal(repetido.resposta,'REPETICAO');assert.equal(repetido.resultado.id,d.id);
 await c.db.prepare('UPDATE pes_vinculos SET unidade_id=?1 WHERE pessoa_id=?2').bind(UNIDADE,d.id).run();
 const e=passou(await c.chamar('PES.FICHA.SALVAR',{...d,versao:f.versao,nome:'Nome editado',email_alternativo:'',drive_pasta_id:'',vinculos:f.vinculos}));assert.equal(e.versao,2);assert.equal(e.email_alternativo,null);assert.equal(e.vinculos[0].unidade_id,UNIDADE,'edição preserva unidade do vínculo de aluno anterior');assert.equal(e.drive_pasta_id,null);
 assert.equal((await um(c.db,'SELECT count(*) n FROM pes_emails WHERE pessoa_id=?1',d.id)).n,2);assert.equal((await um(c.db,'SELECT count(*) n FROM doc_pastas WHERE pessoa_id=?1',d.id)).n,1);
 const lista=passou(await c.chamar('PES.PESSOAS.LISTAR',{termo:'nome editado',tipo:'ALUNO',pagina:0}));assert.equal(lista.total,1);assert.equal(lista.pessoas[0].id,d.id);
 assert.ok(!JSON.stringify(await sql(c.db,'SELECT * FROM aud_alteracoes')).includes(d.email_alternativo));assert.ok(!JSON.stringify(await sql(c.db,'SELECT * FROM aud_eventos')).includes(d.email_usp));
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);assert.equal((await um(c.db,'SELECT count(*) n FROM int_tarefas')).n,0);
});

test('Pessoas: cargo/setor, aluno e docente simultâneos; duplicidade e concorrência não deixam ficha parcial',async t=>{
 const c=await criar(t),d=ficha();d.vinculos.push({id:novo(),tipo_codigo:'DOCENTE',unidade_id:UNIDADE,cargo:'Professor fictício'});const f=passou(await c.chamar('PES.FICHA.SALVAR',d));assert.equal(f.vinculos.length,2);assert.equal(f.vinculos.find(v=>v.tipo_codigo==='DOCENTE').cargo,'Professor fictício');
 for(const extra of [{numero_usp:d.numero_usp},{email_usp:d.email_usp}]){const x=ficha(extra);const r=await c.chamar('PES.FICHA.SALVAR',x);assert.notEqual(r.resposta,'SUCESSO');assert.equal(await um(c.db,'SELECT id FROM pes_pessoas WHERE id=?1',x.id),null);}
 const p=ficha({drive_pasta_id:'pasta-unica-ficticia'});passou(await c.chamar('PES.FICHA.SALVAR',p));const x=ficha({drive_pasta_id:p.drive_pasta_id});assert.equal((await c.chamar('PES.FICHA.SALVAR',x)).motivo,'PASTA_DE_OUTRA_PESSOA');assert.equal(await um(c.db,'SELECT id FROM pes_pessoas WHERE id=?1',x.id),null);
 passou(await c.chamar('PES.FICHA.SALVAR',{...d,versao:f.versao,nome:'Primeira edição',vinculos:f.vinculos}));assert.equal((await c.chamar('PES.FICHA.SALVAR',{...d,versao:f.versao,nome:'Edição obsoleta',vinculos:f.vinculos})).motivo,'VERSAO_SUPERADA');
 assert.equal((await um(c.db,'SELECT nome FROM pes_pessoas WHERE id=?1',d.id)).nome,'Primeira edição');
});

test('Pessoas: escopo por setor e só leitura são aplicados no servidor, aluno não acessa fichas',async t=>{
 const c=await criar(t),a=ficha(),b=ficha({vinculos:[{id:novo(),tipo_codigo:'SERVIDOR',unidade_id:UNIDADE,cargo:'Secretaria'}]});passou(await c.chamar('PES.FICHA.SALVAR',a));passou(await c.chamar('PES.FICHA.SALVAR',b));
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,escopo_unidade_id,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'pes','LEITOR',?3,?4,?4,?5)").bind(novo(),P.LEITOR,UNIDADE,AGORA,P.GESTOR).run();
 const l=passou(await c.chamar('PES.PESSOAS.LISTAR',{},c.quem.leitor));assert.ok(l.pessoas.some(p=>p.id===b.id));assert.ok(!l.pessoas.some(p=>p.id===a.id));
 // Índice da busca instantânea: mesmo escopo, só as colunas da lista.
 const ix=passou(await c.chamar('PES.PESSOAS.LISTAR',{indice:true},c.quem.leitor));assert.equal(ix.completo,1);assert.equal(ix.total,ix.pessoas.length);assert.ok(ix.pessoas.some(p=>p.id===b.id));assert.ok(!ix.pessoas.some(p=>p.id===a.id));
 assert.deepEqual(Object.keys(ix.pessoas.find(p=>p.id===b.id)).sort(),['email_usp','id','ingresso','nome','nome_normalizado','numero_usp','selo_psi','vinculos']);
 const todos=passou(await c.chamar('PES.PESSOAS.LISTAR',{indice:true}));assert.ok(todos.pessoas.some(p=>p.id===a.id)&&todos.pessoas.some(p=>p.id===b.id));assert.equal(todos.pessoas.find(p=>p.id===a.id).ingresso,'2024/1');
 for(const d of [{indice:true,termo:'x'},{indice:false},{indice:true,pagina:0}])assert.equal((await c.chamar('PES.PESSOAS.LISTAR',d)).motivo,'CAMPO_INVALIDO');
 assert.notEqual((await c.chamar('PES.FICHA.ABRIR',{id:a.id},c.quem.leitor)).resposta,'SUCESSO');assert.equal(passou(await c.chamar('PES.FICHA.ABRIR',{id:b.id},c.quem.leitor)).id,b.id);
 assert.equal((await c.chamar('PES.FICHA.SALVAR',ficha(),c.quem.leitor)).motivo,'PERFIL_SEM_OPERACAO');assert.equal((await c.chamar('PES.FICHA.ABRIR',{id:b.id},c.quem.aluno)).resposta,'NEGADO');
 assert.equal((await c.chamar('ACE.PERFIS.CONSULTAR',{id:b.id},c.quem.equipe)).resposta,'NEGADO');
});

test('Pessoas: somente mestre concede módulos; perfil não vai a aluno; troca de acesso revoga sessão',async t=>{
 const c=await criar(t),d=ficha({vinculos:[{id:novo(),tipo_codigo:'SERVIDOR',unidade_id:UNIDADE,cargo:'Secretaria'}]});passou(await c.chamar('PES.FICHA.SALVAR',d));
 const grant=(extra={})=>({id:d.id,modulo:'gh',perfil:'DEPARTAMENTO',escopo_unidade_id:UNIDADE,versao:0,atribuicao_nova_id:novo(),...extra});
 const perfil=passou(await c.chamar('ACE.PERFIS.CONSULTAR',{id:d.id},c.quem.gestor));assert.ok(perfil.modulos.some(m=>m.codigo==='fin'&&!m.implementado));
 assert.equal((await c.chamar('ACE.PERFIL.SALVAR',grant({escopo_unidade_id:null}),c.quem.gestor)).motivo,'ESCOPO_INVALIDO');passou(await c.chamar('ACE.PERFIL.SALVAR',grant(),c.quem.gestor));
 const atrib=await um(c.db,"SELECT * FROM ace_atribuicoes WHERE pessoa_id=?1 AND modulo_codigo='gh' AND revogada_em IS NULL",d.id);assert.equal(atrib.escopo_unidade_id,UNIDADE);
 passou(await c.chamar('ACE.PERFIL.SALVAR',grant({perfil:'OPERADOR',escopo_unidade_id:null,versao:atrib.versao,atribuicao_anterior_id:atrib.id}),c.quem.gestor));assert.equal((await c.chamar('ACE.PERFIL.SALVAR',grant({perfil:'DEPARTAMENTO',versao:atrib.versao,atribuicao_anterior_id:atrib.id}),c.quem.gestor)).motivo,'VERSAO_SUPERADA');const atual=await um(c.db,"SELECT id,versao FROM ace_atribuicoes WHERE pessoa_id=?1 AND modulo_codigo='gh' AND revogada_em IS NULL",d.id);passou(await c.chamar('ACE.PERFIL.SALVAR',grant({perfil:null,versao:atual.versao,atribuicao_anterior_id:atual.id}),c.quem.gestor));assert.equal((await um(c.db,"SELECT count(*) n FROM ace_atribuicoes WHERE pessoa_id=?1 AND revogada_em IS NULL",d.id)).n,0);
 const aluno=ficha();passou(await c.chamar('PES.FICHA.SALVAR',aluno));assert.equal((await c.chamar('ACE.PERFIL.SALVAR',grant({id:aluno.id}),c.quem.gestor)).motivo,'VINCULO_DE_EQUIPE_OBRIGATORIO');
 const setor=passou(await c.chamar('INS.SETOR.SALVAR',{id:novo(),sigla:'PSA-FICT',nome:'Departamento fictício PSA',tipo:'DEPARTAMENTO',versao:0},c.quem.gestor));assert.equal(setor.sigla,'PSA-FICT');
 assert.equal((await c.chamar('ACE.ATRIBUICAO.REVOGAR',{id:(await um(c.db,"SELECT id FROM ace_atribuicoes WHERE pessoa_id=?1 AND modulo_codigo='ace'",P.GESTOR)).id,versao:1,motivo:'teste'},c.quem.gestor)).motivo,'MESTRE_PROTEGIDO');
});

test('Pessoas: mestre não perde vínculo/e-mail e alteração de e-mail revoga acesso anterior',async t=>{
 const c=await criar(t);await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES ('mestre-ficticio@usp.br',?1,'INSTITUCIONAL',1,'EQUIPE',?2)").bind(P.GESTOR,AGORA).run();
 const root=ficha({id:P.GESTOR,versao:1,email_usp:'outra-conta@usp.br',vinculos:[{id:novo(),tipo_codigo:'SERVIDOR',unidade_id:UNIDADE,cargo:'Administrador'}]});assert.equal((await c.chamar('PES.FICHA.SALVAR',root)).motivo,'MESTRE_PROTEGIDO');
 const d=ficha({id:P.EQUIPE,versao:1,email_usp:'nova-equipe@usp.br',vinculos:[{id:novo(),tipo_codigo:'SERVIDOR',unidade_id:UNIDADE,cargo:'Atendimento'}]});passou(await c.chamar('PES.FICHA.SALVAR',d));assert.equal((await um(c.db,'SELECT motivo_encerramento FROM ace_sessoes WHERE id=?1',S.EQUIPE)).motivo_encerramento,'REVOGACAO');assert.ok((await um(c.db,'SELECT bloqueada_em FROM ace_identidades WHERE id=?1',I.EQUIPE)).bloqueada_em);
});

test('Pessoas: revogação após preparar e falha interna não deixam edição nem contato parcial',async t=>{
 const c=await criar(t),d=ficha();const plano=await c.servico.preparar('PES.FICHA.SALVAR',{identidade:c.quem.gestor,execucao_id:novo(),dados:d});assert.ok(plano.plano,JSON.stringify(plano));
 await c.db.prepare('DELETE FROM ace_mestres WHERE pessoa_id=?1').bind(P.GESTOR).run();const r=await c.servico.executar(plano.plano);assert.equal(r.resposta,'NEGADO');assert.equal(await um(c.db,'SELECT id FROM pes_pessoas WHERE id=?1',d.id),null);
 await c.db.prepare('INSERT INTO ace_mestres (pessoa_id,identidade_id,registrada_em) VALUES (?1,?2,?3)').bind(P.GESTOR,I.GESTOR,AGORA).run();
 await c.db.prepare("CREATE TRIGGER fixture_falha_contato BEFORE INSERT ON pes_contatos BEGIN SELECT RAISE(ABORT,'falha ficticia'); END").run();const x=ficha();assert.equal((await c.chamar('PES.FICHA.SALVAR',x)).resposta,'FALHA');assert.equal(await um(c.db,'SELECT id FROM pes_pessoas WHERE id=?1',x.id),null);assert.equal((await um(c.db,'SELECT count(*) n FROM pes_emails WHERE endereco=?1',x.email_usp)).n,0);assert.equal((await um(c.db,'SELECT count(*) n FROM sis_execucoes_em_curso')).n,0);
});

test('Pessoas: não concede por e-mail, remoção do último vínculo encerra somente as sessões da equipe',async t=>{
 const c=await criar(t);const grant={id:P.EQUIPE,modulo:'gh',perfil:'DEPARTAMENTO',escopo_unidade_id:UNIDADE,versao:0,atribuicao_nova_id:novo()};passou(await c.chamar('ACE.PERFIL.SALVAR',grant,c.quem.gestor));
 assert.equal((await um(c.db,'SELECT motivo_encerramento FROM ace_sessoes WHERE id=?1',S.EQUIPE)).motivo_encerramento,'REVOGACAO');
 // Revogada, a sessão não consegue usar uma atribuição que ainda existe.
 assert.equal((await c.chamar('PES.GERENCIADOR.CONSULTAR',{},c.quem.equipe)).motivo,'SESSAO_INVALIDA');
 await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=NULL,motivo_encerramento=NULL WHERE id=?1").bind(S.EQUIPE).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'pes','ADMINISTRADOR',?3,?3,?2)").bind(novo(),P.GESTOR,AGORA).run();
 const remove=ficha({id:P.EQUIPE,versao:1,email_usp:'nova-pessoa@usp.br',vinculos:[]});passou(await c.chamar('PES.FICHA.SALVAR',remove,c.quem.gestor));assert.equal((await um(c.db,'SELECT count(*) n FROM ace_atribuicoes WHERE pessoa_id=?1 AND revogada_em IS NULL',P.EQUIPE)).n,0);assert.equal((await um(c.db,"SELECT count(*) n FROM ace_sessoes WHERE identidade_id=?1 AND portal='EQUIPE' AND encerrada_em IS NULL",I.EQUIPE)).n,0);
 const alunos=await um(c.db,'SELECT encerrada_em FROM ace_sessoes WHERE id=?1',S.ALUNO);assert.equal(alunos.encerrada_em,null);const historico=passou(await c.chamar('PES.FICHA.ABRIR',{id:P.EQUIPE},c.quem.gestor));assert.deepEqual(historico.vinculos,[]);passou(await c.chamar('PES.FICHA.SALVAR',{...remove,versao:historico.versao,nome:'Cadastro histórico editado'},c.quem.gestor));
});

// PES-R10 (D-65): onde a pessoa trabalhou não se perde na troca. A sessão de
// teste vale até 2030, porque os casos andam meses no relógio.
const SETOR_B=uuid(720001),SETOR_C=uuid(720002);
async function comSetores(t){const c=await criar(t);await c.db.prepare("UPDATE ace_sessoes SET expira_em='2030-01-01T00:00:00.000Z'").run();
 for(const [id,sigla] of [[SETOR_B,'SFB'],[SETOR_C,'SFC']])await c.db.prepare("INSERT INTO ins_unidades(id,sigla,nome,ambito,tipo_codigo,criada_em,atualizada_em) VALUES (?1,?2,?2,'IPUSP','DEPARTAMENTO',?3,?3)").bind(id,sigla,AGORA).run();
 c.salvar=async(f,extra={})=>passou(await c.chamar('PES.FICHA.SALVAR',{id:f.id,versao:f.versao,nome:f.nome,numero_usp:f.numero_usp,email_usp:f.email_usp,email_alternativo:f.email_alternativo,drive_pasta_id:f.drive_pasta_id,pasta_nova_id:novo(),vinculos:f.vinculos,...extra}));
 c.trocar=(f,muda)=>c.salvar(f,{vinculos:f.vinculos.map(v=>v.tipo_codigo==='ALUNO'?v:{...v,...muda})});
 c.periodos=id=>sql(c.db,"SELECT id,unidade_id,cargo,inicio,encerrado_em,motivo_encerramento FROM pes_vinculos WHERE pessoa_id=?1 AND tipo_codigo='SERVIDOR' ORDER BY registrado_em,rowid",id);
 c.servidor=async(extra={})=>passou(await c.chamar('PES.FICHA.SALVAR',ficha({vinculos:[{id:novo(),tipo_codigo:'SERVIDOR',unidade_id:UNIDADE,cargo:'Secretaria',...extra}]})));
 return c;}

test('Histórico: mudar o setor ou o cargo encerra o período e abre outro, com as datas de São Paulo',async t=>{
 const c=await comSetores(t),f=await c.servidor(),primeiro=f.vinculos[0].id;
 // 02h30 UTC de 10/04 ainda é 09/04 em São Paulo.
 await relogio(c.db,'2027-04-10T02:30:00.000Z');const g=await c.trocar(f,{unidade_id:SETOR_B});
 assert.equal(g.vinculos.length,1);assert.equal(g.vinculos[0].unidade_id,SETOR_B);assert.notEqual(g.vinculos[0].id,primeiro);
 await relogio(c.db,'2027-08-02T15:00:00.000Z');const h=await c.trocar(g,{cargo:'Chefia técnica'});
 const p=await c.periodos(f.id);
 assert.deepEqual(p.map(x=>[x.unidade_id,x.cargo,x.inicio,x.encerrado_em]),[[UNIDADE,'Secretaria',null,'2027-04-09'],[SETOR_B,'Secretaria','2027-04-09','2027-08-02'],[SETOR_B,'Chefia técnica','2027-08-02',null]]);
 assert.equal(p[0].id,primeiro);assert.ok(p.slice(0,2).every(x=>x.motivo_encerramento==='Mudança de setor ou cargo na ficha.'));assert.equal(h.vinculos[0].id,p[2].id);
 // Tirar o setor também é mudança: o anterior fica e o atual passa a vazio.
 await relogio(c.db,'2027-09-01T15:00:00.000Z');const s=await c.trocar(h,{unidade_id:null});assert.equal(s.vinculos[0].unidade_id,null);assert.equal((await c.periodos(f.id)).length,4);
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('Histórico: salvar sem mudança, completar campo vazio ou corrigir no mesmo dia não cria período',async t=>{
 const c=await comSetores(t);
 const vazio=await c.servidor({unidade_id:null,cargo:null});await relogio(c.db,'2027-05-10T15:00:00.000Z');
 const cheio=await c.trocar(vazio,{unidade_id:UNIDADE,cargo:'Secretaria'});
 assert.deepEqual((await c.periodos(vazio.id)).map(x=>[x.unidade_id,x.cargo,x.inicio,x.encerrado_em]),[[UNIDADE,'Secretaria',null,null]],'completar não afirma uma data de início');
 const igual=await c.salvar(cheio,{nome:'Nome corrigido'});assert.equal(igual.vinculos[0].id,vazio.vinculos[0].id);assert.equal((await c.periodos(vazio.id)).length,1);
 // Setor escolhido por engano e corrigido no mesmo dia: vale só o certo.
 await relogio(c.db,'2027-06-01T13:00:00.000Z');const engano=await c.trocar(igual,{unidade_id:SETOR_C});
 await relogio(c.db,'2027-06-01T13:05:00.000Z');await c.trocar(engano,{unidade_id:SETOR_B});
 assert.deepEqual((await c.periodos(vazio.id)).map(x=>[x.unidade_id,x.inicio,x.encerrado_em]),[[UNIDADE,null,'2027-06-01'],[SETOR_B,'2027-06-01',null]]);
 // A correção sem período novo continua explicada na trilha.
 const trilha=await sql(c.db,"SELECT valor_anterior,valor_novo FROM aud_alteracoes WHERE tabela='pes_vinculos' AND campo='unidade_id' AND operacao_registro='ALTERACAO' ORDER BY id");
 assert.deepEqual(trilha,[{valor_anterior:null,valor_novo:UNIDADE},{valor_anterior:SETOR_C,valor_novo:SETOR_B}]);
 assert.ok(!JSON.stringify(await sql(c.db,'SELECT * FROM aud_alteracoes')).includes('Secretaria'),'cargo é texto livre e não entra na trilha');
});

test('Histórico: docente e servidor têm períodos próprios, e o vínculo de aluno não muda',async t=>{
 const c=await comSetores(t);
 const f=passou(await c.chamar('PES.FICHA.SALVAR',ficha({vinculos:[{id:novo(),tipo_codigo:'ALUNO',ingresso_ano:2024,ingresso_semestre:1},{id:novo(),tipo_codigo:'SERVIDOR',unidade_id:UNIDADE,cargo:'Secretaria'},{id:novo(),tipo_codigo:'DOCENTE',unidade_id:UNIDADE,cargo:'Professor'}]})));
 const id=(x,tipo)=>x.vinculos.find(v=>v.tipo_codigo===tipo).id;
 await relogio(c.db,'2027-04-10T15:00:00.000Z');
 const g=await c.salvar(f,{vinculos:f.vinculos.map(v=>v.tipo_codigo==='SERVIDOR'?{...v,unidade_id:SETOR_B}:v)});
 assert.notEqual(id(g,'SERVIDOR'),id(f,'SERVIDOR'));assert.equal(id(g,'DOCENTE'),id(f,'DOCENTE'));assert.equal(id(g,'ALUNO'),id(f,'ALUNO'));
 assert.equal(g.vinculos.find(v=>v.tipo_codigo==='ALUNO').ingresso_ano,2024);
 // Sair e voltar: o vínculo que volta não herda a data da mudança antiga.
 await relogio(c.db,'2027-05-10T15:00:00.000Z');const fora=await c.salvar(g,{vinculos:g.vinculos.filter(v=>v.tipo_codigo!=='SERVIDOR')});
 await relogio(c.db,'2027-07-10T15:00:00.000Z');await c.salvar(fora,{vinculos:[...fora.vinculos,{id:novo(),tipo_codigo:'SERVIDOR',unidade_id:SETOR_B,cargo:'Secretaria'}]});
 assert.deepEqual((await c.periodos(f.id)).map(x=>[x.unidade_id,x.inicio,x.encerrado_em]),[[UNIDADE,null,'2027-04-10'],[SETOR_B,'2027-04-10','2027-05-10'],[SETOR_B,null,null]]);
});

test('Histórico: o alcance por setor segue só o setor atual, e o acesso da pessoa não cai na troca',async t=>{
 const c=await comSetores(t),f=await c.servidor();
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,escopo_unidade_id,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'pes','LEITOR',?3,?4,?4,?5)").bind(novo(),P.LEITOR,UNIDADE,AGORA,P.GESTOR).run();
 const ve=async()=>passou(await c.chamar('PES.PESSOAS.LISTAR',{indice:true},c.quem.leitor)).pessoas.some(p=>p.id===f.id);
 assert.equal(await ve(),true);
 passou(await c.chamar('ACE.PERFIL.SALVAR',{id:f.id,modulo:'gh',perfil:'OPERADOR',escopo_unidade_id:null,versao:0,atribuicao_nova_id:novo()}));
 await relogio(c.db,'2027-03-02T15:00:00.000Z');
 const g=await c.trocar(f,{unidade_id:SETOR_B});
 assert.equal(await ve(),false,'quem só alcança o setor antigo deixa de ver a pessoa');assert.equal((await c.periodos(f.id)).length,2);
 assert.equal((await um(c.db,'SELECT count(*) n FROM ace_atribuicoes WHERE pessoa_id=?1 AND revogada_em IS NULL',f.id)).n,1);
 assert.equal(passou(await c.chamar('PES.PESSOAS.LISTAR',{indice:true})).pessoas.filter(p=>p.id===f.id).length,1);
 // Volta ao setor antigo: terceiro período, sem reabrir o primeiro.
 await relogio(c.db,'2027-03-02T19:00:00.000Z');await c.db.prepare("UPDATE pes_vinculos SET registrado_em='2027-03-01T15:00:00.000Z' WHERE id=?1").bind(g.vinculos[0].id).run();
 await c.trocar(g,{unidade_id:UNIDADE});assert.equal(await ve(),true);assert.equal((await c.periodos(f.id)).length,3);
});

test('Histórico: mestre troca o próprio setor sem perder o acesso; repetição e falha não duplicam período',async t=>{
 const c=await comSetores(t);await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES ('mestre-ficticio@usp.br',?1,'INSTITUCIONAL',1,'EQUIPE',?2)").bind(P.GESTOR,AGORA).run();
 await c.db.prepare("UPDATE ace_identidades SET email_login='mestre-ficticio@usp.br' WHERE id=?1").bind(I.GESTOR).run();
 await relogio(c.db,'2027-03-02T15:00:00.000Z');
 const f=passou(await c.chamar('PES.FICHA.ABRIR',{id:P.GESTOR})),d={id:f.id,versao:f.versao,nome:f.nome,numero_usp:'4000001',email_usp:'mestre-ficticio@usp.br',email_alternativo:'',drive_pasta_id:'',pasta_nova_id:novo(),vinculos:f.vinculos.map(v=>({...v,unidade_id:SETOR_B}))};
 await c.db.prepare("CREATE TRIGGER fixture_falha_periodo BEFORE INSERT ON pes_vinculos BEGIN SELECT RAISE(ABORT,'falha ficticia'); END").run();
 assert.equal((await c.chamar('PES.FICHA.SALVAR',d)).resposta,'FALHA');assert.deepEqual((await c.periodos(P.GESTOR)).map(x=>[x.unidade_id,x.encerrado_em]),[[UNIDADE,null]]);
 await c.db.prepare('DROP TRIGGER fixture_falha_periodo').run();
 const exec=novo();passou(await c.chamar('PES.FICHA.SALVAR',d,c.quem.gestor,exec));assert.equal((await c.chamar('PES.FICHA.SALVAR',d,c.quem.gestor,exec)).resposta,'REPETICAO');
 assert.equal((await c.periodos(P.GESTOR)).length,2);assert.equal((await um(c.db,'SELECT count(*) n FROM ace_mestres WHERE pessoa_id=?1',P.GESTOR)).n,1);
 assert.equal((await um(c.db,'SELECT encerrada_em FROM ace_sessoes WHERE id=?1',S.GESTOR)).encerrada_em,null);passou(await c.chamar('PES.FICHA.ABRIR',{id:P.GESTOR}));
});

// Ressalvas 07 e 08 do cronograma dos chamados.
test('Histórico: quem só alcança um setor abre a pessoa sem ver onde ela trabalhou antes',async t=>{
 const c=await comSetores(t),f=await c.servidor();
 const atribuicao=novo();await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,escopo_unidade_id,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'pes','LEITOR',?3,?4,?4,?5)").bind(atribuicao,P.LEITOR,SETOR_B,AGORA,P.GESTOR).run();
 await relogio(c.db,'2027-03-02T15:00:00.000Z');const g=await c.trocar(f,{unidade_id:SETOR_B}),atual=g.vinculos[0].id;
 const leituras=['PES.FICHA.ABRIR','PES.PESSOA.ABRIR'];
 for(const op of leituras)assert.deepEqual(passou(await c.chamar(op,{id:f.id},c.quem.leitor)).vinculos.map(v=>[v.id,v.unidade_id]),[[atual,SETOR_B]],`${op}: o setor novo vê só o período atual`);
 await c.db.prepare('UPDATE ace_atribuicoes SET escopo_unidade_id=?2 WHERE id=?1').bind(atribuicao,UNIDADE).run();
 for(const op of leituras)assert.equal((await c.chamar(op,{id:f.id},c.quem.leitor)).motivo,'FORA_DO_ESCOPO',`${op}: o setor antigo não abre mais a pessoa`);
 // Quem alcança todos os setores lê os dois períodos.
 assert.deepEqual(passou(await c.chamar('PES.PESSOA.ABRIR',{id:f.id})).vinculos.map(v=>v.unidade_id).sort(),[UNIDADE,SETOR_B].sort());
});

test('Histórico: duas mudanças de setor no mesmo dia são reconstruídas pela trilha, com a hora de cada uma',async t=>{
 const c=await comSetores(t),f=await c.servidor();
 await relogio(c.db,'2027-06-01T13:00:00.000Z');const g=await c.trocar(f,{unidade_id:SETOR_B,cargo:'Cargo do meio'});
 await relogio(c.db,'2027-06-01T18:00:00.000Z');await c.trocar(g,{unidade_id:SETOR_C,cargo:'Cargo do fim'});
 assert.deepEqual((await c.periodos(f.id)).map(x=>[x.unidade_id,x.cargo,x.inicio,x.encerrado_em]),[[UNIDADE,'Secretaria',null,'2027-06-01'],[SETOR_C,'Cargo do fim','2027-06-01',null]],'no cadastro fica um período por dia de mudança');
 const passos=await sql(c.db,"SELECT e.ocorrido_em AS em,a.valor_anterior AS de,a.valor_novo AS para FROM aud_alteracoes AS a JOIN aud_eventos AS e ON e.seq=a.evento_seq WHERE a.tabela='pes_vinculos' AND a.campo='unidade_id' AND a.registro_id=?1 ORDER BY a.id",g.vinculos[0].id);
 assert.deepEqual(passos,[{em:'2027-06-01T13:00:00.000Z',de:null,para:SETOR_B},{em:'2027-06-01T18:00:00.000Z',de:SETOR_B,para:SETOR_C}],'o setor em que ela estava entre as duas mudanças continua conhecido');
 // Do cargo do meio fica só a marca de que mudou: é texto livre (DP-21).
 const cargo=await sql(c.db,"SELECT valor_anterior,valor_novo FROM aud_alteracoes WHERE tabela='pes_vinculos' AND campo='cargo' AND registro_id=?1",g.vinculos[0].id);
 assert.equal(cargo.length,1);assert.ok(!JSON.stringify(await sql(c.db,'SELECT * FROM aud_alteracoes')).includes('Cargo do'));
});
