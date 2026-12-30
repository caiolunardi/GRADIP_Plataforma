// Chamados, etapa 1A: quem substitui a chefia só recebe a função na nomeação e
// no período que o responsável confirmou (CAR-R07 e CFG-R08; correção
// CHAMADOS-COR-1A04, AUD-1A04-01), e as janelas de edição mostram o início que
// está gravado depois de uma recusa. Duas sessões: a da titular, na tela de
// verdade, e a do mestre, pelo serviço, com o relógio do banco controlado. Os
// casos marcados [controle] já passavam na versão revisada (d0381ef); os outros
// falham nela.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1A,SETOR,PESSOA,sql,um} from './apoio/ate.mjs';
import {G,EXIGE,ok,nao,pronto,dia,das,ate,aoMeioDia,retrato,semSobreposicao,semSucesso,renovada,janelaReal} from './apoio/ate_janela.mjs';
import {MENSAGENS} from '../../src/ui/ate.js';
const CARLA='SERVIDORA',DAVI='SERVIDOR',BRUNO='SUBST',MUDOU='COBERTURA_MUDOU';
const br=n=>dia(n).split('-').reverse().join('/'),entre=(a,b)=>`de ${br(a)} a ${br(b)}`;

// ---- O que a outra sessão faz, pelas operações normais ----
const indicar=async(c,chefia,pessoa,de,fim)=>{const x=await c.substituir(chefia,pessoa,das(de),ate(fim),'MESTRE');pronto(x.r,'indicar');return x.id;};
const encerrar=async(c,id)=>pronto(await c.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',{acao:'ENCERRAR',id,versao:(await c.linha(id)).versao,unidade_id:G}),'encerrar');
const mudarChefia=async(c,id,inicio,fim)=>pronto(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ALTERAR',id,versao:(await c.linha(id)).versao,nome_exibido:'Chefia fictícia',inicio,fim}),'mudar a chefia');
// A troca do mandato: Davi entra onde Carla ia ficar e quem cobria a outra nomeação sai.
const inverterCobertura=async c=>{c.davi=await indicar(c,c.primeira,DAVI,3,5);await encerrar(c,c.subSegunda);};

// ---- Quem exerce a chefia, por consulta e por gravação ----
async function exerce(c,quem){
 const x=await c.op('ATE.CONFIG.CONSULTAR',quem,{unidade_id:G}),versao=(await um(c.db,"SELECT max(versao) AS v FROM ate_parametros WHERE unidade_id=?1",G)).v??0;
 const g=await c.op('ATE.PARAMETRO.GRAVAR',quem,{unidade_id:G,itens:[{id:c.novo(),parametro:'PRAZO_SETOR',valor:10+versao%20,versao}]});
 assert.equal(g.resposta,x.resposta==='SUCESSO'?'SUCESSO':'NEGADO','a gravação acompanha a consulta '+JSON.stringify(g));
 return x.resposta==='SUCESSO'?x.resultado.papel:x.motivo;
}
const naLinhaDoTempo=async(c,quem,instantes)=>{const vistos={};for(const [nome,quando] of Object.entries(instantes)){await c.andar(quando);vistos[nome]=await exerce(c,quem);}return vistos;};
const FORA_DA_CHEFIA='SEM_CARGO_NO_SETOR';

// Confirma a janela e confere que nada, em lugar nenhum, foi gravado.
async function recusada(c,j,motivo,m=''){
 const antes=j.antes??await retrato(c),x=await j.salvar();nao(x.r,'CONFLITO',motivo,m);
 assert.deepEqual(await retrato(c),antes,m+': versões, vínculos, histórico e trilha como a outra sessão deixou');
 assert.equal(x.dados.substituicao?await c.linha(x.dados.substituicao.id):null,null,m+': nenhuma substituição');
 if(x.dados.acao==='REGISTRAR')assert.equal(await c.afastamento(x.dados.id),null,m+': nenhum afastamento');
 await semSucesso(c,x.exec);assert.deepEqual(await sql(c.db,'SELECT operacao_codigo,resultado,motivo_codigo FROM aud_eventos WHERE execucao_id=?1',x.exec),[{operacao_codigo:'ATE.AFASTAMENTO.GRAVAR',resultado:'CONFLITO',motivo_codigo:motivo}],m+': a recusa fica na auditoria');
 assert.equal(x.aberta,true,m+': a janela continua aberta');return x;
}
const novoAfastamento=async(c,{de=3,fim=8,quem='TITULAR'}={})=>{const j=await janelaReal(c,'novo-afastamento',null,quem);j.preencher({pessoa:PESSOA.TITULAR,inicio:dia(de),fim:dia(fim),substituta:PESSOA[CARLA]});return j;};
const gravouIgual=async(c,x,chefia,de,fim)=>{const l=await c.linha(x.dados.substituicao.id);assert.deepEqual([l.pessoa_id,l.titular_chefia_id,l.inicio_em,l.fim_em],[PESSOA[CARLA],chefia,de,fim]);return l;};

// ---- A reprodução do mandato e o sentido inverso ----
test('AUD-1A04-01, reprodução principal: a cobertura muda de lado com a janela aberta; a confirmação antiga não dá a Carla outro período',async t=>{
 const c=await renovada(t),j=await novoAfastamento(c);assert.ok(j.previa().includes(`Carla Fictícia substitui a chefia ${entre(3,5)}.`),j.previa());
 await inverterCobertura(c);j.antes=await retrato(c);const {dados}=await recusada(c,j,EXIGE);
 // O pedido leva o que a janela mostrou: quem, em qual nomeação, de quando até quando.
 assert.deepEqual({...dados.substituicao,id:null},{id:null,pessoa_id:PESSOA[CARLA],titular_chefia_id:c.primeira,inicio:das(3),fim:ate(5)});
 const [davi,bruno]=[await c.linha(c.davi),await c.linha(c.subSegunda)];assert.deepEqual([davi.inicio_em,davi.fim_em,davi.encerrada_em,bruno.inicio_em===bruno.fim_em,bruno.encerrada_por_pessoa_id],[das(3),ate(5),null,true,PESSOA.MESTRE]);
 assert.deepEqual(await naLinhaDoTempo(c,CARLA,{4:aoMeioDia(4),7:aoMeioDia(7),9:aoMeioDia(9)}),{4:FORA_DA_CHEFIA,7:FORA_DA_CHEFIA,9:FORA_DA_CHEFIA});
});
test('AUD-1A04-01, sentido inverso: a escolha feita para a segunda nomeação não vai para a primeira',async t=>{
 const c=await renovada(t,{primeira:[BRUNO,3,5],segunda:null}),j=await novoAfastamento(c);assert.ok(j.previa().includes(`Carla Fictícia substitui a chefia ${entre(6,8)}.`),j.previa());
 await indicar(c,c.segunda,DAVI,6,8);await encerrar(c,c.subPrimeira);j.antes=await retrato(c);const {dados}=await recusada(c,j,EXIGE);assert.equal(dados.substituicao.titular_chefia_id,c.segunda);
 assert.deepEqual(await naLinhaDoTempo(c,CARLA,{4:aoMeioDia(4),7:aoMeioDia(7),9:aoMeioDia(9)}),{4:FORA_DA_CHEFIA,7:FORA_DA_CHEFIA,9:FORA_DA_CHEFIA});
});

// ---- A nomeação com outras datas ou outra no lugar dela, e o tempo ----
const DATAS={
 'o fim da primeira foi de 05 para 07':{cen:{},disse:[3,5],mexer:async c=>{await encerrar(c,c.subSegunda);await mudarChefia(c,c.segunda,das(8),null);await mudarChefia(c,c.primeira,null,ate(7));await indicar(c,c.segunda,BRUNO,8,9);},falta:[3,7]},
 'o fim da primeira foi de 05 para 04':{cen:{},disse:[3,5],mexer:c=>mudarChefia(c,c.primeira,null,ate(4)),falta:[3,4]},
 'o começo da segunda foi de 06 para 05':{cen:{primeira:[BRUNO,3,5],segunda:null},disse:[6,8],mexer:async c=>{await mudarChefia(c,c.primeira,null,ate(4));await mudarChefia(c,c.segunda,das(5),null);},falta:[5,8]},
 'a segunda foi encerrada e definida de novo, com as mesmas datas':{cen:{primeira:[BRUNO,3,5],segunda:null},disse:[6,8],mexer:async c=>{pronto(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id:c.segunda,versao:1}),'encerrar a segunda');pronto((await c.chefia('TITULAR',G,{inicio:das(6)})).r,'definir de novo');},falta:[6,8]},
 'o começo da segunda foi de 06 para 07':{cen:{primeira:[BRUNO,3,5],segunda:null},disse:[6,8],mexer:c=>mudarChefia(c,c.segunda,das(7),null),falta:[7,8]},
};
for(const [caso,{cen,disse,mexer,falta}] of Object.entries(DATAS))test(`AUD-1A04-01, a nomeação mudou: ${caso}`,async t=>{
 const c=await renovada(t,cen),j=await novoAfastamento(c);assert.ok(j.previa().includes(`Carla Fictícia substitui a chefia ${entre(...disse)}.`),j.previa());
 await mexer(c);const {recado}=await recusada(c,j,MUDOU,caso);
 assert.ok(recado.includes(`A indicação de Carla Fictícia, ${entre(...disse)}, não serve mais e foi retirada. Agora falta quem fique na chefia ${entre(...falta)}.`),recado);
 // Escolhida de novo, vale o que a janela passou a mostrar.
 j.preencher({substituta:PESSOA[CARLA]});assert.ok(j.previa().includes(`Carla Fictícia substitui a chefia ${entre(...falta)}.`));const x=await j.salvar();ok(x.r,caso);await gravouIgual(c,x,x.dados.substituicao.titular_chefia_id,das(falta[0]),ate(falta[1]));await semSobreposicao(c);
});
test('AUD-1A04-01, só o tempo passa: confirmada em 06/03, a indicação de 03 a 05/03 não vira de 06 a 08/03',async t=>{
 const c=await renovada(t),j=await novoAfastamento(c);await encerrar(c,c.subSegunda);await c.andar(aoMeioDia(6));
 const {recado}=await recusada(c,j,MUDOU);assert.match(recado,/Agora falta quem fique na chefia de 06\/03\/2027 a 08\/03\/2027/);assert.equal(await exerce(c,CARLA),FORA_DA_CHEFIA);
});
test('[controle] "a partir de agora" não exige relógios iguais: o que já começou vale da gravação em diante, até o fim confirmado',async t=>{
 // De hoje: a janela aberta de manhã e confirmada à noite.
 const c=await renovada(t),j=await janelaReal(c,'novo-afastamento',null,'TITULAR');j.preencher({pessoa:PESSOA.TITULAR,fim:dia(5),substituta:PESSOA[CARLA]});const tarde=das(2);await c.andar(new Date(Date.parse(tarde)-60000).toISOString());
 const x=await j.salvar();ok(x.r);assert.equal((await c.linha(x.dados.substituicao.id)).inicio_em,new Date(Date.parse(tarde)-60000).toISOString());assert.equal((await c.linha(x.dados.substituicao.id)).fim_em,ate(5));
 // De 03 a 05/03, confirmada no dia 04: entra só o que resta do período confirmado.
 const d=await renovada(t),k=await novoAfastamento(d);await d.andar(aoMeioDia(4));const y=await k.salvar();ok(y.r);const l=await d.linha(y.dados.substituicao.id);assert.deepEqual([l.titular_chefia_id,l.inicio_em,l.fim_em],[d.primeira,aoMeioDia(4),ate(5)]);
});

// ---- Mudar um afastamento que já existe ----
test('AUD-1A04-01, ao mudar o afastamento: a segunda nomeação começa antes do confirmado, e nada muda',async t=>{
 const c=await renovada(t,{primeira:[DAVI,3,5],segunda:null,fora:[4,4]}),j=await janelaReal(c,'editar-afastamento',c.fora,'TITULAR');j.preencher({fim:dia(8),substituta:PESSOA[CARLA]});assert.ok(j.previa().includes(`Carla Fictícia substitui a chefia ${entre(6,8)}.`),j.previa());
 await mudarChefia(c,c.primeira,null,ate(4));await mudarChefia(c,c.segunda,das(5),null);const {dados}=await recusada(c,j,MUDOU);assert.equal(dados.acao,'ALTERAR');assert.deepEqual([(await c.afastamento(c.fora)).fim_em,(await c.afastamento(c.fora)).versao],[ate(4),1]);
 assert.deepEqual([j.campo('inicio').valor,j.campo('fim').valor],[dia(4),dia(8)],'as datas continuam');
 j.preencher({substituta:PESSOA[CARLA]});const x=await j.salvar();ok(x.r);await gravouIgual(c,x,c.segunda,das(5),ate(8));assert.equal((await c.afastamento(c.fora)).versao,2);
});
test('AUD-1A04-01, ao mudar o afastamento por três nomeações: a escolha da terceira não vai para a segunda',async t=>{
 const c=await renovada(t,{primeira:[DAVI,3,5],segunda:null,fora:[4,4]});await mudarChefia(c,c.segunda,null,ate(7));const terceira=await c.chefia('TITULAR',G,{inicio:das(8)});pronto(terceira.r,'terceira nomeação');const bruno=await indicar(c,c.segunda,BRUNO,6,7);
 const j=await janelaReal(c,'editar-afastamento',c.fora);j.preencher({fim:dia(9),substituta:PESSOA[CARLA]});assert.ok(j.previa().includes(`Carla Fictícia substitui a chefia ${entre(8,9)}.`),j.previa());
 await indicar(c,terceira.id,DAVI,8,9);await encerrar(c,bruno);const {dados}=await recusada(c,j,EXIGE);assert.equal(dados.substituicao.titular_chefia_id,terceira.id);
 assert.deepEqual(await naLinhaDoTempo(c,CARLA,{6:aoMeioDia(6),8:aoMeioDia(8)}),{6:FORA_DA_CHEFIA,8:FORA_DA_CHEFIA});
});

// ---- Entre preparar e executar ----
for(const [caso,cen,abrir,mexer,motivo] of [
 ['a cobertura muda de lado',{},c=>novoAfastamento(c),inverterCobertura,EXIGE],
 ['as datas da nomeação mudam',{},c=>novoAfastamento(c),DATAS['o fim da primeira foi de 05 para 07'].mexer,MUDOU],
 ['ao mudar o afastamento, a segunda começa antes',{primeira:[DAVI,3,5],segunda:null,fora:[4,4]},async c=>{const j=await janelaReal(c,'editar-afastamento',c.fora,'TITULAR');j.preencher({fim:dia(8),substituta:PESSOA[CARLA]});return j;},async c=>{await mudarChefia(c,c.primeira,null,ate(4));await mudarChefia(c,c.segunda,das(5),null);},MUDOU],
])test(`AUD-1A04-01, com o pedido já preparado: ${caso}, e o banco recusa na hora de gravar`,async t=>{
 const c=await renovada(t,cen),j=await abrir(c);let antes;j.rede.entre=async()=>{await mexer(c);antes=await retrato(c);};
 const x=await j.salvar();nao(x.r,'CONFLITO',motivo);assert.deepEqual(await retrato(c),antes);assert.equal(await c.linha(x.dados.substituicao.id),null);await semSucesso(c,x.exec);
});

// ---- Direto no serviço: pedido antigo, incompleto ou que não confere ----
test('AUD-1A04-01, direto no serviço: sem a nomeação e o período, a resposta pede para atualizar a página, e o servidor não escolhe',async t=>{
 const c=await renovada(t,{primeira:[DAVI,3,5],segunda:null,fora:[4,4]}),antes=await retrato(c),inteiro={titular_chefia_id:c.segunda,inicio:das(6),fim:ate(8)};
 const sem=k=>{const x={...inteiro};delete x[k];return x;};
 for(const [caso,trecho] of [['pedido antigo',{}],...Object.keys(inteiro).map(k=>['sem '+k,sem(k)])]){
  nao((await c.alterar(null,8,{pessoa:CARLA,...trecho})).r,'RECUSADO','TELA_DESATUALIZADA','alterar, '+caso);nao((await c.registrar(6,8,{pessoa:CARLA,...trecho})).r,'RECUSADO','TELA_DESATUALIZADA','registrar, '+caso);}
 assert.match(MENSAGENS.TELA_DESATUALIZADA,/^Nada foi salvo\..*Recarregue a página/);
 for(const [caso,x] of [['nomeação que não é um id',{titular_chefia_id:'a segunda'}],['sem término',{fim:null}],['término antes do início',{inicio:ate(8),fim:das(6)}],['data solta',{inicio:dia(6)}],['campo a mais',{setor:G}]])
  nao((await c.alterar(null,8,{pessoa:CARLA,...inteiro,...x})).r,'RECUSADO','CAMPO_INVALIDO',caso);
 assert.deepEqual(await retrato(c),antes);
});
test('AUD-1A04-01, direto no serviço: nomeação ou datas que não são as que o afastamento pede são recusadas, por um milésimo que seja',async t=>{
 const c=await renovada(t,{primeira:[DAVI,3,5],segunda:null,fora:[4,4]}),outra=await c.chefia('DOCENTE',SETOR.SEC);pronto(outra.r,'chefia de outro setor');const antes=await retrato(c),certo={titular_chefia_id:c.segunda,inicio:das(6),fim:ate(8)},ms=(iso,n)=>new Date(Date.parse(iso)+n).toISOString();
 for(const [caso,x] of [['a outra nomeação',{titular_chefia_id:c.primeira}],['nomeação de outro setor',{titular_chefia_id:outra.id}],['uma substituição no lugar da nomeação',{titular_chefia_id:c.subPrimeira}],['nomeação que não existe',{titular_chefia_id:c.novo()}],
  ['começa um milésimo antes',{inicio:ms(das(6),-1)}],['começa um milésimo depois',{inicio:ms(das(6),1)}],['termina um milésimo antes',{fim:ms(ate(8),-1)}],['termina um milésimo depois',{fim:ms(ate(8),1)}],['"a partir de agora" num trecho que só começa depois',{inicio:null}],['começo já passado num trecho que só começa depois',{inicio:'2027-02-01T03:00:00.000Z'}]]){
  nao((await c.alterar(null,8,{pessoa:CARLA,...certo,...x})).r,'CONFLITO',MUDOU,'alterar, '+caso);nao((await c.registrar(6,8,{pessoa:CARLA,...certo,...x})).r,'CONFLITO',MUDOU,'registrar, '+caso);}
 assert.deepEqual(await retrato(c),antes);
 ok((await c.registrar(6,8,{pessoa:CARLA,...certo})).r,'o trecho certo');
});

// ---- Sem ninguém mexendo no meio ----
test('[controle] sem mudança no meio, a pessoa recebe o que a janela disse, na primeira ou na segunda; com as duas cobertas, nada é pedido',async t=>{
 for(const [cen,chefia,de,fim] of [[{},'primeira',3,5],[{primeira:[BRUNO,3,5],segunda:null},'segunda',6,8]]){
  const c=await renovada(t,cen),j=await novoAfastamento(c);assert.ok(j.previa().includes(`Carla Fictícia substitui a chefia ${entre(de,fim)}.`));const x=await j.salvar();ok(x.r,chefia);assert.equal(x.recado,'Afastamento registrado.');await gravouIgual(c,x,c[chefia],das(de),ate(fim));
  const dentro=chefia==='primeira'?4:7;assert.deepEqual(await naLinhaDoTempo(c,CARLA,{[dentro]:aoMeioDia(dentro),depois:ate(fim)}),{[dentro]:'SUBSTITUTA',depois:FORA_DA_CHEFIA});
 }
 const d=await renovada(t,{primeira:[DAVI,3,5]}),j=await novoAfastamento(d);assert.doesNotMatch(j.html(),/name="substituta"/);const antes=(await retrato(d)).ate_chefias,x=await j.salvar();ok(x.r);assert.equal(x.dados.substituicao,null);assert.deepEqual((await retrato(d)).ate_chefias,antes);assert.equal((await d.afastamento(x.dados.id)).substituicao_id,d.subPrimeira);
});

// ---- Conflito, nova confirmação e repetição ----
test('AUD-1A04-01: a janela recusada diz o que mudou, pede outra escolha e só então Carla assume, de 06 a 08/03, até a virada para 09/03',async t=>{
 const c=await renovada(t),j=await novoAfastamento(c);j.preencher({cobertura:PESSOA[DAVI]});await inverterCobertura(c);const {recado,exec:primeira}=await recusada(c,j,EXIGE);
 assert.equal(recado,`Nada foi salvo. O período a cobrir na chefia mudou enquanto esta janela estava aberta. A indicação de Carla Fictícia, ${entre(3,5)}, não serve mais e foi retirada. Agora falta quem fique na chefia ${entre(6,8)}. Escolha a pessoa e confirme de novo.`);
 // A escolha saiu; pessoa, datas e quem cobre a fila ficaram. Nada foi enviado sozinho.
 assert.deepEqual(j.s.janela.campos,{pessoa:PESSOA.TITULAR,inicio:dia(3),fim:dia(8),cobertura:PESSOA[DAVI]});assert.match(j.html(),/<select name="substituta"[^>]*required><option value="" selected/);assert.doesNotMatch(j.previa(),/substitui a chefia/);
 assert.equal(j.aviso().includes(`De ${br(6)} a ${br(8)}, ninguém substitui a chefia: escolha quem fica. De ${br(3)} a ${br(5)}, já há a substituição de Davi Fictício.`),true,j.aviso());assert.equal((await um(c.db,"SELECT count(*) AS n FROM aud_eventos WHERE operacao_codigo='ATE.AFASTAMENTO.GRAVAR'")).n,1);
 // Escolha e confirmação conscientes. A resposta se perde: confirmar de novo recupera o recibo, sem dar a função outra vez.
 j.preencher({substituta:PESSOA[CARLA]});assert.ok(j.previa().includes(`Carla Fictícia substitui a chefia ${entre(6,8)}.`));j.rede.perderResposta=true;const x=await j.salvar();ok(x.r);assert.notEqual(x.exec,primeira);assert.equal(x.recado,MENSAGENS.TRANSPORTE);
 const gravado=await retrato(c),y=await j.salvar();assert.deepEqual([y.r.resposta,y.exec,y.r.resultado],['REPETICAO',x.exec,x.r.resultado]);assert.deepEqual(y.dados,x.dados);assert.match(y.recado,/^Afastamento registrado\. A primeira tentativa já tinha entrado, então nada foi repetido\./);assert.deepEqual(await retrato(c),gravado,'nada em dobro');
 // Outra intenção não recupera esse recibo: nem outra pessoa, nem outra nomeação, nem outras datas.
 for(const outra of [{pessoa_id:PESSOA[BRUNO]},{titular_chefia_id:c.primeira},{inicio:das(7)},{fim:ate(7)}])nao(await c.op('ATE.AFASTAMENTO.GRAVAR','TITULAR',{...x.dados,substituicao:{...x.dados.substituicao,...outra}},x.exec),'RECUSADO','CONTEUDO_DIVERGENTE',JSON.stringify(outra));assert.deepEqual(await retrato(c),gravado);
 await gravouIgual(c,x,c.segunda,das(6),ate(8));await semSobreposicao(c);assert.equal((await um(c.db,"SELECT count(*) AS n FROM ate_chefias WHERE pessoa_id=?1",PESSOA[CARLA])).n,1);
 assert.deepEqual((await sql(c.db,'SELECT registro,acao,papel FROM ate_historico WHERE execucao_id=?1 ORDER BY id',x.exec)).map(h=>Object.values(h).join(' ')),['SUBSTITUICAO INCLUIU TITULAR','AFASTAMENTO INCLUIU TITULAR']);
 const antes=n=>new Date(Date.parse(n)-1).toISOString();
 assert.deepEqual(await naLinhaDoTempo(c,CARLA,{'05/03 meio-dia':aoMeioDia(5),'05/03 último instante':antes(das(6)),'06/03 primeiro instante':das(6),'08/03 último instante':antes(ate(8)),'virada para 09/03':ate(8),'09/03 meio-dia':aoMeioDia(9)}),
  {'05/03 meio-dia':FORA_DA_CHEFIA,'05/03 último instante':FORA_DA_CHEFIA,'06/03 primeiro instante':'SUBSTITUTA','08/03 último instante':'SUBSTITUTA','virada para 09/03':FORA_DA_CHEFIA,'09/03 meio-dia':FORA_DA_CHEFIA});
 assert.deepEqual([...new Set((await sql(c.db,"SELECT papel FROM ate_historico WHERE registro='PARAMETRO' AND autor_pessoa_id=?1",PESSOA[CARLA])).map(h=>h.papel))],['SUBSTITUTA'],'o que Carla configurou ficou com o papel dela');
});
test('AUD-1A04-01: se a releitura também falha, a janela não diz que atualizou; confirmar de novo é recusado outra vez, e aí a lista vem',async t=>{
 const c=await renovada(t),j=await novoAfastamento(c);await mudarChefia(c,c.primeira,null,ate(4));j.antes=await retrato(c);j.rede.falharLeitura=true;
 const {recado}=await recusada(c,j,MUDOU);assert.doesNotMatch(recado,/foi atualizada|foi retirada|Agora falta/);assert.match(recado,/^Nada foi salvo\. O período a cobrir na chefia mudou enquanto esta janela estava aberta\..*Não foi possível atualizar a lista, então o que aparece aqui pode estar desatualizado\./);
 j.rede.falharLeitura=false;const de_novo=await recusada(c,j,MUDOU);assert.match(de_novo.recado,/foi retirada\. Agora falta quem fique na chefia de 03\/03\/2027 a 04\/03\/2027/);
});
test('AUD-1A04-01: a escolha que ainda serve fica; a da pessoa que não pode mais substituir sai',async t=>{
 // [parte de controle] A recusa é de outro campo: Carla continua escolhida, no mesmo período.
 const c=await renovada(t),j=await novoAfastamento(c);j.preencher({cobertura:PESSOA[DAVI]});const fora=c.novo();pronto(await c.op('ATE.AFASTAMENTO.GRAVAR','MESTRE',{acao:'REGISTRAR',id:fora,versao:0,unidade_id:G,pessoa_id:PESSOA[DAVI],inicio:das(4),fim:ate(4),cobertura_pessoa_id:null}),'Davi se afasta');
 const x=await recusada(c,j,'COBERTURA_AFASTADA');assert.equal(x.recado,MENSAGENS.COBERTURA_AFASTADA);assert.equal(j.s.janela.campos.substituta,PESSOA[CARLA]);j.preencher({cobertura:''});const y=await j.salvar();ok(y.r);await gravouIgual(c,y,c.primeira,das(3),ate(5));
 const d=await renovada(t),k=await novoAfastamento(d);await d.bloquear(CARLA);const z=await recusada(d,k,'BLOQUEIO_PESSOAL');assert.equal(z.recado,`${MENSAGENS.BLOQUEIO_PESSOAL} A indicação de Carla Fictícia foi retirada, porque a pessoa não pode mais substituir a chefia. Escolha outra e confirme de novo.`);assert.equal(k.s.janela.campos.substituta,undefined);
 k.preencher({substituta:PESSOA[DAVI]});ok((await k.salvar()).r,'com outra pessoa, sem fechar a janela');
});
test('AUD-1A04-01: a resposta se perde e a pessoa muda o período antes de tentar de novo: vale a primeira gravação, e a tela diz isso',async t=>{
 const c=await renovada(t),j=await novoAfastamento(c);j.rede.perderResposta=true;const x=await j.salvar();ok(x.r);const gravado=await retrato(c);j.preencher({fim:dia(7)});const y=await j.salvar();
 assert.notEqual(y.exec,x.exec);assert.equal(y.r.resposta,'CONFLITO');assert.deepEqual(await retrato(c),gravado);assert.equal(y.aberta,false);assert.equal(y.recado,'A primeira tentativa já tinha sido gravada, e é ela que vale. O que você mudou depois não foi salvo. Confira na lista.');await gravouIgual(c,x,c.primeira,das(3),ate(5));
});

// ---- Outro setor e outra chefia: a mesma falha por outro caminho ----
test('AUD-1A04-01, variação: a titular de dois setores perde um com a janela aberta; a indicação não vai para o outro setor',async t=>{
 for(const tipo of ['nova-substituicao','novo-afastamento']){
  const c=await renovada(t),S=SETOR.SEC;for(const p of ['TITULAR',CARLA])await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,'DOCENTE',?3,'EQUIPE','2026-12-01T00:00:00.000Z')").bind(c.novo(),PESSOA[p],S).run();
  pronto((await c.chefia('TITULAR',S)).r,'chefia do outro setor');const j=await janelaReal(c,tipo,null,'TITULAR');j.preencher(tipo==='novo-afastamento'?{pessoa:PESSOA.TITULAR,inicio:dia(3),fim:dia(5),substituta:PESSOA[CARLA]}:{pessoa:PESSOA[CARLA],inicio:dia(3),fim:dia(5)});
  for(const id of [c.primeira,c.segunda])pronto(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id,versao:(await c.linha(id)).versao}),'encerrar a chefia');
  const antes=await retrato(c),x=await j.salvar();assert.equal(x.r.resposta,'NEGADO',tipo);assert.equal(x.dados.unidade_id,G);assert.equal(j.s.dados.setor.id,S,'a página passou para o outro setor');
  // Confirmar de novo levaria a pessoa para o outro setor.
  const y=await j.salvar();assert.equal(y.dados,undefined,tipo+': nada mais é enviado por esta janela');assert.deepEqual(await retrato(c),antes);
  assert.match(j.html(),/Esta janela era de outro setor[\s\S]*Nada foi salvo/);assert.doesNotMatch(j.html(),/type="submit" form="ate-form"/);
 }
});
test('AUD-1A04-01, variação: a chefia passa a ser de outra pessoa com a janela Indicar substituição aberta; a escolha sai e a janela diz de quem é',async t=>{
 const c=await renovada(t,{segunda:null}),j=await janelaReal(c,'nova-substituicao');j.preencher({pessoa:PESSOA[CARLA],inicio:dia(3),fim:dia(4)});
 for(const id of [c.primeira,c.segunda])pronto(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id,versao:1}),'encerrar a chefia de Ana');const davi=await c.chefia(DAVI);pronto(davi.r,'Davi assume');
 const antes=await retrato(c),x=await j.salvar();nao(x.r,'CONFLITO','CHEFIA_INEXISTENTE');assert.deepEqual(await retrato(c),antes);assert.equal(j.s.janela.campos.pessoa,undefined,'a escolha era para a chefia de Ana');assert.deepEqual([j.campo('inicio').valor,j.campo('fim').valor],[dia(3),dia(4)]);
 assert.match(x.recado,/^A chefia deste setor já terminou\. A lista foi atualizada\. A chefia destas datas não é mais a que estava nesta janela, e a escolha de Carla Fictícia foi retirada\. A que aparece agora é a de Davi Fictício, desde 01\/03\/2027, sem data para terminar\. Confira, escolha a pessoa e confirme de novo\.$/);
 j.preencher({pessoa:PESSOA[CARLA]});const y=await j.salvar();ok(y.r);assert.equal((await c.linha(y.dados.id)).titular_chefia_id,davi.id);
});

// ---- As duas janelas de edição (pendência da rodada 235) ----
const EDICOES={
 'Mudar o afastamento':{tipo:'editar-afastamento',id:c=>c.fora,ler:c=>c.afastamento(c.fora),frase:(de,fim)=>`Ana Fictícia fica em afastamento ${entre(de,fim)}.`},
 'Mudar a substituição':{tipo:'editar-substituicao',id:c=>c.subPrimeira,ler:c=>c.linha(c.subPrimeira),frase:(de,fim)=>`Carla Fictícia passa a configurar os destinos, os prazos e os afastamentos do setor, ${entre(de,fim)}.`},
};
for(const [nome,{tipo,id,ler,frase}] of Object.entries(EDICOES))test(`${nome}: o período começa com a janela aberta; depois da recusa, o campo travado mostra o início gravado, e dá para corrigir e salvar sem fechar`,async t=>{
 const c=await renovada(t,tipo==='editar-afastamento'?{primeira:[CARLA,2,5],fora:[3,4]}:{primeira:[CARLA,3,5],segunda:null}),j=await janelaReal(c,tipo,id(c),'TITULAR');
 j.preencher({inicio:dia(4),fim:dia(5)});assert.deepEqual(j.campo('inicio'),{valor:dia(4),travado:false});assert.ok(j.previa().includes(frase(4,5)),j.previa());
 // No primeiro instante do período gravado, a data escolhida deixa de valer.
 await c.andar(das(3));const antes=await retrato(c),x=await j.salvar();nao(x.r,'CONFLITO','INICIO_JA_PASSOU');assert.equal(x.dados.inicio,das(4));assert.deepEqual(await retrato(c),antes);assert.equal(x.aberta,true);
 assert.deepEqual(j.campo('inicio'),{valor:dia(3),travado:true},'o início gravado, não o escolhido');assert.ok(j.previa().includes(frase(3,5)),j.previa());assert.deepEqual(j.campo('fim'),{valor:dia(5),travado:false},'o resto do que foi preenchido fica');assert.equal((await um(c.db,'SELECT count(*) AS n FROM aud_eventos WHERE execucao_id=?1',x.exec)).n,1,'nada foi enviado sozinho');
 assert.match(x.recado,/^O início escolhido não vale mais.*A lista foi atualizada\. Confira o período nesta janela e confirme de novo\.$/);
 j.preencher({fim:dia(4)});assert.ok(j.previa().includes(frase(3,4)));const y=await j.salvar();ok(y.r);assert.equal(y.dados.inicio,null);assert.equal(y.aberta,false);const l=await ler(c);assert.deepEqual([l.inicio_em,l.fim_em,l.versao],[das(3),ate(4),2]);
});
test('Mudar a substituição: a data escolhida passou, mas o período gravado ainda não começou: o campo continua livre, e a escolha fica à vista para corrigir',async t=>{
 const c=await renovada(t,{primeira:[CARLA,5,5],segunda:null}),j=await janelaReal(c,'editar-substituicao',c.subPrimeira);j.preencher({inicio:dia(4)});await c.andar(aoMeioDia(4));const x=await j.salvar();nao(x.r,'CONFLITO','INICIO_JA_PASSOU');assert.match(x.recado,/ou a data já passou/);
 assert.deepEqual(j.campo('inicio'),{valor:dia(4),travado:false});assert.match(j.html(),/name="inicio"[^>]*min="2027-03-05"/);j.preencher({inicio:dia(5)});const y=await j.salvar();ok(y.r);assert.equal((await c.linha(c.subPrimeira)).inicio_em,das(5));
});
test('[controle] nas duas janelas, com o período ainda programado, a data nova entra; em curso, dá para mudar só o fim',async t=>{
 const c=await renovada(t,{primeira:[CARLA,2,5],fora:[3,4]}),a=await janelaReal(c,'editar-afastamento',c.fora,'TITULAR');a.preencher({inicio:dia(4)});ok((await a.salvar()).r);assert.equal((await c.afastamento(c.fora)).inicio_em,das(4));
 const s=await janelaReal(c,'editar-substituicao',c.subPrimeira,'TITULAR');s.preencher({inicio:dia(3)});ok((await s.salvar()).r);assert.equal((await c.linha(c.subPrimeira)).inicio_em,das(3));
 await c.andar(aoMeioDia(4));const b=await janelaReal(c,'editar-afastamento',c.fora,'TITULAR');assert.deepEqual(b.campo('inicio'),{valor:dia(4),travado:true});b.preencher({fim:dia(5)});const x=await b.salvar();ok(x.r);assert.equal(x.dados.inicio,null);assert.equal((await c.afastamento(c.fora)).fim_em,ate(5));
});

test('CAR-R04: mestre em substituição indica pela aba e pelo afastamento, e a substituta comum não delega',async t=>{
 const c=await renovada(t,{primeira:['MESTRE',2,3],segunda:null});await c.andar(aoMeioDia(2));
 const j=await janelaReal(c,'nova-substituicao',null,'MESTRE');
 assert.equal(j.s.dados.papel,'SUBSTITUTA');assert.equal(j.s.meus.mestre,1);
 assert.match(j.html(),/data-ate="nova-substituicao"/);
 j.preencher({pessoa:PESSOA[CARLA],inicio:dia(4),fim:dia(5)});
 const x=await j.salvar();ok(x.r);assert.equal((await c.linha(x.dados.id)).titular_chefia_id,c.primeira);
 const a=await novoAfastamento(c,{de:6,fim:7,quem:'MESTRE'});
 assert.match(a.html(),/name="substituta"/);
 const y=await a.salvar();ok(y.r);await gravouIgual(c,y,c.segunda,das(6),ate(7));
 await c.andar(aoMeioDia(4));
 const k=await janelaReal(c,'novo-afastamento',null,CARLA);
 k.preencher({pessoa:PESSOA.TITULAR,inicio:dia(8),fim:dia(9)});
 assert.doesNotMatch(k.html(),/name="substituta"/);
 assert.equal((await c.substituir(c.segunda,DAVI,das(8),ate(9),CARLA)).r.resposta,'NEGADO');
});

// AUD-1A05: o mestre é titular hoje. A chefia seguinte é de Ana.
async function conferirPapel(c,x,papel,linhas=1){
 ok(x.r);
 const e=await um(c.db,'SELECT ator_pessoa_id,detalhe_json FROM aud_eventos WHERE execucao_id=?1',x.exec);
 assert.deepEqual([e.ator_pessoa_id,JSON.parse(e.detalhe_json).papel],[PESSOA.MESTRE,papel],x.dados.acao);
 const h=await sql(c.db,'SELECT autor_pessoa_id,papel FROM ate_historico WHERE execucao_id=?1',x.exec);
 assert.equal(h.length,linhas);
 for(const l of h)assert.deepEqual([l.autor_pessoa_id,l.papel],[PESSOA.MESTRE,papel],x.dados.acao);
}
test('AUD-1A05-01/02: mestre titular indica, muda, troca e encerra na próxima chefia de outra pessoa',async t=>{
 const c=await cenario1A(t),atual=await c.chefia('MESTRE',G,{fim:ate(5)}),outra=await c.chefia('TITULAR',G,{inicio:das(6)});
 pronto(atual.r,'mestre titular');pronto(outra.r,'próxima chefia');
 const pelaTela=async(tipo,id,campos,papel='MESTRE',linhas=1)=>{
  const j=await janelaReal(c,tipo,id);assert.equal(j.s.dados.papel,'TITULAR');
  j.preencher(campos);const x=await j.salvar();await conferirPapel(c,x,papel,linhas);return x.dados;
 };
 const a=await pelaTela('nova-substituicao',null,{pessoa:PESSOA.SUBST,inicio:dia(4),fim:dia(5)},'TITULAR');
 assert.equal(a.titular_chefia_id,atual.id);
 const b=await pelaTela('nova-substituicao',null,{pessoa:PESSOA.SERVIDORA,inicio:dia(6),fim:dia(8)});
 assert.equal(b.titular_chefia_id,outra.id);
 await pelaTela('editar-substituicao',b.id,{fim:dia(9)});
 const troca=await pelaTela('trocar-substituicao',b.id,{pessoa:PESSOA.SERVIDOR},'MESTRE',2);
 const l=await um(c.db,'SELECT * FROM ate_chefias WHERE id=?1',troca.nova_id);
 assert.deepEqual([l.titular_chefia_id,l.pessoa_id,l.fim_em],[outra.id,PESSOA.SERVIDOR,ate(9)]);
 await pelaTela('encerrar-substituicao',troca.nova_id,{});
});
test('AUD-1A05-01: a indicação junto com o afastamento da próxima titular usa a autoridade do mestre nos dois registros',async t=>{
 const c=await cenario1A(t);
 pronto((await c.chefia('MESTRE',G,{fim:ate(5)})).r,'mestre titular');
 const outra=await c.chefia('TITULAR',G,{inicio:das(6)});pronto(outra.r,'próxima chefia');
 const a=await janelaReal(c,'novo-afastamento');
 a.preencher({pessoa:PESSOA.TITULAR,inicio:dia(6),fim:dia(7),substituta:PESSOA.SERVIDORA});
 const x=await a.salvar();await conferirPapel(c,x,'MESTRE',2);
 assert.equal(x.dados.substituicao.titular_chefia_id,outra.id);
 const b=await janelaReal(c,'novo-afastamento');
 b.preencher({pessoa:PESSOA.TITULAR,inicio:dia(3),fim:dia(4)});
 const antes=await b.salvar();await conferirPapel(c,antes,'TITULAR');
 const j=await janelaReal(c,'editar-afastamento',antes.dados.id);
 j.preencher({inicio:dia(9),fim:dia(10),substituta:PESSOA.SUBST});
 await conferirPapel(c,await j.salvar(),'MESTRE',2);
});
