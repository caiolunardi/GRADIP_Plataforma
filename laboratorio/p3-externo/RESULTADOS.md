# Resultados dos testes locais (drivers B1/B4/B5)

Nenhum critério fechado. Somente D1 local (Miniflare), relógio virtual, Google falso, dados fictícios.

## Rodada 1: box Linux (Node 24, wrangler 4.162.0 do `package.json` do laboratório)

`node --test --test-concurrency=1 testes/*.test.mjs`, 2026-11-24.

| Arquivo | Testes | PASS | FAIL |
|---|---|---|---|
| `b1.test.mjs` | 5 | 5 | 0 |
| `b4.test.mjs` | 4 | 4 | 0 |
| `b5.test.mjs` | 6 | 6 | 0 (inclui reprodução do achado GRA-2-A1) |
| `recusas.test.mjs` | 8 | 8 | 0 |
| **Total** | **23** | **23** | **0** |

Duração total ≈ 35 s.

## Rodada 2: contêiner do laboratório no PC Windows, sem rede

`testes/Rodar-Testes.ps1` na revisão `bcea96b` do laboratório, 2026-11-24.
Imagem `gradip-p3-lab-a9358885:1` (`sha256:48173b5888426c1a3af69ed3839e43b8c3528b16a13305eaafaf8ef19dce0fca`),
Node v24.11.1, ferramentas em `/opt/gradip-lab`. `--network none --read-only`, produto
`5c8376c` e laboratório montados somente leitura, `/work` e `/tmp` em tmpfs; sem
`%LOCALAPPDATA%`, credenciais ou socket do Docker. Log e `junit.xml` ficaram na pasta
privada de saídas (fora do Git); SHA-256 do `junit.xml`: `4EA5DFD01DB2848F50A4D54A3F076FF0FCC88AA547F29C8F85871A8026617E29`.

| Arquivo | Testes | PASS | FAIL |
|---|---|---|---|
| `b1.test.mjs` | 5 | 5 | 0 |
| `b4.test.mjs` | 4 | 4 | 0 |
| `b5.test.mjs` | 6 | 6 | 0 (inclui GRA-2-A1) |
| `recusas.test.mjs` | 8 | 8 | 0 |
| **Total** | **23** | **23** | **0** |

Duração ≈ 69 s; `exit_code=0`.

A primeira tentativa no contêiner falhou antes dos testes (`cp: cannot create directory
'/work/produto': Permission denied`, tmpfs de root com usuário não root na imagem);
corrigido com `mode=1777` no commit `bcea96b`. Nenhum teste chegou a rodar nessa tentativa.
