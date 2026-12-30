# Rodada 213 — GRADIP Bridge 0.5.0: aquarela no tema claro (23/12/2026)

O responsável achou o brilho do cérebro feio em fundo claro. Depois de ver prévias, escolheu uma aquarela com traço de sumi-e, sem preto, um pouco abstrata, com respingo no lugar do brilho (EXT-29). O tema escuro não muda.

## O que mudou

- `extensao/bridge/aquarela.js` (novo): pinta o cérebro em WebGL2, sem biblioteca. Quanto mais o requisito avança, mais a região se enche e mais forte fica a tinta.
- `cerebro.js`: no tema claro usa a aquarela; ao passar o mouse, a tinta espirra da parte já pintada e seca quando ele sai. Com 100%, aparece o carimbo Ψ.
- Ficha do aluno, no portal: antes da busca, o mesmo cérebro aparece em aguada clara, sobre fundo branco. O desenho parado também acompanha a troca de tema.
- Sem WebGL2, ficam os pontinhos. Com "reduzir movimento", nada se mexe.

## Fluidez

Medido no contêiner, sem placa de vídeo (pior caso): 7 quadros por segundo na janela e 19 na ficha. Sem placa, o desenho começa menor e usa no máximo metade do tempo.

## Verificação

`tests/extensao/`: 21 testes, com dados fictícios. **Não testado:** Brave, Júpiter real, computador com placa de vídeo e celular de verdade.

## Publicação

Pacote novo da extensão e publicação do portal, que usa o mesmo desenho na ficha. Sem migration e sem mudança no adaptador.

## Falha da CI depois do envio

`e84a9f4` falhou em "Janela: arrasta… fecha no Esc". A janela fechava; o Chromium é que perdia a confirmação da tecla quando o quadro sumia antes dela, e o Playwright esperava até o limite. Reproduzido prendendo o quadro no `keydown` e fechando a janela por fora: mesmo erro. O teste passou a conferir só se a janela fechou (`fechaCom`) e continua falhando se o Esc não fechar. A extensão não mudou, então o pacote 0.5.0 é o mesmo.
