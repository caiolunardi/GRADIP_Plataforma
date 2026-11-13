# G — Verificações com SQLite local e D1 local (dados sintéticos)

> Fase 6. Tudo executado no box, com **dados sintéticos** (domínio `exemplo.invalid`) e, num caso, com os CSV **fictícios** já versionados no legado. Nenhum banco D1/Supabase real, nenhuma planilha real, nenhum recurso Cloudflare criado. O D1 "local" é o simulador Miniflare/workerd rodando em arquivo temporário do box.

## 1. Como reproduzir

```bash
cd docs/banco-grok/G_verificacao
python3 verificar.py                       # 51 casos -> saida_verificacao.txt, resultado.json
# D1 local (opcional; requer Node 20+):
(mkdir -p /tmp/d1mf4 && cd /tmp/d1mf4 && npm init -y && npm i miniflare@4)   # se o npm bloquear o postinstall do workerd: npm install-scripts approve workerd && npm rebuild workerd
python3 exportar_plano_d1.py /tmp/plano.json
MINIFLARE=/tmp/d1mf4/node_modules/miniflare/dist/src/index.js node d1_miniflare.mjs /tmp/plano.json
# Comparativo (Fase 8; lê a branch do Claude sem alterá-la):
# git archive origin/claude/arquitetura-banco-rodada-1 docs/banco | tar -x -C /tmp/claude
# python3 comparativo_claude_exportar.py /tmp/claude/docs/banco/ddl/proposta /tmp/plano_claude.json
# MINIFLARE=... node comparativo_claude_d1.mjs /tmp/plano_claude.json   # 8 casos -> saida_comparativo_claude_d1.txt
```

| Arquivo | Papel |
|---|---|
| `lib.py` | cria o banco a partir de `F_DDL/`, emula `batch()` do D1 (transação; parâmetros fixados antes), **emula o limite de 50 bytes de LIKE/GLOB do D1** |
| `servico.py` | camada de serviço de referência (o que o Worker fará): submeter, transicionar, executor de jobs, selagem e verificação da cadeia |
| `dados_sinteticos.py` | gerador determinístico (semente 20261113): 4 unidades, 3 semestres, 3 habilitações, 20 disciplinas, 6 servidores com papéis, N alunos |
| `verificar.py` | 51 casos em 11 categorias |
| `exportar_plano_d1.py` + `d1_miniflare.mjs` | reexecuta DDL e **batches reais gerados pelo serviço** no D1 local |
| `comparativo_claude_exportar.py` + `comparativo_claude_d1.mjs` | Fase 8: carrega o DDL do Claude (extração temporária, não versionada aqui) e o padrão de unidade de trabalho dele no D1 local (ver K) |
| `saida_verificacao.txt`, `resultado.json`, `saida_d1_miniflare.txt` | **saídas reais** da última execução, commitadas |

## 2. Resultado (execução de 13/11/2026, ~09:38 BRT)

**SQLite 3.46.1 / Python 3.13.5: 51/51 PASS.** Três execuções extras consecutivas antes da inclusão do V-INT-09: 3/3 com saída 0 (sem instabilidade nos testes de concorrência).

| Categoria | Casos | Resultado | O que prova |
|---|---|---|---|
| integridade | 9 | 9/9 | FK/CHECK/UNIQUE; nº USP numérico; e-mail normalizado; identificador vigente único com histórico; janelas válidas e sem sobreposição; código de disciplina único entre não substituídas; formato de semestre/protocolo; padrões ≤ 50 bytes |
| relacionamentos | 4 | 4/4 | FK composta tipo×estado; fluxo de pedido com itens (inclui disciplina fora do cadastro); visão de pendências; visões de grade pública e de conflitos |
| negativos | 15 | 15/15 | transição não cadastrada; motivo obrigatório; estado inicial; limite de itens; duplicata; append-only; DELETE proibido; versão obrigatória; ruleset imutável e único ATIVO; grade publicada imutável; prática sem horário; documento inválido; decisão humana na colação; selo fora de ordem; comentário INTERNO de aluno; papel inexistente; campos imutáveis; transição de job |
| rollback | 4 | 4/4 | falha **na auditoria** desfaz a mudança (corrige o limite declarado do legado); asserção aborta sem resíduo; falha no último comando desfaz tudo; `sys_assercao` nunca persiste linha |
| idempotência | 4 | 4/4 | mesma chave → mesma resposta, sem 2º pedido; corpo diferente → erro; job único; conclusão de job repetida; transição repetida |
| segurança | 6 | 6/6 | negação por padrão; leitor não trata; escopo por tipo; **revogação imediata** (autorização avaliada dentro do batch); titularidade em `*_propria`; vigência; política CONFIRMAR |
| auditoria | 3 | 3/3 | 1 evento por mudança (15/15); selagem em 2 lotes (7+13) e verificação sem divergência; adulteração com gatilho removido **detectada** (selo 3) |
| concorrência | 3 | 3/3 | 2 sessões, mesma versão → `['CONFLITO_VERSAO','OK']`; 8 threads × 50 → protocolos 1..400 contíguos, 0 erros (0,31 s); 4 executores × 200 jobs → 0 reservas duplicadas, 1 tentativa por job |
| extensibilidade | 1 | 1/1 | ver J: hash do núcleo idêntico antes/depois; 2 objetos novos; ciclo de vida completo do tipo fictício |
| migração | 1 | 1/1 | CSV fictício de Habilitações: 12 linhas, 11 importáveis, 1 divergência `VALOR_DESCONHECIDO` (situação sem mapeamento aprovado) → aplicar o lote **bloqueado** |
| desempenho | 1 | 1/1 | ver §4 |

**D1 local (Miniflare 4.20260730.0/workerd): 12/12 PASS** (execução de 13/11/2026 09:39 BRT; rodadas anteriores: 6/10 e 10/10, ver §3) — DDL de 471 instruções aplicado (76 tabelas, 156 gatilhos, 5 visões, 27 índices); `PRAGMA foreign_keys` = 1; submissão e transição reais em um `batch()`; asserção com mensagem `CONFLITO_VERSAO` propagada e **sem resíduo**; atomicidade com FK violada na 2ª instrução; gatilhos append-only/DELETE/versão; `json_each` em gatilho; transição inválida; D1-11 reservar + concluir job do executor (batches reais); D1-12 `rows_read` de consultas típicas (fila e visão de pendências).

## 3. Falhas encontradas e corrigidas durante a fase (registro honesto)

| Execução | Falha | Causa | Correção |
|---|---|---|---|
| Python, 1ª | V-INT-06 | **erro do teste**: datas escolhidas sobrepunham a janela da semente, e o gatilho anti-sobreposição dispara antes do CHECK | datas do teste movidas para 2031 |
| Python, 1ª | V-CONC-01 obtinha `NAO_AUTORIZADO` no perdedor | **achado de projeto**: a asserção de permissão era avaliada antes da de versão; depois que o vencedor muda o estado, a transição deixa de existir e o perdedor recebia um falso "não autorizado" | asserção de versão passou a ser a 1ª do batch (`servico.transicionar`); teste endurecido para exigir `CONFLITO_VERSAO` |
| D1 local, 1ª | D1-04 `LIKE or GLOB pattern too complex` (6/10; D1-05/08/10 falharam em cascata) | **incompatibilidade real com o D1**: o CHECK do protocolo usava padrão GLOB de 57 bytes; o D1 limita padrões LIKE/GLOB a 50 bytes (SQLite local não tem esse limite por padrão) | CHECK reescrito (33 bytes + `length/instr/substr`); `lib.conectar` passou a aplicar o mesmo limite com `setlimit`; novo caso V-INT-09 varre todos os padrões |
| D1 local | `sqlite_version()` bloqueada | o D1 não autoriza essa função | apenas diagnóstico; nenhum uso no modelo |

## 4. Custo medido por operação (insumo para a análise de cotas, I §5)

| Medida | SQLite local (1000 submissões, 500 transições) | D1 local (Miniflare, `meta`) |
|---|---|---|
| Linhas de tabela inseridas por submissão (1 disciplina) | 8 (+1 upsert de sequência a cada novo tipo/semestre) | — |
| `rows_written` por submissão | — | **31** (inclui escritas de índice) |
| `rows_read` por submissão | — | 21 |
| Linhas inseridas por transição | 5 (+1 UPDATE) | — |
| `rows_written` por transição | — | **20** |
| `rows_read` por transição | — | 21 |
| `rows_written` / `rows_read` reservar job (executor) | — | 5 / 5 |
| `rows_written` / `rows_read` concluir job (executor) | — | 11 / 12 |
| `rows_read` fila (até 50 pendentes, índice) | — | 0 (nenhum pendente no momento; consulta usa índice) |
| `rows_read` visão de pendências (base com 1 pedido) | — | 35 (cresce com o nº de pedidos pendentes) |
| `rows_written` da semente sintética | — | 416 |
| Tempo médio / p95 por submissão | 0,48 ms / 0,66 ms | — (simulador; latência de rede do D1 real não medida) |
| Tempo médio / p95 por transição | 0,35 ms / 0,45 ms | — |
| Consulta de pendências | 0,34 ms; fila usa `ix_sol_solicitacao_fila` | — |
| Tamanho do arquivo (1000 pedidos + 500 transições + semente de 1000 alunos) | 6.436 KiB (com WAL) | — |

Os tempos locais **não** representam latência do D1 real (rede + replicação); servem para mostrar que gatilhos e asserções não são gargalo. A projeção de cota usa `rows_written`/`rows_read` do Miniflare, que segue a contabilidade do D1, mas **deve ser reconferida em homologação autorizada**.

## 5. Limites desta verificação

- Concorrência real do D1 (escritor único por banco, filas de requisição) **não** é reproduzida pelo SQLite com threads; o teste prova a correção lógica (versão, sequência, lease), não a vazão.
- O serviço Python é referência; o Worker real precisa reproduzir a **mesma ordem de asserções** e os mesmos batches (os batches do D1-04/05 vieram dele).
- OIDC, cookies e rede não foram testados (sem credenciais; proibido criar).
- PostgreSQL não foi executado; portabilidade é analítica (C §8).
