# Rodada 032 — Banco, P0, mandato 04: CL-4 aplicada e decisões da P0 registradas no PR #13

**Data local:** 16/11/2026, 01h40 (America/Sao_Paulo). **Branch:** `claude/arquitetura-banco-rodada-1`. **PR:** [#13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13), rascunho, **sem merge**. **Mandato:** [Rodada 031 e Mandato 04](https://github.com/caiolunardi/GRADIP_Plataforma/blob/45263ac171efa0c523a98908f713f8d2ca216365/Contexto/rodadas/2026-11-16-031-banco-p0-aceite-e-mandato-04.md), pedido pelo responsável em 16/11/2026 às 01h05. **Aceite humano:** [D-039](https://github.com/caiolunardi/GRADIP_Plataforma/blob/45263ac171efa0c523a98908f713f8d2ca216365/Contexto/DECISOES.md#d-039--base-do-banco-escolhida-na-p0-16112026), com a declaração do responsável "aceito a recomendação do claude, bora continuar". **Revisão independente:** [REVISAO_INDEPENDENTE_CONFRONTO.md](https://github.com/caiolunardi/GRADIP_Plataforma/blob/4097d233d1852800fbdc9ee9a31911afa2085392/docs/auditorias/banco-claude-p0-20261115/REVISAO_INDEPENDENTE_CONFRONTO.md) e [rodada 030](https://github.com/caiolunardi/GRADIP_Plataforma/blob/45263ac171efa0c523a98908f713f8d2ca216365/Contexto/rodadas/2026-11-16-030-banco-p0-revisao-independente-confronto.md), no PR [#15](https://github.com/caiolunardi/GRADIP_Plataforma/pull/15). **Parecer do confronto:** [PARECER.md, seção 7](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/PARECER.md#7-decisões-para-fechar-o-p0), no PR [#18](https://github.com/caiolunardi/GRADIP_Plataforma/pull/18).

**Natureza.** Rodada só de documentação da proposta, das decisões e do contexto, como pede o mandato. O autor da proposta aplicou as correções; a conferência independente do diff e da ferramenta no SHA final fecha a etapa documental da P0 (D-039, "Estado da P0").

## Versões

| | SHA |
|---|---|
| Partida | `fb9d6077b6e125e7a6c6544e8e51586762b07a1e`. Antes de começar, o HEAD local, a branch no GitHub (`git ls-remote`) e o head do PR #13 eram esse SHA, sem commit posterior. |
| Documentação, SHA testado | `72a9797b7ffe8a141e9f301e7d80947beb9652c8`: regras, decisões, plano, ADRs, duas anotações do DDL e o dicionário gerado de novo |
| Entrega | o commit que traz este registro. Ele só muda `Contexto/`, fora do que a ferramenta confere. O SHA dele e a saída dos dois comandos nele estão na descrição do PR #13, porque um commit não pode conter o próprio SHA. |
| `main` | `c337c65addbc0295c8cc09d0a6617023f114c6c7`, sem mudança; nada a incorporar |
| PR #15 | lido em `45263ac` (mandato, D-039, rodadas 030 e 031) e em `19595db` (D-040, registrada às 01h20); não alterado |

## CL-4: a classificação das duas regras

A base é a seção 5 do [`FIDELIDADE_LEGADO.md`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/FIDELIDADE_LEGADO.md#5-força-da-evidência-e-escopo-exc-r07-e-aud-r04) do confronto, que atende ao achado N-01 e à condição C3 do parecer da P0. Os IDs foram preservados. A legenda de confiança do registro ganhou os dois valores novos, Indiciária e Parcial, com a definição de cada um.

| Regra | Em `fb9d607` | Agora | Evidência no legado (`a08959c`) |
|---|---|---|---|
| `EXC-R07` sem limite de pedidos por aluno | CI, Confirmado, vigente, testes P2 | CI, **Indiciária**: vigente no legado; confirmar com o Serviço de Graduação no P4 de Exclusão; testes P4 (Exclusão) | `sistemas/exclusao-disciplinas/formulario/src/Codigo.gs`, L567, L613–624, L632 e L698: o formulário mostra o histórico de vários pedidos e aceita novo envio. O arquivo limita só as disciplinas de cada pedido (L96 e L799). É evidência por ausência de condição |
| `AUD-R04` identificação do aluno fora da auditoria | CI, Confirmado, vigente, "para a auditoria" | CI, **Parcial**: equivalência ao legado só nos campos estruturados de identificação em `aud_alteracoes` (`valor_omitido = 1`); navegação e termos de busca (DP-10) e texto livre (DP-21) como diferenças deliberadas, com decisão antes do P3; testes P2 e P3 | `docs/sistemas/abertura-habilitacoes/AUDITORIA.md`, L28 (duas exceções confirmadas pelo responsável) e L55–64 (as quatro escolhas de 22/10/2026: 1 e 3 vão para a DP-10, 2 para a DP-21, e a 4 é equivalente) |

As notas abaixo das tabelas 5.4 e 5.8 do `docs/banco/REGRAS_DE_NEGOCIO.md` trazem o recorte, a ligação de cada diferença com a DP e com o teste e o que fecha cada regra.

**Referências alinhadas.** Onde a confiança ou o escopo divergiam da nova classificação:

| Arquivo | Antes | Depois |
|---|---|---|
| `docs/banco/RISCOS_E_LACUNAS.md`, DP-10 | sem relação com `AUD-R04` | diferença deliberada (escolhas 1 e 3 do legado) e prazo: antes do P3, com a instituição (DN-5) |
| `docs/banco/RISCOS_E_LACUNAS.md`, DP-21 | "o legado nunca copia" | nos campos de identificação; o legado grava o texto livre inteiro (escolha 2); diferença deliberada e prazo, como na DP-10 |
| `docs/banco/INTEGRIDADE_E_CONCORRENCIA.md`, seção 7.2 | "como no legado (AUD-R04)" | campos estruturados, equivalência parcial; texto livre na DP-21 e termos de busca na DP-10, antes do P3 |
| `docs/banco/adr/ADR-B005-auditoria-so-acrescimo-e-selo.md`, seções 1 e 4 | "Ele nunca copia" e "identificação do aluno também não" | o legado grava termos de busca e observações; a decisão 5 vale para os campos estruturados |
| `docs/banco/dominios/` (pessoas, matrículas, solicitações) | "para a auditoria" | `aud_alteracoes` ou auditoria de alterações |
| `docs/banco/dominios/habilitacoes/README.md` | nota da equipe, extensão na DP-21 | também o que fazer com identificação escrita no texto (DP-21, antes do P3) |
| `docs/banco/dominios/colacoes/README.md` | o evento não guarda identificação "(AUD-R04)" | desenho de `aud_eventos` ([ADR-B005](../../docs/banco/adr/ADR-B005-auditoria-so-acrescimo-e-selo.md)), fora do escopo da regra |
| `docs/banco/ddl/proposta/06_aud.sql` | `aud_eventos` citava `AUD-R04`; `aud_alteracoes` dizia "como no legado" | `aud_eventos` cita o ADR-B005 e a DP-10; `aud_alteracoes` cita `AUD-R04` para os campos estruturados e a DP-21 para o texto livre |

O DDL mudou só em duas linhas de anotação (`-- @retencao` de `aud_eventos` e `-- @finalidade` de `aud_alteracoes`), antes do `CREATE TABLE`. O `DICIONARIO_DE_DADOS.md` foi gerado de novo pela ferramenta e mudou em quatro linhas, as que reproduzem essas anotações e as regras citadas por tabela. Ficaram como estavam, por estarem de acordo com o novo escopo ou serem registro histórico: `docs/banco/contratos/README.md` (valor omitido continua omitido, que é `aud_alteracoes`), o `docs/banco/PARECER_RODADA_1.md` (relatório de `0bfa1b9`) e a rodada 027.

## Decisões da P0 registradas (D-039)

| Item | Decisão | Onde |
|---|---|---|
| Base e aceite humano | proposta Claude em `fb9d607`, com CL-1 a CL-4 e I-1 a I-4 | `docs/banco/PLANO_IMPLEMENTACAO.md`, seção 3.1 (com os critérios de aceite do P0, cada um com o estado); faixas do `README.md` e do `REGRAS_DE_NEGOCIO.md` |
| Princípios | adotados | faixa do `docs/banco/PRINCIPIOS.md` |
| DN-1 | atribuição e sessão válidas no instante de decisão do banco, dentro da unidade de trabalho | `ACE-R09` passa a DR, Confirmado, decidida (linha e ficha); ADR-B004, seção 8 |
| DP-01 | fluxo da seção 2 da governança e conferência automatizada das migrations no PR a partir do P2 | `RISCOS_E_LACUNAS.md` (resumo e ficha); `GOVERNANCA.md` (faixa, seções 5 e 8); ADR-B008 |
| ADRs | B001, B002, B005, B008, B009 e B010 APROVADOS; B003 APROVADO com a condição CL-3 e B006 com a I-4; B004 e B007 PROPOSTOS até as provas do P1 | índice `docs/banco/adr/README.md` e a linha "Data e estado" e a seção 8 de cada ficha |
| DN-2 e DN-3 | ensaiar no P1 o registro da recusa e do conflito dentro do batch; se for preciso o segundo batch, documentar a janela de perda da trilha e a evidência | `PLANO_IMPLEMENTACAO.md`, seção 4; `INTEGRIDADE_E_CONCORRENCIA.md`, seção 3 |
| DN-4 | I-5 opcional; avaliar o custo da reconstrução antes; só proteções estruturais | ADR-B007, seção 8 |
| DN-5 | DP-10 e DP-21 antes do P3, com a instituição | fichas da DP-10 e da DP-21; `PLANO_IMPLEMENTACAO.md`, seção 6 |
| Ordem do P4 | Trancamento Total como primeiro piloto de escrita; Grade pública antes ou junto | `PLANO_IMPLEMENTACAO.md`, seções 7, 7.1 e 11; `dominios/matriculas/README.md` |

**D-040.** Registrada no PR #15 às 01h20, depois do pedido: o Claude prepara e versiona as migrations, o ChatGPT as audita e testa num D1 local, e o responsável executa o Wrangler no PowerShell. Ela entrou nos papéis e nos passos 8 e 9 da `GOVERNANCA.md` e nos marcos do P1, sem mudar nenhuma outra decisão.

## Marcos mantidos no plano

| Pacote | Trabalho encaminhado pela D-039 | Onde |
|---|---|---|
| P1 | prova local do D1 pela rota real das migrations, com a CL-2, e ensaio do registro da recusa e do conflito; a parte remota (D1 descartável, custo e recuperação) segue o plano e a autorização específica | `PLANO_IMPLEMENTACAO.md`, seção 4: "Marcos da D-039" e duas linhas novas na tabela |
| P2 | CL-1 e I-1 para reenvios, CL-3 para UUIDs, I-3 para checksums e o gerador das migrations com a decisão da CL-2 | seção 5, entregável 7 e critérios de aceite |
| P3 | I-4 para a reserva por tentativa e a reconciliação; DP-10 e DP-21 antes | seção 6, entradas, entregável 3 e critérios |
| P4 | I-2 e as validações do piloto de Trancamento Total, com TRT-R01, TRT-R04 e TRT-R08 no P2 e TRT-R02, TRT-R07 e TRT-R09 no P4, como na seção 6 do `FIDELIDADE_LEGADO.md` do confronto | seção 7, "Piloto de escrita (D-039)" |

## Arquivos alterados

Diferença entre `fb9d607` e `72a9797`: 26 arquivos, todos em `docs/banco/`, 170 inserções e 84 remoções.

```
 docs/banco/ARQUITETURA.md                                       |  2 +-
 docs/banco/DICIONARIO_DE_DADOS.md                               |  8 ++---
 docs/banco/GOVERNANCA.md                                        | 16 +++++-----
 docs/banco/INTEGRIDADE_E_CONCORRENCIA.md                        |  6 ++--
 docs/banco/PLANO_IMPLEMENTACAO.md                               | 84 ++++++++++++++++++++++++++++++++++++++++++-------
 docs/banco/PRINCIPIOS.md                                        |  2 +-
 docs/banco/README.md                                            | 10 +++---
 docs/banco/REGRAS_DE_NEGOCIO.md                                 | 31 +++++++++++++-----
 docs/banco/RISCOS_E_LACUNAS.md                                  | 11 +++++--
 docs/banco/adr/ADR-B001-monolito-modular-escritor-unico.md      |  4 +--
 docs/banco/adr/ADR-B002-modelo-hibrido-de-solicitacoes.md       |  4 +--
 docs/banco/adr/ADR-B003-chaves-e-referencias.md                 |  4 +--
 docs/banco/adr/ADR-B004-unidade-de-trabalho-em-um-batch.md      |  4 +--
 docs/banco/adr/ADR-B005-auditoria-so-acrescimo-e-selo.md        |  8 ++---
 docs/banco/adr/ADR-B006-google-por-adaptador-e-fila.md          |  4 +--
 docs/banco/adr/ADR-B007-ddl-anotado-como-fonte.md               |  4 +--
 docs/banco/adr/ADR-B008-governanca-por-pr-para-o-banco.md       |  6 ++--
 docs/banco/adr/ADR-B009-habilitacao-de-modulos-por-ambiente.md  |  4 +--
 docs/banco/adr/ADR-B010-direcao-das-dependencias-em-execucao.md |  4 +--
 docs/banco/adr/README.md                                        | 22 ++++++-------
 docs/banco/ddl/proposta/06_aud.sql                              |  4 +--
 docs/banco/dominios/colacoes/README.md                          |  2 +-
 docs/banco/dominios/habilitacoes/README.md                      |  2 +-
 docs/banco/dominios/matriculas/README.md                        |  4 +--
 docs/banco/dominios/pessoas/README.md                           |  2 +-
 docs/banco/dominios/solicitacoes/README.md                      |  2 +-
 26 files changed, 170 insertions(+), 84 deletions(-)
```

A entrega acrescenta este registro e muda `Contexto/ATUAL.md` (uma seção no topo e um item na lista do ponto de entrada) e `Contexto/MANDATOS_BANCO_CLAUDE_GROK.md` (seção B). Nenhum arquivo fora de `docs/banco/` e de `Contexto/` muda.

## Execução

**Ambiente.** Contêiner Linux, Node v22.23.4, `node:sqlite` com SQLite 3.53.4, SQLite em memória e os dados fictícios da própria ferramenta; árvore inteira do repositório no SHA testado; nenhum acesso à rede durante os comandos.

| Comando, em `72a9797` | Código | Resultado |
|---|---|---|
| `node --no-warnings docs/banco/ferramentas/ddl.mjs conferir` | 0 | 81 linhas; 103 tabelas, 196 índices criados, 2 visões e 8 gatilhos; convenções, dependências e documentação conferem; 51 verificações "ok"; 15 planos de consulta; "RESULTADO: tudo conferido." (anexo A) |
| `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir` | 0 | "Dicionário e 8 diagramas de acordo com o DDL." |

**Mesma saída de `fb9d607`.** Os dois comandos rodados na árvore de `fb9d607` (extraída por `git archive`) têm saída byte a byte igual à de `72a9797` (`diff` vazio): a correção não mudou nenhum cenário nem plano. SHA-256 das saídas em `72a9797`: `conferir` `90688ec6bbadf5bf32e9a994142ef92b9dc46b6091ef3ddc1b0ee9eac39c0633`; `dicionario --conferir` `9e62e7c07d7e71c4364e961d4663b3a3bac148d2f1b3dc188ef3d54d7c01a7de`.

**Esquema e dados semeados iguais.** Um roteiro de conferência fora do repositório carregou os 18 arquivos do DDL de cada versão num SQLite em memória, como a ferramenta, e comparou `sqlite_master` (428 objetos: 103 tabelas, 315 índices contando os automáticos, 2 visões e 8 gatilhos) e as 388 linhas semeadas. Os hashes coincidem: `sqlite_master` `370d5814914a92ba2586723d860367929e100d88e8ba1e4835161940bd62083f`; dados `48c3407ad580a566d260179f4aa587e512d11b219607a59b9691c2b3f882a4a0`. A mudança no DDL é só de comentário.

**Escopo documental.** `git diff --name-only fb9d607` só lista arquivos em `docs/banco/` e `Contexto/`. Em `docs/banco/ddl/`, as duas linhas mudadas começam por `--`.

## Pendências do P1 e depois

- **P1 local, sem conta:** a rota real das migrations com a CL-2 e o ensaio da recusa e do conflito no batch (DN-2 e DN-3), junto com os portões G-D1-01 a G-D1-03 na parte local.
- **P1 remoto, com autorização específica:** D1 descartável, medições (latência, linhas lidas, volume, 10 ms de CPU diante da DP-16), recuperação (Time Travel e cópia fora da Cloudflare) e a confirmação dos limites. Pela D-040, o responsável executa o Wrangler; o banco é apagado no fim.
- **ADR-B004 e ADR-B007** voltam ao responsável com o resultado do P1.
- **Antes do P3:** DP-10 e DP-21, com a instituição (DN-5).
- **P4 de Exclusão:** confirmar `EXC-R07` com o Serviço de Graduação.
- **Observação herdada da revisão independente:** no PR #18, a observação de CC-C2 no log cita a I-2, embora o comparativo aponte a I-1 como correção. O PR #18 não foi alterado nesta rodada; a correção certa é a I-1, como está no plano.

## Limites respeitados

- Nenhum SQL em banco remoto, nenhum D1 criado, nenhuma migration, Worker, API, autenticação ou Apps Script; nenhum dado real ou pessoal. O DDL mudou só em comentário.
- Os PRs #1, #11, #15 e #18 e o legado só foram lidos.
- `Contexto/ATUAL.md` recebe uma seção no topo, como nos PRs #15 e #18; o merge de mais de um deles pode pedir resolução de conflito nesse arquivo.

## Próximo passo

Conferência independente do diff e da ferramenta no SHA final do PR #13. Depois dela, a parte local do P1. A parte remota só começa com a autorização expressa do responsável.

## Anexo A: saída de `conferir` em `72a9797`

```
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
