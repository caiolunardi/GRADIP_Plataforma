# Chamados, etapa 1B: filas, painel e recusa por alcance

**Estado em 30/12/2026: implementada e desligada. A auditoria independente é uma só, depois da etapa 4.** Nada publicado, nada ligado, nenhum dado real usado. Registro na [rodada 243](../../../Contexto/rodadas/2026-12-30-243-chamados-1b.md).

| Documento | Para quê |
|---|---|
| [MATRIZ_DE_ACEITE.md](MATRIZ_DE_ACEITE.md) | Cada critério, o teste, o resultado e o limite |
| [PROJETO.md](PROJETO.md) | As escolhas técnicas e por que foram feitas |
| [ATIVACAO.md](ATIVACAO.md) | Como ligar no portal real e como voltar |
| [Módulo `ate`, filas](../../banco/dominios/atendimento/FILAS.md) | Tabelas, alcance, operações e reações |

## O que muda com as filas ligadas

Só no portal da equipe, com uma exceção: em Pedidos, o aluno passa a ver **Com a equipe desde**, com a data e sem nome.

| Quem | O que vê e faz |
|---|---|
| **Quem atende** | A Central abre em **Minha fila**, só com o que está com a pessoa. Abre o pedido na ficha de sempre, conclui, transfere em dois cliques, com recado se quiser, ou devolve à chefia |
| **Chefia, ou quem a substitui** | A Central abre no **painel do setor**: um cartão por pessoa e "Sem responsável" na frente. Distribui um pedido, vários ou a fila inteira, por botão ou arrastando. Vê **Pedidos anteriores** |
| **Mestre** | Tudo o que a chefia vê, em qualquer setor, e mais **Ver como** e a aba **Filas por pessoa** em Cargos, onde se liga e desliga |
| **Conta de setor** | Nenhum pedido. A tela explica que os pedidos aparecem na conta de cada pessoa |

Os gerenciadores continuam os mesmos, com a mesma ficha. Cada um passa a mostrar só o que a pessoa alcança.

## O que só a chefia ou o mestre passa a fazer

- **Relatórios** de cada serviço.
- **Configuração** do serviço, o que inclui **criar uma nova colação** e mudar as datas dela.

Hoje qualquer pessoa com permissão no serviço faz isso. É a regra da arquitetura (ESC-R05 e critério G-14), e muda a rotina de quem não é chefia.

## O que não muda

- O formulário do aluno, os e-mails a ele e o Apps Script.
- O portal inteiro, enquanto `CHAMADOS_1B` não existir no Worker da equipe.
- Prazo, atraso, resposta nova, conversa, "outro assunto" e aviso por e-mail à equipe: são da etapa 2.

## Ligar e voltar

São dois passos, os dois do responsável: a chave na Cloudflare e o botão na tela Cargos. O caminho completo está em [ATIVACAO.md](ATIVACAO.md). Voltar pela tela leva um clique e não perde responsável, histórico nem configuração.

`publicar.ps1` conserva as duas chaves. `ImportarPessoas.ps1 -AtualizarPortais` **apaga as duas**.
