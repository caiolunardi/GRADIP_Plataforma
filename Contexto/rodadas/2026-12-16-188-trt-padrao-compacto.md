# Rodada 188 — Gerenciador do Trancamento total no padrão compacto (16/12/2026)

Etapa 1 da revisão de UX. Em 16/12/2026, às 10h53, o responsável testou o Gerenciador de Habilitações publicado (rodadas 186 e 187) e pediu o mesmo modelo em todos os gerenciadores ("podemos aplicar a todos os gerenciadores"). O Trancamento total vem primeiro porque é o mais usado. Exclusão, Trancamento parcial, Intercambistas, Colação, BUSP e a Central como entrada única vêm nas próximas rodadas.

## O que muda na tela

- **A fila vira cartões clicáveis**, como na HAB. O cartão inteiro abre o pedido. Cada cartão mostra nome, nº USP, data do pedido (ou da decisão, em Concluídos e Indeferidos), o e-mail do pedido e a situação. O nº USP para copiar fica dentro da ficha.
- **O pedido abre na janela sobreposta** (`src/ui/ficha-modal.js`). Ela é arrastável e tem "Abrir em janela separada". Os dados aparecem em "rótulo: valor". O "E-mail de contato" só aparece quando é diferente do e-mail do pedido.
- **Saem Referência e o Histórico do atendimento.** A trilha continua gravada em `sol_eventos`, e a busca por referência continua funcionando.
- **O fechamento segue o modelo aprovado na HAB:**
  - **Deferir** ou **Indeferir**, que se excluem. Indeferir abre o motivo, que é obrigatório.
  - **Avisar o aluno por e-mail**, marcado por padrão. Desmarcado, o aluno não recebe e-mail desta decisão.
  - **Salvar.**

  Saem "Registrar conclusão" e o indeferimento com confirmação em dois cliques. Reabrir passa a pedir confirmação, como na HAB.
- **E-mails ficam numa aba:** a lista dos avisos, o aviso de atendimento posterior (só com o pedido concluído) e a mensagem livre.
- **O guia da fila cabe numa linha:** contagem, idade do mais antigo e "Abrir o mais antigo". Os passos ficam em "Como atender".
- **Filtros numa linha**, com a ajuda recolhida.
- **Sai o botão "Abrir o próximo pendente".** Com os cartões, o próximo está visível ao fechar a ficha, como na HAB.

O formulário do aluno usa o mesmo `[data-trt-host]` e ganha o espaçamento compacto, como aconteceu no da HAB na rodada 186. Campos, textos e regras são os mesmos.

## Servidor (sem migration)

- `TRT.PEDIDO.CONCLUIR` aceita `avisar` (booleano, opcional, padrão falso). Com `avisar: true`, fora do ensaio, a mensagem de atendimento (`AVISO_CONCLUSAO`, o mesmo texto aprovado em 30/11) entra no mesmo batch da conclusão. Leva a cópia ao contato informado quando ele é do cadastro da pessoa, igual ao `TRT.ALUNO.AVISAR`.
- `TRT.PEDIDO.INDEFERIR` aceita `avisar` (padrão verdadeiro, como antes). Com `avisar: false`, não há e-mail, mas o motivo continua em Meus pedidos.
- `TRT.PEDIDO.REABRIR` não muda.
- A fila (`TRT.PEDIDOS.LISTAR`) devolve o e-mail do pedido e a data de conclusão. Concluídos e indeferidos passam a vir da decisão mais recente, como na HAB. Pendentes continuam do mais antigo para o mais novo. A ficha (`TRT.PEDIDO.ABRIR`) devolve a data de conclusão.
- O catálogo de operações (`migrations/0047` e `0051`) mantém as descrições. Não foi criada migration só para atualizar o texto, como na rodada 187.

## Código

- `src/ui/gerenciador-compacto.js` (novo) reúne as peças comuns aos gerenciadores: cartões da fila, selo, bloco Atendimento, faixa do próximo passo, rodapé da ficha e guia numa linha. A HAB passou a usar essas peças. As classes `hab-cartao`, `hab-atendimento`, `hab-decisao` e `hab-avisar` viraram `ger-*`, e o HTML da HAB ficou igual.
- `src/ui/trt-gerenciador.js` tem fila, ficha, guia e E-mails no novo padrão. Saíram `renderIndeferirTrt` e `renderProximoPassoTrt`.
- `src/modules/trancamento-total.js` ganhou as ações `salvar`, `aba` e `janela`, e a reabertura com confirmação. A janela separada recebe o pedido escolhido na fila principal (canal `gradip-atendimento`, serviço `TRT`). Saíram a ação `indeferir` e a conclusão por `mudar`.
- `src/ui/notificacoes.js`: `proximoPassoTrt` fala em Deferir, Indeferir e Salvar, e oferece o aviso quando o pedido foi deferido sem e-mail.
- `src/modules/routes.js` mantém `janela=1` também no gerenciador do TT.
- `src/design/compacto.css` aplica os estilos a `[data-hab-host]` e `[data-trt-host]`, e o quadro de identificação compacto também ao TT.
- `worker/banco/trt-aviso.mjs`: `mensagemDoAtendimento` e `validarIndeferimentoComAviso`. `worker/banco/modulos/trt.mjs`: CONCLUIR e INDEFERIR com `avisar`. `worker/banco/trt-gerenciador.mjs`: e-mail e data de conclusão na fila.

## Verificação

- `tests/banco/p4_trt.test.mjs` tem um teste novo do fechamento numa operação. Ele cobre:
  - deferir com aviso, com a cópia ao contato;
  - deferir sem aviso;
  - indeferir sem aviso, com o motivo visível ao aluno;
  - indeferir com o padrão;
  - `avisar` com tipo errado recusado;
  - e-mail e data na fila.
- Testes de tela ajustados ao novo fluxo:
  - `tests/frontend/trancamento-total.test.mjs`, `notificacoes.test.mjs` e `copiar.test.mjs`;
  - `tests/trt/browser.test.mjs`;
  - `laboratorio/trt-demo/teste.mjs` e `gravar.mjs`;
  - `laboratorio/pessoas-reais/browser.test.mjs`, onde a conclusão passa por Deferir e Salvar e a reabertura é confirmada.
- Resultados de `npm run verificar`:
  - dados, frontend 237/237, banco 443/443, serviços 87/87 e laboratório 62/62;
  - P4: 489 de 524 rodados sem falha antes do limite de tempo da sessão; as telas de TT e HAB rodadas à parte, 70/70.
- Navegador: na rodada inteira, 3 testes falharam porque ainda esperavam o fluxo antigo. Depois do ajuste deles, foram rodados à parte estes testes, todos passando (5/5):
  - `laboratorio/pessoas-reais/browser.test.mjs` e `central.browser.test.mjs`;
  - `laboratorio/trt-demo/teste.mjs`;
  - `tests/trt/browser.test.mjs`.

  As outras 16 suítes de navegador já tinham passado na rodada inteira.
- Depois da mudança da ordem de Concluídos, foram rodados de novo:
  - os testes de banco do TT (32/32);
  - `trt-liberacao` (7/7);
  - frontend (237/237);
  - as 5 suítes de navegador acima.
- Prints antes e depois em `ux-revisao/depois-trt/` (pasta do projeto).
