# Gerenciador de Trancamento Total — fila e histórico

Incremento da rodada 148, de 29/11/2026. Preparado para uma publicação junto com login/e-mail alternativo, seções do aluno, conferência de Pessoas e acompanhamento da rodada 147. A publicação e a conferência do responsável continuam pendentes. O banco já contém Pessoas reais; TRT permanece ensaio exclusivo da identidade mestre original, sem e-mail ou ato acadêmico.

## Uso

Em **Atendimento e solicitações → Gerenc. Trancamento**, a equipe autorizada encontra:

- Busca enquanto digita, após 300 ms sem nova entrada: nome, número USP ou referência. Enter e **Atualizar fila** também consultam.
- Situação **Pendentes** ou **Concluídos**, combinada com a busca e o período.
- **Recebido de / até** opcionais. As duas datas incluem o dia completo no horário de Brasília. Uma data isolada delimita somente aquele lado do período.
- Lista de 50 pedidos por página, ordenada por recebimento e identificador. Total e páginas usam os mesmos filtros no D1, inclusive para registros fora da página visível.
- Detalhe com identificação, contato, justificativa restrita e histórico do recebimento/conclusões/reaberturas, com data e responsável.

A lista permanece na tela ao abrir um pedido. **Voltar à fila** fecha o detalhe, conserva busca, datas, situação e página e devolve o foco ao pedido quando ele ainda está visível. Concluir/reabrir atualiza a fila e relê o detalhe/histórico. Se a última página fica vazia, a consulta volta à última página válida. A conclusão registra o atendimento; não efetiva trancamento no Júpiter.

Apenas a situação é conservada na URL, pelo contrato da rodada 147. Busca, datas e página ficam na memória desta tela e são descartadas ao sair da rota, recarregar ou encerrar a sessão. Nome, número USP e referência digitados não são acrescentados à URL ou ao armazenamento do navegador. Respostas antigas não substituem buscas mais recentes nem reaparecem depois da saída da conta.

## API e autorização

| Operação existente | Extensão |
| --- | --- |
| `TRT.PEDIDOS.LISTAR` | `termo` opcional até 100 caracteres; `recebido_de` / `recebido_ate` opcionais no calendário `AAAA-MM-DD`; `estado` e `pagina` preservados. |
| `TRT.PEDIDOS.LISTAR` com `resumo:true` | Conserva as contagens globais do serviço para a página inicial, sem aplicar filtros da fila e sem retornar fichas. |
| `TRT.PEDIDO.ABRIR` | Acrescenta protocolo persistido, `eventos_total` e até 100 eventos recentes de recebimento/situação, em ordem da trilha. |
| `TRT.PEDIDO.CONCLUIR` / `REABRIR` | Mantêm controle de versão, identificação confirmada e escrita/evento/auditoria no mesmo batch. |

Datas impossíveis, tipos incorretos, período invertido e campos não previstos na listagem são recusados pelo servidor. A tela também valida o período antes de consultar. `%`, `_` e barra invertida digitados são caracteres literais. Os valores de pesquisa são parâmetros SQL. Nomes do cadastro usam a normalização existente; nomes informados de identificação pendente têm busca sem os acentos do português e sem distinção de maiúsculas. Número USP e referência aceitam trecho; protocolo só é exibido quando existe no banco.

Os limites de data são convertidos para UTC: início inclusivo às 03:00Z e fim exclusivo às 03:00Z do dia seguinte à data final. O filtro não considera a data de conclusão. A consulta usa o índice de fila existente; não há migration nem coluna nova.

Consulta e detalhe exigem sessão EQUIPE, vínculo confirmado, operação no perfil e, na instância real, nível de leitura do menu. Alteração exige nível de edição. O núcleo reconfere as condições no instante do batch; uma lista ou detalhe preparado antes da revogação não retorna dados. Estar cadastrado em Pessoas ou ter seu link não concede acesso. O alcance continua sendo a fila global de TRT autorizada, sem criar um recorte departamental novo.

As consultas continuam auditadas. O detalhe da consulta registra página, existência de busca e limites do período, sem nome/número/ref digitados. A impressão HMAC do conteúdo continua distinguindo execuções com filtros diferentes. Não se copia conteúdo pesquisado para a trilha em texto aberto.

## Histórico e limites

O histórico da equipe usa somente `RECEBIDA` e `ESTADO_ALTERADO` para PENDENTE/CONCLUIDO em `sol_eventos` do pedido aberto. Retorna rótulo conhecido, horário persistido e nome atual da pessoa indicada por `ator_pessoa_id`. Sem ator registrado, a tela diz **Não registrado na trilha**; não inventa autoria. Mudança posterior no nome do cadastro reflete-se na apresentação; não é uma fotografia do nome à época do evento.

Se houver mais de 100 eventos pertinentes, a tela informa o total e que exibe os últimos 100. Notas livres, texto de auditoria, identificadores de sessão/execução e outros pedidos ficam fora deste histórico. A justificativa continua no campo restrito já existente, fora da lista. O acompanhamento do aluno permanece com seu histórico público próprio, sem responsável nem justificativa.

Não há nova operação, perfil, concessão, rotina, notificação, importação ou migration. A base real, permissões posteriores à importação e identidade mestre são preservadas. P3/B5 não é alvo deste incremento.

## Verificação e publicação

Interface N2-C2; autorização e dados restritos N3-C2. Ver [resumo e logs locais](../portal/validacao-fila-trancamento/RESUMO.json). Os ensaios usam D1/workerd e Chromium locais, com dados fictícios e Google simulado. Não substituem login Google real ou auditoria independente.

No PC autenticado, executar a revisão fixada do pacote acumulado com `ImportarPessoas.ps1 -AtualizarPortais`, uma única vez para os dois portais. Não repetir a carga de Pessoas nem usar o demonstrador antigo. Conferir busca/período, abertura/volta, conclusão/reabertura do ensaio e histórico nos portais publicados, junto com o login e os incrementos anteriores. Depois da conferência funcional, encaminhar o pacote ao Claude conforme pedido do responsável.
