# N — Evidências de teste, logs e limitações

## 1. Ambiente

| Item | Valor |
|---|---|
| SHA auditado | `4ed21cf52095328140bd15440bcf4f613a2c1de6` (main; igual à linha de base do mandato) |
| Norma | Context @ `1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c` |
| Design system | Sistemas_IPUSP_GoogleScript @ `a08959c557bce551907e75f1db3e1183c5647064` (clone raso) |
| Máquina | box Linux da auditoria; Node v24.22.1 |
| Dependências do produto | `npm install --package-lock=false` → vite 7.3.8, wrangler 4.161.0 (sem lockfile no repositório — GUX-019); `git status` limpo depois |
| Ferramentas (fora do repositório, `/workspace/gradip-ux/tools`) | Playwright 1.65.0 (Chromium 158.0.8127.18 headless), @axe-core/playwright 4.14.0, axe-core 4.14.0, Lighthouse 13.6.0 com Google Chrome 156 |
| Servidores | `npx vite preview --outDir dist/{aluno,servidores,laboratorio}` em :4173, :4174, :4175 |
| Datas | 13/11/2026, entre 10h00 e 11h00 BRT (UTC−3); horários dos JSON em UTC (`Z`) |

## 2. Scripts e resultados (contagens reais)

| Script | O que faz | Execuções / casos | Resultado bruto |
|---|---|---|---|
| 01-axe-responsivo.cjs | axe + overflow + console | 266 rotas (19×7×2) + 60 estados (15×2×2) = 326 | 6 regras violadas (H §2); 0 overflow; 0 erros de console; 0 erros de execução |
| 02-teclado-foco-estado.cjs | teclado, foco, estado, tema | 35 verificações (K01–K29 com subcasos) | 3 OK, 13 OBS, 19 FALHA — dos 19, os 4 K02 são artefatos do script (§4) → 15 falhas reais |
| 03-zoom-espacamento-alvos-capturas.cjs | zoom 200/400%, espaçamento 1.4.12, alvos 2.5.8, 16 capturas | 38 (zoom) + 19 (espaçamento) + 19 (alvos) = 76 | 0 overflow; truncamento na grade; alvos ok |
| 04-lighthouse.mjs | Lighthouse móvel e desktop | 14 relatórios (7 rotas × 2) | I §1 |
| 04-interacoes-dom.cjs | Event Timing, mutações, DOM | 22 interações (11 × CPU 1×/4×) + 5 rotas | máx. 64 ms |
| 05-unidade-contratos.mjs | contratos de render/escape/rotas/validação importando os módulos reais em Node, sem DOM (conta ocorrências no markup gerado) | 11 testes (U01–U10, U03a) | 5 OK, 3 OBS, 3 FALHA |
| 06-verificacoes-pontuais.cjs | chip, títulos, ícones, reduced motion, cores computadas | 5 verificações | GUX-017, 027, 029, 039, 009 |
| 07-laboratorio-inicio.cjs | axe na home do laboratório | 4 (2 larguras × 2 temas) | 0 violações |
| 08-jornadas.cjs | 6 jornadas só com teclado | 6 jornadas, 27 passos | G |
| 10-jornadas-secao9.cjs | as 22 jornadas literais da seção 9 (+ variante 390 px de JA-01) | 23 jornadas, 66 passos | G; 16 perdas de foco após ativação |
| 11-arquitetura-secao5.cjs | pontos da seção 5: tamanho/importações, CSS (postcss 8 + specificity 1), listeners via CDP, rolagem/histórico, viewport, erro induzido (bundle interceptado só na sessão de teste), portais, interação entre módulos | 8 verificações (18 arquivos, 7 folhas CSS) | B §3; GUX-041–044 |
| achados.py | gera ACHADOS.md e L-BACKLOG.md | 44 achados | — |

Total automatizado: **326 + 35 + 76 + 14 + 22 + 11 + 5 + 4 + 27 + 66 + 8 = 594 verificações/execuções** (axe/estados, teclado, zoom/espaçamento/alvos, Lighthouse, interações, contratos, pontuais, laboratório, passos de jornada 08, passos de jornada 10, arquitetura 11), mais inspeção manual de 16 capturas e leitura integral do código.

Testes manuais (pelo executor, assistidos por script e capturas): revisão visual das 16 capturas; conferência do indicador de foco nos casos K02; cálculo de contraste de 10 pares; leitura de todas as linhas de `src/`. **Não houve teste com pessoas.**

## 2b. Reutilização real × aparente (contagem por `grep`, inclui a definição)

| Helper | render.js | grade-preview.js | grade-workflow-preview.js | auditoria-preview.js |
|---|---|---|---|---|
| `button(` | 18 | 0 | 11 (definição própria) | 0 |
| `panel(` / `note(` | 12 / 15 | 0 | 0 | 0 |
| `tag(` | 5 | 0 | 4 (definição própria) | 0 |
| `card(` | 0 | 0 | 15 (definição própria) | 4 (definição própria) |
| `esc(` / `escapeHtml(` | 50 | 43 (cópia) | 28 (`escapeHtml`) | 23 (cópia) |
| `<button` literal / `<table` / `<select` | 12 / 1 / 6 | 10 / 1 / 2 | 1 / 2 / 1 | 4 / 1 / 3 |

## 3. Arquivos de evidência

`evidencias/01-axe-responsivo.json` (229 kB), `01-axe-resumo.json`, `02-teclado-foco-estado.json`, `03-zoom-espacamento-alvos.json`, `04-lighthouse.json`, `04-interacoes-dom.json`, `05-unidade-contratos.json`, `06-verificacoes-pontuais.json`, `07-laboratorio-inicio.json`, `08-jornadas.json`, `09-cabecalhos-http-beta.txt`, `10-jornadas-secao9.json`, `11-arquitetura-secao5.json`, `capturas/*.jpg` (19).

**Sanitização:** capturas e JSON usam somente cenários fictícios (grade em 2026/2). Varredura contra a lista de docentes do snapshot: 0 de 42 nomes completos e 0 de 84 sobrenomes em `docs/auditorias/frontend-grok/`. Cabeçalhos HTTP sem cookies, `cf-ray`, `report-to`/`nel`. Nenhum token.

## 4. Correções de método durante a auditoria

- K29 travou ao clicar link oculto em categoria fechada → navegação por `location.hash`; o próprio travamento é evidência de GUX-026.
- K04 inicialmente focava link oculto → categoria aberta antes.
- K02 "SEM INDICADOR": BODY ao dar a volta no documento e segmentos internos de `input[type=time]`; conferido manualmente `outline: 3px solid` e `:focus-visible` verdadeiro → sem lacunas reais.
- 05 travou porque `docente()` usa IDs fixos → registrado como U03a (GUX-021) e testes de escape passaram a usar `disciplines[1]`.
- 04-interacoes: seletores corrigidos (rota `gerenciador-trancamento`, ação `add-discipline` em `exclusao-form`).
- 08: J-A2 corrigida (Adicionar move o foco ao novo campo, comportamento correto do produto) e J-S1 (parâmetro do predicado).

## 5. NAO_EXECUTADO — motivo e impacto

| Item | Motivo | Impacto na conclusão |
|---|---|---|
| Leitores de tela (NVDA, JAWS, VoiceOver, TalkBack) | Sem esses ambientes no box Linux | GUX-008 permanece PROVÁVEL; não se pode afirmar experiência com leitor de tela |
| Firefox, Safari, Edge | Só Chromium/Chrome instalados | Diferenças de foco, `details name` e `<dialog>` não verificadas |
| Dispositivos reais, toque, orientação paisagem | Sem dispositivos | Responsividade validada só por viewport emulada |
| Core Web Vitals de campo (p75) | Sem RUM/CrUX | LUX-070 só em laboratório |
| Teste com usuários (LUX-105) | Fora do escopo/sem participantes | Achados de UX (GUX-026, 029) com impacto estimado, não medido |
| Preenchimento automático real | Exige perfis de navegador com dados | GUX-005 baseado em ausência de `autocomplete` |
| Alto contraste/forced-colors do Windows | Sem Windows | Não verificado |
| Jornadas com backend | Backend inexistente/adiado | Registradas como requisitos futuros |
| Revisão independente | Por definição, fora do executor | Este pacote é autochecagem; aguarda auditoria independente |

## 6. Limitações de interpretação

- "Conforme" significa "sem falha na amostra verificada".
- Lighthouse e axe cobrem fração dos critérios WCAG; nada aqui é certificação.
- Medições de desempenho em servidor local subestimam latência real.
- O beta do aluno publicado é de build anterior ao SHA auditado (GUX-037); os achados descrevem o SHA auditado.

## 7. Reprodução

```bash
git clone https://github.com/caiolunardi/GRADIP_Plataforma && cd GRADIP_Plataforma && git checkout 4ed21cf52095328140bd15440bcf4f613a2c1de6
npm install --package-lock=false
npx vite build --mode aluno --outDir dist/aluno; npx vite build --mode servidores --outDir dist/servidores; npx vite build --outDir dist/laboratorio
npx vite preview --outDir dist/aluno --port 4173 & npx vite preview --outDir dist/servidores --port 4174 & npx vite preview --outDir dist/laboratorio --port 4175 &
mkdir -p ../tools && cd ../tools && npm init -y && npm i playwright@1.65.0 @axe-core/playwright@4.14.0 lighthouse@13.6.0 && npx playwright install chromium && cd -
S=docs/auditorias/frontend-grok/scripts; export NODE_PATH=$PWD/../tools/node_modules
node $S/01-axe-responsivo.cjs; node $S/02-teclado-foco-estado.cjs; node $S/03-zoom-espacamento-alvos-capturas.cjs
node $S/05-unidade-contratos.mjs; node $S/04-interacoes-dom.cjs; node $S/06-verificacoes-pontuais.cjs; node $S/07-laboratorio-inicio.cjs; node $S/08-jornadas.cjs
(cd ../tools && npm i postcss@8 specificity@1); node $S/10-jornadas-secao9.cjs; node $S/11-arquitetura-secao5.cjs
(cd ../tools && node ../GRADIP_Plataforma/$S/04-lighthouse.mjs)   # requer Chrome em /usr/bin/google-chrome
python3 $S/achados.py
git status   # deve mostrar apenas evidências regeneradas; nenhum arquivo do produto
```
