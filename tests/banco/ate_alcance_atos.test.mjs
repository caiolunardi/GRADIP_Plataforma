// Etapa 1B, parte 4: quem atende e por qual autoridade (CAR-R02, CAR-R05,
// ATE-R11, ESC-R06, N-04, AUD-09, AUD-10; ressalva 03; DIS-R11).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1B,ENV_1B,ok,recusa,PESSOA,CONTA,SESSAO,SETOR,EDITA_TUDO,em,sql,um,P,AGORA} from './apoio/ate_filas.mjs';
import {relogio} from './apoio/cenario.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
import {contaDaPropriaSessao} from '../../worker/banco/modulos/ace.mjs';
import {identidadeDoAdaptador} from '../../worker/banco/identidade.mjs';
import {leituraPeloToken} from '../../worker/banco/modulos/doc/doc-leitura.mjs';

const T='TITULAR',A='SERVIDORA',B='SERVIDOR';
const alcance=async(c,exec)=>(await c.evento(exec)).detalhe.alcance;

test('atender sem responsável: a chefia fica com o pedido ao decidir, não ao anotar; no que está com um servidor, continua com ele; o mestre não fica',async t=>{
 const c=await cenario1B(t);
 const solto=await c.semear('TRT');let exec=c.novo();ok(await c.op('TRT.PEDIDO.CONCLUIR',T,{id:solto.id,versao:1,avisar:false},exec));
 assert.deepEqual(await alcance(c,exec),[{servico:'TRT',setor:SETOR.GRAD,cargo:'TITULAR',autoridade:'CHEFIA'}]);
 assert.equal((await c.item(solto.id)).pessoa,PESSOA[T]);assert.deepEqual((await c.movimentos(solto.id)).map(m=>[m.tipo_codigo,m.para_pessoa_id,m.autoridade]),[['ATENDIMENTO',PESSOA[T],'CHEFIA']]);
 assert.deepEqual((await c.conclusoes(solto.id)).map(x=>[x.responsavel_pessoa_id,x.unidade_id,x.autor_pessoa_id]),[[PESSOA[T],SETOR.GRAD,PESSOA[T]]],'a conclusão já conta com ela');
 assert.equal((await c.op('TRT.PEDIDO.CONCLUIR',T,{id:solto.id,versao:1,avisar:false},exec)).resposta,'REPETICAO');assert.equal((await c.movimentos(solto.id)).length,1);
 const nota=await c.semear('EXC');ok(await c.op('EXC.NOTA.ACRESCENTAR',T,{id:nota.id,texto:'Nota da chefia'}));assert.equal(await c.item(nota.id,'EXC'),null);
 const dele=await c.semear('HAB');ok(await c.atribuir(dele.id,B,T,{servico:'HAB'}));exec=c.novo();ok(await c.op('HAB.PEDIDO.CONCLUIR',T,{id:dele.id,versao:1,avisar:false},exec));
 assert.equal((await c.item(dele.id,'HAB')).pessoa,PESSOA[B]);assert.deepEqual((await c.conclusoes(dele.id,'HAB')).map(x=>[x.responsavel_pessoa_id,x.autor_pessoa_id]),[[PESSOA[B],PESSOA[T]]]);
 const m=await c.semear('TRP');exec=c.novo();ok(await c.op('TRP.ITEM.DECIDIR','MESTRE',{id:m.id,versao:1,decisoes:[{ordem:1,decisao:'TRANCADA'}],avisar:false},exec));
 assert.equal(await c.item(m.id,'TRP'),null);assert.equal((await alcance(c,exec))[0].autoridade,'MESTRE','o mestre atende e o acesso fica registrado');
 // Gravação recusada não muda o responsável.
 const conflito=await c.semear('TRT');assert.equal((await c.op('TRT.PEDIDO.CONCLUIR',T,{id:conflito.id,versao:9,avisar:false})).motivo,'VERSAO_SUPERADA');assert.equal(await c.item(conflito.id),null);
});

test('chefia sem o menu: o cargo abre o serviço, com edição, até o fim da vigência; o bloqueio pessoal e o outro setor continuam fechados',async t=>{
 const c=await cenario1B(t);
 // O setor deixa de dar os menus: a servidora ganha o dela, a chefia fica sem.
 ok(await c.regras({pessoa:PESSOA[A]},EDITA_TUDO));ok(await c.regras({setor:SETOR.GRAD},{diplomas:1}));
 const p=await c.semear('TRT');ok(await c.atribuir(p.id,A));
 const menus=async(quem,ligada=true)=>(await contaDaPropriaSessao(c.db,SESSAO[quem],CONTA[quem],'EQUIPE',AGORA,true,ligada)).menus;
 assert.equal((await menus(T,false))['gerenciador-trancamento'],0,'com a chave desligada, o menu é o de sempre');
 const m=await menus(T);assert.deepEqual([m['gerenciador-trancamento'],m['gerenciador-busp'],m.diplomas,m.pessoas,m['painel-financeiro'],m.formularios,m.setores],[2,2,2,2,0,0,0]);assert.equal((await menus(B))['gerenciador-trancamento'],0);
 // O portal lê a conta por esta operação: os mesmos menus, todos, para a chefia e para quem não tem cargo.
 const conta=async quem=>ok(await c.op('PES.PORTAL.CONSULTAR',quem,{})).menus;assert.deepEqual(await conta(T),m);assert.deepEqual(await conta(B),await menus(B));
 const lista=ok(await c.op('TRT.PEDIDOS.LISTAR',T,{estado:'PENDENTE'}));assert.deepEqual([lista.total,lista.editar],[1,1]);
 const ficha=ok(await c.op('TRT.PEDIDO.ABRIR',T,{id:p.id}));assert.deepEqual([ficha.atendimento.autoridade,ficha.atendimento.cargo,ficha.atendimento.responsavel],['CHEFIA','TITULAR',{id:PESSOA[A],nome:'Carla Fictícia',eu:0}]);
 let exec=c.novo();ok(await c.op('TRT.PEDIDO.CONCLUIR',T,{id:p.id,versao:1,avisar:false},exec));assert.deepEqual((await alcance(c,exec))[0],{servico:'TRT',setor:SETOR.GRAD,cargo:'TITULAR',autoridade:'CHEFIA'});
 assert.equal((await um(c.db,'SELECT perfil_codigo AS p FROM aud_eventos WHERE execucao_id=?1',exec)).p,null,'pelo cargo, sem perfil');
 assert.equal((await c.op('TRT.RELATORIO.GERAR',T,{})).resposta,'SUCESSO');assert.equal(ok(await c.op('DIP.PROCESSOS.LISTAR',T,{})).editar,1,'menu só de leitura, mas o cargo edita');
 // Quem não tem cargo nem menu recebe a recusa de sempre.
 assert.deepEqual(recusa(await c.op('TRT.PEDIDOS.LISTAR',B,{estado:'PENDENTE'})),['NEGADO','PERFIL_SEM_OPERACAO']);
 assert.equal((await c.op('BUSP.FINANCEIRO.LISTAR',T,{})).resposta,'NEGADO','o cargo não abre o outro setor');
 assert.equal((await c.op('ACE.PORTAL.CONSULTAR',T,{tipo:'SETOR',id:SETOR.GRAD})).resposta,'NEGADO','nem a administração do portal');
 // Substituta: vale dentro do período, com o cargo dela no registro.
 const titular=(await um(c.db,"SELECT id FROM ate_chefias WHERE pessoa_id=?1 AND papel='TITULAR'",PESSOA[T])).id;
 // Só se indica quem tem acesso (CAR-R04); se ele cai depois, o cargo abre.
 ok(await c.regras({pessoa:PESSOA.SUBST},EDITA_TUDO));ok((await c.substituir(titular,'SUBST',em(1),em(5))).r);ok(await c.regras({pessoa:PESSOA.SUBST},{diplomas:1}));const q=await c.semear('TRT');
 assert.equal((await c.op('TRT.PEDIDO.ABRIR','SUBST',{id:q.id})).motivo,'PERFIL_SEM_OPERACAO');
 await relogio(c.db,em(2));const fila=criarServico({env:ENV_1B,db:c.db,agora:()=>em(2)});exec=c.novo();
 const r=await fila.alterar('TRT.PEDIDO.CONCLUIR',{identidade:c.conta.SUBST,execucao_id:exec,dados:{id:q.id,versao:1,avisar:false}});ok(r);assert.deepEqual((await alcance(c,exec))[0],{servico:'TRT',setor:SETOR.GRAD,cargo:'SUBSTITUTA',autoridade:'CHEFIA'});
 await relogio(c.db,em(6));const depois=criarServico({env:ENV_1B,db:c.db,agora:()=>em(6)});assert.equal((await depois.alterar('TRT.PEDIDO.ABRIR',{identidade:c.conta.SUBST,execucao_id:c.novo(),dados:{id:q.id}})).resposta,'NEGADO','acabou a substituição');
 await relogio(c.db,AGORA);
 // O bloqueio pessoal gravado pelo mestre não é contornado pelo cargo (CAR-R05).
 await c.db.prepare("INSERT INTO ace_portal_acessos(id,pessoa_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES(?1,?2,?3,?4,?5)").bind(c.novo(),PESSOA[T],JSON.stringify({'gerenciador-trancamento':0}),AGORA,PESSOA.MESTRE).run().catch(async()=>{ok(await c.regras({pessoa:PESSOA[T]},{'gerenciador-trancamento':0},{semTrava:true}));});
 assert.equal((await menus(T))['gerenciador-trancamento'],0);assert.equal((await c.op('TRT.PEDIDOS.LISTAR',T,{estado:'PENDENTE'})).resposta,'NEGADO');assert.equal((await c.op('EXC.PEDIDOS.LISTAR',T,{estado:'PENDENTE'})).resposta,'SUCESSO');
});

test('arquivo: o bilhete vale enquanto a pessoa alcança o pedido; transferiu, o bilhete em aberto deixa de abrir (ESC-R06, AUD-09)',async t=>{
 const c=await cenario1B(t);await c.comBusp();await c.db.prepare("UPDATE int_clientes SET conta_execucao='adaptador@exemplo.invalid',ativo=1 WHERE codigo='ADAPTADOR_WORKSPACE'").run();
 const robo=identidadeDoAdaptador({cliente:'ADAPTADOR_WORKSPACE',contaExecucao:'adaptador@exemplo.invalid'});
 const usar=async(r,servico=c.servico)=>{const l=await leituraPeloToken(c.db,r.devolvido.leitura);return servico.alterar('DOC.LEITURA.USAR',{identidade:robo,execucao_id:c.novo(),dados:{leitura_id:l.id}});};
 for(const [s,op,dona,outra,chefe] of [['DIP','DIP.DOCUMENTO.ABRIR',A,B,T],['COL','COL.DOCUMENTO.ABRIR',A,B,T],['BUSP','BUSP.DOCUMENTO.ABRIR',A,B,T],['SOL.IDENTIFICACAO','SOL.IDENTIFICACAO.ANEXO_ABRIR',A,B,T],['BUSP.FINANCEIRO','BUSP.FINANCEIRO.DOCUMENTO_ABRIR','FINANCEIRO','CONTADORA','CONTADORA']]){
  const p=await c.semear(s),d=await c.arquivo(p),dados={id:p.id,documento_id:d};ok(await c.atribuir(p.id,dona,chefe,{servico:s,origem:p.origem}),s);
  const abrir=q=>c.op(op,q,dados);
  const um1=await abrir(dona);ok(um1,op);assert.equal((await usar(um1)).resposta,'SUCESSO',op);assert.equal((await usar(um1)).motivo,'LEITURA_INDISPONIVEL','uso único');
  if(outra!==chefe)assert.deepEqual(recusa(await abrir(outra)),['NEGADO','PEDIDO_NAO_ENCONTRADO'],op);
  const pendente=await abrir(dona);ok(pendente);ok(await c.transferir(p.id,outra,chefe,{servico:s,origem:p.origem}),op);
  assert.equal((await usar(pendente)).motivo,'LEITURA_INDISPONIVEL',op+': emitido antes da transferência');
  const daChefia=await abrir(chefe);ok(daChefia);assert.equal((await usar(daChefia)).resposta,'SUCESSO',op);
 }
 // O mesmo arquivo em dois pedidos (reaproveitado na colação): vale o que alcança.
 const p1=await c.semear('COL'),p2=await c.semear('COL'),d=await c.arquivo(p1);await c.db.prepare("INSERT INTO col_documentos(solicitacao_id,versao,tipo_codigo,documento_id,origem) VALUES(?1,1,'RG',?2,'REUTILIZADO')").bind(p2.id,d).run();
 ok(await c.atribuir(p1.id,B,T,{servico:'COL'}));ok(await c.atribuir(p2.id,A,T,{servico:'COL'}));
 const r=await c.op('COL.DOCUMENTO.ABRIR',A,{id:p2.id,documento_id:d});ok(r);assert.equal((await usar(r)).resposta,'SUCESSO');
 // Com a virada desligada, o bilhete é o de sempre.
 const r2=await c.op('COL.DOCUMENTO.ABRIR',A,{id:p2.id,documento_id:d});ok(r2);ok(await c.virar(false));ok(await c.op('COL.DOCUMENTO.ABRIR',B,{id:p2.id,documento_id:d}));assert.equal((await usar(r2)).resposta,'SUCESSO');
});

test('diplomas: criar o processo não depende de alcance e ele nasce com quem criou; vincular exige os dois lados (N-04, AUD-10)',async t=>{
 const c=await cenario1B(t);
 const col=await c.semear('COL'),id=c.novo();const criar=await c.op('DIP.PROCESSO.ADICIONAR',A,{id,numero_usp:col.usp,periodo:'20271',habilitacoes:[{codigo:'0000',ano:2027}]});ok(criar);
 assert.equal((await c.item(id,'DIP','DIP')).pessoa,PESSOA[A]);assert.equal((await c.op('DIP.PROCESSO.ABRIR',A,{id})).resposta,'SUCESSO');assert.equal((await c.op('DIP.PROCESSO.ABRIR',B,{id})).motivo,'PEDIDO_NAO_ENCONTRADO');
 const vincular=q=>c.op('DIP.PEDIDO.VINCULAR',q,{id,versao:1,solicitacao_id:col.id,versao_pedido:1,motivo:'Mesma pessoa e colação'});
 assert.equal((await vincular(A)).motivo,'PEDIDO_NAO_ENCONTRADO','tem o processo, não tem o pedido');
 ok(await c.atribuir(col.id,B,T,{servico:'COL'}));assert.equal((await vincular(B)).motivo,'PEDIDO_NAO_ENCONTRADO','tem o pedido, não tem o processo');
 ok(await c.transferir(col.id,A,T,{servico:'COL'}));const exec=c.novo(),r=await c.op('DIP.PEDIDO.VINCULAR',A,{id,versao:1,solicitacao_id:col.id,versao_pedido:1,motivo:'Mesma pessoa e colação'},exec);ok(r);
 assert.deepEqual((await alcance(c,exec)).map(x=>[x.servico,x.autoridade]).sort(),[['COL','RESPONSAVEL'],['DIP','RESPONSAVEL']]);
 // Encaminhar à mão: precisa do pedido; o processo novo segue o destino do serviço.
 const outro=await c.semear('COL');assert.equal((await c.op('DIP.ENCAMINHAMENTO.EXECUTAR',A,{id:outro.id})).motivo,'PEDIDO_NAO_ENCONTRADO');
 // A tela da colação oferece para vincular só o processo que a pessoa alcança.
 const c3=await c.semear('COL'),pr=await c.semear('DIP',{mesma:c3.pessoa});ok(await c.atribuir(c3.id,A,T,{servico:'COL'}));ok(await c.atribuir(pr.id,B,T,{servico:'DIP',origem:'DIP'}));
 assert.deepEqual(ok(await c.op('COL.PEDIDO.ABRIR',A,{id:c3.id})).processos_candidatos,[]);assert.equal(ok(await c.op('COL.PEDIDO.ABRIR',T,{id:c3.id})).processos_candidatos.length,1);
});

test('fila aberta ao setor: qualquer pessoa da equipe atende, quem decide fica registrado e dois não concluem o mesmo pedido (DIS-R11, AT-10)',async t=>{
 const c=await cenario1B(t);await c.comBusp();ok(await c.destino('TRT','EQUIPE_DO_SETOR'));
 const p=await c.semear('TRT',{recebido:em(0)});await relogio(c.db,em(1));
 for(const q of [A,B])assert.equal(ok(await c.op('TRT.PEDIDOS.LISTAR',q,{estado:'PENDENTE'})).total,1,q);
 const [ra,rb]=await Promise.all([A,B].map(q=>c.op('TRT.PEDIDO.CONCLUIR',q,{id:p.id,versao:1,avisar:false})));
 assert.deepEqual([ra.resposta,rb.resposta].sort(),['CONFLITO','SUCESSO'],JSON.stringify([ra,rb]));const venceu=ra.resposta==='SUCESSO'?A:B;
 assert.equal((await c.item(p.id)).pessoa,PESSOA[venceu]);assert.deepEqual((await c.movimentos(p.id)).map(m=>[m.tipo_codigo,m.autoridade]),[['ATENDIMENTO','EQUIPE']]);assert.equal((await c.conclusoes(p.id)).length,1);
 // Na Contabilidade: a etapa financeira aberta ao setor não abre a da Graduação.
 ok(await c.destino('BUSP.FINANCEIRO','EQUIPE_DO_SETOR',null,{quem:'CONTADORA',setor:SETOR.CONT}));const b=await c.semear('BUSP.FINANCEIRO',{recebido:em(1)});await relogio(c.db,em(2));
 assert.equal((await c.op('BUSP.FINANCEIRO.ABRIR','FINANCEIRO',{id:b.id})).resposta,'SUCESSO');assert.equal((await c.op('BUSP.PEDIDO.ABRIR','FINANCEIRO',{id:b.id})).resposta,'NEGADO');assert.equal((await c.op('BUSP.PEDIDO.ABRIR',A,{id:b.id})).motivo,'PEDIDO_NAO_ENCONTRADO');
 const nova=c.novo();await c.db.prepare("UPDATE pes_pessoas SET numero_usp='1000001' WHERE id=?1").bind(P.ALUNO).run();void nova;
});

test('consulta liberada: abre só para ler, até a data; a mesma pessoa não grava, e a ficha diz que é consulta',async t=>{
 const c=await cenario1B(t);const p=await c.semear('EXC');
 const lote=c.novo();await c.db.batch([c.db.prepare("INSERT INTO ate_consultas(id,pessoa_id,servico_codigo,origem,origem_id,inicio_em,fim_em,liberada_por_pessoa_id) VALUES(?1,?2,'EXC','SOL',?3,?4,?5,?6)").bind(lote,PESSOA[B],p.id,AGORA,em(3),PESSOA[T])]);
 const f=ok(await c.op('EXC.PEDIDO.ABRIR',B,{id:p.id}));assert.equal(f.atendimento.autoridade,'CONSULTA');assert.equal(ok(await c.op('EXC.PEDIDOS.LISTAR',B,{estado:'PENDENTE'})).total,1);
 assert.equal((await c.op('EXC.NOTA.ACRESCENTAR',B,{id:p.id,texto:'x'})).motivo,'PEDIDO_NAO_ENCONTRADO');assert.equal((await c.op('EXC.ITEM.DECIDIR',B,{id:p.id,versao:1,decisoes:[{ordem:1,decisao:'EXCLUIDA'}],avisar:false})).motivo,'PEDIDO_NAO_ENCONTRADO');
 await relogio(c.db,em(4));const s=criarServico({env:ENV_1B,db:c.db,agora:()=>em(4)});assert.equal((await s.alterar('EXC.PEDIDO.ABRIR',{identidade:c.conta[B],execucao_id:c.novo(),dados:{id:p.id}})).motivo,'PEDIDO_NAO_ENCONTRADO');
});

test('chave e virada: sem as duas, tudo responde como antes; operação sem declaração não passa com a chave ligada',async t=>{
 const c=await cenario1B(t,{virada:false});const p=await c.semear('TRT');
 for(const q of [A,B,T,'MESTRE'])assert.equal(ok(await c.op('TRT.PEDIDOS.LISTAR',q,{estado:'PENDENTE'})).total,1,q+' sem virada');
 const f=ok(await c.op('TRT.PEDIDO.ABRIR',A,{id:p.id}));assert.equal(f.atendimento,null);assert.equal((await c.op('TRT.RELATORIO.GERAR',A,{})).resposta,'SUCESSO');
 ok(await c.op('TRT.PEDIDO.CONCLUIR',A,{id:p.id,versao:1,avisar:false}));assert.equal(await c.item(p.id),null);
 ok(await c.virar());const q=await c.semear('TRT');assert.equal((await c.op('TRT.PEDIDO.ABRIR',A,{id:q.id})).motivo,'PEDIDO_NAO_ENCONTRADO');
 // Parada de emergência: a chave sai do Worker e o portal é o de antes, com a virada gravada.
 const semChave=criarServico({env:{...ENV_1B,CHAMADOS_1B:undefined},db:c.db,agora:()=>AGORA});
 const antigo=await semChave.alterar('TRT.PEDIDO.ABRIR',{identidade:c.conta[A],execucao_id:c.novo(),dados:{id:q.id}});ok(antigo);assert.equal('atendimento' in antigo.resultado,false);
 ok(await c.virar(false));assert.equal((await c.op('TRT.PEDIDO.ABRIR',A,{id:q.id})).resposta,'SUCESSO');
});
