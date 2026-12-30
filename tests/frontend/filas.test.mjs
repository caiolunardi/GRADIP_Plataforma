// Chamados, etapa 1B: regras de apresentação das filas por pessoa, sem
// navegador. O que cada um alcança é decidido e testado no servidor
// (tests/banco/ate_*); aqui se confere que a tela diz e oferece o certo.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SERVICOS_DA_FILA,nomeDoServico,chaveDaLinha,destinoDaLinha,cartaoDoPedido,renderMinha,renderPainel,renderFilas,renderFaixaVerComo} from '../../src/ui/filas.js';
import {pedidoDaUrl,conferirSelecao} from '../../src/modules/filas.js';
import {operacaoDeMovimento,textoDoMovimento,mensagemDeMovimento,quemMexeu,criarMovimentos} from '../../src/modules/encaminhar.js';
import {faixaAtendimento,renderEncaminhar,renderHistorico} from '../../src/ui/encaminhar.js';
import {filas,verComo,definirFilas,definirVerComo,definirChaveDasFilas,extrasDaOperacao,podeAtenderPedido} from '../../src/modules/filas-estado.js';
import {criarChamados1a} from '../../src/modules/chamados-1a.js';
import {tarefasDaFila,tarefasDosEnvios,totalTarefas,itemTarefa} from '../../src/ui/notificacoes.js';
import {linhasDaPrevia,renderAnteriores} from '../../src/ui/anteriores.js';
import {filtroDaTela,MENSAGENS as DOS_ANTERIORES} from '../../src/modules/anteriores.js';
import {MENSAGENS,avisoDaEtapa} from '../../src/ui/ate.js';
import {renderCargos,telaCargos} from '../../src/modules/cargos.js';
import {executarLote} from '../../src/modules/diplomas.js';
import {renderMeusPedidos} from '../../src/modules/meus-pedidos.js';
import {resolveRoute} from '../../src/modules/routes.js';
import {ALCANCE} from '../../worker/banco/alcance-declaracoes.mjs';
import {montarCatalogo} from '../../worker/banco/catalogo.mjs';

const U=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`,AGORA=Date.parse('2027-03-01T12:00:00.000Z');
const linha=(n,mais={})=>({origem:'SOL',id:U(n),servico:'TRT',versao:0,nome:`Estudante ${n}`,numero_usp:`770${n}`,resumo:'',situacao:'FAZER',estado:'Pendente',recebido_em:'2027-02-20T12:00:00.000Z',encerrado_em:null,importado:0,desde:null,recado:null,...mais});
const limpar=t=>t.after(()=>{definirFilas(null);definirChaveDasFilas(false);});

test('todo serviço da fila tem nome e abre numa página que existe',()=>{
 assert.equal(Object.keys(SERVICOS_DA_FILA).length,11);
 for(const servico of Object.keys(SERVICOS_DA_FILA))for(const situacao of ['FAZER','ESPERA','CONCLUIDO']){
  const l=linha(1,{servico,origem:servico==='DIP'?'DIP':'SOL',situacao,tipo:'COL'}),{central,rota}=destinoDaLinha(l);assert.ok(central||rota,servico);
  assert.ok(rota.includes(l.id),`${servico}: ${rota}`);assert.equal(resolveRoute(rota,'servidor').canonical,rota,`${servico} ${situacao}`);
 }
 assert.equal(nomeDoServico('NOVO'),'NOVO');
});

test('o cartão não executa o que veio do pedido e só oferece o que a pessoa pode fazer',()=>{
 const html=cartaoDoPedido(linha(1,{nome:'<img src=x>',resumo:'<b>r</b>',recado:'<script>x</script>'}),{agora:AGORA,mover:'Transferir',marcar:true});
 assert.doesNotMatch(html,/<img|<b>r|<script/);assert.match(html,/draggable="true"/);assert.match(html,/Transferir o pedido de &lt;img/);assert.match(html,/Selecionar o pedido de/);
 const parado=cartaoDoPedido(linha(2),{agora:AGORA});assert.doesNotMatch(parado,/draggable="true"|data-fila="mover"|data-fila="marcar"/);
 assert.match(cartaoDoPedido(linha(3,{consulta_ate:'2027-03-11T03:00:00.000Z'}),{agora:AGORA}),/Só para consulta, até 10\/03\/2027/);
 assert.match(cartaoDoPedido(linha(4,{situacao:'ESPERA',estado:'Aguardando recibo'}),{agora:AGORA}),/Em espera: Aguardando recibo/);
});

const minha=(mais={})=>({pedidos:[linha(1,{sem_responsavel:false,desde:'2027-02-25T12:00:00.000Z'}),linha(2,{sem_responsavel:true})],total:2,fazer:2,espera:0,consulta:0,servicos:[{codigo:'TRT',nome:'x'}],chefia:0,...mais});
const base=(mais={})=>({ver:'minha',chefia:false,minha:minha(),painel:null,fila:null,pessoa:'LIVRE',setor:'g',filtro:{situacao:'FAZER',servico:'',termo:'',pagina:0},sel:new Map(),mudaram:new Set(),carregando:false,erro:'',...mais});
test('Minha fila: transferir só o que é da pessoa; em "Ver como", nada; "Só consulta" aparece quando há',()=>{
 const html=renderMinha(base(),AGORA);assert.equal(html.match(/data-fila="mover"/g).length,1,'pedido da equipe, sem dono, não se transfere');assert.match(html,/Com você desde 25\/02\/2027/);assert.match(html,/Da equipe: quem atender fica com ele/);assert.doesNotMatch(html,/Só consulta/);
 const vendo=renderMinha(base({vendo:{id:U(9),nome:'Bruno'}}),AGORA);assert.doesNotMatch(vendo,/data-fila="mover"|Com você/);assert.match(vendo,/Com esta pessoa desde/);
 assert.match(renderMinha(base({minha:minha({consulta:1})}),AGORA),/Só consulta <span[^>]*>1</);
 assert.match(renderMinha(base({minha:minha({pedidos:[],total:0,fazer:0})}),AGORA),/Tudo em dia[\s\S]*Nenhum pedido espera por você/);
 const busca=renderMinha(base({minha:minha({pedidos:[],total:0}),filtro:{situacao:'FAZER',servico:'',termo:'<x>',pagina:0}}),AGORA);assert.match(busca,/Nenhum pedido com "&lt;x&gt;" aqui/);assert.doesNotMatch(busca,/Tudo em dia/);
});

const n=(fazer,espera=0)=>({fazer,espera,mais_antigo:fazer?'2027-02-20T12:00:00.000Z':null});
const painel=(mais={})=>({setor:'g',sigla:'GRADIP',agora:'2027-03-01T12:00:00.000Z',setores:[{id:'g',sigla:'GRADIP',cargo:'TITULAR',cargo_ate:null,servicos:[{codigo:'TRT',nome:'x'}]}],sem_responsavel:n(2,1),pessoas:[{id:U(8),nome:'Bruno',eu:0,servicos:['TRT'],pendencias:n(3),ausente_ate:'2027-03-06T03:00:00.000Z',cobre:'Carla'},{id:U(9),nome:'Ana',eu:1,servicos:['TRT'],pendencias:n(0)}],...mais});
test('Painel do setor: sem responsável primeiro, "Comigo" depois, afastamento com cobertura e lote com o nome certo',()=>{
 const s=base({ver:'painel',chefia:true,painel:painel(),fila:{pedidos:[linha(1),linha(2)],total:2}}),html=renderPainel(s,AGORA);
 assert.deepEqual([...html.matchAll(/data-pessoa="([^"]+)"/g)].map(x=>x[1]),['LIVRE',U(9),U(8)]);assert.match(html,/Fora até 05\/03\/2027\. Cobertura: Carla/);assert.match(html,/Selecionar todos/);assert.equal(html.match(/>Atribuir</g).length,2);
 s.sel=new Map([[chaveDaLinha(linha(1)),linha(1)]]);const um=renderPainel(s,AGORA);assert.match(um,/1 selecionado/);assert.match(um,/Ficar comigo/);assert.doesNotMatch(um,/Deixar sem responsável/);
 s.pessoa=U(8);const dele=renderPainel(s,AGORA);assert.match(dele,/Fila de Bruno/);assert.match(dele,/Os pedidos novos vão para Carla/);assert.match(dele,/Deixar sem responsável/);assert.match(dele,/>Transferir</);assert.match(dele,/Concluídos/);
 const vendo=renderPainel({...s,vendo:{id:U(9),nome:'Ana'},sel:new Map()},AGORA);assert.doesNotMatch(vendo,/data-fila="(mover|marcar|todos)"/);
 const sub=renderPainel({...s,painel:painel({setores:[{id:'g',sigla:'GRADIP',cargo:'SUBSTITUTA',cargo_ate:'2027-03-11T03:00:00.000Z',servicos:[]}]})},AGORA);assert.match(sub,/em substituição à chefia de GRADIP até 10\/03\/2027/);
});
test('A página: quem só atende não vê outras visões; conta de setor recebe a explicação; a faixa do "Ver como" diz que é leitura',()=>{
 const html=renderFilas(base(),AGORA);assert.doesNotMatch(html,/data-fila="ver"|Ver como|Distribuição|Afastamentos/);
 const chefe=renderFilas(base({chefia:true}),AGORA);for(const v of ['painel','minha','anteriores'])assert.match(chefe,new RegExp(`data-ver="${v}"`));
 assert.match(renderFilas(base({semPessoa:true}),AGORA),/Entre com a sua conta pessoal/);
 assert.match(renderFilas(base({mestre:true,pessoasVerComo:[{id:U(8),nome:'Bruno',setor:'GRADIP',cargo:null}]}),AGORA),/<optgroup label="GRADIP"><option value="[^"]+" >Bruno/);
 assert.match(renderFaixaVerComo({nome:'<b>',setor:'G'}),/Vendo como &lt;b&gt;<\/strong> \(G\)\. Só leitura/);
});

test('o endereço só aceita visão, serviço e situação conhecidos',()=>{
 assert.deepEqual(pedidoDaUrl('#/servidor/central-notificacoes?ver=minha&servico=BUSP.FINANCEIRO&situacao=ESPERA'),{ver:'minha',servico:'BUSP.FINANCEIRO',situacao:'ESPERA',identificar:null});
 assert.deepEqual(pedidoDaUrl('#/x?ver=tudo&servico=<b>&situacao=OUTRA'),{ver:null,servico:'',situacao:'FAZER',identificar:null});
 // Conferir a identificação abre na própria fila, seja qual for o serviço do
 // pedido: quem confere pode não atender esse serviço.
 for(const tipo of ['COL','TRT','MIX'])assert.equal(destinoDaLinha(linha(1,{servico:'SOL.IDENTIFICACAO',tipo})).rota,'#/servidor/central-notificacoes?identificacao='+U(1));
 assert.equal(pedidoDaUrl('#/servidor/central-notificacoes?identificacao='+U(1)).identificar,U(1));assert.equal(pedidoDaUrl('#/servidor/central-notificacoes?identificacao=<b>').identificar,null);
});
test('depois da recusa, a tela separa o que mudou, o que saiu e o que continua igual',()=>{
 const itens=[linha(1),linha(2),linha(3)],r=conferirSelecao(itens,[linha(1),linha(2,{versao:1})]);
 assert.deepEqual([r.iguais.map(l=>l.id),r.mudaram.map(l=>l.versao),r.sairam.map(l=>l.id)],[[U(1)],[1],[U(3)]]);
});
test('a operação certa para cada movimento, com o mínimo de dados',()=>{
 const l=linha(1,{versao:3}),d={origem:'SOL',id:U(1),servico:'TRT',versao:3};
 assert.deepEqual(operacaoDeMovimento([l],U(8),{com:false}),['ATE.ITEM.ATRIBUIR',{...d,pessoa_id:U(8)}]);
 assert.deepEqual(operacaoDeMovimento([l],U(8),{com:true,recado:'  oi '}),['ATE.ITEM.TRANSFERIR',{...d,pessoa_id:U(8),recado:'oi'}]);
 assert.deepEqual(operacaoDeMovimento([l],null,{com:true}),['ATE.ITEM.DEVOLVER',d]);
 const [op,x]=operacaoDeMovimento([l,linha(2)],null,{com:true});assert.equal(op,'ATE.LOTE.MOVER');assert.equal(x.pessoa_id,null);assert.equal(x.itens.length,2);
 assert.equal(textoDoMovimento([l],U(8),{nome:'Bruno'}),'O pedido de Estudante 1 passou para Bruno.');assert.equal(textoDoMovimento([l,l],U(8),{eu:true}),'2 pedidos ficaram com você.');assert.equal(textoDoMovimento([l],null,{chefia:false}),'O pedido de Estudante 1 voltou para a chefia.');
});

test('duas pessoas no mesmo pedido: quem chegou depois lê quem mexeu e a que horas; sem alcance, a frase geral (C-01)',async()=>{
 const h={atual:{responsavel:'Bruno'},movimentos:[{autor:'Ana',autoridade:'CHEFIA',quando:'2027-03-01T17:32:00.000Z'}]};
 assert.equal(quemMexeu(h),'Ana mexeu neste pedido em 01/03/2027 às 14h32, e agora ele está com Bruno. Nada foi gravado.');assert.match(quemMexeu({atual:{},movimentos:[{autor:null,autoridade:'SISTEMA',quando:'2027-03-01T17:32:00.000Z'}]}),/^O portal mexeu .* sem responsável/);assert.equal(quemMexeu({movimentos:[]}),'');
 for(const [alcanca,frase] of [[true,/^Ana mexeu neste pedido/],[false,/^Alguém mexeu neste pedido/]]){const pedidas=[];
  const m=criarMovimentos({doc:null,api:{operacao:async o=>{pedidas.push(o);if(o==='ATE.ITEM.HISTORICO'&&alcanca)return {resultado:h};throw Object.assign(new Error('x'),{codigo:o==='ATE.ITEM.HISTORICO'?'PEDIDO_NAO_ENCONTRADO':'VERSAO_SUPERADA'});}}});
  const r=await m.mover([linha(1)],U(8),{com:true,nome:'Bruno'});assert.deepEqual([r.ok,r.codigo,pedidas],[false,'VERSAO_SUPERADA',['ATE.ITEM.TRANSFERIR','ATE.ITEM.HISTORICO']]);assert.match(r.erro,frase);}
});
test('lote dos diplomas: com um processo que passou para outra pessoa, nada é gravado e a lista diz qual (H-16, DPL-R08)',async()=>{
 const rodar=async(fora,falha)=>{const gravadas=[],item=id=>({id,nome:'E'+id,operacao:'COLACAO',resultado:'Aguardando',exec:'x'+id}),s={lote:[item(1),item(2),item(3)]};let cair=falha;
  const c={s,pintar:()=>{},consultar:async(o,{id})=>{if(id===cair){cair=null;throw Object.assign(new Error('rede'),{codigo:'TRANSPORTE'});}if(id===fora)throw Object.assign(new Error('x'),{codigo:'PEDIDO_NAO_ENCONTRADO'});return {processo:{versao:id}};},api:{operacao:async(o,d,exec)=>gravadas.push([o,d.id,d.versao,exec])}};
  await executarLote(c);if(falha){assert.deepEqual(gravadas,[]);assert.ok(s.lote.some(x=>x.incerto));await executarLote(c);}return {gravadas,resultados:s.lote.map(x=>x.resultado),busy:s.busy};};
 assert.deepEqual(await rodar(2),{gravadas:[],resultados:['Nada foi gravado.','Não está mais com você. Tire da seleção e tente de novo.','Nada foi gravado.'],busy:false});
 assert.deepEqual((await rodar(1,2)).gravadas,[],'a rede caiu no meio da conferência: continua sem gravar');
 const bom=await rodar(null,2);assert.deepEqual(bom.gravadas,[1,2,3].map(i=>['DIP.ALUNO.AVISAR',i,i,'x'+i]));assert.ok(bom.resultados.every(x=>/registrada na fila/.test(x)));
});

test('toda recusa das operações das filas tem uma frase própria',()=>{
 const cat=montarCatalogo(),item={origem:'SOL',id:U(1),servico:'TRT',versao:0,versao_pedido:1},dip={...item,origem:'DIP',servico:'DIP'},I={origem:'SOL',id:U(1),servico:'TRT',versao:0};
 const casos={'ATE.ITEM.ATRIBUIR':[{...I,pessoa_id:U(2)}],'ATE.ITEM.TRANSFERIR':[{...I,pessoa_id:U(2)}],'ATE.ITEM.DEVOLVER':[I],'ATE.ITEM.DESFAZER':[{execucao:U(3)}],'ATE.ITEM.HISTORICO':[{origem:'SOL',id:U(1),servico:'TRT'}],'ATE.DESTINO.LISTAR':[{servicos:['TRT']}],'ATE.LOTE.MOVER':[{itens:[I,{...I,id:U(4)}],pessoa_id:U(2)},{itens:[I,{...I,id:U(4)}],pessoa_id:null}],'ATE.ANTERIORES.ATRIBUIR':[{itens:[item],pessoa_id:U(2),finalidade:'CUIDAR'},{itens:[item],pessoa_id:U(2),finalidade:'CONSULTAR',consulta_ate:'2027-04-01'}],'ATE.DIPLOMAS.ATRIBUIR':[{itens:[dip],pessoa_id:U(2),finalidade:'CUIDAR'}],'ATE.ANTERIORES.RETIRAR':[{o_que:'RESPONSAVEL',itens:[{...I,versao:1}]},{o_que:'CONSULTA',itens:[{...I,versao:1,consulta:U(5)}]}],'ATE.VIRADA.GRAVAR':[{ligada:true,versao:0},{ligada:false,versao:1}],'ATE.FILA.MINHA':[{situacao:'FAZER'}],'ATE.PAINEL.CONSULTAR':[{}],'ATE.FILA.CONSULTAR':[{setor:U(6),pessoa_id:null,situacao:'FAZER'}],'ATE.NOVIDADE.CONSULTAR':[{}]};
 const motivos=new Set(['PEDIDO_NAO_ENCONTRADO','LOTE_GRANDE_DEMAIS','VER_COMO_SO_LEITURA','SESSAO_AUSENTE']);
 for(const [codigo,exemplos] of Object.entries(casos)){assert.equal(ALCANCE.get(codigo)?.tipo,'FILAS',codigo);const op=cat.get(codigo);for(const d of exemplos){assert.equal(op.validar(d),null,codigo+' '+JSON.stringify(op.validar(d)));for(const p of op.montar({dados:d,p:{}}).precondicao??[])motivos.add(p[1]);}}
 const SEM=mensagemDeMovimento({});assert.deepEqual([...motivos].filter(m=>mensagemDeMovimento({codigo:m})===SEM&&!MENSAGENS[m]&&!DOS_ANTERIORES[m]),[]);
});

test('janela de transferência: um clique no nome passa o pedido; não oferece a própria pessoa a quem já está com ele e escapa os nomes',()=>{
 const j={itens:[linha(1)],com:true,chefia:false,pessoas:[{id:U(1),nome:'Ana',eu:1},{id:U(2),nome:'<i>Bia</i>',eu:0,para_fazer:4,ausente_ate:'2027-03-06T03:00:00.000Z',cobre:'Caio'}],recado:''},html=renderEncaminhar(j);
 assert.doesNotMatch(html,/<i>Bia|\(você\)|type="radio"|type="submit"/);assert.match(html,/Fora até 05\/03\/2027, com cobertura de Caio\. O pedido espera a volta/);assert.match(html,/4 para fazer/);assert.match(html,/quem pediu não recebe aviso/);assert.match(html,/data-para="NINGUEM"[^>]*>Devolver à chefia/);
 assert.equal((html.match(/class="enc-pessoa" data-enc="para"/g)??[]).length,1);assert.doesNotMatch(html,/<details[^>]*open/);assert.match(renderEncaminhar({...j,recado:'oi'}),/<details[^>]*open/,'o recado escrito continua à vista');
 const gravando=renderEncaminhar({...j,para:U(2),busy:true});assert.equal((gravando.match(/data-enc="para"[^>]*disabled/g)??[]).length,2,'dois cliques não gravam duas vezes');assert.match(gravando,/Gravando…/);
 assert.match(renderEncaminhar({...j,pessoas:[],com:false}),/Ninguém mais do setor pode atender/);assert.doesNotMatch(renderEncaminhar({...j,com:false}),/NINGUEM/);
 const h=renderHistorico({nome:'X',historico:{atual:{responsavel:'Ana',setor:'GRADIP',desde:'2027-03-01T12:00:00.000Z'},movimentos:[{quando:'2027-03-01T12:00:00.000Z',texto:'Transferência',de:'Ana',para:'Bia',recado:'<u>',autor:null,autoridade:'SISTEMA'},{quando:'2027-03-01T12:00:00.000Z',texto:'Atribuição',de:null,para:'Ana',autor:null,autoridade:'CHEFIA',cargo:'SUBSTITUTA'}]}});
 assert.match(h,/de Ana para Bia/);assert.match(h,/<q>&lt;u&gt;<\/q>/);assert.match(h,/<small>Portal<\/small>/);assert.match(h,/Outro setor, em substituição à chefia/);
});
test('faixa na ficha: transferir para quem está com o pedido e para a chefia; consulta e equipe só leem a situação',()=>{
 const f=(autoridade,responsavel=null)=>faixaAtendimento({id:U(1),nome:'E',atendimento:{servico:'TRT',versao:2,autoridade,desde:'2027-03-01T12:00:00.000Z',responsavel}});
 assert.match(f('RESPONSAVEL',{id:U(2),nome:'Ana',eu:1}),/<strong>Com você<\/strong> desde 01\/03\/2027[\s\S]*data-enc="abrir"[\s\S]*data-versao="2"[\s\S]*>Transferir</);
 assert.match(f('CHEFIA'),/Sem responsável[\s\S]*>Atribuir</);assert.doesNotMatch(f('CONSULTA',{id:U(2),nome:'Ana',eu:0}),/data-enc="abrir"/);assert.match(f('EQUIPE'),/Quem atender fica com o pedido/);assert.doesNotMatch(f('EQUIPE'),/data-enc="abrir"/);
 assert.equal(faixaAtendimento({id:U(1)}),'','sem as filas, a ficha é a de hoje');
});

test('estado das filas: "Ver como" é só do mestre, vai em toda leitura de pedido e trava as edições',t=>{
 limpar(t);const bruno={id:U(8),nome:'Bruno',setor:'GRADIP'};
 definirFilas({ligada:true,chefia:true});definirVerComo(bruno);assert.equal(verComo(),null,'chefia não vê como outra pessoa');
 definirFilas({ligada:true,mestre:true,chefia:true});definirVerComo(bruno);assert.deepEqual(extrasDaOperacao('TRT.PEDIDOS.LISTAR'),{ver_como:U(8)});assert.deepEqual(extrasDaOperacao('ATE.CARGOS.MEUS'),{});
 assert.equal(podeAtenderPedido({editar:1}),false);definirVerComo(null);assert.equal(podeAtenderPedido({editar:1}),true);assert.equal(podeAtenderPedido({editar:0}),false);assert.equal(podeAtenderPedido({atendimento:{autoridade:'CONSULTA'}}),false);
 definirVerComo(bruno);definirFilas(null);assert.equal(verComo(),null,'desligar as filas encerra a visão');assert.deepEqual(filas(),{ligada:false,chefia:false,mestre:false,semPessoa:false});
});
test('ao entrar: sem a segunda chave nada é perguntado; com ela, a virada decide',async t=>{
 limpar(t);
 const rodar=async(contexto,responder,acesso={confirmada:1,pessoa_id:U(1)})=>{const pedidas=[];let mudou=0;definirFilas(null);const c=criarChamados1a({config:{api:'http://localhost/'},aoMudarFilas:()=>mudou++,fetchImpl:async()=>({ok:true,json:async()=>contexto}),cliente:{operacao:async o=>{pedidas.push(o);const r=responder(o);if(typeof r==='string')throw Object.assign(new Error(r),{codigo:r});return {resultado:r};}}});await c.verificar(acesso);return {pedidas,mudou,filas:filas()};};
 const meus={mestre:0,cargos:[{exerce:1}]},sim=o=>o==='ATE.CARGOS.MEUS'?meus:{marca:'x'};
 let r=await rodar({chamados_1a:'OBSERVACAO'},sim);assert.deepEqual(r.pedidas,['ATE.CARGOS.MEUS']);assert.equal(r.filas.ligada,false);assert.equal(r.mudou,0);
 r=await rodar({chamados_1a:'OBSERVACAO',chamados_1b:'LIGADA'},sim);assert.deepEqual(r.pedidas,['ATE.CARGOS.MEUS','ATE.NOVIDADE.CONSULTAR']);assert.deepEqual(r.filas,{ligada:true,chefia:true,mestre:false,semPessoa:false});
 r=await rodar({chamados_1a:'OBSERVACAO',chamados_1b:'LIGADA'},o=>o==='ATE.CARGOS.MEUS'?meus:'FILAS_DESLIGADAS');assert.equal(r.filas.ligada,false,'a virada não foi gravada');
 r=await rodar({chamados_1a:'OBSERVACAO',chamados_1b:'LIGADA'},o=>o==='ATE.CARGOS.MEUS'?meus:'PERFIL_SEM_OPERACAO',{confirmada:1});assert.deepEqual([r.pedidas,r.filas.ligada,r.filas.semPessoa],[['ATE.NOVIDADE.CONSULTAR'],true,true],'conta de setor');
});

test('avisos do perfil: um por serviço da própria fila e, para a chefia, os sem responsável primeiro',()=>{
 const t=tarefasDaFila({minha:{por_servico:[{servico:'TRT',fazer:2,mais_antigo:'2027-02-27T12:00:00.000Z'},{servico:'DIP',fazer:1}]},painel:{sem_responsavel:n(3)}},{agora:AGORA});
 assert.deepEqual(t.map(x=>[x.id,x.nivel,x.quantidade]),[['fila-livre','atencao',3],['fila-TRT','acao',2],['fila-DIP','acao',1]]);assert.match(t[1].titulo,/2 pedidos para você/);for(const x of t)assert.equal(resolveRoute(x.rota,'servidor').canonical,x.rota);
 // G-21: só a administração recebe sem_chefia preenchido.
 const semChefia=tarefasDaFila({minha:{por_servico:[],sem_chefia:['GRADIP']}});assert.deepEqual(semChefia.map(x=>[x.titulo,x.rota,x.pedidos]),[['GRADIP está sem chefia em exercício','#/servidor/cargos',0]]);
 assert.deepEqual(tarefasDaFila({minha:{por_servico:[]},painel:{sem_responsavel:n(0)}}),[]);assert.deepEqual(tarefasDaFila(),[]);
});

test('e-mails parados ou que não chegaram: aparecem no aviso e na Central, sem contar como pedido na fila',()=>{
 const envios={parado_desde:'2027-03-01T10:00:00.000Z',servicos:[{servico:'TRT',falhas:2,falhas_estado:'CONCLUIDO',sem_aviso:1},{servico:'MIX_EXC',falhas:1,falhas_estado:'PENDENTE',sem_aviso:0},{servico:'BUSP',falhas:0,falhas_estado:null,sem_aviso:1},{servico:'DIP',falhas:1,falhas_estado:'EM_ANDAMENTO',sem_aviso:0}],portal:3};
 const t=tarefasDosEnvios(envios,{agora:AGORA});
 assert.deepEqual(t.map(x=>x.id),['envio-parado','aviso-falhou-TRT','sem-aviso-TRT','aviso-falhou-MIX_EXC','sem-aviso-BUSP','aviso-falhou-DIP','envios-do-portal']);assert.equal(totalTarefas(t),0);
 assert.match(t[0].detalhe,/há 2 horas/);assert.match(t[1].titulo,/^2 pedidos com e-mail que não chegou: trancamento total$/);assert.match(t[2].titulo,/^1 pedido concluído sem aviso a quem pediu/);assert.match(t[4].titulo,/^1 cartão emitido sem aviso de retirada/);assert.match(t.at(-1).titulo,/^3 e-mails do portal não saíram nos últimos 7 dias$/);
 for(const x of t.filter(x=>x.rota))assert.equal(resolveRoute(x.rota,'servidor').canonical,x.rota,x.id);assert.match(t[1].rota,/estado=CONCLUIDO/);
 // Sem lugar para abrir, não vira link; com lugar, vira.
 assert.doesNotMatch(itemTarefa(t[0]),/<a |href/);assert.match(itemTarefa(t[1]),/<a href=/);
 // No aviso do perfil, o envio parado vem primeiro e o resto depois dos pedidos.
 assert.deepEqual(tarefasDaFila({minha:{por_servico:[{servico:'TRT',fazer:1}],envios}},{agora:AGORA}).map(x=>x.id).slice(0,3),['envio-parado','fila-TRT','aviso-falhou-TRT']);
 assert.deepEqual(tarefasDosEnvios(null),[]);assert.deepEqual(tarefasDosEnvios({parado_desde:null,servicos:[],portal:null}),[]);assert.deepEqual(tarefasDosEnvios({parado_desde:null,servicos:[],portal:0}),[]);
 const f=mais=>renderFilas({ver:'minha',chefia:false,minha:{pedidos:[],total:0,fazer:0,espera:0,consulta:0},filtro:{situacao:'FAZER',servico:'',termo:'',pagina:0},sel:new Map(),mudaram:new Set(),...mais},AGORA);
 assert.match(f({envios}),/aria-label="E-mails para conferir"[\s\S]*estão parados/);assert.doesNotMatch(f({}),/E-mails para conferir/);assert.doesNotMatch(f({envios,ver:'anteriores'}),/E-mails para conferir/);
});

test('Pedidos anteriores: a prévia diz quantos mudam, quem fica de fora e o que não muda',()=>{
 const p={quantidade:100,total:130,parte:100,finalidade:'CUIDAR',pessoa:{nome:'Bia'},por_servico:[{servico:'TRT',pedidos:100,abertos:0}],fora:[{motivo:'COM_RESPONSAVEL',pedidos:1}]};
 const l=linhasDaPrevia(p);assert.match(l[0],/100 pedidos passam a ter Bia como responsável/);assert.ok(l.some(x=>/1 pedido já tem responsável e fica como está/.test(x)));assert.ok(l.some(x=>/Vão os 100 mais antigos agora\. .*outros 30/.test(x)));assert.match(l.at(-1),/Ninguém recebe e-mail/);
 assert.match(linhasDaPrevia({...p,quantidade:1,total:1,finalidade:'CONSULTAR',fim:'2027-04-02T03:00:00.000Z',fora:[]})[0],/Bia poderá ler 1 pedido e os arquivos, sem alterar nada, até 01\/04\/2027/);
 assert.deepEqual(linhasDaPrevia({...p,quantidade:0,total:0,por_servico:[],fora:[]})[0],'Nenhum pedido muda com esta escolha.');
 const filtro={servico:'TRT',situacao:'ANDAMENTO',atribuicao:'SEM',origem:'',de:'2026-01-01',ate:'',etapa:'',termo:' ',pagina:2};
 assert.deepEqual(filtroDaTela({aba:'concluidos',filtro}),{aba:'PEDIDOS',servico:'TRT',situacao:'CONCLUIDOS',de:'2026-01-01'});assert.deepEqual(filtroDaTela({aba:'diplomas',colacao:'20271',filtro}),{aba:'DIPLOMAS',colacao:'20271',situacao:'ANDAMENTO'});
 const s={aba:'abertos',carregando:false,sel:new Map(),filtro,dados:{resumo:{formularios:[{servico:'TRT',abertos:2,mais_antigo:'2027-02-20T12:00:00.000Z',recebe:null}],servicos:[],colacoes:[]},lista:null}};
 assert.match(renderAnteriores(s,AGORA),/A equipe só os vê depois que você disser de quem são[\s\S]*Trancamento total[\s\S]*A chefia distribui[\s\S]*Escolher responsável/);
});

const servicos=[{codigo:'TRT',nome:'Trancamento total',setor:'GRADIP',pronto:1,aberto_a_equipe:0},{codigo:'BUSP.FINANCEIRO',nome:'x',setor:'CTBF',pronto:1,aberto_a_equipe:1}];
const virada=(mais={})=>({agora:'2027-03-01T12:00:00.000Z',ligada:0,versao:0,historico:[],servicos,abertos:[{servico:'TRT',fazer:4,espera:1,com_responsavel:2,sem_responsavel:3,mais_antigo:'2027-02-20T12:00:00.000Z'}],...mais});
const cargos=mais=>({...telaCargos.inicial(),carregando:false,aba:'filas',dados:{setores:[],chefias:[],pareceristas:[],autorizacoes:[],servicos:[],pessoas:[],orgaos:[],historico:[],agora:'2027-03-01T12:00:00.000Z'},...mais});
test('Cargos, aba "Filas por pessoa": só com a segunda chave; não liga com serviço sem chefia; diz o que muda antes de ligar e de voltar',t=>{
 limpar(t);assert.ok(!telaCargos.abas().some(([k])=>k==='filas'));assert.doesNotMatch(renderCargos(cargos({aba:'chefias'})),/Filas por pessoa/);
 definirChaveDasFilas(true);assert.ok(telaCargos.abas().some(([k])=>k==='filas'));
 const html=renderCargos(cargos({virada:virada()}));assert.match(html,/Filas desligadas/);assert.match(html,/data-ate="ligar-filas" >Ligar as filas/);assert.match(html,/Total: 5 nas filas, 3 sem responsável/);assert.match(html,/Qualquer pessoa do setor atende/);
 const falta=renderCargos(cargos({virada:virada({servicos:[{...servicos[0],pronto:0}]})}));assert.match(falta,/data-ate="ligar-filas" disabled/);assert.match(falta,/Antes de ligar, falta acertar: Trancamento total/);assert.match(falta,/Falta chefia/);
 const ligar=renderCargos(cargos({virada:virada(),janela:{tipo:'ligar-filas',campos:{}}}));assert.match(ligar,/O que já está aberto sem dono \(3 nas filas\) fica em/);assert.match(ligar,/Ligar agora/);
 const h=[{versao:1,ligada:1,quando:'2027-03-01T11:00:00.000Z',autor:'A',contagem:{TRT:{fazer:4,espera:1}}}],on=renderCargos(cargos({virada:virada({ligada:1,versao:1,historico:h})}));assert.match(on,/Filas ligadas desde 01\/03\/2027 às 08h00/);assert.match(on,/Voltar ao modo anterior/);assert.match(on,/<td data-rotulo="Nas filas naquela hora">5</);
 const voltar=renderCargos(cargos({virada:virada({ligada:1,versao:1,historico:h}),janela:{tipo:'voltar-filas',campos:{}}}));assert.match(voltar,/Nada se perde/);
 let enviado;const ctx={s:cargos({virada:virada({versao:4}),janela:{tipo:'ligar-filas',campos:{}}}),salvar:async(o,d)=>{enviado=[o,d];},api:{operacao:async()=>({resultado:virada()})},paint(){}};telaCargos.enviar(null,ctx);assert.deepEqual(enviado,['ATE.VIRADA.GRAVAR',{ligada:true,versao:4}]);
});
test('os textos das telas de cargo acompanham as filas ligadas',t=>{
 limpar(t);assert.match(avisoDaEtapa(),/Ninguém ganha nem perde acesso/);definirFilas({ligada:true,mestre:true});assert.match(avisoDaEtapa(),/o pedido novo vai para quem está escolhido aqui/);assert.doesNotMatch(avisoDaEtapa(),/Em observação/);
 assert.match(renderCargos(cargos({aba:'chefias'})),/Ela também vê e distribui todos os pedidos do setor/);
 const setores=renderCargos(cargos({aba:'servicos'}));assert.match(setores,/Os pedidos abertos vão junto: ficam com quem está/);definirFilas({ligada:false});assert.match(renderCargos(cargos({aba:'servicos'})),/Os pedidos continuam onde estão/);
});

test('Pedidos do aluno: "Com a equipe desde" só quando há data, sem nome de quem atende',()=>{
 const pedido={id:U(1),servico:'TRT',tipo:'Trancamento total',protocolo:'P1',situacao:'Em análise',estado:'PENDENTE',recebido_em:'2027-02-20T12:00:00.000Z'},s=p=>({aba:'ABERTA',pagina:0,context:{aba:'ABERTA',pedidos:[p],total:1,resumo:{total:1,abertos:1,encerrados:0}}});
 assert.doesNotMatch(renderMeusPedidos(s(pedido)),/Com a equipe/);const com={...pedido,com_equipe_desde:'2027-02-22T13:00:00.000Z'};assert.match(renderMeusPedidos(s(com)),/Com a equipe desde 22\/02\/2027</);
 const x=s(com);x.context.detalhe={...com,eventos:[]};assert.match(renderMeusPedidos(x),/<dt>Com a equipe desde<\/dt><dd>22\/02\/2027/);
});
