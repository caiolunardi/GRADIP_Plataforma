// Admissao inicial auditavel, pelo responsavel (D-040). Sem deploy ou segredo.
// Reutiliza gerar() de 5c8376c; SQL privado, backup, marcador e retomada.
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, realpathSync, readdirSync, unlinkSync, openSync, closeSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { conferir } from './conferir_preflight.mjs';

const SHA = '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
const BASE = 'https://gradip-banco-homologacao.gradip-usp.workers.dev';
const BANCO = 'gradip-homologacao';
const PERFIS = ['ace.ADMINISTRADOR', 'int.ADMINISTRADOR', 'pes.ADMINISTRADOR'];
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const ler = p => readFileSync(p, 'utf8');
const salvar = (p, v) => writeFileSync(p, JSON.stringify(v, null, 2) + '\n', { mode: 0o600 });
const hash = t => createHash('sha256').update(t).digest('hex');
const q = s => `'${String(s).replaceAll("'", "''")}'`;
const fontes = JSON.parse(ler(fileURLToPath(new URL('./FONTES_ADMISSAO.json', import.meta.url))));
const falhar = motivo => { const e=new Error(motivo);e.motivo=motivo;throw e; };

export function consultaEstado(p) {
  const ids = p.ids;
  const attrs = ids.atribuicoes.map((id, i) => {
    const [m, perfil] = PERFIS[i].split('.');
    return `(id=${q(id)} AND pessoa_id=${q(ids.pessoa)} AND unidade_id IS NULL AND modulo_codigo=${q(m)} AND perfil_codigo=${q(perfil)} AND revogada_em IS NULL AND fim_em IS NULL AND inicio_em<=strftime('%Y-%m-%dT%H:%M:%fZ','now'))`;
  }).join(' OR ');
  return `SELECT
   (SELECT count(*) FROM pes_pessoas WHERE id=${q(ids.pessoa)}) pessoa,
   (SELECT count(*) FROM pes_pessoas WHERE id=${q(ids.pessoa)} AND nome=${q(p.nome)} AND incorporada_por_id IS NULL) pessoa_correta,
   (SELECT count(*) FROM ace_admissoes WHERE id=${q(ids.admissao)}) admissao,
   (SELECT count(*) FROM ace_admissoes WHERE id=${q(ids.admissao)} AND email=${q(p.email)} AND pessoa_id=${q(ids.pessoa)} AND unidade_id IS NULL AND admitida_por_pessoa_id IS NULL AND revogada_em IS NULL) admissao_correta,
   (SELECT count(*) FROM ace_atribuicoes WHERE id IN (${ids.atribuicoes.map(q).join(',')})) perfis,
   (SELECT count(*) FROM ace_atribuicoes WHERE ${attrs}) perfis_corretos,
   (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(ids.evento)}) evento,
   (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(ids.evento)} AND operacao_codigo='AUD.MANUTENCAO.REGISTRAR' AND resultado='SUCESSO' AND canal='MANUTENCAO') evento_correto,
   (SELECT count(*) FROM aud_alteracoes WHERE evento_seq=(SELECT seq FROM aud_eventos WHERE execucao_id=${q(ids.evento)})) alteracoes,
   (SELECT count(*) FROM aud_alteracoes WHERE evento_seq=(SELECT seq FROM aud_eventos WHERE execucao_id=${q(ids.evento)}) AND campo IN ('nome','email') AND valor_omitido=1 AND valor_novo IS NULL) dados_omitidos,
   (SELECT count(*) FROM ace_admissoes WHERE email=${q(p.email)}) admissoes_email,
   (SELECT count(*) FROM ace_admissoes WHERE admitida_por_pessoa_id IS NULL) iniciais,
   (SELECT count(*) FROM ace_identidades WHERE email_login=${q(p.email)}) identidades_email`;
}

export function avaliarEstado(r) {
  const campos = ['pessoa','pessoa_correta','admissao','admissao_correta','perfis','perfis_corretos','evento','evento_correto','alteracoes','dados_omitidos','admissoes_email','iniciais','identidades_email'];
  if (!r || Object.keys(r).sort().join() !== [...campos].sort().join() || campos.some(k => !Number.isSafeInteger(r[k]) || r[k]<0)) falhar('ESTADO_REMOTO_INVALIDO');
  if (campos.every(k => r[k]===0)) return 'VAZIO';
  if (r.pessoa===1 && r.pessoa_correta===1 && r.admissao===1 && r.admissao_correta===1 && r.perfis===3 && r.perfis_corretos===3 && r.evento===1 && r.evento_correto===1 && r.alteracoes===6 && r.dados_omitidos===2 && r.admissoes_email===1 && r.iniciais===1) return 'CONCLUIDA';
  falhar('ADMISSAO_PREEXISTENTE_OU_ESTADO_DIVERGENTE');
}

export async function admitir({ preparo, provaP2, ferramentas, email, nome, chamar = spawnSync, informar = () => {} }) {
  preparo = realpathSync(resolve(preparo)); provaP2 = resolve(provaP2);
  for (let p=preparo;;p=resolve(p,'..')) { if(existsSync(join(p,'.git'))) falhar('PREPARO_PRIVADO_DENTRO_DE_GIT'); if(p===resolve(p,'..')) break; }
  let trava;
  try { trava=openSync(join(preparo,'admissao-inicial.lock'),'wx',0o600); } catch { falhar('ADMISSAO_EM_EXECUCAO_OU_TRAVA_ANTIGA_PRESERVE_O_PACOTE'); }
  try {
    const codigo=join(preparo,'codigo');
    const conferirFontes=()=>{
      for(const [path,esperado] of Object.entries(fontes)) {
        const bytes=Buffer.from(ler(join(codigo,path)).replace(/\r\n/g,'\n'));
        if(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')!==esperado) falhar('FONTE_AUDITADA_DIVERGENTE');
      }
      if(readdirSync(join(codigo,'migrations')).filter(n=>n.endsWith('.sql')).sort().join()!==Object.keys(fontes).filter(p=>p.startsWith('migrations/')).map(p=>p.slice(11)).sort().join()) falhar('MIGRATIONS_DIVERGENTES');
    };
    conferirFontes();
    const prep=JSON.parse(ler(join(preparo,'preparo.json')));
    const pub=JSON.parse(ler(join(preparo,'publicacao-worker-ok.json')));
    if(prep.revisao!==SHA || pub.revisao!==SHA || pub.worker_publicado!==true || pub.worker_url!==BASE) falhar('PUBLICACAO_LOCAL_NAO_CONFIRMADA');
    const diags=readdirSync(preparo).filter(n=>/^diagnostico-http-\d+\.json$/.test(n)).sort((a,b)=>Number(b.match(/\d+/)[0])-Number(a.match(/\d+/)[0]));
    const d=diags.length ? JSON.parse(ler(join(preparo,diags[0]))) : null;
    if(d?.diagnostico_http_p3!=='OK' || d.worker_url!==BASE || d.estado_local_worker_publicado!==true || d.provas?.length!==3 || ['cors-aluno','cors-equipe','token-ficticio-recusado'].some(t=>!d.provas.some(p=>p.teste===t&&p.ok===true))) falhar('DIAGNOSTICO_HTTP_APROVADO_AUSENTE');
    const gerador=await import(pathToFileURL(join(codigo,'docs/banco/homologacao/p3_admissao_inicial.mjs')).href);
    const arqPlano=join(preparo,'admissao-inicial-plano.json');
    const sqlFile=join(preparo,'admissao-inicial.sql');
    let plano, gerado;
    if(existsSync(arqPlano)) {
      plano=JSON.parse(ler(arqPlano));
      if(plano.revisao!==SHA || plano.email!==email || plano.nome!==nome || !plano.ids || ![plano.ids.pessoa,plano.ids.admissao,plano.ids.evento,...(plano.ids.atribuicoes??[])].every(v=>typeof v==='string'&&UUID.test(v)) || plano.ids.atribuicoes?.length!==3) falhar('PLANO_PRIVADO_DIVERGENTE_USE_OS_MESMOS_DADOS');
      const fila=[plano.ids.pessoa,plano.ids.admissao,plano.ids.evento,...plano.ids.atribuicoes];
      gerado=gerador.gerar({email,nome,saida:sqlFile,raiz:codigo,novoUuid:()=>fila.shift()});
    } else {
      gerado=gerador.gerar({email,nome,saida:sqlFile,raiz:codigo});
      plano={revisao:SHA,email,nome,ids:gerado.ids};
    }
    // A guarda falha dentro do mesmo batch se outra admissao inicial aparecer.
    const guarda=`SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM ace_admissoes WHERE admitida_por_pessoa_id IS NULL OR email=${q(email)}) AND NOT EXISTS(SELECT 1 FROM ace_identidades WHERE email_login=${q(email)}) THEN 1 ELSE json_extract('GRADIP_ADMISSAO_PREEXISTENTE','$') END;\n`;
    const sql=guarda+gerado.texto;
    if(existsSync(arqPlano) && plano.sql_sha256!==hash(sql)) falhar('PLANO_SQL_DIVERGENTE');
    plano.sql_sha256=hash(sql);
    if(!existsSync(arqPlano)) writeFileSync(arqPlano,JSON.stringify(plano,null,2)+'\n',{flag:'wx',mode:0o600});
    const provaTexto=ler(join(provaP2,'prova.json'));
    const configTexto=ler(join(preparo,'wrangler.homologacao.jsonc'));
    const prova=JSON.parse(provaTexto);
    const candidatas=ferramentas?[ferramentas]:[join(provaP2,'ferramentas'),join(provaP2,'..','P1-e330bd6','ensaio','ferramentas'),join(preparo,'..','ferramentas')];
    const f=candidatas.find(p=>existsSync(join(p,'node_modules/wrangler/package.json'))&&JSON.parse(ler(join(p,'node_modules/wrangler/package.json'))).version==='4.162.0');
    if(!f) falhar('WRANGLER_4.162.0_NAO_LOCALIZADO');
    const saidas=mkdtempSync(join(preparo,'admissao-'));
    const pastaM=join(saidas,'migrations');mkdirSync(pastaM);
    for(const path of Object.keys(fontes).filter(p=>p.startsWith('migrations/'))) writeFileSync(join(pastaM,path.slice(11)),ler(join(codigo,path)).replace(/\r\n/g,'\n'));
    const config=join(saidas,'wrangler.json');
    salvar(config,{account_id:prova.conta_esperada,name:'gradip-banco',compatibility_date:'2026-11-13',workers_dev:false,env:{homologacao:{account_id:prova.conta_esperada,name:'gradip-banco-homologacao',workers_dev:false,d1_databases:[{binding:'BANCO',database_name:BANCO,database_id:prova.id,migrations_dir:pastaM}]}}});
    const env={...process.env,CLOUDFLARE_ACCOUNT_ID:prova.conta_esperada,CLOUDFLARE_AUTH_PROFILE:'gradip-institucional',CI:'1',DO_NOT_TRACK:'1',WRANGLER_SEND_METRICS:'false',WRANGLER_SEND_ERROR_REPORTS:'false',WRANGLER_LOG_PATH:join(saidas,'wrangler.log')};
    for(const k of ['CLOUDFLARE_API_TOKEN','CF_API_TOKEN','CLOUDFLARE_API_KEY','CF_API_KEY','CLOUDFLARE_EMAIL','CF_EMAIL','GRADIP_P3_EMAIL','GRADIP_P3_NOME','GOOGLE_CLIENTES','DOMINIOS_PERMITIDOS','ORIGENS','ADAPTADOR_AUDIENCIAS','IMPRESSAO_CHAVE']) delete env[k];
    let serial=0;
    const wr=(args,etapa)=>{
      const r=chamar(process.execPath,[join(f,'node_modules/wrangler/bin/wrangler.js'),...args],{cwd:saidas,env,encoding:'utf8',timeout:300000,maxBuffer:16*1024*1024});
      const prefix=String(++serial).padStart(2,'0')+'-'+etapa;
      writeFileSync(join(saidas,prefix+'.stdout.txt'),r.stdout??'',{mode:0o600});writeFileSync(join(saidas,prefix+'.stderr.txt'),r.stderr??'',{mode:0o600});
      if(r.status!==0) falhar('WRANGLER_FALHOU_'+etapa.toUpperCase());return r.stdout;
    };
    const alvo=['BANCO','--env','homologacao','--config',config];
    const mod=await import(pathToFileURL(join(codigo,'docs/banco/ferramentas/migracoes.mjs')).href);
    const consulta=(sql,etapa)=>{const e=mod.lerEnvelope(wr(['d1','execute',...alvo,'--remote','--json','--command',sql],etapa));if(!e.ok) falhar('RESPOSTA_REMOTA_INVALIDA_'+etapa.toUpperCase());return e.linhas;};
    const estado=()=>{const rows=consulta(consultaEstado(plano),'estado');if(rows.length!==1) falhar('ESTADO_REMOTO_INVALIDO');return avaliarEstado(rows[0]);};
    const guard=async()=>{
      conferirFontes();
      if(ler(join(provaP2,'prova.json'))!==provaTexto || ler(join(preparo,'wrangler.homologacao.jsonc'))!==configTexto || ler(arqPlano)!==JSON.stringify(plano,null,2)+'\n') falhar('ALVO_OU_PLANO_MUDOU');
      const g=await conferir({preparo,provaP2,ferramentas:f,chamar});
      if(g.codigo!==0 || g.saida.preflight_p3!=='JA_APLICADA') falhar('ALVO_OU_PREFLIGHT_NAO_CONFIRMADO');
      const r=consulta(mod.CONSULTA_RETRATO,'catalogo'),fk=consulta(mod.CONSULTA_FK,'fk');
      if(r.length!==1 || typeof r[0].retrato!=='string') falhar('CATALOGO_INVALIDO');
      const checks=mod.conferirRetrato(JSON.parse(r[0].retrato),fk,pastaM);salvar(join(saidas,'catalogo.json'),checks);
      if(checks.length!==5 || checks.some(c=>!c.ok)) falhar('CATALOGO_OU_CHECKSUM_OU_FK_DIVERGENTE');
    };
    informar('Conferindo conta, D1, 14 migrations e admissao inicial...');await guard();
    let antes=estado(),aplicada=false;
    if(antes==='VAZIO') {
      informar('Salvando marcador de recuperacao e backup privado...');
      const tt=JSON.parse(wr(['d1','time-travel','info',...alvo,'--json'],'bookmark'));
      if(typeof tt.bookmark!=='string'||!/^(?:[0-9a-f]{8}-){3}[0-9a-f]{32}$/i.test(tt.bookmark)) falhar('BOOKMARK_INVALIDO');
      salvar(join(saidas,'bookmark-antes.json'),tt);
      const backup=join(saidas,'backup-antes.sql');wr(['d1','export',...alvo,'--remote','--output',backup],'export');
      const backupTexto=ler(backup);if(!/CREATE TABLE\b/i.test(backupTexto)||!backupTexto.includes('sis_migracoes_registro')) falhar('BACKUP_INVALIDO');
      salvar(join(saidas,'backup-manifesto.json'),{arquivo:'backup-antes.sql',bytes:Buffer.byteLength(backupTexto),sha256:hash(backupTexto)});
      await guard();if(estado()!=='VAZIO') falhar('ESTADO_MUDOU_ANTES_DA_APLICACAO');
      if(existsSync(sqlFile)&&ler(sqlFile)!==sql) falhar('ARQUIVO_SQL_PRIVADO_DIVERGENTE');
      writeFileSync(sqlFile,sql,{mode:0o600});
      informar('Aplicando admissao e tres perfis administrativos com auditoria...');
      wr(['d1','execute',...alvo,'--remote','--file',sqlFile],'aplicar');aplicada=true;
    }
    await guard();if(estado()!=='CONCLUIDA') falhar('ADMISSAO_NAO_CONFIRMADA');
    if(existsSync(sqlFile)) unlinkSync(sqlFile);
    const resumo={admissao_inicial_p3:'OK',revisao:SHA,banco:BANCO,admissao:aplicada?'APLICADA':'JA_CONFIRMADA',pessoa:plano.ids.pessoa,perfis:PERFIS,auditoria:'REGISTRADA',dados_pessoais_na_trilha:'OMITIDOS',catalogo:'5/5',migrations:14,violacoes_fk:0,sql_privado:'REMOVIDO',worker_publicado_nesta_execucao:false,login_real:'PENDENTE',pasta_saidas:saidas};
    salvar(join(saidas,'resumo.json'),resumo);salvar(join(preparo,'admissao-inicial-ok.json'),resumo);return resumo;
  } finally {closeSync(trava);unlinkSync(join(preparo,'admissao-inicial.lock'));}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try {
    const [preparo,provaP2]=process.argv.slice(2);if(!preparo||!provaP2) falhar('ARGUMENTOS_AUSENTES');
    console.log(JSON.stringify(await admitir({preparo,provaP2,email:process.env.GRADIP_P3_EMAIL,nome:process.env.GRADIP_P3_NOME,informar:m=>console.log(m)})));
  } catch(e) {console.log(JSON.stringify({admissao_inicial_p3:'INTERROMPIDA',motivo:e.motivo??'ARQUIVO_OU_ENTRADA_LOCAL_INVALIDA',orientacao:'Preserve o pacote e o plano privado. Nao apague o plano nem crie outro cadastro. A gravacao pode ter ocorrido; repetir com os mesmos dados confere o estado antes de escrever.'}));process.exitCode=2;}
}
