// Chamados, etapa 1A: regras de apresentação das telas Cargos e Serviços e
// destinos, sem navegador: datas, menu, avisos, recusas e repetição do envio.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MENSAGENS,semReleitura,criarGravador,mudouDepois,diaDe,ultimoDia,inicioDoDia,fimDoDia,inicioEscolhido,periodo,fraseDoHistorico} from '../../src/ui/ate.js';
import {criarChamados1a,telasDoCargo} from '../../src/modules/chamados-1a.js';
import {setoresDaConta,avisosDeCargo,hojeIria,renderServicosDestinos,telaServicosDestinos} from '../../src/modules/servicos-destinos.js';
import {renderCargos,telaCargos,diferencasDaLista} from '../../src/modules/cargos.js';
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
 for(const o of operacoes)for(const acao of casos[o.codigo]??[]){const m=o.montar({dados:{acao,id:UU,unidade_id:UU,pessoa_id:UU,titular_id:UU,titular_chefia_id:UU,inicio:I,fim:F,itens:[],substituicao:{id:UU,pessoa_id:UU,titular_chefia_id:UU,inicio:I,fim:F},servico:'TRT',versao:0,condicao:'TITULAR'}});for(const [,motivo] of m.precondicao??[])motivos.add(motivo);}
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
 assert.equal(modulos.length,34);assert.deepEqual(telasChamados1a.map(x=>x.id),['cargos','servicos-destinos']);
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
 assert.deepEqual([...c.html.matchAll(/<small>(OP\.\w+\.A)</g)].map(m=>m[1]),['OP.UM.A','OP.DOIS.A','OP.TRES.A']);assert.match(c.html,/Lista desatualizada:<\/strong> as linhas estão na tela, mas com números antigos/);assert.match(c.html,/<strong>7<\/strong>/);
 // Trocar de período no meio de "Mostrar mais" descarta a página atrasada.
 const d=ctx();espera.length=0;periodo(d,7);espera[0].certo(leitura([op('OP.UM.A')],{grupos,proxima:p1}));await vez();mais(d);periodo(d,1);espera[2].certo(leitura([op('OP.DE.HOJE')]));await vez();espera[1].certo(leitura([op('OP.DOIS.A')]));await vez();assert.doesNotMatch(d.html,/OP\.UM\.A|OP\.DOIS\.A/);assert.match(d.html,/Lista completa/);
 // Resposta sem dados é falha, não período vazio; quem perdeu o acesso lê o motivo.
 const e=ctx();espera.length=0;periodo(e,7);espera[0].certo(null);await vez();assert.match(e.html,/role="alert">Não foi possível carregar a observação/);periodo(e,7);espera[1].errado('SOMENTE_MESTRE');await vez();assert.match(e.html,/Só a administração do portal pode fazer isto/);
});

// ---- Correção CHAMADOS-COR-1A02, achado 02: fim da lista, lista conferida e lista desatualizada ----
// Uma tela de Cargos com o servidor simulado: cada pedido espera a resposta que o teste der.
function painel(dias=7){
 const espera=[],c={focos:[],s:{...telaCargos.inicial(),carregando:false,dados:DADOS_CARGOS,aba:'observacao',dias},paint(){c.html=renderCargos(c.s);},focar(x){c.focos.push(x);return c.html.includes(x.slice(1,-1));},
  api:{operacao:(_o,dados)=>new Promise((certo,errado)=>espera.push({dados,certo:async r=>{certo({resultado:r});await new Promise(x=>setImmediate(x));},errado:async codigo=>{errado(Object.assign(new Error('x'),{codigo}));await new Promise(x=>setImmediate(x));}}))},espera};
 c.atualizar=()=>telaCargos.acoes['atualizar-observacao'](null,c);c.mais=()=>telaCargos.acoes['mais-observacao'](null,c);c.linhas=()=>[...c.html.matchAll(/data-decisao-linha="(\w+)"/g)].map(m=>m[1]);return c;
}
const PERM=n=>Array.from({length:n},(_,i)=>({...LINHA_OBS,operacao:'OP.FICTICIA.N'+String(i).padStart(3,'0'),decisao:'PERMITIRIA',motivo:'CHEFIA',papel:'TITULAR',quantidade:1}));
const resumo=(linhas,x)=>{const {totais,grupos,ocorrencias}=leitura(linhas);return {totais,grupos,ocorrencias,...x};},cursor=l=>({ate:'2027-03-10',decisao:l.decisao,operacao:l.operacao});
const PROMETE_TUDO=/Lista completa|Nada a conferir|Fim da lista|Todas as [\d.]+ linhas|já está todo aqui/;
test('COR-1A02-02: recusa que surge antes do ponto da leitura deixa a lista desatualizada, sem prometer que está completa; atualizar mostra a recusa',async()=>{
 const c=painel(),todas=PERM(101),recusa={...LINHA_OBS,quantidade:1},depois=[recusa,...todas];
 c.atualizar();await c.espera[0].certo(leitura(todas.slice(0,100),{...resumo(todas),proxima:cursor(todas[99])}));assert.match(c.html,/Lista parcial:<\/strong> 100 de 101 linhas\. O que mudaria para alguém já está todo aqui/);
 c.mais();await c.espera[1].certo(leitura(todas.slice(100),resumo(depois)));
 assert.equal(c.linhas().length,101);assert.equal(c.linhas().includes('RECUSARIA'),false);assert.match(c.html,/<li data-decisao="RECUSARIA"><strong>1<\/strong>/,'o resumo do período continua certo');
 assert.match(c.html,/role="alert"[^>]*data-ate-desatualizada><p>O painel recebeu novos registros durante a leitura\. No resumo, há 1 linha de &quot;Passaria a ser recusado&quot; que ainda não aparece na lista\. Atualize para conferir\.<\/p><button[^>]*data-ate="atualizar-observacao"/);
 assert.match(c.html,/Lista desatualizada:<\/strong> 101 de 102 linhas na tela/);assert.doesNotMatch(c.html,PROMETE_TUDO);assert.equal(c.espera.length,2,'nada é recarregado sozinho');
 // Atualizar relê o período do começo: a recusa vem na primeira parte, e a lista inteira confere.
 c.atualizar();assert.deepEqual(c.espera[2].dados,{dias:7});assert.doesNotMatch(c.html,/data-ate-desatualizada/);
 await c.espera[2].certo(leitura(depois.slice(0,100),{...resumo(depois),proxima:cursor(depois[99])}));assert.deepEqual(c.linhas().filter(x=>x==='RECUSARIA'),['RECUSARIA']);
 c.mais();await c.espera[3].certo(leitura(depois.slice(100),resumo(depois)));assert.equal(c.linhas().length,102);assert.match(c.html,/Lista completa:<\/strong> 102 linhas\.[\s\S]*Fim da lista\. Todas as 102 linhas/);assert.doesNotMatch(c.html,/data-ate-desatualizada|Os números subiram/);
});
test('COR-1A02-02: mais ocorrências numa linha já lida também desatualizam a lista, sem mudar o número de linhas',async()=>{
 const c=painel(),todas=PERM(101),subiu=todas.map((l,i)=>i===3?{...l,quantidade:4}:l);
 c.atualizar();await c.espera[0].certo(leitura(todas.slice(0,100),{...resumo(todas),proxima:cursor(todas[99])}));c.mais();await c.espera[1].certo(leitura(todas.slice(100),resumo(subiu)));
 assert.match(c.html,/há 3 ocorrências a mais em linhas de &quot;Continuaria igual&quot; que já estão na tela\. Atualize/);assert.match(c.html,/as linhas estão na tela, mas com números antigos/);assert.doesNotMatch(c.html,PROMETE_TUDO);
 // Várias diferenças numa frase só; e o que não dá para contar não vira número.
 const a=diferencasDaLista({...leitura([LINHA_OBS]),grupos:{...ZERO,RECUSARIA:3,FILTRARIA:1},totais:{...ZERO,RECUSARIA:9,FILTRARIA:2}});assert.deepEqual(a,[{decisao:'RECUSARIA',linhas:2,ocorrencias:7},{decisao:'FILTRARIA',linhas:1,ocorrencias:2}]);
 assert.match(verObs({observacao:{...leitura([LINHA_OBS]),grupos:{...ZERO,RECUSARIA:3,FILTRARIA:1},totais:{...ZERO,RECUSARIA:9,FILTRARIA:2}}}),/há 2 linhas de &quot;Passaria a ser recusado&quot; que ainda não aparecem na lista e há 1 linha de &quot;Veria só a própria fila&quot;/);
 assert.match(verObs({observacao:{...leitura([LINHA_OBS]),grupos:{...ZERO},totais:{...ZERO}}}),/os números de &quot;Passaria a ser recusado&quot; não batem com a lista\. Atualize/);
});
test('COR-1A02-02: no meio da leitura, só é conferido o que já foi percorrido; o que entra à frente não é problema',async()=>{
 const c=painel(),todas=PERM(301),recusa={...LINHA_OBS,quantidade:1};
 c.atualizar();await c.espera[0].certo(leitura(todas.slice(0,100),{...resumo(todas),proxima:cursor(todas[99])}));
 // Uma linha nova à frente do ponto da leitura: os números sobem, e a tela não afirma nem nega antes da hora.
 const nova={...todas[0],operacao:'OP.FICTICIA.N1505'},comNova=[...todas,nova];
 c.mais();await c.espera[1].certo(leitura(todas.slice(100,200),{...resumo(comNova),proxima:cursor(todas[199])}));assert.doesNotMatch(c.html,/data-ate-desatualizada/);assert.match(c.html,/Lista parcial[\s\S]*Os números subiram durante a leitura/);
 // Uma recusa antes do ponto da leitura já é percebida, com o resto ainda por ler e o botão no lugar.
 c.mais();await c.espera[2].certo(leitura(todas.slice(200,300),{...resumo([recusa,...comNova]),proxima:cursor(todas[299])}));assert.match(c.html,/data-ate-desatualizada[\s\S]*há 1 linha de &quot;Passaria a ser recusado&quot;/);assert.match(c.html,/id="ate-obs-mais"/);assert.doesNotMatch(c.html,PROMETE_TUDO);
 // Sem a recusa, a linha nova chega na última parte e tudo confere.
 const d=painel();d.atualizar();await d.espera[0].certo(leitura(todas.slice(0,300),{...resumo(todas),proxima:cursor(todas[299])}));d.mais();await d.espera[1].certo(leitura([todas[300],nova],resumo(comNova)));assert.match(d.html,/Lista completa:<\/strong> 302 linhas\./);assert.doesNotMatch(d.html,/data-ate-desatualizada|Os números subiram/);
});
test('COR-1A02-02: última parte exata, período vazio, falha na continuação e resposta atrasada continuam certos',async()=>{
 const c=painel(),cem=PERM(100);c.atualizar();await c.espera[0].certo(leitura(cem));assert.match(c.html,/Lista completa:<\/strong> 100 linhas\./);assert.match(c.html,/Nada a conferir/);assert.doesNotMatch(c.html,/mais-observacao|data-ate-desatualizada/);
 c.atualizar();await c.espera[1].certo(leitura([]));assert.match(c.html,/Nada foi observado/);assert.doesNotMatch(c.html,/data-ate-desatualizada|Lista completa/);
 // A falha não vira zero nem lista completa, e dá para tentar de novo.
 const todas=PERM(101);c.atualizar();await c.espera[2].certo(leitura(cem,{...resumo(todas),proxima:cursor(cem[99])}));c.mais();await c.espera[3].errado('TRANSPORTE');assert.match(c.html,/O que já apareceu continua na tela[\s\S]*Tentar de novo/);assert.match(c.html,/<strong>101<\/strong>/);assert.doesNotMatch(c.html,/Lista completa|data-ate-desatualizada/);
 // Atualizar ou trocar de período durante a leitura descarta a parte atrasada.
 for(const acao of [()=>c.atualizar(),()=>telaCargos.acoes.dias({dataset:{dias:'1'}},c)]){c.mais();const velha=c.espera.at(-1);acao();const nova=c.espera.at(-1);await nova.certo(leitura(cem,{...resumo(todas),proxima:cursor(cem[99])}));await velha.certo(leitura(todas.slice(100),resumo([LINHA_OBS,...todas])));assert.equal(c.linhas().length,100);assert.match(c.html,/Lista parcial:<\/strong> 100 de 101/);assert.doesNotMatch(c.html,/data-ate-desatualizada/);}
});

// ---- Correção CHAMADOS-COR-1A02, achado 01: trocar quem substitui ----
const FORA={id:'a1',versao:3,pessoa_id:'p1',pessoa:'Ana',cobertura_pessoa_id:null,cobertura:null,substituicao_id:'s1',inicio:inicioDoDia('2027-03-12'),fim:fimDoDia('2027-03-14'),situacao:'PROGRAMADA'};
const comTroca=(sub={},x={})=>{const s=estado({janela:{tipo:'trocar-substituicao',id:'s1',idSubstituicao:'s2',campos:{},...x}});s.dados.chefias=[...s.dados.chefias,{...SUBSTITUTA,impedimento:'BLOQUEIO_PESSOAL',...sub}];s.dados.afastamentos=[FORA];return s;};
const envio=s=>{const feito=[];telaServicosDestinos.enviar({id:'ate-form'},{s,salvar:(...a)=>feito.push(a)});return feito[0];};
const efeitos=html=>html.split('data-ate-parcial="efeito"')[1].split('</div>')[0];
test('COR-1A02-01: a janela da troca mostra quem sai, quem entra, o período e o afastamento que continua; o envio leva tudo o que foi mostrado',()=>{
 const curso=comTroca({},{campos:{pessoa:'p9'}});curso.dados.pessoas.push({id:'p9',nome:'Davi',edita:['TRT'],bloqueio:0});const html=renderServicosDestinos(curso);
 assert.match(html,/Trocar quem substitui a chefia/);assert.match(html,/Agora: Bruno, de 09\/03\/2027 a 20\/03\/2027\./);
 const opcoes=html.split('name="pessoa"')[1].split('</select>')[0];assert.doesNotMatch(opcoes,/value="p1"|value="p2"/,'nem a titular nem quem já está');assert.match(opcoes,/value="p9" selected/);
 assert.match(efeitos(html),/Bruno deixa a substituição agora\.[\s\S]*Davi substitui a chefia de agora a 20\/03\/2027\.[\s\S]*O afastamento de Ana, de 12\/03\/2027 a 14\/03\/2027, continua valendo, com Davi na chefia\.[\s\S]*O bloqueio de Bruno continua como está\./);assert.doesNotMatch(efeitos(html),/ninguém substitui/);
 assert.match(html,/name="inicio"[^>]*disabled/);assert.match(html,/name="fim"[^>]*min="2027-03-14"/,'o período não deixa o afastamento descoberto');
 const [codigo,dados,op]=envio(curso);assert.equal(codigo,'ATE.CHEFIA.SUBSTITUIR');assert.deepEqual(dados,{acao:'TROCAR',id:'s1',versao:1,unidade_id:curso.dados.setor.id,nova_id:'s2',pessoa_id:'p9',inicio:null,fim:SUBSTITUTA.fim,afastamentos:[{id:'a1',versao:3}]});assert.equal(op.novoId,'s2');
 // Programada e com período menor: os trechos que ficam sem ninguém são ditos.
 const programada=comTroca({situacao:'PROGRAMADA',inicio:inicioDoDia('2027-03-11')},{campos:{pessoa:'p9',inicio:'2027-03-12',fim:'2027-03-18'}});programada.dados.pessoas=curso.dados.pessoas;const outra=renderServicosDestinos(programada);
 assert.match(efeitos(outra),/A substituição de Bruno nem começa\.[\s\S]*Davi substitui a chefia de 12\/03\/2027 a 18\/03\/2027\.[\s\S]*Em 11\/03\/2027, ninguém substitui a chefia\.[\s\S]*De 19\/03\/2027 a 20\/03\/2027, ninguém substitui a chefia\./);
 const enviada=envio(programada)[1];assert.deepEqual([enviada.inicio,enviada.fim],[inicioDoDia('2027-03-12'),fimDoDia('2027-03-18')]);
});
test('COR-1A02-01: a saída aparece onde a pessoa lê o problema, só para quem pode trocar, e nenhuma mensagem manda fazer o que será recusado',()=>{
 const ver=(aba,papel='TITULAR',impedimento='BLOQUEIO_PESSOAL')=>{const s=comTroca({impedimento});s.janela=null;s.aba=aba;s.dados.papel=papel;return renderServicosDestinos(s);};
 for(const aba of ['afastamentos','substituicao'])for(const papel of ['TITULAR','MESTRE'])assert.match(ver(aba,papel),/data-ate="trocar-substituicao"[^>]*aria-label="Trocar pessoa da substituição de Bruno"/,aba+' '+papel);
 for(const aba of ['afastamentos','substituicao'])assert.doesNotMatch(ver(aba,'SUBSTITUTA'),/trocar-substituicao/);assert.doesNotMatch(ver('afastamentos','TITULAR',null),/trocar-substituicao/);
 assert.match(ver('distribuicao'),/use Trocar pessoa/);
 for(const k of ['SUBSTITUICAO_JA_EXISTE','AFASTAMENTO_DEPENDE','AFASTAMENTO_EXIGE_SUBSTITUICAO'])assert.match(MENSAGENS[k],/Trocar pessoa/,k);assert.doesNotMatch(MENSAGENS.BLOQUEIO_PESSOAL,/^.*Retire o bloqueio.*antes\.$/);
 // A linha que sumiu enquanto a janela estava aberta não vira uma indicação nova.
 for(const tipo of ['trocar-substituicao','editar-substituicao','editar-afastamento']){const s=comTroca({},{tipo,id:'sumiu'});const h=renderServicosDestinos(s);assert.match(h,/Este registro já terminou/,tipo);assert.doesNotMatch(h,/type="submit"/,tipo);}
 assert.equal(fraseDoHistorico({registro:'AFASTAMENTO',acao:'ALTEROU',pessoa:'Ana',anterior:{substituicao:'s1'},novo:{inicio:FORA.inicio,fim:FORA.fim,substituicao:'s2'}}),'Mudou o afastamento de Ana, de 12/03/2027 a 14/03/2027, com outra pessoa na substituição da chefia.');
});
test('COR-1A02-01: a janela do afastamento da chefia diz, pelas datas, se falta indicar, trocar ou ajustar a substituição',()=>{
 const janelaDe=(campos,{tipo='novo-afastamento',impedimento=null}={})=>{const s=comTroca({impedimento},{tipo,id:tipo==='novo-afastamento'?'a9':'a1',campos});if(tipo==='novo-afastamento')s.dados.afastamentos=[];return s;};
 const parte=s=>renderServicosDestinos(s).split('data-ate-parcial="substituta">')[1].split('</div>')[0];
 const novo={pessoa:'p1',inicio:'2027-03-12'};
 assert.match(parte(janelaDe(novo)),/Preencha as datas/);
 assert.match(parte(janelaDe({...novo,fim:'2027-03-20'})),/A substituição de Bruno, de 09\/03\/2027 a 20\/03\/2027, já cobre este afastamento neste setor\./);
 assert.match(parte(janelaDe({...novo,fim:'2027-03-21'})),/Deste jeito não dá para salvar\.[\s\S]*não cobre o período todo\. Mude as datas dela/);
 assert.match(parte(janelaDe({...novo,fim:'2027-03-20'},{impedimento:'BLOQUEIO_PESSOAL'})),/Deste jeito não dá para salvar\.[\s\S]*está sem efeito\. Use Trocar pessoa antes, e depois volte aqui\./);
 const livre=janelaDe({pessoa:'p1',inicio:'2027-04-01',fim:'2027-04-03',substituta:'p2'});assert.match(parte(livre),/name="substituta"[^>]*required/);assert.deepEqual(envio(livre)[1].substituicao,{id:'s2',pessoa_id:'p2',titular_chefia_id:'c1',inicio:inicioDoDia('2027-04-01'),fim:fimDoDia('2027-04-03')});
 // Uma escolha feita antes de mudar as datas não vai junto quando não cabe mais.
 assert.equal(envio(janelaDe({...novo,fim:'2027-03-20',substituta:'p2'}))[1].substituicao,null);assert.equal(parte(janelaDe({pessoa:'p2',inicio:'2027-03-12',fim:'2027-03-13'})),'','quem não é chefia não precisa');
 // O já gravado continua podendo diminuir; passar das datas dele pede a troca antes.
 const muda=campos=>parte(janelaDe(campos,{tipo:'editar-afastamento',impedimento:'BLOQUEIO_PESSOAL'}));
 assert.match(muda({}),/está sem efeito\. O afastamento continua registrado\. Para colocar outra pessoa, use Trocar pessoa\./);assert.match(muda({fim:'2027-03-13'}),/continua registrado/);assert.match(muda({fim:'2027-03-15'}),/Deste jeito não dá para salvar/);
});

// ---- Correção CHAMADOS-COR-1A03 ----
// Ana, com a primeira nomeação até 14/03 e a segunda a partir de 15/03. subs: as substituições de cada uma.
const comRenovacao=(subs=[],x={},papel='TITULAR')=>{const s=estado({janela:{tipo:'novo-afastamento',id:'a9',idSubstituicao:'s9',campos:{pessoa:'p1',inicio:'2027-03-12',fim:'2027-03-17'},...x}});s.dados.papel=papel;const c1=s.dados.chefias[0];
 s.dados.chefias=[{...c1,fim:fimDoDia('2027-03-14')},{...c1,id:'c2',inicio:inicioDoDia('2027-03-15'),situacao:'PROGRAMADA'},...subs.map(([chefia,pessoa,de,fim,y={}],i)=>({...SUBSTITUTA,id:'s'+(i+1),titular_chefia_id:chefia,pessoa,inicio:inicioDoDia(de),fim:fimDoDia(fim),situacao:'PROGRAMADA',...y}))];s.dados.afastamentos=[];return s;};
const aviso=s=>renderServicosDestinos(s).split('data-ate-parcial="substituta">')[1].split('data-ate-parcial="efeito"')[0].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
test('COR-1A03-01: a janela do afastamento olha todas as nomeações da pessoa e diz o período que falta e como acertar cada um',()=>{
 const b1=['c1','Bruno','2027-03-12','2027-03-14'],b2=['c2','Bruno','2027-03-15','2027-03-20'],sem={impedimento:'BLOQUEIO_PESSOAL'};
 // Falta uma só: a janela pede quem fica nela, com as datas, e manda junto. Vale para a primeira e para a segunda.
 for(const [subs,falta,ha,trecho] of [[[b2],'12/03/2027 a 14/03/2027','15/03/2027 a 17/03/2027',{titular_chefia_id:'c1',inicio:inicioDoDia('2027-03-12'),fim:fimDoDia('2027-03-14')}],[[b1],'15/03/2027 a 17/03/2027','12/03/2027 a 14/03/2027',{titular_chefia_id:'c2',inicio:inicioDoDia('2027-03-15'),fim:fimDoDia('2027-03-17')}]]){
  const s=comRenovacao(subs);s.janela.campos.substituta='p2';assert.ok(aviso(s).includes(`De ${falta}, ninguém substitui a chefia: escolha quem fica. De ${ha}, já há a substituição de Bruno.`),aviso(s));assert.match(renderServicosDestinos(s),/name="substituta"[^>]*required/);
  assert.ok(efeitos(renderServicosDestinos(s)).includes(`Bruno substitui a chefia de ${falta}.`));assert.deepEqual(envio(s)[1].substituicao,{id:'s9',pessoa_id:'p2',...trecho});}
 // Falta mais de uma coisa: nada de escolher uma pessoa e parecer resolvido. O envio também não leva a escolha antiga.
 for(const [subs,textos] of [
  [[],['De 12/03/2027 a 14/03/2027, ninguém substitui. Use Indicar substituição.','De 15/03/2027 a 17/03/2027, ninguém substitui. Use Indicar substituição.']],
  [[[...b2,sem]],['De 12/03/2027 a 14/03/2027, ninguém substitui. Use Indicar substituição.','De 15/03/2027 a 17/03/2027, a substituição de Bruno está sem efeito. Use Trocar pessoa.']],
  [[b1,[...b2,sem]],['De 15/03/2027 a 17/03/2027, a substituição de Bruno está sem efeito. Use Trocar pessoa.']],
  [[b1,['c2','Dora','2027-03-15','2027-03-16']],['De 15/03/2027 a 17/03/2027, a substituição de Dora não cobre o período todo. Use Mudar para acertar as datas.']],
 ]){const s=comRenovacao(subs);s.janela.campos.substituta='p2';const a=aviso(s);assert.match(a,/Deste jeito não dá para salvar\. O afastamento passa por 2 períodos de chefia, e cada um precisa de uma substituição que valha nele\. Acerte antes em Substituição da chefia e depois volte aqui:/);for(const x of textos)assert.ok(a.includes(x),x+' | '+a);assert.equal((renderServicosDestinos(s).split('data-ate-parcial="substituta">')[1].split('</div>')[0].match(/<li>/g)??[]).length,textos.length);assert.equal(envio(s)[1].substituicao,null);assert.doesNotMatch(efeitos(renderServicosDestinos(s)),/substitui a chefia/);}
 // As duas em ordem; e o afastamento que toca só uma delas.
 const certo=aviso(comRenovacao([b1,b2]));assert.match(certo,/passa por 2 períodos de chefia\. Neste setor, cada um já tem quem substitua: De 12\/03\/2027 a 14\/03\/2027, Bruno\. De 15\/03\/2027 a 17\/03\/2027, Bruno\./);assert.doesNotMatch(certo,/não dá para salvar/);
 const so=(subs,inicio,fim)=>aviso(comRenovacao(subs,{campos:{pessoa:'p1',inicio,fim}}));assert.match(so([b1],'2027-03-12','2027-03-14'),/já cobre este afastamento neste setor/);assert.match(so([b2],'2027-03-15','2027-03-17'),/já cobre este afastamento neste setor/);assert.match(so([b2],'2027-03-13','2027-03-14'),/Quem substitui na chefia/);
 // Já gravado e bloqueado depois: reduzir continua, ampliar não.
 const muda=fim=>{const s=comRenovacao([b1,[...b2,sem]],{tipo:'editar-afastamento',id:'a1',campos:{fim}});s.dados.afastamentos=[{...FORA,inicio:inicioDoDia('2027-03-12'),fim:fimDoDia('2027-03-17')}];return aviso(s);};assert.match(muda('2027-03-16'),/De 15\/03\/2027 a 16\/03\/2027, Bruno, hoje sem efeito\. O afastamento continua registrado\. Para colocar outra pessoa, use Trocar pessoa\./);assert.match(muda('2027-03-18'),/não dá para salvar/);
 // Quem substitui não indica: lê quem resolve.
 assert.match(aviso(comRenovacao([],{},'SUBSTITUTA')),/Quem acerta é a própria chefia ou a administração do portal/);
});
test('COR-1A03-01: a lista mostra quem está na chefia em cada nomeação, e a aba deixa a própria titular cuidar das duas',()=>{
 const s=comRenovacao([['c1','Bruno','2027-03-12','2027-03-14'],['c2','Dora','2027-03-15','2027-03-20',{impedimento:'BLOQUEIO_PESSOAL'}]]);s.janela=null;s.aba='afastamentos';s.dados.afastamentos=[{...FORA,fim:fimDoDia('2027-03-17')}];const linha=x=>renderServicosDestinos(x).split('data-afastamento="a1"')[1].split('</tr>')[0];
 assert.match(linha(s),/Na chefia, de 12\/03\/2027 a 14\/03\/2027: Bruno[\s\S]*Na chefia, de 15\/03\/2027 a 20\/03\/2027: Dora[\s\S]*Tem bloqueio/);assert.match(linha(s),/data-ate="trocar-substituicao"[^>]*aria-label="Trocar pessoa da substituição de Dora"/);assert.doesNotMatch(linha(s),/substituição de Bruno"/);
 s.dados.chefias=s.dados.chefias.filter(c=>c.papel==='TITULAR');assert.match(linha(s),/Na chefia: substituição já encerrada/);
 // Na aba, a data de início diz em qual nomeação a substituição fica.
 const nova=inicio=>comRenovacao([],{tipo:'nova-substituicao',campos:{pessoa:'p2',inicio,fim:'2027-03-16'}});for(const [inicio,chefia,texto] of [['2027-03-10','c1','a 14/03/2027'],['2027-03-14','c1','a 14/03/2027'],['2027-03-15','c2','desde 15/03/2027']]){const x=nova(inicio);x.aba='substituicao';assert.equal(envio(x)[1].titular_chefia_id,chefia,inicio);assert.match(efeitos(renderServicosDestinos(x)),new RegExp(`Vale na chefia [^,]*${texto}`));}
 assert.doesNotMatch(efeitos(renderServicosDestinos(estado({aba:'substituicao',janela:{tipo:'nova-substituicao',id:'x',campos:{}}}))),/Vale na chefia/,'com uma nomeação só, nada muda');
});
test('COR-1A03-02: a janela da troca, relida depois que a substituição começou, mostra e envia a troca de agora',()=>{
 const campos={pessoa:'p9',inicio:'2027-03-12',fim:'2027-03-18'},s=comTroca({situacao:'PROGRAMADA',inicio:inicioDoDia('2027-03-11')},{campos});s.dados.pessoas.push({id:'p9',nome:'Davi',edita:['TRT'],bloqueio:0});assert.equal(envio(s)[1].inicio,inicioDoDia('2027-03-12'));
 s.dados.agora=inicioDoDia('2027-03-11');s.dados.chefias.find(x=>x.id==='s1').situacao='EM_EXERCICIO';const html=renderServicosDestinos(s);
 assert.match(html,/A substituição já começou, então a troca vale a partir de agora/);assert.match(html.split('name="inicio"')[1].split('>')[0],/value="2027-03-11"[^>]*disabled/);assert.match(efeitos(html),/Bruno deixa a substituição agora\.[\s\S]*Davi substitui a chefia de agora a 18\/03\/2027\./);
 const [,dados,o]=envio(s);assert.deepEqual([dados.inicio,dados.fim],[null,fimDoDia('2027-03-18')]);for(const k of ['INICIO_JA_PASSOU','INICIO_RETROATIVO','AFASTAMENTO_DEPENDE'])assert.match(o.mensagens[k],/confirme de novo\.$/,k);assert.deepEqual(envio(comRenovacao())[2].mensagens,{},'só na troca');
});

// ---- Correção CHAMADOS-COR-1A04 ----
// O caminho inteiro, com o serviço e o banco, está em tests/banco/ate_confirmacao.test.mjs.
const recusar=(s,codigo,texto='Recusa do servidor.')=>{const [,dados,o]=envio(s);return depois=>{depois?.(s.dados);const r=o.aoRecusar({codigo,texto,dados,novoId:()=>'s99'});return {recado:r,substituta:s.janela.campos.substituta,id:s.janela.idSubstituicao};};};
test('AUD-1A04-01: "Ao salvar" diz sempre as datas da substituição, também quando é o afastamento inteiro, e o que já chegou vai como "a partir de agora"',()=>{
 const s=estado({janela:{tipo:'novo-afastamento',id:'a9',idSubstituicao:'s9',campos:{pessoa:'p1',inicio:'2027-03-12',fim:'2027-03-14',substituta:'p2'}}});assert.match(efeitos(renderServicosDestinos(s)),/Bruno substitui a chefia de 12\/03\/2027 a 14\/03\/2027\./);assert.deepEqual(envio(s)[1].substituicao,{id:'s9',pessoa_id:'p2',titular_chefia_id:'c1',inicio:inicioDoDia('2027-03-12'),fim:fimDoDia('2027-03-14')});
 for(const inicio of [undefined,'2027-03-10','2027-03-08']){s.janela.campos.inicio=inicio;assert.match(efeitos(renderServicosDestinos(s)),/Bruno substitui a chefia de 10\/03\/2027 a 14\/03\/2027\./);assert.equal(envio(s)[1].substituicao.inicio,null,String(inicio));}
});
test('AUD-1A04-01: ao mudar um afastamento, o que a pessoa não mexeu vai com o instante gravado, e não com o começo ou o fim do dia',()=>{
 const s=comTroca({},{tipo:'editar-afastamento',id:'a1',campos:{substituta:'p2'}});s.dados.chefias.pop();const [ini,fim]=['2027-03-12T14:30:00.000Z','2027-03-14T18:15:00.000Z'];s.dados.afastamentos=[{...FORA,substituicao_id:null,inicio:ini,fim}];
 let [,d]=envio(s);assert.deepEqual([d.inicio,d.fim,d.substituicao.inicio,d.substituicao.fim],[null,fim,ini,fim]);s.janela.campos.fim='2027-03-16';[,d]=envio(s);assert.deepEqual([d.fim,d.substituicao.inicio,d.substituicao.fim],[fimDoDia('2027-03-16'),ini,fimDoDia('2027-03-16')]);
});
test('AUD-1A04-01: na recusa, a escolha só fica se a nomeação, as datas e a pessoa continuam as mesmas; a explicação diz o que falta agora',()=>{
 const b2=['c2','Dora','2027-03-15','2027-03-20'],nova=()=>{const s=comRenovacao([b2]);s.janela.campos.substituta='p2';return s;};
 const igual=recusar(nova(),'COBERTURA_AFASTADA')();assert.deepEqual([igual.recado,igual.substituta,igual.id],[null,'p2','s99'],'nada mudou no trecho; a próxima tentativa usa outro id');
 // Um dia depois do começo, o trecho de 12 a 14 é o mesmo, a partir de agora.
 const andou=recusar(nova(),'COBERTURA_AFASTADA')(d=>{d.agora='2027-03-13T15:00:00.000Z';});assert.deepEqual([andou.recado,andou.substituta],[null,'p2']);
 const casos={
  'a cobertura mudou de lado':[d=>{d.chefias.pop();d.chefias.push({...SUBSTITUTA,id:'s8',titular_chefia_id:'c1',pessoa:'Davi',inicio:inicioDoDia('2027-03-12'),fim:fimDoDia('2027-03-14')});},/Agora falta quem fique na chefia de 15\/03\/2027 a 17\/03\/2027\. Escolha a pessoa e confirme de novo\.$/],
  'a primeira termina um dia antes':[d=>{d.chefias[0].fim=fimDoDia('2027-03-13');},/Agora falta quem fique na chefia de 12\/03\/2027 a 13\/03\/2027\./],
  'agora faltam as duas':[d=>{d.chefias.pop();},/Veja abaixo como ficou a chefia nestas datas e confirme de novo\.$/],
  'agora já há quem cubra tudo':[d=>{d.chefias.push({...SUBSTITUTA,id:'s8',titular_chefia_id:'c1',inicio:inicioDoDia('2027-03-12'),fim:fimDoDia('2027-03-14')});},/Veja abaixo como ficou a chefia nestas datas e confirme de novo\.$/],
  'a pessoa deixou a chefia':[d=>{d.chefias=[];},/Nestas datas, a pessoa não está mais na chefia deste setor\. Confira e confirme de novo\.$/],
 };
 for(const [caso,[mudar,texto]] of Object.entries(casos)){const x=recusar(nova(),'AFASTAMENTO_EXIGE_SUBSTITUICAO')(mudar);assert.ok(x.recado.startsWith('Nada foi salvo. O período a cobrir na chefia mudou enquanto esta janela estava aberta. A indicação de Bruno, de 12/03/2027 a 14/03/2027, não serve mais e foi retirada. '),caso+': '+x.recado);assert.match(x.recado,texto,caso);assert.equal(x.substituta,undefined,caso);}
 // Outro motivo do servidor continua dito, antes da explicação; quem perdeu o acesso sai da escolha.
 assert.match(recusar(nova(),'COBERTURA_AFASTADA','Quem cobre também tem afastamento nesse período.')(casos['a primeira termina um dia antes'][0]).recado,/^Quem cobre também tem afastamento nesse período\. O período a cobrir na chefia mudou/);
 for(const mudar of [d=>{d.pessoas[1].bloqueio=1;},d=>{d.pessoas[1].edita=[];},d=>{d.pessoas=d.pessoas.filter(p=>p.id!=='p2');}]){const x=recusar(nova(),'PESSOA_SEM_ACESSO','Pessoa sem acesso.')(mudar);assert.match(x.recado,/^Pessoa sem acesso\. A indicação de .+ foi retirada, porque a pessoa não pode mais substituir a chefia\. Escolha outra e confirme de novo\.$/);assert.equal(x.substituta,undefined);}
 // Sem indicação no pedido, ou com o registro já encerrado, a mensagem do servidor basta.
 assert.equal(recusar(comRenovacao([]),'AFASTAMENTO_EXIGE_SUBSTITUICAO')().recado,null);const some=comTroca({},{tipo:'editar-afastamento',id:'a1',campos:{substituta:'p2'}});some.dados.chefias.pop();some.dados.afastamentos=[{...FORA,substituicao_id:null}];assert.equal(recusar(some,'AFASTAMENTO_ENCERRADO')(d=>{d.afastamentos=[];}).recado,null);
});
test('AUD-1A04-01: sem conseguir reler, nenhuma frase diz que a lista foi atualizada; tela antiga lê que precisa recarregar',()=>{
 const daTroca=envio(comTroca({},{campos:{pessoa:'p9'}}))[2].mensagens;for(const [k,texto] of Object.entries({...MENSAGENS,...daTroca})){const x=semReleitura(texto);assert.doesNotMatch(x,/foi atualizada|\s\s|undefined/,k);assert.match(x,/Não foi possível atualizar a lista, então o que aparece aqui pode estar desatualizado\. .*Confirme de novo para tentar outra vez\.$/,k);}
 assert.match(MENSAGENS.TELA_DESATUALIZADA,/^Nada foi salvo\. .*Recarregue a página no navegador/);
});
test('Pendência da rodada 235: o que já começou mostra e envia o início gravado, no afastamento, na substituição e nas duas janelas de Cargos',()=>{
 const inicioDe=html=>{const x=html.split('name="inicio"')[1].split('>')[0];return [x.match(/value="([^"]*)"/)[1],/disabled/.test(x)];};
 const casos=[
  ['Mudar o afastamento',s=>s.dados.afastamentos[0],()=>comTroca({impedimento:null},{tipo:'editar-afastamento',id:'a1',campos:{inicio:'2027-03-13'}}),renderServicosDestinos,telaServicosDestinos,'2027-03-12',/Ana fica em afastamento de 12\/03\/2027 a 14\/03\/2027/],
  ['Mudar a substituição',s=>s.dados.chefias.at(-1),()=>comTroca({impedimento:null,situacao:'PROGRAMADA',inicio:inicioDoDia('2027-03-11')},{tipo:'editar-substituicao',id:'s1',campos:{inicio:'2027-03-13'}}),renderServicosDestinos,telaServicosDestinos,'2027-03-11',/de 11\/03\/2027 a 20\/03\/2027\. Termina sozinho/],
  ['Mudar a chefia',s=>s.dados.chefias[0],()=>({...telaCargos.inicial(),carregando:false,dados:{...DADOS_CARGOS,chefias:[{...CONFIG.chefias[0],unidade_id:'u1',nome:'Chefia fictícia',situacao:'PROGRAMADA',inicio:inicioDoDia('2027-03-11')}]},janela:{tipo:'editar-chefia',id:'c1',campos:{inicio:'2027-03-13'}}}),renderCargos,telaCargos,'2027-03-11',/Ana continua na chefia de GRAD, a partir de 11\/03\/2027/],
  ['Mudar o cadastro de parecerista',s=>s.dados.pareceristas[0],()=>({...telaCargos.inicial(),aba:'pareceristas',carregando:false,dados:{...DADOS_CARGOS,pareceristas:[{id:'r1',versao:1,orgao:'CG',pessoa_id:'p1',pessoa:'Ana',condicao:'TITULAR',titular_id:null,titular:null,afastada_inicio:null,afastada_fim:null,inicio:inicioDoDia('2027-03-11'),fim:fimDoDia('2027-06-30'),situacao:'PROGRAMADA'}]},janela:{tipo:'editar-parecerista',id:'r1',campos:{inicio:'2027-03-13'}}}),renderCargos,telaCargos,'2027-03-11',/de 11\/03\/2027 a 30\/06\/2027/],
 ];
 for(const [nome,linha,abrir,render,tela,gravado,previa] of casos){const s=abrir(),enviar=()=>{let d;tela.enviar({id:'ate-form'},{s,salvar:(_o,x)=>{d=x;}});return d;};
  assert.deepEqual(inicioDe(render(s)),['2027-03-13',false],nome);assert.equal(enviar().inicio,inicioDoDia('2027-03-13'),nome);
  linha(s).situacao='EM_EXERCICIO';const html=render(s);assert.deepEqual(inicioDe(html),[gravado,true],nome+': travado, com o gravado');assert.match(efeitos(html),previa,nome);assert.equal(enviar().inicio,null,nome+': o novo envio não insiste na data');assert.equal(s.janela.campos.inicio,'2027-03-13');}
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

test('CAR-R04: mestre em substituição mantém os comandos e o aviso, sem estendê-los à substituta comum',()=>{
 const s=estado({aba:'substituicao',meus:{mestre:1,cargos:[cargo(SUBSTITUTA)],setores:[]}});
 s.dados.papel='SUBSTITUTA';
 s.dados.chefias.push(SUBSTITUTA,{...SUBSTITUTA,id:'s2',inicio:inicioDoDia('2027-03-21'),fim:fimDoDia('2027-03-22'),situacao:'PROGRAMADA',impedimento:'BLOQUEIO_PESSOAL'});
 const html=renderServicosDestinos(s);
 assert.match(html,/Você está substituindo a chefia deste setor/);
 assert.match(html,/A substituição da chefia por Bruno está sem efeito/);
 for(const acao of ['nova','trocar','editar','encerrar'])assert.ok(html.includes('data-ate="'+acao+'-substituicao"'),acao);
 s.meus.mestre=0;
 assert.doesNotMatch(renderServicosDestinos(s),/data-ate="(nova|trocar|editar|encerrar)-substituicao"|A substituição da chefia por Bruno está sem efeito/);
});

test('AUD-1A05-02: a data troca a chefia, as opções e a nomeação enviada pelo mestre',()=>{
 const s=comRenovacao([],{tipo:'nova-substituicao',campos:{inicio:'2027-03-14',fim:'2027-03-16',pessoa:'p2'}});
 s.aba='substituicao';s.meus.mestre=1;
 Object.assign(s.dados.chefias[1],{pessoa_id:'p2',pessoa:'Bruno'});
 const opcoes=()=>renderServicosDestinos(s).split('name="pessoa"')[1].split('</select>')[0];
 assert.equal(envio(s)[1].titular_chefia_id,'c1');
 assert.match(opcoes(),/value="p2" selected/);
 s.janela.campos.inicio='2027-03-15';
 assert.equal(envio(s),undefined,'não envia a escolha que passou a ser a titular');
 assert.doesNotMatch(opcoes(),/value="p2"/,'a nova chefia não pode substituir a si mesma');
 assert.match(opcoes(),/value="p1"/);
 assert.match(renderServicosDestinos(s),/data-ate-parcial="indicacao"[^>]*>[\s\S]*Chefia: Bruno/);
 s.janela.campos.pessoa='p1';
 for(const papel of ['TITULAR','SUBSTITUTA','MESTRE']){
  s.dados.papel=papel;
  assert.equal(envio(s)[1].titular_chefia_id,'c2',papel);
 }
 s.meus.mestre=0;s.dados.papel='TITULAR';
 assert.equal(envio(s),undefined,'a titular comum não indica para outra pessoa');
 s.meus.mestre=1;s.dados.chefias[1].inicio=inicioDoDia('2027-03-16');
 assert.equal(envio(s),undefined,'não usa a titular anterior para preencher uma lacuna');
});
