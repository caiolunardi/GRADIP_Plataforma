// Carga completa da planilha DISCIPLINAS (.xlsx com as abas), com dados
// fictícios: cargas, grade, oferta por habilitação e requisitos (EC-R23).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {crc32} from 'node:zlib';
import {lerXlsx} from './xlsx.mjs';
import {planejarDisciplinas,lerRequisitos} from './disciplinas.mjs';
import {importarDisciplinas} from './disciplinas-operacao.mjs';
import {novoBanco} from '../../tests/banco/apoio/d1_local.mjs';

// .xlsx mínimo (ZIP sem compressão), como o do Planilhas Google: textos em
// sharedStrings, números como valor e datas em número de série.
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const col=i=>{let s='';i++;while(i){const r=(i-1)%26;s=String.fromCharCode(65+r)+s;i=Math.floor((i-1)/26);}return s;};
export function criarXlsx(abas){
 const textos=[],idx=new Map(),str=v=>{if(!idx.has(v)){idx.set(v,textos.length);textos.push(v);}return idx.get(v);};
 const arquivos={'[Content_Types].xml':'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>',
  'xl/workbook.xml':`<?xml version="1.0"?><workbook xmlns:r="r"><sheets>${Object.keys(abas).map((n,i)=>`<sheet name="${esc(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`,
  'xl/_rels/workbook.xml.rels':`<?xml version="1.0"?><Relationships>${Object.keys(abas).map((n,i)=>`<Relationship Id="rId${i+1}" Target="worksheets/sheet${i+1}.xml"/>`).join('')}</Relationships>`};
 Object.values(abas).forEach((linhas,i)=>{arquivos[`xl/worksheets/sheet${i+1}.xml`]=`<?xml version="1.0"?><worksheet><sheetData>${linhas.map((l,r)=>`<row r="${r+1}">${l.map((v,c)=>v===''||v===null||v===undefined?'':typeof v==='number'?`<c r="${col(c)}${r+1}"><v>${v}</v></c>`:`<c r="${col(c)}${r+1}" t="s"><v>${str(String(v))}</v></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;});
 arquivos['xl/sharedStrings.xml']=`<?xml version="1.0"?><sst>${textos.map(t=>`<si><t xml:space="preserve">${esc(t)}</t></si>`).join('')}</sst>`;
 const partes=[],central=[];let off=0;
 for(const [nome,conteudo] of Object.entries(arquivos)){
  const n=Buffer.from(nome),d=Buffer.from(conteudo),c=crc32(d);
  const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt32LE(c,14);h.writeUInt32LE(d.length,18);h.writeUInt32LE(d.length,22);h.writeUInt16LE(n.length,26);
  const e=Buffer.alloc(46);e.writeUInt32LE(0x02014b50,0);e.writeUInt16LE(20,4);e.writeUInt16LE(20,6);e.writeUInt32LE(c,16);e.writeUInt32LE(d.length,20);e.writeUInt32LE(d.length,24);e.writeUInt16LE(n.length,28);e.writeUInt32LE(off,42);
  partes.push(h,n,d);central.push(e,n);off+=30+n.length+d.length;
 }
 const cd=Buffer.concat(central),fim=Buffer.alloc(22);fim.writeUInt32LE(0x06054b50,0);fim.writeUInt16LE(Object.keys(arquivos).length,8);fim.writeUInt16LE(Object.keys(arquivos).length,10);fim.writeUInt32LE(cd.length,12);fim.writeUInt32LE(off,16);
 return Buffer.concat([...partes,cd,fim]);
}

const id=n=>'disc_00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const CAB=['disciplina_id','codigo','codigos_anteriores','versao','nome','universo','uso_grade','unidade_sigla','departamento','prefixo','creditos_aula','creditos_trabalho','creditos_total','ch_total','ce_estagio','cp_praticas','ext_extensao','atpa','habilitacoes','oferta_resumo','tipo_principal','semestre_ideal_principal','semestre_oferecimento','na_estrutura_atual','unidade_atendida','curso_atendido','na_grade','modalidade','observacao_grade','observacao_interna','situacao','ativacao_jupiter','desativacao_jupiter','substituida_por','link_jupiter','origem_registro','chave_estrutura','criada_em','criada_por','atualizada_em','atualizada_por','revisao'];
const disc=(n,codigo,x={})=>{const d={versao:'2.0',nome:'Disciplina Fictícia '+n,universo:'IP',departamento:'PSA',aula:'4.0',trab:'1.0',total:'5.0',ch:'90.0',ce:'0.0',cp:'30.0',ext:'0.0',atpa:'0.0',sem:'1º semestre',estrutura:'Sim',grade:'Sim',modalidade:'',obs:'',curso:'',ativ:'',...x};
 return [id(n),codigo,'',d.versao,d.nome,d.universo,'Sim','IP',d.departamento,codigo.slice(0,3),d.aula,d.trab,d.total,d.ch,d.ce,d.cp,d.ext,d.atpa,'Psicólogo','resumo','Obrigatória','1.0',d.sem,d.estrutura,'',d.curso,d.grade,d.modalidade,d.obs,'','Ativa',d.ativ,'','','https://uspdigital.usp.br/jupiterweb/obterDisciplina?sgldis='+codigo,'Estrutura curricular (Júpiter)','estrutura:'+codigo,46310.34213974537,'gradip@usp.br',46310.34213974537,'gradip@usp.br','1.0'];};
const OCAB=['disciplina_id','codigo','curriculo','curso','habilitacao_codigo','habilitacao','tipo','periodo_ideal','semestre_oferecimento','oferta_ajustada','requisitos_resumo'];
const CUR={0:'479990000271',100:'479990100271',200:'479990200271'},HAB={0:'Psicólogo',100:'Bacharelado',200:'Licenciatura'};
const of=(n,codigo,h,tipo,periodo,req='',x={})=>[id(n),codigo,x.curriculo??CUR[h],'47999 - Curso Fictício',String(h),HAB[h],tipo,periodo===''?'':periodo+'.0',periodo===''?'':periodo%2?'1º semestre':'2º semestre',x.ajustada??'Não',req];
const planilha=(linhas,ofertas)=>criarXlsx({'LEIA-ME':[['DISCIPLINAS — base única (fictícia)']],DISCIPLINAS:[CAB,...linhas],OFERTA_HABILITACAO:[OCAB,...ofertas],HISTORICO:[['registrado_em','registrado_por','disciplina_id','codigo','operacao'],[46310.3,'gradip@usp.br',id(1),'PSA9001','CRIADA']],DICIONARIO:[['dominio','codigo','rotulo']]});
const LINHAS=[disc(1,'PSA9001'),disc(2,'PSA9002',{sem:'2º semestre',grade:'Não',modalidade:'Prática',obs:'Turma única',ativ:'01/01/2020'}),disc(3,'PSA9003',{universo:'IP_PARA_OUTRAS',sem:'1º e 2º semestres',estrutura:'Não',grade:'Não',curso:'Curso fictício de outra unidade',departamento:'Interdepartamental',cp:''}),disc(4,'MAE9004',{universo:'OUTRA_PARA_IP',departamento:'Outra unidade'}),disc(5,'PSA9005',{modalidade:'Remota'})];
const OFERTAS=[of(1,'PSA9001',0,'Obrigatória',1),of(1,'PSA9001',100,'Obrigatória',1),of(2,'PSA9002',0,'Obrigatória',2,'PSA9001'),of(2,'PSA9002',100,'Eletiva',4,'(PSA9001 ou MAE9004) e PSA9003'),
 of(4,'MAE9004',200,'Livre',3,'XYZ9999'),of(4,'MAE9004',0,'Obrigatória',3,'PSA9001 ou'),of(5,'PSA9005',0,'Obrigatória',1),of(9,'PSA9009',0,'Obrigatória',1)];
const HABS=[{id:'h0',curso_id:'c',codigo_jupiter:'0000',nome_curto:'Psicólogo',ordem_principal:1,curso_codigo:'47999'},{id:'h1',curso_id:'c',codigo_jupiter:'0100',nome_curto:'Bacharelado',ordem_principal:2,curso_codigo:'47999'},{id:'h2',curso_id:'c',codigo_jupiter:'0200',nome_curto:'Licenciatura',ordem_principal:3,curso_codigo:'47999'}];

test('Disciplinas completas: leitor de .xlsx e requisitos com "e" e "ou"',()=>{
 const a=lerXlsx(planilha(LINHAS,OFERTAS));assert.deepEqual(Object.keys(a),['LEIA-ME','DISCIPLINAS','OFERTA_HABILITACAO','HISTORICO','DICIONARIO']);
 assert.equal(a.DISCIPLINAS[1][1],'PSA9001');assert.equal(a.DISCIPLINAS[1][37],'46310.34213974537');assert.equal(a.OFERTA_HABILITACAO[4][10],'(PSA9001 ou MAE9004) e PSA9003');
 assert.deepEqual(lerRequisitos('(A1B ou C2D) e EEE1'),[{codigo:'A1B',grupo:1,relacao:'OU'},{codigo:'C2D',grupo:1,relacao:'OU'},{codigo:'EEE1',grupo:2,relacao:'E'}]);
 assert.deepEqual(lerRequisitos(''),[]);assert.equal(lerRequisitos('A1B ou C2D e EEE1'),undefined,'mistura sem parênteses é ambígua');assert.equal(lerRequisitos('A1B ou'),undefined);
});

test('Disciplinas completas: plano com todas as colunas, oferta por habilitação e divergências sem correção silenciosa',()=>{
 const p=planejarDisciplinas(planilha(LINHAS,OFERTAS),{retrato:{disciplinas:[],anteriores:[],habilitacoes:HABS},lote:'l'});
 assert.equal(p.resumo.formato,'XLSX');assert.equal(p.resumo.colunas_completas,'TODAS');assert.equal(p.resumo.novas,4);assert.deepEqual(p.resumo.divergencias,{MODALIDADE_DESCONHECIDA:1,REQUISITO_INVALIDO:1,OFERTA_SEM_DISCIPLINA:2});
 const d2=p.disciplinas.find(x=>x.valores.codigo==='PSA9002').valores;
 assert.deepEqual([d2.cp_praticas,d2.na_estrutura_atual,d2.selecionada_para_grade,d2.modalidade,d2.observacao_grade,d2.ativacao_jupiter,d2.departamento_tipo,d2.semestre_oferecimento],[30,1,0,'PRATICA','Turma única','01/01/2020','DEPARTAMENTO',null]);
 const d3=p.disciplinas.find(x=>x.valores.codigo==='PSA9003').valores;
 assert.deepEqual([d3.semestre_oferecimento,d3.curso_atendido,d3.cp_praticas,d3.departamento_tipo],['AMBOS','Curso fictício de outra unidade',null,'INTERDEPARTAMENTAL'],'semestre gravado só no IP para outros cursos (EC-R07)');
 assert.equal(p.disciplinas[0].criada_em,'2026-10-15T11:12:41.000Z','data em número de série, no horário de Brasília');
 const o2=p.disciplinas.find(x=>x.valores.codigo==='PSA9002').oferta;
 assert.equal(o2.resumo_depois,'Psicólogo: Obrigatória, 2º período; Bacharelado: Optativa eletiva, 4º período');
 assert.equal(o2.requisitos_depois,'Psicólogo: PSA9001; Bacharelado: (PSA9001 ou MAE9004) e PSA9003');
 assert.equal(o2.requisitos.find(r=>r.codigo==='MAE9004').disciplina_id,id(4));
 assert.equal(p.disciplinas.find(x=>x.valores.codigo==='MAE9004').oferta,null,'linha de oferta recusada: a oferta da disciplina fica como está');
 assert.ok(p.avisos.some(a=>a.codigo==='OFERTA_DA_DISCIPLINA_NAO_ATUALIZADA'&&a.codigo_disciplina==='MAE9004'));
 assert.ok(!p.avisos.some(a=>a.codigo==='SEMESTRE_DIFERENTE_DA_OFERTA'),'2º semestre e períodos pares: confere');
 const troca=planejarDisciplinas(planilha([disc(1,'PSA9001',{sem:'2º semestre'})],OFERTAS.slice(0,1)),{retrato:{disciplinas:[],anteriores:[],habilitacoes:HABS},lote:'l'});
 assert.deepEqual(troca.avisos.map(a=>[a.codigo,a.planilha,a.pela_oferta]),[['SEMESTRE_DIFERENTE_DA_OFERTA','2º semestre','1º semestre']]);
 assert.deepEqual(p.curriculos_novos.map(c=>c.codigo),['479990000271','479990100271','479990200271']);
 // Sem a habilitação cadastrada, o currículo não é criado e as linhas ficam de fora.
 const sem=planejarDisciplinas(planilha(LINHAS.slice(0,1),OFERTAS.slice(0,2)),{retrato:{disciplinas:[],anteriores:[],habilitacoes:HABS.slice(0,1)},lote:'l'});
 assert.deepEqual(sem.resumo.divergencias,{HABILITACAO_NAO_CADASTRADA:1});assert.equal(sem.disciplinas[0].oferta,null);
});

test('Disciplinas completas no operador: carga, repetição sem mudança e oferta alterada com histórico',{timeout:180000},async t=>{
 const banco=await novoBanco();t.after(()=>banco.fechar());const db=banco.db;
 await db.batch(["INSERT INTO ins_cursos (id,codigo_jupiter,nome,criado_em) VALUES ('00000000-0000-4000-8000-000000047999','47999','Curso Fictício','2026-12-01T00:00:00.000Z')",
  ...[['0000','Psicólogo',1],['0100','Bacharelado',2],['0200','Licenciatura',3]].map(([c,n,o],i)=>`INSERT INTO ins_habilitacoes (id,curso_id,codigo_jupiter,nome,nome_curto,ordem_principal,criada_em) VALUES ('00000000-0000-4000-8000-00000004799${i}','00000000-0000-4000-8000-000000047999','${c}','${n} fictício','${n}',${o+10},'2026-12-01T00:00:00.000Z')`)].map(s=>db.prepare(s)));
 const dir=mkdtempSync(join(tmpdir(),'gradip-disciplinas-xlsx-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const arq=join(dir,'Disciplinas.xlsx');
 let n=0,backups=0;const ctx={csvPath:arq,saida:dir,agora:()=>'2026-12-01T20:00:00.000Z',novoId:()=>'00000000-0000-4000-8000-0000000c5'+String(++n).padStart(3,'0'),
  consulta:async s=>(await db.prepare(s).all()).results,sql:async(nome,l)=>{await db.batch(l.map(x=>db.prepare(x)));},wr:async a=>{backups++;writeFileSync(a[5],'-- ec_disciplinas '+'x'.repeat(1200));}};
 const linhas=LINHAS.slice(0,4),ofertas=OFERTAS.slice(0,4);
 writeFileSync(arq,planilha(linhas,ofertas));
 const r=await importarDisciplinas({...ctx,executar:true});
 assert.equal(r.disciplinas,'OK');assert.equal(r.gravadas,4);assert.equal(r.ofertas_na_base,4);assert.equal(r.requisitos_na_base,4);assert.equal(r.curriculos_na_base,2);
 assert.deepEqual((await db.prepare("SELECT requisito_codigo,grupo,relacao,requisito_disciplina_id IS NOT NULL AS na_base FROM ec_requisitos WHERE curriculo_codigo='479990100271' ORDER BY grupo,requisito_codigo").all()).results,
  [{requisito_codigo:'MAE9004',grupo:1,relacao:'OU',na_base:1},{requisito_codigo:'PSA9001',grupo:1,relacao:'OU',na_base:1},{requisito_codigo:'PSA9003',grupo:2,relacao:'E',na_base:1}]);
 assert.deepEqual(await db.prepare("SELECT tipo,periodo_ideal,semestre_oferecimento FROM ec_ofertas WHERE disciplina_id=?1 AND curriculo_codigo='479990100271'").bind(id(2)).first(),{tipo:'ELETIVA',periodo_ideal:4,semestre_oferecimento:2});
 assert.equal((await importarDisciplinas({...ctx,executar:true})).disciplinas,'NADA_A_IMPORTAR');assert.equal(backups,1);
 // A planilha muda: PSA9002 sai do Bacharelado e muda de período no Psicólogo, com outro requisito.
 writeFileSync(arq,planilha(linhas,[...ofertas.slice(0,2),of(2,'PSA9002',0,'Obrigatória',6,'MAE9004')]));
 const alt=await importarDisciplinas({...ctx,executar:true});
 assert.equal(alt.alteradas,1);assert.equal(alt.oferta.ofertas_alteradas,1);assert.equal(alt.oferta.ofertas_removidas,1);assert.equal(alt.ofertas_na_base,3);assert.equal(alt.requisitos_na_base,1);
 assert.deepEqual((await db.prepare("SELECT campo,valor_anterior,valor_novo FROM ec_historico WHERE campo IN ('oferta','requisitos') ORDER BY campo").all()).results,[
  {campo:'oferta',valor_anterior:'Psicólogo: Obrigatória, 2º período; Bacharelado: Optativa eletiva, 4º período',valor_novo:'Psicólogo: Obrigatória, 6º período'},
  {campo:'requisitos',valor_anterior:'Psicólogo: PSA9001; Bacharelado: (PSA9001 ou MAE9004) e PSA9003',valor_novo:'Psicólogo: MAE9004'}]);
 assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results,[]);
 // Sem a aba de oferta (CSV ou planilha antiga), a oferta fica como está.
 writeFileSync(arq,criarXlsx({DISCIPLINAS:[CAB,...linhas]}));
 const so=await importarDisciplinas({...ctx,executar:false});assert.equal(so.oferta,'ABA_OFERTA_HABILITACAO_AUSENTE_OFERTA_NAO_MEXIDA');assert.equal(so.iguais,4);
});
