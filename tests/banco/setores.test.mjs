// Setores sobre ins_unidades e pes_vinculos.unidade_id. D1 local, dados fictícios.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cenario,P,I,S,UNIDADE,uuid,um,sql,AGORA,ENV_TESTE} from './apoio/cenario.mjs';
import {criarApi} from '../../worker/banco/api.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
import {resumoDoToken} from '../../worker/banco/sessao.mjs';

let n=860000;const novo=()=>uuid(++n);
const env={...ENV_TESTE,ORIGENS:'https://equipe.exemplo.invalid=EQUIPE'};
async function criar(t){
 const c=await cenario({env});t.after(()=>c.fechar());
 await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id IN (?1,?2,?3)").bind(S.EQUIPE,S.GESTOR,S.LEITOR).run();
 for(const p of [P.EQUIPE,P.GESTOR,P.LEITOR])await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,cargo,origem,registrado_em) VALUES (?1,?2,'SERVIDOR','Cargo fictício','EQUIPE',?3)").bind(novo(),p,AGORA).run();
 await c.db.prepare('INSERT INTO ace_mestres (pessoa_id,identidade_id,registrada_em) VALUES (?1,?2,?3)').bind(P.GESTOR,I.GESTOR,AGORA).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'ins','ADMINISTRADOR',?3,?3,?2)").bind(novo(),P.GESTOR,AGORA).run();
 c.op=(quem,codigo,dados)=>c.servico.alterar(codigo,{identidade:c.quem[quem],execucao_id:novo(),dados});
 return c;
}
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
const setor=(extra={})=>({id:novo(),nome:'Setor Fictício Alfa',sigla:'FIA',tipo:'administrativo',localizacao:'Bloco Fictício, sala 1',telefone:'(11) 3091-0000',email_institucional:'setor.ficticio@usp.br',ativo:true,versao:0,...extra});

test('Setores: a 0069 não cria unidade; desde a 0076 o banco só recusa apagar unidade com uso',async t=>{
 const c=await criar(t);
 const arq=readFileSync(new URL('../../migrations/0069_ins_unidades_setores.sql',import.meta.url),'utf8');
 assert.doesNotMatch(arq,/INSERT INTO ins_unidades/i);
 assert.doesNotMatch(arq,/CREATE TABLE/i);
 assert.equal((await um(c.db,"SELECT count(*) n FROM ins_unidades WHERE tipo_codigo IN ('ADMINISTRATIVO','DEPARTAMENTO_ACADEMICO')")).n,0);
 const tipos=await sql(c.db,"SELECT codigo FROM ins_tipos_unidade WHERE codigo IN ('ADMINISTRATIVO','DEPARTAMENTO_ACADEMICO') ORDER BY codigo");
 assert.deepEqual(tipos.map(x=>x.codigo),['ADMINISTRATIVO','DEPARTAMENTO_ACADEMICO']);
 await assert.rejects(c.db.prepare('DELETE FROM ins_unidades WHERE id=?1').bind(UNIDADE).run(),/a unidade tem uso/);
 const livre=novo();
 await c.db.prepare("INSERT INTO ins_unidades(id,sigla,nome,ambito,tipo_codigo,criada_em,atualizada_em) VALUES(?1,'LIVRE','Unidade fictícia sem uso','IPUSP','ADMINISTRATIVO',?2,?2)").bind(livre,AGORA).run();
 await c.db.prepare("INSERT INTO ins_contatos_setor(email,unidade_id,registrado_em) VALUES('livre.ficticio@usp.br',?1,?2)").bind(livre,AGORA).run();
 await assert.rejects(c.db.prepare('DELETE FROM ins_unidades WHERE id=?1').bind(livre).run(),/a unidade tem uso/);
 await c.db.prepare('DELETE FROM ins_contatos_setor WHERE unidade_id=?1').bind(livre).run();
 await c.db.prepare('DELETE FROM ins_unidades WHERE id=?1').bind(livre).run();
 assert.equal((await um(c.db,'SELECT count(*) n FROM ins_unidades WHERE id=?1',livre)).n,0);
});

test('Setores: quem não é administrador recebe 403; sigla, desativação e vínculo usam a unidade existente',async t=>{
 const c=await criar(t);
 assert.equal((await c.op('equipe','INS.SETORES.CONSULTAR',{})).motivo,'FORA_DO_ESCOPO');
 assert.equal((await c.op('leitor','INS.SETORES.SALVAR',setor())).resposta,'NEGADO');
 const token='a'.repeat(43);
 await c.db.prepare('UPDATE ace_sessoes SET token_hash=?1 WHERE id=?2').bind(await resumoDoToken(token),S.EQUIPE).run();
 const api=criarApi({env,db:c.db,agora:()=>AGORA});
 const http=await api.fetch(new Request('https://equipe.exemplo.invalid/api/operacoes/INS.SETORES.CONSULTAR',{method:'POST',headers:{origin:'https://equipe.exemplo.invalid','content-type':'application/json','x-gradip-requisicao':'1',cookie:'__Host-gradip_sessao='+token},body:JSON.stringify({execucao_id:novo(),dados:{}})}));
 assert.equal(http.status,403);

 const a=setor();
 const criado=ok(await c.op('gestor','INS.SETORES.SALVAR',a));
 assert.equal(criado.sigla,'FIA');assert.equal(criado.tipo,'ADMINISTRATIVO');assert.equal(Number(criado.ativo),1);assert.equal(criado.email_institucional,'setor.ficticio@usp.br');
 assert.equal((await um(c.db,'SELECT ambito FROM ins_unidades WHERE id=?1',a.id)).ambito,'IPUSP');
 assert.equal((await um(c.db,"SELECT ator_pessoa_id AS quem FROM aud_eventos WHERE operacao_codigo='INS.SETORES.SALVAR' AND entidade_id=?1 AND resultado='SUCESSO'",a.id)).quem,P.GESTOR);
 assert.equal((await c.op('gestor','INS.SETORES.SALVAR',setor({sigla:'fia'}))).motivo,'SIGLA_EM_USO');
 assert.equal((await um(c.db,"SELECT count(*) n FROM ins_unidades WHERE sigla='FIA'")).n,1);

 const pedido=({id,nome,sigla,tipo,localizacao,telefone,email_institucional,versao},ativo)=>({id,nome,sigla,tipo,localizacao,telefone,email_institucional,versao,ativo});
 const off=ok(await c.op('gestor','INS.SETORES.SALVAR',pedido(criado,false)));
 assert.equal(Number(off.ativo),0);assert.match(off.encerrada_em,/^\d{4}-\d{2}-\d{2}$/);
 const trilha=await sql(c.db,"SELECT valor_anterior,valor_novo FROM aud_alteracoes WHERE tabela='ins_unidades' AND registro_id=?1 AND campo='encerrada_em'",a.id);
 assert.deepEqual(trilha,[{valor_anterior:null,valor_novo:off.encerrada_em}]);
 assert.equal((await c.op('gestor','INS.SETORES.SALVAR',{...pedido(off,false),email_institucional:''})).motivo,'CONTATO_NAO_REMOVIDO');
 assert.equal((await um(c.db,'SELECT email FROM ins_contatos_setor WHERE unidade_id=?1',a.id)).email,'setor.ficticio@usp.br');

 const b=ok(await c.op('gestor','INS.SETORES.SALVAR',setor({sigla:'FIB',nome:'Setor Fictício Beta',tipo:'departamento_academico',email_institucional:null})));
 ok(await c.op('gestor','INS.SETORES.SALVAR',pedido(off,true)));
 const pessoa=novo(),antes=await um(c.db,'SELECT count(*) n FROM ace_atribuicoes WHERE pessoa_id=?1 OR escopo_unidade_id IN (?2,?3)',pessoa,a.id,b.id);
 const base={id:pessoa,versao:0,nome:'Pessoa Fictícia do Setor',numero_usp:String(n),email_usp:`setor-${n}@usp.br`,email_alternativo:'',drive_pasta_id:'',pasta_nova_id:novo()};
 // Desde o #83 (06/12/2026) só o administrador mestre cria e edita Pessoas.
 const salva=ok(await c.op('gestor','PES.FICHA.SALVAR',{...base,vinculos:[
  {id:novo(),tipo_codigo:'SERVIDOR',cargo:'Função fictícia',unidade_id:b.id},
  {id:novo(),tipo_codigo:'DOCENTE',cargo:'Docência fictícia',unidade_id:a.id},
 ]}));
 assert.equal(salva.vinculos.find(v=>v.tipo_codigo==='SERVIDOR').unidade_id,b.id);
 assert.equal(salva.vinculos.find(v=>v.tipo_codigo==='DOCENTE').unidade_id,a.id);
 assert.equal((await um(c.db,'SELECT count(*) n FROM ace_atribuicoes WHERE pessoa_id=?1',pessoa)).n,antes.n);
 assert.equal((await um(c.db,'SELECT count(*) n FROM ace_portal_acessos WHERE unidade_id IN (?1,?2)',a.id,b.id)).n,0);
 assert.match((await um(c.db,"SELECT sql FROM sqlite_master WHERE name='pes_vinculos_ativo'")).sql,/pessoa_id, tipo_codigo/);
});

test('Setores: localização e telefone com trilha; excluir só sem uso, com a caixa do setor',async t=>{
 const c=await criar(t);
 const a=setor({sigla:'FIX'});
 const criado=ok(await c.op('gestor','INS.SETORES.SALVAR',a));
 assert.equal(criado.localizacao,'Bloco Fictício, sala 1');assert.equal(criado.telefone,'(11) 3091-0000');assert.equal(Number(criado.em_uso),0);assert.equal(Number(criado.pessoas),0);
 for(const ruim of [{telefone:'123'},{telefone:'<b>11 3091-0000</b>'},{localizacao:'x'},{localizacao:'<script>'},{extra:1}])
  assert.equal((await c.op('gestor','INS.SETORES.SALVAR',setor({sigla:'FIZ',...ruim}))).motivo,'CAMPO_INVALIDO',JSON.stringify(ruim));
 const editado=ok(await c.op('gestor','INS.SETORES.SALVAR',{...a,versao:criado.versao,localizacao:'Bloco Fictício, sala 2',telefone:''}));
 assert.equal(editado.localizacao,'Bloco Fictício, sala 2');assert.equal(editado.telefone,null);
 const trilha=await sql(c.db,"SELECT campo,operacao_registro AS op,valor_anterior AS de,valor_novo AS para FROM aud_alteracoes WHERE tabela='ins_unidades' AND registro_id=?1 AND campo IN ('localizacao','telefone') ORDER BY id",a.id);
 assert.deepEqual(trilha,[{campo:'localizacao',op:'INCLUSAO',de:null,para:'Bloco Fictício, sala 1'},{campo:'telefone',op:'INCLUSAO',de:null,para:'(11) 3091-0000'},{campo:'localizacao',op:'ALTERACAO',de:'Bloco Fictício, sala 1',para:'Bloco Fictício, sala 2'},{campo:'telefone',op:'ALTERACAO',de:'(11) 3091-0000',para:null}]);
 // versão antiga e quem não é mestre nem tem o menu não excluem
 assert.equal((await c.op('gestor','INS.SETORES.EXCLUIR',{id:a.id,versao:criado.versao})).motivo,'VERSAO_SUPERADA');
 assert.notEqual((await c.op('equipe','INS.SETORES.EXCLUIR',{id:a.id,versao:editado.versao})).resposta,'SUCESSO');
 const fora=ok(await c.op('gestor','INS.SETORES.EXCLUIR',{id:a.id,versao:editado.versao}));
 assert.equal(Number(fora.excluido),1);
 assert.equal((await um(c.db,'SELECT count(*) n FROM ins_unidades WHERE id=?1',a.id)).n,0);
 assert.equal((await um(c.db,"SELECT count(*) n FROM ins_contatos_setor WHERE email='setor.ficticio@usp.br'")).n,0);
 const apagados=await sql(c.db,"SELECT tabela,campo,valor_anterior AS de FROM aud_alteracoes WHERE operacao_registro='EXCLUSAO' AND registro_id IN (?1,'setor.ficticio@usp.br') ORDER BY id",a.id);
 assert.ok(apagados.some(x=>x.campo==='sigla'&&x.de==='FIX'));assert.ok(apagados.some(x=>x.tabela==='ins_contatos_setor'&&x.de===a.id));
 assert.equal((await c.op('gestor','INS.SETORES.EXCLUIR',{id:a.id,versao:editado.versao})).motivo,'SETOR_INEXISTENTE');
 // setor com vínculo: SETOR_EM_USO, nada muda; desativar continua possível
 const b=setor({sigla:'FIW',email_institucional:null});const usado=ok(await c.op('gestor','INS.SETORES.SALVAR',b));
 await c.db.prepare("UPDATE pes_vinculos SET unidade_id=?1 WHERE pessoa_id=?2").bind(b.id,P.LEITOR).run();
 const lista=ok(await c.op('gestor','INS.SETORES.CONSULTAR',{})).setores.find(x=>x.id===b.id);
 assert.equal(Number(lista.em_uso),1);assert.equal(Number(lista.pessoas),1);
 assert.equal((await c.op('gestor','INS.SETORES.EXCLUIR',{id:b.id,versao:usado.versao})).motivo,'SETOR_EM_USO');
 assert.equal((await um(c.db,'SELECT versao FROM ins_unidades WHERE id=?1',b.id)).versao,usado.versao);
});

test('Setores no portal real: só o mestre de saída; menu Setores 1 consulta, 2 altera e exclui',async t=>{
 const c=await criar(t);
 const real=criarServico({env:{...c.env,PORTAL_REAL:'1'},db:c.db,agora:()=>AGORA});
 const op=(quem,codigo,dados)=>real.alterar(codigo,{identidade:c.quem[quem],execucao_id:novo(),dados});
 // ACE.PORTAL.CONFIGURAR encerra as sessões da pessoa (ela entra de novo).
 const configurar=async d=>{ok(await op('gestor','ACE.PORTAL.CONFIGURAR',{id:P.EQUIPE,tipo:'PESSOA',config_nova_id:novo(),...d}));assert.equal((await um(c.db,'SELECT motivo_encerramento m FROM ace_sessoes WHERE id=?1',S.EQUIPE)).m,'REVOGACAO');await c.db.prepare('UPDATE ace_sessoes SET encerrada_em=NULL,motivo_encerramento=NULL WHERE id=?1').bind(S.EQUIPE).run();};
 await c.db.prepare("UPDATE ace_identidades SET vinculacao='MANUAL' WHERE id IN (?1,?2)").bind(I.EQUIPE,I.GESTOR).run();
 ok(await op('gestor','INS.SETORES.CONSULTAR',{}));
 assert.notEqual((await op('equipe','INS.SETORES.CONSULTAR',{})).resposta,'SUCESSO');
 // o mestre libera o menu Setores (consulta) pela tela de acessos
 await configurar({versao:0,regras:{'secao:configuracoes':2,setores:1}});
 const consulta=await op('equipe','INS.SETORES.CONSULTAR',{});assert.equal(consulta.resposta,'SUCESSO',JSON.stringify(consulta));
 const negado=await op('equipe','INS.SETORES.SALVAR',setor({sigla:'FIR'}));assert.notEqual(negado.resposta,'SUCESSO');
 assert.equal((await um(c.db,"SELECT count(*) n FROM ins_unidades WHERE sigla='FIR'")).n,0);
 await configurar({versao:1,regras:{'secao:configuracoes':2,setores:2}});
 const r=setor({sigla:'FIR'});const salvo=ok(await op('equipe','INS.SETORES.SALVAR',r));
 ok(await op('equipe','INS.SETORES.EXCLUIR',{id:r.id,versao:salvo.versao}));
 // Formulários liberado não abre Setores
 await configurar({versao:2,regras:{'secao:configuracoes':2,formularios:2,setores:0}});
 assert.notEqual((await op('equipe','INS.SETORES.CONSULTAR',{})).resposta,'SUCESSO');
});
