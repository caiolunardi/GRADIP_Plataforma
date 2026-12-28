// Chamados, etapa 1A: regras de apresentação das telas Cargos e Serviços e
// destinos, sem navegador: datas, menu, avisos, recusas e repetição do envio.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MENSAGENS,criarGravador,diaDe,ultimoDia,inicioDoDia,fimDoDia,inicioEscolhido,periodo,fraseDoHistorico} from '../../src/ui/ate.js';
import {criarChamados1a,telasDoCargo} from '../../src/modules/chamados-1a.js';
import {setoresDaConta,avisosDeCargo,hojeIria,renderServicosDestinos,telaServicosDestinos} from '../../src/modules/servicos-destinos.js';
import {renderCargos,telaCargos} from '../../src/modules/cargos.js';
import {modulos,byId,perfisDemo,rotaModulo,telasChamados1a} from '../../src/modules/catalog.js';
import {resolveRoute} from '../../src/modules/routes.js';
import {renderNavigation,renderPage} from '../../src/pages/render.js';
import {MENUS_PORTAL} from '../../shared/portal-acessos.mjs';
import {operacoes} from '../../worker/banco/modulos/ate.mjs';

test('datas: a tela fala em dias de Brasília, a API em instantes, e o último dia entra inteiro',()=>{
 assert.equal(inicioDoDia('2027-03-10'),'2027-03-10T03:00:00.000Z');assert.equal(fimDoDia('2027-03-10'),'2027-03-11T03:00:00.000Z');
 assert.equal(ultimoDia(fimDoDia('2027-12-31')),'2027-12-31');assert.equal(diaDe('2027-03-11T02:59:59.999Z'),'2027-03-10');assert.equal(diaDe('2027-03-11T03:00:00.000Z'),'2027-03-11');
 assert.equal(inicioEscolhido('2027-03-10','2027-03-10'),null,'hoje é agora');assert.equal(inicioEscolhido('2027-03-11','2027-03-10'),'2027-03-11T03:00:00.000Z');
 assert.equal(periodo(inicioDoDia('2027-03-10'),fimDoDia('2027-03-12')),'de 10/03/2027 a 12/03/2027');assert.equal(periodo(inicioDoDia('2027-03-10'),null),'desde 10/03/2027, sem data para terminar');
});
test('toda recusa das operações novas tem uma frase própria',()=>{
 const motivos=new Set(),UU='00000000-0000-4000-8000-000000000001',I='2027-03-10T12:00:00.000Z',F='2027-04-10T12:00:00.000Z';
 const casos={'ATE.CHEFIA.GRAVAR':['CONCEDER','ALTERAR','ENCERRAR'],'ATE.CHEFIA.SUBSTITUIR':['INDICAR','ALTERAR','ENCERRAR'],'ATE.AUTORIZACAO.GRAVAR':['CONCEDER','ALTERAR','ENCERRAR'],'ATE.PARECERISTA.GRAVAR':['CADASTRAR','ALTERAR','ENCERRAR'],'ATE.AFASTAMENTO.GRAVAR':['REGISTRAR','ALTERAR','ENCERRAR'],'ATE.SERVICO.SETOR':[null],'ATE.DESTINO.GRAVAR':[null],'ATE.PRAZO.GRAVAR':[null],'ATE.PARAMETRO.GRAVAR':[null],'ATE.CONFIG.CONSULTAR':[null]};
 for(const o of operacoes)for(const acao of casos[o.codigo]??[]){const m=o.montar({dados:{acao,id:UU,unidade_id:UU,pessoa_id:UU,titular_id:UU,titular_chefia_id:UU,inicio:I,fim:F,itens:[],substituicao:{id:UU,pessoa_id:UU},servico:'TRT',versao:0,condicao:'TITULAR'}});for(const [,motivo] of m.precondicao??[])motivos.add(motivo);}
 assert.ok(motivos.size>=30,String(motivos.size));assert.deepEqual([...motivos].filter(m=>!MENSAGENS[m]),[]);
});
test('resposta incerta repete o mesmo execucao_id; dados diferentes ou recusa pedem um novo',async()=>{
 const usados=[];let falha='TRANSPORTE',n=0;
 const g=criarGravador({operacao:async(_o,_d,e)=>{usados.push(e);if(falha)throw Object.assign(new Error('x'),{codigo:falha});return {};}},()=>'exec-'+(++n));
 const tentar=d=>g('OP',d).catch(()=>{});
 await tentar({a:1});await tentar({a:1});assert.deepEqual(usados,['exec-1','exec-1']);
 await tentar({a:2});falha='VERSAO_SUPERADA';await tentar({a:2});await tentar({a:2});assert.deepEqual(usados.slice(2),['exec-2','exec-2','exec-3']);
 falha=null;await tentar({a:2});await tentar({a:2});assert.deepEqual(usados.slice(5),['exec-4','exec-5'],'depois do sucesso, um envio novo é outra execução');
});

const acesso={confirmada:true,pessoa_id:'p1',portal_acl:1,menus:{}};
const montar=(contexto,meus)=>{const chamadas=[],estados=[];const c=criarChamados1a({config:{api:'http://localhost:1'},aoMudar:e=>estados.push(e),cliente:{operacao:async codigo=>{chamadas.push(codigo);if(meus instanceof Error)throw meus;return {resultado:meus};}},fetchImpl:async url=>{chamadas.push(new URL(url).pathname);if(contexto instanceof Error)throw contexto;return {ok:true,json:async()=>contexto};}});return {c,chamadas,estados};};
test('chave desligada: nenhuma operação nova é chamada e o menu não muda',async()=>{
 for(const contexto of [{},{chamados_1a:null},{chamados_1a:'1'},{chamados_1a:'observacao'}]){const x=montar(contexto,{mestre:1,cargos:[]});await x.c.verificar(acesso);await x.c.verificar(acesso);assert.deepEqual(x.chamadas,['/__demo/contexto']);assert.deepEqual(x.estados.at(-1),{estado:'DESLIGADA',meus:null,telas:[]});}
 const sem=montar({chamados_1a:'OBSERVACAO'},{mestre:0,cargos:[]});await sem.c.verificar(null);await sem.c.verificar({confirmada:false});assert.deepEqual(sem.chamadas,[],'sem conta confirmada nada é consultado');
});
test('chave ligada: o menu segue o cargo, e a conta de setor não tem cargo',async()=>{
 const m=montar({chamados_1a:'OBSERVACAO'},{mestre:1,cargos:[],setores:[]});await m.c.verificar(acesso);await m.c.verificar(acesso);assert.deepEqual(m.chamadas,['/__demo/contexto','ATE.CARGOS.MEUS']);assert.deepEqual(m.estados.at(-1).telas,['cargos','servicos-destinos']);
 const s=montar({chamados_1a:'OBSERVACAO'},{mestre:0,cargos:[]});await s.c.verificar({confirmada:true,unidade_id:'u',pessoa_id:null});assert.deepEqual(s.chamadas,['/__demo/contexto']);assert.deepEqual(s.estados.at(-1).telas,[]);
 const e=montar(new Error('rede'));await e.c.verificar(acesso);assert.deepEqual(e.estados.at(-1),{estado:'ERRO',meus:null,telas:[]});
 assert.deepEqual(telasDoCargo({mestre:0,cargos:[{}]}),['servicos-destinos']);assert.deepEqual(telasDoCargo({mestre:0,cargos:[]}),[]);
});
test('catálogo e matriz de menus continuam os mesmos; as telas novas têm rota própria',()=>{
 assert.equal(modulos.length,33);assert.deepEqual(telasChamados1a.map(x=>x.id),['cargos','servicos-destinos']);
 for(const {id} of telasChamados1a){assert.equal(modulos.some(m=>m.id===id),false);assert.ok(byId[id]);assert.equal(perfisDemo.servidor.menus.some(g=>g.ids.includes(id)),false);assert.equal(MENUS_PORTAL.some(m=>m.id===id),false,'não vira permissão de menu');assert.equal(rotaModulo(id),'#/servidor/'+id);assert.equal(resolveRoute('#/servidor/'+id).view,id);assert.equal(resolveRoute('#/aluno/'+id).invalid,true);}
 const base={audience:'servidor',view:'central-notificacoes'},nav=renderNavigation(base);
 assert.equal(renderNavigation({...base,chamados1a:{estado:'DESLIGADA',telas:[]}}),nav);const com=renderNavigation({...base,chamados1a:{estado:'LIGADA',telas:['servicos-destinos']}});
 assert.match(com,/#\/servidor\/servicos-destinos/);assert.doesNotMatch(com,/#\/servidor\/cargos/);
});

const CONFIG={agora:'2027-03-10T15:00:00.000Z',papel:'TITULAR',setor:{id:'u1',sigla:'GRAD',nome:'Setor <b>fictício</b>'},chefias:[{id:'c1',versao:1,papel:'TITULAR',pessoa_id:'p1',pessoa:'Ana',inicio:'2027-03-01T03:00:00.000Z',fim:null,situacao:'EM_EXERCICIO',no_setor:1,incompativel:0}],
 servicos:[{codigo:'TRT',nome:'Trancamento total',segue_calendario:0,destino:{modo:'PESSOA',pessoa_id:'p2',pessoa:'Bruno',versao:1,inicio:'2027-03-02T12:00:00.000Z'},prazo:{modo:'SETOR',dias:null,versao:0,inicio:null},previsto:{responsavel:null,motivo:'AFASTADA_SEM_COBERTURA',nome:null}},{codigo:'DIP',nome:'Diplomas',segue_calendario:1,destino:{modo:'CHEFIA_DISTRIBUI',pessoa_id:null,versao:0,inicio:null},prazo:{modo:'CALENDARIO',dias:null,versao:0,inicio:null},previsto:{responsavel:null,motivo:'CHEFIA_DISTRIBUI',nome:null}}],
 parametros:[{codigo:'PRAZO_SETOR',nome:'Prazo',padrao:10,minimo:1,maximo:365,valor:10,versao:0,inicio:null}],afastamentos:[],pessoas:[{id:'p1',nome:'Ana',edita:['TRT','DIP'],bloqueio:0,afastada_ate:null},{id:'p2',nome:'Bruno',edita:['TRT'],bloqueio:0,afastada_ate:'2027-03-13T03:00:00.000Z'},{id:'p3',nome:'Carla <script>',edita:[],bloqueio:0,afastada_ate:null}],historico:[]};
const cargo=(x={})=>({id:'c1',unidade_id:'u1',sigla:'GRAD',setor:'Setor fictício',papel:'TITULAR',inicio:'2027-03-01T03:00:00.000Z',fim:null,situacao:'EM_EXERCICIO',exerce:1,...x});
const estado=(x={})=>({...telaServicosDestinos.inicial(),carregando:false,meus:{mestre:0,cargos:[cargo()],setores:[]},unidade:'u1',dados:structuredClone(CONFIG),...x});
test('Serviços e destinos: textos do mandato, pessoa sem acesso não é escolhível e o efeito vem antes de salvar',()=>{
 const html=renderServicosDestinos(estado());
 for(const texto of ['A chefia distribui','Pessoa sem acesso','Sem responsável','Vale para os pedidos novos','A distribuição automática só começa na próxima etapa'])assert.ok(html.includes(texto),texto);
 assert.match(html,/Bruno está em afastamento e ninguém cobre/);assert.match(html,/<option value="p3"[^>]*disabled>Carla &lt;script&gt; · Pessoa sem acesso/);assert.doesNotMatch(html,/<script>|<b>fict/);
 assert.match(html,/data-ate="salvar-destinos" disabled/);const com=renderServicosDestinos(estado({destinos:{TRT:'CHEFIA_DISTRIBUI'}}));assert.match(com,/de &quot;Bruno&quot; para &quot;A chefia distribui&quot;/);assert.doesNotMatch(com,/data-ate="salvar-destinos" disabled/);
 const prazos=renderServicosDestinos(estado({aba:'prazos'}));assert.match(prazos,/value="10"/);assert.match(prazos,/Segue o calendário do serviço/);assert.equal((prazos.match(/Segue o calendário/g)??[]).length,1,'só onde o serviço tem calendário');
 assert.deepEqual(hojeIria({previsto:{motivo:'COBERTURA',responsavel:'p1',nome:'Ana'},destino:{pessoa_id:'p2',pessoa:'Bruno'}},CONFIG),['ok','Ana','Cobre Bruno até 12/03/2027.']);
});
test('quem substitui não vê como indicar outra pessoa; cargo programado, sem efeito ou terminado vira aviso',()=>{
 assert.match(renderServicosDestinos(estado({aba:'substituicao'})),/data-ate="nova-substituicao"/);const s=estado({aba:'substituicao'});s.dados.papel='SUBSTITUTA';const html=renderServicosDestinos(s);assert.doesNotMatch(html,/data-ate="(nova|editar|encerrar)-substituicao"/);assert.match(html,/Só a chefia ou a administração do portal indica/);
 // Chefia seguinte já programada: quem está na chefia hoje só mexe na própria substituição; a administração, nas duas.
 const linhaDe=(html,id)=>html.split(`data-substituicao="${id}"`)[1].split('</tr>')[0],duas=papel=>{const x=estado({aba:'substituicao'});x.dados.papel=papel;const c=y=>({versao:1,no_setor:1,incompativel:0,situacao:'PROGRAMADA',inicio:inicioDoDia('2027-04-05'),fim:fimDoDia('2027-04-09'),...y});
  x.dados.chefias=[...x.dados.chefias,c({id:'c2',papel:'TITULAR',pessoa_id:'p2',pessoa:'Bruno'}),c({id:'s1',papel:'SUBSTITUTA',pessoa_id:'p3',pessoa:'Dora',titular_chefia_id:'c1'}),c({id:'s2',papel:'SUBSTITUTA',pessoa_id:'p3',pessoa:'Dora',titular_chefia_id:'c2'})];return renderServicosDestinos(x);};
 assert.match(linhaDe(duas('TITULAR'),'s1'),/encerrar-substituicao/);assert.doesNotMatch(linhaDe(duas('TITULAR'),'s2'),/(editar|encerrar)-substituicao/);assert.match(linhaDe(duas('MESTRE'),'s2'),/encerrar-substituicao/);
 const futuro=cargo({papel:'SUBSTITUTA',situacao:'PROGRAMADA',exerce:0,inicio:inicioDoDia('2027-04-05'),fim:fimDoDia('2027-04-09')});
 assert.match(avisosDeCargo({cargos:[futuro]})[0],/^De 05\/04\/2027 a 09\/04\/2027 você substitui a chefia de GRAD/);assert.deepEqual(setoresDaConta({cargos:[futuro],mestre:0,setores:[]}),[]);
 assert.match(avisosDeCargo({cargos:[cargo({exerce:0})]})[0],/sem efeito/);const fim=cargo({papel:'SUBSTITUTA',situacao:'ENCERRADA',exerce:0,fim:fimDoDia('2027-04-09')});assert.match(avisosDeCargo({cargos:[fim]})[0],/terminou em 10\/04\/2027 às 00h00/);assert.deepEqual(avisosDeCargo({cargos:[cargo(),fim]}),[]);
 const nada=renderServicosDestinos(estado({meus:{mestre:0,cargos:[futuro],setores:[]},dados:null}));assert.match(nada,/Nenhum setor para configurar agora/);assert.doesNotMatch(nada,/role="tab"/);
});
test('Cargos: telas vazias, histórico em frases e observação sem código solto',()=>{
 const dados={agora:CONFIG.agora,setores:[{id:'u1',sigla:'GRAD',nome:'Setor fictício',servicos:3,com_chefia:0}],chefias:[],servicos:[{codigo:'TRT',nome:'Trancamento total',unidade_id:'u1',versao:0,inicio:null,inicial:1}],orgaos:[{codigo:'CG',nome:'Comissão fictícia'}],pareceristas:[],autorizacoes:[],pessoas:[],historico:[]};
 const s=(x={})=>({...telaCargos.inicial(),carregando:false,dados,...x});
 assert.match(renderCargos(s()),/Sem chefia[\s\S]*Recebe 3 tipos de pedido/);assert.match(renderCargos(s({aba:'pareceristas'})),/Nenhum parecerista cadastrado/);assert.match(renderCargos(s({aba:'historico'})),/Nada foi mudado ainda/);assert.match(renderCargos(s({aba:'observacao',observacao:{desde:'2027-03-04',linhas:[]}})),/Nada foi observado desde 04\/03\/2027/);
 const obs=renderCargos(s({aba:'observacao',observacao:{desde:'2027-03-04',linhas:[{operacao:'TRT.PEDIDO.REABRIR',servico:'TRT',decisao:'RECUSARIA',motivo:'DESTINO_DE_OUTRA_PESSOA',papel:'SERVIDOR',resposta:'SUCESSO',quantidade:2,ultima_em:CONFIG.agora}]}}));assert.match(obs,/Passaria a ser recusado[\s\S]*O pedido iria para outra pessoa\.[\s\S]*mude o destino em Serviços e destinos/);assert.doesNotMatch(obs,/>RECUSARIA<|>DESTINO_DE_OUTRA_PESSOA</);
 assert.equal(fraseDoHistorico({registro:'DESTINO',acao:'ALTEROU',servico:'TRT',anterior:{modo:'CHEFIA_DISTRIBUI'},novo:{modo:'PESSOA'},pessoa_nova:'Ana'},()=>'Trancamento total'),'Destino de Trancamento total: de "a chefia distribui" para "Ana".');
 // Sem a versão conectada, a tela nova não abre nada.
 assert.match(renderPage({audience:'servidor',view:'inicio'}),/audience/);
});
test('envio: conflito não perde a escolha e só leva o que mudou',()=>{
 const s=estado({destinos:{TRT:'p1',DIP:'CHEFIA_DISTRIBUI'}});telaServicosDestinos.aoCarregar(s);assert.deepEqual(s.destinos,{TRT:'p1'},'o que já está gravado deixa de ser mudança');
 const enviados=[],ctx={s,novoId:()=>'novo',salvar:(...a)=>enviados.push(a)};telaServicosDestinos.acoes['salvar-destinos'](null,ctx);assert.deepEqual(enviados[0].slice(0,2),['ATE.DESTINO.GRAVAR',{unidade_id:'u1',itens:[{id:'novo',servico:'TRT',versao:1,modo:'PESSOA',pessoa_id:'p1'}]}]);
 s.dados.servicos[0].destino={modo:'PESSOA',pessoa_id:'p3',pessoa:'Carla',versao:2,inicio:null};telaServicosDestinos.aoCarregar(s);telaServicosDestinos.acoes['salvar-destinos'](null,ctx);assert.equal(enviados[1][1].itens[0].versao,2,'a nova tentativa parte do que a pessoa acabou de ver');assert.equal(enviados[1][1].itens[0].pessoa_id,'p1');
});
