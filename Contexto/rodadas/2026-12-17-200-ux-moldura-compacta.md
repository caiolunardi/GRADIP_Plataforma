# Rodada 200 — Etapa 4 da UX, moldura compacta (17/12/2026)

Pedido do responsável em 17/12/2026, às 00h48: fazer as molduras reaproveitando o que já existe. O celular fica para depois.

## O que mudou

A mudança é só de CSS, no fim de `src/design/compacto.css`. Vale a partir de 791 px, onde há menu lateral.

- **Cabeçalho:** mais baixo (82 → cerca de 58 px), com os logos e os botões menores.
- **Título da página:**
  - o h1 passa de 35 para 24 px;
  - o subtítulo fica em 13 px;
  - as margens ficam menores (bloco de 123 → cerca de 75 px);
  - o conteúdo começa mais perto do topo.
- **Menu lateral:**
  - a marca GRADIP fica mais baixa;
  - as seções passam de 54 para cerca de 40 px de altura;
  - os itens ficam mais baixos, com a mesma largura de texto.
- **Rodapé:** mais baixo.
- **Janela da conta ("Para fazer"):** cartões com menos respiro e texto menor. Os textos e os links são os mesmos.

O resultado é de cerca de 130 px a menos em cada tela no computador, por exemplo em Pessoas (1.502 → 1.371) e em Formulários (1.189 → 1.058).

## Verificação

- `npm test`: 242/242.
- `laboratorio/pessoas-reais/browser.test.mjs`: verde, com rolagem lateral e cores das etiquetas a 320 e 1280 px.
- P4 `@smoke|@fix`: 19/19.

Não há migration, e o adaptador não muda. **Candidata para revisão; nada publicado.**
