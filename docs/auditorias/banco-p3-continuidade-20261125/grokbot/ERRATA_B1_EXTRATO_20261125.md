# Errata — extrato do B1 (`B1_RESULTADO_T1_20261125.json`)

Registrada em 25/11/2026 (horário de Brasília). O arquivo anterior **foi preservado sem alteração**.

## O que estava errado
`B1_RESULTADO_T1_20261125.json` (commit `6a6181f`) diz no campo `fonte` que o `resultado-t1.json` foi
"publicado sem alteração". Não foi. O campo `resultado_t1` é uma **transcrição reformatada** do
original e **omite o bloco `observacoes`** (`h11_antes`, `h11_depois`, `h11_encerrada`,
`h13_sondas`, `h13_escritas`). Os valores dos casos H-11/H-13, `situacao`, `limpeza` e
`resultado_geral` coincidem com o original, mas o arquivo não é cópia byte a byte, e o hash
informado (`4ee9c801…0729`) refere-se ao original, não ao extrato.

## Correção
- Bytes exatos do original publicados em [`B1_resultado-t1.original.json`](B1_resultado-t1.original.json)
  (marcado `binary` em `.gitattributes` para não ser normalizado).
- Conferência: SHA-256 `4ee9c801eed7c2ba664a3d3bf0e94cf042d48bd8c271a6fcdd1f8adb8b6b0729`, 2222 bytes, LF,
  igual ao hash informado antes.
- Antes de publicar, conferi se havia valor privado: 0 UUID, 0 e-mail, 0 sequência tipo token (≥ 40
  caracteres base64url), 0 hex ≥ 32, 0 URL, 0 caminho local. Também comparei com todos os IDs,
  tokens, hashes e dados da identidade do plano privado do B1: nenhum aparece.
- O lote **não** foi executado de novo.
- Leitura correta: o extrato de `6a6181f` é um **resumo**; a evidência primária é o arquivo original.
