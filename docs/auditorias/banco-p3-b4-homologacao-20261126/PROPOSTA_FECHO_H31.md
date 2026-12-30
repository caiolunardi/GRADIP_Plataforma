# Proposta de fecho H-31 — 7/7 tipos (revisão, 26/11/2026)

Esta é uma **proposta para revisão**. O retorno automático do driver do lote B4 permanece `CONFERIDA` / `FAIL` e não foi convertido em PASS.

Esta proposta **não** declara o P3 nem o P4 encerrados. Não é uma execução nova de `DRIVE.PASTA.CRIAR`. A prova de pasta é histórica (23/11/2026), na revisão original `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. **Não é execução do candidato GRA-2-A1** (`06949b7beeba4d1d2211ad755722e541b3b74e52`), publicado em homologação apenas em 26/11/2026.

## Ref da prova histórica de PASTA

Os três arquivos existem no PR #31 (aberto, não mesclado) e já constavam da base desse PR. Não estão no ramo padrão `main`.

- PR: https://github.com/caiolunardi/GRADIP_Plataforma/pull/31
- Head: `audit/chatgpt-p3-pos-t26u-20261126` @ `8852fc168508f47f4226e422be309c645aab0ddb`
- Base: `audit/chatgpt-p3-revisao-fechos-20261125` @ `436c5d61d640c28cbffea08d6e21917222131ff2`

| Arquivo | blob sha | commit de introdução |
|---|---|---|
| `docs/auditorias/banco-p3-20261123/CICLO_PASTA_RESPONSAVEL_OK.json` | `ee276af5857275b981188032677030190e72758c` | `a98cb6bcd6f97073d4cd71fa8eb5dbf77e0d1a63` (23/11/2026 14:13 America/Sao_Paulo) |
| `docs/auditorias/banco-p3-20261123/FECHO_PASTA_RESPONSAVEL_OK.json` | `cab6b05809ddf05e77cbddaf8afa82fe36972efd` | `ec23c4b7e586d2cffce62afccc15151406d2d76e` (23/11/2026 14:17 America/Sao_Paulo) |
| `docs/auditorias/banco-p3-20261123/PASTA_VISUAL_RESPONSAVEL_OK.json` | `1d4063c9e68b8ee9204d30f6b92e6514d3abcca6` | `4118fcc06e87a7109952399c71db61abcaf35ab3` (23/11/2026 14:28 America/Sao_Paulo) |

Ciclo original: 23/11/2026 14:07:37 America/Sao_Paulo. D1: `CONCLUIDA`, 1 tentativa `SUCESSO`, pasta `NO_DRIVE`. Visual: pasta presente e vazia; subcaso encerrado.

## Evidência por tipo

1. **DRIVE.PASTA.CRIAR** — prova histórica acima (23/11, revisão `5c8376c`). Sem pasta nova nesta rodada.
2. **DRIVE.ARQUIVO.ENVIAR** — D1 do lote B4 (`CONCLUIDA`) + resumo Drive (appProperties `gradipTarefa`).
3. **DRIVE.ARQUIVO.MOVER** — D1 do lote B4 (`CONCLUIDA`) + resumo Drive (pai = pasta destino B4 do ensaio).
4. **DOCS.DOCUMENTO.GERAR** — D1 do lote B4 (`CONCLUIDA`) + resumo Drive (`PRONTO` preenchido; duas `COPIA` com marcadores intactos). Cobre também H-47.
5. **GMAIL.MENSAGEM.ENVIAR** — D1 do lote B4 + provas de caixa H-44 e H-33 (hashes dos `.eml` no manifesto). Teto de envios 2/2 esgotado. O `ENVIO_INCERTO` de H-33 foi sintético (fixture; não houve primeiro envio real dessa mensagem).
6. **AUD.ANCORA.EXPORTAR** — D1 (3 tarefas `CONCLUIDA`, 1 tentativa `SUCESSO`, hashes iguais aos `aud_selos`) + correspondência G7 lida em 26/11/2026 14:15 America/Sao_Paulo por CSV somente leitura: linhas 1–3 = seq 39/109/123, hashes `dc1b27d1…` / `0f6c9277…` / `78b47397…`, C = `2026-11-26T13:27:22.678Z` / `13:27:24.822Z` / `13:27:28.299Z`, D = `aud-selo/1`, sem cabeçalho, last row 3. Proveniência do CSV privado: sha256 `e81ce6bfec8e28b23fff03ebaae6526a6cecf86dcc111c922b784bb179cc0335`. O identificador da planilha não é publicado.
7. **DRIVE.CONFERENCIA.EXECUTAR** — D1: 3 tarefas `CONCLUIDA`, `resultado_json` igual ao retorno inteiro (`{diferencas:[], conferidos:2|8}`, 32 bytes, sem `resumido`). Ver S1 abaixo.

## S1 e fumaça GRA-2-A1

S1 fica aprovado **somente para páginas pequenas** (2, 8 e 8 itens no ciclo 10:27 America/Sao_Paulo). O caminho de retorno acima de 4000 caracteres / `resumido` / dezenas de divergências permanece para S2–S4, depois do ciclo limpo B5. S2–S4 continuam pendentes.

O aceite funcional da correção no Worker publicado (`06949b7`) é um veredito de revisão, separado do FAIL do driver fixado no produto original.
