"""Depois do ensaio API local, reproduz o limite documentado D1 no SQLite."""
import json
import sqlite3
import sys
from pathlib import Path

raiz = Path(sys.argv[1] if len(sys.argv) > 1 else 'product')
queries = json.loads(Path('/tmp/gradip-formatos-sql-limite.json').read_text())
c = sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
for f in sorted((raiz / 'migrations').glob('*.sql')):
    c.executescript(f.read_text())
c.setlimit(sqlite3.SQLITE_LIMIT_COMPOUND_SELECT, 5)
anterior = '\nUNION ALL\n'.join(queries) + ' ORDER BY ordem'
try:
    c.execute(anterior).fetchall()
    raise AssertionError('Consulta anterior deveria exceder o limite')
except sqlite3.OperationalError as e:
    assert 'too many terms in compound SELECT' in str(e)
    motivo = str(e)
antes = c.total_changes
for q in queries:
    assert len(c.execute(q).fetchall()) == 1
assert c.total_changes == antes
resumo = {
    'fonte_limite': 'https://developers.cloudflare.com/d1/platform/limits/',
    'limite_compound_select': 5,
    'consulta_anterior_termos': 7,
    'consulta_anterior_recusada': motivo,
    'consultas_corrigidas_executadas': len(queries),
    'maior_consulta_bytes': max(len(q.encode()) for q in queries),
    'alteracoes_por_select': 0,
    'SQLite_limite_D1': 'REAL_CONFIGURADO_LOCALMENTE',
    'operacoes_remotas': 0,
}
destino = Path(__file__).with_name('REPRODUCAO_LIMITE_D1_FORMATOS.json')
destino.write_text(json.dumps(resumo, indent=2) + '\n')
print(json.dumps(resumo))
