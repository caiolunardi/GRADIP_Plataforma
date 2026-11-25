# Hashes SHA-256

Os cinco JSON publicados (quatro da tentativa 2 e `host-tentativa1.json`) foram passados por filtro que troca caminhos pessoais por marcadores. O scan nao encontrou nenhum caminho, e-mail, UUID ou nome de usuario, entao os bytes sanitizados sao identicos aos originais (hash original = hash sanitizado). O original fica na pasta privada da rodada.

## Artefatos publicados (esta pasta) x original privado

| Arquivo publicado | SHA-256 dos bytes publicados (sanitizado) | SHA-256 do original privado | Original privado |
|---|---|---|---|
| summary.json | 77cf356cfa993eacf1869cec99961b16015a3f70c3349bb13a5936c318b298da | 77cf356cfa993eacf1869cec99961b16015a3f70c3349bb13a5936c318b298da | rodada-57b1a80f/saidas/summary.json |
| host.json | 33c1b0b3698d4f4e6626a970775244a6bed1c90419abfbb9411398a8191afcbe | 33c1b0b3698d4f4e6626a970775244a6bed1c90419abfbb9411398a8191afcbe | rodada-57b1a80f/saidas/host.json |
| cobertura-resultados.json | 5c1617cd1a038a12a0e462d9e49ae5c0730b757f3c511e8017cf99a055bd37fb | 5c1617cd1a038a12a0e462d9e49ae5c0730b757f3c511e8017cf99a055bd37fb | rodada-57b1a80f/saidas/cobertura-resultados.json |
| integracao.json | 58b1fe4cd60f1da68a6eb52977c438de40ef1cfdffff50db4a290cbb25dd4b67 | 58b1fe4cd60f1da68a6eb52977c438de40ef1cfdffff50db4a290cbb25dd4b67 | rodada-57b1a80f/saidas/integracao/integracao.json |
| host-tentativa1.json | 0584478909313352a3f7507e6fe020548560addec4293e8eef3ea7a21bfb4d1a | 0584478909313352a3f7507e6fe020548560addec4293e8eef3ea7a21bfb4d1a | rodada-e5581353/saidas/host.json |

## Logs e artefatos privados da tentativa 2 (PASS), nao publicados

| Arquivo privado | SHA-256 dos bytes originais |
|---|---|
| base.log | d87ae86d735a45c7828a2c30dced3c0a47dc1185e1b3f00b8c14f4f3b675b98c |
| integracao.log | 3835a7a01ae7f65d34beb53314dbcf56cda17f03c0118a891e2ce34bcc871142 |
| contrato.tap | bb13a7b033084cfb046fa5c48edb7da43c4a1c251822fcc3899554360649c744 |
| report.md | f44db6eacb14ea92bec02d92df1cad2ba6147a2b7bfaf9e558db7881f4dd468b |
| SHA256SUMS | ea554caa40e184d692960f8333db2ad568873747263bd5db224f6f04fe300151 |
| base/etapas.jsonl | 2241254dd588e6e364aa348f9f0fae706b2708fafbc570987e624b9df97231fe |
| base/casos.jsonl | 14276302c57790467c4cc31b4c98a31fd3354d0f3f0db0128bc71190a123cce1 |
| base/fk.json | 8355c097066ff45f74d7f19d6445d922e86df6e17116fdf45e0e3a30b42b3e4d |

`SHA256SUMS` (do executor) lista 54 arquivos da pasta de saidas; as 54 linhas foram conferidas (0 divergencias). `host.json` e posterior ao conteiner e nao consta nele; seu hash esta acima.

## Fontes do laboratorio

Os 15 arquivos de `laboratorio/p3-docker` conferem com `hashes_fontes_laboratorio` de `VALIDACAO_PREPARO.json` no checkout LF usado (commit 535e292). Um primeiro clone com `core.autocrlf=true` (CRLF) divergiu em todos e foi descartado.

## Relatorio (editado na revisao documental GRA-1)

`RELATORIO_GROKBOT.md` nao e artefato do executor e nao tem original privado. Foi editado na revisao GRA-1 apenas para trocar caminhos do perfil original por marcadores; resultados e status nao mudaram. O hash abaixo e dos bytes do arquivo tal como commitado na revisao GRA-1 (UTF-8 sem BOM, LF). Os demais hashes desta pagina nao mudaram, pois os JSON nao foram editados.

| Arquivo | SHA-256 dos bytes commitados na revisao GRA-1 |
|---|---|
| RELATORIO_GROKBOT.md | f20d2cf8f7c8fe066ab194aacdfe5e1bb5107a25b76ceccf16b52b4121fa28ef |
