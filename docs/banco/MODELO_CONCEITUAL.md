# Modelo conceitual integrado

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Entregável 4 do mandato. Este é o modelo do negócio, sem tipos nem índices: as entidades que a plataforma precisa conhecer e como se relacionam. A tradução em tabelas está no [MODELO_LOGICO.md](MODELO_LOGICO.md), no [DICIONARIO_DE_DADOS.md](DICIONARIO_DE_DADOS.md) e nos diagramas gerados ([diagramas/](diagramas/README.md)).

## 1. Visão geral

```mermaid
erDiagram
  PESSOA ||--o{ EMAIL : "tem"
  PESSOA ||--o{ VINCULO : "tem ao longo do tempo"
  VINCULO }o--|| UNIDADE : "em"
  VINCULO ||--o| VINCULO_ALUNO : "se aluno"
  VINCULO_ALUNO }o--|| CURSO : "cursa"
  CURSO ||--o{ HABILITACAO : "oferece"
  CONTA_GOOGLE }o--o| PESSOA : "pertence a"
  CONTA_GOOGLE }o--o| UNIDADE : "ou a um setor"
  PESSOA ||--o{ ATRIBUICAO : "recebe"
  ATRIBUICAO }o--|| PERFIL : "de"
  PERFIL }o--o{ OPERACAO : "permite"
  SERVICO ||--o{ JANELA : "abre em"
  JANELA }o--|| SEMESTRE : "de"
  SOLICITACAO }o--|| TIPO_DE_SOLICITACAO : "é de"
  TIPO_DE_SOLICITACAO }o--o| SERVICO : "obedece"
  SOLICITACAO }o--o| PESSOA : "solicitante, quando identificado"
  SOLICITACAO }o--|| CONTA_GOOGLE : "enviada por"
  SOLICITACAO }o--|| ESTADO : "está em"
  SOLICITACAO ||--o{ EVENTO_DA_LINHA_DO_TEMPO : "tem"
  SOLICITACAO ||--o{ DOCUMENTO : "anexa"
  DOCUMENTO }o--o| PESSOA : "de"
  DOCUMENTO }o--o| PASTA : "fica em"
  DISCIPLINA ||--o{ OFERTA : "aparece em"
  OFERTA }o--|| CURRICULO : "de"
  CURRICULO }o--|| HABILITACAO : "estrutura"
  CONJUNTO_DE_REGRAS }o--|| HABILITACAO : "integraliza"
  PROCESSO_DE_DIPLOMA }o--|| PESSOA : "de"
  PROCESSO_DE_DIPLOMA }o--|| SEMESTRE : "colação"
  PROCESSO_DE_DIPLOMA }o--o| SOLICITACAO : "nasce do pedido de colação"
  GRADE ||--o{ LINHA_DA_GRADE : "tem"
  GRADE }o--|| SEMESTRE : "de"
  LINHA_DA_GRADE }o--|| DISCIPLINA : "oferece"
  MENSAGEM }o--o{ PESSOA : "para"
  TAREFA_NO_GOOGLE }o--|| MODULO : "pedida por"
  EVENTO_DE_AUDITORIA }o--|| OPERACAO : "registra"
  EVENTO_DE_AUDITORIA }o--o| CONTA_GOOGLE : "ator"
```

O diagrama mostra o essencial. Cada solicitação tem também os dados próprios do seu tipo (as disciplinas da exclusão, as versões e habilitações da colação), cada processo de diploma tem etapas, habilitações e documentos, e cada disciplina tem códigos anteriores, requisitos e ajustes da equipe. Esses detalhes estão nos diagramas por grupo.

## 2. Glossário

| Conceito | O que é | Não confundir com | Onde fica |
|---|---|---|---|
| Pessoa | quem age ou é objeto de um processo: aluno, docente, servidor, procurador eventual | a conta Google (uma pessoa pode ter mais de uma) e o vínculo | `pes_pessoas` |
| E-mail | endereço que pertence a uma pessoa; um é o principal | a conta Google | `pes_emails` |
| Vínculo | papel de uma pessoa com o Instituto num período (aluno, docente, servidor) | a pessoa; um servidor que estuda tem dois vínculos | `pes_vinculos`, `pes_vinculos_aluno` |
| Unidade | departamento, serviço, outra unidade da USP ou órgão externo | o setor como conta de e-mail (que é uma conta ligada a uma unidade) | `ins_unidades` |
| Curso e habilitação | curso de graduação e cada habilitação dele (Formação de Psicólogo(a), Bacharelado, Licenciatura) | o currículo, que é uma estrutura de uma habilitação num período | `ins_cursos`, `ins_habilitacoes` |
| Semestre | semestre letivo, identificado por AAAAS | a colação, que é um semestre usado como referência do processo de diploma | `ins_periodos_letivos` |
| Serviço e janela | serviço oferecido ao aluno e cada período em que ele fica aberto | o tipo de solicitação; o serviço pode ainda não estar na plataforma (endereço externo) | `ins_servicos`, `ins_janelas` |
| Conta Google | identidade autenticada, pelo sujeito do token | a pessoa e o e-mail | `ace_identidades` |
| Perfil, operação, atribuição | o que cada perfil de um módulo pode fazer, e quem tem qual perfil desde quando | o menu da tela | `ace_perfis`, `ace_operacoes`, `ace_atribuicoes` |
| Solicitação | pedido feito por uma pessoa, com protocolo, identificação, estado e linha do tempo | o processo interno da equipe, que não tem solicitante | `sol_solicitacoes` e a tabela do tipo |
| Identificação | se o solicitante foi confirmado como uma pessoa do cadastro | o vínculo da conta à pessoa | `sol_solicitacoes.identificacao_estado`, `sol_decisoes_identificacao` |
| Estado | situação de uma solicitação, própria do tipo, com rótulo para a equipe e para o aluno | a etapa do processo de diploma | `sol_estados` |
| Evento da linha do tempo | o que aconteceu com um pedido, visível para a equipe e, quando marcado, para o aluno | o evento de auditoria | `sol_eventos` |
| Evento de auditoria | quem executou qual operação, quando, de onde e com que resultado | a linha do tempo | `aud_eventos`, `aud_alteracoes` |
| Documento | arquivo registrado, com tipo, titular, SHA-256 e lugar no Drive | o arquivo no Drive, que é o conteúdo | `doc_documentos` |
| Pasta | pasta do Drive conhecida pela plataforma (da pessoa, provisória do pedido, raiz) | | `doc_pastas` |
| Mensagem | e-mail a enviar pelo Gmail institucional | a notificação, que é a ligação entre a mensagem e o pedido | `int_mensagens` |
| Tarefa no Google | algo que só o Google faz (mover arquivo, enviar e-mail, gerar documento), pedido pela plataforma e executado pelo adaptador | a operação da API | `int_tarefas` |
| Disciplina | disciplina do IP, do IP para outros cursos, de outras unidades para o IP ou externa, com identificador permanente | o código, que pode mudar | `ec_disciplinas` |
| Currículo e oferta | estrutura curricular do Júpiter e a posição de cada disciplina nela (tipo, período ideal) | o conjunto de regras de integralização | `ec_curriculos`, `ec_ofertas` |
| Conjunto de regras | requisitos de integralização de uma habilitação num currículo, usados na contagem do aluno e na análise de histórico | o currículo | `rc_conjuntos` e filhas |
| Processo de diploma | conferência, colação e emissão de uma pessoa numa colação | o pedido de colação, que o origina | `dip_processos` e filhas |
| Grade | oferta de disciplinas de um semestre, preenchida pelas secretarias | a estrutura curricular | `gh_grades`, `gh_linhas` |
| Lote de migração | uma passada sobre uma fonte do legado, com linhagem de cada registro | | `mig_lotes`, `mig_origens` |

## 3. Ciclos de vida

| Entidade | Nasce | Muda | Termina | Nunca |
|---|---|---|---|---|
| Pessoa | cadastro pela equipe, decisão de identificação ou migração | correção auditada | incorporada a outra, se duplicada | é apagada |
| Vínculo | cadastro, decisão ou migração | correção | encerrado com data | é apagado |
| Atribuição | concessão | não muda de perfil | revogada ou vencida | é apagada |
| Solicitação | envio do aluno (ou migração) | estado, identificação, correções em versões | estado ENCERRADA; pode reabrir se o tipo permitir | é apagada; o estado de outro tipo é recusado |
| Documento | envio ou geração | estado da transferência, pasta, conferência | substituído por outro registro | é sobrescrito ou mandado à lixeira |
| Processo de diploma | encaminhamento da colação ou inclusão pela equipe | etapas e habilitações | cancelado com motivo | duplicado na mesma colação (COL-R11) |
| Disciplina | importação do Júpiter ou cadastro da equipe | campos do Júpiter na importação; ajustes em camada própria | Substituída por outra | tem o identificador trocado ou reaproveitado |
| Grade | envio da estrutura para um semestre | linhas preenchidas pelas secretarias | ENCERRADA quando a do semestre seguinte abre | tem duas ATUAL |
| Evento de auditoria | a operação | nunca | nunca | é alterado ou apagado; só os valores podem ser expurgados pelo prazo aprovado |

## 4. Fluxo típico de ponta a ponta

O pedido de colação percorre quase todos os conceitos e serve de exemplo:

1. O aluno entra com a conta Google; a conta é vinculada à pessoa pelo e-mail ou fica pendente.
2. Com a janela do serviço aberta, ele envia o pedido: nasce a solicitação (protocolo PCG-AAAAS-NNNNN), a primeira versão, as habilitações declaradas, o registro dos documentos e as tarefas para levar os arquivos ao Drive e enviar o recibo, tudo no mesmo batch, com o evento de auditoria.
3. Se a identificação ficou pendente, a equipe decide na fila de Pessoas: vincular a pessoa existente, criar a pessoa ou rejeitar com motivo.
4. Com a identificação confirmada, o pedido é encaminhado ao processo de diploma da pessoa naquela colação (DP-19), e os documentos são movidos para a pasta da pessoa.
5. A equipe conduz as etapas (dados pessoais, histórico escolar, colação e encerramento, emissão), com a análise de histórico apoiada pelo conjunto de regras ATIVO; documentos gerados e e-mails viram tarefas no Google.
6. Cada passo fica na linha do tempo do pedido, nas etapas do processo e na auditoria.
