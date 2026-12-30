// Os oito formulários do aluno em produção (rodada 225), pelo Worker real dos
// portais e com as mesmas variáveis da publicação (VARS_FIXAS): o aluno envia,
// o pedido chega à fila do Serviço de Graduação, a equipe atende ou nega e o
// adaptador de e-mail recebe o comprovante e o resultado para o e-mail do aluno.
// Pessoas, Google e D1 são fictícios e locais. Nenhum e-mail é enviado.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {novoBanco} from '../banco/apoio/d1_local.mjs';
import {fixtureGoogle} from '../trt/piloto-google-fixture.mjs';
import {criarDemonstracao} from '../../laboratorio/trt-demo/worker.mjs';
import {VARS_FIXAS,LIBERADOS,CONTEXTO_FORMULARIOS,URLS,conferirNoAr} from '../../laboratorio/pessoas-reais/portais.mjs';
import {prepararBaseRealB7,cadastroFicticio,VARS_B7} from '../colacao/portal-fixture.mjs';
import {envioCol} from '../banco/apoio/colacao.mjs';
import {erroDe} from '../../src/modules/busp.js';
import {DECLARACAO as TRT} from '../../worker/banco/modulos/trt.mjs';
import {DECLARACAO as HAB} from '../../worker/banco/modulos/hab.mjs';
import {DECLARACAO as EXC} from '../../worker/banco/modulos/exc.mjs';
import {DECLARACAO as TRP} from '../../worker/banco/modulos/trp.mjs';

const ALUNA='aluna.ensaio@usp.br',FINANCEIRO='contabilidade@exemplo.invalid',LIMITE={timeout:180000};
const novo=()=>crypto.randomUUID();
const {COL_LIBERADO:_,...ENVIO}=VARS_B7;

async function portal(t){
 const c=await novoBanco();t.after(()=>c.fechar());const db=c.db;
 await prepararBaseRealB7(db);
 const agora=Date.now(),iso=d=>new Date(agora+d*86400000).toISOString(),ano=new Date(agora-10800000).getUTCFullYear();
 // O calendário é da equipe: aqui todos os serviços ficam abertos.
 if(!await db.prepare("SELECT 1 FROM ins_servicos WHERE modulo_codigo='trt'").first())await db.prepare("INSERT INTO ins_servicos(codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES('TRT','Trancamento total de matrícula','CONTINUO','trt',1,?1)").bind(iso(-9)).run();
 await db.prepare("UPDATE ins_servicos SET regime='CONTINUO',ativo=1 WHERE modulo_codigo IN('trt','hab','exc','trp','busp','col')").run();
 await db.prepare("INSERT OR IGNORE INTO ins_periodos_letivos(id,ano,semestre,criado_em) VALUES('20262',2026,2,?1)").bind(iso(-9)).run();
 for(const s of ['MIX_INC','MIX_EXC'])await db.prepare("INSERT INTO ins_janelas(id,servico_codigo,periodo_letivo_id,abre_em,fecha_em,criada_em,atualizada_em) VALUES(?1,?2,'20262',?3,?4,?3,?3)").bind(novo(),s,iso(-1),iso(5)).run();
 await db.prepare('UPDATE busp_configuracao SET email_financeiro=?1 WHERE id=1').bind(FINANCEIRO).run();
 const g=await fixtureGoogle(),w=criarDemonstracao({buscarChaves:g.g.buscar});
 const env={...ENVIO,...VARS_FIXAS,BANCO:db,GOOGLE_CLIENTES:cadastroFicticio.google_client_id,PILOTO_CONTAS:cadastroFicticio.email,IMPRESSAO_CHAVE:'chave-ficticia-de-producao-0000000000000'};
 const buscar=(url,o={})=>w.fetch(new Request(url,o),{...env,DEMO_PORTAL:String(url).startsWith(URLS.ALUNO)?'ALUNO':'EQUIPE'});
 const req=async(p,path,d,cookie)=>{const r=await buscar(URLS[p]+path,{method:'POST',headers:{origin:URLS[p],'content-type':'application/json','x-gradip-requisicao':'1',...(cookie?{cookie}:{})},body:JSON.stringify(d)});return {status:r.status,json:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};};
 const entrar=async(p,email,sub)=>{const r=await req(p,'/api/sessao',{credencial:await g.token({email,sub,aud:cadastroFicticio.google_client_id,hd:'usp.br'})});assert.equal(r.status,200,JSON.stringify(r));return r.cookie;};
 const cookies={ALUNO:await entrar('ALUNO',ALUNA,'aluna-producao'),EQUIPE:await entrar('EQUIPE',cadastroFicticio.email,'sujeito-local-ficticio')};
 const op=p=>async(codigo,dados={})=>{const r=await req(p,'/api/operacoes/'+codigo,{execucao_id:novo(),dados},cookies[p]);assert.equal(r.status,200,codigo+' '+JSON.stringify(r.json));assert.equal(r.json.resposta,'SUCESSO',codigo+' '+JSON.stringify(r.json));return r.json.resultado;};
 // O adaptador como em produção: reserva pela rota da equipe e conclui.
 const adaptador=async(rota,corpo)=>{const tok=await g.token({aud:ENVIO.ADAPTADOR_AUDIENCIAS,email:'adaptador.fixture@usp.br',sub:'conta-execucao',hd:'usp.br'});const r=await buscar(URLS.EQUIPE+'/api/adaptador/'+rota,{method:'POST',headers:{authorization:'Bearer '+tok,'x-gradip-cliente':'ADAPTADOR_WORKSPACE','content-type':'application/json'},body:JSON.stringify(corpo)});const j=await r.json();assert.equal(j.resposta,'SUCESSO',JSON.stringify(j));return j;};
 async function correio(){
  const saida=[];
  for(let i=0;i<20;i++){
   const mensagens=(await adaptador('reservar',{execucao_id:novo()})).tarefas.filter(x=>x.tipo_codigo==='GMAIL.MENSAGEM.ENVIAR');if(!mensagens.length)return saida;
   for(const x of mensagens){saida.push({para:x.mensagem.destinatarios.filter(d=>d.papel==='PARA').map(d=>d.endereco).join(','),assunto:x.mensagem.assunto,corpo:x.mensagem.corpo_texto});await adaptador('concluir',{execucao_id:novo(),tarefa_id:x.id,reserva_id:x.reserva_id,resultado:'SUCESSO',retorno:{gmail_mensagem_id:'gmail-ficticio-'+x.id},erro:null});}
  }
  throw new Error('FILA_NAO_ESVAZIOU');
 }
 // Uma mensagem só, para o aluno, com os trechos esperados.
 const umaParaAluna=async(...trechos)=>{const m=await correio();assert.equal(m.length,1,JSON.stringify(m));assert.equal(m[0].para,ALUNA);for(const x of trechos)assert.match(m[0].assunto+'\n'+m[0].corpo,x);return m[0];};
 const situacao=async id=>(await op('ALUNO')('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,pedido_id:id}));
 return {db,buscar,aluno:op('ALUNO'),equipe:op('EQUIPE'),tentar:async(codigo,dados)=>(await req('ALUNO','/api/operacoes/'+codigo,{execucao_id:novo(),dados},cookies.ALUNO)).json,correio,umaParaAluna,situacao,ano};
}
const identidade={nome_informado:'Aluna Fictícia',numero_usp_informado:'000002'};

test('publicação: todos os formulários liberados, sem ensaio no catálogo do aluno e conferidos no ar',LIMITE,async t=>{
 const c=await portal(t);
 assert.equal(LIBERADOS.length,7);for(const m of LIBERADOS)assert.equal(VARS_FIXAS[m+'_LIBERADO'],'1');
 const lista=(await (await c.buscar(URLS.ALUNO+'/api/catalogo/formularios')).json()).formularios;
 assert.equal(lista.length,8);assert.deepEqual(lista.filter(f=>f.estado!=='ABERTO').map(f=>f.id+':'+f.estado),[]);
 for(const p of ['ALUNO','EQUIPE'])await conferirNoAr(p,c.buscar);
 // Se uma chave se perder na publicação, a conferência reclama.
 for(const k of CONTEXTO_FORMULARIOS)await assert.rejects(conferirNoAr('ALUNO',async(u,o)=>String(u).endsWith('/__demo/contexto')?Response.json({...await (await c.buscar(u,o)).json(),[k]:'ENSAIO_EXCLUSIVO_DO_MESTRE'}):c.buscar(u,o)),/FORMULARIOS_AINDA_EM_ENSAIO/);
 const cadastros=await c.equipe('INS.CADASTROS.CONSULTAR',{});assert.ok(!JSON.stringify(cadastros).includes('ENSAIO_RESTRITO'));
});

for(const [nome,mod,pedido] of [
 ['Trancamento total','TRT',c=>({...identidade,ingresso_ano:2023,email_contato:ALUNA,confirmou:true,ciente_pendente:true,declaracao_versao:TRT})],
 ['Abertura de habilitação','HAB',c=>({...identidade,ingresso_ano:2023,realizou_trancamento:false,programas:['LICENCIATURA'],observacoes:'',declarou:true,ciente_pendente:true,declaracao_versao:HAB})],
])test(nome+': pedido, fila, concluído e indeferido com e-mail',LIMITE,async t=>{
 const c=await portal(t);
 for(const [op,extra,trecho] of [['CONCLUIR',{},/./],['INDEFERIR',{motivo:'Motivo fictício do indeferimento.'},/Motivo fictício do indeferimento\./]]){
  const d={id:novo(),chave_envio:novo(),...pedido(c)};await c.aluno(mod+'.PEDIDO.ENVIAR',d);
  await c.umaParaAluna(/registrad|recebid/i);
  assert.ok((await c.equipe(mod+'.PEDIDOS.LISTAR',{})).pedidos.some(p=>p.id===d.id));
  const f=await c.equipe(mod+'.PEDIDO.ABRIR',{id:d.id});assert.notEqual(f.ensaio,1);
  await c.equipe(`${mod}.PEDIDO.${op}`,{id:d.id,versao:f.versao,avisar:true,...extra});
  await c.umaParaAluna(trecho);
  assert.match(JSON.stringify(await c.situacao(d.id)),op==='CONCLUIR'?/Conclu/i:/Indeferid/i);
 }
});

for(const [nome,mod,feito,texto,pedido] of [
 ['Exclusão de disciplinas','EXC','EXCLUIDA',/excluída/,()=>({...identidade,ingresso_ano:2023,habilitacoes:['0000'],concluira_curso:false,disciplinas:[{codigo:'PSA9001',turma:'01',nome:'Disciplina Fictícia A'},{codigo:'PSA9002',turma:'02',nome:'Disciplina Fictícia B'}],observacoes:'',declarou:true,declaracao_versao:EXC})],
 ['Trancamento parcial','TRP','TRANCADA',/trancada/,()=>({...identidade,creditos:24,abaixo_minimo:false,concluira_curso:false,disciplinas:[{codigo:'PSA9001',nome:'Disciplina Fictícia A'},{codigo:'PSA9002',nome:'Disciplina Fictícia B'}],justificativa:'Justificativa fictícia.',declarou:true,declaracao_versao:TRP})],
])test(nome+': pedido, fila, decisão por disciplina e e-mail com o resultado de cada uma',LIMITE,async t=>{
 const c=await portal(t),d={id:novo(),chave_envio:novo(),...pedido()};
 await c.aluno(mod+'.PEDIDO.ENVIAR',d);await c.umaParaAluna(/registrad|recebid/i);
 assert.ok((await c.equipe(mod+'.PEDIDOS.LISTAR',{})).pedidos.some(p=>p.id===d.id));
 const f=await c.equipe(mod+'.PEDIDO.ABRIR',{id:d.id});
 await c.equipe(mod+'.ITEM.DECIDIR',{id:d.id,versao:f.versao,avisar:true,decisoes:[{ordem:1,decisao:feito},{ordem:2,decisao:'INDEFERIDA',motivo:'Motivo fictício da segunda disciplina.'}]});
 await c.umaParaAluna(texto,/PSA9001/,/PSA9002/,/Motivo fictício da segunda disciplina\./);
 assert.match(JSON.stringify(await c.situacao(d.id)),/Conclu/i);
});

test('Intercambistas: inclusão e exclusão com confirmação e resultado',LIMITE,async t=>{
 const c=await portal(t),pedir=async(modalidade,disciplinas,decisoes,...trechos)=>{
  const d={id:novo(),chave_envio:novo(),modalidade,disciplinas};
  await c.aluno('MIX.PEDIDO.ENVIAR',d);await c.umaParaAluna(/PSA0001/);
  assert.ok((await c.equipe('MIX.PEDIDOS.LISTAR',{aba:modalidade})).pedidos.some(p=>p.id===d.id));
  const f=await c.equipe('MIX.PEDIDO.ABRIR',{id:d.id});await c.equipe('MIX.DECISOES.SALVAR',{id:d.id,versao:f.versao,decisoes});
  await c.umaParaAluna(/PSA0001/,...trechos);
 };
 const incluir=[{codigo:'PSA0001',turma:'1'},{codigo:'PSE0003',turma:'2'}],excluir=[{codigo:'PSA0001'}];
 await pedir('INCLUSAO',incluir,[{ordem:1,resultado:'DEFERIDO'},{ordem:2,resultado:'INDEFERIDO',motivo:'Turma sem vagas'}],/Reason: Turma sem vagas/);
 await pedir('EXCLUSAO',excluir,[{ordem:1,resultado:'INDEFERIDO',motivo:'Mínimo de créditos'}],/Reason: Mínimo de créditos/);
 await pedir('EXCLUSAO',excluir,[{ordem:1,resultado:'DEFERIDO'}]);
});

const arquivo=tipo=>({id:novo(),tipo_codigo:tipo,formato:'PDF',tamanho_bytes:1200,sha256:'ab'.repeat(32)});
test('BUSP: roubo ou furto, com emissão, retirada e pedido não atendido avisados ao aluno',LIMITE,async t=>{
 const c=await portal(t),envio=()=>({id:novo(),chave_envio:novo(),...identidade,caso:'ROUBO_FURTO',observacoes:'',anexos:[arquivo('BUSP_BO')]});
 // Quem tem mais de uma pasta no cadastro importado só envia anexo depois que a equipe escolhe a pasta em Pessoas (DOC-R10).
 const barrado=await c.tentar('BUSP.PEDIDO.ENVIAR',envio());assert.equal(barrado.motivo,'PASTA_DO_ALUNO_A_ESCOLHER');assert.match(erroDe({codigo:barrado.motivo}),/Procure o Serviço de Graduação/);
 await c.db.prepare("DELETE FROM doc_pastas_importadas WHERE drive_pasta_id='pasta-ficticia-00002'").run();
 const a=envio();await c.aluno('BUSP.PEDIDO.ENVIAR',a);await c.umaParaAluna(/pedido registrado/);
 const f=await c.equipe('BUSP.PEDIDO.ABRIR',{id:a.id}),e=await c.equipe('BUSP.PEDIDO.EMITIR',{id:a.id,versao:f.versao,avisar:true});await c.umaParaAluna(/Emissão concluída/);
 await c.equipe('BUSP.PEDIDO.AVISAR',{id:a.id,versao:e.versao,reenviar:false});await c.umaParaAluna(/Disponível para retirada/);
 const b=envio();await c.aluno('BUSP.PEDIDO.ENVIAR',b);await c.correio();
 await c.equipe('BUSP.PEDIDO.CANCELAR',{id:b.id,versao:1,motivo:'O boletim não cita o BUSP.',avisar:true});
 await c.umaParaAluna(/Pedido não atendido/,/Motivo: O boletim não cita o BUSP\./);
 const s=envio();await c.aluno('BUSP.PEDIDO.ENVIAR',s);await c.correio();
 await c.equipe('BUSP.PEDIDO.CANCELAR',{id:s.id,versao:1,motivo:'Pedido repetido.',avisar:false});assert.equal((await c.correio()).length,0);
});

test('BUSP: perda ou extravio passa pela Contabilidade, com o link do painel no e-mail',LIMITE,async t=>{
 const c=await portal(t),d={id:novo(),chave_envio:novo(),...identidade,caso:'PERDA_EXTRAVIO',cpf:'529.982.247-25',observacoes:''};
 await c.aluno('BUSP.PEDIDO.ENVIAR',d);
 const m=await c.correio();assert.deepEqual(m.map(x=>x.para).sort(),[ALUNA,FINANCEIRO].sort());
 const financeiro=m.find(x=>x.para===FINANCEIRO);
 assert.ok(financeiro.corpo.includes(URLS.EQUIPE+'/#/servidor/painel-financeiro'),'link do painel');assert.ok(!financeiro.corpo.includes('529'),'sem CPF');
 const r=await c.equipe('BUSP.FINANCEIRO.CONFIRMAR',{id:d.id,versao:1,recibo:arquivo('BUSP_RECIBO'),recolhimento:arquivo('BUSP_RECOLHIMENTO')});await c.umaParaAluna(/Recolhimento confirmado/);
 await c.equipe('BUSP.PEDIDO.EMITIR',{id:d.id,versao:r.versao,avisar:true});await c.umaParaAluna(/Emissão concluída/);
});

test('Colação: pedido chega a Colação e Diplomas; convocação, diploma e pedido não atendido avisados ao aluno',LIMITE,async t=>{
 const c=await portal(t);
 const enviar=async()=>{const d=envioCol({periodo:'20262'});Object.assign(d.dados,identidade,{ingresso_ano_informado:2023,email_alternativo:'declarado@exemplo.invalid'});d.dados.habilitacoes[0].ano=c.ano;await c.aluno('COL.PEDIDO.ENVIAR',d);await c.umaParaAluna(/cola[cç]/i);const p=await c.db.prepare('SELECT id,ensaio FROM dip_processos WHERE solicitacao_id=?1').bind(d.id).first();assert.ok(p,'encaminhado sozinho a Colação e Diplomas');assert.equal(p.ensaio,0);assert.ok((await c.equipe('DIP.PROCESSOS.LISTAR',{})).processos.some(x=>x.id===p.id));return {d,id:p.id};};
 const ficha=async id=>(await c.equipe('DIP.PROCESSO.ABRIR',{id})).processo;
 const negado=await enviar();let f=await ficha(negado.id);assert.equal(f.solicitacao_id,negado.d.id,'a ficha mostra o pedido de origem');
 await c.equipe('DIP.PROCESSO.CANCELAR',{id:negado.id,versao:f.versao,motivo:'Faltam créditos para concluir.',avisar:true});
 await c.umaParaAluna(/não atendido/,/Motivo: Faltam créditos para concluir\./);
 assert.match(JSON.stringify(await c.situacao(negado.d.id)),/Cancelad/i);
 const p=await enviar();
 await c.db.prepare("UPDATE doc_documentos SET estado='NO_DRIVE',drive_arquivo_id='arq-'||id,transferido_em='2026-12-03T12:00:00.000Z' WHERE id IN(SELECT documento_id FROM col_documentos WHERE solicitacao_id=?1)").bind(p.d.id).run();
 const {configuracao:cfg}=await c.equipe('DIP.CONFIGURACAO.CONSULTAR',{periodo:'20262'});
 await c.equipe('DIP.CONFIGURACAO.SALVAR',{...cfg,periodo:'20262',data_colacao:'2027-03-10',hora_colacao:'10:00',local_colacao:'Auditório fictício',instrucoes:'Orientação fictícia'});
 const passo=async(op,d)=>{const v=await ficha(p.id);return c.equipe(op,{id:p.id,versao:v.versao,...d});};
 await passo('DIP.ETAPA.SALVAR',{etapa:'DADOS_PESSOAIS',acao:'AVANCAR',observacao:'',documentos_conferidos:p.d.anexos.map(x=>x.id)});
 const hab=(await ficha(p.id)).habilitacoes.find(h=>h.situacao==='CONCLUIDA').id,marcar=(campo,valor)=>passo('DIP.HABILITACAO.SALVAR',{habilitacao_id:hab,campo,valor,motivo:'Conferência fictícia'});
 await marcar('cumpre_requisitos','APTO');await passo('DIP.ETAPA.SALVAR',{etapa:'HISTORICO_ESCOLAR',acao:'AVANCAR',observacao:''});
 await passo('DIP.ALUNO.AVISAR',{finalidade:'COLACAO',reenviar:false});await c.umaParaAluna(/Convocação para colação/,/Auditório fictício/);
 await marcar('colacao_realizada',true);await passo('DIP.ETAPA.SALVAR',{etapa:'COLACAO_ENCERRAMENTO',acao:'AVANCAR',observacao:''});
 await marcar('diploma_emitido',true);await passo('DIP.ALUNO.AVISAR',{finalidade:'DIPLOMA',reenviar:false});await c.umaParaAluna(/Emissão de diploma/);
 assert.match(JSON.stringify(await c.situacao(p.d.id)),/Conclu/i);
});
