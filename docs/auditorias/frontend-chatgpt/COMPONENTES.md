# E — Auditoria por componente e padrão reutilizado

**Base:** `GRADIP_Plataforma@4ed21cf52095328140bd15440bcf4f613a2c1de6`. O inventário [C-01…C-35](INVENTARIO_COMPONENTES.md) discrimina arquivo, consumidor, contrato, estado, dependência, semântica, riscos e LUX. Aqui estão as avaliações **comportamentais/arquiteturais** individuais. `FONTE` = código inspecionado; `VM` = função de renderização exercitada sem navegador; `BROWSER_PENDENTE` = resultado dependente de DOM, CSS computado, viewport ou tecnologia assistiva.

| ID | Teste e veredito limitado | Lacuna / risco | Critérios sugeridos para o contrato |
|---|---|---|---|
| C-01 Shell | FONTE+VM: único shell para 2 públicos, main e skip link | GUX-003: troca de rota não anuncia destino nem move foco | `mount/update/unmount`, landmark, título, foco após troca, histórico |
| C-02 Cabeçalho | FONTE: variantes IPUSP/USP para dark/light, src relativo | contraste visual, zoom, logos em mobile BROWSER_PENDENTE | `audience,title,theme`, alt não redundante, reflow |
| C-03 Sidebar | FONTE: links, aria-current, grupos por público | foco após click depende de GUX-003 | seleção semântica persistida por rota, hover/foco/scroll |
| C-04 Accordion | FONTE: `details/summary` nativo + `name` único | não inferir foco/área de toque sem browser | `open` controlado ou nativo, persistência e teclado |
| C-05 Modo abas do shell | FONTE: alterna `data-nav-mode`, persiste no storage | composição visual não possui contrato isolado | mesmos destinos em ambos modos, região rolável, foco da troca |
| C-06 Rodapé/beta | FONTE+VM: avisos explícitos de prévia | conteúdo em acessibilidade de tela inteira não ensaiado | distinguir visual e operação institucional |
| C-07 Tema | FONTE: system/light/dark e localStorage validado, media change | GUX-015: controle exibido não recebe sync de outra aba | preferência/tema resolvido; evento refletido no select |
| C-08 Botões | FONTE: nativos, variam tipo/ação, grupos múltiplos | GUX-007: `extra` concatena HTML; estados de loading/disabled não contratados | action/label/attrs tipados, busy/desabilitado, testabilidade |
| C-09 Ícones | FONTE: SVG inline via duas tabelas | `aria-hidden` e títulos precisam ser verificados por variante | ícone decorativo não poluir leitor; sem dependência de texto |
| C-10 Campos comuns | FONTE+VM: label presente e 5 tipos HTML | GUX-005: sem required semântico; erros não associados | name/id/required/aria-describedby/invalid/value, teclado e autofill |
| C-11 Declaração | FONTE: checkbox aninhado a label, bom ponto de partida | obrigatoriedade marcada só por asterisco | role nativo, required, mensagem de erro e foco |
| C-12 Upload | FONTE: input type=file sem envio | risco de usuário real selecionar arquivo em página pública; aviso existe | desabilitar/descartar, clear, instruções de segurança |
| C-13 Etapas formulário | FONTE: botões fazem scroll para seções | GUX-017: smooth explícito sem consultar reduce-motion; não são wizard | `scrollIntoView` seguro, foco/semântica, etapa observável |
| C-14 Cards/painéis | FONTE+VM: helper compõe título, ações, corpo | `body` e `actions` strings HTML; duplicações GUX-007 | slots seguros, heading level, CTA principal sem ambiguidades |
| C-15 Badges/métricas | FONTE: status com texto, não só cor | chips especializados por domínio podem divergir, contrastes pendentes | estado textual, cores semânticas e temas/contraste verificados |
| C-16 Tabelas | FONTE: `thead/th`, wrapper overflow-x | table helper sem caption/scope; reflow 320/zoom pendente | caption, scope, ordenação/filtro e vazio; scroll acessível |
| C-17 Filtros | FONTE: `data-filter` delegado e entradas com labels | GUX-009: tabelas de gerente perdem indicação sem resultado | total, clear, sem resultado, aria-live proporcional, cancelamento |
| C-18 Tabbar gerencial | FONTE+VM: role tablist/tab e aria-selected | GUX-002: sem painel vinculado e sem setas/roving | APG tabs, tabindex, aria-controls, arrows/Home/End |
| C-19 Modal genérico | FONTE: dialog semântico, foco inicial/retorno, Escape | GUX-001: Tab pode sair da janela; fundo não se torna inerte | modal true com trap, inert, scroll lock, retorno, nested/modal lifecycle |
| C-20 Toast | FONTE: role=status/live=polite, aviso não bloqueante | GUX-014: erro de campo não deve depender de toast fugaz | live region apropriada, durabilidade do erro, assertivas sem falsas gravações |
| C-21 Estado vazio | FONTE+VM: grade/auditoria explícitos, pessoas com estado | GUX-008/009/016: diferenças inconsistentes entre módulos | distinguir base vazia, filtro sem resultado e erro/permissão |
| C-22 Grade filtros | FONTE+VM: buttons pressed/ref, tipo/dia/semestre | GUX-004: replace completo pode apagar foco; prova browser pendente | preserve focus/scroll/selection, resultado e anúncio |
| C-23 Semana/agenda | FONTE+VM: dois formatos para visualização | agenda mobile presumida pelo matchMedia inicial, dinâmica não testada | mesmos dados em ambas; leitura linear e viewport narrow |
| C-24 Heatmap principal | FONTE+VM: `table` com caption e th scope | custo ao filtrar 52 registros, interação teclado pendente | números/descrição textual, selected announce, tabela legível |
| C-25 Modal da disciplina | FONTE+VM: found/não encontrado, atributos de dialog | compartilha falta de focus trap GUX-001; semântica específica diferente | heading/id, fallback, foco, tempo, origem dados |
| C-26 Etapas colaborativas | FONTE+VM: 4 links com aria-current | foco SPA e retorno entre papéis não tratados | preservar contexto e explicitar autorização futura |
| C-27 Ficha docente | FONTE+VM: labels, formulário, validações e feedback de simulação | GUX-006/014: rascunho digitado não salvo se trocar antes de acionar, erro no toast | dirty state, erro por campo, undo, validação, limites |
| C-28 Conferência | FONTE+VM: status/lista/checks e 2 ações simuladas | negócio real de ratificação ainda não modelado; correto para preview | ações com resultado/autoridade distintos e confirmação futura |
| C-29 Mini-grade | FONTE+VM: quadro compacto e title | ausência de alternativa de navegação/descrição para combinação densa pendente | tabela/lista equivalente para leitor de tela |
| C-30 Heatmap colaborativo | FONTE+VM: células `div` com title e contagens | sem `table`, caption ou rótulos associados por célula; sem leitor de tela ensaiado | grade semântica ou resumo equivalente acessível |
| C-31 Tabela secretaria | FONTE+VM: grupos teóricas/práticas e busca local | GUX-016: nenhum estado vazio ao filtrar a última linha | resumo contagem, ausência e limpeza do filtro |
| C-32 Consolidação | FONTE+VM: cards + tabela de departamentos | ações futuras reais exigirão estados busy/erro/rollback | validação de confirmação no backend, não nesta prévia |
| C-33 Auditoria | FONTE+VM: 14 eventos, filtros, detalhe e ausência | GUX-012: repaint completo por tecla | debounce quando medido, render seletivo, foco e posição |
| C-34 Detalhes antes/depois | FONTE+VM: `dl`, labels, notas sem valores pessoais | seleção fallback automática pode mudar contextos após filtro | seleção anunciada e robustez sem evento |
| C-35 Gráficos de barras | FONTE+VM: contagem textual além da barra visual | contraste e proporção no zoom sem teste | interpretação textual preservada, evitar cor única |

## Prioridades transversais

Os **quatro contratos globais** de maior reutilização são: diálogo (C-19), abas (C-18), campos e erro (C-10/11/20) e estado de atualização da página (C-01/17/21/22/33). O problema não é o elemento HTML em string por si só; é a ausência de garantias verificáveis de eventos, estado, foco e escape ao multiplicar usos.

**Não generalizar por aparência:** C-24 heatmap de concentração acadêmica, C-30 heatmap de fluxo, C-29 mini-grade, C-34 diff de auditoria têm finalidades distintas. A extração comum, caso aprovada, deve compartilhar apenas primitivas comprovadamente equivalentes.

## Cobertura e resultados

- **35/35** entradas analisadas estaticamente, registradas com componentes consumidores no inventário.
- **0/35** componentes submetidos a teclado/leitor de tela/axe em navegador.
- Escopo de variações de disabled/loading/sucesso/erro só pode ser exigido quando operação existe; os componentes futuros deverão registrar `NAO_IMPLEMENTADO` vs `INAPLICAVEL_PREVIA`.
- O design system local especifica tema, receituário de botões e modal; norma LUX exige engenharia/contratos e provas. Não confundir os dois.
