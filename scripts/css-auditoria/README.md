# Auditoria de CSS (P6b/P6c)

Ferramentas locais usadas para provar que uma mudança de CSS não altera a tela. Precisam do Playwright com Chromium; nada é publicado.

## `comparar-estilos.cjs`
Compara **todas as propriedades computadas de todos os elementos** (inclusive `::before`/`::after`) entre duas builds, em 19 rotas × 360/768/1440 px × claro/escuro, mais estados (menu Preferências, ficha, erros, modo abas).

```bash
npx vite build --outDir /tmp/antes        # na versão de referência
npx vite preview --outDir /tmp/antes --port 4174 &
npm run build:laboratorio && npx vite preview --outDir dist/laboratorio --port 4173 &
node scripts/css-auditoria/comparar-estilos.cjs http://localhost:4174 http://localhost:4173 diferencas.txt
```
Saída esperada para refatoração sem mudança visual: `0 diferenças em 134 casos`.

## `declaracoes-vencedoras.cjs`
Usa o DevTools Protocol (`CSS.getMatchedStylesForNode`) num servidor **dev** (`npx vite --mode laboratorio --port 5199`), em que cada folha chega separada. Para cada elemento aplica a cascata (camada, especificidade, ordem, `!important`) e registra quais declarações venceram ao menos uma vez.

```bash
node scripts/css-auditoria/declaracoes-vencedoras.cjs http://127.0.0.1:5199 '[["light",360],["dark",1440]]' saida.json
```
`matched` menos `won` = declarações que casaram e nunca venceram. Regras que nunca casaram (`:hover`, movimento reduzido) não aparecem e não devem ser podadas por esta lista. Rodar em vários processos, um por grupo de larguras, deixa a medição mais rápida.
