# Achados estáveis — GUX-001 a GUX-017

**Proveniência:** produto `4ed21cf52095328140bd15440bcf4f613a2c1de6`; norma `Context@1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c`. Severidades seguem LUX-112, adaptadas ao risco de um beta público não operacional. `CONFIRMADO` identifica fato de código ou resposta de função; NÃO significa impacto reproduzido no browser, e menos ainda exploração remota. `NÃO VERIFICÁVEL` significa que faltou meio adequado para confirmar. Nenhum achado presume backend existente.

| ID | Título | Severidade | Estado | Raiz compartilhada |
|---|---|---|---|---|
| GUX-001 | Diálogo modal não contém a navegação por teclado | ALTA | CONFIRMADO | componente |
| GUX-002 | Abas de gerenciadores expõem ARIA incompleto | ALTA | CONFIRMADO | componente |
| GUX-003 | Navegação SPA atualiza a página sem encaminhar o foco | ALTA | CONFIRMADO | arquitetura |
| GUX-004 | Substituição integral do conteúdo não define preservação geral de foco e estado | ALTA | PROVÁVEL | arquitetura |
| GUX-005 | Asterisco de obrigatoriedade não corresponde a semântica de campo | MÉDIA | CONFIRMADO | componente |
| GUX-006 | Ficha docente não preserva edição não salva ao selecionar outra disciplina | MÉDIA | PROVÁVEL | jornada |
| GUX-007 | Componentes reutilizados não possuem contratos formais e teste de API | MÉDIA | CONFIRMADO | arquitetura |
| GUX-008 | Gerenciador fabrica registro quando a lista está vazia | MÉDIA | CONFIRMADO | página |
| GUX-009 | Filtro de gerenciadores pode deixar tabela vazia sem explicação | MÉDIA | CONFIRMADO | página |
| GUX-010 | Ficha de pessoa inexistente exibe a primeira pessoa sem avisar | MÉDIA | CONFIRMADO | componente |
| GUX-011 | Interpolação de identificador sintético sem escape na tabela colaborativa | ALTA | CONFIRMADO | componente |
| GUX-012 | Busca da Central de Auditoria reconstruída a cada tecla | MÉDIA | CONFIRMADO | arquitetura |
| GUX-013 | Imports estáticos dos dois públicos não têm prova de divisão adequada de bundle | MÉDIA | NÃO VERIFICÁVEL | arquitetura |
| GUX-014 | Erro da ficha docente é comunicado apenas por toast transitório | MÉDIA | CONFIRMADO | componente |
| GUX-015 | Alteração de preferência de tema em outra aba não atualiza seletor exibido | BAIXA | PROVÁVEL | componente |
| GUX-016 | Busca da secretaria pode ocultar todas as linhas sem estado vazio | MÉDIA | CONFIRMADO | página |
| GUX-017 | Animação programática de rolagem desconsidera redução de movimento | BAIXA | CONFIRMADO | componente |

## GUX-001 — Diálogo modal não contém a navegação por teclado

**1. ID:** GUX-001

**2. Título:** Diálogo modal não contém a navegação por teclado

**3. Camada:** componente

**4. Severidade:** ALTA

**5. Requisito LUX:** LUX-031, LUX-032

**6. Arquivo e linha:** src/main.js:65-77,252-254; src/pages/render.js:174-184; src/modules/grade-preview.js:154-166

**7. Componentes/páginas afetadas:** C-19/C-25; Pessoas, Grade, Ajuda, ações demo

**8. Comportamento observado:** O modal recebe aria-modal=true e foco inicial no botão de fechar; Escape remove o overlay e devolve foco. Não há controle de Tab/Shift+Tab, nem inert/background, nem contrato de scroll lock.

**9. Comportamento esperado:** Durante exibição modal, Tab e Shift+Tab circulam exclusivamente pelos controles do diálogo; foco inicial/retorno são coerentes e fundo fica indisponível.

**10. Evidência / reprodução:** Buscar no main.js event listeners: apenas Escape é tratado no keydown de L252-254. openModal L72-77 dá foco a .icon-btn; closeModal L65-70 restaura lastModalFocus. Nenhuma rotina de contenção no código completo do controlador.

**11. Impacto sobre usuário:** Usuário por teclado/leitor de tela pode alcançar controles externos ao diálogo, contrariando sua modalidade; impacto de uso real pendente de ensaio browser.

**12. Impacto técnico:** Contrato de diálogo defeituoso herdado de todos os módulos; risco de acessibilidade e manutenção.

**13. Causa raiz e confiança:** Provável implementação visual de modal sem lifecycle acessível; confiança ALTA (ausência de código constatada).

**14. Correção recomendada (não autorizada):** Implementar foco contido, inert/background, gestão de scroll, foco na abertura e retorno, testando nested/close.

**15. Alternativas consideradas:** Usar elemento HTML <dialog> com showModal() e compatibilidade de foco; biblioteca acessível pequena; rotina manual testada. Nenhuma escolha de framework é necessária.

**16. Critério de aceitação:** Ciclar Tab/Shift+Tab sem deixar dialog; Escape/Fechar retornam ao invocador; nenhum elemento de fundo recebe foco enquanto aberto; foco estável na troca de rota.

**17. Tipo de teste necessário:** Playwright teclado + axe + NVDA/VoiceOver em todas as variantes.

**18. Estado:** CONFIRMADO

**Qualificação adicional:** Ausência estática confirmada; efeito específico em leitores de tela não executado.

---

## GUX-002 — Abas de gerenciadores expõem ARIA incompleto

**1. ID:** GUX-002

**2. Título:** Abas de gerenciadores expõem ARIA incompleto

**3. Camada:** componente

**4. Severidade:** ALTA

**5. Requisito LUX:** LUX-031, LUX-032, LUX-042

**6. Arquivo e linha:** src/pages/render.js:18,110-150; src/main.js:207-212

**7. Componentes/páginas afetadas:** C-18; Habilitações, Trancamento, Diplomas, Estrutura Curricular

**8. Comportamento observado:** tabbar usa role=tablist/tab e aria-selected; não apresenta aria-controls, role=tabpanel nem tabindex roving; main.js só trata click em data-tab, sem setas.

**9. Comportamento esperado:** Seguir APG tabs: associação tab/tabpanel, foco de tab selecionada, teclas seta/Home/End, Tab para painel; ou remover semântica de tabs e oferecer botões se não implementar APG.

**10. Evidência / reprodução:** VM T-06 renderizou 4 role=tab, 0 aria-controls, 0 tabindex=-1. Código main.js:207-212 muda state e pinta página apenas no click; busca de keydown mostra somente Escape.

**11. Impacto sobre usuário:** Tecnologia assistiva recebe promessa de interação de abas que o teclado pode não cumprir; navegação mais custosa.

**12. Impacto técnico:** Um helper compartilhado replica o problema em quatro páginas.

**13. Causa raiz e confiança:** Generalização de atributo ARIA sem contrato de comportamento; confiança ALTA.

**14. Correção recomendada (não autorizada):** Formalizar componente tab/panel com IDs estáveis, seleção, roving tabindex, gestão de foco e teclado APG.

**15. Alternativas consideradas:** Botões comuns com headings/seções sempre visíveis; tabs nativas não existem em HTML.

**16. Critério de aceitação:** ArrowLeft/Right, Home/End funcionam, foco/aria-selected/tabpanel coerentes, conteúdo correspondente focável e anunciado.

**17. Tipo de teste necessário:** Playwright keyboard, axe, leitor de tela e teste unitário do contrato.

**18. Estado:** CONFIRMADO

---

## GUX-003 — Navegação SPA atualiza a página sem encaminhar o foco

**1. ID:** GUX-003

**2. Título:** Navegação SPA atualiza a página sem encaminhar o foco

**3. Camada:** arquitetura

**4. Severidade:** ALTA

**5. Requisito LUX:** LUX-032, LUX-041

**6. Arquivo e linha:** src/main.js:56-64; src/pages/render.js:53-55

**7. Componentes/páginas afetadas:** C-01/C-03/C-26; todas as 19 rotas específicas

**8. Comportamento observado:** navigate troca state, fecha modal, faz initShell/paintPage e scrollTo top, mas não foca o h1/main nem anuncia mudança. O main já tem tabindex=-1.

**9. Comportamento esperado:** Após mudança de rota, atualizar document.title quando pertinente, foco em heading/main e garantir anúncio do novo contexto com ordem de leitura preservada.

**10. Evidência / reprodução:** Leitura integral de main.js:56-64 não inclui focus; o único foco main é data-action skip-main: main.js:174.

**11. Impacto sobre usuário:** Usuários de teclado/leitor de tela podem continuar no link da antiga visualização ou receber contexto desorientador.

**12. Impacto técnico:** Falha transversal a ambas as audiências, resolvível no controlador de navegação.

**13. Causa raiz e confiança:** Roteador visual sem contrato de acessibilidade de SPA; confiança ALTA.

**14. Correção recomendada (não autorizada):** Gerenciador central de pós-navegação que atualiza título, conteúdo anunciado e foco, respeitando cliques em mesma aba/retorno.

**15. Alternativas consideradas:** Navegação por documentos completos, biblioteca de router, estratégia live-region controlada.

**16. Critério de aceitação:** Após cada rota, foco programático previsível no destino e teste de retorno/browser-history sem saltos indevidos.

**17. Tipo de teste necessário:** Playwright teclado+screen reader em todas as rotas e hash/back.

**18. Estado:** CONFIRMADO

**Qualificação adicional:** Ausência de focus em fonte; experiência real de navegador pendente.

---

## GUX-004 — Substituição integral do conteúdo não define preservação geral de foco e estado

**1. ID:** GUX-004

**2. Título:** Substituição integral do conteúdo não define preservação geral de foco e estado

**3. Camada:** arquitetura

**4. Severidade:** ALTA

**5. Requisito LUX:** LUX-010, LUX-022, LUX-032, LUX-052

**6. Arquivo e linha:** src/main.js:32-35,124-160,207-218,227-245

**7. Componentes/páginas afetadas:** C-01/C-18/C-22/C-24/C-33; Grade, Auditoria e gerenciadores

**8. Comportamento observado:** paintPage aplica content.innerHTML=renderPage(state). Em muitas alterações de grade/dia/visual e tabbar chama paintPage sem restaurar foco. A célula heatmap e input de Auditoria têm exceções ad hoc de foco.

**9. Comportamento esperado:** Atualizações preservam foco e seleção, dados ainda não submetidos, scroll contextual e anúncio de mudança por região apropriada.

**10. Evidência / reprodução:** Traçar click data-grade-day L124-127, semester L128-134, view L146-149, tab L207-212 até paintPage L35; apenas heat L141-143 e auditoria search L215-217 contêm focus direcionado.

**11. Impacto sobre usuário:** Mudança de filtro ou aba pode interromper fluxo de teclado; campos digitados sem persistência em UI podem sumir.

**12. Impacto técnico:** Política de update parcial ou captura/restore de foco ausente; risco aumenta com centenas de componentes.

**13. Causa raiz e confiança:** Renderização completa sem lifecycle/contrato entre estado e DOM; confiança ALTA para arquitetura, MÉDIA para efeito de cada navegador.

**14. Correção recomendada (não autorizada):** Definir estado serializável por componente e update seletivo ou patch de DOM com foco/selection restore centralizado.

**15. Alternativas consideradas:** Re-render seletivo manual de fragmentos, render DOM com keyed updates, biblioteca leve; framework somente se medição justificar.

**16. Critério de aceitação:** Testes de mudança de filtros/abas com foco no controle relevante; nenhum campo sujo desaparece sem política; foco não recai no body.

**17. Tipo de teste necessário:** Playwright teclado, snapshots de foco/seleção/scroll e entrada longa.

**18. Estado:** PROVÁVEL

**Qualificação adicional:** Risco semântico demonstrado em fonte; perda física de foco não exercitada no navegador.

---

## GUX-005 — Asterisco de obrigatoriedade não corresponde a semântica de campo

**1. ID:** GUX-005

**2. Título:** Asterisco de obrigatoriedade não corresponde a semântica de campo

**3. Camada:** componente

**4. Severidade:** MÉDIA

**5. Requisito LUX:** LUX-050, LUX-051, LUX-054

**6. Arquivo e linha:** src/modules/catalog.js:28-38; src/pages/render.js:79-100

**7. Componentes/páginas afetadas:** C-10/C-11/C-12; cinco formulários do aluno

**8. Comportamento observado:** Labels de identificação e declaração exibem * enquanto renderField não emite required nem aria-required; form tem novalidate. É prévia sem envio real.

**9. Comportamento esperado:** Mesmo em demonstração, obrigação deve ser identificável semanticamente ou explicitamente indicada como exemplo, com instrução e validação que não simule protocolo real.

**10. Evidência / reprodução:** VM T-05 renderizou os cinco forms e observou 0 atributos required apesar de asteriscos em labels; fonte renderField L79-90.

**11. Impacto sobre usuário:** Leitores de tela podem não distinguir a obrigatoriedade; usuário visual pode pressupor verificação inexistente.

**12. Impacto técnico:** Quando houver backend, contrato de campo deverá suportar required e erro associado.

**13. Causa raiz e confiança:** Catálogo simplificado mistura marcação no label com metadados de validação; confiança ALTA.

**14. Correção recomendada (não autorizada):** Adicionar propriedade required/constraints sem inferir por asterisco, aria-describedby/invalid, erros por campo; preservação de preview sem envio.

**15. Alternativas consideradas:** Se não houver validação na prévia, remover marcação de obrigatório e chamar explicitamente os campos 'exemplo'; não antecipar regras de negócio.

**16. Critério de aceitação:** Campos obrigatórios têm metadados/semântica coerentes e são anunciados corretamente; simulação continua sem persistir.

**17. Tipo de teste necessário:** DOM semantic assertion, axe e NVDA/VoiceOver; validação sintética negativa.

**18. Estado:** CONFIRMADO

**Qualificação adicional:** Defeito de semântica de amostra; não classificar falta de backend como bug.

---

## GUX-006 — Ficha docente não preserva edição não salva ao selecionar outra disciplina

**1. ID:** GUX-006

**2. Título:** Ficha docente não preserva edição não salva ao selecionar outra disciplina

**3. Camada:** jornada

**4. Severidade:** MÉDIA

**5. Requisito LUX:** LUX-052, LUX-004

**6. Arquivo e linha:** src/modules/grade-workflow-preview.js:89-110,149-175; src/main.js:162-169,32-35

**7. Componentes/páginas afetadas:** C-27; fluxo-grade-docente

**8. Comportamento observado:** Estado da ficha é atualizado apenas por save-draft/submit-teacher; select-course muda ID e refaz HTML inteiro. Alterações apenas digitadas no DOM não entram em s.disciplines.

**9. Comportamento esperado:** Aviso de alterações pendentes, manutenção de draft temporário por disciplina ou confirmação antes de abandonar ficha.

**10. Evidência / reprodução:** runGradeFlowAction select-course L150-157 atribui s.selected sem FormData; main L165-166 faz paintPage e docente() reconstrói campos de state.

**11. Impacto sobre usuário:** Pessoa que alternar rapidamente pode perder o texto que digitou.

**12. Impacto técnico:** Não há dirty state/contrato de edição; exige decisão UX antes de persistência futura.

**13. Causa raiz e confiança:** Fonte da verdade só é atualizada por botões de salvar; confiança ALTA na hipótese de perda sob seleção, MÉDIA em comportamento browser não medido.

**14. Correção recomendada (não autorizada):** Capturar dirty state, opção de confirmar saída/descartar, persistir rascunho em memória para demo, não criar storage pessoal real.

**15. Alternativas consideradas:** Desabilitar troca com aviso, autosave em memória (não servidor), wizard com confirmação de descarte.

**16. Critério de aceitação:** Editar valor, selecionar outro item e retornar não apaga sem aviso; nenhuma mensagem sugere gravação institucional.

**17. Tipo de teste necessário:** Playwright com entrada fictícia e alternância, incl. tecla e navegação de rota.

**18. Estado:** PROVÁVEL

---

## GUX-007 — Componentes reutilizados não possuem contratos formais e teste de API

**1. ID:** GUX-007

**2. Título:** Componentes reutilizados não possuem contratos formais e teste de API

**3. Camada:** arquitetura

**4. Severidade:** MÉDIA

**5. Requisito LUX:** LUX-011, LUX-020, LUX-023, LUX-100

**6. Arquivo e linha:** src/pages/render.js:9-19; src/modules/grade-workflow-preview.js:32-40; src/modules/auditoria-preview.js:33-35; src/ui/

**7. Componentes/páginas afetadas:** C-08/C-10/C-14/C-15/C-17; todas as famílias

**8. Comportamento observado:** Helpers recebem markup cru em strings; variantes de button/card/stat existem em arquivos de domínio com assinaturas diferentes. src/ui contém somente ícones, sem suíte própria de contratos na árvore auditada.

**9. Comportamento esperado:** Para padrão compartilhado: propósito/props/estados/semântica/temas/foco/segurança e testes de variações; manter especializações justificadas.

**10. Evidência / reprodução:** Comparar render.js button/panel/tag/metrics com workflow.js button/card/chip/stat e audit.js card, mais árvore src/ui/icons.js e legacy-icons.js.

**11. Impacto sobre usuário:** Diferenças de estados, keyboard e feedback se propagam entre apps quando crescerem.

**12. Impacto técnico:** Manutenção por concatenação arriscada, custo de alteração e regressão.

**13. Causa raiz e confiança:** Compartilhamento nasceu por extração visual de legado, sem etapa de formalização de API; confiança ALTA.

**14. Correção recomendada (não autorizada):** Inventário C-XX, ficha de contrato por componente, fixtures e testes de integração e a11y; API segura para attrs e slot.

**15. Alternativas consideradas:** Manter helpers distintos onde a semântica diverge, desde que documentados; TypeScript só onde reduzir falhas reais.

**16. Critério de aceitação:** Contratos versionados dos primitivos mais usados, testes de render/teclado e zero strings de atributos não confiáveis nos pontos compartilhados.

**17. Tipo de teste necessário:** Unit/DOM regression, visual snapshot, component test, auditoria manual.

**18. Estado:** CONFIRMADO

---

## GUX-008 — Gerenciador fabrica registro quando a lista está vazia

**1. ID:** GUX-008

**2. Título:** Gerenciador fabrica registro quando a lista está vazia

**3. Camada:** página

**4. Severidade:** MÉDIA

**5. Requisito LUX:** LUX-093, LUX-004

**6. Arquivo e linha:** src/pages/render.js:110-121 (especialmente 117-118)

**7. Componentes/páginas afetadas:** C-21; gerenciador-habilitacoes e gerenciador-trancamento

**8. Comportamento observado:** Quando a base filtrada não possui entradas, rows.push cria DEMO-006 'Ana Exemplo' em vez de mensagem de nenhum pedido, disfarçando estado vazio.

**9. Comportamento esperado:** Estado vazio de base e filtro sem resultado são explícitos; dados artificiais da demonstração identificados como fixture, não criados para simular existência.

**10. Evidência / reprodução:** Inspeção do if(!rows.length) rows.push na linha 118 e filtros de estado em linha 117. Reprodução de função com tab='concluidos' e base sem itens elegíveis (condicional fixture).

**11. Impacto sobre usuário:** Tabela aparenta ter um processo mesmo quando não há, gerando expectativa errada da UI futura.

**12. Impacto técnico:** Tratamento de empty e teste de filtragem ficam sem contrato.

**13. Causa raiz e confiança:** Fallback visual para sempre mostrar tabela; confiança ALTA.

**14. Correção recomendada (não autorizada):** Exibir mensagem clara de nenhum registro fictício e não alterar array por fallback.

**15. Alternativas consideradas:** Fixtures específicas para cada aba, rotuladas como demonstração, sem inserção escondida.

**16. Critério de aceitação:** Quando array zero, tabela mostra empty state e nenhuma linha inventada em runtime.

**17. Tipo de teste necessário:** Unit com dataset vazio e UI/axe.

**18. Estado:** CONFIRMADO

---

## GUX-009 — Filtro de gerenciadores pode deixar tabela vazia sem explicação

**1. ID:** GUX-009

**2. Título:** Filtro de gerenciadores pode deixar tabela vazia sem explicação

**3. Camada:** página

**4. Severidade:** MÉDIA

**5. Requisito LUX:** LUX-093, LUX-041

**6. Arquivo e linha:** src/main.js:86-100; src/pages/render.js:119-121

**7. Componentes/páginas afetadas:** C-17/C-21; dois gerenciadores

**8. Comportamento observado:** filterCurrentPage oculta tr por data-searchable e só mostra uma mensagem se existir #no-filter-results; renderManager não inclui esse parágrafo (renderPeople inclui).

**9. Comportamento esperado:** Ao filtrar sem correspondência, resultado 'Nenhum pedido fictício para esses filtros' e opção de limpar, com contagem.

**10. Evidência / reprodução:** Comparar renderPeople L105-106 com renderManager L119-121 e main L98-99; teste por busca sintética impossível é roteiro, sem DOM/browser.

**11. Impacto sobre usuário:** Tela silenciosamente vazia, sem distinguir falta de registros de erro.

**12. Impacto técnico:** Estado vazio depende do consumidor e não de contrato de tabela/filtro.

**13. Causa raiz e confiança:** Compartilhamento parcial de filtro com HTML inconsistente; confiança ALTA.

**14. Correção recomendada (não autorizada):** Encapsular estado de filtro/contagem e renderizar empty state universal.

**15. Alternativas consideradas:** Adicionar elemento #no-filter-results local como correção mínima, mantendo helper atual.

**16. Critério de aceitação:** Consulta impossível mostra texto explícito, controle limpar acessível e anúncio de contagem.

**17. Tipo de teste necessário:** Playwright input filtrado, unit empty state.

**18. Estado:** CONFIRMADO

---

## GUX-010 — Ficha de pessoa inexistente exibe a primeira pessoa sem avisar

**1. ID:** GUX-010

**2. Título:** Ficha de pessoa inexistente exibe a primeira pessoa sem avisar

**3. Camada:** componente

**4. Severidade:** MÉDIA

**5. Requisito LUX:** LUX-004, LUX-093

**6. Arquivo e linha:** src/pages/render.js:174-179 (linha 177)

**7. Componentes/páginas afetadas:** C-19; Pessoas e Diplomas

**8. Comportamento observado:** pessoasDemo.find(x=>x.id===modal.id)||pessoasDemo[0] retorna primeiro cadastro quando ID é desconhecido.

**9. Comportamento esperado:** Identificador inexistente retorna 'pessoa não encontrada' sem substituir identidade; cliente não deve adivinhar recurso.

**10. Evidência / reprodução:** VM T-14 renderModal({kind:'person',id:'P-9999'}) retornou o nome Ana Exemplo, um registro distinto.

**11. Impacto sobre usuário:** Poderá mostrar identidade errada no futuro, confundindo ação e contexto.

**12. Impacto técnico:** Fallback inseguro logicamente; atrapalha testes e integração de API.

**13. Causa raiz e confiança:** Fallback conveniente para preview; confiança ALTA.

**14. Correção recomendada (não autorizada):** Renderizar explicitamente não encontrado, sem escolher outra pessoa; no backend futuro, 404/403 diferenciados.

**15. Alternativas consideradas:** Desabilitar botão com ID inválido e informar erro no chamador.

**16. Critério de aceitação:** ID desconhecido nunca produz outra pessoa e informa estado adequado.

**17. Tipo de teste necessário:** Unit negativo e integração DOM/modal.

**18. Estado:** CONFIRMADO

---

## GUX-011 — Interpolação de identificador sintético sem escape na tabela colaborativa

**1. ID:** GUX-011

**2. Título:** Interpolação de identificador sintético sem escape na tabela colaborativa

**3. Camada:** componente

**4. Severidade:** ALTA

**5. Requisito LUX:** LUX-080, LUX-011

**6. Arquivo e linha:** src/modules/grade-workflow-preview.js:69-72 (além de atributos data-id na família)

**7. Componentes/páginas afetadas:** C-31/C-27/C-28; Secretaria/Docente/Revisão

**8. Comportamento observado:** A célula da secretaria concatena '<td><strong>'+d.id+'</strong>' sem escapeHtml. Ao injetar ID artificial com <img onerror>, saída HTML contém tag crua. No beta atual, fontes são fixtures locais, não dados externos.

**9. Comportamento esperado:** Todos os valores de origem não estritamente confiável devem ser escapados no contexto do texto/atributo; IDs precisam de validação de domínio.

**10. Evidência / reprodução:** VM T13-R: s=makeGradeFlowState(); s.disciplines[0].id='DEMO"\x3e\x3cimg src=x onerror=alert(1)\x3e'; renderGradeFlowPreview('fluxo-grade',s) contém literalmente '<img src=x onerror=alert(1)>'. Não houve DOM, execução nem fonte remota.

**11. Impacto sobre usuário:** Sem impacto explorável demonstrado na prévia; se backend futuro aceitar ID não validado, HTML indevido poderá afetar integridade/segurança da tela.

**12. Impacto técnico:** Sink de injeção e contrato de atribuição de contexto inconsistente, bloqueador antes de dados externos.

**13. Causa raiz e confiança:** Alguns IDs considerados seguros por serem fixtures; confiança ALTA no sink, BAIXA para alcançabilidade por usuário externo neste beta.

**14. Correção recomendada (não autorizada):** Escapar ID em todo texto/atributo com APIs por contexto, validar schema de IDs no boundary de dados, executar testes negativos no DOM antes de integrar API.

**15. Alternativas consideradas:** Construir nós com textContent/setAttribute, encoder central, sanitização com política estrita para markup confiável; não aplicar sanitize indiscriminado para corrigir dado mal definido.

**16. Critério de aceitação:** Payload sintético não gera elemento HTML em DOM; ID inválido rejeitado; revisão cobre todos sinks e atributos.

**17. Tipo de teste necessário:** Unit raw string, jsdom/Playwright DOM, OWASP context encoding, fuzz sintético.

**18. Estado:** CONFIRMADO

**Qualificação adicional:** Confirmado como sink de string; exploração remota é NÃO VERIFICÁVEL e não deve ser alegada.

---

## GUX-012 — Busca da Central de Auditoria reconstruída a cada tecla

**1. ID:** GUX-012

**2. Título:** Busca da Central de Auditoria reconstruída a cada tecla

**3. Camada:** arquitetura

**4. Severidade:** MÉDIA

**5. Requisito LUX:** LUX-071, LUX-073

**6. Arquivo e linha:** src/main.js:213-218; src/modules/auditoria-preview.js:41-55

**7. Componentes/páginas afetadas:** C-33/C-34; Central de Auditoria

**8. Comportamento observado:** Cada input atualiza state, faz paintPage() com innerHTML e recupera foco e selectionStart; reconstrói filtros/tabela/detalhes/barras.

**9. Comportamento esperado:** Atualização proporcional à alteração, estável para foco/composição IME, sem travamento sob dataset de porte institucional.

**10. Evidência / reprodução:** Trace main L213-218 → paintPage L32-35. Filtros de auditoria percorridos por filtrarAuditoriaDemo e renderAuditPreview. Nenhuma medição temporal.

**11. Impacto sobre usuário:** Sob volume futuro, atraso digitando, perda de composição ou interrupção de leitor de tela são riscos, não observações de desempenho medidas.

**12. Impacto técnico:** Trabalho DOM e parsing repetido sem necessidade; dificil testar estabilidade de estado.

**13. Causa raiz e confiança:** Renderização simples baseada em string com restauro de cursor ad hoc; confiança ALTA no comportamento, BAIXA no custo real atual.

**14. Correção recomendada (não autorizada):** Medir e adotar update local/debounce ou renderização do tbody/detalhe isolada mantendo controles.

**15. Alternativas consideradas:** Preservar com dataset pequeno se benchmarks comprovarem adequado; keyed DOM update; biblioteca leve se ampliação exigir.

**16. Critério de aceitação:** Digitação de busca/IME não perde foco ou valor; benchmark sintético e CWV sem regressão; mudanças apenas nas regiões necessárias.

**17. Tipo de teste necessário:** Profiler Chromium, Playwright typing/IME/foco e benchmark 14/1k/10k eventos sintéticos.

**18. Estado:** CONFIRMADO

**Qualificação adicional:** CONFIRMADO apenas re-render; degradação de performance NÃO REPRODUZIDA em navegador.

---

## GUX-013 — Imports estáticos dos dois públicos não têm prova de divisão adequada de bundle

**1. ID:** GUX-013

**2. Título:** Imports estáticos dos dois públicos não têm prova de divisão adequada de bundle

**3. Camada:** arquitetura

**4. Severidade:** MÉDIA

**5. Requisito LUX:** LUX-070, LUX-071

**6. Arquivo e linha:** src/main.js:1-14,21-24; package.json

**7. Componentes/páginas afetadas:** Shell/Grade/Workflow/Auditoria; ambos portais

**8. Comportamento observado:** main.js importa todas as especializações antes de ler MODE; builds Vite usam modos distintos, mas não foi produzido output para comparar módulos retidos.

**9. Comportamento esperado:** Bundle não contém código/asset sem valor para público quando isso afetar performance, com evidência de medição.

**10. Evidência / reprodução:** imports estáticos e MODE em main; build não executado aqui. Vite pode otimizar parte, logo efeito real desconhecido.

**11. Impacto sobre usuário:** Possível transferência/processamento acima do necessário, não quantificado.

**12. Impacto técnico:** Ausência de orçamento e de relatório por build, não prova de problema já ocorrido.

**13. Causa raiz e confiança:** Shared entrypoint único com montagem condicionada; confiança MÉDIA.

**14. Correção recomendada (não autorizada):** Comparar build/size-map/coverage e planejar import dinâmico por audiência/rota apenas se necessário.

**15. Alternativas consideradas:** Manter build compartilhado se medido leve; organização de chunks sem novo framework.

**16. Critério de aceitação:** Medições reprodutíveis por build, orçamento e regressão; código não usado reduzido quando ganho justificar.

**17. Tipo de teste necessário:** Build local, bundle analyzer, DevTools coverage, Lighthouse e CWV.

**18. Estado:** NÃO VERIFICÁVEL

---

## GUX-014 — Erro da ficha docente é comunicado apenas por toast transitório

**1. ID:** GUX-014

**2. Título:** Erro da ficha docente é comunicado apenas por toast transitório

**3. Camada:** componente

**4. Severidade:** MÉDIA

**5. Requisito LUX:** LUX-051, LUX-004

**6. Arquivo e linha:** src/modules/grade-workflow-preview.js:149-175; src/main.js:79-85,162-169

**7. Componentes/páginas afetadas:** C-20/C-27; fluxo-grade-docente

**8. Comportamento observado:** runGradeFlowAction devolve mensagem geral para vagas/horário inválidos; main toast(message) esconde automaticamente depois de 4,5s, sem aria-describedby ao controle e sem foco no campo.

**9. Comportamento esperado:** Erro localizável, persistente até corrigir, associado ao input, com orientação e resumo acessível quando necessário.

**10. Evidência / reprodução:** VM T-10 com vagas=-1 retornou texto, não refresh; main 165-169 chama toast; toast.hide timer L84; não existe aria-invalid por campo na ficha.

**11. Impacto sobre usuário:** Usuário pode não saber qual campo corrigir, e aviso desaparece rapidamente; impacto assistivo pendente de browser.

**12. Impacto técnico:** Sem modelo de erros por field; não atende contrato de formulário a escalar.

**13. Causa raiz e confiança:** Validação em função de estado sem feedback estruturado; confiança ALTA.

**14. Correção recomendada (não autorizada):** Retornar {fieldErrors,formError} estruturado e renderizar mensagens/persistir foco/associação, inclusive em demo.

**15. Alternativas consideradas:** Resumo de erro no topo com links para campos e aria-describedby, preservando lógica atual.

**16. Critério de aceitação:** Erro sintético de vagas indica diretamente input, é anunciado e persiste até resolver; sem gravação falsa.

**17. Tipo de teste necessário:** Unit negative + keyboard/axe/screen reader.

**18. Estado:** CONFIRMADO

---

## GUX-015 — Alteração de preferência de tema em outra aba não atualiza seletor exibido

**1. ID:** GUX-015

**2. Título:** Alteração de preferência de tema em outra aba não atualiza seletor exibido

**3. Camada:** componente

**4. Severidade:** BAIXA

**5. Requisito LUX:** LUX-002, LUX-021, LUX-022

**6. Arquivo e linha:** src/design/legacy-theme.js:100-105; src/main.js:27-30,227-248

**7. Componentes/páginas afetadas:** C-07; os dois portais

**8. Comportamento observado:** storage event reaplica data-theme e preferência no html mas não atualiza select#theme-control da página já montada; só initShell inicial atribui seu value.

**9. Comportamento esperado:** Se preferência muda em outra aba da mesma origem, seletor e tema resolvido permanecem consistentes.

**10. Evidência / reprodução:** Read legacy-theme.handle storage → applyPreference; main sync select apenas dentro de initShell e no próprio change.

**11. Impacto sobre usuário:** Seleção aparente Sistema/Claro/Escuro pode divergir do tema aplicado em aba já aberta da mesma origem.

**12. Impacto técnico:** Contrato de sincronização do design system só parcialmente utilizado.

**13. Causa raiz e confiança:** Evento de tema não conectado ao controle local; confiança ALTA no trace, uso cross-tab condicionado à mesma origin.

**14. Correção recomendada (não autorizada):** Sincronizar select ao evento gradipthemechange (ou adaptador design system) sem loop de storage.

**15. Alternativas consideradas:** Centralizar componente de seletor e sua subscrição; como beta, aceitar temporariamente com exceção explícita.

**16. Critério de aceitação:** Duas abas mesma origin: escolher tema em A atualiza tema e select em B; mudança SO em Sistema reflete sem mudar preferência.

**17. Tipo de teste necessário:** Playwright duas páginas mesmo origin e matchMedia emulação.

**18. Estado:** PROVÁVEL

---

## GUX-016 — Busca da secretaria pode ocultar todas as linhas sem estado vazio

**1. ID:** GUX-016

**2. Título:** Busca da secretaria pode ocultar todas as linhas sem estado vazio

**3. Camada:** página

**4. Severidade:** MÉDIA

**5. Requisito LUX:** LUX-093, LUX-041

**6. Arquivo e linha:** src/main.js:220-223; src/modules/grade-workflow-preview.js:69-82

**7. Componentes/páginas afetadas:** C-31; fluxo-grade

**8. Comportamento observado:** input data-wf-search varre linhas e define hidden, mas não contabiliza itens nem altera um indicador zero na tabela.

**9. Comportamento esperado:** Informar 'Nenhuma disciplina para essa busca' com opção de limpar e contagem atualizada.

**10. Evidência / reprodução:** Trace do handler data-wf-search L220-223 mostra somente aplicação hidden; HTML secretaria não tem empty state/contador de resultado filtrado.

**11. Impacto sobre usuário:** Usuário pode interpretar lista vazia como erro ou ausência de oferta.

**12. Impacto técnico:** Duplicação do problema de estado vazio fora do helper comum.

**13. Causa raiz e confiança:** Filtro local não implementa contrato de feedback; confiança ALTA.

**14. Correção recomendada (não autorizada):** Gerenciar contagem/empty state e anúncio discreto por região.

**15. Alternativas consideradas:** Exibir linha <tr> com colspan e mensagem, ou bloco fora da tabela com aria-live.

**16. Critério de aceitação:** Busca impossível oferece texto de 0 resultados; limpando filtro volta ao estado original sem mudar dados.

**17. Tipo de teste necessário:** DOM keyboard, unit count, screen reader.

**18. Estado:** CONFIRMADO

---

## GUX-017 — Animação programática de rolagem desconsidera redução de movimento

**1. ID:** GUX-017

**2. Título:** Animação programática de rolagem desconsidera redução de movimento

**3. Camada:** componente

**4. Severidade:** BAIXA

**5. Requisito LUX:** LUX-003, LUX-032

**6. Arquivo e linha:** src/main.js:202-204; src/styles.css:216-219; src/design/grade-preview.css:218-222

**7. Componentes/páginas afetadas:** C-13; cinco formulários do aluno

**8. Comportamento observado:** click scroll-section chama scrollIntoView({behavior:'smooth'}), mesmo que media query CSS reduz animações e scroll-behavior no CSS.

**9. Comportamento esperado:** Sob prefers-reduced-motion: reduce, não forçar movimento suave via JavaScript; identificar contexto de destino e foco.

**10. Evidência / reprodução:** main.js L202-204 usa smooth literal; CSS possui @media(prefers-reduced-motion:reduce) mas não é consultado pelo handler.

**11. Impacto sobre usuário:** Pode gerar movimento indesejado para usuário com preferência de redução (intensidade não medida).

**12. Impacto técnico:** Regra de acessibilidade dividida entre CSS e JS sem contrato central.

**13. Causa raiz e confiança:** Behavior fixo no callback; confiança ALTA.

**14. Correção recomendada (não autorizada):** Consultar matchMedia, usar behavior:'instant'/'auto' em redução e validar foco na seção.

**15. Alternativas consideradas:** Deixar CSS scroll-behavior controlar sem impor smooth programático.

**16. Critério de aceitação:** Em modo reduzir movimento, salto imediato e sem animações; movimento padrão preservado conforme UX.

**17. Tipo de teste necessário:** Playwright emulateMedia(reducedMotion:'reduce'), inspeção visual/teclado.

**18. Estado:** CONFIRMADO

---

