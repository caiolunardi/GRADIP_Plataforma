# Matrículas e trancamentos: exclusão de disciplinas, trancamento parcial e trancamento total

> **Atualização de 28/11/2026:** o trancamento total tem [implementação candidata de piloto](../../../formularios/TRANCAMENTO_TOTAL.md): recebimento, consulta própria e atendimento básico da equipe, com a migration 0047 preparada e sem aplicação remota. Exclusão/trancamento parcial e as demais operações descritas abaixo continuam propostas. O estado de implantação é o do Contexto; os relatos do legado abaixo são o retrato de 12/11.


> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Registro arquitetural de origem: DDL proposto; a atualização do piloto TRT está indicada acima. Cobre três módulos da camada Domínio, cada um com um tipo de pedido sobre o núcleo de solicitações: `exc` (exclusão de disciplinas), `trp` (trancamento parcial) e `trt` (trancamento total). O que todo pedido tem (envio, identificação do solicitante, recibo, Meus pedidos, fila de identificação) está em [solicitações](../solicitacoes/README.md) e não se repete aqui.

## 1. Estado

| Processo | Legado | Proposta |
|---|---|---|
| Exclusão de disciplinas | formulário 1.2 no main, não homologado no `/exec`; gerenciador fora do repositório (L-01) | `exc` com os dois estados conhecidos e conclusão por disciplina |
| Trancamento parcial | formulário 1.2 no main, não homologado; gerenciador fora do repositório (L-01) | `trp` incompleto de propósito: só o estado inicial e as leituras da equipe |
| Trancamento total | formulário 1.3 no main, não homologado; gerenciador 1.1 no main, não implantado; o 1.0 está em uso restrito e não confere acesso no servidor | `trt` completo: concluir, reabrir, avisar e anotar |

As fichas das três fontes estão no [INVENTARIO_LEGADO.md](../../INVENTARIO_LEGADO.md), seções 3.6 a 3.8. O que é novo em relação ao legado:

- **Exclusão:** um pedido com itens, em vez de uma linha por disciplina ligada às outras pelo Pedido ID; cada disciplina tem situação, data e autor da conclusão próprios, e o pedido se encerra sozinho quando a última é concluída (EXC-R05).
- **Trancamento parcial:** as disciplinas viram linhas, em ordem de preferência, em vez de seis colunas repetidas; o texto da declaração de ciência, que muda a cada semestre, fica registrado pela versão aceita (TRP-R05).
- **Trancamento total:** cada conclusão e cada reabertura ficam na linha do tempo, em vez de uma "Data de Conclusão" que reabrir apaga (TRT-R02); o aviso é uma mensagem com estado, em vez da coluna "E-mail Enviado" com a reserva "ENVIANDO…" (TRT-R07, INT-R05).
- **Nos três:** toda operação da equipe confere o perfil no servidor (ACE-R05), e a disciplina é uma referência à base (`ec_disciplinas`), guardando o código e o nome como ficaram no envio.

## 2. Módulos e tabelas

| Módulo | Tabelas | DDL | Migration futura | Depende de |
|---|---|---|---|---|
| `exc` | `exc_pedidos` (subtipo), `exc_pedido_habilitacoes`, `exc_itens` | [20_exc.sql](../../ddl/proposta/20_exc.sql) | `0020_exc_exclusao_disciplinas` | 0002, 0003, 0008, 0010 |
| `trp` | `trp_pedidos` (subtipo), `trp_itens` | [21_trp.sql](../../ddl/proposta/21_trp.sql) | `0021_trp_trancamento_parcial`, só depois da L-01 | 0008, 0010 |
| `trt` | `trt_pedidos` (subtipo) | [22_trt.sql](../../ddl/proposta/22_trt.sql) | `0047_trt_trancamento_total` | 0008 |

Os três ficam no pacote P4. Pela decisão D-039 do repositório (16/11/2026), o trancamento total é o primeiro piloto de escrita; na ordem sugerida para os demais, a exclusão vem em seguida e o trancamento parcial vem depois das habilitações, porque espera a L-01 ([PLANO_IMPLEMENTACAO.md](../../PLANO_IMPLEMENTACAO.md), seção 7.1). Diagrama: [diagramas/solicitacoes.md](../../diagramas/solicitacoes.md).

## 3. Fluxo

O envio dos três segue o núcleo ([solicitações](../solicitacoes/README.md), seção 3.1): conta institucional, janela do serviço do módulo aberta (INS-R06), identificação pela sessão, tudo gravado num batch e recibo "não responder" (INT-R02) que, se falhar, não desfaz o pedido (INT-R03). O catálogo da proposta aceita, nos três, pedido de quem ainda não tem cadastro confirmado, porque os formulários do legado não exigem cadastro; confirmar isso é a DP-06. Abaixo, só o que é de cada tipo.

### 3.1 Exclusão de disciplinas

O aluno informa o ano de ingresso (de 1950 ao ano atual, EXC-R10), o curso e as habilitações (`exc_pedido_habilitacoes`), se concluirá o curso no semestre, a declaração de ciência, as observações (texto N3, até 4.000 caracteres, SOL-R09) e de 1 a 6 disciplinas (EXC-R02), cada uma pelo código e pela turma (texto de até 20 caracteres, EXC-R09). A página mostra o aviso de prazo com a data de fim da retificação de matrícula do semestre (EXC-R11, `ins_periodos_letivos`).

Cada disciplina é procurada na base pelo código: o nome vem do cadastro, um código antigo é trocado pelo atual e um código fora do cadastro aceita o nome digitado (EXC-R04). O item guarda o código e o nome como ficaram, e a referência à disciplina quando ela existe. A mesma disciplina duas vezes no pedido é recusada pelo índice único (EXC-R03). Se a disciplina já está num pedido pendente do mesmo aluno, a página avisa e deixa enviar (EXC-R06); não há limite de pedidos por aluno (EXC-R07).

A equipe atende em ordem de chegada (EXC-R08). Decidir é por disciplina (`EXC.ITEM.DECIDIR`, excluída ou indeferida com motivo, com a versão do item, EXC-R12): quando a última disciplina pendente é concluída, o mesmo batch passa o pedido a CONCLUIDO, com o evento na linha do tempo (EXC-R05, ficha na seção 4 do [REGRAS_DE_NEGOCIO.md](../../REGRAS_DE_NEGOCIO.md)). Pedido processado não volta: não há operação de reabrir (EXC-R08).

O que o gerenciador do legado faz além disso não é conhecido, porque ele está fora do repositório (L-01): se a equipe pode recusar uma disciplina, se avisa o aluno na conclusão, se há outras situações além de "concluído". A proposta não inventa nenhuma delas, e o levantamento com o Serviço de Graduação vem antes do pacote P4 do módulo (RI-07).

### 3.2 Trancamento parcial

O aluno informa os créditos-aula em que está matriculado (de 1 a 99, TRP-R02), se ficará com menos de 12 créditos-aula depois do trancamento (o número é texto da pergunta do formulário, não regra do banco), se concluirá o curso no semestre, a justificativa (opcional, N3, até 4.000 caracteres, TRP-R04), até 6 disciplinas em ordem de preferência (TRP-R01) e a declaração de ciência, cujo texto muda por semestre e cuja versão aceita fica no pedido (TRP-R05). Pode enviar mais de um pedido até o fim do prazo (TRP-R03).

Decisão do responsável (01/12/2026, B5): como na Exclusão, a equipe decide cada disciplina (`TRP.ITEM.DECIDIR`, trancada ou indeferida com motivo ao aluno, TRP-R06), na ordem de preferência do aluno; a última decisão conclui o pedido no mesmo batch. Reabrir uma disciplina (`TRP.ITEM.REABRIR`) é exceção para corrigir engano, porque o formulário avisa que o trancamento é irreversível (TRP-R08). O aviso com o resultado de cada disciplina é ação separada (`TRP.ALUNO.AVISAR`, TRP-R09). O serviço TRP nasce sazonal e fechado (migration 0057) e fica em ensaio do mestre até `TRP_LIBERADO=1`.

### 3.3 Trancamento total

O aluno informa o ano de ingresso (de 2000 ao ano atual, TRT-R04), o e-mail para contato (obrigatório, até 200 caracteres, TRT-R08), a justificativa (opcional, N3, até 4.000 caracteres) e responde SIM à pergunta de ciência e confirmação, sem a qual o pedido não existe (TRT-R05, CHECK em `trt_pedidos`). A página reproduz as regras da Resolução CoG 3761/1990 e alterações, com a versão do texto aceita no pedido (TRT-R06; o texto normativo não foi conferido nesta rodada).

**Pedido pendente.** Se a mesma conta já tem um pedido de trancamento total pendente, o envio é recusado com a indicação de pedido pendente, e a página pede a confirmação explícita; com ela, o pedido entra com `ciente_pedido_pendente = 1` (TRT-R01). O legado confere de novo dentro da trava, porque outro envio pode ter acontecido depois de a página abrir; na plataforma, a condição vai na guarda do batch, que o D1 executa um de cada vez ([INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 4).

**Recibo.** Vai ao e-mail do login, com cópia para o e-mail de contato quando for outro endereço (TRT-R09, papel CC em `int_mensagem_destinatarios`).

**Equipe.** A lista mostra pendentes e concluídos (`TRT.PEDIDOS.LISTAR`); abrir o pedido mostra a justificativa e é leitura auditada (`TRT.PEDIDO.ABRIR`). Como no gerenciador do legado, há busca no histórico por nome, Nº USP ou e-mail (`TRT.HISTORICO.BUSCAR`) e um relatório só com contagens, por ano de ingresso e por ano e mês do pedido (`TRT.RELATORIO.GERAR`). Concluir confere a versão lida (TRT-R03; cenários C1a a C1d da ferramenta). Reabrir volta o pedido a PENDENTE e apaga a data de conclusão atual, e a anterior continua na linha do tempo (TRT-R02). Avisar cria a mensagem e a tarefa de envio; se o aluno já foi avisado, ou se o último envio ficou incerto, a operação pede confirmação (TRT-R07, INT-R05). O aviso aceita resposta no endereço do Serviço, como no gerenciador do legado (INT-R07). Concluir e avisar são independentes, como no legado: a equipe pode concluir um pedido antigo sem mandar e-mail.

## 4. Estados e transições

| Tipo | Estado | Classe | Pendência da equipe | Entra por | Sai por |
|---|---|---|---|---|---|
| EXC | PENDENTE (inicial) | aberta | sim | `EXC.PEDIDO.ENVIAR` | conclusão do último item |
| EXC | CONCLUIDO | encerrada | não | `EXC.ITEM.DECIDIR` do último item | `EXC.ITEM.REABRIR` de uma disciplina volta a PENDENTE (EXC-R13) |
| TRP | PENDENTE (inicial) | aberta | sim | `TRP.PEDIDO.ENVIAR` | conclusão do último item |
| TRP | CONCLUIDO | encerrada | não | `TRP.ITEM.DECIDIR` do último item | `TRP.ITEM.REABRIR` de uma disciplina volta a PENDENTE (TRP-R08) |
| TRT | PENDENTE (inicial) | aberta | sim | `TRT.PEDIDO.ENVIAR`, `TRT.PEDIDO.REABRIR` | `TRT.PEDIDO.CONCLUIR` |
| TRT | CONCLUIDO | encerrada | não | `TRT.PEDIDO.CONCLUIR` | `TRT.PEDIDO.REABRIR` |

```mermaid
stateDiagram-v2
  state "Exclusão" as EXC {
    [*] --> PENDENTE: envio, todos os itens pendentes
    PENDENTE --> PENDENTE: conclusão de um item, restando outros
    PENDENTE --> CONCLUIDO: conclusão do último item
    CONCLUIDO --> [*]
  }
  state "Trancamento total" as TRT {
    [*] --> TRT_PENDENTE: envio (com confirmação, se já havia pendente)
    TRT_PENDENTE --> TRT_CONCLUIDO: concluir, com a versão lida
    TRT_CONCLUIDO --> TRT_PENDENTE: reabrir
  }
```

No diagrama, TRT_PENDENTE e TRT_CONCLUIDO são os estados PENDENTE e CONCLUIDO do tipo TRT. O item da exclusão tem a sua própria situação (PENDENTE ou CONCLUIDA), com data e autor da conclusão presos por CHECK à situação; ele não volta a pendente.

## 5. Operações

| Operação | Natureza | Exige | Perfis |
|---|---|---|---|
| `EXC.PEDIDO.ENVIAR`, `TRP.PEDIDO.ENVIAR`, `TRT.PEDIDO.ENVIAR` | alteração | conta institucional | o próprio aluno |
| `EXC.PEDIDOS.LISTAR`, `EXC.PEDIDO.ABRIR` | leitura de dado restrito | perfil | `exc.LEITOR`, `exc.ADMINISTRADOR` |
| `EXC.ITEM.DECIDIR`, `EXC.ITEM.REABRIR`, `EXC.NOTA.ACRESCENTAR`, `EXC.ALUNO.AVISAR` | alteração | perfil | `exc.ADMINISTRADOR` |
| `TRP.PEDIDOS.LISTAR`, `TRP.PEDIDO.ABRIR` | leitura de dado restrito | perfil | `trp.LEITOR`, `trp.ADMINISTRADOR` |
| `TRP.ITEM.DECIDIR`, `TRP.ITEM.REABRIR`, `TRP.NOTA.ACRESCENTAR`, `TRP.ALUNO.AVISAR` | alteração | perfil | `trp.ADMINISTRADOR` |
| `TRT.PEDIDOS.LISTAR`, `TRT.PEDIDO.ABRIR`, `TRT.HISTORICO.BUSCAR` | leitura de dado restrito | perfil | `trt.LEITOR`, `trt.ADMINISTRADOR` |
| `TRT.RELATORIO.GERAR` | leitura, só contagens | perfil | `trt.LEITOR`, `trt.ADMINISTRADOR` |
| `TRT.PEDIDO.CONCLUIR`, `TRT.PEDIDO.REABRIR`, `TRT.ALUNO.AVISAR`, `TRT.NOTA.ACRESCENTAR` | alteração | perfil | `trt.ADMINISTRADOR` |

Os perfis da exclusão são propostos, porque o gerenciador do legado não está no repositório; o do trancamento parcial é só de leitura pelo mesmo motivo. No trancamento total, os perfis substituem o acesso de hoje, que o gerenciador 1.0 não confere no servidor. A migração das listas de acesso está na [AUTENTICACAO_E_PERMISSOES.md](../../AUTENTICACAO_E_PERMISSOES.md), seção 7.

## 6. Transações, idempotência e concorrência

- **Envio.** Supertipo, subtipo, itens, textos, linha do tempo, auditoria, recibo e tarefa num batch só; a chave de envio devolve o mesmo pedido (SOL-R03).
- **Conclusão de item (exclusão).** No mesmo batch: o item, com a versão lida; e, se não sobrou item pendente, o pedido, com o evento e a versão do pedido. As duas condições ficam nas instruções do batch, então duas conclusões simultâneas dos dois últimos itens não deixam o pedido pendente nem o concluem duas vezes: o D1 executa uma depois da outra, e a segunda encontra o primeiro item já concluído. Um item já concluído devolve `ITEM_JA_CONCLUIDO`.
- **Trancamento total.** A confirmação de pedido pendente é conferida na guarda do batch (TRT-R01; [INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 3). Concluir e reabrir levam a versão do pedido; versão superada vira CONFLITO (TRT-R03). O aviso não é reenviado sozinho: um envio incerto só é repetido por decisão da equipe (INT-R05).

## 7. Integrações e falhas

Recibos e avisos são mensagens enviadas pelo adaptador ([INTEGRACOES_GOOGLE.md](../../INTEGRACOES_GOOGLE.md), seção 7). Os três formulários do legado repetem no recibo as observações ou a justificativa; a proposta recomenda não repetir, porque são texto N3 e o corpo da mensagem é guardado como N2 (DP-28). Nenhum dos três tipos tem arquivo: não há tarefa de Drive.

## 8. Auditoria

- Envio, conclusão de item, conclusão, reabertura, aviso e nota geram evento em `aud_eventos` apontando o pedido.
- Abrir um pedido, listar a fila e buscar no histórico são leituras de dado de outra pessoa (`le_dado_restrito = 1`), sempre auditadas; o termo da busca não é registrado (DP-10).
- Observações e justificativa (N3) nunca são copiadas para a auditoria de alterações, nem os campos de nome, Nº USP e e-mail do aluno (AUD-R04).

## 9. Dependências

Os três dependem de `sol` (pela chave composta do subtipo). `exc` e `trp` dependem também de `ec` (a disciplina), e `exc` de `ins` (habilitações declaradas) e de `pes` (quem concluiu o item). Nenhum módulo depende deles ([MAPA_DE_DEPENDENCIAS.md](../../MAPA_DE_DEPENDENCIAS.md), seção 3). Não há permissão entre módulos.

## 10. Compatibilidade com o legado

- **Identificador.** O Pedido ID da exclusão e o Registro ID do trancamento total viram o `id` do pedido. As linhas antigas da exclusão sem Pedido ID e todas as do trancamento parcial recebem um ID derivado da fonte (MIG-R07, [ESTRATEGIA_MIGRACAO_LEGADO.md](../../ESTRATEGIA_MIGRACAO_LEGADO.md), seção 5). O "Erro de integridade" do gerenciador com Registro ID repetido vira chave primária: o mesmo ID não entra duas vezes.
- **Exclusão parcialmente atendida.** Um pedido com parte das disciplinas concluída migra com cada item na sua situação e o pedido pendente.
- **Nome e Nº USP.** No legado, o aluno corrige no formulário o valor pré-preenchido, e o que ele digita vai para a planilha. Na plataforma, o cadastro é a fonte, e corrigir é apontar divergência, que deixa a identificação pendente para a equipe de Pessoas ([solicitações](../solicitacoes/README.md), seção 3.1). É a mudança mais visível para o aluno nestes três tipos e faz parte da DP-06.
- **Contadores do Painel.** O Painel dos servidores conta as pendências da exclusão lendo as colunas B, J e T por posição, e não se sabe qual versão está publicada (L-08). Na plataforma, a pendência é o estado com `requer_acao_equipe = 1` (DP-14).
- **Situação.** "concluído" e "Concluído" viram o estado CONCLUIDO; o significado de outros valores na coluna Situação da exclusão e do trancamento parcial é conferido no diagnóstico do pacote P5 (L-01).
- **E-mail Enviado e reserva.** A data na coluna vira aviso enviado; a reserva "ENVIANDO…" sem confirmação vira envio incerto, para a equipe confirmar.
- **Transição.** Cópia de transição para leitores do legado: nenhuma definida ainda ([ESTRATEGIA_MIGRACAO_LEGADO.md](../../ESTRATEGIA_MIGRACAO_LEGADO.md), seção 6).

## 11. Decisões pendentes e lacunas

DP-05, DP-06, DP-10, DP-11, DP-14 e DP-28; lacunas L-01, L-08 e L-19; risco RI-07. Fichas em [RISCOS_E_LACUNAS.md](../../RISCOS_E_LACUNAS.md).

## 12. Matrícula dos intercambistas

O módulo `mix` usa este documento como ficha (`docs/banco/dominios/matriculas/README.md` no registro do módulo). As dez decisões abaixo foram confirmadas pelo Caio em 06/12/2026:

1. A conta do portal identifica o pedido. O envio não cria pessoa automaticamente.
2. A saudação dos e-mails, na hora de São Paulo, é 0–11h "Bom dia" / "Good morning", 12–17h "Boa tarde" / "Good afternoon" e 18–23h "Boa noite" / "Good evening", iguais aos outros e-mails da Graduação.
3. A contagem oficial é por disciplina, e o número de alunos também fica visível.
4. Cada envio leva de 1 a 15 disciplinas.
5. Inclusão repetida da mesma disciplina é recusada.
6. A exclusão só entra depois de uma inclusão deferida vigente. Não há linha livre.
7. "Turma" é omitida quando está vazia.
8. A busca de concluídos devolve no máximo 50, e a lista inicial traz 10.
9. Esta versão não reabre decisão.
10. O protocolo é `INT-AAAAS-NNNNN`.

## 13. Evoluções previstas

- **Trancamento parcial completo:** estados, operações e perfis da equipe por migration de dados de referência, depois do levantamento (L-01), sem mudar as tabelas.
- **Recusa de disciplina na exclusão, aviso de conclusão:** se o levantamento mostrar que existem, um estado novo do pedido e a operação entram por migration de dados de referência; uma situação nova do item exige reconstruir `exc_itens`, porque a situação do item é lista fechada por CHECK, o que é aceitável porque a mudança já traz código novo ([MODELO_LOGICO.md](../../MODELO_LOGICO.md), seção 2.5).
- **Protocolo para os três tipos:** prefixo por tipo, se a DP-05 for aprovada.
