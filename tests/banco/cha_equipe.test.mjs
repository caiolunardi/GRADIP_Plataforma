// O lado da equipe (Chamados, etapa 2): quem alcança, registrar em nome de
// alguém, mudar o assunto, assunto restrito e notas. G-05 a G-11, C-10 a C-13,
// S-03, S-04, S-13 a S-15, S-17 a S-19.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cenarioCha,ok,recusa,um,sql,PESSOA,SETOR} from './apoio/cha.mjs';
import {EDITA_TUDO,P} from './apoio/ate_filas.mjs';

const comServidores=async c=>{for(const k of ['SERVIDORA','SERVIDOR'])ok(await c.regras({pessoa:PESSOA[k]},{...EDITA_TUDO,'gerenciador-chamados':2}),k);};
const assunto=(c,extra={},quem='TITULAR')=>c.op('CHA.ASSUNTO.GRAVAR',quem,{unidade_id:SETOR.GRAD,codigo:null,versao:0,nome:'Assunto fictício',orientacao:null,publico:'CADASTRO',restrito:false,ativo:true,formularios:[],pessoas:[],...extra});

test('S-03/G-05: só o responsável, a chefia e o mestre alcançam; o resto não sabe que existe',async t=>{
 const c=await cenarioCha(t);await comServidores(c);
 const id=await c.novoChamado();
 for(const q of ['SERVIDORA','SERVIDOR','CONTADORA','DOCENTE'])assert.equal((await c.ver(id,q)).resposta,'NEGADO',q);
 ok(await c.ver(id,'MESTRE'));
 ok(await c.atribuir(id,'SERVIDORA','TITULAR',{servico:'CHA.OUTRO',origem:'CHA'}),'distribuir');
 const v=ok(await c.ver(id,'SERVIDORA'));assert.equal(v.atendimento.responsavel.eu,1);assert.equal(v.editar,1);
 assert.equal((await c.ver(id,'SERVIDOR')).resposta,'NEGADO');
 assert.equal((await c.meu(id)).situacao_publica,'Com a equipe');
 for(const [codigo,dados] of [['CHA.CHAMADO.RESPONDER',{...(await c.visto(id)),texto:'x',depois:'NADA'}],['CHA.CHAMADO.ANOTAR',{texto:'x'}],['CHA.CHAMADO.AGUARDAR_AREA',{versao:1,area:null,lembrete:null}],['CHA.CHAMADO.ENCERRAR',{...(await c.visto(id)),desfecho:'ATENDIDO'}],['CHA.CHAMADO.PREVISAO',{versao:1,data:'2027-05-03',frase:'abc'}],['CHA.CHAMADO.MUDAR_ASSUNTO',{versao:1,assunto:'CHA.MATRICULA'}]])
  assert.equal((await c.op(codigo,'SERVIDOR',{id,...dados})).resposta,'NEGADO',codigo);
 // O portal do aluno não chama operação da equipe, nem o contrário.
 assert.equal((await c.aluno('CHA.CHAMADO.CONSULTAR',{id})).resposta,'NEGADO');
 assert.equal((await c.op('CHA.PEDIDO.CONSULTAR','SERVIDORA',{id})).resposta,'NEGADO');
 // Transferido, o pedido sai da vista de quem o tinha.
 ok(await c.transferir(id,'SERVIDOR','SERVIDORA',{servico:'CHA.OUTRO',origem:'CHA'}),'transferir');
 assert.equal((await c.ver(id,'SERVIDORA')).resposta,'NEGADO');ok(await c.ver(id,'SERVIDOR'));
 // SRV-10.2: só quem estava com ele lê o nome de quem o recebeu.
 const {nome}=await um(c.db,'SELECT nome FROM pes_pessoas WHERE id=?1',PESSOA.SERVIDOR);
 assert.deepEqual(ok(await c.op('CHA.CHAMADO.DESTINO','SERVIDORA',{id})),{passou:{outro_setor:0,nome}});
 for(const [quem,alvo] of [['SERVIDOR',id],['TITULAR',id],['SERVIDORA',c.novo()]])assert.deepEqual(ok(await c.op('CHA.CHAMADO.DESTINO',quem,{id:alvo})),{passou:null},quem);
});

test('U-04: registrar em nome de alguém guarda quem digitou e nunca dá o pedido a quem digitou',async t=>{
 const c=await cenarioCha(t);await comServidores(c);
 ok(await c.destino('CHA.OUTRO','EQUIPE_DO_SETOR'),'aberto à equipe');
 const tela=ok(await c.op('CHA.REGISTRO.CONSULTAR','SERVIDORA',{}));assert.ok(tela.assuntos.some(a=>a.codigo==='CHA.MATRICULA'));assert.ok(tela.canais.length);
 const achou=ok(await c.op('CHA.REGISTRO.CONSULTAR','SERVIDORA',{termo:'pessoa fic'})).pessoas;assert.ok(achou.length>=1&&achou.length<=10);assert.deepEqual(Object.keys(achou[0]).sort(),['avisa','id','nome','numero_usp']);
 const reg=(solicitante,extra={},quem='SERVIDORA')=>{const id=c.novo();return c.op('CHA.CHAMADO.REGISTRAR',quem,{id,solicitante,assunto:'CHA.OUTRO',resumo:'Dúvida no balcão',mensagem:'Contou no balcão.',canal:null,...extra}).then(r=>({id,r}));};
 const a=await reg({pessoa_id:P.ALUNO},{canal:tela.canais[0].codigo});ok(a.r,'com cadastro');
 const x=await c.cha(a.id);assert.equal(x.registrado_por_pessoa_id,PESSOA.SERVIDORA);assert.equal(x.solicitante_pessoa_id,P.ALUNO);
 assert.equal((await c.item(a.id,'CHA.OUTRO','CHA')).pessoa,PESSOA.SERVIDORA);
 // Quem pediu acompanha no portal; quem digitou, não.
 const m=await c.meu(a.id);assert.equal(m.registrado,1);assert.equal(m.mensagens[0].autor,'Serviço de Graduação');
 assert.equal((await c.op('CHA.PEDIDO.CONSULTAR','SERVIDORA',{id:a.id})).resposta,'NEGADO');
 // Sem cadastro: não há e-mail automático.
 const b=await reg({nome:'Visitante Fictício',email:'visitante@exemplo.invalid'});ok(b.r,'sem cadastro');
 assert.equal((await c.avisos(b.id)).length,0);const v=ok(await c.ver(b.id,'SERVIDORA'));assert.equal(v.solicitante.avisa,0);assert.equal(v.solicitante.nome,'Visitante Fictício');
 assert.deepEqual(recusa((await reg({pessoa_id:PESSOA.SERVIDORA})).r),['CONFLITO','PEDIDO_PROPRIO']);
 assert.equal((await reg({pessoa_id:P.ALUNO,nome:'Outro'})).r.resposta,'RECUSADO');
});

test('C-10/DIS-R08: mudar o assunto não muda a data; fica com quem está ou vai para quem cuida do novo',async t=>{
 const c=await cenarioCha(t);await comServidores(c);
 ok(await c.destino('CHA.MATRICULA','PESSOA','SERVIDOR'));
 const id=await c.novoChamado(),k=await c.ciclo(id);
 ok(await c.atribuir(id,'SERVIDORA','TITULAR',{servico:'CHA.OUTRO',origem:'CHA'}));
 ok(await c.op('CHA.CHAMADO.MUDAR_ASSUNTO','SERVIDORA',{id,versao:(await c.cha(id)).versao,assunto:'CHA.MATRICULA'}),'mudar');
 assert.equal((await c.cha(id)).assunto_codigo,'CHA.MATRICULA');assert.equal((await c.item(id,'CHA.MATRICULA','CHA')).pessoa,PESSOA.SERVIDORA,'fica com quem está');const k2=await c.ciclo(id);assert.equal(k2.prazo_em,k.prazo_em);assert.equal(k2.servico_codigo,'CHA.OUTRO','o ciclo guarda quem deu o prazo');
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM ate_vw_fila WHERE origem='CHA' AND origem_id=?1",id)).n,1);
 assert.deepEqual((await sql(c.db,'SELECT assunto_anterior AS a,assunto_novo AS b FROM cha_classificacoes WHERE chamado_id=?1',id)),[{a:'CHA.OUTRO',b:'CHA.MATRICULA'}]);
 const solto=await c.novoChamado();ok(await c.op('CHA.CHAMADO.MUDAR_ASSUNTO','TITULAR',{id:solto,versao:1,assunto:'CHA.MATRICULA'}));assert.equal((await c.item(solto,'CHA.MATRICULA','CHA')).pessoa,PESSOA.SERVIDOR,'sem responsável, vai para quem cuida');
 const escolhido=await c.novoChamado();ok(await c.op('CHA.CHAMADO.MUDAR_ASSUNTO','TITULAR',{id:escolhido,versao:1,assunto:'CHA.MATRICULA',pessoa_id:PESSOA.SERVIDORA}));assert.equal((await c.item(escolhido,'CHA.MATRICULA','CHA')).pessoa,PESSOA.SERVIDORA,'a pessoa escolhida');
 assert.deepEqual(recusa(await c.op('CHA.CHAMADO.MUDAR_ASSUNTO','TITULAR',{id,versao:(await c.cha(id)).versao,assunto:'CHA.MATRICULA'})),['CONFLITO','ASSUNTO_IGUAL']);
});

test('S-13/S-15: assunto restrito só para as pessoas da lista, a chefia e o mestre',async t=>{
 const c=await cenarioCha(t);await comServidores(c);
 assert.deepEqual(recusa(await assunto(c,{restrito:true})),['CONFLITO','FALTA_QUEM_RECEBE']);
 const r=ok(await assunto(c,{nome:'Situação delicada',restrito:true,pessoas:[PESSOA.SERVIDORA]}),'criar');assert.equal(r.codigo,'CHA.SITUACAO_DELICADA');
 const id=await c.novoChamado({assunto:r.codigo});
 assert.notEqual((await c.atribuir(id,'SERVIDOR','TITULAR',{servico:r.codigo,origem:'CHA'})).resposta,'SUCESSO');
 ok(await c.atribuir(id,'SERVIDORA','TITULAR',{servico:r.codigo,origem:'CHA'}),'quem está na lista');
 ok(await c.ver(id,'SERVIDORA'));assert.equal((await c.ver(id,'SERVIDOR')).resposta,'NEGADO');
 // Fora da lista, perde o acesso na hora.
 ok(await assunto(c,{codigo:r.codigo,versao:1,nome:'Situação delicada',restrito:true,pessoas:[PESSOA.SERVIDOR]}),'trocar a lista');
 assert.equal((await c.ver(id,'SERVIDORA')).resposta,'NEGADO');
});

test('S-17/T-15: repetir a mesma gravação responde o mesmo e não duplica nada',async t=>{
 const c=await cenarioCha(t),exec=c.novo(),dados={id:c.novo(),chave_envio:c.novo(),assunto:'CHA.OUTRO',resumo:'Dúvida fictícia',mensagem:'Texto.',anexos:[]};
 const a=ok(await c.aluno('CHA.PEDIDO.ENVIAR',dados,exec)),b=await c.aluno('CHA.PEDIDO.ENVIAR',dados,exec);assert.equal(b.resposta,'REPETICAO');assert.deepEqual(a,b.resultado);
 // Outra aba, com outra execução e a mesma chave de envio, também não duplica.
 const d=await c.aluno('CHA.PEDIDO.ENVIAR',dados);assert.equal(d.resposta,'REPETICAO');assert.deepEqual(d.resultado,a);
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM cha_chamados')).n,1);
 const e2=c.novo(),v=await c.visto(dados.id),corpo={id:dados.id,...v,texto:'Resposta.',depois:'CONCLUIR'};
 const r1=ok(await c.op('CHA.CHAMADO.RESPONDER','TITULAR',corpo,e2)),r2=await c.op('CHA.CHAMADO.RESPONDER','TITULAR',corpo,e2);assert.equal(r2.resposta,'REPETICAO',JSON.stringify(r2));assert.deepEqual(r2.resultado,r1);
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM cha_mensagens WHERE natureza_codigo='RESPOSTA'")).n,1);
});

test('C-07: dois servidores ao mesmo tempo, só um grava',async t=>{
 const c=await cenarioCha(t),id=await c.novoChamado(),v=await c.visto(id);
 const r=await Promise.all(['TITULAR','MESTRE'].map(q=>c.op('CHA.CHAMADO.RESPONDER',q,{id,...v,texto:'De '+q,depois:'NADA'})));
 assert.equal(r.filter(x=>x.resposta==='SUCESSO').length,1,JSON.stringify(r));
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM cha_mensagens WHERE chamado_id=?1 AND autor_tipo='EQUIPE'",id)).n,1);
});

test('CMP-R09: acima do ritmo, a espera é de no máximo dez minutos e a contagem recomeça',async t=>{
 const c=await cenarioCha(t),id=await c.novoChamado(),mais=()=>c.aluno('CHA.PEDIDO.COMPLEMENTAR',{id,texto:'Mais um dado.',anexos:[]});
 for(let i=0;i<9;i++)ok(await mais(),'envio '+i);
 assert.deepEqual(recusa(await mais()),['CONFLITO','VERIFICACAO_NECESSARIA']);
 await c.andar(0,10);ok(await mais(),'depois da espera');ok(await mais(),'a contagem recomeçou');
});
