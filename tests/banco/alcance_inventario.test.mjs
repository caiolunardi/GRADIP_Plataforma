// G-01 e AT-12 (chamados, etapa 1A): toda operação do catálogo declara o
// alcance, e a declaração corresponde ao que a operação faz. As contagens de
// referência ficam no documento gerado; aqui nada está preso a um número.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {montarCatalogo} from '../../worker/banco/catalogo.mjs';
import {ALCANCE,OBSERVADOS,SO_NO_BANCO} from '../../worker/banco/alcance-declaracoes.mjs';
import {novoBanco,RAIZ} from './apoio/d1_local.mjs';
import {conferirInventario,relatorioDoInventario} from '../../scripts/inventario-alcance.mjs';

const TIPOS=['PEDIDO','CONJUNTO','CONFIGURACAO','MESTRE','CARGO','FILAS','TITULAR','SISTEMA','DISPENSA'];
// As tabelas dos pedidos e processos: uma operação da equipe com entidade
// aqui toca pedido, e dispensar exige revisão.
const TABELAS_DE_PEDIDO=/^(sol_solicitacoes|(trt|trp|exc|hab|col|busp|mix)_pedidos|col_versoes|dip_processos)$/;
let banco;test.before(async()=>{banco=await novoBanco();});test.after(async()=>{await banco?.fechar();});
const registros=async()=>(await banco.db.prepare('SELECT codigo,modulo_codigo,natureza,exige,ativa FROM ace_operacoes ORDER BY codigo').all()).results;

test('G-01: nenhuma operação do catálogo fica sem declaração, e nenhuma declaração sobra',()=>{
 const c=montarCatalogo();
 assert.deepEqual([...c.keys()].filter(k=>!ALCANCE.has(k)),[],'operação nova sem alcance declarado em worker/banco/alcance-declaracoes.mjs');
 assert.deepEqual([...ALCANCE.keys()].filter(k=>!c.has(k)),[],'declaração de operação que não existe mais');
 for(const [k,d] of ALCANCE){assert.ok(TIPOS.includes(d.tipo),k);if(['TITULAR','SISTEMA','DISPENSA','CARGO','FILAS','MESTRE'].includes(d.tipo))assert.ok(d.porque?.length>=20,k+': dispensa ou exceção sem justificativa');}
});

test('G-01: o tipo declarado combina com quem chama, com a tabela e com o campo que traz o pedido',()=>{
 const c=montarCatalogo();const servicos=new Set(['TRT','TRP','EXC','HAB','MIX_INC','MIX_EXC','COL','DIP','BUSP','BUSP.FINANCEIRO','SOL.IDENTIFICACAO']);
 for(const [k,d] of ALCANCE){const op=c.get(k);
  if(d.tipo==='SISTEMA')assert.equal(op.exige,'SISTEMA',k);else assert.notEqual(op.exige,'SISTEMA',k);
  if(d.tipo==='TITULAR')assert.equal(op.exige,'CONTA_INSTITUCIONAL',k);
  if(OBSERVADOS.has(d.tipo)||['CARGO','FILAS'].includes(d.tipo))assert.equal(op.exige,'PERFIL',k);
  if(op.exige==='PERFIL'&&TABELAS_DE_PEDIDO.test(op.entidade??''))assert.ok(['PEDIDO','CONJUNTO'].includes(d.tipo),k+': a tabela é de pedido e a declaração diz '+d.tipo);
  if(['PEDIDO','CONJUNTO','CONFIGURACAO'].includes(d.tipo)){assert.ok(d.servicos.length,k);for(const s of d.servicos)assert.ok(servicos.has(s),k+' '+s);}
  if(d.tipo==='PEDIDO')assert.equal(op.entidadeId({[d.localizar.campo]:'x'}),'x',k+': o pedido não vem em '+d.localizar.campo);
  if(d.tipo==='CONJUNTO')assert.equal(op.natureza,'LEITURA',k);
  // A rotina não tem quem peça: a chave dela é a virada gravada no banco.
  if(k.startsWith('ATE.')&&d.tipo!=='SISTEMA')assert.ok(op.autoridade&&op.ligada,k+': operação de chamados sem autoridade ou sem a chave');
  // Na 1B, quem não é exclusiva do mestre diz quais pedidos alcança.
  if(d.tipo==='FILAS')assert.ok(op.autoridade==='MESTRE'||op.alcance,k+': operação das filas sem alcance');
 }
 // Os casos que a arquitetura cita pelo nome (13.3 e AUD-10).
 assert.deepEqual(ALCANCE.get('DIP.PEDIDO.VINCULAR').servicos,['DIP','COL']);assert.equal(ALCANCE.get('DIP.PROCESSO.ADICIONAR').cria,'DIP');
 assert.deepEqual(ALCANCE.get('MIX.PEDIDOS.LISTAR').servicos,['MIX_INC','MIX_EXC']);assert.deepEqual(ALCANCE.get('SOL.IDENTIFICACAO.DECIDIR').servicos,['SOL.IDENTIFICACAO']);
 assert.equal(ALCANCE.get('INT.TAREFA.REPROCESSAR').tipo,'MESTRE');for(const k of ['TRT','TRP','EXC','HAB','DIP'])assert.equal(ALCANCE.get(k+'.RELATORIO.GERAR').relatorio,true);
});

test('AT-12: o banco e o código divergem só no que está explicado, um a um',async()=>{
 const r=conferirInventario({catalogo:montarCatalogo(),registros:await registros()});assert.deepEqual(r.problemas,[]);
 assert.deepEqual(r.soNoBanco.map(x=>x.codigo),Object.keys(SO_NO_BANCO).sort());
});

test('AT-12, controle negativo: operação nova sem declaração, declaração órfã e registro sem explicação são apontados',async()=>{
 const linhas=await registros();
 // Cópia descartável do catálogo: uma operação de verdade a mais, com um nome que parece coberto.
 const c=montarCatalogo([{MODULO:'trt',operacoes:[{codigo:'TRT.PEDIDO.EXPORTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'sol_solicitacoes'}]}]);
 assert.deepEqual(conferirInventario({catalogo:c,registros:linhas}).problemas,['TRT.PEDIDO.EXPORTAR: sem alcance declarado','TRT.PEDIDO.EXPORTAR: não existe em ace_operacoes']);
 const menor=montarCatalogo();menor.delete('TRT.PEDIDO.ABRIR');assert.deepEqual(conferirInventario({catalogo:menor,registros:linhas}).problemas,['TRT.PEDIDO.ABRIR: declarada sem operação no catálogo','TRT.PEDIDO.ABRIR: só existe no banco e não está explicada']);
 assert.deepEqual(conferirInventario({catalogo:montarCatalogo(),registros:[...linhas,{codigo:'TRT.LISTA.NOVA',modulo_codigo:'trt',natureza:'LEITURA',exige:'PERFIL',ativa:1}]}).problemas,['TRT.LISTA.NOVA: só existe no banco e não está explicada']);
});

test('O inventário publicado é o que o gerador produz agora',async()=>{
 const texto=relatorioDoInventario({catalogo:montarCatalogo(),registros:await registros()});
 assert.equal(readFileSync(join(RAIZ,'docs','chamados','etapa-1a','INVENTARIO_ALCANCE.md'),'utf8').replaceAll('\r\n','\n'),texto,'rode: node scripts/inventario-alcance.mjs --gravar');
});
