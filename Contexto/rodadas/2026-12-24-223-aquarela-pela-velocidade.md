# Rodada 223 — A velocidade decide se a aquarela anima, GRADIP Bridge 0.5.5 (24/12/2026)

Com a 0.5.4, o desenho continuou parado na extensão, embora se movesse na contagem do portal, no mesmo Brave. A causa suposta na rodada 222 não era a deste computador.

## Causa

O Brave estava sem aceleração de vídeo (`brave://gpu`: Microsoft Basic Render Driver). A aquarela parava pelo nome da placa. No nível padrão de proteção, o Brave responde "Brave" no lugar desse nome aos sites, mas não o esconde das extensões (`brave-core`: `webgl_rendering_context_base.cc` e `brave_session_cache.cc`). O portal não via o nome e só media a velocidade, que era boa; a extensão via e parava.

## O que mudou

Só o tempo medido decide, nos dois lugares. Sem placa, a pintura continua começando na resolução menor, e uma medição ruim já basta para parar. Em computador lento, o desenho agora se move por alguns quadros antes de parar.

## Verificação

`tests/extensao/aquarela-parada-browser.test.mjs`, com o nome da placa e o tempo de pintura imitados. **Não testado:** o Brave real.

## Publicação

Portal (`publicar.ps1`), que usa o mesmo desenho, e pacote novo da extensão. Sem migration e sem mudança no adaptador.
