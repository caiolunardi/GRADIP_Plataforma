# T — Plano de implantação com gates independentes

| Etapa futura | Entrega necessária | Prova de saída | Autorização necessária |
|---|---|---|---|
| F0 — Auditoria do legado | extrair 100% dos contratos de versões implantadas, inclusive gerenciadores fora do Git | inventário/regras por função/planilha e oráculos revisados | acesso institucional para análise, sem dados em Git |
| F1 — Decisão sobre provedor e dados | parecer LGPD, jurisdição, DPA, custodiante, ameaça, backup e custo | decisão formal de arquitetura, gestor de dados | USP institucional |
| F2 — Modelo físico V1 | corrigir invariantes cruzados, idempotência, workflow curricular e documental, grants por domínio | migrações e testes D1 ou Postgres HML sintéticos verdes | líder técnico |
| F3 — Identidade/API | OIDC real, ACL em servidor, DTOs mínimos, CSRF e auditoria | pentest/IDOR e teste de egressos, WCAG/UX | segurança + produto |
| F4 — Integração Google sandbox | adaptadores Mail/Drive/Docs com sandbox controlada, retries, UNKNOWN/reconciliação | zero duplicação de efeitos no fault injection; recuperação | proprietário do Workspace |
| F5 — Migração sintética | fixture multi-módulo, staging, linhagem, comparações e rollback | 100% checks esperados e diffs explicados | aceite técnico |
| F6 — Homologação com dados autorizados | ensaio em HML isolada sob controle institucional, sem envio indevido | conformidade, indicadores, carga, restauração, segregação de acesso | responsável institucional + DPO |
| F7 — Piloto limitado | um módulo pouco crítico, com fallback legível | métricas operacionais, suporte, auditoria, comparação | gestor responsável |
| F8 — Migração gradual | Pessoas → configuração → formulários → currículos/grade → colação/diploma, segundo risco | corte por módulo com reconciliação | autorização específica por onda |
| F9 — Retirada do legado | arquivo histórico, desativação planejada e preservação documental | documentação final e plano de recuperação | gestão institucional |

A ordem F8 é *proposta*; pode mudar com exigências das unidades. Cada gate é independente, não automatiza o próximo. Proibir dual-write cruzada e migração “big bang”. O fato de a próxima etapa visual da plataforma estar aprovada não autoriza criar banco com alunos reais.
