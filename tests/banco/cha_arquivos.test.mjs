// Arquivos do chamado de ponta a ponta (Chamados, etapa 2; seção 8): a mensagem
// registra, o adaptador REAL (Drive simulado) guarda na pasta do chamado, e só
// quem alcança o pedido abre. S-04, S-07, S-22, E-02.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cenarioCha,ok,um,sql,uuid,PESSOA,ENV_CHA} from './apoio/cha.mjs';
import {EDITA_TUDO} from './apoio/ate_filas.mjs';
import {INICIO} from './apoio/cenario.mjs';
import {googleFicticio,ligarAdaptador,entrar,pedir,adaptador,ORIGEM_ALUNO,ORIGEM_EQUIPE,ENV_P3} from './apoio/p3.mjs';
import {servicosGoogle,carregarAdaptador,simples} from './apoio/google_apps.mjs';
import {criarApi} from '../../worker/banco/api.mjs';
import {criarVerificador} from '../../worker/banco/google.mjs';
import {leituraPeloToken} from '../../worker/banco/modulos/doc/doc-leitura.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
import {identidadeDoAdaptador} from '../../worker/banco/identidade.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex'),PDF=Buffer.from('%PDF-1.4\narquivo ficticio do chamado');
async function preparar(t){
 const env={...ENV_CHA,...Object.fromEntries(['GOOGLE_CLIENTES','DOMINIOS_PERMITIDOS','ADAPTADOR_AUDIENCIAS','ORIGENS','SESSAO_EQUIPE_MINUTOS','SESSAO_ALUNO_MINUTOS','SESSAO_ULTIMO_USO_MINUTOS'].map(k=>[k,ENV_P3[k]]))};
 const c=await cenarioCha(t,{env});await ligarAdaptador(c.db);
 for(const k of ['SERVIDORA','SERVIDOR'])ok(await c.regras({pessoa:PESSOA[k]},{...EDITA_TUDO,'gerenciador-chamados':2}),k);
 await c.db.prepare("INSERT INTO doc_pastas(id,finalidade,nome,drive_pasta_id,estado,criada_em) VALUES(?1,'RAIZ_ALUNOS','Alunos','raiz-ficticia','NO_DRIVE',?2)").bind(uuid(890001),INICIO).run();
 const s=servicosGoogle({props:{PASTA_RECEBIDOS_ID:'pasta-recebidos-ficticia'}});s.arquivos.set('raiz-ficticia',{id:'raiz-ficticia',pasta:true,pai:null,lixeira:false,appProperties:{}});
 const {N,g}=carregarAdaptador(s);
 c.g=await googleFicticio();c.relogioW={get agora(){return c.agora();}};let n=60000;
 c.api=criarApi({env,db:c.db,verificador:criarVerificador({buscar:c.g.buscar,agora:()=>Date.parse(c.agora())}),agora:()=>c.agora(),novoUuid:()=>uuid(++n)});
 const cookie=(await entrar(c,{sub:'sub-ficticio-1',email:'um@exemplo.invalid'},{origem:ORIGEM_ALUNO})).enviar;
 c.pelaApi=(codigo,dados,exec=c.novo())=>pedir(c.api,'POST','/api/operacoes/'+codigo,{origem:ORIGEM_ALUNO,cookie,corpo:{execucao_id:exec,dados}}).then(r=>r.corpo);
 c.receber=(bilhete,bytes=PDF)=>Promise.resolve(N.receberArquivo(g,(rota,corpo)=>adaptador(c,rota,corpo).then(r=>r.corpo),c.novo,{bilhete,conteudo_base64:bytes.toString('base64')})).then(simples);
 c.drive=s;c.noDrive=id=>[...s.arquivos.values()].find(f=>f.appProperties?.gradipDocumento===id);
 c.anexo=(bytes=PDF)=>({id:c.novo(),tipo_codigo:'DOCUMENTO_ALUNO',formato:'PDF',tamanho_bytes:bytes.length,sha256:sha(bytes)});
 c.usar=id=>criarServico({env,db:c.db,agora:c.agora,novoUuid:c.novo}).alterar('DOC.LEITURA.USAR',{identidade:identidadeDoAdaptador({cliente:'ADAPTADOR_WORKSPACE',contaExecucao:'execucao@exemplo.invalid'}),execucao_id:c.novo(),dados:{leitura_id:id}});
 return c;
}

test('E-02/S-22: o arquivo vai para a pasta do chamado, com nome que diz de qual mensagem veio',async t=>{
 const c=await preparar(t),a=c.anexo(),id=c.novo();
 ok(await c.pelaApi('CHA.PEDIDO.ENVIAR',{id,chave_envio:c.novo(),assunto:'CHA.OUTRO',resumo:'Com arquivo',mensagem:'Segue o arquivo.',anexos:[a]}),'enviar');
 let m=ok(await c.pelaApi('CHA.PEDIDO.CONSULTAR',{id}));assert.deepEqual(m.mensagens[0].arquivos.map(x=>[x.nome,x.estado,x.reenviar]),[['Arquivo 1 - Pessoa Ficticia Um - '+m.protocolo+' - mensagem 1.pdf','AGUARDANDO_TRANSFERENCIA',1]]);
 const l=await c.pelaApi('DOC.ANEXO.LIBERAR',{documento_id:a.id});ok(l,'liberar');assert.deepEqual(await c.receber(l.devolvido.bilhete),{ok:true,erro:null,documento_id:a.id});
 const f=c.noDrive(a.id),pasta=c.drive.arquivos.get(f.pai);assert.ok(pasta.nome.startsWith(m.protocolo+' · '),pasta.nome);assert.equal(pasta.pai,'raiz-ficticia');
 // O segundo arquivo usa a mesma pasta.
 const b=c.anexo(Buffer.concat([PDF,Buffer.from('2')]));ok(await c.pelaApi('CHA.PEDIDO.COMPLEMENTAR',{id,texto:'Mais um.',anexos:[b]}));
 const lb=await c.pelaApi('DOC.ANEXO.LIBERAR',{documento_id:b.id});assert.deepEqual(await c.receber(lb.devolvido.bilhete,Buffer.concat([PDF,Buffer.from('2')])),{ok:true,erro:null,documento_id:b.id});
 assert.equal(c.noDrive(b.id).pai,f.pai);assert.equal((await um(c.db,'SELECT count(*) AS n FROM cha_pastas')).n,1);
 // O código do Drive não sai para ninguém.
 m=await c.pelaApi('CHA.PEDIDO.CONSULTAR',{id});assert.ok(!JSON.stringify(m).includes(f.id));assert.ok(!JSON.stringify(ok(await c.ver(id))).includes(f.id));
 assert.equal((await um(c.db,'SELECT pessoa_id AS p FROM doc_documentos WHERE id=?1',a.id)).p,null);
});

test('S-04/S-07: só quem alcança o pedido abre o arquivo, e a entrega confere de novo',async t=>{
 const c=await preparar(t),a=c.anexo(),id=c.novo();
 ok(await c.pelaApi('CHA.PEDIDO.ENVIAR',{id,chave_envio:c.novo(),assunto:'CHA.OUTRO',resumo:'Com arquivo',mensagem:'Segue.',anexos:[a]}));
 assert.notEqual((await c.op('CHA.ANEXO.ABRIR','TITULAR',{id,documento_id:a.id})).resposta,'SUCESSO','ainda não chegou ao Drive');
 await c.receber((await c.pelaApi('DOC.ANEXO.LIBERAR',{documento_id:a.id})).devolvido.bilhete);
 // Quem mandou abre no portal dele.
 const dele=await c.pelaApi('DOC.DOCUMENTO.ABRIR',{documento_id:a.id});ok(dele,'titular');ok(await c.usar((await leituraPeloToken(c.db,dele.devolvido.leitura)).id),'entrega ao titular');
 ok(await c.atribuir(id,'SERVIDORA','TITULAR',{servico:'CHA.OUTRO',origem:'CHA'}));
 assert.equal((await c.op('CHA.ANEXO.ABRIR','SERVIDOR',{id,documento_id:a.id})).resposta,'NEGADO');
 const abrir=()=>c.op('CHA.ANEXO.ABRIR','SERVIDORA',{id,documento_id:a.id});
 const r=await abrir();ok(r,'responsável');const l=await leituraPeloToken(c.db,r.devolvido.leitura);ok(await c.usar(l.id),'entrega');assert.equal((await c.usar(l.id)).motivo,'LEITURA_INDISPONIVEL','uso único');
 // Transferido entre o clique e a entrega: não entrega.
 const r2=await abrir();ok(r2);const l2=await leituraPeloToken(c.db,r2.devolvido.leitura);ok(await c.transferir(id,'SERVIDOR','SERVIDORA',{servico:'CHA.OUTRO',origem:'CHA'}));
 assert.equal((await c.usar(l2.id)).motivo,'LEITURA_INDISPONIVEL');
 // Documento de outro pedido não abre por este.
 const outro=await c.novoChamado();assert.notEqual((await c.op('CHA.ANEXO.ABRIR','TITULAR',{id:outro,documento_id:a.id})).resposta,'SUCESSO');
});

test('Arquivo recusado não deixa pedido pela metade',async t=>{
 const c=await preparar(t),id=c.novo(),base={id,chave_envio:c.novo(),assunto:'CHA.OUTRO',resumo:'Com arquivo',mensagem:'Segue.'};
 assert.equal((await c.pelaApi('CHA.PEDIDO.ENVIAR',{...base,anexos:[{...c.anexo(),formato:'GIF'}]})).motivo,'FORMATO_NAO_ACEITO');
 assert.equal((await c.pelaApi('CHA.PEDIDO.ENVIAR',{...base,anexos:Array.from({length:6},()=>c.anexo())})).motivo,'ARQUIVOS_DEMAIS');
 const a=c.anexo();ok(await c.pelaApi('CHA.PEDIDO.ENVIAR',{...base,anexos:[a]}));
 assert.equal((await c.pelaApi('CHA.PEDIDO.COMPLEMENTAR',{id,texto:'De novo.',anexos:[a]})).motivo,'DOCUMENTO_EXISTENTE');
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM cha_mensagens')).n,1);
});
