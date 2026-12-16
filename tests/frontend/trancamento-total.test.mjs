import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validarTrt,criarClienteTrt,renderTrt,DECLARACAO_EXIBIDA} from '../../src/modules/trancamento-total.js';
import {DECLARACAO} from '../../worker/banco/modulos/trt.mjs';
import {validarPeriodoTrt,limitesPeriodoTrt} from '../../shared/trt-filtros.mjs';
const d={nome_informado:'Aluna Fictícia',numero_usp_informado:'1234567',ingresso_ano:2024,email_contato:'aluna@exemplo.invalid',confirmou:true,justificativa:''};
test('TRT: versão de consentimento exibida e versão exigida pelo servidor coincidem neste candidato',()=>assert.equal(DECLARACAO_EXIBIDA,DECLARACAO));
test('TRT: validação exige dados e confirmação sem obrigar justificativa',()=>{assert.deepEqual(validarTrt(d,2026),{});assert.ok(validarTrt({...d,confirmou:false},2026).confirmou);assert.ok(validarTrt({...d,ingresso_ano:2027},2026).ingresso_ano);assert.ok(validarTrt({...d,justificativa:'a'.repeat(4001)},2026).justificativa);});
test('TRT: cliente usa cookie HttpOnly, JSON e proteção de origem; mesma intenção mantém as referências',async()=>{const calls=[];let n=0;const client=criarClienteTrt('https://banco.exemplo.invalid',{novoId:()=>String(++n),fetchImpl:async(url,init)=>{calls.push({url,...init});return new Response(JSON.stringify({resposta:'SUCESSO',resultado:{id:'2'}}));}});const i=client.intencao(d);await client.operacao('TRT.PEDIDO.ENVIAR',i.dados,i.execucao_id);await client.operacao('TRT.PEDIDO.ENVIAR',i.dados,i.execucao_id);assert.equal(calls[0].credentials,'include');assert.equal(calls[0].headers['x-gradip-requisicao'],'1');assert.equal(calls[0].body,calls[1].body);assert.equal('authorization' in calls[0].headers,false);});
test('TRT: perda de transporte e erro 5xx ficam inconclusivos para repetição segura',async()=>{for(const fetchImpl of [async()=>{throw Error('offline');},async()=>new Response('{}',{status:503})]){const c=criarClienteTrt('https://banco.exemplo.invalid',{fetchImpl});await assert.rejects(()=>c.operacao('TRT.PEDIDO.ENVIAR',{}),e=>e.codigo==='TRANSPORTE');}});
test('TRT: endpoints inseguros, credenciais e parâmetros na configuração são recusados',()=>{for(const base of ['http://banco.exemplo.invalid','https://user:pass@banco.exemplo.invalid','https://banco.exemplo.invalid/?x=1'])assert.throws(()=>criarClienteTrt(base));});
test('TRT: página escapa dados e justificativa; comprovante não inventa protocolo nem repete texto restrito',()=>{const state={context:{email:'teste@exemplo.invalid',aberto:1,ano_atual:2026,pedidos:[]},draft:{...d,nome_informado:'<img src=x onerror=alert(1)>',justificativa:'<script>restrito</script>'}};const html=renderTrt(state);assert.ok(!html.includes('<script>restrito'));assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('id="demo-form"'));const receipt=renderTrt({...state,recibo:{id:'referencia-real',recebido_em:'2026-11-28T12:00:00.000Z'}});assert.ok(receipt.includes('Identificador do pedido'));assert.ok(receipt.includes('referencia-real'));assert.ok(!receipt.includes('restrito'));});

test('Fila TRT: período valida o calendário e inclui o fim do dia de Brasília',()=>{
 for(const [de,ate] of [['2027-02-29',''],['','2027-04-31'],['2027-03-02','2027-03-01'],[null,''],['2027-01-01T00:00','']])assert.ok(validarPeriodoTrt(de,ate));
 assert.equal(validarPeriodoTrt('2028-02-29','2028-02-29'),null);assert.equal(validarPeriodoTrt('',''),null);
 assert.deepEqual(limitesPeriodoTrt('2027-12-31','2027-12-31'),{inicio:'2027-12-31T03:00:00.000Z',fim:'2028-01-01T03:00:00.000Z'});
});

test('Fila TRT: filtros escapam conteúdo; leitura não oferece alteração; ficha sem Referência nem Histórico (16/12/2026)',()=>{
 const estado={filtro:'CONCLUIDO',pagina:1,termo:'<script>busca</script>',recebido_de:'2026-11-01',recebido_ate:'2026-11-29',context:{total:51,editar:0,pedidos:[{id:'pedido-real',nome:'<svg onload=1>',numero_usp:'00001',identificacao:'CONFIRMADA',estado:'CONCLUIDO',concluido_em:'2026-11-29T03:00:00.000Z'}]},ficha:{id:'pedido-real',protocolo:'TT-9',estado:'CONCLUIDO',identificacao:'CONFIRMADA',nome:'Pessoa',eventos_total:102,eventos:[{rotulo:'Pedido reaberto',responsavel:'<img src=x>'}]}};
 const html=renderTrt(estado,'equipe');assert.ok(html.includes('value="CONCLUIDO" selected'));assert.ok(html.includes('value="2026-11-01"'));assert.ok(html.includes('página 2'));assert.ok(html.includes('concluído em 29/11/2026'));
 for(const tag of ['<script>busca','<svg onload','<img src=x>'])assert.ok(!html.includes(tag));assert.ok(!html.includes('data-trt="mudar"'));assert.ok(!html.includes('data-trt="salvar"'));assert.ok(html.includes('name="termo"'));
 assert.ok(html.includes('role="dialog"'));assert.ok(html.includes('data-trt="voltar" >Fechar'));assert.ok(!html.includes('Referência'));assert.ok(!html.includes('TT-9'));assert.ok(!html.includes('Histórico do atendimento'));
});

test('Fila TRT: busca em andamento e falha não apresentam resultados antigos como atuais',()=>{
 const state={filtro:'PENDENTE',pagina:0,context:{total:1,pedidos:[{id:'referencia-antiga',nome:'Resultado antigo'}]}};
 for(const extra of [{buscando:true},{erroBusca:'Período inválido'}]){const html=renderTrt({...state,...extra},'equipe');assert.ok(!html.includes('Resultado antigo'));assert.ok(!html.includes('referencia-antiga'));}
});

test('Gerenciador TRT (B1): aba E-mails só fora do ensaio e com edição; aviso de atendimento só com o pedido concluído; texto escapado',()=>{
 const ficha={id:'p1',estado:'PENDENTE',versao:2,identificacao:'CONFIRMADA',nome:'Pessoa',eventos:[],avisos:[{finalidade:'AVISO',criado_em:'2026-11-30T12:00:00.000Z',estado:'CONCLUIDA'}]};
 const base={filtro:'PENDENTE',pagina:0,context:{total:0,editar:1,pedidos:[]},avisoTexto:'<img src=x onerror=1>',abaFicha:'emails'};
 const html=renderTrt({...base,ficha},'equipe');
 assert.ok(html.includes('data-ficha-aba="emails"'));assert.ok(html.includes('Mensagem da equipe'));assert.ok(html.includes('Enviado'));assert.ok(!html.includes('<img src=x'));
 assert.doesNotMatch(html,/data-modelo="ATENDIDO"/);
 const concluido=renderTrt({...base,ficha:{...ficha,estado:'CONCLUIDO'},reenvio:'ATENDIDO'},'equipe');assert.doesNotMatch(concluido,/data-modelo="ATENDIDO" disabled/);assert.ok(concluido.includes('Confirmar novo aviso de atendimento'));
 assert.ok(!renderTrt({...base,ficha:{...ficha,ensaio:1}},'equipe').includes('data-ficha-aba="emails"'));
 assert.ok(!renderTrt({...base,context:{...base.context,editar:0},ficha},'equipe').includes('data-ficha-aba="emails"'));
});

test('Gerenciador TRT (B1): relatórios com totais e tabelas, mês no formato brasileiro',()=>{
 const base={filtro:'PENDENTE',pagina:0,context:{total:0,editar:1,pedidos:[]}};
 assert.ok(renderTrt(base,'equipe').includes('Gerar relatórios'));
 const html=renderTrt({...base,relatorio:{ensaio:0,total:3,pendentes:1,concluidos:2,por_ingresso:[{chave:'2024',total:2},{chave:'<b>x</b>',total:1}],por_ano:[{chave:'2026',total:3}],por_mes:[{chave:'2026-11',total:3}]}},'equipe');
 assert.ok(html.includes('Atualizar relatórios'));assert.ok(html.includes('Pedidos por ano de ingresso'));assert.ok(html.includes('11/2026'));assert.ok(!html.includes('<b>x</b>'));assert.ok(!html.includes('pedidos de ensaio entram'));
});

test('Gerenciador TRT: fechamento com Deferir ou Indeferir, aviso opcional e um Salvar (16/12/2026); motivo escapado e visível depois',()=>{
 const ficha={id:'p1',estado:'PENDENTE',versao:2,identificacao:'CONFIRMADA',nome:'Pessoa',email:'aluna@exemplo.invalid',email_contato:'outra@exemplo.invalid',eventos:[],avisos:[]};
 const base={filtro:'PENDENTE',pagina:0,context:{total:0,editar:1,pedidos:[]},motivoIndeferimento:'<img src=x onerror=1>'};
 const html=renderTrt({...base,ficha},'equipe');
 assert.ok(html.includes('>Atendimento</h3>'));assert.match(html,/name="decisao" value="DEFERIR"/);assert.match(html,/name="decisao" value="INDEFERIR"/);assert.match(html,/name="avisar_aluno" checked/);
 assert.match(html,/data-trt="salvar" disabled/);assert.ok(!html.includes('Motivo do indeferimento'));assert.ok(html.includes('E-mail de contato'));
 const indeferir=renderTrt({...base,ficha,decisao:'INDEFERIR'},'equipe');assert.ok(indeferir.includes('Motivo do indeferimento'));assert.ok(!indeferir.includes('<img src=x'));assert.match(indeferir,/data-trt="salvar" >/);assert.ok(indeferir.includes('O aluno recebe o e-mail com o motivo'));
 assert.ok(renderTrt({...base,ficha,decisao:'INDEFERIR',avisarAluno:false},'equipe').includes('Desmarcado: o aluno não recebe e-mail'));
 assert.ok(renderTrt({...base,ficha,decisao:'DEFERIR'},'equipe').includes('com cópia ao contato informado'));
 assert.ok(renderTrt({...base,ficha:{...ficha,ensaio:1}},'equipe').includes('No ensaio, nenhum e-mail é enviado'));
 assert.match(renderTrt({...base,ficha:{...ficha,identificacao:'PENDENTE'},decisao:'DEFERIR'},'equipe'),/data-trt="salvar" disabled/);
 assert.ok(!renderTrt({...base,context:{...base.context,editar:0},ficha},'equipe').includes('>Atendimento</h3>'));
 const indeferido=renderTrt({...base,ficha:{...ficha,estado:'INDEFERIDO',motivo_indeferimento:'Falta <b>assinatura</b>.',avisos:[{finalidade:'AVISO_REJEICAO',criado_em:'2026-11-30T12:00:00.000Z',estado:'PENDENTE'}]},abaFicha:'emails'},'equipe');
 assert.ok(!indeferido.includes('>Atendimento</h3>'));assert.ok(indeferido.includes('<dd>Indeferido</dd>'));assert.ok(indeferido.includes('Falta &lt;b&gt;assinatura&lt;/b&gt;.'));assert.ok(indeferido.includes('Aviso de indeferimento'));assert.ok(indeferido.includes('Reabrir pedido'));
 assert.ok(renderTrt({...base,ficha:{...ficha,estado:'INDEFERIDO'},confirmarReabrir:true},'equipe').includes('Confirmar reabertura'));
 assert.ok(renderTrt(base,'equipe').includes('<option value="INDEFERIDO" >Indeferidos</option>'));
 assert.ok(renderTrt({...base,relatorio:{ensaio:0,total:3,pendentes:1,concluidos:1,indeferidos:1,por_ingresso:[],por_ano:[],por_mes:[]}},'equipe').includes('<dt>Indeferidos</dt><dd>1</dd>'));
});
