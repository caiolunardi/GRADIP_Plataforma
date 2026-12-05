// 2ª via do BUSP: aluno, Graduação, Contabilidade, recusas e permissões.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario,ENV_TESTE,P,I,S,UNIDADE,AGORA,sql,um} from './apoio/cenario.mjs';
import {uuid} from './apoio/cenario.mjs';

const env={...ENV_TESTE,MODULOS_HABILITADOS:ENV_TESTE.MODULOS_HABILITADOS+',busp',ORIGENS:'https://equipe.exemplo.invalid=EQUIPE'};
let n=880000;const id=()=>uuid(++n);
const sha='ab'.repeat(32);
const anexo=(tipo,i)=> ({id:id(),tipo_codigo:tipo,formato:'PDF',tamanho_bytes:1200+i,sha256:sha});
const base=(extra={})=>({id:id(),chave_envio:id(),nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',cpf:'529.982.247-25',observacoes:'Pedido fictício de teste.',...extra});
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
 assert.equal((await um(c.db,'SELECT count(*) n FROM doc_solicitacao_documentos WHERE solicitacao_id=?1',roubo.id)).n,1);
 assert.equal((await c.op('gestor','BUSP.PEDIDO.EMITIR',{id:roubo.id,versao:1,avisar:true})).motivo,'PERFIL_SEM_OPERACAO');
 const emitido=ok(await c.op('equipe','BUSP.PEDIDO.EMITIR',{id:roubo.id,versao:1,avisar:true}));
 assert.equal(emitido.estado_codigo,'EMITIDO');
 const aviso=ok(await c.op('equipe','BUSP.PEDIDO.AVISAR',{id:roubo.id,versao:emitido.versao,reenviar:false}));
 assert.ok(aviso.versao>emitido.versao);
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
 assert.match(avisoFin.corpo_texto,/529\.982\.247-25/);
 assert.match(avisoFin.corpo_texto,/N\.USP: 1000001/);
 assert.match(avisoFin.corpo_texto,/https:\/\/equipe\.exemplo\.invalid\/#\/servidor\/painel-financeiro/);
 assert.ok(msgs.filter(m=>!m.assunto.includes('Recolhimento e Recibo')).every(m=>!m.corpo_texto.includes('529')));
 assert.match(msgs.find(m=>m.corpo_texto.includes('QR Code')).corpo_texto,/Serviço Técnico de Apoio Financeiro/);
 const resumo=ok(await c.op('equipe','BUSP.PAINEL.RESUMO',{}));
 assert.equal(resumo.analise,0);assert.equal(resumo.sem_aviso,0);
});

test('BUSP: recusa defeito, CPF, cadastro trocado, repetição, cancelamento de perda e leitor sem escrita',async t=>{
 const c=await criar(t);
 assert.equal((await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'DEFEITO'}))).motivo,'ATENDIMENTO_PRESENCIAL');
 assert.equal((await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'ROUBO_FURTO',cpf:'111.111.111-11'}))).motivo,'CPF_INVALIDO');
 assert.equal((await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'PERDA_EXTRAVIO',numero_usp_informado:'999'}))).motivo,'CADASTRO_DIVERGENTE');
 assert.equal((await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'ROUBO_FURTO'}))).motivo,'ANEXO_OBRIGATORIO');
 const pedido=base({caso:'ROUBO_FURTO',anexos:[anexo('BUSP_BO',1)]});
 ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',pedido));
 assert.equal((await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'PERDA_EXTRAVIO'}))).motivo,'PEDIDO_EM_ABERTO');
 assert.equal((await c.op('gestor','BUSP.PEDIDO.CANCELAR',{id:pedido.id,versao:1,motivo:'Boletim sem o cartão.'})).motivo,'PERFIL_SEM_OPERACAO');
 assert.equal((await c.op('leitor','BUSP.PEDIDO.CANCELAR',{id:pedido.id,versao:1})).motivo,'PERFIL_SEM_OPERACAO');
 const cancelado=ok(await c.op('equipe','BUSP.PEDIDO.CANCELAR',{id:pedido.id,versao:1,motivo:'Boletim sem o cartão.'}));
 assert.equal(cancelado.estado_codigo,'CANCELADO');
 assert.equal((await um(c.db,'SELECT count(*) n FROM busp_pedidos WHERE solicitacao_id=?1',pedido.id)).n,1);
 const perda=ok(await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'PERDA_EXTRAVIO'})));
 assert.equal((await c.op('equipe','BUSP.PEDIDO.CANCELAR',{id:perda.id,versao:1})).motivo,'ESTADO_NAO_PERMITE');
 const lista=ok(await c.op('leitor','BUSP.PEDIDOS.LISTAR',{lista:'CANCELADO'}));
 assert.equal(lista.total,1);assert.equal(lista.pedidos[0].protocolo,pedido.id.slice(0,8));
 assert.equal((await c.op('aluno','BUSP.FINANCEIRO.LISTAR',{})).motivo,'PERFIL_SEM_OPERACAO');
});

test('BUSP: o administrador opera os dois lados; usuário comum não recebe os dois perfis',async t=>{
 const c=await criar(t);
 await c.db.prepare('DELETE FROM ace_atribuicoes WHERE modulo_codigo=?1 AND pessoa_id=?2').bind('busp',P.GESTOR).run();
 assert.equal((await c.op('gestor','BUSP.FINANCEIRO.LISTAR',{})).motivo,'PERFIL_SEM_OPERACAO');
 assert.equal((await c.op('gestor','BUSP.PEDIDO.CANCELAR',{id:id(),versao:1})).motivo,'PERFIL_SEM_OPERACAO');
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
 const umPerfil=await c.op('gestor','ACE.PORTAL.CONFIGURAR',{id:P.LEITOR,tipo:'PESSOA',config_nova_id:id(),versao:0,regras:{'gerenciador-busp':2,'secao:atendimento':2}});
 assert.equal(umPerfil.resposta,'SUCESSO',JSON.stringify(umPerfil));
 assert.equal((await um(c.db,"SELECT perfil_codigo FROM ace_atribuicoes WHERE pessoa_id=?1 AND modulo_codigo='busp' AND revogada_em IS NULL",P.LEITOR)).perfil_codigo,'GRADUACAO');
 const ambos=await c.op('gestor','ACE.PORTAL.CONFIGURAR',{id:P.LEITOR,tipo:'PESSOA',config_nova_id:id(),versao:1,regras:{'gerenciador-busp':2,'painel-financeiro':2,'secao:atendimento':2,'secao:contabilidade':2}});
 assert.equal(ambos.motivo,'PERFIL_JA_VIGENTE');
 const soFinanceiro=await c.op('gestor','ACE.PORTAL.CONFIGURAR',{id:P.LEITOR,tipo:'PESSOA',config_nova_id:id(),versao:1,regras:{'painel-financeiro':2,'secao:contabilidade':2}});
 assert.equal(soFinanceiro.motivo,'PERFIL_JA_VIGENTE');
 assert.equal((await um(c.db,"SELECT count(*) n FROM ace_atribuicoes WHERE pessoa_id=?1 AND modulo_codigo='busp' AND perfil_codigo='CONTABILIDADE' AND revogada_em IS NULL",P.LEITOR)).n,0);
});

test('BUSP: serviço sazonal sem janela não recebe pedido',async t=>{
 const c=await criar(t);
 await c.db.prepare("UPDATE ins_servicos SET regime='SAZONAL' WHERE codigo='BUSP'").run();
 assert.equal((await c.op('aluno','BUSP.FORMULARIO.CONSULTAR',{})).resultado.aberto,0);
 assert.equal((await c.op('aluno','BUSP.PEDIDO.ENVIAR',base({caso:'PERDA_EXTRAVIO'}))).motivo,'SERVICO_FECHADO');
});
