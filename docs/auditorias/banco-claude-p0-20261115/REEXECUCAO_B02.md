# B-02 — Reexecução independente do checker

**Data** · 15/11/2026 (São Paulo)  
**Objeto** · PR #13 do GRADIP em `0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9` e `a5e58d5be18ac70da8ee4932db9111c616e8f7d8`. [Proposta](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13)

Os objetos retornados pelo GitHub foram importados em um repositório Git temporário. A conferência cobriu 230 blobs únicos, as árvores completas e os objetos dos dois commits com os SHAs originais. O checkout de partida tinha 214 arquivos rastreados e o da entrega tinha 215. O `git status --porcelain=v1 --untracked-files=all` devolveu saída vazia antes e depois em ambos.

| Versão | SHA do commit | SHA da árvore | Ambiente |
| --- | --- | --- | --- |
| Partida | `0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9` | `e755f22a9caf1bab8d573ad67a667c9012f34cd8` | Linux, Node `v24.22.1`, SQLite `3.53.4` em memória |
| Entrega | `a5e58d5be18ac70da8ee4932db9111c616e8f7d8` | `a4449f591552d3a28534f2fd27cfe45d5ee06edd` | Linux, Node `v24.22.1`, SQLite `3.53.4` em memória |

Comandos executados da raiz de cada checkout:

```sh
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir
```

Os quatro códigos de saída foram `0`. O stderr teve zero bytes nos quatro comandos.

| SHA-256 | Partida | Entrega |
| --- | --- | --- |
| `ddl.mjs` | `fc319cdc3d3137252346fa53ffa81570288aed2f3e46feb33009897750452a28` | `3a6d7a38a05a3d27fb094ab82a3721ef46a0b2e32ded894ad7f8cd2f1a3b7546` |
| stdout de `conferir` | `3f240e0d21fe015dbe78965ec455dd2f5bad8856f60d4d86041abc52a58fb2e5` | `019a2111c8d7709979f804cd5300bcc4195f52c8fd13ffe6f1d991201aa64b44` |
| stdout de `dicionario --conferir` | `9e62e7c07d7e71c4364e961d4663b3a3bac148d2f1b3dc188ef3d54d7c01a7de` | `9e62e7c07d7e71c4364e961d4663b3a3bac148d2f1b3dc188ef3d54d7c01a7de` |

O hash do checker e o hash do stdout de `conferir` da versão de entrega coincidem com os publicados pelo autor. [Rodada 027](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a5e58d5be18ac70da8ee4932db9111c616e8f7d8/Contexto/rodadas/2026-11-15-027-banco-p0-b01-corrigido.md)

## Saídas integrais de `0bfa1b9`

### `ddl.mjs conferir` · 30 verificações e 13 planos com índice

```text
SQLite 3.53.4 em memória; 18 arquivos da proposta carregados.
foreign_key_check: sem violações; integrity_check: ok
Tabelas: 103; índices criados: 196; visões: 2; gatilhos: 8.

Convenções: todas atendidas

Dependências entre módulos: só para a mesma camada ou para baixo, sem ciclo

Documentação: regras, decisões, lacunas, links e documentação dos módulos conferem

Cenários com dados fictícios:
  ok   C1a: conclusão com a versão lida põe a marca, grava evento, estado, linha do tempo e alteração e tira a marca (1,1,1,1,1,1)
  ok   C1b: outra conclusão com a versão já superada não muda nada (0,…,0): o Worker responde CONFLITO
  ok   C1c: repetir a mesma execução (mesmo execucao_id) não reaplica nada: o Worker devolve o resultado já registrado
  ok   C1d: estado final CONCLUIDO, versão 2, um evento de auditoria, um da linha do tempo e nenhuma marca sobrando
  ok   C2: estado inexistente é recusado pela chave estrangeira composta e a nota do mesmo lote não fica (SQLite local; no D1, portão G-D1-01)
  ok   C3a: dois recebimentos geram PCG-20271-00001 e PCG-20271-00002
  ok   C3b: reenvio com a mesma chave de envio é recusado e o número não é consumido (SOL-R03)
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
  ok   C11c: a correção do aluno entra antes da marca de conferência iniciada e é barrada depois dela, lendo só col_pedidos (COL-R02)
  ok   C9: a receita comum (copiar para tabela nova, apagar a antiga, renomear) falha no COMMIT mesmo com defer_foreign_keys: por isso o procedimento da seção 6 de MIGRACOES.md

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

RESULTADO: tudo conferido.
```

### `ddl.mjs dicionario --conferir`

```text
Dicionário e 8 diagramas de acordo com o DDL.
```

## Saídas integrais de `a5e58d5`

### `ddl.mjs conferir` · 43 verificações e 15 planos com índice

```text
SQLite 3.53.4 em memória; 18 arquivos da proposta carregados.
foreign_key_check: sem violações; integrity_check: ok
Tabelas: 103; índices criados: 196; visões: 2; gatilhos: 8.

Convenções: todas atendidas

Dependências entre módulos: só para a mesma camada ou para baixo, sem ciclo

Documentação: regras, decisões, lacunas, links e documentação dos módulos conferem

Cenários com dados fictícios:
  ok   C1a: conclusão autorizada com a versão lida põe a marca, grava evento, estado, linha do tempo e alteração e tira a marca (1,1,1,1,1,1): SUCESSO
  ok   C1b: outra conclusão com a versão já superada não muda nada (0,…,0); a classificação do mesmo batch dá CONFLITO
  ok   C1c: repetir a mesma execução (mesmo execucao_id) não reaplica nada; a classificação dá REPETICAO, e o Worker devolve o resultado já registrado (SUCESSO)
  ok   C1d: estado final CONCLUIDO, versão 2, um evento de auditoria, um da linha do tempo e nenhuma marca sobrando
  ok   C2: estado inexistente é recusado pela chave estrangeira composta e a nota do mesmo lote não fica (SQLite local; no D1, portão G-D1-01)
  ok   C3a: dois recebimentos geram PCG-20271-00001 e PCG-20271-00002
  ok   C3b: reenvio com a mesma chave de envio é recusado e o número não é consumido (SOL-R03)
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
  ok   C12c: caso controlado, só a atribuição revogada: sessão aberta, conta ativa, perfil com a operação e pedido PENDENTE na versão esperada, e a revogação com horário 5 s depois do $agora da escrita (relógio de outra instância adiantado). NEGADO (ATRIBUICAO_REVOGADA), única condição falsa, pela situação e não pelo horário; o pedido fica como estava
  ok   C12d: controle com o molde da versão auditada (0bfa1b9), no mesmo estado e com a mesma comparação do C12c: a conclusão passa (PENDENTE v1 → CONCLUIDO v2, com evento de sucesso). É o B-01 reproduzido; a guarda nova recusa o mesmo caso no C12c
  ok   C12e: repetição da mesma execução: antes da revogação, devolve o resultado registrado (REPETICAO, SUCESSO); depois, é NEGADO sem devolver nada do que foi registrado, nada muda, e a recusa vai numa chave nova que aponta a execução pedida
  ok   C12f: atribuição vencida (fim_em antes do $agora) e atribuição que ainda não começou (inicio_em depois do $agora), sem nenhuma revogação: NEGADO (ATRIBUICAO_FORA_DA_VIGENCIA), e o pedido fica como estava
  ok   C12g: sessão encerrada pela pessoa (SAIDA) e sessão expirada (expira_em antes do $agora), com a atribuição vigente: NEGADO (SESSAO_INVALIDA), e o pedido fica como estava
  ok   C12h: conta bloqueada na plataforma com a sessão ainda aberta: NEGADO (CONTA_BLOQUEADA), e o pedido fica como estava
  ok   C12i: troca de perfil para LEITOR (atribuição nova e vigente), que não inclui TRT.PEDIDO.CONCLUIR: NEGADO (PERFIL_SEM_OPERACAO), e o pedido fica como estava
  ok   C12l: outra conta, com sessão aberta, apresentando a atribuição vigente de outra pessoa: NEGADO (ATRIBUICAO_DE_OUTRA_CONTA), porque o banco liga a atribuição ao titular da conta da sessão; o pedido fica como estava
  ok   C12j: escopo por recurso (GH-R07): a SECRETARIA com escopo PSA grava a linha da aba PSA (SUCESSO, versão 2, um evento e uma alteração); na linha da aba PSC, com tudo o mais válido, NEGADO (FORA_DO_ESCOPO), e a linha fica como estava
  ok   C12k: alteração que cria tarefa (TRT.ALUNO.AVISAR): no controle, uma mensagem e uma tarefa de envio no mesmo batch; com a atribuição revogada, NEGADO, sem mensagem, sem tarefa e sem evento de sucesso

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
  índice  Guarda da escrita TRT.PEDIDO.CONCLUIR (autorização, pré-condição, execução nova): SEARCH sol_solicitacoes EXISTS USING INDEX sqlite_autoindex_sol_solicitacoes_4 (id=? AND tipo_codigo=?) | SCALAR SUBQUERY 2 | SEARCH a USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SEARCH i USING INDEX sqlite_autoindex_ace_identidades_1 (id=?) | SCALAR SUBQUERY 5 | SEARCH a USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SEARCH p USING INDEX sqlite_autoindex_ace_perfis_1 (modulo_codigo=? AND codigo=?) | SEARCH po USING COVERING INDEX sqlite_autoindex_ace_perfil_operacoes_1 (modulo_codigo=? AND perfil_codigo=? AND operacao_codigo=?) | SEARCH o USING INDEX sqlite_autoindex_ace_operacoes_1 (codigo=?) | SCALAR SUBQUERY 8 | SEARCH aud_eventos USING COVERING INDEX sqlite_autoindex_aud_eventos_1 (execucao_id=?) | SEARCH ace_identidades EXISTS USING INDEX sqlite_autoindex_ace_identidades_1 (id=?) | SEARCH ace_atribuicoes EXISTS USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SEARCH ace_atribuicoes EXISTS USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SEARCH ace_sessoes EXISTS USING INDEX sqlite_autoindex_ace_sessoes_1 (id=?)
  índice  Guarda da escrita GH.LINHA.SALVAR, com o escopo da secretaria: SEARCH ace_identidades EXISTS USING INDEX sqlite_autoindex_ace_identidades_1 (id=?) | SCALAR SUBQUERY 2 | SEARCH a USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SEARCH i USING INDEX sqlite_autoindex_ace_identidades_1 (id=?) | SCALAR SUBQUERY 5 | SEARCH a USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SEARCH p USING INDEX sqlite_autoindex_ace_perfis_1 (modulo_codigo=? AND codigo=?) | SEARCH po USING COVERING INDEX sqlite_autoindex_ace_perfil_operacoes_1 (modulo_codigo=? AND perfil_codigo=? AND operacao_codigo=?) | SEARCH o USING INDEX sqlite_autoindex_ace_operacoes_1 (codigo=?) | SCALAR SUBQUERY 6 | SEARCH ace_atribuicoes USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SCALAR SUBQUERY 7 | SEARCH l USING INDEX sqlite_autoindex_gh_linhas_1 (id=?) | SEARCH e USING COVERING INDEX sqlite_autoindex_gh_escopos_edicao_1 (atribuicao_id=? AND grupo_codigo=?) | SCALAR SUBQUERY 9 | SEARCH l USING INDEX sqlite_autoindex_gh_linhas_1 (id=?) | SEARCH g USING INDEX gh_grades_atual (situacao=?) | SCALAR SUBQUERY 10 | SEARCH aud_eventos USING COVERING INDEX sqlite_autoindex_aud_eventos_1 (execucao_id=?) | SEARCH ace_atribuicoes EXISTS USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SEARCH ace_atribuicoes EXISTS USING INDEX sqlite_autoindex_ace_atribuicoes_1 (id=?) | SEARCH ace_sessoes EXISTS USING INDEX sqlite_autoindex_ace_sessoes_1 (id=?)

RESULTADO: tudo conferido.
```

### `ddl.mjs dicionario --conferir`

```text
Dicionário e 8 diagramas de acordo com o DDL.
```
