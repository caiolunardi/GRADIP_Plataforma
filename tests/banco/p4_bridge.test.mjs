// GRADIP Bridge: o portal da equipe aceita a extensão só na lista de leitura,
// com a sessão que a pessoa já tem. D1 local e dados fictícios.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {novoBanco} from './apoio/d1_local.mjs';
import {fixtureGoogle} from '../trt/piloto-google-fixture.mjs';
import {criarDemonstracao,MARCA,MARCA_REAL} from '../../laboratorio/trt-demo/worker.mjs';
import {prepararBaseRealB7,cadastroFicticio,VARS_B7} from '../colacao/portal-fixture.mjs';
import {BRIDGE_ORIGEM,BRIDGE_ROTAS} from '../../shared/bridge.mjs';

test('Bridge: a lista de rotas é curta e só de leitura',()=>{
 assert.deepEqual([...BRIDGE_ROTAS],['/api/sessao/consultar','/api/operacoes/RC.CONTAGEM.CONSULTAR']);assert.ok(Object.isFrozen(BRIDGE_ROTAS));
});
test('Bridge: conta e regras com a sessão da equipe; qualquer outra rota, origem, portal ou base é recusada',{timeout:180000},async t=>{
 const c=await novoBanco();t.after(()=>c.fechar());await prepararBaseRealB7(c.db);const g=await fixtureGoogle(),w=criarDemonstracao({buscarChaves:g.g.buscar});
 const env={...VARS_B7,AMBIENTE:MARCA_REAL,PORTAL_REAL:'1',LOGIN_EMAIL_ALTERNATIVO:'1',PESSOAS_ATIVO:'1',FORMULARIOS_ATIVO:'1',BANCO:c.db,GOOGLE_CLIENTES:cadastroFicticio.google_client_id,PILOTO_CONTAS:cadastroFicticio.email,DOMINIOS_PERMITIDOS:'usp.br',IMPRESSAO_CHAVE:'chave-ficticia-de-entrada-bridge-000000000000'};
 const host=p=>p==='ALUNO'?'https://aluno.fixture.invalid':'https://equipe.fixture.invalid';
 const req=async(caminho,{portal='EQUIPE',origem=BRIDGE_ORIGEM,cookie,corpo={},metodo='POST',cabecalhos={},extra={}}={})=>{
  const r=await w.fetch(new Request(host(portal)+caminho,{method:metodo,headers:{...(origem?{origin:origem}:{}),'content-type':'application/json','x-gradip-requisicao':'1',...(cookie?{cookie}:{}),...cabecalhos},...(metodo==='POST'?{body:JSON.stringify(corpo)}:{})}),{...env,...extra,DEMO_PORTAL:portal});
  const texto=await r.text();return {status:r.status,json:texto?JSON.parse(texto):null,cookie:r.headers.get('set-cookie')?.split(';')[0],cabecalhos:r.headers};};
 const credencial=async()=>({credencial:await g.token({email:cadastroFicticio.email,sub:'sujeito-local-ficticio',aud:cadastroFicticio.google_client_id,hd:'usp.br'})});
 const equipe=await req('/api/sessao',{origem:host('EQUIPE'),corpo:await credencial()}),aluno=await req('/api/sessao',{portal:'ALUNO',origem:host('ALUNO'),corpo:await credencial()});
 assert.equal(equipe.status,200,JSON.stringify(equipe.json));const cookie=equipe.cookie;
 const op=(codigo,dados,o={})=>req('/api/operacoes/'+codigo,{cookie,corpo:{execucao_id:crypto.randomUUID(),dados},...o});

 const conta=await req('/api/sessao/consultar',{cookie});
 assert.equal(conta.status,200,JSON.stringify(conta.json));assert.equal(conta.json.conta.email,cadastroFicticio.email);assert.equal(conta.cookie,undefined);
 const regras=await op('RC.CONTAGEM.CONSULTAR',{conferencia:true});
 assert.equal(regras.status,200,JSON.stringify(regras.json));assert.ok(Array.isArray(regras.json.resultado.conjuntos));
 assert.equal(regras.cabecalhos.get('access-control-allow-origin'),BRIDGE_ORIGEM);

 assert.deepEqual((await req('/api/sessao/consultar')).json,{erro:'SESSAO_AUSENTE'});
 assert.equal((await req('/api/sessao/consultar',{cookie,cabecalhos:{'x-gradip-requisicao':'0'}})).json.erro,'CABECALHO_AUSENTE');
 const recusada=async(r,o)=>assert.deepEqual([(await r).status,(await r).json],[403,{erro:'ORIGEM_NAO_PERMITIDA'}],o);
 for(const codigo of ['PES.PESSOAS.LISTAR','PES.FICHA.ABRIR','RC.CONJUNTOS.CONSULTAR','RC.CONJUNTO.SALVAR','DIP.HISTORICO.ANALISAR','ACE.PORTAL.CONFIGURAR','RC.CONTAGEM.CONSULTAR/','rc.contagem.consultar'])await recusada(op(codigo,{}),codigo);
 await recusada(req('/api/sessao',{corpo:await credencial()}),'login');
 await recusada(req('/api/sessao',{cookie,metodo:'DELETE'}),'saída');
 await recusada(req('/api/sessao/consultar',{cookie,metodo:'OPTIONS'}),'preflight');
 await recusada(req('/api/adaptador/reservar',{cookie}),'adaptador');
 for(const origem of ['chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',BRIDGE_ORIGEM+'.invalid','https://outro.invalid','null'])await recusada(req('/api/sessao/consultar',{cookie,origem}),origem);
 await recusada(req('/api/sessao/consultar',{portal:'ALUNO',cookie:aluno.cookie}),'portal do aluno');
 await recusada(req('/api/sessao/consultar',{cookie,extra:{PORTAL_REAL:'0',AMBIENTE:MARCA}}),'fora da base real');
 // A sessão continua valendo e nada foi encerrado pelas tentativas.
 assert.equal((await req('/api/sessao/consultar',{cookie})).status,200);
});
