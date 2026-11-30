// Prova remota do pacote P1 (docs/banco/ensaios/P1_REMOTO.md), etapa
// opcional "worker": Worker TEMPORÁRIO de ensaio, publicado só com
// autorização própria, ligado só ao D1 descartável, e apagado no fim da
// etapa. Responde só a POST com o cabeçalho x-ensaio igual à variável
// CHAVE (gerada a cada publicação, fora do Git). Operações (corpo JSON):
//   {op: 'sondas', linhas}        as sondas do relógio (p1-local/relogio_worker.js), hora do Worker na Cloudflare;
//   {op: 'limite', n, modo}       n consultas avulsas numa invocação (Free: 50), ou as mesmas n num só batch, em outra invocação (H-P1-08);
//   {op: 'importacao', disciplinas, curriculos, por_batch}  carga sintética no tamanho máximo do RI-17 (3.000 e 30);
//   {op: 'selo', eventos}         SHA-256 encadeado de n eventos sintéticos em memória (a conta do AUD.SELO.GERAR).
// A CPU de cada invocação não se mede aqui dentro (Date.now() só anda com E/S): vem do registro da
// invocação (wrangler tail --format json, campo cpuTime quando presente, ou o painel de métricas).
import relogio from '../p1-local/relogio_worker.js';

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const uuid4 = (n) => { const h = n.toString(16).padStart(12, '0'); return `00000000-0000-4000-8000-${h}`; };
async function importacao(db, { disciplinas = 3000, curriculos = 30, por_batch = 500 }) {
  const agora = new Date().toISOString(); const lotes = []; let instrucoes = [];
  const fechar = async () => { if (!instrucoes.length) return; const a = Date.now(); const r = await db.batch(instrucoes); lotes.push({ instrucoes: instrucoes.length, decorrido_ms: Date.now() - a, linhas_escritas: r.reduce((n, x) => n + (x.meta?.rows_written ?? 0), 0) }); instrucoes = []; };
  for (let i = 0; i < disciplinas; i++) {
    instrucoes.push(db.prepare(`INSERT INTO ec_disciplinas (id, codigo, nome, universo, situacao, na_estrutura_atual, criada_em, atualizada_em) VALUES (?1, ?2, ?3, 'IP', 'ATIVA', 1, ?4, ?4)
      ON CONFLICT (id) DO UPDATE SET nome = excluded.nome, atualizada_em = excluded.atualizada_em`).bind(`disc_${uuid4(900000 + i)}`, `ENS${String(i).padStart(4, '0')}`, `Disciplina ficticia de ensaio ${i}`, agora));
    if (instrucoes.length >= por_batch) await fechar();
  }
  await fechar();
  const hab = await db.prepare('SELECT id, curso_id FROM ins_habilitacoes ORDER BY id LIMIT 1').first();
  if (hab) {
    for (let i = 0; i < curriculos; i++) instrucoes.push(db.prepare(`INSERT INTO ec_curriculos (codigo, curso_id, habilitacao_id, vigente) VALUES (?1, ?2, ?3, 1)
      ON CONFLICT (codigo) DO UPDATE SET vigente = excluded.vigente`).bind(`99${String(i).padStart(10, '0')}`, hab.curso_id, hab.id));
    await fechar();
  }
  return { disciplinas, curriculos: hab ? curriculos : 0, sem_habilitacao_de_referencia: !hab, lotes };
}
async function selo(n) {
  let anterior = '0'.repeat(64); const enc = new TextEncoder();
  for (let i = 0; i < n; i++) {
    const ev = JSON.stringify([i + 1, uuid4(i), '2027-03-01T12:00:00.000Z', 'TRT.PEDIDO.CONCLUIR', 'SUCESSO', null, uuid4(1), uuid4(2), 'EQUIPE', uuid4(3), 'API', 'sol_solicitacoes', uuid4(4), null]);
    const alt = hex(await crypto.subtle.digest('SHA-256', enc.encode(JSON.stringify([[i, 'estado_codigo', 'PENDENTE', 'CONCLUIDO']]))));
    anterior = hex(await crypto.subtle.digest('SHA-256', enc.encode(ev + alt + anterior)));
  }
  return { eventos: n, ultimo_hash: anterior.slice(0, 16) };
}
export default {
  async fetch(request, env) {
    if (request.method !== 'POST' || request.headers.get('x-ensaio') !== env.CHAVE) return new Response('não', { status: 404 });
    const corpo = await request.json(); const a = Date.now();
    try {
      let r;
      if (corpo.op === 'sondas') return relogio.fetch(new Request(request.url, { method: 'POST', body: JSON.stringify({ op: 'sondas', linhas: corpo.linhas }) }), env);
      else if (corpo.op === 'limite') {
        // Cada modo numa invocação própria: depois de estourar o limite com as avulsas, o batch da mesma invocação também seria recusado.
        const n = corpo.n ?? 60; const modo = corpo.modo ?? 'avulsas';
        if (modo === 'avulsas') {
          const avulsas = { feitas: 0, erro: null };
          try { for (let i = 0; i < n; i++) { await env.DB.prepare(`SELECT ${i + 1} AS i`).first(); avulsas.feitas++; } } catch (e) { avulsas.erro = String(e?.message ?? e); }
          r = { n, modo, avulsas };
        } else {
          let lote; try { const x = await env.DB.batch(Array.from({ length: n }, (_, i) => env.DB.prepare(`SELECT ${i + 1} AS i`))); lote = { ok: true, resultados: x.length }; } catch (e) { lote = { ok: false, erro: String(e?.message ?? e) }; }
          r = { n, modo, batch: lote };
        }
      } else if (corpo.op === 'importacao') r = await importacao(env.DB, corpo);
      else if (corpo.op === 'selo') r = await selo(corpo.eventos ?? 10000);
      else return new Response('operação desconhecida', { status: 400 });
      return Response.json({ ok: true, op: corpo.op, decorrido_no_worker_ms: Date.now() - a, ...r });
    } catch (e) { return Response.json({ ok: false, op: corpo.op, erro: String(e?.message ?? e), decorrido_no_worker_ms: Date.now() - a }); }
  },
};
