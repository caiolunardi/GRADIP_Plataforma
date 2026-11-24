// D-040: o responsavel executa as leituras remotas; sem deploy/carga/segredos.
import {readFileSync,writeFileSync,existsSync,mkdtempSync,mkdirSync,realpathSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {conferir} from './conferir_preflight.mjs';
import {SHA,validarPlano,consultasFecho,avaliarFecho} from './formatos_p3.mjs';
const BANCO='gradip-homologacao';
const ler=p=>readFileSync(p,'utf8');
const salvar=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n',{mode:0o600});
const falhar=(motivo,diagnostico)=>{const e=Error(motivo);e.motivo=motivo;if(diagnostico)e.diagnostico=diagnostico;throw e;};
const fontes=JSON.parse(ler(fileURLToPath(new URL('./FONTES_ADMISSAO.json',import.meta.url))));
export async function conferirFormatos({preparo,provaP2,ferramentas,chamar=spawnSync,informar=()=>{}}){
 preparo=realpathSync(resolve(preparo));provaP2=resolve(provaP2);
 for(let p=preparo;;p=resolve(p,'..')){if(existsSync(join(p,'.git')))falhar('PREPARO_PRIVADO_DENTRO_DE_GIT');if(p===resolve(p,'..'))break;}
 const codigo=join(preparo,'codigo');
 const inputs=['envio-gmail-plano.json','envio-gmail-formatos-plano.json','wrangler.homologacao.jsonc'];
 const textos=Object.fromEntries(inputs.map(n=>[n,ler(join(preparo,n))]));
 const adm=JSON.parse(textos[inputs[0]]),plano=JSON.parse(textos[inputs[1]]);
 if(typeof adm.email!=='string'||!/^[^\s@]{1,64}@gmail\.com$/.test(adm.email)||plano.email!==adm.email||plano.pessoa!==adm.pessoa||plano.admissao!==adm.admissao)falhar('PLANOS_DE_ADMISSAO_E_ENVIO_DIVERGENTES');
 const p=validarPlano({...plano,admissao:adm.admissao});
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
 const candidatas=ferramentas?[ferramentas]:[join(provaP2,'ferramentas'),join(provaP2,'..','P1-e330bd6','ensaio','ferramentas'),join(preparo,'..','ferramentas')];
 const f=candidatas.find(p=>existsSync(join(p,'node_modules/wrangler/package.json'))&&JSON.parse(ler(join(p,'node_modules/wrangler/package.json'))).version==='4.162.0');
 if(!f)falhar('WRANGLER_4.162.0_NAO_LOCALIZADO');
 informar('Conferindo conta institucional, D1 e 14 migrations, somente leitura...');
 const g=await conferir({preparo,provaP2,ferramentas:f,chamar});
 if(g.codigo!==0||g.saida.preflight_p3!=='JA_APLICADA')falhar('ALVO_OU_PREFLIGHT_NAO_CONFIRMADO');
 verificar();
 const saidas=mkdtempSync(join(preparo,'conferencia-formatos-gmail-'));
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
 informar('Conferindo os sete casos, transferencias e recusas sem arquivos...');
 const rows=[];
 for(const [i,sql] of consultasFecho(p).entries()){
  informar('Leitura do caso '+(i+1)+'/7...');
  const caso=consulta(sql,'fecho-'+(i+1));
  if(caso.length!==1||caso[0].ordem!==i)falhar('FECHO_REMOTO_INVALIDO_CASO_'+(i+1));
  rows.push(caso[0]);
 }
 if(rows.length!==7)falhar('FECHO_REMOTO_INVALIDO');
 const resultado=avaliarFecho(rows);
 const resumo={conferencia_formatos_gmail_p3:resultado,somente_leitura:true,banco:BANCO,revisao:SHA,casos:rows,arquivos_novos_esperados:5,catalogo:'5/5',migrations:14,violacoes_fk:0,Drive_conferencia:'PENDENTE_DA_FUNCAO_APPS_SCRIPT',envio_repetido_nesta_execucao:false,segredos_lidos:false};
 salvar(join(saidas,'conferencia.json'),resumo);salvar(join(preparo,'conferencia-formatos-gmail.json'),resumo);return resumo;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const [preparo,provaP2,ferramentas]=process.argv.slice(2);if(!preparo||!provaP2||process.argv.length>5)falhar('ARGUMENTOS_INVALIDOS');console.log(JSON.stringify(await conferirFormatos({preparo,provaP2,ferramentas,informar:m=>console.log(m)})));}
 catch(e){console.log(JSON.stringify({conferencia_formatos_gmail_p3:'INTERROMPIDA',somente_leitura:true,motivo:e.motivo??'ARQUIVO_ALVO_OU_ESTADO_INVALIDO',...(e.diagnostico?{diagnostico:e.diagnostico}:{}),orientacao:'Preserve os planos privados e mantenha ENVIO_DIRETO ausente. Esta conferencia nao repete as recusas nem o envio.'}));process.exitCode=2;}
}
