import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validarExc,renderExc,disciplinasPendentes,disciplinasDoRascunho,DECLARACAO_EXC_EXIBIDA,LIMITE_DISCIPLINAS} from '../../src/modules/exclusao-disciplinas.js';
import {proximoPassoExc,renderFichaExc,rotaExc} from '../../src/ui/exc-gerenciador.js';
import {renderMeusPedidos} from '../../src/modules/meus-pedidos.js';
import {DECLARACAO} from '../../worker/banco/modulos/exc.mjs';
import {FORMULARIOS} from '../../shared/formularios-periodos.mjs';

const HAB=[{codigo:'4701',nome:'Bacharelado em Psicologia'}];
const d={nome_informado:'Aluna Fictícia',numero_usp_informado:'1234567',ingresso_ano:2024,habilitacoes:['4701'],concluira_curso:false,disciplinas:[{codigo:'PSA9001',turma:'01',nome:''}],observacoes:'',declarou:true};
const contexto={email:'aluna@exemplo.invalid',nome:'Aluna Fictícia',numero_usp:'1234567',aberto:1,encerra_em:'2027-03-10T23:59:00Z',habilitacoes:HAB,pendentes:[],pedidos:[]};

test('EXC: versão da declaração exibida e exigida pelo servidor coincidem',()=>assert.equal(DECLARACAO_EXC_EXIBIDA,DECLARACAO));
test('EXC: exclusão de disciplinas é formulário configurável do módulo exc',()=>assert.deepEqual(FORMULARIOS.find(f=>f.id==='exclusao-form'),{id:'exclusao-form',nome:'Exclusão de disciplinas',modulo:'exc',configuravel:true}));

test('EXC: validação de disciplinas (quantidade, código, turma, repetição e nome fora do catálogo)',()=>{
 assert.deepEqual(validarExc(d,2027),{});
 const com=extra=>validarExc({...d,...extra},2027);
 assert.ok(com({disciplinas:[]}).disciplinas);
 assert.ok(com({disciplinas:Array.from({length:LIMITE_DISCIPLINAS+1},(_,i)=>({codigo:'PSA900'+i,turma:'01'}))}).disciplinas);
 assert.ok(com({disciplinas:[{codigo:'P!',turma:'01'}]}).disciplinas);
 assert.ok(com({disciplinas:[{codigo:'PSA9001',turma:''}]}).disciplinas);
 assert.ok(com({disciplinas:[{codigo:'PSA9001',turma:'01'},{codigo:'PSA9001',turma:'02'}]}).disciplinas);
 // Código antigo e atual da mesma disciplina contam como repetição.
 const cat={OLD9002:{codigo:'PSA9002',encontrada:1},PSA9002:{codigo:'PSA9002',encontrada:1},XYZ123:{encontrada:0}};
 assert.ok(validarExc({...d,disciplinas:[{codigo:'OLD9002',turma:'01'},{codigo:'PSA9002',turma:'01'}]},2027,false,cat).disciplinas);
 assert.ok(validarExc({...d,disciplinas:[{codigo:'XYZ123',turma:'01',nome:''}]},2027,false,cat).disciplinas,'fora do catálogo exige nome');
 assert.deepEqual(validarExc({...d,disciplinas:[{codigo:'XYZ123',turma:'01',nome:'Disciplina de outra unidade'}]},2027,false,cat),{});
 for(const [campo,extra] of [['declarou',{declarou:false}],['habilitacoes',{habilitacoes:[]}],['concluira_curso',{concluira_curso:undefined}],['ingresso_ano',{ingresso_ano:2028}]])assert.ok(com(extra)[campo],campo);
 assert.deepEqual(disciplinasDoRascunho({disciplinas:[{codigo:' psa 9001 ',turma:' 01 '},{codigo:'',turma:'',nome:''}]}),[{codigo:'PSA9001',turma:'01',nome:''}]);
});

test('EXC: aviso de pendente só para a disciplina já pedida e formulário escapa dados',()=>{
 const c={...contexto,pendentes:['PSA9002']};
 assert.deepEqual(disciplinasPendentes([{codigo:'OLD9002'}],c,{OLD9002:{codigo:'PSA9002'}}),['PSA9002']);
 assert.ok(!renderExc({context:c,draft:d,catalogo:{}}).includes('data-exc-pendente'));
 const html=renderExc({context:c,draft:{...d,nome_informado:'<img src=x onerror=1>',disciplinas:[{codigo:'PSA9002',turma:'01'}]},catalogo:{}});
 assert.ok(html.includes('data-exc-pendente'));assert.ok(!html.includes('<img src=x'));
 assert.ok(html.includes('Bacharelado em Psicologia'));assert.ok(html.includes('fim do período de retificação'));
 const fechado=renderExc({context:{...contexto,aberto:0},draft:d,catalogo:{}});assert.ok(fechado.includes('está fechado no momento'));assert.ok(/<fieldset class="trt-fieldset" disabled/.test(fechado));
});

const ficha={id:'p',nome:'Aluna <b>',estado:'PENDENTE',identificacao:'CONFIRMADA',versao:1,habilitacoes:['Bacharelado'],avisos:[],eventos:[],notas:[],
 disciplinas:[{ordem:1,codigo:'PSA9001',nome:'Disciplina A',turma:'01',situacao:'PENDENTE',disciplina_id:'d1'},{ordem:2,codigo:'PSA9002',nome:'Disciplina B',turma:'02',situacao:'INDEFERIDA',motivo:'Fora do prazo <script>',decidida_em:'2027-03-01T12:00:00Z'}]};

test('Gerenciador EXC: decisão por disciplina, motivo escapado e próximo passo',()=>{
 const html=renderFichaExc({context:{editar:1},ficha,motivos:{}});
 assert.equal((html.match(/data-trt="excluir"/g)??[]).length,1,'só a pendente pode ser excluída');
 assert.ok(html.includes('data-trt="indeferir" data-ordem="1"'));assert.ok(html.includes('data-trt="reabrir" data-ordem="2"'));
 assert.ok(!html.includes('<script>'));assert.ok(!html.includes('Aluna <b>'));
 assert.match(proximoPassoExc(ficha).texto,/Falta decidir 1 disciplina/);
 const concluido={...ficha,estado:'CONCLUIDO',disciplinas:ficha.disciplinas.map(x=>({...x,situacao:'EXCLUIDA'}))};
 assert.ok(proximoPassoExc(concluido).botaoAviso);
 assert.equal(proximoPassoExc({...concluido,avisos:[{finalidade:'AVISO_CONCLUSAO',estado:'ENVIADO'}]}).nivel,'feito');
 const leitor=renderFichaExc({context:{editar:0},ficha,motivos:{}});
 assert.ok(!leitor.includes('data-trt="excluir"'));assert.ok(!leitor.includes('data-trt="reabrir"'));
 assert.equal(rotaExc('CONCLUIDO'),'#/servidor/gerenciador-exclusao?estado=CONCLUIDO');
});

test('Meus pedidos: exclusão mostra cada disciplina com a decisão e o motivo',()=>{
 const p={id:'p',tipo:'Exclusão de disciplinas',situacao:'Concluído',estado:'CONCLUIDO',recebido_em:'2027-03-01T12:00:00Z',alterado_em:'2027-03-02T12:00:00Z',eventos:[],
  disciplinas:[{codigo:'PSA9001',nome:'Disciplina A',turma:'01',situacao:'EXCLUIDA'},{codigo:'PSA9002',nome:'Disciplina B',turma:'02',situacao:'INDEFERIDA',motivo:'Turma <b>única</b>'}]};
 const html=renderMeusPedidos({context:{total:1,pedidos:[p],detalhe:p,atualizado_em:'2027-03-02T12:00:00Z'},pagina:0,filtro:''});
 assert.ok(html.includes('PSA9001'));assert.ok(html.includes('Excluída'));assert.ok(html.includes('Não excluída (indeferida). Motivo: Turma &lt;b&gt;única&lt;/b&gt;'));
 assert.ok(html.includes('exclusão de disciplinas'));
});

test('EXC: recibo avisa do e-mail de recibo do envio e do resultado depois',()=>{
 const html=renderExc({context:contexto,draft:d,catalogo:{},recibo:{id:'00000000-0000-4000-8000-000000000003',recebido_em:'2027-03-01T12:00:00Z'},disciplinasEnviadas:['PSA9001']});
 assert.ok(html.includes('Você receberá agora um e-mail de recibo e, depois, outro com o resultado de cada disciplina.'));
 assert.ok(!renderExc({context:{...contexto,ensaio:1},draft:d,catalogo:{},recibo:{id:'00000000-0000-4000-8000-000000000003',recebido_em:'2027-03-01T12:00:00Z'}}).includes('e-mail de recibo'),'no ensaio não há e-mail');
});
