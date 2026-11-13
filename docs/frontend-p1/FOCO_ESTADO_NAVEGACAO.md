# Contratos de foco, estado, navegação e erros

## 1. Ciclo de render da mesma rota

Antes de `content.innerHTML`, `captureFocus(content)` registra ID quando existe; em seguida, pares de `data-grade-*`, `data-audit-*`, `data-wf-action`, `data-tab`, `data-action`, `name`, `data-id` e, por último, posição entre controles focáveis. Não se transforma atributo arbitrário em seletor CSS com interpolação. Também armazena posição de cursor de input de texto quando o tipo suporta. Após renderizar com `renderSafely`, `restoreFocus` tenta o elemento equivalente, `focus({preventScroll:true})`, restaura cursor; se falhou por render, foca main. **Não garante substituto lógico de todos os controles que desaparecem**; remoção de linha e alteração de abas podem exigir regra específica em P2.

Teste obrigatório: usuário de teclado que altera semestre, dia, visão, filtro, tab ou detalhe da Auditoria não retorna a BODY sem destino deliberado. No caso de controle removido, o componente deve documentar próximo/anterior/ação de adicionar, em P2.

## 2. Transição de rota

`navigate` canonicaliza hash, reconstrói shell quando o público muda, redefine tab/rows ao trocar rota e chama `applyRouteLifecycle(document,pageTitle(),audience,{moveFocus:true})`. A função atualiza `document.title` com tela + público e foca `main#main-content`, cujo `tabindex=-1` já existia. Na carga inicial aplica título sem roubar foco do skip link. A rolagem vai ao topo na troca, por estratégia atual. Não há restauração exata de scroll pelo histórico e o estado de filtros não é persistido na URL; ambos permanecem decisão/implementação futura.

## 3. Estado

`makePreviewUiState` centraliza a forma de `view, audience, fixedAudience, tab, modal, navMode, rows, grade, workflow, audit`. O objeto continua mutável por design do protótipo, sem stores reativos. Tema e `navMode` usam `localStorage` somente para preferências; nem identidade nem dados de formulário são persistidos. A P1 adiciona sincronia do `select` ao evento `gradipthemechange` já emitido pelo tema legado.

## 4. Erro e recuperação

`renderSafely` retorna `{html,ok}`. Se `renderPage` lançar ou devolver não-string, insere mensagem de alerta e botão "Tentar novamente" em vez de deixar tela antiga com URL nova. O callback de erro não recebe dados do erro, e o console usa texto sanitizado. Se o `renderShell` falhar, permanece main mínimo com a mesma mensagem, sem detalhes de stack. Não é recuperador de todas exceções event handler ou promessa de isolamento total entre módulos; P2/P3 deverão ampliar com cenários de erro conforme risco.

## 5. Limites

- Diálogo ainda permite foco escapar e precisa de `Dialog` em P2.
- Tabbar ainda não implementa APG e precisa de `Tabs`/seletor apropriado em P2.
- Dados digitados em formulário são descartados ao navegar; P2 decide confirmação/dirty guard, sem colocar PII em URL/localStorage.
- Não interceptar URL para permissão; `resolveRoute` continua visual e é proibido tratar como autenticação.
- Preferências de grade (Semana/Agenda) não mudam forçadamente durante resize: preservar escolha do usuário é um comportamento válido até UX decidir.
