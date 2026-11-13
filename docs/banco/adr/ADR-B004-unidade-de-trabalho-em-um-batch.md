# ADR-B004 — Toda alteração num único batch, com marca de execução e pré-condição em SQL

| Campo | Conteúdo |
|---|---|
| Data e estado | 12/11/2026; PROPOSTO |

## 1. Contexto

O legado recusa a alteração quando a auditoria não grava (decisão de 20/10/2026), mas no Sheets isso não é atômico: a auditoria pode ter sido gravada e a alteração falhar depois, ou o contrário. O D1 não oferece transação interativa a partir do Worker (BEGIN, ler, decidir, COMMIT). A documentação diz que um `batch()` é uma transação, com uma redação que também o descreve como execução sequencial, o que deixa dúvida sobre o desfazer ([INTEGRIDADE_E_CONCORRENCIA.md](../INTEGRIDADE_E_CONCORRENCIA.md), seção 2).

## 2. Problema

Como garantir que uma alteração, a sua linha do tempo, o seu evento de auditoria e as tarefas que ela gera sejam gravados juntos ou não sejam gravados, que repetir a mesma ação não reaplique nada e que uma versão superada nunca sobrescreva outra.

## 3. Alternativas avaliadas

| Alternativa | Avaliação |
|---|---|
| Várias chamadas ao banco por operação, com compensação em caso de falha | volta ao problema do legado: estado parcial visível entre as chamadas |
| `exec()` com várias instruções | para no primeiro erro e não declara transação; a documentação o reserva para manutenção |
| Um batch em que a primeira instrução grava o evento de auditoria e as seguintes dependem dele | o cenário C1c mostrou que a repetição reaplica a alteração, porque as instruções seguintes encontram o evento da primeira execução |
| Um batch com marca de execução: a primeira instrução cria a marca só se a pré-condição vale e a execução é nova; as seguintes dependem da marca; a última a apaga | escolhida |

## 4. Decisão

Toda operação de alteração é um único `batch()` no molde da [INTEGRIDADE_E_CONCORRENCIA.md](../INTEGRIDADE_E_CONCORRENCIA.md), seção 3: marca em `sis_execucoes_em_curso` com a pré-condição (versão lida, estado esperado, unicidade entre tabelas) e o `execucao_id` ainda não usado; evento de auditoria, alteração, linha do tempo, alterações campo a campo e tarefas, cada uma condicionada à marca; retirada da marca. O Worker decide a resposta pelo número de linhas da primeira instrução (sucesso, repetição, chave reaproveitada ou CONFLITO). Não há leitura no meio do batch que decida a instrução seguinte.

## 5. Justificativa

- Uma pergunta ("a pré-condição vale e esta execução é nova?") é respondida uma vez, na primeira instrução; a marca só existe durante o batch.
- Os cenários C1a a C1d conferem os quatro casos e que nenhuma marca sobra; o C2 confere que uma instrução recusada leva o resto do batch junto (no SQLite local).
- A serialização do D1 (uma consulta por vez por banco) torna a inserção guardada segura entre duas requisições simultâneas ([INTEGRIDADE_E_CONCORRENCIA.md](../INTEGRIDADE_E_CONCORRENCIA.md), seção 4).

## 6. Consequências

- O SQL de cada operação é mais longo: toda instrução carrega a condição da marca.
- Regras que precisam de leitura para decidir são escritas em SQL (`WHERE EXISTS`, `INSERT … SELECT … WHERE`).
- O `execucao_id` é sorteado pela página nas ações que a rede pode repetir e pelo Worker nas rotinas.
- O efeito no Google nunca está no batch: o batch cria a tarefa, e o adaptador executa depois ([ADR-B006](ADR-B006-google-por-adaptador-e-fila.md)).

## 7. Riscos

- **O batch do D1 não desfazer as instruções anteriores quando uma falha (RI-01).** É o portão G-D1-01 do pacote P1, no D1 local e num D1 remoto descartável. Se falhar, esta decisão é refeita antes de qualquer migration.
- **Batch acima de 30 segundos ou do limite de CPU do Worker (RI-17).** A importação do Júpiter e o envio da grade continuam num batch só, que grava só o que mudou, porque o legado garante que a base nunca fica pela metade (a troca do manifesto é a ativação única). O pacote P1 mede o caso de tamanho máximo. Se não couber, a alternativa é gravar em área de preparo, em vários batches, e ativar tudo num batch final curto, o que pede tabelas de preparo e ADR. A migração vai em lotes, cada um uma unidade de trabalho.
- **Marca sobrando** depois de uma falha do D1 entre instruções: a reconciliação a registra como divergência ([INTEGRACOES_GOOGLE.md](../INTEGRACOES_GOOGLE.md), seção 8).

## 8. Data e estado de aprovação

Proposto em 12/11/2026, na rodada 1 da arquitetura de dados. Aguarda a auditoria independente e a aprovação do responsável (pacote P0), e o resultado do portão G-D1-01.

## 9. Critérios para revisão

- O portão G-D1-01 falhar ou o comportamento do batch mudar na documentação do D1.
- O D1 passar a oferecer transação interativa ou `RETURNING` documentado, o que simplificaria o molde.
- A medição do pacote P1 mostrar que a importação do Júpiter ou o envio da grade no tamanho máximo não cabem num batch, no tempo ou na CPU do plano escolhido (RI-17, DP-16).
