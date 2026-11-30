// Prova remota do pacote P1 (docs/banco/ensaios/P1_REMOTO.md): leitura das
// saídas do `wrangler d1 time-travel info` e `restore`. Com --json (o que o
// roteiro usa), o Wrangler 4.162.0 imprime o objeto da API: "bookmark" e, na
// restauração, "previous_bookmark" (o bookmark de desfazer). Sem --json,
// imprime o texto das amostras da documentação. Atenção: com --json, o
// restore não pede confirmação; a parada com o nome e o ID do banco fica no
// roteiro PowerShell, antes da chamada.
const BOOKMARK = '[0-9a-f]{8}-[0-9a-f]{8}-[0-9a-f]{8}-[0-9a-f]{32}';
const json = (t) => { const i = t.search(/[[{]/); if (i < 0) return null; try { return JSON.parse(t.slice(i)); } catch { return null; } };
export function lerBookmark(saida) {
  const j = json(saida); if (j?.bookmark) return j.bookmark;
  return (saida.match(new RegExp(`current bookmark is '(${BOOKMARK})'`)) || saida.match(new RegExp(`corresponds with bookmark '(${BOOKMARK})'`)) || [])[1] ?? null;
}
export function lerRestauracao(saida) {
  const j = json(saida);
  if (j?.bookmark || j?.previous_bookmark) return { restaurado_para: j.bookmark ?? null, desfazer: j.previous_bookmark ?? null, formato: 'json' };
  return { restaurado_para: (saida.match(new RegExp(`restored back to bookmark (${BOOKMARK})`)) || [])[1] ?? null,
    desfazer: (saida.match(new RegExp(`previous bookmark: (${BOOKMARK})`)) || [])[1] ?? null, formato: 'texto' };
}
