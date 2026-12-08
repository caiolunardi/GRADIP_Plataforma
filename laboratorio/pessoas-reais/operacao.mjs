// Conversão do D1 atual; alvo provado e backup privado antes de escrita.
import {readFileSync,writeFileSync,mkdirSync,existsSync,statSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {construir,RAIZ} from '../trt-demo/construir.mjs';
import {MARCA as MARCA_ANTIGA} from '../trt-demo/worker.mjs';
import {MARCA_REAL,MARCA_MANUTENCAO,MESTRE,hash,validarLote,planejar,TABELAS_RETRATO,sqlInicio,sqlLimpeza,montarCarga,conferirCarga,sqlFecho,sqlValor as q} from './importacao.mjs';
import {conferirMigrations,atualizarFormularios,aplicarMigrationsAditivas} from './atualizar-formularios.mjs';
import {lerEnvios,varsEnvios,varsAnexosAluno,sqlPastaAlunos,sqlContaExecucao,sqlMensagemTeste} from './envios.mjs';
import {idEstavel} from './importacao.mjs';
import {CRON_FREQUENTE,CRON_DIARIO} from '../../worker/banco/rotinas.mjs';
import {importarHistoricoTrt} from './historico-trt-operacao.mjs';
import {importarHistoricoHab} from './historico-hab-operacao.mjs';
import {importarHistoricoItens} from './historico-itens-operacao.mjs';
import {importarDisciplinas} from './disciplinas-operacao.mjs';
import {importarRegras} from './regras-operacao.mjs';
export const BANCO='gradip-demo-congregacao-20261130';
export const WORKERS={ALUNO:'gradip-plataforma-beta',EQUIPE:'gradip-servidores-beta'};
const URLS={ALUNO:'https://gradip-plataforma-beta.gradip-usp.workers.dev',EQUIPE:'https://gradip-servidores-beta.gradip-usp.workers.dev'};
const uuid=s=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s??'');
const fail=m=>{throw new Error(m);};
const ler=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const gravar=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2),{mode:0o600});
export function jsonWrangler(s){const x=s.replace(/\x1b\[[0-9;]*m/g,'').trim();for(const i of [0,...Array.from(x.matchAll(/\n(?=[\[{])/g),m=>m.index+1)])try{return JSON.parse(x.slice(i));}catch{}fail('RESPOSTA_WRANGLER_INVALIDA');}
export function conferirAlvo(estado,prova,bancos,conta){
 if(estado.marca!==MARCA_ANTIGA||estado.banco!==BANCO||!uuid(estado.id)||!/^[0-9a-f]{32}$/.test(estado.conta??'')||JSON.stringify(estado.workers)!==JSON.stringify(WORKERS))fail('ESTADO_DO_PILOTO_INVALIDO');
 if(prova.conta_esperada!==estado.conta||prova.nome!=='gradip-homologacao'||!uuid(prova.id)||prova.id===estado.id)fail('PROVA_DE_CONTA_DIVERGENTE');
 if(!conta.accounts?.some(a=>a.id===estado.conta))fail('CONTA_CLOUDFLARE_DIVERGENTE');
 const alvo=bancos.filter(x=>x.name===BANCO);if(alvo.length!==1||alvo[0].uuid!==estado.id)fail('UUID_DO_BANCO_DIVERGENTE');return {conta:estado.conta,id:estado.id};
}
export async function executar(a=process.argv.slice(2)){
 const v=k=>a.includes(k)?a[a.indexOf(k)+1]:null,historicoHab=v('--historico-hab'),historicoExc=v('--historico-exc'),historicoTrp=v('--historico-trp'),disciplinas=v('--disciplinas'),regras=v('--regras'),historico=v('--historico-trt')??historicoHab??historicoExc??historicoTrp??disciplinas??regras,migrarFormularios=a.includes('--atualizar-formularios'),atualizarAmbos=migrarFormularios||a.includes('--atualizar-portais'),atualizar=atualizarAmbos||a.includes('--atualizar-portal');
 const privada=resolve(v('--privada')??join(process.env.LOCALAPPDATA??'.','GRADIP','Congregacao-20261130','operacao-google-privada'));
 const dados=resolve(v('--dados')??'.'),saida=resolve(v('--saida')??join(process.env.LOCALAPPDATA??'.','GRADIP','Pessoas-reais','operacao-privada'));
 let etapa='leitura_local',seq=0;
 try{
  const loteArquivo=join(dados,'pessoas-reais-privado.json'),bytes=readFileSync(loteArquivo),loteHash=hash(bytes),manifesto=ler(join(dados,'manifesto-privado.json'));
  if(manifesto.schema!==1||manifesto.sha256!==loteHash||manifesto.arquivo!=='pessoas-reais-privado.json')fail('LOTE_PRIVADO_NAO_CONFERE');
  const lote=JSON.parse(bytes.toString('utf8')),contagem=validarLote(lote);
  if(!a.includes('--executar')&&!historico){console.log(JSON.stringify({importacao_pessoas:'PLANO',...contagem,banco:BANCO,backup_obrigatorio:true,modo:migrarFormularios?'FORMULARIOS':atualizar?'PORTAIS':'IMPORTACAO',efeitos_remotos:0,contas_google_e_pastas:'PRESERVADAS'}));return;}
  mkdirSync(saida,{recursive:true});
  const legado=ler(join(privada,'estado-privado.json')),google=ler(join(privada,'config-google-privada.json')),segredos=join(privada,'segredos-google-privados.json');
  if(!/^[a-z0-9_-]+\.apps\.googleusercontent\.com$/i.test(google.google_client_id??'')||typeof google.email!=='string'||!google.email.endsWith('@usp.br')||typeof ler(segredos).IMPRESSAO_CHAVE!=='string'||ler(segredos).IMPRESSAO_CHAVE.length<32)fail('CONFIGURACAO_PRIVADA_INVALIDA');
  const envios=lerEnvios(privada,{clientePortais:google.google_client_id});
  const provaPath=existsSync(join(privada,'prova-conta-piloto-privada.json'))?join(privada,'prova-conta-piloto-privada.json'):join(process.env.LOCALAPPDATA??'.','GRADIP','P2-homologacao','prova.json');
  const prova=ler(provaPath),ferramentas=resolve(v('--ferramentas')??RAIZ),require=createRequire(join(ferramentas,'package.json')),wrPkg=require('wrangler/package.json');
  if(wrPkg.version!=='4.162.0')fail('VERSAO_WRANGLER_DIVERGENTE');
  const bin=join(dirname(require.resolve('wrangler/package.json')),'bin/wrangler.js'),controle=join(saida,'controle-privado.json');
  const env={...process.env,CI:'1',CLOUDFLARE_ACCOUNT_ID:legado.conta,CLOUDFLARE_AUTH_PROFILE:'default',WRANGLER_SEND_METRICS:'false',WRANGLER_SEND_ERROR_REPORTS:'false',NO_COLOR:'1',WRANGLER_LOG_PATH:join(saida,'wrangler-privado.log')};
  for(const k of ['CLOUDFLARE_API_TOKEN','CF_API_TOKEN','CLOUDFLARE_API_KEY','CF_API_KEY','CLOUDFLARE_EMAIL','CF_EMAIL'])delete env[k];
  gravar(controle,{name:'gradip-conversao-pessoas-controle',account_id:legado.conta,compatibility_date:'2026-11-28',d1_databases:[{binding:'BANCO',database_name:BANCO,database_id:legado.id,migrations_dir:join(RAIZ,'migrations')}]});
  const wr=args=>{const r=spawnSync(process.execPath,[bin,...args,'--config',controle],{cwd:saida,env,input:'y\n',encoding:'utf8',timeout:600000,maxBuffer:32*1024*1024});writeFileSync(join(saida,new Date().toISOString().replace(/[:.]/g,'-')+'-'+(++seq)+'-wrangler-privado.txt'),String(r.stdout??'')+'\n'+String(r.stderr??''),{mode:0o600});if(r.status!==0)fail('WRANGLER_FALHOU_'+etapa.toUpperCase());return String(r.stdout??'');};
  const consulta=s=>{const r=jsonWrangler(wr(['d1','execute','BANCO','--remote','--json','--command',s]));if(!Array.isArray(r)||r.some(x=>x.success!==true||!Array.isArray(x.results)))fail('CONSULTA_D1_INVALIDA');return r.flatMap(x=>x.results);};
  const sql=(nome,linhas)=>{if(!linhas.length)return;const path=join(saida,nome+'-privado.sql');writeFileSync(path,linhas.join(';\n')+';\n',{mode:0o600});wr(['d1','execute','BANCO','--remote','--file',path]);};
  const snapshot=()=>Object.fromEntries([...TABELAS_RETRATO,'doc_pastas_importadas','ins_contatos_setor'].map(t=>[t,consulta('SELECT * FROM '+t)]));
  etapa='preflight';console.log('Conferindo a conta e o UUID privado do banco atual...');
  conferirAlvo(legado,prova,jsonWrangler(wr(['d1','list','--json'])),jsonWrangler(wr(['whoami','--json'])));
  const statePath=join(saida,'estado-conversao-privado.json'),estado=existsSync(statePath)?ler(statePath):{loteHash,conta:legado.conta,id:legado.id,banco:BANCO,backups:{},publicacoes:{}};
  if(estado.loteHash!==loteHash||estado.conta!==legado.conta||estado.id!==legado.id||estado.banco!==BANCO)fail('RETOMADA_COM_ALVO_OU_LOTE_DIFERENTE');
  const save=()=>gravar(statePath,estado);save();
  const marca=consulta('SELECT marca FROM demo_congregacao WHERE id=1');if(marca.length!==1||![MARCA_ANTIGA,MARCA_MANUTENCAO,MARCA_REAL].includes(marca[0].marca))fail('MARCADOR_DO_BANCO_DIVERGENTE');
  if((atualizar||historico)&&(marca[0].marca!==MARCA_REAL||consulta('SELECT estado FROM pes_importacoes WHERE id='+q(loteHash))[0]?.estado!=='CONCLUIDA'))fail('ATUALIZACAO_EXIGE_CONVERSAO_CONCLUIDA');
  if(marca[0].marca!==MARCA_ANTIGA&&!estado.backup)fail('CONVERSAO_SEM_CUSTODIA_PRIVADA');
  if(atualizar||historico){etapa='schema';conferirMigrations(consulta,RAIZ,{aceitarAnterior:migrarFormularios,aceitarAditivas:true});}
  if(regras){etapa='regras';console.log('Carregando a planilha REGRAS_CURRICULARES (sem e-mail e sem publicar)...');const r=await importarRegras({arquivo:resolve(regras),saida,consulta,sql,wr,executar:a.includes('--executar')});gravar(join(saida,'RESUMO_REGRAS_SANITIZADO.json'),{...r,plano_privado:undefined});console.log(JSON.stringify({...r,plano_privado:undefined}));return;}
  if(disciplinas){etapa='disciplinas';console.log('Carregando a planilha DISCIPLINAS no catálogo (sem e-mail e sem publicar)...');const r=await importarDisciplinas({csvPath:resolve(disciplinas),saida,consulta,sql,wr,executar:a.includes('--executar')});gravar(join(saida,'RESUMO_DISCIPLINAS_SANITIZADO.json'),{...r,plano_privado:undefined});console.log(JSON.stringify({...r,plano_privado:undefined}));return;}
  for(const [tipo,arquivoItens,nome] of [['EXC',historicoExc,'da Exclusão de disciplinas'],['TRP',historicoTrp,'do Trancamento parcial']])if(arquivoItens){etapa='historico_'+tipo.toLowerCase();console.log(`Importando o histórico ${nome} (sem e-mail e sem publicar)...`);const r=await importarHistoricoItens({tipo,csvPath:resolve(arquivoItens),privada,saida,consulta,sql,wr,executar:a.includes('--executar')});gravar(join(saida,`RESUMO_HISTORICO_${tipo}_SANITIZADO.json`),{...r,plano_privado:undefined});console.log(JSON.stringify({...r,plano_privado:undefined}));return;}
  if(historicoHab){etapa='historico_hab';console.log('Importando o histórico da Abertura de Habilitações (sem e-mail e sem publicar)...');const r=await importarHistoricoHab({csvPath:resolve(historicoHab),aba:a.includes('--aba-2021-2022')?'HISTORICO_2021_2022':'ATUAL',semSituacao:a.includes('--sem-situacao-concluido')?'CONCLUIDO':a.includes('--sem-situacao-pendente')?'PENDENTE':null,privada,saida,consulta,sql,wr,executar:a.includes('--executar')});gravar(join(saida,'RESUMO_HISTORICO_HAB_SANITIZADO.json'),{...r,plano_privado:undefined});console.log(JSON.stringify({...r,plano_privado:undefined}));return;}
  if(historico){etapa='historico_trt';console.log('Importando o histórico do Trancamento Total (sem e-mail e sem publicar)...');const r=await importarHistoricoTrt({csvPath:resolve(historico),privada,saida,consulta,sql,wr,executar:a.includes('--executar')});gravar(join(saida,'RESUMO_HISTORICO_TRT_SANITIZADO.json'),{...r,plano_privado:undefined});console.log(JSON.stringify({...r,plano_privado:undefined}));return;}
  const current=p=>{const arr=jsonWrangler(wr(['deployments','list','--name',WORKERS[p],'--json']));const d=arr.toSorted((a,b)=>String(a.created_on).localeCompare(String(b.created_on))).at(-1);if(d?.versions?.length!==1||d.versions[0].percentage!==100||!uuid(d.versions[0].version_id))fail('IMPLANTACAO_NAO_UNITARIA');return d.versions[0].version_id;};
  etapa='backup';console.log('Preservando o banco e as versões dos dois portais...');
  for(const p of ['ALUNO','EQUIPE'])if(!estado.backups[p]||migrarFormularios){const versao=current(p);if(migrarFormularios&&versao!==estado.backups[p]&&versao!==estado.publicacoes[p])fail('WORKER_MUDOU_DURANTE_CONVERSAO');const detalhe=jsonWrangler(wr(['versions','view',versao,'--name',WORKERS[p],'--json']));const binding=detalhe.resources?.bindings?.find(b=>b.name==='BANCO'&&b.type==='d1');if(detalhe.id!==versao||(binding?.id??binding?.database_id)!==legado.id)fail('WORKER_NAO_APONTA_PARA_O_BANCO_PROVADO');gravar(join(saida,(migrarFormularios?'backup-formularios-worker-':'backup-worker-')+p.toLowerCase()+(migrarFormularios?'-'+versao:'')+'-privado.json'),detalhe);if(!estado.backups[p])estado.backups[p]=versao;save();}
  if(!estado.backup){const path=join(saida,'backup-anterior-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sql');wr(['d1','export','BANCO','--remote','--output',path]);if(!existsSync(path)||statSync(path).size<1000||!readFileSync(path,'utf8').includes('pes_pessoas'))fail('BACKUP_VAZIO_OU_INCOMPLETO');estado.backup={arquivo:path,sha256:hash(readFileSync(path))};save();}
  if(!existsSync(estado.backup.arquivo)||hash(readFileSync(estado.backup.arquivo))!==estado.backup.sha256)fail('BACKUP_PRIVADO_DIVERGENTE');
  const artefatos=join(saida,'artefatos');etapa='build';console.log('Construindo os portais com cadastro real e permissões por menu...');await construir(artefatos,{ferramentas,googleClient:google.google_client_id,dadosReais:true});
  let migrationsAplicadas=0;if(migrarFormularios){etapa='migrations_formularios';console.log('Acrescentando o catálogo de permissões dos formulários, sem reimportar pessoas...');migrationsAplicadas=atualizarFormularios({consulta,wr,raiz:RAIZ,saida,estado,save,controle,gravar});}
  if(atualizar){etapa='migrations_aditivas';const n=aplicarMigrationsAditivas({consulta,wr,raiz:RAIZ,saida,estado,save,controle,gravar});if(n)console.log('Migration nova aplicada com backup: '+n+'.');migrationsAplicadas+=n;}
  if(!atualizar){etapa='migrations';wr(['d1','migrations','apply','BANCO','--remote']);}
  const registro=consulta('SELECT * FROM pes_importacoes WHERE id='+q(loteHash));const concluida=registro[0]?.estado==='CONCLUIDA';
  const planoPath=join(saida,'plano-importacao-privado.json');let plano;
  if(atualizar&&!concluida)fail('ATUALIZACAO_EXIGE_CONVERSAO_CONCLUIDA');
  if(!concluida){
   etapa='plano';if(existsSync(planoPath)){plano=ler(planoPath);if(estado.planoHash!==hash(readFileSync(planoPath))||plano.loteHash!==loteHash)fail('PLANO_PRIVADO_DIVERGENTE');}else{if(marca[0].marca!==MARCA_ANTIGA)fail('PLANO_INICIAL_AUSENTE');plano=planejar(lote,snapshot(),{emailMestre:google.email.toLowerCase(),loteHash});gravar(planoPath,plano);estado.planoHash=hash(readFileSync(planoPath));save();}
   // O estado de manutenção é lido por ambos os Workers, inclusive os antigos.
   etapa='manutencao';sql('01-inicio',sqlInicio(plano));if(consulta('SELECT marca FROM demo_congregacao WHERE id=1')[0]?.marca!==MARCA_MANUTENCAO)fail('MANUTENCAO_NAO_CONFIRMADA');
   etapa='limpeza';sql('02-limpeza',sqlLimpeza(plano));
   etapa='importacao';console.log('Importando '+contagem.pessoas+' pessoas e preservando todas as referências de origem...');const carga=montarCarga(plano);for(let j=0;j<carga.length;j+=90)sql('03-carga-'+String(j/90).padStart(3,'0'),carga.slice(j,j+90));
   etapa='conferencia';conferirCarga(plano,snapshot());if(consulta('PRAGMA foreign_key_check').length)fail('VIOLACAO_FK');const acessos=consulta('SELECT count(*) n FROM ace_atribuicoes WHERE revogada_em IS NULL AND (pessoa_id IS NULL OR pessoa_id<>'+q(MESTRE)+')')[0];if(acessos.n!==0)fail('ACESSO_INDEVIDO_APOS_IMPORTACAO');
   etapa='fecho';sql('04-fecho',sqlFecho(plano));estado.carga_concluida=true;save();
  }else console.log('Carga já concluída: os cadastros e permissões posteriores serão preservados.');
  const root=consulta('SELECT m.pessoa_id,m.identidade_id,i.vinculacao,i.bloqueada_em FROM ace_mestres AS m JOIN ace_identidades AS i ON i.id=m.identidade_id');if(root.length!==1||root[0].pessoa_id!==MESTRE||root[0].vinculacao!=='MANUAL'||root[0].bloqueada_em)fail('MESTRE_NAO_PRESERVADO');
  const base={account_id:legado.conta,main:join(RAIZ,'laboratorio/trt-demo/worker.mjs'),compatibility_date:'2026-11-28',workers_dev:true,preview_urls:false,d1_databases:[{binding:'BANCO',database_name:BANCO,database_id:legado.id}],assets:{binding:'ASSETS',not_found_handling:'single-page-application',run_worker_first:true},vars:{AMBIENTE:MARCA_REAL,PORTAL_REAL:'1',LOGIN_EMAIL_ALTERNATIVO:'1',PESSOAS_ATIVO:'1',FORMULARIOS_ATIVO:'1',GOOGLE_CLIENTES:google.google_client_id,DOMINIOS_PERMITIDOS:'usp.br',PILOTO_CONTAS:google.email},triggers:{crons:[]}};
  for(const p of (atualizar&&!atualizarAmbos?['EQUIPE']:['ALUNO','EQUIPE'])){etapa='deploy_'+p.toLowerCase();const versao=current(p);if(versao!==estado.backups[p]&&versao!==estado.publicacoes[p])fail('WORKER_MUDOU_DURANTE_CONVERSAO');
   gravar(controle,{...base,name:WORKERS[p],assets:{...base.assets,directory:join(artefatos,p.toLowerCase())},vars:{...base.vars,DEMO_PORTAL:p,...(p==='EQUIPE'?varsEnvios(envios):varsAnexosAluno(envios))},triggers:{crons:p==='EQUIPE'?[CRON_FREQUENTE,CRON_DIARIO]:[]}}); // SEG-001: rotinas do banco só no Worker da equipe (os dois portais usam o mesmo banco)
   if(atualizar||!estado.publicacoes[p]){console.log('Publicando o portal '+p.toLowerCase()+'...');const log=wr(['deploy','--secrets-file',segredos,'--no-autoconfig','--old-asset-ttl','604800','--tag','pessoas-reais-20261129']);if(!log.includes(URLS[p]))fail('URL_PUBLICADA_DIVERGENTE');estado.publicacoes[p]=current(p);if(atualizar){estado.atualizacoes??=[];estado.atualizacoes.push({portal:p,anterior:versao,publicada:estado.publicacoes[p],registrada_em:new Date().toISOString()});}save();}
  }
  if(envios){etapa='envios';console.log('Registrando a conta que envia os e-mails do portal...');sql('05-envios',sqlContaExecucao(envios,{identidadeMestre:root[0].identidade_id,pessoaMestre:MESTRE,execucao:idEstavel('envios:'+envios.conta_execucao+':'+envios.adaptador_audiencia)}));
   if(envios.teste_para){const chave='teste:'+envios.teste_para+':'+envios.conta_execucao;sql('06-envio-teste',sqlMensagemTeste(envios,{tarefa:idEstavel('tarefa-'+chave),mensagem:idEstavel('mensagem-'+chave)}));}
   if(envios.anexos){console.log('Registrando a pasta dos alunos no Drive do GRADIP (anexos)...');sql('07-pasta-alunos',sqlPastaAlunos(envios,{id:idEstavel('pasta-alunos:raiz')}));
    const raiz=consulta("SELECT drive_pasta_id,estado FROM doc_pastas WHERE finalidade='RAIZ_ALUNOS'");if(raiz.length!==1||raiz[0].drive_pasta_id!==envios.anexos.pasta_alunos_drive_id||raiz[0].estado!=='NO_DRIVE')fail('PASTA_DOS_ALUNOS_DIVERGENTE');}
   const cli=consulta("SELECT conta_execucao,ativo FROM int_clientes WHERE codigo='ADAPTADOR_WORKSPACE'");if(cli.length!==1||cli[0].conta_execucao!==envios.conta_execucao||cli[0].ativo!==1)fail('CONTA_DE_ENVIO_NAO_CONFIRMADA');
   const r=await fetch(URLS.EQUIPE+'/api/adaptador/reservar',{method:'POST',headers:{'content-type':'application/json','x-gradip-cliente':'ADAPTADOR_WORKSPACE'},body:'{}',signal:AbortSignal.timeout(30000)});if(r.status!==401)fail('ROTA_DO_ADAPTADOR_NAO_CONFIRMADA');}
  etapa='smoke';for(const p of ['ALUNO','EQUIPE']){const r=await fetch(URLS[p]+'/__demo/contexto',{signal:AbortSignal.timeout(30000)}),c=await r.json();if(!r.ok||c.cadastro!=='PESSOAS_REAIS'||c.portal!==p||c.trancamento!=='ENSAIO_EXCLUSIVO_DO_MESTRE')fail('CONTEXTO_REAL_NAO_CONFIRMADO');const sem=await fetch(URLS[p]+'/api/operacoes/PES.PESSOAS.LISTAR',{method:'POST',headers:{origin:URLS[p],'content-type':'application/json','x-gradip-requisicao':'1'},body:'{}',signal:AbortSignal.timeout(30000)});if(![401,404].includes(sem.status))fail('LEITURA_SEM_LOGIN_NAO_RECUSADA');}
  if(consulta('PRAGMA foreign_key_check').length)fail('VIOLACAO_FK');const migrations=conferirMigrations(consulta,RAIZ);
  const resumo=atualizar?{atualizacao_portal:'OK',...(atualizarAmbos?{portais_publicados:2,urls:URLS}:{portal:'EQUIPE',url:URLS.EQUIPE}),banco:'PRESERVADO',importacao_repetida:false,migrations_aplicadas:migrationsAplicadas,migrations,formularios:'ATIVOS',...(migrarFormularios?{backup:'PRESERVADO_PRIVADAMENTE'}:{}),violacoes_fk:0,mestre_preservado:true,envios:envios?'CONFIGURADOS':'SEM_ALTERACAO',anexos:envios?.anexos?'ABERTOS':'FECHADOS',emails_enviados:0,operacoes_drive:0}:{importacao_pessoas:'OK',banco:'BANCO_ATUAL_CONVERTIDO',...contagem,migrations,violacoes_fk:0,mestre_preservado:true,permissoes:'PADRAO_NEGADO; CONFIGURAR_NA_FICHA_OU_SETOR',trancamento:'ENSAIO_EXCLUSIVO_DO_MESTRE',emails_enviados:0,operacoes_drive:0,portais_publicados:2,urls:URLS,backup:'PRESERVADO_PRIVADAMENTE'};gravar(join(saida,atualizar?'RESUMO_ATUALIZACAO_SANITIZADO.json':'RESUMO_SANITIZADO.json'),resumo);console.log(JSON.stringify(resumo));
 }catch(e){console.log(JSON.stringify({[atualizar?'atualizacao_portal':'importacao_pessoas']:'INTERROMPIDA',etapa,motivo:/^[A-Z0-9_]+$/.test(e.message)?e.message:'FALHA_LOCAL_DE_OPERACAO',orientacao:'Preserve a pasta privada. O mesmo comando retoma o mesmo lote; não apague o preparo nem troque o banco.'}));process.exitCode=2;}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await executar();
