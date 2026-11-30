# Rodada 049 — Banco, P2 local: correções da auditoria da rodada 048

**Data local:** 17/11/2026 (America/Sao_Paulo). **Branch:** `claude/p2-migrations-nucleo`, PR [#21](https://github.com/caiolunardi/GRADIP_Plataforma/pull/21) em rascunho, sem merge, para `audit/p1-retomada-binding-20261116`. **Partida:** `86f897c` (entrega auditada). **Pedido:** a [rodada 048](2026-11-17-048-banco-p2-auditoria-mandato-08.md).

**Natureza.** Correção e validação local, sem conta. Nenhum D1 remoto foi criado, lido ou alterado. Os dados são fictícios.

## Versões

| | SHA |
|---|---|
| Auditado | `86f897c049e9fd9edf6ce2a6281a17284bff60b2` |
| Correções (testado no clone limpo) | `196d911cdb67aab03978c3f72d3f8bf36253eec0` |
| Evidências | o commit seguinte: `docs/banco/ensaios/p2-local/saidas/`, `P2.md` e esta rodada |

## Resultado

As cinco correções e as regressões estão na seção 10 do `docs/banco/ensaios/P2.md`.

1. **SOL-R03.** Outra conta com a mesma chave de envio recebe RECUSADO `CHAVE_EM_USO`, com evento e sem pedido nem protocolo. A mesma conta segue com a repetição e com `CHAVE_ENVIO_DIVERGENTE`.
2. **ACE-R09.** A guarda confere em cada batch o módulo, a natureza e a classe da operação em `ace_operacoes` (`OPERACAO_DIVERGENTE_DO_CATALOGO`), também quando o catálogo muda entre a preparação e o batch.
3. **Seleção da atribuição.** A preparação escolhe a primeira candidata válida para a operação e o recurso. O batch a revalida, e a revogação depois da preparação continua recusada.
4. **SOL-R08.** A pendência com pessoa provável e sem nome informado pode ser rejeitada. O CHECK de identificação vale só para o pedido PENDENTE. Isso muda o DDL 08 e a migration `0008`, ainda não aplicada em nenhum D1 remoto. O vínculo anterior fica em `aud_alteracoes`.
5. **R-05.** O conferidor exige o envelope de sucesso do Wrangler. Saída vazia, de erro ou sem sucesso reprova o catálogo.

As seis regressões novas falham no código de `86f897c` e passam em `196d911`. O roteiro completo rodou num clone limpo de `196d911` e saiu com 0. Os testes deram 86 de 86, a pasta 47 de 47, o catálogo 5 de 5 e a leitura do esquema de homologação no local 5 de 5.

## Pendências

- A reauditoria repete a aplicação local e os casos da rodada 048.
- Depois, o responsável decide a homologação (D-040).
- A CI do PR depende da cobrança do GitHub Actions.
- A DP-25 segue aberta, e a DP-16 segue o encaminhamento da D-041.
