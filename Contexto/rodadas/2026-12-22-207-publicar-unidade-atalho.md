# Rodada 207 — Publicar com o clone numa unidade de atalho (22/12/2026)

Na primeira publicação real pelo `publicar.ps1`, no notebook do trabalho, a montagem dos portais falhou. Nada foi publicado e o banco não mudou.

**Causa:** nesse computador o `D:` é um atalho (`subst`) para uma pasta do `C:`. O Vite resolve o endereço verdadeiro do `index.html`, mas recebia a raiz pelo atalho, e recusou o arquivo por estar "fora" dela.

## O que mudou

- `laboratorio/trt-demo/construir.mjs`: a raiz do projeto passa a ser o endereço verdadeiro da pasta.
- `scripts/publicar.mjs`: o `-Conferir` também monta os portais, para uma falha dessas aparecer antes da publicação.

## Verificação

O mesmo erro foi reproduzido no Linux com um atalho de pasta e o Node preservando o endereço do atalho. Com a correção, os dois portais foram montados. Teste novo em `tests/publicacao/publicar.test.mjs`. Não executado no Windows.

## Publicação

Não muda o portal. Sem migration e sem mudança no adaptador.
