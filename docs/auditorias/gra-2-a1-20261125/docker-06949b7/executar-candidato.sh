#!/usr/bin/env bash
# Executor do candidato GRA-2-A1 no Docker sem rede. Entradas: $1 = SHA esperado
# do candidato; /input/product (somente leitura) = clone git; /reports = saídas.
# Não usa credenciais, não escreve em D1 remoto, não faz deploy.
set -uo pipefail
ESPERADO="${1:?informe o SHA esperado}"
SAIDAS=/reports; PROD=/work/produto
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0='*'
mkdir -p "$SAIDAS" "$HOME" "$PROD"
fim() { echo "{\"executor\":\"$1\",\"exit\":$2}"; }

HEAD_ATUAL=$(git -C /input/product rev-parse HEAD) || exit 90
[ "$HEAD_ATUAL" = "$ESPERADO" ] || { echo "HEAD $HEAD_ATUAL difere do esperado"; exit 91; }
[ -z "$(git -C /input/product status --porcelain)" ] || { echo "árvore suja"; exit 92; }
# Rede: só interfaces internas.
node -e 'const i=Object.values(require("os").networkInterfaces()).flat().filter(Boolean); if(!i.every(x=>x.internal)){console.error("rede externa presente");process.exit(1)}' || exit 93
cp -a /input/product/. "$PROD"/
cd "$PROD"
INT_CAND=$(sha256sum worker/banco/modulos/int.mjs | cut -d' ' -f1)
INT_ORIG=$(git show 5c8376cb7e91fdb9c7008b9771c09eafba9c30a4:worker/banco/modulos/int.mjs | sha256sum | cut -d' ' -f1)
git diff --stat 5c8376cb7e91fdb9c7008b9771c09eafba9c30a4 "$ESPERADO" > "$SAIDAS/diff-stat.txt"
export CI=1 DO_NOT_TRACK=1 WRANGLER_SEND_METRICS=false WRANGLER_SEND_ERROR_REPORTS=false WRANGLER_FERRAMENTAS=/opt/gradip-lab
for v in $(env | sed -n 's/^\(\(CLOUDFLARE\|CF\|GOOGLE\|GITHUB\|GH\|AWS\|AZURE\|OPENAI\|ANTHROPIC\)_[A-Z_]*\)=.*/\1/p'); do unset "$v"; done
node -e 'const r=require("module").createRequire("/opt/gradip-lab/package.json"); console.log(JSON.stringify({node:process.version, wrangler:r("wrangler/package.json").version, miniflare:r("miniflare/package.json").version}))' > "$SAIDAS/versoes.json"

rodar() { # nome, glob
  local nome="$1"; shift
  node --test --test-reporter=spec --test-reporter-destination="$SAIDAS/$nome.spec.txt" --test-reporter=junit --test-reporter-destination="$SAIDAS/$nome.junit.xml" "$@"
  echo $? > "$SAIDAS/$nome.exit"
}
rodar banco tests/banco/*.test.mjs
rodar frontend tests/frontend/*.test.mjs
node - "$ESPERADO" "$INT_CAND" "$INT_ORIG" <<'JS'
const fs = require('fs');
const [sha, cand, orig] = process.argv.slice(2);
const cont = (n) => { const t = fs.readFileSync(`/reports/${n}.spec.txt`, 'utf8'); const g = (k) => Number((t.match(new RegExp(`^ℹ ${k} (\\d+)`, 'm')) || [])[1]); return { testes: g('tests'), passam: g('pass'), falham: g('fail'), cancelados: g('cancelled'), pulados: g('skipped'), todo: g('todo'), exit: Number(fs.readFileSync(`/reports/${n}.exit`, 'utf8')) }; };
const banco = cont('banco'), frontend = cont('frontend');
const novo = fs.readFileSync('/reports/banco.spec.txt', 'utf8').split('\n').filter((l) => /^✔ GRA-2-A1/.test(l)).length;
const ok = banco.exit === 0 && frontend.exit === 0 && banco.falham === 0 && frontend.falham === 0 && banco.pulados === 0 && banco.cancelados === 0;
const s = { schema: 1, candidato: sha, int_mjs_sha256: { candidato: cand, original_5c8376c: orig }, test_banco: banco, test_frontend: frontend, testes_gra2a1_passando: novo,
  docker: { rede: 'none', credenciais: 'NAO_CARREGADAS', d1: 'LOCAL', google: 'SIMULADO', deploy: false }, resultado: ok ? 'PASS' : 'FAIL' };
fs.writeFileSync('/reports/summary.json', JSON.stringify(s, null, 2) + '\n'); console.log(JSON.stringify(s));
process.exitCode = ok ? 0 : 1;
JS
RC=$?
cd /reports && sha256sum $(ls -1 | grep -v '^SHA256SUMS$') > SHA256SUMS
fim candidato $RC
exit $RC
