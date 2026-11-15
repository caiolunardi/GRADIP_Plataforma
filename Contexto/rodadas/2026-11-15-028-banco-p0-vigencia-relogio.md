# Rodada 028 — Banco, P0, mandato 02: vigência no instante da decisão no PR #13

**Data local:** 15/11/2026, 16h38 (America/Sao_Paulo). **Branch:** `claude/arquitetura-banco-rodada-1`. **PR:** [#13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13), rascunho, **sem merge**. **Mandato:** [Mandato 02 da P0 do banco](https://github.com/caiolunardi/GRADIP_Plataforma/blob/89f8492bc69c6d74d714f5c8bf71b1bfc5ce5c1e/Contexto/rodadas/2026-11-15-banco-p0-mandato-02-vigencia.md), pedido pelo responsável em 15/11/2026 às 16h03. **Reauditoria:** [REAUDITORIA_P0.md](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0e8c5f661c09e6a72bf433b881ce2e37a8f68cdb/docs/auditorias/banco-claude-p0-20261115/REAUDITORIA_P0.md), no PR [#15](https://github.com/caiolunardi/GRADIP_Plataforma/pull/15), que esta rodada não alterou. A reauditoria encerrou o B-02 para `0bfa1b9` e `a5e58d5` e deixou aberto o resíduo do B-01 tratado aqui.

## Versões

| | SHA |
|---|---|
| Partida (base efetivamente usada) | `a5e58d5be18ac70da8ee4932db9111c616e8f7d8`. Antes de começar, o HEAD local, a branch no GitHub (`git ls-remote`) e o head do PR #13 (API) eram esse SHA, sem commit posterior; a correção foi feita sobre ele. |
| Correção, SHA testado | `17d3b7dd40249ef32533b091a7d8bf7bb8a56a7a` (16h34): DDL da marca, ferramenta, contrato e referências |
| Entrega | o commit que traz este registro. Ele só muda `Contexto/`, fora do que a ferramenta confere. O SHA dele e a saída dos dois comandos nele estão na descrição do PR #13, porque um commit não pode conter o próprio SHA. |
| `main` | `c337c65addbc0295c8cc09d0a6617023f114c6c7`, sem mudança desde a auditoria; nada a incorporar |

## O resíduo

Em `a5e58d5`, a guarda lia a autorização no estado da transação, mas comparava `fim_em > $agora` e `expira_em > $agora`, e `$agora` era a hora que o Worker capturava antes do batch. Uma atribuição ou uma sessão que vencesse entre a checagem prévia e a escrita continuava valendo para a guarda. Os cenários de vigência e de sessão (C12f, C12g) começavam já vencidos e não cobriam essa fronteira. O C13h reproduz o resíduo com o molde de `a5e58d5`: atribuição com fim às 13:00:00.000, hora do Worker 12:59:59.000 e decisão às 13:00:01.000; o pedido é concluído (PENDENTE v1 → CONCLUIDO v2, com evento de sucesso).

## Solução adotada

O batch continua único ([ADR-B004](../../docs/banco/adr/ADR-B004-unidade-de-trabalho-em-um-batch.md), revisto de novo, continua PROPOSTO). O que mudou:

1. **Instrução 1, a marca com o instante da decisão.** `INSERT INTO sis_execucoes_em_curso (execucao_id, operacao_codigo, iniciada_em) VALUES ($exec, <operação>, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`. É a única leitura de hora do batch.
2. **Instrução 2, a guarda.** `UPDATE sis_execucoes_em_curso SET admitida = 1 WHERE execucao_id = $exec AND A AND B AND C`. As comparações de tempo usam o instante gravado na marca (`INSTANTE = (SELECT iniciada_em FROM sis_execucoes_em_curso WHERE execucao_id = $exec)`): `inicio_em <= INSTANTE` (início inclusivo), `INSTANTE < fim_em` (fim exclusivo) e `INSTANTE < expira_em` (expiração exclusiva). Revogação, bloqueio, sessão encerrada, perfil, operação, escopo e titularidade continuam valendo pela situação no estado da transação.
3. **Instrução 3, a classificação.** As mesmas condições, montadas da mesma lista e com o mesmo `INSTANTE`, mais `admitida` e `instante`, lidas da marca.
4. **Escritas.** Cada uma só age com a marca admitida (`... AND admitida = 1`) e grava `INSTANTE` em todas as datas (`ocorrido_em`, `estado_alterado_em`, `encerrado_em`, `criada_em`, `disponivel_em`, `recebido_em`, `atualizada_em`).
5. **Última instrução.** Apaga a marca, admitida ou não.

O Worker decide pela linha da classificação: `admitida = 1` é SUCESSO; senão NEGADO (primeira condição falsa de A), repetição, chave reaproveitada ou CONFLITO, nessa ordem. A recusa vai num segundo batch, só com `ACE.ACESSO.NEGAR`, e o `ocorrido_em` dela é o instante que a classificação devolveu, o mesmo que a guarda usou. A checagem prévia continua com a hora do Worker (`$agora`): serve para responder logo e achar a atribuição, pode recusar antes, mas nunca admite uma escrita.

**Por que a marca entra sempre e ganhou `admitida`.** A guarda precisa do instante antes de decidir, e a classificação precisa dele também quando a guarda recusa. Gravar a marca sem condição e admiti-la depois dá à guarda, à classificação, às escritas e à recusa um único valor, lido uma vez. A alternativa de ler `'now'` em cada instrução foi descartada: valores diferentes entre a guarda e a classificação são possíveis se o relógio avança durante o batch (mutações M12 e M13).

**Origem e precisão do relógio** (INTEGRIDADE, seção 3, "Relógio da decisão"; AUTENTICACAO, seção 3.1, "Relógio"): `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`, o relógio de quem executa o banco; no SQLite local, o do sistema operacional; em UTC, com milissegundos, no formato das colunas `_em` do DDL (comparar o texto é comparar os instantes). No SQLite, `'now'` tem o mesmo valor em toda uma instrução. No D1, a origem, a resolução, o valor dentro de uma instrução, o avanço entre batches e a diferença para a hora do Worker são conferidos no portão G-D1-01 do pacote P1.

**Caminhos de escrita.** Os cinco caminhos de escrita da ferramenta (`TRT.PEDIDO.CONCLUIR`, `TRT.ALUNO.AVISAR`, `GH.LINHA.SALVAR`, `COL.PEDIDO.ENVIAR` e `COL.PEDIDO.CORRIGIR`) são montados pela mesma função (`unidadeDeTrabalho`) e conferidos pelo C13e. Na classe SISTEMA, o contrato aplica a mesma regra à reserva e à conclusão do adaptador (`disponivel_em <= INSTANTE`, `reservada_ate` calculado no batch e `INSTANTE < reservada_ate` na conclusão; [INTEGRACOES_GOOGLE.md](../../docs/banco/INTEGRACOES_GOOGLE.md), seção 3), sem cenário na ferramenta: o ensaio é do pacote P3.

**DDL.** Uma coluna nova em `sis_execucoes_em_curso`: `admitida INTEGER NOT NULL DEFAULT 0 CHECK (admitida IN (0, 1))`, e a descrição de `iniciada_em` (instante da decisão). Tabelas, índices, visões, gatilhos e chaves estrangeiras iguais (103, 196, 2, 8 e 205); colunas, de 901 para 902. Dicionário gerado de novo.

## Estado temporário e limpeza

| Estado temporário | Limpeza no fim do lote | Limpeza no rollback |
|---|---|---|
| A marca em `sis_execucoes_em_curso` (com o instante e `admitida`) | a última instrução a apaga, admitida ou não; zero marcas depois de cada batch em C1d, C12a a C12l (a foto compara `marcas`), C13a a C13d e C13g | C13f: uma escrita que falha depois de a guarda admitir (estado inexistente, recusado pela chave estrangeira composta) desfaz o batch inteiro; marca, evento de sucesso e mudança do pedido não ficam, e não há recusa registrada. C3b: o reenvio com a mesma chave de envio falha na unicidade depois da admissão, e a marca sai com o rollback |
| O relógio controlado (`teste_relogio` e o gatilho `teste_relogio_na_marca`) | só existe no banco temporário em memória de cada cenário, descartado ao fim; não está no DDL nem no dicionário, e o C13g roda sem ele | não se aplica: não é escrito por nenhum batch |

## Arquivos alterados

Em `17d3b7d` (20 arquivos, 405 linhas acrescentadas e 206 retiradas):

| Arquivo | Mudança |
|---|---|
| `docs/banco/ddl/proposta/01_sis.sql`, `DICIONARIO_DE_DADOS.md` | coluna `admitida`; anotações da marca; dicionário gerado |
| `docs/banco/ferramentas/ddl.mjs` | molde (`RELOGIO_DO_BANCO`, `INSTANTE`, `MARCA`, condições em função do instante, guarda separada, classificação pela marca, `decidir`, `registrarRecusa` com `$instante`); escritas da ferramenta com o instante da decisão; relógio controlado só no banco de teste; C1a a C1c e C3b ajustados; cenários C13a a C13h; molde de `a5e58d5` como controle (C13h); planos das guardas na instrução 2 |
| `docs/banco/INTEGRIDADE_E_CONCORRENCIA.md` | seção 3 reescrita (molde em oito instruções, relógio da decisão, parâmetros, decisão, motivos, resíduo do B-01, checagem prévia); seções 1, 2, 4, 5, 7.1 e 12 |
| `docs/banco/AUTENTICACAO_E_PERMISSOES.md` | seções 3 e 3.1 (classes, quando cada condição vale, relógio, ordem, fronteira, cenários C13), 5 e 8 |
| `docs/banco/adr/ADR-B004-unidade-de-trabalho-em-um-batch.md`, `adr/README.md` | revisto de novo: alternativa de `a5e58d5` rejeitada, decisão, justificativa (C13), consequências, risco do relógio do D1; continua PROPOSTO |
| `docs/banco/REGRAS_DE_NEGOCIO.md` | ficha e linha da ACE-R09, fonte PLAT, histórico; 162 regras, 7 fichas |
| `docs/banco/PLANO_IMPLEMENTACAO.md` | G-D1-01 com o relógio e o C13; G-D1-03; P2 e P3 |
| `docs/banco/MODELO_LOGICO.md`, `INTEGRACOES_GOOGLE.md` | instante da operação lido do relógio do banco; reserva e conclusão do adaptador no instante da decisão |
| `docs/banco/README.md`, `GOVERNANCA.md`, `GUIA_NOVO_MODULO.md`, `ferramentas/README.md`, `PARECER_RODADA_1.md`, `dominios/{colacoes,habilitacoes,matriculas,solicitacoes}/README.md` | referências à guarda (não mais "primeira instrução"), aos cenários C1 a C13 e ao relógio controlado |

No commit de entrega: este registro, `Contexto/ATUAL.md` e `Contexto/MANDATOS_BANCO_CLAUDE_GROK.md`, seção B.

## Evidência por teste de aceite

Todos com relógio controlado, executando a própria unidade de trabalho (`concluirPedido`, a mesma do C1 e do C12), com o pedido PENDENTE na versão esperada e as demais condições válidas: em cada recusa, a única condição falsa é a esperada e a pré-condição de negócio vale.

| Teste de aceite do mandato | Cenário | O que a ferramenta confere |
|---|---|---|
| 1. Atribuição vigente na checagem inicial, vencida antes da decisão: `NEGADO / ATRIBUICAO_FORA_DA_VIGENCIA` | C13a | `fim_em` 13:00:00.000; checagem prévia com a hora do Worker (12:59:59.000) passa; decisão às 13:00:01.000: NEGADO, ATRIBUICAO_FORA_DA_VIGENCIA, só `atribuicao_vigente` falsa; a guarda muda 0 linhas e `admitida` fica 0; a decisão, a classificação e o `ocorrido_em` da recusa são 13:00:01.000 |
| 2. Atribuição vigente, sessão expira entre a checagem inicial e a decisão: `NEGADO / SESSAO_INVALIDA` | C13b | `expira_em` 13:00:00.000; mesma sequência: NEGADO, SESSAO_INVALIDA, só `sessao_aberta` falsa, recusa com o instante da decisão. O mesmo no envio do aluno (`COL.PEDIDO.ENVIAR`, classe CONTA_INSTITUCIONAL): nenhum pedido, nenhuma sequência de protocolo, nenhum evento de sucesso, nenhuma marca |
| 3. No instante exato da expiração, a guarda recusa | C13c | `expira_em` igual ao instante da decisão: SESSAO_INVALIDA; `fim_em` igual a ele: ATRIBUICAO_FORA_DA_VIGENCIA; nos dois, nada do negócio muda e a recusa tem o instante |
| 3. Controle positivo: atribuição e sessão vigentes, a operação conclui uma vez | C13d | `inicio_em` igual ao instante (12:59:59.999, início inclusivo); `fim_em` e `expira_em` 1 ms depois: SUCESSO, a guarda muda 1 linha, PENDENTE v1 → CONCLUIDO v2 uma vez, um evento de sucesso, uma linha do tempo, uma alteração, nenhuma recusa, nenhuma marca, e todas as datas gravadas são o instante da decisão |
| Em cada recusa: pedido e versão preservados; zero histórico de negócio, eventos de sucesso e tarefas | C13a a C13c (e C12b a C12l) | foto antes e depois iguais: estado e versão do pedido, linha do tempo (`sol_eventos`), eventos de sucesso, alterações (`aud_alteracoes`), marcas, tarefas e mensagens |
| A auditoria de recusa segue o contrato vigente | C13a a C13c | um evento `ACE.ACESSO.NEGAR` a mais, com o motivo, a operação e a chave pedidas e as condições falsas, num segundo batch; a única mudança no registro é o `ocorrido_em`, agora o instante da decisão |
| Mesma referência temporal na guarda e na classificação, inclusive nas recusas | C13a a C13d, C13e | o instante da decisão é o mesmo na marca, na classificação, nas datas gravadas e na recusa; nos cinco caminhos de escrita, a guarda e a classificação têm as mesmas condições de tempo sobre o instante da marca. Mutações M12 e M13 |
| Regra aplicada aos caminhos de escrita que compartilham essas guardas | C13e | nos cinco caminhos, a hora só aparece na instrução 1 (relógio do banco), nenhuma outra instrução lê `'now'` e nenhuma usa `$agora` |
| Origem e precisão do relógio documentadas | INTEGRIDADE, seção 3; AUTENTICACAO, seção 3.1; MODELO_LOGICO, seção 2.4 | C13g: sem o relógio controlado, o instante vem do SQLite, tem o formato `AAAA-MM-DDTHH:MM:SS.mmmZ`, fica entre as horas lidas antes e depois do batch e é o mesmo nas datas gravadas |
| Estado temporário limpo ao fim do lote e no rollback | tabela acima | C13f, C3b, C1d e a foto de cada recusa |
| Suíte existente: revogação, escopo, controle de versão e idempotência | C1 a C12 | C12b, C12c e C12e (revogação, também na repetição); C12j (escopo); C1b e C11c (versão superada e CONFLITO); C1c, C3a e C3b (idempotência e protocolo); C2 (lote desfeito); todos ok |
| Diferença entre o molde de `a5e58d5` e o novo | C13h contra C13a | no mesmo estado, o molde de `a5e58d5`, com a hora do Worker, conclui o pedido; o novo recusa |

## Execução

Da raiz do repositório, com a árvore limpa antes e depois (`git status --porcelain` vazio), Node.js v22.23.4 e SQLite 3.53.4 (`node:sqlite`, em memória), só com dados fictícios:

| SHA | Comando | Código | Resultado |
|---|---|---|---|
| `17d3b7d` | `node --no-warnings docs/banco/ferramentas/ddl.mjs conferir` | 0 | "RESULTADO: tudo conferido."; 51 verificações ok (43 anteriores, com C1a a C1c e C3b ajustados, e C13a a C13h), nenhuma FALHA; 15 planos de consulta, todos com índice; stderr vazio; saída no anexo A |
| `17d3b7d` | `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir` | 0 | "Dicionário e 8 diagramas de acordo com o DDL."; stderr vazio |
| `a5e58d5`, para comparar | os mesmos dois, numa cópia inteira da árvore exportada com `git archive` | 0 e 0 | 43 verificações ok e 15 planos; saída com o mesmo SHA-256 registrado na rodada 027 e conferido pela reauditoria |

Para a reexecução: o `ddl.mjs` de `17d3b7d` tem SHA-256 `4c4585b1f38d5c9ee64d5f05592f883ad1477bb25fd313e90a9c85bb3137e22c` (blob `eb33edb4b6c0d23f90f38616536e160888f49f98`). A saída de `conferir` não tem data nem tempo de execução; a do anexo A tem SHA-256 `90688ec6bbadf5bf32e9a994142ef92b9dc46b6091ef3ddc1b0ee9eac39c0633`. O C13g usa o relógio real, mas a linha que ele imprime é fixa; por isso a saída é a mesma em qualquer horário (duas execuções seguidas deram o mesmo SHA-256).

## Mutações

Cada condição e cada escolha de relógio foi conferida rodando a ferramenta 15 vezes, cada vez numa cópia da árvore de `17d3b7d` (exportada com `git archive`) com uma única mudança no `ddl.mjs` (script no anexo B, SHA-256 `eb1fc47ba5967f4f2d7b3a8dada4035dfa0d681ca1eef759ef107518dea9bd55`). As 15 terminaram com código 1:

| Mutação | Cenários que falham |
|---|---|
| M1, sem `atribuicao_nao_revogada` | C12b, C12c, C12e, C12k |
| M2, sem `sessao_aberta` (nas duas classes) | C3c, C12b, C12g, C13b, C13c, C13e |
| M3, repetição decidida antes da autorização | C12e |
| M4, sem `conta_ativa` na classe PERFIL | C12h |
| M5, sem `escopo` | C12j |
| M6, sem `atribuicao_vigente` | C12f, C13a, C13c |
| M7, sem `perfil_com_operacao` | C12i |
| M8, sem `atribuicao_da_conta` | C12l |
| M9, fim da atribuição inclusivo (`<=`) | C13c |
| M10, expiração da sessão inclusiva (`<=`) | C13c |
| M11, início da atribuição exclusivo (`<`) | C12i, C13d |
| M12, a guarda e a classificação leem o relógio de novo, em vez do instante da marca | C1a a C1d, C4a a C4c, C11a, C12a a C12c, C12e, C12g a C12l, C13b a C13f |
| M13, só a classificação lê o relógio de novo | C1b, C1c, C12b, C12c, C12e, C12g a C12j, C12l, C13b, C13c, C13e |
| M14, escritas sem exigir a marca admitida | C1b a C1d, C3c, C12b, C12c, C12e a C12l, C13a a C13c |
| M15, marca não retirada no fim | C1a a C1d, C3b, C12a a C12c, C12e a C12l, C13a a C13d, C13g |

## Decisões da proposta e estado

| Decisão | Estado |
|---|---|
| Instante da decisão lido do relógio do banco, uma vez, na instrução 1; guarda separada, com `admitida`; classificação, datas e recusa com o mesmo instante | Proposta (ADR-B004 revisto, continua PROPOSTO) |
| Início da atribuição inclusivo; fim da atribuição, expiração da sessão e fim da reserva exclusivos | Proposta (ACE-R09 revista) |
| Hora do Worker só na checagem prévia e na recusa decidida por ela; ordem entre eventos pela `seq` | Proposta |
| Coluna `sis_execucoes_em_curso.admitida` | Proposta (DDL anotado; nenhuma migration) |
| G-D1-01 também confere o relógio do D1 (C13g e medição) | Critério do plano, proposto |
| Aceite da P0 | Pendente: nova revisão independente e decisão do responsável |

## Limitações que ainda dependem de prova

- **SQLite local não é o D1.** O comportamento de `'now'` no D1 (origem, milissegundos, valor igual dentro da instrução, avanço entre batches), a atomicidade do batch, a leitura do próprio estado pela guarda e pela classificação e o número de linhas informado pela guarda são o portão G-D1-01 do pacote P1, no D1 local e num D1 descartável.
- **Relógio controlado.** Nos cenários C13a a C13d, um gatilho de teste troca o instante que a instrução 1 leu: eles provam as comparações e o uso de um só instante, não a fonte do relógio. A expressão de produção roda com o relógio real só no C13g, no SQLite.
- **Diferença entre relógios.** A checagem prévia, com a hora do Worker, pode recusar antes da guarda; nunca admite. A diferença real entre o Worker e o D1 é medida no P1.
- **`ocorrido_em` com duas origens.** Eventos da unidade de trabalho usam o relógio do banco; recusas decididas antes do batch, a hora do Worker. A ordem entre eventos é a de `seq` (INTEGRIDADE, seção 7.1).
- **Classe SISTEMA.** A reserva e a conclusão do adaptador com o instante da decisão estão descritas, sem cenário; o ensaio é do pacote P3.
- **Evento de CONFLITO.** O registro num segundo batch, com o instante da decisão, está descrito, mas a ferramenta não o grava; fica para os testes do pacote P2.
- **Revogação no C12b.** O batch de revogação do cenário é um preparo de estado, gravado com a hora fixa dos dados fictícios; a revogação vale pela situação, qualquer que seja o horário (C12c).
- **Fora deste mandato.** N-01 a N-08 e a rastreabilidade da condição C3 da auditoria original continuam abertos; a reauditoria também condiciona a conclusão à comparação com as demais propostas e ao aceite do responsável.

## Limites respeitados

Nenhum banco D1 criado, nenhum SQL em banco remoto, nenhuma migration, Worker, API, login, Apps Script ou planilha real alterados; nenhum dado pessoal, ID real ou credencial no Git; nenhum merge nem deploy. O PR #13 continua em rascunho.

## Independência

Foram lidos a reauditoria e o mandato 02, no PR #15. As outras propostas de arquitetura do banco (PRs #1 e #11) continuam não lidas.

## Próximo passo

O auditor reexecuta os dois comandos no SHA de entrega (o da descrição do PR #13) e reavalia o B-01; depois, a decisão do responsável sobre o aceite da P0, a ser registrada em `Contexto/DECISOES.md`. A validação no D1 continua no pacote P1, e o merge do PR #13 e o P1 exigem autorizações próprias.

## Anexo A: saída de `conferir` em `17d3b7d`

Código de retorno 0; stderr vazio.

```text
SQLite 3.53.4 em memória; 18 arquivos da proposta carregados.
foreign_key_check: sem violações; integrity_check: ok
Tabelas: 103; índices criados: 196; visões: 2; gatilhos: 8.

Convenções: todas atendidas

Dependências entre módulos: só para a mesma camada ou para baixo, sem ciclo

Documentação: regras, decisões, lacunas, links e documentação dos módulos conferem

Cenários com dados fictícios:
  ok   C1a: conclusão autorizada com a versão lida: a marca entra com o instante da decisão, a guarda a admite, o batch grava evento, estado, linha do tempo e alteração e tira a marca (1,1,1,1,1,1,1): SUCESSO
  ok   C1b: outra conclusão com a versão já superada: a marca entra e sai sem ser admitida, e nada do negócio muda (1,0,0,0,0,0,1); a classificação do mesmo batch dá CONFLITO
  ok   C1c: repetir a mesma execução (mesmo execucao_id) não reaplica nada (1,0,0,0,0,0,1); a classificação dá REPETICAO, e o Worker devolve o resultado já registrado (SUCESSO)
  ok   C1d: estado final CONCLUIDO, versão 2, um evento de auditoria, um da linha do tempo e nenhuma marca sobrando
  ok   C2: estado inexistente é recusado pela chave estrangeira composta e a nota do mesmo lote não fica (SQLite local; no D1, portão G-D1-01)
  ok   C3a: dois recebimentos geram PCG-20271-00001 e PCG-20271-00002
  ok   C3b: reenvio com a mesma chave de envio é recusado e o número não é consumido (SOL-R03); a marca, que a instrução 1 já tinha gravado e a guarda admitido, sai com o rollback
  ok   C3c: envio com a sessão do aluno já encerrada é recusado dentro do batch (NEGADO, SESSAO_INVALIDA): nenhum pedido, nenhum número consumido (ACE-R09, classe CONTA_INSTITUCIONAL)
  ok   C4a: alterar evento de auditoria é recusado pelo gatilho
  ok   C4b: apagar evento de auditoria é recusado
  ok   C4c: reescrever valor auditado é recusado
  ok   C4d: expurgo (apagar os valores e marcar a data) é aceito
  ok   C5a: segunda grade ATUAL é recusada
  ok   C5b: segundo perfil vigente da mesma pessoa no mesmo módulo é recusado
  ok   C5c: depois de revogar, o novo perfil é aceito e a atribuição antiga continua registrada
  ok   C5d: segundo serviço do mesmo módulo é recusado e serviço ainda fora da plataforma, sem módulo, é aceito (INS-R06)
  ok   C6: dados de trancamento total não se prendem a um pedido de colação
  ok   C7a: uso_grade é calculado pelo universo (EXTERNA = 0)
  ok   C7b: a visão de pendências conta o pedido pendente pelo critério requer_acao_equipe
  ok   C7c: a visão das disciplinas efetivas responde
  ok   C8a: serviço hipotético entra sem alterar nenhum objeto existente (6 tabelas e 12 índices novos, todos apr_)
  ok   C8b: o que muda fora do módulo são só linhas de referência: ace_operacoes +8, ace_perfil_operacoes +9, ace_perfis +3, doc_tipo_formatos +2, doc_tipos +2, sis_modulos +1, sol_campos_texto +1, sol_estados +4, sol_tipos +1
  ok   C8e: as tabelas do serviço hipotético passam pelas mesmas convenções da proposta (anotações, prefixo, módulo registrado, índice das chaves, NO ACTION)
  ok   C8c: nome social entra por expansão, alterando só pes_pessoas
  ok   C8d: reconstrução de tabela referenciada (cópia auxiliar, mesmo nome, reinserção) preserva as referências
  ok   C10a: a execução do mesmo instantâneo da fonte é recusada na segunda vez; instantâneo novo é aceito
  ok   C10b: dois lotes em andamento na mesma fonte são recusados
  ok   C11a: evento de reação exige a execução que o provocou (e só ele a tem); com a causa, é aceito sem conta
  ok   C11b: cada tipo tem no máximo um estado de identificação rejeitada, e ele é encerrado: o serviço de sol escolhe pelo papel, não pelo código
  ok   C11c: a correção do aluno entra antes da marca de conferência iniciada e é barrada depois dela (CONFLITO); a pré-condição de negócio lê só col_pedidos, e a autorização, a conta, a sessão e a titularidade do pedido (COL-R02, ACE-R09)
  ok   C9: a receita comum (copiar para tabela nova, apagar a antiga, renomear) falha no COMMIT mesmo com defer_foreign_keys: por isso o procedimento da seção 6 de MIGRACOES.md
  ok   C12a: controle positivo, com sessão aberta, conta ativa e atribuição vigente: a conclusão muda o pedido uma vez (PENDENTE v1 → CONCLUIDO v2), com um evento de sucesso, uma linha do tempo e uma alteração, sem recusa e sem marca sobrando
  ok   C12b: concessão válida na checagem prévia; a revogação é confirmada (ACE.ATRIBUICAO.REVOGAR, que também encerra as sessões da pessoa, ACE-R06) com o pedido ainda PENDENTE na versão esperada; a conclusão é recusada dentro do batch (NEGADO, ATRIBUICAO_REVOGADA): pedido, versão, linha do tempo, sucessos, alterações, marcas e tarefas iguais, e só o evento ACE.ACESSO.NEGAR gravado
  ok   C12c: caso controlado, só a atribuição revogada: sessão aberta, conta ativa, perfil com a operação e pedido PENDENTE na versão esperada, e a revogação com horário 5 s depois do instante da decisão (relógio de outra instância adiantado). NEGADO (ATRIBUICAO_REVOGADA), única condição falsa, pela situação e não pelo horário; o pedido fica como estava
  ok   C12d: controle com o molde da versão auditada (0bfa1b9), no mesmo estado e com a mesma comparação do C12c: a conclusão passa (PENDENTE v1 → CONCLUIDO v2, com evento de sucesso). É o B-01 reproduzido; a guarda nova recusa o mesmo caso no C12c
  ok   C12e: repetição da mesma execução: antes da revogação, devolve o resultado registrado (REPETICAO, SUCESSO); depois, é NEGADO sem devolver nada do que foi registrado, nada muda, e a recusa vai numa chave nova que aponta a execução pedida
  ok   C12f: atribuição vencida (fim_em antes do instante da decisão) e atribuição que ainda não começou (inicio_em depois dele), sem nenhuma revogação: NEGADO (ATRIBUICAO_FORA_DA_VIGENCIA), e o pedido fica como estava
  ok   C12g: sessão encerrada pela pessoa (SAIDA) e sessão expirada (expira_em antes do instante da decisão), com a atribuição vigente: NEGADO (SESSAO_INVALIDA), e o pedido fica como estava
  ok   C12h: conta bloqueada na plataforma com a sessão ainda aberta: NEGADO (CONTA_BLOQUEADA), e o pedido fica como estava
  ok   C12i: troca de perfil para LEITOR (atribuição nova e vigente), que não inclui TRT.PEDIDO.CONCLUIR: NEGADO (PERFIL_SEM_OPERACAO), e o pedido fica como estava
  ok   C12l: outra conta, com sessão aberta, apresentando a atribuição vigente de outra pessoa: NEGADO (ATRIBUICAO_DE_OUTRA_CONTA), porque o banco liga a atribuição ao titular da conta da sessão; o pedido fica como estava
  ok   C12j: escopo por recurso (GH-R07): a SECRETARIA com escopo PSA grava a linha da aba PSA (SUCESSO, versão 2, um evento e uma alteração); na linha da aba PSC, com tudo o mais válido, NEGADO (FORA_DO_ESCOPO), e a linha fica como estava
  ok   C12k: alteração que cria tarefa (TRT.ALUNO.AVISAR): no controle, uma mensagem e uma tarefa de envio no mesmo batch; com a atribuição revogada, NEGADO, sem mensagem, sem tarefa e sem evento de sucesso
  ok   C13a: atribuição vigente na checagem prévia (12:59:59.000, hora do Worker), com fim às 13:00:00.000; a decisão de escrita vem às 13:00:01.000, pelo relógio do banco: NEGADO (ATRIBUICAO_FORA_DA_VIGENCIA), única condição falsa, com o pedido ainda na versão esperada; pedido, versão, linha do tempo, sucessos, alterações, marcas e tarefas iguais, e a classificação e a recusa com o instante da decisão
  ok   C13b: atribuição vigente e sessão aberta na checagem prévia; a sessão expira às 13:00:00.000, entre a checagem e a decisão (13:00:01.000, relógio do banco): NEGADO (SESSAO_INVALIDA), única condição falsa, e nada do negócio muda; o mesmo no envio do aluno (COL.PEDIDO.ENVIAR, classe CONTA_INSTITUCIONAL): nenhum pedido, nenhum número de protocolo, nenhum evento de sucesso
  ok   C13c: no instante exato da expiração da sessão (expira_em igual ao instante da decisão) e no do fim da atribuição (fim_em igual a ele), a guarda recusa (SESSAO_INVALIDA; ATRIBUICAO_FORA_DA_VIGENCIA): fim e expiração são exclusivos, e nada do negócio muda
  ok   C13d: controle positivo no limite: a atribuição começa no instante da decisão (início inclusivo), e ela e a sessão vencem 1 ms depois; a conclusão passa uma vez (PENDENTE v1 → CONCLUIDO v2), com um evento de sucesso, uma linha do tempo e uma alteração, sem recusa nem marca sobrando, e todas as datas gravadas são o instante da decisão
  ok   C13e: nos cinco caminhos de escrita da ferramenta que usam essas guardas (TRT.PEDIDO.CONCLUIR, TRT.ALUNO.AVISAR, GH.LINHA.SALVAR, COL.PEDIDO.ENVIAR e COL.PEDIDO.CORRIGIR), a hora só é lida na instrução 1, do relógio do banco; nenhuma instrução usa a hora do Worker ($agora), e a guarda e a classificação comparam a vigência e a sessão com o mesmo instante, o da marca
  ok   C13f: limpeza da marca: nos sucessos e nas recusas acima, ela sai no fim do batch; com uma escrita que falha depois de a guarda admitir (estado inexistente, recusado pela chave estrangeira composta), o rollback leva juntos a marca, o evento de sucesso e a mudança do pedido (também no reenvio do C3b)
  ok   C13g: sem o relógio controlado, o instante da decisão vem do relógio do SQLite (UTC, com milissegundos), fica entre as horas lidas antes e depois do batch e é o mesmo na classificação e nas datas gravadas
  ok   C13h: controle com o molde da entrega a5e58d5, no mesmo estado do C13a: com a hora que o Worker capturou na checagem prévia (12:59:59.000), a conclusão passa (PENDENTE v1 → CONCLUIDO v2, com evento de sucesso) depois do fim da atribuição. É o resíduo da reauditoria reproduzido; a guarda nova recusa o mesmo caso no C13a

Planos de consulta (EXPLAIN QUERY PLAN):
  índice  Pedido pelo protocolo: SEARCH sol_solicitacoes USING INDEX sqlite_autoindex_sol_solicitacoes_2 (protocolo=?)
  índice  Pedidos de uma pessoa (Meus pedidos): SEARCH sol_solicitacoes USING INDEX sol_solicitacoes_solicitante (solicitante_pessoa_id=?) | USE TEMP B-TREE FOR ORDER BY
  índice  Fila de um tipo e estado: SEARCH sol_solicitacoes USING INDEX sol_solicitacoes_fila (tipo_codigo=? AND estado_codigo=?)
  índice  Pessoa pelo Nº USP: SEARCH pes_pessoas USING INDEX sqlite_autoindex_pes_pessoas_2 (numero_usp=?)
  índice  Pessoa pelo e-mail: SEARCH pes_emails USING INDEX sqlite_autoindex_pes_emails_1 (endereco=?)
  índice  Conta pelo sujeito do Google: SEARCH ace_identidades USING INDEX ace_identidades_sujeito (provedor=? AND sujeito=?)
  índice  Sessão pelo resumo do token: SEARCH ace_sessoes USING INDEX sqlite_autoindex_ace_sessoes_2 (token_hash=?)
  índice  Perfil vigente da pessoa no módulo: SEARCH ace_atribuicoes USING INDEX ace_atribuicoes_vigente_pessoa (pessoa_id=? AND modulo_codigo=?)
  índice  Disciplina pelo código: SEARCH ec_disciplinas USING INDEX ec_disciplinas_codigo (codigo=?)
  índice  Uma aba da grade: SEARCH gh_linhas USING INDEX gh_linhas_grade (periodo_letivo_id=? AND grupo_codigo=?)
  índice  Próximas tarefas do adaptador: SEARCH int_tarefas USING INDEX int_tarefas_fila (estado=? AND disponivel_em<?)
  índice  Eventos de auditoria de um registro: SEARCH aud_eventos USING COVERING INDEX aud_eventos_entidade (entidade_tabela=? AND entidade_id=?)
  índice  Processos de diploma de uma colação: SEARCH dip_processos USING INDEX dip_processos_colacao (colacao_periodo_id=?)
  índice  Guarda da escrita TRT.PEDIDO.CONCLUIR (autorização, pré-condição, execução nova): SEARCH sis_execucoes_em_curso USING INDEX sqlite_autoindex_sis_execucoes_em_curso_1 (execucao_id=?) | SCALAR SUBQUERY 1 | SEARCH ace_identidades USING INDEX sqlite_autoindex_ace_identidades_1 (id=?) | SCALAR SUBQUERY 2 | SEARCH a USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SEARCH i USING INDEX sqlite_autoindex_ace_identidades_1 (id=?) | SCALAR SUBQUERY 3 | SEARCH ace_atribuicoes USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SCALAR SUBQUERY 6 | SEARCH ace_atribuicoes USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SCALAR SUBQUERY 4 | SEARCH sis_execucoes_em_curso USING INDEX sqlite_autoindex_sis_execucoes_em_curso_1 (execucao_id=?) | SCALAR SUBQUERY 5 | SEARCH sis_execucoes_em_curso USING INDEX sqlite_autoindex_sis_execucoes_em_curso_1 (execucao_id=?) | SCALAR SUBQUERY 7 | SEARCH a USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SEARCH p USING INDEX sqlite_autoindex_ace_perfis_1 (modulo_codigo=? AND codigo=?) | SEARCH po USING COVERING INDEX sqlite_autoindex_ace_perfil_operacoes_1 (modulo_codigo=? AND perfil_codigo=? AND operacao_codigo=?) | SEARCH o USING INDEX sqlite_autoindex_ace_operacoes_1 (codigo=?) | SCALAR SUBQUERY 9 | SEARCH ace_sessoes USING INDEX sqlite_autoindex_ace_sessoes_1 (id=?) | SCALAR SUBQUERY 8 | SEARCH sis_execucoes_em_curso USING INDEX sqlite_autoindex_sis_execucoes_em_curso_1 (execucao_id=?) | SCALAR SUBQUERY 10 | SEARCH sol_solicitacoes USING INDEX sqlite_autoindex_sol_solicitacoes_4 (id=? AND tipo_codigo=?) | SCALAR SUBQUERY 11 | SEARCH aud_eventos USING COVERING INDEX sqlite_autoindex_aud_eventos_1 (execucao_id=?)
  índice  Guarda da escrita GH.LINHA.SALVAR, com o escopo da secretaria: SEARCH sis_execucoes_em_curso USING INDEX sqlite_autoindex_sis_execucoes_em_curso_1 (execucao_id=?) | SCALAR SUBQUERY 1 | SEARCH ace_identidades USING INDEX sqlite_autoindex_ace_identidades_1 (id=?) | SCALAR SUBQUERY 2 | SEARCH a USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SEARCH i USING INDEX sqlite_autoindex_ace_identidades_1 (id=?) | SCALAR SUBQUERY 3 | SEARCH ace_atribuicoes USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SCALAR SUBQUERY 6 | SEARCH ace_atribuicoes USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SCALAR SUBQUERY 4 | SEARCH sis_execucoes_em_curso USING INDEX sqlite_autoindex_sis_execucoes_em_curso_1 (execucao_id=?) | SCALAR SUBQUERY 5 | SEARCH sis_execucoes_em_curso USING INDEX sqlite_autoindex_sis_execucoes_em_curso_1 (execucao_id=?) | SCALAR SUBQUERY 7 | SEARCH a USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SEARCH p USING INDEX sqlite_autoindex_ace_perfis_1 (modulo_codigo=? AND codigo=?) | SEARCH po USING COVERING INDEX sqlite_autoindex_ace_perfil_operacoes_1 (modulo_codigo=? AND perfil_codigo=? AND operacao_codigo=?) | SEARCH o USING INDEX sqlite_autoindex_ace_operacoes_1 (codigo=?) | SCALAR SUBQUERY 8 | SEARCH ace_atribuicoes USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SCALAR SUBQUERY 9 | SEARCH l USING INDEX sqlite_autoindex_gh_linhas_1 (id=?) | SEARCH e USING COVERING INDEX sqlite_autoindex_gh_escopos_edicao_1 (atribuicao_id=? AND grupo_codigo=?) | SCALAR SUBQUERY 11 | SEARCH ace_sessoes USING INDEX sqlite_autoindex_ace_sessoes_1 (id=?) | SCALAR SUBQUERY 10 | SEARCH sis_execucoes_em_curso USING INDEX sqlite_autoindex_sis_execucoes_em_curso_1 (execucao_id=?) | SCALAR SUBQUERY 12 | SEARCH l USING INDEX sqlite_autoindex_gh_linhas_1 (id=?) | SEARCH g USING INDEX gh_grades_atual (situacao=?) | SCALAR SUBQUERY 13 | SEARCH aud_eventos USING COVERING INDEX sqlite_autoindex_aud_eventos_1 (execucao_id=?)

RESULTADO: tudo conferido.
```

## Anexo B: script das mutações

Rodado com Python 3, de dentro de `docs/banco/ferramentas/`, numa cópia da árvore de `17d3b7d` exportada com `git archive`. Ele cria `ddl_mutante.mjs` ao lado do `ddl.mjs`, roda `conferir` com ele e o apaga no fim.

```python
import subprocess, sys, os
base = open('ddl.mjs', encoding='utf-8').read()
mut = [
  ('M1 sem atribuicao_nao_revogada', "  ['atribuicao_nao_revogada', 'ATRIBUICAO_REVOGADA', () => 'EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $atribuicao AND revogada_em IS NULL)'],\n", '', 1),
  ('M2 sem sessao_aberta (perfil e conta)', "  SESSAO_ABERTA,\n];", '];', 2),
  ('M3 repeticao antes da autorizacao', "  if (falsas.length) return", "  if (falsas.length && c.anterior_resultado === null) return", 1),
  ('M4 sem conta_ativa no perfil', "const autorizacaoPerfil = (operacao, escopo) => [\n  CONTA_ATIVA,\n", "const autorizacaoPerfil = (operacao, escopo) => [\n", 1),
  ('M5 sem escopo', "  ...(escopo ? [['escopo', 'FORA_DO_ESCOPO', () => escopo]] : []),\n", '', 1),
  ('M6 sem atribuicao_vigente', "  ['atribuicao_vigente', 'ATRIBUICAO_FORA_DA_VIGENCIA', (t) => `EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $atribuicao AND inicio_em <= ${t} AND (fim_em IS NULL OR ${t} < fim_em))`],\n", '', 1),
  ('M7 sem perfil_com_operacao', "  ['perfil_com_operacao', 'PERFIL_SEM_OPERACAO', () => `EXISTS (SELECT 1 FROM ace_atribuicoes AS a JOIN ace_perfis AS p ON p.modulo_codigo = a.modulo_codigo AND p.codigo = a.perfil_codigo AND p.ativo = 1 JOIN ace_perfil_operacoes AS po ON po.modulo_codigo = a.modulo_codigo AND po.perfil_codigo = a.perfil_codigo JOIN ace_operacoes AS o ON o.codigo = po.operacao_codigo AND o.ativa = 1 WHERE a.id = $atribuicao AND po.operacao_codigo = '${operacao}')`],\n", '', 1),
  ('M8 sem atribuicao_da_conta', "  ['atribuicao_da_conta', 'ATRIBUICAO_DE_OUTRA_CONTA', () => 'EXISTS (SELECT 1 FROM ace_atribuicoes AS a JOIN ace_identidades AS i ON i.id = $conta WHERE a.id = $atribuicao AND (a.pessoa_id = i.pessoa_id OR a.unidade_id = i.unidade_id))'],\n", '', 1),
  ('M9 fim da atribuicao inclusivo', "(fim_em IS NULL OR ${t} < fim_em)", "(fim_em IS NULL OR ${t} <= fim_em)", 1),
  ('M10 expiracao da sessao inclusiva', "AND ${t} < expira_em)", "AND ${t} <= expira_em)", 1),
  ('M11 inicio da atribuicao exclusivo', "AND inicio_em <= ${t} AND", "AND inicio_em < ${t} AND", 1),
  ('M12 guarda e classificacao leem o relogio de novo', "const condicoes = autorizacao.map(([nome, , sql]) => [nome, sql(INSTANTE)]);", "const condicoes = autorizacao.map(([nome, , sql]) => [nome, sql(RELOGIO_DO_BANCO)]);", 1),
  ('M13 so a classificacao le o relogio de novo', "        ${condicoes.map(([nome, sql]) => `${sql} AS ${nome}`).join(',\\n        ')},", "        ${autorizacao.map(([nome, , f]) => [nome, f(RELOGIO_DO_BANCO)]).map(([nome, sql]) => `${sql} AS ${nome}`).join(',\\n        ')},", 1),
  ('M14 escritas sem exigir a admissao', "const MARCA = 'EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec AND admitida = 1)';", "const MARCA = 'EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec)';", 1),
  ('M15 marca nao retirada no fim', "      ['DELETE FROM sis_execucoes_em_curso WHERE execucao_id = $exec', p],\n    ],\n  };", "    ],\n  };", 1),
]
for nome, de, para, n in mut:
    achados = base.count(de)
    assert achados == n, (nome, achados)
    texto = base.replace(de, para)
    open('ddl_mutante.mjs', 'w', encoding='utf-8').write(texto)
    p = subprocess.run(['node', '--no-warnings', 'ddl_mutante.mjs', 'conferir'], capture_output=True, text=True)
    falhas = [l.split(':')[0].replace('FALHA', '').strip() for l in p.stdout.splitlines() if l.strip().startswith('FALHA')]
    erro = p.stderr.strip().splitlines()[-1][:160] if p.stderr.strip() else ''
    print(f'{nome}: código {p.returncode}; cenários que falham: {", ".join(falhas) or "nenhum"}' + (f'; erro: {erro}' if erro else ''))
os.remove('ddl_mutante.mjs')
```

Saída:

```text
M1 sem atribuicao_nao_revogada: código 1; cenários que falham: C12b, C12c, C12e, C12k
M2 sem sessao_aberta (perfil e conta): código 1; cenários que falham: C3c, C12b, C12g, C13b, C13c, C13e
M3 repeticao antes da autorizacao: código 1; cenários que falham: C12e
M4 sem conta_ativa no perfil: código 1; cenários que falham: C12h
M5 sem escopo: código 1; cenários que falham: C12j
M6 sem atribuicao_vigente: código 1; cenários que falham: C12f, C13a, C13c
M7 sem perfil_com_operacao: código 1; cenários que falham: C12i
M8 sem atribuicao_da_conta: código 1; cenários que falham: C12l
M9 fim da atribuicao inclusivo: código 1; cenários que falham: C13c
M10 expiracao da sessao inclusiva: código 1; cenários que falham: C13c
M11 inicio da atribuicao exclusivo: código 1; cenários que falham: C12i, C13d
M12 guarda e classificacao leem o relogio de novo: código 1; cenários que falham: C1a, C1b, C1c, C1d, C4a, C4b, C4c, C11a, C12a, C12b, C12c, C12e, C12g, C12h, C12i, C12l, C12j, C12k, C13b, C13c, C13d, C13e, C13f
M13 so a classificacao le o relogio de novo: código 1; cenários que falham: C1b, C1c, C12b, C12c, C12e, C12g, C12h, C12i, C12l, C12j, C13b, C13c, C13e
M14 escritas sem exigir a admissao: código 1; cenários que falham: C1b, C1c, C1d, C3c, C12b, C12c, C12e, C12f, C12g, C12h, C12i, C12l, C12j, C12k, C13a, C13b, C13c
M15 marca nao retirada no fim: código 1; cenários que falham: C1a, C1b, C1c, C1d, C3b, C12a, C12b, C12c, C12e, C12f, C12g, C12h, C12i, C12l, C12j, C12k, C13a, C13b, C13c, C13d, C13g
```
