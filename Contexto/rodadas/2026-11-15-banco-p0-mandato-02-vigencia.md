# Mandato 02 — P0 do banco GRADIP

Claude, execute o **Mandato 02 da P0 do banco GRADIP** no PR #13. O ponto de partida é `a5e58d5be18ac70da8ee4932db9111c616e8f7d8`. Confira o HEAD antes de editar e indique o SHA de base efetivamente usado. Faça commits adicionais no mesmo PR em rascunho. O escopo é a proposta, o checker local com dados fictícios e a documentação da rodada. [PR #13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13) · [Parecer da reauditoria](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0e8c5f661c09e6a72bf433b881ce2e37a8f68cdb/docs/auditorias/banco-claude-p0-20261115/REAUDITORIA_P0.md)

## Corrija a vigência no instante da escrita

Use o relógio do banco na avaliação que admite ou recusa a escrita. A hora capturada pelo Worker na checagem inicial pode continuar servindo a essa checagem. Para decidir a gravação, aplique `inicio_em ≤ instante`, `instante < fim_em` quando houver prazo e `instante < expira_em` para a sessão. Faça a guarda e a classificação usarem a mesma referência temporal da decisão, inclusive nas recusas. Documente a origem e a precisão do relógio.

Aplique a correção aos caminhos de escrita que compartilham essas guardas. Preserve revogação, bloqueio, escopo, controle de versão, idempotência e rollback. Uma recusa preserva o pedido e a versão e gera zero entradas de histórico de negócio, eventos de sucesso e tarefas. A auditoria de recusa segue o contrato vigente. Se usar estado temporário, demonstre sua limpeza no fim do lote e em caso de rollback.

## Demonstre no checker

Use relógio controlado e execute a própria unidade de trabalho. Em cada caso negativo, mantenha a versão esperada e as demais condições válidas.

- **Atribuição expirada entre as duas etapas.** Na checagem inicial a atribuição é válida. Quando a guarda decide, o prazo já venceu. Resultado esperado `NEGADO / ATRIBUICAO_FORA_DA_VIGENCIA`.
- **Sessão expirada entre as duas etapas.** A atribuição segue vigente e a sessão expira antes da decisão de escrita. Resultado esperado `NEGADO / SESSAO_INVALIDA`.
- **Limite e controle positivo.** No instante exato da expiração, a guarda recusa. Com atribuição e sessão ainda válidas, a operação conclui uma vez. Confira os efeitos gravados em cada cenário e execute a suíte existente.

## Entregue para reauditoria

Atualize o contrato, o checker e `Contexto/ATUAL.md`. Em `Contexto/rodadas/`, registre a solução, o SHA de partida, os cenários e as evidências. Rode os dois comandos da raiz do repositório e anexe ao PR o SHA final, as versões de Node e SQLite, as saídas e os códigos de retorno.

```sh
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir
```

O B-02 já está concluído para `0bfa1b9` e `a5e58d5`. O auditor reexecutará o checker no novo SHA. A validação no D1 segue no P1.
