# Checkpoints do Período II — complemento não congelado

| Marco | Evidência e estado |
|---|---|
| Base da branch | `GRADIP_Plataforma/main` no `c337c65addbc0295c8cc09d0a6617023f114c6c7` |
| Primeiro commit de independência | `42e13928dabb95753999acbbc06393f73235ab19` (somente README de freeze; **antes** da leitura dos concorrentes) |
| Pacote local fase I | 28 arquivos; `MANIFEST_INDEPENDENTE.json` com SHA agregado `88939999cf6686b435404f5401ba4caf210fceeb030b896889c6d21459ede302` |
| Consulta a Claude | branch `claude/arquitetura-banco-rodada-1` no `4b9227bc394eac094479c0696edaebf8b7c06702`, **depois** do commit de freeze |
| Consulta a Grok | branch `grok/arquitetura-banco-independente` no `1e6297bf4290071979ab0407c38d3e238af6b0c3`, **depois** do commit de freeze |
| Comparativo R no GitHub | commit `2a4b4c1cfa8e97fae8358b29c6c99b4337479a09`, conteúdo de síntese; versão detalhada aqui no ZIP |
| PR | [#11 — DRAFT](https://github.com/caiolunardi/GRADIP_Plataforma/pull/11), não mesclado |
| Testes fase I | 36/36 SQLite 3.46.1 local; zero D1 |
| Hardening fase II | `sql/005_hardening_post_comparison.sql`; 10/10 SQLite; não substitui baseline |
| Publicação Git | **PARCIAL**: documentos de síntese/parecer. Os SQL e demais artefatos ainda precisam ser adicionados integralmente à branch pelo ZIP. |

## Controle de integridade

O `MANIFEST_INDEPENDENTE.json` lista cada um dos 28 artefatos de antes do confronto. Nenhum foi alterado depois do freeze. A matriz R, o complemento SQL 005, sua nova suíte e esta nota foram criados **após** a leitura dos concorrentes. Não declarar que 46 testes são um único ensaio pré-confronto: são 36 anteriores + 10 posteriores.

Aprovação para migração, criação de D1 real, alteração de Sheets, uso de dados pessoais ou promoção do PR para merge **não foi concedida**.
