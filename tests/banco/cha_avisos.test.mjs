// Os avisos que esperam, o resumo da chefia, o lembrete de outra área e o
// reenvio (Chamados, etapa 2; seção 7). AT-21 a AT-24, N-07, PRZ-R09.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cenarioCha,ok,recusa,um,sql,PESSOA,SETOR} from './apoio/cha.mjs';
import {EDITA_TUDO} from './apoio/ate_filas.mjs';
import {rotinaFrequente,rotinaDiaria} from '../../worker/banco/rotinas.mjs';

const CHA={servico:'CHA.OUTRO',origem:'CHA'};
async function preparar(t,extra){
 const c=await cenarioCha(t,extra);for(const k of ['SERVIDORA','SERVIDOR','SUBST'])ok(await c.regras({pessoa:PESSOA[k]},{...EDITA_TUDO,'gerenciador-chamados':2}),k);
 c.frequente=async()=>{const r=await rotinaFrequente(c.equipe,c.db);for(const x of r)assert.ok(!x.motivo,JSON.stringify(x));return r;};c.diaria=()=>rotinaDiaria(c.equipe,c.db);
 c.para=(pessoa,finalidade)=>sql(c.db,"SELECT m.assunto,m.corpo_texto AS texto,m.estado,t.chave_deduplicacao AS chave,d.endereco FROM int_mensagens AS m JOIN int_mensagem_destinatarios AS d ON d.mensagem_id=m.id JOIN int_tarefas AS t ON t.id=m.tarefa_id WHERE d.pessoa_id=?1 AND m.finalidade=?2 ORDER BY m.criada_em,m.rowid",PESSOA[pessoa]??pessoa,finalidade);
 return c;
}
test('Colega: o aviso sai dez minutos depois da transferência, uma vez, e não sai se a pessoa já abriu ou o pedido voltou',async t=>{
 const c=await preparar(t),ids=[];for(let i=0;i<5;i++)ids.push(await c.novoChamado());const [a,b,d,e,f]=ids;
 for(const id of ids)ok(await c.atribuir(id,'SERVIDORA','TITULAR',CHA));
 await c.andar(0,30);await c.frequente();
 assert.equal((await c.para('SERVIDORA','ATE.COLEGA')).length,0,'distribuir pela chefia não é passar de um colega para outro');
 for(const id of [a,b,d,e])ok(await c.transferir(id,'SERVIDOR','SERVIDORA',CHA));
 await c.andar(0,9);await c.frequente();assert.equal((await c.para('SERVIDOR','ATE.COLEGA')).length,0,'ainda não');
 ok(await c.ver(d,'SERVIDOR'));ok(await c.transferir(e,'SERVIDORA','SERVIDOR',CHA));
 await c.andar(0,2);await c.frequente();
 let r=await c.para('SERVIDOR','ATE.COLEGA');assert.equal(r.length,1);assert.equal(r[0].assunto,'2 pedidos passaram para você');assert.ok(r[0].texto.includes('/servidor/central-notificacoes?ver=minha'));
 await c.andar(0,30);await c.frequente();assert.equal((await c.para('SERVIDOR','ATE.COLEGA')).length,1,'uma vez só');
 assert.equal((await c.para('SERVIDORA','ATE.COLEGA')).length,1,'o que voltou para ela');
 // Sozinho, o texto é o de um pedido; quem transfere para si mesmo não recebe.
 ok(await c.transferir(f,'SERVIDOR','SERVIDORA',CHA));await c.andar(0,11);await c.frequente();r=await c.para('SERVIDOR','ATE.COLEGA');assert.equal(r.length,2);assert.equal(r[1].assunto,'Um pedido passou para você');
 // Um pedido de outra mão antes do envio cancela a mensagem ligada a ele.
 ok(await c.transferir(f,'SERVIDORA','TITULAR',CHA));assert.equal((await c.para('SERVIDOR','ATE.COLEGA'))[1].estado,'CANCELADA');
});

test('Quem pediu: "já está com a equipe" só para quem nasceu sem responsável e ainda não teve resposta',async t=>{
 const c=await preparar(t),a=await c.novoChamado(),b=await c.novoChamado();
 ok(await c.atribuir(a,'SERVIDORA','TITULAR',CHA));ok(await c.atribuir(b,'SERVIDORA','TITULAR',CHA));ok(await c.responder(b,'NADA','SERVIDORA'));
 await c.andar(0,11);await c.frequente();await c.andar(0,11);await c.frequente();
 assert.deepEqual((await c.avisos(a)).map(x=>x.finalidade),['RECIBO','COM_A_EQUIPE']);assert.deepEqual((await c.avisos(b)).map(x=>x.finalidade),['RECIBO','RESPOSTA']);
 // Transferir não repete, e no modo de partida não há e-mail de passagem.
 ok(await c.transferir(a,'SERVIDOR','SERVIDORA',CHA));await c.andar(0,11);await c.frequente();assert.equal((await c.avisos(a)).length,2);
 assert.ok((await c.meu(a)).linha_do_tempo.some(x=>x.texto==='Seu pedido passou para outra pessoa da equipe'));
});

test('A chefia escolhe o que quem pediu sabe da transferência, e a escolha vale daí em diante',async t=>{
 const c=await preparar(t),id=await c.novoChamado();ok(await c.atribuir(id,'SERVIDORA','TITULAR',CHA));
 const g=(versao,transferencia,resumo_diario=false,q='TITULAR')=>c.op('ATE.AVISO.GRAVAR',q,{unidade_id:SETOR.GRAD,versao,transferencia,resumo_diario});
 assert.notEqual((await g(0,'NAO_INFORMA',false,'SERVIDORA')).resposta,'SUCESSO');
 ok(await g(0,'VE_E_EMAIL'),'e-mail');assert.deepEqual(recusa(await g(0,'NAO_INFORMA')),['CONFLITO','VERSAO_SUPERADA']);assert.deepEqual(recusa(await g(1,'VE_E_EMAIL')),['CONFLITO','SEM_MUDANCA']);
 ok(await c.transferir(id,'SERVIDOR','SERVIDORA',CHA));await c.andar(0,11);await c.frequente();await c.andar(0,11);await c.frequente();
 assert.equal((await c.avisos(id)).filter(x=>x.finalidade==='TRANSFERIDO').length,1);
 ok(await g(1,'NAO_INFORMA'));await c.andar(0,1);ok(await c.transferir(id,'SERVIDORA','SERVIDOR',CHA));await c.andar(0,11);await c.frequente();
 const m=await c.meu(id);assert.equal(m.linha_do_tempo.filter(x=>x.texto.includes('outra pessoa')).length,1,'a que já apareceu continua, a nova não');
 for(const nome of ['Servidora','Servidor'])assert.ok(!JSON.stringify(m).includes(nome),'nome de quem atende');
});

test('Substituição e cobertura que começam avisam uma vez',async t=>{
 const c=await preparar(t),titular=(await um(c.db,"SELECT id FROM ate_chefias WHERE pessoa_id=?1 AND papel='TITULAR'",PESSOA.TITULAR)).id,agora=new Date(c.agora()).getTime(),em=(d,m=0)=>new Date(agora+d*864e5+m*6e4).toISOString();
 ok((await c.substituir(titular,'SUBST',em(1),em(5))).r,'substituir');
 await c.frequente();assert.equal((await c.para('SUBST','ATE.SUBSTITUICAO')).length,0);
 await c.andar(1,3);await c.frequente();await c.andar(0,5);await c.frequente();
 const r=await c.para('SUBST','ATE.SUBSTITUICAO');assert.equal(r.length,1);assert.equal(r[0].assunto,'Você substitui a chefia a partir de hoje');assert.match(r[0].texto,/De 02\/03\/2027 a 06\/03\/2027/);
});

test('N-07: o resumo diário só sai ligado, em dia útil, e só se há pedido parado',async t=>{
 const c=await preparar(t);await c.novoChamado();await c.novoChamado();
 await c.ir('2027-03-04T09:15:00.000Z');await c.diaria();assert.equal((await c.para('TITULAR','ATE.RESUMO')).length,0,'desligado');
 ok(await c.op('ATE.AVISO.GRAVAR','TITULAR',{unidade_id:SETOR.GRAD,versao:0,transferencia:'VE_NO_PEDIDO',resumo_diario:true}));
 await c.ir('2027-03-06T09:15:00.000Z');await c.diaria();assert.equal((await c.para('TITULAR','ATE.RESUMO')).length,0,'sábado');
 await c.ir('2027-03-08T09:15:00.000Z');await c.diaria();await c.diaria();
 const r=await c.para('TITULAR','ATE.RESUMO');assert.equal(r.length,1);assert.match(r[0].texto,/2 pedidos do seu setor estão sem responsável/);assert.ok(r[0].texto.includes('ver=painel'));
 assert.equal((await um(c.db,'SELECT quantidade AS q FROM ate_resumos')).q,2);
});

test('PRZ-R09: o pedido em outra área volta no dia do lembrete',async t=>{
 const c=await preparar(t),id=await c.novoChamado();ok(await c.op('CHA.CHAMADO.AGUARDAR_AREA','TITULAR',{id,versao:1,area:'Área fictícia',lembrete:'2027-03-05'}));
 await c.frequente();assert.equal((await c.cha(id)).situacao,'AGUARDANDO_AREA');
 await c.ir('2027-03-05T03:05:00.000Z');await c.frequente();await c.frequente();
 const x=await c.cha(id);assert.equal(x.situacao,'ABERTO');assert.equal(x.lembrete_em,null);assert.deepEqual((await c.eventos(id)).map(e=>e.tipo),['ABERTO','AGUARDA_AREA','LEMBRETE']);
 // Vencido durante a espera, volta também; posto em espera já vencido, só no lembrete.
 ok(await c.op('CHA.CHAMADO.AGUARDAR_AREA','TITULAR',{id,versao:x.versao,area:null,lembrete:'2027-05-10'}));
 await c.ir('2027-03-16T12:00:00.000Z');await c.frequente();assert.equal((await c.cha(id)).situacao,'ABERTO');
 ok(await c.op('CHA.CHAMADO.AGUARDAR_AREA','TITULAR',{id,versao:(await c.cha(id)).versao,area:null,lembrete:'2027-05-10'}));await c.andar(1);await c.frequente();assert.equal((await c.cha(id)).situacao,'AGUARDANDO_AREA');
});

test('10.8: o e-mail que falhou aparece no pedido, e quem atende manda de novo',async t=>{
 const c=await preparar(t),id=await c.novoChamado(),m=(await c.avisos(id))[0].id;
 const de=(q='TITULAR',extra={})=>c.op('ATE.NOTIFICACAO.REENVIAR',q,{origem:'CHA',id,servico:'CHA.OUTRO',mensagem_id:m,...extra});
 assert.deepEqual(recusa(await de()),['CONFLITO','AVISO_NAO_FALHOU']);
 await c.db.batch([c.db.prepare("UPDATE int_tarefas SET estado='FALHA_DEFINITIVA',concluida_em=?2,erro_codigo='ENVIO_INCERTO' WHERE id=(SELECT tarefa_id FROM int_mensagens WHERE id=?1)").bind(m,c.agora()),c.db.prepare("UPDATE int_mensagens SET estado='ENVIO_INCERTO' WHERE id=?1").bind(m)]);
 assert.equal(ok(await c.ver(id)).emails[0].pode_reenviar,1);
 assert.equal((await de('SERVIDOR')).resposta,'NEGADO');assert.deepEqual(recusa(await de()),['CONFLITO','REENVIO_NAO_CONFIRMADO']);
 const outro=await c.novoChamado();assert.deepEqual(recusa(await c.op('ATE.NOTIFICACAO.REENVIAR','TITULAR',{origem:'CHA',id:outro,servico:'CHA.OUTRO',mensagem_id:m})),['CONFLITO','MENSAGEM_INEXISTENTE']);
 ok(await de('TITULAR',{confirmar:true}));assert.equal((await c.avisos(id))[0].estado,'PRONTA');
});
