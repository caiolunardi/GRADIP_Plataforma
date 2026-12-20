#!/usr/bin/env bash
# Reprodução das evidências do confronto do mandato 03 (P0 do banco da GRADIP).
#
# Roda, do zero e na mesma ordem, tudo o que sustenta a matriz: as suítes dos
# autores nas três versões congeladas, os casos comuns (CC-A a CC-D), a
# fidelidade ao legado (CC-F1), o módulo sintético de Ofícios (CC-E1) e as
# provas em D1 local. Dados fictícios; SQLite em memória e o D1 local do
# Miniflare; nenhum recurso remoto, nenhuma conta, nenhuma credencial.
#
# Pré-requisitos: git, tar, jq, Node 22 ou mais novo (node:sqlite), Python 3
# e npm. As três versões congeladas precisam estar no clone, por exemplo:
#   git fetch origin pull/13/head pull/1/head pull/11/head
#
# Uso:
#   LEGADO=<clone de caiolunardi/Sistemas_IPUSP_GoogleScript em a08959c> \
#   MINIFLARE4=<node_modules/miniflare/dist/src/index.js do miniflare@4.20260730.0> \
#   [GPT_NODE_MODULES=<node_modules de um npm ci no laboratório do GPT>] \
#   bash reproduzir.sh <diretório de trabalho vazio> <diretório dos logs>
#
# Sem GPT_NODE_MODULES, o roteiro roda npm ci no laboratório do GPT (precisa
# de rede para o registro do npm). Os caminhos locais saem dos logs no fim.
set -euo pipefail

AQUI=$(cd "$(dirname "$0")" && pwd)
REPO=$(git -C "$AQUI" rev-parse --show-toplevel)
W=${1:?informe o diretório de trabalho (vazio)}
OUT=${2:?informe o diretório dos logs}
: "${LEGADO:?informe LEGADO}"
: "${MINIFLARE4:?informe MINIFLARE4}"
CLAUDE_SHA=fb9d6077b6e125e7a6c6544e8e51586762b07a1e
GROK_SHA=1e6297bf4290071979ab0407c38d3e238af6b0c3
GPT_SHA=c0b6e15a73be93c2c6cd3917c0bea8ad70a1f374
LEGADO_SHA=a08959c557bce551907e75f1db3e1183c5647064
DDL_MJS_SHA256=4c4585b1f38d5c9ee64d5f05592f883ad1477bb25fd313e90a9c85bb3137e22c
DDL_LIB_SHA256=c21b72ffda97a70c61afadc839671cbd0fe1e773352f33cb62f8053108ce4586
R=$AQUI/roteiros
ENS=$AQUI/ensaio
export PYTHONDONTWRITEBYTECODE=1

mkdir -p "$W" "$OUT"
W=$(cd "$W" && pwd); OUT=$(cd "$OUT" && pwd)
[ -z "$(ls -A "$W")" ] || { echo "o diretório de trabalho não está vazio: $W" >&2; exit 2; }
for s in "$CLAUDE_SHA" "$GROK_SHA" "$GPT_SHA"; do
  git -C "$REPO" cat-file -e "$s^{commit}" 2>/dev/null || { echo "falta o commit $s no clone (git fetch origin pull/13/head pull/1/head pull/11/head)" >&2; exit 2; }
done
[ "$(git -C "$LEGADO" rev-parse HEAD)" = "$LEGADO_SHA" ] || { echo "o legado não está em $LEGADO_SHA" >&2; exit 2; }
: > "$OUT/saidas.txt"

# run <arquivo de saída> <comando...>: stdout no arquivo, stderr em .err, código anotado.
run() {
  local nome=$1; shift; local rc=0
  "$@" > "$OUT/$nome" 2> "$OUT/${nome%.*}.err" || rc=$?
  echo "$nome exit=$rc" >> "$OUT/saidas.txt"; echo "$nome exit=$rc"
}
em() { local d=$1; shift; (cd "$d" && "$@"); }

# 0. Ambiente
{
  echo "data_utc $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "node $(node --version)"
  node -e "const {DatabaseSync}=require('node:sqlite');console.log('node:sqlite', new DatabaseSync(':memory:').prepare('select sqlite_version() v').get().v)" 2>/dev/null
  python3 -c "import sys, sqlite3; print('python', sys.version.split()[0], 'sqlite3', sqlite3.sqlite_version)"
  echo "npm $(npm --version)"
  echo "miniflare4 $(jq -r .version "$(dirname "$MINIFLARE4")/../../package.json")"
  echo "legado $(git -C "$LEGADO" rev-parse HEAD)"
  echo "claude $CLAUDE_SHA"; echo "grok $GROK_SHA"; echo "gpt $GPT_SHA"
} > "$OUT/ambiente.txt"
cat "$OUT/ambiente.txt"

# 1. Árvores congeladas, extraídas com git archive (nada é tocado no clone).
for p in "claude:$CLAUDE_SHA" "grok:$GROK_SHA" "gpt:$GPT_SHA"; do
  n=${p%%:*}; s=${p#*:}; mkdir -p "$W/$n"
  git -C "$REPO" archive "$s" | tar -x -C "$W/$n"
done

# 2. Claude: a ferramenta como biblioteca. ddl_lib.mjs = ddl.mjs até a linha 1276
#    (antes da "Linha de comando") mais um bloco só de exportações.
F=$W/claude/docs/banco/ferramentas
echo "$DDL_MJS_SHA256  $F/ddl.mjs" | sha256sum -c - > /dev/null
head -n 1276 "$F/ddl.mjs" > "$F/ddl_lib.mjs"
cat "$R/ddl_lib_exportacoes.txt" >> "$F/ddl_lib.mjs"
echo "$DDL_LIB_SHA256  $F/ddl_lib.mjs" | sha256sum -c - > /dev/null
LIB=$F/ddl_lib.mjs
G=$W/grok/docs/banco-grok/G_verificacao
GPTD=$W/gpt/docs/banco-chatgpt
LAB=$GPTD/revisao/lab

# 3. Suítes dos autores, como cada um as publica.
run claude-conferir.out em "$W/claude" node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
run claude-dicionario.out em "$W/claude" node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir
run grok-verificar.out em "$G" env GRADIP_LEGADO="$LEGADO" python3 verificar.py
run grok-exportar-plano.out em "$G" python3 exportar_plano_d1.py "$W/grok-plano-d1.json"
run grok-d1-miniflare.out em "$G" env MINIFLARE="$MINIFLARE4" node d1_miniflare.mjs "$W/grok-plano-d1.json"
run gpt-verify-original.out em "$GPTD" python3 -X utf8 ferramentas/verify_original.py --sqlite
run gpt-verify-revision.out em "$GPTD" python3 -X utf8 ferramentas/verify_revision.py
if [ -n "${GPT_NODE_MODULES:-}" ]; then ln -s "$GPT_NODE_MODULES" "$LAB/node_modules"
else run gpt-npm-ci.out em "$LAB" npm ci --no-audit --no-fund; fi
run gpt-prepare.out em "$LAB" python3 -X utf8 prepare.py plan.json
run gpt-run-unit.out em "$LAB" node run-unit.mjs
run gpt-run-migration.out em "$LAB" node run-migration.mjs
run gpt-run-sqlite.out em "$LAB" node run-sqlite.mjs plan.json
run gpt-run-d1-smoke.out em "$LAB" node run-d1.mjs --smoke
run gpt-run-d1.out em "$LAB" node run-d1.mjs plan.json

# 4. Casos comuns (autorização, atomicidade, idempotência, concorrência, migração).
run cc-claude.jsonl em "$R" node --no-warnings cc_claude.mjs "$LIB"
run cc-grok.jsonl em "$R" python3 cc_grok.py "$G"
run cc-gpt.jsonl em "$R" node --no-warnings cc_gpt.mjs "$LAB"

# 5. Fidelidade ao legado do Trancamento Total (as mesmas 12 regras nas três).
run f1-claude.jsonl em "$R" node --no-warnings f1_claude.mjs "$LIB"
run f1-grok.jsonl em "$R" python3 f1_grok.py "$G"
run f1-gpt.jsonl em "$R" node --no-warnings f1_gpt.mjs "$LAB"

# 6. Ofícios: o módulo nos casos, e depois na estrutura de cada autor com as suítes dele.
run ofi-claude.jsonl em "$R" node --no-warnings ofi_claude.mjs "$LIB" "$ENS/claude/50_ofi.sql"
run ofi-grok.jsonl em "$R" python3 ofi_grok.py "$G" "$ENS/grok/oficios_ensaio.sql"
run ofi-gpt.jsonl em "$R" node --no-warnings ofi_gpt.mjs "$LAB"
CO=$W/claude-ofi; cp -a "$W/claude" "$CO"
cp "$ENS/claude/50_ofi.sql" "$CO/docs/banco/ddl/proposta/50_ofi.sql"
mkdir -p "$CO/docs/banco/dominios/oficios"; cp "$ENS/claude/dominios-oficios-README.md" "$CO/docs/banco/dominios/oficios/README.md"
run ofi-claude-conferir-1.out em "$CO" node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
run ofi-claude-dic-antes.out em "$CO" node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir
run ofi-claude-dic.out em "$CO" node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario
run ofi-claude-dic-depois.out em "$CO" node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir
run ofi-claude-conferir-2.out em "$CO" node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
(cd "$W" && diff -r claude/docs claude-ofi/docs) > "$OUT/ofi-claude-diff.txt" || true
GO=$W/grok-ofi; cp -a "$W/grok/docs/banco-grok" "$GO"
cp "$ENS/grok/oficios_ensaio.sql" "$GO/J_modulo_ficticio/oficios_ensaio.sql"
sed -n '/^-- Proteções do módulo/q;p' "$GO/J_modulo_ficticio/oficios_ensaio.sql" > "$GO/F_DDL/13_ofi.sql"
cp "$GO/F_DDL/20_protecoes.sql" "$W/grok-20_protecoes.antes.sql"
run ofi-grok-gerar-protecoes.out em "$GO/F_DDL" python3 gerar_protecoes.py
diff "$W/grok-20_protecoes.antes.sql" "$GO/F_DDL/20_protecoes.sql" > "$OUT/ofi-grok-protecoes.diff" || true
run ofi-grok-verificar.out em "$GO/G_verificacao" env GRADIP_LEGADO="$LEGADO" python3 verificar.py
run ofi-gpt-preparar.out em "$R" node ofi_gpt_preparar.mjs "$LAB" "$W/gpt-ofi-lab"
run ofi-gpt-suite.out em "$W/gpt-ofi-lab" node --no-warnings run-sqlite.mjs plan.json

# 7. D1 local: a unidade de trabalho do Claude e a mesma conclusão de TT nas três.
run d1-claude.jsonl em "$R" node --no-warnings d1_claude.mjs "$LIB" "$MINIFLARE4"
run d1-grok-tt.out em "$R" python3 d1_grok_tt.py "$G" "$W/grok-plano-tt.json"
run d1-equivalente.jsonl em "$R" node --no-warnings d1_equivalente.mjs "$MINIFLARE4" "$LIB" "$W/grok-plano-tt.json" "$LAB"

# 8. Caminhos locais fora dos logs.
python3 - "$OUT" "$W" "$AQUI" "$LEGADO" "$(cd "$(dirname "$MINIFLARE4")/../../../.." && pwd)" "${GPT_NODE_MODULES:-<sem>}" <<'PY'
import os, sys
out, *pares = sys.argv[1:]
trocas = [(pares[0], '<trabalho>'), (pares[1], '<evidencias>'), (pares[2], '<legado>'), (pares[3], '<miniflare4>'), (pares[4], '<gpt_node_modules>')]
trocas = sorted([t for t in trocas if t[0] and t[0] != '<sem>'], key=lambda t: -len(t[0]))
for nome in sorted(os.listdir(out)):
    p = os.path.join(out, nome)
    with open(p, encoding='utf-8', errors='surrogateescape') as f: s = f.read()
    t = s
    for de, para in trocas: t = t.replace(de, para)
    if t != s:
        with open(p, 'w', encoding='utf-8', errors='surrogateescape') as f: f.write(t)
PY
echo "fim; códigos em $OUT/saidas.txt"
