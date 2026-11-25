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
