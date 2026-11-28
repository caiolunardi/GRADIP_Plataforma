// Piloto com Google real nos dois URLs beta. Não admite alvos arbitrários.
// O D1 do B5 não é consultado ou alterado. Sem --executar é só plano local.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {conferirCadastro,hashCadastro,sqlCadastro} from './cadastro-google.mjs';
import {RAIZ,construir} from './construir.mjs';
import {MARCA,ENCERRA_EM} from './worker.mjs';

const argv=process.argv.slice(2),valor=k=>argv.includes(k)?argv[argv.indexOf(k)+1]:null;
const DB='gradip-demo-congregacao-20261130';
const WORKERS={ALUNO:'gradip-plataforma-beta',EQUIPE:'gradip-servidores-beta'};
const URLS={ALUNO:'https://gradip-plataforma-beta.gradip-usp.workers.dev',EQUIPE:'https://gradip-servidores-beta.gradip-usp.workers.dev'};
const saida=resolve(valor('--saida')??join(process.env.LOCALAPPDATA??RAIZ,'GRADIP','Congregacao-20261130','operacao-google-privada'));
const configGooglePath=resolve(valor('--config-google')??join(saida,'config-google-privada.json'));
const ferramentas=resolve(valor('--ferramentas')??RAIZ);
const provaPath=resolve(valor('--prova-p2')??join(process.env.LOCALAPPDATA??RAIZ,'GRADIP','P2-homologacao','prova.json'));
if(!argv.includes('--executar')){
 console.log(JSON.stringify({demonstracao_congregacao:'PLANO',novo_banco:DB,workers_beta_existentes:WORKERS,urls:URLS,acesso:'LOGIN_GOOGLE_REAL_AO_ABRIR_FORMULARIO',dados:'CADASTRO_ACADEMICO_DE_TESTE',google:'IDENTIDADE_REAL_CONFERIDA',emails:false,crons:false,backup_de_versoes:'OBRIGATORIO_ANTES_DA_PUBLICACAO',b5_alterado:false,encerra_em:ENCERRA_EM,apos_prazo:'PREVIAS_BETA_PUBLICAS_CONTINUAM',executar:'Acrescentar --executar. Publica temporariamente nos dois Workers beta existentes, após conferir conta e preservar as versões atuais.'}));process.exit(0);
}
mkdirSync(saida,{recursive:true});
const estadoPath=join(saida,'estado-privado.json'),segredosPath=join(saida,'segredos-google-privados.json');
let etapa='preflight',logSeq=0;
try{
 if(new Date().toISOString()>=ENCERRA_EM)throw new Error('JANELA_DA_APRESENTACAO_ENCERRADA');
 const prova=JSON.parse(readFileSync(provaPath,'utf8').replace(/^\uFEFF/,''));
 if(prova.nome!=='gradip-homologacao'||!/^[0-9a-f]{32}$/i.test(prova.conta_esperada??''))throw new Error('PROVA_INSTITUCIONAL_INVALIDA');
 if(!existsSync(configGooglePath))throw new Error('CONFIGURACAO_GOOGLE_PRIVADA_AUSENTE');
 const perfil=valor('--perfil')??'default';
 if(!/^[a-zA-Z0-9_-]+$/.test(perfil))throw new Error('PERFIL_INVALIDO');
 const cadastro=conferirCadastro(JSON.parse(readFileSync(configGooglePath,'utf8').replace(/^\uFEFF/,'')));
 const require=createRequire(join(ferramentas,'package.json')),bin=join(dirname(require.resolve('wrangler/package.json')),'bin/wrangler.js');
 const env={...process.env,CLOUDFLARE_ACCOUNT_ID:prova.conta_esperada,CLOUDFLARE_AUTH_PROFILE:perfil,WRANGLER_SEND_METRICS:'false',WRANGLER_SEND_ERROR_REPORTS:'false',CI:'1',NO_COLOR:'1',WRANGLER_LOG_PATH:join(saida,'wrangler-privado.log')};
 for(const k of ['CLOUDFLARE_API_TOKEN','CF_API_TOKEN','CLOUDFLARE_API_KEY','CF_API_KEY','CLOUDFLARE_EMAIL','CF_EMAIL'])delete env[k];
 // Config de controle NOVA: impede o CLI de descobrir configs do repositório.
 const controle=join(saida,'controle.json');writeFileSync(controle,JSON.stringify({name:'gradip-demo-controle-20261130',account_id:prova.conta_esperada,compatibility_date:'2026-11-28'}));
 const wr=(args)=>{
   const r=spawnSync(process.execPath,[bin,...args,'--config',controle],{cwd:saida,env,input:'y\n',encoding:'utf8',timeout:600000});
   const log=String(r.stdout??'')+'\n'+String(r.stderr??'');writeFileSync(join(saida,String(++logSeq).padStart(3,'0')+'-wrangler-privado.txt'),log);
   if(r.status!==0)throw new Error('WRANGLER_FALHOU_'+etapa.toUpperCase());return String(r.stdout??'');
 };
 const json=s=>{const limpo=s.replace(/\x1b\[[0-9;]*m/g,'').trim();for(const i of [0,...Array.from(limpo.matchAll(/\n(?=[\[{])/g),m=>m.index+1)])try{return JSON.parse(limpo.slice(i));}catch{}throw new Error('WRANGLER_JSON_INVALIDO');};
 const conta=json(wr(['whoami','--json']));if(!conta.accounts?.some(a=>a.id===prova.conta_esperada))throw new Error('PERFIL_NAO_CONFERE_COM_PROVA');
 let estado=existsSync(estadoPath)?JSON.parse(readFileSync(estadoPath,'utf8')):{marca:MARCA,conta:prova.conta_esperada,banco:DB,workers:WORKERS};
 if(estado.marca!==MARCA||estado.conta!==prova.conta_esperada||estado.banco!==DB||JSON.stringify(estado.workers)!==JSON.stringify(WORKERS))throw new Error('ESTADO_PRIVADO_DIVERGENTE');
 estado.perfil=perfil;
 const salvar=()=>writeFileSync(estadoPath,JSON.stringify(estado,null,2),{mode:0o600});
 let bancos=json(wr(['d1','list','--json'])),alvo=bancos.filter(b=>b.name===DB);
 // Se o encaminhamento anterior já criou o D1 fictício, reaproveitar só
 // com a prova privada exata daquela operação. Não adotar banco pelo nome.
 for(const [pasta,nomes] of [['operacao-beta-privada',WORKERS],['operacao-privada',{ALUNO:'gradip-demo-aluno-20261130',EQUIPE:'gradip-demo-equipe-20261130'}]]){
   const legadoPath=join(dirname(saida),pasta,'estado-privado.json');
   if(!estado.id&&alvo.length===1&&existsSync(legadoPath)){const antigo=JSON.parse(readFileSync(legadoPath,'utf8'));if(antigo.marca===MARCA&&antigo.conta===prova.conta_esperada&&antigo.banco===DB&&antigo.id===alvo[0].uuid&&JSON.stringify(antigo.workers)===JSON.stringify(nomes)){estado.id=antigo.id;estado.d1_reaproveitado_da_operacao_anterior=true;salvar();}}
 }
 if(alvo.length>1||(!estado.id&&alvo.length))throw new Error('BANCO_EXISTENTE_SEM_PROVA_DESTA_EXECUCAO');
 if(estado.id&&(!alvo.length||alvo[0].uuid!==estado.id))throw new Error('UUID_DA_DEMONSTRACAO_DIVERGENTE');
 // Guardar a implantação ativa dos DOIS portais antes da primeira escrita.
 // Não adotar um canário/rollout dividido nem versão desconhecida.
 etapa='backup_beta';estado.backups??={};
 const atual=p=>{const ds=json(wr(['deployments','list','--name',WORKERS[p],'--json']));if(!Array.isArray(ds)||!ds.length)throw new Error('IMPLANTACAO_BETA_NAO_CONFIRMADA');const ultimo=ds.toSorted((a,b)=>String(a.created_on).localeCompare(String(b.created_on))).at(-1);if(ultimo.versions?.length!==1||ultimo.versions[0].percentage!==100||!/^[-0-9a-f]{36}$/i.test(ultimo.versions[0].version_id??''))throw new Error('TRAFEGO_BETA_NAO_UNITARIO');return ultimo;};
 for(const p of ['ALUNO','EQUIPE'])if(!estado.backups[p]){const deployment=atual(p),versao=deployment.versions[0].version_id;const detalhe=json(wr(['versions','view',versao,'--name',WORKERS[p],'--json']));if(detalhe.id!==versao)throw new Error('BACKUP_BETA_DIVERGENTE');writeFileSync(join(saida,'backup-beta-'+p.toLowerCase()+'.json'),JSON.stringify({worker:WORKERS[p],url:URLS[p],deployment,detalhe},null,2),{mode:0o600});estado.backups[p]={worker:WORKERS[p],versao};salvar();}
 if(!estado.id){etapa='criacao_isolada';salvar();wr(['d1','create',DB,'--update-config=false']);bancos=json(wr(['d1','list','--json']));alvo=bancos.filter(b=>b.name===DB);if(alvo.length!==1)throw new Error('NOVO_D1_NAO_CONFIRMADO');estado.id=alvo[0].uuid;salvar();}
 if(estado.id===prova.id)throw new Error('BANCO_COMPARTILHADO_RECUSADO');
 etapa='build';console.log('Construindo dois portais exclusivos da demonstração...');const artefatos=join(saida,'artefatos');await construir(artefatos,{ferramentas,googleClient:cadastro.google_client_id});
 const config={name:WORKERS.ALUNO,account_id:prova.conta_esperada,main:join(RAIZ,'laboratorio/trt-demo/worker.mjs'),compatibility_date:'2026-11-28',workers_dev:true,preview_urls:false,d1_databases:[{binding:'BANCO',database_name:DB,database_id:estado.id,migrations_dir:join(artefatos,'migrations')}],assets:{directory:join(artefatos,'aluno'),binding:'ASSETS',not_found_handling:'single-page-application',run_worker_first:true},vars:{AMBIENTE:MARCA,DEMO_PORTAL:'ALUNO',GOOGLE_CLIENTES:cadastro.google_client_id,DOMINIOS_PERMITIDOS:'usp.br',PILOTO_CONTAS:cadastro.email},triggers:{crons:[]}};
 const escreverConfig=c=>writeFileSync(controle,JSON.stringify(c,null,2));escreverConfig(config);
 etapa='migrations';wr(['d1','migrations','apply','BANCO','--remote']);
 const consulta=q=>json(wr(['d1','execute','BANCO','--remote','--json','--command',q]));
 const resultado=r=>r.flatMap(a=>a.results??[]);
 const tabelas=resultado(consulta("SELECT name FROM sqlite_master WHERE type='table' AND name='demo_congregacao'"));
 etapa='carga_ficticia';
 if(!tabelas.length){wr(['d1','execute','BANCO','--remote','--file',join(artefatos,'semente.sql')]);}
 const marcador=resultado(consulta('SELECT marca FROM demo_congregacao WHERE id=1'));if(marcador.length!==1||marcador[0].marca!==MARCA)throw new Error('MARCADOR_DA_DEMONSTRACAO_DIVERGENTE');
 const tabelasCadastro=resultado(consulta("SELECT name FROM sqlite_master WHERE type='table' AND name='demo_cadastros'")),hash=hashCadastro(cadastro);
 if(tabelasCadastro.length){const c=resultado(consulta('SELECT hash_config FROM demo_cadastros WHERE id=1'));if(c.length!==1||c[0].hash_config!==hash)throw new Error('CADASTRO_DE_TESTE_DIVERGENTE');}
 else {const carga=join(saida,'cadastro-google-privado.sql');writeFileSync(carga,sqlCadastro(cadastro).join(';\n')+';\n',{mode:0o600});wr(['d1','execute','BANCO','--remote','--file',carga]);}
 estado.cadastro_hash=hash;salvar();
 const segredos=existsSync(segredosPath)?JSON.parse(readFileSync(segredosPath,'utf8')):{IMPRESSAO_CHAVE:randomBytes(32).toString('hex')};
 if(typeof segredos.IMPRESSAO_CHAVE!=='string'||segredos.IMPRESSAO_CHAVE.length<32)throw new Error('SEGREDOS_DA_DEMONSTRACAO_INVALIDOS');
 writeFileSync(segredosPath,JSON.stringify(segredos),{mode:0o600});estado.urls??={};
 if(!Number.isInteger(estado.marco_google_seq)){estado.marco_google_seq=resultado(consulta('SELECT coalesce(max(seq),0) AS n FROM aud_eventos'))[0].n;salvar();}
 for(const p of ['ALUNO','EQUIPE']){
   const corrente=atual(p).versions[0].version_id;
   if(corrente!==estado.backups[p].versao&&corrente!==estado.publicacoes?.[p]?.versao)throw new Error('VERSAO_BETA_MUDOU_DURANTE_PREPARO');
   etapa='deploy_'+p.toLowerCase();escreverConfig({...config,name:WORKERS[p],assets:{...config.assets,directory:join(artefatos,p.toLowerCase())},vars:{...config.vars,DEMO_PORTAL:p}});
   const log=wr(['deploy','--secrets-file',segredosPath,'--no-autoconfig','--old-asset-ttl','604800','--tag','congregacao-trt-20261130']);
   if(!log.includes(URLS[p]))throw new Error('URL_BETA_NAO_CONFIRMADA');estado.urls[p]=URLS[p];estado.publicacoes??={};estado.publicacoes[p]={versao:atual(p).versions[0].version_id};salvar();
 }
 escreverConfig(config);
 etapa='conferencia_publicacao';
 for(const p of ['ALUNO','EQUIPE']){
   const v=await fetch(estado.urls[p]+'/__demo/contexto');if(!v.ok||(await v.json()).autenticacao!=='GOOGLE_REAL')throw new Error('PORTAL_GOOGLE_NAO_CONFIRMADO');
   const sem=await fetch(estado.urls[p]+'/api/operacoes/TRT.FORMULARIO.CONSULTAR',{method:'POST',headers:{origin:estado.urls[p],'content-type':'application/json','x-gradip-requisicao':'1'},body:'{}'});if(sem.status!==401)throw new Error('ACESSO_SEM_LOGIN_NAO_RECUSADO');
 }
 const fk=resultado(consulta('PRAGMA foreign_key_check'));if(fk.length)throw new Error('VIOLACAO_FK_NA_DEMONSTRACAO');
 const catalogo=resultado(consulta("SELECT (SELECT count(*) FROM d1_migrations) AS migrations,(SELECT count(*) FROM trt_pedidos) AS pedidos,(SELECT count(*) FROM ace_sessoes WHERE encerrada_em IS NULL) AS sessoes_abertas"))[0];
 if(catalogo.migrations!==15)throw new Error('FECHO_DO_SMOKE_DIVERGENTE');
 writeFileSync(join(saida,'ACESSO_PRIVADO.txt'),'PILOTO BETA — LOGIN GOOGLE REAL\nAluno: '+estado.urls.ALUNO+'/#/aluno/trancamento-total\nEquipe: '+estado.urls.EQUIPE+'/#/servidor/gerenciador-trancamento\nEntrar com a conta institucional configurada. Não há código ou senha de demonstração.\nConferir nome, número USP e ingresso do cadastro de teste após o login.\n',{mode:0o600});
 const resumo={publicacao_piloto_google:'PUBLICADO',jornada_google_real:'PENDENTE_DO_ENSAIO_NO_NAVEGADOR',banco:'CADASTRO_ACADEMICO_DE_TESTE',portais_beta_atualizados:2,urls:estado.urls,versoes_anteriores:'PRESERVADAS_PRIVADAMENTE',migrations:catalogo.migrations,violacoes_fk:0,identidade:'CRIADA_PELO_PRIMEIRO_LOGIN_GOOGLE',autenticacao:'GOOGLE_REAL',emails_enviados:0,crons:0,b5_alterado:false,acesso:'LOGIN_GOOGLE_NO_TRT_E_NO_GERENCIADOR',encerra_em:ENCERRA_EM,apos_prazo:'PREVIAS_BETA_PUBLICAS_CONTINUAM'};
 writeFileSync(join(saida,'RESUMO_SANITIZADO.json'),JSON.stringify(resumo,null,2));console.log(JSON.stringify(resumo));
}catch(e){console.log(JSON.stringify({demonstracao_congregacao:'INTERROMPIDA',etapa,motivo:/^[A-Z0-9_]+$/.test(e.message)?e.message:'FALHA_LOCAL_DE_OPERACAO',orientacao:'Preservar a pasta privada; não publicar logs/config/segredos no Git. Não repetir contra homologação nem trocar o alvo.'}));process.exitCode=2;}
