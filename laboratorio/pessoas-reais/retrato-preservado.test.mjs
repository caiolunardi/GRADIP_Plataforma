// Conferência de preservação das migrations aditivas (0065 a 0069), sem rede.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {retratoPreservado,migrationsEsperadas,MIGRATIONS_ADITIVAS} from './atualizar-formularios.mjs';
import {RAIZ} from '../trt-demo/construir.mjs';

// Banco fictício: cada tabela preservada devolve as linhas de 'dados'; o
// filtro de ins_servicos imita o NOT IN da leitura real.
function banco(dados){
 return q=>{
  const t=q.match(/^SELECT \* FROM (\w+)/)[1];
  const linhas=dados[t]??[];
  if(t!=='ins_servicos')return linhas.map(l=>({...l}));
  const novos=q.match(/NOT IN \(([^)]*)\)/)[1].split(',').map(s=>s.trim().replace(/'/g,''));
  return linhas.filter(l=>!novos.includes(l.codigo)).map(l=>({...l}));
 };
}
const base=()=>({
 pes_contatos:[{id:'c1',pessoa_id:'p1',email:'pessoa.ficticia@usp.br'}],
 ins_servicos:[{codigo:'TRT',nome:'Trancamento total',ativo:1}],
});

test('Recorte de migrations do repositório confere com a lista das aditivas',()=>{
 const nomes=migrationsEsperadas(RAIZ).map(m=>m.nome);
 assert.deepEqual(nomes.slice(18),MIGRATIONS_ADITIVAS);
});

test('Coluna nova em tabela preservada (0066) e serviços novos (BUSP, MIX) não acusam divergência',()=>{
 const antes=retratoPreservado(banco(base()));
 const depois=base();
 depois.pes_contatos=depois.pes_contatos.map(l=>({...l,telefone:null,telefone_secundario:null}));
 depois.ins_servicos.push({codigo:'BUSP',nome:'2ª via do BUSP',ativo:1},{codigo:'MIX_INC',nome:'Inclusão',ativo:1},{codigo:'MIX_EXC',nome:'Exclusão',ativo:1});
 assert.equal(retratoPreservado(banco(depois),antes.colunas).hash,antes.hash);
});

test('Valor alterado, linha a mais ou serviço antigo mudado continuam acusando divergência',()=>{
 const antes=retratoPreservado(banco(base()));
 const alterado=base();alterado.pes_contatos[0].email='outra.ficticia@usp.br';
 const linhaNova=base();linhaNova.pes_contatos.push({id:'c2',pessoa_id:'p1',email:'nova.ficticia@usp.br'});
 const servico=base();servico.ins_servicos[0].ativo=0;
 for(const d of [alterado,linhaNova,servico])assert.notEqual(retratoPreservado(banco(d),antes.colunas).hash,antes.hash);
});
