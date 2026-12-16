# Rodada 194 — Janela separada como ícone, em todos os gerenciadores (16/12/2026)

Pedido do responsável (16/12/2026, 17h39): "pode implementar 'Abrir em nova janela', mas essa opção tem que ser discreta, não quero que ela roube a cena, pode ser um ícone".

## O que muda

- **Ícone discreto.** O botão de texto "Abrir em janela separada" do cabeçalho da ficha virou um ícone (seta saindo de uma caixa), ao lado do ×. Ele não tem borda nem fundo e fica esmaecido até o mouse ou o foco chegar. O nome acessível e a dica continuam sendo "Abrir em janela separada". O ícone aparece em `src/ui/ficha-modal.js`, com o estilo `.ficha-modal-destacar` em `compacto.css`. No celular ele continua escondido.
- **Intercambistas e BUSP.** Os dois agora também têm a janela separada; antes só TT, HAB, EXC e TRP tinham. No BUSP, ela vale só para o gerenciador da Graduação.
  - Nova função `urlJanelaPorId`, que monta `#/servidor/<gerenciador>?pedido=<id>&janela=1`. Esses gerenciadores não têm filtro de estado na rota.
  - `routes.js` mantém `pedido` e `janela` nas rotas `gerenciador-intercambio` e `gerenciador-busp`.
  - O comportamento é o mesmo dos outros gerenciadores:
    - a principal atualiza a fila quando a separada salva;
    - com a separada aberta, o card escolhido na fila abre lá;
    - Fechar, na separada, fecha a janela.
  - Intercambistas: o pedido no endereço abre a ficha depois da fila.
- **Correção no BUSP.** O pedido vindo do endereço nunca abria, porque `carregar()` avança a geração antes da conferência. Agora a conferência é feita pelo próprio espaço montado.

## Verificação

- `npm test` 241/241, com um teste novo: a rota por id, a rota canônica e o ícone sem texto visível.
- Testes de navegador `intercambio`, `central` e `trt`: 3/3.
- `p4_busp` + `p4_mix`: 15/15.
- P4 de BUSP, Intercambistas e Habilitações: 70/70.
- Roteiro de navegador com Intercambistas e com BUSP:
  - o ícone abre a janela separada com o pedido e a principal fecha a ficha;
  - o segundo card clicado na principal abre na separada;
  - o Salvar na separada atualiza a fila da principal (conferido nos Intercambistas);
  - Fechar fecha a separada.

Sem migration. Adaptador Apps Script sem mudança.
