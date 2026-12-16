import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validarTrp,renderTrp,disciplinasPendentes,disciplinasDoRascunho,DECLARACAO_TRP_EXIBIDA,LIMITE_DISCIPLINAS} from '../../src/modules/trancamento-parcial.js';
import {proximoPassoTrp,renderFichaTrp,renderFilaTrp,rotaTrp} from '../../src/ui/trp-gerenciador.js';
import {decisoesParaSalvar,mensagemDoSalvar} from '../../src/ui/decisao-disciplinas.js';
import {renderMeusPedidos} from '../../src/modules/meus-pedidos.js';
import {DECLARACAO} from '../../worker/banco/modulos/trp.mjs';
import {FORMULARIOS} from '../../shared/formularios-periodos.mjs';

const d={nome_informado:'Aluna Fictícia',numero_usp_informado:'1234567',creditos:24,abaixo_minimo:false,concluira_curso:false,disciplinas:[{codigo:'PSA9001'}],justificativa:'',declarou:true};
const contexto={email:'aluna@exemplo.invalid',nome:'Aluna Fictícia',numero_usp:'1234567',aberto:1,abre_em:'2027-02-20T03:00:00Z',encerra_em:'2027-03-21T02:59:00Z',pendentes:[],pedidos:[]};

test('TRP: versão da declaração exibida e exigida pelo servidor coincidem',()=>assert.equal(DECLARACAO_TRP_EXIBIDA,DECLARACAO));
test('TRP: trancamento parcial é formulário configurável do módulo trp',()=>assert.deepEqual(FORMULARIOS.find(f=>f.id==='trancamento-parcial'),{id:'trancamento-parcial',nome:'Trancamento parcial',modulo:'trp',configuravel:true}));

test('TRP: validação de créditos, respostas, disciplinas e justificativa',()=>{
 assert.deepEqual(validarTrp(d),{});
 const com=extra=>validarTrp({...d,...extra});
 for(const creditos of [0,100,NaN])assert.ok(com({creditos}).creditos,String(creditos));
 assert.ok(com({abaixo_minimo:undefined}).abaixo_minimo);assert.ok(com({concluira_curso:undefined}).concluira_curso);
 assert.ok(com({disciplinas:[]}).disciplinas);
 assert.ok(com({disciplinas:Array.from({length:LIMITE_DISCIPLINAS+1},(_,i)=>({codigo:'PSA900'+i}))}).disciplinas);
 assert.ok(com({disciplinas:[{codigo:'PSA9001'},{codigo:'PSA9001'}]}).disciplinas);
 const cat={OLD9002:{codigo:'PSA9002',encontrada:1},PSA9002:{codigo:'PSA9002',encontrada:1},XYZ123:{encontrada:0}};
 assert.ok(validarTrp({...d,disciplinas:[{codigo:'OLD9002'},{codigo:'PSA9002'}]},cat).disciplinas,'código antigo e atual contam como repetição');
 assert.ok(validarTrp({...d,disciplinas:[{codigo:'XYZ123',nome:''}]},cat).disciplinas,'fora do catálogo exige nome');
 assert.ok(com({justificativa:'a'.repeat(4001)}).justificativa);assert.ok(com({declarou:false}).declarou);
 assert.deepEqual(disciplinasDoRascunho({disciplinas:[{codigo:' psa 9001 '},{codigo:'',nome:''}]}),[{codigo:'PSA9001',nome:''}]);
 assert.deepEqual(disciplinasPendentes([{codigo:'OLD9002'}],{pendentes:['PSA9002']},{OLD9002:{codigo:'PSA9002'}}),['PSA9002']);
});

test('TRP: formulário traz os textos do anterior com as datas da janela e escapa dados',()=>{
 const html=renderTrp({context:{...contexto,pendentes:['PSA9001']},draft:{...d,nome_informado:'<img src=x onerror=1>'},catalogo:{}});
 assert.ok(!html.includes('<img src=x'));
 for(const t of ['FORMULÁRIO VÁLIDO SOMENTE PARA ALUNOS(AS) DO INSTITUTO DE PSICOLOGIA DA USP','Caso tranque matrícula em optativas livres e eletivas','esta ação é irreversível','Após o trancamento, você ficará com menos de 12 créditos-aula?','As disciplinas serão trancadas na ordem de preferência indicada abaixo.','0 de 4.000 caracteres','Regimento Geral da USP','1ª preferência'])assert.ok(html.includes(t),t);
 assert.ok(html.includes('entre os dias 20/02/2027 e 20/03/2027'));assert.ok(html.includes('até às 23h59 do dia 20/03/2027'));
 assert.ok(html.includes('data-trp-pendente'),'aviso de disciplina já pedida (pedido novo continua permitido)');
 const fechado=renderTrp({context:{...contexto,aberto:0},draft:d,catalogo:{}});assert.ok(fechado.includes('não está disponível no momento'));assert.ok(/<fieldset class="trt-fieldset" disabled/.test(fechado));
 const recibo=renderTrp({context:contexto,draft:{},catalogo:{},recibo:{id:'00000000-0000-4000-8000-000000000003',recebido_em:'2027-03-01T12:00:00Z'},disciplinasEnviadas:['PSA9002','PSA9001']});
 assert.ok(recibo.includes('Pedido enviado com sucesso'));assert.ok(recibo.includes('PSA9002, PSA9001'));assert.ok(recibo.includes('e-mail de recibo'));
});

const ficha={id:'p',nome:'Aluna <b>',estado:'PENDENTE',identificacao:'CONFIRMADA',versao:1,creditos:24,abaixo_minimo:0,concluira_curso:1,justificativa:'Motivo <script>',avisos:[],eventos:[],notas:[],
 disciplinas:[{ordem:1,codigo:'PSA9001',nome:'Disciplina A',situacao:'PENDENTE',disciplina_id:'d1'},{ordem:2,codigo:'PSA9002',nome:'Disciplina B',situacao:'INDEFERIDA',motivo:'Ficaria abaixo de 12 <script>',decidida_em:'2027-03-01T12:00:00Z'}]};

test('Gerenciador TRP compacto (16/12/2026): cartões, decisão de cada disciplina num Salvar, aviso opcional e motivo escapado',()=>{
 const html=renderFichaTrp({context:{editar:1},ficha,motivos:{},decisoes:{}});
 assert.ok(html.includes('data-ficha-modal'));assert.ok(!html.includes('Referência'));assert.ok(!html.includes('Histórico do atendimento'));assert.ok(!html.includes('>Origem<'));
 assert.equal((html.match(/name="decisao_1"/g)??[]).length,2,'Trancar ou Indeferir só na pendente');assert.ok(!html.includes('name="decisao_2"'));
 assert.ok(html.includes('>Trancar</strong>'));assert.ok(html.includes('data-trt="reabrir" data-ordem="2"'));
 assert.match(html,/data-trt="salvar"[^>]*disabled/,'Salvar só com alguma decisão marcada');
 assert.match(html,/name="avisar_aluno"[^>]*disabled/,'aviso só com todas as pendentes marcadas');
 assert.ok(html.includes('role="tab"')&&html.includes('>Notas')&&html.includes('>E-mails'));
 assert.ok(html.includes('1ª preferência'));assert.ok(html.includes('Créditos-aula matriculados'));assert.ok(html.includes('Justificativa do aluno'));
 assert.ok(!html.includes('<script>'));assert.ok(!html.includes('Aluna <b>'));
 const marcada=renderFichaTrp({context:{editar:1},ficha,motivos:{1:'Turma <b>cheia</b>'},decisoes:{1:'INDEFERIDA'}});
 assert.ok(marcada.includes('name="motivo" data-ordem="1"'));assert.ok(marcada.includes('Turma &lt;b&gt;cheia&lt;/b&gt;'));
 assert.doesNotMatch(marcada,/data-trt="salvar"[^>]*disabled/);assert.match(marcada,/name="avisar_aluno" checked/);
 assert.match(decisoesParaSalvar({decisoes:{}},ficha).erro,/pelo menos uma disciplina/);
 assert.match(decisoesParaSalvar({decisoes:{1:'INDEFERIDA'},motivos:{1:'curto'}},ficha).erro,/PSA9001/);
 const lote=decisoesParaSalvar({decisoes:{1:'INDEFERIDA'},motivos:{1:'  Turma sem vaga no semestre  '},avisarAluno:false},ficha);
 assert.deepEqual(lote,{todas:true,restam:0,avisar:false,decisoes:[{ordem:1,decisao:'INDEFERIDA',motivo:'Turma sem vaga no semestre'}]});
 assert.equal(mensagemDoSalvar(lote,false),'Pedido concluído. O aluno não foi avisado por e-mail.');
 const duas={...ficha,disciplinas:ficha.disciplinas.map(x=>({...x,situacao:'PENDENTE',motivo:null}))};
 const parte=decisoesParaSalvar({decisoes:{2:'TRANCADA'}},duas);assert.deepEqual(parte,{todas:false,restam:1,avisar:false,decisoes:[{ordem:2,decisao:'TRANCADA'}]});
 assert.equal(mensagemDoSalvar(parte,false),'1 disciplina registrada. Falta decidir 1 disciplina.');
 assert.equal(decisoesParaSalvar({decisoes:{1:'TRANCADA',2:'TRANCADA'}},duas).avisar,true);
 assert.match(proximoPassoTrp(ficha).texto,/Falta decidir 1 disciplina/);
 const concluido={...ficha,estado:'CONCLUIDO',disciplinas:ficha.disciplinas.map(x=>({...x,situacao:'TRANCADA'}))};
 assert.ok(proximoPassoTrp(concluido).botaoAviso);
 assert.equal(proximoPassoTrp({...concluido,avisos:[{finalidade:'AVISO_CONCLUSAO',estado:'ENVIADO'}]}).nivel,'feito');
 const leitor=renderFichaTrp({context:{editar:0},ficha,motivos:{}});
 assert.ok(!leitor.includes('name="decisao_1"'));assert.ok(!leitor.includes('data-trt="reabrir"'));assert.ok(!leitor.includes('data-trt="salvar"'));
 const fila=renderFilaTrp({filtro:'PENDENTE',context:{total:1,pedidos:[{id:'00000000-0000-4000-8000-000000000001',nome:'Aluna <i>',numero_usp:'123',email:'a@exemplo.invalid',estado:'PENDENTE',identificacao:'CONFIRMADA',disciplinas:'PSA9001, PSA9002',itens:2,pendentes:1,indeferidas:1,recebido_em:'2027-03-01T12:00:00Z'}]}});
 assert.ok(fila.includes('class="ger-cartao"'));assert.ok(fila.includes('PSA9001, PSA9002 · 1 de 2 a decidir'));assert.ok(fila.includes('a@exemplo.invalid'));assert.ok(!fila.includes('Aluna <i>'));
 assert.equal(rotaTrp('CONCLUIDO'),'#/servidor/gerenciador-trancamento-parcial?estado=CONCLUIDO');
});

test('Meus pedidos: trancamento parcial mostra cada disciplina com a decisão',()=>{
 const p={id:'p',servico:'TRP',tipo:'Trancamento parcial de matrícula',situacao:'Concluído',estado:'CONCLUIDO',recebido_em:'2027-03-01T12:00:00Z',alterado_em:'2027-03-02T12:00:00Z',eventos:[],
  disciplinas:[{codigo:'PSA9001',nome:'Disciplina A',situacao:'TRANCADA'},{codigo:'PSA9002',nome:'Disciplina B',situacao:'INDEFERIDA',motivo:'Menos de 12 créditos.'}]};
 const html=renderMeusPedidos({context:{total:1,pedidos:[p],detalhe:p,atualizado_em:'2027-03-02T12:00:00Z'},pagina:0,filtro:''});
 assert.ok(html.includes('PSA9001</strong> - Disciplina A: Trancada'));assert.ok(html.includes('Não trancada (indeferida). Motivo: Menos de 12 créditos.'));assert.ok(!html.includes('turma'));
});
