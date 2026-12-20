# L — Google Workspace: integrações recuperáveis

## Serviços existentes que não devem ser confundidos com SQL

O legado invoca `SpreadsheetApp`, `DriveApp`, `MailApp`, gera Docs e analisa PDF de histórico; a plataforma nova é uma SPA em Workers. `google.script.run` não funciona nela. A arquitetura mantém um executor/serviço auxiliar Google com credenciais e autorizações institucionais próprias; o Worker transmite **uma intenção autorizada**, não credenciais OAuth permanentes do aluno.

## Contrato de job (candidato)

| Campo | Regra |
|---|---|
| `job.id`, `kind`, `target`, `created_at` | Identidade estável e um alvo por job |
| `external_idempotency_key` | Única por efeito; persistida antes de tocar Google |
| `state` | PENDING → LEASED → DONE; falha → RETRY/DEAD; incerteza exige reconciliação específica |
| `lease_token`, `lease_until` | Claim temporário; completar somente com o mesmo token, protegendo trabalhador atrasado |
| `attempt` | Número, início/fim, resultado sanitizado; não registrar payload pessoal |
| `external_object_ref` | Comprovante da operação fora do SQL, associado à pasta/arquivo/correio |

**Problema conhecido:** `integration_job` não contém campos específicos para `resultExternalId`, estado UNKNOWN, heartbeat, schedule/backoff ou comando de compensação. Estes precisam entrar numa revisão física antes de Worker + Google real. O campo `notification.state='UNKNOWN'` existe como rótulo, mas não resolve sozinho e-mail duplicado.

## Fluxos por adaptador

- **Drive:** `CREATE_FOLDER_IF_MISSING(person)` com validação de raiz e ownership; `UPLOAD_VERSION(document,checksum)`; `LINK_DOCUMENT_TO_CASE` sem movimentação que apague arquivo anterior. Pasta por pessoa e referências por colação, como exige o legado.
- **Docs:** gerar a partir de template versionado com registro da versão e entrada; saída recebe `document_object`. Erro de template deixa job RETRY, não confirma geração.
- **Mail:** resultado `SENT` somente após confirmação aceita; resultado desconhecido `UNKNOWN` após timeout. Repetição só após consultar comprovante ou procedimento humano com confirmação. E-mails reais proibidos em homologação sintética sem caixa controlada.
- **Júpiter/importação:** ingerir snapshot bruto saneado + hash e gerar staged records; nunca sobrescrever currículo publicado sem revisão semântica.
- **Sheets legado:** leitura de snapshot/export, sem escrita dual espontânea; durante migração, uma fonte primária por módulo e janela de virada controlada.

## Segurança e continuidade

Credenciais gerenciadas pela USP em ambiente aprovado; autenticação mútua Worker↔executor, nonce, assinatura, expiração, proteção replay, whitelist de tarefas, throttling e kill switch. Restringir o escopo Google no projeto e proibir IDs reais/URLs privadas no Git e nos logs. Documentar falha do executor, quota, tentativa manual e plano de recuperação. Nenhum endpoint foi implementado ou chamado.
