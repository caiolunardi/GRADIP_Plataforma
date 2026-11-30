# GRA-2-A1: resultado no Docker sem rede (candidato exato `06949b7`)

**PASS Docker.** Este resultado é só o de Docker; não substitui o PASS local (Linux do Grokbot, 184/184 e 86/86, no PR #27), a prova remota no D1, a prova no navegador nem efeito no Google. Nenhum desses últimos foi produzido.

## Cabeçalho (seção 8)

- **Quem autoriza e finalidade:** o responsável pelo GRADIP, mandato de continuidade de 25/11/2026 e encaminhamento de revisão da rodada 121, item 3. Finalidade defensiva: validar, isolado, a correção candidata do nosso próprio Worker.
- **Repositório e revisão:** `caiolunardi/GRADIP_Plataforma`, candidato `06949b7beeba4d1d2211ad755722e541b3b74e52` (PR #27), base `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`.
- **Ambiente:** PC do trabalho, Docker Desktop (engine 29.9.3, WSL2), container Linux com Node v24.11.1, Wrangler 4.162.0, Miniflare 5.20261113.0-beta.
- **Recursos e fixtures:** só os dos testes do repositório (UUIDs e domínios fictícios, Google simulado, D1 local).
- **Efeitos externos:** **nenhum.** Sem Cloudflare, Google, deploy, merge nem escrita em D1 remoto.

## O que foi executado

1. Clone novo do GitHub em pasta própria do laboratório (`%LOCALAPPDATA%\GRADIP\P3-docker\gra2a1-<data>\produto`), `checkout --detach` no SHA exato, árvore limpa. O checkout `D:\Projetos\GRADIP_Plataforma` não foi usado nem tocado.
2. Imagem nova `gradip-p3-gra2a1-06949b7:1` (ID `sha256:cf171045e7b2c6b262373d849c7b0ba0c2fa92ef5af86c9dbb346014c9a4dc1e`), construída com `--pull=false` sobre a imagem local do laboratório. O único acréscimo é o `executar-candidato.sh`. A imagem original e o manifesto do laboratório não foram alterados.
3. `docker run` com `--network none`, `--read-only`, `--cap-drop ALL`, `no-new-privileges`, `--pids-limit 1024`, `--memory 6g`, `/tmp` e `/work` em tmpfs, o candidato montado **somente leitura** e uma pasta de saídas. Sem portas, sem socket do Docker, sem credenciais. Comando completo em `docker-06949b7/host.json`.
4. O executor confere antes de rodar: HEAD igual ao SHA esperado, árvore limpa, só interfaces de rede internas. Depois copia o candidato para `/work`, calcula os hashes de `int.mjs` (original e candidato) e roda `node --test` em `tests/banco/*.test.mjs` e em `tests/frontend/*.test.mjs`, com reporters spec e JUnit.

## Resultado

| Item | Resultado |
|---|---|
| `test:banco` (`tests/banco/*.test.mjs`) | **184/184**, 0 falhas, 0 cancelados, 0 pulados, exit 0 |
| `test:frontend` (`tests/frontend/*.test.mjs`) | **86/86**, 0 falhas, 0 pulados, exit 0 |
| Testes novos GRA-2-A1 (dentro dos 184) | 6/6 |
| Exit do container | **0** |
| Duração | 16:46:16 a 16:48:40 (horário de Brasília), cerca de 2 min 24 s |
| `int.mjs` no container | `6a459d08…c9048` (candidato), igual ao do checkout; original `9aaeeaed…f6b3` |

`summary.json` (resultado PASS), `banco.junit.xml`, `frontend.junit.xml`, os relatórios spec e o `SHA256SUMS` estão em `docker-06949b7/`.

## Limites

- A rodada não repete a Fase A nem o laboratório de 140 casos/integração com Chromium: o manifesto desse laboratório fixa o produto original e não foi alterado. Esta rodada cobre as suítes `test:banco` e `test:frontend` do candidato.
- O exit 0 vem do próprio executor (última linha do log) e do `summary.json`; o código do `cmd` externo não foi usado como prova.
- `base_digest: null` continua sendo o achado baixo declarado na Fase A. A imagem nova herda a base e não a refaz.
- Falta tudo o que é remoto: não há prova no D1 de homologação nem efeito no Google. O candidato não foi publicado.
