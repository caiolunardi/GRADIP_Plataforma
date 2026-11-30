# Rodada 027 — Banco, P0, mandato 01: B-01 corrigido no PR #13

**Data local:** 15/11/2026, 14h15 (America/Sao_Paulo). **Branch:** `claude/arquitetura-banco-rodada-1`. **PR:** [#13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13), rascunho, **sem merge**. **Mandato:** [Mandato 01 da P0 do banco](https://github.com/caiolunardi/GRADIP_Plataforma/blob/faf19ce9ab99456a4aa614d812c1b9197c38f606/Contexto/rodadas/2026-11-15-banco-p0-mandato-01-b01.md), pedido pelo responsável em 15/11/2026 às 10h51. **Auditoria:** PR [#15](https://github.com/caiolunardi/GRADIP_Plataforma/pull/15), [achado B-01](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2cee1c858cc61d8bc0f52f6ab17bae88b6066114/docs/auditorias/banco-claude-p0-20261115/PARECER_P0.md#b-01--bloqueante-p0--concessão-de-acesso-não-participa-do-predicado-transacional-de-escrita). As evidências da auditoria continuam no PR #15, que esta rodada não alterou.

## Versões

| | SHA |
|---|---|
| Partida | `0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9`, o SHA auditado. Era o HEAD da branch quando o trabalho começou: não havia commit posterior, e a correção foi feita sobre ele. |
| Correção | `892b2b2bca35de540429492f3c67f0627424e48d` (14h05): contrato de escrita, documentos e ferramenta |
| Complemento, SHA testado | `ee9f299aedca34212adaacb5302d5fa7be048eda` (14h13): a tabela de motivos de recusa passa a listar as duas condições da classe CONTA_INSTITUCIONAL; só documentação, e o `ddl.mjs` é o mesmo de `892b2b2` |
| Entrega | o commit que traz este registro. Ele só muda `Contexto/`, fora do que a ferramenta confere. O SHA dele está na descrição do PR #13, porque um commit não pode conter o próprio SHA. |
| `main` | `c337c65addbc0295c8cc09d0a6617023f114c6c7`, incorporada antes da auditoria e sem mudança até esta entrega |

## Predicado adotado

Toda operação de alteração continua sendo um único batch ([ADR-B004](../../docs/banco/adr/ADR-B004-unidade-de-trabalho-em-um-batch.md), revisto). A instrução 1 cria a marca em `sis_execucoes_em_curso` só se três coisas valem no estado da transação que grava:

- **A, autorização (ACE-R09, nova).** Na classe PERFIL: conta não bloqueada; atribuição da pessoa (ou da unidade) dona da conta, não revogada e vigente em `$agora`; perfil ativo que inclui a operação, e operação ativa; recurso no escopo, quando o contrato do módulo tem escopo (na grade, GH-R07); sessão da conta aberta e não expirada. Na classe CONTA_INSTITUCIONAL: conta não bloqueada, operação ativa, sessão aberta e, quando a operação altera um registro, o registro ser da conta.
- **B, pré-condição de negócio:** versão lida, estado esperado e unicidade entre tabelas.
- **C, execução nova:** o `execucao_id` ainda não tem evento.

A instrução 2 lê as mesmas condições, montadas da mesma lista, e nenhuma instrução depende dela. As escritas (auditoria, alteração, linha do tempo, alterações campo a campo e tarefas) dependem só da marca, e a última instrução a apaga. Depois do batch, o Worker decide pelo número de linhas da instrução 1 e, se nenhuma, pela classificação, nesta ordem: SUCESSO, NEGADO (com o motivo da primeira condição falsa de A), repetição, chave reaproveitada e CONFLITO. A recusa grava só o evento `ACE.ACESSO.NEGAR`, num batch próprio. `$conta` vem da sessão conferida pelo servidor (`ace_sessoes.identidade_id`), nunca da página, e `$agora` vem do relógio do Worker, lido uma vez por requisição. Revogação, bloqueio e sessão encerrada valem pela situação gravada, não pelo horário. A checagem prévia do Worker continua, para responder logo e achar a atribuição, mas não admite escrita.

Texto completo em [INTEGRIDADE_E_CONCORRENCIA.md](../../docs/banco/INTEGRIDADE_E_CONCORRENCIA.md), seção 3, e [AUTENTICACAO_E_PERMISSOES.md](../../docs/banco/AUTENTICACAO_E_PERMISSOES.md), seção 3.1. O DDL não mudou: as colunas de que a guarda precisa já existiam (`revogada_em`, `inicio_em`, `fim_em`, `bloqueada_em`, `encerrada_em`, `expira_em`, `ativo`, `ativa` e `gh_escopos_edicao`).

## Arquivos alterados

Em `892b2b2` (13 arquivos, 586 linhas acrescentadas e 110 retiradas):

| Arquivo | Mudança |
|---|---|
| `docs/banco/ferramentas/ddl.mjs` | molde geral (`unidadeDeTrabalho`, `autorizacaoPerfil`, `autorizacaoConta`, `decidir`, `registrarRecusa`); as escritas da ferramenta no molde novo; cenários C3c e C12a a C12l; planos das duas guardas |
| `docs/banco/INTEGRIDADE_E_CONCORRENCIA.md` | seção 3 reescrita (guarda, classificação, origem dos parâmetros, decisão, motivos e o B-01); exemplos das seções 4 e 5; invariante na seção 1; linha na seção 12 |
| `docs/banco/AUTENTICACAO_E_PERMISSOES.md` | seção 3.1 nova (classes, quando cada condição vale, relógio, ordem, fronteira, limite e cenários); seções 1, 3, 5 e 8 |
| `docs/banco/adr/ADR-B004-unidade-de-trabalho-em-um-batch.md` | revisto; continua PROPOSTO |
| `docs/banco/PLANO_IMPLEMENTACAO.md` | portões G-D1-01 e G-D1-03, medição do P1 e critérios do P2 e do P3 |
| `docs/banco/REGRAS_DE_NEGOCIO.md` | ACE-R09, com ficha (162 regras, 7 fichas) |
| `docs/banco/INTEGRACOES_GOOGLE.md` | guarda da classe SISTEMA na conclusão de tarefa pelo adaptador |
| `docs/banco/ARQUITETURA.md`, `GOVERNANCA.md`, `GUIA_NOVO_MODULO.md`, `README.md`, `ferramentas/README.md` | referências ao molde novo e aos cenários C1 a C12 |
| `docs/banco/PARECER_RODADA_1.md` | nota no topo: o parecer descreve `0bfa1b9`, e os números e o veredito dele são os da versão auditada |

Em `ee9f299`: `docs/banco/INTEGRIDADE_E_CONCORRENCIA.md` (as condições `operacao_ativa` e `titular` na tabela de motivos). No commit de entrega: este registro, `Contexto/ATUAL.md` e `Contexto/MANDATOS_BANCO_CLAUDE_GROK.md`, seção B.

## Evidência por critério

| Critério | Onde está | Prova na ferramenta |
|---|---|---|
| Mandato, seção 1: a concessão vale quando a transação admite a escrita, no molde geral; prova principal em `TRT.PEDIDO.CONCLUIR` | INTEGRIDADE, seção 3; ADR-B004, seção 4 | C12b e C12c recusam; C12a conclui. Todas as escritas da ferramenta usam o mesmo molde: `TRT.PEDIDO.CONCLUIR`, `TRT.ALUNO.AVISAR`, `GH.LINHA.SALVAR` e o envio e a correção da colação |
| 2.1: a marca depende da operação ativa, do ator, da conta, da sessão, da atribuição vigente, do perfil com a operação e do escopo; a conta verificada no servidor liga o ator à atribuição | INTEGRIDADE, seção 3 (guarda e origem dos parâmetros) | C12f a C12j e C12l (vigência, sessão, conta, perfil sem a operação, escopo e atribuição de outra pessoa); mutações M1, M2 e M4 a M8. Perfil ou operação desativados não têm cenário próprio (ver as limitações) |
| 2.2: quando valem início, fim, revogação e bloqueio; papel da checagem prévia; ordem entre revogação e escrita; relógio; fronteira entre o Worker e o banco | AUTENTICACAO, seção 3.1 | C12b (revogação depois da checagem prévia); C12c (revogação gravada com horário 5 s depois do `$agora` da escrita, recusada pela situação); C12f, C12g e C12h |
| 2.3: estado, versão, idempotência e atomicidade; recusa sem efeito de negócio; auditoria da recusa; recusa, conflito e repetição distinguidos; repetição depois da revogação sem revelar dados | INTEGRIDADE, seção 3 (tabelas de decisão e de motivos); ficha da ACE-R09 | de C12b a C12l, a mesma comparação de antes e depois: pedido, versão, linha do tempo, eventos de sucesso, alterações, marcas e tarefas iguais, e só `ACE.ACESSO.NEGAR` gravado. C12e: a repetição depois da revogação dá NEGADO, não devolve o resultado registrado, e a recusa vai numa chave nova. C1b (CONFLITO), C1c (repetição), C2 (lote desfeito). Mutação M3 |
| 2.4: exemplos revisados; tabela das classes PERFIL, CONTA_INSTITUCIONAL e SISTEMA; pendências de negócio | INTEGRIDADE, seções 3 a 5; INTEGRACOES, seção 3; AUTENTICACAO, seção 3.1 (tabela das classes; DP-02 e prazos de sessão do P3 como pendências) | C3c (envio do aluno, CONTA_INSTITUCIONAL, recusado com a sessão encerrada); C11c (correção da colação, com a titularidade na guarda) |
| Ajustes em ADR-B004, integridade, autenticação, plano e `ddl.mjs`; DDL só se preciso | arquivos acima; DDL sem mudança | `dicionario --conferir` com código 0 |
| B-01, aceite: a prova negativa falha no desenho anterior e passa no revisado | INTEGRIDADE, seção 3, "Por que a autorização entra na marca" | C12d (molde de `0bfa1b9`: conclui o pedido) e C12c (molde novo: recusa), no mesmo estado e com a mesma comparação, com C12a ao lado |
| B-01, aceite: nenhum caminho de escrita reutiliza permissão sem limite de validade documentado | AUTENTICACAO, seção 3.1 (fronteira e limite) | toda classe que escreve é conferida dentro do batch. O que o banco não revalida é a conta no Google, que vale até `expira_em` da sessão; o corte imediato é `ACE.IDENTIDADE.BLOQUEAR`, que a guarda respeita (C12h) |

**Casos da seção 3 do mandato.**

| Caso exigido | Cenários |
|---|---|
| Conclusão autorizada | C12a (e C1a) |
| Revogação confirmada antes da escrita | C12b, com a revogação feita pela operação `ACE.ATRIBUICAO.REVOGAR` (que também encerra as sessões, ACE-R06) depois da checagem prévia; C12c, o caso controlado, só com a atribuição revogada e todo o resto válido |
| Concessão expirada | C12f (vencida e ainda não iniciada) |
| Sessão encerrada | C12g (saída e expiração); C3c (aluno) |
| Escopo divergente | C12j (grade, GH-R07: a aba PSA é gravada e a aba PSC é recusada com FORA_DO_ESCOPO) |
| Conflito, repetição e falha de uma instrução | C1b e C11c (CONFLITO); C1c (repetição); C2 (o lote inteiro desfeito, no SQLite) |
| Diferença entre a versão auditada e a corrigida | C12d contra C12c, no mesmo estado e com a mesma comparação; controle positivo em C12a |
| Além do exigido | C12e (repetição depois da revogação), C12h (conta bloqueada), C12i (perfil sem a operação), C12k (tarefa e mensagem que não nascem) e C12l (atribuição de outra pessoa) |

## Execução

Da raiz do repositório, com a árvore limpa antes e depois (`git status --porcelain` vazio), Node.js v22.23.4 e SQLite 3.53.4 (`node:sqlite`, em memória), só com dados fictícios:

| SHA | Comando | Código | Resultado |
|---|---|---|---|
| `ee9f299` | `node --no-warnings docs/banco/ferramentas/ddl.mjs conferir` | 0 | "RESULTADO: tudo conferido."; 43 verificações ok e nenhuma FALHA; 15 planos de consulta, todos com índice; stderr vazio; saída no anexo A, igual byte a byte à de `892b2b2` |
| `ee9f299` | `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir` | 0 | "Dicionário e 8 diagramas de acordo com o DDL."; stderr vazio |
| `0bfa1b9`, para comparar | os mesmos dois | 0 e 0 | 30 verificações ok e 13 planos, os números relatados antes da auditoria |

O `0bfa1b9` foi rodado numa cópia inteira da árvore, exportada com `git archive` para uma pasta temporária. A ferramenta confere links que saem de `docs/banco/`, então precisa do repositório inteiro: com só `docs/banco/` exportada, ela acusa 5 links quebrados para `docs/`.

Para a reexecução independente (B-02): o `ddl.mjs` de `ee9f299` (igual ao de `892b2b2`) tem SHA-256 `3a6d7a38a05a3d27fb094ab82a3721ef46a0b2e32ded894ad7f8cd2f1a3b7546` (blob `9cba5eeb822fa1e1c8a14590acf0db56f7276a52`); o de `0bfa1b9`, `fc319cdc3d3137252346fa53ffa81570288aed2f3e46feb33009897750452a28`. A saída de `conferir` não tem data nem tempo de execução, e a do anexo A tem SHA-256 `019a2111c8d7709979f804cd5300bcc4195f52c8fd13ffe6f1d991201aa64b44`.

Contagens: DDL igual ao de `0bfa1b9` (`git diff 0bfa1b9 ee9f299 -- docs/banco/ddl/` vazio; 103 tabelas, 196 índices, 2 visões, 8 gatilhos); regras, de 161 para 162; fichas, de 6 para 7; verificações, de 30 para 43; planos, de 13 para 15 (as duas guardas, que só fazem buscas por índice).

## Mutações

Para conferir que cada condição da guarda é necessária, a ferramenta foi rodada oito vezes, cada vez numa cópia da árvore de `892b2b2` com uma única mudança no `ddl.mjs` (script no anexo B). As oito terminaram com código 1:

| Mutação | Cenários que falham |
|---|---|
| M1, sem `atribuicao_nao_revogada` | C12b, C12c, C12e, C12k |
| M2, sem `sessao_aberta` (nas duas classes) | C3c, C12b, C12g |
| M3, repetição decidida antes da autorização | C12e |
| M4, sem `conta_ativa` na classe PERFIL | C12h |
| M5, sem `escopo` | C12j |
| M6, sem `atribuicao_vigente` | C12f |
| M7, sem `perfil_com_operacao` | C12i |
| M8, sem `atribuicao_da_conta` | C12l |

## Decisões da proposta e estado

| Decisão | Estado |
|---|---|
| ACE-R09: a autorização vale dentro da transação que grava (ficha e linha em `REGRAS_DE_NEGOCIO.md`) | Proposta |
| ADR-B004: autorização na marca, com classificação e recusa dentro da escrita | Revisto; continua PROPOSTO |
| Ordem de decisão (NEGADO antes da repetição) e códigos de motivo (CONTA_BLOQUEADA, ATRIBUICAO_DE_OUTRA_CONTA, ATRIBUICAO_REVOGADA, ATRIBUICAO_FORA_DA_VIGENCIA, PERFIL_SEM_OPERACAO, FORA_DO_ESCOPO, OPERACAO_INATIVA, SESSAO_INVALIDA) | Propostos |
| Recusa registrada só com `ACE.ACESSO.NEGAR`, numa chave nova quando a pedida já tem evento | Proposta |
| G-D1-01 também confere no D1 a guarda e a classificação (C1 e C12) | Critério do plano, proposto |
| DDL | Sem mudança |
| O que a conta de setor escreve (DP-02) e prazos de sessão da equipe e do aluno (pacote P3) | Pendências de negócio; não mudam a guarda |
| Aceite da P0 | Pendente: nova revisão independente e decisão do responsável |

## Limitações que ainda dependem de prova

- **SQLite local não é o D1.** Que o batch do D1 desfaz tudo quando uma instrução falha, que a guarda e a classificação leem o estado do próprio batch e que o D1 informa quantas linhas a instrução 1 inseriu é o portão G-D1-01 do pacote P1, no D1 local e num D1 remoto descartável.
- **Reexecução independente (B-02).** Cabe ao auditor, no SHA auditado e no corrigido; os números acima são do autor.
- **Condições só com cenário positivo.** A titularidade na classe CONTA_INSTITUCIONAL (C11c) e o perfil ou a operação ativos estão na guarda, mas nenhum cenário recusa uma escrita por elas: não há correção de pedido de outra conta, nem perfil ou operação desativados. Ficam para os testes do pacote P2, um por regra.
- **Classe SISTEMA.** A guarda do adaptador, das rotinas e das reações está descrita, sem cenário novo nesta rodada; o ensaio do adaptador é do pacote P3.
- **Evento de CONFLITO.** O registro num segundo batch está descrito, mas a ferramenta não o grava; fica para os testes do pacote P2.
- **Conta desativada no Google.** Mantém a sessão da plataforma até `expira_em`; o corte imediato é o bloqueio na plataforma, e o prazo da sessão é decisão do P3.
- **Custo.** As leituras a mais de cada escrita entram na medição do P1 (RI-04 e RI-17).
- **Fora deste mandato.** Os achados não bloqueantes N-01 a N-08 da auditoria e a condição C3 dela (confiança de EXC-R07 e AUD-R04) continuam abertos.

## Limites respeitados

Nenhum banco D1 criado, nenhum SQL em banco remoto, nenhuma migration, Worker, API, login, Apps Script ou planilha real alterados; nenhum dado pessoal, ID real ou credencial no Git; nenhum merge nem deploy. O PR #13 continua em rascunho.

## Independência

Foi lida a auditoria da própria proposta (PR #15). As outras propostas de arquitetura do banco (PRs #1 e #11) continuam não lidas.

## Próximo passo

Nova revisão independente da P0 sobre o SHA de entrega, com a reexecução do B-02, e decisão do responsável sobre o aceite, a ser registrada em `Contexto/DECISOES.md`. O merge do PR #13 e o pacote P1 exigem autorizações próprias.

## Anexo A: saída de `conferir` em `ee9f299`

Código de retorno 0; stderr vazio.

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

## Anexo B: script das mutações

Rodado com Python 3, de dentro de `docs/banco/ferramentas/`, numa cópia da árvore de `892b2b2` exportada com `git archive`. Ele cria `ddl_mutante.mjs` ao lado do `ddl.mjs`, roda a ferramenta e apaga a cópia no fim.

```python
import subprocess, re, sys, os
base = open('ddl.mjs', encoding='utf-8').read()
mut = {
  'M1 sem atribuicao_nao_revogada': ("  ['atribuicao_nao_revogada', 'ATRIBUICAO_REVOGADA', 'EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $atribuicao AND revogada_em IS NULL)'],\n", ''),
  'M2 sem sessao_aberta (perfil e conta)': ("  SESSAO_ABERTA,\n];", '];'),
  'M3 repeticao antes da autorizacao': ("  if (falsas.length) return", "  if (falsas.length && c.anterior_resultado === null) return"),
  'M4 sem conta_ativa no perfil': ("const autorizacaoPerfil = (operacao, escopo) => [\n  CONTA_ATIVA,\n", "const autorizacaoPerfil = (operacao, escopo) => [\n"),
  'M5 sem escopo': ("  ...(escopo ? [['escopo', 'FORA_DO_ESCOPO', escopo]] : []),\n", ''),
  'M6 sem atribuicao_vigente': ("  ['atribuicao_vigente', 'ATRIBUICAO_FORA_DA_VIGENCIA', 'EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $atribuicao AND inicio_em <= $agora AND (fim_em IS NULL OR fim_em > $agora))'],\n", ''),
  'M8 sem atribuicao_da_conta': ("  ['atribuicao_da_conta', 'ATRIBUICAO_DE_OUTRA_CONTA', 'EXISTS (SELECT 1 FROM ace_atribuicoes AS a JOIN ace_identidades AS i ON i.id = $conta WHERE a.id = $atribuicao AND (a.pessoa_id = i.pessoa_id OR a.unidade_id = i.unidade_id))'],\n", ''),
  'M7 sem perfil_com_operacao': ("  ['perfil_com_operacao', 'PERFIL_SEM_OPERACAO',", "  ...[]||['perfil_com_operacao', 'PERFIL_SEM_OPERACAO',"),
}
for nome, (de, para) in mut.items():
    n = base.count(de)
    if nome.startswith('M2'):
        assert n == 2, (nome, n)
    else:
        assert n == 1, (nome, n)
    texto = base.replace(de, para)
    if nome.startswith('M7'):
        # remove a condição perfil_com_operacao inteira (uma linha)
        texto = re.sub(r"\n  \.\.\.\[\]\|\|\['perfil_com_operacao'.*?\],\n", "\n", texto)
    open('ddl_mutante.mjs', 'w', encoding='utf-8').write(texto)
    p = subprocess.run(['node', '--no-warnings', 'ddl_mutante.mjs', 'conferir'], capture_output=True, text=True)
    falhas = [l.split(':')[0].replace('FALHA', '').strip() for l in p.stdout.splitlines() if l.strip().startswith('FALHA')]
    print(f'{nome}: código {p.returncode}; cenários que falham: {", ".join(falhas) or "nenhum"}' + (f'; erro: {p.stderr.strip()[:200]}' if p.stderr.strip() else ''))
os.remove('ddl_mutante.mjs')
```

Saída:

```text
M1 sem atribuicao_nao_revogada: código 1; cenários que falham: C12b, C12c, C12e, C12k
M2 sem sessao_aberta (perfil e conta): código 1; cenários que falham: C3c, C12b, C12g
M3 repeticao antes da autorizacao: código 1; cenários que falham: C12e
M4 sem conta_ativa no perfil: código 1; cenários que falham: C12h
M5 sem escopo: código 1; cenários que falham: C12j
M6 sem atribuicao_vigente: código 1; cenários que falham: C12f
M8 sem atribuicao_da_conta: código 1; cenários que falham: C12l
M7 sem perfil_com_operacao: código 1; cenários que falham: C12i
```
