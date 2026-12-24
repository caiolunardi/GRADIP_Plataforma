// Colação como no Apps Script (pedido de 23/12/2026): lista de colações,
// contagem por etapa, filtro de antecipada, colação nova e selo do psi.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepararDip} from './apoio/diplomas.mjs';
import {um,sql,P} from './apoio/cenario.mjs';
import {seloPsiSql} from '../../worker/banco/selo-psi.mjs';
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
const lista=async(c,d={})=>ok(await c.op('DIP.PROCESSOS.LISTAR',d,c.quem.equipe));

test('DIP: colações listadas são só as que têm pedido, processo, cerimônia ou o recebimento',async t=>{
 const c=await prepararDip(t),periodo=c.envio.periodo;
 await c.db.prepare("INSERT OR IGNORE INTO ins_periodos_letivos(id,ano,semestre,criado_em) VALUES('20191',2019,1,'2026-12-01T00:00:00.000Z')").run();
 const l=await lista(c);
 assert.ok(l.periodos.includes('20191'));assert.ok(!l.colacoes.some(x=>x.periodo==='20191'));
 const atual=l.colacoes.find(x=>x.periodo===periodo);
 assert.equal(atual.andamento,1);assert.equal(atual.expedidos,0);assert.equal(atual.pedidos,0);
});

test('DIP: contagem por etapa ignora a aba aberta e o filtro de antecipada restringe a lista',async t=>{
 const c=await prepararDip(t),periodo=c.envio.periodo;
 let l=await lista(c,{periodo,etapa:'DIPLOMA'});
 assert.equal(l.total,0);assert.deepEqual(l.etapas,{DADOS_PESSOAIS:1});
 await c.db.prepare('UPDATE dip_processos SET colacao_antecipada=0').run();
 l=await lista(c,{periodo,etapa:'DADOS_PESSOAIS',antecipada:true});assert.equal(l.total,0);assert.equal(l.antecipadas,0);
 await c.db.prepare('UPDATE dip_processos SET colacao_antecipada=1').run();
 l=await lista(c,{periodo,etapa:'DADOS_PESSOAIS',antecipada:true});assert.equal(l.total,1);assert.equal(l.antecipadas,1);assert.equal(l.processos[0].antecipada,1);
 assert.equal((await c.op('DIP.PROCESSOS.LISTAR',{antecipada:'sim'},c.quem.equipe)).motivo,'CAMPO_INVALIDO');
});

test('DIP: adicionar colação cria o semestre uma vez, com trilha, e não troca os modelos',async t=>{
 const c=await prepararDip(t),ano=new Date().getUTCFullYear()+3,periodo=ano+'1';
 const cfg=ok(await c.op('DIP.CONFIGURACAO.CONSULTAR',{},c.quem.equipe)).configuracao;
 const d={versao:cfg.versao,periodo,cerimonia_versao:0,modelo_certificado:cfg.modelo_certificado,modelo_oficio:cfg.modelo_oficio,data_colacao:null,hora_colacao:null,local_colacao:null,instrucoes:null};
 assert.equal((await c.op('DIP.CONFIGURACAO.SALVAR',d,c.quem.equipe)).motivo,'PERIODO_INEXISTENTE');
 ok(await c.op('DIP.CONFIGURACAO.SALVAR',{...d,nova:true},c.quem.equipe));
 assert.ok((await lista(c)).colacoes.some(x=>x.periodo===periodo&&x.andamento===0));
 assert.equal((await c.op('DIP.CONFIGURACAO.SALVAR',{...d,versao:cfg.versao+1,nova:true},c.quem.equipe)).motivo,'COLACAO_JA_EXISTE');
 assert.equal((await c.op('DIP.CONFIGURACAO.SALVAR',{...d,periodo:'19001',nova:true},c.quem.equipe)).motivo,'CAMPO_INVALIDO');
 assert.equal((await um(c.db,'SELECT count(*) n FROM ins_periodos_letivos WHERE id=?1',periodo)).n,1);
});

test('Selo do psi: aparece com o Psicólogo apto ou encerrado, nunca pelo Bacharelado, ensaio ou processo cancelado',async t=>{
 const c=await prepararDip(t,{habilitacoes:[{codigo:'0000',situacao:'CONCLUIDA',ano:2026},{codigo:'0100',situacao:'CONCLUIDA',ano:2026}]});
 const hab=async cod=>(await um(c.db,"SELECT h.id FROM ins_habilitacoes h JOIN ins_cursos k ON k.id=h.curso_id WHERE k.codigo_jupiter='47012' AND h.codigo_jupiter=?1",cod)).id;
 const psi=await hab('0000'),bach=await hab('0100');
 const selo=async()=>(await lista(c)).processos[0].selo_psi;
 const gravar=(q,...v)=>c.db.prepare(q).bind(...v).run();
 await gravar('UPDATE dip_processos SET ensaio=0');
 assert.equal(await selo(),null);
 await gravar("UPDATE dip_habilitacoes SET cumpre_requisitos='APTO' WHERE habilitacao_id=?1",bach);assert.equal(await selo(),null);
 await gravar("UPDATE dip_habilitacoes SET cumpre_requisitos='APTO' WHERE habilitacao_id=?1",psi);assert.equal(await selo(),'APTO');
 assert.equal((await c.ficha()).processo.selo_psi,'APTO');
 await gravar('UPDATE dip_habilitacoes SET colacao_realizada=1 WHERE habilitacao_id=?1',psi);assert.equal(await selo(),'ENCERRADO');
 // A mesma expressão atende Pessoas e as filas: só a pessoa certa é marcada.
 const todos=await sql(c.db,`SELECT p.id,${seloPsiSql('p.id')} selo FROM pes_pessoas p`);
 assert.deepEqual(todos.filter(p=>p.selo).map(p=>[p.id,p.selo]),[[P.ALUNO,'ENCERRADO']]);
 await gravar('UPDATE dip_processos SET ensaio=1');assert.equal(await selo(),null);
});
