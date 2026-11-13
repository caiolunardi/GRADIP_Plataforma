# Auditoria independente de frontend, componentes e UX — GRADIP (Grok Bot)

Rodada `GRADIP-AUD-UX-GROK-20261113` · SHA auditado `4ed21cf52095328140bd15440bcf4f613a2c1de6` · Branch `grok/auditoria-frontend-ux` · Norma Lunaris DEV LUX v1.0 (Context @ `1bf1b6b`).

**Somente documentação.** Nenhum arquivo de `src/`, `public/`, `package.json`, design system, norma, Cloudflare, Workers, banco ou Apps Script foi alterado. Nenhum dado institucional real foi usado nas evidências. Isto é autochecagem do executor; não é homologação nem declaração de conformidade WCAG.

## Índice (entregáveis A–O)

| | Documento | Conteúdo |
|---|---|---|
| A | [A-RELATORIO-EXECUTIVO.md](A-RELATORIO-EXECUTIVO.md) | Veredito em linguagem simples, achados principais, caminho recomendado |
| B | [B-MAPA-ARQUITETURA.md](B-MAPA-ARQUITETURA.md) | Stack, grafo de dependências, os 20 pontos da seção 5 |
| C | [C-INVENTARIO-COMPONENTES.md](C-INVENTARIO-COMPONENTES.md) | 27 componentes, fontes, consumidores, duplicações |
| D | [D-MATRIZ-LUX.md](D-MATRIZ-LUX.md) | 60 requisitos LUX: testado / inspeção / não testado / N/A |
| E | [E-AUDITORIA-COMPONENTES.md](E-AUDITORIA-COMPONENTES.md) | Avaliação por componente |
| F | [F-AUDITORIA-PAGINAS.md](F-AUDITORIA-PAGINAS.md) | 19 rotas + início do laboratório |
| G | [G-JORNADAS.md](G-JORNADAS.md) | As 22 jornadas da seção 9 (10 aluno, 12 servidores) + 6 ponta a ponta |
| H | [H-ACESSIBILIDADE-RESPONSIVIDADE.md](H-ACESSIBILIDADE-RESPONSIVIDADE.md) | Larguras, zoom, teclado, temas, movimento, contraste |
| I | [I-DESEMPENHO.md](I-DESEMPENHO.md) | Lighthouse, Event Timing, DOM, bundle (laboratório) |
| J | [J-SEGURANCA.md](J-SEGURANCA.md) | Renderização, storage, bundle, cabeçalhos |
| K | [K-ALTERNATIVAS.md](K-ALTERNATIVAS.md) | Caminhos A/B/C da seção 13 × 12 critérios e recomendação |
| L | [L-BACKLOG.md](L-BACKLOG.md) | 44 itens priorizados em 3 ondas |
| M | [M-PROPOSTAS-NORMA.md](M-PROPOSTAS-NORMA.md) | Lacunas A/B/C e redações sugeridas |
| N | [N-EVIDENCIAS-LIMITACOES.md](N-EVIDENCIAS-LIMITACOES.md) | Ambiente, contagens, NAO_EXECUTADO, reprodução |
| O | este arquivo + [CHECKPOINTS.md](CHECKPOINTS.md) | Índice, checkpoints, reprodução |
| — | [ACHADOS.md](ACHADOS.md) | 44 achados GUX com os 18 campos |

## Critérios de conclusão (seção 18), reportados separadamente

**Documentação completa não é o mesmo que teste completo.**

1. **Cobertura**
   - Arquivos relevantes: 26 de 26 lidos (18 em `src/`, 4 SVG de `public/`, `index.html`, `package.json`, 2 `wrangler*.jsonc`), além de docs de contexto, norma e design system.
   - Componentes: 27 inventariados (C), 23 avaliados individualmente (E); 4 cobertos só pelos transversais.
   - Rotas: 19 de 19 (7 aluno + 12 servidores) em 7 larguras × 2 temas, mais o início do laboratório.
   - Requisitos LUX: 60 de 60 classificados; 58 aplicáveis; 54 verificados por execução ou inspeção; 1 não testado (LUX-105).
2. **Jornadas exercitadas:** as 22 da seção 9 (10 aluno, 12 servidores), todas por teclado e passo a passo (script 10, 66 passos), mais 6 jornadas ponta a ponta (08). Todas concluídas; 16 perdas de foco após ativação.
3. **Testes automatizados:** 594 verificações/execuções reais (N §2). **Manuais:** revisão de 16 capturas, conferência de foco em K02, 10 cálculos de contraste, leitura de código. **Com pessoas:** nenhum.
4. **Lacunas e bloqueios:** leitores de tela, Firefox/Safari, dispositivos reais, campo, usuários, autofill, forced-colors — NAO_EXECUTADO (N §5). Nenhum bloqueio de acesso.
5. **Achados com evidência reproduzível:** 43 de 44 CONFIRMADOS com script/arquivo de evidência; 1 PROVÁVEL (GUX-008).
6. **Limitações de navegador/infraestrutura:** só Chromium 158 headless e Chrome 156; servidor local; beta do aluno publicado de build anterior (GUX-037).
7. **Recomendações ainda sem prova:** custo relativo A × B × C; impacto real de GUX-008 e de GUX-026/029; desempenho com dados reais.

## Reprodução rápida

Ver [N §7](N-EVIDENCIAS-LIMITACOES.md#7-reprodução). Scripts em `scripts/`; evidências em `evidencias/`. As ferramentas ficam fora do repositório; nenhum lockfile ou `package.json` do produto é alterado.
