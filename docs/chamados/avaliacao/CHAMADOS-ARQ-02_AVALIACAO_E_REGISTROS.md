# CHAMADOS-ARQ-02. Avaliação do atendimento e registros que não podem se perder

> **Estado: PROPOSTO, em 29/12/2026.** Vale quando o responsável aceitar, com o merge deste documento. Nada aqui autoriza implementar. Cada etapa continua com autorização e PR próprios.
> **Relação com a REV-02:** complementa a [arquitetura revisada](../rev-02/CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md), que fica como foi ratificada. Onde os dois textos divergirem, vale este. A seção 9 lista os trechos afetados. A ordem das etapas está no [cronograma vigente](../CRONOGRAMA.md).

## 1. Para que serve

Duas coisas, com o mesmo cuidado.

1. **Ouvir quem pediu.** Ao fim do atendimento, a pessoa dá de 1 a 5 estrelas e, se quiser, escreve um comentário.
2. **Guardar o que não volta.** O portal vai operar por anos antes que alguém, ou uma inteligência artificial, faça perguntas sobre ele. O que não for registrado na hora não poderá ser reconstruído.

**O critério de corte.** Se o dado se perde quando não é guardado na hora, entra agora. Se só serve para ligar uma inteligência artificial, fica para depois. Fora a avaliação, que é voluntária, ninguém informa nada a mais: o resto já acontece durante o atendimento.

**Fatos, e não conclusões.** O banco não guarda média, indicador, classificação de sentimento, resumo nem índice de produtividade. Tudo isso se calcula quando a pergunta surgir.

## 2. Decisões

| Nº | Decisão | Situação |
| --- | --- | --- |
| D-59 | Avaliação de 1 a 5 estrelas com comentário opcional. Sem questionário. Guardar só o fato | Decidida pelo responsável em 29/12/2026 |
| D-60 | A etapa 7 (rotina e relatórios) sai do cronograma. Os relatórios ficam para o Hermes, em mandato próprio | Decidida pelo responsável em 29/12/2026 |
| D-61 | Os chamados são finalizados para guardar dados que possam ser pesquisados e sustentar um raciocínio, e não para implementar o Hermes | Decidida pelo responsável em 29/12/2026 |
| D-62 | Os quatro acréscimos das seções 3.1 a 3.4 | Aceita pelo responsável em 29/12/2026 |
| D-63 | Quem vê as notas: a chefia por servidor, e cada um só o próprio resumo (seção 6) | Decidida pelo responsável em 29/12/2026, às 16h21 de Brasília |
| D-64 | Lista simples das avaliações para a chefia, com planilha, na etapa 2 (seção 7) | Aceita pelo responsável em 29/12/2026 |
| D-65 | Corrigir a perda do setor antigo na ficha do servidor, em PR próprio (seção 8) | Decidida pelo responsável em 29/12/2026, às 17h37 de Brasília |
| D-66 | A etapa 4 passa a fazer parte da entrega definitiva, porque é ela que leva a avaliação aos formulários | Aceita pelo responsável em 29/12/2026 |
| D-67 | Pedido cancelado não fica de fora: conta na estatística e também pode ser avaliado. Ajuda a encontrar gargalos administrativos | Decidida pelo responsável em 29/12/2026, às 17h35 de Brasília |
| D-68 | As regras `SAT-R01` a `SAT-R15` da seção 4 e o texto da seção 5 | Aceitos pelo responsável em 29/12/2026, com a mudança da D-67 |
| D-69 | Os três acréscimos das seções 3.5 a 3.7: resposta pronta usada, lista de entradas que pode crescer e endereço próprio de cada assunto | Aceitos pelo responsável em 29/12/2026, às 17h54 de Brasília, a partir do que ele descreveu para o futuro |

## 3. O que muda nos registros e na entrada

São acréscimos ao contrato da §13.2 da REV-02. Os cinco primeiros guardam o que se perderia. Os dois últimos não guardam dado novo: evitam refazer o banco e as telas mais tarde.

### 3.1 Setor de origem e de destino, na movimentação (etapa 1B)

- **Hoje.** O item guarda só o setor atual. O movimento guarda de quem, para quem, autor, cargo, tipo, recado, lote e hora. Existe o tipo "mudou de setor", mas ele não diz de qual para qual.
- **A perda.** Uma pessoa atende pelo setor X e depois passa para o setor Y. Quem perguntar no ano seguinte como foi o atendimento do setor X não terá como responder, porque a lotação antiga também se perde (seção 8).
- **O acréscimo.** O movimento guarda o identificador do setor de origem e o de destino. É referência, e não cópia do nome. Na primeira entrada, a origem fica vazia. Pedido concluído sem nenhum movimento usa o setor do serviço naquela data, que a etapa 1A já guarda com vigência.
- **Por que na 1B.** A tabela nasce nessa etapa. O que for movimentado antes do acréscimo fica sem o dado.

### 3.2 Desfecho em cada ciclo (etapa 2)

- **Hoje.** O desfecho está só no chamado base. O ciclo guarda número, início, primeira resposta, dias usados, prazo e conclusão. O evento guarda a situação, que é `ENCERRADO` em todos os desfechos.
- **A perda.** A equipe conclui como "Não atendido" e recebe nota 1. A pessoa reabre, a equipe resolve, conclui como "Atendido" e recebe nota 5. O chamado passa a dizer só "Atendido", e a nota 1 parece ser de um pedido atendido.
- **O acréscimo.** O desfecho passa para o ciclo. O chamado base deixa de ter cópia própria e lê o do último ciclo.
- **Formulários.** Não precisam. `sol_eventos` já guarda o estado novo de cada mudança.

### 3.3 Qual área se aguardava (etapa 2)

- **Hoje.** A área aguardada é um campo do chamado base. Uma segunda espera substitui a primeira. O evento guarda que o pedido ficou aguardando outra área e quando, mas não qual.
- **A perda.** Sabe-se que o pedido esperou vinte dias por outra área, e não se sabe qual delas demorou.
- **O acréscimo.** O evento que entra em `AGUARDANDO_AREA` guarda a área informada. Ela continua opcional na tela, então o servidor não ganha passo novo.

### 3.4 A avaliação (etapa 2)

Registro novo no módulo `ate`, que já é comum a chamados, formulários e diplomas.

| Dado | Regra |
| --- | --- |
| `id` | Identificador próprio. A unicidade não precisa dele, mas a auditoria do portal aponta para uma chave única |
| `origem`, `origem_id`, `ciclo` | O atendimento avaliado. Única por combinação. Formulário não tem ciclo; ali o número conta as conclusões do pedido |
| `nota` | Inteiro de 1 a 5. Quem não responde não gera registro. Nunca existe zero |
| `comentario` | Opcional. Separado da conversa e das notas internas |
| `avaliado_em` | Hora do banco, em UTC, em que a resposta chegou |
| `pergunta_versao` | Qual texto a pessoa leu. É preciso porque uma aba aberta antes da troca responde à pergunta antiga. O portal já faz igual em `sol_solicitacoes.declaracao_versao` |

Identidade, responsável, setor, assunto e desfecho **não** se repetem aqui. Todos são lidos do próprio pedido.

### 3.5 Resposta pronta usada na mensagem (etapa 2)

- **Hoje.** A mensagem guarda o texto final. Não diz que ele veio de uma resposta pronta.
- **A perda.** Boa parte do que chega ao Serviço é dúvida que já tem resposta publicada. Se um dia houver outra forma de responder a essas dúvidas, ninguém saberá quantas chegavam antes. Falta o ponto de comparação.
- **O acréscimo.** A mensagem guarda quais respostas prontas foram inseridas no rascunho enviado. O registro é automático, sem passo novo. Ele diz que a resposta foi usada, e não que o texto ficou igual. Rascunho descartado não deixa registro.
- **Consequência.** Resposta pronta que já foi usada não se apaga, só se desativa, como já acontece com o assunto.
- **Limite de uso.** Serve para conhecer a demanda. Não é medida de produção do servidor e não aparece na lista da chefia.

### 3.6 Lista de entradas que pode crescer (etapa 2)

- **Hoje.** O chamado base guarda a origem (`PORTAL_INTERNO`, `PORTAL_EXTERNO`, `EQUIPE`), mas ela não está entre os valores que a §13.2 manda pôr em tabela de referência.
- **O problema.** Com lista fixa no esquema, uma entrada nova obriga a reconstruir a tabela dos chamados, com todas as chaves que apontam para ela.
- **O acréscimo.** A origem do chamado e a da avaliação (3.4) ficam em tabela de referência. Entrada nova é uma linha. Nenhum valor além dos três é criado agora.

### 3.7 Endereço próprio de cada assunto (etapa 2)

- **Hoje.** A tela de "Outros assuntos" tem um endereço só, `#/pedidos/outros`. Quem recebe o link precisa achar o assunto na lista.
- **O acréscimo.** O endereço aceita o assunto, `#/pedidos/outros?assunto=<código>`, e abre a tela com ele escolhido e a orientação à vista. Se a pessoa precisar entrar, volta à mesma tela. Assunto que tem formulário próprio segue a CHA-R05.
- **Limite.** O endereço só abre a tela. Nada é enviado sem a pessoa conferir e tocar em enviar. Código desativado, restrito, só da equipe ou desconhecido abre a lista comum, sem dizer por quê.
- **Utilidade imediata.** O site, uma resposta de e-mail ou um cartaz podem levar direto ao assunto certo.

## 4. Regras da avaliação

| Regra | Texto |
| --- | --- |
| SAT-R01 | Avalia quem pediu, com a própria conta. O servidor confere o direito pelo pedido, em toda gravação |
| SAT-R02 | Podem ser avaliados os ciclos concluídos como Atendido, Orientado ou Não atendido, e também os cancelados. Ficam fora só Duplicado, porque a avaliação é a do pedido principal, e Sem resposta |
| SAT-R03 | Uma avaliação por ciclo, sem edição e sem exclusão pela tela. Reabrir e concluir de novo permite uma nova, e a anterior continua |
| SAT-R04 | Envio repetido não cria outra avaliação e devolve a que já existe |
| SAT-R05 | A tela envia o número do ciclo que mostrou. Se o pedido foi reaberto nesse meio-tempo, o servidor recusa, explica e preserva o texto digitado |
| SAT-R06 | O prazo é de 30 dias corridos depois da conclusão, ou até o pedido reabrir. Não há lembrete |
| SAT-R07 | O comentário tem até 1.000 caracteres e é tratado sempre como texto |
| SAT-R08 | Pedido registrado pela equipe para quem não tem conta não recebe convite. Quem digitou nunca avalia. Quem era responsável na conclusão também não avalia o próprio atendimento |
| SAT-R09 | O convite vai no aviso "Pedido concluído", que já existe, e na página do pedido. Quando a própria pessoa cancela, ele aparece na tela que confirma o cancelamento. Nenhum e-mail novo. O e-mail não leva nota nem comentário |
| SAT-R10 | Convite oferecido é aviso de conclusão enviado, o que `cha_notificacoes` e `int_mensagens` já provam, ou cancelamento feito pela própria pessoa, que o evento já prova. O portal não registra quem viu nem quem dispensou |
| SAT-R11 | A avaliação nunca atrasa nem condiciona o download, a resposta ou a reabertura |
| SAT-R12 | Nota e comentário não aparecem na ficha, na fila, nos avisos, na busca nem na auditoria do pedido. A regra vale para o dado no servidor, e não só para a tela |
| SAT-R13 | Assunto restrito: a avaliação é gravada, mas não entra em lista nem planilha |
| SAT-R14 | Colação e diploma são uma experiência só. O convite sai do pedido de colação, que se conclui quando o diploma é expedido. Processo de diploma sem pedido não recebe convite (etapa 4) |
| SAT-R15 | Nos formulários, pedido indeferido ou cancelado também pode ser avaliado. A análise separa os grupos pelo estado (etapa 4) |

**Por que a nota fica fora da ficha (SAT-R12).** Quem reabre em até 10 dias volta para o mesmo responsável (PRZ-R15). A pessoa precisa poder criticar sem receio.

**Todo pedido conta na estatística, avaliado ou não.** Nenhum desfecho sai do banco. No cancelamento, os registros dizem depois de quanto tempo a pessoa desistiu, em que situação o pedido estava, com quem e em que setor. É por aí que um gargalo aparece, mesmo sem nota. As notas de pedidos cancelados são lidas à parte das demais, para não misturar desistência com atendimento concluído.

**Por que guardar o desfecho de todos (SAT-R02).** A equipe escolhe o desfecho, e o de Duplicado não gera convite. Como o desfecho fica em cada ciclo, dá para ver quantos ficaram de fora e se isso mudou com o tempo.

## 5. O que a pessoa vê

Na página do pedido concluído, depois do resultado e do documento.

> **Como foi o atendimento que você recebeu?**
> ☆ ☆ ☆ ☆ ☆
> **Quer contar um pouco mais?** (opcional)
> A chefia do Serviço pode ler sua resposta. Ela não aparece no pedido nem muda o andamento dele.
> Enviar avaliação · Agora não

Em inglês:

> **How was the service you received?**
> **Would you like to tell us more?** (optional)
> The head of the office can read your answer. It is not shown in your request and does not affect it.
> Send rating · Not now

- "Agora não" recolhe o bloco naquela visita. Nada é gravado.
- As estrelas funcionam por teclado e leitor de tela, com o valor dito em palavras.
- Depois do envio, a pessoa vê a própria resposta e um agradecimento.

**É sigilo, e não anonimato.** A avaliação fica ligada ao pedido, e o texto não pode prometer o contrário. O comentário também pode identificar quem escreveu. Para reclamar da própria chefia, a pesquisa não é o canal adequado; o caminho é a Ouvidoria.

## 6. Quem vê o quê

A tela do solicitante mostra "Serviço de Graduação", e nunca o nome de quem atende (§14.3). Por isso a nota é do **atendimento**, que pode ter passado por mais de uma pessoa. Para um assunto ou um setor, a leitura é direta. Para um servidor, ela depende de volume e do julgamento da chefia.

**Decidido (D-63).**

| Quem | Vê |
| --- | --- |
| Chefia em exercício e mestre | As avaliações do próprio setor, com filtro por período, assunto, desfecho e responsável na conclusão |
| Servidor | Só o próprio resumo: quantas respostas e quantas de cada nota. Sem comentário e sem pedido |
| Quem pediu | A própria resposta |
| Qualquer outra pessoa | Nada, nem a quantidade |

Não há ranking nem comparação lado a lado entre servidores.

**Proteção proposta para o resumo do servidor.** Ele só aparece a partir de 5 respostas. Com uma ou duas, seria fácil adivinhar quem avaliou.

**A equipe sabe antes.** Antes de a etapa 2 ser ligada, cada servidor é informado do que é avaliado, de quem vê e do que ele próprio vê.

## 7. A lista da chefia

A saída da etapa 7 deixa a chefia sem relatório até o Hermes chegar. Para esse intervalo, a etapa 2 traz uma lista simples, sem gráfico e sem média gravada.

- **Colunas:** mês da conclusão, assunto, desfecho, nota e comentário.
- **Fora da lista e da planilha:** protocolo, nome, número USP e e-mail de quem pediu.
- **Planilha:** o mesmo conteúdo filtrado, para baixar. Comentário que comece com sinal de fórmula sai como texto.
- **Registro:** abrir a lista e baixar a planilha ficam na auditoria, sem o conteúdo.
- **Operações:** `ATE.AVALIACAO.ENVIAR`, para quem pediu; `ATE.AVALIACAO.LISTAR` e `ATE.AVALIACAO.EXPORTAR`, para a chefia em exercício e o mestre; `ATE.AVALIACAO.RESUMIR`, para o próprio servidor.

## 8. Uma perda que já acontece hoje

Salvar a ficha de um servidor com outro setor ou cargo troca o valor no mesmo vínculo (`worker/banco/modulos/pes.mjs`, operação `PES.FICHA.SALVAR`). O valor antigo não vai para a trilha de alterações. A mudança de lotação de hoje não poderá ser reconstruída depois.

É um problema do portal inteiro, e não dos chamados. O responsável decidiu corrigi-lo (D-65). A correção é a **Frente D** do cronograma, no [PR #156](https://github.com/caiolunardi/GRADIP_Plataforma/pull/156): a mudança encerra o vínculo com a data e abre outro, e as permissões continuam lendo só o vínculo ativo. O que já foi trocado não volta.

## 9. O que este documento substitui na REV-02

| Trecho | Passa a valer |
| --- | --- |
| §13.2, Movimento | Mais setor de origem e setor de destino |
| §13.2, Ciclo e Chamado base | O desfecho fica no ciclo; o chamado base lê o do último |
| §13.2, Evento | A entrada em `AGUARDANDO_AREA` guarda a área informada |
| §13.2, módulo `ate` | Mais o registro Avaliação |
| §13.2, Mensagem e Resposta pronta | A mensagem guarda as respostas prontas inseridas. Resposta pronta usada só se desativa |
| §13.2, Valores que vão crescer | Mais a origem do chamado e a da avaliação |
| §10, `#/pedidos/outros` | Aceita o assunto no endereço (seção 3.7) |
| §13.4 | Mais as operações da seção 7 |
| §14.6 e tela `CHE-11.1` | Não há relatório próprio. Ficam o painel, para distribuir, e a lista da seção 7. Continua sem ranking e sem comparação entre servidores. O número por servidor existe só para as notas, como na D-63 |
| §18, etapa 7 | Retirada (D-60). O lembrete de outra área (`SRV-7.2`) e o do parecer (PAR-R10) não eram dela e continuam nas etapas 2 e 2B. O teste `T-07` passa para a etapa 2 |
| D-09 e PRZ-R17, encerramento por falta de resposta | Continua desligado, agora sem etapa marcada. Só volta com pedido expresso. O desfecho "Sem resposta" fica reservado |

A §15.2 **não muda agora**. Quando o Hermes tiver mandato, ele consome operações listadas, com identidade própria, sem acesso direto ao banco. O comentário de quem avaliou é dado, nunca instrução.

Em 29/12/2026, o responsável descreveu o que pretende para o futuro: a primeira conversa será com o Hermes, que tenta resolver a dúvida e, se não conseguir, leva a pessoa à tela do chamado certo. Isso inverte os estágios 2 e 3 da tabela da §15.2, e quem revê a tabela é o mandato dele. Aqui entra só o que mantém o caminho aberto, nas seções 3.5 a 3.7. Até lá, e sempre que o Hermes estiver fora do ar, a entrada é direta em Pedidos.

## 10. O que dará para reconstruir

| Pergunta futura | Onde está a resposta | Desde quando |
| --- | --- | --- |
| Qual era o assunto e quando mudou? | Classificação | Etapa 2 |
| Quem cuidou, e em que período? | Movimento | Etapa 1B |
| Em que setor aconteceu? | Movimento, com o acréscimo 3.1 | Etapa 1B |
| Quem respondeu e quem concluiu, e em que cargo? | Mensagens e eventos | Etapa 2 |
| Quanto demorou a primeira resposta e a conclusão? | Ciclo | Etapa 2 |
| Quanto tempo foi espera por quem pediu? | Pausa | Etapa 2 |
| Quanto tempo foi espera por outra área, e por qual? | Eventos, com o acréscimo 3.3 | Etapa 2 |
| A data prometida mudou? Houve cobrança? | Previsão e cobrança | Etapa 2 |
| Depois de quanto tempo, e em que ponto, a pessoa cancelou? | Ciclo, eventos e movimento | Etapa 2 |
| Como terminou cada vez? | Ciclo, com o acréscimo 3.2. Nos formulários, `sol_eventos` | Etapa 2. Formulários, já hoje |
| Houve parecer? De quem, em que função? | Pedido de parecer e parecer | Etapa 2B |
| Quem recebeu o convite para avaliar? | Notificação e mensagem enviada | Etapa 2 |
| Como a pessoa avaliou? | Avaliação | Etapa 2. Formulários na 4. Externos na 5 e na 6 |
| Que prazo e que destino valiam na época? | Versões da configuração | Etapa 1A |
| Por onde o pedido entrou? | Chamado base, na origem | Etapa 2 |
| Quantas dúvidas foram respondidas com texto pronto? | Mensagem, com o acréscimo 3.5 | Etapa 2 |
| Onde o servidor estava lotado? | Vínculos encerrados e o ativo (seção 8) | Frente D |

**O que continuará sem resposta.** Quanto tempo de trabalho a equipe gastou em cada resposta. Quem viu o convite e não respondeu. De qual pessoa o solicitante gostou, quando mais de uma atendeu. O que foi resolvido na hora, no balcão ou por telefone, porque isso não vira chamado, por decisão (D-19).

## 11. Como ler esses dados

O [dicionário de dados](../../banco/DICIONARIO_DE_DADOS.md) é gerado das migrations e já descreverá as tabelas novas. Na etapa 2, o documento do domínio de atendimento ganha uma página com o que a coluna não explica:

1. o significado de cada desfecho e quais podem ser avaliados;
2. a diferença entre ser responsável, participar e concluir;
3. as horas são gravadas em UTC, e meses e anos se cortam no horário de São Paulo;
4. **nota recebida no mês** é diferente de **nota de pedido concluído no mês**;
5. **última nota recebida** é diferente de **avaliação do último ciclo**, que pode não existir;
6. a participação se calcula sobre convites oferecidos, e não sobre todos os pedidos.

### Exemplo para conferir as contas

Dados fictícios. Todos os avisos foram enviados e todas as notas chegaram em janeiro.

| Pedido | Ciclo | Conclusão | Desfecho | Nota |
| --- | --- | --- | --- | --- |
| A | 1 | 30 de dezembro | Não atendido | 2 |
| A | 2 | Janeiro | Atendido | 5 |
| B | 1 | Janeiro | Atendido | Sem resposta |
| C | 1 | Janeiro | Orientado | 4 |
| D | 1 | Janeiro | Duplicado | Não se aplica |

| Medida | Resultado |
| --- | --- |
| Ciclos que podiam ser avaliados, no período inteiro | 4 |
| Respostas e participação por ciclo | 3 de 4 |
| Média das notas recebidas | 11/3, cerca de 3,67 |
| Concluídos em janeiro: respostas e média | 2 de 3, média 4,5 |
| Participação por pedido | 2 de 3 |
| Média da última nota de cada pedido avaliado | 4,5 |

## 12. Critérios de aceite

| Nº | Prova | Etapa |
| --- | --- | --- |
| SA-01 | Transferir entre setores e depois mudar a lotação da pessoa. O movimento continua dizendo de qual setor para qual | 1B |
| SA-02 | Concluir como "Não atendido", reabrir e concluir como "Atendido". Os dois desfechos continuam no ciclo certo | 2 |
| SA-03 | Aguardar duas áreas diferentes no mesmo pedido. As duas aparecem no histórico, com início e fim | 2 |
| SA-04 | Enviar a avaliação duas vezes e em duas abas. Fica um registro | 2 |
| SA-05 | Avaliar com a aba antiga depois de reabrir. O servidor recusa e o texto fica na tela | 2 |
| SA-06 | Avaliar pedido de outra pessoa, pedido registrado pela equipe sem conta, ciclo duplicado ou fora do prazo. Recusado, inclusive em chamada direta | 2 |
| SA-07 | Procurar a nota na ficha, na fila, nos avisos, na busca e na auditoria do pedido. Não aparece. O responsável que chama a operação da chefia é recusado | 2 |
| SA-08 | Abrir a lista e a planilha como chefia do setor, como chefia de outro setor e como servidor comum. Só a primeira vê. Sem protocolo e sem dados de quem pediu. Assunto restrito fora. Comentário iniciado por `=`, `+`, `-` ou `@` sai como texto | 2 |
| SA-09 | Trocar o texto da pergunta com uma aba aberta. A resposta guarda a versão que a pessoa leu | 2 |
| SA-10 | Com o conjunto da seção 11 no banco de teste, chegar aos mesmos números usando só o banco, o dicionário e a página de leitura | 2 |
| SA-11 | Colação com diploma: um convite só, na conclusão do pedido. Processo sem pedido: nenhum | 4 |
| SA-12 | Externo avalia com a própria conta, com as mesmas recusas | 5 e 6 |
| SA-13 | Mudar o setor na ficha de um servidor. O setor anterior e as datas continuam consultáveis, e o acesso da pessoa segue correto | Frente D |
| SA-14 | Cancelar um pedido em espera por outra área e avaliar na tela de confirmação. A nota fica gravada, e os registros dizem quanto tempo o pedido durou, em que situação estava e qual área se aguardava | 2 |
| SA-15 | Responder com uma resposta pronta, com duas, com uma editada e com um rascunho descartado. A mensagem enviada diz quais foram usadas, e o rascunho descartado não deixa registro. Apagar uma já usada é recusado | 2 |
| SA-16 | Acrescentar uma origem fictícia no banco de teste, só com uma linha, e abrir um chamado por ela. Nenhuma tabela é reconstruída | 2 |
| SA-17 | Abrir o endereço de um assunto com a sessão aberta e com a sessão vencida. Nos dois casos, a pessoa chega à tela com o assunto escolhido, e nada é enviado. Código desativado, restrito, só da equipe ou inventado abre a lista comum | 2 |

## 13. Como foi conferido

Leitura da arquitetura, do cronograma e do código no `main` em `6f1fe83`, e do candidato da etapa 1A em `2917d11`, sem alterar o PR dele. As contas da seção 11 foram refeitas por cálculo. Nenhum teste de aplicação foi executado, porque não há mudança de código. Nenhum dado real foi consultado.
