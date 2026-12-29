// Chamados, etapa 1A: chefia, substituição, autorização, parecerista e setor
// de cada serviço (G-02, G-03, G-04, G-19, K-05, K-07, CAR-R01 a CAR-R10).
// O esperado vem da arquitetura; nada é lido do código avaliado.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1A,SETOR,PESSOA,ENV_1A,EDITA_TUDO,em,sql,um,AGORA,uuid} from './apoio/ate.mjs';
import {relogio} from './apoio/cenario.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
import {MARCA,INSTANTE,ATOR} from '../../worker/banco/unidade.mjs';
const ok=(r,m)=>assert.equal(r.resposta,'SUCESSO',(m??'')+' '+JSON.stringify(r));
const nao=(r,resposta,motivo,m)=>assert.deepEqual([r.resposta,r.motivo],[resposta,motivo],(m??'')+' '+JSON.stringify(r));
const destino=(c,quem,versao=0,setor=SETOR.GRAD)=>c.op('ATE.DESTINO.GRAVAR',quem,{unidade_id:setor,itens:[{id:c.novo(),servico:'TRT',modo:'CHEFIA_DISTRIBUI',versao}]});
const trava=async c=>assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);

test('CAR-R01/R03/R10: o mestre dá, altera e encerra a chefia; autoria, papel, vigência e valores ficam no histórico e na trilha',async t=>{
 const c=await cenario1A(t);
 const {id,r}=await c.chefia();ok(r);assert.deepEqual(r.resultado,{id,versao:1});
 const linha=await um(c.db,'SELECT * FROM ate_chefias WHERE id=?1',id);
 assert.deepEqual([linha.papel,linha.pessoa_id,linha.inicio_em,linha.fim_em,linha.concedida_em,linha.concedida_por_pessoa_id],['TITULAR',PESSOA.TITULAR,AGORA,null,AGORA,PESSOA.MESTRE]);
 // A mesma gravação repetida devolve o mesmo registro e não duplica nada.
 const exec=c.novo(),nova={acao:'ALTERAR',id,versao:1,nome_exibido:'Coordenação fictícia',fim:em(30)};
 ok(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',nova,exec));
 const rep=await c.op('ATE.CHEFIA.GRAVAR','MESTRE',nova,exec);assert.equal(rep.resposta,'REPETICAO');assert.deepEqual(rep.resultado,{id,versao:2});
 nao(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{...nova,nome_exibido:'Outra coisa'},exec),'RECUSADO','CONTEUDO_DIVERGENTE');
 nao(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',nova),'CONFLITO','VERSAO_SUPERADA');
 nao(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{...nova,versao:2,inicio:em(2)}),'CONFLITO','INICIO_JA_PASSOU');
 ok(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id,versao:2}));
 nao(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id,versao:3}),'CONFLITO','CARGO_ENCERRADO');
 const h=await sql(c.db,'SELECT h.*,e.resultado,e.ator_pessoa_id FROM ate_historico AS h JOIN aud_eventos AS e ON e.execucao_id=h.execucao_id ORDER BY h.id');
 assert.deepEqual(h.map(x=>[x.registro,x.acao,x.papel,x.resultado,x.registro_id]),[['CHEFIA','INCLUIU','MESTRE','SUCESSO',id],['CHEFIA','ALTEROU','MESTRE','SUCESSO',id],['CHEFIA','ENCERROU','MESTRE','SUCESSO',id]]);
 assert.deepEqual([JSON.parse(h[1].anterior_json).nome,JSON.parse(h[1].novo_json).nome,JSON.parse(h[1].novo_json).fim],['Chefia fictícia','Coordenação fictícia',em(30)]);
 for(const x of h)assert.deepEqual([x.autor_pessoa_id,x.unidade_id,x.pessoa_id,x.registrado_em],[PESSOA.MESTRE,SETOR.GRAD,PESSOA.TITULAR,AGORA]);
 const campos=(await sql(c.db,"SELECT DISTINCT campo FROM aud_alteracoes WHERE tabela='ate_chefias' ORDER BY 1")).map(x=>x.campo);
 assert.deepEqual(campos,['encerrada_em','encerrada_por_pessoa_id','fim_em','inicio_em','nome_exibido','pessoa_id','unidade_id']);
 // Encerrar não apaga, e o histórico não se reescreve.
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_chefias')).n,1);
 for(const q of ['DELETE FROM ate_chefias','DELETE FROM ate_historico',"UPDATE ate_historico SET papel='TITULAR'"])await assert.rejects(c.db.prepare(q).run());
 await trava(c);
});

test('G-02: a substituição vale só durante o período, pelo relógio do banco, e a titular não perde o cargo',async t=>{
 const c=await cenario1A(t);const {id}=await c.chefia();
 const ini=em(1),fim=em(3),s=await c.substituir(id,'SUBST',ini,fim);ok(s.r);
 nao(await destino(c,'SUBST'),'NEGADO','SEM_CARGO_NO_SETOR','antes');
 await relogio(c.db,new Date(Date.parse(ini)-1).toISOString());
 // A hora do Worker continua antes; quem decide é o instante do banco.
 const servico=criarServico({env:ENV_1A,db:c.db,agora:()=>em(2)});const chamar=(quem,versao)=>servico.alterar('ATE.DESTINO.GRAVAR',{identidade:c.conta[quem],execucao_id:c.novo(),dados:{unidade_id:SETOR.GRAD,itens:[{id:c.novo(),servico:'TRT',modo:'CHEFIA_DISTRIBUI',versao}]}});
 nao(await chamar('SUBST',0),'NEGADO','SEM_CARGO_NO_SETOR','um milésimo antes');
 await relogio(c.db,ini);ok(await chamar('SUBST',0),'no início');ok(await chamar('TITULAR',1),'a titular continua');
 await relogio(c.db,new Date(Date.parse(fim)-1).toISOString());ok(await chamar('SUBST',2),'no último milésimo');
 await relogio(c.db,fim);nao(await chamar('SUBST',3),'NEGADO','SEM_CARGO_NO_SETOR','no fim, que não conta');
 await relogio(c.db,new Date(Date.parse(fim)+1000).toISOString());nao(await chamar('SUBST',3),'NEGADO','SEM_CARGO_NO_SETOR','um segundo depois');
 assert.deepEqual((await sql(c.db,"SELECT papel FROM ate_historico WHERE registro='DESTINO' ORDER BY id")).map(x=>x.papel),['SUBSTITUTA','TITULAR','SUBSTITUTA']);
 // Ninguém precisou agir: a linha da substituição é a que foi gravada.
 assert.deepEqual(await um(c.db,'SELECT versao,encerrada_em FROM ate_chefias WHERE id=?1',s.id),{versao:1,encerrada_em:null});
});

test('G-03: quem substitui não indica outra pessoa, não cadastra chefia, não dá menu e não autoriza ninguém',async t=>{
 const c=await cenario1A(t);const {id}=await c.chefia();const s=await c.substituir(id,'SUBST',null,em(5));ok(s.r);
 ok(await destino(c,'SUBST'),'a substituição está valendo');
 nao((await c.substituir(id,'SERVIDORA',em(6),em(7),'SUBST')).r,'NEGADO','SUBSTITUTA_NAO_DELEGA');
 nao(await c.op('ATE.CHEFIA.SUBSTITUIR','SUBST',{acao:'ALTERAR',id:s.id,versao:1,unidade_id:SETOR.GRAD,fim:em(20)}),'NEGADO','SUBSTITUTA_NAO_DELEGA','nem estica a própria');
 nao(await c.op('ATE.AFASTAMENTO.GRAVAR','SUBST',{acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:SETOR.GRAD,pessoa_id:PESSOA.TITULAR,inicio:em(6),fim:em(8),cobertura_pessoa_id:null,substituicao:{id:c.novo(),pessoa_id:PESSOA.SERVIDORA,titular_chefia_id:id,inicio:em(6),fim:em(8)}}),'NEGADO','SUBSTITUTA_NAO_DELEGA','nem pelo afastamento');
 for(const quem of ['SUBST','TITULAR','SERVIDORA']){
  nao(await c.op('ATE.CHEFIA.GRAVAR',quem,{acao:'CONCEDER',id:c.novo(),versao:0,unidade_id:SETOR.SEC,pessoa_id:PESSOA.DOCENTE,nome_exibido:'Chefia'}),'NEGADO','SOMENTE_MESTRE',quem);
  assert.equal((await c.op('ACE.PORTAL.CONFIGURAR',quem,{id:PESSOA.SERVIDORA,tipo:'PESSOA',regras:{setores:2},versao:0,config_nova_id:c.novo()})).resposta,'NEGADO',quem);
  nao(await c.op('ATE.AUTORIZACAO.GRAVAR',quem,{acao:'CONCEDER',id:c.novo(),versao:0,pessoa_id:PESSOA.SERVIDORA,tipo:'CONFERIR_IDENTIDADE'}),'NEGADO','SOMENTE_MESTRE',quem);
  nao(await c.op('ATE.SERVICO.SETOR',quem,{id:c.novo(),servico:'TRT',unidade_id:SETOR.SEC,versao:0}),'NEGADO','SOMENTE_MESTRE',quem);
  nao(await c.op('ATE.CARGOS.CONSULTAR',quem,{}),'NEGADO','SOMENTE_MESTRE',quem);
 }
 nao((await c.substituir(id,'SERVIDORA',em(6),em(7),'SERVIDORA')).r,'NEGADO','SEM_CARGO_NO_SETOR');
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_chefias')).n,2);assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_autorizacoes')).n,0);
});

test('G-04 e CFG-R06: chefia sem setor, de setor inexistente, para um setor inteiro, para quem não é do setor ou no período de outra titular é recusada',async t=>{
 const c=await cenario1A(t);const d=(x={})=>({acao:'CONCEDER',id:c.novo(),versao:0,unidade_id:SETOR.GRAD,pessoa_id:PESSOA.TITULAR,nome_exibido:'Chefia fictícia',inicio:null,fim:em(10),...x});
 const g=x=>c.op('ATE.CHEFIA.GRAVAR','MESTRE',d(x));
 nao(await g({unidade_id:undefined}),'RECUSADO','CAMPO_INVALIDO','sem setor');
 nao(await g({unidade_id:uuid(9999)}),'CONFLITO','SETOR_INEXISTENTE');
 nao(await g({pessoa_id:SETOR.GRAD}),'CONFLITO','PESSOA_INEXISTENTE','setor no lugar da pessoa');
 nao(await g({pessoa_id:PESSOA.CONTADORA}),'CONFLITO','PESSOA_FORA_DO_SETOR');
 nao(await g({inicio:em(-1)}),'CONFLITO','INICIO_RETROATIVO');
 nao(await g({inicio:em(5),fim:em(5)}),'CONFLITO','PERIODO_INVALIDO');nao(await g({inicio:em(-5),fim:em(-1)}),'CONFLITO','INICIO_RETROATIVO');
 for(const nome_exibido of ['',' Chefia','<b>x</b>','a'.repeat(81)])nao(await g({nome_exibido}),'RECUSADO','CAMPO_INVALIDO',nome_exibido);
 nao(await g({menu:'gerenciador-busp'}),'RECUSADO','CAMPO_INVALIDO','campo a mais');
 ok(await g({}));
 nao(await g({pessoa_id:PESSOA.SUBST,inicio:em(9),fim:em(20)}),'CONFLITO','CHEFIA_JA_OCUPADA','um dia em comum');
 nao(await g({pessoa_id:PESSOA.SUBST,inicio:em(9),fim:null}),'CONFLITO','CHEFIA_JA_OCUPADA');
 ok(await g({pessoa_id:PESSOA.SUBST,inicio:em(10),fim:em(20)}),'a seguinte começa quando a primeira acaba');
 // O banco também recusa, para escrita que não passe pela operação.
 await assert.rejects(c.db.prepare("INSERT INTO ate_chefias(id,unidade_id,papel,pessoa_id,nome_exibido,inicio_em,fim_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'TITULAR',?3,'Outra','2027-03-02T12:00:00.000Z',NULL,?4,?5)").bind(c.novo(),SETOR.GRAD,PESSOA.SERVIDORA,AGORA,PESSOA.MESTRE).run(),/período já ocupado/);
 await trava(c);
});

test('G-04 em paralelo: duas concessões e duas substituições no mesmo período, só uma de cada fica',async t=>{
 const c=await cenario1A(t);
 const dois=await Promise.all(['TITULAR','SUBST'].map(p=>c.chefia(p)));
 assert.deepEqual(dois.map(x=>x.r.resposta).sort(),['CONFLITO','SUCESSO']);const titular=dois.find(x=>x.r.resposta==='SUCESSO').id;
 const subs=await Promise.all(['SERVIDORA','SERVIDOR'].map(p=>c.substituir(titular,p,em(1),em(2),'MESTRE')));
 assert.deepEqual(subs.map(x=>x.r.resposta).sort(),['CONFLITO','SUCESSO']);
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_historico')).n,2,'a que perdeu não deixou histórico');
});

test('CAR-R04: substituta precisa ser do setor, ter edição, não ter bloqueio pessoal, estar presente e caber no período da chefia',async t=>{
 const c=await cenario1A(t);const {id}=await c.chefia('TITULAR',SETOR.GRAD,{fim:em(20)});const s=(p,i,f,q)=>c.substituir(id,p,i,f,q).then(x=>x.r);
 nao(await c.op('ATE.CHEFIA.SUBSTITUIR','TITULAR',{acao:'INDICAR',id:c.novo(),versao:0,unidade_id:SETOR.GRAD,titular_chefia_id:id,pessoa_id:PESSOA.SUBST,inicio:null}),'RECUSADO','CAMPO_INVALIDO','K-04: substituição sem fim');
 nao(await s('TITULAR',em(1),em(2)),'CONFLITO','SUBSTITUTA_E_A_TITULAR');nao(await s('CONTADORA',em(1),em(2)),'CONFLITO','PESSOA_FORA_DO_SETOR');
 nao(await s('SUBST',em(-1),em(2)),'CONFLITO','INICIO_RETROATIVO');nao(await s('SUBST',em(2),em(2)),'CONFLITO','PERIODO_INVALIDO');nao(await s('SUBST',em(19),em(21)),'CONFLITO','FORA_DO_PERIODO_DA_CHEFIA');
 // Bloqueio pessoal (0) num serviço do setor não é contornado, nem pelo mestre.
 await c.regras({pessoa:PESSOA.SUBST},{'gerenciador-exclusao':0});
 nao(await s('SUBST',em(1),em(2)),'CONFLITO','BLOQUEIO_PESSOAL');nao(await s('SUBST',em(1),em(2),'MESTRE'),'CONFLITO','BLOQUEIO_PESSOAL');
 // Só leitura em tudo: não há serviço que ela edite.
 await c.regras({pessoa:PESSOA.SERVIDOR},Object.fromEntries(Object.keys(EDITA_TUDO).map(k=>[k,1])));
 nao(await s('SERVIDOR',em(1),em(2)),'CONFLITO','PESSOA_SEM_ACESSO');
 ok(await s('SERVIDORA',em(1),em(2)));nao(await s('SERVIDORA',em(1),em(3)),'CONFLITO','SUBSTITUICAO_JA_EXISTE');
 ok(await s('SERVIDORA',em(2),em(3),'MESTRE'),'o mestre também indica');
 // Chefia de outro setor não mexe nesta.
 await c.regras({setor:SETOR.SEC},{diplomas:2});const sec=await c.chefia('DOCENTE',SETOR.SEC);ok(sec.r);
 nao(await c.op('ATE.CHEFIA.SUBSTITUIR','DOCENTE',{acao:'INDICAR',id:c.novo(),versao:0,unidade_id:SETOR.GRAD,titular_chefia_id:id,pessoa_id:PESSOA.SERVIDORA,inicio:em(5),fim:em(6)}),'NEGADO','SEM_CARGO_NO_SETOR');
 nao(await c.op('ATE.CHEFIA.SUBSTITUIR','DOCENTE',{acao:'INDICAR',id:c.novo(),versao:0,unidade_id:SETOR.SEC,titular_chefia_id:id,pessoa_id:PESSOA.DOCENTE,inicio:em(5),fim:em(6)}),'CONFLITO','CHEFIA_INEXISTENTE','setor trocado na entrada');
});

test('CAR-R04: a titular indica quem a substitui, não quem substituirá a chefia seguinte; o mestre pode nas duas',async t=>{
 const c=await cenario1A(t);const {id}=await c.chefia('TITULAR',SETOR.GRAD,{fim:em(10)});const seguinte=await c.chefia('SERVIDORA',SETOR.GRAD,{inicio:em(10)});ok(seguinte.r);
 const chamar=(quem,d)=>c.op('ATE.CHEFIA.SUBSTITUIR',quem,{unidade_id:SETOR.GRAD,...d});
 nao((await c.substituir(seguinte.id,'SUBST',em(11),em(12))).r,'CONFLITO','CHEFIA_DE_OUTRA_PESSOA');
 const s=await c.substituir(seguinte.id,'SUBST',em(11),em(12),'MESTRE');ok(s.r);
 nao(await chamar('TITULAR',{acao:'ALTERAR',id:s.id,versao:1,inicio:null,fim:em(13)}),'CONFLITO','CHEFIA_DE_OUTRA_PESSOA');
 nao(await chamar('TITULAR',{acao:'ENCERRAR',id:s.id,versao:1}),'CONFLITO','CHEFIA_DE_OUTRA_PESSOA');
 // Pelo afastamento, que também cria substituição, vale o mesmo.
 const afastar=(quem,pessoa,ini,fim,titular_chefia_id)=>c.op('ATE.AFASTAMENTO.GRAVAR',quem,{acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:SETOR.GRAD,pessoa_id:PESSOA[pessoa],inicio:ini,fim,cobertura_pessoa_id:null,substituicao:{id:c.novo(),pessoa_id:PESSOA.SUBST,titular_chefia_id,inicio:ini,fim}});
 nao(await afastar('TITULAR','SERVIDORA',em(14),em(15),seguinte.id),'CONFLITO','CHEFIA_DE_OUTRA_PESSOA');
 assert.deepEqual(await sql(c.db,"SELECT id,versao FROM ate_chefias WHERE papel='SUBSTITUTA'"),[{id:s.id,versao:1}]);assert.deepEqual(await sql(c.db,'SELECT id FROM ate_afastamentos'),[]);
 // A própria substituição continua com a titular, inclusive a que o mestre indicou.
 const propria=await c.substituir(id,'SUBST',em(1),em(2),'MESTRE');ok(propria.r);ok(await chamar('TITULAR',{acao:'ENCERRAR',id:propria.id,versao:1}));
 ok(await afastar('TITULAR','TITULAR',em(3),em(4),id));
});

test('Encerrar ou encurtar a chefia corta as substituições na mesma gravação; o que acabou não muda',async t=>{
 const c=await cenario1A(t);const {id}=await c.chefia();
 const a=await c.substituir(id,'SUBST',em(1),em(5)),b=await c.substituir(id,'SERVIDORA',em(8),em(9));ok(a.r);ok(b.r);
 ok(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ALTERAR',id,versao:1,nome_exibido:'Chefia fictícia',fim:em(3)}));
 const l=await sql(c.db,"SELECT id,inicio_em,fim_em,encerrada_em FROM ate_chefias WHERE papel='SUBSTITUTA' ORDER BY inicio_em");
 assert.deepEqual(l,[{id:a.id,inicio_em:em(1),fim_em:em(3),encerrada_em:AGORA},{id:b.id,inicio_em:em(8),fim_em:em(8),encerrada_em:AGORA}],'a primeira é cortada e a segunda fica com período vazio');
 assert.deepEqual((await sql(c.db,"SELECT acao FROM ate_historico WHERE registro='SUBSTITUICAO' ORDER BY id")).map(x=>x.acao),['INCLUIU','INCLUIU','ENCERROU','ENCERROU']);
 ok(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id,versao:2}));nao(await destino(c,'TITULAR'),'NEGADO','SEM_CARGO_NO_SETOR');
 ok((await c.chefia('SUBST')).r,'o setor fica livre para outra titular');await trava(c);
});

test('K-05: chefia não configura outro setor; servidor comum e conta sem cargo não configuram nem consultam',async t=>{
 const c=await cenario1A(t);ok((await c.chefia()).r);
 for(const [op,dados] of [['ATE.DESTINO.GRAVAR',{itens:[{id:c.novo(),servico:'TRT',modo:'CHEFIA_DISTRIBUI',versao:0}]}],['ATE.PRAZO.GRAVAR',{itens:[{id:c.novo(),servico:'TRT',modo:'SETOR',versao:0}]}],['ATE.PARAMETRO.GRAVAR',{itens:[{id:c.novo(),parametro:'PRAZO_SETOR',valor:5,versao:0}]}],['ATE.CONFIG.CONSULTAR',{}],
  ['ATE.AFASTAMENTO.GRAVAR',{acao:'REGISTRAR',id:c.novo(),versao:0,pessoa_id:PESSOA.DOCENTE,fim:em(2)}]]){
  nao(await c.op(op,'TITULAR',{unidade_id:SETOR.CONT,...dados}),'NEGADO','SEM_CARGO_NO_SETOR','chefia em outro setor '+op);
  nao(await c.op(op,'SERVIDORA',{unidade_id:SETOR.GRAD,...dados}),'NEGADO','SEM_CARGO_NO_SETOR','servidora '+op);
  nao(await c.op(op,c.quem.aluno,{unidade_id:SETOR.GRAD,...dados}),'NEGADO','PORTAL_DIVERGENTE','sessão que não é da equipe '+op);
 }
 // O mestre abre qualquer setor.
 ok(await c.op('ATE.CONFIG.CONSULTAR','MESTRE',{unidade_id:SETOR.CONT}));
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM ate_historico WHERE registro<>'CHEFIA'")).n,0);
 // A recusa fica na auditoria, sem o conteúdo.
 const e=await um(c.db,"SELECT operacao_codigo,resultado,motivo_codigo,detalhe_json FROM aud_eventos WHERE motivo_codigo='SEM_CARGO_NO_SETOR' ORDER BY seq LIMIT 1");
 assert.deepEqual([e.operacao_codigo,e.resultado],['ACE.ACESSO.NEGAR','NEGADO']);assert.ok(!e.detalhe_json.includes('Fictíci'));
});

test('K-07: mudar o nome do cargo só muda o texto; as permissões, os menus e o papel continuam os mesmos',async t=>{
 const c=await cenario1A(t);const {id}=await c.chefia();
 const retrato=async()=>({acessos:await sql(c.db,'SELECT pessoa_id,unidade_id,regras_json,versao FROM ace_portal_acessos ORDER BY id'),atribuicoes:await sql(c.db,'SELECT * FROM ace_atribuicoes ORDER BY id'),mestres:await sql(c.db,'SELECT * FROM ace_mestres'),menus:(await c.op('ATE.CONFIG.CONSULTAR','TITULAR',{unidade_id:SETOR.GRAD})).resultado.pessoas});
 const antes=await retrato();
 ok(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ALTERAR',id,versao:1,nome_exibido:'Mestre Administrador Total',fim:null}));
 assert.deepEqual(await retrato(),antes);nao(await c.op('ATE.CARGOS.CONSULTAR','TITULAR',{}),'NEGADO','SOMENTE_MESTRE');
 const meus=(await c.op('ATE.CARGOS.MEUS','TITULAR',{})).resultado;assert.deepEqual([meus.mestre,meus.cargos[0].papel,meus.cargos[0].nome],[0,'TITULAR','Mestre Administrador Total']);
});

test('O cargo não abre serviço nem amplia menu: chefia sem o menu continua recusada nos pedidos (a abertura é da 1B)',async t=>{
 const c=await cenario1A(t,{semearAcessos:false});ok((await c.chefia()).r);
 nao(await c.op('TRT.PEDIDOS.LISTAR','TITULAR',{pagina:0}),'NEGADO','PERFIL_SEM_OPERACAO','sem regra nenhuma');
 await c.regras({setor:SETOR.GRAD},{pessoas:1});nao(await c.op('TRT.PEDIDOS.LISTAR','TITULAR',{pagina:0}),'NEGADO','PERFIL_SEM_OPERACAO','com outro menu');
 assert.equal((await sql(c.db,"SELECT * FROM ace_atribuicoes WHERE modulo_codigo='trt'")).length,0);
});

test('Autorizações e pareceristas: só cadastro, com vigência, sem repetição e sem ligar uma coisa à outra',async t=>{
 const c=await cenario1A(t);const a=c.novo(),aut=x=>c.op('ATE.AUTORIZACAO.GRAVAR','MESTRE',x),par=x=>c.op('ATE.PARECERISTA.GRAVAR','MESTRE',x);
 ok(await aut({acao:'CONCEDER',id:a,versao:0,pessoa_id:PESSOA.SERVIDORA,tipo:'CONFERIR_IDENTIDADE',inicio:null,fim:null}));
 nao(await aut({acao:'CONCEDER',id:c.novo(),versao:0,pessoa_id:PESSOA.SERVIDORA,tipo:'CONFERIR_IDENTIDADE',inicio:em(3)}),'CONFLITO','AUTORIZACAO_JA_EXISTE');
 nao(await aut({acao:'CONCEDER',id:c.novo(),versao:0,pessoa_id:PESSOA.SERVIDOR,tipo:'RESPONDER_SOLICITANTE'}),'RECUSADO','CAMPO_INVALIDO','só existe a autorização de conferir identidade');
 nao(await aut({acao:'CONCEDER',id:c.novo(),versao:0,pessoa_id:SETOR.GRAD,tipo:'CONFERIR_IDENTIDADE'}),'CONFLITO','PESSOA_INEXISTENTE','CAR-R09');
 ok(await aut({acao:'ALTERAR',id:a,versao:1,fim:em(30)}));ok(await aut({acao:'ENCERRAR',id:a,versao:2}));nao(await aut({acao:'ENCERRAR',id:a,versao:3}),'CONFLITO','AUTORIZACAO_ENCERRADA');
 const p=c.novo(),novo=(x={})=>({acao:'CADASTRAR',id:p,versao:0,orgao:'COMISSAO_GRADUACAO',pessoa_id:PESSOA.DOCENTE,condicao:'TITULAR',titular_id:null,inicio:null,fim:em(300),...x});
 nao(await par(novo({fim:null})),'RECUSADO','CAMPO_INVALIDO','mandato sem fim');nao(await par(novo({condicao:'SUBSTITUTA'})),'RECUSADO','CAMPO_INVALIDO','substituta sem titular');nao(await par(novo({orgao:'OUTRO_ORGAO'})),'CONFLITO','ORGAO_INEXISTENTE');nao(await par(novo({inicio:em(-1)})),'CONFLITO','INICIO_RETROATIVO');
 ok(await par(novo()));nao(await par(novo({id:c.novo()})),'CONFLITO','PARECERISTA_JA_CADASTRADA');
 ok(await par(novo({id:c.novo(),condicao:'SUBSTITUTA',titular_id:p,pessoa_id:PESSOA.TITULAR})));
 // O parecer vai para a equipe: não há como autorizar resposta direta a quem pediu.
 nao(await par(novo({id:c.novo(),pessoa_id:PESSOA.SERVIDORA,responde_solicitante:true})),'RECUSADO','CAMPO_INVALIDO');nao(await par({acao:'ALTERAR',id:p,versao:1,fim:em(200),responde_solicitante:true}),'RECUSADO','CAMPO_INVALIDO');
 assert.equal((await sql(c.db,"SELECT name FROM pragma_table_info('ate_pareceristas') WHERE name LIKE 'responde%'")).length,0);
 ok(await par({acao:'ALTERAR',id:p,versao:1,fim:em(200),afastada_inicio:em(5),afastada_fim:em(9)}));
 assert.deepEqual(await um(c.db,'SELECT fim_em,afastada_inicio_em,versao FROM ate_pareceristas WHERE id=?1',p),{fim_em:em(200),afastada_inicio_em:em(5),versao:2});
 ok(await par({acao:'ALTERAR',id:p,versao:2,fim:em(200)}));
 assert.deepEqual(await um(c.db,'SELECT afastada_inicio_em,versao FROM ate_pareceristas WHERE id=?1',p),{afastada_inicio_em:null,versao:3});
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_autorizacoes')).n,1,'parecerista não vira autorização de conferir identidade');
 // Nenhum dos dois abre pedido nem dá cargo.
 for(const q of ['DOCENTE','SERVIDORA'])assert.deepEqual((await c.op('ATE.CARGOS.MEUS',q,{})).resultado.cargos,[]);
 await trava(c);
});

test('Setor de cada serviço: começa na sigla do cadastro, muda só para a frente e com versão, e a chefia acompanha',async t=>{
 const c=await cenario1A(t);ok((await c.chefia()).r);await c.regras({setor:SETOR.SEC},{'gerenciador-trancamento':2});ok((await c.chefia('DOCENTE',SETOR.SEC)).r);
 const antes=Object.fromEntries((await sql(c.db,'SELECT * FROM ate_vw_servico_setor')).map(x=>[x.servico_codigo,x.unidade_id]));
 assert.deepEqual(Object.keys(antes).sort(),['BUSP','BUSP.FINANCEIRO','COL','DIP','EXC','HAB','MIX_EXC','MIX_INC','SOL.IDENTIFICACAO','TRP','TRT']);
 assert.equal(antes['BUSP.FINANCEIRO'],null,'a etapa financeira espera o mestre escolher o setor');for(const [k,v] of Object.entries(antes))if(k!=='BUSP.FINANCEIRO')assert.equal(v,SETOR.GRAD,k);
 ok(await destino(c,'TITULAR'));nao(await destino(c,'DOCENTE',0,SETOR.SEC),'CONFLITO','SERVICO_DE_OUTRO_SETOR');
 const troca=(x={})=>c.op('ATE.SERVICO.SETOR','MESTRE',{id:c.novo(),servico:'TRT',unidade_id:SETOR.SEC,versao:0,...x});
 nao(await troca({servico:'CHA'}),'CONFLITO','SERVICO_INEXISTENTE','o núcleo de chamados não existe na 1A');nao(await troca({unidade_id:SETOR.GRAD}),'CONFLITO','SEM_MUDANCA');
 ok(await troca());nao(await troca(),'CONFLITO','VERSAO_SUPERADA');
 nao(await destino(c,'TITULAR',1),'CONFLITO','SERVICO_DE_OUTRO_SETOR','o serviço saiu');ok(await destino(c,'DOCENTE',0,SETOR.SEC));
 ok(await troca({unidade_id:SETOR.GRAD,versao:1}));
 assert.deepEqual((await sql(c.db,'SELECT versao,unidade_id,fim_em IS NULL AS aberta FROM ate_servico_setores ORDER BY versao')).map(x=>Object.values(x)),[[1,SETOR.SEC,0],[2,SETOR.GRAD,1]]);
});

// G-19. Na 1A não existe operação de transferência. O teste cria uma, só no
// banco descartável, com a mesma autoridade CHEFIA da guarda, para conferir a
// condição transacional: encerrar a chefia e transferir ao mesmo tempo.
const TSQ={MODULO:'tsq',operacoes:[{codigo:'TSQ.FILA.TRANSFERIR',natureza:'ALTERACAO',exige:'PERFIL',autoridade:'CHEFIA',entidade:'ins_unidades',entidadeId:d=>d.setor,
 montar:({dados:d})=>({params:{setor:d.setor,ids:JSON.stringify(d.ids),para:d.para},precondicao:[['todos','FILA_MUDOU','(SELECT count(*) FROM tsq_fila WHERE id IN (SELECT value FROM json_each($ids)) AND setor=$setor)=json_array_length($ids)']],
  escritas:[`INSERT INTO tsq_passos(fila_id,de,para,autor,quando) SELECT id,pessoa,$para,${ATOR},${INSTANTE} FROM tsq_fila WHERE id IN (SELECT value FROM json_each($ids)) AND ${MARCA}`,`UPDATE tsq_fila SET pessoa=$para WHERE id IN (SELECT value FROM json_each($ids)) AND ${MARCA}`]})}]};
async function comTransferencia(t){
 const c=await cenario1A(t);const {id}=await c.chefia();
 await c.db.batch([`INSERT INTO sis_modulos(codigo,nome,dominio,camada,descricao,estado,versao_contrato,documentacao,registrado_em) VALUES('tsq','Módulo fictício de fila','Teste','DOMINIO','Só no banco descartável do teste G-19.','EM_DESENVOLVIMENTO','0.1.0','docs/banco/ensaios/P2.md','${AGORA}')`,
  "INSERT INTO ace_operacoes(codigo,modulo_codigo,natureza,exige,criticidade,descricao,desde) VALUES('TSQ.FILA.TRANSFERIR','tsq','ALTERACAO','PERFIL','ALTA','Transferência fictícia (teste).','0.1.0')",
  'CREATE TABLE tsq_fila(id TEXT PRIMARY KEY,setor TEXT,pessoa TEXT)','CREATE TABLE tsq_passos(fila_id TEXT,de TEXT,para TEXT,autor TEXT,quando TEXT)',
  ...Array.from({length:100},(_,i)=>`INSERT INTO tsq_fila VALUES('f${i}','${SETOR.GRAD}','${PESSOA.SERVIDORA}')`)].map(q=>c.db.prepare(q)));
 const servico=criarServico({env:{...ENV_1A,MODULOS_HABILITADOS:ENV_1A.MODULOS_HABILITADOS+',tsq'},db:c.db,extras:[TSQ],agora:()=>AGORA});
 const pedido=(quem='TITULAR')=>({identidade:c.conta[quem],execucao_id:c.novo(),dados:{setor:SETOR.GRAD,ids:Array.from({length:100},(_,i)=>'f'+i),para:PESSOA.SERVIDOR}});
 const estado=async()=>({com:(await um(c.db,'SELECT count(*) AS n FROM tsq_fila WHERE pessoa=?1',PESSOA.SERVIDOR)).n,passos:(await um(c.db,'SELECT count(*) AS n FROM tsq_passos')).n});
 const encerrar=()=>c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id,versao:1});
 return {c,id,servico,pedido,estado,encerrar};
}
test('G-19: encerrar a chefia entre a preparação e a gravação recusa a transferência inteira',async t=>{
 const x=await comTransferencia(t);const p=await x.servico.preparar('TSQ.FILA.TRANSFERIR',x.pedido());assert.ok(p.plano,JSON.stringify(p));
 ok(await x.encerrar());nao(await x.servico.executar(p.plano),'NEGADO','SEM_CARGO_NO_SETOR');assert.deepEqual(await x.estado(),{com:0,passos:0});
 // O mesmo com uma operação de verdade da 1A.
 const {id}=await x.c.chefia();const q=await x.c.servico.preparar('ATE.DESTINO.GRAVAR',{identidade:x.c.conta.TITULAR,execucao_id:x.c.novo(),dados:{unidade_id:SETOR.GRAD,itens:['TRT','HAB'].map(servico=>({id:x.c.novo(),servico,modo:'CHEFIA_DISTRIBUI',versao:0}))}});assert.ok(q.plano);
 ok(await x.c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id,versao:1}));nao(await x.c.servico.executar(q.plano),'NEGADO','SEM_CARGO_NO_SETOR');
 assert.equal((await um(x.c.db,'SELECT count(*) AS n FROM ate_destinos')).n,0);
});
test('G-19 em paralelo: vale o que gravou primeiro, com os 100 pedidos ou nenhum',async t=>{
 const x=await comTransferencia(t);
 for(let volta=0;volta<6;volta++){
  const ch=volta===0?x.id:(await x.c.chefia()).id;
  await x.c.db.batch([x.c.db.prepare('UPDATE tsq_fila SET pessoa=?1').bind(PESSOA.SERVIDORA),x.c.db.prepare('DELETE FROM tsq_passos')]);
  const fim=()=>x.c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id:ch,versao:1}),passar=()=>x.servico.alterar('TSQ.FILA.TRANSFERIR',x.pedido());
  const r=await Promise.all(volta%2?[fim(),passar()]:[passar(),fim()]);const [encerrou,passou]=volta%2?r:[r[1],r[0]];
  ok(encerrou);const e=await x.estado();
  if(passou.resposta==='SUCESSO')assert.deepEqual(e,{com:100,passos:100});else{nao(passou,'NEGADO','SEM_CARGO_NO_SETOR');assert.deepEqual(e,{com:0,passos:0});}
 }
});
