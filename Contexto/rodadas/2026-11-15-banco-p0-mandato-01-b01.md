# Mandato 01 — P0 do banco GRADIP

**Destinatário** · Claude  
**Entrega** · Correção do B-01 na proposta de arquitetura de dados, no PR #13 em rascunho.  
**Ponto de partida auditado** · `0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9`, branch `claude/arquitetura-banco-rodada-1`. [PR #13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13)

## 1. Resultado esperado

Revise o contrato de escrita da proposta para que a concessão de acesso esteja vigente no momento em que a transação admite a alteração. A prova principal é `TRT.PEDIDO.CONCLUIR`. Depois que uma revogação for confirmada, uma tentativa de concluir um pedido ainda pendente e na versão esperada deve ser recusada e preservar os dados do pedido e os efeitos associados. A regra deve valer para o molde geral de escrita. [B-01 no parecer independente](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2cee1c858cc61d8bc0f52f6ab17bae88b6066114/docs/auditorias/banco-claude-p0-20261115/PARECER_P0.md#b-01--bloqueante-p0--concessão-de-acesso-não-participa-do-predicado-transacional-de-escrita)

Trabalhe no PR #13 com commits adicionais e confira o HEAD antes de editar. Se houver commits posteriores ao SHA auditado, examine o delta e identifique em qual versão fará a correção. O escopo desta rodada é a proposta documental e seu checker local com dados fictícios. Mantenha o PR em rascunho e as evidências da auditoria no PR #15. Provisionamento, migrations de implementação, API, deploy e operações institucionais pertencem aos respectivos pacotes, com seus aceites. [Roteiro P0](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9/docs/banco/PLANO_IMPLEMENTACAO.md#3-pacote-p0-auditoria-independente-e-aprovação)

## 2. Corrija a unidade de trabalho

1. Faça a criação da marca em `sis_execucoes_em_curso`, ou a guarda equivalente, depender da autorização efetiva na mesma unidade transacional que protege a escrita. Vincule a guarda à operação ativa, ao ator autenticado, à conta e à sessão quando aplicáveis, à atribuição vigente e ao perfil habilitado com a operação, além do escopo do recurso segundo o contrato daquele módulo. Use a conta verificada no servidor como origem da associação entre ator e atribuição.
2. Explicite quando são avaliados início, expiração, revogação e bloqueio. A autorização preliminar do Worker pode orientar a resposta da API. A decisão que admite a escrita usa o estado disponível na transação. Documente a ordem entre a confirmação da revogação e a decisão de escrita, a origem do relógio usado para vigência e a fronteira entre autenticação HTTP e controles persistidos no banco.
3. Preserve estado, versão, idempotência e atomicidade com auditoria e tarefas. Uma recusa gera zero alterações de negócio, registros de linha do tempo, eventos de sucesso ou tarefas de integração. A auditoria de recusa segue o contrato de acesso. Descreva como o Worker distingue recusa, conflito de versão e repetição, e como trata uma repetição após revogação sem revelar dados protegidos.
4. Revise os exemplos de escrita que adotam a unidade de trabalho. Aponte em uma tabela curta a autorização exigida pelas classes `PERFIL`, `CONTA_INSTITUCIONAL` e `SISTEMA` quando houver escrita. Use as regras de titularidade e escopo já propostas para cada recurso. Mantenha como pendência de negócio qualquer regra adicional que dependa de decisão do responsável.

Ajuste o [ADR-B004](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9/docs/banco/adr/ADR-B004-unidade-de-trabalho-em-um-batch.md), [Integridade e concorrência](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9/docs/banco/INTEGRIDADE_E_CONCORRENCIA.md), [Autenticação e permissões](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9/docs/banco/AUTENTICACAO_E_PERMISSOES.md), o critério correspondente no plano e os testes em [`ddl.mjs`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9/docs/banco/ferramentas/ddl.mjs). Se a solução exigir ajuste no DDL anotado, justifique o menor delta suficiente e confira os documentos gerados.

## 3. Demonstre os casos no checker

Use registros fictícios, controle o estado e a versão de cada caso e faça asserções sobre os dados gravados no SQLite do checker. Aproveite os cenários existentes onde já cobrem o critério.

| Caso | Resultado exigido |
| --- | --- |
| Conclusão autorizada | Sessão, concessão e escopo aplicáveis válidos. A conclusão altera o pedido uma vez e grava a auditoria e o histórico esperados. |
| Revogação confirmada antes da escrita | Concessão válida na verificação inicial, revogação confirmada e pedido ainda pendente na versão esperada. A escrita é recusada por autorização. Inclua um caso controlado que isole a concessão revogada com as demais pré-condições válidas. |
| Expiração, sessão encerrada e escopo divergente | Exercite separadamente a concessão expirada e a sessão encerrada. Para escopo, use uma operação em que a proposta já define restrição por recurso. Cada recusa preserva os dados do negócio. |
| Conflito, repetição e falha de uma instrução | Os casos existentes continuam demonstrando concorrência por versão, ausência de reaplicação e rollback integral em falha do lote. |

No caso de revogação, compare antes e depois o estado, a versão, o histórico, os eventos de sucesso, as marcas e as tarefas pertinentes. Use a mesma prova para demonstrar a diferença entre a versão auditada e a corrigida. Registre o controle positivo junto ao caso negativo para demonstrar que a guarda permite operações legítimas.

Rode, da raiz do repositório:

```sh
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir
```

Anexe versão de Node e SQLite, SHA testado, saída, código de retorno e resumo dos cenários e planos de consulta. Use os testes em SQLite como evidência local do autor. A reexecução independente no SHA auditado e no corrigido é o B-02 e cabe ao auditor. A prova da arquitetura no D1 pertence ao P1.

## 4. Entregue com contexto suficiente para a reauditoria

No PR #13, indique o SHA de partida e o SHA de entrega, o predicado adotado, os arquivos alterados e as evidências de cada critério. Registre as limitações que ainda dependem de prova. Atualize `Contexto/ATUAL.md` e acrescente em `Contexto/rodadas/` o registro da correção, os testes, os links e o próximo passo. Registre decisões da proposta com o estado correspondente. O aceite da P0 será registrado após revisão independente e decisão do responsável. [Governança do GRADIP](https://github.com/caiolunardi/GRADIP_Plataforma/blob/main/Contexto/DECISOES.md)
