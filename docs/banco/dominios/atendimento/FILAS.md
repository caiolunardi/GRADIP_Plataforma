# Atendimento: responsável, filas e alcance

> **Estado: implementado na etapa 1B dos chamados, migration `0082_ate_responsabilidade`, não publicado.** Atrás da chave `CHAMADOS_1B` e da virada gravada no banco. Continua o módulo `ate`, descrito no [README](README.md). As regras estão em [REGRAS_DE_NEGOCIO.md, seção 5.19](../../REGRAS_DE_NEGOCIO.md), e o desenho em [docs/chamados/etapa-1b](../../../chamados/etapa-1b/PROJETO.md).

## 1. Tabelas

| Tabela | O que guarda | Muda? |
|---|---|---|
| `ate_itens` | Com quem está cada pedido, em cada serviço: setor, responsável, desde quando e versão. Sem linha, o pedido está sem responsável, versão 0 | Só por uma movimentação |
| `ate_movimentos` | Cada passagem: de quem, para quem, setor de origem e de destino, quem fez, cargo, autoridade usada, recado, lote e o número do evento da auditoria | Nunca, por gatilho |
| `ate_movimentos_tipos` | Os tipos de passagem | Migration |
| `ate_lotes` | Uma linha por lote, com o filtro usado e a quantidade | Nunca |
| `ate_consultas` | Pedido anterior liberado só para leitura, com data para terminar | Só o encerramento |
| `ate_viradas` | Cada vez que as filas foram ligadas ou desligadas, com a contagem do instante | Nunca |
| `ate_avisos` | A quem se dirige cada mensagem à equipe sobre um pedido | Nunca |
| `ate_alcances_em_curso` | A decisão de alcance da execução. Existe só dentro do lote e é apagada no fim dele | Transitória |

`ate_vw_fila` lê a situação do próprio pedido: para fazer, em espera ou concluído, por serviço. `ate_vw_conclusoes` junta cada conclusão ao setor e ao responsável daquele momento.

O índice `sol_solicitacoes_concluidas` é o único objeto novo fora do módulo. A tabela de pedidos não ganha coluna.

## 2. Quando vale

Duas condições, as duas necessárias:

1. `CHAMADOS_1B=ligada` no Worker da equipe, com a `CHAMADOS_1A` também ligada. Sem ela, nenhuma consulta nova entra.
2. A virada em vigor em `ate_viradas`, ligada pelo mestre na tela Cargos.

O Worker do aluno não conhece a chave. Ele lê a virada dentro do próprio envio, para dar destino ao pedido novo.

## 3. Quem alcança um pedido

Conferido nesta ordem, no instante do banco. Vale a primeira que servir, e ela fica registrada como a autoridade do ato.

| Autoridade | Quem é | O que pode |
|---|---|---|
| `RESPONSAVEL` | Quem está com o pedido, com vínculo no setor e permissão de alterar no serviço | Tudo no pedido, transferir e devolver |
| `CHEFIA` | Titular ou substituta em exercício no setor do serviço, mesmo sem o menu | O mesmo, e distribuir |
| `EQUIPE` | Pessoa do setor, quando o serviço estava em "Qualquer pessoa do setor" na entrada do pedido | Atender. Quem decide fica com ele |
| `CONSULTA` | Quem recebeu um pedido anterior só para ler, até a data | Ler |
| `MESTRE` | A administração | Tudo, sem ficar com o pedido |

Quem não está em nenhuma linha recebe `PEDIDO_NAO_ENCONTRADO`, a mesma resposta de um pedido que não existe. Conta de setor e permissão só de leitura não alcançam pedido.

**Listas e totais.** A consulta roda com as tabelas de pedido encobertas por outras de mesmo nome, já filtradas. Assim a lista, a busca, o total e o agrupamento saem do mesmo corte.

**Operação sem declaração de alcance não passa** com as filas ligadas. O [inventário](../../../chamados/etapa-1a/INVENTARIO_ALCANCE.md) lista todas.

## 4. Operações

| Grupo | Operações | Quem |
|---|---|---|
| Virada | `ATE.VIRADA.CONSULTAR`, `ATE.VIRADA.GRAVAR` | Mestre |
| Um pedido | `ATE.ITEM.ATRIBUIR` | Chefia |
| | `ATE.ITEM.TRANSFERIR`, `ATE.ITEM.DEVOLVER` | Quem está com o pedido, chefia |
| | `ATE.ITEM.DESFAZER` | Só quem fez, em até 30 segundos e se ninguém mexeu depois |
| | `ATE.ITEM.HISTORICO` | Quem alcança o pedido |
| Lote | `ATE.LOTE.MOVER` | Chefia, até 100 de um setor, tudo ou nada |
| Leitura | `ATE.FILA.MINHA`, `ATE.NOVIDADE.CONSULTAR`, `ATE.DESTINO.LISTAR` | Equipe |
| | `ATE.PAINEL.CONSULTAR`, `ATE.FILA.CONSULTAR` | Chefia |
| Anteriores | `ATE.ANTERIORES.CONSULTAR`, `PREVER`, `ATRIBUIR` e `RETIRAR`, `ATE.DIPLOMAS.ATRIBUIR` | Chefia |
| Ver como | `ATE.VER_COMO.CONSULTAR` e o campo `ver_como` nas leituras | Mestre, só leitura |
| Rotina | `ATE.ROTINA.ACESSOS`, uma vez por dia | Sistema |

## 5. Ordem dos acontecimentos

Movimentar e concluir podem ter o mesmo horário. A ordem é a de `aud_eventos.seq`, gravada na movimentação (`evento_seq`) e já presente nos eventos do pedido. Os relatórios por setor e por pessoa devem usar `ate_vw_conclusoes`, que aplica essa ordem.

## 6. Reações

| Quando | O que acontece |
|---|---|
| Entra pedido, processo de diploma ou identificação pendente | A linha de entrada, com o destino configurado naquele instante |
| A chefia, ou a equipe de uma fila aberta, decide um pedido sem responsável | Fica com quem decidiu. Anotar não muda |
| O serviço muda de setor | Os abertos vão junto. Ficam com quem está, se a pessoa também atende lá; senão, sem responsável |
| Afastamento registrado com a fila junto | Os abertos vão para quem cobre, na mesma gravação |
| Alguém perde vínculo, permissão ou conta | Deixa de alcançar na hora. A rotina do dia registra a volta a "Sem responsável" |
| Dois cadastros são unidos | Pedidos e consultas passam ao que fica, com registro |
| O pedido muda de mãos | O aviso à equipe que ainda não saiu é cancelado na mesma gravação |

Nenhuma delas muda situação, prazo, data ou versão do pedido.
