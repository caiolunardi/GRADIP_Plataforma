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

## Operações novas

`ATE.VIRADA.CONSULTAR/GRAVAR` (mestre); `ATE.FILA.MINHA`, `ATE.PAINEL.CONSULTAR`, `ATE.FILA.CONSULTAR`, `ATE.DESTINO.LISTAR`, `ATE.NOVIDADE.CONSULTAR`; `ATE.ITEM.TRANSFERIR/DEVOLVER/FICAR/DESFAZER`; `ATE.LOTE.MOVER`; `ATE.ANTERIORES.CONSULTAR/PREVER/ATRIBUIR/RETIRAR`; `ATE.DIPLOMAS.ATRIBUIR`; `ATE.NOTIFICACAO.REENVIAR`; "ver como" (mestre, só leitura: `ATE.VER_COMO.CONSULTAR`).

Lote: JSON único com `json_each`, até 100 (DIS-R06). Perda de acesso devolve a "Sem responsável" com movimento (ATE-R09).

## Ordem do trabalho

1. Migration, regras e virada. 2. Alcance nas operações atuais. 3. Entrada do pedido novo. 4. Operações de fila. 5. Telas. 6. Testes do mandato, ensaio de virada e volta, documentos, VL e PR em rascunho.
