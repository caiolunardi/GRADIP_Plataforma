import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {contextoCol,envioCol,novoIdCol as id} from './apoio/colacao.mjs';
import {P,I,S,AGORA,um,sql} from './apoio/cenario.mjs';
import {identidadeDoAdaptador} from '../../worker/banco/identidade.mjs';
import {resumoDoBilhete} from '../../worker/banco/modulos/doc.mjs';
import {leituraPeloToken} from '../../worker/banco/modulos/doc/doc-leitura.mjs';
import {servicosGoogle,carregarAdaptador,simples} from './apoio/google_apps.mjs';
const PDF=Buffer.from('%PDF-1.4\nDocumento fictício B7'),sha=b=>createHash('sha256').update(b).digest('hex');
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
async function preparar(t,pendente=false){
 const c=await contextoCol(t);await c.db.prepare("UPDATE int_clientes SET conta_execucao='adaptador@exemplo.invalid',ativo=1 WHERE codigo='ADAPTADOR_WORKSPACE'").run();
 const quem=identidadeDoAdaptador({cliente:'ADAPTADOR_WORKSPACE',contaExecucao:'adaptador@exemplo.invalid'});
 c.sistema=(op,d)=>c.op(op,simples(d),quem);c.envio=envioCol();for(const a of c.envio.anexos){a.sha256=sha(PDF);a.tamanho_bytes=PDF.length;}
 ok(await c.op('COL.PEDIDO.ENVIAR',c.envio,pendente?c.quem.sem:c.quem.aluno));
 await c.db.prepare("INSERT INTO doc_pastas(id,finalidade,nome,drive_pasta_id,estado,criada_em) VALUES(?1,'RAIZ_ALUNOS','Alunos','raiz-ficticia-b7','NO_DRIVE',?2)").bind(id(),AGORA).run();
 c.google=servicosGoogle();c.google.arquivos.set('raiz-ficticia-b7',{id:'raiz-ficticia-b7',pasta:true,pai:null,lixeira:false,appProperties:{}});Object.assign(c,carregarAdaptador(c.google));
 c.receber=async(a,concluirDepois,conta=pendente?c.quem.sem:c.quem.aluno)=>{
  const r=await c.op('DOC.ANEXO.LIBERAR',{documento_id:a.id},conta);ok(r);
  const chamar=async(rota,d)=>{
   if(rota==='bilhetes/usar'){const b=await um(c.db,'SELECT id FROM doc_bilhetes WHERE token_hash=?1',await resumoDoBilhete(d.bilhete));return c.sistema('DOC.BILHETE.USAR',{bilhete_id:b.id,token_hash:await resumoDoBilhete(d.bilhete),transferencia:id()});}
   if(concluirDepois)await concluirDepois();return c.sistema('DOC.BILHETE.CONCLUIR',d);
  };
  const retorno=simples(await c.N.receberArquivo(c.g,chamar,id,{bilhete:r.devolvido.bilhete,conteudo_base64:PDF.toString('base64')}));assert.equal(retorno.ok,true,JSON.stringify(retorno));return retorno;
 };
 return c;
}
test('B7: anexo pendente vai à pasta do protocolo; identificação posterior só agenda a mudança para a pessoa confirmada',async t=>{
 const c=await preparar(t,true),a=c.envio.anexos[0];await c.receber(a);
 const doc=await um(c.db,'SELECT * FROM doc_documentos WHERE id=?1',a.id),pasta=await um(c.db,'SELECT * FROM doc_pastas WHERE id=?1',doc.pasta_id);
 assert.equal(doc.pessoa_id,null);assert.equal(pasta.pessoa_id,null);assert.ok([...c.google.arquivos.values()].some(x=>x.appProperties?.gradipPedido===c.envio.id));assert.ok(![...c.google.arquivos.values()].some(x=>/1000001/.test(x.nome??'')));
 const s=await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',c.envio.id);
 ok(await c.op('SOL.IDENTIFICACAO.DECIDIR',{id:id(),solicitacao_id:c.envio.id,versao:s.versao,decisao:'VINCULADA',pessoa_id:P.ALUNO,motivo:'Identidade conferida com os documentos'},c.quem.equipe));
 assert.equal((await um(c.db,'SELECT pessoa_id FROM doc_documentos WHERE id=?1',a.id)).pessoa_id,P.ALUNO);
 assert.equal((await um(c.db,"SELECT count(*) n FROM int_tarefas WHERE tipo_codigo='DRIVE.ARQUIVO.MOVER'")).n,1);
 assert.equal((await um(c.db,'SELECT pessoa_id FROM doc_documentos WHERE id=?1',c.envio.anexos[1].id)).pessoa_id,null,'anexo ainda não transferido conserva o destino provisório');
 assert.equal((await c.op('DOC.ANEXO.LIBERAR',{documento_id:c.envio.anexos[1].id},c.quem.sem)).motivo,'FORA_DO_ESCOPO');
 await c.receber(c.envio.anexos[1],null,c.quem.aluno);assert.equal((await um(c.db,'SELECT pessoa_id FROM doc_documentos WHERE id=?1',c.envio.anexos[1].id)).pessoa_id,P.ALUNO);
 assert.equal((await um(c.db,"SELECT count(*) n FROM int_tarefas WHERE tipo_codigo='DRIVE.ARQUIVO.MOVER'")).n,2);
});
test('B7: identificação durante o envio não muda a pasta da transferência aberta e move o arquivo somente após a conclusão',async t=>{
 const c=await preparar(t,true),a=c.envio.anexos[0];await c.receber(a,async()=>{const s=await um(c.db,'SELECT versao,identificacao_estado FROM sol_solicitacoes WHERE id=?1',c.envio.id);if(s.identificacao_estado!=='PENDENTE')return;ok(await c.op('SOL.IDENTIFICACAO.DECIDIR',{id:id(),solicitacao_id:c.envio.id,versao:s.versao,decisao:'VINCULADA',pessoa_id:P.ALUNO,motivo:'Identificação conferida durante transferência'},c.quem.equipe));});
 assert.equal((await um(c.db,'SELECT pessoa_id FROM doc_documentos WHERE id=?1',a.id)).pessoa_id,P.ALUNO);assert.equal((await um(c.db,"SELECT count(*) n FROM int_tarefas WHERE tipo_codigo='DRIVE.ARQUIVO.MOVER'")).n,1);assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});
test('B7: leitura é de uso único, vinculada ao documento e revogada ao sair da sessão',async t=>{
 const c=await preparar(t),a=c.envio.anexos[0];await c.receber(a);const p=await um(c.db,'SELECT id FROM dip_processos WHERE solicitacao_id=?1',c.envio.id);
 const abrir=()=>c.op('DIP.DOCUMENTO.ABRIR',{id:p.id,documento_id:a.id},c.quem.equipe);
 const r=await abrir();ok(r);assert.equal(Object.hasOwn(r.resultado,'drive_arquivo_id'),false);const l=await leituraPeloToken(c.db,r.devolvido.leitura);assert.ok(l);
 const u=ok(await c.sistema('DOC.LEITURA.USAR',{leitura_id:l.id}));assert.equal(u.documento_id,a.id);assert.equal((await c.sistema('DOC.LEITURA.USAR',{leitura_id:l.id})).motivo,'LEITURA_INDISPONIVEL');
 const r2=await abrir();ok(r2);const l2=await leituraPeloToken(c.db,r2.devolvido.leitura);await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=?1,motivo_encerramento='SAIDA' WHERE id=?2").bind(AGORA,S.EQUIPE).run();assert.equal((await c.sistema('DOC.LEITURA.USAR',{leitura_id:l2.id})).motivo,'LEITURA_INDISPONIVEL');
});
test('B7: leitura recusa vencimento, perfil revogado, documento retirado, outro processo e cancelamento',async t=>{
 for(const caso of ['prazo','perfil','retirada','cancelamento'])await t.test(caso,async st=>{
  const c=await preparar(st),a=c.envio.anexos[0];await c.receber(a);const p=await um(c.db,'SELECT id FROM dip_processos WHERE solicitacao_id=?1',c.envio.id);
  assert.equal((await c.op('DIP.DOCUMENTO.ABRIR',{id:p.id,documento_id:id()},c.quem.equipe)).motivo,'DOCUMENTO_INDISPONIVEL');
  const r=await c.op('DIP.DOCUMENTO.ABRIR',{id:p.id,documento_id:a.id},c.quem.equipe);ok(r);const l=await leituraPeloToken(c.db,r.devolvido.leitura);
  if(caso==='prazo')await c.db.prepare('UPDATE doc_leituras SET expira_em=?1 WHERE id=?2').bind(AGORA,l.id).run();
  if(caso==='perfil')await c.db.prepare("UPDATE ace_atribuicoes SET revogada_em=?1,revogada_por_pessoa_id=?2,motivo_revogacao='Teste local' WHERE pessoa_id=?2 AND modulo_codigo='dip'").bind(AGORA,P.EQUIPE).run();
  if(caso==='retirada')await c.db.prepare('UPDATE dip_processo_documentos SET retirado_em=?1 WHERE documento_id=?2').bind(AGORA,a.id).run();
  if(caso==='cancelamento')await c.db.prepare('UPDATE dip_processos SET cancelado_em=?1,motivo_cancelamento=\'Teste local\' WHERE id=?2').bind(AGORA,p.id).run();
  assert.equal((await c.sistema('DOC.LEITURA.USAR',{leitura_id:l.id})).motivo,'LEITURA_INDISPONIVEL');
 });
});
test('B7: fila de identificação lê somente anexos da versão atual e perde a leitura após decisão',async t=>{
 const c=await preparar(t,true),a=c.envio.anexos[0];await c.receber(a);const r=await c.op('SOL.IDENTIFICACAO.ANEXO_ABRIR',{id:c.envio.id,documento_id:a.id},c.quem.equipe);ok(r);const l=await leituraPeloToken(c.db,r.devolvido.leitura);
 const s=await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',c.envio.id);ok(await c.op('SOL.IDENTIFICACAO.DECIDIR',{id:id(),solicitacao_id:c.envio.id,versao:s.versao,decisao:'REJEITADA',motivo:'Dados não confirmados pela equipe'},c.quem.equipe));assert.equal((await c.sistema('DOC.LEITURA.USAR',{leitura_id:l.id})).motivo,'LEITURA_INDISPONIVEL');
});
