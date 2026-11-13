# GRADIP — P4 | Homologação da experiência demonstrativa

**PR de validação:** [#9 — P4 UX e acessibilidade](https://github.com/caiolunardi/GRADIP_Plataforma/pull/9), **draft, sem merge/deploy**.

**Status:** IMPLEMENTAÇÃO DE INFRAESTRUTURA DE QA + CORREÇÕES DE REGRESSÃO, **AGUARDANDO EXECUÇÃO NO BROWSER**. Não é um parecer de conformidade WCAG nem autorização de publicação. Data: 13/11/2026.

## 1. Mandato

Após o responsável aprovar e publicar a P3/P3.5 V3 nos dois portais institucionais, avançar para a P4 da sequência P0–P5, **sem redesenhar a V3** e sem portar operações acadêmicas. Base git: `main@64ebe48558df3863e79a09dc87bac2cfc708ca95`; branch `feat/p4-homologacao-ux-a11y-20261113`.

A P4 tem dois compromissos distintos: **(a) criar provas executáveis em navegador** e **(b) só declarar homologado o que tiver evidência efetiva**. Não transformar o resultado dos testes Node anteriores em prova de teclado, zoom ou acessibilidade.

## 2. Origem do plano e critérios

- Backlog P0 `docs/pareceres/frontend-ux-p0/BACKLOG_PRIORIZADO.md`, na branch `chatgpt/p0-parecer-consolidado-frontend-ux-20261113`, onda F4. O arquivo **não está na main**; sua leitura não significa que PR #4 foi mergeado.
- Norma ratificada `Context/lunaris-dev/v1/FRONTEND_UX_STANDARD.md`, LUNARIS-DEC-003. LUX 030–036, 040–044, 050–055, 060–063, 070–073, 080–083, 090–093, 100–105, 110–114.
- Fonte para acessibilidade: WCAG 2.2 AA/eMAG, testes automáticos **e** avaliação manual (teclado, NVDA/VoiceOver); axe não certifica WCAG.
- Testes anteriores P1–P3.5: 68 declarados, relatos positivos do usuário em PowerShell, builds Vite e smoke visual dos portais institucionais no desktop.
- Workers atuais em produção beta, **não tocados por esta P4**: Aluno ID `4d07ceee-f550-4865-8e2c-a1a1dc64e7cf` e Servidores ID `3223561d-b114-43ac-bf82-78ccd931852c`.

## 3. O que foi implementado

1. **Correção de contrato:** o `data-page-kind` do Design System V3 atualiza sempre que a SPA troca de rota sem recarregar o shell; fonte de tipo unificada em `src/ui/page-kind.js`, usada por render inicial e repaint. Motivo: havia risco de conservar estilo do arquétipo anterior.
2. **Recuperação de foco:** remover linha repetível restaura foco para próximo campo, anterior ou botão Adicionar; navegar pela barra de etapas coloca foco no título H2 da seção, inclusive com `prefers-reduced-motion`. Código em `src/ui/interaction-recovery.js`.
3. **Testes Node de contrato:** 12 casos em `tests/frontend/p4-contracts.test.mjs`. Total esperado: **80 Node** (68 anteriores + 12 P4).
4. **Infraestrutura Playwright+axe:** `playwright.p4.config.mjs` inicia automaticamente dois servidores Vite isolados, Aluno em `127.0.0.1:5187`, Servidores em `127.0.0.1:5188`. O uso de `reuseExistingServer:false` impede testar acidentalmente outro checkout.
5. **Matriz navegador:** 19 rotas × 7 larguras × 2 temas = **266 testes automatizados**. Em cada cenário há render, h1, fonte, V3, reflow global, axe WCAG A/AA e exceções JS não tratadas. **Nenhuma regra axe é suprimida.**
6. **Jornadas sintéticas:** 13 testes para perfis, navegação SPA, modais, abas, validação, remoção, foco de seção, filtros, tema entre abas, Grade mobile, Auditoria e proteção contra perda de dados.
7. **Microbenchmark suplementar:** três amostras de DOM fictício 52/500/5000, com tempos de criação/busca e **sem afirmar performance da Grade real**. Total navegador esperado no `test:p4:all`: **280 casos**.
8. **Relatório rastreável local:** `scripts/p4-report.mjs` gera `reports/p4/RESUMO.md` a partir do JSON real do Playwright, com SHA, contagem e falhas; resultados/prints ignorados no Git.

## 4. Provas que continuam pendentes

- Execução real dos 80 testes Node no checkout P4.
- Execução real do Playwright/axe: smoke 13, matriz 266, benchmark 1 e reporte 280.
- Correções baseadas em resultados; **nenhuma violação detectada foi declarada corrigida sem execução**.
- Zoom real 200% e 400%, leitor de tela NVDA/Firefox e VoiceOver/Safari, dispositivo móvel e participação humana.
- Desempenho de Grade render/filtragem com 500/5000 registros (não confundir com microbenchmark genérico de DOM), Core Web Vitals de campo e política institucional de divulgação de dados (`CFUX-015`).
- Se houver falha de matriz, não fazer merge/release P4; documentar CFUX, criticidade, reprodução e correção.

## 5. Documentos operacionais

- [ROTEIRO_POWERSHELL.md](ROTEIRO_POWERSHELL.md) — setup + comandos de testes no PC do responsável.
- [MATRIZ_DE_HOMOLOGACAO.md](MATRIZ_DE_HOMOLOGACAO.md) — rastreabilidade LUX/CFUX e evidências.
- [REGISTRO_DE_ACHADOS.md](REGISTRO_DE_ACHADOS.md) — descobertas de revisão e pendências.
- [VALIDACAO.md](VALIDACAO.md) — resultados com método, sem alegar execução inexistente.
- [RISCO_DADOS_E_PUBLICACAO.md](RISCO_DADOS_E_PUBLICACAO.md) — privacidade, projetos, limites e bloqueadores.

## 6. Fronteiras

Esta branch não modifica banco, OAuth, Worker, domínio `gradip-usp`, versões Cloudflare, Apps Script, algoritmos de Grade, dados docentes, norma LUX ou processos acadêmicos. Não cria GitHub Actions (cota de workflow privado e regras de promoção são independentes). O sistema continua **prévia demonstrativa**, sem segurança real de frontend/segregação por perfil.

**Integrar e publicar** P4 exigem novo aceite humano com logs de Node, Playwright e revisão manual proporcional ao risco. Evitar atualizar a main enquanto a P4 não for avaliada.
