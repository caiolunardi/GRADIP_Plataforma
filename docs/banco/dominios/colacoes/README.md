# Colações de grau: pedido de colação

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Nada deste domínio está implementado: o DDL é proposta, nunca aplicada em banco nenhum. Cobre o módulo `col`, da camada Domínio: o pedido que o aluno faz para colar grau numa colação, com documentos, versões e correções, até ele chegar ao processo de diploma. O que todo pedido tem (envio, identificação, recibo, Meus pedidos, fila de identificação) está em [solicitações](../solicitacoes/README.md). O processo de conferência, colação e emissão, depois do encaminhamento, está em [diplomas](../diplomas/README.md).

## 1. Estado

No legado há duas versões do formulário, e nenhuma é a referência inteira ([INVENTARIO_LEGADO.md](../../INVENTARIO_LEGADO.md), seção 3.10):

| Peça | Situação no legado | O que a proposta usa |
|---|---|---|
| Formulário de colação em uso | fora do Git (só arquivos entregues, L-02); grava direto na aba Diplomas do Gerenciador de Diplomas, pelo título, e cria a coluna que falta | o formato da aba Diplomas, documentado, para a migração |
| Formulário 2.0/2.1 (PEDIDOS_COLACAO) | no main desde 11/11/2026, não implantado; plano de 06/11/2026 com as decisões D1 a D15 | o comportamento e as regras (COL-R01 a COL-R14) |
| Encaminhador do Gerenciador de Diplomas 4.1.0 | no main, não implantado | o encaminhamento, que na proposta é do módulo `dip` |
| Fila de cadastro do Gerenciador de Pessoas 1.5 | no main, não implantada | a fila de identificação, que na proposta é de `sol` com a tela de Pessoas |

As três últimas peças entram juntas no legado (virada única, D13). A proposta segue o 2.0, que já separou protocolo, versões, documentos, eventos, decisões de cadastro e encaminhamentos, cada aba com um escritor só (PCG-DEC-008). O que é novo em relação a ele:

- **Os dados do pedido viram colunas** (`col_versoes`, `col_versao_habilitacoes`), em vez do JSON da aba VERSOES; procuração, habilitações e ano de conclusão passam a ter CHECK.
- **A identificação é a de todo pedido**: o "Cadastro" do 2.0 é `sol_solicitacoes.identificacao_estado`, e a fila de cadastro é a fila de identificação de `sol` ([solicitações](../solicitacoes/README.md), seção 3.4).
- **Não há pedido gravado pela metade.** O 2.0 cria o protocolo antes de tudo (PCG-DEC-009), grava os arquivos e só então marca RECEBIDO; um envio interrompido fica RECEBENDO e o aluno vê "Envio incompleto". Na plataforma, o pedido nasce inteiro num batch, e os arquivos vão ao Drive por tarefa depois (seção 7).
- **O escritor único vira dono de tabela.** `col` escreve as próprias tabelas; o processo de diploma, os encaminhamentos e a marca de conferência iniciada são escritos por `dip`, pelo repositório de cada dono ([ARQUITETURA.md](../../ARQUITETURA.md), seção 4, R3 e R5).

## 2. Módulo e tabelas

| Tabela | O que guarda | Quem escreve |
|---|---|---|
| `col_pedidos` | subtipo do pedido: a colação pedida (semestre AAAAS), a pasta provisória, a versão atual do conteúdo e a marca de conferência iniciada | `COL.PEDIDO.ENVIAR`, `COL.PEDIDO.CORRIGIR`; a marca, `dip` (seção 3.3) |
| `col_versoes` | cada versão do conteúdo: dados declarados, RG, contatos, procuração, colação antecipada, matrícula depois da colação | envio e correção; só inserção |
| `col_versao_habilitacoes` | cada habilitação declarada numa versão: concluída, com ano, ou pendente | envio e correção; só inserção |
| `col_documentos` | os documentos de cada versão (RG, certidão), enviados ou reutilizados da versão anterior | envio e correção; só inserção |

Do núcleo e da camada transversal, o pedido usa o supertipo e a linha do tempo de `sol`, os textos do aluno em `sol_textos_restritos` (OBSERVACOES e DIVERGENCIA_APONTADA), os documentos e pastas de `doc` e o recibo de `int`. `col` não tem perfil próprio: a equipe da colação é a do Gerenciador de Diplomas (seção 5).

DDL: [24_col.sql](../../ddl/proposta/24_col.sql); migration futura `0024_col_pedido_colacao`, no pacote P4, sexta na ordem sugerida, junto com `0011` (`rc`) e `0025` (`dip`) ([PLANO_IMPLEMENTACAO.md](../../PLANO_IMPLEMENTACAO.md), seção 7.1). Depende das migrations do núcleo e da camada transversal (`0002` a `0004`, `0007`, `0008`). Diagramas: [diagramas/solicitacoes.md](../../diagramas/solicitacoes.md) e [diagramas/colacao-e-diplomas.md](../../diagramas/colacao-e-diplomas.md).

## 3. Fluxo

### 3.1 Abrir o formulário

`COL.FORMULARIO.ABRIR` devolve a colação aberta (a janela do serviço do módulo, INS-R06), a identidade da sessão sem o motivo de uma pendência (SOL-R06), o pedido ativo desta conta nesta colação, se a correção ainda é possível (`col_pedidos.conferencia_iniciada_em` vazia) e o aviso de um pedido anterior rejeitado, com o motivo (SOL-R08).

### 3.2 Envio

O envio segue o núcleo ([solicitações](../solicitacoes/README.md), seção 3.1) com as regras do tipo:

- **Prazo.** Conferido uma vez, com o instante do servidor (SOL-R04). A falta de cadastro não impede protocolar no prazo (SOL-R02), e protocolado não quer dizer cadastro aprovado nem colação deferida (SOL-R01).
- **Um pedido ativo por conta e colação.** Se a conta já tem pedido ativo na colação, o envio vira correção (COL-R04), conferido por inserção guardada ([INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 4).
- **Conteúdo.** Pelo menos um curso concluído entre Formação de Psicólogo(a), Bacharelado e Licenciatura, e habilitação pendente não pode ser declarada concluída (COL-R05); procuração exige nome e RG do procurador (COL-R06, CHECK); telefone celular e e-mail alternativo obrigatórios, agora conferidos também no servidor (COL-R07); ano de ingresso de 1950 até o ano seguinte (COL-R08); observações até 4.000 caracteres, recusadas acima, nunca cortadas (SOL-R09).
- **Documentos.** Conferidos pelo conteúdo (PDF, JPEG, PNG), até 10 MB e até 5 por envio, com SHA-256 (DOC-R01). Onde o arquivo espera antes de chegar ao Drive é a DP-08.
- **Protocolo.** `PCG-AAAAS-NNNNN`, sequencial por colação e nunca reaproveitado (COL-R01), gerado no batch sem `RETURNING` ([INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 5) e mostrado só depois de relido (SOL-R05). A mesma chave de envio devolve o mesmo protocolo (SOL-R03).

No mesmo batch: supertipo e subtipo, a versão 1 com as habilitações e os documentos, os textos do aluno, o evento RECEBIDA, o recibo e as tarefas de criar a pasta provisória (`<protocolo> · <8 primeiros caracteres do id>`, decisão de 11/11/2026) e levar os arquivos a ela. O estado é RECEBIDO com a identificação confirmada e AGUARDANDO_IDENTIFICACAO com ela pendente. Com a identificação pendente, nome, Nº USP e ano de ingresso declarados ficam também no supertipo, que é o que a fila de Pessoas lê. O envio publica o fato `col.VERSAO_RECEBIDA`.

**Recibo.** Só para o e-mail institucional da sessão, como "não responder" (INT-R02), com protocolo, data e hora e a situação; nunca leva RG, anexos nem dados de cadastro (COL-R12). Se falhar, o pedido continua valendo (INT-R03), e o aluno pode pedir o reenvio (INT-R04). A colação já segue a recomendação da DP-28: o recibo do 2.0 não repete o texto do aluno.

### 3.3 Correção

`COL.PEDIDO.CORRIGIR` cria a versão seguinte do pedido ativo, com o mesmo protocolo, só com o prazo aberto e com a conferência ainda não iniciada (COL-R02, ficha na seção 4 do [REGRAS_DE_NEGOCIO.md](../../REGRAS_DE_NEGOCIO.md)). Correção que não muda nada é recusada (COL-R03). Documento não trocado continua na versão nova, como REUTILIZADO, apontando o mesmo documento (DOC-R02). Com a identificação pendente, a correção atualiza os dados declarados no supertipo, e uma decisão da fila tomada sobre a versão anterior recebe CONFLITO. A correção publica `col.VERSAO_RECEBIDA` e não muda o estado.

**Conferência iniciada.** No legado, o formulário lê a aba Diplomas e recusa a correção quando "Status — Dados Pessoais" tem qualquer valor (DIP-R02). Na proposta, `col` não lê as tabelas de `dip`, que depende dele: a primeira gravação da etapa DADOS_PESSOAIS do processo de diploma preenche `col_pedidos.conferencia_iniciada_em`, no mesmo batch, pelo repositório de `col`, e a correção lê só essa marca (regra R5 da [ARQUITETURA.md](../../ARQUITETURA.md), seção 4; cenário C11c). Como o D1 executa um batch de cada vez, a correção e a marca nunca se cruzam: ou a correção entra antes, e o encaminhamento a retém se a conferência tiver começado no meio (COL-R14), ou a marca entra antes, e a correção é recusada. São as mesmas duas barreiras do legado. A marca não volta: no legado, apagar o texto da célula reabre a correção, e se isso é usado é a lacuna L-23.

### 3.4 Identificação

O pedido com a identificação pendente vai para a fila do módulo Pessoas ([solicitações](../solicitacoes/README.md), seção 3.4). A confirmação leva o pedido a RECEBIDO, o estado marcado como inicial do tipo, e publica `sol.IDENTIFICACAO_CONFIRMADA`. A rejeição o leva a REJEITADO_IDENTIFICACAO, o estado marcado com `identificacao_rejeitada = 1`, com aviso ao aluno com protocolo e motivo, e permite novo pedido (COL-R13, SOL-R08). Um pedido pendente com o Nº USP de outra pessoa nunca aparece para a dona do número, porque "Meus pedidos" lista pela conta e o solicitante só existe depois da decisão.

### 3.5 Encaminhamento ao processo de diploma

Uma versão é elegível quando o pedido foi recebido, a identificação está confirmada (ou foi aprovada) e ela é a maior versão ainda não encaminhada nem retida (COL-R09). O encaminhamento é uma operação de `dip`, descrita em [diplomas](../diplomas/README.md) e na [INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 8: cria o processo ou aplica a correção às colunas permitidas, com o nome do cadastro central (COL-R10) e um processo por pessoa e colação (COL-R11), liga os documentos à pasta da pessoa e cria as tarefas de movê-los, e muda o pedido para ENCAMINHADO, com o evento ENCAMINHADA. Se não puder seguir sozinho, o pedido fica BLOQUEADO, com o motivo, e conta como pendência da equipe. Se a correção for retida, o pedido continua ENCAMINHADO e ganha o evento CORRECAO_RETIDA.

Quando o encaminhamento roda é a DP-19. A recomendação é a reação de `dip` aos fatos `col.VERSAO_RECEBIDA` e `sol.IDENTIFICACAO_CONFIRMADA`, logo depois do batch do fato, numa unidade de trabalho própria; o administrador continua reprocessando ao abrir o Gerenciador, como no legado (D15). O pedido do aluno nunca é recusado por causa do encaminhamento. Como termina um pedido que não pode seguir (o segundo pedido da mesma pessoa por outra conta, por exemplo) é a DP-27.

### 3.6 O que o aluno vê

"Meus pedidos" (`SOL.PROPRIAS.CONSULTAR`) mostra o rótulo público do estado e os eventos visíveis, sem ler as tabelas de `dip`:

| Situação | No legado ("Meus pedidos" do 2.0) | Na proposta |
|---|---|---|
| identificação pendente | "Cadastro em conferência pela equipe" | AGUARDANDO_IDENTIFICACAO: "Cadastro em conferência" |
| identificado, ainda não encaminhado | "Aguardando encaminhamento à equipe" | RECEBIDO: "Recebido" |
| encaminhado | "Em análise pela equipe" | ENCAMINHADO: "Em análise pela equipe" |
| correção retida | "Correção em conferência pela equipe" | evento CORRECAO_RETIDA, visível ao aluno |
| bloqueado | "Em conferência pela equipe" | BLOQUEADO: "Em conferência" |
| identificação rejeitada | "Encerrado: você pode enviar um novo pedido", com o motivo | REJEITADO_IDENTIFICACAO, com o mesmo rótulo e o motivo |

Os rótulos reproduzem o legado e ainda precisam de validação com o Serviço de Graduação (L-19).

## 4. Estados e transições

| Estado | Classe | Pendência da equipe | Quem leva a ele |
|---|---|---|---|
| RECEBIDO | aberta | não | envio com identificação confirmada; confirmação da identificação |
| AGUARDANDO_IDENTIFICACAO | aberta | sim | envio com identificação pendente |
| ENCAMINHADO | aberta | não | `DIP.ENCAMINHAMENTO.AUTOMATICO` ou `DIP.ENCAMINHAMENTO.EXECUTAR` |
| BLOQUEADO | aberta | sim | o mesmo encaminhamento, quando não pode seguir |
| REJEITADO_IDENTIFICACAO | encerrada | não | `SOL.IDENTIFICACAO.DECIDIR` com rejeição |

```mermaid
stateDiagram-v2
  [*] --> RECEBIDO: envio com identificação confirmada
  [*] --> AGUARDANDO_IDENTIFICACAO: envio com identificação pendente
  AGUARDANDO_IDENTIFICACAO --> RECEBIDO: identificação confirmada
  AGUARDANDO_IDENTIFICACAO --> REJEITADO_IDENTIFICACAO: identificação rejeitada
  RECEBIDO --> ENCAMINHADO: encaminhamento
  RECEBIDO --> BLOQUEADO: encaminhamento bloqueado
  BLOQUEADO --> ENCAMINHADO: causa resolvida e nova tentativa
  REJEITADO_IDENTIFICACAO --> [*]
```

A correção não muda o estado. O andamento depois do encaminhamento é o do processo de diploma, que o aluno não lê. Um estado encerrado para o pedido que não pode seguir é a DP-27.

## 5. Operações

| Operação | Natureza | Exige | Quem |
|---|---|---|---|
| `COL.FORMULARIO.ABRIR` | leitura | conta institucional | o próprio aluno |
| `COL.PEDIDO.ENVIAR`, `COL.PEDIDO.CORRIGIR` | alteração | conta institucional | o próprio aluno |
| `COL.PEDIDOS.LISTAR`, `COL.PEDIDO.ABRIR` | leitura de dado restrito | perfil | `dip.LEITOR`, `dip.ADMINISTRADOR` |

O acesso ao Gerenciador de Diplomas inclui a leitura dos pedidos de colação, por isso os perfis são os de `dip` (permissão entre módulos; [AUTENTICACAO_E_PERMISSOES.md](../../AUTENTICACAO_E_PERMISSOES.md), seção 7). A fila de identificação usa `SOL.IDENTIFICACAO.FILA_CONSULTAR` e `SOL.IDENTIFICACAO.DECIDIR`, do `pes.ADMINISTRADOR`. O aluno usa também `SOL.PROPRIAS.CONSULTAR` e `SOL.RECIBO.REENVIAR`.

## 6. Transações, idempotência e concorrência

- **Envio.** Um batch: marca, auditoria, contador e protocolo, supertipo, subtipo, versão, habilitações, documentos, textos, linha do tempo, recibo e tarefas. A chave de repetição é a chave de envio (SOL-R03), e cada versão tem a sua (`col_versoes.chave_envio`).
- **Correção.** A guarda do batch exige o pedido ativo da conta, a janela aberta e a marca de conferência vazia; a versão do conteúdo sobe uma vez por execução. Correção repetida pela rede devolve a versão já criada.
- **Marca de conferência.** Escrita por `dip` no batch da etapa, com `WHERE conferencia_iniciada_em IS NULL`: gravar a etapa de novo não muda a marca.
- **Encaminhamento.** Unidade de trabalho de `dip`, com chave própria; na reação, a chave é calculada da execução do fato, então repetir a reação não encaminha duas vezes ([INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 3.1).

## 7. Integrações e falhas

| Efeito no Google | Tarefa | Se falhar |
|---|---|---|
| pasta provisória do pedido | `DRIVE.PASTA.CRIAR` | o pedido continua valendo; a tarefa volta à fila e, esgotadas as tentativas, aparece no painel técnico |
| arquivos do aluno na pasta provisória | `DRIVE.ARQUIVO.ENVIAR`, com SHA-256 conferido depois de gravar | o mesmo; o documento só aparece como "no Drive" quando a conclusão chega (reação de `doc`) |
| arquivos na pasta da pessoa, depois do encaminhamento | `DRIVE.ARQUIVO.MOVER` (moveTo, o ID não muda) | o mesmo; o processo existe, e o documento continua na pasta provisória até a tarefa concluir |
| recibo | `GMAIL.MENSAGEM.ENVIAR` | evento RECIBO_FALHOU; envio incerto nunca é repetido sozinho (INT-R05) |

Nenhuma tarefa renomeia, sobrescreve ou manda arquivo à lixeira (INT-R06, DOC-R04).

## 8. Auditoria

O envio e a correção são eventos da conta do aluno; o evento não guarda nome, Nº USP nem e-mail (desenho de `aud_eventos`, [ADR-B005](../../adr/ADR-B005-auditoria-so-acrescimo-e-selo.md)), e o RG e os contatos não são copiados para a auditoria de alterações (DP-21). A lista e a abertura de pedidos pela equipe são leituras de dado de outra pessoa (`le_dado_restrito = 1`), sempre auditadas. Abrir um documento é `DIP.DOCUMENTO.ABRIR`, também auditada.

## 9. Dependências

- **De quem `col` depende:** `sol` (supertipo e linha do tempo), `ins` (colação e habilitações), `ace` (conta que enviou cada versão) e `doc` (documentos, pastas e tipos).
- **Quem depende de `col`:** `dip`, pelo pedido que originou o processo (`dip_processos.solicitacao_id`) e pela versão encaminhada (`dip_encaminhamentos`). `dip` também grava a marca de conferência iniciada, pelo repositório de `col`.
- **Fato publicado:** `col.VERSAO_RECEBIDA`, ao qual `dip` reage se a DP-19 for aprovada ([contratos/README.md](../../contratos/README.md), seção 6.6).
- **Permissões entre módulos:** `dip.LEITOR` e `dip.ADMINISTRADOR` executam `COL.PEDIDOS.LISTAR` e `COL.PEDIDO.ABRIR`.

## 10. Compatibilidade com o legado

- **Dois formatos de origem.** A migração lê a aba Diplomas, que tem os pedidos do formulário em uso, e as abas de PEDIDOS_COLACAO, se o 2.0 tiver sido implantado antes da plataforma. O formato antigo é conhecido pela documentação, não pelo código (L-02), e é conferido no diagnóstico do pacote P5.
- **Identificadores.** O Protocolo ID do 2.0 vira o id do pedido e o protocolo `PCG-…` é preservado (MIG-R07). O Registro ID da aba Diplomas é o id do processo de diploma, não do pedido.
- **Dados do pedido.** As chaves do JSON da aba VERSOES e os títulos da aba Diplomas viram colunas; "habilitação solicitada = concluída" e o texto "Habilitação(ões) Pendente(s)", separado por vírgula, são conferidos na migração (anotação de `col_versao_habilitacoes`).
- **Ingresso.** O autocadastro do formulário em uso presume o semestre "/1" (L-17); na plataforma, o formulário só pergunta o ano, e o semestre é conferido pela equipe ao criar a pessoa.
- **Correção.** As duas barreiras do legado continuam (seção 3.3). O que muda é a reabertura pelo apagamento da célula (L-23).
- **Recebimento.** RECEBENDO e "Envio incompleto" deixam de existir (seção 1).
- **Transição.** Enquanto o legado e a plataforma conviverem, cada recurso tem um escritor só em cada momento ([ESTRATEGIA_MIGRACAO_LEGADO.md](../../ESTRATEGIA_MIGRACAO_LEGADO.md), seção 6); a virada da colação é com a do processo de diploma, como a D13 do legado.

## 11. Decisões pendentes e lacunas

DP-08, DP-11, DP-19, DP-21 e DP-27; lacunas L-02, L-17, L-19 e L-23. Fichas em [RISCOS_E_LACUNAS.md](../../RISCOS_E_LACUNAS.md).

## 12. Evoluções previstas

- **Reaproveitar documento de outra colação**, por escolha do aluno e sem apagar a evidência anterior (DOC-R03). A regra está decidida no legado e não implementada; quando for, entra por expansão de `col_documentos`.
- **Encerramento do pedido que não pode seguir**, se a DP-27 for aprovada: um estado encerrado e uma operação de `col`, por migration de dados de referência.
