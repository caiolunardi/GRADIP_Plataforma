import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fixture } from './testes_aplicar_0046.mjs';
import { publicar, prepararSegredos, CHAVES, URL, ALUNO, EQUIPE, SHA, WORKER } from './publicar_p3.mjs';

const fonte = resolve(process.argv[2]);
const ferramentasReais = process.argv[3] ? resolve(process.argv[3]) : null;
const { criarApi } = await import(pathToFileURL(join(fonte, 'worker/banco/api.mjs')).href);
const entrada = { google: '111111111111-googleficticio.apps.googleusercontent.com', adaptador: '222222222222-adaptadorficticio.apps.googleusercontent.com', dominios: 'usp.br' };
const hash = t => createHash('sha256').update(t).digest('hex');
const casos = [
 ['primeiro-deploy', {}, true], ['repetir-preserva-chave', { repetir: true }, true], ['fontes-CRLF', { crlf: true }, true],
 ['worker-existente-sem-pacote-original', { existente: true }, false], ['retomar-upload-incerto-com-mesma-chave', { existente: true, tentativa: true }, true],
 ['ids-iguais', { mesmoId: true }, false], ['token-no-lugar-do-id', { idInvalido: true }, false], ['gmail-em-dominios', { gmail: true }, false],
 ['worker-fonte-alterada', { fonte: true }, false], ['endereco-do-preparo-alterado', { url: true }, false],
 ['conta-divergente', { conta: true }, false], ['D1-ainda-com-13', { quantidade: 13 }, false], ['FK-success-falso', { fk: true }, false],
 ['falha-de-rede-na-lista-nao-e-worker-ausente', { rede: true }, false], ['dry-run-falha', { dry: true }, false],
 ['chave-remota-aparece-antes-do-upload', { corrida: true }, false], ['arquivo-de-segredos-muda', { segredoMudou: true }, false],
 ['deploy-falha', { deploy: true }, false], ['lista-final-incompleta', { faltam: true }, false], ['cors-final-falha', { cors: true }, false],
 ['arquivo-de-chave-perdido-nao-recria', { perda: true }, false],
];
if (ferramentasReais) casos.push(['Wrangler-real-dry-run-com-segredos', { cliReal: true }, true]);
let passaram = 0;
for (const [nome, v, esperado] of casos) {
 const f = fixture('publicacao-' + nome, v.quantidade ?? 14, fonte);
 try {
  const prep = join(f.preparo, 'preparo.json'); const p = JSON.parse(readFileSync(prep)); p.worker_url = v.url ? 'https://outro.exemplo.invalid' : URL; writeFileSync(prep, JSON.stringify(p));
  if (v.crlf) for (const n of ['worker/banco/index.mjs', 'docs/banco/homologacao/p3_preflight.mjs', 'migrations/0046_ace_admissoes_gmail.sql']) { const ar = join(f.preparo, 'codigo', n); writeFileSync(ar, readFileSync(ar, 'utf8').replace(/\r?\n/g, '\r\n')); }
  if (v.fonte) writeFileSync(join(f.preparo, 'codigo/worker/banco/index.mjs'), '// alterado');
  const input = { ...entrada, ...(v.mesmoId ? { adaptador: entrada.google } : {}), ...(v.idInvalido ? { google: 'ficticio.jwt.token' } : {}), ...(v.gmail ? { dominios: 'gmail.com' } : {}) };
  if (v.tentativa) { const s = prepararSegredos(f.preparo, input); writeFileSync(join(f.preparo, 'tentativa-publicacao-worker.json'), JSON.stringify({ revisao: SHA, worker: WORKER, conta_sha256: hash(f.conta), chave_sha256: hash(s.IMPRESSAO_CHAVE) })); }
  if (v.perda) writeFileSync(join(f.preparo, 'tentativa-publicacao-worker.json'), '{}');
  let uploads = 0, listas = 0, chamadas = 0, dryRunsReais = 0, publicado = false;
  const tools = v.cliReal ? ferramentasReais : f.ferramentas;
  const ok = x => ({ status: 0, stdout: typeof x === 'string' ? x : JSON.stringify(x), stderr: '' });
  const chamar = (bin, args, opts) => {
   chamadas++; const a = args.slice(1), val = k => a[a.indexOf(k) + 1];
   assert.equal(opts.env.CLOUDFLARE_ACCOUNT_ID, f.conta); assert.equal(opts.env.CLOUDFLARE_AUTH_PROFILE, 'gradip-institucional');
   for (const k of ['CLOUDFLARE_API_TOKEN', 'CF_API_TOKEN', ...CHAVES]) assert.equal(opts.env[k], undefined);
   if (a[0] === 'whoami') return ok({ accounts: [{ id: v.conta ? '2'.repeat(32) : f.conta }] });
   if (a[1] === 'list' && a[0] === 'd1') return ok([{ name: 'gradip-homologacao', uuid: f.id }]);
   if (a[1] === 'info') return ok({ name: 'gradip-homologacao', uuid: f.id });
   if (a[1] === 'execute') {
    const sql = val('--command');
    if (v.fk && sql === 'PRAGMA foreign_key_check') return ok([{ success: false, results: [] }]);
    if (sql.includes(' AS retrato')) return ok([{ success: true, results: [{ retrato: JSON.stringify({ catalogo: f.db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name <> 'd1_migrations' ORDER BY type,name").all(), d1_migrations: f.db.prepare('SELECT id,name FROM d1_migrations ORDER BY id').all(), registro: f.db.prepare('SELECT * FROM sis_migracoes_registro ORDER BY nome').all() }) }] }]);
    assert.match(sql, /^(?:SELECT|PRAGMA)/); return ok([{ success: true, results: f.db.prepare(sql).all() }]);
   }
   const cfg = JSON.parse(readFileSync(val('--config'))); const h = cfg.env.homologacao;
   assert.equal(h.name, WORKER); assert.equal(h.d1_databases[0].database_id, f.id); assert.equal(h.workers_dev, true);
   if (a[0] === 'secret') {
    listas++;
    if (v.rede) return { status: 1, stdout: '', stderr: 'Timeout ficticio' };
    if (v.segredoMudou && listas === 1) { const s = JSON.parse(readFileSync(join(f.preparo,'segredos-worker.json')));s.IMPRESSAO_CHAVE='Q'.repeat(43);writeFileSync(join(f.preparo,'segredos-worker.json'),JSON.stringify(s)); }
    if (publicado || v.existente || (v.corrida && listas > 1)) return ok((v.faltam && publicado ? CHAVES.slice(0,4) : CHAVES).map(name => ({name,type:'secret_text'})));
    return { status: 1, stdout: '', stderr: `Worker "${WORKER}" (env: homologacao) not found.\nIf this is a new Worker, run \`wrangler deploy\` first to create it.` };
   }
   assert.equal(a[0], 'deploy'); assert.ok(a.includes('--secrets-file')); assert.deepEqual(h.secrets.required, CHAVES);
   if (a.includes('--dry-run')) {
    if (v.dry) return {status:1,stdout:'',stderr:'Falha ficticia no bundle'};
    if(v.cliReal) {
     const env = {...opts.env}; for (const k of Object.keys(env)) if(k.startsWith('CLOUDFLARE_') || k.startsWith('CF_')) delete env[k];
     env.WRANGLER_REGISTRY_PATH=join(f.raiz,'registry');
     const r=spawnSync(process.execPath,args,{...opts,env,timeout:120000}); dryRunsReais++;
     assert.equal(r.status,0,r.stdout+'\n'+r.stderr);
     const ss=JSON.parse(readFileSync(val('--secrets-file')));
     for(const k of CHAVES) assert.equal((r.stdout+r.stderr).includes(ss[k]),false,'Wrangler nao imprime valor de '+k);
     return r;
    }
    return ok('Bundle ficticio');
   }
   uploads++; if(v.deploy) return {status:1,stdout:'',stderr:'Falha ficticia no upload'}; publicado=true;return ok('Publicado ficticiamente');
  };
  const buscar = async (url, init) => {
   assert.equal(new globalThis.URL(url).origin, URL);
   if(v.cors && init.method==='OPTIONS') return new Response(null,{status:403});
   const s = JSON.parse(readFileSync(join(f.preparo,'segredos-worker.json')));
   // API real; token malformado e preflight nao acessam banco nem JWKS.
   const api=criarApi({env:{...s,CONTAS_GMAIL:'ADMITIDAS',AMBIENTE:'homologacao'}});
   return api.fetch(new Request(url,init));
  };
  let resumo, erro;
  try { resumo=await publicar({...f,ferramentas:tools,entrada:input,chamar,buscar}); } catch(e) {erro=e;}
  assert.equal(!!resumo,esperado,nome+': '+erro?.message);
  if(esperado) {
   assert.equal(resumo.publicacao_p3,'OK');assert.equal(resumo.provas_http,'3/3');assert.equal(resumo.segredos,'5/5');assert.equal(uploads,1);
   const arquivo=join(f.preparo,'segredos-worker.json'), original=readFileSync(arquivo,'utf8');
   for(const k of CHAVES) assert.equal(JSON.stringify(resumo).includes(JSON.parse(original)[k]),false);
   if(v.repetir) { await publicar({...f,ferramentas:tools,entrada:input,chamar,buscar});assert.equal(readFileSync(arquivo,'utf8'),original);assert.equal(uploads,2); }
  } else if(!v.deploy && !v.faltam && !v.cors) assert.equal(uploads,0,nome);
  if(v.faltam || v.cors) assert.equal(JSON.parse(readFileSync(join(f.preparo,'publicacao-worker-ok.json'))).worker_publicado,true);
  assert.equal(f.db.prepare('SELECT count(*) AS n FROM d1_migrations').get().n,v.quantidade??14);
  console.log(JSON.stringify({caso:nome,ok:true,publicacoes_simuladas:uploads,dry_runs_reais:dryRunsReais,SQL_de_gravacao:0}));passaram++;
 } finally { f.db.close();rmSync(f.raiz,{recursive:true,force:true}); }
}
console.log(JSON.stringify({testes:casos.length,ok:passaram,google_e_cloudflare_reais:false,SQL_de_gravacao:0,HTTP:'API real com credencial malformada; sem rede',Wrangler:ferramentasReais?'dry-run real em um caso':'simulado'}));
