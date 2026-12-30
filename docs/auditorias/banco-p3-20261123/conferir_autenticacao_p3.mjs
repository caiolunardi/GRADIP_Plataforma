// D-040: o responsavel executa as leituras remotas; sem deploy/carga/segredos.
import {readFileSync,writeFileSync,existsSync,mkdtempSync,mkdirSync,realpathSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {conferir} from './conferir_preflight.mjs';
import {SHA,validarPlano,consultaEstado,baseValida,semMudanca,consultaFecho,fechoValido,provarH08} from './autenticacao_p3.mjs';
const BANCO='gradip-homologacao';
const ler=p=>readFileSync(p,'utf8');
const salvar=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n',{mode:0o600});
const falhar=(motivo,diagnostico)=>{const e=Error(motivo);e.motivo=motivo;if(diagnostico)e.diagnostico=diagnostico;throw e;};
const fontes=JSON.parse(ler(fileURLToPath(new URL('./FONTES_ADMISSAO.json',import.meta.url))));
export async function conferirAutenticacao({preparo,provaP2,ferramentas,chamar=spawnSync,informar=()=>{},modo='inicial',buscar=fetch}){
 preparo=realpathSync(resolve(preparo));provaP2=resolve(provaP2);
 for(let p=preparo;;p=resolve(p,'..')){if(existsSync(join(p,'.git')))falhar('PREPARO_PRIVADO_DENTRO_DE_GIT');if(p===resolve(p,'..'))break;}
 const codigo=join(preparo,'codigo');
 if(!['inicial','continuar','conferir'].includes(modo))falhar('MODO_INVALIDO');
 const inputs=['envio-gmail-plano.json','autenticacao-plano.json','wrangler.homologacao.jsonc'];
 const arqBase=join(preparo,'autenticacao-base.json'),arqCheck=join(preparo,'autenticacao-h07-conferencia.json');
 if(modo==='inicial'&&existsSync(arqBase))falhar('BASE_JA_EXISTE_CONTINUE_NO_PAINEL');
 if(modo!=='inicial')inputs.push('autenticacao-base.json');
 if(modo==='conferir')inputs.push('autenticacao-h07-conferencia.json');
 const textos=Object.fromEntries(inputs.map(n=>[n,ler(join(preparo,n))]));
 const adm=JSON.parse(textos[inputs[0]]),p=validarPlano(JSON.parse(textos[inputs[1]]));
 if(p.email!==adm.email||p.pessoa!==adm.pessoa||p.admissao!==adm.admissao)falhar('PLANOS_DIVERGENTES');
 const hash=s=>createHash('sha256').update(s).digest('hex'),planoHash=hash(textos[inputs[1]]);
 const base=modo==='inicial'?null:JSON.parse(textos['autenticacao-base.json']);
 const h08ok=r=>r?.h08==='OK'&&r.credenciais==='OMITIDAS'&&r.provas?.length===3&&['ORIGEM_NAO_PERMITIDA','CABECALHO_AUSENTE','TIPO_DE_CONTEUDO'].every((m,i)=>r.provas[i].http===403&&r.provas[i].motivo===m&&r.provas[i].ok===true);
 if(base&&(base.revisao!==SHA||base.plano_sha256!==planoHash||!baseValida(base.estado)||!Number.isSafeInteger(base.marco_seq)||!h08ok(base.h08)))falhar('BASE_INVALIDA');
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
 const saidas=mkdtempSync(join(preparo,'conferencia-autenticacao-'));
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
 const estado=()=>{const rows=consulta(consultaEstado(p),'estado');if(rows.length!==1)falhar('ESTADO_REMOTO_INVALIDO');return rows[0];};
 if(modo==='inicial'){
  const primeiro=estado();if(!baseValida(primeiro))return {preflight_autenticacao_p3:'DIVERGENTE',somente_leitura:true,motivo:'ESTADO_INICIAL_DIVERGENTE',estado:primeiro};
  const marco=consulta('SELECT coalesce(max(seq),0) marco_seq FROM aud_eventos','marco')[0]?.marco_seq;if(!Number.isSafeInteger(marco))falhar('MARCO_INVALIDO');
  informar('H08: conferindo origem, cabecalho e tipo de conteudo, sem credenciais...');
  const h08=await provarH08(buscar);salvar(join(saidas,'h08.json'),h08);
  if(!h08ok(h08))return {preflight_autenticacao_p3:'DIVERGENTE',somente_leitura:true,h08,motivo:'H08_DIVERGENTE'};
  if(!semMudanca(primeiro,estado()))falhar('ESTADO_MUDOU_DURANTE_H08');
  salvar(arqBase,{revisao:SHA,plano_sha256:planoHash,estado:primeiro,marco_seq:marco,h08});
  return {preflight_autenticacao_p3:'OK',somente_leitura:true,h08,catalogo:'5/5',migrations:14,violacoes_fk:0,conta:'GMAIL_TESTE',perfis_teste:0,sessoes_ativas:0};
 }
 if(modo==='continuar'){
  informar('Conferindo H07 antes do login valido: identidade, sessoes, admissao e trilha...');
  const atual=estado();if(!semMudanca(base.estado,atual))return {checkpoint_h07_p3:'DIVERGENTE',somente_leitura:true,motivo:'ESTADO_MUDOU_NAO_CONTINUE',campos_divergentes:Object.keys(base.estado).filter(k=>base.estado[k]!==atual[k])};
  const c={lote:p.lote,h07_sem_mudanca:true,confirmado_em_ms:Date.now(),plano_sha256:planoHash,base_sha256:hash(textos['autenticacao-base.json'])};salvar(arqCheck,c);
  const key='__gradip_autenticacao_'+p.lote;
  const js='(()=>{const p=globalThis['+JSON.stringify(key)+'];if(!p?.continuar){console.log(JSON.stringify({continuacao_autenticacao_p3:"INTERROMPIDA",motivo:"VOLTE_A_GUIA_EQUIPE_ORIGINAL_SEM_RECARREGAR"}));return;}return p.continuar('+JSON.stringify({lote:c.lote,h07_sem_mudanca:true,confirmado_em_ms:c.confirmado_em_ms})+');})();\n';
  writeFileSync(join(preparo,'autenticacao-continuar-pronto.js'),js,{mode:0o600});
  return {checkpoint_h07_p3:'OK',somente_leitura:true,registros_de_acesso_sem_mudanca:true,h08:base.h08.h08,credenciais_lidas:false};
 }
 const c=JSON.parse(textos['autenticacao-h07-conferencia.json']);
 if(c.lote!==p.lote||c.h07_sem_mudanca!==true||c.plano_sha256!==planoHash||c.base_sha256!==hash(textos['autenticacao-base.json'])||!Number.isSafeInteger(c.confirmado_em_ms))falhar('CHECKPOINT_INVALIDO');
 const atual=estado(),r=consulta(consultaFecho(p,base.marco_seq),'fecho');if(r.length!==1)falhar('FECHO_REMOTO_INVALIDO');
 const resumo={conferencia_autenticacao_p3:fechoValido(base.estado,atual,r[0])?'OK':'DIVERGENTE',somente_leitura:true,banco:BANCO,revisao:SHA,h08:base.h08,h07_registros_inalterados_antes_do_login:true,provas_d1:r[0],admissao_vinculada:atual.admissao_vinculada,perfis_teste:atual.perfis_teste,sessoes_ativas:atual.sessoes_ativas,novas_identidades:atual.identidades_total-base.estado.identidades_total,novas_sessoes:atual.sessoes_total-base.estado.sessoes_total,catalogo:'5/5',migrations:14,violacoes_fk:0,credenciais_lidas:false,provas_navegador:'CONFERIR_COM_JSONS_EQUIPE_E_ALUNO'};
 salvar(join(saidas,'conferencia.json'),resumo);salvar(join(preparo,'conferencia-autenticacao.json'),resumo);return resumo;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const [preparo,provaP2,modo]=process.argv.slice(2);if(!preparo||!provaP2||!['--inicial','--continuar','--conferir'].includes(modo)||process.argv.length!==5)falhar('ARGUMENTOS_INVALIDOS');const r=await conferirAutenticacao({preparo,provaP2,modo:modo.slice(2),informar:m=>console.log(m)});console.log(JSON.stringify(r));if((r.preflight_autenticacao_p3??r.checkpoint_h07_p3??r.conferencia_autenticacao_p3)!=='OK')process.exitCode=2;}
 catch(e){console.log(JSON.stringify({conferencia_autenticacao_p3:'INTERROMPIDA',somente_leitura:true,motivo:e.motivo??'ARQUIVO_ALVO_OU_ESTADO_INVALIDO',...(e.diagnostico?{diagnostico:e.diagnostico}:{}),orientacao:'Preserve o plano e a guia EQUIPE. Se houve login valido, use Interromper e sair no painel; envie somente o resumo.'}));process.exitCode=2;}
}
