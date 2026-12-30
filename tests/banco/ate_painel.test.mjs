// Etapa 1B, parte 4: "Minha fila", painel do setor e fila aberta (arquitetura
// 10.2 e 13.4; ESC-R05, ATE-R09, DIS-R11, HIS-R05; critérios G-06, G-13, G-14,
// G-18 e G-27).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1B,ENV_1B,ok,recusa,PESSOA,SETOR,em,sql,um,AGORA} from './apoio/ate_filas.mjs';
import {relogio} from './apoio/cenario.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';

const T='TITULAR',A='SERVIDORA',B='SERVIDOR';
const ids=r=>r.pedidos.map(p=>p.id).sort(),de=(...ps)=>ps.map(p=>p.id??p).sort();
const minha=async(c,quem,situacao='FAZER',extra={})=>ok(await c.op('ATE.FILA.MINHA',quem,{situacao,...extra}));
const painel=async(c,quem,dados={})=>ok(await c.op('ATE.PAINEL.CONSULTAR',quem,dados));
const fila=(c,quem,pessoa,situacao='ABERTOS',extra={})=>c.op('ATE.FILA.CONSULTAR',quem,{setor:SETOR.GRAD,pessoa_id:pessoa&&PESSOA[pessoa],situacao,...extra});
const cartao=(p,quem)=>{const x=p.pessoas.find(y=>y.id===PESSOA[quem]);return x&&[x.pendencias.fazer,x.pendencias.espera];};

test('minha fila: só o que está com a pessoa, com nome, resumo, recado e data; nada de colega, nem em número (ESC-R05, G-06, G-18)',async t=>{
 const c=await cenario1B(t);await c.comBusp();
 const meu=await c.semear('EXC',{recebido:'2027-02-01T12:00:00.000Z'}),busp=await c.semear('BUSP',{estado:'AGUARDANDO_FINANCEIRO'}),dela=await c.semear('TRT'),solto=await c.semear('HAB'),fim=await c.semear('MIX_INC',{estado:'CONCLUIDO'});
 ok(await c.atribuir(meu.id,A,T,{servico:'EXC',recado:'Falta o parecer da docente.'}));ok(await c.atribuir(busp.id,A,T,{servico:'BUSP'}));ok(await c.atribuir(dela.id,B));
 const r=await minha(c,A);assert.deepEqual(ids(r),de(meu));assert.deepEqual([r.total,r.fazer,r.espera,r.consulta,r.chefia],[1,1,1,0,0]);
 const {versao,recado,...l}=r.pedidos[0];
 assert.deepEqual([versao,recado],[1,'Falta o parecer da docente.']);
 assert.deepEqual(l,{origem:'SOL',id:meu.id,servico:'EXC',nome:meu.nome,numero_usp:meu.usp,resumo:'1 disciplina',situacao:'FAZER',estado:'Pendente',recebido_em:'2027-02-01T12:00:00.000Z',encerrado_em:null,importado:0,desde:AGORA,em_atendimento:0,tipo:null,consulta_ate:null,sem_responsavel:0,prazo:null,chamado:null});
 assert.deepEqual(r.por_servico,[{servico:'EXC',fazer:1,mais_antigo:'2027-02-01T12:00:00.000Z'}],'números do menu: só o que falta fazer');
 assert.deepEqual(ids(await minha(c,A,'ESPERA')),de(busp));assert.deepEqual(ids(await minha(c,A,'CONCLUIDO')),[]);assert.deepEqual(ids(await minha(c,A,'CONSULTA')),[]);
 // Nenhum rastro dos outros em tudo que a pessoa recebe.
 const tudo=JSON.stringify([r,await minha(c,A,'ESPERA'),await minha(c,A,'CONCLUIDO'),await minha(c,A,'CONSULTA')]);
 for(const p of [dela,solto,fim])for(const x of [p.id,p.nome,p.usp])assert.ok(!tudo.includes(x),x);
 // Busca e filtro só dentro do que é dela.
 assert.deepEqual(ids(await minha(c,A,'FAZER',{termo:'estudante ficticio'})),de(meu));assert.deepEqual(ids(await minha(c,A,'FAZER',{termo:dela.nome})),[]);
 assert.deepEqual(ids(await minha(c,A,'FAZER',{servico:'HAB'})),[]);assert.deepEqual(ids(await minha(c,A,'FAZER',{termo:meu.usp})),de(meu));
 assert.ok(r.servicos.some(s=>s.codigo==='EXC'));assert.ok(!r.servicos.some(s=>s.codigo==='BUSP.FINANCEIRO'),'outro setor não aparece no filtro');
 // Não aceita outra pessoa, e a conta do setor não recebe pedido (ESC-R07).
 assert.deepEqual(recusa(await c.op('ATE.FILA.MINHA',A,{situacao:'FAZER',pessoa_id:PESSOA[B]})),['RECUSADO','CAMPO_INVALIDO']);
 const s=await c.op('ATE.FILA.MINHA','SETOR',{situacao:'FAZER'});assert.ok(s.resposta!=='SUCESSO'||s.resultado.total===0,JSON.stringify(recusa(s)));
 // A chefia tem a própria fila: o que está sem responsável fica no painel.
 assert.deepEqual([(await minha(c,T)).total,(await minha(c,T)).chefia],[0,1]);
});

// Atribuir não é atender (D-01; arquitetura, 4.2): a marca sai do que já
// aconteceu com o pedido, e transferir não muda nada nela.
test('"Só atribuído" vira "Em atendimento" com a primeira nota, decisão ou etapa; atribuir e transferir não contam',async t=>{
 const c=await cenario1B(t);await c.comBusp();
 const hab=await c.semear('HAB'),trp=await c.semear('TRP'),dip=await c.semear('DIP'),exc=await c.semear('EXC'),fin=await c.semear('BUSP.FINANCEIRO');
 for(const [p,servico,origem] of [[hab,'HAB'],[trp,'TRP'],[dip,'DIP','DIP'],[exc,'EXC']])ok(await c.atribuir(p.id,A,T,{servico,origem}));ok(await c.atribuir(fin.id,'FINANCEIRO','CONTADORA',{servico:'BUSP.FINANCEIRO'}));
 const marcas=async(quem=A)=>Object.fromEntries((await minha(c,quem)).pedidos.map(p=>[p.servico,p.em_atendimento]));
 assert.deepEqual(await marcas(),{HAB:0,TRP:0,DIP:0,EXC:0});assert.deepEqual(await marcas('FINANCEIRO'),{'BUSP.FINANCEIRO':0});
 ok(await c.op('HAB.NOTA.ACRESCENTAR',A,{id:hab.id,texto:'Conferido no Júpiter.'}));
 ok(await c.op('TRP.ITEM.DECIDIR',A,{id:trp.id,versao:1,decisoes:[{ordem:1,decisao:'TRANCADA'}],avisar:false}));ok(await c.op('TRP.ITEM.REABRIR',A,{id:trp.id,versao:2,ordem:1}));
 ok(await c.op('DIP.NOTA.ACRESCENTAR',A,{id:dip.id,texto:'Pasta aberta.'}));
 assert.deepEqual(await marcas(),{HAB:1,TRP:1,DIP:1,EXC:0});
 // A chefia vê a mesma marca na fila da pessoa; passar adiante não a muda.
 const dela=ok(await fila(c,T,A)).pedidos;assert.deepEqual(Object.fromEntries(dela.map(p=>[p.servico,p.em_atendimento])),{HAB:1,TRP:1,DIP:1,EXC:0});
 ok(await c.op('ATE.ITEM.TRANSFERIR',T,{origem:'SOL',id:exc.id,servico:'EXC',versao:1,pessoa_id:PESSOA[B]}));assert.deepEqual(await marcas(B),{EXC:0});
});

test('fila aberta ao setor: aparece para a equipe enquanto ninguém pegou; consulta liberada aparece à parte, até a data',async t=>{
 const c=await cenario1B(t);await c.comBusp();ok(await c.destino('BUSP.FINANCEIRO','EQUIPE_DO_SETOR',null,{quem:'CONTADORA',setor:SETOR.CONT}));await relogio(c.db,em(1));
 const amanha=criarServico({env:ENV_1B,db:c.db,agora:()=>em(1)}),op=(codigo,quem,dados)=>amanha.alterar(codigo,{identidade:c.conta[quem],execucao_id:c.novo(),dados});
 const p=await c.semear('BUSP.FINANCEIRO',{recebido:em(1)}),antigo=await c.semear('BUSP.FINANCEIRO');
 const f=async quem=>ok(await op('ATE.FILA.MINHA',quem,{situacao:'FAZER'}));
 let r=await f('FINANCEIRO');assert.deepEqual(ids(r),de(p),'só o que entrou com o destino aberto');assert.equal(r.pedidos[0].sem_responsavel,1);assert.equal(r.pedidos[0].resumo,null);
 assert.equal((await f(A)).total,0,'não aparece para o outro setor');
 ok(await c.atribuir(antigo.id,'FINANCEIRO','CONTADORA',{servico:'BUSP.FINANCEIRO'}));r=await f('FINANCEIRO');assert.deepEqual([r.total,r.fazer],[2,2]);assert.deepEqual(ids(r),de(p,antigo));
 // Consulta: lista própria, com a data, e some quando ela chega.
 const h=await c.semear('EXC',{estado:'CONCLUIDO'});await c.db.prepare("INSERT INTO ate_consultas(id,pessoa_id,servico_codigo,origem,origem_id,inicio_em,fim_em,liberada_por_pessoa_id) VALUES(?1,?2,'EXC','SOL',?3,?4,?5,?6)").bind(c.novo(),PESSOA[B],h.id,AGORA,em(3),PESSOA[T]).run();
 const k=ok(await op('ATE.FILA.MINHA',B,{situacao:'CONSULTA'}));assert.deepEqual([ids(k),k.consulta,k.pedidos[0].consulta_ate,k.fazer],[de(h),1,em(3),0]);
 assert.equal(ok(await op('ATE.FILA.MINHA',B,{situacao:'CONCLUIDO'})).total,0,'consulta não é responsabilidade');
 await relogio(c.db,em(4));const depois=criarServico({env:ENV_1B,db:c.db,agora:()=>em(4)});
 assert.equal(ok(await depois.alterar('ATE.FILA.MINHA',{identidade:c.conta[B],execucao_id:c.novo(),dados:{situacao:'CONSULTA'}})).total,0);
});

test('painel: só números do próprio setor, uma fila por vez; a soma bate com o que cada gerenciador mostra à chefia (G-13, G-14, G-27)',async t=>{
 const c=await cenario1B(t);await c.comBusp();ok(await c.regras({pessoa:PESSOA[T]},{'gerenciador-trancamento':2,'gerenciador-trancamento-parcial':2,'gerenciador-exclusao':2,'gerenciador-habilitacoes':2,'gerenciador-intercambio':2,diplomas:2,'gerenciador-busp':2,pessoas:2}));
 const L=['TRT','TRT','TRP','EXC','HAB','MIX_INC','MIX_EXC','COL','DIP','BUSP','SOL.IDENTIFICACAO'],ps=[];for(const s of L)ps.push(await c.semear(s));
 const deles=await c.semear('BUSP.FINANCEIRO');await c.semear('TRT',{estado:'CONCLUIDO'});await c.semear('DIP');
 ok(await c.atribuir(ps[0].id,A));ok(await c.atribuir(ps[2].id,A,T,{servico:'TRP'}));ok(await c.atribuir(ps[8].id,B,T,{servico:'DIP',origem:'DIP'}));ok(await c.atribuir(ps[3].id,T,T,{servico:'EXC'}));
 const p=await painel(c,T);
 // Colação recebida não pede ação da equipe: conta em espera, como a que
 // aguarda identificação e a 2ª via que está com a Contabilidade.
 assert.deepEqual([p.setor,p.sigla,p.sem_responsavel.fazer,p.sem_responsavel.espera],[SETOR.GRAD,'GRADIP',7,3]);assert.deepEqual([cartao(p,A),cartao(p,B),cartao(p,T),cartao(p,'SUBST')],[[2,0],[1,0],[1,0],[0,0]]);
 assert.equal(p.pessoas.find(x=>x.eu).id,PESSOA[T]);assert.ok(!p.pessoas.some(x=>[PESSOA.CONTADORA,PESSOA.DOCENTE].includes(x.id)));
 // Só números: nem nome, nem código, nem número USP de quem pediu.
 const bruto=JSON.stringify(p);for(const x of [...ps,deles])for(const y of [x.id,x.nome,x.usp])assert.ok(!bruto.includes(y),y);
 // G-27: a soma das pessoas com "Sem responsável", serviço a serviço, é o que
 // cada gerenciador mostra à chefia como aberto.
 const soma=p.pessoas.reduce((n,x)=>n+x.pendencias.fazer+x.pendencias.espera,0)+p.sem_responsavel.fazer+p.sem_responsavel.espera;
 assert.equal(soma,p.por_servico.reduce((n,x)=>n+x.fazer+x.espera,0));
 const do_=s=>{const x=p.por_servico.find(y=>y.servico===s);return x?x.fazer+x.espera:0;},pendentes=async(op,dados)=>ok(await c.op(op,T,dados)).total;
 assert.deepEqual([do_('TRT'),do_('TRP'),do_('EXC'),do_('HAB')],[await pendentes('TRT.PEDIDOS.LISTAR',{estado:'PENDENTE'}),await pendentes('TRP.PEDIDOS.LISTAR',{estado:'PENDENTE'}),await pendentes('EXC.PEDIDOS.LISTAR',{estado:'PENDENTE'}),await pendentes('HAB.PEDIDOS.LISTAR',{estado:'PENDENTE'})]);
 assert.equal(do_('DIP'),ok(await c.op('DIP.RESUMO.CONSULTAR',T,{})).pendentes);assert.equal(do_('BUSP.FINANCEIRO'),0);
 // Pedido a pedido: as filas abertas uma a uma somam os mesmos, sem repetir.
 const filas=[];for(const q of [null,A,B,T,'SUBST','MESTRE'])filas.push(...ok(await fila(c,T,q)).pedidos.map(x=>x.servico+x.id));
 assert.equal(new Set(filas).size,filas.length);assert.equal(filas.length,soma);
 const dela=ok(await fila(c,T,A));assert.deepEqual(ids(dela),de(ps[0],ps[2]));assert.deepEqual([dela.nome,dela.total],['Carla Fictícia',2]);assert.equal(ok(await fila(c,T,A,'FAZER',{servico:'TRP'})).total,1);
 // Setor da Contabilidade: cada chefia vê o seu; o mestre vê os dois.
 const o=await painel(c,'CONTADORA');assert.deepEqual([o.sigla,o.sem_responsavel.fazer,o.setores.map(s=>s.sigla)],['CTBF',1,['CTBF']]);
 assert.deepEqual(recusa(await c.op('ATE.PAINEL.CONSULTAR','CONTADORA',{setor:SETOR.GRAD})),['CONFLITO','EXIGE_CHEFIA']);assert.deepEqual(recusa(await fila(c,'CONTADORA',A)),['CONFLITO','EXIGE_CHEFIA']);
 const m=await painel(c,'MESTRE');assert.deepEqual(m.setores.map(s=>[s.sigla,s.cargo]).sort(),[['CTBF',null],['GRADIP',null]]);assert.equal((await painel(c,'MESTRE',{setor:SETOR.CONT})).sem_responsavel.fazer,1);
 // De outro setor, nem o nome da pessoa.
 assert.deepEqual([ok(await fila(c,T,'CONTADORA')).nome,ok(await fila(c,T,'CONTADORA')).total],[null,0]);
 // Servidor comum não chega a nenhuma delas (G-14).
 for(const [op,d] of [['ATE.PAINEL.CONSULTAR',{}],['ATE.PAINEL.CONSULTAR',{setor:SETOR.GRAD}],['ATE.FILA.CONSULTAR',{setor:SETOR.GRAD,pessoa_id:PESSOA[B],situacao:'FAZER'}],['ATE.FILA.CONSULTAR',{setor:SETOR.GRAD,pessoa_id:null,situacao:'ABERTOS'}],['ATE.NOVIDADE.CONSULTAR',{setor:SETOR.GRAD}],['ATE.ANTERIORES.CONSULTAR',{aba:'RESUMO'}],['ATE.ANTERIORES.CONSULTAR',{aba:'PEDIDOS',servico:'TRT',situacao:'CONCLUIDOS',atribuicao:'TODOS'}],['ATE.ANTERIORES.PREVER',{itens:[{origem:'SOL',id:ps[1].id,servico:'TRT'}],pessoa_id:PESSOA[A],finalidade:'CUIDAR'}]]){const r=await c.op(op,A,d);assert.deepEqual(recusa(r),['NEGADO','EXIGE_CHEFIA'],op+JSON.stringify(d));assert.ok(!('resultado' in r)||r.resultado==null);}
 // Concluído sem responsável é de "Pedidos anteriores".
 assert.equal((await fila(c,T,null,'CONCLUIDO')).motivo,'CAMPO_INVALIDO');
});

test('ausência, perda de acesso e novidade: quem está fora continua no painel com a volta; quem perdeu o acesso conta como sem responsável na hora',async t=>{
 const c=await cenario1B(t);const p=await c.semear('TRT'),q=await c.semear('HAB');ok(await c.atribuir(p.id,A));ok(await c.atribuir(q.id,B,T,{servico:'HAB'}));
 const marca=async(quem,d={})=>ok(await c.op('ATE.NOVIDADE.CONSULTAR',quem,d)).marca;
 const antes=[await marca(A),await marca(B),await marca(T,{setor:SETOR.GRAD})];assert.equal(await marca(A),antes[0],'sem mudança, a mesma marca');
 assert.deepEqual([(await minha(c,A)).marca,(await minha(c,B)).marca,(await painel(c,T)).marca],antes,'a leitura da fila e do painel já traz a marca');
 ok(await c.op('ATE.AFASTAMENTO.GRAVAR',T,{acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:SETOR.GRAD,pessoa_id:PESSOA[B],inicio:null,fim:em(5),cobertura_pessoa_id:PESSOA[A]}));
 let r=await painel(c,T);const x=r.pessoas.find(y=>y.id===PESSOA[B]);assert.deepEqual([x.ausente_ate,x.cobre,x.pendencias.fazer],[em(5),'Carla Fictícia',1]);
 // O pedido de um colega muda: só a marca de quem o alcança muda.
 ok(await c.op('HAB.PEDIDO.CONCLUIR',B,{id:q.id,versao:1,avisar:false}));
 assert.equal(await marca(A),antes[0]);assert.notEqual(await marca(B),antes[1]);assert.notEqual(await marca(T,{setor:SETOR.GRAD}),antes[2]);
 // Sai do setor: os abertos dela contam como sem responsável antes da rotina.
 await c.db.prepare("UPDATE pes_vinculos SET encerrado_em=?2,motivo_encerramento='Saída fictícia' WHERE pessoa_id=?1").bind(PESSOA[A],AGORA.slice(0,10)).run();
 r=await painel(c,T);assert.equal(r.sem_responsavel.fazer,1);assert.ok(!r.pessoas.some(y=>y.id===PESSOA[A]));assert.deepEqual(ids(ok(await fila(c,T,null))),de(p));
 assert.equal((await c.item(p.id)).pessoa,PESSOA[A],'quem registra a volta é a rotina, ou a chefia ao atribuir');
 ok(await c.atribuir(p.id,B));assert.equal(ok(await fila(c,T,null)).total,0);
});

test('virada desligada ou chave desligada: as telas novas recusam; muitos pedidos antigos não encarecem a fila de ninguém',async t=>{
 const c=await cenario1B(t);
 const lidas=async(op,quem,d)=>{const r=await c.op(op,quem,d);ok(r);return r.custo.linhas_lidas;};
 const p=await c.semear('TRT');ok(await c.atribuir(p.id,A));
 const casos=[['ATE.FILA.MINHA',A,{situacao:'FAZER'}],['ATE.NOVIDADE.CONSULTAR',A,{}],['ATE.PAINEL.CONSULTAR',T,{}],['ATE.FILA.CONSULTAR',T,{setor:SETOR.GRAD,pessoa_id:PESSOA[A],situacao:'ABERTOS'}],['ATE.NOVIDADE.CONSULTAR',T,{setor:SETOR.GRAD}],['ATE.ITEM.TRANSFERIR',T,null]];
 const medir=async()=>{const r={};for(const [op,quem,d] of casos)r[op+(d?.setor?'|setor':'')]=d?await lidas(op,quem,d):(await (async()=>{const x=await c.transferir(p.id,(await c.item(p.id)).pessoa===PESSOA[A]?B:A);ok(x);return x.custo.linhas_lidas;})());return r;};
 const antes=await medir();await c.semearTrt(600,{estado:'CONCLUIDO'});const depois=await medir();
 for(const k of Object.keys(antes))assert.ok(depois[k]-antes[k]<300,`${k}: ${antes[k]} antes, ${depois[k]} com 600 concluídos a mais`);
 t.diagnostic('linhas lidas: '+JSON.stringify(depois));
 ok(await c.virar(false));for(const [op,quem,d] of casos.filter(x=>x[2]))assert.equal((await c.op(op,quem,d)).motivo,'FILAS_DESLIGADAS',op);
});

test('visão das filas: o que não está concluído é sempre da classe ABERTA, por onde o painel procura; e o conjunto de estados é o conhecido',async t=>{
 const c=await cenario1B(t);await c.comBusp();
 const estados=await sql(c.db,"SELECT tipo_codigo AS tipo,codigo,classe FROM sol_estados WHERE tipo_codigo IN ('TRT','TRP','EXC','HAB','MIX','COL','BUSP') ORDER BY 1,2");
 assert.ok(estados.length>=14);assert.deepEqual([...new Set(estados.map(e=>e.classe))].sort(),['ABERTA','ENCERRADA']);
 const SERVICO={MIX:'MIX_INC'},base={};
 for(const e of estados){base[e.tipo]??=await c.semear(SERVICO[e.tipo]??e.tipo);await c.db.prepare('UPDATE sol_solicitacoes SET estado_codigo=?2,encerrado_em=?3 WHERE id=?1').bind(base[e.tipo].id,e.codigo,e.classe==='ENCERRADA'?AGORA:null).run();
  const l=await sql(c.db,'SELECT servico_codigo,situacao,classe FROM ate_vw_fila WHERE origem_id=?1',base[e.tipo].id);assert.ok(l.length>0,e.tipo+' '+e.codigo);
  for(const f of l)assert.ok(f.situacao==='CONCLUIDO'||f.classe==='ABERTA',[e.tipo,e.codigo,f.servico_codigo,f.situacao,f.classe].join(' '));}
});
