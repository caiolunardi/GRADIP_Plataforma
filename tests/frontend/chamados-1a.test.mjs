// Chamados, etapa 1A: regras de apresentação das telas Cargos e Serviços e
// destinos, sem navegador: datas, menu, avisos, recusas e repetição do envio.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MENSAGENS,criarGravador,mudouDepois,diaDe,ultimoDia,inicioDoDia,fimDoDia,inicioEscolhido,periodo,fraseDoHistorico} from '../../src/ui/ate.js';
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
// A resposta da leitura, na forma em que o servidor a devolve.
const LINHA_OBS={operacao:'TRT.PEDIDO.REABRIR',servico:'TRT',decisao:'RECUSARIA',motivo:'DESTINO_DE_OUTRA_PESSOA',papel:'SERVIDOR',resposta:'SUCESSO',quantidade:2,ultima_em:CONFIG.agora};
const ZERO={RECUSARIA:0,SEM_DADOS:0,FILTRARIA:0,JA_NEGADO:0,PERMITIRIA:0};
const leitura=(linhas,x={})=>{const totais={...ZERO},grupos={...ZERO};for(const l of linhas){totais[l.decisao]+=l.quantidade;grupos[l.decisao]++;}return {desde:'2027-03-04',ate:'2027-03-10',totais,grupos,ocorrencias:linhas.reduce((n,l)=>n+l.quantidade,0),linhas,proxima:null,...x};};
const DADOS_CARGOS={agora:CONFIG.agora,setores:[{id:'u1',sigla:'GRAD',nome:'Setor fictício',servicos:3,precisa_chefia:1,com_chefia:0}],chefias:[],servicos:[{codigo:'TRT',nome:'Trancamento total',unidade_id:'u1',versao:0,inicio:null,inicial:1}],orgaos:[{codigo:'CG',nome:'Comissão fictícia'}],pareceristas:[],autorizacoes:[],pessoas:[],historico:[]};
test('Cargos: telas vazias, histórico em frases e observação sem código solto',()=>{
 const dados=DADOS_CARGOS;
 const s=(x={})=>({...telaCargos.inicial(),carregando:false,dados,...x});
 assert.match(renderCargos(s()),/Sem chefia[\s\S]*Recebe 3 tipos de pedido/);assert.match(renderCargos(s({aba:'pareceristas'})),/Nenhum parecerista cadastrado/);assert.match(renderCargos(s({aba:'historico'})),/Nada foi mudado ainda/);assert.match(renderCargos(s({aba:'observacao',observacao:leitura([])})),/Nada foi observado desde 04\/03\/2027/);
 const obs=renderCargos(s({aba:'observacao',observacao:leitura([LINHA_OBS])}));assert.match(obs,/Passaria a ser recusado[\s\S]*O pedido iria para outra pessoa\.[\s\S]*mude o destino em Serviços e destinos/);assert.doesNotMatch(obs,/>RECUSARIA<|>DESTINO_DE_OUTRA_PESSOA</);
 assert.equal(fraseDoHistorico({registro:'DESTINO',acao:'ALTEROU',servico:'TRT',anterior:{modo:'CHEFIA_DISTRIBUI'},novo:{modo:'PESSOA'},pessoa_nova:'Ana'},()=>'Trancamento total'),'Destino de Trancamento total: de "a chefia distribui" para "Ana".');
 // Sem a versão conectada, a tela nova não abre nada.
 assert.match(renderPage({audience:'servidor',view:'inicio'}),/audience/);
});
test('envio: conflito não perde a escolha e só leva o que mudou',()=>{
 const s=estado({destinos:{TRT:'p1',DIP:'CHEFIA_DISTRIBUI'}});telaServicosDestinos.aoCarregar(s);assert.deepEqual(s.destinos,{TRT:'p1'},'o que já está gravado deixa de ser mudança');
 const enviados=[],ctx={s,novoId:()=>'novo',salvar:(...a)=>enviados.push(a)};telaServicosDestinos.acoes['salvar-destinos'](null,ctx);assert.deepEqual(enviados[0].slice(0,2),['ATE.DESTINO.GRAVAR',{unidade_id:'u1',itens:[{id:'novo',servico:'TRT',versao:1,modo:'PESSOA',pessoa_id:'p1'}]}]);
 s.dados.servicos[0].destino={modo:'PESSOA',pessoa_id:'p3',pessoa:'Carla',versao:2,inicio:null};telaServicosDestinos.aoCarregar(s);telaServicosDestinos.acoes['salvar-destinos'](null,ctx);assert.equal(enviados[1][1].itens[0].versao,2,'a nova tentativa parte do que a pessoa acabou de ver');assert.equal(enviados[1][1].itens[0].pessoa_id,'p1');
});

// ---- Correção CHAMADOS-COR-1A01 ----
const SUBSTITUTA={id:'s1',versao:1,papel:'SUBSTITUTA',pessoa_id:'p2',pessoa:'Bruno',titular_chefia_id:'c1',unidade_id:'u1',inicio:inicioDoDia('2027-03-09'),fim:fimDoDia('2027-03-20'),situacao:'EM_EXERCICIO',no_setor:1,incompativel:0,impedimento:null};
test('COR-01 e COR-02: a cobertura que não vale aparece sem efeito, com o motivo, para a chefia e para a administração',()=>{
 const casos={BLOQUEIO_PESSOAL:/Tem bloqueio em um serviço do setor\./,CHEFIA_FORA_DO_PERIODO:/Está fora do período da chefia que substitui\./,SEM_VINCULO:/Sem vínculo ativo neste setor\./,FUNCOES_INCOMPATIVEIS:/dos dois lados da 2ª via do BUSP/};
 const destinos=(impedimento,aba,papel='TITULAR')=>{const x=estado({aba});x.dados.papel=papel;x.dados.chefias.push({...SUBSTITUTA,impedimento});x.dados.afastamentos=[{id:'a1',versao:1,pessoa_id:'p1',pessoa:'Ana',substituicao_id:'s1',inicio:SUBSTITUTA.inicio,fim:SUBSTITUTA.fim,situacao:'EM_EXERCICIO'}];return renderServicosDestinos(x);};
 const linha=html=>html.split('data-substituicao="s1"')[1].split('</tr>')[0];
 for(const [impedimento,texto] of Object.entries(casos)){
  for(const papel of ['TITULAR','MESTRE']){assert.match(linha(destinos(impedimento,'substituicao',papel)),texto,impedimento);assert.match(linha(destinos(impedimento,'substituicao',papel)),/Sem efeito/);assert.doesNotMatch(linha(destinos(impedimento,'substituicao',papel)),/Em vigor/);assert.match(destinos(impedimento,'distribuicao',papel),/A substituição da chefia por Bruno está sem efeito/);}
  assert.match(destinos(impedimento,'afastamentos').split('data-afastamento="a1"')[1].split('</tr>')[0],texto,'no afastamento que ela cobre');
  const cargos=renderCargos({...telaCargos.inicial(),carregando:false,dados:{...DADOS_CARGOS,chefias:[{...CONFIG.chefias[0],unidade_id:'u1',nome:'Chefia',impedimento:null},{...SUBSTITUTA,impedimento}]}});assert.match(cargos.split('data-chefia="c1"')[1].split('</tr>')[0],texto);assert.match(cargos,/Em vigor/,'a titular continua em vigor');
 }
 const bom=destinos(null,'substituicao');assert.match(linha(bom),/Em vigor/);assert.doesNotMatch(bom,/sem efeito|Sem efeito|ate-alerta/);
 // Quem substitui não recebe o aviso sobre a própria cobertura como se fosse da chefia.
 assert.doesNotMatch(destinos('BLOQUEIO_PESSOAL','distribuicao','SUBSTITUTA'),/A substituição da chefia por/);
});
test('COR-01 e COR-02: a própria pessoa lê o motivo certo, e o setor sem ninguém em efeito aparece como sem chefia em exercício',()=>{
 const meu=(impedimento,x={})=>avisosDeCargo({cargos:[cargo({papel:'SUBSTITUTA',exerce:0,impedimento,fim:fimDoDia('2027-03-20'),...x})]})[0];
 assert.match(meu('BLOQUEIO_PESSOAL'),/^Sua substituição em GRAD · Setor fictício está sem efeito: há um bloqueio seu em um serviço do setor\./);assert.match(meu('CHEFIA_FORA_DO_PERIODO'),/fora do período da chefia/);
 const futuro=meu('BLOQUEIO_PESSOAL',{situacao:'PROGRAMADA',inicio:inicioDoDia('2027-04-05')});assert.match(futuro,/05\/04\/2027, mas ficaria sem efeito: há um bloqueio/);assert.doesNotMatch(futuro,/aparece aqui no primeiro dia/);
 const x=estado();x.dados.papel='MESTRE';x.dados.chefias=[{...SUBSTITUTA,impedimento:'CHEFIA_FORA_DO_PERIODO'}];assert.match(renderServicosDestinos(x),/sem chefia em exercício/);x.dados.chefias[0].impedimento=null;assert.doesNotMatch(renderServicosDestinos(x),/sem chefia em exercício/);
});
test('COR-01: adiar a chefia para depois de uma substituição avisa antes de salvar; a recusa diz o que fazer',()=>{
 const titular={...CONFIG.chefias[0],unidade_id:'u1',nome:'Chefia',situacao:'PROGRAMADA',inicio:inicioDoDia('2027-04-01'),impedimento:null},sub={...SUBSTITUTA,situacao:'PROGRAMADA',inicio:inicioDoDia('2027-04-05'),fim:fimDoDia('2027-04-09')};
 const efeito=inicio=>renderCargos({...telaCargos.inicial(),carregando:false,dados:{...DADOS_CARGOS,chefias:[titular,sub]},janela:{tipo:'editar-chefia',id:'c1',campos:{inicio}}}).split('data-ate-parcial="efeito"')[1].split('</div>')[0];
 assert.match(efeito('2027-04-06'),/Deste jeito não dá para salvar: a substituição de Bruno começa em 05\/04\/2027/);assert.match(efeito('2027-04-06'),/Mude ou encerre a substituição em Serviços e destinos/);
 for(const inicio of ['2027-04-05','2027-03-20'])assert.match(efeito(inicio),/Ana continua na chefia de GRAD/,inicio);
 assert.match(MENSAGENS.SUBSTITUICAO_ANTES_DA_CHEFIA,/Mude ou encerre a substituição/);
});
test('COR-03: a tela compara o recibo da repetição com o estado que acabou de ler, sem trocar um pelo outro',()=>{
 const d={servicos:[{codigo:'TRT',versao:2,destino:{versao:2},prazo:{versao:1}},{codigo:'HAB',versao:0,destino:{versao:1},prazo:{versao:4}}],parametros:[{codigo:'PRAZO_SETOR',versao:3}],chefias:[{id:'c1',versao:3}],afastamentos:[{id:'a1',versao:1}],pareceristas:[],autorizacoes:[]};
 const itens=(...s)=>({itens:s.map(([k,servico,versao])=>({[k]:servico,versao}))});
 for(const [op,dados,recibo,esperado] of [
  ['ATE.CHEFIA.GRAVAR',{id:'c1'},{id:'c1',versao:2},true],['ATE.CHEFIA.GRAVAR',{id:'c1'},{id:'c1',versao:3},false],['ATE.AFASTAMENTO.GRAVAR',{id:'a1'},{id:'a1',versao:1},false],['ATE.AFASTAMENTO.GRAVAR',{id:'sumiu'},{id:'sumiu',versao:1},false],
  ['ATE.SERVICO.SETOR',{id:'x',servico:'TRT'},{id:'x',versao:1},true],['ATE.SERVICO.SETOR',{id:'x',servico:'TRT'},{id:'x',versao:2},false],
  ['ATE.DESTINO.GRAVAR',itens(['servico','TRT',0]),itens(['servico','HAB',1],['servico','TRT',1]),true],['ATE.DESTINO.GRAVAR',itens(['servico','HAB',0]),itens(['servico','HAB',1],['servico','TRT',1]),false],
  ['ATE.PRAZO.GRAVAR',itens(['servico','HAB',3]),itens(['servico','HAB',4]),false],['ATE.PARAMETRO.GRAVAR',itens(['parametro','PRAZO_SETOR',1]),itens(['parametro','PRAZO_SETOR',2]),true],
 ])assert.equal(mudouDepois(op,dados,recibo,d),esperado,op+' '+JSON.stringify(recibo));
 assert.equal(mudouDepois('ATE.CHEFIA.GRAVAR',{id:'c1'},null,d),false);assert.equal(mudouDepois('ATE.CHEFIA.GRAVAR',{id:'c1'},{id:'c1',versao:2},null),false);
});
const verObs=o=>renderCargos({...telaCargos.inicial(),carregando:false,dados:DADOS_CARGOS,aba:'observacao',...o});
test('COR-04: os números vêm do servidor, e a tela diz se a lista está completa ou parcial',()=>{
 const iguais=n=>Array.from({length:n},(_,i)=>({...LINHA_OBS,operacao:'OP.FICTICIA.N'+i,decisao:'PERMITIRIA',motivo:'CHEFIA',papel:'TITULAR'})),total={totais:{...ZERO,RECUSARIA:1,PERMITIRIA:1000},grupos:{...ZERO,RECUSARIA:1,PERMITIRIA:500},ocorrencias:1001};
 const parcial=verObs({observacao:leitura([{...LINHA_OBS,quantidade:1},...iguais(99)],{...total,proxima:{ate:'2027-03-10'}})});
 assert.match(parcial,/<li data-decisao="RECUSARIA"><strong>1<\/strong>/);assert.match(parcial,/<li data-decisao="PERMITIRIA"><strong>1\.000<\/strong>/);assert.match(parcial,/1\.001 ocorrências de 04\/03\/2027 a 10\/03\/2027/);assert.match(parcial,/Lista parcial:<\/strong> 100 de 501 linhas\. O que mudaria para alguém já está todo aqui/);assert.match(parcial,/Mostrar mais 100</);assert.match(parcial,/Continuaria igual \(500\)[\s\S]*Aqui estão 99 de 500/);
 assert.match(verObs({observacao:leitura([LINHA_OBS],{...total,grupos:{...ZERO,RECUSARIA:3,PERMITIRIA:9},proxima:{}})}),/Ainda faltam 2 linhas do que mudaria para alguém[\s\S]*Mostrar mais 11</);
 const completa=verObs({observacao:leitura([LINHA_OBS])});assert.match(completa,/Lista completa:<\/strong> 1 linha\./);assert.doesNotMatch(completa,/mais-observacao|Lista parcial|data-ate-fim/);
 assert.match(verObs({observacao:leitura([])}),/Nada foi observado/);assert.match(verObs({}),/Carregando a observação/);assert.match(verObs({erroObservacao:'Falhou.'}),/role="alert">Falhou\./);assert.doesNotMatch(verObs({erroObservacao:'Falhou.'}),/Nada foi observado/);
});
test('COR-04: trocar de período não mistura respostas, a falha no meio não perde a lista e a continuação junta tudo na ordem',async()=>{
 const espera=[],ctx=()=>{const c={s:{...telaCargos.inicial(),carregando:false,dados:DADOS_CARGOS,aba:'observacao'},paint(){c.html=renderCargos(c.s);},focar:x=>{c.foco=x;},api:{operacao:(_o,dados)=>new Promise((certo,errado)=>espera.push({dados,certo:r=>certo({resultado:r}),errado:codigo=>errado(Object.assign(new Error('x'),{codigo}))}))}};return c;};
 const vez=()=>new Promise(r=>setImmediate(r)),periodo=(c,n)=>telaCargos.acoes.dias({dataset:{dias:String(n)}},c),mais=c=>telaCargos.acoes['mais-observacao'](null,c),op=n=>({...LINHA_OBS,operacao:n});
 // 30 dias demora, a pessoa escolhe Hoje, e a resposta de 30 chega por último: nem ela nem a falha dela aparecem.
 for(const fim of ['certo','errado']){const c=ctx();espera.length=0;periodo(c,30);periodo(c,1);assert.deepEqual(espera.map(e=>e.dados.dias),[30,1]);espera[1].certo(leitura([op('OP.DE.HOJE')]));await vez();espera[0][fim](fim==='certo'?leitura([op('OP.DE.TRINTA')]):'TRANSPORTE');await vez();assert.match(c.html,/OP\.DE\.HOJE/);assert.doesNotMatch(c.html,/OP\.DE\.TRINTA|role="alert"/);assert.equal(c.s.buscandoMais,false);}
 const c=ctx(),grupos={...ZERO,RECUSARIA:3},p1={ate:'2027-03-10',operacao:'OP.UM.A'},p2={ate:'2027-03-10',operacao:'OP.DOIS.A'};espera.length=0;periodo(c,7);
 espera[0].certo(leitura([op('OP.UM.A')],{grupos,ocorrencias:6,proxima:p1}));await vez();
 mais(c);mais(c);assert.equal(espera.length,2,'um clique repetido não pede de novo');assert.deepEqual(espera[1].dados,{dias:7,depois:p1});assert.match(c.html,/OP\.UM\.A[\s\S]*aria-disabled="true"/,'a lista continua enquanto busca');
 espera[1].errado('TRANSPORTE');await vez();assert.match(c.html,/OP\.UM\.A[\s\S]*Não foi possível carregar a observação[\s\S]*continua na tela[\s\S]*Tentar de novo/);assert.doesNotMatch(c.html,/Nada foi observado/);
 mais(c);espera[2].certo(leitura([op('OP.DOIS.A')],{grupos,ocorrencias:6,proxima:p2}));await vez();assert.doesNotMatch(c.html,/role="alert"|Os números subiram/);
 mais(c);assert.deepEqual(espera[3].dados.depois,p2);espera[3].certo(leitura([op('OP.TRES.A')],{grupos,totais:{...ZERO,RECUSARIA:7},ocorrencias:7}));await vez();
 assert.deepEqual([...c.html.matchAll(/<small>(OP\.\w+\.A)</g)].map(m=>m[1]),['OP.UM.A','OP.DOIS.A','OP.TRES.A']);assert.match(c.html,/Lista completa[\s\S]*Os números subiram durante a leitura[\s\S]*Fim da lista/);assert.match(c.html,/<strong>7<\/strong>/);
 // Trocar de período no meio de "Mostrar mais" descarta a página atrasada.
 const d=ctx();espera.length=0;periodo(d,7);espera[0].certo(leitura([op('OP.UM.A')],{grupos,proxima:p1}));await vez();mais(d);periodo(d,1);espera[2].certo(leitura([op('OP.DE.HOJE')]));await vez();espera[1].certo(leitura([op('OP.DOIS.A')]));await vez();assert.doesNotMatch(d.html,/OP\.UM\.A|OP\.DOIS\.A/);assert.match(d.html,/Lista completa/);
 // Resposta sem dados é falha, não período vazio; quem perdeu o acesso lê o motivo.
 const e=ctx();espera.length=0;periodo(e,7);espera[0].certo(null);await vez();assert.match(e.html,/role="alert">Não foi possível carregar a observação/);periodo(e,7);espera[1].errado('SOMENTE_MESTRE');await vez();assert.match(e.html,/Só a administração do portal pode fazer isto/);
});

// ---- Decisões de 28/12/2026: pareceristas e serviço aberto ao setor ----
test('destino aberto a qualquer pessoa do setor: escolha, efeito antes de salvar, envio, histórico e aviso de quem falta',()=>{
 const html=renderServicosDestinos(estado({destinos:{TRT:'EQUIPE_DO_SETOR'}}));assert.match(html,/<option value="EQUIPE_DO_SETOR" selected[^>]*>Qualquer pessoa do setor</);assert.match(html,/de &quot;Bruno&quot; para &quot;Qualquer pessoa do setor&quot;/);assert.doesNotMatch(html,/Pessoa que saiu do setor/);
 const s=estado({destinos:{TRT:'EQUIPE_DO_SETOR'}}),enviados=[];telaServicosDestinos.acoes['salvar-destinos'](null,{s,novoId:()=>'novo',salvar:(...a)=>enviados.push(a)});assert.deepEqual(enviados[0][1].itens,[{id:'novo',servico:'TRT',versao:1,modo:'EQUIPE_DO_SETOR',pessoa_id:null}]);
 // Depois de gravado, deixa de ser mudança pendente e aparece como atendido pelo setor.
 s.dados.servicos[0].destino={modo:'EQUIPE_DO_SETOR',pessoa_id:null,pessoa:null,versao:2,inicio:CONFIG.agora};s.dados.servicos[0].previsto={responsavel:null,motivo:'EQUIPE_DO_SETOR',nome:null};telaServicosDestinos.aoCarregar(s);assert.deepEqual(s.destinos,{});
 assert.match(renderServicosDestinos(s),/state-ok">Todo o setor<\/span><small>Qualquer pessoa do setor com a permissão de alterar pode atender/);
 s.dados.servicos[0].previsto.motivo='SETOR_SEM_QUEM_ATENDA';assert.match(renderServicosDestinos(s),/state-warning">Sem responsável<\/span><small>Ninguém do setor tem a permissão de alterar este serviço\. Ela é dada a cada pessoa/);
 assert.equal(fraseDoHistorico({registro:'DESTINO',acao:'ALTEROU',servico:'BUSP.FINANCEIRO',anterior:{modo:'CHEFIA_DISTRIBUI'},novo:{modo:'EQUIPE_DO_SETOR'}},()=>'2ª via do BUSP'),'Destino de 2ª via do BUSP: de "a chefia distribui" para "qualquer pessoa do setor".');
});
test('Cargos: setor aberto à equipe não pede chefia, e o parecerista só responde à equipe',()=>{
 const s=x=>({...telaCargos.inicial(),carregando:false,dados:{...DADOS_CARGOS,...x.dados},aba:x.aba??'chefias',janela:x.janela??null});
 const setor=precisa_chefia=>({dados:{setores:[{...DADOS_CARGOS.setores[0],servicos:1,precisa_chefia}]}});
 assert.match(renderCargos(s(setor(1))),/Recebe 1 tipo de pedido\. A próxima etapa exige chefia aqui/);const aberto=renderCargos(s(setor(0)));assert.match(aberto,/Qualquer pessoa do setor atende\. Os pedidos não dependem de chefia/);assert.doesNotMatch(aberto,/exige chefia/);
 const html=renderCargos(s({aba:'pareceristas',janela:{tipo:'novo-parecerista',id:'x',campos:{}}}));assert.match(html,/O parecer vai para a equipe, e só a equipe responde a quem pediu/);assert.doesNotMatch(html,/name="responde"|responder direto/i);
 const obs=renderCargos({...s({aba:'observacao'}),observacao:leitura([{...LINHA_OBS,motivo:'FORA_DO_SETOR'},{...LINHA_OBS,decisao:'PERMITIRIA',motivo:'FILA_DO_SETOR'}])});assert.match(obs,/a pessoa não tem vínculo nele/);assert.match(obs,/aberto para qualquer pessoa do setor/);
});
