#!/usr/bin/env bash
# Validação local do pacote P3 (docs/banco/ensaios/P3.md, mandatos 09 a 13). Num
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
node -e 'const r=require("module").createRequire(process.argv[1]+"/package.json"); const v=(p)=>{try{return require(r.resolve(p+"/package.json")).version}catch{return null}}; const x=(c)=>require("child_process").execSync(c).toString().trim(); console.log(JSON.stringify({node:process.version, npm:x("npm --version"), wrangler:v("wrangler"), miniflare:v("miniflare"), workerd:v("workerd"), commit:x("git rev-parse HEAD"), arvore_limpa:x("git status --porcelain -- worker tests migrations docs/banco/ferramentas docs/banco/homologacao docs/banco/ensaios/p3-local/reproduzir.sh docs/banco/ensaios/p3-local/matriz.mjs docs/banco/ensaios/p3-local/relogio_adiantado.mjs adaptador wrangler.banco.jsonc")==="", plataforma:process.platform+"-"+process.arch}))' "$F" > "$O/versoes.json"
W() { node "$WRANGLER_BIN" "$@"; }

# 2. DDL anotado, dicionário, classes de cópia (DP-21) e migrations/ contra o DDL.
# Cada conferência é obrigatória (set -e): a primeira que sair com código
# diferente de 0 encerra o roteiro, antes das suítes. O verificador geral
# (ddl.mjs conferir, com os cenários C1 a C13g) fica em ddl_conferir.txt,
# separado das suítes de teste, e a saída de cada etapa em etapas.jsonl.
etapa() { printf '{"etapa":"%s","saida":0}\n' "$1" >> "$O/etapas.jsonl"; }
: > "$O/etapas.jsonl"
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir > "$O/ddl_conferir.txt"; etapa ddl_conferir
# Controle do C13g (mandato 13): o mesmo verificador com o relógio do
# JavaScript 5 s à frente e 5 s atrás do SQLite; o instante da decisão é
# conferido entre leituras do próprio banco, então os dois passam (o código
# de 5a21edc falha nos dois, como no Windows do auditor com 1 a 2 ms).
for ms in 5000 -5000; do
  GRADIP_ADIANTAR_MS=$ms node --no-warnings --import ./docs/banco/ensaios/p3-local/relogio_adiantado.mjs docs/banco/ferramentas/ddl.mjs conferir > "$O/ddl_conferir_relogio_${ms}ms.txt"; etapa "ddl_conferir_relogio_${ms}ms"
done
node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir > "$O/dicionario_conferir.txt"; etapa dicionario_conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs campos --conferir > "$O/campos_conferir.txt"; etapa campos_conferir
node --no-warnings docs/banco/ferramentas/migracoes.mjs conferir > "$O/migracoes_conferir.jsonl"; etapa migracoes_conferir

# 3. Aplicação limpa (0001 a 0008 e 0041 em diante) e segunda aplicação, no D1 local vazio.
W d1 migrations apply BANCO --local --config wrangler.banco.jsonc --persist-to "$T/estado" > "$O/apply_1.txt" 2>&1
W d1 migrations apply BANCO --local --config wrangler.banco.jsonc --persist-to "$T/estado" > "$O/apply_2.txt" 2>&1
grep -q 'No migrations to apply' "$O/apply_2.txt"
W d1 execute BANCO --local --config wrangler.banco.jsonc --persist-to "$T/estado" --json --command "$(node --no-warnings docs/banco/ferramentas/migracoes.mjs consulta)" > "$O/retrato.json" 2>/dev/null
W d1 execute BANCO --local --config wrangler.banco.jsonc --persist-to "$T/estado" --json --command "PRAGMA foreign_key_check" > "$O/fk.json" 2>/dev/null
node --no-warnings docs/banco/ferramentas/migracoes.mjs catalogo "$O/retrato.json" "$O/fk.json" > "$O/catalogo_local.jsonl"
etapa aplicacao_limpa

# 4. Expansão de um banco do P2 povoado no ambiente de homologação da
# configuração (D1 local): 0001 a 0008 por uma configuração temporária que só
# vê as migrations do P2, os dados fictícios da homologação
# (docs/banco/homologacao/dados_ficticios.sql), o preflight da 0042
# (P3-NB-02; sem tarefa EM_EXECUCAO, OK) e então 0041 a 0045 por outra
# configuração temporária, que vê só as 13 migrations aplicadas na
# homologação (rodada 068). Daí, como no remoto depois da reauditoria do
# mandato 12: o preflight responde JA_APLICADA, só a 0046 está pendente e é
# aplicada, e o catálogo confere. O caminho com reservas antigas (PARADA e
# TRATAR) está na suíte p3_transicao_0042; a expansão de um P3 povoado, com
# os dados comparados linha a linha, na p3_gmail_0046.
mkdir -p "$T/migrations-p2"; cp migrations/000[1-8]_*.sql "$T/migrations-p2/"
sed -e "s#\"main\": \"worker/banco/index.mjs\"#\"main\": \"$REPO/worker/banco/index.mjs\"#" -e "s#\"migrations_dir\": \"migrations\"#\"migrations_dir\": \"$T/migrations-p2\"#g" wrangler.banco.jsonc > "$T/wrangler.p2.jsonc"
W d1 migrations apply BANCO --env homologacao --local --config "$T/wrangler.p2.jsonc" --persist-to "$T/homologacao" > "$O/homologacao_apply_p2.txt" 2>&1
W d1 execute BANCO --env homologacao --local --config wrangler.banco.jsonc --persist-to "$T/homologacao" --file docs/banco/homologacao/dados_ficticios.sql > "$O/homologacao_dados_ficticios.txt" 2>&1
node --no-warnings docs/banco/homologacao/p3_preflight.mjs --local "$T/homologacao" --env homologacao > "$O/homologacao_preflight.json"
mkdir -p "$T/migrations-p3"; cp migrations/000[1-8]_*.sql migrations/004[1-5]_*.sql "$T/migrations-p3/"
sed -e "s#\"main\": \"worker/banco/index.mjs\"#\"main\": \"$REPO/worker/banco/index.mjs\"#" -e "s#\"migrations_dir\": \"migrations\"#\"migrations_dir\": \"$T/migrations-p3\"#g" wrangler.banco.jsonc > "$T/wrangler.p3.jsonc"
W d1 migrations apply BANCO --env homologacao --local --config "$T/wrangler.p3.jsonc" --persist-to "$T/homologacao" > "$O/homologacao_apply.txt" 2>&1
node --no-warnings docs/banco/homologacao/p3_preflight.mjs --local "$T/homologacao" --env homologacao > "$O/homologacao_preflight_p3.json"
grep -q '"JA_APLICADA"' "$O/homologacao_preflight_p3.json"
W d1 migrations list BANCO --env homologacao --local --config wrangler.banco.jsonc --persist-to "$T/homologacao" > "$O/homologacao_pendentes_0046.txt" 2>&1
grep -q '0046_ace_admissoes_gmail.sql' "$O/homologacao_pendentes_0046.txt"
if grep -q '000[1-8]_\|004[1-5]_' "$O/homologacao_pendentes_0046.txt"; then echo "só a 0046 pode estar pendente" >&2; exit 1; fi
W d1 migrations apply BANCO --env homologacao --local --config wrangler.banco.jsonc --persist-to "$T/homologacao" > "$O/homologacao_apply_0046.txt" 2>&1
W d1 migrations apply BANCO --env homologacao --local --config wrangler.banco.jsonc --persist-to "$T/homologacao" > "$O/homologacao_apply_2.txt" 2>&1
grep -q 'No migrations to apply' "$O/homologacao_apply_2.txt"
W d1 execute BANCO --env homologacao --local --config wrangler.banco.jsonc --persist-to "$T/homologacao" --json --command "$(node --no-warnings docs/banco/ferramentas/migracoes.mjs consulta)" > "$O/homologacao_retrato.json" 2>/dev/null
W d1 execute BANCO --env homologacao --local --config wrangler.banco.jsonc --persist-to "$T/homologacao" --json --command "PRAGMA foreign_key_check" > "$O/homologacao_fk.json" 2>/dev/null
node --no-warnings docs/banco/ferramentas/migracoes.mjs catalogo "$O/homologacao_retrato.json" "$O/homologacao_fk.json" > "$O/catalogo_homologacao.jsonl"
W d1 execute BANCO --env homologacao --local --config wrangler.banco.jsonc --persist-to "$T/homologacao" --json --command "SELECT (SELECT count(*) FROM pes_pessoas WHERE numero_usp IN ('990000001', '990000002')) AS pessoas_ficticias, (SELECT count(*) FROM aud_eventos WHERE operacao_codigo = 'AUD.MANUTENCAO.REGISTRAR') AS manutencoes, (SELECT count(*) FROM int_clientes WHERE codigo = 'ADAPTADOR_WORKSPACE') AS cliente_adaptador" > "$O/homologacao_dados_depois.json" 2>/dev/null
etapa expansao_homologacao

# 5. Suítes do P2 e do P3 sobre cópias do estado migrado. Os testes do P3
# acrescentam em casos.jsonl cada recusa e cada caso da matriz do mandato.
export GRADIP_MODELO="$T/estado" GRADIP_MATRIZ="$O/casos.jsonl"
: > "$GRADIP_MATRIZ"
FALHOU=0
for t in tests/banco/*.test.mjs; do
  node --no-warnings --test --test-reporter=tap "$t" > "$O/$(basename "$t" .test.mjs).tap" 2>/dev/null || FALHOU=1
done
node docs/banco/ensaios/p3-local/matriz.mjs "$O" > "$O/matriz.jsonl"
printf '{"etapa":"suites","saida":%s}\n' "$FALHOU" >> "$O/etapas.jsonl"
# O mesmo controle no teste C13g do D1 local (unidade.test.mjs).
for ms in 5000 -5000; do
  GRADIP_ADIANTAR_MS=$ms node --no-warnings --import ./docs/banco/ensaios/p3-local/relogio_adiantado.mjs --test --test-reporter=tap --test-name-pattern='^C13g' tests/banco/unidade.test.mjs > "$O/controle_c13g_relogio_${ms}ms.tap.txt" 2>/dev/null
  grep -q '^# pass 1$' "$O/controle_c13g_relogio_${ms}ms.tap.txt"; etapa "controle_c13g_relogio_${ms}ms"
done

# 6. As saídas não guardam o caminho da pasta de trabalho desta máquina.
TT="${T#/}"
for f in "$O"/*; do sed -i "s#\(\.\./\)*/\{0,1\}$TT#<trabalho>#g" "$f"; done

tail -n 1 "$O/matriz.jsonl"
exit $FALHOU
