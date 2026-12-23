# Rodada 208 — GRADIP Bridge na janela privada (22/12/2026)

No primeiro uso real, no Brave, a extensão continuou pedindo login com o portal aberto, e o botão de entrar parecia não fazer nada. O responsável estava numa janela privada e decidiu que ela também deve funcionar.

**Causa:** no modo padrão, o painel aberto numa janela privada usa os cookies da janela normal, onde não havia login. O botão levava à aba do portal, que já estava na frente.

## O que mudou (extensão 0.1.1)

- `"incognito": "split"`: na janela privada, a extensão usa a sessão da própria janela privada.
- O botão de entrar, com o portal já na frente, confere o login de novo e avisa se ainda não achou.

## Verificação

- Chromium com janela anônima e painel lateral de verdade, portal simulado: antes, os pedidos saíam sem o cookie; depois, a extensão entrou sozinha. Teste feito à mão, porque exige navegador com tela.
- `tests/extensao/`: o modo `split` no pacote e a resposta do botão.

Não testado no Brave.

## Publicação

O portal não muda. Só a extensão, com pacote novo. Sem migration e sem mudança no adaptador.
