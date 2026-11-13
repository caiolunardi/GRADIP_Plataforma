# L — Backlog priorizado

Ordem: severidade (LUX-112), depois alcance (quantas páginas/jornadas), depois dependência estrutural. As ondas agrupam itens que compartilham a mesma correção de raiz. Nenhum item foi implementado nesta auditoria.

| Prioridade | ID | Severidade | Onda | Título | Critério de aceite |
|---|---|---|---|---|---|
| 1 | GUX-001 | alta | 1 — contratos base | Foco perdido para <body> após re-renderização de conteúdo | Para cada controle listado, após ativação por teclado activeElement ≠ BODY e corresponde ao controle ou ao destino documentado; teste automatizado cobre ≥ 1 controle por tipo. |
| 2 | GUX-002 | alta | 1 — contratos base | Diálogo modal sem contenção de foco, sem inert e sem bloqueio de rolagem; landmarks duplicados dentro do diálogo | Tab/Shift+Tab ciclam apenas dentro do diálogo; elementos de fundo inertes; scrollY do documento inalterado ao rolar com modal aberto; axe sem landmark-* nos estados modais. |
| 3 | GUX-003 | alta | 1 — contratos base | Navegação SPA sem título de página, sem anúncio e sem movimento de foco | Para todas as rotas, document.title contém o título da página; após navegação o foco está no h1/main. |
| 4 | GUX-005 | alta | 2 — componentes | Formulários sem obrigatoriedade programática, dicas não associadas e envio vazio tratado como concluído | Campos obrigatórios com required/aria-required; cada dica referenciada; envio vazio gera resumo de erros com links e foco no primeiro erro. |
| 5 | GUX-009 | alta | 2 — componentes | Contraste de texto abaixo de 4,5:1 em grade, fluxo e auditoria | axe color-contrast = 0 violações em todas as rotas/estados/temas da matriz; cálculo manual dos casos de gradiente ≥ 4,5:1. |
| 6 | GUX-011 | alta | 2 — componentes | Nome acessível não contém o rótulo visível (cards de aula e alternador de layout) | axe label-content-name-mismatch = 0. |
| 7 | GUX-012 | alta | 2 — componentes | Regiões roláveis sem acesso por teclado | axe scrollable-region-focusable = 0 em toda a matriz. |
| 8 | GUX-013 | alta | 1 — contratos base | Contrato de renderização inseguro: helpers e templates interpolam dados sem escape | Teste de contrato com payload em todos os campos de todas as fontes retorna 0 elementos ativos. |
| 9 | GUX-004 | média | 2 — componentes | Abas e alternadores com quatro padrões distintos e semântica incompleta | axe/inspeção: cada tablist com tabpanel associado; setas movem seleção; nenhum aria-label repetido incorretamente. |
| 10 | GUX-006 | média | 2 — componentes | Perda de preenchimento ao navegar e limpeza sem confirmação | Navegar com campo sujo pede confirmação; limpar oferece desfazer por ≥ 5 s. |
| 11 | GUX-007 | média | 2 — componentes | Fluxo docente: erros só em toast, regras de entrada permissivas e duplo envio aceito | Erro de vagas aparece ligado ao campo e recebe foco; segundo clique durante processamento não gera nova ação. |
| 12 | GUX-008 | média | 2 — componentes | Região viva do toast oculta antes de receber texto — anúncio provavelmente perdido | Com NVDA+Chrome e VoiceOver+Safari, mensagens são anunciadas em 3 de 3 tentativas. |
| 13 | GUX-014 | média | 1 — contratos base | Quatro implementações de escape e helpers duplicados com contratos divergentes | 1 implementação de escape; consumidores importam da mesma fonte; testes de contrato cobrindo cada primitiva. |
| 14 | GUX-015 | média | 2 — componentes | Betas públicos sem cabeçalhos de segurança HTTP | curl mostra os cinco cabeçalhos; app funciona sem violações de CSP no console. |
| 15 | GUX-016 | média | 2 — componentes | Nomes reais de docentes no snapshot 2027/1 e nos betas públicos, em contradição com a política documentada | Política única registrada e código coerente com ela. |
| 16 | GUX-017 | média | 2 — componentes | Indicador de natureza dos dados no cabeçalho incorreto, obsoleto e oculto no mobile | Para cada rota/estado da matriz, texto do indicador corresponde à fonte de dados exibida, em todas as larguras. |
| 17 | GUX-019 | média | 1 — contratos base | Repositório sem lockfile; build não reproduzível | Lockfile presente; npm ci reproduz hashes dos bundles. |
| 18 | GUX-020 | média | 1 — contratos base | Sem testes automatizados, CI de frontend ou contratos documentados de componentes | CI executa contratos e axe em cada PR. |
| 19 | GUX-021 | média | 2 — componentes | Fluxo docente depende de IDs fixos e quebra se o catálogo mudar | Teste com catálogo alterado não lança exceção. |
| 20 | GUX-022 | média | 2 — componentes | Filtros sem estado de "nenhum resultado" e controles que não produzem efeito | Filtro sem resultado mostra mensagem em todas as páginas; cada select altera a lista ou não existe. |
| 21 | GUX-026 | média | 2 — componentes | Navegação móvel: menu antes do cabeçalho, sem indicação de rolagem, cabeçalho alto e item ativo oculto em categoria fechada | Em 360/390 px, h1 da página visível na primeira dobra; item ativo sempre visível ou indicado. |
| 22 | GUX-034 | média | 2 — componentes | Central de Auditoria: ações com nome genérico, cabeçalho vazio e legenda oculta | Nomes únicos; axe sem empty-table-header; foco no detalhe. |
| 23 | GUX-037 | média | 2 — componentes | Beta público do aluno defasado em relação a main | SHA publicado rastreável por portal. |
| 24 | GUX-041 | média | 1 — contratos base | Erro de execução na renderização deixa a tela anterior com a URL nova, sem mensagem | Exceção induzida em qualquer renderizador exibe estado de erro coerente com a rota; teste automatizado com renderizador que lança. |
| 25 | GUX-044 | média | 2 — componentes | CSS organizado por sobrescrita: seletores redefinidos entre arquivos, !important, especificidade crescente e cores literais | 0 seletores duplicados entre arquivos de base; !important só em utilitários documentados; 0 cores literais fora de tokens nos módulos. |
| 26 | GUX-010 | baixa | 3 — acabamento | Indicador de status da sidebar com contraste 1,33:1 após sobrescrita de tema | Contraste ≥ 3:1 nos dois temas. |
| 27 | GUX-018 | baixa | 3 — acabamento | Portal do aluno embarca todos os módulos de servidores; segmentação por perfil só visual | Bundle do aluno não contém módulos exclusivos de servidores; APIs negam por perfil. |
| 28 | GUX-023 | baixa | 3 — acabamento | Rotas inválidas redirecionam silenciosamente para o início | Rota inválida exibe aviso. |
| 29 | GUX-024 | baixa | 3 — acabamento | Seletor de tema desatualizado após sincronização entre abas | Teste de duas abas: select coerente. |
| 30 | GUX-025 | baixa | 3 — acabamento | Alternador sidebar/abas não expõe estado | Estado anunciado. |
| 31 | GUX-027 | baixa | 3 — acabamento | Ícones inexistentes caem no ícone genérico "info" | Nenhum ícone de módulo resolve para o fallback. |
| 32 | GUX-028 | baixa | 3 — acabamento | Grade e Auditoria usam brilho, escala e gradientes contra o design system | CSS conforme design system ou exceção registrada (LUX-111). |
| 33 | GUX-029 | baixa | 3 — acabamento | Títulos h1 e h2 duplicados e rótulo de aluno no portal de servidores | Nenhum h2 igual ao h1. |
| 34 | GUX-030 | baixa | 3 — acabamento | Grade renderiza as três visões ao mesmo tempo e esconde duas por CSS | INP de campo p75 ≤ 200 ms. |
| 35 | GUX-031 | baixa | 3 — acabamento | Espaçamento de texto (1.4.12) trunca código e departamento nos cards da grade | Sem truncamento com espaçamento WCAG. |
| 36 | GUX-032 | baixa | 3 — acabamento | Indicador de progresso do formulário com ARIA inválido e sem posição atual | axe sem aria-prohibited-attr; foco na seção após clicar. |
| 37 | GUX-033 | baixa | 3 — acabamento | Linhas repetíveis renumeram rótulos e contador não decrementa | Rótulos 1..n contíguos; foco ≠ BODY. |
| 38 | GUX-035 | baixa | 3 — acabamento | Ausência de favicon | Sem 404/HTML para favicon. |
| 39 | GUX-036 | baixa | 3 — acabamento | Estado de filtros e visões da grade não persiste na URL e a rolagem não é restaurada ao voltar | Recarregar mantém visão. |
| 40 | GUX-038 | baixa | 3 — acabamento | Código não utilizado (secoesMenu) | Sem exports mortos. |
| 41 | GUX-039 | baixa | 3 — acabamento | Rolagem suave por script ignora prefers-reduced-motion | Com reduce, rolagem instantânea. |
| 42 | GUX-040 | baixa | 3 — acabamento | Decisões administrativas simuladas (devolver, marcar pronto, ação da Auditoria) sem confirmação nem desfazer | Decisões irreversíveis exigem confirmação explícita ou oferecem desfazer. |
| 43 | GUX-042 | baixa | 3 — acabamento | No modo Abas, o painel de categoria não fecha com Escape nem com clique fora e continua aberto após navegar | Nos três casos o painel fecha; foco volta ao gatilho no Escape. |
| 44 | GUX-043 | baixa | 3 — acabamento | Visão padrão da grade não se adapta a mudança de viewport após o carregamento | Redimensionar de 1440 para 390 sem escolha prévia muda para Agenda. |

## Dependências

- GUX-014 (primitivas únicas) precede GUX-013, GUX-004, GUX-012 e GUX-022: corrigir na primitiva evita quatro correções.
- GUX-001/GUX-003 (foco pós-render e pós-navegação) são um único utilitário no ciclo paintPage/navigate.
- GUX-020 (harness/CI) deve vir na onda 1 para que as demais correções tenham teste de regressão.
- GUX-016 e GUX-028 dependem de decisão humana antes de qualquer mudança.
- GUX-018 e partes de GUX-006/GUX-007 dependem do backend: registrar como requisito, não corrigir no protótipo.
