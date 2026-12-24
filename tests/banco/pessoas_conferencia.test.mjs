import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario,P,I,S,UNIDADE,uuid,um,sql,AGORA,ENV_TESTE} from './apoio/cenario.mjs';
let numero=760000;const novo=()=>uuid(++numero);
const passou=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};

async function preparar(t){
 const c=await cenario({env:{...ENV_TESTE,MODULOS_HABILITADOS:ENV_TESTE.MODULOS_HABILITADOS+',trt'}});t.after(()=>c.fechar());
 await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id IN (?1,?2,?3)").bind(S.EQUIPE,S.GESTOR,S.LEITOR).run();
 for(const pessoa of [P.EQUIPE,P.GESTOR,P.LEITOR])await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,cargo,origem,registrado_em) VALUES(?1,?2,'SERVIDOR',?3,'Cargo fictício','EQUIPE',?4)").bind(novo(),pessoa,UNIDADE,AGORA).run();
 await c.db.prepare('INSERT INTO ace_mestres VALUES(?1,?2,?3)').bind(P.GESTOR,I.GESTOR,AGORA).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'pes','ADMINISTRADOR',?3,?3,?2)").bind(novo(),P.GESTOR,AGORA).run();
 c.chamar=(dados={},quem=c.quem.gestor)=>c.servico.alterar('PES.PESSOAS.LISTAR',{identidade:quem,execucao_id:novo(),dados:{termo:'Conferência fictícia',resumo:true,...dados}});
 return c;
}

async function pessoa(c,chave,{tipo='ALUNO',email=true,alternativo=false,ingresso=2024,cargo='Cargo fictício',setor=UNIDADE,pastas=[],principal=false,emails=[],confirmar=false,encerrado=false,arquivada=false,incorporada=false}={}){
 const id=novo(),vinculo=novo(),nome='Conferência fictícia '+chave;
 await c.db.prepare("INSERT INTO pes_pessoas(id,nome,nome_normalizado,numero_usp,origem,criada_em,atualizada_em,arquivada_em,incorporada_por_id,incorporada_em) VALUES(?1,?2,?3,?4,'MIGRACAO',?5,?5,?6,?7,?8)").bind(id,nome,nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),String(numero),AGORA,arquivada?AGORA:null,incorporada?P.GESTOR:null,incorporada?AGORA:null).run();
 if(email){const contato=`conferencia-${numero}@usp.br`;await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES(?1,?2,'INSTITUCIONAL',1,'MIGRACAO',?3)").bind(contato,id,AGORA).run();
  const alt=alternativo?`conferencia-${numero}@example.invalid`:null;if(alt)await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES(?1,?2,'OUTRO',0,'MIGRACAO',?3)").bind(alt,id,AGORA).run();
  await c.db.prepare('INSERT INTO pes_contatos (pessoa_id,email_usp,email_alternativo) VALUES(?1,?2,?3)').bind(id,contato,alt).run();
 }
 for(const endereco of emails)await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES(?1,?2,'OUTRO',0,'MIGRACAO',?3)").bind(endereco,id,AGORA).run();
 await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,cargo,origem,registrado_em,encerrado_em) VALUES(?1,?2,?3,?4,?5,'MIGRACAO',?6,?7)").bind(vinculo,id,tipo,setor,cargo,AGORA,encerrado?'2027-02-01':null).run();
 if(tipo==='ALUNO')await c.db.prepare('INSERT INTO pes_vinculos_aluno(vinculo_id,ingresso_ano) VALUES(?1,?2)').bind(vinculo,ingresso).run();
 for(const pasta of pastas)await c.db.prepare("INSERT INTO doc_pastas_importadas VALUES(?1,?2,'[]',?3)").bind(id,pasta,AGORA).run();
 if(principal)await c.db.prepare("INSERT INTO doc_pastas(id,finalidade,pessoa_id,nome,drive_pasta_id,estado,criada_em) VALUES(?1,'PESSOA',?2,'Pasta fictícia',?3,'NO_DRIVE',?4)").bind(novo(),id,pastas[0]??'pasta-ficticia-'+numero,AGORA).run();
 if(confirmar)await c.db.prepare("INSERT INTO ace_identidades(id,provedor,sujeito,email_login,pessoa_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em) VALUES(?1,'GOOGLE',?2,?3,?4,'AUTOMATICA',?5,?5)").bind(novo(),'conferencia-'+numero,'identidade-'+numero+'@usp.br',id,AGORA).run();
 return {id,vinculo};
}

test('Conferência: pendências reais, opcionais separados, vínculos ativos e candidatos preservados',async t=>{
 const c=await preparar(t);
 const ausente=await pessoa(c,'sem contato',{email:false,ingresso:null});
 const ambiguo=await pessoa(c,'contato a escolher',{email:false,emails:['candidato-conferencia-a@usp.br','candidato-conferencia-b@usp.br']});
 const pastas=await pessoa(c,'pastas a escolher',{pastas:['pasta-conferencia-001','pasta-conferencia-002']});
 const funcional=await pessoa(c,'servidor',{tipo:'SERVIDOR',cargo:null,setor:null,confirmar:true});
 const opcional=await pessoa(c,'somente opcionais');
 await pessoa(c,'completo',{alternativo:true,principal:true});
 await pessoa(c,'vínculo encerrado',{tipo:'DOCENTE',cargo:null,setor:null,encerrado:true,alternativo:true,principal:true});
 await pessoa(c,'arquivado',{email:false,ingresso:null,arquivada:true});
 await pessoa(c,'incorporado',{email:false,ingresso:null,incorporada:true});
 const r=passou(await c.chamar());assert.equal(r.total,7);assert.equal(r.conferencia.total,7);assert.equal(r.conferencia.pessoas_a_conferir,4);
 const totais=r.conferencia.totais;for(const k of ['EMAIL_USP_AUSENTE','EMAIL_USP_ESCOLHER','INGRESSO_AUSENTE','CARGO_SETOR_AUSENTE','PASTA_ESCOLHER','CONTA_CONFIRMAR'])assert.equal(totais[k],1,k);
 assert.ok(totais.EMAIL_ALTERNATIVO_AUSENTE>0);assert.ok(totais.PASTA_AUSENTE>0);
 assert.deepEqual(r.pessoas.find(p=>p.id===opcional.id).conferencias,['EMAIL_ALTERNATIVO_AUSENTE','PASTA_AUSENTE']);
 assert.equal(passou(await c.chamar({pendencia:'A_CONFERIR'})).total,4);
 for(const [filtro,id] of [['EMAIL_USP_AUSENTE',ausente.id],['EMAIL_USP_ESCOLHER',ambiguo.id],['PASTA_ESCOLHER',pastas.id],['CARGO_SETOR_AUSENTE',funcional.id]])assert.deepEqual(passou(await c.chamar({pendencia:filtro})).pessoas.map(p=>p.id),[id]);
 // Salvar a escolha pelo serviço existente retira a pendência sem apagar as candidatas.
 const ficha=passou(await c.servico.alterar('PES.FICHA.ABRIR',{identidade:c.quem.gestor,execucao_id:novo(),dados:{id:pastas.id}}));
 const {mestre,pastas_importadas,emails_cadastrados,selo_psi,...d}=ficha;
 passou(await c.servico.alterar('PES.FICHA.SALVAR',{identidade:c.quem.gestor,execucao_id:novo(),dados:{...d,pasta_nova_id:novo(),drive_pasta_id:pastas_importadas[0]}}));
 assert.equal(passou(await c.chamar({pendencia:'PASTA_ESCOLHER'})).total,0);assert.equal((await um(c.db,'SELECT count(*) n FROM doc_pastas_importadas WHERE pessoa_id=?1',pastas.id)).n,2);
 assert.equal((await um(c.db,'SELECT count(*) n FROM int_tarefas')).n,0);assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('Conferência: contagens respeitam setor, busca e vínculo; confirmação de conta só para mestre',async t=>{
 const c=await preparar(t),dentro=await pessoa(c,'de dentro',{tipo:'SERVIDOR',cargo:null,confirmar:true}),fora=await pessoa(c,'de fora',{tipo:'DOCENTE',setor:null,cargo:null,confirmar:true});
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,escopo_unidade_id,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'pes','LEITOR',?3,?4,?4,?5)").bind(novo(),P.LEITOR,UNIDADE,AGORA,P.GESTOR).run();
 const r=passou(await c.chamar({},c.quem.leitor));assert.equal(r.total,1);assert.equal(r.conferencia.total,1);assert.equal(r.conferencia.totais.CARGO_SETOR_AUSENTE,1);assert.ok(!('CONTA_CONFIRMAR' in r.conferencia.totais));assert.equal(r.conferencia.contas_visiveis,0);
 assert.deepEqual(r.pessoas.map(p=>p.id),[dentro.id]);assert.ok(!r.pessoas[0].conferencias.includes('CONTA_CONFIRMAR'));assert.ok(!JSON.stringify(r).includes(fora.id));
 assert.equal((await c.chamar({pendencia:'CONTA_CONFIRMAR'},c.quem.leitor)).motivo,'SOMENTE_MESTRE');assert.equal((await c.chamar({pendencia:'CONTA_CONFIRMAR'},c.quem.equipe)).motivo,'SOMENTE_MESTRE');
 const root=passou(await c.chamar({tipo:'DOCENTE'}));assert.equal(root.conferencia.total,1);assert.equal(root.conferencia.totais.CONTA_CONFIRMAR,1);assert.equal(root.pessoas[0].id,fora.id);
 const sem=passou(await c.chamar({termo:'Conferência fictícia inexistente'}));assert.equal(sem.total,0);assert.equal(sem.conferencia.pessoas_a_conferir,0);assert.ok(Object.values(sem.conferencia.totais).every(n=>n===0));
 assert.equal((await c.chamar({},c.quem.aluno)).resposta,'NEGADO');
 const texto=JSON.stringify(await sql(c.db,'SELECT * FROM aud_eventos'));assert.ok(!texto.includes('Conferência fictícia'));assert.ok(!texto.includes('identidade-'));assert.ok(!texto.includes('@usp.br'));
});

test('Conferência: paginação, parâmetros inválidos e revogação entre preparo e leitura',async t=>{
 const c=await preparar(t);for(let n=0;n<53;n++)await pessoa(c,'página '+String(n).padStart(2,'0'));
 const a=passou(await c.chamar({pagina:0})),b=passou(await c.chamar({pagina:1}));assert.equal(a.total,53);assert.equal(b.total,53);assert.equal(a.pessoas.length,50);assert.equal(b.pessoas.length,3);assert.equal(new Set([...a.pessoas,...b.pessoas].map(p=>p.id)).size,53);assert.equal(b.conferencia.totais.PASTA_AUSENTE,53);
 for(const dados of [{pendencia:"' OR 1=1 --"},{pendencia:'DESCONHECIDA'},{resumo:'true'},{pagina:-1}])assert.equal((await c.chamar(dados)).resposta,'RECUSADO');
 const plano=await c.servico.preparar('PES.PESSOAS.LISTAR',{identidade:c.quem.equipe,execucao_id:novo(),dados:{resumo:true}});assert.ok(plano.plano);
 await c.db.prepare("UPDATE ace_atribuicoes SET revogada_em=?1,revogada_por_pessoa_id=?2,motivo_revogacao='Fixture de conferência' WHERE pessoa_id=?3 AND modulo_codigo='pes'").bind(AGORA,P.GESTOR,P.EQUIPE).run();
 const revogado=await c.servico.executar(plano.plano);assert.equal(revogado.resposta,'NEGADO');assert.equal(revogado.resultado,undefined);
 // O serviço de leitura mantém o cadastro e o catálogo: sem tarefas ou operações externas.
 assert.equal((await um(c.db,"SELECT count(*) n FROM pes_pessoas WHERE nome LIKE 'Conferência fictícia%'")).n,53);assert.equal((await um(c.db,'SELECT count(*) n FROM int_tarefas')).n,0);assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});
