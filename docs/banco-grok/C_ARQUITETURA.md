# C — Arquitetura da solução de dados

> Fases 4–7. Arquitetura proposta de forma independente, compatível com as decisões aprovadas do alvo (D-004, D-010, D-012, D-013) e sem depender de provedor específico (comparativo de provedores em `I_INTEGRACOES_MIGRACAO.md` §5).

## 1. Visão geral

```mermaid
flowchart LR
  A[Navegador — Portal do Aluno] -->|HTTPS + cookie de sessão| W[Worker API]
  S[Navegador — Portal dos Servidores] -->|HTTPS + cookie de sessão| W
  W -->|OIDC: valida id_token Google| G[(Google Identity)]
  W -->|batch atômico| DB[(Banco relacional — D1 ou Postgres)]
  AS[Apps Script executor] -->|pull autenticado /int/jobs| W
  AS --> WS[(Drive · Gmail · Docs)]
  J[Cron do Worker] -->|selagem de auditoria · reconciliação · expiração de lease| DB
```

- **Worker API** (novo, separado dos Workers de assets estáticos de D-012/D-014): único ponto que fala com o banco.
- **Banco**: fonte da verdade de pedidos, cadastro, acesso e auditoria. Planilhas deixam de ser escritas pelo novo sistema; podem receber **exportações** somente leitura durante a transição.
- **Apps Script** (D-004): executor assíncrono de e-mail, documentos e Drive. Não acessa o banco diretamente; puxa tarefas por endpoint autenticado e devolve o resultado.

## 2. Camadas do Worker

1. **Autenticação**: valida `id_token` Google (assinatura JWKS, `iss`, `aud`, `exp`, `email_verified`, `hd` quando exigido), resolve `GOOGLE_SUB`/e-mail → `pes_identificador` (`uso_login=1`) → pessoa; cria `ace_sessao` (guarda só hash do identificador da sessão).
2. **Autorização**: `pode(pessoa, recurso, operacao, escopo)` consulta `ace_atribuicao` vigente → `ace_papel_permissao` → `ace_permissao`. **Negação por padrão** (ACE-06 proposto). Escopo por unidade e por tipo de solicitação.
3. **Serviço de domínio**: valida regras (janela aberta, transição permitida, limites do tipo) e monta a lista de comandos SQL.
4. **Unidade atômica**: um único `batch()` contendo: asserções de versão/estado, mudanças de negócio, histórico, evento e alterações de auditoria, jobs de integração e registro de idempotência. Ou tudo, ou nada.
5. **Resposta**: devolvida e gravada em `sys_idempotencia` dentro do mesmo batch.

## 3. Padrão de escrita (exemplo: concluir pedido)

```sql
-- 1) asserção: versão esperada (aborta o batch se não bater)
INSERT INTO sys_assercao(ok, codigo) SELECT
  (SELECT count(*) FROM sol_solicitacao WHERE id=:id AND versao=:v)=1, 'CONFLITO_VERSAO';
-- 2) negócio (trigger confere transição cadastrada)
UPDATE sol_solicitacao SET estado_codigo='CONCLUIDO', versao=versao+1, atualizado_em=:agora, concluido_em=:agora
 WHERE id=:id AND versao=:v;
INSERT INTO sol_historico_estado(...) VALUES (...);
-- 3) auditoria
INSERT INTO aud_evento(...) VALUES (...);  INSERT INTO aud_alteracao(...) VALUES (...);
-- 4) integração (outbox)
INSERT INTO int_job(tipo, chave_idempotencia, payload_json, ...) VALUES ('EMAIL_CONCLUSAO', :chave, ...);
-- 5) idempotência
INSERT INTO sys_idempotencia(escopo, chave, hash_requisicao, resposta_json, ...) VALUES (...);
```

`sys_assercao` é uma **visão** com gatilho `INSTEAD OF INSERT` que executa `RAISE(ABORT, 'ASSERCAO_FALHOU')` quando `ok <> 1` — não deixa linha residual e funciona igual no D1 (SQLite) e, no Postgres, é substituída por função `PERFORM assert_…()`/`RAISE EXCEPTION`. Verificado em G (V-ATO, V-CONC).

## 4. Auditoria

- **Síncrona e atômica**: `aud_evento` + `aud_alteracao` no mesmo batch da mudança (AUD-01). Falha de auditoria ⇒ nada muda.
- **Encadeamento assíncrono**: o hash encadeado (AUD-03) é calculado por um cron que lê eventos sem selo em ordem (`criado_em`, `id`) e grava `aud_selo(seq, evento_id, hash_anterior, hash)`. `seq` único; `aud_selo` append-only. Isso evita que todo pedido dispute a "última linha" da cadeia — o gargalo do legado (`ScriptLock` + propriedade `AUDITORIA_ULTIMO_EVENTO`).
- **Leituras**: eventos de leitura sensível (ex.: abrir ficha) gravados fora do batch crítico, com melhor esforço (AUD-05).
- **Minimização**: `aud_alteracao` grava antes/depois para campos ≤ nível 2; nível 3–4 grava apenas `sha256` dos valores (AUD-07).

## 5. Integração com Google Workspace

Ver `I_INTEGRACOES_MIGRACAO.md`. Resumo: **outbox** (`int_job`) inserido no mesmo batch; Apps Script puxa com `lease`, executa, devolve resultado idempotente; reconciliação periódica compara estado esperado × Drive/Gmail.

## 6. Ambientes

| Ambiente | Banco | Dados | Observação |
|---|---|---|---|
| Local | SQLite (arquivo) / Miniflare | sintéticos | usado nas verificações G |
| Homologação | instância separada | sintéticos ou anonimizados | exige autorização do responsável (não criado aqui) |
| Produção | instância separada | reais | exige decisão P-03 e autorização formal |

`sys_recurso_externo` guarda as chaves lógicas (`PASTA_RAIZ_ALUNOS`…) com o ID real **somente no banco do ambiente**, nunca no Git.

## 7. Extensibilidade

Novo módulo de pedido = linhas em `sol_tipo`, `sol_estado`, `sol_transicao`, `ace_permissao`, `aud_dicionario_evento`, `per_janela` + (opcional) uma tabela `sol_det_<modulo>` 1:1. Nenhuma alteração no DDL do núcleo. Provado em `J_EXTENSIBILIDADE.md` com hash do esquema do núcleo antes/depois.

## 8. Portabilidade SQLite ⇄ PostgreSQL

| Recurso | SQLite/D1 | PostgreSQL |
|---|---|---|
| UUID | `TEXT` gerado no Worker | `uuid` ou `text` |
| Datas | `TEXT` ISO 8601 + CHECK de formato | `timestamptz` |
| Booleano | `INTEGER CHECK (x IN (0,1))` | `boolean` |
| Índice parcial | suportado | suportado |
| Append-only | trigger `RAISE(ABORT)` | trigger `RAISE EXCEPTION` ou `REVOKE UPDATE, DELETE` |
| Asserção | visão + `INSTEAD OF` | função `plpgsql` |
| JSON | `TEXT` + `json_valid()` | `jsonb` |
| Transação | `batch()` (D1) / `BEGIN…COMMIT` | `BEGIN…COMMIT` |
| RLS | inexistente — autorização no Worker | disponível, mas autorização continua no backend (D-013) |
