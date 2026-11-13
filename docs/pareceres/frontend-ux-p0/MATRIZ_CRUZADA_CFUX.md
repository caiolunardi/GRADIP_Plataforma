# Matriz cruzada CFUX — rastreabilidade integral

**Código-base:** `4ed21cf52095328140bd15440bcf4f613a2c1de6`. `GUX-nnn` **não** é ID global: Grok e ChatGPT reutilizaram os mesmos números para problemas diferentes. A única identificação consolidada desta P0 é **CFUX-nnn**. Nenhum CFUX é ordem de execução automática; status é resultado desta consolidação, não aceite humano.

## 1. Grupos consolidados, prova, severidade e aceite

| CFUX | Problema/causa | Grok (PR #3) | ChatGPT (PR #2) | Severidade proposta | Estado consolidado | LUX principal | Aceite futuro recomendado (não executado) |
|---|---|---|---|---|---|---|---|
| CFUX-001 | Foco pós-render sem destino estável | GUX-001 | GUX-004 | ALTA | CONFIRMADO | LUX-032/022 | Controlador de atualização com chave de foco/seleção e testes de keyboard em Grade, abas e Auditoria. |
| CFUX-002 | Modal sem contenção/inércia | GUX-002 | GUX-001 | ALTA | CONFIRMADO | LUX-031/032 | Primitiva Dialog testada com Tab/Shift+Tab, ESC, fundo inerte, scroll e retorno. |
| CFUX-003 | Navegação SPA sem título e foco | GUX-003 | GUX-003 | ALTA | CONFIRMADO | LUX-032/041 | RouteLifecycle atualiza title/h1 e destino de foco, sem perder retorno pelo histórico. |
| CFUX-004 | Semântica APG de abas e alternadores | GUX-004 | GUX-002 | ALTA | CONFIRMADO | LUX-031/042 | Separar Tabs de ToggleGroup e Links; setas/Home/End e tabpanel vinculado. |
| CFUX-005 | Obrigatoriedade e instruções de formulários | GUX-005 | GUX-005 | ALTA | CONFIRMADO | LUX-050/051/054 | Semântica required/ajudas; distinção 'simulação' vs validação/registro. |
| CFUX-006 | Validação docente e feedback de campo | GUX-007 | GUX-014 | MÉDIA | CONFIRMADO_PARCIAL | LUX-051/055 | Erros persistentes junto ao campo; dupla ação idempotente só ao existir operação real. |
| CFUX-007 | Edição suja e limpeza sem aviso | GUX-006 | GUX-006 | MÉDIA | CONFIRMADO | LUX-052 | Aviso ou preservação local do preenchimento fictício, com opção de descarte. |
| CFUX-008 | Toast: anúncio em tecnologia assistiva | GUX-008 | — | MÉDIA | PROVÁVEL | LUX-022/032 | Verificar em leitor de tela; região viva montada desde o início sem hidden variável. |
| CFUX-009 | Contraste insuficiente de texto | GUX-009 | — | ALTA | CONFIRMADO_AMOSTRA | LUX-033 | Corrigir pares com axe + cálculo contextual claro/escuro em 7 larguras. |
| CFUX-010 | Nome acessível diferente do rótulo | GUX-011 | — | ALTA | CONFIRMADO_AMOSTRA | LUX-031/091 | Texto visível contido no nome acessível; rótulos do modo de layout coerentes. |
| CFUX-011 | Regiões roláveis sem acesso por teclado | GUX-012 | — | ALTA | CONFIRMADO_AMOSTRA | LUX-032/063 | ScrollableRegion nomeada e operável; ajustar tabelas e corpo de modal. |
| CFUX-012 | Interpolação de HTML/atributos sem escape | GUX-013 | GUX-011 | ALTA_COM_GATE | CONFIRMADO_SINK_CONDICIONAL | LUX-080 | API render segura e validação de IDs/attrs com payload sintético; antes de dados de API. |
| CFUX-013 | Primitivas duplicadas, sem contrato/teste | GUX-014, GUX-020 | GUX-007 | MÉDIA | CONFIRMADO | LUX-011/020/023/100 | Contratos comuns, specs e testes; manter especialização de domínio justificada. |
| CFUX-014 | Cabeçalhos HTTP de segurança do beta | GUX-015 | — | MÉDIA | FOTO_HTTP_DATADA | LUX-080/083 | Definir política de entrega/CSP compatível e revalidar headers no release futuro. |
| CFUX-015 | Docentes oriundos de planilha no beta público | GUX-016 | — | ALTA_GOVERNANÇA | CONFIRMADO_FONTE_PUBLICAÇÃO_DATADA | LUX-082/110 | Decisão institucional explícita sobre divulgação; não reproduzir nomes na documentação. |
| CFUX-016 | Proveniência do dado no cabeçalho desatualizada | GUX-017 | — | MÉDIA | CONFIRMADO | LUX-054/110 | Indicador derivado da rota/fonte atual e visível; manter alerta local de não oficial. |
| CFUX-017 | Bundles compartilhados e código sem uso | GUX-018, GUX-038 | GUX-013 | BAIXA | CONFIRMADO_SEM_IMPACTO_MEDIDO | LUX-071 | Avaliar code splitting e exports mortos só após orçamento e crescimento. |
| CFUX-018 | Instalação não determinística e versão publicada | GUX-019, GUX-037 | — | MÉDIA | CONFIRMADO_LOCAL_PUBLICAÇÃO_DATADA | LUX-103/104 | Lockfile e npm ci; manifesto de SHA por portal, verificação e rollback. |
| CFUX-019 | Dependência de IDs fixos na ficha docente | GUX-021 | — | MÉDIA | CONDICIONAL_A_CATALOGO_ALTERADO | LUX-010/011 | Lista derivada de dados válidos com fallback explícito e teste de ID ausente. |
| CFUX-020 | Filtros sem feedback/no-op e linhas inventadas | GUX-022 | GUX-008, GUX-009, GUX-016 | MÉDIA | CONFIRMADO | LUX-004/093 | EmptyState comum; não fabricar registros; filtros devem alterar resultados ou ser removidos. |
| CFUX-021 | Ficha de pessoa inexistente mostra outra pessoa | — | GUX-010 | MÉDIA | CONFIRMADO_FUNÇÃO | LUX-004/093 | ID ausente devolve não encontrado, jamais primeira pessoa. |
| CFUX-022 | Rotas inválidas e histórico de visão | GUX-023, GUX-036 | — | BAIXA | UX_CONDICIONAL | LUX-041/044 | Fallback explícito; decidir quais filtros públicos/sem PII entram na URL. |
| CFUX-023 | Seletor de tema diverge entre abas | GUX-024 | GUX-015 | BAIXA | CONFIRMADO_AMOSTRA | LUX-021/022 | Sincronizar controle com evento de preferência e testar duas abas da mesma origin. |
| CFUX-024 | Alternador sidebar/abas e details residuais | GUX-025, GUX-042 | — | BAIXA | PARCIAL_UMA_PREFERENCIA_UX | LUX-042/044 | Rótulo de ação consistente e estado observável; escolher comportamento de details por contrato, sem exigir Esc nativo. |
| CFUX-025 | Navegação móvel: densidade e item atual oculto | GUX-026 | — | MÉDIA | CONFIRMADO_AMOSTRA_UX | LUX-040/041/060 | Avaliar visibilidade do item atual, first fold, affordance e busca de sistemas com usuários. |
| CFUX-026 | Ícones fallback e favicon | GUX-027, GUX-035 | — | BAIXA | CONFIRMADO_COSMETICO | LUX-021/090 | Definir ícones válidos/fallback consciente e favicon, sem bloquear jornadas. |
| CFUX-027 | Identidade visual e ponto decorativo | GUX-010, GUX-028 | — | BAIXA | RECLASSIFICADO_NÃO_WCAG | LUX-021/111 | Ponto decorativo não exige 3:1; glow/gradiente requer decisão de design ou exceção. |
| CFUX-028 | Hierarquia e títulos duplicados | GUX-029 | — | BAIXA | CONFIRMADO_NÃO_FALHA_WCAG_AUTOMÁTICA | LUX-090/101 | Evitar títulos idênticos redundantes e adequar 'Minha grade' ao público. |
| CFUX-029 | Grade: truncamento e reflow de visão | GUX-031, GUX-043 | — | BAIXA | RECLASSIFICADO_PENDENTE | LUX-035/063 | Confirmar texto completo no modal, teclado, zoom e preservar escolha de modo ao redimensionar. |
| CFUX-030 | Progresso das etapas e linhas repetíveis | GUX-032, GUX-033 | — | BAIXA | CONFIRMADO_PARCIAL | LUX-031/041/052 | Foco na seção e anúncio de etapa, numeração consistente e foco na remoção. |
| CFUX-031 | Central de Auditoria: tabela/detalhar | GUX-034 | — | MÉDIA | CONFIRMADO_AMOSTRA | LUX-031/091 | Cabeçalho de ação rotulado, contexto de botão e foco após detalhe; legenda legível. |
| CFUX-032 | Movimento reduzido ignorado pelo scroll JS | GUX-039 | GUX-017 | BAIXA | CONFIRMADO_BROWSER | LUX-003/032 | Respeitar matchMedia no scroll programático; teste de scrollY sob reduce. |
| CFUX-033 | Repaint total e três visões da Grade | GUX-030 | GUX-012 | BAIXA | CONFIRMADO_SEM_DEGRADAÇÃO | LUX-070/071 | Medir estado com 52/500/5000 fixtures e só otimizar se houver custo comprovado. |
| CFUX-034 | Confirmação/desfazer de operações simuladas | GUX-040 | — | FUTURO | RECLASSIFICADO_NÃO_DEFEITO_PREVIA | LUX-053/054 | Desenhar prevenção/desfazer somente ao existir ato administrativo real; prévia deixa clara a simulação. |
| CFUX-035 | Exceção de render sem estado de recuperação | GUX-041 | — | MÉDIA | CONFIRMADO_SOB_FALHA_INDUZIDA | LUX-004/093 | ErrorBoundaryUI deixa URL/UI coerentes e oferece recuperação sem expor detalhes internos. |
| CFUX-036 | CSS por cascata e sobrescrita | GUX-044 | — | MÉDIA | CONFIRMADO_DÉBITO_NÃO_REGRESSÃO | LUX-021 | Inventariar dependências de cascata antes de mover para camadas/tokens; teste visual nos temas. |

### Interpretação dos estados
- `CONFIRMADO` = fatos do código e/ou evidência de browser arquivada, sem implicar que esta P0 reexecutou o navegador.
- `CONFIRMADO_SINK_CONDICIONAL` = interpolação bruta quando fixture artificial introduz markup; **não** há prova de entrada maliciosa/remota ou XSS explorável.
- `CONFIRMADO_SEM_DEGRADAÇÃO` = renderização extra existe, **não** há regressão temporal demonstrada.
- `RECLASSIFICADO` = observação técnica verdadeira, classificação original como WCAG/defeito atual excessiva.
- `FUTURO` = operação dependente de backend/autorização ainda inexistente.
- `PENDENTE` = observação precisa de manual/browser/decisão adicional.

## 2. Cobertura literal dos 44 achados do Grok

Esta tabela preserva severidade, estado e referência de reprodução do relatório de origem; a coluna P0 é a reclassificação, não o resultado do executor.

| ID Grok | Título original | Severidade Grok | Estado Grok | CFUX | P0 | Evidência originalmente declarada (resumo) |
|---|---|---|---|---|---|---|
| GUX-001 | Foco perdido para &lt;body> após re-renderização de conteúdo | alta | CONFIRMADO | CFUX-001 | CONFIRMADO | evidencias/02-teclado-foco-estado.json testes K03, K05, K06, K13, K17, K18, K28 (campo focoApos… = BODY). Reproduzir: abrir #/servidor/gerenciador-trancamento, Tab até a 2ª aba, Enter, verificar document.activeElement. |
| GUX-002 | Diálogo modal sem contenção de foco, sem inert e sem bloqueio de rolagem; landma | alta | CONFIRMADO | CFUX-002 | CONFIRMADO | 02-teclado-foco-estado.json K07, K08, K09, K27; 01-axe-resumo.json regras landmark-*. Reproduzir: #/aluno/abertura-form → Ajuda → Tab, Tab. |
| GUX-003 | Navegação SPA sem título de página, sem anúncio e sem movimento de foco | alta | CONFIRMADO | CFUX-003 | CONFIRMADO | 02-teclado-foco-estado.json K03, K04, K25. |
| GUX-004 | Abas e alternadores com quatro padrões distintos e semântica incompleta | média | CONFIRMADO | CFUX-004 | CONFIRMADO | 02-teclado-foco-estado.json K05, K28; leitura de código nas linhas indicadas. |
| GUX-005 | Formulários sem obrigatoriedade programática, dicas não associadas e envio vazio | alta | CONFIRMADO | CFUX-005 | CONFIRMADO | 02-teclado-foco-estado.json K10. |
| GUX-006 | Perda de preenchimento ao navegar e limpeza sem confirmação | média | CONFIRMADO | CFUX-007 | CONFIRMADO | 02-teclado-foco-estado.json K11, K12. |
| GUX-007 | Fluxo docente: erros só em toast, regras de entrada permissivas e duplo envio ac | média | CONFIRMADO | CFUX-006 | CONFIRMADO_PARCIAL | 02-teclado-foco-estado.json K18; 05-unidade-contratos.json U10. |
| GUX-008 | Região viva do toast oculta antes de receber texto — anúncio provavelmente perdi | média | PROVÁVEL | CFUX-008 | PROVÁVEL | 02-teclado-foco-estado.json K26 (estado do DOM). Teste com NVDA/VoiceOver NAO_EXECUTADO. |
| GUX-009 | Contraste de texto abaixo de 4,5:1 em grade, fluxo e auditoria | alta | CONFIRMADO | CFUX-009 | CONFIRMADO_AMOSTRA | 01-axe-resumo.json regra color-contrast (53 execuções, 567 nós); 01-axe-responsivo.json nós; cores computadas em evidencias/06-verificacoes-pontuais.json (coresComputadas: mapa de calor e hero, claro/escuro) e razões calculadas pe |
| GUX-010 | Indicador de status da sidebar com contraste 1,33:1 após sobrescrita de tema | baixa | CONFIRMADO | CFUX-027 | RECLASSIFICADO_NÃO_WCAG | Cálculo próprio (N-EVIDENCIAS §contraste). |
| GUX-011 | Nome acessível não contém o rótulo visível (cards de aula e alternador de layout | alta | CONFIRMADO | CFUX-010 | CONFIRMADO_AMOSTRA | 01-axe-resumo.json regra label-content-name-mismatch; K22. |
| GUX-012 | Regiões roláveis sem acesso por teclado | alta | CONFIRMADO | CFUX-011 | CONFIRMADO_AMOSTRA | 01-axe-resumo.json regra scrollable-region-focusable. |
| GUX-013 | Contrato de renderização inseguro: helpers e templates interpolam dados sem esca | alta | CONFIRMADO | CFUX-012 | CONFIRMADO_SINK_CONDICIONAL | 05-unidade-contratos.json U03, U05 (FALHA) e U04, U06, U07 (OK). Execução com dados fictícios em memória, sem alterar src/. |
| GUX-014 | Quatro implementações de escape e helpers duplicados com contratos divergentes | média | CONFIRMADO | CFUX-013 | CONFIRMADO | 05-unidade-contratos.json U08; leitura de código. |
| GUX-015 | Betas públicos sem cabeçalhos de segurança HTTP | média | CONFIRMADO | CFUX-014 | FOTO_HTTP_DATADA | curl -sI nas duas URLs beta (N-EVIDENCIAS §segurança). |
| GUX-016 | Nomes reais de docentes no snapshot 2027/1 e nos betas públicos, em contradição  | média | CONFIRMADO | CFUX-015 | CONFIRMADO_FONTE_PUBLICAÇÃO_DATADA | Leitura de código e docs; contagem de presença no bundle publicado do aluno (index-Cw_clsJ3.js): 42 de 42 nomes distintos presentes — apenas contagem, nenhum nome extraído ou registrado. Varredura de sanitização das evidências: 0  |
| GUX-017 | Indicador de natureza dos dados no cabeçalho incorreto, obsoleto e oculto no mob | média | CONFIRMADO | CFUX-016 | CONFIRMADO | evidencias/06-verificacoes-pontuais.json (chip) e capturas aluno-grade-aluno-1440-dark-estado.jpg. |
| GUX-018 | Portal do aluno embarca todos os módulos de servidores; segmentação por perfil s | baixa | CONFIRMADO | CFUX-017 | CONFIRMADO_SEM_IMPACTO_MEDIDO | Inspeção dos bundles gerados (build local) e strings do bundle. |
| GUX-019 | Repositório sem lockfile; build não reproduzível | média | CONFIRMADO | CFUX-018 | CONFIRMADO_LOCAL_PUBLICAÇÃO_DATADA | git ls-files; log de instalação (N-EVIDENCIAS). |
| GUX-020 | Sem testes automatizados, CI de frontend ou contratos documentados de componente | média | CONFIRMADO | CFUX-013 | CONFIRMADO | package.json; ls do repositório. |
| GUX-021 | Fluxo docente depende de IDs fixos e quebra se o catálogo mudar | média | CONFIRMADO | CFUX-019 | CONDICIONAL_A_CATALOGO_ALTERADO | 05-unidade-contratos.json U03a. |
| GUX-022 | Filtros sem estado de "nenhum resultado" e controles que não produzem efeito | média | CONFIRMADO | CFUX-020 | CONFIRMADO | 02-teclado-foco-estado.json K15, K16; 10-jornadas-secao9.json JA-08, JS-04. |
| GUX-023 | Rotas inválidas redirecionam silenciosamente para o início | baixa | CONFIRMADO | CFUX-022 | UX_CONDICIONAL | 02 K20; 05 U02. |
| GUX-024 | Seletor de tema desatualizado após sincronização entre abas | baixa | CONFIRMADO | CFUX-023 | CONFIRMADO_AMOSTRA | 02 K21. |
| GUX-025 | Alternador sidebar/abas não expõe estado | baixa | CONFIRMADO | CFUX-024 | PARCIAL_UMA_PREFERENCIA_UX | 02 K22. |
| GUX-026 | Navegação móvel: menu antes do cabeçalho, sem indicação de rolagem, cabeçalho al | média | CONFIRMADO | CFUX-025 | CONFIRMADO_AMOSTRA_UX | Capturas 390 px (aluno-painel-solicitacoes-390-light.jpg, servidor-painel-servidores-390-light.jpg); 02 K23, K23b, K29 (timeout ao clicar link oculto). |
| GUX-027 | Ícones inexistentes caem no ícone genérico "info" | baixa | CONFIRMADO | CFUX-026 | CONFIRMADO_COSMETICO | 06-verificacoes-pontuais.json (icones: 12 itens, 8 SVGs distintos, grupo de 4 idênticos). |
| GUX-028 | Grade e Auditoria usam brilho, escala e gradientes contra o design system | baixa | CONFIRMADO | CFUX-027 | RECLASSIFICADO_NÃO_WCAG | Leitura de CSS. |
| GUX-029 | Títulos h1 e h2 duplicados e rótulo de aluno no portal de servidores | baixa | CONFIRMADO | CFUX-028 | CONFIRMADO_NÃO_FALHA_WCAG_AUTOMÁTICA | 06-verificacoes-pontuais.json (titulos); 10-jornadas-secao9.json JA-06, JS-07, JS-11. |
| GUX-030 | Grade renderiza as três visões ao mesmo tempo e esconde duas por CSS | baixa | CONFIRMADO | CFUX-033 | CONFIRMADO_SEM_DEGRADAÇÃO | 04-interacoes-dom.json. |
| GUX-031 | Espaçamento de texto (1.4.12) trunca código e departamento nos cards da grade | baixa | CONFIRMADO | CFUX-029 | RECLASSIFICADO_PENDENTE | 03-zoom-espacamento-alvos.json (espacamento). |
| GUX-032 | Indicador de progresso do formulário com ARIA inválido e sem posição atual | baixa | CONFIRMADO | CFUX-030 | CONFIRMADO_PARCIAL | 02 K14; 10-jornadas-secao9.json JA-03 (aria-current ausente nas 5 etapas; Tab após a etapa 3 vai para o botão da etapa 4, não para a seção); 01-axe-responsivo.json (incomplete aria-prohibited-attr). |
| GUX-033 | Linhas repetíveis renumeram rótulos e contador não decrementa | baixa | CONFIRMADO | CFUX-030 | CONFIRMADO_PARCIAL | 02 K13; 08-jornadas.json J-A2. |
| GUX-034 | Central de Auditoria: ações com nome genérico, cabeçalho vazio e legenda oculta | média | CONFIRMADO | CFUX-031 | CONFIRMADO_AMOSTRA | 01-axe-resumo.json empty-table-header; 02 K17, K17b. |
| GUX-035 | Ausência de favicon | baixa | CONFIRMADO | CFUX-026 | CONFIRMADO_COSMETICO | 04-lighthouse.json (errors-in-console); curl. |
| GUX-036 | Estado de filtros e visões da grade não persiste na URL e a rolagem não é restau | baixa | CONFIRMADO | CFUX-022 | UX_CONDICIONAL | 02 K29; 11-arquitetura-secao5.json (rolagemEHistorico). |
| GUX-037 | Beta público do aluno defasado em relação a main | média | CONFIRMADO | CFUX-018 | CONFIRMADO_LOCAL_PUBLICAÇÃO_DATADA | curl dos betas comparado ao build local (N-EVIDENCIAS). |
| GUX-038 | Código não utilizado (secoesMenu) | baixa | CONFIRMADO | CFUX-017 | CONFIRMADO_SEM_IMPACTO_MEDIDO | rg secoesMenu src → apenas a definição. |
| GUX-039 | Rolagem suave por script ignora prefers-reduced-motion | baixa | CONFIRMADO | CFUX-032 | CONFIRMADO_BROWSER | 06-verificacoes-pontuais.json (reducedMotionScroll). |
| GUX-040 | Decisões administrativas simuladas (devolver, marcar pronto, ação da Auditoria)  | baixa | CONFIRMADO | CFUX-034 | RECLASSIFICADO_NÃO_DEFEITO_PREVIA | 08-jornadas.json J-S3, J-S4. |
| GUX-041 | Erro de execução na renderização deixa a tela anterior com a URL nova, sem mensa | média | CONFIRMADO | CFUX-035 | CONFIRMADO_SOB_FALHA_INDUZIDA | evidencias/11-arquitetura-secao5.json (erroInduzido). Nenhum arquivo do repositório foi alterado; a interceptação ocorre só na resposta servida ao navegador de teste. |
| GUX-042 | No modo Abas, o painel de categoria não fecha com Escape nem com clique fora e c | baixa | CONFIRMADO | CFUX-024 | PARCIAL_UMA_PREFERENCIA_UX | 10-jornadas-secao9.json JS-03; capturas servidor-modo-abas-categoria-aberta-1440-light.jpg e servidor-modo-abas-apos-navegar-1440-light.jpg. |
| GUX-043 | Visão padrão da grade não se adapta a mudança de viewport após o carregamento | baixa | CONFIRMADO | CFUX-029 | RECLASSIFICADO_PENDENTE | 11-arquitetura-secao5.json (viewport). |
| GUX-044 | CSS organizado por sobrescrita: seletores redefinidos entre arquivos, !important | média | CONFIRMADO | CFUX-036 | CONFIRMADO_DÉBITO_NÃO_REGRESSÃO | evidencias/11-arquitetura-secao5.json (css, seletoresEmMaisDeUmArquivo) — análise com postcss 8 e specificity 1. |

## 3. Cobertura literal dos 17 achados do ChatGPT

| ID local do ChatGPT | Título | CFUX |
|---|---|---|
| ChatGPT GUX-001 | Diálogo modal não contém a navegação por teclado | CFUX-002 |
| ChatGPT GUX-002 | Abas de gerenciadores expõem ARIA incompleto | CFUX-004 |
| ChatGPT GUX-003 | Navegação SPA atualiza a página sem encaminhar o foco | CFUX-003 |
| ChatGPT GUX-004 | Substituição integral do conteúdo não define preservação geral de foco e estado | CFUX-001 |
| ChatGPT GUX-005 | Asterisco de obrigatoriedade não corresponde a semântica de campo | CFUX-005 |
| ChatGPT GUX-006 | Ficha docente não preserva edição não salva ao selecionar outra disciplina | CFUX-007 |
| ChatGPT GUX-007 | Componentes reutilizados não possuem contratos formais e teste de API | CFUX-013 |
| ChatGPT GUX-008 | Gerenciador fabrica registro quando a lista está vazia | CFUX-020 |
| ChatGPT GUX-009 | Filtro de gerenciadores pode deixar tabela vazia sem explicação | CFUX-020 |
| ChatGPT GUX-010 | Ficha de pessoa inexistente exibe a primeira pessoa sem avisar | CFUX-021 |
| ChatGPT GUX-011 | Interpolação de identificador sintético sem escape na tabela colaborativa | CFUX-012 |
| ChatGPT GUX-012 | Busca da Central de Auditoria reconstruída a cada tecla | CFUX-033 |
| ChatGPT GUX-013 | Imports estáticos dos dois públicos não têm prova de divisão adequada de bundle | CFUX-017 |
| ChatGPT GUX-014 | Erro da ficha docente é comunicado apenas por toast transitório | CFUX-006 |
| ChatGPT GUX-015 | Alteração de preferência de tema em outra aba não atualiza seletor exibido | CFUX-023 |
| ChatGPT GUX-016 | Busca da secretaria pode ocultar todas as linhas sem estado vazio | CFUX-020 |
| ChatGPT GUX-017 | Animação programática de rolagem desconsidera redução de movimento | CFUX-032 |

## 4. Localização do código citado pelo Grok

A tabela abaixo preserva o local indicado pelo executor; se um local não for reproduzido pela P0, o status da seção 1 continua condicionado à evidência arquivada.

| Achado | CFUX | Fonte apontada na auditoria Grok |
|---|---|---|
| Grok GUX-001 | CFUX-001 | src/main.js L32–55 (paintPage reescreve .content-body via innerHTML), L121–212 (handlers que chamam paintPage); src/pages/render.js L18 (tabbar) |
| Grok GUX-002 | CFUX-002 | src/main.js L65–78 (openModal/closeModal); src/pages/render.js L174–184 (renderModal com <header>/<footer> dentro de role=dialog) |
| Grok GUX-003 | CFUX-003 | src/main.js L24 (document.title definido uma vez), L56–64 (navigate: replaceState + scrollTo, sem foco/anúncio) |
| Grok GUX-004 | CFUX-004 | src/pages/render.js L18 (tabbar role=tablist, aria-label fixo "Seções do gerenciador"); src/modules/auditoria-preview.js L48 (nav.aud-tabs com aria-pressed); src/modules/grade-preview.js L134–153 (grupos aria-pressed); grade-workf |
| Grok GUX-005 | CFUX-005 | src/pages/render.js L79–90 (renderField), L91–102 (renderForm, form novalidate, botão Simular envio); src/modules/catalog.js (asterisco no texto do rótulo); src/main.js L188, L249–251 |
| Grok GUX-006 | CFUX-007 | src/main.js L56–64 (navigate reseta), L189–193 (reset-form) |
| Grok GUX-007 | CFUX-006 | src/modules/grade-workflow-preview.js L149–186 (runGradeFlowAction) |
| Grok GUX-008 | CFUX-008 | src/pages/render.js L58 (toast role=status hidden); src/main.js L79–85 (textContent e depois hidden=false; timeout 4500 ms) |
| Grok GUX-009 | CFUX-009 | src/design/grade-workflow-preview.css (.wf-type, .wf-chip-info, .wf-mini-lesson, cores literais); src/design/grade-preview.css (.gp-aula-natureza, natureza livre #c34b91, .gp-calor-n3, .gp-modal-action); src/design/auditoria-previ |
| Grok GUX-010 | CFUX-027 | src/design/legacy-look.css (sidebar branca) sobre .status-dot de styles.css |
| Grok GUX-011 | CFUX-010 | src/modules/grade-preview.js L71–75 (aria-label do card omite código/departamento visíveis); src/pages/render.js L21–59 (toggle-layout aria-label "Alternar entre sidebar e abas" com texto visível "Abas"/"Menu") |
| Grok GUX-012 | CFUX-011 | src/pages/render.js L19 (table → .table-scroll); grade-workflow-preview.js (.wf-table-scroll); auditoria-preview.js L52 (.aud-table-wrap); render.js L174–184 (.modal-body) |
| Grok GUX-013 | CFUX-012 | src/pages/render.js L9 (button: rótulo cru), L10 (note), L11 (panel: título/subtítulo crus), L104 (data-id="'+p.id+'"), L126, L144 (d.periodo/d.creditos); src/modules/grade-workflow-preview.js L36 (card: título cru), L72 (d.id/d.s |
| Grok GUX-014 | CFUX-013 | src/pages/render.js L7 (esc), L9 (button sem escape); src/modules/grade-preview.js L44 (esc); src/modules/grade-workflow-preview.js L5 (escapeHtml), L35 (button com escape); src/modules/auditoria-preview.js (esc) |
| Grok GUX-015 | CFUX-014 | wrangler.jsonc, wrangler.servidores.jsonc (sem headers); ausência de public/_headers |
| Grok GUX-016 | CFUX-015 | src/modules/grade-2027-1-snapshot.js (52 registros, campo docente); Contexto/README.md ("Nenhum dado institucional real… no beta visual"); docs/GRADE_HORARIA_PREVIA.md (cabeçalho "dados integralmente fictícios") |
| Grok GUX-017 | CFUX-016 | src/pages/render.js L47 (chip calculado só em renderShell); src/main.js L27–31 (initShell) e L32–55 (paintPage não atualiza o chip); src/styles.css L177–191 (.chip-test oculto ≤ 790 px) |
| Grok GUX-018 | CFUX-017 | src/modules/catalog.js L105–119 (perfisDemo, podeVisualizar); build --mode aluno (20 módulos, sem divisão de código) |
| Grok GUX-019 | CFUX-018 | package.json (vite ^7.1.0, wrangler ^4.40.0; sem package-lock.json) |
| Grok GUX-020 | CFUX-013 | package.json (scripts sem test/lint); ausência de .github/workflows |
| Grok GUX-021 | CFUX-019 | src/modules/grade-workflow-preview.js L91 (["PSA1200","PSA2811","PSA2411"]) |
| Grok GUX-022 | CFUX-020 | src/main.js L86–100 (filterCurrentPage usa #no-filter-results se existir); src/pages/render.js L143–144 (Habilitação/Obrigatoriedade), L123–138 (Colação), L152–156 (Servidores) |
| Grok GUX-023 | CFUX-022 | src/modules/routes.js (resolveRoute) |
| Grok GUX-024 | CFUX-023 | src/design/legacy-theme.js (evento storage/gradipthemechange); src/main.js L27–31 (valor do select só em initShell) |
| Grok GUX-025 | CFUX-024 | src/pages/render.js L21–59 (toggle-layout); src/main.js L121–206 |
| Grok GUX-026 | CFUX-025 | src/pages/render.js L21–59 (aside antes do header); src/styles.css L177–233; src/design/sidebar-categorias.css (details name exclusivo) |
| Grok GUX-027 | CFUX-026 | src/modules/catalog.js L45–99 (shield-check, building-2, book-user, layers-3); src/ui/icons.js (fallback p.info) |
| Grok GUX-028 | CFUX-027 | src/design/grade-preview.css L122, L127, L130, L155, L168, L205, L207; src/design/auditoria-preview.css (.aud-head gradiente) |
| Grok GUX-029 | CFUX-028 | src/main.js L32–55 (h1 do shell); auditoria-preview.js e grade-workflow-preview.js (h2 internos); grade-preview.js L134–153 |
| Grok GUX-030 | CFUX-033 | src/modules/grade-preview.js L134–153 |
| Grok GUX-031 | CFUX-029 | src/design/grade-preview.css (.gp-aula-codigo, .gp-aula-aba com ellipsis) |
| Grok GUX-032 | CFUX-030 | src/pages/render.js L91–102 (.form-progress com aria-label em div genérica); src/main.js L203 (scroll-section) |
| Grok GUX-033 | CFUX-030 | src/main.js L101–120 (addDemoDiscipline), L196 (remove-row) |
| Grok GUX-034 | CFUX-031 | src/modules/auditoria-preview.js L48, L52 |
| Grok GUX-035 | CFUX-026 | index.html (sem link rel=icon); public/ (sem favicon) |
| Grok GUX-036 | CFUX-022 | src/main.js L23 (state.grade em memória), L56–64 |
| Grok GUX-037 | CFUX-018 | package.json (deploy:aluno); estado publicado |
| Grok GUX-038 | CFUX-017 | src/modules/catalog.js L39–44 |
| Grok GUX-039 | CFUX-032 | src/main.js L203 (scrollIntoView({behavior:'smooth'})); legacy-theme.css L147–156 (regra CSS não afeta JS) |
| Grok GUX-040 | CFUX-034 | src/modules/grade-workflow-preview.js L177–185; src/modules/auditoria-preview.js (ação demonstrativa); src/main.js L121–206 |
| Grok GUX-041 | CFUX-035 | src/main.js L32–64 (paintPage/navigate sem try/catch); ausência de window.onerror/unhandledrejection em src/ (busca por try/catch: apenas storage em main.js L19/L177, legacy-theme.js e decodeURIComponent em routes.js L13–14) |
| Grok GUX-042 | CFUX-024 | src/pages/render.js L21–59 (details name em barra horizontal); src/design/legacy-look.css (.app-shell[data-nav-mode="tabs"]); src/main.js L32–55 (paintPage força a categoria ativa aberta) |
| Grok GUX-043 | CFUX-029 | src/main.js L23 (gradeDefaults(matchMedia('(max-width: 780px)') avaliado uma vez)); src/modules/grade-preview.js L29 |
| Grok GUX-044 | CFUX-036 | src/styles.css, src/design/legacy-look.css, legacy-theme.css, sidebar-categorias.css, grade-preview.css, grade-workflow-preview.css, auditoria-preview.css (ordem de import em main.js L1–8) |

## 5. Qualidade da consolidação

- **44/44** achados do Grok associados uma vez a um CFUX primário; **17/17** do ChatGPT idem, sem IDs vazios ou repetidos na chave primária (checagem de tabela realizada ao construir este documento).
- **36** grupos de problema/decisão; o número de grupos não equivale ao número de defeitos reproduzidos em navegador.
- Falsos positivos/reclassificações ficam visíveis com estados `RECLASSIFICADO`, `FUTURO`, `PENDENTE` e recomendações condicionais. Nenhuma anotação classifica automaticamente como conformidade WCAG AA.
- Problemas transversais têm prioridade por **alcance de componente** (foco, diálogo, tabs, escape, campos/erros, rolagem/tabela); organização de CSS e refinamentos cosméticos não precedem os bloqueadores de acessibilidade.
- Os mesmos requisitos LUX podem aparecer em múltiplas linhas; separar causa raiz, sintoma e requisito jurídico/normativo. Não duplicar tickets de correção por ocorrência de axe ou por nome de rota.

Fontes: [Grok ACHADOS](https://github.com/caiolunardi/GRADIP_Plataforma/blob/559464804937d230a216550b96b17c50a5a942ea/docs/auditorias/frontend-grok/ACHADOS.md) e [ChatGPT ACHADOS](https://github.com/caiolunardi/GRADIP_Plataforma/blob/cbd77113bb57a91a3d90f3999b7371bdc7281021/docs/auditorias/frontend-chatgpt/ACHADOS.md).
