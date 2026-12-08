import {test} from 'node:test';
import assert from 'node:assert/strict';
import {disciplinaDoTexto,habilitacoesDoTexto,conferirCabecalhoExc,mapearCabecalhoTrp,planejarHistoricoExc,planejarHistoricoTrp,sqlPedidoItens} from './historico-itens.mjs';
import {novoBanco} from '../../tests/banco/apoio/d1_local.mjs';
import {fixture,loteFicticio,cadastroFicticio} from './fixture-local.mjs';
import {planejar,hash,sqlInicio,sqlLimpeza,montarCarga,sqlFecho} from './importacao.mjs';

// Dados fictícios. Exclusão: colunas A–T por posição, uma linha por disciplina.
const CAB_EXC=['Carimbo de data/hora','Endereço de e-mail','Número USP','Nome Completo','E-mail para contato','Ano de ingresso','Curso','Concluirá o curso neste semestre?','Declaro estar ciente','Disciplina','Turma','Pedido ID','M','N','O','Observações','Q','R','S','Situação'];
const exc=(c,e,n,nome,ano,curso,disc,turma,pid,obs,sit)=>{const a=Array(20).fill('');Object.assign(a,{0:c,1:e,2:n,3:nome,5:ano,6:curso,7:'Não',8:'Sim',9:disc,10:turma,11:pid,15:obs,19:sit});return a.map(x=>/[,"\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x).join(',');};
const P1='00000000-0000-4000-8000-0000000000e1',P2='00000000-0000-4000-8000-0000000000e2';
const CSV_EXC=[CAB_EXC.join(','),
 exc('10/03/2026 09:00:00','aluna.ensaio@usp.br','000002','Aluna Fictícia','2023','Psicologia (Formação de Psicólogo) + Bacharelado','PSA0001 - Disciplina Fictícia Um','T1',P1,'Observação, fictícia','Concluído'),
 exc('10/03/2026 09:00:00','aluna.ensaio@usp.br','000002','Aluna Fictícia','2023','Psicologia (Formação de Psicólogo) + Bacharelado','PSA0002 - Disciplina Fictícia Dois','',P1,'','concluido'),
 exc('11/03/2026 10:00:00','sem.cadastro@exemplo.invalid','9900099','Pessoa Sem Cadastro','2021','Licenciatura','PSA0003 - Outra','2026101',P2,'','Concluído'),
 exc('11/03/2026 10:00:00','sem.cadastro@exemplo.invalid','9900099','Pessoa Sem Cadastro','2021','Licenciatura','PSA0004 - Mais uma','',P2,'','pendente'),
 exc('12/03/2026 08:00:00','antiga@exemplo.invalid','','Linha Antiga','2019','','PSA0005','','','',''),
 exc('31/02/2026 08:00:00','x@exemplo.invalid','1','Data Errada','2020','','PSA0006','','','','Concluído'),
 exc('12/03/2026 08:00:00','y@exemplo.invalid','2','Sem Código','2020','','Disciplina sem código','','','',''),
 exc('','','','','','','','','','',''),
].join('\n');

const CAB_TRP='Carimbo de data/hora,Endereço de e-mail,Nome,Número USP,Número de créditos-aula matriculados,Após o trancamento ficará com menos de 12 créditos?,Você concluirá o curso neste semestre?,Disciplina 1,Disciplina 2,Disciplina 3,Disciplina 4,Disciplina 5,Disciplina 6,Justificativa,Declaro estar ciente,Situação,Observações,Data de Conclusão,Registro ID,Versão,E-mail Enviado';
const R1='00000000-0000-4000-8000-0000000000f1';
const CSV_TRP=[CAB_TRP,
 `10/03/2026 09:00:00,ALUNA.ENSAIO@usp.br,Aluna Fictícia,000002,20,Não,Não,PSA0001 - Disciplina Fictícia Um,PSA0002 - Dois,,,,,"Motivo fictício,\ncom quebra",Ciente,Concluído,,11/03/2026 15:00:00,${R1},2,12/03/2026 10:00:00`,
 `11/03/2026 10:00:00,outra@exemplo.invalid,Outra Pessoa,000003,abc,Sim,,PSA0003 - Três,PSA0003 - Três de novo,,,,,,Ciente,Concluído,,,${R1},1,ENVIANDO… 2026-03-12`,
 `12/03/2026 10:00:00,z@exemplo.invalid,Pendente Fictícia,,12,Sim,Não,PSA0004 - Quatro,,,,,,,Ciente,,,,,,`,
 `12/03/2026 11:00:00,w@exemplo.invalid,Sem Disciplina,,12,Sim,Não,,,,,,,,Ciente,,,,,,`,
].join('\n');

test('Históricos EXC/TRP: disciplina do texto, habilitações e cabeçalhos',()=>{
 assert.deepEqual(disciplinaDoTexto('psa 0001 - Nome  Fictício'),{codigo:'PSA0001',nome:'Nome Fictício'});
 assert.deepEqual(disciplinaDoTexto('PSA0001'),{codigo:'PSA0001',nome:null});
 assert.equal(disciplinaDoTexto('Nome sem código').invalida,true);
 // Texto livre das respostas antigas (formas vistas na planilha real, nomes fictícios).
 for(const [t,codigo,nome] of [['PSC2733 Nome Livre','PSC2733','Nome Livre'],['4703792 6 Nome Livre','4703792','Nome Livre'],['PSA2515 3 Nome Livre','PSA2515','Nome Livre'],['(PSA3312) Nome Livre','PSA3312','Nome Livre'],['Nome Livre - PSA2411','PSA2411','Nome Livre'],['Nome Livre (CAP0273)','CAP0273','Nome Livre'],['PSE 1646 - NOME','PSE1646','NOME'],['FBC0534-Nome','FBC0534','Nome'],['ACA0223  Nome','ACA0223','Nome']])assert.deepEqual(disciplinaDoTexto(t),{codigo,nome},t);assert.equal(disciplinaDoTexto(''),null);
 assert.deepEqual(habilitacoesDoTexto('Psicologia (Formação de Psicólogo) + Bacharelado + Licenciatura'),['0000','0100','0200']);
 assert.equal(conferirCabecalhoExc(CAB_EXC).situacao,19);
 assert.throws(()=>conferirCabecalhoExc(CAB_EXC.slice(0,12)),/SEM_SITUACAO/);
 assert.throws(()=>conferirCabecalhoExc(['Nome','Carimbo']),/FORA_DA_POSICAO/);
 const m=mapearCabecalhoTrp(CAB_TRP.split(','));assert.deepEqual(m.disciplinas,[7,8,9,10,11,12]);assert.equal(m.registro,18);
 assert.throws(()=>mapearCabecalhoTrp(['Nome','Situação']),/CABECALHO_SEM/);
});

async function base(t){
 const banco=await novoBanco();t.after(()=>banco.fechar());const db=banco.db,z=await fixture({db}),lote=structuredClone(loteFicticio);
 const pl=planejar(lote,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(lote))});await z.run(sqlInicio(pl));await z.run(sqlLimpeza(pl));await z.run(montarCarga(pl));await z.run(sqlFecho(pl));
 await db.prepare("INSERT INTO ec_disciplinas (id,codigo,nome,universo,situacao,origem_registro,criada_em,atualizada_em) VALUES ('disc_00000000-0000-4000-8000-000000000d01','PSA0001','Nome do Catálogo','IP','ATIVA','MANUAL','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z')").run();
 const retrato={pessoas:(await db.prepare('SELECT id,numero_usp FROM pes_pessoas WHERE incorporada_por_id IS NULL').all()).results,emails:(await db.prepare('SELECT endereco,pessoa_id FROM pes_emails').all()).results,existentes:[]};
 const filas=async()=>(await db.prepare('SELECT (SELECT count(*) FROM int_tarefas)+(SELECT count(*) FROM int_mensagens) n').first()).n;
 return {db,retrato,filas};
}
const segredo='segredo-ficticio-da-migracao-0000000000';
const AGORA='2026-12-08T20:00:00.000Z';

test('Histórico EXC: agrupa pelo Pedido ID, decisão por linha, habilitações e catálogo; SQL idempotente e sem e-mail',{timeout:120000},async t=>{
 const {db,retrato,filas}=await base(t);
 const p=planejarHistoricoExc(CSV_EXC,{segredo,retrato,lote:'lote-ficticio'});
 assert.deepEqual([p.resumo.a_importar,p.resumo.concluidos,p.resumo.pendentes,p.resumo.disciplinas,p.resumo.disciplinas_decididas,p.resumo.recusadas,p.resumo.ignoradas_sem_nome],[3,1,2,5,3,2,1]);
 const [a,b,c]=p.pedidos;
 assert.equal(a.id,P1);assert.ok(a.pessoa);assert.equal(a.estado,'CONCLUIDO');assert.deepEqual(a.habilitacoes,['0000','0100']);assert.equal(a.semData,true);
 assert.equal(b.id,P2);assert.equal(b.pessoa,null);assert.equal(b.estado,'PENDENTE');assert.deepEqual(b.itens.map(i=>i.decidida),[true,false]);
 assert.match(c.id,/^[0-9a-f-]{36}$/);assert.equal(c.estado,'PENDENTE');
 assert.deepEqual(p.divergencias.filter(d=>!d.aviso).map(d=>d.codigo).sort(),['CARIMBO_INVALIDO','DISCIPLINA_SEM_CODIGO']);
 assert.equal(planejarHistoricoExc(CSV_EXC,{segredo,retrato,lote:'x'}).pedidos[2].id,c.id,'mesmo instantâneo, mesmo ID');
 const antes=await filas();
 for(let i=0;i<2;i++)for(const x of p.pedidos)for(const s of sqlPedidoItens(x,{lote:'lote-ficticio',agora:AGORA}))await db.prepare(s).run();
 assert.equal(await filas(),antes,'nenhum e-mail na fila');
 assert.equal((await db.prepare("SELECT count(*) n FROM sol_solicitacoes WHERE origem='MIGRACAO' AND tipo_codigo='EXC'").first()).n,3);
 const itens=(await db.prepare('SELECT ordem,disciplina_id,codigo_no_envio,nome_no_envio,turma,situacao,decidida_em FROM exc_itens WHERE solicitacao_id=?1 ORDER BY ordem').bind(P1).all()).results;
 assert.deepEqual(itens.map(i=>[i.disciplina_id,i.codigo_no_envio,i.nome_no_envio,i.turma,i.situacao,i.decidida_em]),[
  ['disc_00000000-0000-4000-8000-000000000d01','PSA0001','Nome do Catálogo','T1','EXCLUIDA','2026-03-10T12:00:00.000Z'],
  [null,'PSA0002','Disciplina Fictícia Dois',null,'EXCLUIDA','2026-03-10T12:00:00.000Z']]);
 assert.deepEqual((await db.prepare('SELECT situacao FROM exc_itens WHERE solicitacao_id=?1 ORDER BY ordem').bind(P2).all()).results.map(x=>x.situacao),['EXCLUIDA','PENDENTE']);
 assert.equal((await db.prepare('SELECT count(*) n FROM exc_pedido_habilitacoes WHERE solicitacao_id=?1').bind(P1).first()).n,2);
 const ra=await db.prepare('SELECT estado_codigo,encerrado_em,versao FROM sol_solicitacoes WHERE id=?1').bind(P1).first();
 assert.deepEqual([ra.estado_codigo,ra.encerrado_em,ra.versao],['CONCLUIDO','2026-03-10T12:00:00.000Z',2]);
 const ev=(await db.prepare('SELECT tipo_evento_codigo t,detalhe FROM sol_eventos WHERE solicitacao_id=?1 ORDER BY id').bind(P1).all()).results;
 assert.deepEqual(ev.map(x=>x.t),['RECEBIDA','ESTADO_ALTERADO','MIGRADA']);assert.match(ev[1].detalhe,/data do pedido/);
 assert.equal((await db.prepare("SELECT origem_planilha o FROM exc_pedidos WHERE solicitacao_id=?1").bind(P1).first()).o,1);
 assert.equal((await db.prepare("SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=?1 AND campo='OBSERVACOES'").bind(P1).first()).texto,'Observação, fictícia');
 assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results,[]);
 const de_novo=planejarHistoricoExc(CSV_EXC,{segredo,retrato:{...retrato,existentes:p.pedidos.map(x=>x.id)},lote:'x'});assert.equal(de_novo.resumo.a_importar,0);assert.equal(de_novo.resumo.ja_importadas,3);
});

test('Histórico TRP: colunas pelo título, todas as disciplinas TRANCADA no concluído, justificativa restrita; sem e-mail',{timeout:120000},async t=>{
 const {db,retrato,filas}=await base(t);
 const p=planejarHistoricoTrp(CSV_TRP,{segredo,retrato,lote:'lote-ficticio'});
 assert.deepEqual([p.resumo.a_importar,p.resumo.concluidos,p.resumo.pendentes,p.resumo.disciplinas,p.resumo.recusadas],[3,2,1,4,1]);
 const [a,b,c]=p.pedidos;
 assert.equal(a.id,R1);assert.ok(a.pessoa,'identificada pelo Nº USP');assert.equal(a.creditos,20);assert.equal(a.aviso,'2026-03-12T13:00:00.000Z');assert.equal(a.textos.JUSTIFICATIVA,'Motivo fictício,\ncom quebra');
 assert.notEqual(b.id,R1);assert.equal(b.creditos,null);assert.equal(b.itens.length,1);assert.equal(b.semData,true);
 assert.equal(c.estado,'PENDENTE');
 for(const codigo of ['REGISTRO_ID_REPETIDO','CREDITOS_INVALIDOS','DISCIPLINA_REPETIDA','AVISO_INTERROMPIDO','CONCLUSAO_SEM_DATA'])assert.ok(p.divergencias.some(d=>d.codigo===codigo),codigo);
 assert.deepEqual(p.divergencias.filter(d=>!d.aviso).map(d=>d.codigo),['SEM_DISCIPLINA']);
 const antes=await filas();
 for(let i=0;i<2;i++)for(const x of p.pedidos)for(const s of sqlPedidoItens(x,{lote:'lote-ficticio',agora:AGORA}))await db.prepare(s).run();
 assert.equal(await filas(),antes);
 assert.deepEqual((await db.prepare('SELECT situacao,decidida_em,decidida_por_pessoa_id p FROM trp_itens WHERE solicitacao_id=?1 ORDER BY ordem').bind(R1).all()).results.map(x=>[x.situacao,x.decidida_em,x.p]),
  [['TRANCADA','2026-03-11T18:00:00.000Z',null],['TRANCADA','2026-03-11T18:00:00.000Z',null]]);
 assert.equal((await db.prepare("SELECT situacao FROM trp_itens WHERE solicitacao_id=?1").bind(c.id).first()).situacao,'PENDENTE');
 assert.deepEqual((await db.prepare('SELECT tipo_evento_codigo t FROM sol_eventos WHERE solicitacao_id=?1 ORDER BY id').bind(R1).all()).results.map(x=>x.t),['RECEBIDA','ESTADO_ALTERADO','AVISO_ENVIADO','MIGRADA']);
 assert.equal((await db.prepare("SELECT count(*) n FROM sol_textos_restritos WHERE solicitacao_id=?1 AND campo='JUSTIFICATIVA'").bind(R1).first()).n,1);
 const tp=await db.prepare('SELECT creditos_matriculados c,ficara_abaixo_minimo_creditos m,origem_planilha o FROM trp_pedidos WHERE solicitacao_id=?1').bind(R1).first();assert.deepEqual([tp.c,tp.m,tp.o],[20,0,1]);
 assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results,[]);
});

test('Históricos EXC/TRP no operador: plano sem escrita; execução com backup, conferência e retomada sem duplicar',{timeout:120000},async t=>{
 const {importarHistoricoItens}=await import('./historico-itens-operacao.mjs');
 const {mkdtempSync,writeFileSync,rmSync,existsSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const {db}=await base(t);
 const dir=mkdtempSync(join(tmpdir(),'gradip-historico-itens-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 writeFileSync(join(dir,'exc.csv'),CSV_EXC);writeFileSync(join(dir,'trp.csv'),CSV_TRP);
 let escritas=0,backups=0;
 const ctx={privada:dir,saida:dir,agora:()=>AGORA,consulta:async s=>(await db.prepare(s).all()).results,
  sql:async(nome,linhas)=>{escritas++;assert.match(nome,/^07-historico-(exc|trp)-\d{3}$/);for(const l of linhas)await db.prepare(l).run();},
  wr:async args=>{assert.equal(args[1],'export');backups++;writeFileSync(args[5],'-- backup ficticio sol_solicitacoes '+'x'.repeat(1200));}};
 await assert.rejects(importarHistoricoItens({...ctx,tipo:'XYZ',csvPath:join(dir,'exc.csv')}),/TIPO_DE_HISTORICO_INVALIDO/);
 for(const [tipo,n,disc] of [['EXC',3,5],['TRP',3,4]]){
  const csvPath=join(dir,tipo.toLowerCase()+'.csv'),chave='historico_'+tipo.toLowerCase();
  const plano=await importarHistoricoItens({...ctx,tipo,csvPath,executar:false});
  assert.equal(plano[chave],'PLANO');assert.equal(plano.a_importar,n);assert.ok(existsSync(plano.plano_privado));
  const e0=escritas,b0=backups;
  const r=await importarHistoricoItens({...ctx,tipo,csvPath,executar:true});
  assert.equal(r[chave],'OK');assert.equal(r.importados,n);assert.equal(r.disciplinas_gravadas,disc);assert.equal(backups,b0+1);assert.ok(escritas>e0);assert.equal(r.emails_enviados,0);
  const de_novo=await importarHistoricoItens({...ctx,tipo,csvPath,executar:true});assert.equal(de_novo[chave],'NADA_A_IMPORTAR');assert.equal(de_novo.ja_importadas,n);assert.equal(backups,b0+1);
 }
 assert.equal(escritas>0,true);
 assert.equal((await db.prepare("SELECT count(*) n FROM sol_solicitacoes WHERE origem='MIGRACAO'").first()).n,6);
});
