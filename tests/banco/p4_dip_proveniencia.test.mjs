import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepararDip,confirmarDados,regrasDip,extracao} from './apoio/diplomas.mjs';
import {contextoCol,envioCol,novoIdCol as id} from './apoio/colacao.mjs';
import {P,AGORA,um,sql} from './apoio/cenario.mjs';
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
async function preparar(t){const c=await prepararDip(t);await regrasDip(c);await confirmarDados(c);c.doc=c.historico;c.analisar=async()=>{const d=await um(c.db,'SELECT versao FROM doc_documentos WHERE id=?1',c.doc.id);return ok(await c.mudar('DIP.HISTORICO.ANALISAR',{documento_id:c.doc.id,documento_versao:d.versao,extracao:extracao(),habilitacoes:[c.hab]}));};c.confirmar=r=>c.mudar('DIP.HISTORICO.CONFIRMAR',{analises:r.analises.map(a=>a.id),observacao:'Documento e regras conferidos no teste'});return c;}
test('DIP: mudança de cadastro entre extração e confirmação não aplica análise antiga',async t=>{
 const c=await preparar(t),r=await c.analisar();await c.db.prepare("UPDATE pes_pessoas SET numero_usp='1000099',versao=versao+1 WHERE id=?1").bind(P.ALUNO).run();assert.equal((await c.confirmar(r)).motivo,'ANALISE_DESATUALIZADA');assert.equal((await um(c.db,'SELECT confirmado FROM dip_analises_historico')).confirmado,0);assert.equal((await um(c.db,'SELECT cumpre_requisitos FROM dip_habilitacoes')).cumpre_requisitos,'CONFERIR');
});
test('DIP: decisão confirmada conserva origem; regra alterada antes de concluir a etapa exige nova conferência',async t=>{
 const c=await preparar(t),r=await c.analisar();ok(await c.confirmar(r));assert.equal((await um(c.db,'SELECT analise_confirmada_id FROM dip_habilitacoes')).analise_confirmada_id,r.analises[0].id);
 ok(await c.op('RC.CONJUNTO.SALVAR',{...c.regras,versao:2,motivo:'Correção fictícia após confirmação',requisitos:c.regras.requisitos.map((x,i)=>i?x:{...x,valor:101})},c.quem.equipe));assert.equal((await c.mudar('DIP.ETAPA.SALVAR',{etapa:'HISTORICO_ESCOLAR',acao:'AVANCAR',observacao:''})).motivo,'ANALISE_DESATUALIZADA');
 ok(await c.mudar('DIP.HABILITACAO.SALVAR',{habilitacao_id:c.hab,campo:'cumpre_requisitos',valor:'APTO',motivo:'Conferência manual explicitamente fundamentada neste ensaio'}));assert.equal((await um(c.db,'SELECT analise_confirmada_id FROM dip_habilitacoes')).analise_confirmada_id,null);ok(await c.mudar('DIP.ETAPA.SALVAR',{etapa:'HISTORICO_ESCOLAR',acao:'AVANCAR',observacao:''}));
});
test('DIP: duas análises da mesma habilitação não são confirmadas juntas',async t=>{
 const c=await preparar(t),a=await c.analisar(),b=await c.analisar();assert.equal((await c.mudar('DIP.HISTORICO.CONFIRMAR',{analises:[a.analises[0].id,b.analises[0].id],observacao:'Teste de seleção duplicada'})).motivo,'ANALISES_REPETIDAS');assert.equal((await um(c.db,'SELECT sum(confirmado) n FROM dip_analises_historico')).n,0);
});
test('DIP: substituir histórico invalida o resultado anterior; registro anterior e seus bytes continuam referenciados no histórico',async t=>{
 const c=await preparar(t),r=await c.analisar();ok(await c.confirmar(r));const novo={id:id(),tipo_codigo:'HISTORICO_BACH',formato:'PDF',tamanho_bytes:50,sha256:'c'.repeat(64)};ok(await c.mudar('DIP.DOCUMENTO.ENVIAR',{anexo:novo,substitui_documento_id:c.doc.id}));
 const h=await um(c.db,'SELECT cumpre_requisitos,analise_confirmada_id FROM dip_habilitacoes');assert.equal(h.cumpre_requisitos,'CONFERIR');assert.equal(h.analise_confirmada_id,null);assert.ok((await um(c.db,'SELECT retirado_em FROM dip_processo_documentos WHERE documento_id=?1',c.doc.id)).retirado_em);assert.equal((await um(c.db,'SELECT estado FROM doc_documentos WHERE id=?1',c.doc.id)).estado,'NO_DRIVE');assert.equal((await um(c.db,'SELECT confirmado FROM dip_analises_historico')).confirmado,1);assert.equal((await c.mudar('DIP.ETAPA.SALVAR',{etapa:'HISTORICO_ESCOLAR',acao:'AVANCAR',observacao:''})).motivo,'REQUISITOS_PENDENTES');
});
test('DIP: bloqueio por processo manual tem resolução explícita; pessoa e colação diferentes são recusadas',async t=>{
 const c=await contextoCol(t),manual=id();ok(await c.op('DIP.PROCESSO.ADICIONAR',{id:manual,numero_usp:'1000001',periodo:'20271',habilitacoes:[{codigo:'0100',ano:2027}]},c.quem.equipe));const d=envioCol();ok(await c.op('COL.PEDIDO.ENVIAR',d));const p=ok(await c.op('COL.PEDIDO.ABRIR',{id:d.id},c.quem.equipe));assert.equal(p.estado,'BLOQUEADO');assert.equal(p.processos_candidatos.length,1);
 assert.equal((await c.op('DIP.PEDIDO.VINCULAR',{id:manual,versao:1,solicitacao_id:id(),versao_pedido:p.versao,motivo:'Caso negativo de pedido inexistente'},c.quem.equipe)).motivo,'PEDIDO_DE_OUTRA_PESSOA');
 ok(await c.op('DIP.PEDIDO.VINCULAR',{id:manual,versao:1,solicitacao_id:d.id,versao_pedido:p.versao,motivo:'Processo manual da mesma pessoa e colação conferido'},c.quem.equipe));assert.equal((await um(c.db,'SELECT count(*) n FROM dip_processos')).n,1);assert.equal((await um(c.db,'SELECT solicitacao_id FROM dip_processos WHERE id=?1',manual)).solicitacao_id,d.id);assert.equal((await um(c.db,'SELECT estado_codigo FROM sol_solicitacoes WHERE id=?1',d.id)).estado_codigo,'ENCAMINHADO');
 const v=ok(await c.op('COL.VERSAO.ABRIR',{id:d.id,versao:1},c.quem.equipe));assert.equal(v.anexos.length,2);assert.equal((await c.op('COL.PEDIDOS.LISTAR',{pagina:1},c.quem.equipe)).resultado.total,1);
});
test('DIP: processo manual com conferência iniciada recebe vínculo, conserva dados de trabalho e retém o conteúdo do pedido',async t=>{
 const c=await contextoCol(t),manual=id();ok(await c.op('DIP.PROCESSO.ADICIONAR',{id:manual,numero_usp:'1000001',periodo:'20271',habilitacoes:[{codigo:'0100',ano:2027}]},c.quem.equipe));const dados=envioCol().dados;const trabalho={rg_numero:'RG DO TRABALHO PRESERVADO',telefone_celular:dados.telefone_celular,email_alternativo:dados.email_alternativo,por_procuracao:false,procurador_nome:'',procurador_documento:'',colacao_antecipada:false,permanecera_matriculado:false};ok(await c.op('DIP.PROCESSO.SALVAR',{id:manual,versao:1,dados:trabalho},c.quem.equipe));const d=envioCol();ok(await c.op('COL.PEDIDO.ENVIAR',d));const s=await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',d.id);ok(await c.op('DIP.PEDIDO.VINCULAR',{id:manual,versao:2,solicitacao_id:d.id,versao_pedido:s.versao,motivo:'Comparação humana de pedido posterior ao início da conferência'},c.quem.equipe));assert.equal((await um(c.db,'SELECT rg_numero FROM dip_processos WHERE id=?1',manual)).rg_numero,trabalho.rg_numero);assert.equal((await um(c.db,'SELECT resultado FROM dip_encaminhamentos ORDER BY id DESC LIMIT 1')).resultado,'CORRECAO_RETIDA');assert.ok((await um(c.db,'SELECT conferencia_iniciada_em FROM col_pedidos')).conferencia_iniciada_em);assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('DIP: usar o PDF de Psicólogo para Bacharelado exige os dois alvos e o cabeçalho correto',async t=>{
 const c=await prepararDip(t,{historico:'HISTORICO_PSI',habilitacoes:['0000','0100'].map(codigo=>({codigo,situacao:'CONCLUIDA',ano:2027}))});await regrasDip(c);await confirmarDados(c);
 const doc=await um(c.db,"SELECT id,versao FROM doc_documentos WHERE tipo_codigo='HISTORICO_PSI'"),habs=(await c.ficha()).processo.habilitacoes.map(h=>h.id),extraido=extracao();extraido.documento.habilitacaoCodigoDocumento='0';extraido.documento.habilitacaoNomeDocumento='Formação de Psicólogo';
 const analisar=(alvos,e=extraido)=>c.mudar('DIP.HISTORICO.ANALISAR',{documento_id:doc.id,documento_versao:doc.versao,extracao:e,habilitacoes:alvos}).then(ok);
 assert.equal((await analisar([c.hab])).analises[0].resultado.resultado,'CONFERIR','um único alvo não autoriza a combinação');
 assert.equal((await analisar(habs)).analises.find(a=>a.habilitacao_id===c.hab).resultado.resultado,'APTO');
 const incorreto=structuredClone(extraido);incorreto.documento.habilitacaoCodigoDocumento='200';incorreto.documento.habilitacaoNomeDocumento='Licenciatura';
 assert.equal((await analisar(habs,incorreto)).analises.find(a=>a.habilitacao_id===c.hab).resultado.resultado,'CONFERIR','o tipo declarado do anexo não substitui o cabeçalho do PDF');
});

test('DIP: anexo da equipe não é registrado enquanto a pasta ainda aguarda criação',async t=>{
 const c=await prepararDip(t),antes=(await um(c.db,'SELECT count(*) n FROM doc_documentos')).n,bilhetesAntes=(await um(c.db,'SELECT count(*) n FROM doc_bilhetes')).n;
 await c.db.prepare("UPDATE doc_pastas SET drive_pasta_id=NULL,estado='AGUARDANDO_CRIACAO' WHERE pessoa_id=?1").bind(P.ALUNO).run();
 const r=await c.mudar('DIP.DOCUMENTO.ENVIAR',{anexo:{id:id(),tipo_codigo:'HISTORICO_BACH',formato:'PDF',tamanho_bytes:50,sha256:'d'.repeat(64)},substitui_documento_id:null});assert.equal(r.motivo,'PASTA_DO_ALUNO_INDISPONIVEL');
 assert.equal((await um(c.db,'SELECT count(*) n FROM doc_documentos')).n,antes);assert.equal((await um(c.db,'SELECT count(*) n FROM doc_bilhetes')).n,bilhetesAntes);
});
