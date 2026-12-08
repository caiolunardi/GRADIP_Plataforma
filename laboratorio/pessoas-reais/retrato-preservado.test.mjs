// Conferência de preservação das migrations aditivas (0065 a 0069), sem rede.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {retratoPreservado,migrationsEsperadas,MIGRATIONS_ADITIVAS} from './atualizar-formularios.mjs';
import {RAIZ} from '../trt-demo/construir.mjs';

// Banco fictício: cada tabela preservada devolve as linhas de 'dados'; o
// filtro de ins_servicos imita o NOT IN da leitura real.
function banco(dados){
 return q=>{
  const t=q.match(/ FROM (\w+)/)[1];
  let linhas=dados[t]??[];
  // ace_identidades: só as colunas pedidas e as contas anteriores ao corte.
  if(t==='ace_identidades'){const cols=q.match(/^SELECT (.+?) FROM/)[1].split(',');const corte=q.match(/< '([^']+)'/)[1];
   return linhas.filter(l=>l.primeiro_acesso_em<corte).map(l=>Object.fromEntries(cols.map(c=>[c,l[c]??null])));}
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

test('Login durante a atualização (último acesso, versão, conta nova) não acusa divergência; vínculo mudado acusa',()=>{
 const conta={id:'i1',provedor:'GOOGLE',sujeito:'s1',email_login:'pessoa.ficticia@usp.br',pessoa_id:'p1',unidade_id:null,vinculacao:'MANUAL',primeiro_acesso_em:'2026-12-01T10:00:00.000Z',ultimo_acesso_em:'2026-12-08T09:00:00.000Z',bloqueada_em:null,bloqueio_motivo:null,versao:3};
 const comConta=()=>({...base(),ace_identidades:[{...conta}]});
 const corte='2026-12-08T10:00:00.000Z';
 const antes=retratoPreservado(banco(comConta()),null,corte);
 const login=comConta();Object.assign(login.ace_identidades[0],{ultimo_acesso_em:'2026-12-08T10:05:00.000Z',versao:4,email_login:'PESSOA.FICTICIA@usp.br'});
 login.ace_identidades.push({...conta,id:'i2',sujeito:'s2',pessoa_id:'p2',vinculacao:'AUTOMATICA',primeiro_acesso_em:'2026-12-08T10:06:00.000Z'});
 assert.equal(retratoPreservado(banco(login),antes.colunas,antes.corte).hash,antes.hash);
 const vinculo=comConta();vinculo.ace_identidades[0].pessoa_id='p9';
 assert.notEqual(retratoPreservado(banco(vinculo),antes.colunas,antes.corte).hash,antes.hash);
 const bloqueio=comConta();bloqueio.ace_identidades[0].bloqueada_em='2026-12-08T10:07:00.000Z';
 assert.notEqual(retratoPreservado(banco(bloqueio),antes.colunas,antes.corte).hash,antes.hash);
});
