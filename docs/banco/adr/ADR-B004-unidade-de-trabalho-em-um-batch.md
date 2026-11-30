# ADR-B004 — Toda alteração num único batch, com marca de execução, autorização e pré-condição em SQL

| Campo | Conteúdo |
|---|---|
| Data e estado | 12/11/2026; PROPOSTO. Revisto em 15/11/2026 (mandato 01 da P0, achado B-01) e de novo em 15/11/2026 (mandato 02 da P0, vigência no instante da decisão); PROPOSTO até as provas do P1 (D-039, 16/11/2026); **APROVADO pela D-041 em 17/11/2026** |

## 1. Contexto

O legado recusa a alteração quando a auditoria não grava (decisão de 20/10/2026), mas no Sheets isso não é atômico: a auditoria pode ter sido gravada e a alteração falhar depois, ou o contrário. O D1 não oferece transação interativa a partir do Worker (BEGIN, ler, decidir, COMMIT). A documentação diz que um `batch()` é uma transação, com uma redação que também o descreve como execução sequencial, o que deixa dúvida sobre o desfazer ([INTEGRIDADE_E_CONCORRENCIA.md](../INTEGRIDADE_E_CONCORRENCIA.md), seção 2).

## 2. Problema

Como garantir que uma alteração, a sua linha do tempo, o seu evento de auditoria e as tarefas que ela gera sejam gravados juntos ou não sejam gravados, que só sejam gravados se quem pede tem autorização no momento da escrita (inclusive quanto a prazos que vencem entre a conferência do Worker e o batch), que repetir a mesma ação não reaplique nada e que uma versão superada nunca sobrescreva outra.

## 3. Alternativas avaliadas

| Alternativa | Avaliação |
|---|---|
| Várias chamadas ao banco por operação, com compensação em caso de falha | volta ao problema do legado: estado parcial visível entre as chamadas |
| `exec()` com várias instruções | para no primeiro erro e não declara transação; a documentação o reserva para manutenção |
| Um batch em que a primeira instrução grava o evento de auditoria e as seguintes dependem dele | o cenário C1c mostrou que a repetição reaplica a alteração, porque as instruções seguintes encontram o evento da primeira execução |
| Um batch com marca de execução em que a autorização fica só no Worker, conferida antes do batch, e a marca só lê a pré-condição de negócio | era a versão auditada (`0bfa1b9`): uma revogação confirmada entre a conferência e o batch não impedia a escrita (achado B-01 da auditoria independente da P0; cenário C12d) |
| Um batch com marca de execução que só entra se a autorização, a pré-condição e a execução nova valem no estado da transação, com a vigência e a sessão comparadas com a hora que o Worker capturou antes do batch (`$agora`) | era a entrega `a5e58d5` (mandato 01): um prazo que vencesse entre a checagem prévia e a escrita não impedia a escrita (resíduo do B-01 apontado pela reauditoria da P0; cenário C13h) |
| Um batch com marca de execução que lê o instante da decisão no relógio do banco e uma guarda que só a admite se a autorização, a pré-condição e a execução nova valem nesse instante, no estado da transação; as seguintes dependem da marca admitida; a última a apaga | escolhida |

## 4. Decisão

Toda operação de alteração é um único `batch()` no molde da [INTEGRIDADE_E_CONCORRENCIA.md](../INTEGRIDADE_E_CONCORRENCIA.md), seção 3: a marca em `sis_execucoes_em_curso`, com o instante da decisão lido do relógio do banco (a única leitura de hora do batch); a guarda, que admite a marca só se valem, nesse instante e no estado da transação, a autorização da operação (sessão, conta, atribuição, perfil, operação e escopo, conforme a classe da operação; ACE-R09 e [AUTENTICACAO_E_PERMISSOES.md](../AUTENTICACAO_E_PERMISSOES.md), seção 3.1), a pré-condição (versão lida, estado esperado, unicidade entre tabelas) e o `execucao_id` ainda não usado; uma leitura de classificação com as mesmas condições e o mesmo instante, da qual nenhuma instrução depende; evento de auditoria, alteração, linha do tempo, alterações campo a campo e tarefas, cada uma condicionada à marca admitida e gravando o instante da decisão; retirada da marca. Início da atribuição inclusivo; fim da atribuição e expiração da sessão exclusivos. O Worker decide a resposta pela linha da classificação (admitida ou não, e por quê), nesta ordem: SUCESSO, NEGADO, repetição, chave reaproveitada ou CONFLITO, e registra a recusa com o instante da decisão. Não há leitura no meio do batch que decida a instrução seguinte. A checagem prévia do Worker serve para responder logo e achar a atribuição; ela não admite escrita.

## 5. Justificativa

- Uma pergunta ("quem pede está autorizado agora, a pré-condição vale e esta execução é nova?") é respondida uma vez, pela guarda, no estado da transação que grava e num instante só, o da decisão; a marca só existe durante o batch.
- Depois de confirmada uma revogação, nenhuma escrita com aquela atribuição passa, mesmo com a versão esperada (C12b, C12c); no mesmo estado, o molde anterior concluía o pedido (C12d). Os casos de repetição, vigência, sessão, bloqueio, perfil, outra conta, escopo e tarefas são C12e a C12l.
- Um prazo que vence entre a checagem prévia e a decisão recusa a escrita (C13a, a atribuição; C13b, a sessão, também no envio do aluno), e no instante exato do fim ou da expiração a guarda já recusa (C13c); o controle positivo no limite conclui uma vez (C13d). No mesmo estado do C13a, o molde da entrega `a5e58d5` concluía o pedido (C13h). A classificação e a recusa têm o instante que a guarda usou (C13a a C13c), a hora só é lida na primeira instrução (C13e), a marca sai no fim de todo batch e no rollback (C13f), e com o relógio real o instante é o do SQLite, em UTC e milissegundos (C13g).
- Os cenários C1a a C1d conferem os quatro casos e que nenhuma marca sobra; o C2 confere que uma instrução recusada leva o resto do batch junto (no SQLite local).
- A serialização do D1 (uma consulta por vez por banco) torna a inserção guardada segura entre duas requisições simultâneas ([INTEGRIDADE_E_CONCORRENCIA.md](../INTEGRIDADE_E_CONCORRENCIA.md), seção 4).

## 6. Consequências

- O SQL de cada operação é mais longo: toda instrução de escrita carrega a condição da marca admitida, e a guarda carrega a autorização. A marca ganhou a coluna `admitida`, e o batch, uma instrução (a guarda separada da inserção da marca).
- Cada escrita lê algumas linhas a mais: as condições de autorização são buscas por chave primária (os planos das guardas conferidos pela ferramenta), mais a classificação. A medição do pacote P1 inclui essas linhas (RI-04).
- Regras que precisam de leitura para decidir são escritas em SQL (`WHERE EXISTS`, `INSERT … SELECT … WHERE`, `UPDATE … WHERE`).
- O Worker não manda hora para o batch de alteração. `aud_eventos.ocorrido_em` é o instante da decisão nas operações da unidade de trabalho e a hora do Worker nas recusas decididas antes do batch; a ordem entre eventos é a de `seq`.
- O `execucao_id` é sorteado pela página nas ações que a rede pode repetir e pelo Worker nas rotinas.
- O efeito no Google nunca está no batch: o batch cria a tarefa, e o adaptador executa depois ([ADR-B006](ADR-B006-google-por-adaptador-e-fila.md)).

## 7. Riscos

- **O batch do D1 não desfazer as instruções anteriores quando uma falha (RI-01).** É o portão G-D1-01 do pacote P1, no D1 local e num D1 remoto descartável. Se falhar, esta decisão é refeita antes de qualquer migration.
- **Batch acima de 30 segundos ou do limite de CPU do Worker (RI-17).** A importação do Júpiter e o envio da grade continuam num batch só, que grava só o que mudou, porque o legado garante que a base nunca fica pela metade (a troca do manifesto é a ativação única). O pacote P1 mede o caso de tamanho máximo. Se não couber, a alternativa é gravar em área de preparo, em vários batches, e ativar tudo num batch final curto, o que pede tabelas de preparo e ADR. A migração vai em lotes, cada um uma unidade de trabalho.
- **Marca sobrando** depois de uma falha do D1 entre instruções: a reconciliação a registra como divergência ([INTEGRACOES_GOOGLE.md](../INTEGRACOES_GOOGLE.md), seção 8).
- **O D1 tratar diferente a leitura de classificação dentro do batch, ou não informar quantas linhas a guarda admitiu.** Faz parte do portão G-D1-01. A guarda continua valendo sem a classificação, e o número de linhas que ela mudou (0 ou 1) diz se admitiu; o que se perde é o motivo exato da recusa e o instante da decisão para registrá-la. A alternativa, registrada aqui, é classificar numa leitura logo depois do batch, sabendo que ela pode ver um estado e um instante posteriores.
- **O relógio do D1 se comportar diferente do SQLite local** (origem, resolução, `'now'` com valores diferentes dentro de uma instrução, recuo entre batches, diferença grande para a hora do Worker). Faz parte do portão G-D1-01, com o C13g e uma medição no D1 local e no descartável. A guarda não depende de o relógio ficar parado durante o batch, porque lê o instante gravado na marca; um recuo entre batches só desloca os prazos pela diferença. Se o D1 não der milissegundos ou não respeitar o formato do DDL, a instrução 1 é ajustada e registrada aqui, antes do pacote P2.

## 8. Data e estado de aprovação

Proposto em 12/11/2026, na rodada 1 da arquitetura de dados. Revisto em 15/11/2026 pelo mandato 01 da P0, depois do achado B-01 da auditoria independente (PR #15): a autorização entrou na marca, com a classificação e a recusa dentro da escrita. Revisto de novo em 15/11/2026 pelo mandato 02 da P0, depois da reauditoria: a vigência da atribuição e a expiração da sessão passaram a ser comparadas com o instante da decisão, lido do relógio do banco, o mesmo na guarda, na classificação, nas datas gravadas e na recusa. Em 16/11/2026, a decisão D-039 do repositório, tomada pelo responsável depois da revisão independente do confronto das três propostas, decidiu o conteúdo da autorização na escrita (DN-1: atribuição e sessão válidas no instante de decisão do banco, dentro da unidade de trabalho) e manteve este ADR PROPOSTO até as provas do pacote P1: o portão G-D1-01 (atomicidade do batch, leitura do estado do próprio batch e relógio do banco no D1) e o ensaio do registro da recusa e do conflito de versão dentro do batch (DN-2 e DN-3; [PLANO_IMPLEMENTACAO.md](../PLANO_IMPLEMENTACAO.md), seção 4). O ADR volta ao responsável com o resultado do P1.

Em 17/11/2026, a decisão D-041, depois das provas local e remota do P1 (55 de 55 verificações remotas e o banco descartável excluído; [P1_REMOTO.md](../ensaios/P1_REMOTO.md)), **aprovou este ADR**: batch único por alteração, autorização e pré-condição conferidas no estado da transação e no instante lido do D1, alteração e auditoria gravadas juntas, recusa e conflito de versão registrados no mesmo batch, com o mesmo instante (DN-2 e DN-3). A implementação é a do pacote P2 (mandato 08): `worker/banco/unidade.mjs` e `worker/banco/servico.mjs`, provada no D1 local por `tests/banco/unidade.test.mjs` ([P2.md](../ensaios/P2.md)).

## 9. Critérios para revisão

- O portão G-D1-01 falhar, inclusive na parte do relógio, ou o comportamento do batch mudar na documentação do D1.
- O D1 passar a oferecer transação interativa ou `RETURNING` documentado, o que simplificaria o molde.
- Uma classe de operação nova, ou uma escrita de conta de setor (DP-02), que não caiba nas condições da seção 3.1 do [AUTENTICACAO_E_PERMISSOES.md](../AUTENTICACAO_E_PERMISSOES.md).
- A medição do pacote P1 mostrar que a importação do Júpiter ou o envio da grade no tamanho máximo não cabem num batch, no tempo ou na CPU do plano escolhido (RI-17, DP-16).
