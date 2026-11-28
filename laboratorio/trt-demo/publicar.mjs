// Operador único do ambiente ISOLADO. Nunca lê configuração do B5 nem
// admite nomes arbitrários de Worker/banco. Sem --executar é só plano local.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {randomBytes,randomUUID} from 'node:crypto';
import {RAIZ,construir} from './construir.mjs';
import {MARCA,ENCERRA_EM} from './worker.mjs';

const argv=process.argv.slice(2),valor=k=>argv.includes(k)?argv[argv.indexOf(k)+1]:null;
const DB='gradip-demo-congregacao-20261130';
const WORKERS={ALUNO:'gradip-demo-aluno-20261130',EQUIPE:'gradip-demo-equipe-20261130'};
const saida=resolve(valor('--saida')??join(process.env.LOCALAPPDATA??RAIZ,'GRADIP','Congregacao-20261130','operacao-privada'));
const ferramentas=resolve(valor('--ferramentas')??RAIZ);
const provaPath=resolve(valor('--prova-p2')??join(process.env.LOCALAPPDATA??RAIZ,'GRADIP','P2-homologacao','prova.json'));
if(!argv.includes('--executar')){
 console.log(JSON.stringify({demonstracao_congregacao:'PLANO',novos_recursos:{banco:DB,workers:Object.values(WORKERS)},acesso:'SENHA_DE_DEMONSTRACAO',dados:'DUAS_PESSOAS_FICTICIAS',google:false,emails:false,crons:false,ambientes_existentes_alterados:false,encerra_em:ENCERRA_EM,executar:'Acrescentar --executar. Prova P2 e perfil institucional são conferidos antes de criar recursos.'}));process.exit(0);
}
mkdirSync(saida,{recursive:true});
const estadoPath=join(saida,'estado-privado.json'),segredosPath=join(saida,'segredos-privados.json');
let etapa='preflight',logSeq=0;
try{
 if(new Date().toISOString()>=ENCERRA_EM)throw new Error('JANELA_DA_APRESENTACAO_ENCERRADA');
 const prova=JSON.parse(readFileSync(provaPath,'utf8'));
 if(prova.nome!=='gradip-homologacao'||!/^[0-9a-f]{32}$/i.test(prova.conta_esperada??''))throw new Error('PROVA_INSTITUCIONAL_INVALIDA');
 const require=createRequire(join(ferramentas,'package.json')),bin=join(dirname(require.resolve('wrangler/package.json')),'bin/wrangler.js');
 const env={...process.env,CLOUDFLARE_ACCOUNT_ID:prova.conta_esperada,CLOUDFLARE_AUTH_PROFILE:'gradip-institucional',WRANGLER_SEND_METRICS:'false',WRANGLER_SEND_ERROR_REPORTS:'false',CI:'1',NO_COLOR:'1',WRANGLER_LOG_PATH:join(saida,'wrangler-privado.log')};
 for(const k of ['CLOUDFLARE_API_TOKEN','CF_API_TOKEN','CLOUDFLARE_API_KEY','CF_API_KEY','CLOUDFLARE_EMAIL','CF_EMAIL'])delete env[k];
 // Config de controle NOVA: impede o CLI de descobrir configs do repositório.
 const controle=join(saida,'controle.json');writeFileSync(controle,JSON.stringify({name:'gradip-demo-controle-20261130',account_id:prova.conta_esperada,compatibility_date:'2026-11-28'}));
 const wr=(args)=>{
   const r=spawnSync(process.execPath,[bin,...args,'--config',controle,'--profile','gradip-institucional'],{cwd:saida,env,input:'y\n',encoding:'utf8',timeout:600000});
   const log=String(r.stdout??'')+'\n'+String(r.stderr??'');writeFileSync(join(saida,String(++logSeq).padStart(3,'0')+'-wrangler-privado.txt'),log);
   if(r.status!==0)throw new Error('WRANGLER_FALHOU_'+etapa.toUpperCase());return String(r.stdout??'');
 };
 const json=s=>{const limpo=s.replace(/\x1b\[[0-9;]*m/g,'').trim();for(const i of [0,...Array.from(limpo.matchAll(/\n(?=[\[{])/g),m=>m.index+1)])try{return JSON.parse(limpo.slice(i));}catch{}throw new Error('WRANGLER_JSON_INVALIDO');};
 const conta=json(wr(['whoami','--json']));if(!conta.accounts?.some(a=>a.id===prova.conta_esperada))throw new Error('PERFIL_NAO_CONFERE_COM_PROVA');
 let estado=existsSync(estadoPath)?JSON.parse(readFileSync(estadoPath,'utf8')):{marca:MARCA,conta:prova.conta_esperada,banco:DB,workers:WORKERS};
 if(estado.marca!==MARCA||estado.conta!==prova.conta_esperada||estado.banco!==DB||JSON.stringify(estado.workers)!==JSON.stringify(WORKERS))throw new Error('ESTADO_PRIVADO_DIVERGENTE');
 const salvar=()=>writeFileSync(estadoPath,JSON.stringify(estado,null,2),{mode:0o600});
 let bancos=json(wr(['d1','list','--json'])),alvo=bancos.filter(b=>b.name===DB);
 if(alvo.length>1||(!estado.id&&alvo.length))throw new Error('BANCO_EXISTENTE_SEM_PROVA_DESTA_EXECUCAO');
 if(estado.id&&(!alvo.length||alvo[0].uuid!==estado.id))throw new Error('UUID_DA_DEMONSTRACAO_DIVERGENTE');
 if(!estado.id){etapa='criacao_isolada';salvar();wr(['d1','create',DB,'--update-config=false']);bancos=json(wr(['d1','list','--json']));alvo=bancos.filter(b=>b.name===DB);if(alvo.length!==1)throw new Error('NOVO_D1_NAO_CONFIRMADO');estado.id=alvo[0].uuid;salvar();}
 if(estado.id===prova.id)throw new Error('BANCO_COMPARTILHADO_RECUSADO');
 etapa='build';console.log('Construindo dois portais exclusivos da demonstração...');const artefatos=join(saida,'artefatos');await construir(artefatos,{ferramentas});
 const config={name:WORKERS.ALUNO,account_id:prova.conta_esperada,main:join(RAIZ,'laboratorio/trt-demo/worker.mjs'),compatibility_date:'2026-11-28',workers_dev:true,preview_urls:false,d1_databases:[{binding:'BANCO',database_name:DB,database_id:estado.id,migrations_dir:join(artefatos,'migrations')}],assets:{directory:join(artefatos,'aluno'),binding:'ASSETS',not_found_handling:'single-page-application',run_worker_first:true},vars:{AMBIENTE:MARCA,DEMO_PORTAL:'ALUNO'},triggers:{crons:[]}};
 const escreverConfig=c=>writeFileSync(controle,JSON.stringify(c,null,2));escreverConfig(config);
 etapa='migrations';wr(['d1','migrations','apply','BANCO','--remote']);
 const consulta=q=>json(wr(['d1','execute','BANCO','--remote','--json','--command',q]));
 const resultado=r=>r.flatMap(a=>a.results??[]);
 const tabelas=resultado(consulta("SELECT name FROM sqlite_master WHERE type='table' AND name='demo_congregacao'"));
 etapa='carga_ficticia';
 if(!tabelas.length){wr(['d1','execute','BANCO','--remote','--file',join(artefatos,'semente.sql')]);}
 const marcador=resultado(consulta('SELECT marca FROM demo_congregacao WHERE id=1'));if(marcador.length!==1||marcador[0].marca!==MARCA)throw new Error('MARCADOR_DA_DEMONSTRACAO_DIVERGENTE');
 const segredos=existsSync(segredosPath)?JSON.parse(readFileSync(segredosPath,'utf8')):{DEMO_SENHA:randomBytes(18).toString('hex'),IMPRESSAO_CHAVE:randomBytes(32).toString('hex')};
 if(typeof segredos.DEMO_SENHA!=='string'||segredos.DEMO_SENHA.length<24||typeof segredos.IMPRESSAO_CHAVE!=='string'||segredos.IMPRESSAO_CHAVE.length<32)throw new Error('SEGREDOS_DA_DEMONSTRACAO_INVALIDOS');
 writeFileSync(segredosPath,JSON.stringify(segredos),{mode:0o600});estado.urls??={};
 for(const p of ['ALUNO','EQUIPE']){
   etapa='deploy_'+p.toLowerCase();escreverConfig({...config,name:WORKERS[p],assets:{...config.assets,directory:join(artefatos,p.toLowerCase())},vars:{AMBIENTE:MARCA,DEMO_PORTAL:p}});
   const log=wr(['deploy','--secrets-file',segredosPath,'--no-autoconfig']);const url=log.match(/https:\/\/gradip-demo-(?:aluno|equipe)-20261130\.[a-z0-9-]+\.workers\.dev\b/)?.[0];if(!url)throw new Error('URL_DEMONSTRACAO_NAO_CONFIRMADA');estado.urls[p]=url;salvar();
 }
 escreverConfig(config);
 const auth='Basic '+Buffer.from('apresentacao:'+segredos.DEMO_SENHA).toString('base64');
 const pedir=async(p,path,{body,method='POST',cookie}={})=>{
   const r=await fetch(estado.urls[p]+path,{method,headers:{authorization:auth,origin:estado.urls[p],'x-gradip-requisicao':'1','content-type':'application/json',...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});
   let j;try{j=await r.json();}catch{throw new Error('SMOKE_RESPOSTA_NAO_JSON');}if(!r.ok||j.erro||(j.resposta&&!['SUCESSO','REPETICAO'].includes(j.resposta)))throw new Error('SMOKE_'+(j.erro??j.motivo??r.status));return {j,cookie:r.headers.get('set-cookie')?.split(';')[0]};
 };
 etapa='smoke';
 for(const p of ['ALUNO','EQUIPE']){
   if((await fetch(estado.urls[p]+'/__demo/contexto')).status!==401)throw new Error('ACESSO_ANONIMO_NAO_BLOQUEADO');
   const v=await fetch(estado.urls[p]+'/__demo/contexto',{headers:{authorization:auth}});if(!v.ok||(await v.json()).portal!==p)throw new Error('PORTAL_PUBLICADO_DIVERGENTE');
 }
 if(!estado.smoke_concluido){
   const cookies={};try{
     for(const p of ['ALUNO','EQUIPE'])cookies[p]=(await pedir(p,'/api/sessao',{body:{credencial:'DEMONSTRACAO_'+p}})).cookie;
     estado.smoke??={id:randomUUID(),execucao:randomUUID(),chave:randomUUID()};salvar();
     const operar=(p,c,d,execucao_id=randomUUID())=>pedir(p,'/api/operacoes/'+c,{cookie:cookies[p],body:{execucao_id,dados:d}});
     const context=(await operar('ALUNO','TRT.FORMULARIO.CONSULTAR',{})).j.resultado;
     const d={id:estado.smoke.id,chave_envio:estado.smoke.chave,nome_informado:context.nome,numero_usp_informado:context.numero_usp,ingresso_ano:2024,email_contato:'aluna@exemplo.invalid',justificativa:'Ensaio fictício de preparação da apresentação. Nenhum requerimento real.',confirmou:true,ciente_pendente:true,divergencia:false,declaracao_versao:context.declaracao_versao};
     const r=await operar('ALUNO','TRT.PEDIDO.ENVIAR',d,estado.smoke.execucao);if(r.j.resultado?.id!==d.id)throw new Error('SMOKE_IDENTIFICADOR_DIVERGENTE');
     const ficha=(await operar('EQUIPE','TRT.PEDIDO.ABRIR',{id:d.id})).j.resultado;
     if(ficha.estado==='PENDENTE')await operar('EQUIPE','TRT.PEDIDO.CONCLUIR',{id:d.id,versao:ficha.versao});
     const fim=(await operar('EQUIPE','TRT.PEDIDO.ABRIR',{id:d.id})).j.resultado;if(fim.estado!=='CONCLUIDO')throw new Error('SMOKE_CONCLUSAO_NAO_CONFIRMADA');
     estado.smoke_concluido=true;salvar();
   }finally{let falhaSaida=false;for(const p of Object.keys(cookies))if(cookies[p])try{await pedir(p,'/api/sessao',{cookie:cookies[p],method:'DELETE'});}catch{falhaSaida=true;}if(falhaSaida)throw new Error('SMOKE_SAIDA_NAO_CONFIRMADA');}
 }
 const fk=resultado(consulta('PRAGMA foreign_key_check'));if(fk.length)throw new Error('VIOLACAO_FK_NA_DEMONSTRACAO');
 const catalogo=resultado(consulta("SELECT (SELECT count(*) FROM d1_migrations) AS migrations,(SELECT count(*) FROM trt_pedidos) AS pedidos,(SELECT count(*) FROM ace_sessoes WHERE encerrada_em IS NULL) AS sessoes_abertas"))[0];
 if(catalogo.migrations!==15||catalogo.sessoes_abertas!==0)throw new Error('FECHO_DO_SMOKE_DIVERGENTE');
 writeFileSync(join(saida,'ACESSO_PRIVADO.txt'),'DEMONSTRAÇÃO COM DADOS FICTÍCIOS\nAluno: '+estado.urls.ALUNO+'/#/aluno/trancamento-total\nEquipe: '+estado.urls.EQUIPE+'/#/servidor/gerenciador-trancamento\nUsuário: apresentacao\nSenha: '+segredos.DEMO_SENHA+'\nEncerra automaticamente: '+ENCERRA_EM+'\n',{mode:0o600});
 const resumo={demonstracao_congregacao:'OK',banco:'NOVO_EXCLUSIVO',portais_publicados:2,urls:estado.urls,smoke:'RECEBIMENTO_E_CONCLUSAO_CONFIRMADOS',migrations:catalogo.migrations,violacoes_fk:0,sessoes_do_smoke_abertas:0,autenticacao:'DEMONSTRATIVA_SOB_SENHA',emails_enviados:0,google_acessado:false,crons:0,b5_alterado:false,acesso:'ACESSO_PRIVADO.txt na pasta privada da operação',encerra_em:ENCERRA_EM};
 writeFileSync(join(saida,'RESUMO_SANITIZADO.json'),JSON.stringify(resumo,null,2));console.log(JSON.stringify(resumo));
}catch(e){console.log(JSON.stringify({demonstracao_congregacao:'INTERROMPIDA',etapa,motivo:/^[A-Z0-9_]+$/.test(e.message)?e.message:'FALHA_LOCAL_DE_OPERACAO',orientacao:'Preservar a pasta privada; não publicar logs/config/segredos no Git. Não repetir contra homologação nem trocar o alvo.'}));process.exitCode=2;}
