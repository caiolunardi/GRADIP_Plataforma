# Rodada 160 — B5: Trancamento parcial no portal

**Executor:** Claude. **Pedido:** seguir para o formulário e o gerenciador do trancamento parcial; o responsável carrega as disciplinas e publica tudo em casa. **Decisão do responsável (01/12/2026):** a equipe decide **por disciplina, como na Exclusão**.

## O que mudou

1. **Migration 0057 (`docs/banco/ddl/proposta/21_trp.sql`).** Tipo TRP (PENDENTE e CONCLUIDO), `trp_pedidos` (créditos-aula matriculados de 1 a 99, se ficará com menos de 12, se concluirá o curso, declaração, origem e ensaio) e `trp_itens` (até 6 disciplinas em ordem de preferência, código e nome no envio, decisão PENDENTE/TRANCADA/INDEFERIDA com data, responsável e motivo). Justificativa opcional, até 4.000 caracteres, em `sol_textos_restritos`. Serviço TRP sazonal, **fechado** até a equipe programar a janela. Nove operações e permissões, como na Exclusão. Só acrescenta; `-AtualizarPortais` a aplica.
2. **Regras.** TRP-R06 deixa de ser lacuna (decisão por disciplina); novas TRP-R08 (reabrir para corrigir engano; o formulário diz que o trancamento é irreversível) e TRP-R09 (aviso separado com o resultado de cada disciplina).
3. **Formulário do aluno** (`#/aluno/trancamento-parcial`). Textos do formulário anterior (Apps Script 1.1), com as datas e a hora de fim da janela de Formulários e períodos: orientações, declaração "Ciente", identificação do cadastro, situação da matrícula (créditos, a pergunta dos 12 créditos-aula com as resoluções CoG, conclusão do curso), disciplinas por código em ordem de preferência (nome pelo catálogo, código antigo aceito, nome digitado fora do catálogo) e justificativa. Outro pedido no prazo continua permitido (TRP-R03); disciplina já pendente só gera um aviso.
4. **Gerenciador** (Gestão e atendimento → Trancamento parcial). Fila PENDENTE/CONCLUÍDO, ficha com créditos, respostas, justificativa restrita e cada disciplina na ordem de preferência: "Registrar trancamento", ou motivo + "Indeferir esta disciplina" (confirmação), "Reabrir para corrigir". Notas, aviso por e-mail com o resultado de cada disciplina, relatórios.
5. **Aluno e notificações.** Meus pedidos mostra cada disciplina (Trancada / Não trancada (indeferida), com o motivo); centrais de notificação contam o TRP. Recibo por e-mail no envio (fora do ensaio), como nos demais.
6. **Base real.** Ensaio do mestre até `TRP_LIBERADO=1` no Worker.
7. **Exclusão (correção).** O recibo da tela volta a citar o e-mail de recibo do envio: o PR #62 tinha tirado a menção por engano (o envio manda o recibo "Pedido recebido" fora do ensaio).
8. **Núcleo.** `sol.mjs` ganhou `eventoInterno` e `mudancaCondicional` na rodada 159; o TRP usa os mesmos.

## Testes locais

Frontend 160/160 (novo `trancamento-parcial.test.mjs`), banco 263/263 (novo `p4_trp.test.mjs`), laboratório 51/51; `migracoes.mjs conferir` 132/132 e `ddl.mjs conferir` sem pendências.

## Falta

- Revisão e merge do PR (responsável).
- No PC de casa: `-AtualizarPortais` (aplica 0056 e 0057), `-Disciplinas <planilha.xlsx> -Plano` e a carga, e a publicação única.
- Programar a janela do Trancamento parcial em Formulários e períodos e, na virada de março de 2027, `TRP_LIBERADO=1`.
- Histórico da planilha TRANCAMENTO_PARCIAL_MATRICULA: importador com plano, em rodada própria.
