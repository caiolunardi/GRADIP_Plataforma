# Checkpoints P0 — frontend/UX consolidado

## CP0-01 — 13/11/2026 · Estado Git e fontes congeladas

- `caiolunardi/GRADIP_Plataforma@4ed21cf52095328140bd15440bcf4f613a2c1de6` consultado como main atual; PR #2 draft @ `cbd77113bb57a91a3d90f3999b7371bdc7281021`, PR #3 draft @ `559464804937d230a216550b96b17c50a5a942ea`; ambos abertos/sem merge.
- `Context@1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c` norma LUX + DEC-003, METHOD, ENGINEERING_BASELINE, PROVENANCE e LIFECYCLE; design system legado @ `a08959c557bce551907e75f1db3e1183c5647064` e documentação de tema.
- `Contexto/ATUAL.md`, `DECISOES.md`, `PENDENCIAS.md`, `README.md`, `HANDOFF_2026-11-13.md` lidos. Registros históricos não substituem revisão Git atual. Os mandatos do banco ficam fora desta P0.
- Branch documental `chatgpt/p0-parecer-consolidado-frontend-ux-20261113`, nascida de main congelada, jamais de branch de auditoria ou banco.

## CP0-02 — Leitura crítica das duas auditorias e evidências

- Arquivos A–O Grok e README/CHECKPOINTS/ACHADOS, scripts e evidências presentes em branch @ 559464...; íntegra dos relatórios consultada. API retornou 44 seções GUX; logs JSON de axe, teclado, zoom, Lighthouse, interação, unidade, pontuais, jornadas e arquitetura parseados. Evidências de 19 capturas encontradas na árvore; imagens não foram reanalisadas pixel a pixel nesta P0.
- ChatGPT: 18 arquivos próprios da auditoria @ cbd771..., 17 fichas GUX e limitações de V8 sem navegador conferidas. Nenhuma conclusão favorecida por fabricante.
- Provas quantificadas: 326 execuções axe, 35 teclado, 76 zoom/alvos/espaçamento, 14 Lighthouse, 22 interações, 11 funções, 5 pontuais, 4 laboratório, 27 e 66 passos de jornada, 8 arquitetura = 594 registros heterogêneos. Não se alegou reexecução nesta P0.
- Erratas: 72 ms em raw ≠ 64 ms no texto de desempenho; 7 IDs de regra axe agregados em 6 famílias; diferenças de contagem de foco pelo critério; SCA, p75 CWV e leitores de tela não executados.
- Code source examinado por SHA, `src/main.js`, `src/pages/render.js`, `catalog.js`, `routes.js`, Grade/Workflow/Auditoria, `legacy-theme.js`, CSS, configs e documentação acadêmica. Nomes reais de docentes nunca foram reproduzidos nos relatórios P0.

## CP0-03 — Confronto e proposta

- Todos 44 GUX Grok e 17 GUX ChatGPT vinculados a 36 CFUX primários, checagem automatizada de duplicações/missing no momento da geração da matriz cruzada. Os 60 LUX comparados entre normativo, Grok e ChatGPT; julgamentos P0 revistos e condicionais explícitos.
- Originais em PRs permanecem independentes. Critério: confirmados por fonte/DOM reportado, risco condicional, possível falso positivo, requisito de backend ou decisão de UI.
- Arquitetura A + elementos B sem framework como premissa; backlog dividido R0 e ondas futuras P1–P5; decisões DP-FUX-01…14 aguardam aceite.
- Nenhum artefato de produto corrigido, teste real de browser reexecutado, publicação, edição de método, backend, API ou dados institucionais.

## CP0-04 — Fechamento documental, verificações e próximo ato

- Commit documental inicial: `091dacad6e4f28ee8d93ea35fadb49fe8b428c24` (README, parecer, evidências, arquitetura).
- Commit da matriz CFUX: `7730488803d0965857ce0076c80c5552dd143e43`.
- Commit da matriz LUX: `b4b0ebe74cd6912bd59011be179c7806146799ba`.
- Commit final está no HEAD do PR P0, evitando auto-referência circular de SHA.
- Auditoria final exigida: comparar base e head, garantir **só** arquivos novos em `docs/pareceres/frontend-ux-p0/`; confirmar 44+17 mapeados e 60 LUX, PR draft sem merge.
- Próximo ato: responsável humano revisa e decide o parecer e a política de dados do beta; mandato P1 deve ser separado. Nenhuma escolha P0 transforma proposta em autorização.
