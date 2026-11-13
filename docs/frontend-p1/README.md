# GRADIP — P1 · Fundação de Engenharia Frontend e UX

**Rodada:** GRADIP-P1-FRONTEND-UX-20261113 · **situação:** IMPLEMENTAÇÃO EM BRANCH PARA REVISÃO, SEM MERGE/DEPLOY. **Origem:** main congelada `4ed21cf52095328140bd15440bcf4f613a2c1de6`. **Autoridade:** autorização humana para avançar à P1; não autoriza P2/P3, produção, banco ou mudança da norma.

**Norma:** `caiolunardi/Context@1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c`, LUX ratificada. **Parecer base:** PR #4 / `docs/pareceres/frontend-ux-p0/` (ainda em rascunho, não faz parte desta branch). Documentos de P1 vinculam requisitos LUX; não implementam norma nova.

## Alterações de código incluídas

| Arquivo | Objeto/limite |
|---|---|
| `src/ui/escape.js` | única função `esc`, API `safeHtml` para valores em texto/atributos *entre aspas*; não é sanitizador de URL/JS/CSS |
| `src/ui/focus.js` | captura/restauração de controle em `paintPage`, e foco do main após rota |
| `src/ui/route-lifecycle.js` | título por rota e público e movimento explícito de foco |
| `src/ui/view-state.js` | factory do estado efêmero de prévia, sem estado de backend/autorização |
| `src/ui/render-guard.js` | limite de erro da composição e resposta acessível sem detalhes internos |
| `src/ui/feedback.js` | contrato-padrão de vazio, carregando, erro e sucesso, **ainda não migrado nas páginas** |
| `src/main.js` | integra os contratos de P1, sincronia do seletor de tema, mantém delegação de eventos e regras de fluxo |
| `src/pages/render.js` | usa escape único, IDs/células interpolados escapados; demais helpers ainda têm HTML confiável literal |
| `src/modules/{grade-preview,grade-workflow-preview,auditoria-preview}.js` | importam o escape central; workflow escapa IDs, semestre, créditos e dia interpolados |
| `tests/frontend/foundation.test.mjs` + `package.json` | testes Node sem dependências de runtime; scripts novos sem alterar versões de dependências |

**Não alterados:** dados de docentes, snapshot da Grade, algoritmos de cálculo, design tokens, estilos legados, Cloudflare/Workers, APIs, banco, Apps Scripts, autenticação e permissões. Nenhuma mudança em `Context`.

## Documentos

- [ARQUITETURA.md](ARQUITETURA.md): responsabilidades, módulos, dependências;
- [CONTRATOS_COMPONENTES.md](CONTRATOS_COMPONENTES.md): contrato de componentes e gates por LUX;
- [FOCO_ESTADO_NAVEGACAO.md](FOCO_ESTADO_NAVEGACAO.md): foco, rotas, estado e atualização de DOM;
- [RENDER_SEGURO.md](RENDER_SEGURO.md): fronteira de confiança, escape e pendências;
- [CSS_POLICY.md](CSS_POLICY.md): governança CSS e temas sem reestilização;
- [GATES_TESTES.md](GATES_TESTES.md): testes, rollback, bloqueios e matriz de navegadores;
- [VALIDACAO.md](VALIDACAO.md): provas executadas e verificações NÃO EXECUTADAS.

## Gate de encerramento

P1 **não é homologada** só porque os arquivos existem. `npm test` e os três builds Vite deverão rodar em checkout real; em seguida executar Playwright/axe em Chromium nas interações de foco/erro e comparar duas audiências, com testes manuais de teclado. Só após evidência e aceite humano se discute merge. A eventual correção de Dialog/Tabs/Field é P2.

## Sem cota de Actions

Nenhum workflow de GitHub Actions foi adicionado ou disparado; esta rodada só define os gates locais e por PR. Um CI permanente requer decisão operacional sobre quota/custos. O repositório ainda não contém lockfile; não inventar um arquivo com hashes/integridade sem resolver dependências.
