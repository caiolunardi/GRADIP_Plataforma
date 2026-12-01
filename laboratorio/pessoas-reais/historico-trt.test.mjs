import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lerCsv,mapearCabecalho,instante,planejarHistorico,sqlPedidoHistorico} from './historico-trt.mjs';
import {novoBanco} from '../../tests/banco/apoio/d1_local.mjs';
import {fixture,loteFicticio,cadastroFicticio} from './fixture-local.mjs';
import {planejar,hash,sqlInicio,sqlLimpeza,montarCarga,sqlFecho} from './importacao.mjs';

// Dados fictícios no formato da planilha do gerenciador v1.0 (colunas fora
// de ordem, como na planilha real: "E-mail Enviado" antes da conclusão).
const CAB='Situação,Carimbo de data/hora,Endereço de e-mail,Nome Completo,Número USP,Ano de Ingresso,E-mail para contato,Justificativa,Está ciente de todas as informações pertinentes  e confirma o trancamento total de matrícula a partir do semestre vigente?,Registro ID,Versão,E-mail Enviado,Data de Conclusão';
const CSV=[CAB,
 'Concluído,10/03/2026 09:00:00,ALUNA.FIXTURE@gmail.com,Aluna Fictícia,,2023,contato.fixture@exemplo.invalid,"Motivo fictício, com vírgula\ne quebra de linha.",Sim,00000000-0000-4000-8000-000000000101,2,12/03/2026 10:00:00,11/03/2026 15:00:00',
 'Concluído,11/03/2026 10:30:00,sem.cadastro@exemplo.invalid,Pessoa Sem Cadastro,9900099,2021,11999990000,,SIM,00000000-0000-4000-8000-000000000101,1,,',
 'pendente,12/03/2026 14:00,outra@exemplo.invalid,Outra Pessoa,123,2020,,,SIM,,,ENVIANDO… 2026-03-12 14:05:00,',
 'pendente,13/03/2026 09:00:00,,,,,,,,,,,',
 'Concluído,31/02/2026 08:00:00,x@exemplo.invalid,Data Errada,1,2020,,,SIM,,,,',
 'pendente,13/03/2026 08:00:00,nao@exemplo.invalid,Não Confirmou,2,2020,,,NÃO,,,,',
].join('\n');

test('Histórico TT: CSV com aspas e quebra de linha, cabeçalho pelo título e data de Brasília',()=>{
 const l=lerCsv('﻿'+CSV);assert.equal(l.length,7);assert.ok(l[1][7].includes('\n'));
 assert.equal(mapearCabecalho(l[0]).conclusao,12);
 assert.equal(instante('10/03/2026 09:00:00'),'2026-03-10T12:00:00.000Z');assert.equal(instante('31/02/2026'),null);assert.equal(instante('2026-03-10 23:59'),'2026-03-11T02:59:00.000Z');
 assert.throws(()=>mapearCabecalho(['Nome Completo']),/CABECALHO_SEM/);
});

test('Histórico TT: plano com ID do legado, ID derivado no repetido, identificação e divergências; SQL idempotente e sem e-mail',{timeout:120000},async t=>{
 const banco=await novoBanco();t.after(()=>banco.fechar());const db=banco.db,z=await fixture({db}),lote=structuredClone(loteFicticio);lote.pessoas[1].emails_outros=['aluna.fixture@gmail.com'];
 const pl=planejar(lote,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(lote))});await z.run(sqlInicio(pl));await z.run(sqlLimpeza(pl));await z.run(montarCarga(pl));await z.run(sqlFecho(pl));
 const retrato={pessoas:(await db.prepare('SELECT id,numero_usp FROM pes_pessoas WHERE incorporada_por_id IS NULL').all()).results,emails:(await db.prepare('SELECT endereco,pessoa_id FROM pes_emails').all()).results,existentes:[]};
 const segredo='segredo-ficticio-da-migracao-0000000000';
 assert.throws(()=>planejarHistorico(CSV,{segredo:'curto',retrato,lote:'l'}),/SEGREDO/);
 const p=planejarHistorico(CSV,{segredo,retrato,lote:'lote-ficticio'});
 assert.deepEqual([p.resumo.a_importar,p.resumo.concluidos,p.resumo.pendentes,p.resumo.recusadas,p.resumo.ignoradas_sem_nome],[3,2,1,2,1]);
 const [a,b,c]=p.pedidos;
 assert.equal(a.id,'00000000-0000-4000-8000-000000000101');assert.ok(a.pessoa,'aluna identificada pelo e-mail alternativo');assert.equal(a.nome,null);assert.equal(a.aviso,'2026-03-12T13:00:00.000Z');
 assert.notEqual(b.id,a.id);assert.equal(b.pessoa,null);assert.equal(b.motivo,'SEM_CADASTRO');assert.equal(b.contato,null);assert.equal(b.semData,true);
 assert.equal(c.estado,'PENDENTE');assert.equal(c.aviso,null);
 assert.deepEqual(p.divergencias.filter(d=>!d.aviso).map(d=>d.codigo).sort(),['CARIMBO_INVALIDO','SEM_CONFIRMACAO']);
 for(const codigo of ['REGISTRO_ID_REPETIDO','CONTATO_INVALIDO','CONCLUSAO_SEM_DATA','AVISO_INTERROMPIDO','IDENTIFICACAO_SEM_CADASTRO'])assert.ok(p.divergencias.some(d=>d.codigo===codigo),codigo);
 assert.equal(planejarHistorico(CSV,{segredo,retrato,lote:'x'}).pedidos[1].id,b.id,'o mesmo instantâneo gera os mesmos IDs');
 const filas=async()=>(await db.prepare('SELECT (SELECT count(*) FROM int_tarefas)+(SELECT count(*) FROM int_mensagens) n').first()).n,antes=await filas();
 for(let i=0;i<2;i++)for(const x of p.pedidos)for(const s of sqlPedidoHistorico(x,{lote:'lote-ficticio',agora:'2026-11-30T20:00:00.000Z'}))await db.prepare(s).run();
 assert.equal(await filas(),antes,'nenhum e-mail na fila');
 assert.equal((await db.prepare("SELECT count(*) n FROM sol_solicitacoes WHERE origem='MIGRACAO'").first()).n,3);
 const ra=await db.prepare('SELECT estado_codigo,identificacao_estado,encerrado_em,versao,solicitante_pessoa_id FROM sol_solicitacoes WHERE id=?1').bind(a.id).first();
 assert.deepEqual([ra.estado_codigo,ra.identificacao_estado,ra.encerrado_em,ra.versao],['CONCLUIDO','CONFIRMADA','2026-03-11T18:00:00.000Z',2]);
 const ev=(await db.prepare('SELECT tipo_evento_codigo AS t FROM sol_eventos WHERE solicitacao_id=?1 ORDER BY id').bind(a.id).all()).results.map(x=>x.t);
 assert.deepEqual(ev,['RECEBIDA','ESTADO_ALTERADO','AVISO_ENVIADO','MIGRADA']);
 assert.equal((await db.prepare("SELECT count(*) n FROM sol_textos_restritos WHERE solicitacao_id=?1").bind(a.id).first()).n,1);
 assert.equal((await db.prepare("SELECT nome_informado FROM sol_solicitacoes WHERE id=?1").bind(b.id).first()).nome_informado,'Pessoa Sem Cadastro');
 assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results,[]);
 const de_novo=planejarHistorico(CSV,{segredo,retrato:{...retrato,existentes:p.pedidos.map(x=>x.id)},lote:'x'});assert.equal(de_novo.resumo.a_importar,0);assert.equal(de_novo.resumo.ja_importadas,3);
});

test('Histórico TT no operador: plano sem escrita; execução com backup, carga, conferência e retomada sem duplicar',{timeout:120000},async t=>{
 const {importarHistoricoTrt}=await import('./historico-trt-operacao.mjs');
 const {mkdtempSync,writeFileSync,rmSync,existsSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const banco=await novoBanco();t.after(()=>banco.fechar());const db=banco.db,z=await fixture({db}),lote=structuredClone(loteFicticio);
 const pl=planejar(lote,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(lote))});await z.run(sqlInicio(pl));await z.run(sqlLimpeza(pl));await z.run(montarCarga(pl));await z.run(sqlFecho(pl));
 const dir=mkdtempSync(join(tmpdir(),'gradip-historico-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const csv=join(dir,'trt.csv');writeFileSync(csv,CSV);
 let escritas=0,backups=0;
 const ctx={csvPath:csv,privada:dir,saida:dir,agora:()=>'2026-11-30T20:00:00.000Z',
  consulta:async s=>(await db.prepare(s).all()).results,
  sql:async(nome,linhas)=>{escritas++;for(const l of linhas)await db.prepare(l).run();},
  wr:async args=>{assert.equal(args[1],'export');backups++;writeFileSync(args[5],'-- backup ficticio sol_solicitacoes '+'x'.repeat(1200));}};
 const plano=await importarHistoricoTrt({...ctx,executar:false});
 assert.equal(plano.historico_trt,'PLANO');assert.equal(plano.a_importar,3);assert.equal(escritas+backups,0);assert.ok(existsSync(plano.plano_privado));assert.ok(existsSync(join(dir,'segredo-migracao-privado.txt')));
 const r=await importarHistoricoTrt({...ctx,executar:true});assert.equal(r.historico_trt,'OK');assert.equal(r.importados,3);assert.equal(backups,1);assert.equal(r.emails_enviados,0);
 const de_novo=await importarHistoricoTrt({...ctx,executar:true});assert.equal(de_novo.historico_trt,'NADA_A_IMPORTAR');assert.equal(de_novo.ja_importadas,3);assert.equal(backups,1);
 assert.equal((await db.prepare("SELECT count(*) n FROM sol_solicitacoes WHERE origem='MIGRACAO'").first()).n,3);
});
