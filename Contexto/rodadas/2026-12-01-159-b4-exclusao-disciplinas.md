# Rodada 159 — B4: Exclusão de disciplinas no portal

**Executor:** Claude. **Pedido:** seguir o cronograma com mais implementações; o responsável publica tudo de uma vez no PC de casa depois dos merges. **Decisão do responsável (01/12/2026):** a equipe decide **por disciplina**.

## O que mudou

1. **Migration 0056 (`docs/banco/ddl/proposta/20_exc.sql`).** Tipo de solicitação EXC (estados PENDENTE e CONCLUIDO), `exc_pedidos` (ano de ingresso informado, se concluirá o curso no semestre, declaração, origem e ensaio), `exc_pedido_habilitacoes` e `exc_itens` (até 6 disciplinas por pedido, código e nome no envio, turma, decisão PENDENTE/EXCLUIDA/INDEFERIDA com data, responsável e motivo). Serviço EXC sazonal, **fechado** até a equipe programar a janela em Formulários e períodos. Nove operações e permissões (ADMINISTRADOR, LEITOR só consulta, PORTAL_GERENCIADO). Só acrescenta; `-AtualizarPortais` a aplica.
2. **Regras.** EXC-R05 e R08 revistas; novas EXC-R12 (decisão por disciplina; o pedido conclui quando a última é decidida), EXC-R13 (indeferimento exige motivo, que vai ao aluno) e EXC-R14 (reabrir uma disciplina é exceção para corrigir engano e devolve o pedido a PENDENTE).
3. **Formulário do aluno** (`#/aluno/exclusao-form`). Identificação do cadastro, curso/habilitação, se concluirá o curso no semestre, declaração de ciência, até 6 disciplinas com código e turma; o nome vem do catálogo (B3), aceita código antigo e pede o nome quando a disciplina não está no catálogo. Avisa prazo (fim da janela) e disciplina já pendente (EXC-R06). Textos aprovados pelo responsável em 01/12/2026; o recibo deixou de prometer e-mail de confirmação (só o resultado é enviado).
4. **Gerenciador** (Gestão e atendimento → Exclusão de disciplinas). Fila PENDENTE/CONCLUÍDO com busca, ficha com cada disciplina: "Registrar exclusão", ou motivo + "Indeferir esta disciplina" (confirmação), "Reabrir para corrigir". Notas internas, aviso ao aluno como ação separada (resultado de cada disciplina no e-mail), relatórios por disciplina, ano e mês. Decisões concorrentes no mesmo pedido dão conflito em vez de sobrescrever.
5. **Aluno e notificações.** Meus pedidos mostra cada disciplina com a decisão e o motivo do indeferimento; centrais de notificação da equipe e do aluno contam o serviço EXC.
6. **Base real.** Ensaio do mestre até `EXC_LIBERADO=1` no Worker, como TT e HAB.

## Testes locais

Frontend 154/154, banco 258/258, laboratório 51/51; `migracoes.mjs conferir` 127/127 e `ddl.mjs conferir` sem pendências. Novos: `tests/banco/p4_exc.test.mjs` e `tests/frontend/exclusao-disciplinas.test.mjs`.

## Falta

- Revisão e merge do PR (responsável).
- Aprovar os textos do formulário e do e-mail de resultado.
- No PC de casa: `-AtualizarPortais` (aplica a 0056) e publicação única.
- Programar a janela de Exclusão (retificação de matrícula) em Formulários e períodos e, na virada de março de 2027, `EXC_LIBERADO=1`.
- Histórico da planilha de respostas do formulário antigo: importador com plano (como `-HistoricoHab`), em rodada própria.
