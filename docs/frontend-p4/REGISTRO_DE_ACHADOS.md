# P4 — Registro de achados e remediações

Não inventar violações WCAG sem medição, nem interpretar a aprovação estética da V3 como prova de acessibilidade integral.

| ID | Achado | Evidência de código | Classificação | Correção | Prova faltante |
|---|---|---|---|---|---|
| P4-001 | Arquétipo da V3 permanecia com tipo da tela anterior na navegação SPA entre rotas da mesma audiência | `renderShell` atribuía `data-page-kind` uma vez em init; `paintPage` atualizava h1, source e nav, mas não atributo | Média, possível incoerência visual transversal | `pageKindFor` compartilhado para render inicial e repaint; `paintPage` atualiza o dataset | P4-S02 e matriz navegador |
| P4-002 | Excluir linha repetível removia o botão focado, sem destino explícito | `src/main.js` `remove-row` fazia `element.remove()` apenas | Média, CFUX-030/001 | `focusAfterRemovingRow` retorna foco a campo vizinho ou Adicionar | P4-S06 e teclado/AT |
| P4-003 | Navegar na barra de etapas só rolava o documento, sem anunciar o H2 da seção de destino | `scroll-section` chamava `scrollIntoView` sem foco | Média, CFUX-030 | `focusFormSection` foca H2 e respeita reduced motion | P4-S07 e NVDA |
| P4-004 | Testes completos de acessibilidade não estavam reprodutíveis automaticamente | Projeto tinha apenas `node --test` e roteiros manuais; sem browser/axe versionados | Alta para homologação, não defeito direto do produto | Harness Playwright 1.65.0 e axe 4.14.0, 266 cenários, 13 jornadas | Rodar em Chromium e atribuir severidade às falhas |
| P4-005 | Falta de lockfile impede build totalmente determinístico | `package.json` possuía dependências com intervalos e não há lockfile produzido por npm real | Média, CFUX-018 | Versões diretas do harness fixadas; lockfile REAL permanece pendente | `npm ci` só após gerar e revisar lockfile legítimo |
| P4-006 | Dados do snapshot 2027/1 podem conter nomes docentes em beta acessível publicamente | P0 CFUX-015 confirmou fonte de publicação datada; P4 não fez nova extração/sanitização | Alta de governança, não autoriza divulgação | Nenhuma alteração nesta P4; revisão institucional separada | decisão formal de autoridade competente |

**Cuidado:** P4-001/002/003 foram identificados em revisão estática, não em reprodução com leitor de tela. Os contratos unitários foram exercitados em V8 isolado (12/12), ainda não em `npm test` sobre checkout real. Os resultados das futuras execuções Playwright devem acrescentar linhas com sintoma/rota/tema/largura/SHA e evidência, **não** substituir estes achados.

## Não declarados como achado

- Sombra/glow e elemento decorativo por si só **não** comprovam falha WCAG (CFUX-027).
- 52/500/5000 do microbenchmark de DOM não provam custo do renderizador acadêmico da Grade (CFUX-033).
- Falha de ação administrativa real não é bug de prévia sem operação (CFUX-034).
- Acessibilidade real e performance p75 não são inferidas de screenshots bonitas.
