# Rodada 218 — Cérebro gira nos dois eixos, GRADIP Bridge 0.5.2 (23/12/2026)

O responsável avisou que o arraste horizontal estava invertido e pediu também o giro para cima e para baixo.

## O que mudou

- `extensao/bridge/cerebro.js`: a parte da frente do cérebro acompanha o ponteiro, para os lados e na vertical. A vertical para em cerca de 50°, antes de aparecer o vão entre os hemisférios. Ao soltar, o cérebro volta devagar à posição normal, como antes.
- No celular, o dedo que começa na vertical continua rolando a página; o que começa de lado gira o cérebro, e daí em diante nos dois eixos.
- Não muda: em computador sem placa de vídeo, a aquarela grande segue parada (rodada 215) e não gira.

## Verificação

`tests/extensao/cerebro-giro.test.mjs` confere os quatro sentidos, o limite e a retomada do arraste. Conferido em imagem nos dois temas, com mouse. **Não testado:** celular de verdade.

## Publicação

Portal (`publicar.ps1`) e pacote novo da extensão. Sem migration e sem mudança no adaptador.
