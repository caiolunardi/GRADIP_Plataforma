// Diagnostico sem redeploy, sem Wrangler e sem leitura de segredos.
// Somente dois OPTIONS e um POST com credencial ficticia malformada.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
export const BASE = 'https://gradip-banco-homologacao.gradip-usp.workers.dev';
const ALUNO = 'https://gradip-plataforma-beta.gradip-usp.workers.dev';
const EQUIPE = 'https://gradip-servidores-beta.gradip-usp.workers.dev';
const lerJSON = p => JSON.parse(readFileSync(p, 'utf8'));
const codigo = v => typeof v === 'string' && /^[A-Z0-9_:-]{1,100}$/.test(v) ? v : null;

export async function diagnosticar({ preparo, buscar = fetch }) {
 preparo = resolve(preparo);
 const arquivoEstado = join(preparo, 'publicacao-worker-ok.json');
 const estado = existsSync(arquivoEstado) ? lerJSON(arquivoEstado) : null;
 let anteriores = null;
 if (typeof estado?.pasta_saidas === 'string') {
  const arq = join(estado.pasta_saidas, 'provas-http.json');
  if (existsSync(arq)) { const p = lerJSON(arq); if (Array.isArray(p)) anteriores = p.map(x => ({ teste: codigo(x.teste?.toUpperCase()) ? x.teste : null, ok: x.ok === true })); }
 }
 const provas = [];
 for (const p of [
  { teste: 'cors-aluno', method: 'OPTIONS', origem: ALUNO, esperado: 204 },
  { teste: 'cors-equipe', method: 'OPTIONS', origem: EQUIPE, esperado: 204 },
  { teste: 'token-ficticio-recusado', method: 'POST', origem: ALUNO, esperado: 401 },
 ]) {
  try {
   const headers = { origin: p.origem };
   if(p.method==='POST') Object.assign(headers, {'content-type':'application/json','x-gradip-requisicao':'1'});
   const r = await buscar(BASE+'/api/sessao', {method:p.method, headers, ...(p.method==='POST'?{body:'{"credencial":"ficticio"}'}:{}), redirect:'manual', signal:AbortSignal.timeout(20000)});
   const texto = await r.text(); let corpo = null;try {corpo=JSON.parse(texto);}catch{}
   const row = {teste:p.teste,method:p.method,status:r.status,status_esperado:p.esperado,
    cors_origem:r.headers.get('access-control-allow-origin'),cors_credenciais:r.headers.get('access-control-allow-credentials'),tipo_conteudo:r.headers.get('content-type'),
    erro:codigo(corpo?.erro),resposta_json:corpo!==null,redirecionamento:r.status>=300&&r.status<400};
   const local = r.headers.get('location');if(local)try{row.host_redirecionamento=new URL(local,BASE).host;}catch{}
   const html = /(?:error code|error|code)\s*[: ]\s*(1\d{3})\b/i.exec(texto);if(html)row.codigo_html=html[1];
   row.ok=r.status===p.esperado && (p.method==='OPTIONS'?row.cors_origem===p.origem&&row.cors_credenciais==='true':row.erro==='TOKEN_MALFORMADO');
   provas.push(row);
  } catch(e) {provas.push({teste:p.teste,method:p.method,ok:false,falha_transporte:e?.name==='TimeoutError'?'TimeoutError':'FALHA_DE_TRANSPORTE'});}
 }
 const resumo={diagnostico_http_p3:provas.every(p=>p.ok)?'OK':'DIVERGENTE',worker_url:BASE,estado_local_worker_publicado:estado?.worker_publicado===true,provas_anteriores:anteriores,provas,
  redeploy:false,segredos_lidos:false,credencial_utilizada:'FICTICIA_MALFORMADA'};
 writeFileSync(join(preparo,'diagnostico-http-'+Date.now()+'.json'),JSON.stringify(resumo,null,2)+'\n',{mode:0o600});
 return resumo;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length!==3)throw Error('Informe a pasta do preparo');console.log(JSON.stringify(await diagnosticar({preparo:process.argv[2]})));}
 catch{console.log(JSON.stringify({diagnostico_http_p3:'INTERROMPIDO',motivo:'PREPARO_OU_ESTADO_LOCAL_ILEGIVEL',redeploy:false,segredos_lidos:false}));process.exitCode=2;}
}
