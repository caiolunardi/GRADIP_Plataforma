import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepararDip as preparar,confirmarDados,regrasDip as regras,extracao} from './apoio/diplomas.mjs';
import {contextoCol,envioCol,novoIdCol as id} from './apoio/colacao.mjs';
import {um,sql,P,AGORA} from './apoio/cenario.mjs';
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
test('DIP: encaminhamento automático único, ficha/lista e retorno não saltam etapas',async t=>{
 const c=await preparar(t),f=await c.ficha();assert.equal(f.processo.etapa,'DADOS_PESSOAIS');assert.equal(f.processo.nome,'Pessoa Ficticia Um');assert.equal(f.processo.documentos.length,3);
 const l=ok(await c.op('DIP.PROCESSOS.LISTAR',{},c.quem.equipe));assert.equal(l.total,1);
 ok(await c.op('DIP.ENCAMINHAMENTO.EXECUTAR',{id:c.envio.id},c.quem.equipe));assert.equal((await um(c.db,'SELECT count(*) n FROM dip_processos')).n,1);
 assert.equal((await c.mudar('DIP.ETAPA.SALVAR',{etapa:'HISTORICO_ESCOLAR',acao:'AVANCAR',observacao:''})).motivo,'ETAPA_NAO_PERMITE');
 await confirmarDados(c);assert.equal((await c.ficha()).processo.etapa,'HISTORICO_ESCOLAR');
 ok(await c.mudar('DIP.ETAPA.SALVAR',{etapa:'DADOS_PESSOAIS',acao:'RETORNAR',observacao:'Rever documento'}));assert.equal((await c.ficha()).processo.etapa,'DADOS_PESSOAIS');
 assert.ok((await um(c.db,'SELECT conferencia_iniciada_em FROM col_pedidos')).conferencia_iniciada_em);
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});

test('DIP: confirmar dados salva as edições no mesmo batch e exige documentos recebidos',async t=>{
 const c=await preparar(t);
 const a=c.envio.anexos[0];await c.db.prepare("UPDATE doc_documentos SET estado='INDISPONIVEL' WHERE id=?1").bind(a.id).run();
 assert.equal((await c.mudar('DIP.ETAPA.SALVAR',{etapa:'DADOS_PESSOAIS',acao:'AVANCAR',observacao:'',documentos_conferidos:c.envio.anexos.map(a=>a.id)})).motivo,'DOCUMENTOS_PENDENTES');
 await c.db.prepare("UPDATE doc_documentos SET estado='NO_DRIVE' WHERE id=?1").bind(a.id).run();
 const d=c.envio.dados;await confirmarDados(c,{dados:{rg_numero:'RG-EDITADO-E-CONFIRMADO',telefone_celular:d.telefone_celular,email_alternativo:d.email_alternativo,por_procuracao:false,procurador_nome:'',procurador_documento:'',colacao_antecipada:false,permanecera_matriculado:false}});
 assert.equal((await c.ficha()).processo.rg_numero,'RG-EDITADO-E-CONFIRMADO');
});

test('DIP: análise usa regras do banco, congela versão e só a confirmação humana altera requisitos',async t=>{
 const c=await preparar(t);await regras(c);await confirmarDados(c);
 const a=c.envio.anexos.find(x=>x.tipo_codigo==='HISTORICO_BACH'),doc=await um(c.db,'SELECT versao FROM doc_documentos WHERE id=?1',a.id);
 const r=ok(await c.mudar('DIP.HISTORICO.ANALISAR',{documento_id:a.id,documento_versao:doc.versao,extracao:extracao(),habilitacoes:[c.hab]}));
 assert.equal(r.analises[0].resultado.resultado,'APTO');
 const armazenado=await um(c.db,'SELECT * FROM dip_analises_historico');assert.equal(JSON.parse(armazenado.dados_extraidos_json).semestresValidos,8);assert.equal(JSON.parse(armazenado.regras_json)[0].revisao,1);
 assert.equal((await um(c.db,'SELECT cumpre_requisitos FROM dip_habilitacoes')).cumpre_requisitos,null);
 assert.equal((await c.mudar('DIP.ETAPA.SALVAR',{etapa:'HISTORICO_ESCOLAR',acao:'AVANCAR',observacao:''})).motivo,'REQUISITOS_PENDENTES');
 ok(await c.mudar('DIP.HISTORICO.CONFIRMAR',{analises:r.analises.map(a=>a.id),observacao:'Resultado e documento conferidos'}));
 assert.equal((await um(c.db,'SELECT cumpre_requisitos FROM dip_habilitacoes')).cumpre_requisitos,'APTO');
 ok(await c.mudar('DIP.ETAPA.SALVAR',{etapa:'HISTORICO_ESCOLAR',acao:'AVANCAR',observacao:''}));assert.equal((await c.ficha()).processo.etapa,'COLACAO_ENCERRAMENTO');
 ok(await c.mudar('DIP.HABILITACAO.SALVAR',{habilitacao_id:c.hab,campo:'colacao_realizada',valor:true,motivo:'Presença confirmada na cerimônia'}));
 ok(await c.mudar('DIP.ETAPA.SALVAR',{etapa:'COLACAO_ENCERRAMENTO',acao:'AVANCAR',observacao:''}));assert.equal((await c.ficha()).processo.etapa,'DIPLOMA');
 ok(await c.mudar('DIP.HABILITACAO.SALVAR',{habilitacao_id:c.hab,campo:'diploma_emitido',valor:true,motivo:'Expedição conferida',data_expedicao:'2027-03-01'}));
 assert.equal((await c.ficha()).processo.diploma_expedido,1);
});

test('DIP: correção de regras entre preparo e batch impede registrar mistura de versões',async t=>{
 const c=await preparar(t);await regras(c);await confirmarDados(c);
 const a=c.envio.anexos.find(x=>x.tipo_codigo==='HISTORICO_BACH'),doc=await um(c.db,'SELECT versao FROM doc_documentos WHERE id=?1',a.id),f=await c.ficha();
 const preparado=await c.servico.preparar('DIP.HISTORICO.ANALISAR',{identidade:c.quem.equipe,execucao_id:id(),dados:{id:c.processo,versao:f.processo.versao,documento_id:a.id,documento_versao:doc.versao,extracao:extracao(),habilitacoes:[c.hab]}});assert.ok(preparado.plano,JSON.stringify(preparado));
 ok(await c.op('RC.CONJUNTO.SALVAR',{...c.regras,versao:2,motivo:'Correção fictícia concorrente',requisitos:c.regras.requisitos.map((r,i)=>i===0?{...r,valor:101}:r)},c.quem.equipe));
 assert.equal((await c.servico.executar(preparado.plano)).motivo,'REGRAS_MUDARAM_DURANTE_ANALISE');assert.equal((await um(c.db,'SELECT count(*) n FROM dip_analises_historico')).n,0);
});

test('DIP: leitor consulta, mas não altera; aluno não abre processo interno',async t=>{
 const c=await preparar(t);
 ok(await c.op('DIP.PROCESSO.ABRIR',{id:c.processo},c.quem.leitor));
 assert.equal((await c.op('DIP.PROCESSO.CANCELAR',{id:c.processo,versao:1,motivo:'Tentativa fictícia'},c.quem.leitor)).motivo,'PERFIL_SEM_OPERACAO');
 assert.equal((await c.op('DIP.PROCESSO.ABRIR',{id:c.processo},c.quem.aluno)).motivo,'PERFIL_SEM_OPERACAO');
});

test('Identificação: criar cadastro é decisão humana atômica e não inventa semestre',async t=>{
 const c=await contextoCol(t),d=envioCol();ok(await c.op('COL.PEDIDO.ENVIAR',d,c.quem.sem));
 const fila=ok(await c.op('SOL.IDENTIFICACAO.FILA_CONSULTAR',{},c.quem.equipe));assert.equal(fila.pendentes.length,1);assert.equal(fila.pendentes[0].ingresso_ano_informado,2021);
 const nova=id();ok(await c.op('SOL.IDENTIFICACAO.DECIDIR',{id:id(),solicitacao_id:d.id,versao:fila.pendentes[0].versao,decisao:'PESSOA_CRIADA',pessoa_id:nova,motivo:'Documentos e titularidade conferidos',cadastro:{nome:'Nova Pessoa Fictícia',numero_usp:'1000007',ingresso_ano:2021,ingresso_semestre:null}},c.quem.equipe));
 assert.equal((await um(c.db,'SELECT ingresso_semestre FROM pes_vinculos_aluno a JOIN pes_vinculos v ON v.id=a.vinculo_id WHERE v.pessoa_id=?1',nova)).ingresso_semestre,null);
 assert.equal((await um(c.db,'SELECT pessoa_id FROM dip_processos WHERE solicitacao_id=?1',d.id)).pessoa_id,nova);
 assert.equal((await um(c.db,'SELECT identificacao_estado FROM sol_solicitacoes WHERE id=?1',d.id)).identificacao_estado,'CONFIRMADA');
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});
