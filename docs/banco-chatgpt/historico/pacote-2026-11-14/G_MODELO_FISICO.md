# G — SQL, ordem de execução e classificação de prova

A DDL candidata reside em `sql/`. Todos os comandos são de laboratório; **não executar em banco institucional sem homologação**.

| Arquivo | Responsabilidade | Evidência |
|---|---|---|
| `001_baseline.sql` | 37 tabelas `STRICT` + índices + triggers de autorização, versão e auditoria | suíte SQLite sintética |
| `002_schema_evolution.sql` | expansão de coluna compatível, sem perda de dados | suíte SQLite sintética |
| `003_extension_spacestudy.sql` | extensão não acadêmica fictícia de reserva de salas de estudo com RBAC e conflito | suíte SQLite sintética |
| `004_rebuild_schema.sql` | reconstrução segura de tabela-folha `person_email`, restabelecendo FKs e índices | suíte SQLite sintética |

**Dependências:** execute `001`, depois `002` e `003` conforme o teste; `004` em base cópia validada. Um deploy real deve usar `schema_migrations` com hash, upgrade sem reconciliação automática e cópia de recuperação. Não declarar compatibilidade D1, pois Wrangler e executor D1 não estavam disponíveis para prova.

## Revisões que faltam antes do primeiro ambiente hospedado

Adicionar triggers de consistência de subtipo e janela, histórico completo para ofertas, IDs/códigos de turma, índices parciais de `document_relation`, constraints de escala do prazo de encerramento, grant por operação nos demais módulos e captura de mudanças sensíveis sem PII nos logs. Revogar o acesso SQL direto da aplicação ao armazenamento de auditoria deve ser obrigatório conforme a plataforma escolhida; D1 não fornece esse isolamento físico por comando no mesmo banco sem arquitetura complementar.

SQLite `STRICT` permite `TEXT`, `INTEGER`, `REAL`, `BLOB`, `ANY`; a base usa texto ISO/RFC3339 para data/hora. Precisam ser definidos timezone de armazenamento (UTC), comparação e relógio confiável do servidor; `CURRENT_TIMESTAMP` do SQLite usa UTC no formato sem sufixo. Datas institucionais devem ser calculadas em `America/Sao_Paulo` nas políticas, não em JavaScript do navegador.
