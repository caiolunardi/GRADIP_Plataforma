// Etapa 1B, parte 4: pedidos anteriores e processos de diploma (HIS-R01 a
// HIS-R14, DPL-R01 a DPL-R11; critérios H-01 a H-14, AT-14B). Tudo sintético.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1B,ENV_1B,ok,recusa,PESSOA,SETOR,em,sql,um,uuid,AGORA} from './apoio/ate_filas.mjs';
import {relogio} from './apoio/cenario.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';

const T='TITULAR',A='SERVIDORA',B='SERVIDOR';
const chave=p=>({origem:p.origem,id:p.id,servico:p.servico}),ids=r=>r.pedidos.map(p=>p.id).sort(),de=(...ps)=>ps.map(p=>p.id).sort();
const consultar=async(c,d,quem=T)=>ok(await c.op('ATE.ANTERIORES.CONSULTAR',quem,d));
const lista=(c,servico,situacao='ABERTOS',extra={},quem=T)=>consultar(c,{aba:'PEDIDOS',servico,situacao,atribuicao:'SEM',...extra},quem);
const prever=(c,d,quem=T)=>c.op('ATE.ANTERIORES.PREVER',quem,{finalidade:'CUIDAR',...d,pessoa_id:PESSOA[d.pessoa_id]??d.pessoa_id});
const atribuir=(c,previa,extra={},{quem=T,exec=c.novo(),op='ATE.ANTERIORES.ATRIBUIR'}={})=>c.op(op,quem,{itens:previa.itens,pessoa_id:previa.pessoa.id,finalidade:previa.finalidade,...extra},exec);
// Tudo o que é do pedido, fora do módulo ate: precisa continuar igual (H-03).
const DO_PEDIDO=['sol_solicitacoes','sol_eventos','sol_notas','sol_notificacoes','int_mensagens','int_tarefas','trt_pedidos','exc_pedidos','exc_itens','hab_pedidos','mix_itens','busp_pedidos','col_pedidos','dip_processos','dip_processo_etapas','doc_documentos'];
const foto=async c=>Object.fromEntries(await Promise.all(DO_PEDIDO.map(async x=>[x,await sql(c.db,`SELECT * FROM ${x} ORDER BY rowid`)])));

test('virada: nenhum pedido antigo ganha responsável; quem decidiu não vira; os abertos aparecem por formulário, com quem recebe os novos só como sugestão (H-01, H-02, HIS-R03)',async t=>{
 const c=await cenario1B(t,{virada:false});
 const v=await c.semear('TRT',{recebido:'2026-08-10T12:00:00.000Z'}),n=await c.semear('TRT'),h=await c.semear('HAB'),fim=await c.semear('EXC');
 ok(await c.op('EXC.ITEM.DECIDIR',A,{id:fim.id,versao:1,decisoes:[{ordem:1,decisao:'EXCLUIDA'}],avisar:false}));
 ok(await c.destino('TRT','PESSOA',A));await relogio(c.db,em(1));
 const s=criarServico({env:ENV_1B,db:c.db,agora:()=>em(1)}),op=(codigo,quem,dados)=>s.alterar(codigo,{identidade:c.conta[quem],execucao_id:c.novo(),dados});
 ok(await op('ATE.VIRADA.GRAVAR','MESTRE',{ligada:true,versao:0}));
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_itens')).n,0);assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_movimentos')).n,0);
 assert.deepEqual(recusa(await op('EXC.PEDIDO.ABRIR',A,{id:fim.id})),['NEGADO','PEDIDO_NAO_ENCONTRADO'],'quem decidiu não vê');
 const r=ok(await op('ATE.ANTERIORES.CONSULTAR',T,{aba:'RESUMO'}));
 assert.deepEqual(r.formularios.map(x=>[x.servico,x.abertos,x.mais_antigo,x.recebe?.nome??null]),[['TRT',2,'2026-08-10T12:00:00.000Z','Carla Fictícia'],['HAB',1,h.recebido??'2027-02-10T12:00:00.000Z',null]]);
 assert.deepEqual([r.dias_de_consulta,r.colacoes],[30,[]]);
 // O que entra depois da virada não é "anterior": vai pela fila.
 const novo=await c.semear('TRT',{recebido:em(1)});await c.db.prepare("INSERT INTO ate_itens(origem,origem_id,servico_codigo,unidade_id,desde_em) VALUES('SOL',?1,'TRT',?2,?3)").bind(novo.id,SETOR.GRAD,em(1)).run();
 const ev=(await um(c.db,'SELECT max(seq) AS s FROM aud_eventos')).s;await c.db.prepare("INSERT INTO ate_movimentos(origem,origem_id,servico_codigo,versao,tipo_codigo,unidade_destino_id,autoridade,ocorrido_em,execucao_id,evento_seq) VALUES('SOL',?1,'TRT',1,'ENTRADA',?2,'SISTEMA',?3,?4,?5)").bind(novo.id,SETOR.GRAD,em(1),c.novo(),ev).run();
 assert.deepEqual(ids(ok(await op('ATE.ANTERIORES.CONSULTAR',T,{aba:'PEDIDOS',servico:'TRT',situacao:'ABERTOS',atribuicao:'SEM'}))),de(v,n));
 // O concluído mostra quem decidiu, e nada disso vira responsável.
 const f=ok(await op('ATE.ANTERIORES.CONSULTAR',T,{aba:'PEDIDOS',servico:'EXC',situacao:'CONCLUIDOS',atribuicao:'SEM'}));assert.deepEqual([f.pedidos[0].id,f.pedidos[0].decidido_por,f.pedidos[0].responsavel],[fim.id,'Carla Fictícia',null]);
});

test('cuidar daqui em diante: a prévia diz o que vai e o que fica de fora; confirma tudo ou nada; o pedido não muda em nenhum campo; dá para desfazer (H-03, H-07, H-08, H-09)',async t=>{
 const c=await cenario1B(t);await c.comBusp();
 const a1=await c.semear('TRT',{recebido:'2027-01-02T12:00:00.000Z'}),a2=await c.semear('TRT'),a3=await c.semear('TRT'),alheio=await c.semear('BUSP.FINANCEIRO'),feito=await c.semear('TRT',{estado:'CONCLUIDO'});
 ok(await c.atribuir(a3.id,B));const antes=await foto(c);
 // Prévia de uma seleção: um já atribuído e um que não existe ficam de fora.
 let p=ok(await prever(c,{itens:[a1,a3,{origem:'SOL',id:uuid(999),servico:'TRT'}].map(chave),pessoa_id:A}));
 assert.deepEqual([p.pessoa.nome,p.quantidade,p.total,p.fora.sort((x,y)=>x.motivo<y.motivo?-1:1)],['Carla Fictícia',1,1,[{motivo:'COM_RESPONSAVEL',pedidos:1},{motivo:'NAO_ENCONTRADO',pedidos:1}]]);assert.deepEqual(p.itens,[{...chave(a1),versao:0,versao_pedido:1}]);
 // De um grupo inteiro, pelo filtro.
 p=ok(await prever(c,{filtro:{aba:'PEDIDOS',servico:'TRT',situacao:'ABERTOS'},pessoa_id:A}));assert.deepEqual([p.itens.map(x=>x.id),p.por_servico,p.fora],[[a1.id,a2.id],[{servico:'TRT',pedidos:2,abertos:2}],[{motivo:'COM_RESPONSAVEL',pedidos:1}]]);
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_lotes')).n,0,'a prévia não grava');
 // Pessoa sem acesso ao serviço; pedido de outro setor no meio; já atribuído.
 assert.deepEqual(recusa(await prever(c,{itens:[chave(a1)],pessoa_id:'CONTADORA'})),['CONFLITO','PESSOA_SEM_ACESSO']);
 const x=(q,versao=0,versao_pedido=1)=>({...chave(q),versao,versao_pedido}),pedir=(itens,extra={})=>c.op('ATE.ANTERIORES.ATRIBUIR',T,{itens,pessoa_id:PESSOA[A],finalidade:'CUIDAR',...extra});
 assert.deepEqual(recusa(await pedir([x(a1),x(alheio)])),['NEGADO','EXIGE_CHEFIA']);assert.deepEqual(recusa(await pedir([x(a1),x(a3,1)])),['CONFLITO','PEDIDO_COM_RESPONSAVEL']);
 assert.deepEqual(recusa(await pedir(Array.from({length:101},(_,i)=>x({origem:'SOL',id:uuid(70000+i),servico:'TRT'})))),['RECUSADO','LOTE_GRANDE_DEMAIS']);assert.deepEqual(recusa(await pedir([x(a1),x(a1)])),['RECUSADO','CAMPO_INVALIDO']);
 assert.deepEqual(recusa(await c.op('ATE.ANTERIORES.ATRIBUIR',A,{itens:p.itens,pessoa_id:PESSOA[A],finalidade:'CUIDAR'})),['NEGADO','EXIGE_CHEFIA']);
 // Mudou um pedido entre a prévia e a confirmação: nada é gravado.
 await c.db.prepare('UPDATE sol_solicitacoes SET versao=versao+1 WHERE id=?1').bind(a2.id).run();
 assert.deepEqual(recusa(await atribuir(c,p)),['CONFLITO','PREVIA_SUPERADA']);assert.equal(await c.item(a1.id),null);
 await c.db.prepare('UPDATE sol_solicitacoes SET versao=versao-1 WHERE id=?1').bind(a2.id).run();
 const exec=c.novo(),filtro={aba:'PEDIDOS',servico:'TRT',situacao:'ABERTOS',termo:'estudante'};
 assert.deepEqual(ok(await atribuir(c,p,{filtro},{exec})),{lote:exec,pedidos:2});const rep=await atribuir(c,p,{filtro},{exec});assert.deepEqual([rep.resposta,rep.resultado],['REPETICAO',{lote:exec,pedidos:2}]);
 assert.deepEqual(await foto(c),antes,'situação, datas, decisão, autor, versão, mensagens e anexos iguais');
 assert.deepEqual([(await c.item(a1.id)).pessoa,(await c.item(a2.id)).pessoa,(await c.item(a3.id)).pessoa],[PESSOA[A],PESSOA[A],PESSOA[B]]);
 const l=await um(c.db,'SELECT * FROM ate_lotes');assert.deepEqual([l.finalidade,l.quantidade,l.autor_pessoa_id,JSON.parse(l.filtro_json)],['ANTERIORES_CUIDAR',2,PESSOA[T],{aba:'PEDIDOS',servico:'TRT',situacao:'ABERTOS',busca:true}],'da busca fica só que foi usada');
 assert.deepEqual((await c.movimentos(a1.id)).map(m=>[m.tipo_codigo,m.cargo,m.autoridade,m.lote_id]),[['ANTERIOR_ATRIBUIDO','TITULAR','CHEFIA',exec]]);
 const minha=ok(await c.op('ATE.FILA.MINHA',A,{situacao:'FAZER'}));assert.equal(minha.total,2,'as pendências sobem pelos abertos');
 // Desfazer volta o lote inteiro.
 assert.deepEqual(ok(await c.op('ATE.ITEM.DESFAZER',T,{execucao:exec})),{pedidos:2});assert.equal((await c.item(a1.id)).pessoa,null);
 // Concluído para cuidar: não conta como pendência e pode ser reaberto por ela.
 p=ok(await prever(c,{itens:[chave(feito)],pessoa_id:A}));assert.deepEqual(p.por_servico,[{servico:'TRT',pedidos:1,abertos:0}]);ok(await atribuir(c,p));
 const f=ok(await c.op('ATE.FILA.MINHA',A,{situacao:'CONCLUIDO'}));assert.deepEqual([ids(f),f.fazer,f.espera],[de(feito),0,0]);
 ok(await c.op('TRT.PEDIDO.REABRIR',A,{id:feito.id,versao:1}));assert.deepEqual(ids(ok(await c.op('ATE.FILA.MINHA',A,{situacao:'FAZER'}))),de(feito),'reaberto, fica com quem cuida (H-10)');
});

test('só consultar: lê até a data e não grava nada; não vira responsável; a chefia encerra quando quiser (H-04, H-05, H-06, H-10)',async t=>{
 const c=await cenario1B(t);const p=await c.semear('TRT',{estado:'CONCLUIDO'}),q=await c.semear('TRT',{estado:'CONCLUIDO'}),antes=await foto(c);
 const dados={itens:[chave(p),chave(q)],pessoa_id:B,finalidade:'CONSULTAR',consulta_ate:'2027-03-10'};
 for(const [ate,r] of [['2027-02-27',['CONFLITO','DATA_FORA_DO_PRAZO']],['2029-01-01',['CONFLITO','DATA_FORA_DO_PRAZO']],['10/03/2027',['RECUSADO','CAMPO_INVALIDO']],['',['RECUSADO','CAMPO_INVALIDO']]])assert.deepEqual(recusa(await prever(c,{...dados,consulta_ate:ate})),r,ate);
 assert.deepEqual(recusa(await prever(c,{...dados,finalidade:'CUIDAR'})),['RECUSADO','CAMPO_INVALIDO'],'cuidar não tem data');
 const v=ok(await prever(c,dados));assert.deepEqual([v.quantidade,v.fim],[2,'2027-03-11T03:00:00.000Z']);
 const exec=c.novo();ok(await atribuir(c,v,{consulta_ate:'2027-03-10'},{exec}));assert.deepEqual(await foto(c),antes);
 assert.deepEqual([(await c.item(p.id)).pessoa,(await c.movimentos(p.id)).map(m=>[m.tipo_codigo,m.para_pessoa_id,m.consulta_id!==null])],[null,[['CONSULTA_LIBERADA',null,true]]]);
 assert.deepEqual(ok(await prever(c,dados)).fora,[{motivo:'JA_CONSULTA',pedidos:2}]);assert.deepEqual(recusa(await c.op('ATE.ANTERIORES.ATRIBUIR',T,{itens:v.itens.map(x=>({...x,versao:1})),pessoa_id:PESSOA[B],finalidade:'CONSULTAR',consulta_ate:'2027-03-10'})),['CONFLITO','CONSULTA_JA_LIBERADA']);
 const ficha=ok(await c.op('TRT.PEDIDO.ABRIR',B,{id:p.id}));assert.equal(ficha.atendimento.autoridade,'CONSULTA');
 for(const [op,d] of [['TRT.PEDIDO.REABRIR',{id:p.id,versao:1}],['TRT.ALUNO.AVISAR',{id:p.id,versao:1,modelo:'LIVRE',texto:'Aviso fictício.',reenviar:false}],['ATE.ITEM.TRANSFERIR',{...chave(p),versao:1,pessoa_id:PESSOA[A]}]])assert.deepEqual(recusa(await c.op(op,B,d)),['NEGADO','PEDIDO_NAO_ENCONTRADO'],op);
 // A chefia encerra uma; a outra termina sozinha.
 const l=await lista(c,'TRT','CONCLUIDOS',{atribuicao:'CONSULTA'});assert.equal(l.total,2);const linha=l.pedidos.find(x=>x.id===p.id);assert.deepEqual([linha.consultas.length,linha.consultas[0].pessoa,linha.consultas[0].fim,linha.decidido_por,linha.responsavel],[1,'Davi Fictício','2027-03-11T03:00:00.000Z',null,null]);
 const tirar={o_que:'CONSULTA',itens:[{...chave(p),versao:linha.versao,consulta:linha.consultas[0].id}]};assert.deepEqual(recusa(await c.op('ATE.ANTERIORES.RETIRAR',B,tirar)),['NEGADO','EXIGE_CHEFIA']);
 ok(await c.op('ATE.ANTERIORES.RETIRAR',T,tirar));assert.deepEqual(recusa(await c.op('TRT.PEDIDO.ABRIR',B,{id:p.id})),['NEGADO','PEDIDO_NAO_ENCONTRADO']);assert.equal((await c.op('TRT.PEDIDO.ABRIR',B,{id:q.id})).resposta,'SUCESSO');
 assert.deepEqual((await c.movimentos(p.id)).map(m=>m.tipo_codigo),['CONSULTA_LIBERADA','CONSULTA_ENCERRADA']);assert.deepEqual(recusa(await c.op('ATE.ANTERIORES.RETIRAR',T,{...tirar,itens:[{...tirar.itens[0],versao:2}]})),['CONFLITO','CONSULTA_ENCERRADA']);
 const k=await um(c.db,'SELECT encerrada_por_pessoa_id AS por,fim_em,encerrada_em FROM ate_consultas WHERE origem_id=?1',p.id);assert.deepEqual([k.por,k.fim_em<='2027-03-01T12:00:01.000Z'],[PESSOA[T],true]);
 // Reaberto, quem só consulta não responde por ele.
 ok(await c.op('TRT.PEDIDO.REABRIR','MESTRE',{id:q.id,versao:1}));assert.equal((await c.item(q.id)).pessoa,null);
 await relogio(c.db,em(12));const s=criarServico({env:ENV_1B,db:c.db,agora:()=>em(12)});assert.deepEqual(recusa(await s.alterar('TRT.PEDIDO.ABRIR',{identidade:c.conta[B],execucao_id:c.novo(),dados:{id:q.id}})),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
});

test('retirar a responsabilidade: o acesso termina na operação seguinte e o histórico guarda as duas pontas; filtros e páginas dos concluídos (H-06, HIS-R04, HIS-R13)',async t=>{
 const c=await cenario1B(t);const p=await c.semear('EXC',{estado:'CONCLUIDO',recebido:'2026-03-05T12:00:00.000Z'}),q=await c.semear('EXC',{estado:'CONCLUIDO',recebido:'2027-02-10T12:00:00.000Z'});
 await c.db.prepare("UPDATE sol_solicitacoes SET origem='MIGRACAO' WHERE id=?1").bind(p.id).run();
 ok(await atribuir(c,ok(await prever(c,{itens:[chave(p)],pessoa_id:A}))));ok(await c.op('EXC.PEDIDO.ABRIR',A,{id:p.id}));
 assert.deepEqual(recusa(await c.op('ATE.ANTERIORES.RETIRAR',T,{o_que:'RESPONSAVEL',itens:[{...chave(q),versao:0}]})),['CONFLITO','PEDIDO_SEM_RESPONSAVEL']);
 let l=await lista(c,'EXC','CONCLUIDOS',{atribuicao:'COM'});assert.deepEqual([ids(l),l.pedidos[0].responsavel.nome,l.pedidos[0].importado,l.pedidos[0].decidido_por],[de(p),'Carla Fictícia',1,null],'importado sem registro de quem decidiu: a tela diz Não consta');
 ok(await c.op('ATE.ANTERIORES.RETIRAR',T,{o_que:'RESPONSAVEL',itens:[{...chave(p),versao:1}]}));assert.deepEqual(recusa(await c.op('EXC.PEDIDO.ABRIR',A,{id:p.id})),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 assert.deepEqual((await c.movimentos(p.id,'EXC')).map(m=>[m.tipo_codigo,m.de_pessoa_id,m.para_pessoa_id]),[['ANTERIOR_ATRIBUIDO',null,PESSOA[A]],['ANTERIOR_RETIRADO',PESSOA[A],null]]);
 for(const [f,r] of [[{origem:'PLANILHA'},[p]],[{origem:'PORTAL'},[q]],[{de:'2027-02-10',ate:'2027-02-10'},[q]],[{ate:'2026-12-31'},[p]],[{termo:p.usp},[p]],[{termo:'FICTÍCIO 002'},[q]],[{atribuicao:'COM'},[]],[{atribuicao:'TODOS'},[p,q]]])assert.deepEqual(ids(await lista(c,'EXC','CONCLUIDOS',f)),de(...r),JSON.stringify(f));
 assert.deepEqual(recusa(await c.op('ATE.ANTERIORES.CONSULTAR',T,{aba:'PEDIDOS',servico:'EXC',situacao:'CONCLUIDOS',atribuicao:'SEM',de:'2027-03-01',ate:'2027-01-01'})),['RECUSADO','PERIODO_INVALIDO']);
 // Páginas de trinta, sem repetir nem pular; o total é o mesmo em todas.
 const muitos=await c.semearTrt(65,{estado:'CONCLUIDO'}),vistos=[];for(const pagina of [0,1,2,3]){l=await lista(c,'TRT','CONCLUIDOS',{pagina});assert.equal(l.total,65);vistos.push(...l.pedidos.map(x=>x.id));}
 assert.deepEqual(vistos.length,65);assert.deepEqual([...new Set(vistos)].sort(),[...muitos].sort());
 // Acima de cem, em partes: a prévia traz a primeira e diz quantos são.
 await c.semearTrt(60,{estado:'CONCLUIDO'});const v=ok(await prever(c,{filtro:{aba:'PEDIDOS',servico:'TRT',situacao:'CONCLUIDOS'},pessoa_id:A}));assert.deepEqual([v.quantidade,v.total,v.parte],[100,125,100]);
 const r=await atribuir(c,v);ok(r);assert.ok(r.custo.linhas_escritas<2500,'escritas '+r.custo.linhas_escritas);const w=ok(await prever(c,{filtro:{aba:'PEDIDOS',servico:'TRT',situacao:'CONCLUIDOS'},pessoa_id:A}));assert.deepEqual([w.quantidade,w.total,w.fora],[25,25,[{motivo:'COM_RESPONSAVEL',pedidos:100}]]);
});

test('diplomas: por colação, situação e etapa; o processo não herda o pedido de colação, que só vai junto com a marca (H-12 a H-15, DPL-R03 a R11)',async t=>{
 const c=await cenario1B(t);const db=c.db;
 const col=await c.semear('COL'),dip=await c.semear('DIP',{mesma:col.pessoa,nome:col.nome}),outro=await c.semear('DIP'),exp=await c.semear('DIP');
 await db.prepare("UPDATE dip_processos SET diploma_expedido=1 WHERE id=?1").bind(exp.id).run();
 await db.prepare("INSERT INTO dip_processo_etapas(processo_id,etapa_codigo,situacao,iniciada_em,concluida_em) VALUES(?1,'DADOS_PESSOAIS','OK',?2,?2)").bind(outro.id,AGORA).run();
 ok(await c.atribuir(col.id,B,T,{servico:'COL'}));const antes=await foto(c);
 const r=await consultar(c,{aba:'RESUMO'});assert.deepEqual(r.colacoes,[{colacao:'20271',em_andamento:2,expedidos:1,sem_responsavel:2,pedidos_com:[{nome:'Davi Fictício',pedidos:1}]}]);assert.equal(await c.item(dip.id,'DIP','DIP'),null,'a sugestão é só informação');
 const D=(situacao,extra={})=>consultar(c,{aba:'DIPLOMAS',colacao:'20271',situacao,atribuicao:'SEM',...extra});
 let l=await D('ANDAMENTO');assert.deepEqual([ids(l),l.pedidos.map(x=>x.etapa).sort(),l.pedidos[0].processo_veio_de],[de(dip,outro),['Dados pessoais','Histórico escolar'],'EQUIPE']);
 assert.deepEqual(ids(await D('ANDAMENTO',{etapa:'HISTORICO_ESCOLAR'})),de(outro));assert.deepEqual(ids(await D('EXPEDIDOS')),de(exp));assert.deepEqual(ids(await D('TODOS')),de(dip,outro,exp));assert.equal((await consultar(c,{aba:'DIPLOMAS',colacao:'20262',situacao:'TODOS',atribuicao:'SEM'})).total,0);
 // Sem a marca, só processos. Com a marca, também o pedido da mesma pessoa.
 const filtro={aba:'DIPLOMAS',colacao:'20271',situacao:'ANDAMENTO'};
 let p=ok(await prever(c,{filtro,pessoa_id:A}));assert.deepEqual([p.quantidade,p.por_servico],[2,[{servico:'DIP',pedidos:2,abertos:2}]]);
 let m=ok(await prever(c,{filtro,pessoa_id:A,com_colacao:true}));assert.deepEqual([m.quantidade,m.fora],[2,[{motivo:'COLACAO_COM_RESPONSAVEL',pedidos:1}]]);
 ok(await c.op('ATE.ITEM.DEVOLVER',T,{origem:'SOL',id:col.id,servico:'COL',versao:1}));m=ok(await prever(c,{filtro,pessoa_id:A,com_colacao:true}));assert.deepEqual(m.itens.map(x=>x.servico).sort(),['COL','DIP','DIP']);
 const E={op:'ATE.DIPLOMAS.ATRIBUIR'};assert.deepEqual(recusa(await atribuir(c,m,{},E)),['RECUSADO','CAMPO_INVALIDO'],'pedido de colação sem a marca');
 const soCol={...m,itens:m.itens.filter(x=>x.id!==dip.id)};assert.deepEqual(recusa(await atribuir(c,soCol,{com_colacao:true},E)),['CONFLITO','PEDIDO_NAO_ENCONTRADO'],'pedido de colação sem o processo da pessoa');
 ok(await atribuir(c,p,{filtro},E));assert.deepEqual([(await c.item(dip.id,'DIP','DIP')).pessoa,(await c.item(col.id,'COL')).pessoa],[PESSOA[A],null]);
 assert.deepEqual((await foto(c)).dip_processos,antes.dip_processos,'etapa, data, documento e marca de expedido iguais');assert.deepEqual((await foto(c)).dip_processo_etapas,antes.dip_processo_etapas);
 ok(await c.op('ATE.ITEM.DESFAZER',T,{execucao:(await um(db,"SELECT id FROM ate_lotes WHERE finalidade='DIPLOMAS'")).id}));m=ok(await prever(c,{filtro,pessoa_id:A,com_colacao:true}));ok(await atribuir(c,m,{com_colacao:true},E));assert.equal((await c.item(col.id,'COL')).pessoa,PESSOA[A]);
 // Processo que entra depois segue o destino de Diplomas, e não a atribuição.
 const depois=await c.semear('DIP');assert.equal(await c.item(depois.id,'DIP','DIP'),null);assert.equal((await D('ANDAMENTO')).total,1);
 // Expedido segue as duas finalidades (DPL-R11).
 const k=ok(await prever(c,{itens:[chave(exp)],pessoa_id:B,finalidade:'CONSULTAR',consulta_ate:'2027-03-31'}));ok(await atribuir(c,k,{consulta_ate:'2027-03-31'},E));assert.equal(ok(await c.op('DIP.PROCESSO.ABRIR',B,{id:exp.id})).atendimento.autoridade,'CONSULTA');
 // Processo não entra pela porta dos pedidos.
 assert.deepEqual(recusa(await atribuir(c,p)),['RECUSADO','CAMPO_INVALIDO']);
 // O lote e a liberação de consulta ficam para sempre, também fora das operações.
 for(const [q,erro] of [['UPDATE ate_lotes SET quantidade=1',/só inclusão/],['DELETE FROM ate_lotes',/só inclusão/],['DELETE FROM ate_consultas',/não aceita exclusão/]]){
  assert.ok((await um(db,'SELECT count(*) AS n FROM '+/ate_\w+/.exec(q)[0])).n>0,q);await assert.rejects(db.prepare(q).run(),erro,q);
 }
});
