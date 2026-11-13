"""Infraestrutura local de verificação (SQLite 3.46 ≈ dialeto D1). Apenas dados sintéticos."""
import sqlite3, glob, os, uuid, hashlib, json, datetime

AQUI = os.path.dirname(os.path.abspath(__file__))
DDL = os.path.join(AQUI, "..", "F_DDL")
ZERO = "0" * 64

def agora(delta_s=0):
    t = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(seconds=delta_s)
    return t.strftime("%Y-%m-%dT%H:%M:%S.") + f"{t.microsecond // 1000:03d}Z"

def novo_id():
    return str(uuid.uuid4())

def sha256(texto):
    return hashlib.sha256(texto.encode("utf-8")).hexdigest()

def canon(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":"))

def arquivos_ddl(catalogo=True):
    fs = sorted(glob.glob(os.path.join(DDL, "[01][0-9]_*.sql"))) + [os.path.join(DDL, "20_protecoes.sql")]
    if catalogo:
        fs.append(os.path.join(DDL, "30_catalogo_base.sql"))
    return fs

def conectar(caminho=":memory:"):
    c = sqlite3.connect(caminho, isolation_level=None, timeout=30, check_same_thread=False)
    c.execute("PRAGMA foreign_keys=ON")
    c.execute("PRAGMA busy_timeout=30000")
    # Emula o limite do D1 para padrões LIKE/GLOB (50 bytes; achado em D1-04 no Miniflare — ver G §3).
    c.setlimit(sqlite3.SQLITE_LIMIT_LIKE_PATTERN_LENGTH, 50)
    return c

def criar_banco(caminho=":memory:", catalogo=True):
    if caminho != ":memory:" and os.path.exists(caminho):
        os.remove(caminho)
    c = conectar(caminho)
    if caminho != ":memory:":
        c.execute("PRAGMA journal_mode=WAL")
    for f in arquivos_ddl(catalogo):
        c.executescript(open(f, encoding="utf-8").read())
    return c

class ErroBanco(Exception):
    def __init__(self, codigo, original=None):
        super().__init__(codigo); self.codigo = codigo; self.original = original

def _codigo(e):
    m = str(e)
    for prefixo in ("UNIQUE constraint failed", "CHECK constraint failed", "FOREIGN KEY constraint failed", "NOT NULL constraint failed"):
        if m.startswith(prefixo):
            return prefixo.split()[0]  # UNIQUE / CHECK / FOREIGN / NOT
    return m

def batch(c, comandos):
    """Emula D1 `batch()`: sequência de instruções numa transação implícita; falha em qualquer uma desfaz todas.
    Como no D1, parâmetros são fixados ANTES da execução: nenhuma instrução usa resultado Python de outra."""
    try:
        c.execute("BEGIN IMMEDIATE")
        res = []
        for sql, params in comandos:
            cur = c.execute(sql, params)
            res.append(cur.fetchall() if cur.description else cur.rowcount)
        c.execute("COMMIT")
        return res
    except sqlite3.Error as e:
        if c.in_transaction:
            c.execute("ROLLBACK")
        raise ErroBanco(_codigo(e), e) from None

def contagem_linhas(c):
    tabs = [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")]
    return {t: c.execute(f"SELECT count(*) FROM {t}").fetchone()[0] for t in tabs}

def hash_esquema(c, nomes=None):
    linhas = c.execute("SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY type, name").fetchall()
    if nomes is not None:
        linhas = [l for l in linhas if l[1] in nomes]
    return sha256("\n".join(f"{t}|{n}|{s}" for t, n, s in linhas)), {l[1] for l in linhas}
