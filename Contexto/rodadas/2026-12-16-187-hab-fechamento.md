# Rodada 187 — fechamento do pedido e fila em cartões no Gerenciador de Habilitações (16/12/2026)

Pedido do responsável em 16/12/2026, às 08h16 (PDF com prints, depois de publicar a rodada 186). Ele aprovou o formulário do aluno com o espaçamento novo e pediu estes ajustes no gerenciador:

1. **Referência e Origem saem da ficha.** Não ajudam no atendimento e ficam para a auditoria, que ainda será feita. A busca por referência continua funcionando.
2. **A aba Histórico sai.** A busca pelo nº USP já mostra os pedidos da pessoa. A trilha de conclusões e reaberturas continua gravada (`sol_eventos`).
3. **O fechamento confundia.** Eram três botões independentes: "Registrar conclusão", que concluía sem e-mail; "Avisar que a habilitação foi aberta", que só mandava o e-mail e só depois de concluir; e "Indeferir pedido", que sempre mandava o e-mail. Ele pediu o modelo do gerenciador do legado: opções e um botão só. Fica assim:
   - **Deferir** ou **Indeferir**, que se excluem. Escolher Indeferir abre a caixa do motivo, que é obrigatória.
   - **Avisar o aluno por e-mail**, marcado por padrão. Às vezes a equipe não quer avisar, porque o aluno já sabe ou está no balcão.
   - **Salvar.**

   No cartão de decisão, ele escolheu o rótulo "Indeferir" em vez de "Negar", porque o aluno vê "Indeferido".
4. **A fila passa a usar cartões clicáveis**, como no legado. O cartão inteiro abre o pedido e acende ao passar o mouse. Cada cartão mostra nome, nº USP, programa, data e e-mail. O nº USP para copiar fica dentro da ficha, onde ele o usa para ir ao Júpiter.

## Servidor (sem migration)

- `HAB.PEDIDO.CONCLUIR` aceita `avisar` (booleano, opcional, padrão falso). Com `avisar: true`, fora do ensaio, a mensagem de atendimento (`AVISO_CONCLUSAO`, o mesmo texto do `HAB.ALUNO.AVISAR`) entra no mesmo batch da conclusão. Ou grava tudo, ou não grava nada. O aviso não muda a data de conclusão (HAB-R05), que continua sendo o instante da mudança de estado.
- `HAB.PEDIDO.INDEFERIR` aceita `avisar` (padrão verdadeiro, como antes). Com `avisar: false`, não há e-mail, mas o motivo continua em Meus pedidos.
- A fila (`HAB.PEDIDOS.LISTAR`) passa a devolver o e-mail do pedido para o cartão.
- `HAB.ALUNO.AVISAR` continua igual, na aba E-mails: aviso posterior e mensagem livre.
- O catálogo de operações (`migrations/0052`) mantém as descrições antigas. A do INDEFERIR ("vai ao aluno por e-mail") passa a valer só para o padrão. Não foi criada migration só para atualizar o texto.

## Tela

- `src/ui/hab-gerenciador.js`:
  - `renderAtendimentoHab` (novo).
  - `renderFichaHab`: sem Referência e Origem; abas Notas e E-mails; rodapé com Fechar, e Salvar ou Reabrir.
  - `renderFilaHab`: cartões.
  - O próximo passo passa a falar em Deferir, Indeferir e Salvar.
- `src/modules/abertura-habilitacoes.js`:
  - Nova ação `salvar`.
  - Saem a ação `indeferir` e sua confirmação em dois cliques.
  - Os estados `decisao` e `avisarAluno` são zerados ao abrir outro pedido.
- `src/design/compacto.css`: cartões e bloco Atendimento.

## Verificação

- `tests/banco/p4_hab.test.mjs`: novo teste do fechamento numa operação, que cobre:
  - deferir com e sem aviso;
  - indeferir com e sem aviso, com o motivo visível ao aluno;
  - `avisar` com tipo errado recusado.
- `tests/frontend/abertura-habilitacoes.test.mjs`:
  - novo teste do bloco Atendimento e dos cartões;
  - o teste da ficha foi ajustado (sem Histórico, Referência e Origem).
- `laboratorio/pessoas-reais/central.browser.test.mjs`: o cartão abre o pedido, e o nº USP é copiado dentro da ficha.
- Conferência no Chromium com dados fictícios:
  - deferir com e-mail deixa o pedido "Concluído" e mostra "O e-mail ao aluno está na fila de envio";
  - indeferir sem motivo é recusado;
  - indeferir com motivo e sem e-mail deixa o pedido "Indeferido" e mostra "O aluno não foi avisado por e-mail".
- Prints em `ux-revisao/depois-hab-v2/` (pasta do projeto).
