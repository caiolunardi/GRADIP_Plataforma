# Gates de verificação e reversão — GRADIP P1

## Validação de navegador relatada em 13/11/2026

O responsável confirmou execução local do Portal dos Servidores e do Portal do Aluno com resultado “perfeito, sem bugs”, após os dois comandos `npm run dev:servidores` e `npm run dev:aluno` sugeridos na conversa. Isso **fecha a conferência exploratória manual relatada**, não equivale a teste automatizado Playwright/axe, auditoria WCAG ou cobertura integral de cada cenário previsto. O PR #5 pode ser apresentado para **decisão de merge com ressalvas explícitas**, mas permanecerá draft e sem deploy até aprovação humana.


## Status após execução local em 13/11/2026

**Comprovado pela saída compartilhada do PowerShell do responsável (não executado pelo agente):** `npm test` **12/12 PASS**, `npm run build:aluno`, `npm run build:servidores` e `npm run build:laboratorio` **3/3 PASS**, Vite 7.3.8. `npm install --package-lock=false` concluiu sem vulnerabilidades reportadas e com avisos não bloqueantes de `allow-scripts` (`esbuild`/`workerd`). Consultar `VALIDACAO.md` para tamanhos e limites de evidência.

**Pendente para recomendação de merge:** testes reais de comportamento no browser, comparação visual, teclado e axe. Sem autorização para merge, `wrangler deploy` ou P2. Os comandos abaixo permanecem como receita de repetição do gate, não como tarefas ainda não cumpridas.


**Atenção:** scripts versionados ainda não equivalem a testes executados no checkout real, e build/Playwright não foram executados neste ambiente. Esta etapa **não autoriza merge nem deploy**. P0 (PR #4) continua referência documental em rascunho.

## 1. Contratos rodáveis sem dependências extras

```powershell
git switch feat/p1-fundacao-frontend-ux-20261113
node --version
npm test
```

O script `npm test` executa `node --test tests/frontend/*.test.mjs` (12 casos declarados em Node: escape, 20 rotas, shell, strings hostis em Pessoas/Workflow, erro, estado, título, foco e feedback). Não exige Vite/Playwright para unidade; exige Node que suporte `node:test` e ES modules. **Não registrar 12/12 PASS antes de rodar na máquina de build.**

Para reprodução da baseline, comparar contra o commit `4ed21cf` e registrar logs, versões, SHA, modo e status. Não fazer instalação que altere `package.json`; se `npm install` criar lockfile ou atualizar dependências, isolar artefatos e solicitar revisão separada.

## 2. Builds Vite (não executados aqui)

```powershell
npm install --package-lock=false
npm run build:aluno
npm run build:servidores
npm run build:laboratorio
```

Critérios: os três builds devem sair sem erro; a saída conserva os dois modos de audiência, 20 módulos e ausência de API operativa. `wrangler deploy` **NÃO** é comando de verificação P1 e não deve ser executado por essa branch. `npm install --package-lock=false` reproduz o ambiente da auditoria, mas **não é instalação determinística**; criar `package-lock.json` real e uso de `npm ci` são pendências para gate aprovado, nunca inventar integrity hashes.

## 3. Browser/DOM e contraste (não executados nesta P1)

| Teste | Passos e amostra mínima | Critério | LUX/CFUX |
|---|---|---|---|
| Troca de aba | servidor/gerenciador-trancamento, Tab até Concluídos, Enter | foco no controle equivalente ou destino documentado; não volta BODY | 032 / CFUX-001 |
| Grade | servidor/grade e aluno/grade-aluno: trocar semestre/dia/visão e combo | foco mantido, filtro muda, alertas sem regressão, visual do mapa mantém 52 disciplinas do snapshot quando selecionadas | 032 / 001 |
| Auditoria | origem, filtro categoria, Detalhar | foco preservado; busca mantém cursor; nenhum erro no console | 032 / 001 |
| Rota hash | home → Abertura → Grade → Back | `document.title` muda; main recebe foco após rota; primeiro Tab não recomeça indevidamente | 041 / 003 |
| Erro sintético | interceptação LOCAL do bundle ou fixture inválida em sessão de teste | `role=alert` com tentativa de render; hash/heading coerentes; sem stack/PII | 004/093 / 035 |
| Tema | duas abas mesma origin; Sistema → Claro → Escuro e storage event | select acompanha atributo do tema; CSS permanece idêntico | 021 / 023 |
| Modal | Ajuda, Ficha de Pessoa e Grade | foco inicial/ESC/retorno inalterados; **focus trap ainda pendente P2**, não alegar AA | 031 / 002 |
| Render seguro | fixtures sintéticas em People/Workflow; inspecionar DOM após gerar | nenhum `img onerror` inserido por dados; sem scripts executados | 080 / 012 |
| Viewports | 320, 360, 390, 480, 768, 1024, 1440 em claro/escuro, zoom 200/400 | sem overflow de página e texto essencial acessível; comparar screenshots baseline | 035/060 |
| Navegação por teclado | ambos portais, sidebar/details/abas, Grade, formulário, Audit | ordem coerente e indicadores visíveis; diferenças de P2 registradas | 030/032 |
| Desempenho | Lighthouse/PerformanceObserver em rotas críticas, grade 52/500/5000 dados falsos | sem regressão material na baseline; relatar laboratório e campo separadamente | 070/071/073 |

Quando houver autorização para CI, essas verificações serão convertidas em gates de PR com logs e artefatos. Não acrescentar workflow GitHub Actions sem avaliar cota do repositório.

## 4. Rollback e limites de PR

- **Pré-condição:** branch `feat/p1-fundacao-frontend-ux-20261113`, originada exclusivamente de `main@4ed21cf`.
- **Isolamento:** PR só de frontend/base/testes/docs/contexto; comparar `git diff main...branch --name-status`.
- **Reversão antes de merge:** não integrar o PR. Para corrigir problemas na branch, novo commit rastreável, não force-push sem necessidade.
- **Após eventual merge aprovado:** PR de revert do(s) commit(s) P1 com revisão. Não reverter só funções de foco sem seu controller, nem dividir a fonte de `esc` de imports de consumidores.
- **Proibido:** deploy, merge automático, alterar snapshot de docentes, dados institucionais, Cloudflare, D1, OAuth, Apps Scripts ou norma ratificada nesta fase.
- **Gate de regressão:** testes unitários + builds + teclado básico + screenshots de temas nas duas audiências + checksum de fontes; qualquer falha bloqueia proposta de merge.

## 5. Fronteira P1 → P2

A P1 instala contratos e início de correção transversal de foco/safety. Não dá baixa em Dialog, Tabs, Field, Toast, TableScroll, contrastes ou UX completa. Para P2, autorizar nova rodada/PR(s) de componentes; para P3, páginas; P4, jornadas; P5, método. A P0 permanece separada e rastreável.
