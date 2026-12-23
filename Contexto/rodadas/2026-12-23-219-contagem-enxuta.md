# Rodada 219 — Contagem de créditos enxuta (23/12/2026)

O responsável testou a contagem pública (rodada 216) e pediu um formulário mais enxuto, como o do Apps Script, com prints antes do pull request.

## O que mudou

- **Escolha:** primeiro o currículo (ano e semestre), depois as habilitações para marcar, e só então abrem os campos. Currículo ou habilitação sem alternativa já vem escolhido.
- **Um formulário para Psicólogo e Bacharelado**, porque contam as mesmas disciplinas; a Licenciatura tem o dela (RC-R14). A conta continua separada por habilitação.
- **Campos em uma linha:** nome, caixa e unidade. Os mínimos exigidos e a duração do curso aparecem só no resultado, que acompanha as correções depois de aberto.
- **Tela cheia**, com a mesma barra da grade horária ("Voltar ao portal" e Esc). Esc dentro de um campo não sai da tela.
- No portal publicado, a faixa de progresso do celular ficava escondida atrás do aviso do topo; agora fica logo abaixo dele.

O responsável aprovou os prints e a tela cheia no mesmo dia (20h29). As regras do cálculo não mudaram, e nada do que a pessoa digita sai da página (RC-R07).

## Verificação

Testes de `tests/frontend/regras-curriculares.test.mjs`, `tests/extensao/contagem-browser.test.mjs` (celular emulado) e `laboratorio/pessoas-reais/regras.browser.test.mjs`. Conferido em imagem nos dois temas, em 1440 e 390 px. **Não testado:** celular de verdade.

## Publicação

Só o portal (`publicar.ps1`). Sem migration, sem mudança no adaptador e sem pacote novo da extensão.
