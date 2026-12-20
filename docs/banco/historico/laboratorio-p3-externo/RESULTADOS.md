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

## Rodada 3: correções da revisão do PR #25 (25/11/2026), revisão `07f3d5f`

Suíte: 34 testes (23 anteriores com asserções novas de veredito/exit + 11 em `correcoes.test.mjs`).

| Arquivo | Testes | Box Linux (Node 24.22.1) | PC do trabalho `<PC_TRABALHO>`, Windows nativo (Node 24.18.0) |
|---|---|---|---|
| `b1.test.mjs` | 5 | 5 PASS / 0 FAIL | 5 PASS / 0 FAIL |
| `b4.test.mjs` | 4 | 4 / 0 | 4 / 0 |
| `b5.test.mjs` | 6 | 6 / 0 | 6 / 0 |
| `correcoes.test.mjs` | 11 | 11 / 0 | 11 / 0 |
| `recusas.test.mjs` | 8 | 8 / 0 | 8 / 0 |
| **Total** | **34** | **34 / 0** (≈ 48 s) | **34 / 0** (≈ 63 s) |

A rodada nativa no Windows usou clones LF (`core.autocrlf=false`) do produto `5c8376c` e do
laboratório numa pasta própria `_grokbot`, com `npm ci` do `package.json` do laboratório
(wrangler 4.162.0). Os logs ficaram fora do Git. **Não é a rodada em contêiner:** foi feita
porque o PC do trabalho **não tem Docker** instalado (nem WSL) e o PC com Docker (Oliver) estava
offline. Antes de passar, ela expôs dois defeitos de portabilidade **só nos testes**: `import()` de
caminho absoluto e `/tmp` fixo. Ambos foram corrigidos nos commits `3c4dc2a` e `07f3d5f`. As
tentativas intermediárias (B4 com 3 FAIL em `959925e`; H-45 com 1 FAIL em `3c4dc2a`) estão
registradas aqui e não foram apagadas.

**Contêiner sem rede (`--network none --read-only`, imagem `gradip-p3-lab-a9358885:1`): PENDENTE.**
A imagem só existe no PC Oliver, que estava offline. O PC do trabalho não tem Docker, e instalar
Docker/WSL lá não estava autorizado. Repetir com `testes/Rodar-Testes.ps1` quando o Oliver voltar.

## Rodada 4 — limite GRA-2-A1 corrigido nos documentos e regra de fecho no host (B5)

- Documentos: o limite do GRA-2-A1 passa a ser "≥ 38 divergências (código mais longo,
  `ARQUIVO_FORA_DO_LUGAR`; ~41 com códigos mistos)", conforme o PR candidato #27.
- `lotes/b5.mjs`: no host, com o produto original, H-45, H-40 e E-3 nunca recebem
  `PROPOSTA_DE_FECHO`. Com o cenário limpo OK ficam `PARCIAL_BLOQUEADO_GRA-2-A1`, com a limitação
  registrada; H-35/H-36 não são afetados. Local continua `LOCAL_OK`.
- Teste novo: `GRA-2-A1 no host …` em `testes/b5.test.mjs`.
- Linux (box, Node 24): **40/40 PASS**. Windows nativo (`<PC_TRABALHO>`, Node 24.18.0) em `42959f8`:
  **40/40 PASS**, exit 0 (antes, em `9336557`: 39/39). Docker sem rede: ver Rodada 5.

## Rodada 5 — gate Docker sem rede (executores) e Fase A no `<PC_TRABALHO>` — **PASS**

Data: 25/11/2026, horário de Brasília. Host: `<PC_TRABALHO>`, reiniciado às 14:37 depois da instalação do WSL 2
pelo responsável. Docker Desktop iniciado pelo executor: engine `linux` 29.9.3, Compose v5.7.0, contexto local
`npipe:////./pipe/dockerDesktopLinuxEngine`; sem login, sem TCP.

| Item | Valor |
|---|---|
| Laboratório (código dos executores) | `42959f8263307f89a5d973751ea2d0dbfda233b1` (a ponta `ab287b4` só muda este arquivo) |
| Imagem construída por `laboratorio/p3-docker/Rodar.ps1` | `gradip-p3-lab-ad812324:1`, ID `sha256:150469166870143eb211f7092f3ee105278f2cbb8b766363c8c8b93aca9e23af` (3,86 GB) |
| Fase A (`Rodar.ps1` completo, mesma imagem) | **PASS**: originais 178/178 (140 casos), integração 17/17, `nao_executadas` 0, `build_exit` 0, `execucao_exit` 0, rede `none` |
| Suíte dos executores (`testes/Rodar-Testes.ps1`, `--network none --read-only`, tmpfs, produto e lab `:ro`) | **40/40 PASS**, exit 0, Node 24.11.1 no contêiner, 169 s; junit com 40 `testcase` |
| `base_digest` | `null` (mesmo achado A-1 da Fase A: a base não fica como imagem local com esse nome) |

Este é o PASS Docker da revisão corrigida. Ele não substitui provas remotas.
