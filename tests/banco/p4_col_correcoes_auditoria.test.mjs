import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contextoCol,envioCol,novoIdCol as id} from './apoio/colacao.mjs';
import {prepararDip} from './apoio/diplomas.mjs';
import {P,AGORA,um,sql} from './apoio/cenario.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
import {identidadeDoAdaptador} from '../../worker/banco/identidade.mjs';
import {leituraPeloToken} from '../../worker/banco/modulos/doc/doc-leitura.mjs';
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
const correcao=(d,versao,extra={})=>({...d,chave_envio:'corr-'+id(),versao,anexos:[],reutilizados:d.anexos.map(a=>({documento_id:a.id,tipo_codigo:a.tipo_codigo})),dados:{...d.dados,...extra}});

test('DOC: a restrição de titularidade da Colação preserva a recusa do bilhete avulso por DOC-R11',async t=>{
 const c=await contextoCol(t),documento=id();
 ok(await c.op('DOC.ARQUIVO.RECEBER',{arquivos:[{id:documento,tipo_codigo:'RG',nome_arquivo:'Documento fictício.pdf',conteudo_base64:Buffer.from('%PDF-1.4\nDocumento fictício').toString('base64')}]}));
 assert.equal((await um(c.db,'SELECT count(*) n FROM doc_solicitacao_documentos WHERE documento_id=?1',documento)).n,0);
 const r=await c.op('DOC.ANEXO.LIBERAR',{documento_id:documento});assert.equal(r.resposta,'CONFLITO');assert.equal(r.motivo,'DOCUMENTO_INEXISTENTE');
});

test('B7-AUD-004: confirmação revoga correção e novo bilhete do remetente; titular confirma e remetente só acompanha protocolo',async t=>{
 const c=await contextoCol(t),d=envioCol();ok(await c.op('COL.PEDIDO.ENVIAR',d,c.quem.sem));
 const s=await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',d.id);
 const planoCorrecao=await c.servico.preparar('COL.PEDIDO.CORRIGIR',{identidade:c.quem.sem,execucao_id:id(),dados:correcao(d,s.versao,{rg_numero:'NÃO DEVE SER APLICADO'})});assert.ok(planoCorrecao.plano);
 const planoBilhete=await c.servico.preparar('DOC.ANEXO.LIBERAR',{identidade:c.quem.sem,execucao_id:id(),dados:{documento_id:d.anexos[0].id}});assert.ok(planoBilhete.plano);
 ok(await c.op('SOL.IDENTIFICACAO.DECIDIR',{id:id(),solicitacao_id:d.id,versao:s.versao,decisao:'VINCULADA',pessoa_id:P.ALUNO,motivo:'Titularidade dos documentos conferida pela equipe'},c.quem.equipe));
 for(const plano of [planoCorrecao.plano,planoBilhete.plano]){const r=await c.servico.executar(plano);assert.equal(r.resposta,'NEGADO',JSON.stringify(r));assert.equal(r.motivo,'FORA_DO_ESCOPO');}
 assert.equal((await um(c.db,'SELECT count(*) n FROM col_versoes WHERE solicitacao_id=?1',d.id)).n,1);assert.equal((await um(c.db,'SELECT count(*) n FROM doc_bilhetes')).n,0);
 assert.equal((await c.op('DOC.ANEXO.LIBERAR',{documento_id:d.anexos[0].id},c.quem.sem)).motivo,'FORA_DO_ESCOPO');
 ok(await c.op('DOC.ANEXO.LIBERAR',{documento_id:d.anexos[0].id},c.quem.aluno));
 const atual=ok(await c.op('COL.FORMULARIO.ABRIR',{},c.quem.aluno));ok(await c.op('COL.PEDIDO.CORRIGIR',correcao(d,atual.pedido.versao,{rg_numero:'RG ATUAL DO TITULAR'}),c.quem.aluno));
 const restrito=ok(await c.op('COL.FORMULARIO.ABRIR',{},c.quem.sem));assert.equal(restrito.pedido,null);assert.equal(restrito.pedido_somente_acompanhamento.protocolo,atual.pedido.protocolo);assert.equal(JSON.stringify(restrito).includes('RG ATUAL DO TITULAR'),false);
 assert.equal((await um(c.db,'SELECT rg_numero FROM dip_processos WHERE solicitacao_id=?1',d.id)).rg_numero,'RG ATUAL DO TITULAR');assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('B7-AUD-002: início da conferência entre commit da correção e reação mantém trabalho da equipe e avisa a retenção',async t=>{
 const c=await prepararDip(t),d=c.envio;let pausar=false,liberar,avisar;const pausado=new Promise(r=>{avisar=r;}),continuar=new Promise(r=>{liberar=r;});
 const db={prepare:q=>c.db.prepare(q),async batch(lote){const r=await c.db.batch(lote);if(pausar){pausar=false;avisar();await continuar;}return r;}};
 const servico=criarServico({db,env:c.env,agora:()=>AGORA});const versao=(await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',d.id)).versao;
 pausar=true;const recebendo=servico.alterar('COL.PEDIDO.CORRIGIR',{identidade:c.quem.aluno,execucao_id:id(),dados:correcao(d,versao,{rg_numero:'RG RECEBIDO EM CORREÇÃO'})});
 await pausado;
 try{const v=d.dados;ok(await c.mudar('DIP.PROCESSO.SALVAR',{dados:{rg_numero:'RG CONFERIDO PELA EQUIPE',telefone_celular:v.telefone_celular,email_alternativo:v.email_alternativo,por_procuracao:false,procurador_nome:'',procurador_documento:'',colacao_antecipada:false,permanecera_matriculado:false}}));}finally{liberar();}
 const r=ok(await recebendo);assert.equal(r.encaminhamento,'CORRECAO_RETIDA');assert.equal(r.motivo_encaminhamento,'CONFERENCIA_INICIADA');assert.equal((await c.ficha()).processo.rg_numero,'RG CONFERIDO PELA EQUIPE');
 assert.equal((await um(c.db,"SELECT count(*) n FROM sol_eventos WHERE solicitacao_id=?1 AND tipo_evento_codigo='CORRECAO_RETIDA'",d.id)).n,1);assert.equal((await um(c.db,'SELECT count(*) n FROM col_versoes WHERE solicitacao_id=?1',d.id)).n,2);
});

test('B7-AUD-005: correção divergente tem motivo e evento públicos, mantém habilitações e anexos da ficha e repete sem duplicar',async t=>{
 const c=await prepararDip(t),antes=await c.ficha(),versao=(await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',c.envio.id)).versao,d=correcao(c.envio,versao,{divergencia:true,rg_numero:'RG RETIDO',habilitacoes:[{codigo:'0000',situacao:'CONCLUIDA',ano:2027}]});
 const r=ok(await c.op('COL.PEDIDO.CORRIGIR',d));assert.equal(r.encaminhamento,'CORRECAO_RETIDA');assert.equal(r.motivo_encaminhamento,'DIVERGENCIA_APONTADA');
 const depois=await c.ficha();assert.equal(depois.processo.rg_numero,antes.processo.rg_numero);assert.deepEqual(depois.processo.habilitacoes,antes.processo.habilitacoes);assert.deepEqual(depois.processo.documentos,antes.processo.documentos);
 const repetida=await c.op('COL.PEDIDO.CORRIGIR',d);assert.equal(repetida.resposta,'REPETICAO');assert.equal(repetida.resultado.encaminhamento,'CORRECAO_RETIDA');assert.equal((await um(c.db,"SELECT count(*) n FROM sol_eventos WHERE solicitacao_id=?1 AND tipo_evento_codigo='CORRECAO_RETIDA'",c.envio.id)).n,1);
});

test('COL: confirmação humana da primeira versão elegível após correção pendente continua encaminhando normalmente',async t=>{
 const c=await contextoCol(t),d=envioCol();d.dados.divergencia=true;ok(await c.op('COL.PEDIDO.ENVIAR',d,c.quem.sem));
 const p=ok(await c.op('COL.FORMULARIO.ABRIR',{},c.quem.sem));ok(await c.op('COL.PEDIDO.CORRIGIR',correcao(d,p.pedido.versao,{rg_numero:'RG ANTES DA IDENTIFICAÇÃO'}),c.quem.sem));
 const s=await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',d.id);ok(await c.op('SOL.IDENTIFICACAO.DECIDIR',{id:id(),solicitacao_id:d.id,versao:s.versao,decisao:'VINCULADA',pessoa_id:P.ALUNO,motivo:'A equipe confirmou os dados da versão atual'},c.quem.equipe));
 assert.equal((await um(c.db,'SELECT rg_numero FROM dip_processos WHERE solicitacao_id=?1',d.id)).rg_numero,'RG ANTES DA IDENTIFICAÇÃO');assert.equal((await um(c.db,'SELECT resultado FROM dip_encaminhamentos WHERE solicitacao_id=?1 ORDER BY id DESC LIMIT 1',d.id)).resultado,'ENCAMINHADO');
});

test('B7-AUD-001: consumo da leitura no Worker exige resumo e tamanho, sem gastar o bilhete em uma recusa',async t=>{
 const c=await prepararDip(t),a=c.envio.anexos[0],abrir=()=>c.op('DIP.DOCUMENTO.ABRIR',{id:c.processo,documento_id:a.id},c.quem.equipe);
 await c.db.prepare("UPDATE int_clientes SET conta_execucao='adaptador@exemplo.invalid',ativo=1 WHERE codigo='ADAPTADOR_WORKSPACE'").run();const quem=identidadeDoAdaptador({cliente:'ADAPTADOR_WORKSPACE',contaExecucao:'adaptador@exemplo.invalid'});
 // Documentos enviados já exigem metadados pelo DDL; uma migração pode não os trazer.
 await c.db.prepare("UPDATE doc_documentos SET origem='MIGRACAO' WHERE id=?1").bind(a.id).run();
 const r=await abrir();ok(r);const bilhete=await leituraPeloToken(c.db,r.devolvido.leitura);
 await c.db.prepare('UPDATE doc_documentos SET sha256=NULL WHERE id=?1').bind(a.id).run();assert.equal((await c.op('DOC.LEITURA.USAR',{leitura_id:bilhete.id},quem)).motivo,'LEITURA_INDISPONIVEL');assert.equal((await um(c.db,'SELECT usado_em FROM doc_leituras WHERE id=?1',bilhete.id)).usado_em,null);
 await c.db.prepare('UPDATE doc_documentos SET sha256=?1,tamanho_bytes=NULL WHERE id=?2').bind(a.sha256,a.id).run();assert.equal((await c.op('DOC.LEITURA.USAR',{leitura_id:bilhete.id},quem)).motivo,'LEITURA_INDISPONIVEL');
 await c.db.prepare('UPDATE doc_documentos SET tamanho_bytes=?1 WHERE id=?2').bind(a.tamanho_bytes,a.id).run();const d=ok(await c.op('DOC.LEITURA.USAR',{leitura_id:bilhete.id},quem));assert.equal(d.documento_id,a.id);assert.equal(d.sha256,a.sha256);
});
