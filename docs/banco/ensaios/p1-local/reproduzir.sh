#!/usr/bin/env bash
# Ensaio local do pacote P1 (docs/banco/ensaios/P1.md). Refaz, num checkout
# limpo, todas as provas locais dos mandatos 05 e 06, sem conta da Cloudflare, sem
# token e sem banco remoto: o Wrangler só roda com --local e --persist-to
# numa pasta de trabalho temporária. Dados fictícios.
#
# Uso: bash reproduzir.sh <pasta de trabalho vazia> <pasta das saídas>
#   WRANGLER_FERRAMENTAS=<pasta>  usa uma instalação já feita do
#   wrangler@4.162.0 (com node_modules), em vez de instalar na pasta de trabalho.
# Requisitos: git, Node.js 22.13 ou mais novo (node:sqlite), npm, tar, sha256sum.
set -euo pipefail

SHA_PARTIDA=743a406c311c65c085fc40d0fd51a9bc8f36ff15
DDL_SHA256=4c4585b1f38d5c9ee64d5f05592f883ad1477bb25fd313e90a9c85bb3137e22c
WRANGLER_VERSAO=4.162.0

[ $# -eq 2 ] || { echo "uso: bash reproduzir.sh <pasta de trabalho vazia> <pasta das saídas>" >&2; exit 2; }
T=$(mkdir -p "$1" && cd "$1" && pwd); O=$(mkdir -p "$2" && cd "$2" && pwd)
[ -z "$(ls -A "$T")" ] || { echo "pasta de trabalho não vazia: $T" >&2; exit 2; }
AQUI=$(cd "$(dirname "$0")" && pwd)
REPO=$(git -C "$AQUI" rev-parse --show-toplevel)

# Sem conta, sem token, sem telemetria; registros do Wrangler na pasta de trabalho.
for v in $(env | sed -n 's/^\(CLOUDFLARE_[A-Z_]*\)=.*/\1/p'); do unset "$v"; done
export WRANGLER_SEND_METRICS=false WRANGLER_SEND_ERROR_REPORTS=false DO_NOT_TRACK=1 WRANGLER_LOG_PATH="$T/logs-wrangler"

node -e 'const [a,b]=process.versions.node.split(".").map(Number); if (a<22||(a===22&&b<13)) { console.error("Node.js 22.13 ou mais novo"); process.exit(1); }'

# 1. Ferramentas: o Wrangler na versão do ensaio, fora do repositório.
if [ -n "${WRANGLER_FERRAMENTAS:-}" ]; then F=$(cd "$WRANGLER_FERRAMENTAS" && pwd)
else
  F="$T/ferramentas"; mkdir -p "$F"
  printf '{"name":"ensaio-p1-ferramentas","private":true}\n' > "$F/package.json"
  (cd "$F" && npm install --no-save --no-audit --no-fund --loglevel=error "wrangler@$WRANGLER_VERSAO" >/dev/null)
fi
node -e 'const r=require("module").createRequire(process.argv[1]+"/package.json"); const v=(p)=>{try{return require(r.resolve(p+"/package.json")).version}catch{return null}}; if (v("wrangler")!==process.argv[2]) { console.error("wrangler "+v("wrangler")+", esperado "+process.argv[2]); process.exit(1); } console.log(JSON.stringify({node:process.version, npm:null, wrangler:v("wrangler"), miniflare:v("miniflare"), workerd:v("workerd")}))' "$F" "$WRANGLER_VERSAO" \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const o=JSON.parse(s);o.npm=require("child_process").execSync("npm --version").toString().trim();o.sha_partida=process.argv[1];o.plataforma=process.platform+"-"+process.arch;console.log(JSON.stringify(o))})' "$SHA_PARTIDA" > "$O/versoes.json"

# 2. A árvore de docs/banco no SHA de partida e a ferramenta como biblioteca.
mkdir -p "$T/arvore"; git -C "$REPO" archive "$SHA_PARTIDA" docs/banco | tar -x -C "$T/arvore"
LIB="$T/arvore/docs/banco/ferramentas/ddl_lib_d1.mjs"
node "$AQUI/montar_lib.mjs" "$T/arvore/docs/banco/ferramentas/ddl.mjs" "$DDL_SHA256" "$LIB" > "$O/montar_lib.json"

# 3. Migrations de ensaio e dados fictícios, numa pasta temporária.
node "$AQUI/gerar.mjs" "$LIB" "$T/gerados" > "$O/gerar.json"
cp "$T/gerados/manifesto.json" "$T/gerados/equivalencia.json" "$O/"

# 4. A rota real das migrations: CL-2, G-D1-02, G-D1-03, H-P1-03, H-P1-05 e H-P1-06.
node --no-warnings "$AQUI/migracoes_cli.mjs" "$LIB" "$T/gerados" "$T/cli" "$F" > "$O/migracoes_cli.jsonl"

# 5. C1 a C13 e H-P1-04 contra os bancos das duas rotas.
for V in A B; do
  node --no-warnings "$AQUI/cenarios_d1.mjs" "$LIB" "$T/cli/rota-$V/estado" "$T/cenarios-$V" "$F" "$T/cli/rota-$V/wrangler.jsonc" > "$O/cenarios_rota_$V.jsonl"
done

# 6. DN-2 e DN-3: recusa e conflito registrados no próprio batch.
node --no-warnings "$AQUI/recusa_no_lote.mjs" "$LIB" "$T/cli/rota-B/estado" "$T/recusa" "$F" "$T/cli/rota-B/wrangler.jsonc" > "$O/recusa_no_lote.jsonl"

# 7. G-D1-01: o relógio do banco medido de dentro de um Worker local.
node --no-warnings "$AQUI/relogio.mjs" "$LIB" "$T/cli/rota-B/estado" "$T/gerados/dados_ensaio.sql" "$T/relogio" "$F" > "$O/relogio.jsonl"

# 8. Log bruto do Wrangler (stdout e stderr de cada chamada da rota das migrations), saídas sem
#    caminhos locais, matriz por portão e somas. A matriz termina com código 1 se algum item
#    falhar; as somas são gravadas mesmo assim, e o roteiro devolve o código da matriz.
rm -rf "$O/brutos"; mkdir -p "$O/brutos"; cp "$T/cli/brutos/"* "$O/brutos/"
for f in "$O"/*.json "$O"/*.jsonl "$O"/brutos/*; do
  sed -i -e "s#$T#<trabalho>#g" -e "s#$F#<ferramentas>#g" -e "s#$HOME#<home>#g" "$f"
done
MATRIZ=0; node "$AQUI/matriz.mjs" "$O" > "$O/matriz.jsonl" || MATRIZ=$?

# 9. Controle de falha da matriz: 0 nas saídas intactas e 1 em cada cópia estragada.
CONTROLE=0; node "$AQUI/controle_matriz.mjs" "$O" "$T/controle-matriz" > "$O/controle_matriz.jsonl" || CONTROLE=$?
(cd "$O" && sha256sum $(ls *.json *.jsonl brutos/* | grep -v '^SHA256SUMS$') > SHA256SUMS)
tail -1 "$O/matriz.jsonl"; tail -1 "$O/controle_matriz.jsonl"
[ "$MATRIZ" -eq 0 ] && [ "$CONTROLE" -eq 0 ]
