# ADR-B007 — O DDL anotado é a fonte; dicionário e diagramas são gerados e conferidos por ferramenta

| Campo | Conteúdo |
|---|---|
| Data e estado | 12/11/2026; PROPOSTO |

## 1. Contexto

O mandato (seção 6) exige que cada tabela tenha finalidade, colunas, tipos, nulabilidade, chaves, índices, restrições, cardinalidade, política de alteração e exclusão, classificação, retenção, origem, consumidores e migrations, e que código, esquema e documentação evoluam juntos, com detecção automática de divergência e sem burocracia injustificada. No legado, a documentação é escrita à mão em cada sistema, e o modelo de dados de uma planilha pode divergir do código que a lê.

## 2. Problema

Onde fica a verdade sobre o esquema, e como impedir que o dicionário, os diagramas e o texto digam uma coisa enquanto o esquema diz outra.

## 3. Alternativas avaliadas

| Alternativa | Avaliação |
|---|---|
| Dicionário escrito à mão ao lado do DDL | diverge na primeira mudança esquecida |
| Esquema gerado a partir de um modelo (ORM ou ferramenta visual) | o modelo vira a fonte, longe do SQL que o D1 executa; as convenções próprias do D1 (sem `RETURNING`, reconstrução de tabela) ficam escondidas |
| Comentários no banco | o SQLite não guarda comentário de coluna consultável |
| DDL com anotações obrigatórias em comentário, ferramenta que gera o dicionário e os diagramas e recusa o que não estiver anotado | escolhida |

## 4. Decisão

O DDL anotado (`docs/banco/ddl/proposta/` até o pacote P2; depois, o DDL anotado ao lado de `migrations/`) é a fonte. Toda tabela tem `@dominio`, `@modulo`, `@finalidade`, `@classe`, `@retencao`, `@origem`, `@consumidores`, `@alteracao` e `@exclusao`; toda coluna tem a classe e a descrição ([MODELO_LOGICO.md](../MODELO_LOGICO.md), seção 2.11). A ferramenta [ddl.mjs](../ferramentas/ddl.mjs) carrega o DDL num SQLite temporário em memória, confere as convenções, as dependências, a documentação e os cenários, gera o [DICIONARIO_DE_DADOS.md](../DICIONARIO_DE_DADOS.md) e os [diagramas](../diagramas/README.md), e confere que os arquivos no Git estão em dia. O texto explicativo (arquitetura, regras, fichas) continua escrito por pessoas.

## 5. Justificativa

- Uma tabela sem documentação não passa pela ferramenta, o que responde ao critério de reprovação "haja tabelas sem documentação" (mandato, seção 15).
- O dicionário e os diagramas não podem contradizer o esquema, porque saem dele.
- A ferramenta não depende de rede, conta nem banco: roda em qualquer máquina com Node.js 22.

## 6. Consequências

- Dicionário e diagramas nunca são editados à mão.
- A partir do pacote P2, a ferramenta ganha duas conferências: migrations contra o DDL e banco real contra as migrations ([GOVERNANCA.md](../GOVERNANCA.md), seção 5).
- A ferramenta é código do repositório e muda por PR, como o resto.

## 7. Riscos

- **SQLite local não é o D1.** O que só o D1 responde fica nos portões do pacote P1 ([INTEGRIDADE_E_CONCORRENCIA.md](../INTEGRIDADE_E_CONCORRENCIA.md), seção 12).
- **Anotação correta na forma e errada no conteúdo.** A ferramenta confere que a anotação existe, não que é verdadeira; isso continua sendo revisão.
- **`node:sqlite` ainda é experimental** no Node.js 22; uma mudança na interface exigiria ajuste na ferramenta.

## 8. Data e estado de aprovação

Proposto em 12/11/2026, na rodada 1 da arquitetura de dados. Aguarda a auditoria independente e a aprovação do responsável (pacote P0).

## 9. Critérios para revisão

- As migrations passarem a ser a única fonte prática (por exemplo, se o DDL anotado divergir delas com frequência), caso em que as anotações passariam para as migrations.
- A ferramenta ficar lenta ou difícil de manter para o tamanho do esquema.
