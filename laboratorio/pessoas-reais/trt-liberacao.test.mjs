import {test} from 'node:test';
import assert from 'node:assert/strict';
import {novoBanco} from '../../tests/banco/apoio/d1_local.mjs';
import {fixtureGoogle} from '../../tests/trt/piloto-google-fixture.mjs';
import {criarDemonstracao,MARCA_REAL} from '../trt-demo/worker.mjs';
import {fixture,loteFicticio,cadastroFicticio} from './fixture-local.mjs';
import {planejar,hash,sqlInicio,sqlLimpeza,montarCarga,sqlFecho,MESTRE} from './importacao.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
import {identidadeDeEntrada} from '../../worker/banco/identidade.mjs';
import {politicaDeEntrada,rotaDeEntrada} from '../../worker/banco/google.mjs';

import {DECLARACAO} from '../../worker/banco/modulos/trt.mjs';

// B1: a chave TRT_LIBERADO tira o TRT do ensaio do mestre na base real.
async function cenario(t,liberado){
 const banco=await novoBanco();t.after(()=>banco.fechar());const db=banco.db,g=await fixtureGoogle(),z=await fixture({db}),lote=structuredClone(loteFicticio);lote.pessoas[1].emails_outros=['aluna.fixture@gmail.com'];lote.pessoas[2].emails_usp=['docente.fixture@usp.br'];lote.pessoas[2].emails_outros=['docente.fixture@gmail.com'];const plano=planejar(lote,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(lote))});await z.run(sqlInicio(plano));await z.run(sqlLimpeza(plano));await z.run(montarCarga(plano));await z.run(sqlFecho(plano));
 for(const m of (await db.prepare("SELECT modulo_codigo FROM ace_perfis WHERE codigo='ADMINISTRADOR'").all()).results)await db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) SELECT ?1,?2,?3,'ADMINISTRADOR',?4,?4,?2 WHERE NOT EXISTS(SELECT 1 FROM ace_atribuicoes WHERE pessoa_id=?2 AND modulo_codigo=?3 AND revogada_em IS NULL)").bind(crypto.randomUUID(),MESTRE,m.modulo_codigo,'2026-01-01T00:00:00.000Z').run();
 const env={AMBIENTE:MARCA_REAL,PORTAL_REAL:'1',TRT_LIBERADO:liberado,LOGIN_EMAIL_ALTERNATIVO:'1',PESSOAS_ATIVO:'1',GOOGLE_CLIENTES:cadastroFicticio.google_client_id,PILOTO_CONTAS:cadastroFicticio.email,DOMINIOS_PERMITIDOS:'usp.br',IMPRESSAO_CHAVE:'chave-exclusiva-da-fixture-local-0000000000000',BANCO:db};const worker=criarDemonstracao({buscarChaves:g.g.buscar});
 async function req(portal,path,body,cookie){const host=portal==='ALUNO'?'https://aluno.fixture.invalid':'https://equipe.fixture.invalid';const r=await worker.fetch(new Request(host+path,{method:'POST',headers:{origin:host,'content-type':'application/json','x-gradip-requisicao':'1',...(cookie?{cookie}:{})},body:JSON.stringify(body)}),{...env,DEMO_PORTAL:portal});return {status:r.status,json:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
 async function login(email,sub,portal='EQUIPE',extra={}){return req(portal,'/api/sessao',{credencial:await g.token({aud:cadastroFicticio.google_client_id,email,sub,hd:email.endsWith('@usp.br')?'usp.br':undefined,...extra})});}
 const conta=(cookie,portal='EQUIPE')=>req(portal,'/api/sessao/consultar',{},cookie);const op=(codigo,dados,cookie,portal='EQUIPE')=>req(portal,'/api/operacoes/'+codigo,{execucao_id:crypto.randomUUID(),dados},cookie);
 await db.prepare("INSERT INTO ins_servicos(codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES('TRT_B1','Trancamento total de matrícula','CONTINUO','trt',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'))").run();
 return {db,login,conta,op,g,worker,env};
}
const envio=(f)=>({id:crypto.randomUUID(),chave_envio:crypto.randomUUID(),nome_informado:f.nome,numero_usp_informado:f.numero_usp,ingresso_ano:f.ingresso_ano,email_contato:'contato.fixture@exemplo.invalid',confirmou:true,ciente_pendente:true,declaracao_versao:DECLARACAO});

test('TRT em ensaio (sem a chave): aluno ativo entra, consulta Meus pedidos, mas não envia',{timeout:120000},async t=>{
 const {login,op}=await cenario(t,undefined);
 const aluna=await login('aluna.fixture@gmail.com','aluna-alt','ALUNO');assert.equal(aluna.status,200,JSON.stringify(aluna));
 const form=await op('TRT.FORMULARIO.CONSULTAR',{},aluna.cookie,'ALUNO');assert.equal(form.status,409);assert.equal(form.json.motivo,'CONTA_NAO_ADMITIDA');
 const meus=await op('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true},aluna.cookie,'ALUNO');assert.equal(meus.status,200);assert.equal(meus.json.resultado.ensaio,1);assert.equal(meus.json.resultado.pode_solicitar,0);
});

test('TRT liberado (TRT_LIBERADO=1): aluno ativo envia, o pedido não é ensaio e o recibo entra na fila',{timeout:120000},async t=>{
 const {db,login,op}=await cenario(t,'1');
 const aluna=await login('aluna.fixture@gmail.com','aluna-alt','ALUNO');assert.equal(aluna.status,200,JSON.stringify(aluna));
 const form=await op('TRT.FORMULARIO.CONSULTAR',{},aluna.cookie,'ALUNO');assert.equal(form.status,200,JSON.stringify(form.json));assert.equal(form.json.resultado.ensaio,0);
 const meus=await op('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true},aluna.cookie,'ALUNO');assert.equal(meus.json.resultado.pode_solicitar,1);assert.equal(meus.json.resultado.ensaio,0);
 const mensagens=(await db.prepare('SELECT count(*) n FROM int_mensagens').first()).n;
 const d=envio(form.json.resultado);const r=await op('TRT.PEDIDO.ENVIAR',d,aluna.cookie,'ALUNO');assert.equal(r.status,200,JSON.stringify(r.json));
 const p=await db.prepare('SELECT t.ensaio,t.ingresso_ano_informado AS ingresso FROM trt_pedidos AS t WHERE solicitacao_id=?1').bind(d.id).first();assert.equal(p.ensaio,0);assert.equal(p.ingresso,2023); // S-12: o ano do vínculo, não um ano livre
 assert.equal((await db.prepare('SELECT count(*) n FROM int_mensagens').first()).n,mensagens+1);
 const destinos=async id=>(await db.prepare("SELECT group_concat(papel||':'||endereco) l FROM int_mensagem_destinatarios WHERE mensagem_id=(SELECT mensagem_id FROM sol_notificacoes WHERE solicitacao_id=?1)").bind(id).first()).l;
 // S-01: o contato livre continua no pedido, mas não autoriza cópia.
 assert.equal(await destinos(d.id),'PARA:aluna.fixture@gmail.com');
 const atual=await db.prepare("SELECT c.email_usp FROM pes_contatos c JOIN pes_emails e ON e.pessoa_id=c.pessoa_id WHERE e.endereco='aluna.fixture@gmail.com'").first();assert.ok(atual?.email_usp);
 const proprio={...envio(form.json.resultado),email_contato:atual.email_usp};assert.equal((await op('TRT.PEDIDO.ENVIAR',proprio,aluna.cookie,'ALUNO')).status,200);
 const copia=await destinos(proprio.id);assert.ok(copia.includes('PARA:aluna.fixture@gmail.com'),copia);assert.ok(copia.includes('CC:'+atual.email_usp),copia);
 const semIngresso=await op('TRT.PEDIDO.ENVIAR',{...envio(form.json.resultado),ingresso_ano:null},aluna.cookie,'ALUNO');assert.equal(semIngresso.status,409,JSON.stringify(semIngresso.json));assert.equal(semIngresso.json.motivo,'ANO_INGRESSO_INVALIDO');
 assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results,[]);
});

// B1: o adaptador de produção (só e-mail) entra pelo Worker real, sem cookie,
// com o token da conta de execução; reserva o recibo e conclui o envio.
test('Adaptador de e-mail no Worker real: reserva o recibo, conclui e marca o envio; sem configuração a rota não existe',{timeout:120000},async t=>{
 const {db,login,op,g,worker,env}=await cenario(t,'1');
 const aluna=await login('aluna.fixture@gmail.com','aluna-alt','ALUNO');
 const form=await op('TRT.FORMULARIO.CONSULTAR',{},aluna.cookie,'ALUNO');const d=envio(form.json.resultado);assert.equal((await op('TRT.PEDIDO.ENVIAR',d,aluna.cookie,'ALUNO')).status,200);
 const AUD='adaptador-ficticio.apps.googleusercontent.com',CONTA='envios.fixture@usp.br';
 const chamar=async(rota,corpo,extraEnv={},claims={})=>{const tok=await g.token({aud:AUD,email:CONTA,sub:'conta-execucao',hd:'usp.br',...claims});const r=await worker.fetch(new Request('https://equipe.fixture.invalid/api/adaptador/'+rota,{method:'POST',headers:{authorization:'Bearer '+tok,'x-gradip-cliente':'ADAPTADOR_WORKSPACE','content-type':'application/json'},body:JSON.stringify(corpo)}),{...env,DEMO_PORTAL:'EQUIPE',...extraEnv});return {status:r.status,json:await r.json()};};
 assert.equal((await chamar('reservar',{execucao_id:crypto.randomUUID()})).status,404,'sem ADAPTADOR_AUDIENCIAS a rota fica fechada');
 const cfg={ADAPTADOR_AUDIENCIAS:AUD};
 {const b=await chamar('bilhetes/usar',{execucao_id:crypto.randomUUID()},cfg);assert.ok([401,403,404].includes(b.status),'o envio direto continua fechado: '+b.status);}
 const semConta=await chamar('reservar',{execucao_id:crypto.randomUUID()},cfg);assert.notEqual(semConta.json.resposta,'SUCESSO','sem conta_execucao no banco, nada é reservado');
 await db.prepare("UPDATE int_clientes SET conta_execucao=?1 WHERE codigo='ADAPTADOR_WORKSPACE'").bind(CONTA).run();
 const outra=await chamar('reservar',{execucao_id:crypto.randomUUID()},cfg,{email:'outra.conta@usp.br'});assert.notEqual(outra.json.resposta,'SUCESSO','outra conta Google não reserva');
 const portal=await chamar('reservar',{execucao_id:crypto.randomUUID()},cfg,{aud:cadastroFicticio.google_client_id});assert.equal(portal.status,401,'o público dos portais não serve ao adaptador');
 const r=await chamar('reservar',{execucao_id:crypto.randomUUID()},cfg);assert.equal(r.status,200,JSON.stringify(r.json));assert.equal(r.json.resposta,'SUCESSO');
 const recibo=r.json.tarefas.find(x=>x.tipo_codigo==='GMAIL.MENSAGEM.ENVIAR');assert.ok(recibo,JSON.stringify(r.json.tarefas));assert.ok(recibo.mensagem.destinatarios.some(x=>x.papel==='PARA'&&x.endereco==='aluna.fixture@gmail.com'));
 const c=await chamar('concluir',{execucao_id:crypto.randomUUID(),tarefa_id:recibo.id,reserva_id:recibo.reserva_id,resultado:'SUCESSO',retorno:{gmail_mensagem_id:'gmail-ficticio-1'},erro:null},cfg);assert.equal(c.json.resposta,'SUCESSO',JSON.stringify(c.json));
 const consulta={ambiente:'producao',execucao_id:crypto.randomUUID(),marcas:[{chave:'gradip_msg_'+recibo.mensagem.id,valor:'ENVIADA:gmail-ficticio-1'}]};
 assert.equal((await chamar('marcas/conferir',consulta)).status,404);
 assert.equal((await chamar('marcas/conferir',consulta,{...cfg,DEMO_PORTAL:'ALUNO'})).status,404);
 assert.equal((await chamar('marcas/conferir',{...consulta,ambiente:'homologacao'},cfg)).status,403);
 assert.deepEqual((await chamar('marcas/conferir',consulta,cfg)).json,{resposta:'SUCESSO',execucao_id:consulta.execucao_id,confirmadas:[]});
 const ev=await db.prepare("SELECT count(*) n FROM sol_eventos WHERE solicitacao_id=?1 AND tipo_evento_codigo='RECIBO_ENVIADO'").bind(d.id).first();assert.equal(ev.n,1);
 assert.equal((await chamar('reservar',{execucao_id:crypto.randomUUID()},cfg)).json.tarefas.length,0,'nada a repetir');
});

test('Operador: anexos em envios-privado.json (Web App e pasta dos alunos) vêm juntos e registram a pasta dos alunos uma vez',{timeout:120000},async t=>{
 const {validarEnvios,varsEnvios,varsAnexosAluno,sqlPastaAlunos}=await import('./envios.mjs');const {idEstavel}=await import('./importacao.mjs');
 const ok={adaptador_audiencia:'123-abc.apps.googleusercontent.com',conta_execucao:'envios.fixture@usp.br',responder_para:'graduacao.fixture@usp.br'};
 const url='https://script.google.com/macros/s/AKfycbFicticioFicticioFicticio123/exec';
 assert.equal(validarEnvios(ok).anexos,undefined);assert.deepEqual(varsAnexosAluno(validarEnvios(ok)),{});assert.equal(varsEnvios(validarEnvios(ok)).ENVIO_DIRETO,undefined);assert.deepEqual(sqlPastaAlunos(validarEnvios(ok),{id:'x'}),[]);
 assert.throws(()=>validarEnvios({...ok,envio_direto_url:url}),/ANEXOS_INCOMPLETOS/);
 assert.throws(()=>validarEnvios({...ok,envio_direto_url:'https://exemplo.invalid/exec',pasta_alunos_drive_id:'pasta-alunos-ficticia'}),/WEBAPP_INVALIDO/);
 assert.throws(()=>validarEnvios({...ok,envio_direto_url:url,pasta_alunos_drive_id:"x' OR 1"}),/PASTA_ALUNOS_INVALIDA/);
 const e=validarEnvios({...ok,envio_direto_url:url,pasta_alunos_drive_id:'pasta-alunos-ficticia'});
 assert.equal(varsEnvios(e).ENVIO_DIRETO,'1');assert.deepEqual(varsAnexosAluno(e),{ENVIO_DIRETO_URL:url});
 const {db}=await cenario(t,undefined);
 for(let i=0;i<2;i++)for(const l of sqlPastaAlunos(e,{id:idEstavel('pasta-alunos:raiz')}))await db.prepare(l).run();
 for(const l of sqlPastaAlunos({anexos:{pasta_alunos_drive_id:'outra-pasta-ficticia'}},{id:idEstavel('pasta-alunos:outra')}))await db.prepare(l).run();
 assert.deepEqual((await db.prepare("SELECT drive_pasta_id,estado FROM doc_pastas WHERE finalidade='RAIZ_ALUNOS'").all()).results,[{drive_pasta_id:'pasta-alunos-ficticia',estado:'NO_DRIVE'}]);
});

test('Operador: envios-privado.json é validado e a conta de envio entra com auditoria, sem repetir',{timeout:120000},async t=>{
 const {validarEnvios,varsEnvios,sqlContaExecucao}=await import('./envios.mjs');const {idEstavel}=await import('./importacao.mjs');
 const ok={adaptador_audiencia:'123-abc.apps.googleusercontent.com',conta_execucao:'Envios.Fixture@usp.br',responder_para:'graduacao.fixture@usp.br'};
 assert.equal(validarEnvios(ok).conta_execucao,'envios.fixture@usp.br');
 assert.throws(()=>validarEnvios(ok,{clientePortais:ok.adaptador_audiencia}),/IGUAL_AO_LOGIN/);
 assert.throws(()=>validarEnvios({...ok,extra:1}),/CHAVES/);assert.throws(()=>validarEnvios({...ok,conta_execucao:'x@gmail.com'}),/CONTA/);
 assert.deepEqual(varsEnvios(null),{});assert.equal(varsEnvios(validarEnvios(ok)).ADAPTADOR_AUDIENCIAS,ok.adaptador_audiencia);
 const {db}=await cenario(t,undefined);const m=await db.prepare('SELECT identidade_id FROM ace_mestres').first();
 const e=validarEnvios(ok),exec=idEstavel('envios:'+e.conta_execucao),linhas=sqlContaExecucao(e,{identidadeMestre:m.identidade_id,pessoaMestre:MESTRE,execucao:exec});
 for(let i=0;i<2;i++)for(const l of linhas)await db.prepare(l).run();
 assert.equal((await db.prepare("SELECT conta_execucao FROM int_clientes WHERE codigo='ADAPTADOR_WORKSPACE'").first()).conta_execucao,'envios.fixture@usp.br');
 assert.equal((await db.prepare("SELECT count(*) n FROM aud_eventos WHERE operacao_codigo='INT.CLIENTE.SALVAR'").first()).n,1);
 const alt=await db.prepare("SELECT count(*) n,max(valor_omitido) o,max(valor_novo) v FROM aud_alteracoes WHERE tabela='int_clientes'").first();assert.equal(alt.n,1);assert.equal(alt.o,1);assert.equal(alt.v,null);
});

test('Operador: mensagem de teste opcional entra uma vez na fila e o adaptador a recebe',{timeout:120000},async t=>{
 const {validarEnvios,sqlMensagemTeste}=await import('./envios.mjs');const {idEstavel}=await import('./importacao.mjs');
 const e=validarEnvios({adaptador_audiencia:'123-abc.apps.googleusercontent.com',conta_execucao:'envios.fixture@usp.br',responder_para:'graduacao.fixture@usp.br',teste_para:'Mestre.Fixture@usp.br'});
 assert.deepEqual(sqlMensagemTeste({...e,teste_para:null},{tarefa:'x',mensagem:'y'}),[]);
 assert.throws(()=>validarEnvios({...e,teste_para:'nao-e-email'}),/TESTE_PARA/);
 const {db,g,worker,env}=await cenario(t,undefined);const ids={tarefa:idEstavel('tarefa-t'),mensagem:idEstavel('mensagem-t')};
 for(let i=0;i<2;i++)for(const l of sqlMensagemTeste(e,ids))await db.prepare(l).run();
 const r=await db.prepare("SELECT t.estado,m.assunto,d.endereco,d.papel FROM int_tarefas AS t JOIN int_mensagens AS m ON m.tarefa_id=t.id JOIN int_mensagem_destinatarios AS d ON d.mensagem_id=m.id WHERE t.id=?1").bind(ids.tarefa).all();
 assert.equal(r.results.length,1);assert.equal(r.results[0].estado,'PENDENTE');assert.equal(r.results[0].endereco,'mestre.fixture@usp.br');
 await db.prepare("UPDATE int_clientes SET conta_execucao='envios.fixture@usp.br' WHERE codigo='ADAPTADOR_WORKSPACE'").run();
 const chamar=async(rota,corpo)=>{const tok=await g.token({aud:e.adaptador_audiencia,email:'envios.fixture@usp.br',sub:'conta-execucao',hd:'usp.br'});const r=await worker.fetch(new Request('https://equipe.fixture.invalid/api/adaptador/'+rota,{method:'POST',headers:{authorization:'Bearer '+tok,'x-gradip-cliente':'ADAPTADOR_WORKSPACE','content-type':'application/json'},body:JSON.stringify(corpo)}),{...env,DEMO_PORTAL:'EQUIPE',ADAPTADOR_AUDIENCIAS:e.adaptador_audiencia});return r.json();};
 const res=await chamar('reservar',{execucao_id:crypto.randomUUID()});const x=res.tarefas.find(y=>y.id===ids.tarefa);assert.ok(x,JSON.stringify(res));assert.equal(x.mensagem.responder_para,'graduacao.fixture@usp.br');
 const c=await chamar('concluir',{execucao_id:crypto.randomUUID(),tarefa_id:x.id,reserva_id:x.reserva_id,resultado:'SUCESSO',retorno:{gmail_mensagem_id:'g1'},erro:null});assert.equal(c.resposta,'SUCESSO',JSON.stringify(c));
 assert.equal((await db.prepare('SELECT estado FROM int_tarefas WHERE id=?1').bind(ids.tarefa).first()).estado,'CONCLUIDA');
 assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results,[]);
});

test('Histórico importado aparece na fila de concluídos, abre na ficha e entra nos relatórios',{timeout:120000},async t=>{
 const {planejarHistorico,sqlPedidoHistorico}=await import('./historico-trt.mjs');
 const {db,login,op}=await cenario(t,undefined);
 const csv='Situação,Carimbo de data/hora,Endereço de e-mail,Nome Completo,Número USP,Ano de Ingresso,E-mail para contato,Justificativa,Está ciente?,Registro ID,Versão,E-mail Enviado,Data de Conclusão\nConcluído,10/03/2026 09:00:00,sem.cadastro@exemplo.invalid,Pessoa Histórica,9900098,2021,,Texto restrito fictício.,SIM,00000000-0000-4000-8000-000000000201,1,,11/03/2026 10:00:00';
 const p=planejarHistorico(csv,{segredo:'segredo-ficticio-da-migracao-0000000000',retrato:{pessoas:[],emails:[]},lote:'l'});
 for(const s of sqlPedidoHistorico(p.pedidos[0],{lote:'l',agora:'2026-11-30T20:00:00.000Z'}))await db.prepare(s).run();
 const root=await login(cadastroFicticio.email,'sujeito-local-ficticio');assert.equal(root.status,200,JSON.stringify(root));
 const fila=await op('TRT.PEDIDOS.LISTAR',{estado:'CONCLUIDO',pagina:0},root.cookie);assert.equal(fila.status,200,JSON.stringify(fila.json));
 const item=fila.json.resultado.pedidos.find(x=>x.id===p.pedidos[0].id);assert.ok(item,JSON.stringify(fila.json.resultado));assert.equal(item.nome,'Pessoa Histórica');
 const ficha=await op('TRT.PEDIDO.ABRIR',{id:item.id},root.cookie);assert.equal(ficha.status,200,JSON.stringify(ficha.json));assert.equal(ficha.json.resultado.justificativa,'Texto restrito fictício.');assert.equal(ficha.json.resultado.ingresso_ano,2021);
 const rel=await op('TRT.RELATORIO.GERAR',{},root.cookie);assert.equal(rel.status,200,JSON.stringify(rel.json));assert.ok(rel.json.resultado.relatorio.por_ingresso.some(x=>x.chave==='2021'));
});
