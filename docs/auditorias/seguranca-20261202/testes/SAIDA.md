# Saídas — auditoria 02/12/2026

Nada neste arquivo é dado real. Os testes usam `.invalid` e textos fictícios.

## Partida

```
HEAD  d40dfe4a17aefa8da3ea748d3662c379bb5ed397
árvore dbb7badc25ae415d3cb10f11d925bb0110d9bda7
git status -sb → ## main...origin/main   (limpo)
commits à frente de d40dfe4 → 0
```

PR #22: fechado, `merged: false`, head `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4` ancestral do HEAD.

## Versões

| Ferramenta | Versão |
|---|---|
| Node | v22.23.5 |
| npm | 10.9.9 |
| wrangler (dependência instalada na máquina do ensaio, não publicada) | 4.170.0 |
| SQLite | 3.45.1 |

`npm install` local, sem script de postinstall, só para ter o wrangler que `tests/banco/apoio/d1_local.mjs` já espera. O `package-lock.json` gerado não entra no commit.

## Comandos

Adversarial (D1 local via wrangler `--local`, sem conta Cloudflare):

```
node --test docs/auditorias/seguranca-20261202/testes/adversarial.test.mjs
```

Resultado: **12 testes, 12 passaram**, cerca de 13 s na segunda execução (a primeira aplicação das migrations cabe nesse tempo). Os dois `Error: stepping, UNIQUE constraint failed` no stderr são o teste 7 provocando a PK e o índice de propósito.

Frontend:

```
npm test
```

Resultado: **171 testes, 171 passaram** (`node --test tests/frontend/*.test.mjs`), cerca de 0,6 s.

Banco:

```
npm run test:banco
```

Resultado: **280 testes, 280 passaram, 0 falharam**, cerca de 207 s. D1 local (`wrangler d1` por baixo de `tests/banco/apoio/d1_local.mjs`), sem `--remote`.

Navegador, em duas tentativas:

1. Sem o build e sem o Chromium: `navigation` para em `Execute construir.mjs antes de iniciar.` O `trt` para em `browserType.launch: Executable doesn't exist`. Falha de ambiente.
2. Depois de `VITE_GOOGLE_CLIENT_ID=cliente-ficticio-local.apps.googleusercontent.com node laboratorio/trt-demo/construir.mjs` (cliente fictício, saída em `dist/`, fora do Git) e de `npx playwright install chromium`:

```
node --test --test-concurrency=1 tests/navigation/browser.test.mjs tests/trt/browser.test.mjs
```

`navigation`: **falhou de contrato com o relógio**, não por tela. `POST /api/sessao` devolveu **410**, o teste esperava 200. O worker da demonstração sem `PORTAL_REAL` recusa a API depois de `ENCERRA_EM` (`2026-12-02T03:00:00.000Z`). Hoje, 02/12 à noite UTC, esse prazo já passou. O login nem chega. Isso não reproduz a falha de tela atribuída ao B2 em 01/12: naquela data o prazo ainda não tinha vencido.

`tests/trt/browser.test.mjs`: o Chromium abriu e o teste não terminou dentro de vários minutos, acima do `timeout` de 180 s declarado no arquivo. O processo foi interrompido. Não há asserção de tela para registrar. Não é prova de que o teste “falha desde o B2”.

## O que cada teste adversarial prova

| # | Nome | Achado |
|---|---|---|
| 1 | produção envia o CC livre | S-01 |
| 2 | homologação barra o mesmo CC | controle |
| 3 | `alg: none` recusado | controle |
| 4 | `nbf` no futuro aceito | S-05 |
| 5 | Workspace de fora só com opt-in; Yahoo não | S-07 |
| 6 | HTML real sem CSP; fallback sem referrer | S-03, S-04 |
| 7 | PK impede o par; índice 0048 só quebra sem PK | S-06 |
| 8 | cookie, CORS, campo extra, IDOR | controles |
| 9 | indeferimento grava CC e motivo; replay não vaza | S-01 |
| 10 | texto do `RAISE` volta no JSON | S-02 |
| 11 | janela sazonal fechada | controle |
| 12 | banco migrado tem PK e o índice | S-06 |

## Segunda passada

```
node --test docs/auditorias/seguranca-20261202/testes/passada2.test.mjs
```

Resultado: **7 testes, 7 passaram**, cerca de 12 s, no mesmo D1 local. Cobre S-12 a S-18 (S-17 só a concatenação; S-19 é o `npm audit`, fora deste arquivo de teste).

`npm audit` (registro público de avisos, sem Cloudflare nem Google de produto): 3 altas, 0 críticas, todas na cadeia `wrangler` → `miniflare` → `ws`. Não é dependência do bundle do aluno.

## Fim

| | SHA | Árvore |
|---|---|---|
| Partida (`main`) | `d40dfe4a17aefa8da3ea748d3662c379bb5ed397` | `dbb7badc25ae415d3cb10f11d925bb0110d9bda7` |
| Commit do parecer | `c15f2de84ba8c79b340730691684f15ce8dc5090` | `5b9997d0acc26683a8fc819e0eb38058bd481ab3` |
| Segunda passada | `a58d4b09fe8c6e0c6d1592030761b235f5762312` | o tip seguinte só registra esta linha |

O commit seguinte nesta branch só registra esta tabela. O tip da branch é esse registro. Working tree na partida estava limpa; no fim, fora deste commit, só resta `package-lock.json` local, não versionado.
