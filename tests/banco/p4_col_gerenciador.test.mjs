import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contextoCol,envioCol,novoIdCol as id} from './apoio/colacao.mjs';
import {P,AGORA,um,sql} from './apoio/cenario.mjs';
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
test('COL gerenciador: pedido pendente é filtrável pela colação e nome, sem criar processo ou confirmar identidade',async t=>{
 const c=await contextoCol(t),d=envioCol();d.dados.nome_informado='João Fictício';ok(await c.op('COL.PEDIDO.ENVIAR',d,c.quem.sem));
 const l=ok(await c.op('COL.PEDIDOS.LISTAR',{periodo:'20271',busca:'joao',sem_processo:true},c.quem.equipe));assert.equal(l.total,1);assert.equal(l.pedidos[0].id,d.id);assert.equal(l.pedidos[0].processo_id,null);
 assert.equal(ok(await c.op('COL.PEDIDOS.LISTAR',{periodo:'20262',sem_processo:true},c.quem.equipe)).total,0);assert.equal(ok(await c.op('COL.PEDIDOS.LISTAR',{busca:'inexistente'},c.quem.equipe)).total,0);assert.equal(ok(await c.op('COL.PEDIDOS.LISTAR',{busca:'1000001'},c.quem.equipe)).total,1);
 assert.equal((await um(c.db,'SELECT count(*) n FROM dip_processos')).n,0);assert.equal((await um(c.db,'SELECT identificacao_estado FROM sol_solicitacoes WHERE id=?1',d.id)).identificacao_estado,'PENDENTE');
});
test('COL gerenciador: pedido encaminhado aponta para a ficha e sai somente da entrada sem processo',async t=>{
 const c=await contextoCol(t),d=envioCol();ok(await c.op('COL.PEDIDO.ENVIAR',d));const processo=await um(c.db,'SELECT id FROM dip_processos WHERE solicitacao_id=?1',d.id);
 assert.equal(ok(await c.op('COL.PEDIDO.ABRIR',{id:d.id},c.quem.equipe)).processo_id,processo.id);assert.equal(ok(await c.op('COL.PEDIDOS.LISTAR',{sem_processo:true},c.quem.equipe)).total,0);assert.equal(ok(await c.op('COL.PEDIDOS.LISTAR',{},c.quem.equipe)).pedidos[0].processo_id,processo.id);
});
test('COL gerenciador: filtro e contagem da identificação apontam para o mesmo pedido',async t=>{
 const c=await contextoCol(t),d=envioCol();ok(await c.op('COL.PEDIDO.ENVIAR',d,c.quem.sem));
 const r=ok(await c.op('SOL.IDENTIFICACAO.FILA_CONSULTAR',{id:d.id},c.quem.equipe));assert.equal(r.total,1);assert.equal(r.pendentes[0].id,d.id);
 const outra=envioCol();ok(await c.op('COL.PEDIDO.ENVIAR',outra,c.quem.dup));assert.equal(ok(await c.op('SOL.IDENTIFICACAO.FILA_CONSULTAR',{id:d.id},c.quem.equipe)).total,1);
 assert.equal(ok(await c.op('SOL.IDENTIFICACAO.FILA_CONSULTAR',{id:id()},c.quem.equipe)).total,0);
 // Cada gerenciador consulta só a conferência do próprio serviço.
 const col=ok(await c.op('SOL.IDENTIFICACAO.FILA_CONSULTAR',{tipo:'COL'},c.quem.equipe));assert.ok(col.pendentes.some(p=>p.id===d.id));
 const hab=ok(await c.op('SOL.IDENTIFICACAO.FILA_CONSULTAR',{tipo:'HAB'},c.quem.equipe));assert.ok(!hab.pendentes.some(p=>p.id===d.id));assert.equal(hab.total,hab.pendentes.length);
 assert.equal((await c.op('SOL.IDENTIFICACAO.FILA_CONSULTAR',{tipo:'col'},c.quem.equipe)).motivo,'CAMPO_INVALIDO');
});
test('COL gerenciador real: leitor de Diplomas vê pendência e pedido, mas não ganha edição de Pessoas',async t=>{
 const c=await contextoCol(t);c.env.PORTAL_REAL='1';c.env.COL_LIBERADO='1';await c.db.prepare("INSERT INTO ace_portal_acessos(id,pessoa_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES(?1,?2,'{\"diplomas\":1}',?3,?4)").bind(id(),P.LEITOR,AGORA,P.EQUIPE).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'pes','PORTAL_GERENCIADO',?3,?3,?4)").bind(id(),P.LEITOR,AGORA,P.EQUIPE).run();
 const d=envioCol();ok(await c.op('COL.PEDIDO.ENVIAR',d,c.quem.sem));const resumo=ok(await c.op('DIP.RESUMO.CONSULTAR',{},c.quem.leitor));assert.equal(resumo.identificacoes,1);assert.equal(ok(await c.op('COL.PEDIDO.ABRIR',{id:d.id},c.quem.leitor)).pode_identificar,0);
 assert.equal((await c.op('SOL.IDENTIFICACAO.FILA_CONSULTAR',{id:d.id},c.quem.leitor)).motivo,'ACESSO_NAO_LIBERADO');assert.equal((await um(c.db,'SELECT count(*) n FROM dip_processos')).n,0);
});
test('COL gerenciador: filtros inválidos são recusados e não modificam pedidos',async t=>{
 const c=await contextoCol(t);for(const d of [{sem_processo:'sim'},{busca:'x'.repeat(101)},{busca:7},{estado:'FORA'},{periodo:'2026/2'}])assert.equal((await c.op('COL.PEDIDOS.LISTAR',d,c.quem.equipe)).motivo,'CAMPO_INVALIDO');assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});
test('COL gerenciador: cada linha e cada página correspondem ao pedido próprio, sem repetir o primeiro',async t=>{
 const c=await contextoCol(t),d=envioCol();ok(await c.op('COL.PEDIDO.ENVIAR',d,c.quem.sem));
 // Mais de uma página de pedidos fictícios antigos, carregados só no D1 local.
 const tabelas=['sol_solicitacoes','col_pedidos','col_versoes'];
 const campos=Object.fromEntries(await Promise.all(tabelas.map(async tabela=>[tabela,(await sql(c.db,'PRAGMA table_info('+tabela+')')).map(x=>x.name)])));
 const ids=[d.id];
 for(let i=0;i<51;i++){
  const novo=id();ids.push(novo);const overrides={sol_solicitacoes:{id:novo,protocolo:'PCG-20271-'+String(i+100).padStart(5,'0'),chave_envio:'ficticio-paginacao-'+novo,nome_informado:'Pessoa da página '+i},col_pedidos:{solicitacao_id:novo,pasta_id:null},col_versoes:{solicitacao_id:novo,chave_envio:'ficticio-versao-'+novo,nome_informado:'Pessoa da página '+i}};
  for(const tabela of tabelas){const valores=[],colunas=campos[tabela],selecoes=colunas.map(k=>Object.hasOwn(overrides[tabela],k)?(valores.push(overrides[tabela][k]),'?'+valores.length):k);valores.push(d.id);await c.db.prepare('INSERT INTO '+tabela+'('+colunas.join(',')+') SELECT '+selecoes.join(',')+' FROM '+tabela+' WHERE '+(tabela==='sol_solicitacoes'?'id':'solicitacao_id')+'=?'+valores.length).bind(...valores).run();}
 }
 const a=ok(await c.op('COL.PEDIDOS.LISTAR',{pagina:0,periodo:'20271'},c.quem.equipe)),b=ok(await c.op('COL.PEDIDOS.LISTAR',{pagina:1,periodo:'20271'},c.quem.equipe));assert.equal(a.total,52);assert.equal(b.total,52);assert.equal(a.pedidos.length,50);assert.equal(b.pedidos.length,2);assert.deepEqual(new Set([...a.pedidos,...b.pedidos].map(x=>x.id)),new Set(ids));
 for(const p of [...a.pedidos,...b.pedidos]){const gravado=await um(c.db,'SELECT protocolo,nome_informado FROM sol_solicitacoes WHERE id=?1',p.id);assert.equal(p.protocolo,gravado.protocolo);assert.equal(p.dados.nome_informado,gravado.nome_informado);}
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});
