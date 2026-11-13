# Achados GUX — auditoria de frontend e UX (Grok Bot)

SHA auditado: `4ed21cf52095328140bd15440bcf4f613a2c1de6`. Gerado por `scripts/achados.py` (fonte única).

Total: 44 achados — crítica: 0, alta: 8, média: 17, baixa: 19. Estados: CONFIRMADO: 43, PROVÁVEL: 1.

Nenhum achado é declarado como defeito de funcionalidade de backend adiada; esses pontos aparecem como requisito futuro/risco no próprio achado.

| ID | Severidade | Estado | Título |
|---|---|---|---|
| GUX-001 | alta | CONFIRMADO | Foco perdido para <body> após re-renderização de conteúdo |
| GUX-002 | alta | CONFIRMADO | Diálogo modal sem contenção de foco, sem inert e sem bloqueio de rolagem; landmarks duplicados dentro do diálogo |
| GUX-003 | alta | CONFIRMADO | Navegação SPA sem título de página, sem anúncio e sem movimento de foco |
| GUX-004 | média | CONFIRMADO | Abas e alternadores com quatro padrões distintos e semântica incompleta |
| GUX-005 | alta | CONFIRMADO | Formulários sem obrigatoriedade programática, dicas não associadas e envio vazio tratado como concluído |
| GUX-006 | média | CONFIRMADO | Perda de preenchimento ao navegar e limpeza sem confirmação |
| GUX-007 | média | CONFIRMADO | Fluxo docente: erros só em toast, regras de entrada permissivas e duplo envio aceito |
| GUX-008 | média | PROVÁVEL | Região viva do toast oculta antes de receber texto — anúncio provavelmente perdido |
| GUX-009 | alta | CONFIRMADO | Contraste de texto abaixo de 4,5:1 em grade, fluxo e auditoria |
| GUX-010 | baixa | CONFIRMADO | Indicador de status da sidebar com contraste 1,33:1 após sobrescrita de tema |
| GUX-011 | alta | CONFIRMADO | Nome acessível não contém o rótulo visível (cards de aula e alternador de layout) |
| GUX-012 | alta | CONFIRMADO | Regiões roláveis sem acesso por teclado |
| GUX-013 | alta | CONFIRMADO | Contrato de renderização inseguro: helpers e templates interpolam dados sem escape |
| GUX-014 | média | CONFIRMADO | Quatro implementações de escape e helpers duplicados com contratos divergentes |
| GUX-015 | média | CONFIRMADO | Betas públicos sem cabeçalhos de segurança HTTP |
| GUX-016 | média | CONFIRMADO | Nomes reais de docentes no snapshot 2027/1 e nos betas públicos, em contradição com a política documentada |
| GUX-017 | média | CONFIRMADO | Indicador de natureza dos dados no cabeçalho incorreto, obsoleto e oculto no mobile |
| GUX-018 | baixa | CONFIRMADO | Portal do aluno embarca todos os módulos de servidores; segmentação por perfil só visual |
| GUX-019 | média | CONFIRMADO | Repositório sem lockfile; build não reproduzível |
| GUX-020 | média | CONFIRMADO | Sem testes automatizados, CI de frontend ou contratos documentados de componentes |
| GUX-021 | média | CONFIRMADO | Fluxo docente depende de IDs fixos e quebra se o catálogo mudar |
| GUX-022 | média | CONFIRMADO | Filtros sem estado de "nenhum resultado" e controles que não produzem efeito |
| GUX-023 | baixa | CONFIRMADO | Rotas inválidas redirecionam silenciosamente para o início |
| GUX-024 | baixa | CONFIRMADO | Seletor de tema desatualizado após sincronização entre abas |
| GUX-025 | baixa | CONFIRMADO | Alternador sidebar/abas não expõe estado |
| GUX-026 | média | CONFIRMADO | Navegação móvel: menu antes do cabeçalho, sem indicação de rolagem, cabeçalho alto e item ativo oculto em categoria fechada |
| GUX-027 | baixa | CONFIRMADO | Ícones inexistentes caem no ícone genérico "info" |
| GUX-028 | baixa | CONFIRMADO | Grade e Auditoria usam brilho, escala e gradientes contra o design system |
| GUX-029 | baixa | CONFIRMADO | Títulos h1 e h2 duplicados e rótulo de aluno no portal de servidores |
| GUX-030 | baixa | CONFIRMADO | Grade renderiza as três visões ao mesmo tempo e esconde duas por CSS |
| GUX-031 | baixa | CONFIRMADO | Espaçamento de texto (1.4.12) trunca código e departamento nos cards da grade |
| GUX-032 | baixa | CONFIRMADO | Indicador de progresso do formulário com ARIA inválido e sem posição atual |
| GUX-033 | baixa | CONFIRMADO | Linhas repetíveis renumeram rótulos e contador não decrementa |
| GUX-034 | média | CONFIRMADO | Central de Auditoria: ações com nome genérico, cabeçalho vazio e legenda oculta |
| GUX-035 | baixa | CONFIRMADO | Ausência de favicon |
| GUX-036 | baixa | CONFIRMADO | Estado de filtros e visões da grade não persiste na URL e a rolagem não é restaurada ao voltar |
| GUX-037 | média | CONFIRMADO | Beta público do aluno defasado em relação a main |
| GUX-038 | baixa | CONFIRMADO | Código não utilizado (secoesMenu) |
| GUX-039 | baixa | CONFIRMADO | Rolagem suave por script ignora prefers-reduced-motion |
| GUX-040 | baixa | CONFIRMADO | Decisões administrativas simuladas (devolver, marcar pronto, ação da Auditoria) sem confirmação nem desfazer |
| GUX-041 | média | CONFIRMADO | Erro de execução na renderização deixa a tela anterior com a URL nova, sem mensagem |
| GUX-042 | baixa | CONFIRMADO | No modo Abas, o painel de categoria não fecha com Escape nem com clique fora e continua aberto após navegar |
| GUX-043 | baixa | CONFIRMADO | Visão padrão da grade não se adapta a mudança de viewport após o carregamento |
| GUX-044 | média | CONFIRMADO | CSS organizado por sobrescrita: seletores redefinidos entre arquivos, !important, especificidade crescente e cores literais |

## GUX-001 — Foco perdido para <body> após re-renderização de conteúdo

- **ID:** GUX-001
- **Título:** Foco perdido para <body> após re-renderização de conteúdo
- **Camada:** Componente / Arquitetura
- **Severidade (LUX-112):** alta
- **Requisito LUX:** LUX-032, LUX-022; WCAG 2.2 SC 2.4.3 (Ordem do foco), 2.4.7
- **Arquivo e linha:** src/main.js L32–55 (paintPage reescreve .content-body via innerHTML), L121–212 (handlers que chamam paintPage); src/pages/render.js L18 (tabbar)
- **Componente e páginas afetadas:** Abas (.tabs), botões de semestre/dia/visão da grade, filtros select da grade, origem/Detalhar da Auditoria, ações data-wf-action do fluxo, remover linha repetível, cards de módulo. Páginas: gerenciador-*, diplomas, estrutura, grade, grade-aluno, auditoria, fluxo-grade-*, formulários com linhas repetíveis.
- **Comportamento observado:** Após ativar o controle por teclado, document.activeElement passa a ser BODY; o próximo Tab recomeça do início do documento (skip link). Exceções: célula do mapa de calor (foco restaurado manualmente em main.js) e busca da Auditoria (foco e cursor restaurados).
- **Comportamento esperado:** Foco permanece no controle acionado (ou em seu equivalente recriado) ou é movido deliberadamente para o destino lógico (painel da aba, título da seção, linha seguinte após remoção).
- **Evidência ou reprodução:** evidencias/02-teclado-foco-estado.json testes K03, K05, K06, K13, K17, K18, K28 (campo focoApos… = BODY). Reproduzir: abrir #/servidor/gerenciador-trancamento, Tab até a 2ª aba, Enter, verificar document.activeElement.
- **Impacto para o usuário:** Usuário de teclado/leitor de tela perde a posição a cada interação e precisa percorrer sidebar e cabeçalho novamente; em grade e fluxo docente o custo se repete dezenas de vezes por tarefa.
- **Impacto técnico:** Padrão sistêmico: qualquer novo componente que dispare paintPage herda o defeito; correções pontuais (como a do mapa de calor) se multiplicam.
- **Causa provável e confiança:** paintPage substitui toda a subárvore de conteúdo e não existe contrato de restauração de foco pós-render. Confiança: alta (código + medição).
- **Correção recomendada:** Introduzir utilitário único de restauração de foco pós-render (ex.: chave estável data-focus-key em controles, restaurada após paintPage) e regras de destino para remoções/navegação; aplicar a todos os handlers.
- **Alternativas consideradas:** (a) re-render parcial por componente — mais intrusivo; (b) migrar para framework com reconciliação — desproporcional (ver K-ALTERNATIVAS); (c) correções caso a caso — já mostrou não escalar.
- **Critério de aceite:** Para cada controle listado, após ativação por teclado activeElement ≠ BODY e corresponde ao controle ou ao destino documentado; teste automatizado cobre ≥ 1 controle por tipo.
- **Tipo de teste necessário:** E2E de teclado (Playwright) + revisão manual com leitor de tela.
- **Estado:** CONFIRMADO

## GUX-002 — Diálogo modal sem contenção de foco, sem inert e sem bloqueio de rolagem; landmarks duplicados dentro do diálogo

- **ID:** GUX-002
- **Título:** Diálogo modal sem contenção de foco, sem inert e sem bloqueio de rolagem; landmarks duplicados dentro do diálogo
- **Camada:** Componente
- **Severidade (LUX-112):** alta
- **Requisito LUX:** LUX-032, LUX-031; WCAG 2.4.3, 1.3.1; WAI-ARIA APG Dialog (Modal); docs/UX_COMPONENT_RECIPES.md do design system (modal com trap, ESC, retorno e scroll lock)
- **Arquivo e linha:** src/main.js L65–78 (openModal/closeModal); src/pages/render.js L174–184 (renderModal com <header>/<footer> dentro de role=dialog)
- **Componente e páginas afetadas:** Modal de Ajuda (formulários), Ficha de pessoa, Demonstração (painel), Ficha de disciplina (grade, grade-aluno).
- **Comportamento observado:** Foco inicial em Fechar; o 2º Tab sai do diálogo para o conteúdo de fundo; fundo não recebe inert/aria-hidden; o fundo rola sob o modal (scrollY 538 registrado). ESC e clique no backdrop fecham e o foco retorna ao acionador (correto). axe: landmark-no-duplicate-banner/contentinfo e landmark-unique em todos os estados com modal aberto.
- **Comportamento esperado:** Foco contido no diálogo enquanto aberto, fundo inerte, rolagem de fundo bloqueada, sem landmarks banner/contentinfo extras; manter ESC e retorno de foco.
- **Evidência ou reprodução:** 02-teclado-foco-estado.json K07, K08, K09, K27; 01-axe-resumo.json regras landmark-*. Reproduzir: #/aluno/abertura-form → Ajuda → Tab, Tab.
- **Impacto para o usuário:** Usuário de teclado opera controles invisíveis atrás do modal; leitor de tela lê o fundo; em mobile, rolagem do fundo desorienta.
- **Impacto técnico:** Cada modal novo repete o problema; não há primitiva Dialog compartilhada com contrato.
- **Causa provável e confiança:** Modal construído por insertAdjacentHTML sem primitiva (nem <dialog> nativo com showModal). Confiança: alta.
- **Correção recomendada:** Primitiva Dialog única: preferir <dialog> + showModal() (inércia nativa) ou trap+inert; trocar <header>/<footer> internos por <div>; bloquear rolagem do body; manter retorno de foco.
- **Alternativas consideradas:** Biblioteca externa de diálogo (a11y-dialog) — aceitável, mas nova dependência; manter implementação atual com trap manual — mais código a manter.
- **Critério de aceite:** Tab/Shift+Tab ciclam apenas dentro do diálogo; elementos de fundo inertes; scrollY do documento inalterado ao rolar com modal aberto; axe sem landmark-* nos estados modais.
- **Tipo de teste necessário:** E2E teclado + axe por estado + leitor de tela manual.
- **Estado:** CONFIRMADO

## GUX-003 — Navegação SPA sem título de página, sem anúncio e sem movimento de foco

- **ID:** GUX-003
- **Título:** Navegação SPA sem título de página, sem anúncio e sem movimento de foco
- **Camada:** Arquitetura / Página
- **Severidade (LUX-112):** alta
- **Requisito LUX:** LUX-032 (foco tratado em SPA), LUX-041; WCAG 2.4.2 (Título da página), 2.4.3
- **Arquivo e linha:** src/main.js L24 (document.title definido uma vez), L56–64 (navigate: replaceState + scrollTo, sem foco/anúncio)
- **Componente e páginas afetadas:** Shell, sidebar, cards de módulo; todas as 19 rotas.
- **Comportamento observado:** document.title permanece "GRADIP — Portal do Aluno"/"… Servidores" em todas as rotas; ao navegar por card, o foco cai em BODY; ao navegar pela sidebar, o foco permanece no link (h1 atualizado, mas nada anunciado).
- **Comportamento esperado:** Título único por rota (ex.: "Grade Horária — GRADIP Servidores"), foco movido para o h1/main (tabindex=-1 já existe em main#main-content) ou anúncio em região viva após troca de rota.
- **Evidência ou reprodução:** 02-teclado-foco-estado.json K03, K04, K25.
- **Impacto para o usuário:** Usuário de leitor de tela não percebe a troca de página; histórico/abas do navegador indistinguíveis.
- **Impacto técnico:** Correção simples e centralizada em navigate().
- **Causa provável e confiança:** Roteador hash sem etapa pós-navegação. Confiança: alta.
- **Correção recomendada:** Em navigate(): definir document.title por rota, mover foco para o h1 (tabindex=-1) e preservar scroll top; testar com leitor de tela.
- **Alternativas consideradas:** Região aria-live anunciando a rota (complementar, não substitui título).
- **Critério de aceite:** Para todas as rotas, document.title contém o título da página; após navegação o foco está no h1/main.
- **Tipo de teste necessário:** E2E + leitor de tela.
- **Estado:** CONFIRMADO

## GUX-004 — Abas e alternadores com quatro padrões distintos e semântica incompleta

- **ID:** GUX-004
- **Título:** Abas e alternadores com quatro padrões distintos e semântica incompleta
- **Camada:** Componente
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-002, LUX-012, LUX-023, LUX-031, LUX-042; APG Tabs
- **Arquivo e linha:** src/pages/render.js L18 (tabbar role=tablist, aria-label fixo "Seções do gerenciador"); src/modules/auditoria-preview.js L48 (nav.aud-tabs com aria-pressed); src/modules/grade-preview.js L134–153 (grupos aria-pressed); grade-workflow-preview.js (wf-steps como links de navegação)
- **Componente e páginas afetadas:** Gerenciadores, Diplomas, Estrutura (tabbar); Auditoria (origens); Grade (semestre/dia/visão); Fluxo da grade (etapas).
- **Comportamento observado:** tabbar: role=tab/aria-selected, mas sem aria-controls, sem role=tabpanel, sem tabindex itinerante e sem setas; o mesmo aria-label "Seções do gerenciador" aparece em Diplomas e Estrutura. Auditoria usa <nav> com botões aria-pressed (nav não é para filtros). Grade e fluxo usam outros dois padrões.
- **Comportamento esperado:** Um contrato de Tabs (APG) e um de Grupo de alternância (aria-pressed) documentados, com escolha justificada por caso; rótulos contextualizados.
- **Evidência ou reprodução:** 02-teclado-foco-estado.json K05, K28; leitura de código nas linhas indicadas.
- **Impacto para o usuário:** Comportamento de teclado imprevisível entre telas; leitor de tela anuncia "Seções do gerenciador" em página de Diplomas.
- **Impacto técnico:** Duplicação de padrão; cada correção precisa ser feita quatro vezes.
- **Causa provável e confiança:** Ausência de inventário/contrato antes de criar variantes (LUX-023). Confiança: alta.
- **Correção recomendada:** Definir primitiva Tabs (setas, Home/End, roving tabindex, tabpanel) e ToggleGroup; migrar os quatro usos; aria-label recebido por parâmetro.
- **Alternativas consideradas:** Converter todos para ToggleGroup (mais simples, sem tabpanel) — aceitável se o conteúdo não for painel.
- **Critério de aceite:** axe/inspeção: cada tablist com tabpanel associado; setas movem seleção; nenhum aria-label repetido incorretamente.
- **Tipo de teste necessário:** Unidade de contrato + E2E teclado.
- **Estado:** CONFIRMADO

## GUX-005 — Formulários sem obrigatoriedade programática, dicas não associadas e envio vazio tratado como concluído

- **ID:** GUX-005
- **Título:** Formulários sem obrigatoriedade programática, dicas não associadas e envio vazio tratado como concluído
- **Camada:** Componente / Jornada
- **Severidade (LUX-112):** alta
- **Requisito LUX:** LUX-050, LUX-051, LUX-054; WCAG 3.3.2, 1.3.1, 1.3.5
- **Arquivo e linha:** src/pages/render.js L79–90 (renderField), L91–102 (renderForm, form novalidate, botão Simular envio); src/modules/catalog.js (asterisco no texto do rótulo); src/main.js L188, L249–251
- **Componente e páginas afetadas:** Campo, Formulário multi-seção. Páginas: abertura-form, exclusao-form, trancamento-parcial, trancamento-total, colacao-form.
- **Comportamento observado:** 0 required/aria-required, 0 aria-describedby, 0 autocomplete; 5 rótulos com "*" sem legenda explicando o asterisco; "Simular envio" com todos os campos vazios exibe toast "Prévia concluída: nenhum pedido foi enviado ou registrado."
- **Comportamento esperado:** Obrigatoriedade explicada e programática; dicas associadas por aria-describedby; autocomplete em dados pessoais (nome, e-mail, Número USP quando aplicável); a prévia demonstra validação de usabilidade antes de "concluir".
- **Evidência ou reprodução:** 02-teclado-foco-estado.json K10.
- **Impacto para o usuário:** Aluno não sabe o que é obrigatório; leitor de tela não lê as instruções; a prévia ensina um fluxo em que erro não existe.
- **Impacto técnico:** Quando o backend chegar, o contrato de campo precisará ser refeito.
- **Causa provável e confiança:** renderField não modela required/hint/erro. Confiança: alta.
- **Correção recomendada:** Estender contrato de campo: required, aria-describedby para dica/erro, autocomplete, legenda de obrigatoriedade; validação de usabilidade client-side não autoritativa com resumo de erros.
- **Alternativas consideradas:** Manter novalidate e usar validação própria acessível (recomendado) vs validação nativa do navegador (mensagens pouco controláveis).
- **Critério de aceite:** Campos obrigatórios com required/aria-required; cada dica referenciada; envio vazio gera resumo de erros com links e foco no primeiro erro.
- **Tipo de teste necessário:** Unidade de contrato do campo + E2E + leitor de tela.
- **Estado:** CONFIRMADO

## GUX-006 — Perda de preenchimento ao navegar e limpeza sem confirmação

- **ID:** GUX-006
- **Título:** Perda de preenchimento ao navegar e limpeza sem confirmação
- **Camada:** Jornada
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-052, LUX-053
- **Arquivo e linha:** src/main.js L56–64 (navigate reseta), L189–193 (reset-form)
- **Componente e páginas afetadas:** Formulários do aluno.
- **Comportamento observado:** Preencher campos, ir para outra rota e voltar (Back) → campos vazios. "Limpar prévia" apaga tudo sem confirmação ou desfazer.
- **Comportamento esperado:** Aviso antes de sair com alterações ou rascunho local efêmero sem dados pessoais (respeitando LUX-082); limpeza com confirmação ou desfazer.
- **Evidência ou reprodução:** 02-teclado-foco-estado.json K11, K12.
- **Impacto para o usuário:** Retrabalho; risco maior quando houver formulários reais longos.
- **Impacto técnico:** Rascunho persistente depende de política de privacidade — decisão pendente.
- **Causa provável e confiança:** Estado de formulário vive só no DOM. Confiança: alta.
- **Correção recomendada:** Guarda de saída (confirmar) e desfazer na limpeza agora; rascunho persistente apenas após decisão de privacidade (requisito futuro, ligado ao backend).
- **Alternativas consideradas:** sessionStorage sem dados pessoais (aceitável em prévia).
- **Critério de aceite:** Navegar com campo sujo pede confirmação; limpar oferece desfazer por ≥ 5 s.
- **Tipo de teste necessário:** E2E.
- **Estado:** CONFIRMADO

## GUX-007 — Fluxo docente: erros só em toast, regras de entrada permissivas e duplo envio aceito

- **ID:** GUX-007
- **Título:** Fluxo docente: erros só em toast, regras de entrada permissivas e duplo envio aceito
- **Camada:** Jornada / Componente
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-051, LUX-055, LUX-004
- **Arquivo e linha:** src/modules/grade-workflow-preview.js L149–186 (runGradeFlowAction)
- **Componente e páginas afetadas:** Formulário do docente, etapas do fluxo (fluxo-grade-docente, -revisao, -consolidacao).
- **Comportamento observado:** Vagas vazias aceitas como 0; "Domingo" aceito; erro de vagas exibido apenas no toast, sem aria-invalid nem mensagem junto ao campo; foco vai a BODY após enviar; segundo envio imediato aceito.
- **Comportamento esperado:** Mensagem junto ao campo (aria-invalid + describedby), foco no campo com erro, botão desabilitado/estado de processamento durante envio. Validação autoritativa permanece no servidor (futuro).
- **Evidência ou reprodução:** 02-teclado-foco-estado.json K18; 05-unidade-contratos.json U10.
- **Impacto para o usuário:** Docente não localiza o erro; possível duplicidade de submissões quando houver backend.
- **Impacto técnico:** Regras de domínio (dias válidos, vagas obrigatórias) ainda não decididas — registrar como requisito, não como defeito de backend.
- **Causa provável e confiança:** Feedback centralizado em toast. Confiança: alta.
- **Correção recomendada:** Padrão de erro por campo + resumo; trava de envio na UI; decidir regras de domínio com a Secretaria.
- **Alternativas consideradas:** Somente desabilitar botão (insuficiente para acessibilidade).
- **Critério de aceite:** Erro de vagas aparece ligado ao campo e recebe foco; segundo clique durante processamento não gera nova ação.
- **Tipo de teste necessário:** Unidade (regras) + E2E.
- **Estado:** CONFIRMADO

## GUX-008 — Região viva do toast oculta antes de receber texto — anúncio provavelmente perdido

- **ID:** GUX-008
- **Título:** Região viva do toast oculta antes de receber texto — anúncio provavelmente perdido
- **Camada:** Componente
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-054, LUX-072; WCAG 4.1.3 (Mensagens de status)
- **Arquivo e linha:** src/pages/render.js L58 (toast role=status hidden); src/main.js L79–85 (textContent e depois hidden=false; timeout 4500 ms)
- **Componente e páginas afetadas:** Toast em todas as páginas.
- **Comportamento observado:** O elemento role=status está hidden (fora da árvore de acessibilidade) no momento em que o texto é inserido; alguns leitores de tela não anunciam mudanças em regiões que acabaram de surgir. Mensagem some após 4,5 s.
- **Comportamento esperado:** Região viva sempre presente e visível na árvore (vazia quando inativa); texto inserido após a região existir; tempo suficiente ou mensagem persistente para erros.
- **Evidência ou reprodução:** 02-teclado-foco-estado.json K26 (estado do DOM). Teste com NVDA/VoiceOver NAO_EXECUTADO.
- **Impacto para o usuário:** Usuário de leitor de tela pode não saber o resultado de "Simular envio" e das ações do fluxo.
- **Impacto técnico:** Toast é o único canal de feedback do fluxo docente (ver GUX-007).
- **Causa provável e confiança:** Ordem textContent→hidden=false. Confiança: média (depende do leitor de tela).
- **Correção recomendada:** Manter região viva permanente (visualmente oculta quando vazia), limpar e reescrever texto; erros não devem depender só de toast.
- **Alternativas consideradas:** role=alert para erros (assertivo).
- **Critério de aceite:** Com NVDA+Chrome e VoiceOver+Safari, mensagens são anunciadas em 3 de 3 tentativas.
- **Tipo de teste necessário:** Leitor de tela manual.
- **Estado:** PROVÁVEL

## GUX-009 — Contraste de texto abaixo de 4,5:1 em grade, fluxo e auditoria

- **ID:** GUX-009
- **Título:** Contraste de texto abaixo de 4,5:1 em grade, fluxo e auditoria
- **Camada:** Componente / Acessibilidade
- **Severidade (LUX-112):** alta
- **Requisito LUX:** LUX-033; WCAG 1.4.3
- **Arquivo e linha:** src/design/grade-workflow-preview.css (.wf-type, .wf-chip-info, .wf-mini-lesson, cores literais); src/design/grade-preview.css (.gp-aula-natureza, natureza livre #c34b91, .gp-calor-n3, .gp-modal-action); src/design/auditoria-preview.css (aud-deny; .aud-head gradiente)
- **Componente e páginas afetadas:** Cards de aula, mapa de calor, chips do fluxo, selos da auditoria, cabeçalho da auditoria. Páginas: grade, grade-aluno, fluxo-grade-*, auditoria.
- **Comportamento observado:** axe (color-contrast, serious): fluxo (tema claro) 4,01–4,33:1 em texto 8–10 px bold; .gp-aula-natureza no escuro #238052 sobre #101e28 = 3,45:1; natureza livre #c34b91 sobre branco = 4,43:1; aud-deny #995f0d sobre #f6ebe0 = 4,47:1. Cálculo próprio sobre cores computadas: .gp-calor-n3 (claro) branco sobre #3b82f6 = 3,68:1 em 13 px/800 (7 células com 'Todos'); .gp-modal-action livre branco sobre #c34b91 = 4,43:1; .aud-head no escuro inicia em #2d8ad1 com texto branco 13 px = 3,71:1.
- **Comportamento esperado:** ≥ 4,5:1 para texto normal (texto em negrito só é "grande" a partir de 14 pt ≈ 18,66 px).
- **Evidência ou reprodução:** 01-axe-resumo.json regra color-contrast (53 execuções, 567 nós); 01-axe-responsivo.json nós; cores computadas em evidencias/06-verificacoes-pontuais.json (coresComputadas: mapa de calor e hero, claro/escuro) e razões calculadas pela fórmula de luminância relativa WCAG (H §4).
- **Impacto para o usuário:** Baixa visão e telas em ambiente iluminado: rótulos de natureza, vagas e decisões ilegíveis.
- **Impacto técnico:** Cores literais fora dos tokens dificultam correção global.
- **Causa provável e confiança:** Tokens locais por módulo sem verificação de contraste. Confiança: alta (axe + cálculo). A parte do .aud-head é PROVÁVEL: depende da posição do texto sobre o gradiente.
- **Correção recomendada:** Mover cores para tokens semânticos do tema com pares verificados; aumentar tamanho mínimo (8–10 px é pequeno demais); verificação automática de contraste em CI.
- **Alternativas consideradas:** Escurecer apenas os textos (rápido) vs redefinir paleta de natureza (consistente).
- **Critério de aceite:** axe color-contrast = 0 violações em todas as rotas/estados/temas da matriz; cálculo manual dos casos de gradiente ≥ 4,5:1.
- **Tipo de teste necessário:** axe automatizado + verificação manual de gradientes.
- **Estado:** CONFIRMADO

## GUX-010 — Indicador de status da sidebar com contraste 1,33:1 após sobrescrita de tema

- **ID:** GUX-010
- **Título:** Indicador de status da sidebar com contraste 1,33:1 após sobrescrita de tema
- **Camada:** Componente
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-033; WCAG 1.4.11
- **Arquivo e linha:** src/design/legacy-look.css (sidebar branca) sobre .status-dot de styles.css
- **Componente e páginas afetadas:** Rodapé da sidebar ("Protótipo visual").
- **Comportamento observado:** Ponto #a6efc9 sobre fundo branco = 1,33:1. O texto ao lado comunica o estado, logo o ponto é redundante.
- **Comportamento esperado:** Indicador ≥ 3:1 ou explicitamente decorativo.
- **Evidência ou reprodução:** Cálculo próprio (N-EVIDENCIAS §contraste).
- **Impacto para o usuário:** Impacto mínimo — informação também em texto.
- **Impacto técnico:** Sintoma da cascata styles.css → legacy-look.css sem revisão de pares.
- **Causa provável e confiança:** Sobrescrita de fundo sem ajuste da cor do ponto. Confiança: alta.
- **Correção recomendada:** Ajustar token do ponto no tema claro.
- **Alternativas consideradas:** Remover ponto.
- **Critério de aceite:** Contraste ≥ 3:1 nos dois temas.
- **Tipo de teste necessário:** Cálculo/inspeção.
- **Estado:** CONFIRMADO

## GUX-011 — Nome acessível não contém o rótulo visível (cards de aula e alternador de layout)

- **ID:** GUX-011
- **Título:** Nome acessível não contém o rótulo visível (cards de aula e alternador de layout)
- **Camada:** Componente
- **Severidade (LUX-112):** alta
- **Requisito LUX:** LUX-031, LUX-091; WCAG 2.5.3 (Rótulo no nome)
- **Arquivo e linha:** src/modules/grade-preview.js L71–75 (aria-label do card omite código/departamento visíveis); src/pages/render.js L21–59 (toggle-layout aria-label "Alternar entre sidebar e abas" com texto visível "Abas"/"Menu")
- **Componente e páginas afetadas:** Card de aula (grade, grade-aluno, agenda), botão Abas/Menu do cabeçalho.
- **Comportamento observado:** axe label-content-name-mismatch (serious): 42 execuções, 338 nós; no modo Abas, o texto visível "Menu" não está no nome.
- **Comportamento esperado:** Nome acessível começa pelo texto visível (ex.: "PSA-DEMO-21 Introdução à Pesquisa, segunda 08:00–10:00…"; "Menu — alternar navegação").
- **Evidência ou reprodução:** 01-axe-resumo.json regra label-content-name-mismatch; K22.
- **Impacto para o usuário:** Usuários de comando de voz não conseguem acionar o controle dizendo o que veem.
- **Impacto técnico:** Correção local nos dois geradores de markup.
- **Causa provável e confiança:** aria-label escrito à mão sobrescreve o texto. Confiança: alta.
- **Correção recomendada:** Remover aria-label onde o texto basta ou incluir o texto visível no início; para o alternador, usar aria-pressed e rótulo estável.
- **Alternativas consideradas:** aria-labelledby apontando para os textos visíveis.
- **Critério de aceite:** axe label-content-name-mismatch = 0.
- **Tipo de teste necessário:** axe + teste de voz manual (opcional).
- **Estado:** CONFIRMADO

## GUX-012 — Regiões roláveis sem acesso por teclado

- **ID:** GUX-012
- **Título:** Regiões roláveis sem acesso por teclado
- **Camada:** Componente / Responsividade
- **Severidade (LUX-112):** alta
- **Requisito LUX:** LUX-032, LUX-035, LUX-063; WCAG 2.1.1
- **Arquivo e linha:** src/pages/render.js L19 (table → .table-scroll); grade-workflow-preview.js (.wf-table-scroll); auditoria-preview.js L52 (.aud-table-wrap); render.js L174–184 (.modal-body)
- **Componente e páginas afetadas:** Tabelas de Estrutura (em 320 px), Fluxo da grade, Auditoria (filtro sem resultado), Pessoas (filtro sem resultado), corpo do modal da disciplina.
- **Comportamento observado:** axe scrollable-region-focusable (serious) em 28 execuções. A grade semanal (.gp-quadro-scroll) já usa role=region + tabindex=0 + aria-label — padrão correto existente, não reaproveitado.
- **Comportamento esperado:** Toda região com overflow rolável recebe tabindex=0, role=region e nome, ou conteúdo focável interno.
- **Evidência ou reprodução:** 01-axe-resumo.json regra scrollable-region-focusable.
- **Impacto para o usuário:** Usuário de teclado não vê colunas/linhas cortadas.
- **Impacto técnico:** Padrão correto já existe no código (grade-preview.js L81).
- **Causa provável e confiança:** Ausência de componente Tabela com contrato de rolagem. Confiança: alta.
- **Correção recomendada:** Componente TableScroll único com o padrão da grade semanal; aplicar aos quatro containers.
- **Alternativas consideradas:** Tabelas responsivas em cartões no mobile (mais trabalho, ver GUX de páginas).
- **Critério de aceite:** axe scrollable-region-focusable = 0 em toda a matriz.
- **Tipo de teste necessário:** axe + teclado.
- **Estado:** CONFIRMADO

## GUX-013 — Contrato de renderização inseguro: helpers e templates interpolam dados sem escape

- **ID:** GUX-013
- **Título:** Contrato de renderização inseguro: helpers e templates interpolam dados sem escape
- **Camada:** Segurança / Arquitetura
- **Severidade (LUX-112):** alta
- **Requisito LUX:** LUX-080; OWASP DOM XSS Prevention
- **Arquivo e linha:** src/pages/render.js L9 (button: rótulo cru), L10 (note), L11 (panel: título/subtítulo crus), L104 (data-id="'+p.id+'"), L126, L144 (d.periodo/d.creditos); src/modules/grade-workflow-preview.js L36 (card: título cru), L72 (d.id/d.semestre), L97 (data-course-id)
- **Componente e páginas afetadas:** Helpers button/note/panel/card; Pessoas, Diplomas, Estrutura, Fluxo da grade e Conferência.
- **Comportamento observado:** Com dados sintéticos contendo <img src=x onerror=…> nos campos de identificação, o markup gerado contém o elemento ativo: fluxo-grade 2 ocorrências, revisão 5, pessoas 2, diplomas 2, estrutura 2. Campos digitáveis do usuário, Auditoria e Grade são escapados (OK). Hoje as fontes são constantes do repositório, portanto não há vetor explorável no beta.
- **Comportamento esperado:** Escape por padrão em toda interpolação; HTML confiável só por API explícita (ex.: trusted html marcado).
- **Evidência ou reprodução:** 05-unidade-contratos.json U03, U05 (FALHA) e U04, U06, U07 (OK). Execução com dados fictícios em memória, sem alterar src/.
- **Impacto para o usuário:** Nenhum impacto hoje; quando dados vierem de API/planilha, nomes ou IDs maliciosos executariam script na sessão do servidor.
- **Impacto técnico:** Torna-se crítica no momento em que o backend for conectado sem mudar o contrato.
- **Causa provável e confiança:** Helpers aceitam HTML por conveniência (composição por concatenação). Confiança: alta.
- **Correção recomendada:** Template com escape automático (ex.: função tag html`` que escapa interpolações e aceita fragmentos marcados); remover parâmetros "crus"; teste de contrato com payloads; avaliar Trusted Types + CSP no futuro.
- **Alternativas consideradas:** Escapar caso a caso (frágil); usar DOM API/textContent (verboso); framework com escape por padrão (desproporcional isoladamente).
- **Critério de aceite:** Teste de contrato com payload em todos os campos de todas as fontes retorna 0 elementos ativos.
- **Tipo de teste necessário:** Unidade de contrato (DOM) em CI.
- **Estado:** CONFIRMADO

## GUX-014 — Quatro implementações de escape e helpers duplicados com contratos divergentes

- **ID:** GUX-014
- **Título:** Quatro implementações de escape e helpers duplicados com contratos divergentes
- **Camada:** Arquitetura
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-011, LUX-012, LUX-023
- **Arquivo e linha:** src/pages/render.js L7 (esc), L9 (button sem escape); src/modules/grade-preview.js L44 (esc); src/modules/grade-workflow-preview.js L5 (escapeHtml), L35 (button com escape); src/modules/auditoria-preview.js (esc)
- **Componente e páginas afetadas:** button ×2, tag ×2, card ×2, select ×2, esc ×4.
- **Comportamento observado:** Mesma regex de escape copiada 4 vezes; button() em render.js não escapa o rótulo e o de workflow escapa — o mesmo nome com contratos opostos.
- **Comportamento esperado:** Um módulo de primitivas com API e contrato únicos (LUX-020).
- **Evidência ou reprodução:** 05-unidade-contratos.json U08; leitura de código.
- **Impacto para o usuário:** Indireto (inconsistências visuais e de segurança).
- **Impacto técnico:** Raiz estrutural de GUX-013 e de divergências visuais.
- **Causa provável e confiança:** Módulos V1.x criados isoladamente. Confiança: alta.
- **Correção recomendada:** Extrair src/ui/primitives (esc, html, button, tag, card, select, field, table) com documentação e testes; migrar módulos gradualmente.
- **Alternativas consideradas:** Manter duplicação com testes espelhados (custo recorrente).
- **Critério de aceite:** 1 implementação de escape; consumidores importam da mesma fonte; testes de contrato cobrindo cada primitiva.
- **Tipo de teste necessário:** Unidade.
- **Estado:** CONFIRMADO

## GUX-015 — Betas públicos sem cabeçalhos de segurança HTTP

- **ID:** GUX-015
- **Título:** Betas públicos sem cabeçalhos de segurança HTTP
- **Camada:** Segurança
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-080 (defesa em profundidade); OWASP Secure Headers
- **Arquivo e linha:** wrangler.jsonc, wrangler.servidores.jsonc (sem headers); ausência de public/_headers
- **Componente e páginas afetadas:** Ambos os portais.
- **Comportamento observado:** Respostas sem Content-Security-Policy, X-Frame-Options/frame-ancestors, X-Content-Type-Options, Referrer-Policy e Permissions-Policy; apenas cache-control e NEL da Cloudflare.
- **Comportamento esperado:** CSP restritiva (script-src 'self'), frame-ancestors 'none', nosniff, Referrer-Policy strict-origin-when-cross-origin.
- **Evidência ou reprodução:** curl -sI nas duas URLs beta (N-EVIDENCIAS §segurança).
- **Impacto para o usuário:** Sem impacto direto hoje (sem login/dados sensíveis); clickjacking e injeção sem mitigação secundária.
- **Impacto técnico:** Alteração de configuração Cloudflare está fora deste mandato.
- **Causa provável e confiança:** Deploy estático padrão. Confiança: alta.
- **Correção recomendada:** Em rodada autorizada: adicionar cabeçalhos (arquivo _headers de static assets ou configuração do Worker) e validar que o app não usa inline script (index.html confirma módulo externo).
- **Alternativas consideradas:** CSP em <meta> (não cobre frame-ancestors).
- **Critério de aceite:** curl mostra os cinco cabeçalhos; app funciona sem violações de CSP no console.
- **Tipo de teste necessário:** Verificação HTTP + E2E.
- **Estado:** CONFIRMADO

## GUX-016 — Nomes reais de docentes no snapshot 2027/1 e nos betas públicos, em contradição com a política documentada

- **ID:** GUX-016
- **Título:** Nomes reais de docentes no snapshot 2027/1 e nos betas públicos, em contradição com a política documentada
- **Camada:** Segurança / Governança de dados
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-082, LUX-110; política D-015 em Contexto/README.md
- **Arquivo e linha:** src/modules/grade-2027-1-snapshot.js (52 registros, campo docente); Contexto/README.md ("Nenhum dado institucional real… no beta visual"); docs/GRADE_HORARIA_PREVIA.md (cabeçalho "dados integralmente fictícios")
- **Componente e páginas afetadas:** Grade Horária (aluno e servidores).
- **Comportamento observado:** O snapshot contém nomes de docentes extraídos da planilha fornecida; os bundles publicados dos dois portais também os contêm (o de servidores é idêntico ao build do SHA auditado). A documentação do próprio arquivo afirma autorização do responsável, mas o README de contexto e o documento da grade dizem o contrário. Esta auditoria não reproduz nenhum nome.
- **Comportamento esperado:** Uma única política vigente e coerente; se dados reais forem autorizados, registro de decisão versionado e indicação na UI (ver GUX-017).
- **Evidência ou reprodução:** Leitura de código e docs; contagem de presença no bundle publicado do aluno (index-Cw_clsJ3.js): 42 de 42 nomes distintos presentes — apenas contagem, nenhum nome extraído ou registrado. Varredura de sanitização das evidências: 0 ocorrências de 42 nomes / 84 sobrenomes.
- **Impacto para o usuário:** Docentes expostos em grade 'não oficial' pública; risco reputacional se horários divergirem dos oficiais.
- **Impacto técnico:** Decisão humana pendente; não é defeito técnico em si.
- **Causa provável e confiança:** Evolução V1.9 sem atualização da política. Confiança: alta.
- **Correção recomendada:** Decisão do responsável: (a) ratificar e documentar, ou (b) substituir por pseudônimos no beta. Não alterar até decisão.
- **Alternativas consideradas:** Exibir apenas departamento.
- **Critério de aceite:** Política única registrada e código coerente com ela.
- **Tipo de teste necessário:** Revisão documental.
- **Estado:** CONFIRMADO

## GUX-017 — Indicador de natureza dos dados no cabeçalho incorreto, obsoleto e oculto no mobile

- **ID:** GUX-017
- **Título:** Indicador de natureza dos dados no cabeçalho incorreto, obsoleto e oculto no mobile
- **Camada:** Página / Componente
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-054, LUX-110, LUX-062, LUX-090
- **Arquivo e linha:** src/pages/render.js L47 (chip calculado só em renderShell); src/main.js L27–31 (initShell) e L32–55 (paintPage não atualiza o chip); src/styles.css L177–191 (.chip-test oculto ≤ 790 px)
- **Componente e páginas afetadas:** Chip do cabeçalho; Grade, Grade do aluno e todas as rotas após navegação.
- **Comportamento observado:** Entrando por Pessoas e navegando para a Grade: chip "Dados fictícios" sobre a planilha 2027/1 ("Prévia da planilha 2027/1 — não oficial"). Carregando a Grade e trocando para 2026/2: chip "Prévia 2027/1" sobre "Cenário fictício". O chip continua "Prévia 2027/1" em Pessoas. Em 390 px o chip não é exibido.
- **Comportamento esperado:** Indicador por tela, sempre correto e visível em todas as larguras.
- **Evidência ou reprodução:** evidencias/06-verificacoes-pontuais.json (chip) e capturas aluno-grade-aluno-1440-dark-estado.jpg.
- **Impacto para o usuário:** Usuário pode tomar dados reais por fictícios (ou o contrário) — exatamente o que o indicador existe para evitar.
- **Impacto técnico:** Estado do shell fora do ciclo de paintPage.
- **Causa provável e confiança:** Chip faz parte do shell renderizado uma vez. Confiança: alta.
- **Correção recomendada:** Mover o indicador para o conteúdo da página (ou atualizá-lo em paintPage) e mantê-lo visível no mobile.
- **Alternativas consideradas:** Banner por página apenas (já existe .gp-alerta na grade).
- **Critério de aceite:** Para cada rota/estado da matriz, texto do indicador corresponde à fonte de dados exibida, em todas as larguras.
- **Tipo de teste necessário:** E2E.
- **Estado:** CONFIRMADO

## GUX-018 — Portal do aluno embarca todos os módulos de servidores; segmentação por perfil só visual

- **ID:** GUX-018
- **Título:** Portal do aluno embarca todos os módulos de servidores; segmentação por perfil só visual
- **Camada:** Arquitetura / Segurança
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-081, LUX-071
- **Arquivo e linha:** src/modules/catalog.js L105–119 (perfisDemo, podeVisualizar); build --mode aluno (20 módulos, sem divisão de código)
- **Componente e páginas afetadas:** Bundle do portal do aluno.
- **Comportamento observado:** O bundle do aluno (102,59 kB) contém Central de Auditoria, fluxo docente e textos de permissões; a ocultação é feita na UI.
- **Comportamento esperado:** Para o protótipo, aceitável; no sistema operacional, autorização no servidor (LUX-081) e, preferencialmente, bundles separados por público.
- **Evidência ou reprodução:** Inspeção dos bundles gerados (build local) e strings do bundle.
- **Impacto para o usuário:** Nenhum hoje (dados fictícios).
- **Impacto técnico:** Requisito futuro dependente do backend — não é defeito do beta.
- **Causa provável e confiança:** Um só entrypoint para dois públicos. Confiança: alta.
- **Correção recomendada:** Registrar como requisito: autorização no servidor + import dinâmico por portal.
- **Alternativas consideradas:** Dois entrypoints Vite.
- **Critério de aceite:** Bundle do aluno não contém módulos exclusivos de servidores; APIs negam por perfil.
- **Tipo de teste necessário:** Análise de bundle + testes de API (futuro).
- **Estado:** CONFIRMADO

## GUX-019 — Repositório sem lockfile; build não reproduzível

- **ID:** GUX-019
- **Título:** Repositório sem lockfile; build não reproduzível
- **Camada:** Arquitetura
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-014, ENGINEERING_BASELINE (proveniência), LUX-103
- **Arquivo e linha:** package.json (vite ^7.1.0, wrangler ^4.40.0; sem package-lock.json)
- **Componente e páginas afetadas:** Build/deploy.
- **Comportamento observado:** npm install resolveu vite 7.3.8 e wrangler 4.161.0 nesta auditoria; outra máquina pode resolver outras versões.
- **Comportamento esperado:** Lockfile versionado e npm ci no build/deploy.
- **Evidência ou reprodução:** git ls-files; log de instalação (N-EVIDENCIAS).
- **Impacto para o usuário:** Indireto.
- **Impacto técnico:** Builds diferentes para o mesmo SHA; auditoria de dependências impossível.
- **Causa provável e confiança:** Lockfile nunca commitado. Confiança: alta.
- **Correção recomendada:** Em rodada autorizada, gerar e versionar package-lock.json; usar npm ci.
- **Alternativas consideradas:** pnpm/yarn lock.
- **Critério de aceite:** Lockfile presente; npm ci reproduz hashes dos bundles.
- **Tipo de teste necessário:** Build duplo comparando hashes.
- **Estado:** CONFIRMADO

## GUX-020 — Sem testes automatizados, CI de frontend ou contratos documentados de componentes

- **ID:** GUX-020
- **Título:** Sem testes automatizados, CI de frontend ou contratos documentados de componentes
- **Camada:** Arquitetura
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-020, LUX-100, LUX-104, LUX-036
- **Arquivo e linha:** package.json (scripts sem test/lint); ausência de .github/workflows
- **Componente e páginas afetadas:** Todos.
- **Comportamento observado:** Nenhum script de teste, lint ou verificação de tipos; nenhum componente com contrato (objetivo, estados, semântica, critérios de teste).
- **Comportamento esperado:** Harness mínimo (unidade de contrato + axe + teclado) rodando em CI.
- **Evidência ou reprodução:** package.json; ls do repositório.
- **Impacto para o usuário:** Indireto: regressões de acessibilidade chegam ao beta.
- **Impacto técnico:** Esta auditoria entrega scripts de diagnóstico reaproveitáveis (não são suíte de CI).
- **Causa provável e confiança:** Fase de protótipo visual. Confiança: alta.
- **Correção recomendada:** Adotar os scripts desta auditoria como semente de suíte; CI com axe e contratos; contratos por componente em docs.
- **Alternativas consideradas:** Apenas revisão manual (não escala).
- **Critério de aceite:** CI executa contratos e axe em cada PR.
- **Tipo de teste necessário:** —
- **Estado:** CONFIRMADO

## GUX-021 — Fluxo docente depende de IDs fixos e quebra se o catálogo mudar

- **ID:** GUX-021
- **Título:** Fluxo docente depende de IDs fixos e quebra se o catálogo mudar
- **Camada:** Componente
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-100, LUX-004
- **Arquivo e linha:** src/modules/grade-workflow-preview.js L91 (["PSA1200","PSA2811","PSA2411"])
- **Componente e páginas afetadas:** fluxo-grade-docente.
- **Comportamento observado:** Com uma disciplina de ID diferente, a renderização lança TypeError: Cannot read properties of undefined (reading 'id').
- **Comportamento esperado:** Derivar a lista do catálogo e tratar ausência com estado vazio.
- **Evidência ou reprodução:** 05-unidade-contratos.json U03a.
- **Impacto para o usuário:** Página em branco/erro se os dados de demonstração mudarem.
- **Impacto técnico:** Bloqueia troca para dados vindos de API.
- **Causa provável e confiança:** Acoplamento a dados de demonstração. Confiança: alta.
- **Correção recomendada:** Selecionar disciplinas por propriedade (departamento) e renderizar estado vazio.
- **Alternativas consideradas:** —
- **Critério de aceite:** Teste com catálogo alterado não lança exceção.
- **Tipo de teste necessário:** Unidade.
- **Estado:** CONFIRMADO

## GUX-022 — Filtros sem estado de "nenhum resultado" e controles que não produzem efeito

- **ID:** GUX-022
- **Título:** Filtros sem estado de "nenhum resultado" e controles que não produzem efeito
- **Camada:** Página / Componente
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-093, LUX-004, LUX-091
- **Arquivo e linha:** src/main.js L86–100 (filterCurrentPage usa #no-filter-results se existir); src/pages/render.js L143–144 (Habilitação/Obrigatoriedade), L123–138 (Colação), L152–156 (Servidores)
- **Componente e páginas afetadas:** Busca do painel de servidores, gerenciadores, estrutura, fluxo da grade; selects de Estrutura e Diplomas.
- **Comportamento observado:** Pessoas e Auditoria exibem estado vazio; painel-servidores, gerenciador, estrutura e fluxo-grade não. Select Obrigatoriedade de Estrutura: 4 → 4 linhas; selects Habilitação e Colação sem efeito. Na Grade do aluno, a combinação último semestre + natureza Livre mostra apenas "0 disciplinas" e um quadro vazio, sem orientação para ampliar o filtro. Em Pessoas o estado vazio existe, mas fica fora de região viva (não é anunciado a leitores de tela).
- **Comportamento esperado:** Estado vazio explícito e anunciado; controles sem função removidos ou rotulados como demonstrativos.
- **Evidência ou reprodução:** 02-teclado-foco-estado.json K15, K16; 10-jornadas-secao9.json JA-08, JS-04.
- **Impacto para o usuário:** Tela vazia sem explicação; controles "quebrados" minam confiança.
- **Impacto técnico:** Componente de filtro sem contrato de estado vazio.
- **Causa provável e confiança:** Implementação ad hoc por página. Confiança: alta.
- **Correção recomendada:** Componente FilterableList com estado vazio obrigatório; desabilitar ou ligar os selects.
- **Alternativas consideradas:** —
- **Critério de aceite:** Filtro sem resultado mostra mensagem em todas as páginas; cada select altera a lista ou não existe.
- **Tipo de teste necessário:** E2E.
- **Estado:** CONFIRMADO

## GUX-023 — Rotas inválidas redirecionam silenciosamente para o início

- **ID:** GUX-023
- **Título:** Rotas inválidas redirecionam silenciosamente para o início
- **Camada:** Página
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-093, LUX-041
- **Arquivo e linha:** src/modules/routes.js (resolveRoute)
- **Componente e páginas afetadas:** Roteador.
- **Comportamento observado:** #/aluno/xyz, rotas cruzadas e nomes de protótipo canonicalizam para o início sem mensagem.
- **Comportamento esperado:** Página "não encontrada" ou aviso explicando o redirecionamento.
- **Evidência ou reprodução:** 02 K20; 05 U02.
- **Impacto para o usuário:** Link antigo/errado leva ao início sem explicação.
- **Impacto técnico:** Baixo.
- **Causa provável e confiança:** Fallback por design. Confiança: alta.
- **Correção recomendada:** Aviso não intrusivo + link para o início.
- **Alternativas consideradas:** Página 404.
- **Critério de aceite:** Rota inválida exibe aviso.
- **Tipo de teste necessário:** E2E.
- **Estado:** CONFIRMADO

## GUX-024 — Seletor de tema desatualizado após sincronização entre abas

- **ID:** GUX-024
- **Título:** Seletor de tema desatualizado após sincronização entre abas
- **Camada:** Componente
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-022, LUX-004; THEME_IMPLEMENTATION.md §13
- **Arquivo e linha:** src/design/legacy-theme.js (evento storage/gradipthemechange); src/main.js L27–31 (valor do select só em initShell)
- **Componente e páginas afetadas:** Seletor Aparência.
- **Comportamento observado:** Outra aba muda para Claro: esta aba aplica o tema, mas o select continua mostrando "Sistema".
- **Comportamento esperado:** Select reflete a preferência vigente.
- **Evidência ou reprodução:** 02 K21.
- **Impacto para o usuário:** Controle mente sobre o estado.
- **Impacto técnico:** main.js não escuta gradipthemechange.
- **Causa provável e confiança:** Sincronização de UI ausente. Confiança: alta.
- **Correção recomendada:** Escutar gradipthemechange e atualizar o select.
- **Alternativas consideradas:** —
- **Critério de aceite:** Teste de duas abas: select coerente.
- **Tipo de teste necessário:** E2E.
- **Estado:** CONFIRMADO

## GUX-025 — Alternador sidebar/abas não expõe estado

- **ID:** GUX-025
- **Título:** Alternador sidebar/abas não expõe estado
- **Camada:** Componente
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-031, LUX-044
- **Arquivo e linha:** src/pages/render.js L21–59 (toggle-layout); src/main.js L121–206
- **Componente e páginas afetadas:** Botão Abas/Menu.
- **Comportamento observado:** Sem aria-pressed; o texto muda entre "Abas" e "Menu" enquanto o nome fica fixo (ver GUX-011).
- **Comportamento esperado:** aria-pressed coerente ou rótulo que descreva a ação.
- **Evidência ou reprodução:** 02 K22.
- **Impacto para o usuário:** Leitor de tela não informa o modo ativo.
- **Impacto técnico:** Local.
- **Causa provável e confiança:** Botão comum. Confiança: alta.
- **Correção recomendada:** aria-pressed + rótulo estável.
- **Alternativas consideradas:** Select de modo.
- **Critério de aceite:** Estado anunciado.
- **Tipo de teste necessário:** Inspeção/E2E.
- **Estado:** CONFIRMADO

## GUX-026 — Navegação móvel: menu antes do cabeçalho, sem indicação de rolagem, cabeçalho alto e item ativo oculto em categoria fechada

- **ID:** GUX-026
- **Título:** Navegação móvel: menu antes do cabeçalho, sem indicação de rolagem, cabeçalho alto e item ativo oculto em categoria fechada
- **Camada:** Página / Responsividade
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-041, LUX-043, LUX-062, LUX-060
- **Arquivo e linha:** src/pages/render.js L21–59 (aside antes do header); src/styles.css L177–233; src/design/sidebar-categorias.css (details name exclusivo)
- **Componente e páginas afetadas:** Shell, sidebar categorizada de servidores.
- **Comportamento observado:** Em ≤ 790 px a navegação aparece antes do cabeçalho e rola horizontalmente sem affordance; cabeçalho ocupa ~230 px; primeira dobra do aluno mostra métricas sem significado ("Simulado", "Centralizada"). No portal de servidores, abrir outra categoria fecha a do item ativo e o item atual deixa de ser visível; itens só ficam alcançáveis após abrir a categoria.
- **Comportamento esperado:** Página atual sempre identificável; navegação móvel com padrão explícito (menu/disclosure) e conteúdo principal acima da dobra.
- **Evidência ou reprodução:** Capturas 390 px (aluno-painel-solicitacoes-390-light.jpg, servidor-painel-servidores-390-light.jpg); 02 K23, K23b, K29 (timeout ao clicar link oculto).
- **Impacto para o usuário:** Em celular, o aluno rola antes de ver a tarefa; servidor perde a referência de onde está.
- **Impacto técnico:** Decisão de padrão de navegação pendente.
- **Causa provável e confiança:** Layout desktop reaproveitado. Confiança: alta para o comportamento; média para o impacto (sem teste com usuários).
- **Correção recomendada:** Definir padrão de navegação móvel na receita do design system; manter categoria ativa aberta; revisar primeira dobra.
- **Alternativas consideradas:** Barra inferior de navegação para o aluno.
- **Critério de aceite:** Em 360/390 px, h1 da página visível na primeira dobra; item ativo sempre visível ou indicado.
- **Tipo de teste necessário:** E2E visual + teste com usuários (LUX-105).
- **Estado:** CONFIRMADO

## GUX-027 — Ícones inexistentes caem no ícone genérico "info"

- **ID:** GUX-027
- **Título:** Ícones inexistentes caem no ícone genérico "info"
- **Camada:** Componente
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-021, LUX-090
- **Arquivo e linha:** src/modules/catalog.js L45–99 (shield-check, building-2, book-user, layers-3); src/ui/icons.js (fallback p.info)
- **Componente e páginas afetadas:** Sidebar e cards de servidores.
- **Comportamento observado:** 4 itens da sidebar (Auditoria, Secretaria Dept., Visão Docente, Consolidação) exibem o mesmo SVG.
- **Comportamento esperado:** Ícones distintos ou falha explícita em desenvolvimento.
- **Evidência ou reprodução:** 06-verificacoes-pontuais.json (icones: 12 itens, 8 SVGs distintos, grupo de 4 idênticos).
- **Impacto para o usuário:** Pistas visuais perdidas.
- **Impacto técnico:** Fallback silencioso esconde erro.
- **Causa provável e confiança:** Nomes ausentes no mapa. Confiança: alta.
- **Correção recomendada:** Adicionar ícones ou alias; console.warn em dev.
- **Alternativas consideradas:** —
- **Critério de aceite:** Nenhum ícone de módulo resolve para o fallback.
- **Tipo de teste necessário:** Unidade.
- **Estado:** CONFIRMADO

## GUX-028 — Grade e Auditoria usam brilho, escala e gradientes contra o design system

- **ID:** GUX-028
- **Título:** Grade e Auditoria usam brilho, escala e gradientes contra o design system
- **Camada:** Componente
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-021; docs/UX_DESIGN_SYSTEM.md (sem glow/gradientes sem decisão)
- **Arquivo e linha:** src/design/grade-preview.css L122, L127, L130, L155, L168, L205, L207; src/design/auditoria-preview.css (.aud-head gradiente)
- **Componente e páginas afetadas:** Cards de aula, modal da grade, cabeçalho da Auditoria.
- **Comportamento observado:** linear-gradient, box-shadow com glow, transform scale no hover/active.
- **Comportamento esperado:** Seguir o design system ou registrar decisão de exceção.
- **Evidência ou reprodução:** Leitura de CSS.
- **Impacto para o usuário:** Inconsistência visual; gradiente piora contraste (GUX-009).
- **Impacto técnico:** Desvio de identidade.
- **Causa provável e confiança:** Módulo V1.9 com estilo próprio. Confiança: alta.
- **Correção recomendada:** Decisão do responsável: adotar como variante documentada ou remover.
- **Alternativas consideradas:** —
- **Critério de aceite:** CSS conforme design system ou exceção registrada (LUX-111).
- **Tipo de teste necessário:** Revisão visual.
- **Estado:** CONFIRMADO

## GUX-029 — Títulos h1 e h2 duplicados e rótulo de aluno no portal de servidores

- **ID:** GUX-029
- **Título:** Títulos h1 e h2 duplicados e rótulo de aluno no portal de servidores
- **Camada:** Página
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-101, LUX-090; WCAG 2.4.6
- **Arquivo e linha:** src/main.js L32–55 (h1 do shell); auditoria-preview.js e grade-workflow-preview.js (h2 internos); grade-preview.js L134–153
- **Componente e páginas afetadas:** Auditoria, Fluxo (painel e conferência), Pessoas, Grade.
- **Comportamento observado:** H1 "Central de Auditoria" seguido de H2 idêntico; idem "Painel da Secretaria Departamental" e "Conferência e Ratificação". Grade de servidores mostra H2 "Minha grade horária". O rodapé do portal do aluno diz "GRADIP · Laboratório V2.0 · Navegação simulada" — termo interno de projeto exposto ao aluno.
- **Comportamento esperado:** Hierarquia sem repetição; linguagem do público.
- **Evidência ou reprodução:** 06-verificacoes-pontuais.json (titulos); 10-jornadas-secao9.json JA-06, JS-07, JS-11.
- **Impacto para o usuário:** Navegação por títulos redundante; "Minha" confunde servidor; "Laboratório" confunde aluno.
- **Impacto técnico:** Módulos geram cabeçalho próprio além do shell.
- **Causa provável e confiança:** Composição sem contrato de página. Confiança: alta.
- **Correção recomendada:** Contrato de página: shell define h1; módulos começam em h2 diferente ou omitem cabeçalho.
- **Alternativas consideradas:** —
- **Critério de aceite:** Nenhum h2 igual ao h1.
- **Tipo de teste necessário:** Unidade/E2E.
- **Estado:** CONFIRMADO

## GUX-030 — Grade renderiza as três visões ao mesmo tempo e esconde duas por CSS

- **ID:** GUX-030
- **Título:** Grade renderiza as três visões ao mesmo tempo e esconde duas por CSS
- **Camada:** Desempenho / Componente
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-071
- **Arquivo e linha:** src/modules/grade-preview.js L134–153
- **Componente e páginas afetadas:** Grade, Grade do aluno.
- **Comportamento observado:** DOM da rota de servidores: 635 nós; após "Todos" os semestres: 1.251 nós. Duração máxima de evento 40 ms (CPU 1×) / 64 ms (CPU 4×) — dentro da meta.
- **Comportamento esperado:** Renderizar só a visão ativa quando o custo crescer.
- **Evidência ou reprodução:** 04-interacoes-dom.json.
- **Impacto para o usuário:** Nenhum perceptível hoje.
- **Impacto técnico:** Cresce com a planilha real.
- **Causa provável e confiança:** Simplicidade. Confiança: alta.
- **Correção recomendada:** Monitorar; otimizar só se medição de campo indicar (medir antes de reescrever).
- **Alternativas consideradas:** —
- **Critério de aceite:** INP de campo p75 ≤ 200 ms.
- **Tipo de teste necessário:** Medição de campo (futuro).
- **Estado:** CONFIRMADO

## GUX-031 — Espaçamento de texto (1.4.12) trunca código e departamento nos cards da grade

- **ID:** GUX-031
- **Título:** Espaçamento de texto (1.4.12) trunca código e departamento nos cards da grade
- **Camada:** Acessibilidade
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-035; WCAG 1.4.12
- **Arquivo e linha:** src/design/grade-preview.css (.gp-aula-codigo, .gp-aula-aba com ellipsis)
- **Componente e páginas afetadas:** Card de aula.
- **Comportamento observado:** Com o bookmarklet de espaçamento WCAG, código/aba ficam com reticências; a informação está disponível no modal da disciplina.
- **Comportamento esperado:** Sem perda de conteúdo ou alternativa explícita.
- **Evidência ou reprodução:** 03-zoom-espacamento-alvos.json (espacamento).
- **Impacto para o usuário:** Baixo (alternativa existe).
- **Impacto técnico:** Local.
- **Causa provável e confiança:** Altura fixa + ellipsis. Confiança: alta.
- **Correção recomendada:** Permitir quebra de linha nos cards.
- **Alternativas consideradas:** Manter com tooltip — não acessível por toque.
- **Critério de aceite:** Sem truncamento com espaçamento WCAG.
- **Tipo de teste necessário:** Automatizado (script 03).
- **Estado:** CONFIRMADO

## GUX-032 — Indicador de progresso do formulário com ARIA inválido e sem posição atual

- **ID:** GUX-032
- **Título:** Indicador de progresso do formulário com ARIA inválido e sem posição atual
- **Camada:** Componente
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-031, LUX-041
- **Arquivo e linha:** src/pages/render.js L91–102 (.form-progress com aria-label em div genérica); src/main.js L203 (scroll-section)
- **Componente e páginas afetadas:** Formulários do aluno.
- **Comportamento observado:** aria-label em div sem papel (aria-prohibited-attr — axe 'incomplete' em 138 nós); etapas sem aria-current; clicar a etapa rola, mas o foco permanece no botão.
- **Comportamento esperado:** nav com rótulo, aria-current na etapa visível, foco movido ao título da seção.
- **Evidência ou reprodução:** 02 K14; 10-jornadas-secao9.json JA-03 (aria-current ausente nas 5 etapas; Tab após a etapa 3 vai para o botão da etapa 4, não para a seção); 01-axe-responsivo.json (incomplete aria-prohibited-attr).
- **Impacto para o usuário:** Leitor de tela ignora o rótulo; teclado não acompanha a rolagem.
- **Impacto técnico:** Local.
- **Causa provável e confiança:** Markup ad hoc. Confiança: alta.
- **Correção recomendada:** <nav aria-label> + aria-current + foco na seção.
- **Alternativas consideradas:** Remover o progresso.
- **Critério de aceite:** axe sem aria-prohibited-attr; foco na seção após clicar.
- **Tipo de teste necessário:** axe + E2E.
- **Estado:** CONFIRMADO

## GUX-033 — Linhas repetíveis renumeram rótulos e contador não decrementa

- **ID:** GUX-033
- **Título:** Linhas repetíveis renumeram rótulos e contador não decrementa
- **Camada:** Componente
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-004, LUX-091
- **Arquivo e linha:** src/main.js L101–120 (addDemoDiscipline), L196 (remove-row)
- **Componente e páginas afetadas:** Exclusão de disciplinas, Trancamento parcial.
- **Comportamento observado:** Adicionar move o foco para o novo campo (correto). Após remover a 2ª de 3 linhas restam "Disciplina 1" e "Disciplina 3" (contador global não decrementa; a próxima seria 4); rótulo visível "Disciplina N (fictícia)" difere do aria-label "Disciplina N"; após remover, o foco vai a BODY.
- **Comportamento esperado:** Numeração coerente e foco na linha seguinte/botão Adicionar.
- **Evidência ou reprodução:** 02 K13; 08-jornadas.json J-A2.
- **Impacto para o usuário:** Confusão ao revisar o pedido.
- **Impacto técnico:** Local.
- **Causa provável e confiança:** Contador incremental. Confiança: alta.
- **Correção recomendada:** Renumerar após remoção; foco gerenciado.
- **Alternativas consideradas:** Sem numeração.
- **Critério de aceite:** Rótulos 1..n contíguos; foco ≠ BODY.
- **Tipo de teste necessário:** E2E.
- **Estado:** CONFIRMADO

## GUX-034 — Central de Auditoria: ações com nome genérico, cabeçalho vazio e legenda oculta

- **ID:** GUX-034
- **Título:** Central de Auditoria: ações com nome genérico, cabeçalho vazio e legenda oculta
- **Camada:** Página / Componente
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-091, LUX-031; WCAG 2.4.6, 1.3.1
- **Arquivo e linha:** src/modules/auditoria-preview.js L48, L52
- **Componente e páginas afetadas:** Tabela de eventos de auditoria.
- **Comportamento observado:** 14 botões com o mesmo nome "Detalhar"; <th> vazio (axe empty-table-header); caption oculta com font-size 0; ao Detalhar o foco vai a BODY e nada é anunciado.
- **Comportamento esperado:** "Detalhar evento AUD-…" (ou aria-describedby para a linha), th com texto (mesmo que visualmente oculto por técnica adequada), foco no painel de detalhe.
- **Evidência ou reprodução:** 01-axe-resumo.json empty-table-header; 02 K17, K17b.
- **Impacto para o usuário:** Lista de botões indistinguíveis para leitor de tela.
- **Impacto técnico:** Local.
- **Causa provável e confiança:** Markup ad hoc. Confiança: alta.
- **Correção recomendada:** Nomes contextuais; classe visually-hidden padrão; foco no detalhe.
- **Alternativas consideradas:** Linha inteira clicável — pior para teclado.
- **Critério de aceite:** Nomes únicos; axe sem empty-table-header; foco no detalhe.
- **Tipo de teste necessário:** axe + E2E.
- **Estado:** CONFIRMADO

## GUX-035 — Ausência de favicon

- **ID:** GUX-035
- **Título:** Ausência de favicon
- **Camada:** Página
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-101
- **Arquivo e linha:** index.html (sem link rel=icon); public/ (sem favicon)
- **Componente e páginas afetadas:** Documento.
- **Comportamento observado:** Localmente /favicon.ico responde 404 (erro de console contado pelo Lighthouse); no beta responde 200 text/html (fallback SPA).
- **Comportamento esperado:** Ícone declarado.
- **Evidência ou reprodução:** 04-lighthouse.json (errors-in-console); curl.
- **Impacto para o usuário:** Aba sem identidade.
- **Impacto técnico:** Ruído em logs.
- **Causa provável e confiança:** Omissão. Confiança: alta.
- **Correção recomendada:** Adicionar ícone em rodada autorizada.
- **Alternativas consideradas:** —
- **Critério de aceite:** Sem 404/HTML para favicon.
- **Tipo de teste necessário:** HTTP.
- **Estado:** CONFIRMADO

## GUX-036 — Estado de filtros e visões da grade não persiste na URL e a rolagem não é restaurada ao voltar

- **ID:** GUX-036
- **Título:** Estado de filtros e visões da grade não persiste na URL e a rolagem não é restaurada ao voltar
- **Camada:** Jornada
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-004, LUX-005
- **Arquivo e linha:** src/main.js L23 (state.grade em memória), L56–64
- **Componente e páginas afetadas:** Grade.
- **Comportamento observado:** Filtros preservados na sessão, perdidos ao recarregar; não é possível compartilhar uma visão. Ao usar Voltar do navegador, a rota anterior é restaurada (histórico funciona), mas a posição de rolagem não: 250 px antes, 183 px depois (Pessoas).
- **Comportamento esperado:** Parâmetros na URL (sem dados pessoais); rolagem restaurada ao voltar.
- **Evidência ou reprodução:** 02 K29; 11-arquitetura-secao5.json (rolagemEHistorico).
- **Impacto para o usuário:** Refazer filtros após recarregar.
- **Impacto técnico:** Baixo.
- **Causa provável e confiança:** Estado só em memória. Confiança: alta.
- **Correção recomendada:** Serializar filtros no hash.
- **Alternativas consideradas:** localStorage.
- **Critério de aceite:** Recarregar mantém visão.
- **Tipo de teste necessário:** E2E.
- **Estado:** CONFIRMADO

## GUX-037 — Beta público do aluno defasado em relação a main

- **ID:** GUX-037
- **Título:** Beta público do aluno defasado em relação a main
- **Camada:** Arquitetura / Proveniência
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-103, LUX-110
- **Arquivo e linha:** package.json (deploy:aluno); estado publicado
- **Componente e páginas afetadas:** Portal do aluno publicado.
- **Comportamento observado:** Beta de servidores serve exatamente o build do SHA auditado (index-DqFstOeB.js); o do aluno serve build anterior (index-Cw_clsJ3.js, 68.543 bytes) — já com o snapshot 2027/1.
- **Comportamento esperado:** Registro do SHA publicado por portal.
- **Evidência ou reprodução:** curl dos betas comparado ao build local (N-EVIDENCIAS).
- **Impacto para o usuário:** Alunos veem versão diferente da revisada.
- **Impacto técnico:** Achados desta auditoria podem não se aplicar 1:1 ao beta do aluno.
- **Causa provável e confiança:** Deploys independentes sem registro. Confiança: alta.
- **Correção recomendada:** Exibir/registrar SHA do build; publicar ambos a partir do mesmo SHA.
- **Alternativas consideradas:** —
- **Critério de aceite:** SHA publicado rastreável por portal.
- **Tipo de teste necessário:** Verificação HTTP.
- **Estado:** CONFIRMADO

## GUX-038 — Código não utilizado (secoesMenu)

- **ID:** GUX-038
- **Título:** Código não utilizado (secoesMenu)
- **Camada:** Arquitetura
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-071, LUX-014
- **Arquivo e linha:** src/modules/catalog.js L39–44
- **Componente e páginas afetadas:** —
- **Comportamento observado:** Exportado e não importado em nenhum módulo (busca no src/).
- **Comportamento esperado:** Remover ou usar.
- **Evidência ou reprodução:** rg secoesMenu src → apenas a definição.
- **Impacto para o usuário:** Nenhum.
- **Impacto técnico:** Ruído.
- **Causa provável e confiança:** Resíduo de versão anterior. Confiança: alta.
- **Correção recomendada:** Remover em refatoração autorizada.
- **Alternativas consideradas:** —
- **Critério de aceite:** Sem exports mortos.
- **Tipo de teste necessário:** Lint (no-unused).
- **Estado:** CONFIRMADO

## GUX-039 — Rolagem suave por script ignora prefers-reduced-motion

- **ID:** GUX-039
- **Título:** Rolagem suave por script ignora prefers-reduced-motion
- **Camada:** Acessibilidade
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-022; design system (movimento reduzido); WCAG 2.3.3 (AAA, referência)
- **Arquivo e linha:** src/main.js L203 (scrollIntoView({behavior:'smooth'})); legacy-theme.css L147–156 (regra CSS não afeta JS)
- **Componente e páginas afetadas:** Etapas do formulário.
- **Comportamento observado:** Com reducedMotion=reduce, scrollY amostrado a cada 60 ms: 0, 27, 315, 561, 701, 769 — animado.
- **Comportamento esperado:** behavior 'auto' quando matchMedia('(prefers-reduced-motion: reduce)').
- **Evidência ou reprodução:** 06-verificacoes-pontuais.json (reducedMotionScroll).
- **Impacto para o usuário:** Desconforto para pessoas sensíveis a movimento.
- **Impacto técnico:** Local.
- **Causa provável e confiança:** Regra só em CSS. Confiança: alta.
- **Correção recomendada:** Condicionar behavior à preferência.
- **Alternativas consideradas:** —
- **Critério de aceite:** Com reduce, rolagem instantânea.
- **Tipo de teste necessário:** E2E.
- **Estado:** CONFIRMADO

## GUX-040 — Decisões administrativas simuladas (devolver, marcar pronto, ação da Auditoria) sem confirmação nem desfazer

- **ID:** GUX-040
- **Título:** Decisões administrativas simuladas (devolver, marcar pronto, ação da Auditoria) sem confirmação nem desfazer
- **Camada:** Jornada
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-053, LUX-004
- **Arquivo e linha:** src/modules/grade-workflow-preview.js L177–185; src/modules/auditoria-preview.js (ação demonstrativa); src/main.js L121–206
- **Componente e páginas afetadas:** Consolidação, Conferência, Central de Auditoria.
- **Comportamento observado:** Ativar "Devolver", "Marcar pronto" ou a ação demonstrativa da Auditoria aplica a mudança imediatamente, sem diálogo de confirmação e sem desfazer; o foco vai a BODY. As mensagens deixam claro que nada foi gravado (correto para o protótipo).
- **Comportamento esperado:** Para o sistema operacional: confirmação ou desfazer proporcional ao risco da decisão administrativa.
- **Evidência ou reprodução:** 08-jornadas.json J-S3, J-S4.
- **Impacto para o usuário:** Nenhum hoje (simulado); no sistema real, risco de decisão acidental.
- **Impacto técnico:** Requisito futuro; definir com o fluxo real.
- **Causa provável e confiança:** Protótipo de demonstração. Confiança: alta.
- **Correção recomendada:** Registrar como requisito da primitiva Dialog (confirmação) e de Toast com desfazer; não implementar antes do backend.
- **Alternativas consideradas:** Desfazer em vez de confirmar (menos atrito).
- **Critério de aceite:** Decisões irreversíveis exigem confirmação explícita ou oferecem desfazer.
- **Tipo de teste necessário:** E2E (futuro).
- **Estado:** CONFIRMADO

## GUX-041 — Erro de execução na renderização deixa a tela anterior com a URL nova, sem mensagem

- **ID:** GUX-041
- **Título:** Erro de execução na renderização deixa a tela anterior com a URL nova, sem mensagem
- **Camada:** Arquitetura
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-004, LUX-093, LUX-083
- **Arquivo e linha:** src/main.js L32–64 (paintPage/navigate sem try/catch); ausência de window.onerror/unhandledrejection em src/ (busca por try/catch: apenas storage em main.js L19/L177, legacy-theme.js e decodeURIComponent em routes.js L13–14)
- **Componente e páginas afetadas:** Todas as rotas (qualquer exceção em renderPage).
- **Comportamento observado:** Com o bundle interceptado apenas na sessão de teste (lista fixa de IDs do fluxo docente alterada, simulando mudança de catálogo), abrir #/servidor/fluxo-grade-docente lança "Cannot read properties of undefined (reading 'id')": a URL muda, mas o h1 e o conteúdo continuam os do Painel dos Servidores, sem alerta nem mensagem. Navegar para outra rota recupera a aplicação.
- **Comportamento esperado:** Falha de renderização mostra estado de erro na região de conteúdo (com h1 coerente e opção de voltar), registra o erro e não deixa a UI inconsistente com a URL.
- **Evidência ou reprodução:** evidencias/11-arquitetura-secao5.json (erroInduzido). Nenhum arquivo do repositório foi alterado; a interceptação ocorre só na resposta servida ao navegador de teste.
- **Impacto para o usuário:** Usuário vê página errada para o endereço e não sabe que algo falhou.
- **Impacto técnico:** Sem limite de erro, qualquer dado inesperado do futuro backend produz o mesmo efeito.
- **Causa provável e confiança:** Ciclo de renderização sem tratamento de exceção. Confiança: alta.
- **Correção recomendada:** Envolver renderPage em limite de erro que renderiza estado de erro acessível (role=alert, foco no título) e registra a falha; combinar com GUX-021.
- **Alternativas consideradas:** Somente window.onerror global (não restaura a UI).
- **Critério de aceite:** Exceção induzida em qualquer renderizador exibe estado de erro coerente com a rota; teste automatizado com renderizador que lança.
- **Tipo de teste necessário:** Unidade + E2E com falha induzida.
- **Estado:** CONFIRMADO

## GUX-042 — No modo Abas, o painel de categoria não fecha com Escape nem com clique fora e continua aberto após navegar

- **ID:** GUX-042
- **Título:** No modo Abas, o painel de categoria não fecha com Escape nem com clique fora e continua aberto após navegar
- **Camada:** Componente
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-042, LUX-044, LUX-032; APG Disclosure Navigation Menu
- **Arquivo e linha:** src/pages/render.js L21–59 (details name em barra horizontal); src/design/legacy-look.css (.app-shell[data-nav-mode="tabs"]); src/main.js L32–55 (paintPage força a categoria ativa aberta)
- **Componente e páginas afetadas:** Navegação do portal de servidores em modo Abas.
- **Comportamento observado:** Categoria aberta por teclado no modo Abas: Escape não fecha; clique na área de conteúdo não fecha; após escolher Pessoas o painel suspenso permanece aberto sobre a faixa de navegação (não cobre o h1 a 1440 px).
- **Comportamento esperado:** Painel suspenso fecha com Escape (foco volta ao gatilho), com clique fora e ao navegar.
- **Evidência ou reprodução:** 10-jornadas-secao9.json JS-03; capturas servidor-modo-abas-categoria-aberta-1440-light.jpg e servidor-modo-abas-apos-navegar-1440-light.jpg.
- **Impacto para o usuário:** Painel residual atrapalha a leitura no modo Abas; usuário de teclado não tem como fechar sem voltar ao gatilho.
- **Impacto técnico:** O mesmo <details> serve a dois padrões (acordeão vertical e menu suspenso horizontal) sem comportamento específico.
- **Causa provável e confiança:** Reaproveitamento de details/summary sem a lógica de menu suspenso. Confiança: alta.
- **Correção recomendada:** No modo Abas, tratar como disclosure de navegação: Escape, clique fora e fechamento após navegar.
- **Alternativas consideradas:** Manter acordeão só no modo sidebar e usar lista plana no modo Abas.
- **Critério de aceite:** Nos três casos o painel fecha; foco volta ao gatilho no Escape.
- **Tipo de teste necessário:** E2E teclado/ponteiro.
- **Estado:** CONFIRMADO

## GUX-043 — Visão padrão da grade não se adapta a mudança de viewport após o carregamento

- **ID:** GUX-043
- **Título:** Visão padrão da grade não se adapta a mudança de viewport após o carregamento
- **Camada:** Componente
- **Severidade (LUX-112):** baixa
- **Requisito LUX:** LUX-060, LUX-062
- **Arquivo e linha:** src/main.js L23 (gradeDefaults(matchMedia('(max-width: 780px)') avaliado uma vez)); src/modules/grade-preview.js L29
- **Componente e páginas afetadas:** Grade, Grade do aluno.
- **Comportamento observado:** Carregada em 1440 px a grade abre em Semana; ao reduzir para 390 px continua em Semana (quadro com rolagem interna, sem overflow de página). Carregada direto em 390 px abre em Agenda.
- **Comportamento esperado:** Escolha padrão reavaliada ao cruzar o ponto de quebra enquanto o usuário não escolheu explicitamente uma visão.
- **Evidência ou reprodução:** 11-arquitetura-secao5.json (viewport).
- **Impacto para o usuário:** Girar o tablet/redimensionar mantém a visão menos adequada; o usuário pode trocar manualmente.
- **Impacto técnico:** Local.
- **Causa provável e confiança:** Padrão calculado só na inicialização. Confiança: alta.
- **Correção recomendada:** Ouvir change do matchMedia e ajustar enquanto não houver escolha explícita.
- **Alternativas consideradas:** Manter (impacto baixo).
- **Critério de aceite:** Redimensionar de 1440 para 390 sem escolha prévia muda para Agenda.
- **Tipo de teste necessário:** E2E.
- **Estado:** CONFIRMADO

## GUX-044 — CSS organizado por sobrescrita: seletores redefinidos entre arquivos, !important, especificidade crescente e cores literais

- **ID:** GUX-044
- **Título:** CSS organizado por sobrescrita: seletores redefinidos entre arquivos, !important, especificidade crescente e cores literais
- **Camada:** Arquitetura
- **Severidade (LUX-112):** média
- **Requisito LUX:** LUX-021, LUX-011, LUX-014
- **Arquivo e linha:** src/styles.css, src/design/legacy-look.css, legacy-theme.css, sidebar-categorias.css, grade-preview.css, grade-workflow-preview.css, auditoria-preview.css (ordem de import em main.js L1–8)
- **Componente e páginas afetadas:** Todos (camada visual).
- **Comportamento observado:** 42 seletores definidos em mais de um arquivo (38 entre legacy-look.css e styles.css; 4 entre legacy-theme.css e styles.css); 22 declarações !important; especificidade máxima (0,6,0) em sidebar-categorias.css e (0,4,0) em legacy-look.css e grade-preview.css; 82 declarações com cor literal fora de tokens (33 no fluxo, 21 em styles.css, 17 na grade, 9 na auditoria); nenhum seletor com ID; auditoria-preview.css é uma única linha minificada de 5.506 caracteres versionada como fonte.
- **Comportamento esperado:** Camadas explícitas (ex.: @layer base, tema, componentes, módulos), um único lugar por seletor, cores apenas por tokens semânticos, fontes legíveis.
- **Evidência ou reprodução:** evidencias/11-arquitetura-secao5.json (css, seletoresEmMaisDeUmArquivo) — análise com postcss 8 e specificity 1.
- **Impacto para o usuário:** Indireto: pares de cor não revisados (GUX-009, GUX-010).
- **Impacto técnico:** Mudança visual exige conhecer a ordem de import; risco de regressão ao adicionar módulos; tema escuro precisa de ajustes manuais por módulo.
- **Causa provável e confiança:** Camada legacy-look aplicada sobre styles.css para reproduzir o visual legado. Confiança: alta.
- **Correção recomendada:** Consolidar styles.css + legacy-look.css; adotar @layer; mover cores literais para tokens; versionar CSS legível.
- **Alternativas consideradas:** Manter e documentar a ordem (paliativo).
- **Critério de aceite:** 0 seletores duplicados entre arquivos de base; !important só em utilitários documentados; 0 cores literais fora de tokens nos módulos.
- **Tipo de teste necessário:** Lint de CSS (stylelint) em CI + regressão visual.
- **Estado:** CONFIRMADO
