// 2ª via do BUSP: aluno, Graduação, Contabilidade, recusas e permissões.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario,ENV_TESTE,P,I,S,UNIDADE,AGORA,sql,um} from './apoio/cenario.mjs';
import {uuid} from './apoio/cenario.mjs';
import {identidadeDoAdaptador} from '../../worker/banco/identidade.mjs';
import {leituraPeloToken} from '../../worker/banco/modulos/doc/doc-leitura.mjs';
import {servicosGoogle,carregarAdaptador,simples} from './apoio/google_apps.mjs';

const env={...ENV_TESTE,MODULOS_HABILITADOS:ENV_TESTE.MODULOS_HABILITADOS+',busp,trt',ORIGENS:'https://equipe.exemplo.invalid=EQUIPE'};
let n=880000;const id=()=>uuid(++n);
const sha='ab'.repeat(32);
const anexo=(tipo,i)=> ({id:id(),tipo_codigo:tipo,formato:'PDF',tamanho_bytes:1200+i,sha256:sha});
// CPF só na perda/extravio (Pix); roubo/furto anexa só o B.O. (07/12/2026).
const base=(extra={})=>({id:id(),chave_envio:id(),nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',...(extra.caso==='PERDA_EXTRAVIO'?{cpf:'529.982.247-25'}:{}),observacoes:'Pedido fictício de teste.',...extra});
async function criar(t){
 const c=await cenario({env});t.after(()=>c.fechar());
 await c.db.prepare("UPDATE ins_servicos SET regime='CONTINUO' WHERE codigo='BUSP'").run();
 await c.db.prepare("UPDATE ace_sessoes SET portal=CASE WHEN id=?1 THEN 'ALUNO' ELSE 'EQUIPE' END").bind(S.ALUNO).run();
 await c.db.prepare("UPDATE busp_configuracao SET email_financeiro='contabilidade@exemplo.invalid' WHERE id=1").run();
 const atrib="INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'busp',?3,'2027-01-01T00:00:00.000Z','2027-01-01T00:00:00.000Z',?4)";
 await c.db.prepare(atrib).bind(id(),P.EQUIPE,'GRADUACAO',P.GESTOR).run();
 await c.db.prepare(atrib).bind(id(),P.GESTOR,'CONTABILIDADE',P.GESTOR).run();
 await c.db.prepare(atrib).bind(id(),P.LEITOR,'LEITOR',P.GESTOR).run();
 c.op=(quem,codigo,dados)=>c.servico.alterar(codigo,{identidade:c.quem[quem],execucao_id:id(),dados});
 return c;
}
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};

test('BUSP: roubo segue análise, emissão e retirada; perda passa pela Contabilidade',async t=>{
 const c=await criar(t);
 const inicio=ok(await c.op('aluno','BUSP.FORMULARIO.CONSULTAR',{}));
 assert.equal(inicio.taxa,'R$ 18,38');assert.equal(inicio.local,null);assert.equal(inicio.horario,null);assert.equal(inicio.prazo,null);assert.equal(inicio.dica,null);
 const cfg=ok(await c.op('equipe','BUSP.CONFIGURACAO.SALVAR',{versao:1,email_financeiro:'contabilidade@exemplo.invalid',taxa:'R$ 18,38',local:'',horario:'',prazo:'',dica:''}));
 assert.equal(cfg.taxa,'R$ 18,38');assert.equal(cfg.dica,null);
 assert.equal((ok(await c.op('aluno','BUSP.FORMULARIO.CONSULTAR',{}))).taxa,'R$ 18,38');
 const roubo=base({caso:'ROUBO_FURTO',anexos:[anexo('BUSP_BO',1)]});
 const r=ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',roubo));
 assert.equal(r.estado_codigo,'PENDENTE_ANALISE');assert.equal(r.protocolo_curto,roubo.id.slice(0,8));
 assert.equal((await um(c.db,"SELECT caso FROM busp_pedidos WHERE solicitacao_id=?1",roubo.id)).caso,'ROUBO_FURTO');
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM sol_textos_restritos WHERE solicitacao_id=?1 AND campo='CPF'",roubo.id)).n,0,'roubo/furto não guarda CPF');
 assert.equal((await um(c.db,'SELECT count(*) n FROM doc_solicitacao_documentos WHERE solicitacao_id=?1',roubo.id)).n,1);
 // Meus documentos oferece "Enviar de novo" enquanto o boletim não chega (08/12/2026).
 const docs=ok(await c.op('aluno','DOC.DOCUMENTOS.CONSULTAR',{})).documentos,bo=docs.find(d=>d.tipo_codigo==='BUSP_BO');
 assert.equal(bo.pode_reenviar,1);assert.equal(bo.estado,'AGUARDANDO_TRANSFERENCIA');assert.match(bo.sha256,/^[0-9a-f]{64}$/);
 assert.equal(bo.solicitacao_id,roubo.id,'o comprovante filtra os anexos pelo pedido');
 assert.ok(ok(await c.op('aluno','DOC.ANEXO.LIBERAR',{documento_id:bo.id})),'o aluno pode pedir novo bilhete');
 assert.equal((await c.op('gestor','BUSP.PEDIDO.EMITIR',{id:roubo.id,versao:1,avisar:true})).motivo,'PERFIL_SEM_OPERACAO');
 const emitido=ok(await c.op('equipe','BUSP.PEDIDO.EMITIR',{id:roubo.id,versao:1,avisar:true}));
 assert.equal(emitido.estado_codigo,'EMITIDO');
 // Entrada única "Pedidos" (24/12/2026): só o aviso de retirada tira o emitido de "em andamento".
 const andamento=async estado=>ok(await c.op('aluno','TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,estado}));
 assert.equal((await andamento('ABERTA')).total,1);assert.equal((await andamento('ENCERRADA')).total,0);
 const aviso=ok(await c.op('equipe','BUSP.PEDIDO.AVISAR',{id:roubo.id,versao:emitido.versao,reenviar:false}));
 assert.ok(aviso.versao>emitido.versao);
 assert.equal((await andamento('ABERTA')).total,0);const retirada=await andamento('ENCERRADA');assert.equal(retirada.pedidos[0].situacao,'Disponível para retirada');assert.deepEqual([retirada.resumo.abertos,retirada.resumo.encerrados],[0,1]);
 const deNovo=await c.op('equipe','BUSP.PEDIDO.AVISAR',{id:roubo.id,versao:aviso.versao,reenviar:false});
 assert.equal(deNovo.motivo,'REENVIO_NECESSARIO');
 ok(await c.op('equipe','BUSP.PEDIDO.AVISAR',{id:roubo.id,versao:aviso.versao,reenviar:true}));
 const perda=base({caso:'PERDA_EXTRAVIO'});
 const p=ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',perda));
 assert.equal(p.estado_codigo,'AGUARDANDO_FINANCEIRO');
 const fila=ok(await c.op('gestor','BUSP.FINANCEIRO.LISTAR',{aba:'pendentes'}));
 assert.equal(fila.total,1);assert.equal(fila.pedidos[0].id,perda.id);assert.ok(!JSON.stringify(fila).includes('529'));
 assert.equal((await c.op('equipe','BUSP.FINANCEIRO.CONFIRMAR',{id:perda.id,versao:1,recibo:anexo('BUSP_RECIBO',2),recolhimento:anexo('BUSP_RECOLHIMENTO',3)})).motivo,'PERFIL_SEM_OPERACAO');
 assert.equal((await c.op('equipe','BUSP.PEDIDO.EMITIR',{id:perda.id,versao:1,avisar:false})).motivo,'ESTADO_NAO_PERMITE');
 const conf=await c.op('gestor','BUSP.FINANCEIRO.CONFIRMAR',{id:perda.id,versao:1,recibo:anexo('BUSP_RECIBO',4),recolhimento:anexo('BUSP_RECOLHIMENTO',5)});
 assert.equal(conf.resposta,'SUCESSO',JSON.stringify(conf));
 assert.equal(conf.resultado.estado_codigo,'PENDENTE_EMISSAO');
 assert.ok(conf.devolvido?.bilhetes?.recibo&&conf.devolvido?.bilhetes?.recolhimento);
 assert.equal((await um(c.db,'SELECT count(*) n FROM doc_documentos d JOIN doc_solicitacao_documentos l ON l.documento_id=d.id WHERE l.solicitacao_id=?1',perda.id)).n,2);
 const quem=await um(c.db,'SELECT confirmado_por_pessoa_id AS quem FROM busp_pedidos WHERE solicitacao_id=?1',perda.id);
 assert.equal(quem.quem,P.GESTOR);
 const em=ok(await c.op('equipe','BUSP.PEDIDO.EMITIR',{id:perda.id,versao:conf.resultado.versao,avisar:false}));
 ok(await c.op('equipe','BUSP.PEDIDO.AVISAR',{id:perda.id,versao:em.versao,reenviar:false}));
 const msgs=await sql(c.db,'SELECT assunto,corpo_texto FROM int_mensagens ORDER BY criada_em');
 assert.ok(msgs.some(m=>m.assunto.includes('Emissão concluída')));
 assert.ok(msgs.some(m=>m.assunto.includes('Disponível para retirada')));
 assert.ok(msgs.some(m=>m.assunto.includes('Recolhimento confirmado')&&m.corpo_texto.includes('Serviço Técnico de Apoio Financeiro')));
 const avisoFin=msgs.find(m=>m.assunto.includes('Recolhimento e Recibo'));
 assert.match(avisoFin.corpo_texto,/N\.USP: 1000001/);
 assert.match(avisoFin.corpo_texto,/https:\/\/equipe\.exemplo\.invalid\/#\/servidor\/painel-financeiro/);
 assert.ok(msgs.every(m=>!/529\.?982/.test(m.assunto+m.corpo_texto)),'nenhum e-mail leva o CPF');
 assert.equal(ok(await c.op('gestor','BUSP.FINANCEIRO.ABRIR',{id:perda.id})).cpf,'529.982.247-25','o CPF continua na ficha');
 assert.match(msgs.find(m=>m.corpo_texto.includes('QR Code')).corpo_texto,/Serviço Técnico de Apoio Financeiro/);
 const resumo=ok(await c.op('equipe','BUSP.PAINEL.RESUMO',{}));
 assert.equal(resumo.analise,0);assert.equal(resumo.sem_aviso,0);
});

test('BUSP: recusa defeito, CPF, cadastro trocado, repetição, cancelamento de perda e leitor sem escrita',async t=>{
 const c=await criar(t);
 assert.equal((await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'DEFEITO'}))).motivo,'ATENDIMENTO_PRESENCIAL');
 assert.equal((await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'PERDA_EXTRAVIO',cpf:'111.111.111-11'}))).motivo,'CPF_INVALIDO');
 assert.equal((await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'PERDA_EXTRAVIO',cpf:''}))).motivo,'CPF_INVALIDO');
 assert.equal((await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'ROUBO_FURTO',cpf:'529.982.247-25',anexos:[anexo('BUSP_BO',1)]}))).motivo,'CAMPO_INVALIDO');
 assert.equal((await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'PERDA_EXTRAVIO',numero_usp_informado:'999'}))).motivo,'CADASTRO_DIVERGENTE');
 assert.equal((await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'ROUBO_FURTO'}))).motivo,'ANEXO_OBRIGATORIO');
 const pedido=base({caso:'ROUBO_FURTO',anexos:[anexo('BUSP_BO',1)]});
 ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',pedido));
 assert.equal((await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'PERDA_EXTRAVIO'}))).motivo,'PEDIDO_EM_ABERTO');
 assert.equal((await c.op('gestor','BUSP.PEDIDO.CANCELAR',{id:pedido.id,versao:1,motivo:'Boletim sem o cartão.'})).motivo,'PERFIL_SEM_OPERACAO');
 assert.equal((await c.op('leitor','BUSP.PEDIDO.CANCELAR',{id:pedido.id,versao:1,motivo:'Leitor não decide.'})).motivo,'PERFIL_SEM_OPERACAO');
 const cancelado=ok(await c.op('equipe','BUSP.PEDIDO.CANCELAR',{id:pedido.id,versao:1,motivo:'Boletim sem o cartão.'}));
 assert.equal(cancelado.estado_codigo,'CANCELADO');
 assert.equal((await um(c.db,'SELECT count(*) n FROM busp_pedidos WHERE solicitacao_id=?1',pedido.id)).n,1);
 const perda=ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'PERDA_EXTRAVIO'})));
 assert.equal((await c.op('equipe','BUSP.PEDIDO.CANCELAR',{id:perda.id,versao:1})).motivo,'CAMPO_INVALIDO');
 const lista=ok(await c.op('leitor','BUSP.PEDIDOS.LISTAR',{lista:'CANCELADO'}));
 assert.equal(lista.total,1);assert.equal(lista.pedidos[0].protocolo,pedido.id.slice(0,8));
 assert.equal((await c.op('aluno','BUSP.FINANCEIRO.LISTAR',{})).motivo,'PERFIL_SEM_OPERACAO');
});

test('BUSP: o administrador opera os dois lados; usuário comum não recebe os dois perfis',async t=>{
 const c=await criar(t);
 await c.db.prepare('DELETE FROM ace_atribuicoes WHERE modulo_codigo=?1 AND pessoa_id=?2').bind('busp',P.GESTOR).run();
 assert.equal((await c.op('gestor','BUSP.FINANCEIRO.LISTAR',{})).motivo,'PERFIL_SEM_OPERACAO');
 assert.equal((await c.op('gestor','BUSP.PEDIDO.CANCELAR',{id:id(),versao:1,motivo:'Sem perfil.'})).motivo,'PERFIL_SEM_OPERACAO');
 await c.db.prepare('INSERT INTO ace_mestres (pessoa_id,identidade_id,registrada_em) VALUES (?1,?2,?3)').bind(P.GESTOR,I.GESTOR,'2027-01-01T00:00:00.000Z').run();
 const roubo=base({caso:'ROUBO_FURTO',anexos:[anexo('BUSP_BO',1)]});
 ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',roubo));
 assert.equal((ok(await c.op('gestor','BUSP.PEDIDO.CANCELAR',{id:roubo.id,versao:1,motivo:'Análise fictícia do administrador.'}))).estado_codigo,'CANCELADO');
 const perda=base({caso:'PERDA_EXTRAVIO'});
 ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',perda));
 const conf=await c.op('gestor','BUSP.FINANCEIRO.CONFIRMAR',{id:perda.id,versao:1,recibo:anexo('BUSP_RECIBO',2),recolhimento:anexo('BUSP_RECOLHIMENTO',3)});
 assert.equal(conf.resposta,'SUCESSO',JSON.stringify(conf));
 assert.equal(conf.resultado.estado_codigo,'PENDENTE_EMISSAO');
 await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,'SERVIDOR',?3,'EQUIPE',?4)").bind(id(),P.LEITOR,UNIDADE,AGORA).run();
 await c.db.prepare('DELETE FROM ace_atribuicoes WHERE modulo_codigo=?1 AND pessoa_id=?2').bind('busp',P.LEITOR).run();
 const umPerfil=await c.op('gestor','ACE.PORTAL.CONFIGURAR',{id:P.LEITOR,tipo:'PESSOA',config_nova_id:id(),versao:0,regras:{'gerenciador-busp':2}});
 assert.equal(umPerfil.resposta,'SUCESSO',JSON.stringify(umPerfil));
 assert.equal((await um(c.db,"SELECT perfil_codigo FROM ace_atribuicoes WHERE pessoa_id=?1 AND modulo_codigo='busp' AND revogada_em IS NULL",P.LEITOR)).perfil_codigo,'GRADUACAO');
 const ambos=await c.op('gestor','ACE.PORTAL.CONFIGURAR',{id:P.LEITOR,tipo:'PESSOA',config_nova_id:id(),versao:1,regras:{'gerenciador-busp':2,'painel-financeiro':2}});
 assert.equal(ambos.motivo,'PERFIL_JA_VIGENTE');
 const soFinanceiro=await c.op('gestor','ACE.PORTAL.CONFIGURAR',{id:P.LEITOR,tipo:'PESSOA',config_nova_id:id(),versao:1,regras:{'painel-financeiro':2}});
 assert.equal(soFinanceiro.resposta,'SUCESSO',JSON.stringify(soFinanceiro));
 assert.equal((await um(c.db,"SELECT perfil_codigo FROM ace_atribuicoes WHERE pessoa_id=?1 AND modulo_codigo='busp' AND revogada_em IS NULL",P.LEITOR)).perfil_codigo,'CONTABILIDADE');
 assert.equal((await um(c.db,"SELECT count(*) n FROM ace_atribuicoes WHERE pessoa_id=?1 AND modulo_codigo='busp' AND perfil_codigo='GRADUACAO' AND revogada_em IS NULL",P.LEITOR)).n,0);
});

test('BUSP: cancelamento do aluno, aviso, reativação e cancelamento da equipe',async t=>{
 const c=await criar(t);
 const perda=ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'PERDA_EXTRAVIO'})));
 assert.equal((await c.op('aluno','BUSP.ALUNO.CANCELAR',{id:perda.id,versao:1,declaracao:false})).motivo,'DECLARACAO_AUSENTE');
 assert.equal((await c.op('aluno','BUSP.ALUNO.CANCELAR',{id:perda.id,versao:1})).motivo,'DECLARACAO_AUSENTE');
 const fora=ok(await c.op('gestor','BUSP.FINANCEIRO.CONFIRMAR',{id:perda.id,versao:1,recibo:anexo('BUSP_RECIBO',1),recolhimento:anexo('BUSP_RECOLHIMENTO',2)}));
 assert.equal((await c.op('aluno','BUSP.ALUNO.CANCELAR',{id:perda.id,versao:fora.versao,declaracao:true})).motivo,'ESTADO_NAO_PERMITE');
 const outra=ok(await c.op('equipe','BUSP.PEDIDO.CANCELAR',{id:perda.id,versao:fora.versao,motivo:'Pedido fictício encerrado pela Graduação.'}));
 assert.equal(outra.estado_codigo,'CANCELADO');
 assert.equal((await um(c.db,'SELECT motivo_cancelamento AS m FROM busp_pedidos WHERE solicitacao_id=?1',perda.id)).m,'Pedido fictício encerrado pela Graduação.');
 assert.equal((await c.op('gestor','BUSP.FINANCEIRO.CONFIRMAR',{id:perda.id,versao:outra.versao,recibo:anexo('BUSP_RECIBO',3),recolhimento:anexo('BUSP_RECOLHIMENTO',4)})).motivo,'ESTADO_NAO_PERMITE');
 const aberta=ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'PERDA_EXTRAVIO'})));
 const cancelada=ok(await c.op('aluno','BUSP.ALUNO.CANCELAR',{id:aberta.id,versao:1,declaracao:true}));
 assert.equal(cancelada.estado_codigo,'CANCELADO');
 const aviso=await um(c.db,"SELECT corpo_texto FROM int_mensagens WHERE assunto LIKE '%pedido cancelado pelo aluno%'");
 assert.match(aviso.corpo_texto,/não gerar \/ desconsiderar o QR Code/);
 assert.ok(!/CPF|529/.test(aviso.corpo_texto),'o cancelamento não leva o CPF');
 assert.match(aviso.corpo_texto,/N\.USP: 1000001/);
 assert.match(aviso.corpo_texto,/Protocolo: /);
 const fila=ok(await c.op('gestor','BUSP.FINANCEIRO.LISTAR',{aba:'pendentes'}));
 assert.equal(fila.pedidos.find(p=>p.id===aberta.id).cancelado_pelo_aluno,1);
 const reativada=ok(await c.op('gestor','BUSP.FINANCEIRO.CONFIRMAR',{id:aberta.id,versao:cancelada.versao,recibo:anexo('BUSP_RECIBO',5),recolhimento:anexo('BUSP_RECOLHIMENTO',6)}));
 assert.equal(reativada.estado_codigo,'PENDENTE_EMISSAO');
 const trilha=await um(c.db,"SELECT valor_anterior,valor_novo FROM aud_alteracoes WHERE tabela='sol_solicitacoes' AND registro_id=?1 AND campo='estado_codigo' ORDER BY id DESC",aberta.id);
 assert.equal(trilha.valor_anterior,'CANCELADO');assert.equal(trilha.valor_novo,'PENDENTE_EMISSAO');
 ok(await c.op('equipe','BUSP.PEDIDO.CANCELAR',{id:aberta.id,versao:reativada.versao,motivo:'Encerra o pedido reativado neste teste.'}));
 const roubo=ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'ROUBO_FURTO',anexos:[anexo('BUSP_BO',7)]})));
 assert.equal((ok(await c.op('aluno','BUSP.ALUNO.CANCELAR',{id:roubo.id,versao:1}))).estado_codigo,'CANCELADO');
 assert.equal((await um(c.db,"SELECT count(*) n FROM int_mensagens WHERE assunto LIKE '%pedido cancelado pelo aluno%'")).n,1);
 const emitido=ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'ROUBO_FURTO',anexos:[anexo('BUSP_BO',8)]})));
 const pronto=ok(await c.op('equipe','BUSP.PEDIDO.EMITIR',{id:emitido.id,versao:1,avisar:false}));
 assert.equal((await c.op('equipe','BUSP.PEDIDO.CANCELAR',{id:emitido.id,versao:pronto.versao,motivo:'Tarde demais.'})).motivo,'ESTADO_NAO_PERMITE');
 assert.equal((await c.op('aluno','BUSP.ALUNO.CANCELAR',{id:emitido.id,versao:pronto.versao})).motivo,'ESTADO_NAO_PERMITE');
});

// AT-07 (AVI-R14, Frente B): os dois avisos ao Apoio Financeiro, conferidos
// também pelo adaptador real em modo de produção, com o Google simulado.
const PAINEL='https://equipe.exemplo.invalid/#/servidor/painel-financeiro',GRADUACAO='gradip@usp.br';
for(const [nome,email,responder] of [
 ['e-mail da USP','pessoa.ficticia@usp.br','pessoa.ficticia@usp.br'],
 ['subdomínio da USP','pessoa.ficticia@ip.usp.br','pessoa.ficticia@ip.usp.br'],
 ['Gmail','teste.ficticio@gmail.com',GRADUACAO],
 ['domínio parecido com o da USP','x@fakeusp.br',GRADUACAO],
 ['USP no começo de outro domínio','x@usp.br.evil.com',GRADUACAO],
])test(`BUSP AT-07: pedido e cancelamento chegam ao Apoio Financeiro sem CPF e com o link, aluno com ${nome}`,async t=>{
 const c=await criar(t);
 await c.db.prepare('UPDATE ace_identidades SET email_login=?1 WHERE id=?2').bind(email,I.ALUNO).run();
 const pedido=ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'PERDA_EXTRAVIO'})));
 ok(await c.op('aluno','BUSP.ALUNO.CANCELAR',{id:pedido.id,versao:1,declaracao:true}));
 const avisos=await sql(c.db,`SELECT m.id,m.assunto,m.corpo_texto,m.responder_para,d.endereco,d.papel FROM int_mensagens m JOIN int_mensagem_destinatarios d ON d.mensagem_id=m.id WHERE d.endereco='contabilidade@exemplo.invalid' ORDER BY m.assunto LIKE '%cancelado%'`);
 assert.equal(avisos.length,2);assert.match(avisos[0].assunto,/Recolhimento e Recibo/);assert.match(avisos[1].assunto,/cancelado pelo aluno/);
 const google=servicosGoogle({props:{AMBIENTE:'producao'}}),ad=carregarAdaptador(google);
 for(const a of avisos){
  assert.ok(!/529\.?982|CPF:/.test(a.assunto+a.corpo_texto),'sem CPF');
  assert.ok(a.corpo_texto.includes('Painel: '+PAINEL),'com o link do painel');
  assert.ok(a.corpo_texto.includes('Protocolo: '+pedido.id.slice(0,8)));assert.match(a.corpo_texto,/N\.USP: 1000001/);
  assert.equal(a.responder_para,responder);
  const r=simples(ad.N.executar(ad.g,{id:'tarefa-'+a.id,tipo_codigo:'GMAIL.MENSAGEM.ENVIAR',payload:{},mensagem:{id:a.id,assunto:a.assunto,corpo_texto:a.corpo_texto,responder_para:a.responder_para,destinatarios:[{endereco:a.endereco,papel:a.papel}]}}));
  assert.equal(r.resultado,'SUCESSO',JSON.stringify(r));
 }
 assert.deepEqual(google.rascunhos.map(r=>[r.para,r.opcoes.replyTo]),Array(2).fill(['contabilidade@exemplo.invalid',responder]));
 // O endereço do aluno segue no pedido novo, e só fora da USP a mensagem diz para onde vai a resposta.
 assert.ok(avisos[0].corpo_texto.includes('E-mail: '+email));
 assert.equal(avisos[0].corpo_texto.includes('A resposta a esta mensagem vai para o Serviço de Graduação.'),responder===GRADUACAO);
});

test('BUSP: serviço sazonal sem janela não recebe pedido',async t=>{
 const c=await criar(t);
 await c.db.prepare("UPDATE ins_servicos SET regime='SAZONAL' WHERE codigo='BUSP'").run();
 assert.equal((await c.op('aluno','BUSP.FORMULARIO.CONSULTAR',{})).resultado.aberto,0);
 assert.equal((await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'PERDA_EXTRAVIO'}))).motivo,'SERVICO_FECHADO');
});

// O aluno vê o próprio anexo dentro do portal (08/12/2026): bilhete de leitura
// consumido uma vez pelo adaptador; nunca o ID do Drive; ninguém mais abre por aqui.
test('BUSP: o aluno abre o próprio boletim pelo bilhete de leitura, só depois de recebido',async t=>{
 const c=await criar(t);
 await c.db.prepare("UPDATE int_clientes SET conta_execucao='adaptador@exemplo.invalid',ativo=1 WHERE codigo='ADAPTADOR_WORKSPACE'").run();
 const adaptador=identidadeDoAdaptador({cliente:'ADAPTADOR_WORKSPACE',contaExecucao:'adaptador@exemplo.invalid'});
 const usar=leitura_id=>c.servico.alterar('DOC.LEITURA.USAR',{identidade:adaptador,execucao_id:id(),dados:{leitura_id}});
 const roubo=base({caso:'ROUBO_FURTO',anexos:[anexo('BUSP_BO',7)]});ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',roubo));
 const bo=roubo.anexos[0];
 assert.equal((await c.op('aluno','DOC.DOCUMENTO.ABRIR',{documento_id:bo.id})).motivo,'DOCUMENTO_INDISPONIVEL','antes de chegar ao Drive não abre');
 await c.db.prepare("UPDATE doc_documentos SET estado='NO_DRIVE',drive_arquivo_id='arquivo-ficticio-bo',transferido_em=?2,versao=versao+1 WHERE id=?1").bind(bo.id,AGORA).run();
 const r=await c.op('aluno','DOC.DOCUMENTO.ABRIR',{documento_id:bo.id});ok(r);
 assert.equal(Object.hasOwn(r.resultado,'drive_arquivo_id'),false);assert.equal(r.resultado.sha256,sha);assert.match(r.devolvido.leitura,/^[A-Za-z0-9_-]{43}$/);
 const l=await leituraPeloToken(c.db,r.devolvido.leitura);
 const u=ok(await usar(l.id));assert.equal(u.documento_id,bo.id);assert.equal(u.drive_arquivo_id,'arquivo-ficticio-bo');
 assert.equal((await usar(l.id)).motivo,'LEITURA_INDISPONIVEL','uso único');
 for(const quem of ['equipe','gestor','leitor'])assert.equal((await c.op(quem,'DOC.DOCUMENTO.ABRIR',{documento_id:bo.id})).motivo,'FORA_DO_ESCOPO',quem);
 // Sessão encerrada entre a emissão e o uso: o adaptador não lê.
 const ab=await c.op('aluno','DOC.DOCUMENTO.ABRIR',{documento_id:bo.id});ok(ab);const r2=await leituraPeloToken(c.db,ab.devolvido.leitura);
 await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=?1,motivo_encerramento='SAIDA' WHERE id=?2").bind(AGORA,S.ALUNO).run();
 assert.equal((await usar(r2.id)).motivo,'LEITURA_INDISPONIVEL');
 assert.equal((await c.op('aluno','DOC.DOCUMENTO.ABRIR',{documento_id:bo.id,extra:1})).motivo,'CAMPO_INVALIDO');
});

// Reutilizar na Colação (08/12/2026): o aluno abre, para conferir, os
// documentos que o formulário oferece para reaproveitar (RG e certidão),
// mesmo sem pedido ligado (legado); histórico da equipe e documento de outra
// pessoa continuam fora.
test('Colação: o aluno abre pelo bilhete o RG que o formulário oferece para reutilizar; histórico da equipe e de outra pessoa, não',async t=>{
 const c=await criar(t);
 await c.db.prepare("UPDATE int_clientes SET conta_execucao='adaptador@exemplo.invalid',ativo=1 WHERE codigo='ADAPTADOR_WORKSPACE'").run();
 const adaptador=identidadeDoAdaptador({cliente:'ADAPTADOR_WORKSPACE',contaExecucao:'adaptador@exemplo.invalid'});
 const doc=(tipo,pessoa)=>{const d=id();return c.db.prepare("INSERT INTO doc_documentos (id,tipo_codigo,pessoa_id,origem,nome_arquivo,formato,tamanho_bytes,sha256,estado,drive_arquivo_id,recebido_em,transferido_em) VALUES (?1,?2,?3,'ENVIO_EQUIPE','legado.pdf','PDF',1200,?4,'NO_DRIVE','arquivo-ficticio-'||?1,?5,?5)").bind(d,tipo,pessoa,sha,AGORA).run().then(()=>d);};
 const rg=await doc('RG',P.ALUNO),historico=await doc('HISTORICO_PSI',P.ALUNO),alheio=await doc('RG',P.OUTRA);
 const r=await c.op('aluno','DOC.DOCUMENTO.ABRIR',{documento_id:rg});ok(r);assert.equal(Object.hasOwn(r.resultado,'drive_arquivo_id'),false);
 const l=await leituraPeloToken(c.db,r.devolvido.leitura);const u=ok(await c.servico.alterar('DOC.LEITURA.USAR',{identidade:adaptador,execucao_id:id(),dados:{leitura_id:l.id}}));assert.equal(u.documento_id,rg);
 assert.equal((await c.op('aluno','DOC.DOCUMENTO.ABRIR',{documento_id:historico})).motivo,'FORA_DO_ESCOPO');
 assert.equal((await c.op('aluno','DOC.DOCUMENTO.ABRIR',{documento_id:alheio})).motivo,'FORA_DO_ESCOPO');
});

// Conferência na hora do uso (08/12/2026): o adaptador não acha o arquivo do
// bilhete recém-usado; o documento fica INDISPONIVEL e some das sugestões.
test('Ausência no Drive: o adaptador avisa logo depois de usar o bilhete e o documento fica indisponível; sem uso, tarde ou repetido, não',async t=>{
 const c=await criar(t);
 await c.db.prepare("UPDATE int_clientes SET conta_execucao='adaptador@exemplo.invalid',ativo=1 WHERE codigo='ADAPTADOR_WORKSPACE'").run();
 const adaptador=identidadeDoAdaptador({cliente:'ADAPTADOR_WORKSPACE',contaExecucao:'adaptador@exemplo.invalid'});
 const sis=(codigo,dados)=>c.servico.alterar(codigo,{identidade:adaptador,execucao_id:id(),dados});
 const roubo=base({caso:'ROUBO_FURTO',anexos:[anexo('BUSP_BO',11)]});ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',roubo));const bo=roubo.anexos[0];
 await c.db.prepare("UPDATE doc_documentos SET estado='NO_DRIVE',drive_arquivo_id='arquivo-ficticio-ausente',transferido_em=?2,versao=versao+1 WHERE id=?1").bind(bo.id,AGORA).run();
 const emitir=async()=>leituraPeloToken(c.db,(await c.op('aluno','DOC.DOCUMENTO.ABRIR',{documento_id:bo.id})).devolvido.leitura);
 const l=await emitir();
 assert.equal((await sis('DOC.LEITURA.AUSENTE',{leitura_id:l.id,codigo:'ARQUIVO_AUSENTE'})).motivo,'LEITURA_INDISPONIVEL','antes de usar o bilhete');
 ok(await sis('DOC.LEITURA.USAR',{leitura_id:l.id}));
 assert.equal((await sis('DOC.LEITURA.AUSENTE',{leitura_id:l.id,codigo:'OUTRO'})).motivo,'CAMPO_INVALIDO');
 for(const quem of ['aluno','equipe'])assert.notEqual((await c.op(quem,'DOC.LEITURA.AUSENTE',{leitura_id:l.id,codigo:'ARQUIVO_AUSENTE'})).resposta,'SUCESSO',quem);
 const r=ok(await sis('DOC.LEITURA.AUSENTE',{leitura_id:l.id,codigo:'ARQUIVO_AUSENTE'}));assert.equal(r.estado,'INDISPONIVEL');
 assert.equal((await um(c.db,'SELECT estado FROM doc_documentos WHERE id=?1',bo.id)).estado,'INDISPONIVEL');
 assert.equal((await um(c.db,"SELECT count(*) n FROM aud_alteracoes WHERE tabela='doc_documentos' AND registro_id=?1 AND campo='estado' AND valor_novo='INDISPONIVEL'",bo.id)).n,1);
 assert.equal((await sis('DOC.LEITURA.AUSENTE',{leitura_id:l.id,codigo:'ARQUIVO_AUSENTE'})).motivo,'LEITURA_INDISPONIVEL','já indisponível');
 assert.equal((await c.op('aluno','DOC.DOCUMENTO.ABRIR',{documento_id:bo.id})).motivo,'DOCUMENTO_INDISPONIVEL');
 // Aviso tardio (mais de 5 minutos depois do uso) não marca.
 await c.db.prepare("UPDATE doc_documentos SET estado='NO_DRIVE',versao=versao+1 WHERE id=?1").bind(bo.id).run();
 const l2=await emitir();ok(await sis('DOC.LEITURA.USAR',{leitura_id:l2.id}));
 await c.db.prepare("UPDATE doc_leituras SET usado_em=strftime('%Y-%m-%dT%H:%M:%fZ',?2,'-6 minutes') WHERE id=?1").bind(l2.id,AGORA).run();
 assert.equal((await sis('DOC.LEITURA.AUSENTE',{leitura_id:l2.id,codigo:'ARQUIVO_NA_LIXEIRA'})).motivo,'LEITURA_INDISPONIVEL');
 assert.equal((await um(c.db,'SELECT estado FROM doc_documentos WHERE id=?1',bo.id)).estado,'NO_DRIVE');
});

// Troca do anexo pelo aluno (08/12/2026): só enquanto o pedido está no estado
// inicial; o antigo fica (DOC-R04), marcado pelo substituto.
test('BUSP: o aluno troca o boletim enquanto o pedido está pendente de análise; depois, não',async t=>{
 const c=await criar(t);
 const roubo=base({caso:'ROUBO_FURTO',anexos:[anexo('BUSP_BO',9)]});ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',roubo));
 const bo=roubo.anexos[0];
 await c.db.prepare("UPDATE doc_documentos SET estado='NO_DRIVE',drive_arquivo_id='arquivo-ficticio-bo-1',transferido_em=?2,versao=versao+1 WHERE id=?1").bind(bo.id,AGORA).run();
 let docs=ok(await c.op('aluno','DOC.DOCUMENTOS.CONSULTAR',{})).documentos;assert.equal(docs.find(d=>d.id===bo.id).pode_trocar,1);
 const novo={id:id(),formato:'PNG',tamanho_bytes:5000,sha256:'cd'.repeat(32)};
 for(const quem of ['equipe','gestor'])assert.equal((await c.op(quem,'DOC.ANEXO.TROCAR',{documento_id:bo.id,novo})).motivo,'FORA_DO_ESCOPO',quem);
 assert.equal((await c.op('aluno','DOC.ANEXO.TROCAR',{documento_id:bo.id,novo:{...novo,formato:'GIF'}})).motivo,'FORMATO_NAO_ACEITO');
 const r=ok(await c.op('aluno','DOC.ANEXO.TROCAR',{documento_id:bo.id,novo}));
 assert.equal(r.substitui_documento_id,bo.id);assert.match(r.nome_arquivo,/^Boletim de ocorrência - .+ \(troca 1\)\.png$/);
 const antigo=await um(c.db,'SELECT estado,drive_arquivo_id FROM doc_documentos WHERE id=?1',bo.id);assert.deepEqual(antigo,{estado:'NO_DRIVE',drive_arquivo_id:'arquivo-ficticio-bo-1'},'o antigo não é apagado');
 assert.equal((await um(c.db,'SELECT count(*) n FROM doc_solicitacao_documentos WHERE solicitacao_id=?1',roubo.id)).n,2);
 assert.equal((await c.op('aluno','DOC.ANEXO.TROCAR',{documento_id:bo.id,novo:{...novo,id:id()}})).motivo,'TROCA_INDISPONIVEL','o antigo já foi trocado');
 ok(await c.op('aluno','DOC.ANEXO.LIBERAR',{documento_id:novo.id}));
 docs=ok(await c.op('aluno','DOC.DOCUMENTOS.CONSULTAR',{})).documentos;
 assert.equal(docs.find(d=>d.id===bo.id).substituido,1);assert.equal(docs.find(d=>d.id===bo.id).pode_trocar,0);assert.equal(docs.find(d=>d.id===novo.id).pode_trocar,1);
 const ficha=ok(await c.op('equipe','BUSP.PEDIDO.ABRIR',{id:roubo.id}));
 const anexos=ficha.anexos??ficha.pedido?.anexos;assert.deepEqual(anexos.map(a=>[a.id,a.substituido,a.troca]),[[bo.id,1,0],[novo.id,0,1]]);
 // Com o pedido analisado, a troca fecha.
 await c.db.prepare("UPDATE sol_solicitacoes SET estado_codigo='EMITIDO' WHERE id=?1").bind(roubo.id).run();
 assert.equal((await c.op('aluno','DOC.ANEXO.TROCAR',{documento_id:novo.id,novo:{...novo,id:id()}})).motivo,'TROCA_INDISPONIVEL');
});

// A equipe abre o anexo pelo bilhete de leitura (08/12/2026), no lugar da
// prévia do Drive num iframe, que pedia login do Google.
test('BUSP: Graduação e leitor abrem o boletim pelo bilhete; a Contabilidade não abre roubo/furto',async t=>{
 const c=await criar(t);
 await c.db.prepare("UPDATE int_clientes SET conta_execucao='adaptador@exemplo.invalid',ativo=1 WHERE codigo='ADAPTADOR_WORKSPACE'").run();
 const adaptador=identidadeDoAdaptador({cliente:'ADAPTADOR_WORKSPACE',contaExecucao:'adaptador@exemplo.invalid'});
 const usar=leitura_id=>c.servico.alterar('DOC.LEITURA.USAR',{identidade:adaptador,execucao_id:id(),dados:{leitura_id}});
 const roubo=base({caso:'ROUBO_FURTO',anexos:[anexo('BUSP_BO',11)]});ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',roubo));const bo=roubo.anexos[0];
 const abrir=(quem,op='BUSP.DOCUMENTO.ABRIR',doc=bo.id)=>c.op(quem,op,{id:roubo.id,documento_id:doc});
 assert.equal((await abrir('equipe')).motivo,'DOCUMENTO_INDISPONIVEL','antes de chegar ao Drive não abre');
 await c.db.prepare("UPDATE doc_documentos SET estado='NO_DRIVE',drive_arquivo_id='arquivo-ficticio-bo-eq',transferido_em=?2,versao=versao+1 WHERE id=?1").bind(bo.id,AGORA).run();
 for(const quem of ['equipe','leitor']){
  const r=await abrir(quem);ok(r);assert.equal(Object.hasOwn(r.resultado,'drive_arquivo_id'),false,quem);
  const l=await leituraPeloToken(c.db,r.devolvido.leitura);const u=ok(await usar(l.id));assert.equal(u.drive_arquivo_id,'arquivo-ficticio-bo-eq',quem);
  assert.equal((await usar(l.id)).motivo,'LEITURA_INDISPONIVEL','uso único');
 }
 assert.equal((await abrir('gestor')).motivo,'PERFIL_SEM_OPERACAO','a Contabilidade não tem a operação da Graduação');
 assert.equal((await abrir('gestor','BUSP.FINANCEIRO.DOCUMENTO_ABRIR')).motivo,'DOCUMENTO_INDISPONIVEL','a Contabilidade só abre perda ou extravio');
 assert.equal((await abrir('equipe','BUSP.DOCUMENTO.ABRIR',id())).motivo,'DOCUMENTO_INDISPONIVEL','documento de outro pedido');
 // Perfil revogado entre a emissão e o uso: o adaptador não lê.
 const r=await abrir('equipe');ok(r);const l=await leituraPeloToken(c.db,r.devolvido.leitura);
 await c.db.prepare("UPDATE ace_atribuicoes SET revogada_em=?1,revogada_por_pessoa_id=?2,motivo_revogacao='Teste' WHERE pessoa_id=?3 AND modulo_codigo='busp'").bind(AGORA,P.GESTOR,P.EQUIPE).run();
 assert.equal((await usar(l.id)).motivo,'LEITURA_INDISPONIVEL');
});
