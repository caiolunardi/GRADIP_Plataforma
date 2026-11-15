# Catálogo de componentes e contratos visuais — GRADIP DS V3

**Camada de apresentação:** `v3-shell.css`, `v3-components.css` e `v3-pages.css`. **Comportamento e segurança:** continuam nos módulos P1/P2/P3 (`src/ui/*`, `src/main.js` e renderizadores). O design system **não** cria um segundo componente JS.

## Convenções de ficha

Cada ficha define: **missão**, **variações**, **estado**, **teclado/foco**, **tema/responsividade**, **limite** e **prova obrigatória**. Evidência de CSS não substitui prova do comportamento.

### 1. Shell / cabeçalho / marcas
- **Missão:** a instituição e o público ficam reconhecíveis em toda rota.
- **Contrato:** `renderShell` emite `.app-shell[data-design-system="v3"][data-page-kind]`. Marcas IPUSP/USP, tema e Ajuda mantêm os mesmos assets/atributos/handlers.
- **Estados:** layout lateral vs abas, público aluno/servidor/laboratório, tema Sistema/Claro/Escuro, fonte da prévia.
- **Teclado:** pular conteúdo, foco na navegação e nas ações do header, sem foco oculto no mobile.
- **Responsividade:** rail 258px→232px→barra de navegação horizontal; header pode quebrar linhas sem esconder fonte.
- **Prova:** 320/360/390/480/768/1024/1440, logos em light/dark, zoom 200/400, nenhuma rolagem horizontal da página.

### 2. Sidebar / categorias / modo abas
- **Missão:** refletir tarefas do público com navegação consistente.
- **Contrato:** mesmos `details/summary` nativos para grupos dos servidores, links com `aria-current` e handlers de alternância da P2.
- **Estados:** recolhido, expandido, rota ativa, hover/foco, abas laterais/horizontais.
- **Prova:** teclado sem rato, Open/Close de categoria, retorno da rota, grupo longo no mobile e escolha de navegação preservada.

### 3. PageHeader / orientador de tarefa
- **Missão:** h1 inequívoco, subtítulo útil, contexto e fonte.
- **Variantes:** entrada, formulário, gerenciador, consulta temporal e auditoria.
- **Contrato:** `.page-heading`, `.eyebrow`, `.beta-label`; tipo visual de `m.type`, **não** se usar rótulo de público como autorização.
- **Prova:** h1 único, descrição sem truncar em 320px, labels de dados fictícios e prévia 2027/1 não oficial corretos.

### 4. Panel / Surface / ContextCard
- **Missão:** agrupar informações e controles de uma tarefa.
- **Estados:** normal, orientação, alerta por conteúdo; sem sombra como status.
- **Contrato:** `.panel`, `.panel-head`, `.context-sidebar` e `.wf-card/.aud-panel` especializados.
- **Responsividade:** grid de formulário vira coluna única; painel auxiliar deixa de ser sticky em viewport pequeno.
- **Prova:** zoom/overflow, cabeçalhos, sequência linear de leitura, tema claro/escuro.

### 5. ModuleTile / ActionCard
- **Missão:** escolher um procedimento ou sistema real do catálogo, sem gesto ambíguo.
- **Contrato:** `<a href>` verdadeiro, mesma rota da P3; não converter em botão fake.
- **Estados:** normal, hover, foco e disponibilidade; sem deslocamento visual por hover na V3.
- **Prova:** clique, Enter, link atual, longos títulos, 3→2→1 colunas; contraste de label e foco.

### 6. Metric / Stat
- **Missão:** sintetizar estado ilustrativo sem substituir resultados detalhados.
- **Contrato:** label, valor e contexto; em P3/P3.5, métricas de fixtures sempre indicam que os dados são fictícios.
- **Estados:** padrão, informação e aviso por texto/badge; não anunciar total real de pedidos.
- **Responsividade:** 3→2→1, valor longo não sobrepõe outros cards.
- **Prova:** leitura textual fora do layout, dark, números grandes, zoom.

### 7. Button / Action
- **Missão:** permitir ação contextual com resultado previsível.
- **Variações:** primário, secundário, contorno, compacto, desabilitado.
- **Contrato:** preserva `data-action` e `type="button"` originais. Demo não vira envio real. Altura principal ≥44px.
- **Estados:** normal, hover, foco, ativo, disabled, erro/processing quando a lógica demandar. Desabilitado não depende só de opacidade ilegível.
- **Prova:** teclado, toque, rotulagem, ação simulada vs verdadeira, contraste em ambos temas.

### 8. Tabs / ToggleGroup / Progress
- **Missão:** organizar conteúdo concorrente ou seleção de uma dimensão.
- **Contrato:** Tabs P2 usa `role=tablist/tab/tabpanel`, roving tabindex, `aria-selected`, setas/Home/End. ToggleGroup usa `aria-pressed`: não são componentes equivalentes. Barra de progresso dos formulários continua navegação de seção, não um wizard de envio.
- **Prova:** ArrowLeft/Right, Home/End, Tab/Shift+Tab, tema, overflow horizontal, foco após renderização.

### 9. Field / Form / Validation
- **Missão:** ajudar o estudante a preencher e corrigir sem perder dados.
- **Contrato:** labels permanentes, required, hints e erro associado por `aria-describedby`; validação de demo P2 é local. DirtyGuard impede descarte sem confirmação.
- **Estados:** normal, preenchido, foco, obrigatório, inválido, recuperado, disabled, upload ilustrativo.
- **Prova:** submit vazio, correção, multi-campos, Reset/Cancelar, ausência de envio real, teclado, zoom e leitor de tela.

### 10. TableScroll / Search / EmptyState
- **Missão:** localizar um registro da fixture com confirmação textual do resultado.
- **Contrato:** tabela `<table>`, `<th scope=col>`, caption e região focável nomeada. P3 filtra apenas escopo local com zero resultados, não altera backend.
- **Estados:** carregado, filtro vazio, filtro sem correspondência, erro (distinto do vazio), falta de permissão (quando existir).
- **Responsividade:** rolagem horizontal **dentro da região**, não na página; sem comprimir colunas ilegivelmente.
- **Prova:** teclado com scroll, anúncio do contador, sem linhas fictícias inventadas.

### 11. Notice / Badge / State / Toast
- **Missão:** explicar consequência, proveniência e resultado.
- **Contrato:** cor + texto/ícone, não apenas cor; `Toast` permanece live region montada, usa `textContent`. Erro persistente de formulário não é substituído por alerta transitório.
- **Estados:** informativo, cuidado, sucesso, erro, apenas ilustrativo, não oficial.
- **Prova:** anúncio por leitor de tela, foco, contraste, dark, feedback de API futuro sem confirmação falsa.

### 12. Dialog / Ajuda
- **Missão:** dar detalhes sem perder contexto nem permitir interação com o fundo.
- **Contrato:** Dialog P2 mantém `role=dialog`, label, inert, scroll lock, foco inicial, trap, Escape e retorno; V3 altera **somente a superfície**.
- **Estados:** aberto, fechado, erro de ID/dado ausente.
- **Responsividade:** título e botão fechar sem corte no celular; conteúdo com scroll interno.
- **Prova:** Tab e Shift+Tab, fundo inerte, Escape/fechar/click fora conforme contrato P2 e modal de Grade.

### 13. Grade / Agenda / WeekGrid / Heatmap
- **Missão:** comparar ofertas e consultar a aula corretamente.
- **Contrato:** não altera cálculo de posição, filtragem, estado da referência, dados do snapshot nem modais. `data-page-kind=timetable` escolhe tratamento visual. Agenda expõe texto completo; Semana mantém dimensões temporais.
- **Estados:** período, semestre, dia, natureza, visão Semana/Agenda/Calor, vazio e não oficial.
- **Prova:** mobile/zoom 200–400, seleção por teclado, fonte 2027/1, existência de textos longos; contraste contextual de tipos de disciplina.

### 14. Workflow / Auditoria
- **Missão:** etapas e rastreabilidade administrativa compreensíveis.
- **Contrato:** `.wf-*` e `.aud-*` retêm todos os handlers, status/validação e identificação de eventos. V3 unifica superfícies e ritmo, reduz gradientes decorativos.
- **Prova:** pesquisa de secretaria, erro docente, estado vazio, ratificação simulada, filtro e detalhe de auditoria, contraste em chip/status, 320–1440.

## Governança da reutilização
Novos componentes devem consultar esta lista e os contratos P2 antes de nascer. Se a mesma função aparecer em dois módulos, priorizar o componente compartilhado; divergência só com justificativa de tarefa. V3 não muda as permissões do backend: ocultar UI não autoriza operação.

**A conclusão desses contratos é documental e de código.** Os gates de teclado/AT/browser continuam em `GATES_QA_E_ROLLBACK.md` e devem ter evidência explícita.
