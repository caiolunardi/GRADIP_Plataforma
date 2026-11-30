#!/usr/bin/env bash
# Validação local do pacote P2 (docs/banco/ensaios/P2.md, mandato 08). Num
# checkout limpo, sem conta da Cloudflare, sem token e sem banco remoto: o
# Wrangler só roda com --local e --persist-to numa pasta temporária, com
# dados fictícios.
#
# Uso: bash docs/banco/ensaios/p2-local/reproduzir.sh <pasta de trabalho vazia> <pasta das saídas>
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
  F="$T/ferramentas"; mkdir -p "$F"; printf '{"name":"p2-ferramentas","private":true}\n' > "$F/package.json"
  (cd "$F" && npm install --no-save --no-audit --no-fund --loglevel=error "wrangler@$WRANGLER_VERSAO" >/dev/null)
fi
export WRANGLER_FERRAMENTAS="$F" WRANGLER_BIN="$F/node_modules/wrangler/bin/wrangler.js"
node -e 'const r=require("module").createRequire(process.argv[1]+"/package.json"); const v=(p)=>{try{return require(r.resolve(p+"/package.json")).version}catch{return null}}; console.log(JSON.stringify({node:process.version, npm:require("child_process").execSync("npm --version").toString().trim(), wrangler:v("wrangler"), miniflare:v("miniflare"), workerd:v("workerd"), commit:require("child_process").execSync("git rev-parse HEAD").toString().trim(), plataforma:process.platform+"-"+process.arch}))' "$F" > "$O/versoes.json"
W() { node "$WRANGLER_BIN" "$@"; }

# 2. DDL anotado, dicionário e a pasta migrations/ contra o DDL.
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir > "$O/ddl_conferir.txt"
node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir > "$O/dicionario_conferir.txt"
node --no-warnings docs/banco/ferramentas/migracoes.mjs conferir > "$O/migracoes_conferir.jsonl"

# 3. Aplicação limpa e segunda aplicação, no D1 local vazio.
W d1 migrations apply BANCO --local --config wrangler.banco.jsonc --persist-to "$T/estado" > "$O/apply_1.txt" 2>&1
W d1 migrations apply BANCO --local --config wrangler.banco.jsonc --persist-to "$T/estado" > "$O/apply_2.txt" 2>&1
grep -q 'No migrations to apply' "$O/apply_2.txt"
W d1 execute BANCO --local --config wrangler.banco.jsonc --persist-to "$T/estado" --json --command "$(node --no-warnings docs/banco/ferramentas/migracoes.mjs consulta)" > "$O/retrato.json" 2>/dev/null
W d1 execute BANCO --local --config wrangler.banco.jsonc --persist-to "$T/estado" --json --command "PRAGMA foreign_key_check" > "$O/fk.json" 2>/dev/null
node --no-warnings docs/banco/ferramentas/migracoes.mjs catalogo "$O/retrato.json" "$O/fk.json" > "$O/catalogo_local.jsonl"

# 4. Modo de leitura do esquema de homologação, exercido no D1 local, e os dados fictícios.
W d1 migrations apply BANCO --env homologacao --local --config wrangler.banco.jsonc --persist-to "$T/homologacao" > "$O/homologacao_apply.txt" 2>&1
W d1 execute BANCO --env homologacao --local --config wrangler.banco.jsonc --persist-to "$T/homologacao" --file docs/banco/homologacao/dados_ficticios.sql > "$O/homologacao_dados_ficticios.txt" 2>&1
node --no-warnings docs/banco/homologacao/ler_esquema.mjs --local "$T/homologacao" "$T/homologacao-saidas" > "$O/homologacao_ler_esquema.jsonl"

# 5. Testes do pacote (regras, C1 a C13, controles negativos), sobre cópias do estado migrado.
export GRADIP_MODELO="$T/estado"
FALHOU=0
for t in tests/banco/*.test.mjs; do
  node --no-warnings --test --test-reporter=tap "$t" > "$O/$(basename "$t" .test.mjs).tap" 2>/dev/null || FALHOU=1
done
node docs/banco/ensaios/p2-local/matriz.mjs "$O"/*.tap > "$O/matriz.jsonl"

# 6. Linhas lidas e escritas por operação, medidas no D1 local.
node --no-warnings docs/banco/ensaios/p2-local/medicoes.mjs > "$O/medicoes.jsonl" 2>/dev/null

tail -n 1 "$O/matriz.jsonl"
exit $FALHOU
