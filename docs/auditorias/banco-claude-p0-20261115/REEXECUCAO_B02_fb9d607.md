# B-02 — Reexecução independente em fb9d607

**Data** · 15/11/2026 (São Paulo)  
**Escopo** · PR #13, commit `fb9d6077b6e125e7a6c6544e8e51586762b07a1e`. [Rodada 028 do autor](https://github.com/caiolunardi/GRADIP_Plataforma/blob/fb9d6077b6e125e7a6c6544e8e51586762b07a1e/Contexto/rodadas/2026-11-15-028-banco-p0-vigencia-relogio.md)

## Proveniência

- HEAD desanexado em `fb9d6077b6e125e7a6c6544e8e51586762b07a1e`, árvore `74ada1345c61182950b182233141100da07a6511`.
- Todos os 216 arquivos, a árvore completa e o objeto do commit foram conferidos pelos SHAs do Git. O checkout foi obtido a partir dos objetos do repositório.
- `git status --porcelain=v1 --untracked-files=all` devolveu saída vazia antes e depois das duas execuções.
- Ambiente Linux, Node `v24.22.1`, SQLite `3.53.4` em memória, com dados fictícios.

## Comandos executados da raiz do checkout

```sh
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir
```

| Comando | Código de saída | Bytes no stderr | SHA-256 do stdout |
| --- | ---: | ---: | --- |
| `conferir` | 0 | 0 | `90688ec6bbadf5bf32e9a994142ef92b9dc46b6091ef3ddc1b0ee9eac39c0633` |
| `dicionario --conferir` | 0 | 0 | `9e62e7c07d7e71c4364e961d4663b3a3bac148d2f1b3dc188ef3d54d7c01a7de` |

SHA-256 de `docs/banco/ferramentas/ddl.mjs` · `4c4585b1f38d5c9ee64d5f05592f883ad1477bb25fd313e90a9c85bb3137e22c`. O hash da ferramenta e o da saída de `conferir` coincidem com a Rodada 028. [Execuções independentes anteriores](REEXECUCAO_B02.md)

## Saída integral de `conferir`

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

## Saída integral de `dicionario --conferir`

```text
Dicionário e 8 diagramas de acordo com o DDL.
```
