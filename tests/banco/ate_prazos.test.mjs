// Etapa 2, prazo em dias úteis (PRZ-R01 a R07, R11 a R15): o SQL que conta, a
// pausa, a retomada, a previsão, a cobrança e o recálculo do calendário.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {novoBanco} from './apoio/d1_local.mjs';
import {preparar,primeira} from '../../worker/banco/d1.mjs';
import {somarDiasUteis,diasUteisEntre,ehDiaUtil,PODE_COBRAR,ATRASADO,VENCE} from '../../worker/banco/ate-prazos.mjs';
import * as ciclos from '../../worker/banco/modulos/ate/ciclos.mjs';

const uuid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const dia=(d,h='15:00:00.000')=>`${d}T${h}Z`;
// Um pedido por vez, com o relógio na mão e sem operação nenhuma no meio.
async function banco(t,diasFora=['2027-03-26']){
 const b=await novoBanco();t.after(()=>b.fechar());const db=b.db;let n=0;
 await db.prepare("UPDATE ate_servicos SET ativo=1 WHERE codigo LIKE 'CHA.%'").run();
 await db.prepare("INSERT INTO ins_unidades(id,sigla,nome,ambito,tipo_codigo,criada_em,atualizada_em) VALUES(?1,'GRADIP','Setor fictício','IPUSP','SETOR',?2,?2)").bind(uuid(1),dia('2027-01-01')).run();
 await db.prepare("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em) VALUES(?1,'Pessoa Fictícia','pessoa ficticia','EQUIPE',?2,?2)").bind(uuid(2),dia('2027-01-01')).run();
 await db.prepare("INSERT INTO ace_identidades(id,provedor,sujeito,email_login,pessoa_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em) VALUES(?1,'GOOGLE','s','a@exemplo.invalid',?2,'MANUAL',?3,?3)").bind(uuid(3),uuid(2),dia('2027-01-01')).run();
 const lote=async(quando,instrucoes,extra={})=>{const exec=uuid(1000+ ++n);
  await db.batch([db.prepare("INSERT INTO sis_execucoes_em_curso(execucao_id,operacao_codigo,iniciada_em,admitida) VALUES(?1,'ATE.ROTINA.RESUMIR',?2,1)").bind(exec,quando),
   db.prepare("INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,canal) VALUES(?1,?2,'ATE.ROTINA.RESUMIR','SUCESSO','ROTINA_AGENDADA')").bind(exec,quando),
   ...instrucoes.map(s=>preparar(db,s,{exec,conta:uuid(3),id:uuid(500),...extra})),
   db.prepare('DELETE FROM sis_execucoes_em_curso WHERE execucao_id=?1').bind(exec)]);return exec;};
 const fora=async(d,retirar=false)=>{const exec=uuid(5000+ ++n);await lote(dia('2027-01-04'),[retirar?`UPDATE ins_dias_sem_expediente SET retirado_em='${dia('2027-01-04')}',retirada_execucao_id=$exec WHERE dia='${d}' AND retirado_em IS NULL AND ${"EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec AND admitida = 1)"}`:`INSERT INTO ins_dias_sem_expediente(id,dia,descricao,cadastrado_em,cadastro_execucao_id) VALUES('${exec}','${d}','Feriado fictício','${dia('2027-01-04')}',$exec)`]);};
 for(const d of diasFora)await fora(d);
 const um=async(q,v={})=>(await primeira(db,q,v)).linha;
 const pedido=async(id,quando,dias,servico='CHA.OUTRO')=>{await db.prepare("UPDATE ate_parametros_tipos SET padrao=?1 WHERE codigo='PRAZO_SETOR'").bind(dias).run();await lote(quando,ciclos.abrirCiclo("'CHA'",'$id',`'${servico}'`),{id});};
 const f=(nome,...a)=>ciclos[nome]("'CHA'",'$id',...a);
 const ciclo=id=>um('SELECT * FROM ate_ciclos WHERE origem_id=$id ORDER BY numero DESC LIMIT 1',{id});
 return {db,lote,um,pedido,f,ciclo,fora};
}

test('contar dias úteis: começa no dia seguinte, pula fim de semana e dia sem expediente',async t=>{
 const {um}=await banco(t);
 for(const [d,n,esperado] of [['2027-03-02',10,'2027-03-16'],['2027-03-02',5,'2027-03-09'],['2027-03-08',10,'2027-03-22'],['2027-03-08',15,'2027-03-30'],['2027-03-06',1,'2027-03-08'],['2027-03-25',1,'2027-03-29'],['2027-03-02',0,'2027-03-02']])
  assert.equal((await um(`SELECT ${somarDiasUteis('$d','$n')} AS x`,{d,n})).x,esperado,`${d}+${n}`);
 assert.equal((await um(`SELECT ${somarDiasUteis('$d','$n')} AS x`,{d:'2027-03-02',n:null})).x,null);
 for(const [a,b,n] of [['2027-03-03','2027-03-16',9],['2027-03-18','2027-03-26',5],['2027-03-05','2027-03-07',0],['2027-03-16','2027-03-16',0],['2027-03-17','2027-03-16',0]])assert.equal((await um(`SELECT ${diasUteisEntre('$a','$b')} AS x`,{a,b})).x,n,`${a}..${b}`);
 for(const [d,x] of [['2027-03-26',0],['2027-03-27',0],['2027-03-28',0],['2027-03-29',1]])assert.equal((await um(`SELECT ${ehDiaUtil('$d')} AS x`,{d})).x,x,d);
 // Cinco anos à frente cabe no limite do banco e continua certo.
 assert.equal((await um(`SELECT ${somarDiasUteis('$d','$n')} AS x`,{d:'2027-03-02',n:365})).x,'2028-07-26');
});

test('os seis casos datados da arquitetura: prazo, pausa com saldo e volta',async t=>{
 const {lote,pedido,f,ciclo,um}=await banco(t);
 const caso=async(n,abertura,dias,prazo,pausa=null,saldo=null,volta=null,novo=null)=>{const id=uuid(600+n);
  await pedido(id,dia(abertura),dias);let k=await ciclo(id);assert.deepEqual([k.prazo_dias,k.prazo_original,k.prazo_em],[dias,prazo,prazo],`caso ${n}`);
  if(!pausa)return;
  await lote(dia(pausa),f('pausar'),{id});assert.equal((await um('SELECT saldo_dias AS s FROM ate_pausas WHERE origem_id=$id',{id})).s,saldo,`saldo ${n}`);
  await lote(dia(volta),f('retomar'),{id});k=await ciclo(id);assert.deepEqual([k.prazo_original,k.prazo_em],[prazo,novo],`volta ${n}`);
  assert.equal((await um("SELECT count(*) AS n FROM ate_prazos_historico WHERE origem_id=$id AND motivo='RETOMADA'",{id})).n,1);};
 await caso(1,'2027-03-02',10,'2027-03-16','2027-03-03',9,'2027-03-08','2027-03-19');
 await caso(2,'2027-03-02',5,'2027-03-09');
 await caso(3,'2027-03-08',10,'2027-03-22');
 await caso(4,'2027-03-08',15,'2027-03-30');
 await caso(5,'2027-03-15',8,'2027-03-25','2027-03-18',5,'2027-03-24','2027-04-01');
});

test('o dia é o de Brasília: às 22h30 ainda é hoje, embora em UTC já seja amanhã',async t=>{
 const {pedido,ciclo}=await banco(t);
 await pedido(uuid(701),'2027-03-03T01:30:00.000Z',5);assert.equal((await ciclo(uuid(701))).prazo_em,'2027-03-09');
 await pedido(uuid(702),'2027-03-03T03:30:00.000Z',5);assert.equal((await ciclo(uuid(702))).prazo_em,'2027-03-10');
});

test('pausa: vencido não ganha prazo novo, saldo zero vence no dia da volta e a previsão anda junto',async t=>{
 const {lote,pedido,f,ciclo,um}=await banco(t);
 const A=uuid(711),B=uuid(712),C=uuid(713),D=uuid(714);
 // A: já vencido quando perguntaram; volta com a mesma data.
 await pedido(A,dia('2027-03-02'),5);await lote(dia('2027-03-10'),f('pausar'),{id:A});await lote(dia('2027-03-17'),f('retomar'),{id:A});
 assert.equal((await ciclo(A)).prazo_em,'2027-03-09');assert.equal((await um('SELECT count(*) AS n FROM ate_prazos_historico WHERE origem_id=$id',{id:A})).n,0);
 // B: perguntaram no dia do prazo; voltou numa quarta: vence nela. C: voltou no sábado: vence na segunda.
 await pedido(B,dia('2027-03-02'),5);await lote(dia('2027-03-09'),f('pausar'),{id:B});await lote(dia('2027-03-17'),f('retomar'),{id:B});assert.equal((await ciclo(B)).prazo_em,'2027-03-17');
 await pedido(C,dia('2027-03-02'),5);await lote(dia('2027-03-09'),f('pausar'),{id:C});await lote(dia('2027-03-20'),f('retomar'),{id:C});assert.equal((await ciclo(C)).prazo_em,'2027-03-22');
 // D: previsão informada pela equipe para depois do prazo. As duas datas andam.
 await pedido(D,dia('2027-03-02'),5);await lote(dia('2027-03-04'),f('informarPrevisao',"'2027-03-12'","'Falta a resposta de outra área.'"),{id:D});
 const vence=()=>um(`SELECT ${VENCE('k')} AS v FROM ate_ciclos k WHERE k.origem_id=$id`,{id:D}).then(l=>l.v);assert.equal(await vence(),'2027-03-12');
 await lote(dia('2027-03-05'),f('pausar'),{id:D});assert.deepEqual(await um('SELECT saldo_dias AS a,saldo_previsao AS b FROM ate_pausas WHERE origem_id=$id',{id:D}),{a:2,b:5});
 await lote(dia('2027-03-10'),f('retomar'),{id:D});assert.deepEqual([(await ciclo(D)).prazo_em,(await ciclo(D)).prazo_original,await vence()],['2027-03-12','2027-03-09','2027-03-17']);
 // Previsão dada durante a pausa: é a data nova, e a volta não mexe nela.
 await lote(dia('2027-03-11'),f('pausar'),{id:D});await lote(dia('2027-03-11','16:00:00.000'),f('informarPrevisao',"'2027-03-31'","'Prazo da outra área.'"),{id:D});await lote(dia('2027-03-15'),f('retomar'),{id:D});
 assert.equal(await vence(),'2027-03-31');assert.deepEqual((await um('SELECT group_concat(motivo) AS m FROM (SELECT motivo FROM ate_previsoes WHERE origem_id=$id ORDER BY numero)',{id:D})).m,'INFORMADA,RETOMADA,INFORMADA');
});

test('cobrar: só depois do vencimento, com intervalo, pela previsão e não durante a pausa',async t=>{
 const {lote,pedido,f,um}=await banco(t);const id=uuid(721);await pedido(id,dia('2027-03-02'),5);
 const em=d=>um(`SELECT ${PODE_COBRAR('k','$t')} AS cobrar,${ATRASADO('k','$t')} AS atrasado FROM ate_ciclos k WHERE k.origem_id=$id`,{id,t:dia(d)}).then(l=>[l.cobrar,l.atrasado]);
 assert.deepEqual(await em('2027-03-09'),[0,0]);assert.deepEqual(await em('2027-03-10'),[1,1]);
 await lote(dia('2027-03-10'),f('cobrar',"'CHA.OUTRO'"),{id});
 assert.equal((await um('SELECT proxima_em AS p FROM ate_cobrancas WHERE origem_id=$id',{id})).p,'2027-03-17');
 assert.deepEqual(await em('2027-03-16'),[0,1]);assert.deepEqual(await em('2027-03-17'),[1,1]);
 // A nova previsão cala a cobrança, mas a equipe continua vendo o atraso.
 await lote(dia('2027-03-17'),f('informarPrevisao',"'2027-03-24'","'Aguardando documento.'"),{id});
 assert.deepEqual(await em('2027-03-24'),[0,1]);assert.deepEqual(await em('2027-03-25'),[1,1]);
 await lote(dia('2027-03-25'),f('pausar'),{id});assert.deepEqual(await em('2027-03-31'),[0,0]);
});

test('conclusão, reabertura e um ciclo aberto por vez; o encerrado não muda',async t=>{
 const {db,lote,pedido,f,ciclo,um}=await banco(t);const id=uuid(731);await pedido(id,dia('2027-03-02'),5);
 await lote(dia('2027-03-03'),f('primeiraResposta'),{id});await lote(dia('2027-03-04'),f('primeiraResposta'),{id});assert.equal((await ciclo(id)).primeira_resposta_em,dia('2027-03-03'));
 await lote(dia('2027-03-04'),f('pausar'),{id});await lote(dia('2027-03-05'),f('encerrarCiclo',"'CHA.OUTRO'","'ATENDIDO'"),{id});
 let k=await ciclo(id);assert.deepEqual([k.desfecho_codigo,k.reabrir_ate,k.prazo_em],['ATENDIDO','2027-03-15','2027-03-09']);
 assert.equal((await um('SELECT fim_em AS f FROM ate_pausas WHERE origem_id=$id',{id})).f,dia('2027-03-05'));
 await assert.rejects(db.prepare('UPDATE ate_ciclos SET prazo_em=NULL WHERE origem_id=?1').bind(id).run(),/ciclo encerrado não muda/);
 await pedido(id,dia('2027-03-08'),10);k=await ciclo(id);assert.deepEqual([k.numero,k.prazo_em],[2,'2027-03-22']);
 await assert.rejects(lote(dia('2027-03-09'),ciclos.abrirCiclo("'CHA'",'$id',"'CHA.OUTRO'"),{id}),/UNIQUE/);
});

test('calendário: um dia sem expediente recalcula só quem está aberto, andando e com o dia dentro da conta',async t=>{
 const {db,lote,pedido,f,ciclo,um,fora}=await banco(t,[]);
 const A=uuid(741),B=uuid(742),C=uuid(743),D=uuid(744),E=uuid(745);
 await pedido(A,dia('2027-03-08'),15);          // 29/03 sem o feriado
 await pedido(B,dia('2027-03-08'),5);           // vence antes do dia
 await pedido(C,dia('2027-03-08'),15);await lote(dia('2027-03-10'),f('pausar'),{id:C}); // parado
 await pedido(D,dia('2027-03-08'),15);await lote(dia('2027-03-10'),f('encerrarCiclo',"'CHA.OUTRO'","'ATENDIDO'"),{id:D});
 await pedido(E,dia('2027-03-08'),15);await lote(dia('2027-03-10'),f('pausar'),{id:E});await lote(dia('2027-03-15'),f('retomar'),{id:E}); // saldo 13: 01/04
 const datas=async()=>Promise.all([A,B,C,D,E].map(async x=>(await ciclo(x)).prazo_em));
 assert.deepEqual(await datas(),['2027-03-29','2027-03-15','2027-03-29','2027-03-29','2027-04-01']);
 await fora('2027-03-26');await lote(dia('2027-03-16'),ciclos.recalcularPrazos('(SELECT $dia AS dia)'),{dia:'2027-03-26'});
 assert.deepEqual(await datas(),['2027-03-30','2027-03-15','2027-03-29','2027-03-29','2027-04-02']);
 assert.equal((await um("SELECT count(*) AS n FROM ate_prazos_historico WHERE motivo='DIA_SEM_EXPEDIENTE'")).n,2);
 // Repetir não muda nada; retirar o dia volta às datas de antes, com registro.
 await lote(dia('2027-03-16'),ciclos.recalcularPrazos('(SELECT $dia AS dia)'),{dia:'2027-03-26'});assert.equal((await um("SELECT count(*) AS n FROM ate_prazos_historico WHERE motivo='DIA_SEM_EXPEDIENTE'")).n,2);
 await fora('2027-03-26',true);await lote(dia('2027-03-17'),ciclos.recalcularPrazos('(SELECT $dia AS dia)'),{dia:'2027-03-26'});
 assert.deepEqual(await datas(),['2027-03-29','2027-03-15','2027-03-29','2027-03-29','2027-04-01']);
 assert.equal((await db.prepare('SELECT count(*) AS n FROM ate_ciclos WHERE prazo_original<>prazo_em').first()).n,1);
});
