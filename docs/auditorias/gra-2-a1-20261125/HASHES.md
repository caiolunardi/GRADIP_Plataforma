# GRA-2-A1: hashes do pacote para revisão

SHA-256 dos bytes em cada revisão (blobs lidos com `git show <rev>:<arquivo>`; LF).

## Código que muda (Worker)

| Arquivo | `5c8376c` (original publicado) | `06949b7` (candidato) |
|---|---|---|
| `worker/banco/modulos/int.mjs` | `9aaeeaede7cd73fb6df08ceee34381a6983664d392fe76ed6d4013b59909f6b3` | `6a459d0865840b4f96525b974073f2b88f142007222043940ce16665f24c9048` |
| git blob de `int.mjs` | `0b11d519b6f4f8b167b54c4e3b631ae5803e7a0f` | `3cf787a059023ae26ff113488b7428afefe98a10` |

O hash do candidato foi conferido em três lugares: checkout no Linux do Grokbot, clone novo no PC do trabalho e cópia dentro do container Docker (`summary.json`). Os três coincidem.

## Demais arquivos do commit `06949b7` (documentação e testes, não vão para o Worker)

| Arquivo | SHA-256 em `06949b7` |
|---|---|
| `docs/banco/INTEGRACOES_GOOGLE.md` | `b29361ce8fd0a223d0bba5f381f6994369dca9dff85edf7a51fa4c408812ff5d` (em `5c8376c`: `c7f0a9236a11232f2eb8db256579020f2e8444101939e0ab52cbab77c518bc6d`) |
| `tests/banco/p3_gra2a1_retorno_conferencia.test.mjs` | `d83658cb932acaa41c500bbb87fd633cc59800946c136bb3e112e92504cafb38` (arquivo novo) |
| `docs/auditorias/gra-2-a1-20261125/CORRECAO_GRA-2-A1.md` | `96f093fa3d572a5866e810dff8f6215e46fd3ec7f34b0bec1994f0da27fb6490` (arquivo novo) |

## Diffs

| Arquivo | SHA-256 |
|---|---|
| `int.mjs.5c8376c-para-06949b7.diff` (`git diff 5c8376c 06949b7 -- worker/banco/modulos/int.mjs`) | `1fb3a509b2a522900a325b004447f654088f12fb1e23f713f8e3c388f78ae084` |
| diff completo `5c8376c..06949b7` (4 arquivos, 392 inserções, 10 remoções; gerado, não versionado) | `493567fd33642546cbcdffe5a0e7792e5100e7acd6db1fd55287a0af7882634e` |

## Execução Docker (`docker-06949b7/`)

Os hashes dos arquivos gerados pelo container estão em `docker-06949b7/SHA256SUMS`, conferidos com `sha256sum -c` depois de copiados do PC para o repositório. `Dockerfile`, `executar-candidato.sh` e `host.json` foram acrescentados depois e não constam nesse arquivo:

| Arquivo | SHA-256 |
|---|---|
| `docker-06949b7/Dockerfile` | `ac8edb6415e6f9950c67510c3ec902c2d697daf6cbb75b3a32fe7a5643cebde1` |
| `docker-06949b7/executar-candidato.sh` | `246ec2b87c16646307578b9f32a56ff4524a1c95eb55f2485ecfc2871b931380` |

## Não alterado

Manifesto, provas e imagem do laboratório original ficam como estavam: imagem `gradip-p3-lab-ad812324:1` = `sha256:150469166870143eb211f7092f3ee105278f2cbb8b766363c8c8b93aca9e23af` (igual antes e depois desta rodada).
