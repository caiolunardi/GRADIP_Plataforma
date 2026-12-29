// Chamados, etapa 1A: destinos, prazos, parâmetros e afastamentos (K-01,
// K-04, K-06, G-20, DIS-R01 a DIS-R04, DIS-R09, DIS-R10, CFG-R02 a CFG-R06).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1A,SETOR,PESSOA,EDITA_TUDO,em,sql,um,AGORA} from './apoio/ate.mjs';
import {relogio} from './apoio/cenario.mjs';
import {destinoPrevisto} from '../../worker/banco/ate-regras.mjs';
const ok=(r,m)=>assert.equal(r.resposta,'SUCESSO',(m??'')+' '+JSON.stringify(r));
const nao=(r,resposta,motivo,m)=>assert.deepEqual([r.resposta,r.motivo],[resposta,motivo],(m??'')+' '+JSON.stringify(r));
const G=SETOR.GRAD;
async function comChefia(t){const c=await cenario1A(t);const {id,r}=await c.chefia();ok(r);c.ch=id;
 c.lista=(op,itens,quem='TITULAR',extra={})=>c.op(op,quem,{unidade_id:G,itens:itens.map(i=>({id:c.novo(),versao:0,...i})),...extra});
 c.destino=(itens,quem)=>c.lista('ATE.DESTINO.GRAVAR',itens,quem);
 c.config=async(quem='TITULAR')=>{const r=await c.op('ATE.CONFIG.CONSULTAR',quem,{unidade_id:G});ok(r);return r.resultado;};
 c.servicos=async()=>Object.fromEntries((await c.config()).servicos.map(s=>[s.codigo,s]));
 return c;}
const afast=(c,pessoa,inicio,fim,x={},quem='TITULAR')=>{const id=c.novo();return c.op('ATE.AFASTAMENTO.GRAVAR',quem,{acao:'REGISTRAR',id,versao:0,unidade_id:G,pessoa_id:PESSOA[pessoa],inicio,fim,...x}).then(r=>({id,r}));};

test('K-01: sem configurar nada, todo serviço vai a "a chefia distribui", com 10 dias úteis, menos colação e diplomas, que seguem o calendário',async t=>{
 const c=await comChefia(t);const r=await c.config();
 const esperado={TRT:'SETOR',TRP:'SETOR',EXC:'SETOR',HAB:'SETOR',MIX_INC:'SETOR',MIX_EXC:'SETOR',BUSP:'SETOR','SOL.IDENTIFICACAO':'SETOR',COL:'CALENDARIO',DIP:'CALENDARIO'};
 assert.deepEqual(Object.fromEntries(r.servicos.map(s=>[s.codigo,s.prazo.modo])),esperado,'inclusão e exclusão de intercambistas são serviços separados');
 for(const s of r.servicos)assert.deepEqual([s.destino.modo,s.destino.pessoa_id,s.destino.versao,s.previsto.responsavel,s.previsto.motivo],['CHEFIA_DISTRIBUI',null,0,null,'CHEFIA_DISTRIBUI'],s.codigo);
 assert.deepEqual(r.parametros.map(p=>[p.codigo,p.valor,p.versao]),[['PRAZO_SETOR',10,0]]);assert.deepEqual(r.afastamentos,[]);
 // Pareceristas e autorizações também começam vazios, e não há rodízio.
 const m=(await c.op('ATE.CARGOS.CONSULTAR','MESTRE',{})).resultado;assert.deepEqual([m.pareceristas,m.autorizacoes],[[],[]]);
 assert.deepEqual((await sql(c.db,'SELECT codigo FROM ate_modos_destino ORDER BY 1')).map(x=>x.codigo),['CHEFIA_DISTRIBUI','EQUIPE_DO_SETOR','PESSOA']);
});

test('K-04 e CFG-R06: prazo zero, vazio ou fora do limite, pessoa sem edição, setor no lugar da pessoa e serviço alheio são recusados no servidor, e nada fica gravado',async t=>{
 const c=await comChefia(t);
 for(const dias of [0,-1,366,1.5,'5',null])nao(await c.lista('ATE.PRAZO.GRAVAR',[{servico:'TRT',modo:'PROPRIO',dias}]),'RECUSADO','PRAZO_INVALIDO',String(dias));
 nao(await c.lista('ATE.PRAZO.GRAVAR',[{servico:'TRT',modo:'SETOR',dias:5}]),'RECUSADO','CAMPO_INVALIDO');nao(await c.lista('ATE.PRAZO.GRAVAR',[{servico:'TRT',modo:'CALENDARIO'}]),'CONFLITO','CALENDARIO_NAO_SE_APLICA');
 for(const valor of [0,null,'10'])nao(await c.lista('ATE.PARAMETRO.GRAVAR',[{parametro:'PRAZO_SETOR',valor}]),'RECUSADO','PRAZO_INVALIDO',String(valor));
 nao(await c.lista('ATE.PARAMETRO.GRAVAR',[{parametro:'PRAZO_SETOR',valor:999}]),'CONFLITO','VALOR_FORA_DO_LIMITE');nao(await c.lista('ATE.PARAMETRO.GRAVAR',[{parametro:'PARAMETRO_LIVRE',valor:3}]),'CONFLITO','VALOR_FORA_DO_LIMITE');
 await c.regras({pessoa:PESSOA.SERVIDOR},{...EDITA_TUDO,'gerenciador-trancamento':1});
 nao(await c.destino([{servico:'TRT',modo:'PESSOA',pessoa_id:PESSOA.SERVIDOR}]),'CONFLITO','PESSOA_SEM_ACESSO','só leitura');
 nao(await c.destino([{servico:'TRT',modo:'PESSOA',pessoa_id:G}]),'CONFLITO','PESSOA_FORA_DO_SETOR','setor no lugar da pessoa');nao(await c.destino([{servico:'TRT',modo:'PESSOA',pessoa_id:PESSOA.CONTADORA}]),'CONFLITO','PESSOA_FORA_DO_SETOR');
 nao(await c.destino([{servico:'TRT',modo:'PESSOA'}]),'RECUSADO','CAMPO_INVALIDO','direto sem pessoa');nao(await c.destino([{servico:'TRT',modo:'RODIZIO'}]),'RECUSADO','CAMPO_INVALIDO','não há rodízio');
 nao(await c.destino([{servico:'BUSP.FINANCEIRO',modo:'CHEFIA_DISTRIBUI'}]),'CONFLITO','SERVICO_DE_OUTRO_SETOR','a etapa financeira é da Contabilidade');
 // Tudo ou nada: uma linha errada derruba a lista inteira.
 nao(await c.destino([{servico:'HAB',modo:'PESSOA',pessoa_id:PESSOA.SERVIDORA},{servico:'TRT',modo:'PESSOA',pessoa_id:PESSOA.SERVIDOR}]),'CONFLITO','PESSOA_SEM_ACESSO');
 nao(await c.destino([{servico:'HAB',modo:'CHEFIA_DISTRIBUI'},{servico:'HAB',modo:'CHEFIA_DISTRIBUI'}]),'RECUSADO','CAMPO_INVALIDO','serviço repetido');nao(await c.destino([]),'RECUSADO','CAMPO_INVALIDO');
 for(const tabela of ['ate_destinos','ate_prazos','ate_parametros'])assert.equal((await um(c.db,`SELECT count(*) AS n FROM ${tabela}`)).n,0,tabela);
 // A conta sem término também não entra como substituição: conferido em ate_cargos.
});

test('CFG-R03/R04: cada mudança vira versão nova, com o valor antigo, e quem salvou por cima do que não viu é recusado inteiro',async t=>{
 const c=await comChefia(t);
 ok(await c.destino([{servico:'TRT',modo:'PESSOA',pessoa_id:PESSOA.SERVIDORA},{servico:'MIX_INC',modo:'PESSOA',pessoa_id:PESSOA.SERVIDOR}]));
 ok(await c.lista('ATE.PRAZO.GRAVAR',[{servico:'TRT',modo:'PROPRIO',dias:5},{servico:'COL',modo:'PROPRIO',dias:20}]));ok(await c.lista('ATE.PARAMETRO.GRAVAR',[{parametro:'PRAZO_SETOR',valor:15}]));
 await relogio(c.db,em(1));
 // Outra aba leu a versão 0 do TRT e a 0 do HAB: a lista cai inteira.
 nao(await c.destino([{servico:'HAB',modo:'PESSOA',pessoa_id:PESSOA.SERVIDORA},{servico:'TRT',modo:'CHEFIA_DISTRIBUI'}]),'CONFLITO','VERSAO_SUPERADA');
 ok(await c.destino([{servico:'TRT',modo:'CHEFIA_DISTRIBUI',versao:1}]));
 const s=await c.servicos();assert.deepEqual([s.TRT.destino.modo,s.TRT.destino.versao,s.MIX_INC.destino.pessoa,s.MIX_EXC.destino.modo,s.HAB.destino.versao],['CHEFIA_DISTRIBUI',2,'Davi Fictício','CHEFIA_DISTRIBUI',0]);
 assert.deepEqual([s.TRT.prazo.dias,s.COL.prazo.modo,s.DIP.prazo.modo],[5,'PROPRIO','CALENDARIO']);
 assert.deepEqual((await sql(c.db,"SELECT versao,modo_codigo,inicio_em,fim_em FROM ate_destinos WHERE servico_codigo='TRT' ORDER BY versao")).map(x=>Object.values(x)),[[1,'PESSOA',AGORA,em(1)],[2,'CHEFIA_DISTRIBUI',em(1),null]]);
 const h=await sql(c.db,"SELECT papel,servico_codigo,anterior_json,novo_json,vale_desde FROM ate_historico WHERE registro IN ('DESTINO','PRAZO','PARAMETRO') ORDER BY id");
 assert.deepEqual(h.map(x=>[x.papel,x.servico_codigo,JSON.parse(x.anterior_json),JSON.parse(x.novo_json),x.vale_desde]),[
  ['TITULAR','TRT',{modo:'CHEFIA_DISTRIBUI',pessoa:null},{modo:'PESSOA',pessoa:PESSOA.SERVIDORA},AGORA],['TITULAR','MIX_INC',{modo:'CHEFIA_DISTRIBUI',pessoa:null},{modo:'PESSOA',pessoa:PESSOA.SERVIDOR},AGORA],
  ['TITULAR','TRT',{modo:'SETOR',dias:null},{modo:'PROPRIO',dias:5},AGORA],['TITULAR','COL',{modo:'CALENDARIO',dias:null},{modo:'PROPRIO',dias:20},AGORA],['TITULAR',null,{parametro:'PRAZO_SETOR',valor:10},{parametro:'PRAZO_SETOR',valor:15},AGORA],
  ['TITULAR','TRT',{modo:'PESSOA',pessoa:PESSOA.SERVIDORA},{modo:'CHEFIA_DISTRIBUI',pessoa:null},em(1)]]);
 // Duas abas ao mesmo tempo, sobre a mesma versão: só uma grava.
 const r=await Promise.all([PESSOA.SERVIDORA,PESSOA.SERVIDOR].map(p=>c.destino([{servico:'TRT',modo:'PESSOA',pessoa_id:p,versao:2}])));assert.deepEqual(r.map(x=>x.resposta).sort(),['CONFLITO','SUCESSO']);
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('K-06 e DIS-R09: a pessoa do destino perde a edição, o vínculo ou a conta, e o pedido novo ficaria sem responsável',async t=>{
 const c=await comChefia(t);ok(await c.destino([{servico:'TRT',modo:'PESSOA',pessoa_id:PESSOA.SERVIDORA},{servico:'HAB',modo:'PESSOA',pessoa_id:PESSOA.SERVIDORA}]));
 const previsto=async()=>{const s=await c.servicos();return [s.TRT,s.HAB].map(x=>[x.previsto.motivo,x.previsto.nome]);};
 assert.deepEqual(await previsto(),[['DIRETO','Carla Fictícia'],['DIRETO','Carla Fictícia']]);
 await c.regras({pessoa:PESSOA.SERVIDORA},{...EDITA_TUDO,'gerenciador-trancamento':1});
 assert.deepEqual(await previsto(),[['PESSOA_SEM_ACESSO',null],['DIRETO','Carla Fictícia']]);assert.equal((await c.servicos()).TRT.destino.pessoa,'Carla Fictícia','a linha continua mostrando quem estava');
 // Conta bloqueada, com a regra ainda no nível 2; e de volta.
 await c.db.prepare("UPDATE ace_identidades SET bloqueada_em=?1,bloqueio_motivo='Bloqueio fictício' WHERE pessoa_id=?2").bind(AGORA,PESSOA.SERVIDORA).run();assert.equal((await previsto())[1][0],'PESSOA_SEM_ACESSO','conta bloqueada');
 await c.db.prepare('UPDATE ace_identidades SET bloqueada_em=NULL,bloqueio_motivo=NULL WHERE pessoa_id=?1').bind(PESSOA.SERVIDORA).run();assert.equal((await previsto())[1][0],'DIRETO');
 await c.db.prepare("UPDATE pes_vinculos SET encerrado_em='2027-02-15',motivo_encerramento='Saída fictícia' WHERE pessoa_id=?1").bind(PESSOA.SERVIDORA).run();
 assert.deepEqual((await previsto()).map(x=>x[0]),['PESSOA_SEM_ACESSO','PESSOA_SEM_ACESSO']);
});

test('2ª via do BUSP: a permissão que só vem do setor abre o menu e não a operação, então não serve de destino; a pessoal serve',async t=>{
 const c=await comChefia(t);const item=[{servico:'BUSP',modo:'PESSOA',pessoa_id:PESSOA.SERVIDORA}],lista=()=>c.op('BUSP.PEDIDOS.LISTAR','SERVIDORA',{resumo:true});
 const edita=async()=>(await c.config()).pessoas.find(p=>p.id===PESSOA.SERVIDORA).edita;
 nao(await lista(),'NEGADO','PERFIL_SEM_OPERACAO','como o portal responde hoje');assert.ok(!(await edita()).includes('BUSP'));nao(await c.destino(item),'CONFLITO','PESSOA_SEM_ACESSO');
 ok(await c.regras({pessoa:PESSOA.SERVIDORA},{'gerenciador-busp':2}));
 ok(await lista());assert.ok((await edita()).includes('BUSP'));ok(await c.destino(item));assert.deepEqual((await c.servicos()).BUSP.previsto.motivo,'DIRETO');
});

test('DIS-R02/R04: afastamento leva o pedido novo a quem cobre; sem cobertura, ou com a cobertura fora, ninguém; na volta, nada muda sozinho',async t=>{
 const c=await comChefia(t);ok(await c.destino([{servico:'TRT',modo:'PESSOA',pessoa_id:PESSOA.SERVIDORA}]));
 const a=await afast(c,'SERVIDORA',em(1),em(5),{cobertura_pessoa_id:PESSOA.SERVIDOR});ok(a.r);
 const p=async quando=>{await relogio(c.db,quando);return (await c.servicos()).TRT.previsto.motivo;};
 assert.deepEqual([await p(AGORA),await p(em(1)),await p(em(4)),await p(em(5))],['DIRETO','COBERTURA','COBERTURA','DIRETO']);
 await relogio(c.db,em(2));ok(await c.op('ATE.AFASTAMENTO.GRAVAR','TITULAR',{acao:'ALTERAR',id:a.id,versao:1,unidade_id:G,fim:em(6),cobertura_pessoa_id:null}));
 assert.equal(await p(em(2)),'AFASTADA_SEM_COBERTURA');
 ok(await c.op('ATE.AFASTAMENTO.GRAVAR','TITULAR',{acao:'ALTERAR',id:a.id,versao:2,unidade_id:G,fim:em(6),cobertura_pessoa_id:PESSOA.SERVIDOR}));
 const b=await afast(c,'SERVIDOR',em(3),em(4));ok(b.r);assert.equal(await p(em(3)),'COBERTURA_AFASTADA');
 nao(await c.op('ATE.AFASTAMENTO.GRAVAR','TITULAR',{acao:'ALTERAR',id:a.id,versao:2,unidade_id:G,fim:em(7),cobertura_pessoa_id:null}),'CONFLITO','VERSAO_SUPERADA');
 await relogio(c.db,em(2));ok(await c.op('ATE.AFASTAMENTO.GRAVAR','TITULAR',{acao:'ENCERRAR',id:a.id,versao:3,unidade_id:G}));assert.equal(await p(em(2)),'DIRETO');
 const linhas=await sql(c.db,'SELECT * FROM ate_afastamentos');assert.equal(linhas.length,2);assert.ok(!Object.keys(linhas[0]).some(k=>/motivo|razao|observ/.test(k)),'sem motivo');
 // Nenhum pedido, destino ou responsável mudou: só a configuração.
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_destinos')).n,1);assert.equal((await um(c.db,'SELECT count(*) AS n FROM sol_eventos')).n,0);
 for(const [x,m] of [[{cobertura_pessoa_id:PESSOA.SUBST},'COBERTURA_FORA_DO_SETOR'],[{cobertura_pessoa_id:PESSOA.CONTADORA},'COBERTURA_FORA_DO_SETOR']])nao((await afast(c,'SUBST',em(10),em(11),x)).r,'CONFLITO',m);
 nao((await afast(c,'CONTADORA',em(10),em(11))).r,'CONFLITO','PESSOA_FORA_DO_SETOR');nao((await afast(c,'SERVIDOR',em(3),em(9))).r,'CONFLITO','AFASTAMENTO_JA_EXISTE');nao((await afast(c,'SERVIDOR',em(9),null)).r,'RECUSADO','CAMPO_INVALIDO','sem término');
 nao((await afast(c,'SUBST',em(3.2),em(3.4),{cobertura_pessoa_id:PESSOA.SERVIDOR})).r,'CONFLITO','COBERTURA_AFASTADA');
});

test('G-20 e CAR-R07: afastamento da chefia só com substituição no período inteiro; dá para indicar na mesma gravação, e o que protege o afastamento não se desfaz',async t=>{
 const c=await comChefia(t);
 nao((await afast(c,'TITULAR',em(1),em(5))).r,'CONFLITO','AFASTAMENTO_EXIGE_SUBSTITUICAO');
 nao((await afast(c,'TITULAR',em(1),em(5),{},'MESTRE')).r,'CONFLITO','AFASTAMENTO_EXIGE_SUBSTITUICAO','nem o mestre');
 const curta=await c.substituir(c.ch,'SUBST',em(1),em(3));ok(curta.r);
 nao((await afast(c,'TITULAR',em(1),em(5))).r,'CONFLITO','AFASTAMENTO_EXIGE_SUBSTITUICAO','cobre só uma parte');
 ok(await c.op('ATE.CHEFIA.SUBSTITUIR','TITULAR',{acao:'ENCERRAR',id:curta.id,versao:1,unidade_id:G}));
 // Na mesma gravação: se a substituta não serve, nenhum dos dois fica.
 await c.regras({pessoa:PESSOA.SERVIDOR},{...EDITA_TUDO,diplomas:0});
 const antes=(await um(c.db,'SELECT count(*) AS n FROM ate_chefias')).n;
 nao((await afast(c,'TITULAR',em(1),em(5),{substituicao:{id:c.novo(),pessoa_id:PESSOA.SERVIDOR,titular_chefia_id:c.ch,inicio:em(1),fim:em(5)}})).r,'CONFLITO','BLOQUEIO_PESSOAL');
 assert.deepEqual([(await um(c.db,'SELECT count(*) AS n FROM ate_chefias')).n,(await um(c.db,'SELECT count(*) AS n FROM ate_afastamentos')).n],[antes,0]);
 const sub=c.novo(),a=await afast(c,'TITULAR',em(1),em(5),{substituicao:{id:sub,pessoa_id:PESSOA.SUBST,titular_chefia_id:c.ch,inicio:em(1),fim:em(5)}});ok(a.r);
 assert.deepEqual(await um(c.db,'SELECT papel,pessoa_id,titular_chefia_id,inicio_em,fim_em FROM ate_chefias WHERE id=?1',sub),{papel:'SUBSTITUTA',pessoa_id:PESSOA.SUBST,titular_chefia_id:c.ch,inicio_em:em(1),fim_em:em(5)});
 assert.equal((await um(c.db,'SELECT substituicao_id FROM ate_afastamentos WHERE id=?1',a.id)).substituicao_id,sub);
 // A substituição que sustenta o afastamento não encerra nem encurta sozinha.
 nao(await c.op('ATE.CHEFIA.SUBSTITUIR','TITULAR',{acao:'ENCERRAR',id:sub,versao:1,unidade_id:G}),'CONFLITO','AFASTAMENTO_DEPENDE');nao(await c.op('ATE.CHEFIA.SUBSTITUIR','TITULAR',{acao:'ALTERAR',id:sub,versao:1,unidade_id:G,fim:em(4)}),'CONFLITO','AFASTAMENTO_DEPENDE');
 nao((await afast(c,'SUBST',em(2),em(3))).r,'CONFLITO','PESSOA_EM_SUBSTITUICAO');nao((await c.substituir(c.ch,'SERVIDORA',em(4),em(6))).r,'CONFLITO','SUBSTITUICAO_JA_EXISTE');
 // Encerrar o afastamento não encerra a substituição.
 ok(await c.op('ATE.AFASTAMENTO.GRAVAR','TITULAR',{acao:'ENCERRAR',id:a.id,versao:1,unidade_id:G}));assert.equal((await um(c.db,'SELECT encerrada_em FROM ate_chefias WHERE id=?1',sub)).encerrada_em,null);
 // Quem já está afastada não vira chefia sem que o afastamento seja refeito com substituição.
 const sai=await afast(c,'SERVIDORA',em(1),em(9));ok(sai.r);ok(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id:c.ch,versao:1}));
 nao((await c.chefia('SERVIDORA')).r,'CONFLITO','PESSOA_AFASTADA');
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('G-20 em paralelo: encerrar a substituição e registrar o afastamento ao mesmo tempo, nunca chefia afastada e descoberta',async t=>{
 const c=await comChefia(t);
 for(let i=0;i<4;i++){
  const s=await c.substituir(c.ch,'SUBST',em(1),em(5));ok(s.r);
  const encerra=()=>c.op('ATE.CHEFIA.SUBSTITUIR','TITULAR',{acao:'ENCERRAR',id:s.id,versao:1,unidade_id:G}),sai=()=>afast(c,'TITULAR',em(1),em(5)).then(x=>x.r);
  const r=await Promise.all(i%2?[encerra(),sai()]:[sai(),encerra()]);assert.deepEqual(r.map(x=>x.resposta).sort(),['CONFLITO','SUCESSO'],JSON.stringify(r));
  const af=await um(c.db,'SELECT id,versao FROM ate_afastamentos WHERE encerrado_em IS NULL');
  if(af){ok(await c.op('ATE.AFASTAMENTO.GRAVAR','TITULAR',{acao:'ENCERRAR',id:af.id,versao:af.versao,unidade_id:G}));ok(await encerra());}
 }
});

test('destinoPrevisto: a tabela da seção 3.2, sem banco',()=>{
 const f={setor:'s',modo:'PESSOA',pessoa:'p',pessoa_no_setor:1,pessoa_edita:1,afastada:0,cobertura:null,cobertura_no_setor:0,cobertura_edita:0,cobertura_afastada:0};const fora={...f,afastada:1,cobertura:'q',cobertura_no_setor:1,cobertura_edita:1};
 for(const [x,responsavel,motivo] of [[null,null,'SERVICO_SEM_SETOR'],[{...f,setor:null},null,'SERVICO_SEM_SETOR'],[{...f,modo:null},null,'CHEFIA_DISTRIBUI'],[{...f,modo:'CHEFIA_DISTRIBUI'},null,'CHEFIA_DISTRIBUI'],[f,'p','DIRETO'],[{...f,pessoa_no_setor:0},null,'PESSOA_SEM_ACESSO'],[{...f,pessoa_edita:0},null,'PESSOA_SEM_ACESSO'],
  [{...f,afastada:1},null,'AFASTADA_SEM_COBERTURA'],[fora,'q','COBERTURA'],[{...fora,cobertura_edita:0},null,'COBERTURA_SEM_ACESSO'],[{...fora,cobertura_no_setor:0},null,'COBERTURA_SEM_ACESSO'],[{...fora,cobertura_afastada:1},null,'COBERTURA_AFASTADA'],[{...fora,pessoa_edita:0},null,'PESSOA_SEM_ACESSO'],
  [{...f,modo:'EQUIPE_DO_SETOR',pessoa:null,alguem_edita:1},null,'EQUIPE_DO_SETOR'],[{...f,modo:'EQUIPE_DO_SETOR',pessoa:null,alguem_edita:0},null,'SETOR_SEM_QUEM_ATENDA']])assert.deepEqual(destinoPrevisto(x),{responsavel,motivo},JSON.stringify(x));
});

test('DIS-R11: "Qualquer pessoa do setor" serve à etapa financeira do BUSP sem chefia, só com quem tem vínculo e permissão no setor',async t=>{
 const c=await cenario1A(t),C=SETOR.CONT,fin='BUSP.FINANCEIRO';
 ok(await c.op('ATE.SERVICO.SETOR','MESTRE',{id:c.novo(),servico:fin,unidade_id:C,versao:0}));
 const definir=(modo,versao,x={},quem='MESTRE')=>c.op('ATE.DESTINO.GRAVAR',quem,{unidade_id:C,itens:[{id:c.novo(),versao,servico:fin,modo,...x}]});
 const ler=async()=>{const r=await c.op('ATE.CONFIG.CONSULTAR','MESTRE',{unidade_id:C});ok(r);return r.resultado.servicos.find(s=>s.codigo===fin);};
 const setorNaTela=async()=>{const r=await c.op('ATE.CARGOS.CONSULTAR','MESTRE',{});ok(r);const u=r.resultado.setores.find(x=>x.id===C);return [u.servicos,u.com_chefia,u.precisa_chefia];};
 assert.deepEqual(await setorNaTela(),[1,0,1],'enquanto a chefia distribui, o setor precisa de chefia');
 // Sem chefia no setor, quem configura é a administração. A equipe do setor não.
 nao(await definir('EQUIPE_DO_SETOR',0,{},'CONTADORA'),'NEGADO','SEM_CARGO_NO_SETOR');
 nao(await definir('EQUIPE_DO_SETOR',0,{pessoa_id:PESSOA.CONTADORA}),'RECUSADO','CAMPO_INVALIDO','aberto ao setor não aponta pessoa');nao(await definir('CHEFIA_DISTRIBUI',0,{pessoa_id:PESSOA.CONTADORA}),'RECUSADO','CAMPO_INVALIDO');
 ok(await definir('EQUIPE_DO_SETOR',0));assert.deepEqual(await setorNaTela(),[1,0,0],'aberto ao setor, o pedido não depende de chefia');
 // A permissão dada só ao setor mostra o menu, mas não basta na 2ª via do BUSP: a tela avisa.
 let s=await ler();assert.deepEqual([s.destino.modo,s.destino.pessoa_id,s.destino.versao,s.previsto.responsavel,s.previsto.motivo],['EQUIPE_DO_SETOR',null,1,null,'SETOR_SEM_QUEM_ATENDA']);
 // Permissão pessoal para alguém de fora do setor também não resolve.
 ok(await c.regras({pessoa:PESSOA.DOCENTE},{'painel-financeiro':2}));assert.equal((await ler()).previsto.motivo,'SETOR_SEM_QUEM_ATENDA');
 ok(await c.regras({pessoa:PESSOA.CONTADORA},{'painel-financeiro':1}));assert.equal((await ler()).previsto.motivo,'SETOR_SEM_QUEM_ATENDA','só consulta não atende');
 ok(await c.regras({pessoa:PESSOA.CONTADORA},{'painel-financeiro':2}));assert.equal((await ler()).previsto.motivo,'EQUIPE_DO_SETOR');
 // O vínculo encerrado tira a pessoa da conta, mesmo com a permissão.
 await c.db.prepare("UPDATE pes_vinculos SET encerrado_em=?1,motivo_encerramento='Saída fictícia' WHERE pessoa_id=?2").bind(AGORA.slice(0,10),PESSOA.CONTADORA).run();assert.equal((await ler()).previsto.motivo,'SETOR_SEM_QUEM_ATENDA');
 // Volta a "a chefia distribui" como qualquer destino, com versão e histórico.
 nao(await definir('CHEFIA_DISTRIBUI',0),'CONFLITO','VERSAO_SUPERADA');ok(await definir('CHEFIA_DISTRIBUI',1));assert.deepEqual(await setorNaTela(),[1,0,1]);
 assert.deepEqual((await sql(c.db,"SELECT anterior_json,novo_json FROM ate_historico WHERE registro='DESTINO' ORDER BY id")).map(h=>[JSON.parse(h.anterior_json).modo,JSON.parse(h.novo_json).modo]),[['CHEFIA_DISTRIBUI','EQUIPE_DO_SETOR'],['EQUIPE_DO_SETOR','CHEFIA_DISTRIBUI']]);
 // O banco recusa a combinação errada, mesmo fora da operação.
 for(const [modo,pessoa] of [['EQUIPE_DO_SETOR',PESSOA.CONTADORA],['CHEFIA_DISTRIBUI',PESSOA.CONTADORA],['PESSOA',null]])await assert.rejects(c.db.prepare("INSERT INTO ate_destinos(id,unidade_id,servico_codigo,modo_codigo,pessoa_id,versao,inicio_em,fim_em,definido_por_pessoa_id) VALUES(?1,?2,'TRT',?3,?4,9,?5,?5,?6)").bind(c.novo(),G,modo,pessoa,AGORA,PESSOA.MESTRE).run(),/CHECK/);
});

test('DIS-R11: um setor com serviços nos dois jeitos continua precisando de chefia, e a chefia pode abrir um serviço à equipe',async t=>{
 const c=await comChefia(t);
 ok(await c.destino([{servico:'TRT',modo:'EQUIPE_DO_SETOR'},{servico:'HAB',modo:'PESSOA',pessoa_id:PESSOA.SERVIDORA}]));
 const s=await c.servicos();assert.deepEqual([s.TRT.previsto.motivo,s.HAB.previsto.motivo,s.EXC.previsto.motivo],['EQUIPE_DO_SETOR','DIRETO','CHEFIA_DISTRIBUI']);
 assert.equal((await c.op('ATE.CARGOS.CONSULTAR','MESTRE',{})).resultado.setores.find(u=>u.id===G).precisa_chefia,1);
});
