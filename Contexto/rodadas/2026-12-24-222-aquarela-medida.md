# Rodada 222 — Aquarela parava em computador bom, GRADIP Bridge 0.5.4 (24/12/2026)

O responsável viu a aquarela parada na extensão, no tema claro, em computador com placa de vídeo dedicada.

## Causa provável

`cerebro.js` media o tempo de cada pintura e descartava só a primeira. Bastavam um ou dois engasgos nos quadros seguintes, comuns enquanto a placa prepara o desenho, para a média passar de 40 ms. Aí ele trocava para a resolução menor, preparava tudo de novo, engasgava outra vez e parava até a conferência ser reaberta. Reproduzido em teste; **não confirmado na máquina do responsável**, que também pode estar com a aceleração do navegador desligada.

## O que mudou

- Os três primeiros quadros de cada resolução não contam, e a decisão usa a mediana dos nove últimos.
- Quando para, o desenho informa o motivo em `data-parado`: `sem placa de vídeo`, `pintura lenta` ou `movimento reduzido`.
- Computador lento de verdade continua com o desenho parado (EXT-30).

A rodada 221 está no ramo da colação, à espera da aprovação dos prints.

## Verificação

`tests/extensao/aquarela-parada-browser.test.mjs`: o caso novo falha com o código anterior e passa com o atual.

## Publicação

Portal (`publicar.ps1`), porque a contagem do aluno usa o mesmo desenho, e pacote novo da extensão. Sem migration e sem mudança no adaptador.
