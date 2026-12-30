// Etapa 1B, parte 2: pedido novo na fila certa, o que muda a fila sem ninguém
// mexer no pedido e com quem ele estava em cada conclusão (DIS-R01 a R05, R09,
// DPL-R02, ATE-R09, ATE-R11; SA-01, ressalva 06 e G-19).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1B,ENV_1B,ok,recusa,SETOR,PESSOA,em,sql,um,AGORA,P} from './apoio/ate_filas.mjs';
import {relogio} from './apoio/cenario.mjs';
import {destinoPrevisto,fatosDoDestinoSql,responsavelPrevistoSql} from '../../worker/banco/ate-regras.mjs';
import {devolverSemAcesso} from '../../worker/banco/rotinas.mjs';

const T='TITULAR',A='SERVIDORA',B='SERVIDOR';
const afastar=(c,pessoa,cobertura,extra={},quem=T)=>c.op('ATE.AFASTAMENTO.GRAVAR',quem,{acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:SETOR.GRAD,pessoa_id:PESSOA[pessoa],inicio:null,fim:em(10),cobertura_pessoa_id:cobertura?PESSOA[cobertura]:null,...extra});
const mv=m=>[m.tipo_codigo,m.para_pessoa_id,m.unidade_origem_id,m.unidade_destino_id,m.autor_pessoa_id,m.autoridade,m.versao];

test('destino: a decisão em SQL é a mesma de destinoPrevisto em todas as combinações',async t=>{
 const c=await cenario1B(t);
 const x={servico:"'TRT'",menu:"'gerenciador-trancamento'",setor:`'${SETOR.GRAD}'`,t:`'${AGORA}'`};
 const conferir=async rotulo=>{
  const l=await um(c.db,`SELECT ${fatosDoDestinoSql(x)} AS fatos,${responsavelPrevistoSql(x)} AS pessoa`);
  const f=JSON.parse(l.fatos),js=destinoPrevisto(f);assert.equal(l.pessoa,js.responsavel,rotulo+' '+js.motivo);return js.motivo;};
 const vistos=[await conferir('sem destino')];
 for(const [modo,p] of [['CHEFIA_DISTRIBUI',null],['EQUIPE_DO_SETOR',null],['PESSOA',A]]){ok(await c.destino('TRT',modo,p));vistos.push(await conferir(modo));}
 const af=c.novo();ok(await afastar(c,A,null,{id:af}));vistos.push(await conferir('afastada sem cobertura'));
 await c.db.prepare('UPDATE ate_afastamentos SET cobertura_pessoa_id=?1 WHERE id=?2').bind(PESSOA[B],af).run();vistos.push(await conferir('afastada com cobertura'));
 ok(await c.regras({pessoa:PESSOA[B]},{'gerenciador-trancamento':1}));vistos.push(await conferir('cobertura só lê'));
 ok(await c.regras({pessoa:PESSOA[B]},{'gerenciador-trancamento':2}));const af2=c.novo();ok(await afastar(c,B,null,{id:af2}));vistos.push(await conferir('cobertura afastada'));
 await relogio(c.db,em(11));x.t=`'${em(11)}'`;vistos.push(await conferir('voltou'));
 ok(await c.regras({pessoa:PESSOA[A]},{'gerenciador-trancamento':0}));vistos.push(await conferir('sem acesso'));
 assert.deepEqual(vistos,['CHEFIA_DISTRIBUI','CHEFIA_DISTRIBUI','EQUIPE_DO_SETOR','DIRETO','AFASTADA_SEM_COBERTURA','COBERTURA','COBERTURA_SEM_ACESSO','COBERTURA_AFASTADA','DIRETO','PESSOA_SEM_ACESSO']);
});

test('pedido novo: entra no setor do serviço com quem o destino manda; a 2ª via do BUSP entra nas duas filas; sem virada, nada é gravado',async t=>{
 const c=await cenario1B(t,{virada:false});
 const antes=await c.trt();assert.equal(await c.item(antes),null,'sem virada, nenhum registro');
 ok(await c.virar());
 const solto=await c.trt();assert.deepEqual((await c.movimentos(solto)).map(mv),[['ENTRADA',null,null,SETOR.GRAD,null,'SISTEMA',1]]);
 ok(await c.destino('TRT','PESSOA',A));const dela=await c.trt();assert.deepEqual((await c.movimentos(dela)).map(mv),[['ENTRADA',PESSOA[A],null,SETOR.GRAD,null,'SISTEMA',1]]);
 // Mudar o destino vale para os próximos (DIS-R03); com a pessoa fora, vai para quem cobre.
 ok(await afastar(c,A,B));const coberto=await c.trt();assert.equal((await c.item(coberto)).pessoa,PESSOA[B]);assert.equal((await c.item(dela)).pessoa,PESSOA[A]);
 ok(await c.regras({pessoa:PESSOA[B]},{'gerenciador-trancamento':0}));assert.equal((await c.item(await c.trt())).pessoa,null,'cobertura sem acesso: a chefia distribui');
 const b=await c.busp();assert.deepEqual([(await c.item(b,'BUSP')).setor,(await c.item(b,'BUSP.FINANCEIRO')).setor],[SETOR.GRAD,SETOR.CONT]);
 // Reenvio da mesma chave não entra duas vezes.
 const id=c.novo(),dados={id,chave_envio:c.novo(),nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',cpf:'529.982.247-25',observacoes:'Pedido fictício.',caso:'PERDA_EXTRAVIO',anexos:[]},exec=c.novo();
 await c.db.prepare("UPDATE sol_solicitacoes SET estado_codigo='CANCELADO',encerrado_em=?2 WHERE id=?1").bind(b,AGORA).run();
 ok(await c.aluno('BUSP.PEDIDO.ENVIAR',dados,exec));
 assert.equal((await c.aluno('BUSP.PEDIDO.ENVIAR',dados,exec)).resposta,'REPETICAO');assert.equal((await c.movimentos(id,'BUSP')).length,1);
 assert.equal(await c.item(antes),null,'pedido anterior não ganha registro sozinho (HIS-R01)');
 // Depois de voltar atrás, os novos deixam de entrar pelas filas.
 ok(await c.virar(false));assert.equal(await c.item(await c.trt()),null);
});

test('identificação pendente: o pedido entra também na fila de identificação',async t=>{
 const c=await cenario1B(t);const id=c.novo();
 const r=await c.aluno('TRT.PEDIDO.ENVIAR',{id,chave_envio:c.novo(),nome_informado:'Outro Nome Fictício',numero_usp_informado:'1000001',ingresso_ano:2021,divergencia:true,email_contato:'um@exemplo.invalid',justificativa:'TEXTO',confirmou:true,ciente_pendente:true,declaracao_versao:(await import('../../worker/banco/modulos/trt.mjs')).DECLARACAO});ok(r);
 assert.deepEqual((await sql(c.db,'SELECT servico_codigo,responsavel_pessoa_id AS p FROM ate_itens WHERE origem_id=?1 ORDER BY 1',id)),[{servico_codigo:'SOL.IDENTIFICACAO',p:null},{servico_codigo:'TRT',p:null}]);
});

test('processo de diploma: criado à mão fica com quem cadastrou; quem não atende no setor só cadastra',async t=>{
 const c=await cenario1B(t);
 await c.db.batch([c.db.prepare("UPDATE pes_pessoas SET numero_usp='1000001' WHERE id=?1").bind(P.ALUNO),
  c.db.prepare("INSERT OR IGNORE INTO ins_cursos(id,codigo_jupiter,nome,ativo,criado_em) SELECT '00000000-0000-4000-8000-0000000c0001','47012','Psicologia',1,?1 WHERE NOT EXISTS(SELECT 1 FROM ins_cursos WHERE codigo_jupiter='47012')").bind(AGORA)]).catch(()=>{});
 const adicionar=async(quem,periodo)=>{const id=c.novo();const r=await c.op('DIP.PROCESSO.ADICIONAR',quem,{id,numero_usp:'1000001',periodo,habilitacoes:[{codigo:'0000',ano:2027}]});return {id,r};};
 const {id,r}=await adicionar(A,'20271');ok(r);
 assert.deepEqual((await c.movimentos(id,'DIP','DIP')).map(mv),[['CRIACAO',PESSOA[A],null,SETOR.GRAD,PESSOA[A],'RESPONSAVEL',1]]);
 // O cancelamento encerra: a trilha marca a conclusão com quem estava com o processo.
 const x=c.novo();ok(await c.op('DIP.PROCESSO.CANCELAR',A,{id,versao:1,motivo:'Cadastro em duplicidade.'},x));
 const [fim]=await c.conclusoes(id,'DIP','DIP');assert.deepEqual([fim.estado_codigo,fim.responsavel_pessoa_id,fim.unidade_id,fim.evento_seq],['CANCELADO',PESSOA[A],SETOR.GRAD,(await c.evento(x)).seq]);
 // A chefia cadastra e fica com ele no cargo; alguém de outro setor, não.
 const chefe=await adicionar(T,'20271');ok(chefe.r);const m=(await c.movimentos(chefe.id,'DIP','DIP'))[0];assert.deepEqual([m.tipo_codigo,m.para_pessoa_id,m.cargo,m.autoridade],['CRIACAO',PESSOA[T],'TITULAR','CHEFIA']);
 ok(await c.op('DIP.PROCESSO.CANCELAR',T,{id:chefe.id,versao:1,motivo:'Cadastro em duplicidade.'}));
 await c.db.prepare('UPDATE pes_vinculos SET unidade_id=?1 WHERE pessoa_id=?2').bind(SETOR.SEC,PESSOA.MESTRE).run();
 const fora=await adicionar('MESTRE','20271');ok(fora.r);assert.deepEqual((await c.movimentos(fora.id,'DIP','DIP')).map(mv),[['ENTRADA',null,null,SETOR.GRAD,null,'SISTEMA',1]]);
});

test('SA-01 e ressalva 06: cada conclusão guarda setor e responsável daquele momento, mesmo com horários iguais, mudança de lotação ou transferência depois',async t=>{
 const c=await cenario1B(t);const id=await c.trt(),tr=(para,quem,vv)=>c.op('ATE.ITEM.TRANSFERIR',quem,{origem:'SOL',id,servico:'TRT',versao:vv,pessoa_id:PESSOA[para]});
 const concluir=async quem=>{const e=c.novo();ok(await c.op('TRT.PEDIDO.CONCLUIR',quem,{id,versao:await c.versao(id)},e),'concluir');return e;};
 // G-19: transferência real antes da conclusão. O relógio do teste está parado:
 // tudo acontece no mesmo milissegundo, e a ordem vem do número do evento.
 ok(await c.atribuir(id,A));ok(await tr(B,A,2));const e1=await concluir(B);ok(await tr('SUBST',B,3));
 let k=await c.conclusoes(id);assert.equal(k.length,1);
 assert.deepEqual([k[0].evento_seq,k[0].responsavel_pessoa_id,k[0].unidade_id,k[0].autor_pessoa_id],[(await c.evento(e1)).seq,PESSOA[B],SETOR.GRAD,PESSOA[B]]);
 const ms=await c.movimentos(id);assert.deepEqual(ms.map(m=>[m.unidade_origem_id,m.unidade_destino_id]),[[null,SETOR.GRAD],[SETOR.GRAD,SETOR.GRAD],[SETOR.GRAD,SETOR.GRAD],[SETOR.GRAD,SETOR.GRAD]],'só a primeira entrada não tem origem');
 assert.equal(new Set(ms.map(m=>m.ocorrido_em)).size,1);
 // Mudar a pessoa de setor não reescreve por onde o pedido passou.
 await c.db.prepare('UPDATE pes_vinculos SET unidade_id=?1 WHERE pessoa_id=?2').bind(SETOR.SEC,PESSOA[B]).run();
 assert.deepEqual([await c.movimentos(id),await c.conclusoes(id)],[ms,k]);
 // Reabrir e concluir de novo gera outra linha, com quem está agora.
 ok(await c.op('TRT.PEDIDO.REABRIR','SUBST',{id,versao:await c.versao(id)}),'reabrir');await concluir('SUBST');
 k=await c.conclusoes(id);assert.deepEqual(k.map(x=>x.responsavel_pessoa_id),[PESSOA[B],PESSOA.SUBST]);
 // Sem movimentação: vale o setor que o serviço tinha na data da conclusão.
 const [velho]=await c.semearTrt(1);const e=c.novo();ok(await c.op('TRT.PEDIDO.CONCLUIR',T,{id:velho,versao:1},e));
 const [s]=await c.conclusoes(velho);assert.equal(s.unidade_id,SETOR.GRAD);
});

test('serviço que muda de setor (K-08): fica com quem também atende no setor novo; os outros abertos vão para "Sem responsável" dele; os concluídos e o caminho ficam',async t=>{
 const c=await cenario1B(t);const [a,b,d]=[await c.trt(),await c.trt(),await c.trt()];ok(await c.atribuir(a,A));ok(await c.atribuir(b,A));ok(await c.atribuir(d,B));
 // Na reorganização, uma das pessoas já trabalha também no setor novo.
 await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,'DOCENTE',?3,'EQUIPE','2026-12-01T00:00:00.000Z')").bind(c.novo(),PESSOA[B],SETOR.SEC).run();
 await c.db.prepare("UPDATE sol_solicitacoes SET estado_codigo='CONCLUIDO',encerrado_em=?2 WHERE id=?1").bind(b,AGORA).run();
 ok((await c.chefia('DOCENTE',SETOR.SEC)).r);ok(await c.regras({setor:SETOR.SEC},{'gerenciador-trancamento':2}));
 ok(await c.op('ATE.SERVICO.SETOR','MESTRE',{servico:'TRT',unidade_id:SETOR.SEC,id:c.novo(),versao:0}));
 assert.deepEqual([await c.item(a),(await c.item(b)).setor],[{pessoa:null,setor:SETOR.SEC,versao:3},SETOR.GRAD]);
 assert.deepEqual(await c.item(d),{pessoa:PESSOA[B],setor:SETOR.SEC,versao:3});ok(await c.op('TRT.PEDIDO.CONCLUIR',B,{id:d,versao:1,avisar:false}));
 const m=(await c.movimentos(a)).at(-1);assert.deepEqual([m.tipo_codigo,m.de_pessoa_id,m.unidade_origem_id,m.unidade_destino_id,m.autoridade],['MUDANCA_DE_SETOR',PESSOA[A],SETOR.GRAD,SETOR.SEC,'MESTRE']);
 // A chefia nova distribui; a antiga e quem estava com ele não alcançam mais.
 for(const quem of [T,A])assert.deepEqual(recusa(await c.op('ATE.ITEM.HISTORICO',quem,{origem:'SOL',id:a,servico:'TRT'})),['NEGADO','PEDIDO_NAO_ENCONTRADO'],quem);
 const h=ok(await c.op('ATE.ITEM.HISTORICO','DOCENTE',{origem:'SOL',id:a,servico:'TRT'}));
 assert.deepEqual([h.movimentos[0].de,h.movimentos[0].setor_origem,h.movimentos[0].setor_destino],[null,'GRADIP','SECF'],'de outro setor aparece só a sigla (DIS-R08)');
 assert.equal((await c.item(await c.trt())).setor,SETOR.SEC);
});

test('afastamento: a fila só muda de mãos se a chefia pedir, na mesma gravação e com a quantidade que ela viu',async t=>{
 const c=await cenario1B(t);const ids=await c.semearTrt(3);for(const id of ids)ok(await c.atribuir(id,A));const cv=await c.trt();ok(await c.atribuir(cv,B));
 await c.db.prepare("UPDATE sol_solicitacoes SET estado_codigo='CONCLUIDO',encerrado_em=?2 WHERE id=?1").bind(ids[2],AGORA).run();
 assert.equal((await afastar(c,A,null,{levar_fila:2})).motivo,'CAMPO_INVALIDO');assert.equal((await afastar(c,A,B,{levar_fila:101})).motivo,'CAMPO_INVALIDO');
 assert.deepEqual(recusa(await afastar(c,A,B,{levar_fila:3})),['CONFLITO','FILA_MUDOU']);
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_afastamentos')).n,0,'recusou os dois juntos');
 const exec=c.novo(),id=c.novo();ok(await c.op('ATE.AFASTAMENTO.GRAVAR',T,{acao:'REGISTRAR',id,versao:0,unidade_id:SETOR.GRAD,pessoa_id:PESSOA[A],inicio:null,fim:em(10),cobertura_pessoa_id:PESSOA[B],levar_fila:2},exec));
 assert.deepEqual([(await c.item(ids[0])).pessoa,(await c.item(ids[1])).pessoa,(await c.item(ids[2])).pessoa],[PESSOA[B],PESSOA[B],PESSOA[A]],'o concluído continua com quem concluiu');
 const m=(await c.movimentos(ids[0])).at(-1);assert.deepEqual([m.tipo_codigo,m.cargo,m.autoridade,m.lote_id],['REDISTRIBUICAO','TITULAR','CHEFIA',exec]);
 // Na volta, nada retorna sozinho.
 ok(await c.op('ATE.AFASTAMENTO.GRAVAR',T,{acao:'ENCERRAR',id,versao:1,unidade_id:SETOR.GRAD}));assert.equal((await c.item(ids[0])).pessoa,PESSOA[B]);
 // Sem pedir, a fila fica. Quem cobre precisa atender os serviços da fila.
 ok(await c.regras({pessoa:PESSOA.SUBST},{'gerenciador-trancamento':1}));
 assert.deepEqual(recusa(await afastar(c,B,'SUBST',{levar_fila:3})),['CONFLITO','PESSOA_SEM_ACESSO']);ok(await afastar(c,B,'SUBST'));assert.equal((await c.item(cv)).pessoa,PESSOA[B]);
 // Com a chave desligada, o afastamento da 1A continua igual e a opção recusa.
 const {criarServico}=await import('../../worker/banco/servico.mjs');const s=criarServico({env:{...ENV_1B,CHAMADOS_1B:undefined},db:c.db,agora:()=>AGORA});
 const sem=x=>s.alterar('ATE.AFASTAMENTO.GRAVAR',{identidade:c.conta[T],execucao_id:c.novo(),dados:{acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:SETOR.GRAD,pessoa_id:PESSOA[A],inicio:null,fim:em(10),cobertura_pessoa_id:PESSOA.MESTRE,...x}});
 assert.deepEqual(recusa(await sem({levar_fila:1})),['CONFLITO','FUNCAO_DESLIGADA']);ok(await sem({}));
});

test('perda de acesso: o alcance acaba na hora, a chefia redistribui e a rotina registra a volta a "Sem responsável"',async t=>{
 const c=await cenario1B(t);const [a,b,feito,deOutra]=await c.semearTrt(4);for(const id of [a,b,feito])ok(await c.atribuir(id,A));ok(await c.atribuir(deOutra,B));
 await c.db.prepare("UPDATE sol_solicitacoes SET estado_codigo='CONCLUIDO',encerrado_em=?2 WHERE id=?1").bind(feito,AGORA).run();
 const rotina=()=>devolverSemAcesso({...c.servico,agora:()=>AGORA,novoUuid:c.novo},c.db);
 assert.deepEqual(await rotina(),[],'sem perda, nada roda');
 ok(await c.regras({pessoa:PESSOA[A]},{'gerenciador-trancamento':1}));
 assert.deepEqual(recusa(await c.op('ATE.ITEM.HISTORICO',A,{origem:'SOL',id:a,servico:'TRT'})),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 // Antes mesmo da rotina, a chefia já dá outro destino.
 ok(await c.atribuir(a,B));
 assert.deepEqual((await rotina()).map(r=>r.resposta),['SUCESSO']);
 assert.deepEqual([(await c.item(b)).pessoa,(await c.item(feito)).pessoa,(await c.item(deOutra)).pessoa],[null,PESSOA[A],PESSOA[B]]);
 const m=(await c.movimentos(b)).at(-1);assert.deepEqual([m.tipo_codigo,m.de_pessoa_id,m.autor_pessoa_id,m.autoridade],['PERDA_DE_ACESSO',PESSOA[A],null,'SISTEMA']);
 assert.deepEqual(await rotina(),[]);
 // A pessoa volta a ter acesso: o que saiu não retorna sozinho.
 ok(await c.regras({pessoa:PESSOA[A]},{'gerenciador-trancamento':2}));assert.equal((await c.item(b)).pessoa,null);
});
