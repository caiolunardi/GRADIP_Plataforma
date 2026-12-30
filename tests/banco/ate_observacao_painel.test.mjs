// Chamados, etapa 1A: a leitura da observação (correção CHAMADOS-COR-1A01,
// achado 04). Os totais somam tudo o que há no período, a lista chega a todas
// as linhas e a janela é a mesma nos dois. A massa entra direto na tabela, com
// combinações que a medição de verdade produz.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1A,PESSOA,CONTA,em,AGORA} from './apoio/ate.mjs';
import {relogio} from './apoio/cenario.mjs';
import {PERMITIDOS,RECUSA,DECISOES,semear as semearEm} from './apoio/observacao.mjs';
import {renderCargos,telaCargos} from '../../src/modules/cargos.js';
const ok=(r,m)=>{assert.equal(r.resposta,'SUCESSO',(m??'')+' '+JSON.stringify(r));return r.resultado;};
const HOJE='2027-03-01',PAGINA=100;
const semear=(c,linhas)=>semearEm(c.db,linhas,{dia:HOJE,instante:AGORA});
const ver=async(c,dias=7,extra={},quem='MESTRE')=>c.op('ATE.OBSERVACAO.CONSULTAR',quem,{dias,...extra});
const chave=l=>[l.decisao,l.operacao,l.servico,l.motivo,l.papel,l.resposta].join('|');
// Segue a continuação até o fim, como a tela faz a cada "Mostrar mais".
async function todas(c,dias=7,entre=async()=>{}){const paginas=[];let depois;do{const r=ok(await ver(c,dias,depois?{depois}:{}));paginas.push(r);depois=r.proxima;if(depois)await entre(paginas.length);}while(depois&&paginas.length<50);return {paginas,linhas:paginas.flatMap(p=>p.linhas)};}
// O que a pessoa vê: os cinco números e as linhas da aba Observação.
const DADOS={agora:AGORA,setores:[],servicos:[{codigo:'TRT',nome:'Trancamento total'}],chefias:[],pessoas:[],orgaos:[],pareceristas:[],autorizacoes:[],historico:[]};
function tela(r,dias=7){const h=renderCargos({dados:DADOS,aba:'observacao',janela:null,setores:{},idsSetor:{},dias,observacao:r,erroObservacao:'',erro:'',ok:'',erroCarga:''});
 return {html:h,totais:Object.fromEntries([...h.matchAll(/<li data-decisao="(\w+)"><strong>(\d[\d.]*)<\/strong>/g)].map(m=>[m[1],Number(m[2].replaceAll('.',''))])),recusas:[...h.matchAll(/data-decisao-linha="RECUSARIA"/g)].length};}

test('COR-04: com 500 grupos permitidos e uma recusa rara, a tela conta 1.000, 1 e 1.001 e mostra a recusa de saída',async t=>{
 const c=await cenario1A(t);assert.ok(PERMITIDOS.length>=500);
 await semear(c,[...PERMITIDOS.slice(0,500).map(l=>({...l,quantidade:2})),RECUSA]);
 const r=ok(await ver(c)),v=tela(r);
 assert.deepEqual(v.totais,{RECUSARIA:1,SEM_DADOS:0,FILTRARIA:0,JA_NEGADO:0,PERMITIRIA:1000});assert.equal(Object.values(v.totais).reduce((a,b)=>a+b),1001);
 assert.equal(v.recusas,1,'a recusa aparece sem pedir mais linhas');assert.match(v.html,/Lista parcial/);
 assert.deepEqual([r.totais,r.ocorrencias,r.grupos],[{RECUSARIA:1,SEM_DADOS:0,FILTRARIA:0,JA_NEGADO:0,PERMITIRIA:1000},1001,{RECUSARIA:1,SEM_DADOS:0,FILTRARIA:0,JA_NEGADO:0,PERMITIRIA:500}]);
 const {linhas,paginas}=await todas(c);assert.deepEqual(new Set(linhas.map(chave)),new Set([RECUSA,...PERMITIDOS.slice(0,500)].map(chave)));assert.equal(linhas.length,501);
 for(const p of paginas)assert.deepEqual([p.totais,p.grupos,p.desde,p.ate],[r.totais,r.grupos,r.desde,r.ate],'os totais não mudam ao navegar');
});
test('COR-04: no corte exato e com todos os grupos empatados, nenhuma linha some nem se repete',async t=>{
 const c=await cenario1A(t);
 for(const n of [1,PAGINA-1,PAGINA,PAGINA+1,2*PAGINA,2*PAGINA+1]){
  await c.db.prepare('DELETE FROM ate_observacoes').run();await semear(c,PERMITIDOS.slice(0,n));
  const {paginas,linhas}=await todas(c);
  assert.equal(paginas.length,Math.ceil(n/PAGINA),n+' linhas');assert.deepEqual(linhas.map(chave).sort(),PERMITIDOS.slice(0,n).map(chave).sort(),n+' linhas');assert.equal(paginas.at(-1).proxima,null);
  const outra=await todas(c);assert.deepEqual(outra.linhas.map(chave),linhas.map(chave),'a ordem é sempre a mesma');
 }
 // O que muda para a pessoa vem antes do que continuaria igual.
 await semear(c,[{...RECUSA,quantidade:1},{...RECUSA,decisao:'SEM_DADOS',motivo:'PEDIDO_NAO_LOCALIZADO'},{...RECUSA,decisao:'FILTRARIA',motivo:'SO_A_PROPRIA_FILA'},{...RECUSA,decisao:'JA_NEGADO',motivo:'ACESSO_NAO_LIBERADO',resposta:'NEGADO'}]);
 assert.deepEqual(ok(await ver(c)).linhas.slice(0,5).map(l=>l.decisao),DECISOES);
});
test('COR-04: o portal em uso soma e cria linhas durante a leitura, e nenhuma das que já existiam se perde ou se repete',async t=>{
 const c=await cenario1A(t);const base=PERMITIDOS.slice(0,250);await semear(c,base);
 const {linhas,paginas}=await todas(c,7,async n=>{// Entre uma página e outra: contagens sobem e uma recusa nova aparece no começo da lista.
  await c.db.prepare('UPDATE ate_observacoes SET quantidade=quantidade+?1 WHERE rowid%3=?2').bind(n*50,n%3).run();if(n===1)await semear(c,[RECUSA]);});
 assert.deepEqual(linhas.map(chave).sort(),base.map(chave).sort());
 assert.ok(paginas[1].ocorrencias>paginas[0].ocorrencias,'a tela percebe que os números mudaram');assert.equal(paginas[1].totais.RECUSARIA,1);
});
test('COR-04: Hoje, 7 e 30 dias usam a mesma janela nos totais e na lista, no dia de Brasília; o que está fora não entra',async t=>{
 const c=await cenario1A(t);
 // O mesmo grupo em vários dias, com quantidades que identificam cada um.
 const dias={'2027-03-02':1,'2027-03-01':10,'2027-02-23':100,'2027-02-22':1000,'2027-01-31':10000,'2027-01-30':100000};
 await semear(c,Object.entries(dias).flatMap(([dia,quantidade])=>[{...RECUSA,dia,quantidade},{...PERMITIDOS[0],dia,quantidade}]));
 const conferir=async(quando,esperado)=>{await relogio(c.db,quando);for(const [n,soma,desde] of esperado){const r=ok(await ver(c,n));assert.deepEqual([r.linhas.map(l=>l.quantidade),r.totais?.RECUSARIA,r.totais?.PERMITIRIA,r.ocorrencias,r.desde],[[soma,soma],soma,soma,2*soma,desde],`${quando}, ${n} dias`);assert.deepEqual([tela(r,n).totais.RECUSARIA,tela(r,n).totais.PERMITIRIA],[soma,soma]);}};
 await conferir('2027-03-02T02:59:59.999Z',[[1,10,'2027-03-01'],[7,110,'2027-02-23'],[30,11110,'2027-01-31']]);// 23h59 de 01/03 em Brasília.
 await conferir('2027-03-02T03:00:00.000Z',[[1,1,'2027-03-02'],[7,11,'2027-02-24'],[30,1111,'2027-02-01']]);// Meia-noite: já é 02/03.
});
test('COR-04: a continuação pedida depois da meia-noite fica na janela em que a leitura começou',async t=>{
 const c=await cenario1A(t);await semear(c,PERMITIDOS.slice(0,PAGINA+20));await relogio(c.db,'2027-03-02T02:59:59.999Z');
 const {paginas,linhas}=await todas(c,1,async()=>{await relogio(c.db,'2027-03-02T03:00:00.000Z');await semear(c,[{...PERMITIDOS[0],dia:'2027-03-02',quantidade:900}]);});
 assert.equal(linhas.length,PAGINA+20);assert.deepEqual(paginas.map(p=>[p.desde,p.ate,p.ocorrencias]),[[HOJE,HOJE,PAGINA+20],[HOJE,HOJE,PAGINA+20]]);
 assert.deepEqual([ok(await ver(c,1)).desde,ok(await ver(c,1)).ocorrencias],['2027-03-02',900],'uma leitura nova começa no dia novo');
});
test('COR-04: período sem nada devolve zeros, e não a falta deles',async t=>{
 const c=await cenario1A(t);await semear(c,[{...RECUSA,dia:'2027-02-01'}]);const r=ok(await ver(c));
 assert.deepEqual([r.linhas,r.ocorrencias,r.proxima,r.totais],[[],0,null,Object.fromEntries(DECISOES.map(k=>[k,0]))]);assert.match(tela(r).html,/Nada foi observado/);
});
test('COR-04: totais, lista e continuação são só da administração, e a continuação só aceita o que a própria leitura devolve',async t=>{
 const c=await cenario1A(t);const {id}=await c.chefia();ok((await c.substituir(id,'SUBST',null,em(5))).r);await semear(c,PERMITIDOS.slice(0,PAGINA+1));
 const {proxima}=ok(await ver(c));assert.ok(proxima);
 for(const quem of ['TITULAR','SUBST','SERVIDORA','CONTADORA','SETOR'])for(const extra of [{},{depois:proxima}]){const r=await ver(c,7,extra,quem);assert.deepEqual([r.resposta,r.resultado],['NEGADO',undefined],quem+' '+JSON.stringify(r));}
 for(const depois of ['x',[],{},{...proxima,extra:1},{...proxima,ate:'ontem'},{...proxima,decisao:'TALVEZ'},{...proxima,operacao:"X' OR 1=1"},{...proxima,papel:null},{...proxima,ate:undefined}])assert.deepEqual((await ver(c,7,{depois})).motivo,'CAMPO_INVALIDO',JSON.stringify(depois));
 for(const d of [{dias:2},{},{dias:7,limite:500}])assert.equal((await c.op('ATE.OBSERVACAO.CONSULTAR','MESTRE',d)).motivo,'CAMPO_INVALIDO');
 // Nada de pessoa, conta ou pedido na resposta nem na continuação.
 const texto=JSON.stringify(ok(await ver(c)));for(const x of [...Object.values(PESSOA),...Object.values(CONTA),'Fictíci','exemplo.invalid'])assert.ok(!texto.includes(x),x);
});

// ---- Correção CHAMADOS-COR-1A02, achado 02: a tela de verdade lendo o banco de verdade ----
// O controlador e a renderização de Cargos, com a API ligada ao D1 local.
function abrir(c,dias=7){
 const x={s:{...telaCargos.inicial(),carregando:false,dados:DADOS,aba:'observacao',dias},lidas:0,paint(){x.html=renderCargos(x.s);},focar:()=>true,api:{operacao:async(codigo,dados)=>{x.lidas++;return {resultado:ok(await c.op(codigo,'MESTRE',dados))};}}};
 const parado=async()=>{for(let i=0;i<400&&(x.s.buscandoMais||(!x.s.observacao&&!x.s.erroObservacao));i++)await new Promise(r=>setTimeout(r,10));assert.ok(!x.s.buscandoMais&&x.s.observacao,'PREPARAÇÃO: a leitura terminou');};
 x.atualizar=()=>{telaCargos.acoes['atualizar-observacao'](null,x);return parado();};x.mais=()=>{telaCargos.acoes['mais-observacao'](null,x);return parado();};
 x.linhas=()=>[...x.html.matchAll(/data-decisao-linha="(\w+)"/g)].map(m=>m[1]);return x;
}
const PROMETE_TUDO=/Lista completa|Nada a conferir|Fim da lista|Todas as [\d.]+ linhas/;
test('COR-1A02-02, reprodução: 101 grupos e uma recusa que surge antes do ponto da leitura; a tela avisa, e atualizar mostra a recusa e os 102 grupos',async t=>{
 const c=await cenario1A(t),x=abrir(c);await semear(c,PERMITIDOS.slice(0,101));await x.atualizar();assert.equal(x.linhas().length,100,'PREPARAÇÃO: primeira parte');
 await semear(c,[RECUSA]);await x.mais();
 assert.equal(x.linhas().length,101);assert.equal(x.linhas().includes('RECUSARIA'),false,'PREPARAÇÃO: a recusa entrou antes do ponto da leitura');assert.deepEqual([x.s.observacao.proxima,x.s.observacao.grupos.RECUSARIA,x.s.observacao.totais.PERMITIRIA],[null,1,101]);
 assert.doesNotMatch(x.html,PROMETE_TUDO,'a tela não pode dizer que está completa');assert.match(x.html,/há 1 linha de &quot;Passaria a ser recusado&quot; que ainda não aparece na lista\. Atualize para conferir\./);assert.equal(x.lidas,2,'sem recarregar sozinha');
 await x.atualizar();assert.equal(x.linhas()[0],'RECUSARIA');await x.mais();assert.equal(x.linhas().length,102);assert.match(x.html,/Lista completa:<\/strong> 102 linhas\./);assert.doesNotMatch(x.html,/data-ate-desatualizada/);
});
test('COR-1A02-02: o mesmo grupo com mais ocorrências durante a leitura; a tela percebe pela soma, e não pelo número de linhas',async t=>{
 const c=await cenario1A(t),x=abrir(c);await semear(c,PERMITIDOS.slice(0,101));await x.atualizar();const lida=x.s.observacao.linhas[0];
 await c.db.prepare('UPDATE ate_observacoes SET quantidade=quantidade+2 WHERE operacao_codigo=?1 AND motivo=?2 AND papel=?3 AND resposta_atual=?4').bind(lida.operacao,lida.motivo,lida.papel,lida.resposta).run();
 await x.mais();assert.deepEqual([x.linhas().length,x.s.observacao.grupos.PERMITIRIA,x.s.observacao.totais.PERMITIRIA],[101,101,103]);
 assert.doesNotMatch(x.html,PROMETE_TUDO);assert.match(x.html,/há 2 ocorrências a mais em linhas de &quot;Continuaria igual&quot; que já estão na tela/);
 await x.atualizar();await x.mais();assert.match(x.html,/Lista completa:<\/strong> 101 linhas\./);assert.match(x.html,/103 ocorrências/);
});
test('COR-1A02-02: leitura estável com 500 grupos de duas ocorrências e uma recusa: tudo confere, do começo ao fim',async t=>{
 const c=await cenario1A(t),x=abrir(c);await semear(c,[...PERMITIDOS.slice(0,500).map(l=>({...l,quantidade:2})),RECUSA]);await x.atualizar();assert.equal(x.linhas()[0],'RECUSARIA');
 while(x.s.observacao.proxima){assert.match(x.html,/Lista parcial/);assert.doesNotMatch(x.html,/data-ate-desatualizada/);await x.mais();}
 assert.equal(x.linhas().length,501);assert.match(x.html,/1\.001 ocorrências[\s\S]*Lista completa:<\/strong> 501 linhas\./);assert.deepEqual([x.s.observacao.totais.PERMITIRIA,x.s.observacao.totais.RECUSARIA],[1000,1]);assert.equal(x.lidas,6);
});
test('COR-1A02-02: na virada do dia, a leitura começada continua no dia dela e confere; atualizar passa para o dia novo',async t=>{
 const c=await cenario1A(t),x=abrir(c,1);await semear(c,PERMITIDOS.slice(0,101));await relogio(c.db,'2027-03-02T02:59:59.999Z');await x.atualizar();
 await relogio(c.db,'2027-03-02T03:00:00.000Z');await semear(c,[{...RECUSA,dia:'2027-03-02'}]);await x.mais();assert.match(x.html,/Lista completa:<\/strong> 101 linhas\./,'a recusa é do dia seguinte');assert.match(x.html,/em 01\/03\/2027/);
 await x.atualizar();assert.deepEqual(x.linhas(),['RECUSARIA']);assert.match(x.html,/em 02\/03\/2027/);
});
