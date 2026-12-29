# Rodada 239. Arquitetura da avaliação dos chamados e cronograma vigente (29/12/2026)

Só documentação. Sem código, migration, publicação, Apps Script ou dado real. O PR #154 (etapa 1A) não foi alterado, e a branch da rodada 238 também não.

## Pedido

O responsável pediu, às 16h16 de Brasília, para fechar a arquitetura da avaliação o quanto antes e colocá-la no cronograma, de modo que o portal termine pronto para receber o Hermes. O mandato GRADIP-HERMES-ARQ-01 foi confrontado antes, em arquivo entregue ao responsável, fora do repositório.

## Decidido pelo responsável em 29/12/2026

1. Avaliação de 1 a 5 estrelas, com comentário opcional e sem questionário. Guardar só o fato.
2. A etapa 7, de rotina e relatórios, sai do cronograma.
3. Os chamados são finalizados para guardar dados pesquisáveis, e não para implementar o Hermes.
4. A chefia vê as notas por servidor, e cada servidor vê só o próprio resumo, sem comentários (D-63). Muda a §14.6 da REV-02, que continua sem ranking.
5. Pedido cancelado conta na estatística e também pode ser avaliado, para ajudar a encontrar gargalos administrativos (D-67).
6. Aceitos os quatro registros, a lista da chefia, a etapa 4 na entrega definitiva e as regras `SAT` (D-62, D-64, D-66 e D-68).
7. Guardar o histórico de onde cada pessoa trabalhou (D-65). É a Frente D, no PR #156, em rascunho.
8. No futuro, a primeira conversa será com o Hermes, que tenta resolver a dúvida e, se não conseguir, leva a pessoa à tela do chamado certo. É descrição do que ele pretende, sem autorização para implementar.

A partir do item 8, a D-69 traz três acréscimos na etapa 2, aceitos por ele às 17h54: registro automático da resposta pronta usada, lista de entradas que pode crescer e endereço próprio de cada assunto. A prioridade continua sendo os chamados e a avaliação. O Hermes vem depois do HKE e da Ariadne.

## O que entrou

- [CHAMADOS-ARQ-02](../../docs/chamados/avaliacao/CHAMADOS-ARQ-02_AVALIACAO_E_REGISTROS.md): acréscimos aos registros e à entrada, regras `SAT-R01` a `SAT-R15`, visibilidade, lista da chefia, trechos substituídos na REV-02 e critérios `SA-01` a `SA-17`.
- [Cronograma vigente](../../docs/chamados/CRONOGRAMA.md): etapas com os acréscimos, Frente D e conferência final.
- Ligação no [índice dos chamados](../../docs/chamados/README.md).

O pacote REV-02 continua como foi ratificado.

## O que falta

- Revisão independente do GPT e aceite deste PR pelo responsável.
- Depois da integração do PR #154 e da rodada 238, levar as decisões a `Contexto/DECISOES.md`, `ATUAL.md` e `PENDENCIAS.md`. Eles não foram tocados aqui para não conflitar com aqueles trabalhos.
- Revisão e aceite da Frente D, no PR dela.

## Achado

Salvar a ficha de um servidor com outro setor ou cargo troca o valor no mesmo vínculo, sem guardar o anterior (`worker/banco/modulos/pes.mjs`, `PES.FICHA.SALVAR`). Descrito na seção 8 da CHAMADOS-ARQ-02. A correção é a Frente D, no PR #156.
