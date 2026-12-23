# Rodada 214 — Cérebro na contagem de créditos do aluno (23/12/2026)

O responsável pediu o cérebro da GRADIP Bridge na calculadora de créditos do aluno, no portal, pensando no celular: quem usa celular é o aluno. Roda na página, sem extensão.

## O que mudou

- `src/modules/contagem-creditos.js`: painel "Seu progresso", que se pinta enquanto o aluno preenche. `progressoDaContagem` usa a mesma medida da Bridge: créditos exigidos, tipo por tipo; só chega a 100% com tudo cumprido. A conta (`shared/regras-curriculares.mjs`) não mudou.
- No celular, o desenho ocupa a largura toda; fora da tela, uma faixa no topo mostra a porcentagem e leva de volta. No computador, fica fixo ao lado do formulário.
- Com duas habilitações, há um botão para cada uma, e o desenho acompanha a que está sendo preenchida.
- `extensao/bridge/cerebro.js`: aceita números novos sem recomeçar (`atualizar`) e, no toque, mantém a região em destaque até tocar em outro lugar.

O que o aluno digita continua só na página (RC-R07).

## Verificação

`tests/extensao/contagem-browser.test.mjs` (Chromium com celular emulado), `tests/extensao/` e `tests/frontend/`, com dados fictícios. **Não testado:** celular de verdade.

## Publicação

Só o portal. Sem migration e sem mudança no adaptador. A extensão 0.5.0 instalada continua valendo: a mudança em `cerebro.js` entra no próximo pacote.
