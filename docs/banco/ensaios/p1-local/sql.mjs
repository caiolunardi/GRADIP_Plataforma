// Ensaio local do pacote P1 (docs/banco/ensaios/P1.md): divisão de SQL em
// instruções pelo critério do sqlite3_complete (complete.c do SQLite), o
// mesmo do divisor que o Wrangler usa antes do batch local
// (splitSqlIntoStatements). Cada instrução vai até o ";" que a completa,
// sem ele; o comentário que vem depois do ";" fica no começo da instrução
// seguinte, e o que sobra só com comentário é descartado. Sem dependências.

// Estados e tokens do autômato de complete.c.
const T = { SEMI: 0, WS: 1, OTHER: 2, EXPLAIN: 3, CREATE: 4, TEMP: 5, TRIGGER: 6, END: 7 };
const TRANS = [
  [1, 0, 2, 3, 4, 2, 2, 2], // 0 INVALID
  [1, 1, 2, 3, 4, 2, 2, 2], // 1 START
  [1, 2, 2, 2, 2, 2, 2, 2], // 2 NORMAL
  [1, 3, 3, 2, 4, 2, 2, 2], // 3 EXPLAIN
  [1, 4, 2, 2, 2, 4, 5, 2], // 4 CREATE
  [6, 5, 5, 5, 5, 5, 5, 5], // 5 TRIGGER
  [6, 6, 5, 5, 5, 5, 5, 7], // 6 SEMI
  [1, 7, 5, 5, 5, 5, 5, 5], // 7 END
];
const ehIdent = (c) => /[A-Za-z0-9_$]/.test(c) || c.charCodeAt(0) >= 0x80;
const PALAVRAS = { CREATE: T.CREATE, TEMP: T.TEMP, TEMPORARY: T.TEMP, TRIGGER: T.TRIGGER, END: T.END, EXPLAIN: T.EXPLAIN };

// Percorre o texto e devolve os tokens: { tipo, ini, fim (exclusivo), comentario }.
export function tokens(sql) {
  const saida = [];
  for (let i = 0; i < sql.length; i++) {
    const c = sql[i]; const ini = i; let tipo; let comentario = false;
    if (c === ';') tipo = T.SEMI;
    else if (' \t\n\r\f'.includes(c)) tipo = T.WS;
    else if (c === '/' && sql[i + 1] === '*') { const f = sql.indexOf('*/', i + 2); i = f < 0 ? sql.length - 1 : f + 1; tipo = T.WS; comentario = true; }
    else if (c === '-' && sql[i + 1] === '-') { const f = sql.indexOf('\n', i + 2); i = f < 0 ? sql.length - 1 : f - 1; tipo = T.WS; comentario = true; }
    else if (c === '[') { const f = sql.indexOf(']', i + 1); i = f < 0 ? sql.length - 1 : f; tipo = T.OTHER; }
    else if (c === "'" || c === '"' || c === '`') { const f = sql.indexOf(c, i + 1); i = f < 0 ? sql.length - 1 : f; tipo = T.OTHER; }
    else if (ehIdent(c)) { let j = i; while (j + 1 < sql.length && ehIdent(sql[j + 1])) j++; tipo = PALAVRAS[sql.slice(i, j + 1).toUpperCase()] ?? T.OTHER; i = j; }
    else tipo = T.OTHER;
    saida.push({ tipo, ini, fim: i + 1, comentario });
  }
  return saida;
}

// Instruções com a posição no texto: { texto, ini (primeiro token útil), pontoEVirgula (índice do ";" ou -1) }.
export function instrucoes(sql) {
  const saida = []; let estado = 0; let inicio = 0; let util = -1;
  for (const t of tokens(sql)) {
    if (t.tipo !== T.WS && t.tipo !== T.SEMI && util < 0) util = t.ini;
    estado = TRANS[estado][t.tipo];
    if (t.tipo === T.SEMI && estado === 1) {
      if (util >= 0) saida.push({ texto: sql.slice(inicio, t.ini).trim(), ini: util, pontoEVirgula: t.ini });
      inicio = t.fim; util = -1;
    }
  }
  if (util >= 0) saida.push({ texto: sql.slice(inicio).trim(), ini: util, pontoEVirgula: -1 });
  return saida;
}
export const dividirSql = (sql) => instrucoes(sql).map((x) => x.texto);

// SQL executável: sem comentários e com os espaços fora de textos reduzidos a um.
export function semComentarios(sql) {
  let s = '';
  for (const t of tokens(sql)) s += t.tipo === T.WS ? ' ' : sql.slice(t.ini, t.fim);
  return s.replace(/ +/g, ' ').trim();
}

// Variante reposicionada (CL-2): o comentário que fecha a linha depois do ";"
// de uma instrução passa para uma linha própria antes do começo dela. O resto
// do texto não muda.
export function reposicionar(sql) {
  const mover = [];
  for (const x of instrucoes(sql)) {
    if (x.pontoEVirgula < 0) continue;
    const fimLinha = sql.indexOf('\n', x.pontoEVirgula); const f = fimLinha < 0 ? sql.length : fimLinha;
    const resto = sql.slice(x.pontoEVirgula + 1, f);
    const m = resto.match(/^[ \t]*(--.*)$/);
    if (m) mover.push({ inicioLinha: sql.lastIndexOf('\n', x.ini) + 1, comentario: m[1], de: x.pontoEVirgula + 1, ate: f });
  }
  // Uma passada em ordem: começo da linha da instrução ≤ ";" < fim da linha ≤ começo da próxima.
  let s = ''; let pos = 0;
  for (const m of mover) {
    if (m.inicioLinha < pos) throw new Error(`reposicionar: instrução começa na linha do comentário anterior (posição ${m.inicioLinha})`);
    s += sql.slice(pos, m.inicioLinha) + m.comentario + '\n' + sql.slice(m.inicioLinha, m.de);
    pos = m.ate;
  }
  return { sql: s + sql.slice(pos), movidos: mover.length };
}

// Marca que separa o corpo de uma migration de ensaio do registro em
// sis_migracoes_registro (gerar.mjs); o checksum é o sha256 do texto antes
// dela (retrato.mjs confere).
export const MARCA_REGISTRO = '-- ==== registro do ensaio P1 local (gerar.mjs): o sha256 abaixo é o do texto acima desta linha ====';
