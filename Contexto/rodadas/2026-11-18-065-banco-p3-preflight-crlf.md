# Rodada 065 — Compatibilidade CRLF no invólucro do preflight

**Data:** 18/11/2026 (São Paulo). **Código de negócio:** PR #22 em `2a904de`, preservado.
**Invólucro anterior:** `34c8a06`, da rodada 064.

## Resultado informado pelo responsável

```json
{"preflight_p3":"RECUSADO","motivo":"FONTE_DIVERGE_DO_CODIGO_AUDITADO","somente_leitura":true}
```

Essa guarda é anterior à importação do classificador e a todas as chamadas ao Wrangler; não foi executado o SELECT remoto. O preparo local permanece concluído.

## Reprodução e correção

Um repositório local de teste com o fonte auditado foi exportado por `git archive --format=zip`. Com `core.autocrlf=false`, o arquivo teve 8.041 bytes, zero CRLF e blob `01c2b0da5c0d971870d4922aae567b677054cec2`. Com `core.autocrlf=true`, teve 8.159 bytes, 118 CRLF e blob `71386e74ae396fe170596be7430a9064752680d1`. Normalizando CRLF para LF, o segundo volta exatamente ao hash auditado do primeiro.

O invólucro anterior recusou as fontes CRLF intactas com o mesmo motivo informado pelo responsável, antes de chamar Wrangler. O invólucro corrigido normaliza somente CRLF para LF antes do cálculo do hash Git. Outros bytes continuam conferidos; os arquivos originais não são regravados. A recusa por divergência real agora informa o caminho público do fonte.

A incompatibilidade foi demonstrada em Linux com a configuração Git indicada. Os arquivos do PC do responsável não foram inspecionados; a nova execução confirma se essa correção resolve a ocorrência observada.

## Validação

**17/17 controles**, Node v24.22.3/Linux, classificador real do SHA auditado e Wrangler simulado. Fontes LF e CRLF intactas passaram; mudança real de um caractere no alias do SELECT (`tem_0042` para `tem_0043`) continuou recusada antes de chamar Wrangler, inclusive preservando CRLF. Os 15 controles anteriores de alvo, autenticação, leitura estrita, reservas e prova foram mantidos.

[Evidências](../../docs/auditorias/banco-p3-20261118/VERIFICACOES_EOL.jsonl) · [Reprodução Git e controle anterior](../../docs/auditorias/banco-p3-20261118/REPRODUCAO_EOL.json) · [Roteiro atualizado](../../docs/auditorias/banco-p3-20261118/PREFLIGHT_REMOTO.md).

Nenhum Wrangler real, D1 remoto ou serviço Google foi executado pelo auditor. Não houve migration, deploy, merge, alteração de segredo, modificação da branch do Claude ou mudança de decisão. D-040, D-042 e D-046 preservadas. A suíte de negócio 159/159 da rodada 061 não foi repetida para esta correção restrita ao invólucro.

## Continuidade

Responsável repetir a conferência com o invólucro corrigido, na mesma pasta privada do preparo informado na rodada 064. Compartilhar apenas o JSON final. **P3 segue aprovado tecnicamente no local e aguardando homologação remota.**
