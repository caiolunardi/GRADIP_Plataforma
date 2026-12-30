# Meus pedidos e resumo de atendimento

Incremento autorizado em 29/11/2026, sobre o pacote de Pessoas, login e seções do aluno. Código preparado para publicação conjunta no PC autenticado; nenhuma operação remota nesta rodada.

## Portal do aluno

> Desde 24/12/2026 (rodada 226), Meus pedidos fica dentro da página Pedidos, em duas listas, e reúne todos os formulários. Ver [ALUNO_PEDIDOS.md](ALUNO_PEDIDOS.md). O texto abaixo é o da rodada 147.

O item **Meus pedidos**, na sidebar, abre `#/aluno/meus-pedidos`. A página exige sessão e reúne as solicitações enviadas por aquela conta Google, com situação pública, data, referência e detalhes. A lista possui filtro de situação e páginas de 20 registros; não fica limitada aos 20 pedidos recentes mostrados no formulário.

O escopo inicial é trancamento total. Os demais formulários não recebem pedidos ou contagens fictícios. A referência e o horário vêm do banco. Se não existe protocolo, a tela informa identificador/referência do pedido, sem inventar numeração. O comprovante de recebimento pode ser impresso a partir dos detalhes; não atesta deferimento ou efetivação no Júpiter.

O andamento mostra até 50 últimas movimentações públicas conhecidas: recebimento, mudança de situação, identificação atualizada e confirmação de envio de recibo/aviso, quando registrada. Somente eventos com `visivel_titular=1` são considerados. Justificativa, notas livres, detalhes internos, autores, identificadores de execução e motivos internos de identificação não integram essa consulta ou impressão.

**A titularidade continua pela identidade Google que enviou o pedido.** Entrar com outro e-mail/identidade, mesmo pertencendo à mesma pessoa cadastrada, não une históricos nesta etapa. O navegador não indica quem é o titular: a sessão resolve a conta, e o servidor verifica novamente a propriedade do pedido solicitado.

A conta do aluno cadastrado com vínculo ativo pode consultar sua lista vazia na instância real. Isso não abre o formulário ou o envio do ensaio para ela. A criação de pedidos continua exclusiva da identidade mestre original. O botão para novo pedido respeita essa disponibilidade; a API mantém as guardas de envio independentemente da interface.

O comprovante após enviar passa a abrir a página central pelo botão **Ver meus pedidos**. O histórico recente dentro do formulário continua disponível e recebe um atalho para o acompanhamento completo.

## Portal dos servidores

Na página inicial, **Atendimento** mostra contagens de trancamentos pendentes e concluídos, com o instante da consulta. Cada cartão abre o gerenciador no filtro correspondente. O filtro também é preservado ao recarregar a página, com `?estado=PENDENTE` ou `?estado=CONCLUIDO`; outros parâmetros não são usados como seletores de dados.

O resumo só aparece e só é consultado quando a própria conta tem acesso confirmado ao gerenciador de trancamento. A consulta da API exige o perfil e o nível de leitura do menu, reconferidos no batch. O alcance é o da fila existente de TRT, serviço de atendimento global autorizado; este incremento não cria um recorte departamental novo. Ter acesso a Pessoas não concede acesso às contagens de pedidos.

A leitura do resumo devolve apenas contagens, instante e indicação de ensaio, sem fichas ou justificativas. Falha ou recusa mostra um aviso e opção de atualizar; não apresenta zeros inventados. **Atualizar atendimento** reconfere os acessos e consulta o banco novamente. Concluir/reabrir continua no gerenciador existente, com versão e permissão de edição.

Na rodada 148, o [gerenciador](../formularios/GERENCIADOR_TRANCAMENTO.md) recebe busca automática e período de recebimento, além do histórico com responsáveis para a equipe. Esses filtros não alteram os totais globais do resumo inicial. O histórico público do aluno conserva os limites de privacidade da rodada 147.

## Contratos reutilizados

| Operação | Uso deste incremento |
| --- | --- |
| `TRT.FORMULARIO.CONSULTAR` | `acompanhamento:true`, `pagina`, `estado` e `pedido_id` opcionais retornam lista/detalhes próprios. Sem esse modo, conserva o formulário e sua guarda de ensaio mestre. |
| `TRT.PEDIDOS.LISTAR` | `resumo:true` retorna as contagens da fila, sob as mesmas permissões da consulta do gerenciador. Sem essa opção, conserva a lista de 50 por página. |
| `TRT.PEDIDO.CONCLUIR` / `REABRIR` | Operações existentes; não foram substituídas por ações do painel inicial. |

O modo de acompanhamento aceita somente os campos previstos, estado conhecido, página inteira dentro do limite e UUID válido quando há pedido. Outro titular e pedido inexistente recebem a mesma recusa de escopo, sem detalhe do registro. Lista, totais e detalhes continuam presos à marca autorizada. A consulta de resumo usa agregação interna ao SELECT externo protegido, inclusive quando a fila está vazia.

Não há novas operações no catálogo, tabelas, migrations, perfis ou concessões. Consultar não envia e-mail ou gera tarefa. Os eventos de leitura e o uso de sessão continuam sendo os do núcleo. Não há atualização automática por relógio: os dados são relidos ao abrir, filtrar ou clicar em atualizar.

Dados ficam na memória da página. Saída/troca de conta e desmontagem invalidam consultas antigas e descartam os dados; uma resposta atrasada não reconstitui a lista depois da saída. Nenhum identificador de pedido, cookie ou credencial é colocado em storage ou na URL para abrir o detalhe.

## Publicação e revisão

Interface N2-C2; titularidade, escopo e sessão N3-C2. Autochecagens em D1/workerd e Chromium locais, com identidades fictícias e sem Google real. Ver [resumo e logs](validacao-acompanhamento/RESUMO.json). A conferência funcional da publicação e a auditoria posterior do Claude permanecem etapas distintas, conforme pedido do responsável.

Usar a nova revisão fixada com `ImportarPessoas.ps1 -AtualizarPortais`. O pacote inclui o login/e-mail alternativo, as seções do aluno e a conferência de Pessoas. Não repetir a importação real ou aplicar migrations. A base de 624 pessoas e a administração mestre permanecem preservadas; não usar a antiga semente fictícia. P3/B5 não é alvo desta atualização.
