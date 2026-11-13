# O — Checkpoints e cadeia de custódia (auditoria independente ChatGPT)

## CP-01 — 13/11/2026 — preflight e fontes
- `main` = `4ed21cf52095328140bd15440bcf4f613a2c1de6`, árvore recursiva não truncada; base congelada, sem leitura de propostas SQL.
- Norma `Context@1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c`; METHOD, ENGINEERING_BASELINE, PROVENANCE e LIFECYCLE examinados; design system legado, receitas e tema examinados.
- Colisão de namespace com auditor Grok em `grok/auditoria-frontend-ux`: criada `chatgpt/auditoria-frontend-ux`. Foi visto incidentalmente somente o início de um checkpoint operacional CP-00, sem leitura de achados/parecer; cegamento completo não pode ser alegado.
- Código de produção: 18 arquivos em `src` (11 JS e 7 CSS). 20 entradas de rota (1 geral, 7 aluno, 12 servidor). Quatro assets SVG institucionais.
- Portais públicos não acessíveis no browser/ambiente da sessão; testes visuais/axe pendentes.

## CP-02 — 13/11/2026 — inspeção e ensaio de funções
- Funções reais de 9 módulos JS obtidos por API GitHub, transformadas superficialmente de ESM para executar em isolate V8 sem DOM/rede.
- Série inicial T-01…T-15: 14 satisfações, T13 inválido por pré-condição do harness; reprodução dirigida T13-R na tabela da Secretaria localizou saída HTML não escapada quando ID artificial foi injetado em memória.
- GUX-001…GUX-017 formulados com 18 campos obrigatórios, severidade, norma, linha, reprodução, hipótese/certeza e aceite.
- Observações positivas: roteamento com fallback, tema/tokens comuns, SVGs, delegação de eventos, 52 disciplinas em cenário 2027/1 para filtro completo, 14 eventos fictícios, vários escapers.
- Limites: zero builds no checkout, zero screenshots, zero navegação, zero axe/Lighthouse, zero testes reais de viewport, teclado, screen reader, CWV e backend.

## CP-03 — 13/11/2026 — documentação versionada e verificação
- Commit documental 1: `0f46dd5e72f56e1cc7eb8cc94963ab60a74d5e7c` (índice, executivo, mapa, inventário, matriz LUX, checkpoints).
- Commit documental 2: `d82a407ca93a587f6077289356bec5a73cb3ce7b` (componentes, páginas, jornadas, acessibilidade, desempenho, segurança).
- Commit final: referenciado por HEAD do PR ao invés de auto-inserir SHA no conteúdo do próprio commit.
- Todos documentos pertencem exclusivamente a `docs/auditorias/frontend-chatgpt/`; nenhuma alteração de código produtivo ou norma.
- Para comparação adversarial, manter Grok e ChatGPT separadas até parecer humano; não presumir que Grok fez testes que este auditor não realizou.

## Reprodução em checkout autorizado

```bash
git checkout 4ed21cf52095328140bd15440bcf4f613a2c1de6
# Ler baseline primeiro. No branch de auditoria:
git checkout chatgpt/auditoria-frontend-ux
node docs/auditorias/frontend-chatgpt/probe.mjs
# Sugestão de testes futuros, NAO EXECUTADOS nesta rodada:
npm install --package-lock=false --no-audit --no-fund
npm run build:aluno
npm run build:servidores
```

`probe.mjs` é read-only e não toca rede/produção; foi elaborado a partir do harness isolado executado, mas a versão Node no checkout não foi executada nesta sessão. Testes de viewport/axe são complementares e imprescindíveis.

## Matriz final de conclusão

| Eixo | Cobertura comprovada | Limite |
|---|---|---|
| Arquivos relevantes `src` | 18/18 em árvore, inspeção de JS/CSS com profundidade variável | não é análise dinâmica de todos os fluxos |
| Componentes/padrões | 35/35 identificados e analisados por fonte | 0/35 com testes reais de teclado/axe |
| Rotas de catálogo | 20/20 saída HTML em isolate | 0/20 navegadas em browser |
| LUX | 60/60 classificados na matriz | 0 certificados integralmente |
| Jornadas | 2 roteiros documentados e funções exercitadas | 0/2 ponta a ponta real |
| Testes de função | 14 PASS inicial, 1 inválido, T13-R dirigido | sem DOM; reprodutor Node não executado |
| Testes UI automatizados/manuais | 0 | falta infraestrutura browser acessível |
| Evidência de achados | 17 fichas GUX com fonte e reprodução teórica/VM | PROVÁVEL e NÃO VERIFICÁVEL continuam pendentes |
| Arquitetura | caminhos A/B/C comparados | B recomendação condicional, sem autorização para implementar |
| Segurança | sink de string em input sintético | não se alegou XSS remoto/exploração |
| Deploy, banco, dados reais | nenhum | expressamente proibidos |
