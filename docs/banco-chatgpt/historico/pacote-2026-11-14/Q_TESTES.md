# Q — Evidências, execução e cobertura

## Como executar

Na pasta `docs/banco-chatgpt/`:

```bash
python tests/run_sqlite.py
```

O script usa apenas biblioteca padrão Python, banco temporário isolado e fixtures inventadas (`example.invalid`), sem conexão de rede. Aplica SQL, executa testes negativos e positivos, escreve `evidencias/sqlite-results.json` com número de sucessos/falhas e hash da baseline. Arquivos SQL não contêm ID ou e-mail institucional real. O arquivo de evidência reflete a última execução local e **não comprova pipeline de CI nem D1**.

## Casos provados no SQLite local

| Escopo | Evidências da suíte | O que NÃO provam |
|---|---|---|
| Integridade | PK/FK, índice único Nº USP, período inválido, JSON de auditoria | semântica curricular efetiva |
| Autorização | grant indevido negado, privilégio revogado antes de update | OIDC, endpoint Worker, papel de todas as operações |
| Conflito/concorrência | versão obrigatória, `UPDATE ... WHERE version=?` com duas conexões | transações sob carga D1 remota |
| Auditoria | INSERT/UPDATE gera evento; rejeição não gera; proteção contra update/delete comum | prova WORM, assinaturas, completude de eventos |
| Idempotência | `(conta,operação,chave)` único; hash de payload gravado | resposta HTTP igual, retry de MailApp/Drive |
| Documentos | arquivo e pasta de pessoa referenciados; FK evita órfãos | titularidade real do Drive e não violação cruzada |
| Extensão | tabelas extras, reservas sobrepostas bloqueadas, evento do módulo | controle de todas rotas do novo módulo |
| Evolução | coluna adicionada; reconstrução de tabela-folha; `foreign_key_check` | compatibilidade D1/DDL online e rebuild de tabelas-pai |
| Migração | constraint de linhagem e batch, zero fontes reais | mapeamento completo de 11 sistemas e alta fidelidade de dados |

## Resultado local (corte 14/11/2026)

Ver `evidencias/sqlite-results.json` para contagem real, versão SQLite e hashes; o número não é um resultado “inventado”.  **Nenhum teste D1 local/remoto, Cloudflare Worker, Drive, e-mail ou arquivo acadêmico real foi feito.**

## Gates para ampliação obrigatória

1. Adicionar testes de todas as exceções de regras funcionais por módulo; matriz com fixtures exportadas **fictícias e revisadas**.
2. Testar contratos Worker por contas simuladas, proprietário incorreto, grant revogado, mudança de unidade, egressos, CSRF, XSS, SQL injection e não vazamento PII.
3. Testar transações de envio com múltiplos itens, falha parcial de evento, pressão concorrente e leitura gravada no D1.
4. Testar filas: lease vencida, executor duplicado, reprocessamento com timeout depois de enviar e-mail, estado UNKNOWN e reanexação de documento já criado.
5. Testar migração: hashes, schema drift, reconciliador, duplicate number USP, colação diversa na mesma pasta, J/K de habilitações, replay e rollback.
6. Comparar custo por `meta.rows_read`/`rows_written` no D1 e CPU Workers, sempre em laboratório sem dados pessoais.
7. Validar Backup/Time Travel com restore em base vazia, sem confundir “recurso disponível” com “restauração testada”.
