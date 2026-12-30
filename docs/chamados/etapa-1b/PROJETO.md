# Etapa 1B: projeto técnico (CHAMADOS-IMP-1B01)

Base: [mandato](../PROPOSTA_MANDATO_1B.md), autorizado pelo responsável em 29/12/2026, às 23h39, só para programar em rascunho, em PR próprio, com o acréscimo do "ver como". Arquitetura: REV-02, §§2, 3, 6.1, 13.2 a 13.6, 17.3, 17.5, 17.7 e 18.3, e ARQ-02 §3.1.

## Chave e virada

1. **`CHAMADOS_1B=ligada`** no Worker da equipe (texto, como a 1A, e exige a 1A ligada). Ausente: nenhum SQL novo entra e o portal é o de hoje. É a parada de emergência.
2. **Virada gravada no banco** (`ate_viradas`), pelo mestre, na tela Cargos. Confere chefia em exercício, guarda a contagem por serviço e o instante ("Abertos antes da virada"). Desligar é outro comando do mestre. As atribuições ficam.
3. Vale o novo comportamento só com as duas. O Worker do aluno não tem a chave: o pedido novo é distribuído pela condição `virada vigente` dentro do próprio SQL do envio. Com a virada desligada, nada é gravado.

## Banco (migration 0082)

- `ate_itens`: origem (`SOL`, `DIP`), origem_id, servico_codigo, setor, responsável, desde, versão. Chave: origem + id + **serviço**. A arquitetura previa origem + id. O serviço entra porque a 2ª via do BUSP tem duas etapas, de lados separados, e a identificação é outra fila: cada uma guarda o próprio responsável, e "quando volta, retorna à mesma pessoa" (ATE-R10) fica natural. Ausência = sem responsável, versão 0.
- `ate_movimentos`: só inclusão. Item, tipo, de/para pessoa, **setor de origem e de destino** (SA-01), autor, papel e autoridade, recado, lote, hora, execução e `evento_seq` da auditoria. A ordem entre movimentar e encerrar é a de `aud_eventos.seq`, a mesma numeração dos eventos do pedido (ressalva 06).
- `ate_movimentos_tipos` (referência), `ate_lotes`, `ate_consultas` (liberação só de leitura, com fim obrigatório), `ate_viradas`.
- `ate_vw_fila`: um pedido por serviço, aberto, em espera ou concluído, lido do próprio pedido (ATE-R12).

## Alcance efetivo

- **Um pedido** (`ALCANCE` tipo PEDIDO): condição nova na guarda, conferida na pré-checagem e de novo no batch, no instante do banco. Ordem: responsável, chefia ou substituta do setor do serviço, equipe (destino "Qualquer pessoa do setor"), consulta liberada (só leitura), mestre. Sem alcance: `PEDIDO_NAO_ENCONTRADO`, igual para pedido inexistente.
- **Dois serviços** (`DIP.PEDIDO.VINCULAR`): os dois precisam passar.
- **Listas e totais** (CONJUNTO): o SELECT roda com as tabelas de pedido **encobertas** por uma CTE de mesmo nome (`WITH sol_solicitacoes AS (SELECT * FROM main.sol_solicitacoes WHERE alcance)`). Toda referência dentro da consulta, inclusive subconsulta, total e agrupamento, já sai filtrada. Um teste falha se uma lista tocar tabela de pedido sem encobrir.
- **Relatório e configuração do serviço:** chefia do setor ou mestre.
- **Conta de setor e permissão só de leitura:** nenhum pedido.
- **Chefia sem o menu:** o cargo autoriza no lugar do perfil, só nos serviços do setor (CAR-R02).
- **Arquivo:** o alcance é conferido ao emitir e ao usar o bilhete de leitura.
- **Autoridade exercida** (ressalva 03): o evento de cada execução guarda `cargo` (em exercício no setor) e `autoridade` (a que permitiu o ato).

## Operações

A lista está em [FILAS.md](../../banco/dominios/atendimento/FILAS.md), seção 4. Em relação ao plano inicial:

- `ATE.ITEM.FICAR` não existe. "Ficar comigo" é atribuir ou transferir para si, com a mesma conferência.
- `ATE.NOTIFICACAO.REENVIAR` é da etapa 2, como diz a arquitetura (18.1). Aqui a Central só mostra o que não chegou.
- Entraram `ATE.NOVIDADE.CONSULTAR`, para a tela saber se algo mudou sem ler a fila inteira, e `ATE.ROTINA.ACESSOS`.

Lote: JSON único com `json_each`, até 100 (DIS-R06). Perda de acesso devolve a "Sem responsável" com movimento (ATE-R09).

## Escolhas feitas no caminho

| Escolha | Motivo |
|---|---|
| A decisão de alcance é tomada uma vez por execução e fica numa tabela transitória | A guarda, a escrita e o registro usam a mesma decisão. Sem isso, a autoridade registrada poderia não ser a que permitiu o ato, e a instrução passaria do tamanho do D1 |
| A prévia dos pedidos anteriores devolve a lista com as versões, e a confirmação manda a mesma lista | Se algo mudou no meio, a versão não bate e nada é gravado. Não precisa guardar prévia no banco |
| A tela pergunta se algo mudou a cada 2 minutos e ao voltar para a aba, com 15 segundos de intervalo mínimo | O plano gratuito tem cota diária de leituras. A pergunta lê cerca de 550 linhas, contra 2.900 do painel inteiro |
| Transferir não pede confirmação: escolher o nome já passa o pedido, com "Desfazer" | São os dois cliques da maquete |
| O servidor aceita desfazer por 30 segundos, e a tela oferece por 8 | A rede pode demorar |
| "Ver como" troca a pessoa só na leitura, no servidor | Vale o alcance real da pessoa escolhida. Qualquer gravação é recusada, e a auditoria guarda de quem era a visão |
| A conferência de identificação abre dentro da Central | Quem confere pode não atender o serviço do pedido, e não o acharia no gerenciador |
| "Com a equipe desde", para o aluno, é a primeira atribuição | O Worker do aluno não conhece a chave. Ele olha só a virada |
| "Só atribuído" e "Em atendimento" saem de nota, decisão, mudança de situação ou etapa | Ninguém preenche nada. O encaminhamento automático da colação não conta |
| Serviço que muda de setor: fica com quem está só se a pessoa também atende lá | A arquitetura diz que os abertos "ficam com quem estão" (K-08). Ao pé da letra, uma pessoa continuaria com pedido de um setor em que não trabalha, contra ATE-R03 e ATE-R09. **É uma diferença para a auditoria avaliar** |
| Aviso ao mestre de setor sem chefia aparece no perfil, sem e-mail | O e-mail à equipe é da etapa 2 |

## Ordem do trabalho

O responsável aprovou, em 29/12, fazer em cinco partes seguidas, cada uma testada antes da próxima, num PR só:

1. **1B.1** Banco, contratos, atribuições, movimentações e histórico.
2. **1B.2** Distribuição, transferências, lote, devoluções e afastamentos.
3. **1B.4** Alcance efetivo, gerenciadores atuais e pedidos anteriores. Antes das telas, porque elas dependem dele.
4. **1B.3** Minha fila, painel, cartões, arrastar e "Ver como".
5. **1B.5** Avisos, ensaio de ponta a ponta, contingência e roteiro de ativação.

Depois vem a auditoria independente da etapa inteira.
