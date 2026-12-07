// Auditoria de login, pessoas e permissões (06/12/2026). D1 local, dados fictícios.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario,ENV_TESTE,P,I,S,UNIDADE,AGORA,uuid,um,sql} from './apoio/cenario.mjs';
import {cenarioP3,pedir,entrar,ENV_P3,ENV_GMAIL} from './apoio/p3.mjs';
import {rotaDeEntrada} from '../../worker/banco/google.mjs';
import worker,{MARCA_REAL} from '../../laboratorio/trt-demo/worker.mjs';

let n=940000;const novo=()=>uuid(++n);
const ficha=(extra={})=>({id:novo(),versao:0,nome:'Pessoa Fictícia da Auditoria',numero_usp:String(n),email_usp:`auditoria-${n}@usp.br`,email_alternativo:'',drive_pasta_id:'',pasta_nova_id:novo(),vinculos:[{id:novo(),tipo_codigo:'SERVIDOR',unidade_id:UNIDADE,cargo:'Cargo fictício'}],...extra});
async function base(t,{real=false,modulos=''}={}){
 const env={...ENV_TESTE,...(real?{PORTAL_REAL:'1'}:{}),MODULOS_HABILITADOS:ENV_TESTE.MODULOS_HABILITADOS+(modulos?','+modulos:'')};
 const c=await cenario({env});t.after(()=>c.fechar());
 await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id IN (?1,?2,?3)").bind(S.EQUIPE,S.GESTOR,S.LEITOR).run();
 for(const p of [P.EQUIPE,P.GESTOR,P.LEITOR])await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,cargo,origem,registrado_em) VALUES(?1,?2,'SERVIDOR',?3,'Cargo fictício','EQUIPE',?4)").bind(novo(),p,UNIDADE,AGORA).run();
 await c.db.prepare('INSERT INTO ace_mestres (pessoa_id,identidade_id,registrada_em) VALUES (?1,?2,?3)').bind(P.GESTOR,I.GESTOR,AGORA).run();
 c.op=(codigo,quem,dados)=>c.servico.alterar(codigo,{identidade:quem,execucao_id:novo(),dados});
 return c;
}
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};

test('A1: POST /api/operacoes com prefixo de 4 letras passa da rota e o piloto lista BUSP',async()=>{
 const c=await cenarioP3();try{
  const r=await pedir(c.api,'POST','/api/operacoes/BUSP.PAINEL.RESUMO',{corpo:{execucao_id:novo(),dados:{}}});
  assert.notEqual(r.status,404);assert.notEqual(r.corpo.erro,'ROTA_DESCONHECIDA');
 }finally{await c.fechar();}
 const env={PORTAL_REAL:'1',AMBIENTE:MARCA_REAL,DEMO_PORTAL:'ALUNO',PESSOAS_ATIVO:'1',GOOGLE_CLIENTES:'cliente-ficticio.invalid',PILOTO_CONTAS:'aluno@exemplo.invalid',DOMINIOS_PERMITIDOS:'exemplo.invalid',IMPRESSAO_CHAVE:'chave-totalmente-ficticia-com-mais-de-32-caracteres',BANCO:{prepare:()=>({first:async()=>({marca:MARCA_REAL})})}};
 const aluno=await worker.fetch(new Request('https://portal.exemplo.invalid/api/operacoes/BUSP.FORMULARIO.CONSULTAR',{method:'POST',headers:{origin:'https://portal.exemplo.invalid','content-type':'application/json','x-gradip-requisicao':'1'},body:'{}'}),env);
 assert.equal(aluno.status,401);assert.equal((await aluno.json()).erro,'SESSAO_AUSENTE');
 const equipe=await worker.fetch(new Request('https://portal.exemplo.invalid/api/operacoes/BUSP.PAINEL.RESUMO',{method:'POST',headers:{origin:'https://portal.exemplo.invalid','content-type':'application/json','x-gradip-requisicao':'1'},body:'{}'}),{...env,DEMO_PORTAL:'EQUIPE'});
 assert.equal(equipe.status,401);assert.equal((await equipe.json()).erro,'SESSAO_AUSENTE');
});

test('A2: mestre sem linha em ace_atribuicoes consulta e grava no instituto, sem FALHA de preparo',async t=>{
 const c=await base(t,{modulos:'ec'});
 await c.db.prepare('DELETE FROM ace_atribuicoes WHERE pessoa_id=?1').bind(P.GESTOR).run();
 const g=await c.op('PES.GERENCIADOR.CONSULTAR',c.quem.gestor,{});
 assert.equal(g.resposta,'SUCESSO',JSON.stringify(g));assert.equal(g.resultado.criar,1);assert.equal(g.resultado.editar,1);
 const ec=await c.op('EC.ESTRUTURA.CONSULTAR',c.quem.gestor,{});
 assert.equal(ec.resposta,'SUCESSO',JSON.stringify(ec));assert.equal(ec.resultado.editar,true);
 const salvo=await c.op('PES.FICHA.SALVAR',c.quem.gestor,ficha());
 assert.equal(salvo.resposta,'SUCESSO',JSON.stringify(salvo));
});

test('A6: quem não é mestre não grava cadastro; o Nº USP entra na trilha com valor omitido',async t=>{
 const c=await base(t);
 const d=ficha();
 const negado=await c.op('PES.FICHA.SALVAR',c.quem.equipe,d);
 assert.equal(negado.resposta,'NEGADO');assert.equal(negado.motivo,'SOMENTE_MESTRE');
 assert.equal(await um(c.db,'SELECT id FROM pes_pessoas WHERE id=?1',d.id),null);
 const criado=ok(await c.op('PES.FICHA.SALVAR',c.quem.gestor,d));
 const inclusao=await sql(c.db,"SELECT valor_anterior,valor_novo,valor_omitido FROM aud_alteracoes WHERE tabela='pes_pessoas' AND campo='numero_usp' AND registro_id=?1 AND operacao_registro='INCLUSAO'",d.id);
 assert.equal(inclusao.length,1);assert.deepEqual(inclusao[0],{valor_anterior:null,valor_novo:null,valor_omitido:1});
 const editado=ok(await c.op('PES.FICHA.SALVAR',c.quem.gestor,{...d,versao:criado.versao,numero_usp:'000940001',vinculos:criado.vinculos}));
 assert.equal(editado.numero_usp,'000940001');
 const alt=await sql(c.db,"SELECT valor_anterior,valor_novo,valor_omitido FROM aud_alteracoes WHERE tabela='pes_pessoas' AND campo='numero_usp' AND registro_id=?1 AND operacao_registro='ALTERACAO'",d.id);
 assert.equal(alt.length,1);assert.deepEqual(alt[0],{valor_anterior:null,valor_novo:null,valor_omitido:1});
 assert.equal(JSON.stringify(await sql(c.db,'SELECT valor_anterior,valor_novo FROM aud_alteracoes')).includes('000940001'),false);
});

test('Login: e-mail institucional desconhecido, Gmail desconhecido e pessoa arquivada são recusados',async()=>{
 const politica={ok:true,dominios:new Set(['usp.br']),gmail:false,cadastro:true};
 assert.deepEqual(rotaDeEntrada({dominio:'usp.br',email:'desconhecido.fixture@usp.br'},politica),{ok:true,rota:'CADASTRO'});
 const c=await cenarioP3();try{
  const inst=await entrar(c,{sub:'sub-desconhecido',email:'sete@exemplo.invalid'});
  assert.deepEqual([inst.status,inst.corpo.motivo],[403,'CONTA_NAO_ADMITIDA']);
  assert.equal((await um(c.db,"SELECT count(*) n FROM ace_identidades WHERE sujeito='sub-desconhecido'")).n,0);
  await c.db.prepare('UPDATE pes_pessoas SET arquivada_em=?1 WHERE id=?2').bind(AGORA,P.EQUIPE).run();
  const arq=await entrar(c,{sub:'sub-ficticio-2',email:'dois@exemplo.invalid'});
  assert.deepEqual([arq.status,arq.corpo.motivo],[403,'CONTA_NAO_ADMITIDA']);
 }finally{await c.fechar();}
 const g=await cenarioP3({env:ENV_GMAIL});try{
  const gm=await entrar(g,{sub:'sub-gmail-desconhecido',email:'gradip_ficticio_desconhecido@gmail.com',hd:undefined});
  assert.deepEqual([gm.status,gm.corpo.motivo],[403,'CONTA_NAO_ADMITIDA']);
 }finally{await g.fechar();}
 const real=await cenarioP3({env:{...ENV_P3,PORTAL_REAL:'1',LOGIN_EMAIL_ALTERNATIVO:'1',DOMINIOS_PERMITIDOS:'usp.br'}});try{
  const usp=await entrar(real,{sub:'sub-usp-desconhecido',email:'desconhecido.fixture@usp.br',hd:'usp.br'});
  assert.deepEqual([usp.status,usp.corpo.motivo],[403,'CONTA_NAO_ADMITIDA']);
 }finally{await real.fechar();}
});

test('A4: a primeira concessão grava PORTAL_GERENCIADO só no módulo com menu e revoga quando o menu volta a zero',async t=>{
 const c=await base(t,{real:true});
 const a=await c.op('ACE.PORTAL.CONFIGURAR',c.quem.gestor,{id:P.LEITOR,tipo:'PESSOA',config_nova_id:novo(),versao:0,regras:{pessoas:1,'secao:atendimento':2}});
 assert.equal(a.resposta,'SUCESSO',JSON.stringify(a));
 const mods=await sql(c.db,"SELECT modulo_codigo FROM ace_atribuicoes WHERE pessoa_id=?1 AND perfil_codigo='PORTAL_GERENCIADO' AND revogada_em IS NULL ORDER BY 1",P.LEITOR);
 assert.deepEqual(mods.map(m=>m.modulo_codigo),['pes']);
 await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=NULL,motivo_encerramento=NULL WHERE identidade_id=?1").bind(I.GESTOR).run();
 const z=await c.op('ACE.PORTAL.CONFIGURAR',c.quem.gestor,{id:P.LEITOR,tipo:'PESSOA',config_nova_id:novo(),versao:1,regras:{pessoas:0,'secao:atendimento':2}});
 assert.equal(z.resposta,'SUCESSO',JSON.stringify(z));
 assert.equal((await um(c.db,"SELECT count(*) n FROM ace_atribuicoes WHERE pessoa_id=?1 AND perfil_codigo='PORTAL_GERENCIADO' AND revogada_em IS NULL",P.LEITOR)).n,0);
});

test('A5: encerrar o último vínculo de servidor revoga atribuições e sessões da equipe',async t=>{
 const c=await base(t);const d=ficha();const pessoa=ok(await c.op('PES.FICHA.SALVAR',c.quem.gestor,d));
 const vinculo=pessoa.vinculos[0].id;const versao=(await um(c.db,'SELECT versao FROM pes_vinculos WHERE id=?1',vinculo)).versao;
 const atrib=novo(),ident=novo(),sess=novo();
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'pes','LEITOR',?3,?3,?4)").bind(atrib,d.id,AGORA,P.GESTOR).run();
 await c.db.prepare("INSERT INTO ace_identidades(id,provedor,sujeito,email_login,pessoa_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em) VALUES(?1,'GOOGLE',?2,?3,?4,'MANUAL',?5,?5)").bind(ident,'sub-auditoria-'+n,d.email_usp,d.id,AGORA).run();
 await c.db.prepare("INSERT INTO ace_sessoes(id,identidade_id,token_hash,criada_em,expira_em,ultimo_uso_em,portal) VALUES(?1,?2,?3,?4,?5,?4,'EQUIPE')").bind(sess,ident,'9'.repeat(64),AGORA,'2027-03-02T00:00:00.000Z').run();
 ok(await c.op('PES.VINCULO.ENCERRAR',c.quem.gestor,{id:vinculo,encerrado_em:'2027-03-01',motivo:'Saída fictícia do teste',versao}));
 assert.ok((await um(c.db,'SELECT revogada_em FROM ace_atribuicoes WHERE id=?1',atrib)).revogada_em);
 assert.equal((await um(c.db,'SELECT motivo_encerramento FROM ace_sessoes WHERE id=?1',sess)).motivo_encerramento,'REVOGACAO');
});

// Decisão do Caio (07/12/2026): o setor é a predefinição; a regra pessoal vale
// só para a funcionalidade em que foi posta, para dar ou tirar, e sai quando o
// mestre volta a funcionalidade para "Herdar do setor".
test('A7: regra pessoal vale por funcionalidade; as demais seguem o setor',async t=>{
 const c=await base(t,{real:true});
 await c.db.prepare("INSERT INTO ace_portal_acessos(id,unidade_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES(?1,?2,?3,?4,?5)").bind(novo(),UNIDADE,JSON.stringify({pessoas:2,disciplinas:2,'secao:atendimento':2,'secao:planejamento':2}),AGORA,P.GESTOR).run();
 const config=async(regras,versao)=>{const r=await c.op('ACE.PORTAL.CONFIGURAR',c.quem.gestor,{id:P.LEITOR,tipo:'PESSOA',config_nova_id:novo(),versao,regras});assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=NULL,motivo_encerramento=NULL WHERE identidade_id=?1").bind(I.LEITOR).run();};
 const menus=async()=>ok(await c.op('PES.PORTAL.CONSULTAR',c.quem.leitor,{})).menus;
 await config({pessoas:1},0);
 let m=await menus();assert.equal(m.pessoas,1,'a regra pessoal reduz Pessoas');assert.equal(m.disciplinas,2,'Disciplinas continua herdada do setor');
 await config({pessoas:1,disciplinas:0},1);
 m=await menus();assert.equal(m.disciplinas,0,'a negativa pessoal tira só Disciplinas');assert.equal(m.pessoas,1);
 await config({},2);
 m=await menus();assert.equal(m.pessoas,2,'sem regra pessoal, volta ao setor');assert.equal(m.disciplinas,2);
 // A regra pessoal também acrescenta o que o setor não dá (permissão avulsa).
 await c.db.prepare("UPDATE ace_portal_acessos SET regras_json=?1 WHERE unidade_id=?2").bind(JSON.stringify({pessoas:0,disciplinas:1,'secao:atendimento':2,'secao:planejamento':2}),UNIDADE).run();
 await config({pessoas:1},3);
 m=await menus();assert.equal(m.pessoas,1,'Pessoas avulsa para esta pessoa');assert.equal(m.disciplinas,1);
 assert.equal((await c.op('PES.PESSOAS.LISTAR',c.quem.leitor,{})).resposta,'SUCESSO','a permissão avulsa vale também no servidor');
});

test('Auditoria: menu em nível 2 libera AUD.SELO.CONFERIR',async t=>{
 const c=await base(t,{real:true,modulos:'aud'});
 const cfg=await c.op('ACE.PORTAL.CONFIGURAR',c.quem.gestor,{id:P.EQUIPE,tipo:'PESSOA',config_nova_id:novo(),versao:0,regras:{auditoria:2,'secao:painel-controle':2}});
 assert.equal(cfg.resposta,'SUCESSO',JSON.stringify(cfg));
 await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=NULL,motivo_encerramento=NULL WHERE identidade_id=?1").bind(I.EQUIPE).run();
 const r=await c.op('AUD.SELO.CONFERIR',c.quem.equipe,{ancoras:[]});
 assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));
});

test('Defesa: ace.ADMINISTRADOR não mestre não se autoconcede pes.ADMINISTRADOR',async t=>{
 const c=await base(t);
 const si=await c.op('ACE.ATRIBUICAO.CONCEDER',c.quem.gestor,{id:novo(),pessoa_id:P.GESTOR,modulo:'pes',perfil:'ADMINISTRADOR'});
 assert.equal(si.resposta,'CONFLITO');assert.equal(si.motivo,'AUTOCONCESSAO_BLOQUEADA');
 const outro=await c.op('ACE.ATRIBUICAO.CONCEDER',c.quem.gestor,{id:novo(),pessoa_id:P.OUTRA,modulo:'pes',perfil:'LEITOR'});
 assert.equal(outro.resposta,'SUCESSO',JSON.stringify(outro));
 const real=await cenario({env:{...ENV_TESTE,PORTAL_REAL:'1'}});t.after(()=>real.fechar());
 await real.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id=?1").bind(S.GESTOR).run();
 const bloqueado=await real.servico.alterar('ACE.ATRIBUICAO.CONCEDER',{identidade:real.quem.gestor,execucao_id:novo(),dados:{id:novo(),pessoa_id:P.GESTOR,modulo:'pes',perfil:'ADMINISTRADOR'}});
 assert.equal(bloqueado.resposta,'NEGADO');
 assert.equal((await um(real.db,"SELECT count(*) n FROM ace_atribuicoes WHERE pessoa_id=?1 AND modulo_codigo='pes' AND perfil_codigo='ADMINISTRADOR'",P.GESTOR)).n,0);
});
