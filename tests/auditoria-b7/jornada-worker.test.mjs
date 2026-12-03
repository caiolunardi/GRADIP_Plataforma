// Auditoria B7 pelo wrapper real do portal (laboratorio/trt-demo/worker.mjs).
// Contas, PDFs e pastas fictícios. Google e D1 só locais. Não envia e-mail.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {novoBanco} from '../banco/apoio/d1_local.mjs';
import {fixtureGoogle} from '../trt/piloto-google-fixture.mjs';
import {criarDemonstracao,MARCA_REAL} from '../../laboratorio/trt-demo/worker.mjs';
import {prepararBaseRealB7,cadastroFicticio,VARS_B7} from '../colacao/portal-fixture.mjs';
import {envioCol} from '../banco/apoio/colacao.mjs';

const DECLARADO='declarado.auditoria@exemplo.invalid';
const GMAIL='alternativa.auditoria@gmail.com';
const USP='aluna.ensaio@usp.br';

async function preparar(t){
 const c=await novoBanco();t.after(()=>c.fechar());
 await prepararBaseRealB7(c.db);
 const g=await fixtureGoogle(),w=criarDemonstracao({buscarChaves:g.g.buscar});
 const env={...VARS_B7,AMBIENTE:MARCA_REAL,PORTAL_REAL:'1',LOGIN_EMAIL_ALTERNATIVO:'1',PESSOAS_ATIVO:'1',FORMULARIOS_ATIVO:'1',BANCO:c.db,GOOGLE_CLIENTES:cadastroFicticio.google_client_id,PILOTO_CONTAS:cadastroFicticio.email,DOMINIOS_PERMITIDOS:'usp.br',IMPRESSAO_CHAVE:'chave-ficticia-de-auditoria-b7-000000000000'};
 const req=async(portal,path,d,cookie,extra={})=>{
  const host=portal==='ALUNO'?'https://aluno.fixture.invalid':'https://equipe.fixture.invalid';
  const r=await w.fetch(new Request(host+path,{method:d===undefined?'DELETE':'POST',headers:{origin:host,'content-type':'application/json','x-gradip-requisicao':'1',...(cookie?{cookie}:{})},...(d===undefined?{}:{body:JSON.stringify(d)})}),{...env,...extra,DEMO_PORTAL:portal});
  return {status:r.status,json:await r.json().catch(()=>({})),cookie:r.headers.get('set-cookie')?.split(';')[0]};
 };
 const login=async(email,sub,portal='ALUNO',extra={})=>req(portal,'/api/sessao',{credencial:await g.token({email,sub,aud:cadastroFicticio.google_client_id,hd:email.endsWith('@usp.br')?'usp.br':undefined})},null,extra);
 const op=(codigo,dados,cookie,portal='ALUNO',extra={})=>req(portal,'/api/operacoes/'+codigo,{execucao_id:crypto.randomUUID(),dados},cookie,extra);
 return {...c,login,op,req};
}

function pedido(extra={}){
 const d=envioCol({periodo:'20262',...extra});
 d.dados.numero_usp_informado='000002';
 d.dados.ingresso_ano_informado=2023;
 d.dados.email_alternativo=DECLARADO;
 d.dados.habilitacoes[0].ano=2026;
 return d;
}

async function destinatarios(db,finalidade){
 return (await db.prepare(`SELECT d.endereco,d.papel,m.finalidade FROM int_mensagem_destinatarios d JOIN int_mensagens m ON m.id=d.mensagem_id WHERE m.finalidade=?1 ORDER BY d.papel,d.endereco`).bind(finalidade).all()).results;
}

test('auditoria: conta sem cadastro protocola a própria colação e não alcança outro serviço nem outro pedido',async t=>{
 const c=await preparar(t);
 const a=await c.login('nova.auditoria@usp.br','auditoria-sem-cadastro');
 assert.equal(a.status,200,JSON.stringify(a));
 assert.equal(a.json.vinculacao,'PENDENTE');
 const d=pedido();d.dados.numero_usp_informado='000077';
 const r=await c.op('COL.PEDIDO.ENVIAR',d,a.cookie);
 assert.equal(r.status,200,JSON.stringify(r));
 assert.equal((await c.db.prepare('SELECT identificacao_estado,email_envio FROM sol_solicitacoes WHERE id=?1').bind(d.id).first()).email_envio,'nova.auditoria@usp.br');
 assert.equal((await c.db.prepare('SELECT count(*) n FROM pes_pessoas WHERE numero_usp=?1').bind('000077').first()).n,0);
 const recibo=await destinatarios(c.db,'SOL.RECIBO');
 assert.deepEqual(recibo,[{endereco:'nova.auditoria@usp.br',papel:'PARA',finalidade:'SOL.RECIBO'}]);
 assert.equal((await c.op('TRT.PEDIDO.ENVIAR',{id:crypto.randomUUID()},a.cookie)).status,403);
 assert.equal((await c.op('DIP.HISTORICO.ANALISAR',{id:crypto.randomUUID()},a.cookie)).status,404);
 const b=await c.login('outra.auditoria@usp.br','auditoria-outra');
 const leitura=await c.op('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,pedido_id:d.id},b.cookie);
 assert.notEqual(leitura.status,200);
 assert.equal(JSON.stringify(leitura.json).includes(DECLARADO),false);
 assert.equal(JSON.stringify(leitura.json).includes('000077'),false);
 const sair=await c.req('ALUNO','/api/sessao',undefined,a.cookie);
 assert.equal(sair.status,200,JSON.stringify(sair));
 const depois=await c.op('COL.PEDIDO.CORRIGIR',{...d,versao:1,dados:{...d.dados,observacoes:'Tentativa depois da saída'}},a.cookie);
 assert.notEqual(depois.status,200);
 assert.equal((await c.db.prepare('SELECT count(*) n FROM col_versoes WHERE solicitacao_id=?1').bind(d.id).first()).n,1);
});

test('auditoria: a mesma chave com outro conteúdo não altera o protocolo',async t=>{
 const c=await preparar(t);
 const a=await c.login('nova.auditoria@usp.br','auditoria-chave');
 const d=pedido();d.dados.numero_usp_informado='000078';
 assert.equal((await c.op('COL.PEDIDO.ENVIAR',d,a.cookie)).status,200);
 const outro={...d,dados:{...d.dados,observacoes:'Outro texto da mesma chave'}};
 const r=await c.op('COL.PEDIDO.ENVIAR',outro,a.cookie);
 assert.notEqual(r.json.resposta,'SUCESSO',JSON.stringify(r));
 assert.equal((await c.db.prepare('SELECT count(*) n FROM col_versoes WHERE solicitacao_id=?1').bind(d.id).first()).n,1);
 assert.equal((await c.db.prepare('SELECT observacoes FROM col_versoes WHERE solicitacao_id=?1').bind(d.id).first()).observacoes,'Observação fictícia');
});

test('auditoria: Gmail cadastrado não vira destinatário institucional; o e-mail só declarado não entra na mensagem',async t=>{
 const c=await preparar(t);
 const pessoa=(await c.db.prepare("SELECT id FROM pes_pessoas WHERE numero_usp='000002'").first()).id;
 await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES(?1,?2,'OUTRO',0,'EQUIPE','2026-12-03T00:00:00.000Z')").bind(GMAIL,pessoa).run();
 await c.db.prepare('UPDATE pes_contatos SET email_alternativo=?1 WHERE pessoa_id=?2').bind(GMAIL,pessoa).run();
 const a=await c.login(GMAIL,'auditoria-gmail'),root=await c.login(cadastroFicticio.email,'sujeito-local-ficticio','EQUIPE');
 assert.equal(a.status,200,JSON.stringify(a));assert.equal(root.status,200,JSON.stringify(root));
 const d=pedido();d.dados.divergencia=true;
 assert.equal((await c.op('COL.PEDIDO.ENVIAR',d,a.cookie)).status,200,JSON.stringify(await c.db.prepare('SELECT email_envio FROM sol_solicitacoes WHERE id=?1').bind(d.id).first()));
 const recibo=await destinatarios(c.db,'SOL.RECIBO');
 assert.deepEqual(recibo.map(x=>x.endereco+':'+x.papel),[GMAIL+':PARA']);
 const s=await c.db.prepare('SELECT versao FROM sol_solicitacoes WHERE id=?1').bind(d.id).first();
 const dec=await c.op('SOL.IDENTIFICACAO.DECIDIR',{id:crypto.randomUUID(),solicitacao_id:d.id,versao:s.versao,decisao:'VINCULADA',pessoa_id:pessoa,trocar_email:true,motivo:'Conta alternativa conferida na auditoria'},root.cookie,'EQUIPE');
 assert.equal(dec.status,200,JSON.stringify(dec));
 assert.equal((await c.db.prepare('SELECT email_usp FROM pes_contatos WHERE pessoa_id=?1').bind(pessoa).first()).email_usp,USP);
 assert.equal((await c.db.prepare('SELECT tipo FROM pes_emails WHERE endereco=?1').bind(GMAIL).first()).tipo,'OUTRO');
 await c.db.prepare("UPDATE doc_documentos SET estado='NO_DRIVE',drive_arquivo_id='arq-'||id,transferido_em='2026-12-03T12:00:00.000Z',pessoa_id=?1 WHERE id IN (SELECT documento_id FROM col_documentos WHERE solicitacao_id=?2)").bind(pessoa,d.id).run();
 const proc=(await c.db.prepare('SELECT id FROM dip_processos WHERE solicitacao_id=?1').bind(d.id).first()).id;
 const abrir=async()=>c.op('DIP.PROCESSO.ABRIR',{id:proc},root.cookie,'EQUIPE');
 let f=(await abrir()).json.resultado.processo;
 const cfg=(await c.op('DIP.CONFIGURACAO.CONSULTAR',{periodo:'20262'},root.cookie,'EQUIPE')).json.resultado.configuracao;
 const salvar=await c.op('DIP.CONFIGURACAO.SALVAR',{...cfg,periodo:'20262',data_colacao:'2027-03-10',hora_colacao:'10:00',local_colacao:'Auditório fictício',instrucoes:'Orientação fictícia',modelo_certificado:'modelo-ficticio-cert',modelo_oficio:'modelo-ficticio-ofic'},root.cookie,'EQUIPE');
 assert.equal(salvar.status,200,JSON.stringify(salvar));
 const avancou=await c.op('DIP.ETAPA.SALVAR',{id:proc,versao:f.versao,etapa:'DADOS_PESSOAIS',acao:'AVANCAR',observacao:'Conferido na auditoria',documentos_conferidos:d.anexos.map(x=>x.id)},root.cookie,'EQUIPE');
 assert.equal(avancou.status,200,JSON.stringify(avancou));
 f=(await abrir()).json.resultado.processo;
 const hab=f.habilitacoes.find(h=>h.situacao==='CONCLUIDA');
 const manual=await c.op('DIP.HABILITACAO.SALVAR',{id:proc,versao:f.versao,habilitacao_id:hab.id,campo:'cumpre_requisitos',valor:'APTO',motivo:'Conferência manual fictícia da auditoria'},root.cookie,'EQUIPE');
 assert.equal(manual.status,200,JSON.stringify(manual));
 f=(await abrir()).json.resultado.processo;
 const hist=await c.op('DIP.ETAPA.SALVAR',{id:proc,versao:f.versao,etapa:'HISTORICO_ESCOLAR',acao:'AVANCAR',observacao:''},root.cookie,'EQUIPE');
 assert.equal(hist.status,200,JSON.stringify(hist));
 f=(await abrir()).json.resultado.processo;
 assert.equal(f.etapa,'COLACAO_ENCERRAMENTO');
 await c.db.prepare("INSERT INTO dip_notas(processo_id,texto,autor_pessoa_id,registrada_em) VALUES(?1,'Nota interna ficticia da auditoria',?2,'2026-12-03T12:00:00.000Z')").bind(proc,pessoa).run();
 const aviso=await c.op('DIP.ALUNO.AVISAR',{id:proc,versao:f.versao,finalidade:'COLACAO',reenviar:false},root.cookie,'EQUIPE');
 assert.equal(aviso.status,200,JSON.stringify(aviso));
 const dest=await destinatarios(c.db,'DIP.COLACAO');
 assert.deepEqual(dest.map(x=>x.endereco+':'+x.papel),[USP+':PARA']);
 const todos=(await c.db.prepare('SELECT endereco,papel FROM int_mensagem_destinatarios').all()).results;
 assert.equal(todos.some(x=>x.endereco===DECLARADO),false);
 assert.equal(todos.some(x=>x.papel!=='PARA'),false);
 const acomp=await c.op('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,pedido_id:d.id},a.cookie);
 assert.equal(acomp.status,200,JSON.stringify(acomp));
 assert.equal(JSON.stringify(acomp.json).includes('Nota interna ficticia'),false);
 assert.equal(JSON.stringify(acomp.json).includes(DECLARADO),false);
});

test('auditoria: arquivo ainda pendente não libera a etapa; ensaio não vira processo real ao liberar o serviço',async t=>{
 const c=await preparar(t);
 const a=await c.login(cadastroFicticio.email,'sujeito-local-ficticio','ALUNO',{COL_LIBERADO:'0'});
 assert.equal(a.status,200,JSON.stringify(a));
 const d=pedido();
 const envio=await c.req('ALUNO','/api/operacoes/COL.PEDIDO.ENVIAR',{execucao_id:crypto.randomUUID(),dados:d},a.cookie,{COL_LIBERADO:'0'});
 assert.equal(envio.status,200,JSON.stringify(envio));
 assert.equal((await c.db.prepare('SELECT ensaio FROM col_pedidos WHERE solicitacao_id=?1').bind(d.id).first()).ensaio,1);
 const root=await c.login(cadastroFicticio.email,'sujeito-local-ficticio','EQUIPE');
 const pessoa=(await c.db.prepare("SELECT id FROM pes_pessoas WHERE numero_usp='000002'").first()).id;
 const s=await c.db.prepare('SELECT versao FROM sol_solicitacoes WHERE id=?1').bind(d.id).first();
 const dec=await c.op('SOL.IDENTIFICACAO.DECIDIR',{id:crypto.randomUUID(),solicitacao_id:d.id,versao:s.versao,decisao:'VINCULADA',pessoa_id:pessoa,motivo:'Protocolo de ensaio conferido na auditoria'},root.cookie,'EQUIPE');
 assert.equal(dec.status,200,JSON.stringify(dec));
 const proc=await c.db.prepare('SELECT id,ensaio,versao FROM dip_processos WHERE solicitacao_id=?1').bind(d.id).first();
 assert.equal(proc.ensaio,1);
 const cedo=await c.op('DIP.ETAPA.SALVAR',{id:proc.id,versao:proc.versao,etapa:'DADOS_PESSOAIS',acao:'AVANCAR',observacao:'',documentos_conferidos:d.anexos.map(x=>x.id)},root.cookie,'EQUIPE');
 assert.equal(cedo.json.motivo,'DOCUMENTOS_PENDENTES',JSON.stringify(cedo));
 assert.equal((await c.db.prepare("SELECT count(*) n FROM doc_documentos WHERE estado='NO_DRIVE' AND id IN (SELECT documento_id FROM col_documentos WHERE solicitacao_id=?1)").bind(d.id).first()).n,0);
 const gerar=await c.op('DIP.DOCUMENTO.GERAR',{id:proc.id,versao:proc.versao,documento_id:crypto.randomUUID(),tipo:'CERTIFICADO_CONCLUSAO',regenerar:false},root.cookie,'EQUIPE');
 assert.equal(gerar.json.motivo,'DOCUMENTO_EM_ENSAIO',JSON.stringify(gerar));
 const avisar=await c.op('DIP.ALUNO.AVISAR',{id:proc.id,versao:proc.versao,finalidade:'COLACAO',reenviar:false},root.cookie,'EQUIPE');
 assert.equal(avisar.json.motivo,'COL_ENSAIO_SEM_EMAIL',JSON.stringify(avisar));
 const rel=await c.op('DIP.RELATORIO.GERAR',{},root.cookie,'EQUIPE');
 assert.equal(rel.status,200,JSON.stringify(rel));
 assert.equal((rel.json.resultado.processos??[]).some(p=>p.id===proc.id),false);
 await c.db.prepare("INSERT INTO ins_periodos_letivos(id,ano,semestre,criado_em) VALUES('20251',2025,1,'2026-12-01T00:00:00.000Z')").run();
 const manual=crypto.randomUUID();
 const criou=await c.op('DIP.PROCESSO.ADICIONAR',{id:manual,numero_usp:'000002',periodo:'20251',habilitacoes:[{codigo:'0100',ano:2026}]},root.cookie,'EQUIPE');
 assert.equal(criou.status,200,JSON.stringify(criou));
 assert.equal((await c.db.prepare('SELECT ensaio FROM dip_processos WHERE id=?1').bind(manual).first()).ensaio,0);
 assert.equal((await c.db.prepare('SELECT ensaio FROM dip_processos WHERE id=?1').bind(proc.id).first()).ensaio,1);
 const vinculo=await c.op('DIP.PEDIDO.VINCULAR',{id:manual,versao:1,solicitacao_id:d.id,versao_pedido:(await c.db.prepare('SELECT versao FROM sol_solicitacoes WHERE id=?1').bind(d.id).first()).versao,motivo:'Tentativa de converter ensaio em processo real'},root.cookie,'EQUIPE');
 assert.notEqual(vinculo.json.resposta,'SUCESSO',JSON.stringify(vinculo));
 assert.equal((await c.db.prepare('SELECT solicitacao_id FROM dip_processos WHERE id=?1').bind(manual).first()).solicitacao_id,null);
 assert.equal((await c.db.prepare('SELECT count(*) n FROM int_mensagens').first()).n,0);
});

test('auditoria: vincular o pedido a outra pessoa tira da conta que enviou o poder de alterar a ficha',async t=>{
 const c=await preparar(t);
 const a=await c.login('remetente.auditoria@usp.br','auditoria-remetente');
 assert.equal(a.status,200,JSON.stringify(a));
 const d=pedido();
 assert.equal((await c.op('COL.PEDIDO.ENVIAR',d,a.cookie)).status,200);
 const root=await c.login(cadastroFicticio.email,'sujeito-local-ficticio','EQUIPE');
 const pessoa=(await c.db.prepare("SELECT id FROM pes_pessoas WHERE numero_usp='000002'").first()).id;
 const s=await c.db.prepare('SELECT versao FROM sol_solicitacoes WHERE id=?1').bind(d.id).first();
 const dec=await c.op('SOL.IDENTIFICACAO.DECIDIR',{id:crypto.randomUUID(),solicitacao_id:d.id,versao:s.versao,decisao:'VINCULADA',pessoa_id:pessoa,motivo:'Pedido conferido como de outra pessoa'},root.cookie,'EQUIPE');
 assert.equal(dec.status,200,JSON.stringify(dec));
 const antes=await c.db.prepare('SELECT rg_numero FROM dip_processos WHERE solicitacao_id=?1').bind(d.id).first();
 const aluno=await c.login(USP,'aluna-titular-auditoria');
 assert.equal(aluno.status,200,JSON.stringify(aluno));
 const visto=await c.op('COL.FORMULARIO.ABRIR',{},aluno.cookie);
 assert.equal(visto.status,200,JSON.stringify(visto));
 assert.equal(visto.json.resultado.pedido?.id,d.id);
 const consulta=await c.op('DOC.DOCUMENTOS.CONSULTAR',{},a.cookie);
 assert.equal(consulta.status,200,JSON.stringify(consulta));
 assert.equal(JSON.stringify(consulta.json).includes('000002'),false);
 const versao=(await c.db.prepare('SELECT versao FROM sol_solicitacoes WHERE id=?1').bind(d.id).first()).versao;
 const correcao=await c.op('COL.PEDIDO.CORRIGIR',{...d,chave_envio:'correcao-remetente-auditoria',versao,anexos:[],reutilizados:d.anexos.map(x=>({documento_id:x.id,tipo_codigo:x.tipo_codigo})),dados:{...d.dados,rg_numero:'RG ALTERADO PELO REMETENTE'}},a.cookie);
 const ficha=await c.db.prepare('SELECT rg_numero FROM dip_processos WHERE solicitacao_id=?1').bind(d.id).first();
 assert.notEqual(correcao.json.resposta,'SUCESSO',JSON.stringify({antes:antes.rg_numero,ficha:ficha.rg_numero,resposta:correcao.json.resposta}));
 assert.equal(ficha.rg_numero,antes.rg_numero);
});
