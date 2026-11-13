# P3 — Decisões e achados CFUX/LUX

Parecer fonte: docs/pareceres/frontend-ux-p0/BACKLOG_PRIORIZADO.md e MATRIZ_CRUZADA_CFUX.md na branch chatgpt/p0-parecer-consolidado-frontend-ux-20261113, PR #4. Norma Lunaris DEV LUX: Context@1bf1b6b9. Os códigos de CFUX são rastreadores de problemas do produto; não são certificação da norma.

| Achado | Enquadramento P0/LUX | Situação P3 | Decisão justificada / prova |
|---|---|---|---|
| CFUX-028 | Títulos redundantes — LUX-090/101 | CORRIGIDO EM CÓDIGO | Grade, Auditoria e etapas da Grade têm h2 contextual; 20 renderizadores exercitados |
| CFUX-029 | Grade truncamento/viewport — LUX-035/063 | PARCIAL | Agenda não oculta códigos/departamentos, modo padrão adaptável respeita escolha manual; visão semanal mantém posições fixas e leitura completa via modal. Exige zoom 200/400 |
| CFUX-026 | Ícones e favicon — LUX-021/090 | CORRIGIDO EM CÓDIGO | Quatro ícones com paths próprios e favicon GRADIP local; conferir bundle e tema no browser |
| CFUX-022 | URL inválida e estado — LUX-041/044 | PARCIAL | Link/rota inválido direciona ao público permitido com aviso; filtros efêmeros não entram na URL por ora (evitar estado pessoal sensível) |
| CFUX-020 | Filtros no-op — LUX-004/093 | AMPLIADO | Pessoas, Gerenciadores, Estrutura e Servidores têm busca/faceta real, zero resultados, sem cross-filter. Só dados da fixture |
| CFUX-027 | Efeitos de glow/gradiente | NÃO ALTERADO | Parecer reclassificou como decisão de identidade, não falha automática WCAG; aguardar decisão humana |
| CFUX-033 | Repaint e três vistas Grade — LUX-070/071 | NÃO OTIMIZADO | Parecer não mediu custo significativo; benchmark 52/500/5000 fixtures antes de reescrever algoritmos |
| CFUX-017 | Bundles compartilhados — LUX-071 | NÃO OTIMIZADO | Não dividir por audiência sem orçamento/baseline real; manter builds dos dois portais |
| CFUX-034 | Confirmar/desfazer operações simuladas | FORA DE ESCOPO | Ações ainda apenas demonstrativas; prevenção transacional cabe à implementação de backend |
| CFUX-036 | CSS em cascata — LUX-021 | LIMITADO | Folha pages-p3.css importada após P2, preservando tokens e estilos preexistentes; verificar regressão visual em P4 |
| CFUX-025 | Descobribilidade mobile — LUX-040/041 | PENDENTE | Ainda depende de avaliação humana em 320/390 e com foco/zoom |
| CFUX-014 | CSP/HTTP headers | PENDENTE | Requer decisão operacional do Worker, separada desta adequação visual |
| CFUX-018 | Build determinístico/manifests | PENDENTE | Não há prova de npm ci/lockfile; manter no backlog de governança |

**Critério de encerramento:** apenas código corrigido não dá status “WCAG aprovado”. P4 prevê Playwright+axe, reflow e leitor de tela. Nenhum merge/Cloudflare pode ser inferido desta matriz.
