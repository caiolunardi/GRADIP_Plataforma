import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mapearCabecalhoHab,programasDoTexto,estadoDaSituacao,planejarHistoricoHab,sqlPedidoHistoricoHab} from './historico-hab.mjs';
import {novoBanco} from '../../tests/banco/apoio/d1_local.mjs';
import {fixture,loteFicticio,cadastroFicticio} from './fixture-local.mjs';
import {planejar,hash,sqlInicio,sqlLimpeza,montarCarga,sqlFecho} from './importacao.mjs';

// Dados fictícios no formato da aba de respostas do formulário anterior
// (A Carimbo ... I programa, J observações e K situação sem título, depois
// Registro ID, Versão, E-mail Enviado e Data de Conclusão).
const CAB='Carimbo de data/hora,Endereço de e-mail,Declaro ter lido as informações da página inicial do formulário,Nº USP,Nome,E-mail USP,Ano de ingresso,Realizou trancamento total de matrícula em algum semestre?,Deseja solicitar a abertura de qual programa?,,,Registro ID,Versão,E-mail Enviado,Data de Conclusão';
const CSV=[CAB,
 '10/03/2026 09:00:00,ALUNA.FIXTURE@gmail.com,Sim,,Aluna Fictícia,,2023,Não,"Bacharelado em Psicologia, Licenciatura em Psicologia","Observação fictícia, com vírgula",Concluído,00000000-0000-4000-8000-000000000201,2,12/03/2026 10:00:00,11/03/2026 15:00:00',
 '11/03/2026 10:30:00,sem.cadastro@exemplo.invalid,Sim,9900099,Pessoa Sem Cadastro,,2021,Sim,Licenciatura em Psicologia,,,,,,',
 '12/03/2026 14:00,outra@exemplo.invalid,Sim,123,Outra Pessoa,,2020,talvez,Programa estranho,,Indeferido,,,,',
 '13/03/2026 09:00:00,,,,,,,,,,,,,,',
 '14/03/2026 09:00:00,x@exemplo.invalid,Sim,1,Situação Rara,,2020,Não,Bacharelado em Psicologia,,em análise,,,,',
].join('\n');
const CAB_2122='Data,Nome,Nº USP,E-mail,Programa,Situação';
const CSV_2122=[CAB_2122,'05/05/2021,Pessoa Antiga,555,antiga@exemplo.invalid,Licenciatura,Concluído','06/05/2021,Sem Situação,556,semsit@exemplo.invalid,Bacharelado,'].join('\n');

test('Histórico HAB: cabeçalho pelo título, J/K pela posição, programas da mesma célula e situação',()=>{
 const m=mapearCabecalhoHab(CAB.split(','),'ATUAL');
 assert.deepEqual([m.carimbo,m.email,m.confirmacao,m.nusp,m.nome,m.email_usp,m.ingresso,m.trancamento,m.programa,m.observacoes,m.situacao,m.conclusao],[0,1,2,3,4,5,6,7,8,9,10,14]);
 assert.throws(()=>mapearCabecalhoHab(['Nome','Carimbo de data/hora','Endereço de e-mail','Programa'],'ATUAL'),/CABECALHO_SEM_SITUACAO/);
 assert.equal(mapearCabecalhoHab(CAB_2122.split(','),'HISTORICO_2021_2022').situacao,5);
 assert.deepEqual(programasDoTexto('Bacharelado em Psicologia, Licenciatura em Psicologia'),['BACHARELADO','LICENCIATURA']);
 assert.deepEqual(programasDoTexto('Licenciatura'),['LICENCIATURA']);assert.deepEqual(programasDoTexto('outro'),[]);
 assert.deepEqual(['Concluído','concluído','pendente','Indeferido','','em análise'].map(estadoDaSituacao),['CONCLUIDO','CONCLUIDO','PENDENTE','INDEFERIDO','VAZIA',null]);
});

async function cenario(t){
 const banco=await novoBanco();t.after(()=>banco.fechar());const db=banco.db,z=await fixture({db}),lote=structuredClone(loteFicticio);lote.pessoas[1].emails_outros=['aluna.fixture@gmail.com'];
 const pl=planejar(lote,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(lote))});await z.run(sqlInicio(pl));await z.run(sqlLimpeza(pl));await z.run(montarCarga(pl));await z.run(sqlFecho(pl));
 const retrato={pessoas:(await db.prepare('SELECT id,numero_usp FROM pes_pessoas WHERE incorporada_por_id IS NULL').all()).results,emails:(await db.prepare('SELECT endereco,pessoa_id FROM pes_emails').all()).results,existentes:[]};
 return {db,retrato};
}
const segredo='segredo-ficticio-da-migracao-0000000000';

test('Histórico HAB: aba atual com programas, observações, indeferido e divergências; SQL idempotente e sem e-mail',{timeout:120000},async t=>{
 const {db,retrato}=await cenario(t);
 const p0=planejarHistoricoHab(CSV,{segredo,retrato,lote:'lote-ficticio',aba:'ATUAL'});
 const p=planejarHistoricoHab(CSV,{segredo,retrato,lote:'lote-ficticio',aba:'ATUAL',semSituacao:'PENDENTE'});
 assert.deepEqual([p0.resumo.a_importar,p0.resumo.concluidos,p0.resumo.pendentes,p0.resumo.indeferidos,p0.resumo.recusadas,p0.resumo.ignoradas_sem_nome],[2,1,0,1,2,1],'situação em branco fica de fora para decisão');
 const q0=planejarHistoricoHab(CSV,{segredo,retrato,lote:'lote-ficticio',aba:'ATUAL',semSituacao:'PENDENTE'});assert.equal(q0.resumo.pendentes,1);
 assert.deepEqual(p0.divergencias.filter(d=>!d.aviso).map(d=>d.codigo).sort(),['SITUACAO_DESCONHECIDA','SITUACAO_VAZIA']);
 assert.deepEqual([p.resumo.bacharelado,p.resumo.licenciatura,p.resumo.sem_programa],[1,2,1]);
 const [a,b,c]=p.pedidos;
 assert.equal(a.id,'00000000-0000-4000-8000-000000000201');assert.ok(a.pessoa);assert.deepEqual(a.programas,['BACHARELADO','LICENCIATURA']);assert.equal(a.trancamento,0);assert.equal(a.observacoes,'Observação fictícia, com vírgula');
 assert.equal(b.estado,'PENDENTE');assert.equal(b.motivo,'SEM_CADASTRO');assert.equal(b.trancamento,1);
 assert.equal(c.estado,'INDEFERIDO');assert.equal(c.trancamento,null);assert.deepEqual(c.programas,[]);
 for(const codigo of ['SITUACAO_VAZIA_TRATADA_COMO_PENDENTE','PROGRAMA_NAO_IDENTIFICADO','TRANCAMENTO_AMBIGUO','CONCLUSAO_SEM_DATA'])assert.ok(p.divergencias.some(d=>d.codigo===codigo),codigo);
 const filas=async()=>(await db.prepare('SELECT (SELECT count(*) FROM int_tarefas)+(SELECT count(*) FROM int_mensagens) n').first()).n,antes=await filas();
 for(let i=0;i<2;i++)for(const x of p.pedidos)for(const s of sqlPedidoHistoricoHab(x,{lote:'lote-ficticio',agora:'2026-12-01T20:00:00.000Z'}))await db.prepare(s).run();
 assert.equal(await filas(),antes,'nenhum e-mail na fila');
 assert.equal((await db.prepare("SELECT count(*) n FROM sol_solicitacoes WHERE tipo_codigo='HAB' AND origem='MIGRACAO'").first()).n,3);
 assert.equal((await db.prepare('SELECT count(*) n FROM hab_pedido_programas WHERE solicitacao_id=?1').bind(a.id).first()).n,2);
 const ra=await db.prepare('SELECT s.estado_codigo,s.encerrado_em,s.versao,h.origem_planilha FROM sol_solicitacoes s JOIN hab_pedidos h ON h.solicitacao_id=s.id WHERE s.id=?1').bind(a.id).first();
 assert.deepEqual([ra.estado_codigo,ra.encerrado_em,ra.versao,ra.origem_planilha],['CONCLUIDO','2026-03-11T18:00:00.000Z',2,'ATUAL']);
 assert.equal((await db.prepare("SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=?1 AND campo='OBSERVACOES'").bind(a.id).first()).texto,a.observacoes);
 assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results,[]);
 assert.equal(planejarHistoricoHab(CSV,{segredo,retrato:{...retrato,existentes:p.pedidos.map(x=>x.id)},lote:'x',semSituacao:'PENDENTE'}).resumo.ja_importadas,3);
});

test('Histórico HAB: aba 2021–2022 sem situação fica de fora, salvo ordem expressa; entra só para consulta',{timeout:120000},async t=>{
 const {db,retrato}=await cenario(t);
 const p=planejarHistoricoHab(CSV_2122,{segredo,retrato,lote:'l',aba:'HISTORICO_2021_2022'});
 assert.equal(p.resumo.a_importar,1);assert.deepEqual(p.divergencias.filter(d=>!d.aviso).map(d=>d.codigo),['SITUACAO_VAZIA']);
 const q=planejarHistoricoHab(CSV_2122,{segredo,retrato,lote:'l',aba:'HISTORICO_2021_2022',semSituacao:'CONCLUIDO'});
 assert.equal(q.resumo.a_importar,2);assert.ok(q.divergencias.some(d=>d.codigo==='SITUACAO_VAZIA_TRATADA_COMO_CONCLUIDA'));
 for(const x of q.pedidos)for(const s of sqlPedidoHistoricoHab(x,{lote:'l',agora:'2026-12-01T20:00:00.000Z'}))await db.prepare(s).run();
 assert.equal((await db.prepare("SELECT count(*) n FROM hab_pedidos WHERE origem_planilha='HISTORICO_2021_2022'").first()).n,2);
});

test('Histórico HAB no operador: plano sem escrita; execução com backup e retomada sem duplicar',{timeout:120000},async t=>{
 const {importarHistoricoHab}=await import('./historico-hab-operacao.mjs');
 const {mkdtempSync,writeFileSync,rmSync,existsSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const {db}=await cenario(t);
 const dir=mkdtempSync(join(tmpdir(),'gradip-historico-hab-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const csv=join(dir,'hab.csv');writeFileSync(csv,CSV);
 let escritas=0,backups=0;
 const ctx={csvPath:csv,semSituacao:'PENDENTE',privada:dir,saida:dir,agora:()=>'2026-12-01T20:00:00.000Z',
  consulta:async s=>(await db.prepare(s).all()).results,
  sql:async(nome,linhas)=>{escritas++;for(const l of linhas)await db.prepare(l).run();},
  wr:async args=>{assert.equal(args[1],'export');backups++;writeFileSync(args[5],'-- backup ficticio sol_solicitacoes '+'x'.repeat(1200));}};
 const plano=await importarHistoricoHab({...ctx,executar:false});
 assert.equal(plano.historico_hab,'PLANO');assert.equal(plano.a_importar,3);assert.equal(escritas+backups,0);assert.ok(existsSync(plano.plano_privado));
 const r=await importarHistoricoHab({...ctx,executar:true});assert.equal(r.historico_hab,'OK');assert.equal(r.importados,3);assert.equal(backups,1);assert.equal(r.emails_enviados,0);
 const de_novo=await importarHistoricoHab({...ctx,executar:true});assert.equal(de_novo.historico_hab,'NADA_A_IMPORTAR');assert.equal(backups,1);
});
