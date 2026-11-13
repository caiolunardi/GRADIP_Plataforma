# A — Parecer executivo técnico, escopo restrito

## Veredito
**Arquitetura promissora para um protótipo, ainda NÃO demonstrada como base sustentável de uma plataforma institucional em larga escala.** Não há justificativa para uma reescrita imediata em framework. Há justificativa para impor contratos de componentes, preservação de foco/estado e testes antes de conectar dados reais.

### O que preservar
1. Um único catálogo de 20 entradas e perfis de apresentação explícitos (`src/modules/catalog.js`), dois builds com modos distintos e roteamento central (`routes.js`).
2. Tema Sistema/Claro/Escuro reaproveitado do GRADIP com tokens semânticos, marcas IPUSP/USP e preferência de sistema (`legacy-theme.js/css`); comportamento sem backend.
3. Delegação estável de eventos no `document` em `main.js` em vez de listeners recriados a cada render; `aria-current` e `<details>/<summary>` na sidebar; modalidades semana/agenda e mapa de calor legível em texto.
4. Separação de algoritmos da Grade (`grade-preview.js`), ações em memória do fluxo (`grade-workflow-preview.js`), e filtro da Auditoria (`auditoria-preview.js`). Mensagens deixam claro que o beta não grava/autoriza.
5. Escape textual consistente em várias famílias de dados: `render.js:7`, `grade-preview.js:44`, `auditoria-preview.js:2` e `grade-workflow-preview.js:5`.

### Problemas estruturais com prova de fonte
- `renderShell`/`renderPage` devolvem HTML em strings com helpers sem API tipada e regras heterogêneas; `main.js:35` substitui toda a `.content-body`. Critério: LUX-010/011/020.
- Navegação SPA não gerencia o foco depois de trocar de página; `navigate()` apenas substitui o conteúdo e rola para o topo (`main.js:56-64`). LUX-032.
- Diálogos têm `aria-modal`, foco inicial e retorno, mas não implementam contenção de Tab/Shift+Tab ou inércia do fundo (`main.js:65-77,252-254`); a presença de ARIA não supre interação. LUX-031/032.
- `tabbar` usa `role=tab` sem `aria-controls`/`tabpanel` e não existe tratamento de setas (`render.js:18`, `main.js:207-212`); LUX-031/042.
- A revisão dos gerenciadores fabrica uma linha ilustrativa quando não há registros, em lugar de um estado vazio fiel (`render.js:117-121`); LUX-093.

### Riscos locais/condicionais
- Formulários exibem asteriscos mas não geram `required`; como são prévias sem envio, isto é **falha de semântica do protótipo e contrato futuro**, não ausência indevida de backend (`render.js:79-100`).
- Identificadores internos do fluxo colaborativo são concatenados sem escape em alguns campos HTML (`grade-workflow-preview.js:71-72`); ensaio com ID artificial mostrou saída HTML não escapada. Hoje os IDs vêm de fixtures fixas: **não foi provada exploração do site**. Reavaliar obrigatoriamente antes de dados externos.
- Cada alteração de filtro na Central de Auditoria recria toda a tela (`main.js:213-218`), repondo foco da busca; a corretude do fluxo foi verificada em funções, mas desempenho/experiência real não.
- Aplicação de preferência de tema via evento `storage` não sincroniza o `select` já renderizado em outra aba; risco de discrepância de preferência exibida.

### Condições antes do backend
Definir contratos `DOM/foco/estado`, garantir que IDs de domínio não entrem diretamente em HTML, assegurar semântica/erros dos formulários, desenvolver testes por componente, confirmar autorização somente no backend e executar matriz de acessibilidade/viewport. Não migrar o estado demonstrativo da Grade para gravação com a mesma lógica de confirmação visual.

### Distinção rigorosa de provas
- **20/20 entradas renderizadas** em execução JS isolada; não são 20 páginas navegadas em Chromium.
- **14 verificações por função concluídas**; um ensaio inicialmente falhou por pré-condição do próprio harness e foi substituído por reprodução direcionada, documentada em PROVAS.md.
- **0/7 larguras de viewport efetivamente ensaiadas**, 0 Lighthouse, 0 axe, 0 teclado real, 0 testes com leitores de tela, 0 medições de Core Web Vitals de campo. Não declarar produto conforme WCAG 2.2 AA.

### Orientação
Preferir **B — modularização estrutural ampliada, incremental**, com núcleo A (Vite/JS/CSS) preservado como base e TypeScript/biblioteca leve apenas se o crescimento e os testes justificarem. Alternativa C (React/Vue/Svelte) só após prova de insuficiência de mudanças menores. Qualquer alteração exige nova autorização humana, branch de implementação, regressão e possibilidade de reversão.
