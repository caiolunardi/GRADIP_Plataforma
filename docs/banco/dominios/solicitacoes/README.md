# Solicitações: o núcleo comum dos pedidos

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Nada deste domínio está implementado: o DDL é proposta, nunca aplicada em banco nenhum. Cobre o módulo `sol`, da camada Transversal, que guarda o que todo pedido tem em comum. O que é próprio de cada tipo de pedido está nos READMEs de [matrículas](../matriculas/README.md), [habilitações](../habilitacoes/README.md) e [colações](../colacoes/README.md). O modelo híbrido (supertipo comum, subtipo por módulo, estados como linhas, transições no código) é o [ADR-B002](../../adr/ADR-B002-modelo-hibrido-de-solicitacoes.md).

## 1. Estado

No legado não há núcleo comum: cada formulário grava a sua planilha com as suas colunas, e o Painel dos servidores conta as pendências de cada uma por posição de coluna e com critérios próprios (L-06). A exceção é o Formulário de Pedido de Colação 2.0, no main desde 11/11/2026 e não implantado, que já tem protocolo, versões, eventos, decisões de cadastro e encaminhamentos em abas separadas ([INVENTARIO_LEGADO.md](../../INVENTARIO_LEGADO.md), seção 3.10). A proposta generaliza esse desenho para todos os tipos, preservando o Registro ID e o Protocolo ID do legado como identificador do pedido (MIG-R07).

## 2. Módulo e tabelas

| Grupo | Tabelas | Quem mantém |
|---|---|---|
| Catálogo | `sol_tipos`, `sol_estados`, `sol_tipos_evento`, `sol_motivos_identificacao`, `sol_campos_texto` | migrations de dados de referência; tipo e estados são acrescentados pela migration do módulo dono do tipo |
| Pedido | `sol_solicitacoes` (supertipo), `sol_sequencias_protocolo` | o serviço de `sol`, chamado pelo módulo do tipo |
| O que se acrescenta ao pedido | `sol_eventos`, `sol_decisoes_identificacao`, `sol_textos_restritos`, `sol_notas`, `sol_notificacoes` | só inclusão |
| Leitura publicada | visão `sol_vw_pendencias` | consulta |

DDL: [08_sol.sql](../../ddl/proposta/08_sol.sql); migration futura `0008_sol_nucleo_solicitacoes`, no pacote P2. Diagrama: [diagramas/solicitacoes.md](../../diagramas/solicitacoes.md). O módulo `sol` não conhece nenhum tipo: cada módulo de pedido acrescenta as suas linhas ao catálogo e uma tabela de subtipo com a chave composta `(solicitacao_id, tipo_codigo)`, que garante que o subtipo é do tipo certo.

## 3. Fluxo

### 3.1 Envio

O envio é a operação `*.PEDIDO.ENVIAR` do módulo do tipo, que chama o serviço de `sol`. Antes do batch, o Worker confere: sessão válida de conta institucional (ACE-R02); módulo habilitado no ambiente e operação ativa ([ADR-B009](../../adr/ADR-B009-habilitacao-de-modulos-por-ambiente.md)); tipo ativo; serviço do módulo do tipo cadastrado e ativo no ambiente (INS-R06) e janela aberta pelo instante do servidor (INS-R02, INS-R04); textos dentro do limite, recusados e nunca cortados (SOL-R09); e as regras do tipo. Uma recusa nessa fase grava só o evento de auditoria com o motivo.

**Identificação do solicitante.** Vem da sessão, nunca da página (ACE-R01). As situações abaixo são as do Formulário de Colação 2.0, com os motivos do legado que continuam possíveis no cadastro único:

| Situação na hora do envio | Identificação | Motivo |
|---|---|---|
| a conta está ligada a uma pessoa com Nº USP, e o aluno não aponta divergência | CONFIRMADA | — |
| a conta está ligada a uma pessoa sem Nº USP | PENDENTE, com a pessoa provável | `CADASTRO_INCOMPLETO` (o `NUSP_VAZIO` do legado) |
| a conta está ligada e o aluno aponta divergência nos próprios dados | PENDENTE, com a pessoa provável | `DIVERGENCIA_APONTADA` |
| a conta não está ligada a ninguém e o Nº USP digitado é de outra pessoa | PENDENTE | `CONFLITO_NUSP` |
| a conta não está ligada a ninguém | PENDENTE | `SEM_CADASTRO` |

A página mostra a mesma tela nos dois últimos casos e nunca mostra o motivo, nem no recibo (SOL-R06). Na colação, a falta de cadastro não impede protocolar no prazo (SOL-R02); nos outros tipos, aceitar o pedido com identificação pendente é a DP-06, e o catálogo da proposta segue a recomendação (`sol_tipos.aceita_identificacao_pendente = 1`). Protocolado não quer dizer cadastro aprovado nem colação deferida (SOL-R01).

**No mesmo batch** ([ADR-B004](../../adr/ADR-B004-unidade-de-trabalho-em-um-batch.md)): a marca e o evento de auditoria; o supertipo, com a chave de envio, o instante do servidor, a janela, o estado, a identificação e, quando ela não está confirmada, os dados declarados; o protocolo, se o tipo tiver prefixo (COL-R01; demais tipos, DP-05); a versão da declaração aceita, se o tipo tiver declaração (TRP-R05); o subtipo e os itens do módulo; os textos do aluno na primeira revisão; o evento RECEBIDA na linha do tempo; e o recibo, que todos os formulários do legado já mandam (mensagem, destinatários, ligação RECIBO em `sol_notificacoes` e tarefa de envio). O estado inicial do tipo é o de um pedido recém-recebido com identificação confirmada; com a identificação pendente, o módulo escolhe o estado (na colação, AGUARDANDO_IDENTIFICACAO).

**Depois do batch**, o Worker lê o pedido pelo identificador que ele mesmo gerou e só então mostra o protocolo ao aluno (SOL-R05).

### 3.2 Repetição e recibo

A mesma chave de envio devolve o mesmo pedido; outra conta com a mesma chave é recusada sem saber de nada (SOL-R03). Se o e-mail do recibo falhar, o pedido continua valendo e a falha vira evento (INT-R03). O aluno pode pedir o reenvio do recibo ao e-mail da sessão, no máximo uma vez a cada 2 minutos (`SOL.RECIBO.REENVIAR`, INT-R04).

### 3.3 Meus pedidos

`SOL.PROPRIAS.CONSULTAR` mostra os pedidos da conta da sessão, inclusive os de identificação pendente, com o rótulo público do estado, os eventos marcados como visíveis, as notas da equipe marcadas como visíveis e os próprios textos do aluno. Nunca mostra o motivo da identificação pendente (SOL-R06) nem identificadores internos. Na rejeição da identificação, mostra o motivo escrito pela equipe e permite novo pedido (SOL-R08).

### 3.4 Fila de identificação

É uma tela do módulo Pessoas. `SOL.IDENTIFICACAO.FILA_CONSULTAR` lista, em ordem de chegada, os pedidos com identificação pendente, com o motivo e os mesmos dados que a fila do legado mostra (nome, Nº USP, ano de ingresso, e-mail e divergência apontada; nunca o RG nem os outros campos do pedido). Tudo isso está em `sol`: os dados informados no supertipo, que a correção do aluno atualiza enquanto a identificação está pendente, e a divergência em `sol_textos_restritos`; a fila não lê o módulo do tipo (regra R5 da [ARQUITETURA.md](../../ARQUITETURA.md), seção 4). Abrir a fila é leitura de dado de outra pessoa e é auditado. Só o ADMINISTRADOR de Pessoas a vê; no legado, para o LEITOR a fila não existe, nem como contador.

`SOL.IDENTIFICACAO.DECIDIR` confere a versão do pedido que a equipe viu: se o aluno corrigiu o pedido ou outra pessoa já decidiu, a resposta é CONFLITO, como no legado ("Este pedido mudou ou já foi decidido por outra sessão").

| Decisão | O que é conferido | O que muda no mesmo batch |
|---|---|---|
| VINCULADA: vincular a pessoa existente | a pessoa existe, não foi incorporada e tem Nº USP | identificação CONFIRMADA, com o solicitante; se a equipe trocar o e-mail, o do pedido vira o principal e o anterior continua como não principal (DP-23), e a decisão guarda os dois |
| PESSOA_CRIADA: criar a pessoa | Nº USP sem cadastro (PES-R01), nome não vazio, e-mail do pedido em nenhuma pessoa (PES-R02) | o serviço de `pes` cria a pessoa, o e-mail e o vínculo de aluno (PES-R08); o semestre de ingresso é conferido pela equipe, porque o formulário só pergunta o ano; identificação CONFIRMADA |
| REJEITADA | motivo obrigatório, até 300 caracteres, mostrado ao aluno; o tipo tem estado marcado com `identificacao_rejeitada = 1` | identificação REJEITADA e o pedido no estado marcado do tipo (na colação, REJEITADO_IDENTIFICACAO, com aviso ao aluno com protocolo e motivo, COL-R13). Nos outros tipos, o efeito no estado faz parte da DP-06; enquanto o tipo não tiver o estado marcado, a rejeição é recusada |

Toda decisão grava o evento IDENTIFICACAO_DECIDIDA. A confirmação leva o pedido ao estado marcado como inicial do tipo e publica o fato `sol.IDENTIFICACAO_CONFIRMADA`. `sol` escolhe o estado pelo papel marcado em `sol_estados`, nunca pelo código, e não conhece os módulos de cima: na colação, quem leva o pedido ao processo de diploma é a reação de `dip`, depois do batch (DP-19; regra R5 da [ARQUITETURA.md](../../ARQUITETURA.md), seção 4; [dominios/colacoes/README.md](../colacoes/README.md)).

## 4. Estados e transições

`sol` não define estados: cada módulo acrescenta os do seu tipo em `sol_estados`, por migration, e faz as transições no próprio código, com as operações dele. O esquema garante que o estado pertence ao tipo (chave estrangeira composta), que há um estado inicial por tipo, que estado encerrado não é inicial e que há no máximo um estado de identificação rejeitada por tipo, sempre encerrado (cenário C11b). Toda mudança de estado grava, no mesmo batch, um evento com o estado anterior, o novo e a versão do pedido; `encerrado_em` guarda o último encerramento, e a linha do tempo guarda todos.

| Tipo | Estados (classe; conta como pendência da equipe) | Onde |
|---|---|---|
| EXC | PENDENTE (aberta; sim), CONCLUIDO (encerrada; não) | [matrículas](../matriculas/README.md) |
| TRP | PENDENTE (aberta; sim); os seguintes não são conhecidos (L-01) | [matrículas](../matriculas/README.md) |
| TRT | PENDENTE, CONCLUIDO; pode ser reaberto | [matrículas](../matriculas/README.md) |
| HAB | PENDENTE, CONCLUIDO; pode ser reaberto (DP-15) | [habilitações](../habilitacoes/README.md) |
| COL | RECEBIDO, AGUARDANDO_IDENTIFICACAO, ENCAMINHADO, BLOQUEADO, REJEITADO_IDENTIFICACAO | [colações](../colacoes/README.md) |

A identificação tem um ciclo próprio, igual para todos os tipos:

```mermaid
stateDiagram-v2
  [*] --> CONFIRMADA: envio com a conta ligada a uma pessoa com Nº USP
  [*] --> PENDENTE: envio sem cadastro confirmado, com motivo
  PENDENTE --> CONFIRMADA: VINCULADA ou PESSOA_CRIADA
  PENDENTE --> REJEITADA: REJEITADA, com motivo mostrado ao aluno
  REJEITADA --> [*]
  CONFIRMADA --> [*]
```

A decisão DUPLICIDADE que aparece nas linhas do legado não é escolha da equipe: o Gerenciador de Pessoas 1.5 a grava quando, ao criar o cadastro, a releitura acha o Nº USP repetido, e o pedido volta à fila. No cadastro único essa corrida não acontece (criar pessoa com Nº USP existente é recusado e nada é gravado), e por isso DUPLICIDADE só existe em decisão migrada, sem mudar a identificação. Como encerrar um pedido de colação que não pode seguir é a DP-27.

## 5. Operações

| Operação | Natureza | Exige | Perfis |
|---|---|---|---|
| `SOL.PROPRIAS.CONSULTAR` | leitura | conta institucional | o próprio solicitante |
| `SOL.RECIBO.REENVIAR` | alteração | conta institucional | o próprio solicitante |
| `SOL.PENDENCIAS.CONSULTAR` | leitura | perfil | `sol.LEITOR` (Painel da equipe), sem dado pessoal |
| `SOL.IDENTIFICACAO.FILA_CONSULTAR` | leitura de dado restrito | perfil | `pes.ADMINISTRADOR` |
| `SOL.IDENTIFICACAO.DECIDIR` | alteração | perfil | `pes.ADMINISTRADOR` |

Criar, concluir, reabrir, anotar e avisar são operações de cada módulo de pedido. A pendência da equipe é o estado com `requer_acao_equipe = 1`, critério único para todos os tipos (SOL-R07, DP-14); a visão `sol_vw_pendencias` dá a quantidade e o pedido mais antigo por tipo e estado. A fila de identificação é contada pela identificação, não pela pendência ([MAPA_DE_DEPENDENCIAS.md](../../MAPA_DE_DEPENDENCIAS.md), seção 4.3).

## 6. Transações, idempotência e concorrência

- **Atomicidade.** O envio grava supertipo, subtipo, textos, linha do tempo, auditoria, mensagem e tarefas num batch só; o número de protocolo sai do mesmo batch, sem `RETURNING` ([INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 5).
- **Idempotência.** Chave de envio da página e `execucao_id` ([INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 9).
- **Unicidade entre tabelas.** Quando o tipo limita os pedidos ativos (na colação, um por conta e colação, COL-R04) ou pede confirmação diante de um pedido pendente (TRT-R01, HAB-R03), a condição vai na guarda do batch ([INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 4). Como o D1 executa um batch de cada vez, dois envios simultâneos não passam juntos pela conferência.
- **Concorrência.** `sol_solicitacoes.versao` sobe a cada mudança; toda ação da equipe leva a versão lida, e a versão superada vira CONFLITO.
- **Textos.** Cada correção do aluno acrescenta uma revisão em `sol_textos_restritos`; a anterior fica.

## 7. Integrações e falhas

- Recibos e avisos são mensagens em `int_mensagens` enviadas pela tarefa `GMAIL.MENSAGEM.ENVIAR` ([INTEGRACOES_GOOGLE.md](../../INTEGRACOES_GOOGLE.md), seção 7). O recibo sai como "não responder", e nenhum e-mail automático vai à caixa do Serviço (INT-R02); o aviso da equipe aceita resposta no endereço do Serviço (INT-R07). Texto N3 do aluno não entra no corpo da mensagem (DP-28).
- A conclusão da tarefa grava RECIBO_ENVIADO ou AVISO_ENVIADO; a falha grava RECIBO_FALHOU ou AVISO_FALHOU. A falha não desfaz o pedido (INT-R03). Um envio sem confirmação fica em ENVIO_INCERTO e nunca é repetido sozinho: só a equipe decide reenviar (INT-R05).
- Fórmulas (`=`, `+`, `-`, `@` no início) só são neutralizadas quando um texto vai para planilha, como na cópia de transição; o banco guarda o texto como veio (SOL-R10).

## 8. Auditoria

- Envio, decisão de identificação e cada mudança de estado geram evento em `aud_eventos`, apontando o pedido, ligado à linha do tempo pelo `execucao_id` ([ADR-B005](../../adr/ADR-B005-auditoria-so-acrescimo-e-selo.md)). A linha do tempo é de negócio e o aluno vê parte dela; a auditoria é restrita.
- Os campos de nome, Nº USP e e-mail do aluno não são copiados para a auditoria de alterações (AUD-R04), nem texto N3 (justificativa, observações).
- Ler os textos restritos de um pedido e abrir a fila de identificação são leituras de dado de outra pessoa, sempre auditadas.

## 9. Dependências

`sol` depende de `sis` (módulo do tipo), `ins` (serviço, janela, semestre), `pes` (solicitante, pessoa provável, autores), `ace` (conta que enviou), `aud` (ligação da linha do tempo ao evento) e `int` (mensagens). Dependem de `sol` os cinco módulos de pedido (`exc`, `trp`, `trt`, `hab`, `col`), só pela chave composta do subtipo; `sol` não depende de nenhum deles (regras R1 e R2 da [ARQUITETURA.md](../../ARQUITETURA.md), seção 4). Leituras publicadas: o supertipo e `sol_vw_pendencias` ([contratos/README.md](../../contratos/README.md), seção 6.2). Permissão entre módulos: a fila de identificação é executada pelo perfil ADMINISTRADOR de Pessoas.

## 10. Compatibilidade com o legado

- **Identificador.** O Pedido ID, o Registro ID e o Protocolo ID do legado viram o `id` do pedido; linha sem ID recebe um derivado da fonte, para que importar de novo não duplique (MIG-R07).
- **Colunas que guardam só o último valor.** "Situação", "Data de Conclusão" e "E-mail Enviado" viram o estado, o `encerrado_em` com a linha do tempo, e `sol_notificacoes`.
- **Exclusão.** Uma linha por disciplina com o mesmo Pedido ID vira um pedido com itens.
- **Coluna J das Habilitações.** Texto do aluno e nota da equipe na mesma célula se separam (HAB-R07); na migração, a célula inteira vira o texto restrito do aluno, a guarda mais protegida, sem tentar separar os autores.
- **Colação 2.0.** A passagem RECEBENDO → RECEBIDO, única mudança permitida nas linhas do legado, deixa de existir, porque o batch não deixa pedido gravado pela metade.
- **Motivos do legado.** EMAIL_REPETIDO, NUSP_REPETIDO, NUSP_VAZIO, NOME_VAZIO e CADASTRO_INDISPONIVEL ficam inativos, só para pedidos migrados: no cadastro único eles não acontecem, ou acontecem com outro nome (CADASTRO_INCOMPLETO).
- **Quem decide a fila.** No legado, o ADMINISTRADOR que também é editor da planilha de alunos; na plataforma, o perfil basta.
- **Aviso de rejeição.** No legado, o e-mail sai depois de gravar a decisão, fora da trava, e uma falha só é avisada na tela; na plataforma, a tarefa nasce no batch da decisão e a falha fica registrada como evento.
- **Contadores de pendência.** Passam a usar o critério único (DP-14), e por isso os números deixam de coincidir com os do Painel do legado (L-06).
- **Transição.** Cópia de transição para leitores do legado: nenhuma definida ainda ([ESTRATEGIA_MIGRACAO_LEGADO.md](../../ESTRATEGIA_MIGRACAO_LEGADO.md), seção 6).

## 11. Decisões pendentes e lacunas

DP-05, DP-06, DP-14, DP-19, DP-21, DP-23, DP-27 e DP-28; lacunas L-01, L-06 e L-19. Fichas em [RISCOS_E_LACUNAS.md](../../RISCOS_E_LACUNAS.md).

## 12. Evoluções previstas

- **Tipo novo de pedido:** linhas no catálogo e uma tabela de subtipo, sem mudar `sol`; o exemplo completo é a simulação do aproveitamento de estudos ([EXTENSIBILIDADE.md](../../EXTENSIBILIDADE.md), seção 4).
- **Campo de texto novo:** uma linha em `sol_campos_texto`. **Evento novo:** uma linha em `sol_tipos_evento`.
- **Prefixo de protocolo dos outros tipos:** DP-05, antes de cada tipo entrar.
