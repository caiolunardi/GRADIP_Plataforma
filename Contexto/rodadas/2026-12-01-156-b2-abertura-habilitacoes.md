# Rodada 156 — B2: Abertura de Habilitações no portal (formulário e gerenciador)

**Executor:** Claude. **Pedido:** B2 do [cronograma](../../docs/portal/CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md), reaproveitando o B1. Decisões do responsável em 01/12/2026: (1) o histórico entra por planilha, como no TT; (2) a data de conclusão é a do clique em "Registrar conclusão", reabrir só para corrigir engano e a nova conclusão passa a valer, o histórico guarda todas e o aviso não muda a data; (3) critério único de pendente: o estado PENDENTE.

## O que mudou

1. **Migration 0052 (`docs/banco/ddl/proposta/23_hab.sql`).** Tipo `HAB` com PENDENTE, CONCLUIDO e INDEFERIDO; `hab_programas` (Bacharelado e Licenciatura em Psicologia), `hab_pedidos`, `hab_pedido_programas`; serviço `HAB` em `ins_servicos`; operações `HAB.*`, perfis LEITOR/ADMINISTRADOR e o perfil do portal gerenciado (menu `gerenciador-habilitacoes`). Só acrescenta; entra pelo `-AtualizarPortais` como migration aditiva.
2. **Operações (`worker/banco/modulos/hab.mjs`, `hab-gerenciador.mjs`, `hab-aviso.mjs`, `hab-modo.mjs`).** Formulário e envio (pendência por programa na guarda, HAB-R03), fila com filtro por programa, ficha, notas internas, concluir/reabrir/indeferir, aviso ao aluno e relatórios por programa, origem, ingresso, ano e mês. Pedido da aba 2021–2022 é só leitura (HAB-R08). Modo próprio: `HAB_LIBERADO=1` libera; sem a chave, ensaio do mestre na base real.
3. **Meus pedidos.** A mesma leitura do TT passou a reunir os pedidos de habilitação (com os programas); o pedido importado vale pela pessoa.
4. **Telas.** Formulário do aluno (textos do formulário anterior, aviso de pendente por programa, comprovante) e gerenciador da equipe (fila, ficha, notas, aviso, indeferimento, reabertura com segundo clique, relatórios). A habilitação aparece em Formulários e períodos e no catálogo do aluno.
5. **Centrais de notificação e Painel.** Tarefas da habilitação na central da equipe (com selo no menu) e no resumo do Painel; novidades do aluno com o título do serviço.
6. **Histórico por planilha.** `historico-hab.mjs` e o modo `-HistoricoHab [-AbaHistorica] [-SemSituacao Pendente|Concluido]` do operador, com plano e divergências antes de gravar.
7. **Documentação.** Regras HAB-R01–R11, DP-14 e DP-15 decididas, domínio de habilitações reescrito, dicionário e diagramas regenerados.

## Textos que dependem de aprovação

- Aviso de atendimento: "Seu pedido de abertura de habilitação, enviado em dd/mm/aaaa, foi atendido pelo Serviço de Graduação: a habilitação de Licenciatura em Psicologia foi aberta conforme solicitado." e a linha do Jupiterweb, com a saudação e a assinatura do TT.
- Indeferimento: "Seu pedido de abertura de habilitação (Licenciatura em Psicologia), enviado em ..., foi indeferido pelo Serviço de Graduação. Motivo: ...".

## Falta

- Revisão e merge do PR (responsável).
- Publicar com `-AtualizarPortais` (aplica a 0052 com backup) e conferir o formulário no ensaio do mestre.
- Rodar `-HistoricoHab ... -Plano` nas duas abas e decidir as linhas sem situação, que ficam de fora do plano até a decisão (regra 3 de 01/12/2026).
- Na virada de março de 2027: `HAB_LIBERADO=1` (a chave ainda não entra pelo operador, como a do TT).
