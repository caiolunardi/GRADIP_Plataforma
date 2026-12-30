// H04b/H04c: apenas leituras dos registros existentes, pelo responsavel (D-040).
import {readFileSync,writeFileSync,existsSync,mkdtempSync,mkdirSync,realpathSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {conferir} from './conferir_preflight.mjs';

export const SHA='5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
const UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const ler=p=>readFileSync(p,'utf8');
const salvar=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n',{mode:0o600});
const falhar=motivo=>{const e=Error(motivo);e.motivo=motivo;throw e;};
const q=s=>"'"+s.replace(/'/g,"''")+"'";
const fontes=JSON.parse(ler(fileURLToPath(new URL('./FONTES_ADMISSAO.json',import.meta.url))));
export function validarPlano(p){
 if(!p||!['pessoa','admissao','exec_pessoa','exec_admissao'].every(k=>UUID.test(p[k]??''))||new Set(['pessoa','admissao','exec_pessoa','exec_admissao'].map(k=>p[k])).size!==4||typeof p.email!=='string'||!/^[^\s@]{1,64}@gmail\.com$/.test(p.email)||p.email!==p.email.toLowerCase())falhar('PLANO_DE_ADMISSAO_INVALIDO');
 return p;
}
export function consultaVinculo(p){
 validarPlano(p);
 return `SELECT * FROM (WITH
 a AS (SELECT * FROM ace_admissoes WHERE id=${q(p.admissao)}),
 i AS (SELECT * FROM ace_identidades WHERE id=(SELECT identidade_id FROM a)),
 g AS (SELECT * FROM aud_eventos WHERE execucao_id=${q(p.exec_admissao)} AND operacao_codigo='ACE.ADMISSAO.CONCEDER' AND resultado='SUCESSO' AND canal='API' AND entidade_tabela='ace_admissoes' AND entidade_id=${q(p.admissao)}),
 c AS (SELECT * FROM aud_eventos WHERE execucao_id=${q(p.exec_pessoa)} AND operacao_codigo='PES.PESSOA.SALVAR' AND resultado='SUCESSO' AND canal='API' AND entidade_tabela='pes_pessoas' AND entidade_id=${q(p.pessoa)}),
 l AS (SELECT e.* FROM aud_eventos e JOIN i ON e.ator_identidade_id=i.id WHERE e.operacao_codigo='ACE.SESSAO.INICIAR' AND e.resultado='SUCESSO' AND e.canal='API' ORDER BY e.seq LIMIT 1),
 v AS (SELECT * FROM aud_alteracoes WHERE tabela='ace_admissoes' AND registro_id=${q(p.admissao)} AND campo='identidade_id'),
 t AS (SELECT * FROM aud_alteracoes WHERE evento_seq IN (SELECT seq FROM g UNION ALL SELECT seq FROM l UNION ALL SELECT seq FROM c))
 SELECT
 (SELECT count(*) FROM pes_pessoas WHERE id=${q(p.pessoa)} AND nome_normalizado='pessoa ficticia do envio por gmail' AND incorporada_por_id IS NULL) pessoa_ficticia_confere,
 (SELECT count(*) FROM c) criacao_pessoa_api,
 (SELECT count(*) FROM a WHERE email=${q(p.email)} AND pessoa_id=${q(p.pessoa)} AND unidade_id IS NULL AND revogada_em IS NULL AND admitida_por_pessoa_id IS NOT NULL) admissao_confere,
 (SELECT count(*) FROM g JOIN a ON g.ator_pessoa_id=a.admitida_por_pessoa_id AND g.ocorrido_em=a.admitida_em WHERE g.ator_identidade_id IS NOT NULL AND g.sessao_id IS NOT NULL) concessao_api_auditada,
 (SELECT count(*) FROM aud_alteracoes WHERE evento_seq IN (SELECT seq FROM g) AND tabela='ace_admissoes' AND registro_id=${q(p.admissao)} AND campo='email' AND operacao_registro='INCLUSAO' AND valor_omitido=1 AND valor_anterior IS NULL AND valor_novo IS NULL) email_omitido_na_concessao,
 (SELECT count(*) FROM aud_alteracoes WHERE evento_seq IN (SELECT seq FROM g) AND tabela='ace_admissoes' AND registro_id=${q(p.admissao)} AND campo='pessoa_id' AND operacao_registro='INCLUSAO' AND valor_omitido=0 AND valor_anterior IS NULL AND valor_novo=${q(p.pessoa)}) destino_auditado_na_concessao,
 (SELECT count(*) FROM t WHERE instr(lower(coalesce(valor_anterior,'')||' '||coalesce(valor_novo,'')),${q(p.email)})>0)+(SELECT count(*) FROM aud_eventos WHERE seq IN (SELECT seq FROM g UNION ALL SELECT seq FROM l UNION ALL SELECT seq FROM c) AND instr(lower(coalesce(detalhe_json,'')),${q(p.email)})>0) email_exposto_na_trilha,
 (SELECT count(*) FROM c CROSS JOIN g CROSS JOIN l CROSS JOIN a CROSS JOIN i WHERE c.seq<g.seq AND g.seq<l.seq AND g.ocorrido_em<=l.ocorrido_em AND a.admitida_em<i.primeiro_acesso_em AND a.consumida_em=i.primeiro_acesso_em AND l.ocorrido_em=a.consumida_em) ordem_concessao_primeiro_login,
 (SELECT count(*) FROM g JOIN aud_alteracoes x ON x.evento_seq=g.seq WHERE x.tabela='ace_admissoes' AND x.registro_id=${q(p.admissao)} AND x.campo='identidade_id' AND x.valor_novo IS NOT NULL) identidade_preenchida_na_trilha_da_concessao,
 (SELECT count(*) FROM v) vinculos_identidade_na_trilha,
 (SELECT count(*) FROM v CROSS JOIN l CROSS JOIN i WHERE v.evento_seq=l.seq AND v.operacao_registro='ALTERACAO' AND v.valor_anterior IS NULL AND v.valor_novo=i.id AND v.valor_omitido=0 AND v.expurgado_em IS NULL) vinculo_admissao_no_primeiro_login,
 (SELECT count(*) FROM l CROSS JOIN i CROSS JOIN a JOIN ace_sessoes s ON s.id=l.sessao_id WHERE l.entidade_tabela='ace_sessoes' AND l.entidade_id=s.id AND l.ator_pessoa_id=${q(p.pessoa)} AND s.identidade_id=i.id AND s.criada_em=i.primeiro_acesso_em AND l.ocorrido_em=i.primeiro_acesso_em AND a.consumida_em=l.ocorrido_em) primeiro_login_google_auditado,
 (SELECT count(*) FROM aud_alteracoes x CROSS JOIN l CROSS JOIN i WHERE x.evento_seq=l.seq AND x.tabela='ace_identidades' AND x.registro_id=i.id AND x.campo='vinculacao' AND x.operacao_registro='INCLUSAO' AND x.valor_anterior IS NULL AND x.valor_novo='MANUAL' AND x.valor_omitido=0) identidade_criada_manual,
 (SELECT count(*) FROM aud_alteracoes x CROSS JOIN l CROSS JOIN i WHERE x.evento_seq=l.seq AND x.tabela='ace_identidades' AND x.registro_id=i.id AND x.campo='pessoa_id' AND x.operacao_registro='INCLUSAO' AND x.valor_anterior IS NULL AND x.valor_novo=${q(p.pessoa)} AND x.valor_omitido=0) pessoa_no_primeiro_login,
 (SELECT count(*) FROM i WHERE provedor='GOOGLE' AND email_login=${q(p.email)} AND pessoa_id=${q(p.pessoa)} AND unidade_id IS NULL AND vinculacao='MANUAL' AND bloqueada_em IS NULL) identidade_manual_confere,
 (SELECT count(*) FROM i WHERE dominio_hospedado IS NULL) dominio_hospedado_null,
 (SELECT count(*) FROM ace_identidades WHERE email_login=${q(p.email)}) identidades_do_email,
 (SELECT count(*) FROM a JOIN i ON a.identidade_id=i.id WHERE a.consumida_em IS NOT NULL AND a.consumida_em=i.primeiro_acesso_em AND a.versao=2) admissao_consumida_uma_vez,
 (SELECT count(*) FROM ace_atribuicoes WHERE pessoa_id=${q(p.pessoa)} AND revogada_em IS NULL) perfis_vigentes_teste,
 (SELECT count(*) FROM ace_sessoes WHERE identidade_id IN (SELECT id FROM i) AND encerrada_em IS NULL AND expira_em>strftime('%Y-%m-%dT%H:%M:%fZ','now')) sessoes_ativas_teste)`;
}
export const ESPERADO=Object.freeze({pessoa_ficticia_confere:1,criacao_pessoa_api:1,admissao_confere:1,concessao_api_auditada:1,email_omitido_na_concessao:1,destino_auditado_na_concessao:1,email_exposto_na_trilha:0,ordem_concessao_primeiro_login:1,identidade_preenchida_na_trilha_da_concessao:0,vinculos_identidade_na_trilha:1,vinculo_admissao_no_primeiro_login:1,primeiro_login_google_auditado:1,identidade_criada_manual:1,pessoa_no_primeiro_login:1,identidade_manual_confere:1,dominio_hospedado_null:1,identidades_do_email:1,admissao_consumida_uma_vez:1,perfis_vigentes_teste:0,sessoes_ativas_teste:0});
const B=['pessoa_ficticia_confere','criacao_pessoa_api','admissao_confere','concessao_api_auditada','email_omitido_na_concessao','destino_auditado_na_concessao','email_exposto_na_trilha','ordem_concessao_primeiro_login','identidade_preenchida_na_trilha_da_concessao','vinculos_identidade_na_trilha','vinculo_admissao_no_primeiro_login','identidade_criada_manual'];
const C=['admissao_confere','ordem_concessao_primeiro_login','vinculos_identidade_na_trilha','vinculo_admissao_no_primeiro_login','primeiro_login_google_auditado','identidade_criada_manual','pessoa_no_primeiro_login','identidade_manual_confere','dominio_hospedado_null','identidades_do_email','admissao_consumida_uma_vez'];
export function avaliar(r){
 if(!r||Object.keys(r).sort().join()!==Object.keys(ESPERADO).sort().join()||Object.values(r).some(n=>!Number.isSafeInteger(n)||n<0))falhar('FECHO_REMOTO_INVALIDO');
 const ok=keys=>keys.every(k=>r[k]===ESPERADO[k]);const h04b=ok(B)?'OK':'DIVERGENTE',h04c=ok(C)?'OK':'DIVERGENTE';
 return {h04b,h04c,resultado:h04b==='OK'&&h04c==='OK'&&ok(Object.keys(ESPERADO))?'OK':'DIVERGENTE'};
}
export async function conferirAdmissao({preparo,provaP2,ferramentas,chamar=spawnSync,informar=()=>{}}){
 preparo=realpathSync(resolve(preparo));provaP2=realpathSync(resolve(provaP2));
 for(let p=preparo;;p=resolve(p,'..')){if(existsSync(join(p,'.git')))falhar('PREPARO_PRIVADO_DENTRO_DE_GIT');if(p===resolve(p,'..'))break;}
 const codigo=join(preparo,'codigo'),inputs=['envio-gmail-plano.json','wrangler.homologacao.jsonc','preparo.json'];
 const textos=Object.fromEntries(inputs.map(n=>[n,ler(join(preparo,n))]));const p=validarPlano(JSON.parse(textos[inputs[0]]));
 const provaTexto=ler(join(provaP2,'prova.json')),prova=JSON.parse(provaTexto);
 const verificar=()=>{
  for(const [nome,esperado]of Object.entries(fontes)){const bytes=Buffer.from(ler(join(codigo,nome)).replace(/\r\n/g,'\n'));if(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')!==esperado)falhar('FONTE_AUDITADA_DIVERGENTE');}
  if(readdirSync(join(codigo,'migrations')).filter(n=>n.endsWith('.sql')).sort().join()!==Object.keys(fontes).filter(n=>n.startsWith('migrations/')).map(n=>n.slice(11)).sort().join())falhar('MIGRATIONS_DIVERGENTES');
  if(ler(join(provaP2,'prova.json'))!==provaTexto||inputs.some(n=>ler(join(preparo,n))!==textos[n]))falhar('ALVO_OU_PLANO_MUDOU');
 };
 verificar();
 const candidatas=ferramentas?[resolve(ferramentas)]:[join(provaP2,'ferramentas'),join(provaP2,'..','P1-e330bd6','ensaio','ferramentas'),join(preparo,'..','ferramentas')];
 const f=candidatas.find(p=>existsSync(join(p,'node_modules/wrangler/bin/wrangler.js'))&&existsSync(join(p,'node_modules/wrangler/package.json'))&&JSON.parse(ler(join(p,'node_modules/wrangler/package.json'))).version==='4.162.0');
 if(!f)falhar('WRANGLER_4.162.0_NAO_LOCALIZADO');
 informar('Conferindo conta institucional, D1 e 14 migrations, somente leitura...');
 let g;try{g=await conferir({preparo,provaP2,ferramentas:f,chamar});}catch{falhar('PREFLIGHT_INTERROMPIDO_CONSULTE_LOG_PRIVADO');}
 if(g.codigo!==0||g.saida.preflight_p3!=='JA_APLICADA')falhar('ALVO_OU_PREFLIGHT_NAO_CONFIRMADO');
 verificar();
 const saidas=mkdtempSync(join(preparo,'conferencia-admissao-vinculo-')),pastaM=join(saidas,'migrations');mkdirSync(pastaM);
 for(const n of Object.keys(fontes).filter(n=>n.startsWith('migrations/')))writeFileSync(join(pastaM,n.slice(11)),ler(join(codigo,n)).replace(/\r\n/g,'\n'));
 const env={...process.env,CLOUDFLARE_ACCOUNT_ID:prova.conta_esperada,CLOUDFLARE_AUTH_PROFILE:'gradip-institucional',CI:'1',DO_NOT_TRACK:'1',WRANGLER_SEND_METRICS:'false',WRANGLER_SEND_ERROR_REPORTS:'false',WRANGLER_LOG_PATH:join(saidas,'wrangler.log')};
 for(const k of ['CLOUDFLARE_API_TOKEN','CF_API_TOKEN','CLOUDFLARE_API_KEY','CF_API_KEY','CLOUDFLARE_EMAIL','CF_EMAIL','GOOGLE_CLIENTES','DOMINIOS_PERMITIDOS','ORIGENS','ADAPTADOR_AUDIENCIAS','IMPRESSAO_CHAVE'])delete env[k];
 const mod=await import(pathToFileURL(join(codigo,'docs/banco/ferramentas/migracoes.mjs')).href),sql=consultaVinculo(p);let serial=0;
 const permitidas=new Set([mod.CONSULTA_RETRATO,mod.CONSULTA_FK,sql]);
 const consulta=(comando,etapa)=>{
  verificar();if(!permitidas.has(comando))falhar('CONSULTA_NAO_PERMITIDA');
  const r=chamar(process.execPath,[join(f,'node_modules/wrangler/bin/wrangler.js'),'d1','execute','BANCO','--env','homologacao','--config',join(preparo,'wrangler.homologacao.jsonc'),'--remote','--json','--command',comando],{cwd:preparo,env,encoding:'utf8',timeout:180000,maxBuffer:16*1024*1024});
  const nome=String(++serial).padStart(2,'0')+'-'+etapa;
  writeFileSync(join(saidas,nome+'.stdout.json'),r.stdout??'',{mode:0o600});writeFileSync(join(saidas,nome+'.stderr.txt'),r.stderr??'',{mode:0o600});
  if(r.status!==0)falhar('WRANGLER_FALHOU_'+etapa.toUpperCase());
  const e=mod.lerEnvelope(r.stdout);if(!e.ok)falhar('RESPOSTA_REMOTA_INVALIDA_'+etapa.toUpperCase());return e.linhas;
 };
 const retrato=consulta(mod.CONSULTA_RETRATO,'catalogo'),fk=consulta(mod.CONSULTA_FK,'fk');
 if(retrato.length!==1||typeof retrato[0].retrato!=='string')falhar('CATALOGO_INVALIDO');
 const checks=mod.conferirRetrato(JSON.parse(retrato[0].retrato),fk,pastaM);
 if(checks.length!==5||checks.some(c=>!c.ok))falhar('CATALOGO_CHECKSUM_OU_FK_DIVERGENTE');
 salvar(join(saidas,'catalogo.json'),checks);
 informar('Conferindo concessao, email omitido e primeiro login, sem repetir operacoes...');
 const rows=consulta(sql,'fecho');if(rows.length!==1)falhar('FECHO_REMOTO_INVALIDO');const r=rows[0],a=avaliar(r);
 const resumo={conferencia_admissao_vinculo_p3:a.resultado,somente_leitura:true,banco:'gradip-homologacao',revisao:SHA,h04b:a.h04b,h04c:a.h04c,provas:r,identidade_null_na_concessao:a.h04b==='OK'?'RECONSTRUIDA_PELA_TRILHA_E_GUARDA_ORIGINAL':'NAO_CONFIRMADA',catalogo:'5/5',migrations:14,violacoes_fk:0,novo_login_google:false,admissao_repetida:false,credenciais_lidas:false,operacoes_google:0};
 salvar(join(saidas,'conferencia.json'),resumo);salvar(join(preparo,'conferencia-admissao-vinculo.json'),resumo);return resumo;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const [preparo,provaP2,ferramentas]=process.argv.slice(2);if(!preparo||!provaP2||process.argv.length>5)falhar('ARGUMENTOS_INVALIDOS');const r=await conferirAdmissao({preparo,provaP2,ferramentas,informar:m=>console.log(m)});console.log(JSON.stringify(r));if(r.conferencia_admissao_vinculo_p3!=='OK')process.exitCode=2;}
 catch(e){console.log(JSON.stringify({conferencia_admissao_vinculo_p3:'INTERROMPIDA',somente_leitura:true,motivo:e.motivo??'ARQUIVO_ALVO_OU_ESTADO_INVALIDO',orientacao:'Preserve o preparo. Envie somente este JSON; nao repita login ou admissao.'}));process.exitCode=2;}
}
