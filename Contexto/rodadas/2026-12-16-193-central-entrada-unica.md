# Rodada 193 — Central como entrada única e cards clicáveis (16/12/2026)

Último item da etapa 1 da revisão de UX. Atende a duas decisões do responsável:

- **15/12/2026, 23h54:** o Painel dos Servidores sai, e o endereço antigo leva à Central. No topo fica a linha de pendentes por serviço, e o pedido abre na própria Central. O portal nunca abre abas sozinho.
- **16/12/2026, 15h55**, ao aprovar os prints de Intercambistas, BUSP e Colação: "eu gosto de cards clicáveis", e "mesmo colocando cards clicáveis, precisa da caixa de seleção".

## O que muda

- **Painel dos Servidores:**
  - com o acesso confirmado, `#/servidor/painel-servidores` leva à Central, ou ao único subsistema da conta, como já acontecia;
  - antes da confirmação, continua sendo a porta de entrada (login);
  - "Voltar ao início" leva à Central.
- **Central:**
  - "Pedidos pendentes" vem primeiro, com a linha de pendentes por serviço, que também filtra a fila;
  - a fila é de cards clicáveis inteiros (serviço, nome, nº USP, detalhe e quando chegou);
  - "Para fazer" (as demais tarefas) fica embaixo.
  - A página caiu de 4.466 para 3.053 px a 1440 px, com 23 pedidos fictícios.
- **Pedido aberto na Central:**
  - O clique monta o gerenciador do serviço (TT, Habilitação, Exclusão, Parcial ou 2ª via do BUSP) num espaço da Central em que só a janela do pedido aparece. O código, as operações e as permissões são os do gerenciador.
  - Ao fechar, a fila é atualizada e o foco volta ao card.
  - Se a janela não abrir em 15 s, a Central avisa e oferece o link do gerenciador.
  - Pedido com **identificação a conferir** continua abrindo no gerenciador, porque a conferência fica no fim da página dele.
  - Clicar com o botão do meio, ou com Ctrl, segue o link do gerenciador; isso é escolha de quem usa.
- **Colação e diplomas:** a lista vira cards clicáveis, com a caixa de seleção para o lote ao lado de cada card, fora da área clicável.

## Código

- `src/ui/central-notificacoes.js`: linha de pendentes, cards e aviso.
- `src/modules/central-notificacoes.js`: espaço embutido, observador da janela e espera de 15 s.
- `src/main.js`:
  - `abrirNaCentral` (TT, HAB, EXC, TRP, BUSP);
  - redirecionamento do Painel em `onAcesso` e em `paintPage`.
- `src/pages/render.js`: "Voltar ao início".
- `src/modules/catalog.js`: subtítulo da Central.
- `src/ui/diplomas.js`: cards da Colação.
- `src/design/compacto.css`: `[data-central-host]` no padrão compacto, regra que mostra só a janela no espaço embutido, e cards da Colação e da Central.

## Testes atualizados

- `tests/frontend/central-notificacoes.test.mjs`: teste novo da Central (linha, cards, sem `target=_blank`, aviso).
- `laboratorio/pessoas-reais/central.browser.test.mjs`:
  - título "Pedidos pendentes";
  - nomes em `.ger-cartao-nome`;
  - `painel-servidores` passa a ser rota permitida, porque mostra a Central.
- `laboratorio/pessoas-reais/browser.test.mjs` e `tests/pessoas/browser.test.mjs`: o Painel redireciona. O resumo "Pendentes" virou a contagem da Central, e "Concluídos" vai direto ao gerenciador.
- `tests/colacao/browser.test.mjs`: o card se chama "Abrir ficha de <nome>".

## Verificação

- `npm test` 240/240.
- Testes de navegador:
  - `central.browser` 1/1, `pessoas-reais/browser` 1/1, `pessoas/browser` 1/1 e `colacao/browser` 2/2;
  - `trt/browser` 1/1 duas vezes isolado. Na etapa completa ele falhou uma vez por navegação durante `evaluate`, a intermitência já conhecida no contêiner.
- P4 da Central e de `painel-servidores` 28/28, e jornadas P4 13/13.
- No script de prints: Painel → Central, 22 pedidos abríveis e 1 com identificação a conferir. O pedido abriu na Central e fechou pelo ×, devolvendo o foco ao card, e também pelo Esc.

Prints em `/mnt/project-files/ux-revisao/central/` e `/mnt/project-files/ux-revisao/depois-colacao/5-lista-cards-1440.png`.

## Faixa à esquerda dos cards

A pedido do responsável (16/12, 16h24), todos os cards dos gerenciadores, da Colação e da Central têm a faixa de 4 px na cor de destaque à esquerda, como a fila antiga da Central. É só a borda esquerda de `.ger-cartao` em `src/design/compacto.css`, que também vale para o card estático.

Sem migration. Adaptador Apps Script sem mudança.
