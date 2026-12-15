"""Fase 8 (comparativo adversarial). Divide o DDL da proposta do Claude em instruções, para carga no D1 local.
NÃO copia o DDL do Claude para este repositório: lê de uma extração temporária feita com
  git archive origin/claude/arquitetura-banco-rodada-1 docs/banco | tar -x -C /tmp/claude
Uso: python3 comparativo_claude_exportar.py /tmp/claude/docs/banco/ddl/proposta /tmp/plano_claude.json"""
import json, re, sqlite3, sys
from pathlib import Path

def instrucoes(sql):
    out, buf = [], ""
    for linha in sql.splitlines(keepends=True):
        buf += linha
        if sqlite3.complete_statement(buf):
            s = re.sub(r';[ \t]*--[^\n]*$', ';', buf.strip())  # comentário após o ';' vira 2ª instrução vazia em prepare() do D1
            if s and not all(l.strip().startswith("--") or not l.strip() for l in s.splitlines()):
                out.append(s)
            buf = ""
    return out

pasta, destino = Path(sys.argv[1]), sys.argv[2]
ddl = []
for f in sorted(pasta.glob("*.sql")):
    ddl += instrucoes(f.read_text(encoding="utf-8"))
# conferência no SQLite do Python, com o mesmo limite de LIKE/GLOB do D1
c = sqlite3.connect(":memory:"); c.execute("PRAGMA foreign_keys=ON")
if hasattr(c, "setlimit"): c.setlimit(sqlite3.SQLITE_LIMIT_LIKE_PATTERN_LENGTH, 50)
for s in ddl: c.execute(s)
json.dump({"arquivos": len(list(pasta.glob('*.sql'))), "ddl": ddl}, open(destino, "w"))
print(f"{len(ddl)} instruções; SQLite {sqlite3.sqlite_version} carregou sem erro")
