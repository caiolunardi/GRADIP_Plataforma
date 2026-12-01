import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync,existsSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mapearCabecalhoDisciplinas,planejarDisciplinas,inteiro,sqlCarga,sqlDisciplina} from './disciplinas.mjs';
import {importarDisciplinas} from './disciplinas-operacao.mjs';
import {novoBanco} from '../../tests/banco/apoio/d1_local.mjs';

// Dados fictícios no formato da aba DISCIPLINAS da planilha (colunas
// lidas pelo título; as demais, de grade e oferta, são ignoradas no B3).
const CAB='disciplina_id,codigo,codigos_anteriores,versao,nome,universo,uso_grade,unidade_sigla,departamento,prefixo,creditos_aula,creditos_trabalho,creditos_total,ch_total,habilitacoes,situacao,substituida_por,link_jupiter,origem_registro,criada_em';
const id=n=>'disc_00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const linha=(n,codigo,extra={})=>{const d={anteriores:'',versao:'2',nome:'Disciplina Fictícia '+n,universo:'IP',departamento:'PSA',prefixo:'PSA',aula:'4',trab:'1',total:'5',ch:'90',situacao:'Ativa',subst:'',link:'https://uspdigital.usp.br/jupiterweb/obterDisciplina?sgldis='+codigo,origem:'Estrutura curricular (Júpiter)',criada:'2026-10-15 08:12:40',...extra};
 return [id(n),codigo,`"${d.anteriores}"`,d.versao,`"${d.nome}"`,d.universo,'Sim','IP',d.departamento,d.prefixo,d.aula,d.trab,d.total,d.ch,'"Psicólogo, Bacharelado"',d.situacao,d.subst,d.link,`"${d.origem}"`,d.criada].join(',');};
const CSV=[CAB,
 linha(1,'PSA9001'),
 linha(2,'PSE9002',{anteriores:'PSE0002, PSE0003',nome:'Psicologia Fictícia, com vírgula',aula:'2.0',trab:'0',total:'2',ch:'30'}),
 linha(3,'MAE9003',{universo:'De outra unidade para o IP',departamento:'Outra unidade',prefixo:'MAE'}),
 linha(4,'PSA9004',{aula:'4',trab:'1',total:'6'}),
 linha(5,'PSA9001'),
 linha(6,'PSC9006',{situacao:'Talvez'}),
 linha(7,'PSC9007',{anteriores:'PSE9002'}),
 linha(8,'PST9008',{ch:'120'}),
 linha(9,'PSA9009',{aula:'quatro'}),
 ',,,,,,,,,,,,,,,,,,,',
].join('\n');

test('Disciplinas: cabeçalho pelo título, números da planilha e aba errada',()=>{
 const m=mapearCabecalhoDisciplinas(CAB.split(','));assert.deepEqual([m.id,m.codigo,m.anteriores,m.versao_jupiter,m.situacao,m.criada_em],[0,1,2,3,15,19]);
 assert.throws(()=>mapearCabecalhoDisciplinas(['disciplina_id','codigo','curriculo','tipo']),/CABECALHO_SEM_NOME.*ABA_ERRADA/);
 assert.equal(inteiro('4.0'),4);assert.equal(inteiro('4,0'),4);assert.equal(inteiro(''),null);assert.equal(inteiro('0'),0);assert.equal(inteiro('4.5'),undefined);
});

test('Disciplinas: plano com novas, divergências sem correção silenciosa e avisos (EC-R20)',()=>{
 const p=planejarDisciplinas(CSV,{retrato:{disciplinas:[],anteriores:[]},lote:'l'});
 assert.equal(p.resumo.linhas,9);
 assert.deepEqual(p.disciplinas.map(x=>x.valores.codigo).sort(),['MAE9003','PSE9002','PST9008']);
 assert.deepEqual(p.resumo.divergencias,{SITUACAO_DESCONHECIDA:1,NUMERO_INVALIDO:1,CREDITOS_TOTAL_DIVERGENTE:1,CODIGO_REPETIDO_NO_ARQUIVO:2,CODIGO_ANTERIOR_EM_USO:1});
 assert.equal(p.resumo.novas,3);assert.equal(p.resumo.recusadas,6);assert.equal(p.avisos[0].codigo,'CARGA_HORARIA_DIFERENTE_DO_CALCULO');
 const pse=p.disciplinas.find(x=>x.valores.codigo==='PSE9002');assert.deepEqual(pse.anteriores_novos,['PSE0002','PSE0003']);assert.equal(pse.valores.creditos_aula,2);assert.equal(pse.valores.nome,'Psicologia Fictícia, com vírgula');
 assert.equal(p.disciplinas.find(x=>x.valores.codigo==='MAE9003').valores.universo,'OUTRA_PARA_IP','rótulo do DICIONARIO aceito');
 assert.equal(pse.criada_em,'2026-10-15T11:12:40.000Z','horário de Brasília');
});

test('Disciplinas: repetir a planilha não muda nada; mudança vira ALTERADA com antes e depois; troca de código guarda o anterior',()=>{
 const base={id:id(1),versao:3,codigo:'PSA9001',versao_jupiter:2,nome:'Disciplina Fictícia 1',universo:'IP',departamento:'PSA',prefixo:'PSA',creditos_aula:4,creditos_trabalho:1,creditos_total:5,ch_total:90,situacao:'ATIVA',substituida_por_id:null,link_jupiter:'https://uspdigital.usp.br/jupiterweb/obterDisciplina?sgldis=PSA9001',origem_registro:'Estrutura curricular (Júpiter)',departamento_tipo:'DEPARTAMENTO'};
 const igual=planejarDisciplinas([CAB,linha(1,'PSA9001')].join('\n'),{retrato:{disciplinas:[base],anteriores:[]},lote:'l'});assert.equal(igual.resumo.iguais,1);assert.equal(igual.resumo.alteradas,0);
 const outra=planejarDisciplinas([CAB,linha(1,'PSA9101',{nome:'Nome Novo'})].join('\n'),{retrato:{disciplinas:[base,{...base,id:id(99),codigo:'PSA9999'}],anteriores:[]},lote:'l'});
 const x=outra.disciplinas[0];assert.equal(x.acao,'ALTERADA');assert.deepEqual(x.anteriores_novos,['PSA9001']);
 assert.deepEqual(x.mudancas.map(m=>m.campo),['codigo','nome','link_jupiter','codigos_anteriores']);assert.equal(outra.resumo.na_base_fora_do_arquivo,1,'a disciplina fora do arquivo só é contada');
 const roubo=planejarDisciplinas([CAB,linha(1,'PSA9999')].join('\n'),{retrato:{disciplinas:[base,{...base,id:id(99),codigo:'PSA9999'}],anteriores:[]},lote:'l'});assert.deepEqual(roubo.resumo.divergencias,{CODIGO_DE_OUTRA_DISCIPLINA_NA_BASE:1});
});

test('Disciplinas no operador: plano sem escrita; execução com backup, histórico e repetição sem duplicar',{timeout:180000},async t=>{
 const banco=await novoBanco();t.after(()=>banco.fechar());const db=banco.db;
 const dir=mkdtempSync(join(tmpdir(),'gradip-disciplinas-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const csv=join(dir,'Disciplinas - DISCIPLINAS.csv');writeFileSync(csv,CSV);
 let escritas=0,backups=0,n=0;
 const ctx={csvPath:csv,saida:dir,agora:()=>'2026-12-01T20:00:00.000Z',novoId:()=>'00000000-0000-4000-8000-0000000c4'+String(++n).padStart(3,'0'),
  consulta:async s=>(await db.prepare(s).all()).results,
  sql:async(nome,linhas)=>{escritas++;await db.batch(linhas.map(l=>db.prepare(l)));},
  wr:async args=>{assert.equal(args[1],'export');backups++;writeFileSync(args[5],'-- backup ficticio ec_disciplinas '+'x'.repeat(1200));}};
 const plano=await importarDisciplinas({...ctx,executar:false});
 assert.equal(plano.disciplinas,'PLANO');assert.equal(plano.novas,3);assert.equal(escritas+backups,0);assert.ok(existsSync(plano.plano_privado));
 assert.equal(JSON.parse(readFileSync(plano.plano_privado,'utf8')).divergencias.length,6);
 const r=await importarDisciplinas({...ctx,executar:true});assert.equal(r.disciplinas,'OK');assert.equal(r.gravadas,3);assert.equal(r.total_no_catalogo,3);assert.equal(backups,1);assert.equal(r.emails_enviados,0);
 assert.deepEqual((await db.prepare('SELECT codigo FROM ec_codigos_anteriores ORDER BY 1').all()).results.map(x=>x.codigo),['PSE0002','PSE0003']);
 assert.deepEqual(await db.prepare('SELECT linhas,novas,alteradas,iguais,recusadas FROM ec_cargas').first(),{linhas:9,novas:3,alteradas:0,iguais:0,recusadas:6});
 assert.equal((await db.prepare("SELECT count(*) n FROM ec_historico WHERE operacao='CRIADA' AND origem='IMPORTACAO'").first()).n,3);
 const de_novo=await importarDisciplinas({...ctx,executar:true});assert.equal(de_novo.disciplinas,'NADA_A_IMPORTAR');assert.equal(de_novo.iguais,3);assert.equal(backups,1);
 // Alteração na planilha: só a disciplina mudada é gravada, com o histórico.
 writeFileSync(csv,[CAB,linha(1,'PSA9001'),linha(2,'PSE9002',{anteriores:'PSE0002, PSE0003',nome:'Psicologia Fictícia Renomeada',aula:'2',trab:'0',total:'2',ch:'30'})].join('\n'));
 const alt=await importarDisciplinas({...ctx,executar:true});assert.equal(alt.alteradas,1);assert.equal(alt.novas,1);assert.equal(alt.gravadas,2);assert.equal(alt.total_no_catalogo,4);
 assert.deepEqual(await db.prepare("SELECT valor_anterior,valor_novo FROM ec_historico WHERE campo='nome'").first(),{valor_anterior:'Psicologia Fictícia, com vírgula',valor_novo:'Psicologia Fictícia Renomeada'});
 assert.equal((await db.prepare("SELECT versao FROM ec_disciplinas WHERE codigo='PSE9002'").first()).versao,2);
 assert.equal((await db.prepare("SELECT count(*) n FROM ec_disciplinas WHERE codigo='MAE9003'").first()).n,1,'fora do arquivo, não é apagada');
 assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results,[]);
});

test('Disciplinas: versão mudada entre o plano e a carga não grava meia alteração',{timeout:180000},async t=>{
 const banco=await novoBanco();t.after(()=>banco.fechar());const db=banco.db;
 const p=planejarDisciplinas([CAB,linha(1,'PSA9001')].join('\n'),{retrato:{disciplinas:[],anteriores:[]},lote:'l'});
 for(const s of [...sqlCarga({carga:'00000000-0000-4000-8000-0000000c4001',lote:'a'.repeat(64),resumo:p.resumo,agora:'2026-12-01T20:00:00.000Z'}),...sqlDisciplina(p.disciplinas[0],{carga:'00000000-0000-4000-8000-0000000c4001',agora:'2026-12-01T20:00:00.000Z'})])await db.prepare(s).run();
 const base=await db.prepare('SELECT * FROM ec_disciplinas').first();
 const q=planejarDisciplinas([CAB,linha(1,'PSA9001',{nome:'Outro Nome'})].join('\n'),{retrato:{disciplinas:[base],anteriores:[]},lote:'l'});
 await db.prepare('UPDATE ec_disciplinas SET versao=versao+1').run();
 const carga='00000000-0000-4000-8000-0000000c4002';
 for(const s of [...sqlCarga({carga,lote:'b'.repeat(64),resumo:q.resumo,agora:'2026-12-01T21:00:00.000Z'}),...sqlDisciplina(q.disciplinas[0],{carga,agora:'2026-12-01T21:00:00.000Z'})])await db.prepare(s).run();
 assert.equal((await db.prepare('SELECT nome FROM ec_disciplinas').first()).nome,'Disciplina Fictícia 1');
 assert.equal((await db.prepare("SELECT count(*) n FROM ec_historico WHERE operacao='ALTERADA'").first()).n,0);
});
