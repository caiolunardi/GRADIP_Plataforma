# Comandos desta revisão

Trabalho só local. D1 do Wrangler em disco, Google simulado, e-mails no domínio reservado `.invalid` ou endereços já usados como fixture fictícia (`@gmail.com` de teste, sem conta). Sem Cloudflare remota, D1 remoto, `wrangler` remoto, clasp, Google real, portal publicado, segredo, deploy ou CI.

Diretório do produto revisado: worktree em `/tmp/gradip-head` no SHA `8adacc5ea47fb8bd8fad45c61ea4ee6c4764616a`.
Diretório da base: worktree em `/tmp/gradip-base` no SHA `d40dfe4a17aefa8da3ea748d3662c379bb5ed397`.
Wrangler e Vite instalados com `npm install --no-save wrangler@4.162.0 vite@7.1.0` na árvore da revisão. O `package.json` do produto não foi alterado.

```sh
export WRANGLER_FERRAMENTAS=/agent/repos/GRADIP_Plataforma
export GRADIP_MODELO=/tmp/gradip-modelo-ONaQy2
export WRANGLER_SEND_METRICS=false WRANGLER_SEND_ERROR_REPORTS=false DO_NOT_TRACK=1 CI=1
unset CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID CLOUDFLARE_API_KEY
```

O modelo D1 foi criado nesta sessão com `modeloMigrado()` de `tests/banco/apoio/d1_local.mjs`. As migrations são as mesmas nos dois SHAs.

Suítes completas, cada uma no worktree do SHA:

```sh
node --test --test-concurrency=3 tests/banco/*.test.mjs
node --test tests/frontend/*.test.mjs
node --test --test-concurrency=2 \
  laboratorio/pessoas-reais/trt-liberacao.test.mjs \
  laboratorio/pessoas-reais/login-alternativo.test.mjs \
  laboratorio/pessoas-reais/atualizar-portal.test.mjs \
  laboratorio/pessoas-reais/operacao.test.mjs
node docs/banco/ferramentas/migracoes.mjs conferir
node --check adaptador/apps-script/Codigo.js
node --check adaptador/apps-script/Nucleo.js
```

Testes adversariais desta revisão, no SHA revisado e, em cópia do mesmo arquivo, na base:

```sh
node --test --test-concurrency=2 docs/auditorias/revisao-pr72-20261202/testes/adversarial.test.mjs
```

Testes do próprio PR sobre o produto antigo: a base recebeu só `tests/banco/apoio/google_apps.mjs`, `p4_doc_anexos.test.mjs`, `p4_trt_destinatarios.test.mjs`, `p4_trt.test.mjs`, `trt_acompanhamento.test.mjs` e `p4_portal_entrada.test.mjs` do SHA revisado. O Worker e o Apps Script continuaram os de `d40dfe4`.

```sh
node --test --test-concurrency=2 \
  tests/banco/p4_trt_destinatarios.test.mjs \
  tests/banco/p4_doc_anexos.test.mjs \
  tests/banco/p4_trt.test.mjs \
  tests/banco/trt_acompanhamento.test.mjs \
  tests/banco/p4_portal_entrada.test.mjs
```

Conferência do pacote de produção só de e-mail, pasta temporária fora do repositório, identificador fictício de 44 caracteres, sem clasp:

```sh
node adaptador/producao-email/montar.mjs <id fictício> /tmp/gradip-montar
diff -q adaptador/apps-script/Codigo.js /tmp/gradip-montar/Codigo.js
diff -q adaptador/apps-script/Nucleo.js /tmp/gradip-montar/Nucleo.js
```

Os dois `diff` saíram iguais. O head do PR #72 foi lido na API do GitHub e era `8adacc5ea47fb8bd8fad45c61ea4ee6c4764616a`.
