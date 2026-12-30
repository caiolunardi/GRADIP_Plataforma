// Chamados, etapa 1A: repetir a mesma gravação (mesmo execucao_id e mesmo
// conteúdo) devolve o resultado que ela teve, e não o que está gravado agora
// (§13.5 da arquitetura; correção CHAMADOS-COR-1A01, achado 03). Vale para
// todos os gravadores ATE, logo em seguida e depois de outra mudança.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1A,SETOR,PESSOA,EDITA_TUDO,em,sql,um,ENV_1A,AGORA} from './apoio/ate.mjs';
import {relogio} from './apoio/cenario.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
const ok=(r,m)=>{assert.equal(r.resposta,'SUCESSO',(m??'')+' '+JSON.stringify(r));return r.resultado;};
const nao=(r,resposta,motivo,m)=>assert.deepEqual([r.resposta,r.motivo,r.resultado],[resposta,motivo,undefined],(m??'')+' '+JSON.stringify(r));
const G=SETOR.GRAD;
const TABELAS=['ate_chefias','ate_autorizacoes','ate_pareceristas','ate_servico_setores','ate_destinos','ate_prazos','ate_parametros','ate_afastamentos','ate_historico'];
// Tudo o que uma segunda gravação deixaria: linhas, versões, trilha e sucessos.
async function gravado(db){
 const f={};for(const t of TABELAS)f[t]=await sql(db,`SELECT * FROM ${t} ORDER BY 1`);
 f.trilha=(await um(db,'SELECT count(*) AS n FROM aud_alteracoes')).n;f.sucessos=(await um(db,"SELECT count(*) AS n FROM aud_eventos WHERE resultado='SUCESSO'")).n;return f;
}
// Repete e confere: mesma resposta funcional, sem gravar nada de novo. Um
// serviço novo faz o papel de outra instância do Worker, sem memória da primeira.
async function repetir(c,[codigo,quem,dados,exec],esperado,m){
 const antes=await gravado(c.db),outro=criarServico({env:ENV_1A,db:c.db,agora:()=>AGORA});
 const r=await outro.alterar(codigo,{identidade:c.conta[quem],execucao_id:exec,dados});
 assert.deepEqual([r.resposta,r.registrado],['REPETICAO','SUCESSO'],m);assert.deepEqual(r.resultado,esperado,m+': o resultado da primeira vez');
 assert.deepEqual(await gravado(c.db),antes,m+': nada novo no banco');
}

test('COR-03: a edição A repetida depois da edição B devolve a versão de A; a consulta continua mostrando B',async t=>{
 const c=await cenario1A(t);const {id,r}=await c.chefia();assert.deepEqual(ok(r),{id,versao:1});
 const A=['ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ALTERAR',id,versao:1,nome_exibido:'Nome da edição A',fim:em(30)},c.novo()];
 assert.deepEqual(ok(await c.op(...A)),{id,versao:2});await repetir(c,A,{id,versao:2},'logo em seguida');
 assert.deepEqual(ok(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ALTERAR',id,versao:2,nome_exibido:'Nome da edição B',fim:null})),{id,versao:3});
 await repetir(c,A,{id,versao:2},'depois da edição B');
 const agora=ok(await c.op('ATE.CARGOS.CONSULTAR','MESTRE',{})).chefias.find(x=>x.id===id);assert.deepEqual([agora.versao,agora.nome,agora.fim],[3,'Nome da edição B',null]);
 // Outro conteúdo com a mesma chave, e a versão antiga com chave nova, continuam recusados.
 nao(await c.op(A[0],A[1],{...A[2],nome_exibido:'Outra coisa'},A[3]),'RECUSADO','CONTEUDO_DIVERGENTE');nao(await c.op(A[0],A[1],A[2]),'CONFLITO','VERSAO_SUPERADA');
});

// Cada gravador de um registro só: as gravações na ordem, cada uma com a versão que devolve.
test('COR-03: todos os gravadores de um registro devolvem, na repetição, o que cada gravação devolveu',async t=>{
 const c=await cenario1A(t);const {id:titular}=await c.chefia();const [sub,aut,par,af,af2,sub2,sub3]=Array.from({length:7},()=>c.novo()),ss=[c.novo(),c.novo()];
 const feitas=[];
 for(const [codigo,quem,dados,versao] of [
  ['ATE.CHEFIA.SUBSTITUIR','TITULAR',{acao:'INDICAR',id:sub,versao:0,unidade_id:G,titular_chefia_id:titular,pessoa_id:PESSOA.SUBST,inicio:em(1),fim:em(5)},1],
  ['ATE.CHEFIA.SUBSTITUIR','TITULAR',{acao:'ALTERAR',id:sub,versao:1,unidade_id:G,inicio:null,fim:em(6)},2],
  ['ATE.AUTORIZACAO.GRAVAR','MESTRE',{acao:'CONCEDER',id:aut,versao:0,pessoa_id:PESSOA.SERVIDORA,tipo:'CONFERIR_IDENTIDADE'},1],
  ['ATE.AUTORIZACAO.GRAVAR','MESTRE',{acao:'ALTERAR',id:aut,versao:1,fim:em(9)},2],
  ['ATE.PARECERISTA.GRAVAR','MESTRE',{acao:'CADASTRAR',id:par,versao:0,orgao:'COMISSAO_GRADUACAO',pessoa_id:PESSOA.DOCENTE,condicao:'TITULAR',titular_id:null,inicio:null,fim:em(300)},1],
  ['ATE.PARECERISTA.GRAVAR','MESTRE',{acao:'ALTERAR',id:par,versao:1,fim:em(200)},2],
  ['ATE.AFASTAMENTO.GRAVAR','TITULAR',{acao:'REGISTRAR',id:af,versao:0,unidade_id:G,pessoa_id:PESSOA.SERVIDORA,inicio:em(1),fim:em(4),cobertura_pessoa_id:PESSOA.SERVIDOR},1],
  ['ATE.AFASTAMENTO.GRAVAR','TITULAR',{acao:'ALTERAR',id:af,versao:1,unidade_id:G,fim:em(3),cobertura_pessoa_id:null},2],
  // Afastamento da chefia que cria a substituição na mesma gravação.
  ['ATE.AFASTAMENTO.GRAVAR','TITULAR',{acao:'REGISTRAR',id:af2,versao:0,unidade_id:G,pessoa_id:PESSOA.TITULAR,inicio:em(10),fim:em(12),cobertura_pessoa_id:null,substituicao:{id:sub2,pessoa_id:PESSOA.SUBST,titular_chefia_id:titular,inicio:em(10),fim:em(12)}},1],
  // A troca: o recibo é o da substituição que saiu; a nova e o afastamento mudam junto.
  ['ATE.CHEFIA.SUBSTITUIR','TITULAR',{acao:'TROCAR',id:sub2,versao:1,unidade_id:G,nova_id:sub3,pessoa_id:PESSOA.SERVIDOR,inicio:null,fim:em(12),afastamentos:[{id:af2,versao:1}]},2],
  ['ATE.SERVICO.SETOR','MESTRE',{id:ss[0],servico:'TRT',unidade_id:SETOR.SEC,versao:0},1],
  ['ATE.SERVICO.SETOR','MESTRE',{id:ss[1],servico:'TRT',unidade_id:G,versao:1},2],
  ['ATE.AUTORIZACAO.GRAVAR','MESTRE',{acao:'ENCERRAR',id:aut,versao:2},3],['ATE.PARECERISTA.GRAVAR','MESTRE',{acao:'ENCERRAR',id:par,versao:2},3],
  ['ATE.AFASTAMENTO.GRAVAR','TITULAR',{acao:'ENCERRAR',id:af,versao:2,unidade_id:G},3],['ATE.CHEFIA.SUBSTITUIR','TITULAR',{acao:'ENCERRAR',id:sub,versao:2,unidade_id:G},3],
 ]){
  const g=[codigo,quem,dados,c.novo()],nome=codigo+' '+(dados.acao??dados.versao);
  assert.deepEqual(ok(await c.op(...g),nome),{id:dados.id,versao},nome);await repetir(c,g,{id:dados.id,versao},nome+' logo em seguida');feitas.push([g,{id:dados.id,versao},nome]);
 }
 // Com tudo gravado e mudado por cima, cada repetição ainda devolve a própria versão.
 for(const [g,esperado,nome] of feitas)await repetir(c,g,esperado,nome+' depois de tudo');
});

// Os três gravadores em lista passam pelo mesmo caminho: dois itens por vez,
// com outro item já configurado antes, que também sai no resultado.
const LISTAS=[
 {codigo:'ATE.DESTINO.GRAVAR',tabela:'ate_destinos',chave:'servico',nomes:['TRT','HAB','EXC'],valor:v=>v?{modo:'PESSOA',pessoa_id:PESSOA[v===1?'SERVIDORA':'SERVIDOR']}:{modo:'CHEFIA_DISTRIBUI',pessoa_id:null}},
 {codigo:'ATE.PRAZO.GRAVAR',tabela:'ate_prazos',chave:'servico',nomes:['TRT','HAB','EXC'],valor:v=>v?{modo:'PROPRIO',dias:v*5}:{modo:'SETOR',dias:null}},
 {codigo:'ATE.PARAMETRO.GRAVAR',tabela:'ate_parametros',chave:'parametro',nomes:['PRAZO_SETOR','PRAZO_FICTICIO_UM','PRAZO_FICTICIO_DOIS'],valor:v=>({valor:v+3})},
];
for(const {codigo,tabela,chave,nomes,valor} of LISTAS)test(`COR-03: ${codigo} em lote devolve, na repetição, o setor, todos os itens e as versões da primeira vez`,async t=>{
 const c=await cenario1A(t);ok((await c.chefia()).r);
 // O catálogo da 1A tem um parâmetro só; dois fictícios completam o lote.
 // Os parâmetros dos chamados só entram com a chave da etapa 2 ligada.
 await c.db.prepare("INSERT INTO cha_entradas(versao,posicao,registrada_em,autor_pessoa_id,execucao_id) VALUES(1,'EQUIPE',?1,?2,?3)").bind(AGORA,PESSOA.MESTRE,c.novo()).run();
 for(const n of nomes.filter(x=>x.includes('FICTICIO')))await c.db.prepare("INSERT INTO ate_parametros_tipos(codigo,nome,unidade_medida,padrao,minimo,maximo) VALUES(?1,'Prazo fictício','DIAS_UTEIS',5,1,60)").bind(n).run();
 const lote=(...itens)=>({unidade_id:G,itens:itens.map(([n,versao,v])=>({id:c.novo(),[chave]:nomes[n],versao,...valor(v)}))});
 const esperado=(...versoes)=>({unidade_id:G,itens:versoes.map(([n,versao])=>({[chave]:nomes[n],versao})).sort((a,b)=>a[chave]<b[chave]?-1:1)});
 const primeiro=[codigo,'TITULAR',lote([2,0,1]),c.novo()],r0=ok(await c.op(...primeiro));assert.deepEqual(r0,esperado([2,1]));
 const A=[codigo,'TITULAR',lote([0,0,1],[1,0,2]),c.novo()],rA=ok(await c.op(...A));assert.deepEqual(rA,esperado([0,1],[1,1],[2,1]));
 await repetir(c,A,rA,'logo em seguida');await repetir(c,primeiro,r0,'a gravação anterior não ganha os itens da seguinte');
 // Outra pessoa muda um item do lote, e no mesmo milissegundo do relógio de teste.
 const B=[codigo,'MESTRE',lote([0,1,0]),c.novo()],rB=ok(await c.op(...B));assert.deepEqual(rB,esperado([0,2],[1,1],[2,1]));
 await relogio(c.db,em(1));const C=[codigo,'TITULAR',lote([1,1,0],[2,1,0]),c.novo()],rC=ok(await c.op(...C));assert.deepEqual(rC,esperado([0,2],[1,2],[2,2]));
 for(const [g,x,m] of [[primeiro,r0,'primeiro'],[A,rA,'A'],[B,rB,'B'],[C,rC,'C']])await repetir(c,g,x,m+' depois de tudo');
 assert.deepEqual((await sql(c.db,`SELECT versao FROM ${tabela} WHERE fim_em IS NULL`)).map(x=>x.versao),[2,2,2],'o que vale agora não mudou');
 // Mesma chave com outro conteúdo; mesma tela antiga com chave nova.
 nao(await c.op(codigo,'TITULAR',{...A[2],itens:[A[2].itens[0]]},A[3]),'RECUSADO','CONTEUDO_DIVERGENTE');nao(await c.op(codigo,'TITULAR',lote([0,0,2],[1,0,1])),'CONFLITO','VERSAO_SUPERADA');
 // Outro setor não entra no resultado deste.
 assert.equal((await um(c.db,`SELECT count(DISTINCT unidade_id) AS n FROM ${tabela}`)).n,1);
});

test('COR-03: quem perdeu o cargo, o acesso ou a sessão, e quem não fez a gravação, não recebe o resultado anterior',async t=>{
 const c=await cenario1A(t);const {id}=await c.chefia();const s=await c.substituir(id,'SUBST',null,em(5));ok(s.r);
 const dados=versao=>({unidade_id:G,itens:['TRT','HAB'].map(servico=>({id:c.novo(),servico,modo:'CHEFIA_DISTRIBUI',versao}))});
 const daSubst=['ATE.DESTINO.GRAVAR','SUBST',dados(0),c.novo()];const rS=ok(await c.op(...daSubst));await repetir(c,daSubst,rS,'com o cargo');
 const daTitular=['ATE.DESTINO.GRAVAR','TITULAR',dados(1),c.novo()];ok(await c.op(...daTitular));
 // Outra conta com a mesma chave, inclusive a administração.
 for(const quem of ['TITULAR','MESTRE'])nao(await c.op(daSubst[0],quem,daSubst[2],daSubst[3]),'RECUSADO','CHAVE_REAPROVEITADA',quem);
 // Sessão encerrada, antes e depois do login novo com bloqueio no setor.
 const v=(await um(c.db,'SELECT versao FROM ace_portal_acessos WHERE pessoa_id=?1',PESSOA.SUBST))?.versao??0;
 ok(await c.op('ACE.PORTAL.CONFIGURAR','MESTRE',{id:PESSOA.SUBST,tipo:'PESSOA',regras:{...EDITA_TUDO,setores:0},versao:v,config_nova_id:c.novo()}));
 nao(await c.op(...daSubst),'NEGADO','SESSAO_INVALIDA');await c.reabrir();await repetir(c,daSubst,rS,'depois do login, o cargo ainda vale');
 ok(await c.regras({pessoa:PESSOA.SUBST},{...EDITA_TUDO,'gerenciador-trancamento':0}));nao(await c.op(...daSubst),'NEGADO','SEM_CARGO_NO_SETOR','bloqueada');
 ok(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id,versao:1}));nao(await c.op(...daTitular),'NEGADO','SEM_CARGO_NO_SETOR','chefia encerrada');
});

test('COR-03: a resposta se perde depois de gravar, outra pessoa muda, e a repetição conta só o que aconteceu com a primeira',async t=>{
 const c=await cenario1A(t);ok((await c.chefia()).r);const dados={unidade_id:G,itens:['TRT','HAB'].map(servico=>({id:c.novo(),servico,modo:'PESSOA',pessoa_id:PESSOA.SERVIDORA,versao:0}))},exec=c.novo();
 const p=await c.servico.preparar('ATE.DESTINO.GRAVAR',{identidade:c.conta.TITULAR,execucao_id:exec,dados});await c.servico.executar(p.plano);// A resposta não chegou.
 ok(await c.op('ATE.DESTINO.GRAVAR','MESTRE',{unidade_id:G,itens:[{id:c.novo(),servico:'TRT',modo:'PESSOA',pessoa_id:PESSOA.SERVIDOR,versao:1}]}));
 await repetir(c,['ATE.DESTINO.GRAVAR','TITULAR',dados,exec],{unidade_id:G,itens:[{servico:'HAB',versao:1},{servico:'TRT',versao:1}]},'repetida');
 const atual=ok(await c.op('ATE.CONFIG.CONSULTAR','TITULAR',{unidade_id:G})).servicos.find(x=>x.codigo==='TRT').destino;assert.deepEqual([atual.versao,atual.pessoa_id],[2,PESSOA.SERVIDOR],'a mudança mais nova continua valendo');
});

test('COR-03: a mesma leitura repetida com a mesma chave não quebra nem devolve dado guardado',async t=>{
 const c=await cenario1A(t);ok((await c.chefia()).r);
 for(const [codigo,dados] of [['ATE.CARGOS.CONSULTAR',{}],['ATE.CARGOS.MEUS',{}],['ATE.CONFIG.CONSULTAR',{unidade_id:G}],['ATE.OBSERVACAO.CONSULTAR',{dias:7}]]){const exec=c.novo();ok(await c.op(codigo,'MESTRE',dados,exec),codigo);const r=await c.op(codigo,'MESTRE',dados,exec);assert.deepEqual([r.resposta,r.resultado],['REPETICAO',null],codigo);}
});
