// Grade horária (B11), recorte das teóricas, com o D1 local e o portal real
// (PORTAL_REAL=1). Dados fictícios. Cobre a autorização por pessoa e por
// objeto (§8), o conflito por encontro (§9.1, §9.3), as janelas e a reserva
// de segunda (§9.9, §9.11), o envio completo, no prazo e só leitura depois
// (§§4–5), as 470 (§9.10), a não oferta (§9.6), as vagas (§9.4) e o ciclo
// criado da Estrutura Curricular com os horários do ano anterior (§6).
import {gradesPublicadas} from '../../worker/banco/modulos/gh.mjs';
import {criarDemonstracao,MARCA_REAL} from '../../laboratorio/trt-demo/worker.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario,P,I,S,UNIDADE,AGORA,INICIO,ENV_TESTE,uuid,um,sql,relogio} from './apoio/cenario.mjs';
import {identidadeDeTeste} from '../../worker/banco/identidade.mjs';

let n=760000;const novo=()=>uuid(++n);
const DEP2=uuid(64),I_OUTRA=uuid(17),S_OUTRA=uuid(57),P_GRAD=uuid(7),I_GRAD=uuid(18),S_GRAD=uuid(58);
const PSI='7a0c1e47-0120-4c5a-9e31-470120000001',LIC='7a0c1e47-0120-4c5a-9e31-470120000201',CURSO_PSI='7a0c1e47-0120-4c5a-9e31-470120000000';
const CUR_PSI='470120000251',CUR_LIC='470120200251';
const h=(dia,ini,fim)=>{const m=s=>Number(s.slice(0,2))*60+Number(s.slice(3));return {dia,inicio:m(ini),fim:m(fim)};};
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
const motivo=(r,m)=>{assert.notEqual(r.resposta,'SUCESSO',JSON.stringify(r));assert.equal(r.motivo,m,JSON.stringify(r));};

// Disciplinas fictícias da Estrutura (2º semestre: períodos pares).
const DISC=[
 // codigo, ofertas [curriculo,tipo,periodo], creditos, modalidade, departamento
 ['PSA9001',[[CUR_PSI,'OBRIGATORIA',2],[CUR_LIC,'OBRIGATORIA',2]],4,'TEORICA',UNIDADE],
 ['PSC9002',[[CUR_PSI,'OBRIGATORIA',4]],2,'TEORICA',DEP2],
 ['PSA9101',[[CUR_PSI,'ELETIVA',2]],4,'TEORICA',UNIDADE],
 ['PSA9102',[[CUR_PSI,'LIVRE',6]],2,'TEORICA',UNIDADE],
 ['PSA9201',[[CUR_LIC,'OBRIGATORIA',2]],2,'TEORICA',UNIDADE],
 ['PSA9301',[[CUR_PSI,'OBRIGATORIA',2]],2,'PRATICA',UNIDADE],
 ['PSA9401',[[CUR_PSI,'ELETIVA',3]],2,'TEORICA',UNIDADE],
 ['4709001',[[CUR_PSI,'ELETIVA',4]],2,'TEORICA',null],
];

async function criar(t){
 const c=await cenario({env:{...ENV_TESTE,PORTAL_REAL:'1',MODULOS_HABILITADOS:ENV_TESTE.MODULOS_HABILITADOS+',ec,gh'}});t.after(()=>c.fechar());
 const run=(q,...v)=>c.db.prepare(q).bind(...v).run();
 await run("UPDATE ins_unidades SET sigla='PSA' WHERE id=?1",UNIDADE);
 await run("INSERT INTO ins_unidades(id,sigla,nome,ambito,tipo_codigo,criada_em,atualizada_em) VALUES(?1,'PSC','Departamento Fictício Dois','IPUSP','DEPARTAMENTO',?2,?2)",DEP2,INICIO);
 await run("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em) VALUES(?1,'Pessoa Ficticia Sete','pessoa ficticia sete','EQUIPE',?2,?2)",P_GRAD,INICIO);
 for(const [i,s,p,sub,tk] of [[I_OUTRA,S_OUTRA,P.OUTRA,'sub-ficticio-7','7'],[I_GRAD,S_GRAD,P_GRAD,'sub-ficticio-8','8']]){
  await run("INSERT INTO ace_identidades(id,provedor,sujeito,email_login,pessoa_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em) VALUES(?1,'GOOGLE',?2,?3,?4,'MANUAL',?5,?5)",i,sub,sub+'@exemplo.invalid',p,INICIO);
  await run("INSERT INTO ace_sessoes(id,identidade_id,token_hash,criada_em,expira_em,ultimo_uso_em) VALUES(?1,?2,?3,'2027-03-01T08:00:00.000Z','2027-03-01T20:00:00.000Z',?4)",s,i,tk.repeat(64),AGORA);
 }
 await run("UPDATE ace_sessoes SET portal='EQUIPE',expira_em='2027-04-01T00:00:00.000Z'");
 await run('INSERT INTO ace_mestres VALUES(?1,?2,?3)',P.GESTOR,I.GESTOR,AGORA);
 // Papéis: EQUIPE secretaria PSA; LEITOR docente PSA; OUTRA docente PSC;
 // DUP secretaria PSC; GRAD Graduação (menu da consolidação, sem mestre).
 for(const [p,tipo,u] of [[P.EQUIPE,'SERVIDOR',UNIDADE],[P.LEITOR,'DOCENTE',UNIDADE],[P.OUTRA,'DOCENTE',DEP2],[P.DUP,'SERVIDOR',DEP2],[P_GRAD,'SERVIDOR',UNIDADE],[P.GESTOR,'SERVIDOR',UNIDADE]])
  await run("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,?3,?4,'EQUIPE',?5)",novo(),p,tipo,u,AGORA);
 const id=(conta,sessao)=>identidadeDeTeste(c.env,{conta,sessao});
 c.q={sec:c.quem.equipe,doc:c.quem.leitor,doc2:id(I_OUTRA,S_OUTRA),sec2:c.quem.dup,grad:id(I_GRAD,S_GRAD),mestre:c.quem.gestor};
 c.op=(codigo,quem,dados)=>c.servico.alterar(codigo,{identidade:quem,execucao_id:novo(),dados});
 const config=async(pessoa,regras)=>ok(await c.op('ACE.PORTAL.CONFIGURAR',c.q.mestre,{id:pessoa,tipo:'PESSOA',regras,versao:0,config_nova_id:novo()}));
 await config(P.EQUIPE,{'fluxo-grade':2});await config(P.DUP,{'fluxo-grade':2});
 await config(P.LEITOR,{'fluxo-grade-docente':2});await config(P.OUTRA,{'fluxo-grade-docente':2});
 await config(P_GRAD,{'fluxo-grade-consolidacao':2});
 await run('UPDATE ace_sessoes SET encerrada_em=NULL,motivo_encerramento=NULL');
 // Estrutura Curricular mínima.
 for(const [cod,hab] of [[CUR_PSI,PSI],[CUR_LIC,LIC]])await run("INSERT INTO ec_curriculos(codigo,curso_id,habilitacao_id,vigente,atualizado_em) VALUES(?1,?2,?3,1,?4)",cod,CURSO_PSI,hab,INICIO);
 c.disc={};
 for(const [codigo,ofertas,cred,mod,dep] of DISC){
  const d='disc_'+novo();c.disc[codigo]=d;
  await run(`INSERT INTO ec_disciplinas(id,codigo,nome,universo,situacao,criada_em,atualizada_em,creditos_aula,creditos_trabalho,modalidade,selecionada_para_grade,departamento,departamento_tipo,departamento_id,prefixo,na_estrutura_atual)
   VALUES(?1,?2,?3,'IP','ATIVA',?4,?4,?5,0,?6,1,?7,?8,?9,substr(?2,1,3),1)`,d,codigo,'Disciplina Fictícia '+codigo,INICIO,cred,mod,dep?(dep===UNIDADE?'PSA':'PSC'):'Interdepartamental',dep?'DEPARTAMENTO':'INTERDEPARTAMENTAL',dep);
  for(const [cur,tipo,per] of ofertas)await run('INSERT INTO ec_ofertas(curriculo_codigo,disciplina_id,tipo,periodo_ideal) VALUES(?1,?2,?3,?4)',cur,d,tipo,per);
 }
 c.turma=async codigo=>um(c.db,'SELECT * FROM gh_turmas WHERE codigo=?1 ORDER BY rowid DESC LIMIT 1',codigo);
 return c;
}
// Ciclo 2027/2 criado, obrigatórias com horário e liberado com prazo.
async function liberado(t,{prazo='2027-03-20'}={}){
 const c=await criar(t),ciclo=novo();
 ok(await c.op('GH.CICLO.CRIAR',c.q.grad,{id:ciclo,ano:2027,semestre:2}));
 for(const [cod,enc] of [['PSA9001',[h(2,'08:00','12:00')]],['PSC9002',[h(3,'08:00','10:00')]],['PSA9201',[h(4,'08:00','10:00')]]]){
  const x=await c.turma(cod);ok(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:x.id,versao:x.versao,encontros:enc}));
 }
 ok(await c.op('GH.CICLO.LIBERAR',c.q.grad,{ciclo_id:ciclo,versao:1,prazo}));
 c.ciclo=ciclo;return c;
}
const ficha=async(c,quem,codigo,dados,operacao='GH.FICHA.SALVAR')=>{const x=await c.turma(codigo);return c.op(operacao,quem,{turma_id:x.id,versao:x.versao,...dados});};
const participar=async(c,quem,codigo,ministra=true)=>{const x=await c.turma(codigo);return c.op('GH.PARTICIPACAO.SALVAR',quem,{turma_id:x.id,ministra});};
const VAGAS={psicologia:20,fora:5,intercambistas:2,sessenta:1};

test('GH: migration 0070 cria tabelas e operações; PORTAL_GERENCIADO recebe as 17 uma a uma',async t=>{
 const c=await criar(t);
 const ops=(await sql(c.db,"SELECT operacao_codigo FROM ace_perfil_operacoes WHERE modulo_codigo='gh' AND perfil_codigo='PORTAL_GERENCIADO' ORDER BY 1")).map(x=>x.operacao_codigo);
 assert.equal(ops.length,17);assert.ok(ops.every(o=>o.startsWith('GH.')));
 assert.equal((await um(c.db,"SELECT estado FROM sis_modulos WHERE codigo='gh'")).estado,'EM_DESENVOLVIMENTO');
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('GH: o ciclo vem da Estrutura do semestre, com 70 vagas nas obrigatórias; a liberação exige a preparação completa',async t=>{
 const c=await criar(t),ciclo=novo();
 // Docente e secretaria não criam ciclo.
 assert.equal((await c.op('GH.CICLO.CRIAR',c.q.sec,{id:ciclo,ano:2027,semestre:2})).resposta,'NEGADO');
 const r=ok(await c.op('GH.CICLO.CRIAR',c.q.grad,{id:ciclo,ano:2027,semestre:2}));
 assert.equal(r.turmas,7);assert.equal(r.horarios_de,null);
 const turmas=await sql(c.db,'SELECT codigo,grupo,departamento_id,tipo,tipo_psicologo,periodo_psicologo,vagas_psicologia,oferta,modalidade FROM gh_turmas WHERE ciclo_id=?1 ORDER BY codigo',ciclo);
 assert.deepEqual(turmas.map(x=>x.codigo),['4709001','PSA9001','PSA9101','PSA9102','PSA9201','PSA9301','PSC9002']); // PSA9401 é do 1º semestre
 const por=Object.fromEntries(turmas.map(x=>[x.codigo,x]));
 assert.deepEqual([por.PSA9001.vagas_psicologia,por.PSA9001.oferta,por.PSA9001.tipo_psicologo,por.PSA9001.periodo_psicologo],[70,'OFERECIDA','OBRIGATORIA',2]);
 assert.equal(por['4709001'].grupo,'INTER');assert.equal(por['4709001'].departamento_id,null);
 assert.equal(por.PSC9002.departamento_id,DEP2);assert.equal(por.PSA9201.tipo_psicologo,null);assert.equal(por.PSA9101.vagas_psicologia,null);
 motivo(await c.op('GH.CICLO.CRIAR',c.q.grad,{id:novo(),ano:2027,semestre:2}),'CICLO_JA_EXISTE');
 // Liberar sem horário das obrigatórias: preparação incompleta.
 motivo(await c.op('GH.CICLO.LIBERAR',c.q.grad,{ciclo_id:ciclo,versao:1,prazo:'2027-03-20'}),'PREPARACAO_INCOMPLETA');
 // Segunda à tarde é reservada (§9.9): só com a autorização da CG registrada pela Graduação.
 const ob=await c.turma('PSA9001');
 motivo(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:ob.id,versao:ob.versao,encontros:[h(1,'14:00','18:00')]}),'SEGUNDA_RESERVADA');
 motivo(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:ob.id,versao:ob.versao,encontros:[h(2,'07:00','11:00')]}),'FORA_DA_JANELA');
 ok(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:ob.id,versao:ob.versao,encontros:[h(1,'14:00','18:00')],excecao_cg:true,excecao_cg_registro:'Ata fictícia da CG'}));
 // Prática não leva horário (§9.2).
 const pr=await c.turma('PSA9301');
 motivo(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:pr.id,versao:pr.versao,encontros:[h(2,'08:00','10:00')]}),'PRATICA_SEM_HORARIO');
 for(const [cod,enc] of [['PSC9002',[h(3,'08:00','10:00')]],['PSA9201',[h(4,'08:00','10:00')]]]){const x=await c.turma(cod);ok(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:x.id,versao:x.versao,encontros:enc}));}
 motivo(await c.op('GH.CICLO.LIBERAR',c.q.grad,{ciclo_id:ciclo,versao:1,prazo:'2027-02-20'}),'PRAZO_NO_PASSADO');
 const l=ok(await c.op('GH.CICLO.LIBERAR',c.q.grad,{ciclo_id:ciclo,versao:1,prazo:'2027-03-20'}));
 assert.equal(l.situacao,'LIBERADO');assert.equal(l.prazo_envio,'2027-03-21T02:59:59.999Z');
 // O ciclo liberado aparece ao docente; o quadro tem só o mínimo das outras turmas.
 const v=ok(await c.op('GH.DOCENTE.CONSULTAR',c.q.doc2,{}));
 assert.equal(v.ciclo.id,ciclo);assert.deepEqual(v.turmas.map(x=>x.codigo).sort(),['4709001','PSC9002']);
 assert.ok(v.quadro.some(x=>x.codigo==='PSA9001'));assert.ok(v.quadro.every(x=>x.vagas===undefined&&x.ministrantes===undefined));
});

test('GH: autorização por pessoa e por objeto, além do menu',async t=>{
 const c=await liberado(t);
 // Menu errado: a secretaria não usa a operação do docente e vice-versa.
 assert.equal((await participar(c,c.q.sec,'PSA9101')).resposta,'NEGADO');
 motivo(await c.op('GH.DEPARTAMENTO.CONSULTAR',c.q.doc,{}),'FORA_DO_ESCOPO'); // docente sem vínculo SERVIDOR
 motivo(await c.op('GH.DEPARTAMENTO.CONSULTAR',c.q.grad,{}),'ACESSO_NAO_LIBERADO'); // servidor sem o menu da secretaria
 motivo(await c.op('GH.GRADUACAO.CONSULTAR',c.q.sec,{}),'ACESSO_NAO_LIBERADO');
 // Objeto: docente do PSC não entra em turma do PSA; secretaria do PSC não confere turma do PSA.
 assert.equal((await participar(c,c.q.doc2,'PSA9101')).resposta,'NEGADO');
 assert.equal((await ficha(c,c.q.sec2,'PSA9101',{oferta:'OFERECIDA'},'GH.CONFERENCIA.SALVAR')).resposta,'NEGADO');
 // Só o ministrante declarado edita a ficha (§9.7).
 assert.equal((await ficha(c,c.q.doc,'PSA9101',{oferta:'OFERECIDA'})).resposta,'NEGADO');
 ok(await participar(c,c.q.doc,'PSA9101'));
 ok(await ficha(c,c.q.doc,'PSA9101',{oferta:'OFERECIDA'}));
 // Obrigatória: horário e as 70 vagas de Psicologia são da Graduação; o
 // docente pode oferecer vagas aos demais públicos (07/12/2026).
 ok(await participar(c,c.q.doc,'PSA9001'));
 const enc=(await c.turma('PSA9001')).encontros_json;
 ok(await ficha(c,c.q.doc,'PSA9001',{vagas:{psicologia:5,fora:10,intercambistas:null,sessenta:2},encontros:[h(5,'08:00','12:00')]}));
 const obr=await c.turma('PSA9001');
 assert.deepEqual([obr.vagas_psicologia,obr.vagas_fora,obr.vagas_intercambistas,obr.vagas_sessenta,obr.encontros_json],[70,10,null,2,enc]);
 // "Ver como": só o mestre; ele age com as regras da pessoa escolhida e a autoria fica com ele.
 motivo(await ficha(c,c.q.doc2,'PSA9101',{oferta:'OFERECIDA',como:P.LEITOR}),'VER_COMO_SO_MESTRE');
 motivo(await c.op('GH.DOCENTE.CONSULTAR',c.q.doc,{como:P.OUTRA}),'VER_COMO_SO_MESTRE');
 const vc=ok(await c.op('GH.DOCENTE.CONSULTAR',c.q.mestre,{como:P.LEITOR}));
 assert.equal(vc.pessoa_id,P.LEITOR);assert.equal(vc.departamento.sigla,'PSA');assert.equal(vc.ver_como.atual,P.LEITOR);
 assert.ok(vc.ver_como.docentes.some(x=>x.pessoa_id===P.OUTRA&&x.departamento==='PSC'));
 assert.ok(vc.ver_como.servidores.some(x=>x.pessoa_id===P.DUP));
 assert.equal(ok(await c.op('GH.DOCENTE.CONSULTAR',c.q.doc,{})).ver_como,null); // só o mestre recebe a lista
 const vs=ok(await c.op('GH.DEPARTAMENTO.CONSULTAR',c.q.mestre,{como:P.DUP}));
 assert.equal(vs.departamento.sigla,'PSC');
 const x2=await c.turma('PSA9102');
 ok(await c.op('GH.PARTICIPACAO.SALVAR',c.q.mestre,{turma_id:x2.id,ministra:true,como:P.LEITOR}));
 ok(await ficha(c,c.q.mestre,'PSA9102',{como:P.LEITOR,oferta:'NAO_OFERECIDA',justificativa:'Teste do ver como (fictício).'}));
 assert.deepEqual({...await um(c.db,'SELECT pessoa_id,declarado_por_pessoa_id FROM gh_ministrantes WHERE turma_id=?1',x2.id)},{pessoa_id:P.LEITOR,declarado_por_pessoa_id:P.GESTOR});
 assert.equal((await c.turma('PSA9102')).alterada_por_pessoa_id,P.GESTOR);
 // Como docente do PSC, o mestre não mexe em turma do PSA (escopo da pessoa escolhida).
 motivo(await ficha(c,c.q.mestre,'PSA9101',{como:P.OUTRA,oferta:'OFERECIDA'}),'FORA_DO_ESCOPO');
 motivo(await c.op('GH.CONFERENCIA.SALVAR',c.q.mestre,{turma_id:(await c.turma('PSA9101')).id,versao:(await c.turma('PSA9101')).versao,oferta:'OFERECIDA',como:P.DUP}),'FORA_DO_ESCOPO');
 // A secretaria só registra ministrante docente do próprio departamento.
 const x=await c.turma('PSA9102');
 assert.equal((await c.op('GH.MINISTRANTE.SALVAR',c.q.sec,{turma_id:x.id,pessoa_id:P.OUTRA,ministra:true})).resposta,'NEGADO');
 ok(await c.op('GH.MINISTRANTE.SALVAR',c.q.sec,{turma_id:x.id,pessoa_id:P.LEITOR,ministra:true}));
 // Graduação sem mestre, pelo menu da consolidação; secretaria não.
 assert.equal((await ficha(c,c.q.sec,'PSA9001',{encontros:[h(2,'13:30','17:30')]},'GH.TURMA.SALVAR')).resposta,'NEGADO');
 // O mestre passa pelo escopo, mas sem vínculo docente não escreve como docente.
 motivo(await ficha(c,c.q.mestre,'PSA9101',{oferta:'OFERECIDA'}),'SEM_DEPARTAMENTO');
 // Versão antiga: o segundo a gravar recebe o aviso e nada muda.
 const y=await c.turma('PSA9101');
 ok(await c.op('GH.FICHA.SALVAR',c.q.doc,{turma_id:y.id,versao:y.versao,vagas:VAGAS}));
 motivo(await c.op('GH.FICHA.SALVAR',c.q.doc,{turma_id:y.id,versao:y.versao,vagas:{...VAGAS,psicologia:99}}),'VERSAO_SUPERADA');
 assert.equal((await c.turma('PSA9101')).vagas_psicologia,20);
});

test('GH: conflito por encontro, fracionamento e soma dos créditos-aula',async t=>{
 const c=await liberado(t);
 ok(await participar(c,c.q.doc,'PSA9101'));ok(await participar(c,c.q.doc,'PSA9102'));
 // Fracionado em 2 h + 2 h: o segundo encontro cruza a obrigatória de terça.
 const r=await ficha(c,c.q.doc,'PSA9101',{oferta:'OFERECIDA',encontros:[h(3,'14:00','16:00'),h(2,'10:00','12:00')]});
 motivo(r,'CONFLITO_OBRIGATORIA');assert.deepEqual(JSON.parse((await um(c.db,"SELECT detalhe_json FROM aud_eventos WHERE operacao_codigo='GH.FICHA.SALVAR' ORDER BY seq DESC LIMIT 1")).detalhe_json).conflitos,['CONFLITO_OBRIGATORIA']);
 motivo(await ficha(c,c.q.doc,'PSA9101',{encontros:[h(3,'14:00','16:00'),h(5,'14:00','15:00')]}),'DURACAO_DIFERENTE');
 motivo(await ficha(c,c.q.doc,'PSA9101',{encontros:[h(3,'11:00','13:00'),h(5,'14:00','16:00')]}),'FORA_DA_JANELA');
 motivo(await ficha(c,c.q.doc,'PSA9101',{encontros:[h(1,'14:00','16:00'),h(5,'14:00','16:00')]}),'SEGUNDA_RESERVADA');
 motivo(await ficha(c,c.q.doc,'PSA9101',{encontros:[h(3,'14:00','16:00'),h(3,'15:00','17:00')]}),'ENCONTROS_SOBREPOSTOS');
 ok(await ficha(c,c.q.doc,'PSA9101',{oferta:'OFERECIDA',encontros:[h(3,'14:00','16:00'),h(5,'14:00','16:00')]}));
 assert.deepEqual(JSON.parse((await c.turma('PSA9101')).encontros_json),[h(3,'14:00','16:00'),h(5,'14:00','16:00')]);
 // Outro semestre ideal (6º) pode cruzar; optativas podem se cruzar entre si.
 ok(await ficha(c,c.q.doc,'PSA9102',{oferta:'OFERECIDA',encontros:[h(2,'08:00','10:00')]}));
 ok(await ficha(c,c.q.doc,'PSA9102',{encontros:[h(3,'14:00','16:00')]}));
 // Obrigatória só da Licenciatura (qui 08–10) não bloqueia a eletiva do Psicólogo.
 ok(await ficha(c,c.q.doc,'PSA9102',{encontros:[h(4,'08:00','10:00')]}));
 // A Graduação muda a obrigatória: quem montou com a grade antiga não grava (revisão das obrigatórias).
 const ob=await c.turma('PSA9001'),fixos=async()=>(await um(c.db,'SELECT revisao_fixos FROM gh_ciclos WHERE id=?1',c.ciclo)).revisao_fixos,antes=await fixos();
 ok(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:ob.id,versao:ob.versao,encontros:[h(3,'13:30','17:30')]}));
 assert.equal(await fixos(),antes+1);
 // Agora o horário gravado da PSA9101 conflita: fica como está (07/12/2026),
 // vira aviso, não pendência; as vagas ainda podem ser corrigidas.
 ok(await ficha(c,c.q.doc,'PSA9101',{vagas:VAGAS}));
 const s=ok(await c.op('GH.DEPARTAMENTO.CONSULTAR',c.q.sec,{}));
 const t9101=s.turmas.find(x=>x.codigo==='PSA9101');
 assert.deepEqual(t9101.pendencias,[]);assert.ok(t9101.avisos.some(p=>p.includes('cruza a obrigatória PSA9001')));
 // A Graduação vê o conflito para conhecimento e ainda corrige o resto da ficha.
 const g=ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{}));
 assert.ok(g.pendencias.some(p=>p.codigo==='PSA9101'&&p.tipo==='CONFLITO_APOS_MUDANCA'));
 ok(await ficha(c,c.q.grad,'PSA9101',{vagas:{...VAGAS,fora:6}},'GH.TURMA.SALVAR'));
 // Mas um horário novo que cruza continua bloqueado.
 motivo(await ficha(c,c.q.doc,'PSA9101',{encontros:[h(3,'13:30','15:30'),h(5,'14:00','16:00')]}),'CONFLITO_OBRIGATORIA');
});

test('GH: envio da secretaria completo, no prazo, só leitura depois; Graduação ainda corrige',async t=>{
 const c=await liberado(t);
 const enviar=async(quem=c.q.sec)=>{const s=ok(await c.op('GH.DEPARTAMENTO.CONSULTAR',quem,{}));return c.op('GH.ENTREGA.ENVIAR',quem,{ciclo_id:c.ciclo,assinatura:s.assinatura});};
 motivo(await enviar(),'PENDENCIAS_NO_DEPARTAMENTO');
 const pend=JSON.parse((await um(c.db,"SELECT detalhe_json FROM aud_eventos WHERE operacao_codigo='GH.ENTREGA.ENVIAR' ORDER BY seq DESC LIMIT 1")).detalhe_json).conflitos;
 assert.deepEqual(pend.sort(),['PSA9001','PSA9101','PSA9102','PSA9201']);
 // Obrigatórias: falta o ministrante. Optativa oferecida: tudo. Não oferta: a justificativa.
 ok(await participar(c,c.q.doc,'PSA9001'));ok(await participar(c,c.q.doc,'PSA9201'));
 ok(await participar(c,c.q.doc,'PSA9101'));ok(await participar(c,c.q.doc,'PSA9102'));
 ok(await ficha(c,c.q.doc,'PSA9101',{oferta:'OFERECIDA',encontros:[h(3,'08:00','12:00')],vagas:{...VAGAS,psicologia:null}}));
 let s=ok(await c.op('GH.DEPARTAMENTO.CONSULTAR',c.q.sec,{}));
 assert.deepEqual(s.turmas.find(x=>x.codigo==='PSA9101').pendencias,['Faltam vagas para alunos de Psicologia']);
 // Livres USP, intercambistas e 60+ podem ficar em branco (07/12/2026).
 ok(await ficha(c,c.q.sec,'PSA9101',{vagas:{psicologia:20,fora:null,intercambistas:null,sessenta:null}},'GH.CONFERENCIA.SALVAR'));
 // Não oferta exige justificativa; ao marcar, horário e vagas somem.
 ok(await ficha(c,c.q.doc,'PSA9102',{oferta:'NAO_OFERECIDA'}));
 s=ok(await c.op('GH.DEPARTAMENTO.CONSULTAR',c.q.sec,{}));
 assert.deepEqual(s.turmas.find(x=>x.codigo==='PSA9102').pendencias,['Falta justificar a não oferta']);
 ok(await ficha(c,c.q.sec,'PSA9102',{justificativa:'Docente em licença (fictício).'},'GH.CONFERENCIA.SALVAR'));
 // Assinatura antiga: alguém mudou depois da consulta.
 s=ok(await c.op('GH.DEPARTAMENTO.CONSULTAR',c.q.sec,{}));
 ok(await participar(c,c.q.doc,'PSA9102',false));
 motivo(await c.op('GH.ENTREGA.ENVIAR',c.q.sec,{ciclo_id:c.ciclo,assinatura:s.assinatura}),'GRADE_ALTERADA');
 // Uma alteração de outro departamento não invalida a assinatura do PSA.
 s=ok(await c.op('GH.DEPARTAMENTO.CONSULTAR',c.q.sec,{}));
 ok(await participar(c,c.q.doc2,'PSC9002'));
 const e=ok(await c.op('GH.ENTREGA.ENVIAR',c.q.sec,{ciclo_id:c.ciclo,assinatura:s.assinatura}));
 assert.equal(e.turmas,4);
 motivo(await enviar(),'ENTREGA_JA_ENVIADA');
 // Depois do envio: docentes e secretaria só leitura (§4).
 motivo(await ficha(c,c.q.doc,'PSA9101',{vagas:{...VAGAS,psicologia:30}}),'ENTREGA_JA_ENVIADA');
 motivo(await ficha(c,c.q.sec,'PSA9101',{vagas:{...VAGAS,psicologia:30}},'GH.CONFERENCIA.SALVAR'),'ENTREGA_JA_ENVIADA');
 motivo(await participar(c,c.q.doc,'PSA9102'),'ENTREGA_JA_ENVIADA');
 // A Graduação corrige depois do envio.
 ok(await ficha(c,c.q.grad,'PSA9101',{vagas:{...VAGAS,psicologia:30}},'GH.TURMA.SALVAR'));
 const g=ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{}));
 assert.ok(g.departamentos.find(d=>d.sigla==='PSA').entrega);assert.equal(g.departamentos.find(d=>d.sigla==='PSC').entrega,null);
 assert.ok(g.turmas.find(x=>x.codigo==='PSA9101').consolidavel);
 // Trilhas de auditoria por campo.
 assert.ok((await um(c.db,"SELECT count(*) n FROM aud_alteracoes WHERE tabela='gh_turmas' AND campo='vagas_psicologia'")).n>=2);
});

test('GH: prazo de envio e prorrogação',async t=>{
 const c=await liberado(t,{prazo:'2027-03-01'});
 for(const cod of ['PSC9002'])ok(await participar(c,c.q.doc2,cod));
 await relogio(c.db,'2027-03-02T03:00:00.000Z');
 const s=ok(await c.op('GH.DEPARTAMENTO.CONSULTAR',c.q.sec2,{}));
 motivo(await c.op('GH.ENTREGA.ENVIAR',c.q.sec2,{ciclo_id:c.ciclo,assinatura:s.assinatura}),'PRAZO_ENCERRADO');
 const v=(await um(c.db,'SELECT versao FROM gh_ciclos WHERE id=?1',c.ciclo)).versao;
 motivo(await c.op('GH.CICLO.LIBERAR',c.q.grad,{ciclo_id:c.ciclo,versao:v,prazo:'2027-03-01'}),'PRAZO_NO_PASSADO');
 // Prazo com dia e hora (07/12/2026): 10/03 ao meio-dia de São Paulo.
 motivo(await c.op('GH.CICLO.LIBERAR',c.q.grad,{ciclo_id:c.ciclo,versao:v,prazo:'2027-03-10T24:00'}),'CAMPO_INVALIDO');
 const l=ok(await c.op('GH.CICLO.LIBERAR',c.q.grad,{ciclo_id:c.ciclo,versao:v,prazo:'2027-03-10T12:00'}));
 assert.equal(l.prazo_envio,'2027-03-10T15:00:00.000Z');
 motivo(await c.op('GH.CICLO.LIBERAR',c.q.grad,{ciclo_id:c.ciclo,versao:v+1,prazo:'2027-03-10T11:59'}),'PRAZO_NAO_PRORROGA');
 await relogio(c.db,'2027-03-10T15:00:01.000Z');
 motivo(await c.op('GH.ENTREGA.ENVIAR',c.q.sec2,{ciclo_id:c.ciclo,assinatura:s.assinatura}),'PRAZO_ENCERRADO');
 ok(await c.op('GH.CICLO.LIBERAR',c.q.grad,{ciclo_id:c.ciclo,versao:v+1,prazo:'2027-03-10T18:00'}));
 ok(await c.op('GH.ENTREGA.ENVIAR',c.q.sec2,{ciclo_id:c.ciclo,assinatura:s.assinatura}));
});

test('GH: 470 com dois departamentos, aval de cada um e mudança depois de um envio',async t=>{
 const c=await liberado(t);
 // 470 sem ministrante não pende para o departamento: é pendência da Graduação.
 let g=ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{}));
 assert.ok(g.pendencias.some(p=>p.codigo==='4709001'&&p.tipo==='470_SEM_MINISTRANTE'));
 ok(await participar(c,c.q.doc,'4709001'));ok(await participar(c,c.q.doc2,'4709001'));
 ok(await ficha(c,c.q.doc,'4709001',{oferta:'OFERECIDA',encontros:[h(5,'08:00','10:00')],vagas:VAGAS}));
 // PSC confere a 470 que representa, mas não a turma do PSA.
 ok(await ficha(c,c.q.sec2,'4709001',{vagas:{...VAGAS,fora:6}},'GH.CONFERENCIA.SALVAR'));
 // Completar o PSA para enviar.
 for(const cod of ['PSA9001','PSA9201'])ok(await participar(c,c.q.doc,cod));
 for(const cod of ['PSA9101','PSA9102'])ok(await ficha(c,c.q.sec,cod,{oferta:'NAO_OFERECIDA',justificativa:'Sem docente disponível (fictício).'},'GH.CONFERENCIA.SALVAR'));
 let s=ok(await c.op('GH.DEPARTAMENTO.CONSULTAR',c.q.sec,{}));
 assert.equal(ok(await c.op('GH.ENTREGA.ENVIAR',c.q.sec,{ciclo_id:c.ciclo,assinatura:s.assinatura})).avais,1);
 g=ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{}));
 let x=g.turmas.find(t=>t.codigo==='4709001');assert.equal(x.consolidavel,false);assert.equal(x.situacao470.faltam.length,1);
 // Depois do envio do PSA, o docente do PSA só lê; o do PSC ainda muda a 470.
 motivo(await ficha(c,c.q.doc,'4709001',{vagas:{...VAGAS,psicologia:25}}),'ENTREGA_JA_ENVIADA');
 ok(await ficha(c,c.q.doc2,'4709001',{vagas:{...VAGAS,psicologia:25}}));
 ok(await participar(c,c.q.doc2,'PSC9002'));
 s=ok(await c.op('GH.DEPARTAMENTO.CONSULTAR',c.q.sec2,{}));
 ok(await c.op('GH.ENTREGA.ENVIAR',c.q.sec2,{ciclo_id:c.ciclo,assinatura:s.assinatura}));
 // Basta o aval do departamento que mudou por último (decisão de 06/12).
 g=ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{}));
 x=g.turmas.find(t=>t.codigo==='4709001');assert.equal(x.consolidavel,true,JSON.stringify(x.situacao470));
 assert.equal((await um(c.db,"SELECT count(*) n FROM gh_avais")).n,2);
});

test('GH: vagas conforme o oferecimento anterior, turma aberta e o ano seguinte',async t=>{
 const c=await liberado(t);
 ok(await participar(c,c.q.doc,'PSA9101'));
 ok(await ficha(c,c.q.doc,'PSA9101',{oferta:'OFERECIDA',encontros:[h(3,'08:00','12:00')],vagas:VAGAS}));
 // A marcação trava as vagas (ficam vazias) e tira a pendência.
 ok(await ficha(c,c.q.doc,'PSA9101',{vagas_conforme_anterior:true,vagas:{psicologia:50}}));
 let x=await c.turma('PSA9101');assert.equal(x.vagas_conforme_anterior,1);assert.equal(x.vagas_psicologia,null);
 const s=ok(await c.op('GH.DEPARTAMENTO.CONSULTAR',c.q.sec,{}));assert.deepEqual(s.turmas.find(t=>t.codigo==='PSA9101').pendencias,[]);
 let g=ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{}));assert.ok(g.pendencias.some(p=>p.codigo==='PSA9101'&&p.tipo==='VAGAS_CONFORME_ANTERIOR'));
 // Turma aberta só com vagas registradas.
 motivo(await ficha(c,c.q.grad,'PSA9101',{turma_aberta:true},'GH.TURMA.SALVAR'),'VAGAS_NAO_REGISTRADAS');
 ok(await ficha(c,c.q.grad,'PSA9101',{vagas_conforme_anterior:false,vagas:{psicologia:40,fora:5,intercambistas:0,sessenta:0}},'GH.TURMA.SALVAR'));
 x=await c.turma('PSA9101');assert.equal(x.vagas_registradas_por_pessoa_id,P_GRAD);
 ok(await ficha(c,c.q.grad,'PSA9101',{turma_aberta:true},'GH.TURMA.SALVAR'));
 x=await c.turma('PSA9101');assert.equal(x.turma_aberta,1);assert.ok(x.turma_aberta_em);
 // Ano seguinte, mesmo semestre (07/12/2026): a prévia é o que foi ministrado
 // em 2027/2, com os ministrantes; obrigatória com horário e vagas; optativa
 // em branco (o anterior é sugestão na tela); dados da Estrutura atual.
 await c.db.prepare('UPDATE ec_ofertas SET periodo_ideal=4 WHERE disciplina_id=?1').bind(c.disc.PSA9201).run();
 const novoCiclo=novo(),r=ok(await c.op('GH.CICLO.CRIAR',c.q.grad,{id:novoCiclo,ano:2028,semestre:2}));
 assert.equal(r.horarios_de,c.ciclo);assert.equal(r.ministrantes,1);
 const nt=await sql(c.db,'SELECT codigo,oferta,encontros_json,vagas_psicologia,vagas_fora,periodo_ideal FROM gh_turmas WHERE ciclo_id=?1 ORDER BY codigo',novoCiclo),por=Object.fromEntries(nt.map(x=>[x.codigo,x]));
 assert.deepEqual(nt.map(x=>x.codigo),['PSA9001','PSA9101','PSA9201','PSA9301','PSC9002']); // PSA9102 e a 470 não foram respondidas em 2027/2
 assert.deepEqual(JSON.parse(por.PSA9001.encontros_json),[h(2,'08:00','12:00')]);assert.equal(por.PSA9001.vagas_psicologia,70);
 assert.deepEqual([por.PSA9101.oferta,JSON.parse(por.PSA9101.encontros_json),por.PSA9101.vagas_psicologia,por.PSA9101.vagas_fora],[null,[],null,null]);
 assert.equal(por.PSA9201.periodo_ideal,4,'semestre ideal da Estrutura atual');
 const m=await um(c.db,'SELECT m.pessoa_id,m.declarado_por_pessoa_id FROM gh_ministrantes AS m JOIN gh_turmas AS t ON t.id=m.turma_id WHERE t.ciclo_id=?1',novoCiclo);
 assert.deepEqual({...m},{pessoa_id:P.LEITOR,declarado_por_pessoa_id:P_GRAD});
 g=ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{ciclo_id:novoCiclo}));
 assert.deepEqual(g.turmas.find(t=>t.codigo==='PSA9101').anterior,{periodo:'20272',encontros:[h(3,'08:00','12:00')],vagas:{psicologia:40,fora:5,intercambistas:0,sessenta:0}});
 // Antes de liberar, a Graduação inclui outras disciplinas da Estrutura.
 assert.deepEqual(g.incluiveis.filter(x=>x.marcada).map(x=>x.codigo),['4709001','PSA9102']);
 assert.ok(g.incluiveis.some(x=>x.codigo==='PSA9401'&&!x.marcada));
 const inc=ok(await c.op('GH.TURMA.INCLUIR',c.q.grad,{ciclo_id:novoCiclo,disciplina_id:c.disc.PSA9102}));assert.equal(inc.codigo,'PSA9102');
 motivo(await c.op('GH.TURMA.INCLUIR',c.q.grad,{ciclo_id:novoCiclo,disciplina_id:c.disc.PSA9102}),'DISCIPLINA_JA_NA_GRADE');
 motivo(await c.op('GH.TURMA.INCLUIR',c.q.grad,{ciclo_id:novoCiclo,disciplina_id:'disc_inexistente'}),'DISCIPLINA_FORA_DA_ESTRUTURA');
 assert.equal((await c.op('GH.TURMA.INCLUIR',c.q.sec,{ciclo_id:novoCiclo,disciplina_id:c.disc.PSA9401})).resposta,'NEGADO');
 motivo(await c.op('GH.TURMA.INCLUIR',c.q.grad,{ciclo_id:c.ciclo,disciplina_id:c.disc.PSA9401}),'CICLO_JA_LIBERADO');
 ok(await c.op('GH.TURMA.INCLUIR',c.q.grad,{ciclo_id:novoCiclo,disciplina_id:c.disc.PSA9401}));
});

test('GH: grade antiga cadastrada como histórico vira a prévia do ano seguinte',async t=>{
 const c=await criar(t),hist=novo();
 // 2026/2 já realizada: vem da Estrutura e não é liberada aos departamentos.
 const r=ok(await c.op('GH.CICLO.CRIAR',c.q.grad,{id:hist,ano:2026,semestre:2,historico:true}));
 assert.equal(r.historico,1);assert.equal(r.horarios_de,null);
 // O histórico registra o que aconteceu: a regra da segunda à tarde não barra.
 const ob=await c.turma('PSA9001');
 ok(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:ob.id,versao:ob.versao,encontros:[h(1,'14:00','18:00')],ministrantes:[P.LEITOR]}));
 const op=await c.turma('PSA9101');
 ok(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:op.id,versao:op.versao,oferta:'OFERECIDA',encontros:[h(1,'14:00','16:00'),h(5,'08:00','10:00')],vagas:{psicologia:25,fora:null,intercambistas:null,sessenta:null},ministrantes:[P.LEITOR]}));
 const x2=await c.turma('PSA9102');
 ok(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:x2.id,versao:x2.versao,oferta:'NAO_OFERECIDA'}));
 motivo(await c.op('GH.CICLO.LIBERAR',c.q.grad,{ciclo_id:hist,versao:1,prazo:'2027-03-20'}),'CICLO_HISTORICO');
 assert.equal(ok(await c.op('GH.DOCENTE.CONSULTAR',c.q.doc,{})).ciclo,null,'docente não vê histórico');
 const g=ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{}));
 assert.equal(g.ciclo.historico,true);assert.equal(g.ciclos[0].historico,1);
 // 2027/2 parte do histórico: o que foi ministrado, com ministrantes; a não oferta fica de fora.
 const novoCiclo=novo(),n=ok(await c.op('GH.CICLO.CRIAR',c.q.grad,{id:novoCiclo,ano:2027,semestre:2}));
 assert.equal(n.horarios_de,hist);assert.equal(n.historico,0);assert.equal(n.ministrantes,2);
 const codigos=(await sql(c.db,'SELECT codigo FROM gh_turmas WHERE ciclo_id=?1 ORDER BY codigo',novoCiclo)).map(x=>x.codigo);
 assert.ok(codigos.includes('PSA9101')&&codigos.includes('PSA9001')&&!codigos.includes('PSA9102'));
 assert.deepEqual(JSON.parse((await c.turma('PSA9101')).encontros_json),[],'optativa em branco');
 assert.deepEqual(ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{ciclo_id:novoCiclo})).turmas.find(t=>t.codigo==='PSA9101').anterior.encontros,[h(1,'14:00','16:00'),h(5,'08:00','10:00')]);
 // A preparação aponta o que precisa de ajuste antes de liberar (segunda à tarde sem a CG).
 const p=ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{ciclo_id:novoCiclo}));
 assert.ok(p.preparacao.some(x=>x.codigo==='PSA9001'&&/segunda/.test(x.motivo)));
});

test('GH: corrida entre montar e o batch (obrigatória muda, ficha muda antes do envio)',async t=>{
 const c=await liberado(t);
 ok(await participar(c,c.q.doc,'PSA9101'));
 // O docente monta um horário válido; a Graduação move a obrigatória para cima dele antes do batch.
 const x=await c.turma('PSA9101');
 const r=await c.servico.preparar('GH.FICHA.SALVAR',{identidade:c.q.doc,execucao_id:novo(),dados:{turma_id:x.id,versao:x.versao,oferta:'OFERECIDA',encontros:[h(3,'08:00','12:00')]}});
 assert.ok(r.plano,JSON.stringify(r));
 const ob=await c.turma('PSA9001');ok(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:ob.id,versao:ob.versao,encontros:[h(3,'08:00','12:00')]}));
 const e=await c.servico.executar(r.plano);assert.equal(e.resposta,'CONFLITO',JSON.stringify(e));assert.equal(e.motivo,'GRADE_ALTERADA');
 assert.equal((await c.turma('PSA9101')).encontros_json,'[]');
 // O envio montado não passa se uma turma do departamento muda antes do batch.
 for(const cod of ['PSA9001','PSA9201'])ok(await participar(c,c.q.doc,cod));
 for(const cod of ['PSA9101','PSA9102'])ok(await ficha(c,c.q.sec,cod,{oferta:'NAO_OFERECIDA',justificativa:'Fictício.'},'GH.CONFERENCIA.SALVAR'));
 const s=ok(await c.op('GH.DEPARTAMENTO.CONSULTAR',c.q.sec,{}));
 const env=await c.servico.preparar('GH.ENTREGA.ENVIAR',{identidade:c.q.sec,execucao_id:novo(),dados:{ciclo_id:c.ciclo,assinatura:s.assinatura}});assert.ok(env.plano,JSON.stringify(env));
 ok(await ficha(c,c.q.sec,'PSA9102',{justificativa:'Fictício, revisto.'},'GH.CONFERENCIA.SALVAR'));
 const z=await c.servico.executar(env.plano);assert.equal(z.motivo,'GRADE_ALTERADA',JSON.stringify(z));
 assert.equal((await um(c.db,'SELECT count(*) n FROM gh_entregas')).n,0);
});

test('GH: modalidade marcada em lote na Estrutura vale na grade em preparação, sem desfazer a da Graduação',async t=>{
 const c=await criar(t),ciclo=novo(),run=(q,...v)=>c.db.prepare(q).bind(...v).run();
 const grad=async()=>Object.fromEntries(ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{ciclo_id:ciclo})).turmas.map(x=>[x.codigo,x.modalidade]));
 const pendentes=async()=>ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{ciclo_id:ciclo})).preparacao.filter(x=>/teórica ou prática/.test(x.motivo)).map(x=>x.codigo).sort();
 // Três disciplinas do 2º semestre sem modalidade na Estrutura: o semestre nasce sem ela.
 for(const cod of ['PSA9001','PSA9101','PSA9102'])await run('UPDATE ec_disciplinas SET modalidade=NULL WHERE id=?1',c.disc[cod]);
 ok(await c.op('GH.CICLO.CRIAR',c.q.grad,{id:ciclo,ano:2027,semestre:2}));
 assert.deepEqual(await pendentes(),['PSA9001','PSA9101','PSA9102']);
 // A Graduação marca uma delas como prática direto na grade.
 const pr=await c.turma('PSA9102');ok(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:pr.id,versao:pr.versao,modalidade:'PRATICA'}));
 // Filtro "Modalidade: não informada" e marcação em lote na Estrutura.
 const lista=ok(await c.op('EC.ESTRUTURA.CONSULTAR',c.q.mestre,{modalidade:'NENHUMA'}));
 assert.deepEqual(lista.disciplinas.map(x=>x.codigo).sort(),['PSA9001','PSA9101','PSA9102']);
 assert.equal((await c.op('EC.ESTRUTURA.CONSULTAR',c.q.mestre,{modalidade:'OUTRA'})).motivo,'CAMPO_INVALIDO');
 const itens=lista.filtradas.map(x=>({id:x.id,versao:x.versao}));
 assert.equal(ok(await c.op('EC.DISCIPLINAS.MARCAR',c.q.mestre,{acao:'TEORICA',itens})).alteradas,3);
 assert.deepEqual((await sql(c.db,"SELECT modalidade FROM ec_disciplinas WHERE codigo IN ('PSA9001','PSA9101','PSA9102')")).map(x=>x.modalidade),['TEORICA','TEORICA','TEORICA']);
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM ec_historico WHERE campo='modalidade' AND valor_anterior IS NULL AND valor_novo='TEORICA'")).n,3);
 let m=await grad();assert.deepEqual([m.PSA9001,m.PSA9101,m.PSA9102],['TEORICA','TEORICA','PRATICA']); // o que a Graduação marcou fica
 assert.deepEqual(await pendentes(),[]);
 assert.equal((await c.turma('PSA9001')).modalidade,null); // na grade, só lida da Estrutura até liberar
 // Versão antiga não grava; corrigir depois na Estrutura (teórica → prática) corrige a grade.
 assert.equal((await c.op('EC.DISCIPLINAS.MARCAR',c.q.mestre,{acao:'PRATICA',itens})).motivo,'VERSAO_SUPERADA');
 const f1=ok(await c.op('EC.ESTRUTURA.CONSULTAR',c.q.mestre,{id:c.disc.PSA9001})).ficha;
 ok(await c.op('EC.DISCIPLINAS.MARCAR',c.q.mestre,{acao:'PRATICA',itens:[{id:f1.id,versao:f1.versao}]}));
 m=await grad();assert.equal(m.PSA9001,'PRATICA');
 // Liberar grava a modalidade lida da Estrutura; depois, a Estrutura não muda mais a grade.
 for(const [cod,enc] of [['PSC9002',[h(3,'08:00','10:00')]],['PSA9201',[h(4,'08:00','10:00')]]]){const x=await c.turma(cod);ok(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:x.id,versao:x.versao,encontros:enc}));}
 ok(await c.op('GH.CICLO.LIBERAR',c.q.grad,{ciclo_id:ciclo,versao:1,prazo:'2027-03-20'}));
 assert.deepEqual([(await c.turma('PSA9001')).modalidade,(await c.turma('PSA9101')).modalidade,(await c.turma('PSA9102')).modalidade],['PRATICA','TEORICA','PRATICA']);
 const f2=ok(await c.op('EC.ESTRUTURA.CONSULTAR',c.q.mestre,{id:c.disc.PSA9101})).ficha;
 ok(await c.op('EC.DISCIPLINAS.MARCAR',c.q.mestre,{acao:'PRATICA',itens:[{id:f2.id,versao:f2.versao}]}));
 m=await grad();assert.equal(m.PSA9101,'TEORICA');
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('GH: liberar recusa turma sem modalidade na grade e na Estrutura',async t=>{
 const c=await criar(t),ciclo=novo(),run=(q,...v)=>c.db.prepare(q).bind(...v).run();
 await run('UPDATE ec_disciplinas SET modalidade=NULL WHERE id=?1',c.disc.PSA9101);
 ok(await c.op('GH.CICLO.CRIAR',c.q.grad,{id:ciclo,ano:2027,semestre:2}));
 for(const [cod,enc] of [['PSA9001',[h(2,'08:00','12:00')]],['PSC9002',[h(3,'08:00','10:00')]],['PSA9201',[h(4,'08:00','10:00')]]]){const x=await c.turma(cod);ok(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:x.id,versao:x.versao,encontros:enc}));}
 motivo(await c.op('GH.CICLO.LIBERAR',c.q.grad,{ciclo_id:ciclo,versao:1,prazo:'2027-03-20'}),'PREPARACAO_INCOMPLETA');
});

test('GH-R15: os alunos só veem a grade publicada; a edição não muda o retrato, e só a Graduação publica e retira',async t=>{
 const c=await liberado(t),{ciclo}=c,ver=()=>gradesPublicadas(c.db),grad=async()=>ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{ciclo_id:ciclo}));
 ok(await participar(c,c.q.doc,'PSA9101'));ok(await ficha(c,c.q.doc,'PSA9101',{oferta:'OFERECIDA',encontros:[h(5,'08:00','10:00'),h(1,'08:00','10:00')],vagas:VAGAS}));
 let g=await grad();assert.deepEqual(await ver(),{grades:[]},'liberar aos departamentos não publica');assert.deepEqual([g.publicacao.vigente,g.publicacao.publicaveis],[null,4]);
 for(const q of [c.q.sec,c.q.doc])assert.equal((await c.op('GH.GRADE.PUBLICAR',q,{ciclo_id:ciclo,revisao:g.ciclo.revisao})).resposta,'NEGADO');
 motivo(await c.op('GH.GRADE.PUBLICAR',c.q.grad,{ciclo_id:ciclo,revisao:g.ciclo.revisao-1}),'GRADE_ALTERADA');motivo(await c.op('GH.GRADE.RETIRAR',c.q.grad,{ciclo_id:ciclo}),'GRADE_NAO_PUBLICADA');
 assert.equal(ok(await c.op('GH.GRADE.PUBLICAR',c.q.grad,{ciclo_id:ciclo,revisao:g.ciclo.revisao})).turmas,4);
 const v1=await ver();assert.equal(v1.grades[0].periodo,'2027/2');
 // Prática (PSA9301) e optativas sem resposta (PSA9102, 4709001) ficam de fora.
 assert.deepEqual(v1.grades[0].turmas.map(x=>x.codigo).sort(),['PSA9001','PSA9101','PSA9201','PSC9002']);
 const o=v1.grades[0].turmas.find(x=>x.codigo==='PSA9101');assert.deepEqual(Object.keys(o).sort(),['codigo','creditos','docentes','encontros','grupo','nome','semestre','tipo']);assert.deepEqual([o.docentes.length,o.encontros.length],[1,2]);
 // Mudou depois: os alunos seguem com o retrato, e a Graduação é avisada.
 ok(await ficha(c,c.q.grad,'PSA9101',{oferta:'NAO_OFERECIDA',justificativa:'Motivo interno'},'GH.TURMA.SALVAR'));
 assert.deepEqual(await ver(),v1);g=await grad();assert.equal(g.publicacao.vigente.desatualizada,true);
 ok(await c.op('GH.GRADE.PUBLICAR',c.q.grad,{ciclo_id:ciclo,revisao:g.ciclo.revisao}));const v2=await ver();assert.equal(v2.grades.length,1);assert.equal(v2.grades[0].turmas.length,3);assert.ok(!/Motivo interno|vagas/.test(JSON.stringify(v2)));
 assert.equal((await grad()).publicacao.vigente.desatualizada,false);
 // Rota aberta, nos dois portais, só por GET.
 await c.db.exec(`CREATE TABLE demo_congregacao(id INTEGER PRIMARY KEY,marca TEXT); INSERT INTO demo_congregacao VALUES(1,'${MARCA_REAL}');`);
 const worker=criarDemonstracao({agora:()=>AGORA}),pedir=(portal,p='',o={})=>worker.fetch(new Request('https://portal.exemplo.invalid/api/catalogo/grade'+p,o),{BANCO:c.db,AMBIENTE:MARCA_REAL,PORTAL_REAL:'1',DEMO_PORTAL:portal,GOOGLE_CLIENTES:'ficticio.apps.googleusercontent.com',PILOTO_CONTAS:'ensaio@exemplo.invalid',DOMINIOS_PERMITIDOS:'usp.br',IMPRESSAO_CHAVE:'chave-ficticia-somente-do-ensaio-000001'});
 for(const portal of ['ALUNO','EQUIPE']){const r=await pedir(portal);assert.equal(r.status,200);assert.deepEqual(await r.json(),v2);}
 assert.equal((await pedir('ALUNO','?ciclo=1')).status,400);assert.equal((await pedir('ALUNO','',{method:'POST',body:'{}'})).status,405);assert.equal((await pedir('ALUNO','',{headers:{origin:'https://outro.exemplo.invalid'}})).status,403);
 ok(await c.op('GH.GRADE.RETIRAR',c.q.grad,{ciclo_id:ciclo}));assert.deepEqual(await ver(),{grades:[]});assert.equal((await um(c.db,'SELECT count(*) n FROM gh_publicacoes')).n,2,'o histórico fica');
});

test('GH-R16: durante o semestre a Graduação fecha, reabre e abre turma; os alunos veem ao publicar de novo',async t=>{
 const c=await liberado(t),{ciclo}=c,grad=async()=>ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{ciclo_id:ciclo}));
 const publicar=async()=>ok(await c.op('GH.GRADE.PUBLICAR',c.q.grad,{ciclo_id:ciclo,revisao:(await grad()).ciclo.revisao})),vistas=async()=>(await gradesPublicadas(c.db)).grades[0].turmas.map(x=>x.codigo).sort();
 const mexer=async(op,quem,codigo,dados={})=>{const x=await c.turma(codigo);return c.op(op,quem,{turma_id:x.id,versao:x.versao,...dados});};
 // Sem publicação, a inclusão continua fechada depois de liberar.
 motivo(await c.op('GH.TURMA.INCLUIR',c.q.grad,{ciclo_id:ciclo,disciplina_id:c.disc.PSA9401}),'CICLO_JA_LIBERADO');
 await publicar();assert.deepEqual(await vistas(),['PSA9001','PSA9201','PSC9002']);
 // Só a Graduação, com motivo, e só turma oferecida.
 for(const q of [c.q.sec,c.q.doc])assert.equal((await mexer('GH.TURMA.FECHAR',q,'PSA9001',{motivo:'x'})).resposta,'NEGADO');
 motivo(await mexer('GH.TURMA.FECHAR',c.q.grad,'PSA9001',{motivo:'  '}),'CAMPO_INVALIDO');
 motivo(await mexer('GH.TURMA.FECHAR',c.q.grad,'PSA9101',{motivo:'Sem resposta'}),'TURMA_NAO_OFERECIDA');
 motivo(await mexer('GH.TURMA.REABRIR',c.q.grad,'PSA9001'),'TURMA_NAO_FECHADA');
 // Fecha a obrigatória: guarda a ficha, libera o horário e não muda o publicado.
 const antes=await c.turma('PSA9001');
 ok(await mexer('GH.TURMA.FECHAR',c.q.grad,'PSA9001',{motivo:'Docente afastado (fictício).'}));
 const f=await c.turma('PSA9001');assert.ok(f.fechada_em);assert.equal(f.fechada_por_pessoa_id,P_GRAD);assert.equal(f.encontros_json,antes.encontros_json);
 motivo(await mexer('GH.TURMA.FECHAR',c.q.grad,'PSA9001',{motivo:'De novo'}),'TURMA_FECHADA');motivo(await mexer('GH.TURMA.SALVAR',c.q.grad,'PSA9001',{vagas:VAGAS}),'TURMA_FECHADA');
 motivo(await participar(c,c.q.doc,'PSA9001'),'TURMA_FECHADA');
 let g=await grad();assert.equal((await vistas()).length,3);assert.deepEqual(g.publicacao.vigente.mudancas.map(m=>[m.codigo,m.situacao]),[['PSA9001','SAI']]);
 assert.ok(!g.quadro.some(x=>x.codigo==='PSA9001'));assert.ok(!g.pendencias.concat(g.preparacao).some(x=>x.codigo==='PSA9001'));
 // Abre no horário que ficou livre uma optativa ainda sem resposta.
 ok(await mexer('GH.TURMA.SALVAR',c.q.grad,'PSA9101',{oferta:'OFERECIDA',encontros:[h(2,'08:00','12:00')],vagas:VAGAS,ministrantes:[P.LEITOR]}));
 // E uma disciplina da Estrutura que não estava na grade.
 assert.ok(g.incluiveis.some(x=>x.codigo==='PSA9401'));const inc=ok(await c.op('GH.TURMA.INCLUIR',c.q.grad,{ciclo_id:ciclo,disciplina_id:c.disc.PSA9401}));assert.equal(inc.codigo,'PSA9401');
 ok(await mexer('GH.TURMA.SALVAR',c.q.grad,'PSA9401',{oferta:'OFERECIDA',encontros:[h(5,'08:00','10:00')],vagas:VAGAS}));
 // Altera horário de outra.
 ok(await mexer('GH.TURMA.SALVAR',c.q.grad,'PSC9002',{encontros:[h(3,'10:00','12:00')]}));
 g=await grad();assert.deepEqual(g.publicacao.vigente.mudancas.map(m=>[m.codigo,m.situacao]),[['PSA9001','SAI'],['PSA9101','ENTRA'],['PSA9401','ENTRA'],['PSC9002','MUDA']]);
 await publicar();assert.deepEqual(await vistas(),['PSA9101','PSA9201','PSA9401','PSC9002']);assert.deepEqual((await grad()).publicacao.vigente.mudancas,[]);
 assert.ok(!/afastado|fechada/.test(JSON.stringify(await gradesPublicadas(c.db))),'o motivo não é público');
 // Reabre como estava, mesmo cruzando a optativa: vira aviso.
 ok(await mexer('GH.TURMA.REABRIR',c.q.grad,'PSA9001'));const v=await c.turma('PSA9001');
 assert.deepEqual([v.fechada_em,v.fechada_motivo,v.fechada_por_pessoa_id,v.encontros_json],[null,null,null,antes.encontros_json]);
 assert.ok((await grad()).pendencias.some(p=>p.codigo==='PSA9101'&&p.tipo==='CONFLITO_APOS_MUDANCA'));
 const trilha=await sql(c.db,"SELECT valor_anterior,valor_novo FROM aud_alteracoes WHERE tabela='gh_turmas' AND campo='fechada_em' ORDER BY id");
 assert.deepEqual(trilha.map(x=>[Boolean(x.valor_anterior),Boolean(x.valor_novo)]),[[false,true],[true,false]]);
 // Ano seguinte: a optativa fechada não conta como ministrada; a obrigatória volta.
 for(const cod of ['PSA9101','PSC9002'])ok(await mexer('GH.TURMA.FECHAR',c.q.grad,cod,{motivo:'Fictício'}));
 const n=novo();ok(await c.op('GH.CICLO.CRIAR',c.q.grad,{id:n,ano:2028,semestre:2}));
 const cods=(await sql(c.db,'SELECT codigo FROM gh_turmas WHERE ciclo_id=?1',n)).map(x=>x.codigo);assert.ok(cods.includes('PSC9002')&&!cods.includes('PSA9101'));
});

test('GH-R17: a planilha dos departamentos completa a grade 2027/1 sem trocar o que já foi preenchido',async t=>{
 const c=await criar(t),ciclo=novo(),run=(q,...v)=>c.db.prepare(q).bind(...v).run();
 // Disciplinas da planilha na Estrutura; PSC1120 fica de fora de propósito.
 const nomes=[['PSE1141','OBRIGATORIA',1,4],['PSA1200','OBRIGATORIA',1,3],['PST3273','LIVRE',2,3],['PSE1140','OBRIGATORIA',1,2],['PST1360','ELETIVA',5,3],['PSA2811','ELETIVA',7,3]],id={};
 for(const [codigo,tipo,per,cred] of nomes){const d=id[codigo]='disc_'+novo();
  await run("INSERT INTO ec_disciplinas(id,codigo,nome,universo,situacao,criada_em,atualizada_em,creditos_aula,creditos_trabalho,modalidade,selecionada_para_grade,departamento,departamento_tipo,departamento_id,prefixo,na_estrutura_atual) VALUES(?1,?2,?3,'IP','ATIVA',?4,?4,?5,0,?6,1,'PSA','DEPARTAMENTO',?7,substr(?2,1,3),1)",d,codigo,'Disciplina '+codigo,INICIO,cred,codigo==='PSE1141'?null:'TEORICA',UNIDADE);
  await run('INSERT INTO ec_ofertas(curriculo_codigo,disciplina_id,tipo,periodo_ideal) VALUES(?1,?2,?3,?4)',CUR_PSI,d,tipo,per);}
 await run("UPDATE pes_pessoas SET nome='Patrícia Izar Mauro',nome_normalizado='patricia izar mauro' WHERE id=?1",P.LEITOR);
 ok(await c.op('GH.CICLO.CRIAR',c.q.grad,{id:ciclo,ano:2027,semestre:1}));
 // PSE1140 já tem outro horário: fica. PSE1141 já tem um ministrante: continua.
 const e=await c.turma('PSE1140');ok(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:e.id,versao:e.versao,encontros:[h(5,'14:00','16:00')]}));
 const o=await c.turma('PSE1141');ok(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:o.id,versao:o.versao,modalidade:'TEORICA',ministrantes:[P.OUTRA]}));
 const grad=async()=>ok(await c.op('GH.GRADUACAO.CONSULTAR',c.q.grad,{ciclo_id:ciclo}));
 let g=await grad();assert.deepEqual([g.carga.total,g.carga.aCarregar,g.carga.iguais],[52,5,0]);
 assert.ok(g.carga.fora.some(x=>x.codigo==='PSE1140'&&/outro horário/.test(x.motivo)));assert.ok(g.carga.fora.some(x=>x.codigo==='PSC1120'&&/Estrutura/.test(x.motivo)));
 assert.ok(g.carga.avisos.some(x=>x.codigo==='PSE1141'&&/Ronara/.test(x.motivo)&&!/Patricia/.test(x.motivo)));assert.ok(g.carga.avisos.some(x=>x.codigo==='PST1360'&&/vale a Estrutura: optativa eletiva do 5º/.test(x.motivo)));
 assert.equal((await c.op('GH.GRADE.CARREGAR',c.q.sec,{ciclo_id:ciclo,revisao:g.ciclo.revisao})).resposta,'NEGADO');
 motivo(await c.op('GH.GRADE.CARREGAR',c.q.grad,{ciclo_id:ciclo,revisao:g.ciclo.revisao-1}),'GRADE_ALTERADA');
 assert.equal(ok(await c.op('GH.GRADE.CARREGAR',c.q.grad,{ciclo_id:ciclo,revisao:g.ciclo.revisao})).carregadas,5);
 const x=await c.turma('PSE1141');assert.deepEqual([x.modalidade,x.oferta,JSON.parse(x.encontros_json)],['TEORICA','OFERECIDA',[h(1,'08:00','12:00')]]);
 assert.deepEqual((await sql(c.db,'SELECT pessoa_id FROM gh_ministrantes WHERE turma_id=?1 AND retirado_em IS NULL ORDER BY id',x.id)).map(y=>y.pessoa_id),[P.OUTRA,P.LEITOR]);
 assert.deepEqual(JSON.parse((await c.turma('PSE1140')).encontros_json),[h(5,'14:00','16:00')]);
 // PST3273 (2º semestre ideal) não vem na criação; a planilha a traz da Estrutura.
 assert.equal((await c.turma('PST3273')).ciclo_id,ciclo);
 g=await grad();assert.deepEqual([g.carga.aCarregar,g.carga.iguais],[0,5]);motivo(await c.op('GH.GRADE.CARREGAR',c.q.grad,{ciclo_id:ciclo,revisao:g.ciclo.revisao}),'NADA_A_CARREGAR');
 assert.ok((await sql(c.db,"SELECT 1 FROM aud_alteracoes WHERE tabela='gh_turmas' AND campo='encontros_json'")).length>=6);
 // PSA2811 é de segunda à tarde na planilha: o resto da ficha pode ser corrigido sem mexer no horário.
 const s=await c.turma('PSA2811');ok(await c.op('GH.TURMA.SALVAR',c.q.grad,{turma_id:s.id,versao:s.versao,vagas:VAGAS,encontros:JSON.parse(s.encontros_json)}));
 g=await grad();ok(await c.op('GH.GRADE.PUBLICAR',c.q.grad,{ciclo_id:ciclo,revisao:g.ciclo.revisao}));
 g=await grad();assert.equal(g.carga,null);motivo(await c.op('GH.GRADE.CARREGAR',c.q.grad,{ciclo_id:ciclo,revisao:g.ciclo.revisao}),'GRADE_JA_PUBLICADA');
 assert.equal((await gradesPublicadas(c.db)).grades[0].turmas.length,6);
});
