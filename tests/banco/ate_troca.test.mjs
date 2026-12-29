// Chamados, etapa 1A: afastamento da chefia com substituição sem efeito
// (CAR-R07 e CAR-R12, DIS-R04; correção CHAMADOS-COR-1A02, achado 01). Trocar
// quem substitui numa gravação só, com o afastamento preservado, e exigir
// cobertura que vale também nas datas novas. em(n) conta dias a partir de
// 01/03/2027, 12h UTC. As falhas de montagem dizem PREPARAÇÃO; as outras são
// do comportamento avaliado. No fim, a correção CHAMADOS-COR-1A03: a mesma pessoa
// em duas nomeações e o instante da troca em curso, também pela janela da tela.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1A,SETOR,PESSOA,EDITA_TUDO,em,sql,um,ENV_1A,INICIO} from './apoio/ate.mjs';
import {relogio} from './apoio/cenario.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
import {telaServicosDestinos,renderServicosDestinos} from '../../src/modules/servicos-destinos.js';
import {inicioDoDia,fimDoDia} from '../../src/ui/ate.js';
const G=SETOR.GRAD,BLOQUEIO={...EDITA_TUDO,'gerenciador-trancamento':0};
const ok=(r,m)=>{assert.equal(r.resposta,'SUCESSO',(m??'')+' '+JSON.stringify(r));return r.resultado;};
const nao=(r,resposta,motivo,m)=>assert.deepEqual([r.resposta,r.motivo],[resposta,motivo],(m??'')+' '+JSON.stringify(r));
const pronto=(r,m)=>assert.equal(r.resposta,'SUCESSO','PREPARAÇÃO: '+m+' '+JSON.stringify(r));

// Titular vigente, SUBST de em(2) a em(9), afastamento da titular de em(2) a
// em(4) e, depois disso, o bloqueio pessoal que tira o efeito da substituição.
async function montar(t,{substituta=[2,9],fora=[2,4],bloquear=true}={}){
 const c=await cenario1A(t);let agora=em(0);
 c.servico=criarServico({env:ENV_1A,db:c.db,agora:()=>agora});
 c.andar=async quando=>{agora=quando;await relogio(c.db,quando);};
 const ch=await c.chefia();pronto(ch.r,'titular');c.titular=ch.id;
 const s=await c.substituir(c.titular,'SUBST',em(substituta[0]),em(substituta[1]));pronto(s.r,'substituição');c.sub=s.id;
 c.afastar=async(ini,fim,x={},quem='MESTRE')=>{const id=c.novo();return {id,r:await c.op('ATE.AFASTAMENTO.GRAVAR',quem,{acao:'REGISTRAR',id,versao:0,unidade_id:G,pessoa_id:PESSOA.TITULAR,inicio:em(ini),fim:em(fim),cobertura_pessoa_id:null,...x})};};
 c.mudar=async(id,ini,fim,x={},quem='MESTRE')=>c.op('ATE.AFASTAMENTO.GRAVAR',quem,{acao:'ALTERAR',id,versao:(await c.afastamento(id)).versao,unidade_id:G,inicio:ini===null?null:em(ini),fim:em(fim),cobertura_pessoa_id:null,...x});
 c.afastamento=id=>um(c.db,'SELECT * FROM ate_afastamentos WHERE id=?1',id);
 c.linha=id=>um(c.db,'SELECT * FROM ate_chefias WHERE id=?1',id);
 // Como a administração vê a linha na tela, com o motivo de não valer.
 c.vista=async id=>(await c.op('ATE.CONFIG.CONSULTAR','MESTRE',{unidade_id:G})).resultado.chefias.find(x=>x.id===id);
 const a=await c.afastar(...fora);pronto(a.r,'afastamento');c.fora=a.id;
 if(bloquear){
  pronto(await c.regras({pessoa:PESSOA.SUBST},BLOQUEIO),'bloqueio');
  const l=await c.vista(c.sub);assert.equal(l.impedimento,'BLOQUEIO_PESSOAL','PREPARAÇÃO: a substituição ficou sem efeito');
 }
 assert.equal((await c.afastamento(c.fora)).substituicao_id,c.sub,'PREPARAÇÃO: o afastamento está ligado à substituição');
 return c;
}
// O que a tela tem na mão ao confirmar: a substituição, a versão e os afastamentos ligados a ela.
async function dadosDaTroca(c,pessoa,{sub=c.sub,inicio=null,fim,nova=c.novo(),setor=G,...x}={}){
 const l=await c.linha(sub);
 return {acao:'TROCAR',id:sub,versao:l.versao,unidade_id:setor,nova_id:nova,pessoa_id:PESSOA[pessoa],inicio,fim:fim??l.fim_em,afastamentos:await sql(c.db,'SELECT id,versao FROM ate_afastamentos WHERE substituicao_id=?1 AND fim_em>coalesce((SELECT agora FROM teste_relogio),?2) AND fim_em>inicio_em',sub,em(0)),...x};
}
const trocar=async(c,pessoa='SERVIDORA',o={},quem='MESTRE',exec=c.novo())=>{const dados=await dadosDaTroca(c,pessoa,o);return {nova:dados.nova_id,dados,exec,r:await c.op('ATE.CHEFIA.SUBSTITUIR',quem,dados,exec)};};
const TABELAS=['ate_chefias','ate_afastamentos','ate_historico'];
const retrato=async c=>{const f={};for(const t of TABELAS)f[t]=await sql(c.db,`SELECT * FROM ${t} ORDER BY id`);f.trilha=(await um(c.db,'SELECT count(*) AS n FROM aud_alteracoes')).n;return f;};
// Quem substitui a chefia, no papel e de fato, num instante.
const configura=async(c,quem)=>(await c.op('ATE.CONFIG.CONSULTAR',quem,{unidade_id:G})).resposta==='SUCESSO';
const semSobreposicao=async c=>assert.deepEqual(await sql(c.db,"SELECT a.id FROM ate_chefias AS a JOIN ate_chefias AS b ON b.unidade_id=a.unidade_id AND b.papel=a.papel AND b.id<>a.id WHERE a.papel='SUBSTITUTA' AND a.fim_em>a.inicio_em AND b.fim_em>b.inicio_em AND a.inicio_em<b.fim_em AND b.inicio_em<a.fim_em"),[],'uma substituta por vez');

// ---- As duas reproduções do mandato, em cenários independentes ----
for(const quem of ['MESTRE','TITULAR'])test(`COR-1A02-01, reprodução 1 (${quem}): com a substituta bloqueada, dá para colocar outra pessoa numa gravação só, sem desfazer o afastamento`,async t=>{
 const c=await montar(t),antes=await c.afastamento(c.fora),regras=await um(c.db,'SELECT regras_json FROM ace_portal_acessos WHERE pessoa_id=?1',PESSOA.SUBST);
 // Os caminhos separados continuam recusados: cada um deixaria sobreposição ou um período descoberto.
 nao(await c.mudar(c.fora,2,4,{substituicao:{id:c.novo(),pessoa_id:PESSOA.SERVIDORA}},quem),'CONFLITO','SUBSTITUICAO_JA_EXISTE');
 nao(await c.op('ATE.CHEFIA.SUBSTITUIR',quem,{acao:'ENCERRAR',id:c.sub,versao:1,unidade_id:G}),'CONFLITO','AFASTAMENTO_DEPENDE');
 nao((await c.substituir(c.titular,'SERVIDORA',em(2),em(4),quem)).r,'CONFLITO','SUBSTITUICAO_JA_EXISTE');
 const {r,nova}=await trocar(c,'SERVIDORA',{},quem);assert.deepEqual(ok(r,'a troca precisa ser possível'),{id:c.sub,versao:2});
 const velha=await c.linha(c.sub),entrou=await c.linha(nova),depois=await c.afastamento(c.fora);
 assert.deepEqual([velha.inicio_em,velha.fim_em,velha.encerrada_em,velha.encerrada_por_pessoa_id],[em(2),em(2),em(0),PESSOA[quem]],'a anterior nem começa');
 assert.deepEqual([entrou.pessoa_id,entrou.titular_chefia_id,entrou.inicio_em,entrou.fim_em,entrou.concedida_por_pessoa_id,entrou.versao],[PESSOA.SERVIDORA,c.titular,em(2),em(9),PESSOA[quem],1],'a nova cobre todo o período que faltava');
 assert.deepEqual(depois,{...antes,substituicao_id:nova,versao:2},'o afastamento é o mesmo, com outra cobertura');
 assert.deepEqual(await um(c.db,'SELECT regras_json FROM ace_portal_acessos WHERE pessoa_id=?1',PESSOA.SUBST),regras,'o bloqueio não muda');
 await semSobreposicao(c);assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});
test('COR-1A02-01, reprodução 2: mudar o afastamento para um período novo exige cobertura que vale, como no registro',async t=>{
 const c=await montar(t);
 nao((await c.afastar(6,8)).r,'CONFLITO','AFASTAMENTO_EXIGE_SUBSTITUICAO','registrar outro');
 const antes=await retrato(c);
 for(const [caso,ini,fim] of [['deslocar',6,8],['ampliar o fim',2,5],['antecipar o início',1,4],['poucos milésimos a mais',2,4+3/86400000]]){
  nao(await c.mudar(c.fora,ini,fim),'CONFLITO','AFASTAMENTO_EXIGE_SUBSTITUICAO',caso);
  assert.deepEqual(await retrato(c),antes,caso+': nada gravado');
 }
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM aud_eventos WHERE operacao_codigo='ATE.AFASTAMENTO.GRAVAR' AND resultado='CONFLITO' AND motivo_codigo='AFASTAMENTO_EXIGE_SUBSTITUICAO'")).n,5,'cada recusa fica na auditoria');
});

// ---- Datas do afastamento ----
test('COR-1A02-01: com cobertura regular, as mesmas edições de datas funcionam; depois da troca também',async t=>{
 const c=await montar(t,{bloquear:false});
 ok(await c.mudar(c.fora,6,8),'deslocar');ok(await c.mudar(c.fora,3,9),'ampliar');ok(await c.mudar(c.fora,2,4),'voltar');
 nao(await c.mudar(c.fora,2,10),'CONFLITO','AFASTAMENTO_EXIGE_SUBSTITUICAO','a substituição cobre só uma parte');
 const d=await montar(t);nao(await d.mudar(d.fora,6,8),'CONFLITO','AFASTAMENTO_EXIGE_SUBSTITUICAO');const {r,nova}=await trocar(d);ok(r);ok(await d.mudar(d.fora,6,8),'com a pessoa nova');assert.equal((await d.afastamento(d.fora)).substituicao_id,nova);
});
test('COR-1A02-01: o afastamento já gravado continua valendo com a substituta bloqueada, e aceita redução, outra pessoa na fila e encerramento',async t=>{
 const c=await montar(t);
 ok(await c.mudar(c.fora,2,4,{cobertura_pessoa_id:PESSOA.SERVIDOR}),'só quem cobre a fila');
 ok(await c.mudar(c.fora,3,4),'começar depois');ok(await c.mudar(c.fora,null,3.5),'terminar antes');
 assert.equal((await c.afastamento(c.fora)).substituicao_id,c.sub,'quem cobre a fila não é quem substitui a chefia');
 // Reduzir e depois voltar às datas de antes já é ampliar.
 nao(await c.mudar(c.fora,2,4),'CONFLITO','AFASTAMENTO_EXIGE_SUBSTITUICAO');
 // Em curso: o que já passou não conta, e o fim só diminui.
 await c.andar(em(3.2));ok(await c.mudar(c.fora,null,3.4));nao(await c.mudar(c.fora,null,3.6),'CONFLITO','AFASTAMENTO_EXIGE_SUBSTITUICAO');
 ok(await c.op('ATE.AFASTAMENTO.GRAVAR','MESTRE',{acao:'ENCERRAR',id:c.fora,versao:(await c.afastamento(c.fora)).versao,unidade_id:G}));
 // Sem afastamento em aberto, a substituição impedida pode ser encerrada.
 ok(await c.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',{acao:'ENCERRAR',id:c.sub,versao:1,unidade_id:G}));
});
test('COR-1A02-01: cobertura que vale é a mesma ideia em todo lugar: sem vínculo ou com acesso dos dois lados do BUSP também não cobre período novo',async t=>{
 const semVinculo=c=>c.db.prepare("UPDATE pes_vinculos SET encerrado_em='2027-02-28',motivo_encerramento='Saída fictícia' WHERE pessoa_id=?1").bind(PESSOA.SUBST).run();
 // A operação de permissões recusaria: a regra entra direto, como dado que já estava errado.
 const doisLados=c=>c.db.prepare('INSERT INTO ace_portal_acessos(id,pessoa_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES(?1,?2,?3,?4,?5)').bind(c.novo(),PESSOA.SUBST,JSON.stringify({...EDITA_TUDO,'painel-financeiro':1}),INICIO,PESSOA.MESTRE).run();
 for(const [impedir,motivo] of [[semVinculo,'SEM_VINCULO'],[doisLados,'FUNCOES_INCOMPATIVEIS']]){
  const c=await montar(t,{bloquear:false});await impedir(c);assert.equal((await c.vista(c.sub)).impedimento,motivo,'PREPARAÇÃO: '+motivo);
  nao((await c.afastar(6,8)).r,'CONFLITO','AFASTAMENTO_EXIGE_SUBSTITUICAO',motivo);nao(await c.mudar(c.fora,2,5),'CONFLITO','AFASTAMENTO_EXIGE_SUBSTITUICAO',motivo);
  ok(await c.mudar(c.fora,2,3),motivo+': reduzir');ok((await trocar(c)).r,motivo+': trocar');ok(await c.mudar(c.fora,2,5),motivo+': com a pessoa nova');
 }
});

// ---- A troca no tempo ----
test('COR-1A02-01: troca programada: cada pessoa vale só no seu intervalo, e desbloquear depois não devolve a anterior',async t=>{
 const c=await montar(t),{r,nova}=await trocar(c);ok(r);
 for(const [quando,substitui] of [[new Date(Date.parse(em(2))-1).toISOString(),false],[em(2),true],[new Date(Date.parse(em(9))-1).toISOString(),true],[em(9),false]]){
  await c.andar(quando);assert.deepEqual([await configura(c,'SERVIDORA'),await configura(c,'SUBST'),await configura(c,'TITULAR')],[substitui,false,true],quando);
 }
 await c.andar(em(3));ok(await c.regras({pessoa:PESSOA.SUBST},EDITA_TUDO),'bloqueio retirado');
 assert.deepEqual([await configura(c,'SERVIDORA'),await configura(c,'SUBST')],[true,false],'uma autoridade só');await semSobreposicao(c);
 assert.deepEqual((await sql(c.db,"SELECT id FROM ate_chefias WHERE papel='SUBSTITUTA' AND inicio_em<=?1 AND ?1<fim_em",em(3))).map(x=>x.id),[nova]);
});
test('COR-1A02-01: troca em curso: a nova assume do instante da gravação em diante; o que já passou, com autoria e datas, fica como estava',async t=>{
 const c=await montar(t,{bloquear:false});await c.andar(em(2.5));
 // Antes do bloqueio, quem substituía chegou a configurar.
 ok(await c.op('ATE.PARAMETRO.GRAVAR','SUBST',{unidade_id:G,itens:[{id:c.novo(),parametro:'PRAZO_SETOR',valor:9,versao:0}]}));
 ok(await c.regras({pessoa:PESSOA.SUBST},BLOQUEIO));const fora=await c.afastamento(c.fora),historico=await sql(c.db,'SELECT * FROM ate_historico ORDER BY id');
 await c.andar(em(3));const {r,nova}=await trocar(c);ok(r);
 const velha=await c.linha(c.sub),entrou=await c.linha(nova);
 assert.deepEqual([velha.pessoa_id,velha.inicio_em,velha.fim_em,velha.concedida_por_pessoa_id],[PESSOA.SUBST,em(2),em(3),PESSOA.TITULAR],'a anterior termina agora, sem reescrever o que houve');
 assert.deepEqual([entrou.inicio_em,entrou.fim_em],[em(3),em(9)]);
 assert.deepEqual(await c.afastamento(c.fora),{...fora,substituicao_id:nova,versao:fora.versao+1},'datas, registro e autoria do afastamento não mudam');
 assert.deepEqual((await sql(c.db,'SELECT * FROM ate_historico ORDER BY id')).slice(0,historico.length),historico,'o histórico só cresce');
 assert.deepEqual([await configura(c,'SERVIDORA'),await configura(c,'SUBST')],[true,false]);
 ok(await c.op('ATE.PARAMETRO.GRAVAR','SERVIDORA',{unidade_id:G,itens:[{id:c.novo(),parametro:'PRAZO_SETOR',valor:8,versao:1}]}),'a nova configura');
 assert.deepEqual((await sql(c.db,"SELECT autor_pessoa_id,papel FROM ate_historico WHERE registro='PARAMETRO' ORDER BY id")).map(x=>Object.values(x)),[[PESSOA.SUBST,'SUBSTITUTA'],[PESSOA.SERVIDORA,'SUBSTITUTA']]);
});
test('COR-1A02-01: a troca fica inteira no histórico, na trilha e na auditoria, com o papel de quem trocou',async t=>{
 const c=await montar(t),{r,nova,exec}=await trocar(c,'SERVIDORA',{},'TITULAR');ok(r);
 const h=(await sql(c.db,'SELECT * FROM ate_historico WHERE execucao_id=?1 ORDER BY id',exec)).map(x=>({registro:x.registro,id:x.registro_id,acao:x.acao,papel:x.papel,autor:x.autor_pessoa_id,pessoa:x.pessoa_id,anterior:JSON.parse(x.anterior_json),novo:JSON.parse(x.novo_json)}));
 const autor={papel:'TITULAR',autor:PESSOA.TITULAR},cargo=(pessoa,fim)=>({setor:G,pessoa:PESSOA[pessoa],nome:null,inicio:em(2),fim:em(fim)}),ausencia=substituicao=>({pessoa:PESSOA.TITULAR,inicio:em(2),fim:em(4),cobertura:null,substituicao});
 assert.deepEqual(h,[
  {registro:'SUBSTITUICAO',id:c.sub,acao:'ENCERROU',...autor,pessoa:PESSOA.SUBST,anterior:cargo('SUBST',9),novo:cargo('SUBST',2)},
  {registro:'SUBSTITUICAO',id:nova,acao:'INCLUIU',...autor,pessoa:PESSOA.SERVIDORA,anterior:null,novo:cargo('SERVIDORA',9)},
  {registro:'AFASTAMENTO',id:c.fora,acao:'ALTEROU',...autor,pessoa:PESSOA.TITULAR,anterior:ausencia(c.sub),novo:ausencia(nova)},
 ]);
 const e=await um(c.db,'SELECT * FROM aud_eventos WHERE execucao_id=?1',exec);assert.deepEqual([e.operacao_codigo,e.resultado,e.entidade_tabela,e.entidade_id,JSON.parse(e.detalhe_json)],['ATE.CHEFIA.SUBSTITUIR','SUCESSO','ate_chefias',c.sub,{papel:'TITULAR',acao:'TROCAR',setor:G}]);
 const trilha=(await sql(c.db,'SELECT tabela,registro_id,campo,valor_anterior,valor_novo FROM aud_alteracoes WHERE evento_seq=?1 ORDER BY id',e.seq)).map(x=>Object.values(x));
 assert.ok(trilha.some(x=>x[0]==='ate_afastamentos'&&x[1]===c.fora&&x[2]==='substituicao_id'),JSON.stringify(trilha));assert.ok(trilha.some(x=>x[0]==='ate_chefias'&&x[1]===c.sub&&x[2]==='fim_em'));assert.ok(trilha.some(x=>x[1]===nova&&x[2]==='pessoa_id'));
});

// ---- Quem pode entrar e quem pode trocar ----
test('COR-1A02-01: pessoa impedida, fora do setor, afastada, incompatível, a mesma ou a própria titular não entram, e nada muda',async t=>{
 const c=await montar(t);
 pronto(await c.regras({pessoa:PESSOA.SERVIDOR},{...EDITA_TUDO,'gerenciador-exclusao':0}),'outro bloqueio');
 pronto(await c.op('ATE.AFASTAMENTO.GRAVAR','MESTRE',{acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:G,pessoa_id:PESSOA.SERVIDORA,inicio:em(8),fim:em(12),cobertura_pessoa_id:null}),'afastamento da servidora');
 const antes=await retrato(c);
 for(const [pessoa,motivo] of [['SERVIDOR','BLOQUEIO_PESSOAL'],['SERVIDORA','PESSOA_AFASTADA'],['CONTADORA','PESSOA_FORA_DO_SETOR'],['SUBST','SUBSTITUTA_NAO_MUDOU'],['TITULAR','SUBSTITUTA_E_A_TITULAR']]){nao((await trocar(c,pessoa)).r,'CONFLITO',motivo,pessoa);assert.deepEqual(await retrato(c),antes,pessoa);}
 nao((await trocar(c,'SERVIDORA',{pessoa_id:c.novo()})).r,'CONFLITO','PESSOA_INEXISTENTE');assert.deepEqual(await retrato(c),antes);
 // Com o menu do outro lado da 2ª via do BUSP; e sem nenhuma edição no setor.
 await c.db.prepare('INSERT INTO ace_portal_acessos(id,pessoa_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES(?1,?2,?3,?4,?5)').bind(c.novo(),PESSOA.SERVIDORA,JSON.stringify({...EDITA_TUDO,'painel-financeiro':1}),INICIO,PESSOA.MESTRE).run();
 nao((await trocar(c,'SERVIDORA',{fim:em(7)})).r,'CONFLITO','FUNCOES_INCOMPATIVEIS');
 await c.db.prepare('UPDATE ace_portal_acessos SET regras_json=?1 WHERE pessoa_id=?2').bind(JSON.stringify(Object.fromEntries(Object.keys(EDITA_TUDO).map(k=>[k,1]))),PESSOA.SERVIDORA).run();
 nao((await trocar(c,'SERVIDORA',{fim:em(7)})).r,'CONFLITO','PESSOA_SEM_ACESSO');
 assert.deepEqual(await retrato(c),antes);
 // Antes do afastamento dela, com o acesso em ordem, a mesma pessoa serve.
 await c.db.prepare('DELETE FROM ace_portal_acessos WHERE pessoa_id=?1').bind(PESSOA.SERVIDORA).run();ok((await trocar(c,'SERVIDORA',{fim:em(7)})).r);
});
test('COR-1A02-01: só a própria chefia em exercício ou o mestre troca; quem substitui, quem é do setor e a chefia de outro setor não',async t=>{
 const c=await montar(t,{bloquear:false}),antes=await retrato(c);await c.andar(em(3));
 nao((await trocar(c,'SERVIDORA',{},'SUBST')).r,'NEGADO','SUBSTITUTA_NAO_DELEGA');nao((await trocar(c,'SERVIDORA',{},'SERVIDOR')).r,'NEGADO','SEM_CARGO_NO_SETOR');nao((await trocar(c,'SERVIDORA',{},'SETOR')).r,'NEGADO','CONTA_DE_SETOR');
 const outra=await c.chefia('DOCENTE',SETOR.SEC);pronto(outra.r,'chefia de outro setor');const com=await sql(c.db,'SELECT * FROM ate_chefias WHERE unidade_id=?1 ORDER BY id',G);
 nao((await trocar(c,'SERVIDORA',{},'DOCENTE')).r,'NEGADO','SEM_CARGO_NO_SETOR');
 nao((await trocar(c,'SERVIDORA',{setor:SETOR.SEC},'DOCENTE')).r,'CONFLITO','CARGO_INEXISTENTE','a substituição é de outro setor');
 assert.deepEqual(await sql(c.db,'SELECT * FROM ate_chefias WHERE unidade_id=?1 ORDER BY id',G),com);assert.deepEqual(await sql(c.db,'SELECT * FROM ate_afastamentos'),antes.ate_afastamentos);
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM aud_eventos WHERE operacao_codigo='ACE.ACESSO.NEGAR' AND motivo_codigo IN ('SUBSTITUTA_NAO_DELEGA','SEM_CARGO_NO_SETOR','CONTA_DE_SETOR')")).n,4,'as recusas ficam na auditoria');
});
test('COR-1A02-01: troca com campos errados não chega ao banco',async t=>{
 const c=await montar(t),d=await dadosDaTroca(c,'SERVIDORA'),um1=d.afastamentos[0];
 for(const x of [{nova_id:c.sub},{fim:null},{fim:'amanhã'},{inicio:'x'},{versao:0},{afastamentos:undefined},{afastamentos:'x'},{afastamentos:[um1,um1]},{afastamentos:[{...um1,extra:1}]},{afastamentos:[{id:um1.id}]},{titular_chefia_id:c.titular}])nao(await c.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',{...d,...x}),'RECUSADO','CAMPO_INVALIDO',JSON.stringify(x));
 nao(await c.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',{...d,nova_id:'x'}),'RECUSADO','UUID_INVALIDO');
});

// ---- Período maior que o afastamento e indicação compartilhada ----
test('COR-1A02-01: a substituição que sustenta mais de um afastamento passa inteira, e os que já terminaram continuam ligados à anterior',async t=>{
 const c=await montar(t,{bloquear:false});const [x,y]=[await c.afastar(5,6),await c.afastar(7,8)];pronto(x.r,'segundo');pronto(y.r,'terceiro');
 pronto(await c.regras({pessoa:PESSOA.SUBST},BLOQUEIO),'bloqueio');await c.andar(em(5.5));
 const passado=await c.afastamento(c.fora);
 // A tela não viu todos os afastamentos, ou viu um deles em outra versão: a pessoa confere de novo.
 const d=await dadosDaTroca(c,'SERVIDORA');assert.equal(d.afastamentos.length,2);
 for(const afastamentos of [[],d.afastamentos.slice(0,1),[d.afastamentos[0],{id:c.novo(),versao:1}],d.afastamentos.map(a=>({...a,versao:a.versao+1})),[...d.afastamentos,{id:c.fora,versao:1}]])nao(await c.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',{...d,afastamentos}),'CONFLITO','VERSAO_SUPERADA');
 // Um período menor não pode descobrir nenhum deles.
 const antes=await retrato(c);
 for(const [caso,datas] of [['termina antes do terceiro',{fim:em(7)}],['corta o meio dele',{fim:em(7.5)}],['começa depois de agora, com o segundo em curso',{inicio:em(5.7)}]]){nao((await trocar(c,'SERVIDORA',datas)).r,'CONFLITO','AFASTAMENTO_DEPENDE',caso);assert.deepEqual(await retrato(c),antes,caso);}
 // O trecho sem afastamento pode ficar de fora, porque a pessoa escolheu a data.
 const {r,nova}=await trocar(c,'SERVIDORA',{fim:em(8)});ok(r);
 assert.deepEqual([(await c.linha(nova)).inicio_em,(await c.linha(nova)).fim_em],[em(5.5),em(8)]);
 for(const id of [x.id,y.id])assert.equal((await c.afastamento(id)).substituicao_id,nova);assert.deepEqual(await c.afastamento(c.fora),passado,'o que terminou não muda');
 await c.andar(em(8));assert.equal(await configura(c,'SERVIDORA'),false);assert.equal(await configura(c,'TITULAR'),true);
});
test('COR-1A02-01: a troca pode mudar o período, dentro da chefia e sem bater em outra substituição',async t=>{
 const c=await montar(t);const outra=await c.substituir(c.titular,'SERVIDOR',em(12),em(14));pronto(outra.r,'outra substituição');
 for(const [caso,datas,motivo] of [['bate na seguinte',{fim:em(13)},'SUBSTITUICAO_JA_EXISTE'],['começa no passado',{inicio:em(-1)},'INICIO_RETROATIVO'],['termina antes de começar',{inicio:em(5),fim:em(4)},'AFASTAMENTO_DEPENDE']])nao((await trocar(c,'SERVIDORA',datas)).r,'CONFLITO',motivo,caso);
 const {r,nova}=await trocar(c,'SERVIDORA',{inicio:em(1),fim:em(12)});ok(r,'encosta na seguinte');assert.deepEqual([(await c.linha(nova)).inicio_em,(await c.linha(nova)).fim_em],[em(1),em(12)]);
 ok(await c.mudar(c.fora,2,11),'e o afastamento já pode crescer');await semSobreposicao(c);
 // Fora do período da chefia não vale.
 const d=await montar(t);ok(await d.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ALTERAR',id:d.titular,versao:1,nome_exibido:'Chefia fictícia',inicio:null,fim:em(10)}));nao((await trocar(d,'SERVIDORA',{fim:em(11)})).r,'CONFLITO','FORA_DO_PERIODO_DA_CHEFIA');ok((await trocar(d)).r);
});
test('COR-1A02-01: o afastamento de quem chefia dois setores também segura a substituição do setor em que não foi registrado',async t=>{
 const c=await montar(t,{bloquear:false}),S=SETOR.SEC;
 for(const p of ['TITULAR','SERVIDORA','SERVIDOR'])await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,'DOCENTE',?3,'EQUIPE',?4)").bind(c.novo(),PESSOA[p],S,INICIO).run();
 pronto(await c.op('ATE.AFASTAMENTO.GRAVAR','MESTRE',{acao:'ENCERRAR',id:c.fora,versao:1,unidade_id:G}),'recomeçar');
 const ch=await c.chefia('TITULAR',S);pronto(ch.r,'segunda chefia');
 nao((await c.afastar(2,4)).r,'CONFLITO','AFASTAMENTO_EXIGE_SUBSTITUICAO','falta o outro setor');
 const s=await c.substituir(ch.id,'SERVIDORA',em(1),em(6),'MESTRE',S);pronto(s.r,'substituição do segundo setor');const a=await c.afastar(2,4);pronto(a.r,'afastamento registrado na Graduação');
 nao(await c.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',{acao:'ENCERRAR',id:s.id,versao:1,unidade_id:S}),'CONFLITO','AFASTAMENTO_DEPENDE','encerrar');
 nao(await c.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',{acao:'ALTERAR',id:s.id,versao:1,unidade_id:S,inicio:null,fim:em(3)}),'CONFLITO','AFASTAMENTO_DEPENDE','encurtar');
 nao((await trocar(c,'SERVIDOR',{sub:s.id,setor:S,fim:em(3)})).r,'CONFLITO','AFASTAMENTO_DEPENDE','trocar com período menor');
 const {r,nova}=await trocar(c,'SERVIDOR',{sub:s.id,setor:S,fim:em(4)});ok(r);assert.equal((await c.linha(nova)).pessoa_id,PESSOA.SERVIDOR);
 assert.deepEqual([(await c.afastamento(a.id)).substituicao_id,(await c.afastamento(a.id)).versao],[c.sub,1],'a ligação é com a substituição do setor em que foi registrado');
});

// ---- Concorrência, falha e repetição ----
test('COR-1A02-01 em paralelo: de duas trocas simultâneas, só uma vence',async t=>{
 const c=await montar(t);let atual=c.sub;
 for(let i=0;i<4;i++){
  const [p,q]=i%2?['SERVIDORA','SERVIDOR']:['SERVIDOR','MESTRE'],pares=[await dadosDaTroca(c,p,{sub:atual}),await dadosDaTroca(c,q,{sub:atual})];
  const r=await Promise.all(pares.map((d,k)=>c.op('ATE.CHEFIA.SUBSTITUIR',k?'TITULAR':'MESTRE',d)));
  assert.deepEqual(r.map(x=>x.resposta).sort(),['CONFLITO','SUCESSO']);assert.equal(r.find(x=>x.resposta==='CONFLITO').motivo,'VERSAO_SUPERADA');
  atual=pares[r.findIndex(x=>x.resposta==='SUCESSO')].nova_id;assert.equal((await c.afastamento(c.fora)).substituicao_id,atual);await semSobreposicao(c);
 }
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM ate_chefias WHERE papel='SUBSTITUTA'")).n,5);assert.equal((await c.afastamento(c.fora)).versao,5);
});
test('COR-1A02-01: o que valia ao preparar é conferido de novo ao gravar: pessoa, afastamento, substituição e quem troca',async t=>{
 const casos={
  'a pessoa foi bloqueada':[async c=>ok(await c.regras({pessoa:PESSOA.SERVIDORA},{...EDITA_TUDO,'gerenciador-habilitacoes':0})),'CONFLITO','BLOQUEIO_PESSOAL'],
  'a pessoa saiu do setor':[c=>c.db.prepare("UPDATE pes_vinculos SET encerrado_em='2027-02-28',motivo_encerramento='Saída fictícia' WHERE pessoa_id=?1").bind(PESSOA.SERVIDORA).run(),'CONFLITO','PESSOA_FORA_DO_SETOR'],
  'a pessoa vai se afastar':[async c=>ok(await c.op('ATE.AFASTAMENTO.GRAVAR','MESTRE',{acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:G,pessoa_id:PESSOA.SERVIDORA,inicio:em(3),fim:em(5),cobertura_pessoa_id:null})),'CONFLITO','PESSOA_AFASTADA'],
  'o afastamento mudou':[async c=>ok(await c.mudar(c.fora,2,3)),'CONFLITO','VERSAO_SUPERADA'],
  'outra troca entrou antes':[async c=>ok((await trocar(c,'SERVIDOR')).r),'CONFLITO','VERSAO_SUPERADA'],
  'a chefia terminou':[async c=>ok(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id:c.titular,versao:1})),'NEGADO','SEM_CARGO_NO_SETOR'],
 };
 for(const [caso,[mudanca,resposta,motivo]] of Object.entries(casos)){
  const c=await montar(t),dados=await dadosDaTroca(c,'SERVIDORA'),p=await c.servico.preparar('ATE.CHEFIA.SUBSTITUIR',{identidade:c.conta.TITULAR,execucao_id:c.novo(),dados});assert.ok(p.plano,caso+' '+JSON.stringify(p));
  await mudanca(c);const antes=await retrato(c);nao(await c.servico.executar(p.plano),resposta,motivo,caso);assert.deepEqual(await retrato(c),antes,caso+': nada gravado');assert.equal(await c.linha(dados.nova_id),null,caso);
 }
 // Sem mudança no meio, o mesmo plano grava.
 const c=await montar(t),p=await c.servico.preparar('ATE.CHEFIA.SUBSTITUIR',{identidade:c.conta.TITULAR,execucao_id:c.novo(),dados:await dadosDaTroca(c,'SERVIDORA')});ok(await c.servico.executar(p.plano));
});
test('COR-1A02-01: falha em qualquer ponto do lote não deixa troca pela metade; a mesma troca entra quando a falha passa',async t=>{
 const c=await montar(t),dados=await dadosDaTroca(c,'SERVIDORA'),exec=c.novo(),antes=await retrato(c);
 for(const [caso,gatilho] of [['ao encerrar a anterior','BEFORE UPDATE ON ate_chefias'],['ao incluir a nova','BEFORE INSERT ON ate_chefias'],['ao passar o afastamento','BEFORE UPDATE ON ate_afastamentos'],['no histórico do afastamento',"BEFORE INSERT ON ate_historico WHEN NEW.registro='AFASTAMENTO'"]]){
  await c.db.prepare(`CREATE TRIGGER falha_ficticia ${gatilho} BEGIN SELECT RAISE(ABORT,'falha fictícia'); END`).run();
  const r=await c.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',dados,exec).catch(e=>({resposta:'FALHA',erro:e.message}));assert.notEqual(r.resposta,'SUCESSO',caso);
  assert.deepEqual(await retrato(c),antes,caso);assert.equal((await um(c.db,"SELECT count(*) AS n FROM aud_eventos WHERE execucao_id=?1 AND resultado='SUCESSO'",exec)).n,0,caso);
  await c.db.prepare('DROP TRIGGER falha_ficticia').run();
 }
 ok(await c.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',dados,exec));assert.equal((await c.afastamento(c.fora)).substituicao_id,dados.nova_id);
});
test('COR-1A02-01: repetir a troca devolve o mesmo recibo e não grava nada; conteúdo diferente, tela velha e perda de cargo são recusados',async t=>{
 const c=await montar(t),{r,nova,dados,exec}=await trocar(c,'SERVIDORA',{},'TITULAR'),recibo=ok(r);let antes=await retrato(c);
 const repetir=(x={},quem='TITULAR')=>c.op('ATE.CHEFIA.SUBSTITUIR',quem,{...dados,...x},exec);
 let y=await repetir();assert.deepEqual([y.resposta,y.resultado],['REPETICAO',recibo]);assert.deepEqual(await retrato(c),antes);
 nao(await repetir({pessoa_id:PESSOA.SERVIDOR}),'RECUSADO','CONTEUDO_DIVERGENTE');
 // Depois de outra troca, a repetição ainda devolve o recibo dela, e a tela velha não passa por cima.
 const segunda=await trocar(c,'SERVIDOR',{sub:nova});ok(segunda.r);antes=await retrato(c);
 y=await repetir();assert.deepEqual([y.resposta,y.resultado],['REPETICAO',recibo]);
 nao(await c.op('ATE.CHEFIA.SUBSTITUIR','TITULAR',{...dados,nova_id:c.novo()}),'CONFLITO','VERSAO_SUPERADA');assert.deepEqual(await retrato(c),antes);
 // Uma pessoa por período, também para quem pergunta depois.
 await c.andar(em(3));assert.deepEqual([await configura(c,'SERVIDOR'),await configura(c,'SERVIDORA'),await configura(c,'SUBST')],[true,false,false]);
 ok(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id:c.titular,versao:1}));nao(await repetir(),'NEGADO','SEM_CARGO_NO_SETOR','sem o cargo, nem o recibo');
});

// ---- Correção CHAMADOS-COR-1A03: a mesma pessoa em duas nomeações seguidas ----
// Dias de março de 2027, no horário de Brasília e inclusivos, como na tela. A
// titular tem a primeira nomeação até 05/03 e a segunda a partir de 06/03.
const dia=n=>`2027-03-${String(n).padStart(2,'0')}`,das=n=>inicioDoDia(dia(n)),ate=n=>fimDoDia(dia(n));
const EXIGE='AFASTAMENTO_EXIGE_SUBSTITUICAO';
async function renovada(t,{primeira=null,segunda=['SUBST',6,9],fora=null,bloquear=false}={}){
 const c=await cenario1A(t);let agora=em(0);c.servico=criarServico({env:ENV_1A,db:c.db,agora:()=>agora});c.andar=async quando=>{agora=quando;await relogio(c.db,quando);};
 const p=await c.chefia('TITULAR',G,{fim:ate(5)}),s=await c.chefia('TITULAR',G,{inicio:das(6)});pronto(p.r,'primeira nomeação');pronto(s.r,'segunda nomeação');Object.assign(c,{primeira:p.id,segunda:s.id});
 const indicar=async(chefia,[pessoa,de,fim],m)=>{const x=await c.substituir(chefia,pessoa,das(de),ate(fim),'MESTRE');pronto(x.r,m);return x.id;};
 if(primeira)c.subPrimeira=await indicar(c.primeira,primeira,'substituição na primeira');if(segunda)c.subSegunda=await indicar(c.segunda,segunda,'substituição na segunda');
 c.linha=id=>um(c.db,'SELECT * FROM ate_chefias WHERE id=?1',id);c.afastamento=id=>um(c.db,'SELECT * FROM ate_afastamentos WHERE id=?1',id);
 // junto: quem substitui, criado no mesmo envio. Devolve também os ids do envio.
 const enviar=async(dados,junto,quem='MESTRE')=>{const substituicao=junto?{id:c.novo(),pessoa_id:PESSOA[junto]}:null,exec=c.novo();return {id:dados.id,sub:substituicao?.id,exec,dados:{...dados,substituicao},r:await c.op('ATE.AFASTAMENTO.GRAVAR',quem,{...dados,substituicao},exec)};};
 c.registrar=(de,fim,junto,x={})=>enviar({acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:G,pessoa_id:PESSOA.TITULAR,inicio:das(de),fim:ate(fim),cobertura_pessoa_id:null,...x},junto);
 c.alterar=async(de,fim,junto,quem)=>enviar({acao:'ALTERAR',id:c.fora,versao:(await c.afastamento(c.fora)).versao,unidade_id:G,inicio:de===null?null:das(de),fim:ate(fim),cobertura_pessoa_id:null},junto,quem);
 c.bloquear=async(pessoa='SUBST')=>pronto(await c.regras({pessoa:PESSOA[pessoa]},BLOQUEIO),'bloqueio');
 if(fora){const x=await c.registrar(...fora);pronto(x.r,'afastamento');c.fora=x.id;}
 if(bloquear)await c.bloquear();
 return c;
}
// A janela de verdade da tela Serviços e destinos: lê o banco, guarda o que a
// pessoa preenche e grava pela função de envio da tela, sem navegador.
async function janelaReal(c,tipo,id=c.novo(),quem='MESTRE'){
 const ler=async codigo=>ok(await c.op(codigo,quem,codigo==='ATE.CARGOS.MEUS'?{}:{unidade_id:G}),'PREPARAÇÃO: '+codigo);
 const s={...telaServicosDestinos.inicial(),carregando:false,meus:await ler('ATE.CARGOS.MEUS'),unidade:G,aba:tipo.endsWith('afastamento')?'afastamentos':'substituicao'};
 const j={s,atualizar:async()=>{s.dados=await ler('ATE.CONFIG.CONSULTAR');},abrir(){s.janela={tipo,id,idSubstituicao:c.novo(),campos:{}};},html:()=>renderServicosDestinos(s),
  preencher:campos=>Object.assign(s.janela.campos,campos),
  aviso:()=>j.html().split('data-ate-parcial="substituta">')[1].split('data-ate-parcial="efeito"')[0].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(),
  // Como criarTelaAte: na recusa, a janela continua aberta, com os dados relidos.
  async salvar(){let pedido;telaServicosDestinos.enviar({id:'ate-form'},{s,salvar:(operacao,dados,o)=>{pedido={operacao,dados,o};}});const r=await c.op(pedido.operacao,quem,pedido.dados);await j.atualizar();return {r,dados:pedido.dados,recado:pedido.o.mensagens?.[r.motivo]};}};
 await j.atualizar();j.abrir();return j;
}
const semSucesso=async(c,exec)=>assert.equal((await um(c.db,"SELECT count(*) AS n FROM aud_eventos WHERE execucao_id=?1 AND resultado='SUCESSO'",exec)).n,0,'nenhum evento de sucesso');
const recusas=async c=>(await um(c.db,"SELECT count(*) AS n FROM aud_eventos WHERE operacao_codigo='ATE.AFASTAMENTO.GRAVAR' AND resultado='CONFLITO' AND motivo_codigo=?1",EXIGE)).n;

test('COR-1A03-01, reprodução pelo servidor: ampliar de 07 para 03 a 08/03, com Carla na primeira nomeação e Bruno sem efeito na segunda, é recusado por inteiro',async t=>{
 const c=await renovada(t,{fora:[7,7],bloquear:true}),antes=await retrato(c),fora=await c.afastamento(c.fora);
 assert.deepEqual([fora.inicio_em,fora.fim_em,fora.versao,fora.substituicao_id],[das(7),ate(7),1,c.subSegunda],'PREPARAÇÃO: o afastamento original');
 const {r,sub,exec}=await c.alterar(3,8,'SERVIDORA');nao(r,'CONFLITO',EXIGE);
 assert.deepEqual(await retrato(c),antes,'datas, versão, ligação, substituições, histórico e trilha');assert.equal(await c.linha(sub),null,'nenhuma substituição parcial');
 assert.deepEqual(JSON.parse((await um(c.db,'SELECT regras_json FROM ace_portal_acessos WHERE pessoa_id=?1',PESSOA.SUBST)).regras_json),BLOQUEIO,'o bloqueio não sai sozinho');
 await semSucesso(c,exec);assert.equal(await recusas(c),1,'a recusa fica na auditoria');
});
test('COR-1A03-01, reprodução pela janela: a tela diz os dois trechos e o que fazer, o envio é recusado, e o caminho indicado funciona até o fim',async t=>{
 const c=await renovada(t,{fora:[7,7],bloquear:true}),antes=await retrato(c),j=await janelaReal(c,'editar-afastamento',c.fora);
 j.preencher({inicio:dia(3),fim:dia(8),substituta:PESSOA.SERVIDORA});const {r}=await j.salvar();nao(r,'CONFLITO',EXIGE);assert.deepEqual(await retrato(c),antes);
 assert.match(j.aviso(),/^Deste jeito não dá para salvar\. O afastamento passa por 2 períodos de chefia.* De 03\/03\/2027 a 05\/03\/2027, ninguém substitui\. Use Indicar substituição\. De 06\/03\/2027 a 08\/03\/2027, a substituição de Bruno Fictício está sem efeito\. Use Trocar pessoa\./);
 // O que a tela mandou fazer: trocar Bruno na segunda. Aí a janela pede só quem falta, e o mesmo envio entra.
 const troca=await janelaReal(c,'trocar-substituicao',c.subSegunda);troca.preencher({pessoa:PESSOA.SERVIDOR});ok((await troca.salvar()).r,'trocar');
 await j.atualizar();assert.match(j.aviso(),/De 03\/03\/2027 a 05\/03\/2027, ninguém substitui a chefia: escolha quem fica\. De 06\/03\/2027 a 08\/03\/2027, já há a substituição de Davi Fictício\./);assert.match(j.html(),/Carla Fictícia substitui a chefia de 03\/03\/2027 a 05\/03\/2027\./);
 const {r:r2,dados}=await j.salvar();ok(r2);const carla=await c.linha(dados.substituicao.id),davi=await c.linha(troca.s.dados.chefias.find(x=>x.pessoa_id===PESSOA.SERVIDOR).id),fora=await c.afastamento(c.fora);
 assert.deepEqual([carla.pessoa_id,carla.titular_chefia_id,carla.inicio_em,carla.fim_em],[PESSOA.SERVIDORA,c.primeira,das(3),ate(5)]);assert.deepEqual([davi.titular_chefia_id,davi.inicio_em,davi.fim_em],[c.segunda,das(6),ate(9)]);
 assert.deepEqual([fora.inicio_em,fora.fim_em,fora.substituicao_id],[das(3),ate(8),carla.id]);
 // A lista mostra quem está na chefia em cada trecho, e a janela não fala mais em falta.
 const lista=j.html().split(`data-afastamento="${c.fora}"`)[1].split('</tr>')[0];assert.match(lista,/Na chefia, de 03\/03\/2027 a 05\/03\/2027: Carla Fictícia[\s\S]*Na chefia, de 06\/03\/2027 a 09\/03\/2027: Davi Fictício/);assert.doesNotMatch(j.aviso(),/não dá para salvar/);
});
test('COR-1A03-01: registro novo que atravessa as duas: a substituição criada junto vale só na nomeação que ela cobre, qualquer que seja',async t=>{
 const c=await renovada(t,{segunda:null}),antes=await retrato(c);
 for(const junto of [null,'SERVIDORA']){const {r,exec}=await c.registrar(3,8,junto);nao(r,'CONFLITO',EXIGE,'faltam as duas, junto: '+junto);assert.deepEqual(await retrato(c),antes);await semSucesso(c,exec);}
 // Com a primeira resolvida antes, a criada junto vai para a segunda.
 const p=await c.substituir(c.primeira,'SERVIDORA',das(3),ate(5),'MESTRE');pronto(p.r,'primeira');nao((await c.registrar(3,8)).r,'CONFLITO',EXIGE,'falta a segunda');
 const x=await c.registrar(3,8,'SERVIDOR');ok(x.r);const nova=await c.linha(x.sub);assert.deepEqual([nova.titular_chefia_id,nova.inicio_em,nova.fim_em],[c.segunda,das(6),ate(8)]);assert.equal((await c.linha(p.id)).versao,1);await semSobreposicao(c);
 // Uma cobertura mais curta que o trecho não serve, nem dá lugar a outra por cima dela.
 const d=await renovada(t,{primeira:['SERVIDORA',3,4]});nao((await d.registrar(3,8)).r,'CONFLITO',EXIGE,'trecho coberto pela metade');nao((await d.registrar(3,8,'SERVIDOR')).r,'CONFLITO','SUBSTITUICAO_JA_EXISTE');
});
test('COR-1A03-01: com a segunda regular, a primeira pode nascer junto; com as duas regulares, nada mais é pedido',async t=>{
 const c=await renovada(t),x=await c.registrar(3,8,'SERVIDORA');ok(x.r);
 const nova=await c.linha(x.sub);assert.deepEqual([nova.pessoa_id,nova.titular_chefia_id,nova.inicio_em,nova.fim_em],[PESSOA.SERVIDORA,c.primeira,das(3),ate(5)]);assert.equal((await c.linha(c.subSegunda)).versao,1,'a segunda não muda');assert.equal((await c.afastamento(x.id)).substituicao_id,x.sub);
 for(const [quando,quem] of [[das(5),'SERVIDORA'],[das(6),'SUBST'],[das(8),'SUBST']]){await c.andar(quando);assert.deepEqual([await configura(c,'SERVIDORA'),await configura(c,'SUBST')],[quem==='SERVIDORA',quem==='SUBST'],quando);}
 const d=await renovada(t,{primeira:['SERVIDORA',2,5]}),y=await d.registrar(3,8);ok(y.r,'as duas já indicadas');assert.equal((await d.afastamento(y.id)).substituicao_id,d.subPrimeira);await semSobreposicao(d);
 // Na alteração, o mesmo.
 const e=await renovada(t,{fora:[7,7]}),z=await e.alterar(3,8,'SERVIDORA');ok(z.r);assert.equal((await e.linha(z.sub)).titular_chefia_id,e.primeira);assert.equal((await e.afastamento(e.fora)).versao,2);
});
test('COR-1A03-01: na virada de 05 para 06/03, cada afastamento exige só a cobertura da nomeação em que cai, e o que já passou não conta',async t=>{
 const c=await renovada(t,{segunda:null});ok((await c.registrar(3,5,'SERVIDORA')).r,'até 05/03, só a primeira');
 nao((await c.registrar(6,8)).r,'CONFLITO',EXIGE,'de 06/03, só a segunda');const x=await c.registrar(6,8,'SERVIDOR');ok(x.r);assert.equal((await c.linha(x.sub)).titular_chefia_id,c.segunda);
 // Um instante além de 05/03 já é a segunda nomeação.
 const d=await renovada(t,{primeira:['SERVIDORA',3,5],segunda:null}),passa=new Date(Date.parse(ate(5))+1).toISOString();nao((await d.registrar(3,5,null,{fim:passa})).r,'CONFLITO',EXIGE);const y=await d.registrar(3,5);ok(y.r);
 // Em 07/03, a primeira já terminou: ampliar o mesmo afastamento pede só a segunda.
 await d.andar(new Date(Date.parse(das(5))+3600000).toISOString());d.fora=y.id;nao((await d.alterar(null,8)).r,'CONFLITO',EXIGE);ok((await d.alterar(null,8,'SUBST')).r,'a segunda nasce junto');
 await d.andar(das(7));ok((await d.alterar(null,8)).r,'com a primeira terminada');
});
test('COR-1A03-01: a cobertura da outra nomeação é conferida de novo ao gravar',async t=>{
 const casos={
  'quem cobre a segunda foi bloqueado':async c=>c.bloquear(),
  'a substituição da segunda foi encerrada':async c=>ok(await c.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',{acao:'ENCERRAR',id:c.subSegunda,versao:1,unidade_id:G})),
  'a substituição da segunda encurtou':async c=>ok(await c.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',{acao:'ALTERAR',id:c.subSegunda,versao:1,unidade_id:G,inicio:null,fim:ate(7)})),
 };
 for(const [caso,mudar] of Object.entries(casos)){
  const c=await renovada(t),dados={acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:G,pessoa_id:PESSOA.TITULAR,inicio:das(3),fim:ate(8),cobertura_pessoa_id:null,substituicao:{id:c.novo(),pessoa_id:PESSOA.SERVIDORA}},exec=c.novo();
  const p=await c.servico.preparar('ATE.AFASTAMENTO.GRAVAR',{identidade:c.conta.MESTRE,execucao_id:exec,dados});assert.ok(p.plano,'PREPARAÇÃO: '+caso+' '+JSON.stringify(p));
  await mudar(c);const antes=await retrato(c);nao(await c.servico.executar(p.plano),'CONFLITO',EXIGE,caso);assert.deepEqual(await retrato(c),antes,caso);assert.deepEqual([await c.linha(dados.substituicao.id),await c.afastamento(dados.id)],[null,null],caso);await semSucesso(c,exec);
 }
});
test('COR-1A03-01: gravado sobre as duas nomeações e bloqueado depois: reduz e encerra; ampliar sem cobertura que valha é recusado, também com outra pessoa junto',async t=>{
 const c=await renovada(t,{primeira:['SERVIDORA',3,5],fora:[4,7],bloquear:true});
 for(const junto of [null,'SERVIDOR'])for(const [de,fim] of [[4,8],[3,7]]){const antes=await retrato(c),{r}=await c.alterar(de,fim,junto);assert.equal(r.resposta,'CONFLITO');if(!junto)assert.equal(r.motivo,EXIGE);assert.deepEqual(await retrato(c),antes,`${de} a ${fim}, junto: ${junto}`);}
 ok((await c.alterar(4,6)).r,'reduzir, ainda nas duas');
 ok((await c.alterar(4,5)).r,'reduzir para a primeira');nao((await c.alterar(4,6)).r,'CONFLITO',EXIGE,'voltar já é ampliar');
 ok(await c.op('ATE.AFASTAMENTO.GRAVAR','MESTRE',{acao:'ENCERRAR',id:c.fora,versao:(await c.afastamento(c.fora)).versao,unidade_id:G}));
});
test('COR-1A03-01: a chefia de outro setor também conta quando a substituição nasce junto: sem ninguém ou sem efeito, recusa',async t=>{
 const c=await renovada(t,{segunda:null}),S=SETOR.SEC;for(const p of ['TITULAR','SUBST'])await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,'DOCENTE',?3,'EQUIPE',?4)").bind(c.novo(),PESSOA[p],S,INICIO).run();
 const outra=await c.chefia('TITULAR',S);pronto(outra.r,'chefia em outro setor');nao((await c.registrar(3,5,'SERVIDORA')).r,'CONFLITO',EXIGE,'ninguém no outro setor');
 const s=await c.substituir(outra.id,'SUBST',das(3),ate(8),'MESTRE',S);pronto(s.r,'substituição no outro setor');await c.db.prepare("UPDATE pes_vinculos SET encerrado_em='2027-02-28',motivo_encerramento='Saída fictícia' WHERE pessoa_id=?1 AND unidade_id=?2").bind(PESSOA.SUBST,S).run();
 const antes=await retrato(c);nao((await c.registrar(3,5,'SERVIDORA')).r,'CONFLITO',EXIGE,'sem efeito no outro setor');assert.deepEqual(await retrato(c),antes);
 await c.db.prepare('UPDATE pes_vinculos SET encerrado_em=NULL,motivo_encerramento=NULL WHERE pessoa_id=?1 AND unidade_id=?2').bind(PESSOA.SUBST,S).run();ok((await c.registrar(3,5,'SERVIDORA')).r);
});
test('COR-1A03-01: pela aba Substituição da chefia, a própria titular indica e troca nas duas nomeações dela',async t=>{
 const c=await renovada(t,{segunda:null}),j=await janelaReal(c,'nova-substituicao',c.novo(),'TITULAR');
 j.preencher({pessoa:PESSOA.SUBST,inicio:dia(6),fim:dia(9)});assert.match(j.html(),/Vale na chefia desde 06\/03\/2027/);const {r,dados}=await j.salvar();ok(r);assert.deepEqual([dados.titular_chefia_id,(await c.linha(dados.id)).titular_chefia_id],[c.segunda,c.segunda]);
 const x=await janelaReal(c,'nova-substituicao',c.novo(),'TITULAR');x.preencher({pessoa:PESSOA.SERVIDORA,inicio:dia(3),fim:dia(8)});nao((await x.salvar()).r,'CONFLITO','FORA_DO_PERIODO_DA_CHEFIA','uma substituição não atravessa as duas');x.preencher({fim:dia(5)});ok((await x.salvar()).r);
 await c.bloquear();await x.atualizar();x.s.janela=null;assert.match(x.html().split(`data-substituicao="${dados.id}"`)[1].split('</tr>')[0],/trocar-substituicao/);
 const y=await janelaReal(c,'trocar-substituicao',dados.id,'TITULAR');y.preencher({pessoa:PESSOA.SERVIDOR});ok((await y.salvar()).r,'trocar na segunda');ok((await c.registrar(3,8)).r);
});

// ---- Correção CHAMADOS-COR-1A03: a troca em curso vale no instante da gravação ----
test('COR-1A03-02: em curso e sem afastamento em aberto, começar depois é recusado e a anterior fica; sem data, a troca é contínua',async t=>{
 const c=await montar(t,{bloquear:false});await c.andar(em(5));const antes=await retrato(c),passado=await c.afastamento(c.fora);
 for(const inicio of [em(6),new Date(Date.parse(em(5))+1).toISOString()]){const {r,nova,exec}=await trocar(c,'SERVIDORA',{inicio});nao(r,'CONFLITO','INICIO_JA_PASSOU',inicio);assert.deepEqual(await retrato(c),antes,'a anterior continua');assert.equal(await c.linha(nova),null);await semSucesso(c,exec);}
 assert.equal(await configura(c,'SUBST'),true);
 const {r,nova}=await trocar(c);ok(r);const velha=await c.linha(c.sub),entrou=await c.linha(nova);
 assert.deepEqual([velha.inicio_em,velha.fim_em,entrou.inicio_em,entrou.fim_em],[em(2),em(5),em(5),em(9)],'uma termina no instante em que a outra começa');
 assert.deepEqual([await configura(c,'SERVIDORA'),await configura(c,'SUBST')],[true,false]);assert.deepEqual(await c.afastamento(c.fora),passado,'o que terminou fica com quem substituiu na época');await semSobreposicao(c);
 const h=(await sql(c.db,'SELECT * FROM ate_historico ORDER BY id'));assert.deepEqual(h.slice(0,antes.ate_historico.length),antes.ate_historico,'o histórico só cresce');assert.deepEqual(h.slice(antes.ate_historico.length).map(x=>[x.registro,x.acao]),[['SUBSTITUICAO','ENCERROU'],['SUBSTITUICAO','INCLUIU']]);
 // Com afastamento em curso, o motivo continua sendo o afastamento descoberto; e sem efeito também é em curso.
 const d=await montar(t);await d.andar(em(3));nao((await trocar(d,'SERVIDORA',{inicio:em(3.5)})).r,'CONFLITO','AFASTAMENTO_DEPENDE');await d.andar(em(5));nao((await trocar(d,'SERVIDORA',{inicio:em(6)})).r,'CONFLITO','INICIO_JA_PASSOU');
});
test('COR-1A03-02: programada, a troca aceita um período menor; no primeiro instante dela, já não aceita intervalo',async t=>{
 const c=await montar(t,{bloquear:false});ok(await c.op('ATE.AFASTAMENTO.GRAVAR','MESTRE',{acao:'ENCERRAR',id:c.fora,versao:1,unidade_id:G}));
 await c.andar(new Date(Date.parse(em(2))-1).toISOString());const x=await trocar(c,'SERVIDORA',{inicio:em(4),fim:em(8)});ok(x.r,'um milésimo antes de começar');
 const [velha,nova]=[await c.linha(c.sub),await c.linha(x.nova)];assert.deepEqual([velha.inicio_em,velha.fim_em,nova.inicio_em,nova.fim_em],[em(2),em(2),em(4),em(8)],'a anterior nem começa');
 await c.andar(em(4));const antes=await retrato(c);nao((await trocar(c,'SERVIDOR',{sub:x.nova,inicio:em(5)})).r,'CONFLITO','INICIO_JA_PASSOU','no instante em que começa');assert.deepEqual(await retrato(c),antes);ok((await trocar(c,'SERVIDOR',{sub:x.nova,inicio:em(4)})).r,'este mesmo instante não deixa intervalo');
 // Preparada antes de começar e gravada depois: vale o relógio de quem grava.
 const d=await montar(t,{bloquear:false});ok(await d.op('ATE.AFASTAMENTO.GRAVAR','MESTRE',{acao:'ENCERRAR',id:d.fora,versao:1,unidade_id:G}));const p=await d.servico.preparar('ATE.CHEFIA.SUBSTITUIR',{identidade:d.conta.MESTRE,execucao_id:d.novo(),dados:await dadosDaTroca(d,'SERVIDORA',{inicio:em(6)})});assert.ok(p.plano);
 await d.andar(em(3));const parado=await retrato(d);nao(await d.servico.executar(p.plano),'CONFLITO','INICIO_JA_PASSOU');assert.deepEqual(await retrato(d),parado);
});
test('COR-1A03-02: a janela aberta com a substituição programada, confirmada depois que ela começou: recusa com orientação, mostra a troca de agora e entra na segunda confirmação',async t=>{
 const c=await renovada(t,{segunda:['SUBST',6,12]}),j=await janelaReal(c,'trocar-substituicao',c.subSegunda);j.preencher({pessoa:PESSOA.SERVIDORA,inicio:dia(9)});assert.match(j.html(),/A substituição de Bruno Fictício nem começa\./);
 await c.andar(new Date(Date.parse(das(7))+36000000).toISOString());const antes=await retrato(c),{r,recado,dados}=await j.salvar();assert.equal(dados.inicio,das(9));nao(r,'CONFLITO','INICIO_JA_PASSOU');assert.deepEqual(await retrato(c),antes);assert.match(recado,/começou enquanto esta janela estava aberta\. A lista foi atualizada[\s\S]*confirme de novo/);
 assert.match(j.html(),/Bruno Fictício deixa a substituição agora\.[\s\S]*Carla Fictícia substitui a chefia de agora a 12\/03\/2027\./);assert.match(j.html(),/name="inicio"[^>]*value="2027-03-07"[^>]*disabled|name="inicio"[^>]*disabled[^>]*value="2027-03-07"/);
 const segunda=await j.salvar();assert.equal(segunda.dados.inicio,null);ok(segunda.r);const agora=(await um(c.db,'SELECT agora FROM teste_relogio')).agora;assert.deepEqual([(await c.linha(c.subSegunda)).fim_em,(await c.linha(dados.nova_id)).inicio_em],[agora,agora]);
});
