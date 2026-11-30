// Prova remota do pacote P1 (docs/banco/ensaios/P1_REMOTO.md, H-P1-09):
// selo encadeado de ENSAIO dos eventos de auditoria, para conferir o selo
// depois da restauração. O formato canônico aud-selo/1 ainda não está
// definido (INTEGRIDADE_E_CONCORRENCIA.md, seção 7.3; DP-09); aqui o formato
// é "aud-selo/0", só do ensaio: o hash de cada evento é o SHA-256 de
// JSON.stringify(colunas de aud_eventos na ordem da tabela) + hash_alteracoes
// + hash_anterior, e hash_alteracoes é o SHA-256 das linhas de aud_alteracoes
// do evento (todas as colunas, por id). Uso:
//   node --no-warnings selo.mjs selar|conferir <ferramentas> <wrangler.jsonc> <pasta de estado v3 | remoto>
import { createHash } from 'node:crypto';
import { abrirD1 } from './proxy.mjs';

const [acao, ferramentas, configuracao, estado] = process.argv.slice(2);
const sha = (t) => createHash('sha256').update(t, 'utf8').digest('hex');
const ZERO = '0'.repeat(64); const FORMATO = 'aud-selo/0';
const { db, fechar } = await abrirD1(ferramentas, configuracao, estado);
try {
  const colunas = (t) => db.prepare(`SELECT name FROM pragma_table_info('${t}') ORDER BY cid`).all().then((r) => r.results.map((x) => x.name));
  const ce = await colunas('aud_eventos'); const ca = await colunas('aud_alteracoes');
  const [ev, alt, selos] = await db.batch([db.prepare(`SELECT ${ce.map((c) => `"${c}"`).join(', ')} FROM aud_eventos ORDER BY seq`),
    db.prepare(`SELECT ${ca.map((c) => `"${c}"`).join(', ')} FROM aud_alteracoes ORDER BY 1`), db.prepare('SELECT evento_seq, hash_anterior, hash_alteracoes, hash, formato FROM aud_selos ORDER BY evento_seq')]);
  const porEvento = new Map(); const chaveEvento = ca.find((c) => /evento_seq|evento_id|seq/.test(c));
  for (const a of alt.results) { const k = a[chaveEvento]; if (!porEvento.has(k)) porEvento.set(k, []); porEvento.get(k).push(ca.map((c) => a[c])); }
  // A corrente esperada para os eventos de hoje.
  let anterior = ZERO; const corrente = [];
  for (const e of ev.results) {
    const hashAlteracoes = sha(JSON.stringify(porEvento.get(e.seq) ?? []));
    const hash = sha(JSON.stringify(ce.map((c) => e[c])) + hashAlteracoes + anterior);
    corrente.push({ evento_seq: e.seq, hash_anterior: anterior, hash_alteracoes: hashAlteracoes, hash, formato: FORMATO }); anterior = hash;
  }
  const gravados = new Map(selos.results.map((s) => [s.evento_seq, s]));
  if (acao === 'selar') {
    const novos = corrente.filter((c) => !gravados.has(c.evento_seq));
    const agora = new Date().toISOString();
    const r = novos.length ? await db.batch(novos.map((c) => db.prepare('INSERT INTO aud_selos (evento_seq, hash_anterior, hash_alteracoes, hash, formato, selado_em) VALUES (?1, ?2, ?3, ?4, ?5, ?6)').bind(c.evento_seq, c.hash_anterior, c.hash_alteracoes, c.hash, c.formato, agora))) : [];
    console.log(JSON.stringify({ acao, formato: FORMATO, eventos: ev.results.length, alteracoes: alt.results.length, ja_selados: gravados.size, selados_agora: novos.length,
      linhas_escritas: r.reduce((n, x) => n + (x.meta?.rows_written ?? 0), 0), ultimo_hash: anterior.slice(0, 16) }));
  } else if (acao === 'conferir') {
    const divergentes = corrente.filter((c) => { const g = gravados.get(c.evento_seq); return g && (g.hash !== c.hash || g.hash_anterior !== c.hash_anterior || g.hash_alteracoes !== c.hash_alteracoes); }).map((c) => c.evento_seq);
    const semSelo = corrente.filter((c) => !gravados.has(c.evento_seq)).map((c) => c.evento_seq);
    const orfaos = [...gravados.keys()].filter((k) => !corrente.some((c) => c.evento_seq === k));
    console.log(JSON.stringify({ acao, formato: FORMATO, eventos: ev.results.length, selados: gravados.size, conferidos: corrente.length - semSelo.length - divergentes.length,
      divergentes, sem_selo: semSelo, selos_sem_evento: orfaos, ultimo_hash: anterior.slice(0, 16), ok: divergentes.length === 0 && orfaos.length === 0 && semSelo.length === 0 && ev.results.length > 0 }));
  } else throw new Error(`ação desconhecida: ${acao}`);
} finally { await fechar(); }
