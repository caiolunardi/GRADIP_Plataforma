# A — Relatório executivo e veredito

**Auditoria independente de engenharia frontend, arquitetura de componentes e UX do GRADIP** · Executor: Grok Bot · Rodada `GRADIP-AUD-UX-GROK-20261113` · 13/11/2026 (BRT)
SHA auditado: `4ed21cf52095328140bd15440bcf4f613a2c1de6` (main) · Norma: Lunaris DEV LUX v1.0 (Context @ `1bf1b6b`) · Design system: Sistemas_IPUSP_GoogleScript @ `a08959c`.

> Este documento é **autochecagem de executor**. Não é revisão independente, aceite, homologação nem declaração de conformidade WCAG (LUX-113). Nenhum arquivo do produto foi alterado.

## Veredito em linguagem simples

O GRADIP é um protótipo visual **bem construído no que se vê**: tema claro/escuro fiel ao design system, layout que se adapta de 320 a 1440 px sem quebrar, zoom de 400% sem perda, carregamento rápido (≈ 1,1 s em celular simulado) e mensagens honestas de que nada é gravado. **O que falta é o "comportamento por baixo"**: quem usa teclado ou leitor de tela perde o lugar a cada clique, o modal não prende o foco, a página não muda de título, alguns textos têm pouco contraste, e os formulários não dizem o que é obrigatório nem mostram erros. Esses problemas vêm de **poucas causas comuns** — faltam peças compartilhadas (diálogo, abas, mensagens, tabela, campo) e uma regra única de renderização segura — e não da tecnologia escolhida.

**Caminho preferido: A — evolução incremental (Vite, JavaScript e CSS), com dois elementos de B adotados por gatilho (tipagem gradual por JSDoc desde já; reorganização maior/biblioteca leve só se medido necessário), sem migrar de framework (C).** Criar uma pequena camada de componentes com contrato e testes, corrigir na causa e migrar tela a tela.

## Números

- **44 achados** (GUX-001 a GUX-044): 0 críticos · 8 altos · 17 médios · 19 baixos. **43 CONFIRMADOS**, 1 PROVÁVEL (anúncio do toast; depende de leitor de tela).
- **594 verificações automatizadas** registradas (326 execuções axe por rota/estado, 35 de teclado, 76 de zoom/espaçamento/alvos, 14 Lighthouse, 22 de interação, 11 de contrato, 27 + 66 passos de jornada, 9 pontuais e 8 de arquitetura). As 22 jornadas literais da seção 9 foram todas exercitadas.
- Matriz LUX (60 requisitos): 24 não conformes, 21 parciais, 6 conformes na amostra, 2 indeterminados, 2 não aplicáveis, 5 aplicados ao método.

## Os achados principais

| # | Achado | Severidade |
|---|---|---|
| 1 | GUX-001 — o foco vai para o topo da página depois de quase toda interação (abas, grade, fluxo, auditoria) | alta |
| 2 | GUX-013 — vários pontos montam HTML com dados sem escapar; inofensivo hoje (dados fixos), XSS em potencial quando o backend chegar | alta |
| 3 | GUX-002 — diálogo sem contenção de foco, sem fundo inerte e com rolagem do fundo | alta |
| 4 | GUX-003 — a troca de página não muda o título nem é anunciada | alta |
| 5 | GUX-005 — formulários sem obrigatoriedade programática, dicas soltas, "envio" vazio parece concluído | alta |
| 6 | GUX-009 — contraste abaixo de 4,5:1 em grade, fluxo e auditoria (3,45 a 4,47) | alta |
| 7 | GUX-011 / GUX-012 — nomes acessíveis ≠ texto visível; tabelas roláveis inacessíveis por teclado | alta |
| 8 | GUX-017 — o selo "Dados fictícios"/"Prévia 2027/1" mostra a informação errada e some no celular | média |
| 9 | GUX-016 — nomes reais de docentes nos betas públicos, contrariando a política escrita do próprio projeto (decisão humana) | média |
| 10 | GUX-014 / GUX-020 — quatro cópias de escape, helpers com contratos opostos, zero testes e zero CI | média |

## O que preservar

Tokens e tema (claro/escuro/sistema, persistência e sincronização), skip link, foco visível de 3 px, ESC e retorno de foco do modal, região rolável nomeada da grade semanal, agenda como alternativa móvel, reflow sem overflow, mensagens honestas ("nenhum pedido foi enviado"), escape correto nas entradas digitadas, bundle pequeno sem terceiros.

## Componentes a corrigir

Diálogo (CMP-07), Abas/alternadores (CMP-12/21/25), Toast (CMP-06), Tabela rolável (CMP-13), Campo e Formulário (CMP-15/16), Filtro (CMP-18), Card de aula (CMP-19), helpers `button`/`panel`/`card` (CMP-08/10/23), chip de dados (CMP-03).

## Estrutural × local

- **Estruturais** (uma correção resolve vários): foco pós-render e pós-rota (GUX-001/003), primitivas compartilhadas (GUX-002/004/008/012/022), renderização com escape por padrão (GUX-013/014), limite de erro no render (GUX-041), CSS por camadas e tokens (GUX-044), testes e CI (GUX-020), lockfile (GUX-019).
- **Locais**: contraste (GUX-009/010), nomes acessíveis (GUX-011), títulos (GUX-029), ícones (GUX-027), favicon (GUX-035), movimento reduzido em script (GUX-039), linhas repetíveis (GUX-033), seletor de tema (GUX-024).

## Recomendações com e sem evidência

- **Com evidência executada:** todas as correções de GUX-001 a GUX-044 têm reprodução registrada (N, scripts).
- **Sem prova ainda (hipóteses de projeto):** que o caminho A custa menos que B/C (estimativa qualitativa, sem protótipo); que GUX-008 afeta leitores de tela reais; o impacto de UX de GUX-026/029 (sem teste com usuários); que o desempenho continuará bom com dados reais (sem medição de campo).

## O que espera o backend (requisitos, não defeitos)

Autorização por perfil no servidor (GUX-018), idempotência e trava de envio (LUX-055, GUX-007), rascunhos persistentes com política de privacidade (GUX-006), confirmação/desfazer de decisões reais (GUX-040), estados de carregamento e erro de rede (LUX-072), validação autoritativa.

## Por que o caminho A

Nenhum achado é causado pela falta de framework; desempenho está folgado; o código tem 1.250 linhas de JS; o design system já é seguido nos tokens. A ataca as causas com dependências zero, PRs pequenos e reversíveis, e prepara as primitivas para o backend. Correções pontuais sem contratos são insuficientes: o próprio código já tem restauração de foco em dois lugares e quatro cópias corretas de escape, e mesmo assim restam 16 perdas de foco nas jornadas e 13 interpolações sem escape. B acrescenta tipagem (adotada cedo, por JSDoc) e reorganização/biblioteca leve (só por gatilho medido). C custaria uma reescrita para resolver de graça apenas escape e reconciliação, que A resolve com `html` e a etapa pós-render. Ver K para os 12 critérios da seção 13.

## Próxima sequência sugerida (para decisão humana)

1. Decidir GUX-016 (dados reais no beta) e GUX-028 (estilo da grade).
2. Onda 1: `html`/`esc` únicos + etapa pós-render/pós-rota + limite de erro + harness em CI + lockfile + `@ts-check` nos contratos.
3. Onda 2: primitivas Dialog, Tabs/ToggleGroup, Toast, TableScroll, Field, FilterableList; migrar telas.
4. Onda 3: acabamento local; reauditar com leitores de tela e usuários.
