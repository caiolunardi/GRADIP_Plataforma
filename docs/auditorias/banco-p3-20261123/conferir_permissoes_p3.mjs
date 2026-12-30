// D-040: o responsavel executa as leituras remotas; sem deploy/carga/segredos.
import {readFileSync,writeFileSync,existsSync,mkdtempSync,mkdirSync,realpathSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {conferir} from './conferir_preflight.mjs';
import {SHA,validarPlano,consultaBase,baseValida,consultasFecho,fechoValido,consultaOrdemAnterior,consultaDiagnostico} from './permissoes_p3.mjs';
const BANCO='gradip-homologacao';
const ler=p=>readFileSync(p,'utf8');
const salvar=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n',{mode:0o600});
const falhar=(motivo,diagnostico)=>{const e=Error(motivo);e.motivo=motivo;if(diagnostico)e.diagnostico=diagnostico;throw e;};
const fontes=JSON.parse(ler(fileURLToPath(new URL('./FONTES_ADMISSAO.json',import.meta.url))));
export async function conferirPermissoes({preparo,provaP2,ferramentas,chamar=spawnSync,informar=()=>{},inicial=false,diagnostico=false}){
 preparo=realpathSync(resolve(preparo));provaP2=resolve(provaP2);
 for(let p=preparo;;p=resolve(p,'..')){if(existsSync(join(p,'.git')))falhar('PREPARO_PRIVADO_DENTRO_DE_GIT');if(p===resolve(p,'..'))break;}
 const codigo=join(preparo,'codigo');
 const inputs=['envio-gmail-plano.json','admissao-inicial-plano.json','permissoes-plano.json','wrangler.homologacao.jsonc'];
 if(existsSync(join(preparo,'permissoes-origem-plano.json')))inputs.push('permissoes-origem-plano.json');
 const textos=Object.fromEntries(inputs.map(n=>[n,ler(join(preparo,n))]));
 const adm=JSON.parse(textos[inputs[0]]),admin=JSON.parse(textos[inputs[1]]),p=validarPlano(JSON.parse(textos[inputs[2]]));
 if(p.email!==adm.email||p.pessoa!==adm.pessoa||p.admissao!==adm.admissao||p.admin_email!==admin.email||p.admin_pessoa!==admin.ids?.pessoa)falhar('PLANOS_DIVERGENTES');
 const planoHash=createHash('sha256').update(textos[inputs[2]]).digest('hex');
 const arqBase=join(preparo,'permissoes-base.json');
 if(inicial&&existsSync(arqBase))falhar('BASE_JA_EXISTE_NAO_REINICIE_ENSAIO');
 const baseline=inicial?null:JSON.parse(ler(arqBase));
 if(!inicial&&(baseline.revisao!==SHA||baseline.plano_sha256!==planoHash||!baseValida(baseline.retrato)))falhar('BASE_INVALIDA');
 const provaTexto=ler(join(provaP2,'prova.json')),prova=JSON.parse(provaTexto);
 const verificar=()=>{
  for(const [nome,esperado]of Object.entries(fontes)){
   const bytes=Buffer.from(ler(join(codigo,nome)).replace(/\r\n/g,'\n'));
   if(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')!==esperado)falhar('FONTE_AUDITADA_DIVERGENTE');
  }
  if(readdirSync(join(codigo,'migrations')).filter(n=>n.endsWith('.sql')).sort().join()!==Object.keys(fontes).filter(n=>n.startsWith('migrations/')).map(n=>n.slice(11)).sort().join())falhar('MIGRATIONS_DIVERGENTES');
  if(ler(join(provaP2,'prova.json'))!==provaTexto||inputs.some(n=>ler(join(preparo,n))!==textos[n]))falhar('ALVO_OU_PLANO_MUDOU');
 };
 verificar();
 const candidatas=ferramentas?[ferramentas]:[join(provaP2,'ferramentas'),join(provaP2,'..','P1-e330bd6','ensaio','ferramentas'),join(preparo,'..','ferramentas'),join(preparo,'..','..','ferramentas')];
 const f=candidatas.find(p=>existsSync(join(p,'node_modules/wrangler/package.json'))&&JSON.parse(ler(join(p,'node_modules/wrangler/package.json'))).version==='4.162.0');
 if(!f)falhar('WRANGLER_4.162.0_NAO_LOCALIZADO');
 informar('Conferindo conta institucional, D1 e 14 migrations, somente leitura...');
 const g=await conferir({preparo,provaP2,ferramentas:f,chamar});
 if(g.codigo!==0||g.saida.preflight_p3!=='JA_APLICADA')falhar('ALVO_OU_PREFLIGHT_NAO_CONFIRMADO');
 verificar();
 const saidas=mkdtempSync(join(preparo,'conferencia-permissoes-'));
 const pastaM=join(saidas,'migrations');mkdirSync(pastaM);
 for(const n of Object.keys(fontes).filter(n=>n.startsWith('migrations/')))writeFileSync(join(pastaM,n.slice(11)),ler(join(codigo,n)).replace(/\r\n/g,'\n'));
 const env={...process.env,CLOUDFLARE_ACCOUNT_ID:prova.conta_esperada,CLOUDFLARE_AUTH_PROFILE:'gradip-institucional',CI:'1',DO_NOT_TRACK:'1',WRANGLER_SEND_METRICS:'false',WRANGLER_SEND_ERROR_REPORTS:'false',WRANGLER_LOG_PATH:join(saidas,'wrangler.log')};
 for(const k of ['CLOUDFLARE_API_TOKEN','CF_API_TOKEN','CLOUDFLARE_API_KEY','CF_API_KEY','CLOUDFLARE_EMAIL','CF_EMAIL','GOOGLE_CLIENTES','DOMINIOS_PERMITIDOS','ORIGENS','ADAPTADOR_AUDIENCIAS','IMPRESSAO_CHAVE'])delete env[k];
 const mod=await import(pathToFileURL(join(codigo,'docs/banco/ferramentas/migracoes.mjs')).href);let serial=0;
 const consulta=(sql,etapa)=>{
  verificar();
  if(!(sql.trim().startsWith('SELECT')||sql==='PRAGMA foreign_key_check'))falhar('CONSULTA_NAO_PERMITIDA');
  const r=chamar(process.execPath,[join(f,'node_modules/wrangler/bin/wrangler.js'),'d1','execute','BANCO','--env','homologacao','--config',join(preparo,'wrangler.homologacao.jsonc'),'--remote','--json','--command',sql],{cwd:preparo,env,encoding:'utf8',timeout:180000,maxBuffer:16*1024*1024});
  const nome=String(++serial).padStart(2,'0')+'-'+etapa;
  writeFileSync(join(saidas,nome+'.stdout.json'),r.stdout??'',{mode:0o600});writeFileSync(join(saidas,nome+'.stderr.txt'),r.stderr??'',{mode:0o600});
  if(r.status!==0)falhar('WRANGLER_FALHOU_'+etapa.toUpperCase(),{
   processo_status:Number.isInteger(r.status)?r.status:null,
   processo_erro:['E2BIG','ENOENT','ETIMEDOUT','ENOBUFS','ENAMETOOLONG'].includes(r.error?.code)?r.error.code:null,
   classe:((r.stderr??'')+(r.stdout??'')).includes('too many terms in compound SELECT')?'LIMITE_COMPOUND_SELECT':'FALHA_WRANGLER_NAO_CLASSIFICADA'
  });
  const e=mod.lerEnvelope(r.stdout);if(!e.ok)falhar('RESPOSTA_REMOTA_INVALIDA_'+etapa.toUpperCase());return e.linhas;
 };
 const retrato=consulta(mod.CONSULTA_RETRATO,'catalogo'),fk=consulta(mod.CONSULTA_FK,'fk');
 if(retrato.length!==1||typeof retrato[0].retrato!=='string')falhar('CATALOGO_INVALIDO');
 const checks=mod.conferirRetrato(JSON.parse(retrato[0].retrato),fk,pastaM);
 if(checks.length!==5||checks.some(c=>!c.ok))falhar('CATALOGO_CHECKSUM_OU_FK_DIVERGENTE');
 salvar(join(saidas,'catalogo.json'),checks);
 if(diagnostico){
  informar('Lendo eventos e referencias de execucao, sem dados pessoais ou credenciais...');
  const estado=consulta(consultaBase(p),'estado-diagnostico');if(estado.length!==1)falhar('ESTADO_REMOTO_INVALIDO');
  const eventos=consulta(consultaDiagnostico(p,baseline.retrato.marco_seq),'eventos-diagnostico');
  const resumo={diagnostico_permissoes_p3:'OK',somente_leitura:true,banco:BANCO,revisao:SHA,estado:estado[0],eventos:eventos.slice(0,50),limite_atingido:eventos.length>50,catalogo:'5/5',migrations:14,violacoes_fk:0,credenciais_lidas:false,nova_tentativa_liberada:false};
  salvar(join(preparo,'diagnostico-permissoes-'+Date.now()+'.json'),resumo);return resumo;
 }
 if(inicial){
  informar('Conferindo admissao, ausencia de perfis e sessoes do teste e administrador...');
  const rows=consulta(consultaBase(p),'base');if(rows.length!==1)falhar('BASE_REMOTA_INVALIDA');
  const r=rows[0];if(!baseValida(r))return {preflight_permissoes_p3:'DIVERGENTE',somente_leitura:true,retrato:r};
  let anterior=null;
  if(textos['permissoes-origem-plano.json']){
   const old=validarPlano(JSON.parse(textos['permissoes-origem-plano.json']));
   if(old.pessoa!==p.pessoa||old.admin_pessoa!==p.admin_pessoa||old.atribuicao===p.atribuicao)falhar('ORIGEM_DIVERGENTE');
   const rows=consulta(consultaOrdemAnterior(old),'ordem-anterior');anterior=rows[0];
   if(rows.length!==1||!['concessoes','revogacoes','leitura_negada','leitura_fora_da_janela'].every(k=>anterior[k]===1))return {preflight_permissoes_p3:'DIVERGENTE',somente_leitura:true,motivo:'ORDEM_ANTERIOR_NAO_CONFIRMADA_NAO_REPETIR',tentativa_anterior:anterior??null};
  }
  salvar(arqBase,{revisao:SHA,plano_sha256:planoHash,retrato:r});
  return {preflight_permissoes_p3:'OK',somente_leitura:true,catalogo:'5/5',migrations:14,violacoes_fk:0,...(anterior?{tentativa_anterior:anterior,causa_anterior:'LEITURA_FORA_DA_JANELA_DO_PERFIL'}:{})};
 }
 informar('Conferindo atribuicao, revogacao, sessoes, negativas e auditoria...');
 const rows=[];
 for(const [i,sql]of consultasFecho(p,baseline.retrato.marco_seq).entries()){
  const r=consulta(sql,'fecho-'+i);if(r.length!==1)falhar('FECHO_REMOTO_INVALIDO');rows.push(r[0]);
 }
 const resumo={conferencia_permissoes_p3:fechoValido(rows)?'OK':'DIVERGENTE',somente_leitura:true,banco:BANCO,revisao:SHA,retrato:rows[0],eventos:rows.slice(1),catalogo:'5/5',migrations:14,violacoes_fk:0,credenciais_lidas:false,operacoes_google:0};
 salvar(join(saidas,'conferencia.json'),resumo);salvar(join(preparo,'conferencia-permissoes.json'),resumo);return resumo;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const [preparo,provaP2,modo]=process.argv.slice(2);if(!preparo||!provaP2||!['--inicial','--conferir','--diagnosticar'].includes(modo)||process.argv.length!==5)falhar('ARGUMENTOS_INVALIDOS');const r=await conferirPermissoes({preparo,provaP2,inicial:modo==='--inicial',diagnostico:modo==='--diagnosticar',informar:m=>console.log(m)});console.log(JSON.stringify(r));if((r.diagnostico_permissoes_p3??r.preflight_permissoes_p3??r.conferencia_permissoes_p3)!=='OK')process.exitCode=2;}
 catch(e){console.log(JSON.stringify({conferencia_permissoes_p3:'INTERROMPIDA',somente_leitura:true,motivo:e.motivo??'ARQUIVO_ALVO_OU_ESTADO_INVALIDO',...(e.diagnostico?{diagnostico:e.diagnostico}:{}),orientacao:'Preserve os paineis e o plano. Se houve concessao, revogue o leitor no painel administrador. ENVIO_DIRETO permanece ausente.'}));process.exitCode=2;}
}
