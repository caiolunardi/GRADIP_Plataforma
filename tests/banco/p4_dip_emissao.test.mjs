import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {prepararDip,confirmarDados} from './apoio/diplomas.mjs';
import {novoIdCol as id} from './apoio/colacao.mjs';
import {P,AGORA,um,sql} from './apoio/cenario.mjs';
import {identidadeDoAdaptador} from '../../worker/banco/identidade.mjs';
import {servicosGoogle,carregarAdaptador,simples} from './apoio/google_apps.mjs';
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
const BASE=['NOME','RG','GRAUS','CONCORDANCIA','DATA_POR_EXTENSO'],SIG=['SECRETARIO_NOME','SECRETARIO_PREZADO','SECRETARIO_CARGO','SECRETARIO_TRATAMENTO','SECRETARIO_PROF_DR'];
async function preparar(t){const c=await prepararDip(t);await c.db.prepare("UPDATE int_clientes SET conta_execucao='adaptador@exemplo.invalid',ativo=1 WHERE codigo='ADAPTADOR_WORKSPACE'").run();const quem=identidadeDoAdaptador({cliente:'ADAPTADOR_WORKSPACE',contaExecucao:'adaptador@exemplo.invalid'});c.sistema=(op,d)=>c.op(op,simples(d),quem);
 c.google=servicosGoogle({props:{DESTINOS_PERMITIDOS:'um@exemplo.invalid'}});const arquivos=c.google.arquivos;arquivos.set('PASTA_FICTICIA_B7_ALUNO',{id:'PASTA_FICTICIA_B7_ALUNO',pasta:true,pai:null,lixeira:false,appProperties:{}});for(const [n,marcadores] of [['modelo-certificado-ficticio',BASE],['modelo-oficio-ficticio',[...BASE,...SIG]]])arquivos.set(n,{id:n,corpo:marcadores.map(k=>'{{'+k+'}}').join('\n'),pai:null,lixeira:false,appProperties:{}});Object.assign(c,carregarAdaptador(c.google));
 ok(await c.op('DIP.CONFIGURACAO.SALVAR',{versao:1,periodo:'20271',cerimonia_versao:0,modelo_certificado:'modelo-certificado-ficticio',modelo_oficio:'modelo-oficio-ficticio',data_colacao:'2027-03-10',hora_colacao:'10:00',local_colacao:'Auditório fictício',instrucoes:'Orientação de ensaio'},c.quem.equipe));ok(await c.op('DIP.SIGNATARIO.SALVAR',{id:id(),nome:'Signatária Fictícia',genero:'F',anterior_id:null},c.quem.equipe));
 await confirmarDados(c);const f=await c.ficha();c.hab=f.processo.habilitacoes[0].id;ok(await c.mudar('DIP.HABILITACAO.SALVAR',{habilitacao_id:c.hab,campo:'cumpre_requisitos',valor:'APTO',motivo:'Conferência manual fictícia dos requisitos'}));ok(await c.mudar('DIP.ETAPA.SALVAR',{etapa:'HISTORICO_ESCOLAR',acao:'AVANCAR',observacao:''}));
 c.gerar=async(tipo='CERTIFICADO_CONCLUSAO',extra={})=>{const doc=id(),r=await c.mudar('DIP.DOCUMENTO.GERAR',{documento_id:doc,tipo,regenerar:false,...extra});return {doc,r};};
 c.reservar=async tarefa=>{const reserva=id();ok(await c.sistema('INT.TAREFA.RESERVAR',{candidatas:[{id:tarefa.id,versao:tarefa.versao}],reservas:[reserva]}));return reserva;};
 c.concluir=(tarefa,reserva,x)=>c.sistema('INT.TAREFA.CONCLUIR',{tarefa_id:tarefa.id,reserva_id:reserva,resultado:x.resultado,retorno:x.retorno,erro:x.erro});return c;
}
test('DIP: certificado só é marcado após PDF confirmado; repetição do adaptador não duplica e ofício usa signatário configurado',async t=>{
 const c=await preparar(t),{doc,r}=await c.gerar();ok(r);assert.equal((await c.ficha()).processo.certificado_gerado,0);const tarefa=await um(c.db,"SELECT * FROM int_tarefas WHERE entidade_id=?1",doc),reserva=await c.reservar(tarefa),tarefaGoogle={...tarefa,payload:JSON.parse(tarefa.payload_json)};
 const semResumo=await c.concluir(tarefa,reserva,{resultado:'SUCESSO',retorno:{drive_arquivo_id:'id-gdoc-ficticio'},erro:null});assert.equal(semResumo.motivo,'RETORNO_PDF_INCOMPLETO');assert.equal((await c.ficha()).processo.certificado_gerado,0);
 const x=simples(c.N.executar(c.g,tarefaGoogle));assert.equal(x.resultado,'SUCESSO',JSON.stringify(x));assert.ok(x.retorno.sha256);assert.ok(x.retorno.tamanho_bytes>0);ok(await c.concluir(tarefa,reserva,x));assert.equal((await c.ficha()).processo.certificado_gerado,1);assert.equal((await um(c.db,'SELECT estado FROM doc_documentos WHERE id=?1',doc)).estado,'NO_DRIVE');
 const repetido=simples(c.N.executar(c.g,tarefaGoogle));assert.equal(repetido.retorno.drive_arquivo_id,x.retorno.drive_arquivo_id);assert.equal(c.google.conta.copias,1);assert.equal((await c.gerar()).r.motivo,'DOCUMENTO_JA_GERADO');
 ok(await c.mudar('DIP.HABILITACAO.SALVAR',{habilitacao_id:c.hab,campo:'colacao_realizada',valor:true,motivo:'Participação fictícia conferida'}));ok(await c.mudar('DIP.ETAPA.SALVAR',{etapa:'COLACAO_ENCERRAMENTO',acao:'AVANCAR',observacao:''}));const oficio=await c.gerar('OFICIO_COLACAO');ok(oficio.r);const o=await um(c.db,'SELECT payload_json FROM int_tarefas WHERE entidade_id=?1',oficio.doc),p=JSON.parse(o.payload_json);assert.equal(p.campos.SECRETARIO_NOME,'Signatária Fictícia');assert.equal(p.campos.SECRETARIO_CARGO,'Secretária Geral');assert.match(p.campos.GRAUS,/Bacharela/);
});
test('DIP: exportação PDF retomada depois de preencher usa a mesma cópia, e a criação com resposta perdida não duplica o PDF',async t=>{
 for(const caso of ['antes_do_pdf','resposta_perdida'])await t.test(caso,async st=>{const c=await preparar(st),{doc,r}=await c.gerar();ok(r);const tarefa=await um(c.db,'SELECT * FROM int_tarefas WHERE entidade_id=?1',doc),tg={...tarefa,payload:JSON.parse(tarefa.payload_json)};
  if(caso==='antes_do_pdf'){const pdf=c.g.docs.pdf;let n=0;c.g.docs.pdf=id=>{if(!n++)throw new Error('Falha temporária no exportador fictício');return pdf(id);};}else c.google.falhas.criarDepois=1;
  const a=simples(c.N.executar(c.g,tg));assert.equal(a.resultado,'FALHA_REPROCESSAVEL');const b=simples(c.N.executar(c.g,tg));assert.equal(b.resultado,'SUCESSO',JSON.stringify(b));assert.equal(c.google.conta.copias,1);assert.equal([...c.google.arquivos.values()].filter(a=>a.appProperties?.gradipTarefaPdf===tarefa.id).length,1);
 });
});
test('DIP: cancelamento cancela geração e aviso ainda na fila e preserva documentos e protocolo',async t=>{
 const c=await preparar(t),{doc,r}=await c.gerar();ok(r);ok(await c.mudar('DIP.ALUNO.AVISAR',{finalidade:'COLACAO',reenviar:false}));ok(await c.mudar('DIP.PROCESSO.CANCELAR',{motivo:'Cancelamento fictício antes de executar tarefas'}));
 assert.equal((await um(c.db,'SELECT estado FROM int_tarefas WHERE entidade_id=?1',doc)).estado,'CANCELADA');assert.equal((await um(c.db,'SELECT estado FROM doc_documentos WHERE id=?1',doc)).estado,'INDISPONIVEL');assert.equal((await um(c.db,"SELECT estado FROM int_mensagens WHERE modulo_codigo='dip'")).estado,'CANCELADA');assert.equal((await um(c.db,'SELECT estado_codigo FROM sol_solicitacoes WHERE id=?1',c.envio.id)).estado_codigo,'CANCELADO');assert.equal((await um(c.db,'SELECT count(*) n FROM doc_documentos')).n,4);assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});
test('DIP: cancelamento aguarda tarefa em execução; aviso só usa contato atual e nunca o alternativo declarado',async t=>{
 const c=await preparar(t);ok(await c.mudar('DIP.ALUNO.AVISAR',{finalidade:'COLACAO',reenviar:false}));const msg=await um(c.db,"SELECT * FROM int_mensagens WHERE modulo_codigo='dip'"),ds=await sql(c.db,'SELECT endereco,papel FROM int_mensagem_destinatarios WHERE mensagem_id=?1',msg.id);assert.deepEqual(ds,[{endereco:'um@exemplo.invalid',papel:'PARA'}]);
 const tarefa=await um(c.db,'SELECT * FROM int_tarefas WHERE id=?1',msg.tarefa_id);await c.reservar(tarefa);assert.equal((await c.mudar('DIP.PROCESSO.CANCELAR',{motivo:'Cancelar em execução fictícia'})).motivo,'TAREFA_EM_EXECUCAO');assert.equal((await c.ficha()).processo.cancelado_em,null);assert.equal((await c.mudar('DIP.ALUNO.AVISAR',{finalidade:'COLACAO',reenviar:false})).motivo,'AVISO_EM_CURSO');
});
test('DIP: leitor pode exportar relatório, mas não gerar documentos; modelos e datas inválidas não mudam a configuração',async t=>{
 const c=await preparar(t);ok(await c.op('DIP.RELATORIO.GERAR',{},c.quem.leitor));const f=await c.ficha();assert.equal((await c.op('DIP.DOCUMENTO.GERAR',{id:c.processo,versao:f.processo.versao,documento_id:id(),tipo:'CERTIFICADO_CONCLUSAO',regenerar:false},c.quem.leitor)).motivo,'PERFIL_SEM_OPERACAO');
 const cfg=ok(await c.op('DIP.CONFIGURACAO.CONSULTAR',{},c.quem.equipe)).configuracao;const d={...cfg,data_colacao:'2027-02-30'};assert.equal((await c.op('DIP.CONFIGURACAO.SALVAR',d,c.quem.equipe)).motivo,'CAMPO_INVALIDO');assert.deepEqual(ok(await c.op('DIP.CONFIGURACAO.CONSULTAR',{},c.quem.equipe)).configuracao,cfg);
});
test('DIP: cerimônias de períodos diferentes conservam suas próprias datas na geração e na convocação',async t=>{
 const c=await preparar(t),cfg=ok(await c.op('DIP.CONFIGURACAO.CONSULTAR',{},c.quem.equipe)).configuracao;
 await c.db.prepare("INSERT INTO ins_periodos_letivos(id,ano,semestre,criado_em) VALUES('20272',2027,2,?1)").bind(AGORA).run();
 ok(await c.op('DIP.CONFIGURACAO.SALVAR',{...cfg,periodo:'20272',cerimonia_versao:0,data_colacao:'2027-10-20',local_colacao:'Outro auditório fictício'},c.quem.equipe));
 const anterior=ok(await c.op('DIP.CONFIGURACAO.CONSULTAR',{periodo:'20271'},c.quem.equipe));assert.equal(anterior.configuracao.data_colacao,'2027-03-10');const {doc,r}=await c.gerar();ok(r);const p=JSON.parse((await um(c.db,'SELECT payload_json FROM int_tarefas WHERE entidade_id=?1',doc)).payload_json);assert.equal(p.campos.DATA_POR_EXTENSO,'10 de março de 2027');ok(await c.mudar('DIP.ALUNO.AVISAR',{finalidade:'COLACAO',reenviar:false}));const m=await um(c.db,"SELECT corpo_texto FROM int_mensagens WHERE modulo_codigo='dip'");assert.match(m.corpo_texto,/2027-03-10/);assert.ok(!m.corpo_texto.includes('2027-10-20'));
});
test('DIP: alteração concorrente da cerimônia recusa a geração preparada sem criar documento nem tarefa',async t=>{
 const c=await preparar(t),f=await c.ficha(),doc=id(),p=await c.servico.preparar('DIP.DOCUMENTO.GERAR',{identidade:c.quem.equipe,execucao_id:id(),dados:{id:c.processo,versao:f.processo.versao,documento_id:doc,tipo:'CERTIFICADO_CONCLUSAO',regenerar:false}});assert.ok(p.plano,JSON.stringify(p));
 const cfg=ok(await c.op('DIP.CONFIGURACAO.CONSULTAR',{},c.quem.equipe)).configuracao;ok(await c.op('DIP.CONFIGURACAO.SALVAR',{...cfg,data_colacao:'2027-03-11'},c.quem.equipe));assert.equal((await c.servico.executar(p.plano)).motivo,'CONFIGURACAO_ALTERADA');assert.equal(await um(c.db,'SELECT id FROM doc_documentos WHERE id=?1',doc),null);
});
test('DIP: marca persistida de ensaio impede documentos e avisos mesmo com serviço liberado',async t=>{
 const c=await preparar(t);await c.db.prepare('UPDATE dip_processos SET ensaio=1 WHERE id=?1').bind(c.processo).run();const {r}=await c.gerar();assert.equal(r.motivo,'DOCUMENTO_EM_ENSAIO');assert.equal((await c.mudar('DIP.ALUNO.AVISAR',{finalidade:'COLACAO',reenviar:false})).motivo,'COL_ENSAIO_SEM_EMAIL');assert.deepEqual(ok(await c.op('DIP.RELATORIO.GERAR',{},c.quem.equipe)).processos,[]);
});

test('DIP: retornar à conferência cancela geração e convocação pendentes sem apagar os documentos',async t=>{
 const c=await preparar(t),{doc,r}=await c.gerar();ok(r);ok(await c.mudar('DIP.ALUNO.AVISAR',{finalidade:'COLACAO',reenviar:false}));
 ok(await c.mudar('DIP.ETAPA.SALVAR',{etapa:'HISTORICO_ESCOLAR',acao:'RETORNAR',observacao:'Rever histórico antes de emitir os documentos'}));
 assert.equal((await c.ficha()).processo.etapa,'HISTORICO_ESCOLAR');assert.equal((await um(c.db,'SELECT estado FROM int_tarefas WHERE entidade_id=?1',doc)).estado,'CANCELADA');assert.equal((await um(c.db,'SELECT estado FROM doc_documentos WHERE id=?1',doc)).estado,'INDISPONIVEL');assert.equal((await um(c.db,"SELECT estado FROM int_mensagens WHERE modulo_codigo='dip'")).estado,'CANCELADA');assert.equal((await um(c.db,'SELECT count(*) n FROM doc_documentos')).n,4);assert.ok((await um(c.db,'SELECT conferencia_iniciada_em FROM col_pedidos')).conferencia_iniciada_em);
});
test('DIP: retorno aguarda a conclusão de documento já reservado pelo adaptador',async t=>{
 const c=await preparar(t),{doc,r}=await c.gerar();ok(r);const tarefa=await um(c.db,'SELECT * FROM int_tarefas WHERE entidade_id=?1',doc);await c.reservar(tarefa);
 assert.equal((await c.mudar('DIP.ETAPA.SALVAR',{etapa:'HISTORICO_ESCOLAR',acao:'RETORNAR',observacao:'Retorno enquanto a geração está em execução'})).motivo,'TAREFA_EM_EXECUCAO');assert.equal((await c.ficha()).processo.etapa,'COLACAO_ENCERRAMENTO');assert.equal((await um(c.db,'SELECT estado FROM int_tarefas WHERE id=?1',tarefa.id)).estado,'EM_EXECUCAO');
});
