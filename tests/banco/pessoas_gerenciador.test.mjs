import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario,P,I,S,UNIDADE,uuid,um,sql,AGORA,ENV_TESTE} from './apoio/cenario.mjs';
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
