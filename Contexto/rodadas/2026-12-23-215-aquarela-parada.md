# Rodada 215 — Aquarela parada sem placa de vídeo, GRADIP Bridge 0.5.1 (23/12/2026)

Sem aceleração gráfica, a aquarela grande andava a 5–7 quadros por segundo e ocupava a página metade do tempo, o que atrasa a digitação na contagem de créditos do aluno. O responsável viu a prévia, aceitou a versão parada e pediu que o sistema detecte o recurso da máquina sozinho (EXT-30).

## O que mudou

- `extensao/bridge/aquarela.js`: informa quando quem desenha é o processador (`semPlaca`), pelo nome do desenhista no WebGL2.
- `extensao/bridge/cerebro.js`: nesse caso, ou quando a pintura continua acima de 40 ms já na resolução menor, a aquarela **grande** fica parada, com o respingo já assentado. Repinta só quando muda um número, a região apontada ou o tema. Enquanto a pessoa digita, espera 250 ms.
- Não mudam: tema escuro, aquarela pequena da ficha, computador com placa de vídeo e navegador sem WebGL2 (pontinhos).
- "Reduzir movimento" usa o mesmo caminho e deixa de repintar a cada movimento do mouse.

## Medido no contêiner, dois núcleos, sem placa de vídeo

| Aquarela grande | Antes | Depois |
|---|---|---|
| Quadros por segundo, sem mexer | 5 a 7 | 0 |
| Página ocupada, sem mexer | 46% a 63% | 1% |
| Página ocupada, mouse trocando de região | 55% a 63% | 20% |

Cada repintura prende a página por cerca de 0,1 s.

## Verificação

`tests/extensao/aquarela-parada-browser.test.mjs`: nome da placa imitado, para não depender da máquina. Falha com o código anterior. **Não testado:** computador de escritório com vídeo Intel e celular de verdade. Placa que atrasa sem prender o processador pode não ser percebida.

## Para depois

O responsável pensa em deixar a pessoa escolher, nas configurações da conta, a versão completa mesmo em computador lento. Não faz parte desta rodada.

## Publicação

Portal (`publicar.ps1`) e pacote novo da extensão. Sem migration e sem mudança no adaptador.
