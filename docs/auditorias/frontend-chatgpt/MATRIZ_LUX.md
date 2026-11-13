# D — Matriz dos 60 critérios LUX

Fonte exclusiva: [Norma ratificada @ 1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c](https://github.com/caiolunardi/Context/blob/1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c/lunaris-dev/v1/FRONTEND_UX_STANDARD.md) (DEC-003). Critério `ACHADO_ESTATICO` significa **evidência de problema pontual** no requisito, não conclusão de descumprimento integral; `PARCIAL_ESTATICO` não significa conformidade; `NAO_EXECUTADO` indica que faltou o meio necessário. Normas condicionais não são dispensadas automaticamente, somente marcadas para decisão de aplicabilidade.

| Requisito | Situação de prova | IDs relacionados | Texto normativo (descrição) |
|---|---|---|---|
| LUX-001 | PARCIAL_ESTATICO | — | Projetar pelo objetivo, tarefa e perfil do usuário, não pela organização do código ou do banco. |
| LUX-002 | PARCIAL_ESTATICO | — | Comportamentos equivalentes são consistentes; divergências exigem razão funcional. |
| LUX-003 | NAO_EXECUTADO | — | Acessibilidade integra o projeto desde requisitos e implementação. |
| LUX-004 | PARCIAL_ESTATICO | — | Ações e estados são previsíveis; usuários conseguem reconhecer e recuperar erros proporcionais ao risco. |
| LUX-005 | NAO_EXECUTADO | — | Minimizar passos e carga cognitiva, sem omitir informação ou ação essencial. |
| LUX-006 | NAO_EXECUTADO | — | Alegações de qualidade exigem observação e evidência; impressão estética não é prova. |
| LUX-010 | ACHADO_ESTATICO | GUX-004; GUX-007 | Separar apresentação, estado de UI, navegação, serviços e validação de usabilidade; validação autoritativa de negócio pertence ao servidor. |
| LUX-011 | ACHADO_ESTATICO | GUX-007 | Componentes compartilhados têm responsabilidade, API e dependências explícitas; evitar generalização artificial. |
| LUX-012 | ACHADO_ESTATICO | GUX-007 | Reutilizar comportamentos equivalentes sem acoplar indevidamente módulos distintos. |
| LUX-013 | PARCIAL_ESTATICO | — | Não impor framework; escolher Vite/JS, React, TypeScript etc. por requisitos, custos e evidência. |
| LUX-014 | CONDICIONAL_OU_GOVERNANCA | — | Refatorações mantêm contratos, verificação e reversão proporcionais, sem alterações incidentais. |
| LUX-020 | ACHADO_ESTATICO | GUX-007 | Cada componente compartilhado documenta objetivo, variações, propriedades, estado, semântica, interação, responsividade, temas e critérios de teste, quando aplicáveis. |
| LUX-021 | PARCIAL_ESTATICO | — | Utilizar tokens semânticos e regras coerentes; identidade visual específica permanece no produto. |
| LUX-022 | ACHADO_ESTATICO | GUX-001; GUX-002 | Implementar os estados pertinentes (normal, hover, foco, selecionado, desabilitado, carregamento, sucesso e erro) com comunicação compreensível. |
| LUX-023 | ACHADO_ESTATICO | GUX-007 | Inventariar componentes equivalentes antes de criar novo; justificar duplicação/variante. |
| LUX-030 | ACHADO_ESTATICO | GUX-001; GUX-002; GUX-003 | WCAG 2.2 AA como objetivo de conformidade; verificar exigências institucionais e eMAG quando aplicáveis. Não alegar certificação sem auditoria específica. |
| LUX-031 | ACHADO_ESTATICO | GUX-001; GUX-002 | Preferir HTML semântico e controles nativos; seguir WAI-ARIA APG quando customizados. |
| LUX-032 | ACHADO_ESTATICO | GUX-001; GUX-002; GUX-003; GUX-004 | Todas as ações essenciais acessíveis por teclado, foco visível, ordem correta e foco tratado em modais/SPA. |
| LUX-033 | NAO_EXECUTADO | — | Contraste conforme critérios aplicáveis: texto normal 4,5:1, grande 3:1, elementos não textuais significativos 3:1; respeitar exceções oficiais. Não codificar estado só em cor. |
| LUX-034 | NAO_EXECUTADO | — | Alvos de ponteiro WCAG 2.2 AA com 24×24 CSS px ou exceções previstas; **recomendado** ~44×44 para ações importantes. |
| LUX-035 | NAO_EXECUTADO | — | Zoom, reflow e adaptação sem perda da informação/ação essencial nos limites WCAG aplicáveis; estratégia explícita para tabelas. |
| LUX-036 | NAO_EXECUTADO | — | Combinar teste automático e manual (teclado e leitores de tela quando relevantes); axe/Lighthouse não comprovam conformidade integral. |
| LUX-040 | PARCIAL_ESTATICO | — | Menus, grupos e conceitos refletem a atividade e linguagem do público-alvo. |
| LUX-041 | ACHADO_ESTATICO | GUX-003 | Deixar identificáveis página atual, opções e retorno. |
| LUX-042 | ACHADO_ESTATICO | GUX-002 | Sidebar, abas, breadcrumbs e outros padrões mantém comportamento consistente e seleção semântica. |
| LUX-043 | PARCIAL_ESTATICO | — | Usar divulgação progressiva sem ocultar função essencial. |
| LUX-044 | CONDICIONAL_OU_GOVERNANCA | — | Modos alternativos da mesma tarefa preservam acesso às funções e estados relevantes. |
| LUX-050 | ACHADO_ESTATICO | GUX-005 | Campos com labels permanentes, obrigatoriedade e instruções claras; placeholder não é label. |
| LUX-051 | ACHADO_ESTATICO | GUX-014 | Validação explica erro, localização e correção; mensagens associadas aos controles. |
| LUX-052 | ACHADO_ESTATICO | GUX-006 | Evitar perda de preenchimento em erros recuperáveis; rascunhos respeitam política de segurança/privacidade. |
| LUX-053 | CONDICIONAL_OU_GOVERNANCA | — | Destruição, irreversibilidade e decisões administrativas exigem prevenção, confirmação ou desfazer proporcional. |
| LUX-054 | ACHADO_ESTATICO | GUX-005 | Distinguir editar, validar, processar, confirmar protocolo e falhar; nunca afirmar gravação antes do backend confirmar. |
| LUX-055 | CONDICIONAL_OU_GOVERNANCA | — | Evitar duplo envio na UI; garantir idempotência de operações críticas também no backend. |
| LUX-060 | NAO_EXECUTADO | — | Layout adapta sem depender de dimensões fixas de tela. |
| LUX-061 | NAO_EXECUTADO | — | Testar 320, 360, 390, 480, 768, 1024 e 1440 CSS px, zoom/orientação e conteúdos longos; matriz ilustrativa, não exclusiva. |
| LUX-062 | NAO_EXECUTADO | — | Mobile não omite informação ou operação essencial sem alternativa equivalente. |
| LUX-063 | NAO_EXECUTADO | — | Tabelas, grades e calendários têm solução responsiva explícita e legível. |
| LUX-070 | ACHADO_ESTATICO | GUX-012 | Metas de bons Core Web Vitals: LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1, preferencialmente percentil 75 em campo; justificar exceções. |
| LUX-071 | ACHADO_ESTATICO | GUX-012; GUX-013 | Evitar dependências, renderizações, transferências e cálculos sem valor; medir antes de reescrever. |
| LUX-072 | PARCIAL_ESTATICO | — | Mostrar carregamento e processamento com feedback honesto. |
| LUX-073 | NAO_EXECUTADO | — | Distinguir laboratório de dados de campo e reportar ambiente, revisão e condições. |
| LUX-080 | ACHADO_ESTATICO | GUX-011 | Texto externo não entra no DOM como código executável; renderização contextual segura, sem interpolar HTML não confiável. |
| LUX-081 | CONDICIONAL_OU_GOVERNANCA | — | Ocultar UI não é controle de autorização; validar no servidor por perfil, recurso e operação. |
| LUX-082 | ACHADO_ESTATICO | GUX-015 | Minimizar dados pessoais em URLs, storage, logs e telemetria. |
| LUX-083 | PARCIAL_ESTATICO | — | Erros não divulgam segredos, tokens ou detalhes internos sensíveis. |
| LUX-090 | PARCIAL_ESTATICO | — | Linguagem, rótulos e instruções compatíveis com público e tarefa. |
| LUX-091 | PARCIAL_ESTATICO | — | Ações claras, sem ambiguidade; evitar rótulos genéricos sem contexto. |
| LUX-092 | CONDICIONAL_OU_GOVERNANCA | — | Ajuda contextual quando complexidade ou consequências justificarem. |
| LUX-093 | ACHADO_ESTATICO | GUX-008; GUX-009; GUX-010; GUX-016 | Diferenciar estado vazio, filtro sem resultado, erro e falta de permissão. |
| LUX-100 | ACHADO_ESTATICO | GUX-007 | Testar contrato de componentes amplamente reutilizados, incluindo estados e casos negativos. |
| LUX-101 | ACHADO_ESTATICO | GUX-003 | Avaliar páginas pela composição: hierarquia, legibilidade, responsividade, acessibilidade e interação entre componentes. |
| LUX-102 | ACHADO_ESTATICO | GUX-006 | Exercitar tarefas ponta a ponta, incluindo cancelamento, erros e recuperação. |
| LUX-103 | NAO_EXECUTADO | — | Toda prova traz SHA, ambiente, comando/método, resultado observado e limitações. |
| LUX-104 | NAO_EXECUTADO | — | Selecionar testes automatizados/manuais conforme risco; resultado automático verde não comprova usabilidade. |
| LUX-105 | NAO_EXECUTADO | — | Para fluxos críticos, avaliar com usuários representativos quando viável, com registros minimizados. |
| LUX-110 | CONDICIONAL_OU_GOVERNANCA | — | Diferenciar protótipos e sistemas operacionais, com verificação proporcional ao risco. |
| LUX-111 | CONDICIONAL_OU_GOVERNANCA | — | Exceções justificadas, com risco, compensação, aprovador e prazo de revisão. |
| LUX-112 | PARCIAL_ESTATICO | — | Não conformidades: crítica (segurança/função essencial); alta (acessibilidade essencial/jornada crítica); média (impacto material UX/desempenho); baixa (imperfeição localizada). |
| LUX-113 | CONDICIONAL_OU_GOVERNANCA | — | Autochecagem, revisão independente, aceite humano e publicação são atos distintos. |
| LUX-114 | CONDICIONAL_OU_GOVERNANCA | — | Norma evolui por decisão versionada; projetos decidem adoção e evidências localmente. |

## Cobertura objetiva
- 60/60 identificadores extraídos da norma por expressão regular e classificados **administrativamente** para transparência; os estados são classificações de **prova**, não notas de conformidade.
- 20/20 entradas de catálogo foram exercitadas com `renderPage` em runtime JS isolado, não em browser.
- 0/7 larguras executadas em navegador; 0 leituras de tela, 0 zoom, 0 axe, 0 Lighthouse, 0 CWV de campo; **LUX-030/033/034/035/036/061/070/073/104 permanecem sem prova suficiente**.
- Sempre aplicar relevância à fase: `LUX-081` é obrigatório em implementação funcional com autorização, **não** uma falha por inexistência de backend na prévia; `LUX-053/055` não exigem confirmação real de operações que não existem.

## Provas a obter depois
Teclado real (Tab, Shift+Tab, setas, Esc), leitor de tela, reflow 320–1440, zoom 200%/400%, dark/light/sistema, `prefers-reduced-motion`, testes com alvos reais, composição de tabela e grade, CI/teste de snapshot, métricas laboratoriais com ambiente e field CWV. Sem essas evidências não alegar WCAG AA ou cobertura de jornadas.
