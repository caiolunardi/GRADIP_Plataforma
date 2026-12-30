# K — Auditoria transversal e governança

## Contrato mínimo de evento

Cada evento contém `eventId`, `occurredAt` (UTC), `actorAccountId`, concessão comprovada, `correlationId`, `entityType`, `entityId`, operação, estado anterior/posterior **redigido conforme política de minimização**, resultado e motivo de negativa. A tabela `security_audit_event` provê apenas parte: autor, grant, objeto, correlação e resumos de status/versão do pedido. O histórico funcional separado (`request_history`) representa transições de estado. Auditoria **não deve virar cópia de RG, histórico escolar, observação íntima ou documento**.

## Trilhas por processo

- Abertura e trancamentos: recebimento, correção, decisão, reabertura, observação, recusa, notificação, falha e reconciliação.
- Pessoas: pesquisa/exportação conforme política; criação, correção de e-mail/identificador e decisão da fila de cadastros.
- Diplomas: arquivo enviado, versão substituída, conferência, etapa mudada, histórico analisado, geração de certificados/ofícios, exclusão lógica.
- Estrutura e grade: importação, override manual, proposta, devolução, ratificação, publicação e consulta do snapshot.
- Segurança: login, acesso negado, mudança de grant, sessão invalidada, tentativa de exportação ou download não autorizado.

## Proteção da prova

Triggers locais `audit_no_update` e `audit_no_delete` bloqueiam mudanças por DML comum; não são inviolabilidade criptográfica nem proteção contra quem administra ou recria o banco. Proposta de produção: lotes de eventos exportados para armazenamento institucional imutável/append-only com digest encadeado, número de sequência, assinatura em chave fora do D1, controle de acesso e testes periódicos de verificação. Auditar também criação e revogação de concessões; esse gatilho não existe no baseline.

## Retenção, transparência e governança

O período de retenção **não foi definido**; obter tabela de temporalidade e orientação USP/LGPD por classe documental. A exclusão de dados deve ser operação de governança, preservando cadeia mínima quando legalmente exigido e protegendo PII. Definir rotinas de revisão de permissões, logs de suporte sanitizados, segregação de tarefas, acesso de auditor separado, política de exportação e procedimento de incidente.

**Lacuna bloqueadora:** o SQL de laboratório ainda não possui trilha completa de todos os domínios, garantias WORM externas, encadeamento real ou trilha de leitura. Não usar a expressão “auditoria institucional íntegra em produção”.
