#!/usr/bin/env bash
# Validação local do pacote P3 (docs/banco/ensaios/P3.md, mandato 09). Num
# checkout limpo, sem conta da Cloudflare, sem conta Google, sem token e sem
# banco remoto: o Wrangler só roda com --local e --persist-to numa pasta
# temporária, com dados fictícios. O "Google" dos testes é um par de chaves
# RSA gerado na hora, e o Drive, o Gmail e a planilha do adaptador são
# fictícios, em memória.
#
# Uso: bash docs/banco/ensaios/p3-local/reproduzir.sh <pasta de trabalho vazia> <pasta das saídas>
#   WRANGLER_FERRAMENTAS=<pasta>  usa uma instalação já feita do wrangler@4.162.0
#   (com node_modules), em vez de instalar na pasta de trabalho.
# Requisitos: git, Node.js 22.13 ou mais novo (node:sqlite), npm.
set -euo pipefail

WRANGLER_VERSAO=4.162.0
[ $# -eq 2 ] || { echo "uso: bash reproduzir.sh <pasta de trabalho vazia> <pasta das saídas>" >&2; exit 2; }
T=$(mkdir -p "$1" && cd "$1" && pwd); O=$(mkdir -p "$2" && cd "$2" && pwd)
[ -z "$(ls -A "$T")" ] || { echo "pasta de trabalho não vazia: $T" >&2; exit 2; }
AQUI=$(cd "$(dirname "$0")" && pwd)
REPO=$(git -C "$AQUI" rev-parse --show-toplevel)
cd "$REPO"

for v in $(env | sed -n 's/^\(CLOUDFLARE_[A-Z_]*\)=.*/\1/p'); do unset "$v"; done
export WRANGLER_SEND_METRICS=false WRANGLER_SEND_ERROR_REPORTS=false DO_NOT_TRACK=1 CI=1 WRANGLER_LOG_PATH="$T/logs-wrangler"
node -e 'const [a,b]=process.versions.node.split(".").map(Number); if (a<22||(a===22&&b<13)) { console.error("Node.js 22.13 ou mais novo"); process.exit(1); }'

# 1. Wrangler na versão de referência, fora do repositório.
if [ -n "${WRANGLER_FERRAMENTAS:-}" ]; then F=$(cd "$WRANGLER_FERRAMENTAS" && pwd)
else
  F="$T/ferramentas"; mkdir -p "$F"; printf '{"name":"p3-ferramentas","private":true}\n' > "$F/package.json"
  (cd "$F" && npm install --no-save --no-audit --no-fund --loglevel=error "wrangler@$WRANGLER_VERSAO" >/dev/null)
fi
export WRANGLER_FERRAMENTAS="$F" WRANGLER_BIN="$F/node_modules/wrangler/bin/wrangler.js"
node -e 'const r=require("module").createRequire(process.argv[1]+"/package.json"); const v=(p)=>{try{return require(r.resolve(p+"/package.json")).version}catch{return null}}; const x=(c)=>require("child_process").execSync(c).toString().trim(); console.log(JSON.stringify({node:process.version, npm:x("npm --version"), wrangler:v("wrangler"), miniflare:v("miniflare"), workerd:v("workerd"), commit:x("git rev-parse HEAD"), arvore_limpa:x("git status --porcelain -- worker tests migrations docs/banco/ferramentas adaptador wrangler.banco.jsonc")==="", plataforma:process.platform+"-"+process.arch}))' "$F" > "$O/versoes.json"
W() { node "$WRANGLER_BIN" "$@"; }

# 2. DDL anotado, dicionário, classes de cópia (DP-21) e migrations/ contra o DDL.
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir > "$O/ddl_conferir.txt"
node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir > "$O/dicionario_conferir.txt"
node --no-warnings docs/banco/ferramentas/ddl.mjs campos --conferir > "$O/campos_conferir.txt"
node --no-warnings docs/banco/ferramentas/migracoes.mjs conferir > "$O/migracoes_conferir.jsonl"

# 3. Aplicação limpa (0001 a 0008 e 0041 a 0044) e segunda aplicação, no D1 local vazio.
W d1 migrations apply BANCO --local --config wrangler.banco.jsonc --persist-to "$T/estado" > "$O/apply_1.txt" 2>&1
W d1 migrations apply BANCO --local --config wrangler.banco.jsonc --persist-to "$T/estado" > "$O/apply_2.txt" 2>&1
grep -q 'No migrations to apply' "$O/apply_2.txt"
W d1 execute BANCO --local --config wrangler.banco.jsonc --persist-to "$T/estado" --json --command "$(node --no-warnings docs/banco/ferramentas/migracoes.mjs consulta)" > "$O/retrato.json" 2>/dev/null
W d1 execute BANCO --local --config wrangler.banco.jsonc --persist-to "$T/estado" --json --command "PRAGMA foreign_key_check" > "$O/fk.json" 2>/dev/null
node --no-warnings docs/banco/ferramentas/migracoes.mjs catalogo "$O/retrato.json" "$O/fk.json" > "$O/catalogo_local.jsonl"

# 4. O ambiente de homologação da configuração, exercido no D1 local, com os
# dados fictícios da homologação (docs/banco/homologacao/dados_ficticios.sql).
W d1 migrations apply BANCO --env homologacao --local --config wrangler.banco.jsonc --persist-to "$T/homologacao" > "$O/homologacao_apply.txt" 2>&1
W d1 execute BANCO --env homologacao --local --config wrangler.banco.jsonc --persist-to "$T/homologacao" --file docs/banco/homologacao/dados_ficticios.sql > "$O/homologacao_dados_ficticios.txt" 2>&1

# 5. Suítes do P2 e do P3 sobre cópias do estado migrado. Os testes do P3
# acrescentam em casos.jsonl cada recusa e cada caso da matriz do mandato.
export GRADIP_MODELO="$T/estado" GRADIP_MATRIZ="$O/casos.jsonl"
: > "$GRADIP_MATRIZ"
FALHOU=0
for t in tests/banco/*.test.mjs; do
  node --no-warnings --test --test-reporter=tap "$t" > "$O/$(basename "$t" .test.mjs).tap" 2>/dev/null || FALHOU=1
done
node docs/banco/ensaios/p3-local/matriz.mjs "$O" > "$O/matriz.jsonl"

# 6. As saídas não guardam o caminho da pasta de trabalho desta máquina.
TT="${T#/}"
for f in "$O"/*; do sed -i "s#\(\.\./\)*/\{0,1\}$TT#<trabalho>#g" "$f"; done

tail -n 1 "$O/matriz.jsonl"
exit $FALHOU
