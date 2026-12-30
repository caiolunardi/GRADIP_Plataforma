// Um comando; protocolo HTTP remoto com sessao sintetica auditada de homologacao.
import {readFileSync,writeFileSync,existsSync,mkdirSync,mkdtempSync,realpathSync,readdirSync,unlinkSync,openSync,closeSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {randomBytes,createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {conferir} from './conferir_preflight.mjs';
import {SHA,API,EQUIPE,ALUNO,validarPlano as validarAuth,baseValida} from './autenticacao_p3.mjs';
import {novoPlano,validar,gerar,limpar,consultaPreparo,consultaFecho,fechoValido} from './sessao_http_fixture_p3.mjs';
const ler=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(ler(p));
const hash=t=>createHash('sha256').update(t).digest('hex');
const salvar=(p,x)=>writeFileSync(p,JSON.stringify(x,null,2)+'\n',{mode:0o600});
const falhar=(m,d)=>{const e=Error(m);e.motivo=m;if(d)e.diagnostico=d;throw e;};
const fontes=json(fileURLToPath(new URL('./FONTES_ADMISSAO.json',import.meta.url)));
const codigoSeguro=x=>typeof x==='string'&&/^[A-Z0-9_]{1,80}$/.test(x)?x:null;
const httpValido=a=>a?.length===4&&a.every(x=>x.ok===true)&&a[0].http===202&&a[1].http===403&&a[1].erro==='PORTAL_DIVERGENTE'&&a[2].http===200&&a[2].cookie_apagado===true&&a[3].http===403&&a[3].erro==='SESSAO_INVALIDA';
export async function executar({preparo,provaP2,ferramentas,chamar=spawnSync,buscar=fetch,informar=()=>{}}){
 preparo=realpathSync(resolve(preparo));provaP2=resolve(provaP2);for(let p=preparo;;p=resolve(p,'..')){if(existsSync(join(p,'.git')))falhar('PREPARO_PRIVADO_DENTRO_DE_GIT');if(p===resolve(p,'..'))break;}
 let trava;try{trava=openSync(join(preparo,'ensaio-http-unico.lock'),'wx',0o600);}catch{falhar('ENSAIO_EM_EXECUCAO_OU_TRAVA_ANTIGA_PRESERVE_O_PREPARO');}
 let segredo=null,cookie=null;
 try{
  const nomes=['envio-gmail-plano.json','autenticacao-plano.json','autenticacao-base.json','autenticacao-h07-conferencia.json','wrangler.homologacao.jsonc'];
  const textos=Object.fromEntries(nomes.map(n=>[n,ler(join(preparo,n))]));const adm=JSON.parse(textos[nomes[0]]),auth=validarAuth(JSON.parse(textos[nomes[1]])),base=JSON.parse(textos[nomes[2]]),check=JSON.parse(textos[nomes[3]]);
  if(auth.email!==adm.email||auth.pessoa!==adm.pessoa||auth.admissao!==adm.admissao||base.revisao!==SHA||!baseValida(base.estado)||base.plano_sha256!==hash(textos[nomes[1]])||check.lote!==auth.lote||check.h07_sem_mudanca!==true||check.plano_sha256!==base.plano_sha256||check.base_sha256!==hash(textos[nomes[2]]))falhar('PROVAS_ANTERIORES_H07_H08_DIVERGENTES');
  if(base.h08?.h08!=='OK'||base.h08.credenciais!=='OMITIDAS'||base.h08.provas?.length!==3||!['ORIGEM_NAO_PERMITIDA','CABECALHO_AUSENTE','TIPO_DE_CONTEUDO'].every((m,i)=>base.h08.provas[i].http===403&&base.h08.provas[i].motivo===m&&base.h08.provas[i].ok===true))falhar('PROVA_H08_DIVERGENTE');
  const planoFile=join(preparo,'ensaio-http-unico-plano.json'),resultadoFile=join(preparo,'ensaio-http-unico-resultado.json'),existia=existsSync(planoFile);
  if(!existia)segredo=randomBytes(32).toString('base64url');
  const p=existia?validar(json(planoFile)):novoPlano(adm,hash(segredo));
  if(p.email!==adm.email||p.pessoa!==adm.pessoa||p.admissao!==adm.admissao)falhar('PLANO_DIVERGE_DA_CONTA_FICTICIA');
  let sql=gerar(p);if(existia&&p.sql_sha256!==hash(sql))falhar('PLANO_SQL_DIVERGENTE');p.sql_sha256=hash(sql);
  if(!existia)writeFileSync(planoFile,JSON.stringify(p,null,2)+'\n',{flag:'wx',mode:0o600});let planoTexto=ler(planoFile);
  const codigo=join(preparo,'codigo'),provaTexto=ler(join(provaP2,'prova.json')),prova=JSON.parse(provaTexto);
  const candidatas=ferramentas?[ferramentas]:[join(provaP2,'ferramentas'),join(provaP2,'..','P1-e330bd6','ensaio','ferramentas'),join(preparo,'..','ferramentas')];
  const f=candidatas.find(x=>existsSync(join(x,'node_modules/wrangler/package.json'))&&json(join(x,'node_modules/wrangler/package.json')).version==='4.162.0');if(!f)falhar('WRANGLER_4.162.0_NAO_LOCALIZADO');
  const saidas=mkdtempSync(join(preparo,'ensaio-http-unico-')),pastaM=join(saidas,'migrations');mkdirSync(pastaM);
  const verificar=()=>{for(const [n,esperado]of Object.entries(fontes)){const bytes=Buffer.from(ler(join(codigo,n)).replace(/\r\n/g,'\n'));if(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')!==esperado)falhar('FONTE_AUDITADA_DIVERGENTE');}if(readdirSync(join(codigo,'migrations')).filter(n=>n.endsWith('.sql')).sort().join()!==Object.keys(fontes).filter(n=>n.startsWith('migrations/')).map(n=>n.slice(11)).sort().join())falhar('MIGRATIONS_DIVERGENTES');if(nomes.some(n=>ler(join(preparo,n))!==textos[n])||ler(join(provaP2,'prova.json'))!==provaTexto||ler(planoFile)!==planoTexto)falhar('ALVO_OU_PLANO_MUDOU');};
  verificar();for(const n of Object.keys(fontes).filter(n=>n.startsWith('migrations/')))writeFileSync(join(pastaM,n.slice(11)),ler(join(codigo,n)).replace(/\r\n/g,'\n'));
  const cfg=join(saidas,'wrangler.json');salvar(cfg,{account_id:prova.conta_esperada,name:'gradip-banco',compatibility_date:'2026-11-13',workers_dev:false,env:{homologacao:{name:'gradip-banco-homologacao',account_id:prova.conta_esperada,workers_dev:false,d1_databases:[{binding:'BANCO',database_name:'gradip-homologacao',database_id:prova.id,migrations_dir:pastaM}]}}});
  const env={...process.env,CLOUDFLARE_ACCOUNT_ID:prova.conta_esperada,CLOUDFLARE_AUTH_PROFILE:'gradip-institucional',CI:'1',DO_NOT_TRACK:'1',WRANGLER_SEND_METRICS:'false',WRANGLER_SEND_ERROR_REPORTS:'false',WRANGLER_LOG_PATH:join(saidas,'wrangler.log')};for(const k of ['CLOUDFLARE_API_TOKEN','CF_API_TOKEN','CLOUDFLARE_API_KEY','CF_API_KEY','CLOUDFLARE_EMAIL','CF_EMAIL','GOOGLE_CLIENTES','IMPRESSAO_CHAVE'])delete env[k];
  let serial=0;const alvo=['BANCO','--env','homologacao','--config',cfg];
  const wr=(args,etapa)=>{verificar();const r=chamar(process.execPath,[join(f,'node_modules/wrangler/bin/wrangler.js'),...args],{cwd:saidas,env,encoding:'utf8',timeout:300000,maxBuffer:16*1024*1024});const n=String(++serial).padStart(2,'0')+'-'+etapa;writeFileSync(join(saidas,n+'.stdout.txt'),r.stdout??'',{mode:0o600});writeFileSync(join(saidas,n+'.stderr.txt'),r.stderr??'',{mode:0o600});if(r.status!==0)falhar('WRANGLER_FALHOU_'+etapa.toUpperCase(),{processo_status:Number.isInteger(r.status)?r.status:null,processo_erro:['ETIMEDOUT','ENOBUFS','ENOENT','EACCES','EPERM','ENAMETOOLONG'].includes(r.error?.code)?r.error.code:null,confirmacao_interativa:/cannot prompt|requires confirmation|non-interactive|would you like/i.test((r.stdout??'')+' '+(r.stderr??''))});return r.stdout;};
  const mod=await import(pathToFileURL(join(codigo,'docs/banco/ferramentas/migracoes.mjs')).href);
  const consulta=(sql,etapa)=>{if(!sql.startsWith('SELECT')&&sql!=='PRAGMA foreign_key_check')falhar('CONSULTA_NAO_PERMITIDA');const r=mod.lerEnvelope(wr(['d1','execute',...alvo,'--remote','--json','--command',sql],etapa));if(!r.ok)falhar('RESPOSTA_REMOTA_INVALIDA');return r.linhas;};
  const uma=(sql,etapa)=>{const r=consulta(sql,etapa);if(r.length!==1)falhar('LEITURA_REMOTA_INVALIDA');return r[0];};
  const guard=async()=>{verificar();const g=await conferir({preparo,provaP2,ferramentas:f,chamar});if(g.codigo!==0||g.saida.preflight_p3!=='JA_APLICADA')falhar('ALVO_OU_PREFLIGHT_NAO_CONFIRMADO');const r=uma(mod.CONSULTA_RETRATO,'catalogo'),fk=consulta(mod.CONSULTA_FK,'fk');const checks=mod.conferirRetrato(JSON.parse(r.retrato),fk,pastaM);if(checks.length!==5||checks.some(c=>!c.ok))falhar('CATALOGO_OU_FK_DIVERGENTE');};
  const aplicar=(s,etapa)=>{const file=join(saidas,etapa+'.sql');try{writeFileSync(file,s,{mode:0o600});wr(['d1','execute',...alvo,'--remote','--yes','--file',file],etapa);}finally{if(existsSync(file))unlinkSync(file);}};
  informar('Conferindo homologacao e reaproveitando H07/H08 ja executados...');await guard();
  const inicial=uma(consultaPreparo(p),'estado-inicial');if(inicial.conta_ficticia!==1||inicial.perfis_teste!==0)falhar('CONTA_DE_TESTE_OU_PERFIS_DIVERGENTES');
  const anterior=uma(consultaFecho(p),'fixture-anterior');
  if(existia&&existsSync(resultadoFile)){const r=json(resultadoFile);if(r.teste_http_unico_p3==='OK'&&r.revisao===SHA&&httpValido(r.provas_http)&&fechoValido(anterior))return {...r,reexecucao:'CONFERIDA_SEM_REPETIR_HTTP'};}
  if(existia){if(anterior.sessao_existente!==0||anterior.evento_existente!==0)falhar('TENTATIVA_ANTERIOR_PRESERVADA_NAO_GERAR_OUTRA_SESSAO');writeFileSync(join(saidas,'plano-anterior-sem-carga.json'),planoTexto,{mode:0o600});segredo=randomBytes(32).toString('base64url');p.token_hash=hash(segredo);sql=gerar(p);p.sql_sha256=hash(sql);salvar(planoFile,p);planoTexto=ler(planoFile);}
  if(anterior.sessao_correta!==0||anterior.carga_auditada!==0)falhar('FIXTURE_PREEXISTENTE');
  informar('Salvando backup e marcador privados antes da sessao de teste...');
  const tt=JSON.parse(wr(['d1','time-travel','info',...alvo,'--json'],'bookmark'));if(typeof tt.bookmark!=='string'||!/^(?:[0-9a-f]{8}-){3}[0-9a-f]{32}$/i.test(tt.bookmark))falhar('BOOKMARK_INVALIDO');salvar(join(saidas,'bookmark.json'),tt);
  const backup=join(saidas,'backup-antes.sql');wr(['d1','export',...alvo,'--remote','--skip-confirmation','--output',backup],'export');const textoBackup=ler(backup);if(!/CREATE TABLE\b/i.test(textoBackup)||!textoBackup.includes('sis_migracoes_registro'))falhar('BACKUP_INVALIDO');salvar(join(saidas,'backup-manifesto.json'),{bytes:Buffer.byteLength(textoBackup),sha256:hash(textoBackup)});
  await guard();const ver=uma(consultaPreparo(p),'confirmacao');if(ver.conta_ficticia!==1||ver.perfis_teste!==0||ver.atribuicoes_total!==inicial.atribuicoes_total||ver.atribuicoes_ativas_total!==inicial.atribuicoes_ativas_total)falhar('ESTADO_MUDOU_ANTES_DA_FIXTURE');
  if(ver.sessoes_ativas>0){informar('Encerrando sessoes antigas apenas da pessoa ficticia, com auditoria...');aplicar(limpar(p,true),'limpeza-anterior');}
  const limpa=uma(consultaPreparo(p),'estado-limpo');if(limpa.conta_ficticia!==1||limpa.perfis_teste!==0||limpa.sessoes_ativas!==0)falhar('SESSOES_ANTERIORES_NAO_ENCERRADAS');
  const provas=[];let erro=null,criada=false;
  const pedir=async(etapa,origem,method,esperado,motivo)=>{const r=await buscar(API+(method==='POST'?'navegacao':'sessao'),{method,redirect:'manual',headers:{origin:origem,'x-gradip-requisicao':'1',cookie,...(method==='POST'?{'content-type':'application/json'}:{})},...(method==='POST'?{body:'{"eventos":[]}'}:{}),signal:AbortSignal.timeout(30000)});const j=await r.json();const erro=codigoSeguro(j.erro??j.motivo),apagado=method==='DELETE'&&r.status===200?/^__Host-gradip_sessao=;/.test(r.headers.get('set-cookie')??'')&&/Max-Age=0(?:;|$)/.test(r.headers.get('set-cookie')??''):undefined;const ok=r.status===esperado&&(motivo?erro===motivo:esperado===202?j.aceitos===0:j.resposta==='SUCESSO')&&(apagado===undefined||apagado);const prova={etapa,http:r.status,erro,resposta:codigoSeguro(j.resposta),...(apagado===undefined?{}:{cookie_apagado:apagado}),ok};provas.push(prova);if(!ok)falhar('HTTP_DIVERGENTE_'+etapa.toUpperCase());};
  try{
   informar('Criando sessao sintetica de 5 minutos, sem perfis novos...');cookie='__Host-gradip_sessao='+segredo;criada=true;aplicar(sql,'sessao-sintetica');const estado=uma(consultaFecho(p),'sessao-criada');if(estado.sessao_correta!==1||estado.carga_auditada!==1||estado.alteracoes_carga!==2)falhar('SESSAO_SINTETICA_NAO_CONFIRMADA');
   informar('Testando cookie EQUIPE, isolamento ALUNO, saida e cookie antigo...');
   await pedir('controle_equipe',EQUIPE,'POST',202);
   await pedir('h09_portal_aluno',ALUNO,'POST',403,'PORTAL_DIVERGENTE');
   await pedir('saida',EQUIPE,'DELETE',200);
   await pedir('h10_cookie_antigo',EQUIPE,'DELETE',403,'SESSAO_INVALIDA');
  }catch(e){erro=e.motivo??'HTTP_OU_TRANSPORTE_NAO_CONFIRMADO';}
  finally{if(criada){try{const r=uma(consultaFecho(p),'checar-encerramento');if(r.sessao_correta===1&&r.sessao_encerrada===0){try{await pedir('limpeza_api',EQUIPE,'DELETE',200);}catch{await guard();aplicar(limpar(p,false),'limpeza-dirigida');}}}catch{erro??='LIMPEZA_PENDENTE_PRESERVE_O_PREPARO';}}segredo=null;cookie=null;}
  await guard();const r=uma(consultaFecho(p),'fecho'),fim=uma(consultaPreparo(p),'estado-final');const ok=!erro&&httpValido(provas)&&fechoValido(r)&&fim.atribuicoes_total===inicial.atribuicoes_total&&fim.atribuicoes_ativas_total===inicial.atribuicoes_ativas_total;
  const resumo={teste_http_unico_p3:ok?'OK':'DIVERGENTE',revisao:SHA,banco:'gradip-homologacao',h07:'PROVA_REAL_ANTERIOR_REUTILIZADA',h08:'PROVA_REAL_ANTERIOR_REUTILIZADA',h09:ok?'OK':'CONFERIR_PROVAS',h10:ok?'OK':'CONFERIR_PROVAS',origem_sessao:'SINTETICA_AUDITADA',novo_login_google:false,alcance:'GUARDAS_HTTP_REMOTAS; TRANSPORTE_BROWSER_JA_PROVADO_ANTES',provas_http:provas,provas_d1:r,perfis_preservados:fim.atribuicoes_total===inicial.atribuicoes_total&&fim.atribuicoes_ativas_total===inicial.atribuicoes_ativas_total,catalogo:'5/5',migrations:14,violacoes_fk:0,backup_e_marcador:'SALVOS_PRIVADAMENTE',credenciais:'TEMPORARIAS_SOMENTE_EM_MEMORIA',...(erro?{motivo:erro}:{})};
  salvar(join(saidas,'resultado.json'),resumo);salvar(resultadoFile,resumo);return resumo;
 }finally{segredo=null;cookie=null;closeSync(trava);unlinkSync(join(preparo,'ensaio-http-unico.lock'));}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{const [preparo,provaP2]=process.argv.slice(2);if(!preparo||!provaP2||process.argv.length!==4)falhar('ARGUMENTOS_INVALIDOS');const r=await executar({preparo,provaP2,informar:s=>console.log(s)});console.log(JSON.stringify(r));if(r.teste_http_unico_p3!=='OK')process.exitCode=2;}catch(e){console.log(JSON.stringify({teste_http_unico_p3:'INTERROMPIDO',motivo:e.motivo??'ARQUIVO_ALVO_OU_ESTADO_INVALIDO',...(e.diagnostico?{diagnostico:e.diagnostico}:{}),orientacao:'Preserve o preparo e envie somente este resumo. Nao abra novos paineis nem gere outro plano.'}));process.exitCode=2;}}
