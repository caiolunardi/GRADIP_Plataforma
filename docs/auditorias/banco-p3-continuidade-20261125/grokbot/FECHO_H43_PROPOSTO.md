# H43 — consolidação (Fase B) e fecho proposto

Quem autorizou: o responsável (Lunaris Gestão de Tráfego / Caio), mandato de continuidade em
`../ENCAMINHAMENTO_GROKBOT.md` (PR #26, `8ba8438`). Finalidade defensiva: confirmar, só por
leitura, que a recuperação de transferência vencida (H43) terminou como o produto promete.
Produto: revisão `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`, D1 `gradip-homologacao`.

## Leitura de hoje (2026-11-25 12:35, horário de Brasília)

JSON completo: [`H43_LEITURA_D1_20261125.json`](H43_LEITURA_D1_20261125.json). A linha original do
verificador é publicada sem alteração (não contém identificador privado); SHA-256 da linha
`8f05b815…07199d`, 1236 bytes, reproduzível a partir do campo `linha_json_original`.

Saída: `H42 OK`, `H43 OK`, `conferencia_retomada_p3 OK`, catálogo 5/5, 14 migrations,
0 violações de FK, 0 operações Google, somente leitura.

## Ligação com as provas históricas (mesma fixture)

| Ponto | 24/11 (histórico) | 25/11 (hoje) |
|---|---|---|
| Fixture | `retomada-plano.json` criado 24/11 12:18 | mesmo arquivo, inalterado (mtime 24/11 12:18); as consultas usam os IDs de documento/bilhete desse plano |
| Documento sintético | `documento_confere=1` | `documento_confere=1` (mesma pessoa, nome, RG/PNG, 79 bytes, mesmo SHA-256) |
| Carga auditada | `carga_auditada=1` | `carga_auditada=1` (mesmo `execucao_id` da carga) |
| Uso com sucesso sem conclusão | `RETOMADA_EDITOR_IMAGENS_RESPONSAVEL_OK.json`: H43 `usar` 200 | `usos_sucesso=1`, `transferencias_abertas=1`, `conclusoes=0` |
| Recusa por prazo | 2.ª execução: H43 `usar` 409 `BILHETE_VENCIDO` | `recusas_vencido=1`, `usos=2`, `vencido=1` |
| Estado do documento | `AGUARDANDO_TRANSFERENCIA` (`FECHO_RETOMADA_D1_RESPONSAVEL_PARCIAL.json`) | **`FALHA_TRANSFERENCIA`** |
| Alteração auditada do estado | 0 | **`mudancas_falha=1`, `mudancas_falha_rotina=1`**: `aud_alteracoes` `estado AGUARDANDO_TRANSFERENCIA→FALHA_TRANSFERENCIA` ligada a evento `DOC.BILHETES.ENCERRAR`, canal `ROTINA_AGENDADA`, SUCESSO |
| Divergência | 0 | **`divergencias_transferencia=1`, `divergencias_por_rotina=1`**: `int_divergencias` `TRANSFERENCIA_NAO_CONCLUIDA` com `detectada_em` igual ao de um `INT.RECONCILIACAO.EXECUTAR` `ROTINA_AGENDADA` SUCESSO |
| Ausência de arquivo | `DRIVE_RETOMADA_RESPONSAVEL_OK.json`: H43 `arquivos_com_marca=0`, `arquivos_com_nome=0`, `sem_arquivo=true` | D1: `drive_registrado=0`, `sem_drive=1` (sem `drive_arquivo_id`, sem `transferido_em`) |

Os três itens de `H43_falta` em `FECHO_H42_H43_PARCIAL.json` aparecem agora no D1:
rotina diária posterior ao vencimento; `FALHA_TRANSFERENCIA` com alteração auditada;
`TRANSFERENCIA_NAO_CONCLUIDA` ligada à reconciliação da rotina.

## Fecho proposto

**H43: ENCERRADO (proposto)**, nível de prova: leitura D1 remota de hoje + prova Drive (somente leitura) de
24/11 + prova do editor (imagens transcritas) de 24/11.

Limite declarado: a ausência no Drive foi conferida em 24/11, antes da rotina. A rotina só muda
estado e registra divergência, não cria arquivo, e o D1 de hoje não registra Drive. Se o auditor quiser
a ausência no Drive **depois** da rotina, falta uma conferência Drive somente leitura no editor
(ação do responsável). Nada foi repetido no Drive hoje (`operacoes_google=0`).

## Efeito no preparo histórico (declarado)

O verificador original sempre grava. Na leitura de 25/11 ele criou uma pasta nova de saídas
(`retomada-<sufixo>`) e **sobrescreveu `conferencia-retomada.json`** no preparo P3 histórico.
A versão anterior (24/11 12:47, `H43 AGUARDANDO_ROTINA_DIARIA`) continua íntegra em
`retomada-T9EE9T/conferencia.json`, mesmo SHA-256 de antes. `retomada-plano.json` e
`retomada-ok.json` não mudaram. A leitura veio antes do encaminhamento que proíbe alterar os preparos
históricos. Nada foi restaurado depois, para não fazer uma segunda alteração. A partir de agora, o
harness P3 grava só em `%LOCALAPPDATA%\GRADIP\P3-externo`.
