# Matriz do confronto (mandato 03)

Uma linha por caso. Em cada proposta, o resultado e a classe da evidência. As versões são as congeladas: Claude `fb9d607` (PR #13), Grok `1e6297b` (PR #1) e GPT `c0b6e15` (PR #11). O legado é `a08959c` de `caiolunardi/Sistemas_IPUSP_GoogleScript`.

## Como ler

**Classe da evidência**

| Sigla | Significado |
|---|---|
| RE | Reexecução própria nesta rodada. Ambiente, comando, fixture e saída em [EVIDENCIAS.md](EVIDENCIAS.md); log em `evidencias/logs/`. |
| PA | Resultado publicado pelo autor e não reexecutado aqui. |
| IC | Inspeção do código ou do documento, sem execução. |
| PP | Prova pendente. A célula diz o que falta para concluir. |

**Severidade.** O critério é o mesmo para as três:

- **BLOQUEANTE (como está):** violação demonstrada de um invariante de escrita. Pode ser uma escrita que não devia acontecer, uma perda ou uma duplicação de dado. Impede adotar o desenho sem o ajuste indicado. É a mesma régua que fez do B-01 um bloqueio na auditoria da P0 ([PARECER_P0.md @ `a6e369a`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a6e369af07920bdac0a0bdb8c8e1c6241f57107e/docs/auditorias/banco-claude-p0-20261115/PARECER_P0.md), no PR #15).
- **A CORRIGIR:** resposta errada, lacuna ou custo de manutenção demonstrado, sem escrita indevida. Não impede a escolha, mas precisa de correção antes do pacote indicado.
- **OBSERVAÇÃO:** diferença de desenho, sem defeito.

Os casos comuns (CC-A a CC-D) usam o mesmo estado inicial, a mesma ação e o mesmo resultado esperado nas três propostas. Só a preparação dos dados muda, porque cada esquema tem a sua. Cada recusa determinante tem um controle positivo, isto é, a mesma operação autorizada passando antes. Os roteiros estão em `evidencias/roteiros/` (`cc_claude.mjs`, `cc_grok.py`, `cc_gpt.mjs`). Nos casos comuns e na fidelidade, eles chamam a ferramenta ou o serviço do próprio autor, nunca uma reimplementação: `ddl.mjs` do Claude (pelo `ddl_lib.mjs`, que só acrescenta exportações), `servico.py` do Grok e `service.mjs` do GPT. Em Ofícios, o módulo não existe em nenhuma proposta: as operações dele foram escritas para o ensaio sobre as funções de cada autor, e no GPT os auxiliares que o serviço não exporta foram reproduzidos com o mesmo SQL ([EVIDENCIAS.md](EVIDENCIAS.md), seção 3).

## 1. Resumo

| Grupo | Claude | Grok | GPT |
|---|---|---|---|
| Casos comuns, mesmo critério (RE) | 13 de 14; não conforme: CC-C2 | 12 de 14; não conformes: CC-A2, CC-A3 | 12 de 14; não conformes: CC-A3, CC-D1-carga |
| Bloqueantes demonstrados | nenhum | CC-A2 e CC-A3 (escrita depois de a vigência ou a sessão vencer) | CC-A3 (escrita depois de a sessão vencer) |
| Extensão por Ofícios (RE) | 5 de 5; nenhum objeto existente alterado | 5 de 5; nenhum objeto existente alterado | 5 de 6; a visão `current_grant` do núcleo é recriada; a fila comum recusa o ofício sem documento |
| Fidelidade ao legado, 12 regras (RE) | 4 fiéis, 6 previstas, 2 diferenças deliberadas | 4 fiéis, 4 divergentes, 1 prevista, 1 lacuna, 2 deliberadas | 7 fiéis, 2 divergentes, 1 lacuna, 2 deliberadas |
| Suítes do autor (RE) | `conferir` 51 verificações ok; dicionário de acordo | 51/51; D1 local 12/12 | 36/36 e 10/10 (históricas); unitário 12/12; migração 6/6; SQLite 21/21; D1 local 22/22 |
| D1 local da unidade de trabalho (RE) | 7/7 nesta rodada; DDL só carrega sem o comentário depois do `;` | 12/12 do autor | 22/22 do autor |
| D1 remoto | PP (P1) | PP (P1) | PP (P1) |

## 2. Autorização e vigência na escrita

Caso de escrita: concluir o pedido de Trancamento Total pendente, da versão 1 para a 2, pela equipe. As células trazem a resposta e o que mudou no negócio: pedido, versão, histórico, evento de sucesso, tarefa e estado transitório.

| Caso | O que se exercita | Claude `fb9d607` | Grok `1e6297b` | GPT `c0b6e15` | Severidade |
|---|---|---|---|---|---|
| CC-A0 | Controle positivo: atribuição vigente, sessão aberta, versão 1 | CONFORME. SUCESSO; PENDENTE v1 → CONCLUIDO v2; +1 evento, +1 sucesso, 0 marcas. RE | CONFORME. CONCLUIDO v2; +1 histórico, +1 evento OK, +1 tarefa EMAIL_TRANSICAO. RE | CONFORME. COMPLETED v2; +1 histórico, +1 auditoria. RE | — |
| CC-A1 | Checagem prévia passa; a atribuição é revogada antes da decisão | CONFORME. NEGADO ATRIBUICAO_REVOGADA; nada do negócio muda; recusa registrada num segundo batch. RE; também em D1 local (D1-C04) | CONFORME. NAO_AUTORIZADO no batch; nada muda; recusa sem registro. RE | CONFORME. AUTH_NOT_CURRENT no batch; nada muda; recusa sem registro. RE | — |
| CC-A2 | A atribuição vence entre a checagem prévia e a decisão (relógio real, ~1 s) | CONFORME. NEGADO ATRIBUICAO_FORA_DA_VIGENCIA; o instante da decisão vem do relógio do banco e é posterior ao fim. RE; relógio em D1 local (D1-C06); D1 remoto PP (G-D1-01) | **NÃO CONFORME.** Grava CONCLUIDO v2 depois de `valido_ate`: `SQL_AUTORIZADO` compara com o `t` do Worker (`G_verificacao/servico.py` L6–9). Controle: com `t` novo, NAO_AUTORIZADO. RE | CONFORME. AUTH_NOT_CURRENT; a visão `current_grant` usa o relógio do banco (`revisao/sql/006_integridade.sql` L41). RE | **BLOQUEANTE (Grok):** comparar com o relógio do banco, lido uma vez no batch |
| CC-A3 | A sessão expira entre a checagem prévia e a decisão | CONFORME. NEGADO SESSAO_INVALIDA; só `sessao_aberta` falsa. RE | **NÃO CONFORME.** `ace_sessao` existe, mas `servico.transicionar` não confere sessão no batch; grava. RE | **NÃO CONFORME.** Não há sessão no banco; o batch confere conta, pessoa, vínculo e grant, e a identidade vem validada de outra fronteira (`revisao/lab/service.mjs` L1 e L37). Grava. RE | **BLOQUEANTE (Grok e GPT):** conferir a sessão no batch, com o relógio do banco, ou decisão expressa de que a sessão só vale na entrada |
| CC-A4a | Perfil sem a permissão | CONFORME. NEGADO PERFIL_SEM_OPERACAO. RE | CONFORME. NAO_AUTORIZADO (leitor). RE | CONFORME. AUTH_NOT_CURRENT (grant de leitura restrita). RE | — |
| CC-A4b | Outro escopo ou outra unidade | CONFORME. NEGADO com a atribuição de outro módulo. O pedido de TRT não tem unidade: o escopo das solicitações é o módulo; o escopo por recurso existe na grade (C12j da ferramenta) e foi exercido em Ofícios (CC-E1c). RE e IC | CONFORME. Recusa com escopo de outro tipo e com escopo de unidade. RE | CONFORME. Recusa com a conta de outra unidade, informando a unidade dela e a do pedido. RE | OBSERVAÇÃO |
| CC-A5 | A operação autorizada repetida grava uma vez | CONFORME. REPETICAO com o resultado registrado; nenhuma escrita. RE; também em D1 local (D1-C03) | CONFORME. Resposta registrada (`repetida`); nenhuma escrita. RE | CONFORME. `replay`; nenhuma escrita. RE | — |

## 3. Atomicidade e auditoria

| Caso | O que se exercita | Claude | Grok | GPT | Severidade |
|---|---|---|---|---|---|
| CC-B1 | Gatilho de teste aborta a gravação do histórico depois do UPDATE do pedido e do evento de sucesso; depois, refazer | CONFORME. FALHA; pedido, histórico, sucesso, alteração e marca iguais; refazer dá SUCESSO uma vez. RE; também em D1 local (D1-C05) | CONFORME. Rollback total; refazer dá sucesso uma vez. RE; D1 local do autor (D1-06, D1-07). PA e RE | CONFORME. Rollback total; refazer dá sucesso uma vez. RE; D1 local do autor (T01, T02). RE | — |
| CC-B2 | Falha na tarefa externa ou no aviso, depois do passo de negócio | CONFORME. No aviso (`TRT.ALUNO.AVISAR`, operação própria), a última instrução falha: sem tarefa, mensagem, sucesso nem marca; refazer cria uma de cada. RE | CONFORME. Falha no `int_job` EMAIL_TRANSICAO desfaz UPDATE e histórico; refazer cria uma tarefa. RE | CONFORME. Falha no STATE_NOTICE desfaz UPDATE e histórico; refazer cria uma tarefa. RE | — |

## 4. Idempotência e concorrência

| Caso | O que se exercita | Claude | Grok | GPT | Severidade |
|---|---|---|---|---|---|
| CC-C1 | Repetir a chave de envio com os mesmos dados | CONFORME, no envio da colação: o envio do TRT não tem roteiro na ferramenta (P2). Com a mesma execução, REPETICAO sem gastar número. Com execução nova e a mesma `chave_envio`, FALHA genérica (UNIQUE) sem gastar número. Um pedido, um protocolo, um evento. RE | CONFORME. Mesma resposta (id e protocolo); um pedido, um número, um recibo, um evento. RE | CONFORME. `replay` com o mesmo id; um recibo. No laboratório, id e protocolo vêm do cliente. RE | OBSERVAÇÃO (Claude): devolver o pedido existente é contrato do serviço (SOL-R03) |
| CC-C2 | Chave reusada com dados divergentes, em sequência e em corrida | **NÃO CONFORME.** Com o mesmo `execucao_id` e outro conteúdo, a resposta é REPETICAO, com o resultado do primeiro. Com a mesma `chave_envio`, FALHA genérica. Não há escrita dupla. RE | CONFORME. IDEMPOTENCIA_CORPO_DIFERENTE em sequência. Na corrida, UNIQUE genérica (resposta não tipada), sem escrita dupla. RE | CONFORME. IDEMPOTENCY_CONFLICT em sequência e na corrida (resposta tipada); sem escrita dupla. RE | **A CORRIGIR (Claude), antes do P2:** impressão digital do conteúdo (incorporação I-1) |
| CC-C3 | Disputa pela mesma versão lida | CONFORME. SUCESSO e CONFLITO tipado pela classificação; versão 2; um histórico. O CONFLITO não é registrado (INTEGRIDADE_E_CONCORRENCIA.md, seção 3, prevê um segundo batch). RE | CONFORME. CONFLITO_VERSAO tipado pela asserção. RE | CONFORME. VERSION_CONFLICT em duas chamadas simultâneas. RE | — |

## 5. Evolução e migração com dados existentes

| Caso | O que se exercita | Claude | Grok | GPT | Severidade |
|---|---|---|---|---|---|
| CC-D1-evolucao | Reconstruir a tabela-pai das solicitações, referenciada, numa base populada, para ampliar um CHECK. A receita comum (renomear) é o controle negativo; uma falha tardia mede a reversão; depois, o valor novo e a escrita do serviço | CONFORME. `sol_solicitacoes`, com 10 filhas diretas e fecho de 25 (115 linhas no fecho). A receita comum falha sem efeito; a falha tardia desfaz tudo. O procedimento de mesmo nome (MIGRACOES.md, seção 6) preserva linhas, IDs e relações e recria 8 de 8 objetos; `foreign_key_check` 0. Valor novo aceito; envio da colação SUCESSO depois. RE; em D1 local, num batch com `defer_foreign_keys` (D1-C07) | CONFORME. `sol_solicitacao`, com 11 filhas e fecho 11. Mesmo resultado, com 9 gatilhos recriados. O autor não publica procedimento para tabela referenciada (`J_EXTENSIBILIDADE.md` diz "recriar a tabela"): aplicou-se o de mesmo nome. RE; D1 local PP | CONFORME. `academic_request`, com 9 filhas e fecho 13. Mesmo resultado, com 5 gatilhos recriados. O procedimento próprio do autor (007) passa na suíte dele (M03, M04, também em D1 local). Um kind novo também exige mudar `requestKinds` e `validateSubmission`. RE | — |
| ↳ registro de migrations | Reaplicar a mesma migration | Recusada sem efeito por `sis_migracoes_registro` (PK `nome`), sem checksum. RE | Não há registro no esquema; a reaplicação depende do `d1_migrations` do Wrangler. RE e PP | Recusada sem efeito por `schema_migrations` (versão e `sha256`). RE | OBSERVAÇÃO; o comportamento do `d1_migrations` é do P1 (PP nas três) |
| ↳ estado final por origem nova | INSERT direto, com a origem ou o kind novo, já em estado final | Aceito: a regra do estado inicial é da unidade de trabalho, não do DDL. RE | Aceito: os gatilhos de estado inicial só valem para `origem = 'API'`, e a origem nova passa sem eles. RE | Recusado: `REQUEST_INITIAL_STATE`. RE | OBSERVAÇÃO para o Grok: uma guarda por lista de permissão abre um caminho a cada valor novo (ver [D1_E_MANUTENCAO.md](D1_E_MANUTENCAO.md), seção 5) |
| CC-D1-carga | Carga fictícia de 40 linhas do TT (3 inválidas) com staging, linhagem, reconciliação, falha injetada e reaplicação do mesmo instantâneo | CONFORME. Com a falha injetada, nada fica. A carga grava 37 pedidos, 37 linhagens e 3 divergências. A reaplicação é recusada pelo esquema (`mig_lotes` único por fonte e `sha256`). O histórico dos migrados tem 37 de 37 linhas com a data da fonte. RE | CONFORME. Mesmas contagens. A reaplicação é barrada pela unicidade do protocolo que o carregador deriva das linhas; `mig_lote` aceitaria o mesmo instantâneo. Histórico com 37 de 37 linhas com a data da fonte. RE | **NÃO CONFORME.** Contagens e reaplicação corretas (PK do lote derivada do hash). Mas as 49 linhas de histórico dos migrados têm a data da carga e nenhuma tem a da fonte: `request_insert_guard` só aceita pedido novo PENDING, versão 1, por grant vigente (`006_integridade.sql` L85–91), e o concluído precisa de UPDATE com `CURRENT_TIMESTAMP`. Só `submitted_at` e `completed_at` guardam a data original. RE | **A CORRIGIR (GPT), antes do P5:** caminho de migração que grave o histórico com a data da fonte. OBSERVAÇÃO (Grok): a garantia da reaplicação é do carregador, não do esquema |

## 6. Extensão por módulo: Ofícios

Módulo sintético de processo interno, sem aluno solicitante, com tabelas próprias e vínculos com pessoa, unidade e documento. Detalhe dos arquivos, catálogo, contratos e testes em [EXTENSAO_OFICIOS.md](EXTENSAO_OFICIOS.md).

| Caso | O que se exercita | Claude | Grok | GPT | Severidade |
|---|---|---|---|---|---|
| CC-E1a | Aplicar o módulo e comparar o esquema objeto a objeto | CONFORME. 6 tabelas e 13 índices novos, todos `ofi_`; nenhum objeto existente alterado; fora do módulo, só linhas de catálogo. RE | CONFORME. 5 tabelas, 3 índices e 8 gatilhos novos; nenhum objeto alterado; hash do núcleo igual. RE | **NÃO CONFORME.** 5 tabelas, 2 índices e 2 gatilhos novos, mas a visão `current_grant` do núcleo precisa ser recriada: não há catálogo de capacidades, e `office.issue` só vale com a visão nova. RE | **A CORRIGIR (GPT):** catálogo de capacidades, para um módulo novo não tocar o núcleo |
| CC-E1b | A 2ª linha de ofício viola um CHECK depois de contador, lote, 1º ofício, tarefa, expedição e trâmite | CONFORME. FALHA; nada fica. RE | CONFORME. Nada fica. RE | CONFORME. Nada fica. RE | — |
| CC-E1c | Emissão por perfil sem permissão e por órgão fora do escopo | CONFORME. NEGADO PERFIL_SEM_OPERACAO (leitor) e FORA_DO_ESCOPO (escopo CG, órgão PSA); nenhum número consumido. RE | CONFORME. NAO_AUTORIZADO nos dois. RE | CONFORME. AUTH_NOT_CURRENT nos dois. RE | — |
| CC-E1d | Emissão autorizada de um lote com 2 destinos, sem documento; repetir | CONFORME. 2 números (001 e 002), 2 ofícios em RASCUNHO, 2 tarefas na fila comum, 2 expedições, 2 trâmites, 1 evento; a repetição não muda nada. RE | CONFORME. Mesmas contagens, com 2 jobs na fila comum. RE | CONFORME. Mesmas contagens, sem tarefa na fila comum (ver CC-E1f). RE | — |
| CC-E1e | O adaptador reserva as duas tarefas, conclui uma e devolve falha definitiva na outra, com a reação do módulo no mesmo batch; repetir a falha | CONFORME. A reserva e a conclusão foram escritas para o ensaio a partir do contrato (INTEGRACOES_GOOGLE.md, seção 3): a ferramenta não as implementa (P3). Repetição: REPETICAO. RE e IC | CONFORME. A reação e a falha foram escritas para o ensaio: `servico.concluir_job` não tem gancho para o módulo e não trata falha. RE e IC | CONFORME, numa fila própria do módulo (`office_dispatch`). Repetir a falha dá VERSION_CONFLICT. RE | OBSERVAÇÃO: nenhuma das três tem a reação de módulo pronta no executor |
| CC-E1f | A fila comum aceita uma tarefa sem documento, pedido ou processo? | Sim: `int_tarefas` aceitou as duas tarefas (CC-E1d). RE | Sim: `int_job` aceitou os dois jobs (CC-E1d). RE | Não: o CHECK de `integration_job` exige exatamente um de documento, pedido ou processo de diploma (`001_baseline.sql` L204), e `claimJob` só reserva job ligado a pedido. RE e IC | **A CORRIGIR (GPT):** a fila precisa de referência genérica, ou cada módulo terá a sua e o adaptador lerá várias |
| CC-E1g | Suítes do autor com o módulo | `conferir`: 51 ok com 19 arquivos (109 tabelas). O `dicionario --conferir` acusa a divergência até o dicionário ser gerado de novo, e depois fica de acordo. RE | `verificar`: 51/51, com 81 tabelas e 163 gatilhos. O gerador refaz `20_protecoes.sql` com +7 gatilhos. Para o trâmite ser só-acréscimo, a lista `APPEND_ONLY` de `gerar_protecoes.py` (L12) precisa do nome novo. RE | `run-sqlite`: 20/20 e M00. Foram precisas 4 mudanças em `suite.mjs`: contagens fixas de tabelas e do ledger, lista de migrations e M04. RE | OBSERVAÇÃO |

## 7. Fidelidade ao legado: Trancamento Total

Uma linha por regra do legado, sondada nas três propostas pelos roteiros `f1_claude.mjs`, `f1_grok.py` e `f1_gpt.mjs`, com as regras de `f1_regras.json`. Legenda das classes, citações e decisões em aberto em [FIDELIDADE_LEGADO.md](FIDELIDADE_LEGADO.md). F é o formulário, G o gerenciador e D o documento de dados e segurança do gerenciador, todos em `a08959c`. Todas as células são RE.

| Regra | Legado | Claude | Grok | GPT |
|---|---|---|---|---|
| FL-01 Estados Pendente e Concluído | G L449–452, L756–765 | FIEL: PENDENTE e CONCLUIDO; estado fora do catálogo recusado pela chave estrangeira | DIVERGENTE: acrescenta INDEFERIDO e CANCELADO, com transições | DIVERGENTE: estados genéricos, com REOPENED; voltar a PENDING é recusado |
| FL-02 Voltar a Pendente limpa a data de conclusão | G L19, L761–764 | PREVISTO: TRT.PEDIDO.REABRIR registrada, sem roteiro; um UPDATE direto mantém `encerrado_em` | FIEL: a reabertura limpa `concluido_em` | FIEL: REOPENED com `completed_at` nulo |
| FL-03 Ciência e "Sim" obrigatórios | F L554–563 | FIEL: CHECK `confirmou_trancamento = 1` | PREVISTO: SOL-19 registrada; o envio sem declaração é aceito | FIEL: DOMAIN_INPUT_INVALID |
| FL-04 Pendente do mesmo e-mail exige confirmação, dentro da trava | F L578, L608–615 | PREVISTO: TRT-R01 no P2; o DDL aceita | FIEL: DUPLICIDADE sem confirmação, aceito com ela | FIEL: DUPLICATE_CONFIRMATION_REQUIRED |
| FL-05 Ano de ingresso de 2000 até o ano atual | F L463–474 | PREVISTO: TRT-R04 no P2; o DDL aceita 1950 | DIVERGENTE: o CHECK aceita de 1950 a 2100; 1990 passa | FIEL: 1990 e o ano seguinte recusados |
| FL-06 E-mail de contato obrigatório | F L476–486 | PREVISTO: TRT-R08 no P2; o DDL aceita NULL | LACUNA: opcional, sem regra | LACUNA, registrada pelo autor (MATRIZ_RASTREABILIDADE.md L21) |
| FL-07 Recibo depois da gravação; a falha do recibo mantém o pedido | F L643–653 | PREVISTO: P4 (mensagem e tarefa no batch do envio) | FIEL: EMAIL_RECIBO no batch do envio | FIEL: RECEIPT no batch do envio |
| FL-08 Aviso opcional, com reserva e confirmação de reenvio | G L710, L726–740, L775–806 | PREVISTO: aviso em operação própria; a pré-condição recusa qualquer segundo aviso, e a confirmação de reenvio é do P4 | DIVERGENTE: aviso automático em todo estado terminal; a segunda conclusão gera outro | DIVERGENTE: aviso opcional, mas o reenvio não pede confirmação |
| FL-09 Versão conferida e incrementada | G L722, L767–769 | FIEL: CONFLITO na 2ª conclusão com a versão 1 | FIEL: CONFLITO_VERSAO | FIEL: VERSION_CONFLICT |
| FL-10 Sem janela de período no envio (evidência por ausência) | F, busca sem ocorrência | FIEL: serviço contínuo, `janela_id` nulo | DIVERGENTE: `modo_abertura` JANELA; sem janela, JANELA_FECHADA | FIEL: dispensa janela para TOTAL_LEAVE |
| FL-11 Sem autorização no servidor (fronteira "Somente eu") | D L30–43 | DIFERENÇA DELIBERADA: autorização no instante da decisão (ACE-R09) | DIFERENÇA DELIBERADA | DIFERENÇA DELIBERADA (o autor não a liga ao achado do legado) |
| FL-12 Sem histórico de estados | G L83–97 | DIFERENÇA DELIBERADA: `sol_eventos` no mesmo batch | DIFERENÇA DELIBERADA: histórico por gatilho | DIFERENÇA DELIBERADA: histórico por gatilho |

## 8. Workers e D1

Detalhe e hipóteses do P1 em [D1_E_MANUTENCAO.md](D1_E_MANUTENCAO.md).

| Caso | O que se exercita | Claude | Grok | GPT |
|---|---|---|---|---|
| D1-L1 | DDL inteiro no D1 local | RE (D1-C01): 103 tabelas, 196 índices, 8 gatilhos e 2 visões; `foreign_keys` = 1. **A CORRIGIR:** 198 instruções terminam com comentário depois do `;`, e o `prepare()` do D1 as recusa como estão ("SQL code did not contain a statement"). Carregou só sem esse comentário | RE (suíte do autor, D1-01): 471 instruções; 76 tabelas, 27 índices, 156 gatilhos e 5 visões | RE (suíte do autor, M00 a M04): 48 tabelas e 7 entradas do ledger, migrations 001 a 008 |
| D1-L2 | Atomicidade do batch | RE (D1-C05): falha de chave estrangeira depois de a guarda admitir desfaz o batch inteiro | RE (D1-06, D1-07 do autor) | RE (T01, T02 do autor) |
| D1-L3 | Autorização no batch em D1 | RE (D1-C02, D1-C04): SUCESSO; e NEGADO com a atribuição revogada, recusa no segundo batch | PP: a suíte D1 do autor não tem recusa de autorização | RE (S02 do autor): revogar depois de ler e recusar a gravação |
| D1-L4 | Relógio do banco | RE (D1-C06): milissegundos; não recua entre batches; `'now'` muda entre instruções do mesmo batch (819 e 860 ms nesta rodada), por isso a marca o lê uma vez | Não se aplica hoje (usa o `t` do Worker); passa a valer com o ajuste de CC-A2. PP | PP: lê `'now'` em várias instruções do mesmo batch: `julianday('now')` na autorização; `CURRENT_TIMESTAMP` e `datetime('now')`, com resolução de segundo, no histórico e na reserva |
| D1-L5 | Reconstrução de tabela referenciada num batch | RE (D1-C07): com `defer_foreign_keys`, a falha tardia desfaz tudo e a reconstrução preserva linhas e chaves, recriando 8 de 8 objetos | PP: não há procedimento nem prova | RE (M03 do autor): pai referenciado, falha tardia e rollback, inclusive do DDL |
| D1-L6 | A mesma operação nas três (concluir o TT pendente, versão 1, com auditoria e histórico) | RE: 1 ida ao banco; 8 instruções; 46 linhas lidas e 22 escritas | RE: 2 idas (leitura prévia e batch); 8 instruções; 21 lidas e 20 escritas | RE: 2 idas (repetição e escrita); 6 instruções; 31 lidas e 16 escritas |
| D1-R | D1 remoto descartável | PP: P1, com autorização própria | PP | PP |
