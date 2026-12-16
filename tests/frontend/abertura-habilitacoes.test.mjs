import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validarHab,renderHab,programasPendentes,DECLARACAO_HAB_EXIBIDA} from '../../src/modules/abertura-habilitacoes.js';
import {proximoPassoHab,renderRelatorioHab,rotaHab,renderFilaHab} from '../../src/ui/hab-gerenciador.js';
import {tarefasAtendimento,novidadesAluno,totalPorModulo} from '../../src/ui/notificacoes.js';
import {DECLARACAO} from '../../worker/banco/modulos/hab.mjs';
import {FORMULARIOS} from '../../shared/formularios-periodos.mjs';

const PROGRAMAS=[{codigo:'BACHARELADO',nome:'Bacharelado em Psicologia'},{codigo:'LICENCIATURA',nome:'Licenciatura em Psicologia'}];
const d={nome_informado:'Aluna Fictícia',numero_usp_informado:'1234567',ingresso_ano:2024,realizou_trancamento:false,programas:['LICENCIATURA'],observacoes:'',declarou:true};
const contexto={email:'aluna@exemplo.invalid',nome:'Aluna Fictícia',numero_usp:'1234567',aberto:1,ano_atual:2026,programas:PROGRAMAS,pendentes:[],pedidos:[]};

test('HAB: versão da declaração exibida e exigida pelo servidor coincidem',()=>assert.equal(DECLARACAO_HAB_EXIBIDA,DECLARACAO));
test('HAB: abertura de habilitação é formulário configurável do módulo hab',()=>assert.deepEqual(FORMULARIOS.find(f=>f.id==='abertura-form'),{id:'abertura-form',nome:'Abertura de habilitação',modulo:'hab',configuravel:true}));

test('HAB: validação exige declaração, programa, resposta do trancamento e ano; observação é opcional',()=>{
 assert.deepEqual(validarHab(d,2026),{});
 for(const [campo,extra] of [['declarou',{declarou:false}],['programas',{programas:[]}],['realizou_trancamento',{realizou_trancamento:undefined}],['ingresso_ano',{ingresso_ano:2027}],['observacoes',{observacoes:'a'.repeat(2001)}]])assert.ok(validarHab({...d,...extra},2026)[campo],campo);
 assert.deepEqual(validarHab({...d,ingresso_ano:null},2026,true),{},'o ensaio do mestre aceita ingresso em branco');
});

test('HAB: aviso de pedido pendente aparece só para o programa marcado que já está pendente',()=>{
 const c={...contexto,pendentes:['LICENCIATURA']};
 assert.deepEqual(programasPendentes({programas:['BACHARELADO']},c),[]);assert.deepEqual(programasPendentes({programas:['BACHARELADO','LICENCIATURA']},c),['LICENCIATURA']);
 const sem=renderHab({context:c,draft:{...d,programas:['BACHARELADO']}});assert.ok(!sem.includes('data-hab-pendente'));
 const com=renderHab({context:c,draft:{...d,programas:['LICENCIATURA']}});assert.ok(com.includes('data-hab-pendente'));assert.ok(com.includes('Sei que já tenho um pedido pendente e quero enviar um novo mesmo assim.'));assert.ok(com.includes('Licenciatura em Psicologia'));
});

test('HAB: formulário traz os textos do anterior, escapa dados e o comprovante não inventa protocolo',()=>{
 const html=renderHab({context:{...contexto,pedidos:[{id:'00000000-0000-4000-8000-000000000001',situacao:'Pendente',recebido_em:'2026-11-30T12:00:00Z',programas:'BACHARELADO'}]},draft:{...d,nome_informado:'<img src=x onerror=1>'}});
 assert.ok(!html.includes('<img src=x'));assert.ok(html.includes('Declaro ter lido as informações da página inicial do formulário'));assert.ok(html.includes('Realizou trancamento total de matrícula em algum semestre?'));assert.ok(html.includes('codhab=100'));assert.ok(html.includes('codhab=200'));assert.ok(html.includes('Bacharelado em Psicologia'));
 const recibo=renderHab({context:contexto,draft:{},recibo:{id:'00000000-0000-4000-8000-000000000002',recebido_em:'2026-11-30T12:00:00Z'},programasEnviados:['BACHARELADO','LICENCIATURA']});
 assert.ok(recibo.includes('Identificador do pedido'));assert.ok(recibo.includes('Bacharelado em Psicologia e Licenciatura em Psicologia'));assert.ok(recibo.includes('10 dias úteis'));
});

test('Gerenciador HAB: histórico 2021–2022 é só consulta; reabrir avisa que a nova conclusão vale',()=>{
 const base={id:'p',nome:'Aluna',estado:'CONCLUIDO',identificacao:'CONFIRMADA',versao:2,programas:[{codigo:'LICENCIATURA',nome:'Licenciatura em Psicologia'}],avisos:[],eventos:[],notas:[]};
 const leitura=renderHab({context:{editar:1,total:1,pedidos:[]},filtro:'CONCLUIDO',pagina:0,ficha:{...base,somente_leitura:1,origem_planilha:'HISTORICO_2021_2022'}},'equipe');
 assert.ok(!leitura.includes('data-trt="mudar"'));assert.ok(!leitura.includes('name="nota_texto"'));assert.ok(!leitura.includes('data-modelo="ATENDIDO"'));assert.ok(leitura.includes('histórico 2021–2022'));assert.ok(!leitura.includes('name="decisao"'));
 const portal=renderHab({context:{editar:1,total:1,pedidos:[]},filtro:'CONCLUIDO',pagina:0,ficha:base},'equipe');
 assert.ok(portal.includes('Reabrir pedido'));assert.ok(portal.includes('a nova data passa a valer'));assert.ok(portal.includes('Avisar que a habilitação foi aberta'));
 // Revisão de UX (16/12/2026): a ficha abre sobreposta, com Notas e E-mails em abas; só a aba escolhida traz o conteúdo.
 // Pedido de 16/12/2026: sem aba Histórico, sem Referência e sem Origem na ficha.
 assert.ok(portal.includes('role="dialog"')&&portal.includes('data-ficha-arrastar')&&portal.includes('Abrir em janela separada'));
 for(const aba of ['notas','emails'])assert.ok(portal.includes(`data-ficha-aba="${aba}"`),aba);
 for(const fora of ['data-ficha-aba="historico"','data-ficha-aba="indeferir"','<dt>Referência</dt>','<dt>Origem</dt>','name="decisao"','data-trt="salvar"'])assert.ok(!portal.includes(fora),fora);
 assert.ok(portal.includes('name="nota_texto"'),'Notas é a aba inicial');assert.ok(portal.includes('aria-selected="true" tabindex="0" data-trt="aba" data-ficha-aba="notas"'));
 const emails=renderHab({context:{editar:1,total:1,pedidos:[]},filtro:'CONCLUIDO',pagina:0,ficha:base,abaFicha:'emails'},'equipe');
 assert.ok(!emails.includes('name="nota_texto"'),'só a aba escolhida traz o conteúdo');assert.ok(emails.includes('name="aviso_texto"'));
 assert.equal(proximoPassoHab(base).botaoAviso,true);
 assert.equal(proximoPassoHab({...base,avisos:[{finalidade:'AVISO_CONCLUSAO',estado:'CONCLUIDA'}]}).nivel,'feito');
 assert.equal(proximoPassoHab({...base,origem_planilha:'ATUAL'}).botaoAviso,undefined,'pedido importado não cobra aviso');
});

test('Gerenciador HAB: fechamento com Deferir ou Indeferir, aviso opcional e um Salvar (16/12/2026)',()=>{
 const f={id:'p',nome:'Aluna',estado:'PENDENTE',identificacao:'CONFIRMADA',versao:1,programas:[],avisos:[],eventos:[],notas:[]};
 const est=x=>({context:{editar:1,total:1,pedidos:[]},filtro:'PENDENTE',pagina:0,ficha:f,...x});
 const sem=renderHab(est({}),'equipe');
 assert.ok(sem.includes('name="decisao" value="DEFERIR"')&&sem.includes('name="decisao" value="INDEFERIR"'));
 assert.match(sem,/name="avisar_aluno" checked/);assert.ok(!sem.includes('name="indeferir_motivo"'),'motivo só com Indeferir');
 assert.match(sem,/data-trt="salvar" disabled/,'Salvar espera a decisão');assert.ok(!sem.includes('Registrar conclusão')&&!sem.includes('Atualizar pedido'));
 const ind=renderHab(est({decisao:'INDEFERIR',avisarAluno:false}),'equipe');
 assert.ok(ind.includes('name="indeferir_motivo"'));assert.ok(!/name="avisar_aluno" checked/.test(ind));assert.ok(!/data-trt="salvar" disabled/.test(ind));
 // Identificação pendente trava a decisão.
 assert.match(renderHab(est({decisao:'DEFERIR',ficha:{...f,identificacao:'PENDENTE'}}),'equipe'),/<fieldset class="ger-decisoes" disabled/);
 // Ensaio: sem e-mail.
 assert.match(renderHab(est({ficha:{...f,ensaio:1}}),'equipe'),/name="avisar_aluno"  disabled/);
 // Fila em cartões: o cartão inteiro abre o pedido.
 const fila=renderFilaHab({context:{total:1,pedidos:[{id:'p1',nome:'Aluna Fictícia',numero_usp:'1234567',email:'aluna@exemplo.invalid',programas:'Bacharelado em Psicologia',recebido_em:'2026-12-01T12:00:00Z',estado:'PENDENTE',identificacao:'CONFIRMADA'}]},filtro:'PENDENTE',pagina:0});
 assert.match(fila,/<button type="button" class="ger-cartao" data-trt="abrir" data-id="p1"/);assert.ok(fila.includes('aluna@exemplo.invalid')&&fila.includes('Nº USP 1234567'));assert.ok(!fila.includes('<table'));
});

test('Gerenciador HAB: relatório explica que a soma por programa pode passar do total',()=>{
 const html=renderRelatorioHab({relatorio:{total:2,pendentes:1,concluidos:1,indeferidos:0,por_programa:[{chave:'Bacharelado em Psicologia',total:2},{chave:'Licenciatura em Psicologia',total:1}],origens:{portal:1,planilha_atual:1,planilha_2021_2022:0}}});
 assert.ok(html.includes('a soma pode passar do total'));assert.ok(html.includes('Pedidos por programa'));assert.ok(html.includes('Planilha 2021–2022'));
});

test('Central HAB: tarefas próprias com rota do gerenciador de habilitações; aluno vê o título do serviço',()=>{
 const AGORA=Date.parse('2026-12-01T12:00:00Z');
 const t=tarefasAtendimento({servico:'HAB',pendentes:1,pendente_mais_antigo_em:'2026-11-30T12:00:00Z',concluidos_sem_aviso:1},{agora:AGORA});
 assert.equal(t[0].titulo,'1 pedido de abertura de habilitação aguarda atendimento');assert.equal(t[0].rota,rotaHab('PENDENTE'));assert.equal(t[0].modulo,'gerenciador-habilitacoes');assert.ok(t[0].id.startsWith('hab-'));
 assert.deepEqual(totalPorModulo([...t,...tarefasAtendimento({pendentes:2},{agora:AGORA})]),{'gerenciador-habilitacoes':2,'gerenciador-trancamento':2});
 const n=novidadesAluno({pedidos:[{id:'x',servico:'HAB',estado:'INDEFERIDO',alterado_em:'2026-11-30T12:00:00Z'}]},{agora:AGORA});
 assert.equal(n[0].titulo,'Seu pedido de abertura de habilitação foi indeferido');
});
