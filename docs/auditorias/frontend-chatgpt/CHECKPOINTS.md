# O — Checkpoints e cadeia de custódia (auditoria independente ChatGPT)

## CP-01 — 13/11/2026 — preflight e fontes
- `main` = `4ed21cf52095328140bd15440bcf4f613a2c1de6`, árvore recursiva não truncada; base congelada, sem leitura de propostas SQL.
- Norma `Context@1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c`; documentos METHOD, ENGINEERING_BASELINE, PROVENANCE e LIFECYCLE lidos; design system legado, receitas/tema lidos.
- Collisão com outro executor em `grok/auditoria-frontend-ux`: criada `chatgpt/auditoria-frontend-ux`. Visto incidentalmente somente CP operacional, sem parecer ou achados; independente **não perfeitamente cega**.
- Código observado: 18 arquivos em `src`, 11 JavaScript e 7 CSS. 20 entradas de rota.
- Portais públicos não acessíveis via browser disponível nem rede DNS do container; testes visuais externos bloqueados.

## CP-02 — 13/11/2026 — inspeção e testes isolados
- Funções reais importadas por transpilação mínima de ESM em VM JavaScript isolada para catalog/routes/grade snapshot/grade/fluxo/auditoria/ícones/render, sem DOM ou rede.
- 14 provas satisfeitas de 15 iniciais; teste de injeção em `docente` teve precondição inválida (ID inexistente em lista fixa), não é bug do produto. Refeito em `secretaria` com ID sintético, onde HTML cru apareceu na string.
- `NAO_EXECUTADO`: builds em checkout local completo, Playwright/axe, Lighthouse, viewport/zoom/teclado, dados de campo; não há números inventados.
- Encaminhamento: gerar os 15 conjuntos documentais, enumerar requisitos/evidências, abrir PR rascunho sem merge.

## Reprodução resumida
```bash
# Requer checkout privado autorizado do SHA, sem credenciais adicionadas ao repo
git checkout 4ed21cf52095328140bd15440bcf4f613a2c1de6
node docs/auditorias/frontend-chatgpt/probe.mjs  # disponível na branch da auditoria, não na main
npm install --package-lock=false --no-audit --no-fund
npm run build:aluno
npm run build:servidores
# Para inspeção visual, iniciar builds em ambiente descartável com ferramentas do auditor.
```
Os dois comandos de build acima são **roteiro para execução futura**, não logs de sucesso desta rodada.

## CP-03 — conclusão documental
O commit final e PR rascunho são identificados pelo próprio registro Git/PR; não inserir antecipadamente SHA no arquivo que integrará esse commit. Nenhuma alteração de `src/`, `public/`, configurações ou norma é autorizada.
