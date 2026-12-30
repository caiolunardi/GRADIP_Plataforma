# Rodada 210 — GRADIP Bridge 0.3.0: cérebro do progresso (23/12/2026)

O responsável pediu um gráfico futurista com quanto do curso foi concluído e quanto falta. Recusou a primeira ideia, em anéis, e escolheu o cérebro, movendo-se devagar e com cada lobo brilhando ao passar o mouse.

## O que mudou (só a extensão)

- No resultado, o cérebro mostra a porcentagem dos créditos exigidos e acende cada região na proporção cumprida. O que está em curso aparece em âmbar.
- O mouse sobre uma região mostra quanto falta nela; o clique abre o cartão com as disciplinas.
- Conta e limites: `extensao/ARQUITETURA.md`, "Cérebro do progresso".

## Segurança

Nenhum pedido, permissão ou dado novo. O desenho usa o resultado que a tela já tinha.

## Verificação

- `tests/extensao/`: 19 testes, com a conta, o brilho, o clique e o texto para leitor de tela.
- Animação filmada quadro a quadro no Chromium do contêiner, com dados fictícios.

**Não testado:** Júpiter com login real, Brave e fluidez num computador da equipe.

## Publicação

Só a extensão, no mesmo PR da 0.2.0 (rodada 209). O portal não muda. Sem migration e sem mudança no adaptador.
