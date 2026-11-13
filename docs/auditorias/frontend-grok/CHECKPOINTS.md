# Checkpoints — Auditoria frontend/UX independente (Grok Bot)

Rodada: `GRADIP-AUD-UX-GROK-20261113` · Agente executor: Grok Bot · Fuso: America/Sao_Paulo (UTC-3).
Trailers de commit usados: `GRADIP-Round` e `GRADIP-Agent`. O produto não define trailers locais (ver PROVENANCE.md da Lunaris DEV); os nomes são uma convenção proposta por esta rodada, não regra aprovada.

## CP-00 — Entrada e congelamento da revisão (13/11/2026, ~10:05 UTC-3)

- **Revisão auditada (congelada):** `main` = `4ed21cf52095328140bd15440bcf4f613a2c1de6` (2026-11-13 09:49:40 -0300). Igual à baseline informada no mandato; a `main` não avançou.
- **Branch da auditoria:** `grok/auditoria-frontend-ux`, criada a partir desse SHA (não da `grok/arquitetura-banco-independente`).
- **Norma:** `caiolunardi/Context` @ `1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c` (clone somente leitura). 60 identificadores LUX distintos contados em `FRONTEND_UX_STANDARD.md`.
- **Design system:** `caiolunardi/Sistemas_IPUSP_GoogleScript` @ `a08959c557bce551907e75f1db3e1183c5647064` (clone raso, somente leitura).
- **Arquivos examinados nesta etapa:** toda a árvore `src/`, `index.html`, `package.json`, `wrangler*.jsonc`, `.gitignore`, `public/assets/`, `Contexto/HANDOFF_2026-11-13.md`, `Contexto/README.md`, `docs/GRADE_HORARIA_PREVIA.md`; norma LUX, DEC-003, METHOD, ENGINEERING_BASELINE, PROVENANCE; UX_DESIGN_SYSTEM, UX_COMPONENT_RECIPES, THEME_IMPLEMENTATION, GradipTema.html.
- **Verificações:** build `aluno`, `servidores` e `laboratorio` com Vite 7.3.8 (Node 24.22.1) — os três concluídos. Não existe `package-lock.json` no repositório; instalação feita com `npm install --package-lock=false` (nenhum arquivo do projeto alterado; `git status` limpo). Ferramentas de inspeção instaladas fora do repositório.
- **Resultado:** tokens de `src/design/legacy-theme.css` idênticos (73 declarações) aos de `shared/GradipTema.html`.
- **Próxima ação:** harness Playwright/axe/Lighthouse e inventário de componentes.

## CP-01 — Harness e evidências brutas (13/11/2026, ~10:27 UTC-3)

- **Commit:** `066c0f9a07ed04e73de0587ba6ed2bea8f8dc5c4`.
- **Arquivos:** `scripts/` (lib, 01–05) e `evidencias/` (JSON + 16 capturas sanitizadas).
- **Verificações:** 326 execuções axe/overflow; 35 de teclado/estado; 76 de zoom/espaçamento/alvos; 14 Lighthouse; 22 interações (Event Timing); 11 contratos de unidade. Varredura de nomes reais nas evidências: 0.
- **Resultado:** 6 regras axe violadas, 0 overflow, LCP laboratório 1,1–1,2 s, INP proxy ≤ 64 ms; falhas de foco, modal, formulários e escape registradas.
- **Próxima ação:** redigir achados e documentos B–E.

## CP-02 — Achados, mapa, inventário, componentes, matriz LUX (~10:40 UTC-3)

- **Commit:** `32373c6b2a91299e218a35b4c68b120d5aec9ea0`.
- **Arquivos:** ACHADOS.md (gerado por `scripts/achados.py`), B, C, D, E, L; scripts 06 e 07.
- **Verificações:** chip × dados (06), títulos, ícones em fallback, reduced motion em script; axe no laboratório (07: 0 violações).
- **Próxima ação:** páginas, jornadas, acessibilidade, desempenho, segurança.

## CP-03 — Páginas, jornadas, H, I, J (~10:50 UTC-3)

- **Commit:** `63263f004a46f116933803e17927a96690438bea`.
- **Arquivos:** F, G, H, I, J; script 08 (6 jornadas só teclado, 27 passos); `evidencias/09-cabecalhos-http-beta.txt`.
- **Resultado:** 11 jornadas exercitadas, nenhuma bloqueada por completo, 9 com falhas; GUX-040 acrescentado.
- **Próxima ação:** K, M, N, A, índice e PR em rascunho.

## CP-04 — Fechamento documental (~11:00 UTC-3)

- **Arquivos:** A, K, M, N, README (O), CHECKPOINTS.
- **Verificações:** `git diff main -- src public package.json` vazio; varredura de sanitização repetida antes do commit.
- **Commit:** registrado no PR (o SHA do próprio commit não pode constar dentro dele).
- **Próxima ação:** abrir PR em rascunho para `main`; aguardar auditoria independente. Sem merge.

## CP-05 — Reconciliação com as listas literais das seções 5, 9 e 13 (~10:50 UTC-3)

- **Base:** CP-04 `ab88a24`. Comparação com o texto literal do mandato.
- **Seção 5:** B §3 reescrito com os 20 pontos literais, um por linha, com avaliação, evidência e achados, mais quando `innerHTML`/`insertAdjacentHTML` é seguro ou não. Script novo `11-arquitetura-secao5.cjs` cobre tamanho e importações, CSS (seletores redefinidos, `!important`, especificidade, cores literais), listeners após 20 navegações, rolagem e histórico, mudança de viewport, erro de execução induzido (bundle interceptado só na sessão de teste), consistência entre portais e interação entre módulos. A contagem de reutilização está em N §2b.
- **Seção 9:** G reescrito com as 22 jornadas literais (10 aluno, 12 servidores). Cada uma registra passos, resultado, obstáculos, perdas de contexto, mensagens confusas e dificuldades de navegação. Script novo `10-jornadas-secao9.cjs` (23 execuções com a variante 390 px, 66 passos). As 22 foram concluídas; houve 16 perdas de foco após ativação. As 6 jornadas de 08 ficam como complementares.
- **Seção 13:** K reescrito com as definições literais. **Rótulos mudaram:** o caminho recomendado antes chamado "B" corresponde ao **A** literal (evolução incremental em Vite/JS/CSS). Recomendação: A, com tipagem gradual e reorganização/biblioteca leve de B por gatilho; C não recomendado. Os 12 critérios literais × A/B/C foram avaliados, com a justificativa de por que correções pontuais são insuficientes.
- **Achados novos:** GUX-041 (média, erro de render silencioso), GUX-042 (baixa, painel do modo abas não fecha), GUX-043 (baixa, visão da grade não se readapta), GUX-044 (média, CSS por sobrescrita). **Editados:** GUX-022, 029, 032, 036. Total 44 (8 altos, 17 médios, 19 baixos; 43 CONFIRMADOS, 1 PROVÁVEL).
- **Arquivos:** A, B, D (LUX-004/010/021/042/044/060/093/102; contagem TESTADO 36 · INSPEÇÃO 18), E, G, K, L e ACHADOS (regenerados), M (NB-06, NB-07), N (scripts 10/11, §2b, total 594), README, CHECKPOINTS; `evidencias/10-*.json`, `11-*.json` e 3 capturas do modo abas.
- **Verificações:** `git diff main -- src public package.json` vazio; varredura de nomes reais = 0. Ferramentas novas (postcss, specificity) só em `../tools`, fora do repositório.
- **NAO_EXECUTADO (inalterado):** leitores de tela, Firefox/Safari, dispositivos reais, CWV de campo, usuários, autofill, forced-colors.
- **Próxima ação:** aguardar auditoria independente. O PR segue em rascunho, sem merge.

## Ponto de retomada

Se outra sessão continuar: a branch `grok/auditoria-frontend-ux` contém tudo. Para regenerar evidências, siga N §7. Pendências conhecidas: itens NAO_EXECUTADO de N §5 (leitores de tela, outros navegadores, dispositivos, campo, usuários).
