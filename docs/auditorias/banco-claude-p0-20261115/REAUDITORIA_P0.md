# Reauditoria independente P0 — entrega do Mandato 01

**Data** · 15/11/2026 (São Paulo)  
**Escopo** · Proposta inscrita no PR #13, versão auditada `0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9` e entrega `a5e58d5be18ac70da8ee4932db9111c616e8f7d8`. [Mandato 01](https://github.com/caiolunardi/GRADIP_Plataforma/blob/faf19ce9ab99456a4aa614d812c1b9197c38f606/Contexto/rodadas/2026-11-15-banco-p0-mandato-01-b01.md) · [Rodada 027](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a5e58d5be18ac70da8ee4932db9111c616e8f7d8/Contexto/rodadas/2026-11-15-027-banco-p0-b01-corrigido.md)

**Parecer técnico. P0 pendente de aceite.** Fecho o B-02 para os dois SHAs auditados. A correção resolve a revogação confirmada antes da gravação. O B-01 fica aberto no requisito de vigência temporal no instante em que a transação admite a escrita.

| Achado | Resultado da reauditoria | Evidência |
| --- | --- | --- |
| B-01 · Revogação e escopo na transação | Correção confirmada em SQLite sintético | C12a conclui com autorização válida. C12b e C12c recusam com a versão do pedido ainda válida e sem efeitos de sucesso. C12e recusa a repetição depois da revogação. C12j e C12k exercitam o escopo e a fila de tarefas. |
| B-01 · Vigência no instante da escrita | Bloqueante residual | O fim da atribuição e a expiração da sessão são comparados com a hora capturada no Worker antes da decisão da transação. Os casos de expiração já começam vencidos diante dessa hora. |
| B-02 · Reexecução independente | Encerrado para `0bfa1b9` e `a5e58d5` | Os dois comandos passaram em ambos os checkouts completos e limpos. A execução contou 30 e 43 verificações, respectivamente. |

## B-02 e verificação do delta

| Commit | `conferir` | `dicionario --conferir` | Verificações | Planos com índice |
| --- | --- | --- | ---: | ---: |
| `0bfa1b9` | código 0 | código 0 | 30 | 13 |
| `a5e58d5` | código 0 | código 0 | 43 | 15 |

A execução independente usou os objetos Git verificados pelos SHAs originais, Node v24.22.1 e SQLite 3.53.4 em memória. Os hashes do checker e da saída de `conferir` da entrega coincidem com os do autor. Ambos os checkouts passaram na conferência do dicionário e dos oito diagramas. O delta de três commits contém 16 arquivos, com autorização, documentação e checker. Os objetos de `docs/banco/ddl/` são idênticos entre os dois commits. [Proveniência e logs integrais](REEXECUCAO_B02.md)

## B-01 · Vigência temporal

O Mandato 01 pede que a concessão esteja vigente quando a transação admite a alteração. O SQL agora lê o estado transacional da conta, da concessão, do perfil e da sessão. Em particular, uma revogação já confirmada é detectada por `revogada_em IS NULL`, independentemente da hora da requisição. A guarda também exige `fim_em > $agora` e `expira_em > $agora`. O contrato define `$agora` como o horário capturado uma vez por requisição pelo Worker, antes do lote. Com isso, o estado salvo no banco é recente, mas a comparação temporal continua usando um instante anterior. [Definição do relógio](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a5e58d5be18ac70da8ee4932db9111c616e8f7d8/docs/banco/AUTENTICACAO_E_PERMISSOES.md#L94-L103) · [Guarda SQL](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a5e58d5be18ac70da8ee4932db9111c616e8f7d8/docs/banco/INTEGRIDADE_E_CONCORRENCIA.md#L53-L70) · [Checker](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a5e58d5be18ac70da8ee4932db9111c616e8f7d8/docs/banco/ferramentas/ddl.mjs#L276-L288)

Exemplo conferido em SQLite em memória, com vigência até `12:00:01` UTC. O Worker captura `12:00:00` UTC e a guarda seria avaliada às `12:00:02` UTC:

| Comparação | Com a hora capturada | No instante da escrita |
| --- | ---: | ---: |
| Vigência da atribuição | verdadeira | falsa |
| Vigência da sessão | verdadeira | falsa |

Os dois testes do checker que cobrem expiração, C12f e C12g, usam prazos anteriores ao próprio `$agora`. Eles confirmam a recusa no caso já vencido e deixam sem evidência a fronteira entre a avaliação inicial e a escrita. A demonstração independente acima avalia as comparações de tempo com dados fictícios. [Cenários C12f e C12g](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a5e58d5be18ac70da8ee4932db9111c616e8f7d8/docs/banco/ferramentas/ddl.mjs#L681-L696)

## Condições para o próximo aceite

1. Ajustar a unidade de trabalho para que o fim da atribuição e a expiração da sessão sejam avaliados no instante da decisão de escrita. A guarda e a classificação devem usar a mesma referência temporal.
2. Acrescentar ao checker casos separados de atribuição e sessão válidas na checagem inicial e expiradas quando a guarda é avaliada. Em ambos, a versão do pedido segue válida e a tentativa produz zero alterações de negócio, linhas de histórico, eventos de sucesso e tarefas. Incluir o controle positivo com a autorização ainda vigente.
3. Reexecutar os dois comandos no novo SHA e manter o ensaio de D1 de G-D1-01 e G-D1-03 no P1. A conclusão da arquitetura depende também da comparação com as demais propostas e do aceite do responsável. As demais ressalvas da auditoria original, inclusive N-01 e a rastreabilidade de C3, seguem registradas no parecer de origem. [Auditoria inicial](PARECER_P0.md) · [Plano de implementação](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a5e58d5be18ac70da8ee4932db9111c616e8f7d8/docs/banco/PLANO_IMPLEMENTACAO.md)
