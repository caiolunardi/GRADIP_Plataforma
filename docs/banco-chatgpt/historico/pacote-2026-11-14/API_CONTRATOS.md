# Contratos API → Worker → SQL (recomendação pós-confronto, sem implementação)

Os dois portais são clientes HTTP sem privilégio; rotas e handlers do protótipo visual não são endpoints operacionais. IDs e papéis enviados pelo navegador nunca conferem autoridade; resolver a pessoa por sessão OIDC no Worker.

| Rota candidata | Operação | Guarda/efetivação | Resposta |
|---|---|---|---|
| `GET /api/v1/me` | ler perfil próprio | token OIDC e vínculo válido; DTO mínimo | `200` ou `401` |
| `GET /api/v1/requests/{id}` | ler solicitação | pertencimento ou grant de leitura de unidade/tipo; projeção de colunas | `200`, `403`/`404` |
| `POST /api/v1/requests` | enviar formulário | janela ativa, itens/declarações, chave idempotente, autorização dentro da escrita | `201` protocolo persistido / `409` |
| `PATCH /api/v1/requests/{id}` | decidir/retificar | `If-Match` por versão; concessão atual na mesma transação; histórico+auditoria | `200`, `403`, `409` |
| `POST /api/v1/degree-cases/{id}/documents` | iniciar documento | vínculo da pessoa/caso e pré-avaliação de arquivo; gera intenção de upload | `202` job, não afirma arquivo recebido |
| `GET /api/v1/public/grades` | consulta pública | projeção **somente** publicada, sem CPF, pasta e notas privadas | `200` com paginação |
| `POST /api/v1/integrations/jobs/claim` | executor busca trabalhos | credencial de serviço separada; lease único | `200` jobs/lease, nenhum dado em log |
| `POST /api/v1/integrations/jobs/{id}/result` | executor confirma | lease token exato, dedupe, comprovante externo | `200`, `409` se lease expirou |

**Erros estruturados:** `AUTH_DENIED`, `IDENTITY_UNVERIFIED`, `PERIOD_CLOSED`, `STALE_VERSION`, `IDEMPOTENCY_MISMATCH`, `CONFLICT`, `INTEGRATION_PENDING`, `INTEGRATION_UNKNOWN`. Não mapear toda falha SQL para `500` genérico nem vazar SQL, PII ou IDs externos na resposta. Request `correlationId` é gerado/validado no servidor. Logs usam classe de erro e métricas, não corpo do pedido. Validação pública com regex simples não dispensa validação no Worker e constraints no banco.

**Limites:** nenhuma destas rotas existe, nenhuma validação OIDC, HTTP, Miniflare, integração Google ou política de acesso foi testada nesta rodada.
