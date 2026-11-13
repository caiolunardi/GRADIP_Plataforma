# Fonte única dos achados GUX (18 campos). Gera ACHADOS.md e L-BACKLOG.md.
# Uso: python3 docs/auditorias/frontend-grok/scripts/achados.py
import os
D = os.path.join(os.path.dirname(__file__), "..")
A = []
def f(**k): A.append(k)

f(id="GUX-001", t="Foco perdido para <body> após re-renderização de conteúdo", cam="Componente / Arquitetura", sev="alta",
  lux="LUX-032, LUX-022; WCAG 2.2 SC 2.4.3 (Ordem do foco), 2.4.7", arq="src/main.js L32–55 (paintPage reescreve .content-body via innerHTML), L121–212 (handlers que chamam paintPage); src/pages/render.js L18 (tabbar)",
  comp="Abas (.tabs), botões de semestre/dia/visão da grade, filtros select da grade, origem/Detalhar da Auditoria, ações data-wf-action do fluxo, remover linha repetível, cards de módulo. Páginas: gerenciador-*, diplomas, estrutura, grade, grade-aluno, auditoria, fluxo-grade-*, formulários com linhas repetíveis.",
  obs="Após ativar o controle por teclado, document.activeElement passa a ser BODY; o próximo Tab recomeça do início do documento (skip link). Exceções: célula do mapa de calor (foco restaurado manualmente em main.js) e busca da Auditoria (foco e cursor restaurados).",
  esp="Foco permanece no controle acionado (ou em seu equivalente recriado) ou é movido deliberadamente para o destino lógico (painel da aba, título da seção, linha seguinte após remoção).",
  evid="evidencias/02-teclado-foco-estado.json testes K03, K05, K06, K13, K17, K18, K28 (campo focoApos… = BODY). Reproduzir: abrir #/servidor/gerenciador-trancamento, Tab até a 2ª aba, Enter, verificar document.activeElement.",
  usu="Usuário de teclado/leitor de tela perde a posição a cada interação e precisa percorrer sidebar e cabeçalho novamente; em grade e fluxo docente o custo se repete dezenas de vezes por tarefa.",
  tec="Padrão sistêmico: qualquer novo componente que dispare paintPage herda o defeito; correções pontuais (como a do mapa de calor) se multiplicam.",
  causa="paintPage substitui toda a subárvore de conteúdo e não existe contrato de restauração de foco pós-render. Confiança: alta (código + medição).",
  rec="Introduzir utilitário único de restauração de foco pós-render (ex.: chave estável data-focus-key em controles, restaurada após paintPage) e regras de destino para remoções/navegação; aplicar a todos os handlers.",
  alt="(a) re-render parcial por componente — mais intrusivo; (b) migrar para framework com reconciliação — desproporcional (ver K-ALTERNATIVAS); (c) correções caso a caso — já mostrou não escalar.",
  aceite="Para cada controle listado, após ativação por teclado activeElement ≠ BODY e corresponde ao controle ou ao destino documentado; teste automatizado cobre ≥ 1 controle por tipo.",
  teste="E2E de teclado (Playwright) + revisão manual com leitor de tela.", est="CONFIRMADO")

f(id="GUX-002", t="Diálogo modal sem contenção de foco, sem inert e sem bloqueio de rolagem; landmarks duplicados dentro do diálogo", cam="Componente", sev="alta",
  lux="LUX-032, LUX-031; WCAG 2.4.3, 1.3.1; WAI-ARIA APG Dialog (Modal); docs/UX_COMPONENT_RECIPES.md do design system (modal com trap, ESC, retorno e scroll lock)",
  arq="src/main.js L65–78 (openModal/closeModal); src/pages/render.js L174–184 (renderModal com <header>/<footer> dentro de role=dialog)",
  comp="Modal de Ajuda (formulários), Ficha de pessoa, Demonstração (painel), Ficha de disciplina (grade, grade-aluno).",
  obs="Foco inicial em Fechar; o 2º Tab sai do diálogo para o conteúdo de fundo; fundo não recebe inert/aria-hidden; o fundo rola sob o modal (scrollY 538 registrado). ESC e clique no backdrop fecham e o foco retorna ao acionador (correto). axe: landmark-no-duplicate-banner/contentinfo e landmark-unique em todos os estados com modal aberto.",
  esp="Foco contido no diálogo enquanto aberto, fundo inerte, rolagem de fundo bloqueada, sem landmarks banner/contentinfo extras; manter ESC e retorno de foco.",
  evid="02-teclado-foco-estado.json K07, K08, K09, K27; 01-axe-resumo.json regras landmark-*. Reproduzir: #/aluno/abertura-form → Ajuda → Tab, Tab.",
  usu="Usuário de teclado opera controles invisíveis atrás do modal; leitor de tela lê o fundo; em mobile, rolagem do fundo desorienta.",
  tec="Cada modal novo repete o problema; não há primitiva Dialog compartilhada com contrato.",
  causa="Modal construído por insertAdjacentHTML sem primitiva (nem <dialog> nativo com showModal). Confiança: alta.",
  rec="Primitiva Dialog única: preferir <dialog> + showModal() (inércia nativa) ou trap+inert; trocar <header>/<footer> internos por <div>; bloquear rolagem do body; manter retorno de foco.",
  alt="Biblioteca externa de diálogo (a11y-dialog) — aceitável, mas nova dependência; manter implementação atual com trap manual — mais código a manter.",
  aceite="Tab/Shift+Tab ciclam apenas dentro do diálogo; elementos de fundo inertes; scrollY do documento inalterado ao rolar com modal aberto; axe sem landmark-* nos estados modais.",
  teste="E2E teclado + axe por estado + leitor de tela manual.", est="CONFIRMADO")

f(id="GUX-003", t="Navegação SPA sem título de página, sem anúncio e sem movimento de foco", cam="Arquitetura / Página", sev="alta",
  lux="LUX-032 (foco tratado em SPA), LUX-041; WCAG 2.4.2 (Título da página), 2.4.3",
  arq="src/main.js L24 (document.title definido uma vez), L56–64 (navigate: replaceState + scrollTo, sem foco/anúncio)",
  comp="Shell, sidebar, cards de módulo; todas as 19 rotas.",
  obs="document.title permanece \"GRADIP — Portal do Aluno\"/\"… Servidores\" em todas as rotas; ao navegar por card, o foco cai em BODY; ao navegar pela sidebar, o foco permanece no link (h1 atualizado, mas nada anunciado).",
  esp="Título único por rota (ex.: \"Grade Horária — GRADIP Servidores\"), foco movido para o h1/main (tabindex=-1 já existe em main#main-content) ou anúncio em região viva após troca de rota.",
  evid="02-teclado-foco-estado.json K03, K04, K25.",
  usu="Usuário de leitor de tela não percebe a troca de página; histórico/abas do navegador indistinguíveis.",
  tec="Correção simples e centralizada em navigate().", causa="Roteador hash sem etapa pós-navegação. Confiança: alta.",
  rec="Em navigate(): definir document.title por rota, mover foco para o h1 (tabindex=-1) e preservar scroll top; testar com leitor de tela.",
  alt="Região aria-live anunciando a rota (complementar, não substitui título).",
  aceite="Para todas as rotas, document.title contém o título da página; após navegação o foco está no h1/main.",
  teste="E2E + leitor de tela.", est="CONFIRMADO")

f(id="GUX-004", t="Abas e alternadores com quatro padrões distintos e semântica incompleta", cam="Componente", sev="média",
  lux="LUX-002, LUX-012, LUX-023, LUX-031, LUX-042; APG Tabs",
  arq="src/pages/render.js L18 (tabbar role=tablist, aria-label fixo \"Seções do gerenciador\"); src/modules/auditoria-preview.js L48 (nav.aud-tabs com aria-pressed); src/modules/grade-preview.js L134–153 (grupos aria-pressed); grade-workflow-preview.js (wf-steps como links de navegação)",
  comp="Gerenciadores, Diplomas, Estrutura (tabbar); Auditoria (origens); Grade (semestre/dia/visão); Fluxo da grade (etapas).",
  obs="tabbar: role=tab/aria-selected, mas sem aria-controls, sem role=tabpanel, sem tabindex itinerante e sem setas; o mesmo aria-label \"Seções do gerenciador\" aparece em Diplomas e Estrutura. Auditoria usa <nav> com botões aria-pressed (nav não é para filtros). Grade e fluxo usam outros dois padrões.",
  esp="Um contrato de Tabs (APG) e um de Grupo de alternância (aria-pressed) documentados, com escolha justificada por caso; rótulos contextualizados.",
  evid="02-teclado-foco-estado.json K05, K28; leitura de código nas linhas indicadas.",
  usu="Comportamento de teclado imprevisível entre telas; leitor de tela anuncia \"Seções do gerenciador\" em página de Diplomas.",
  tec="Duplicação de padrão; cada correção precisa ser feita quatro vezes.", causa="Ausência de inventário/contrato antes de criar variantes (LUX-023). Confiança: alta.",
  rec="Definir primitiva Tabs (setas, Home/End, roving tabindex, tabpanel) e ToggleGroup; migrar os quatro usos; aria-label recebido por parâmetro.",
  alt="Converter todos para ToggleGroup (mais simples, sem tabpanel) — aceitável se o conteúdo não for painel.",
  aceite="axe/inspeção: cada tablist com tabpanel associado; setas movem seleção; nenhum aria-label repetido incorretamente.",
  teste="Unidade de contrato + E2E teclado.", est="CONFIRMADO")

f(id="GUX-005", t="Formulários sem obrigatoriedade programática, dicas não associadas e envio vazio tratado como concluído", cam="Componente / Jornada", sev="alta",
  lux="LUX-050, LUX-051, LUX-054; WCAG 3.3.2, 1.3.1, 1.3.5",
  arq="src/pages/render.js L79–90 (renderField), L91–102 (renderForm, form novalidate, botão Simular envio); src/modules/catalog.js (asterisco no texto do rótulo); src/main.js L188, L249–251",
  comp="Campo, Formulário multi-seção. Páginas: abertura-form, exclusao-form, trancamento-parcial, trancamento-total, colacao-form.",
  obs="0 required/aria-required, 0 aria-describedby, 0 autocomplete; 5 rótulos com \"*\" sem legenda explicando o asterisco; \"Simular envio\" com todos os campos vazios exibe toast \"Prévia concluída: nenhum pedido foi enviado ou registrado.\"",
  esp="Obrigatoriedade explicada e programática; dicas associadas por aria-describedby; autocomplete em dados pessoais (nome, e-mail, Número USP quando aplicável); a prévia demonstra validação de usabilidade antes de \"concluir\".",
  evid="02-teclado-foco-estado.json K10.",
  usu="Aluno não sabe o que é obrigatório; leitor de tela não lê as instruções; a prévia ensina um fluxo em que erro não existe.",
  tec="Quando o backend chegar, o contrato de campo precisará ser refeito.", causa="renderField não modela required/hint/erro. Confiança: alta.",
  rec="Estender contrato de campo: required, aria-describedby para dica/erro, autocomplete, legenda de obrigatoriedade; validação de usabilidade client-side não autoritativa com resumo de erros.",
  alt="Manter novalidate e usar validação própria acessível (recomendado) vs validação nativa do navegador (mensagens pouco controláveis).",
  aceite="Campos obrigatórios com required/aria-required; cada dica referenciada; envio vazio gera resumo de erros com links e foco no primeiro erro.",
  teste="Unidade de contrato do campo + E2E + leitor de tela.", est="CONFIRMADO")

f(id="GUX-006", t="Perda de preenchimento ao navegar e limpeza sem confirmação", cam="Jornada", sev="média",
  lux="LUX-052, LUX-053",
  arq="src/main.js L56–64 (navigate reseta), L189–193 (reset-form)", comp="Formulários do aluno.",
  obs="Preencher campos, ir para outra rota e voltar (Back) → campos vazios. \"Limpar prévia\" apaga tudo sem confirmação ou desfazer.",
  esp="Aviso antes de sair com alterações ou rascunho local efêmero sem dados pessoais (respeitando LUX-082); limpeza com confirmação ou desfazer.",
  evid="02-teclado-foco-estado.json K11, K12.", usu="Retrabalho; risco maior quando houver formulários reais longos.",
  tec="Rascunho persistente depende de política de privacidade — decisão pendente.", causa="Estado de formulário vive só no DOM. Confiança: alta.",
  rec="Guarda de saída (confirmar) e desfazer na limpeza agora; rascunho persistente apenas após decisão de privacidade (requisito futuro, ligado ao backend).",
  alt="sessionStorage sem dados pessoais (aceitável em prévia).", aceite="Navegar com campo sujo pede confirmação; limpar oferece desfazer por ≥ 5 s.",
  teste="E2E.", est="CONFIRMADO")

f(id="GUX-007", t="Fluxo docente: erros só em toast, regras de entrada permissivas e duplo envio aceito", cam="Jornada / Componente", sev="média",
  lux="LUX-051, LUX-055, LUX-004",
  arq="src/modules/grade-workflow-preview.js L149–186 (runGradeFlowAction)", comp="Formulário do docente, etapas do fluxo (fluxo-grade-docente, -revisao, -consolidacao).",
  obs="Vagas vazias aceitas como 0; \"Domingo\" aceito; erro de vagas exibido apenas no toast, sem aria-invalid nem mensagem junto ao campo; foco vai a BODY após enviar; segundo envio imediato aceito.",
  esp="Mensagem junto ao campo (aria-invalid + describedby), foco no campo com erro, botão desabilitado/estado de processamento durante envio. Validação autoritativa permanece no servidor (futuro).",
  evid="02-teclado-foco-estado.json K18; 05-unidade-contratos.json U10.", usu="Docente não localiza o erro; possível duplicidade de submissões quando houver backend.",
  tec="Regras de domínio (dias válidos, vagas obrigatórias) ainda não decididas — registrar como requisito, não como defeito de backend.",
  causa="Feedback centralizado em toast. Confiança: alta.", rec="Padrão de erro por campo + resumo; trava de envio na UI; decidir regras de domínio com a Secretaria.",
  alt="Somente desabilitar botão (insuficiente para acessibilidade).", aceite="Erro de vagas aparece ligado ao campo e recebe foco; segundo clique durante processamento não gera nova ação.",
  teste="Unidade (regras) + E2E.", est="CONFIRMADO")

f(id="GUX-008", t="Região viva do toast oculta antes de receber texto — anúncio provavelmente perdido", cam="Componente", sev="média",
  lux="LUX-054, LUX-072; WCAG 4.1.3 (Mensagens de status)",
  arq="src/pages/render.js L58 (toast role=status hidden); src/main.js L79–85 (textContent e depois hidden=false; timeout 4500 ms)", comp="Toast em todas as páginas.",
  obs="O elemento role=status está hidden (fora da árvore de acessibilidade) no momento em que o texto é inserido; alguns leitores de tela não anunciam mudanças em regiões que acabaram de surgir. Mensagem some após 4,5 s.",
  esp="Região viva sempre presente e visível na árvore (vazia quando inativa); texto inserido após a região existir; tempo suficiente ou mensagem persistente para erros.",
  evid="02-teclado-foco-estado.json K26 (estado do DOM). Teste com NVDA/VoiceOver NAO_EXECUTADO.", usu="Usuário de leitor de tela pode não saber o resultado de \"Simular envio\" e das ações do fluxo.",
  tec="Toast é o único canal de feedback do fluxo docente (ver GUX-007).", causa="Ordem textContent→hidden=false. Confiança: média (depende do leitor de tela).",
  rec="Manter região viva permanente (visualmente oculta quando vazia), limpar e reescrever texto; erros não devem depender só de toast.",
  alt="role=alert para erros (assertivo).", aceite="Com NVDA+Chrome e VoiceOver+Safari, mensagens são anunciadas em 3 de 3 tentativas.",
  teste="Leitor de tela manual.", est="PROVÁVEL")

f(id="GUX-009", t="Contraste de texto abaixo de 4,5:1 em grade, fluxo e auditoria", cam="Componente / Acessibilidade", sev="alta",
  lux="LUX-033; WCAG 1.4.3",
  arq="src/design/grade-workflow-preview.css (.wf-type, .wf-chip-info, .wf-mini-lesson, cores literais); src/design/grade-preview.css (.gp-aula-natureza, natureza livre #c34b91, .gp-calor-n3, .gp-modal-action); src/design/auditoria-preview.css (aud-deny; .aud-head gradiente)",
  comp="Cards de aula, mapa de calor, chips do fluxo, selos da auditoria, cabeçalho da auditoria. Páginas: grade, grade-aluno, fluxo-grade-*, auditoria.",
  obs="axe (color-contrast, serious): fluxo (tema claro) 4,01–4,33:1 em texto 8–10 px bold; .gp-aula-natureza no escuro #238052 sobre #101e28 = 3,45:1; natureza livre #c34b91 sobre branco = 4,43:1; aud-deny #995f0d sobre #f6ebe0 = 4,47:1. Cálculo próprio sobre cores computadas: .gp-calor-n3 (claro) branco sobre #3b82f6 = 3,68:1 em 13 px/800 (7 células com 'Todos'); .gp-modal-action livre branco sobre #c34b91 = 4,43:1; .aud-head no escuro inicia em #2d8ad1 com texto branco 13 px = 3,71:1.",
  esp="≥ 4,5:1 para texto normal (texto em negrito só é \"grande\" a partir de 14 pt ≈ 18,66 px).",
  evid="01-axe-resumo.json regra color-contrast (53 execuções, 567 nós); 01-axe-responsivo.json nós; cores computadas em evidencias/06-verificacoes-pontuais.json (coresComputadas: mapa de calor e hero, claro/escuro) e razões calculadas pela fórmula de luminância relativa WCAG (H §4).",
  usu="Baixa visão e telas em ambiente iluminado: rótulos de natureza, vagas e decisões ilegíveis.",
  tec="Cores literais fora dos tokens dificultam correção global.", causa="Tokens locais por módulo sem verificação de contraste. Confiança: alta (axe + cálculo). A parte do .aud-head é PROVÁVEL: depende da posição do texto sobre o gradiente.",
  rec="Mover cores para tokens semânticos do tema com pares verificados; aumentar tamanho mínimo (8–10 px é pequeno demais); verificação automática de contraste em CI.",
  alt="Escurecer apenas os textos (rápido) vs redefinir paleta de natureza (consistente).", aceite="axe color-contrast = 0 violações em todas as rotas/estados/temas da matriz; cálculo manual dos casos de gradiente ≥ 4,5:1.",
  teste="axe automatizado + verificação manual de gradientes.", est="CONFIRMADO")

f(id="GUX-010", t="Indicador de status da sidebar com contraste 1,33:1 após sobrescrita de tema", cam="Componente", sev="baixa",
  lux="LUX-033; WCAG 1.4.11", arq="src/design/legacy-look.css (sidebar branca) sobre .status-dot de styles.css", comp="Rodapé da sidebar (\"Protótipo visual\").",
  obs="Ponto #a6efc9 sobre fundo branco = 1,33:1. O texto ao lado comunica o estado, logo o ponto é redundante.",
  esp="Indicador ≥ 3:1 ou explicitamente decorativo.", evid="Cálculo próprio (N-EVIDENCIAS §contraste).", usu="Impacto mínimo — informação também em texto.",
  tec="Sintoma da cascata styles.css → legacy-look.css sem revisão de pares.", causa="Sobrescrita de fundo sem ajuste da cor do ponto. Confiança: alta.",
  rec="Ajustar token do ponto no tema claro.", alt="Remover ponto.", aceite="Contraste ≥ 3:1 nos dois temas.", teste="Cálculo/inspeção.", est="CONFIRMADO")

f(id="GUX-011", t="Nome acessível não contém o rótulo visível (cards de aula e alternador de layout)", cam="Componente", sev="alta",
  lux="LUX-031, LUX-091; WCAG 2.5.3 (Rótulo no nome)",
  arq="src/modules/grade-preview.js L71–75 (aria-label do card omite código/departamento visíveis); src/pages/render.js L21–59 (toggle-layout aria-label \"Alternar entre sidebar e abas\" com texto visível \"Abas\"/\"Menu\")",
  comp="Card de aula (grade, grade-aluno, agenda), botão Abas/Menu do cabeçalho.",
  obs="axe label-content-name-mismatch (serious): 42 execuções, 338 nós; no modo Abas, o texto visível \"Menu\" não está no nome.",
  esp="Nome acessível começa pelo texto visível (ex.: \"PSA-DEMO-21 Introdução à Pesquisa, segunda 08:00–10:00…\"; \"Menu — alternar navegação\").",
  evid="01-axe-resumo.json regra label-content-name-mismatch; K22.", usu="Usuários de comando de voz não conseguem acionar o controle dizendo o que veem.",
  tec="Correção local nos dois geradores de markup.", causa="aria-label escrito à mão sobrescreve o texto. Confiança: alta.",
  rec="Remover aria-label onde o texto basta ou incluir o texto visível no início; para o alternador, usar aria-pressed e rótulo estável.", alt="aria-labelledby apontando para os textos visíveis.",
  aceite="axe label-content-name-mismatch = 0.", teste="axe + teste de voz manual (opcional).", est="CONFIRMADO")

f(id="GUX-012", t="Regiões roláveis sem acesso por teclado", cam="Componente / Responsividade", sev="alta",
  lux="LUX-032, LUX-035, LUX-063; WCAG 2.1.1",
  arq="src/pages/render.js L19 (table → .table-scroll); grade-workflow-preview.js (.wf-table-scroll); auditoria-preview.js L52 (.aud-table-wrap); render.js L174–184 (.modal-body)",
  comp="Tabelas de Estrutura (em 320 px), Fluxo da grade, Auditoria (filtro sem resultado), Pessoas (filtro sem resultado), corpo do modal da disciplina.",
  obs="axe scrollable-region-focusable (serious) em 28 execuções. A grade semanal (.gp-quadro-scroll) já usa role=region + tabindex=0 + aria-label — padrão correto existente, não reaproveitado.",
  esp="Toda região com overflow rolável recebe tabindex=0, role=region e nome, ou conteúdo focável interno.",
  evid="01-axe-resumo.json regra scrollable-region-focusable.", usu="Usuário de teclado não vê colunas/linhas cortadas.", tec="Padrão correto já existe no código (grade-preview.js L81).",
  causa="Ausência de componente Tabela com contrato de rolagem. Confiança: alta.", rec="Componente TableScroll único com o padrão da grade semanal; aplicar aos quatro containers.",
  alt="Tabelas responsivas em cartões no mobile (mais trabalho, ver GUX de páginas).", aceite="axe scrollable-region-focusable = 0 em toda a matriz.", teste="axe + teclado.", est="CONFIRMADO")

f(id="GUX-013", t="Contrato de renderização inseguro: helpers e templates interpolam dados sem escape", cam="Segurança / Arquitetura", sev="alta",
  lux="LUX-080; OWASP DOM XSS Prevention",
  arq="src/pages/render.js L9 (button: rótulo cru), L10 (note), L11 (panel: título/subtítulo crus), L104 (data-id=\"'+p.id+'\"), L126, L144 (d.periodo/d.creditos); src/modules/grade-workflow-preview.js L36 (card: título cru), L72 (d.id/d.semestre), L97 (data-course-id)",
  comp="Helpers button/note/panel/card; Pessoas, Diplomas, Estrutura, Fluxo da grade e Conferência.",
  obs="Com dados sintéticos contendo <img src=x onerror=…> nos campos de identificação, o markup gerado contém o elemento ativo: fluxo-grade 2 ocorrências, revisão 5, pessoas 2, diplomas 2, estrutura 2. Campos digitáveis do usuário, Auditoria e Grade são escapados (OK). Hoje as fontes são constantes do repositório, portanto não há vetor explorável no beta.",
  esp="Escape por padrão em toda interpolação; HTML confiável só por API explícita (ex.: trusted html marcado).",
  evid="05-unidade-contratos.json U03, U05 (FALHA) e U04, U06, U07 (OK). Execução com dados fictícios em memória, sem alterar src/.",
  usu="Nenhum impacto hoje; quando dados vierem de API/planilha, nomes ou IDs maliciosos executariam script na sessão do servidor.",
  tec="Torna-se crítica no momento em que o backend for conectado sem mudar o contrato.", causa="Helpers aceitam HTML por conveniência (composição por concatenação). Confiança: alta.",
  rec="Template com escape automático (ex.: função tag html`` que escapa interpolações e aceita fragmentos marcados); remover parâmetros \"crus\"; teste de contrato com payloads; avaliar Trusted Types + CSP no futuro.",
  alt="Escapar caso a caso (frágil); usar DOM API/textContent (verboso); framework com escape por padrão (desproporcional isoladamente).",
  aceite="Teste de contrato com payload em todos os campos de todas as fontes retorna 0 elementos ativos.", teste="Unidade de contrato (DOM) em CI.", est="CONFIRMADO")

f(id="GUX-014", t="Quatro implementações de escape e helpers duplicados com contratos divergentes", cam="Arquitetura", sev="média",
  lux="LUX-011, LUX-012, LUX-023",
  arq="src/pages/render.js L7 (esc), L9 (button sem escape); src/modules/grade-preview.js L44 (esc); src/modules/grade-workflow-preview.js L5 (escapeHtml), L35 (button com escape); src/modules/auditoria-preview.js (esc)",
  comp="button ×2, tag ×2, card ×2, select ×2, esc ×4.", obs="Mesma regex de escape copiada 4 vezes; button() em render.js não escapa o rótulo e o de workflow escapa — o mesmo nome com contratos opostos.",
  esp="Um módulo de primitivas com API e contrato únicos (LUX-020).", evid="05-unidade-contratos.json U08; leitura de código.",
  usu="Indireto (inconsistências visuais e de segurança).", tec="Raiz estrutural de GUX-013 e de divergências visuais.", causa="Módulos V1.x criados isoladamente. Confiança: alta.",
  rec="Extrair src/ui/primitives (esc, html, button, tag, card, select, field, table) com documentação e testes; migrar módulos gradualmente.", alt="Manter duplicação com testes espelhados (custo recorrente).",
  aceite="1 implementação de escape; consumidores importam da mesma fonte; testes de contrato cobrindo cada primitiva.", teste="Unidade.", est="CONFIRMADO")

f(id="GUX-015", t="Betas públicos sem cabeçalhos de segurança HTTP", cam="Segurança", sev="média",
  lux="LUX-080 (defesa em profundidade); OWASP Secure Headers", arq="wrangler.jsonc, wrangler.servidores.jsonc (sem headers); ausência de public/_headers",
  comp="Ambos os portais.", obs="Respostas sem Content-Security-Policy, X-Frame-Options/frame-ancestors, X-Content-Type-Options, Referrer-Policy e Permissions-Policy; apenas cache-control e NEL da Cloudflare.",
  esp="CSP restritiva (script-src 'self'), frame-ancestors 'none', nosniff, Referrer-Policy strict-origin-when-cross-origin.",
  evid="curl -sI nas duas URLs beta (N-EVIDENCIAS §segurança).", usu="Sem impacto direto hoje (sem login/dados sensíveis); clickjacking e injeção sem mitigação secundária.",
  tec="Alteração de configuração Cloudflare está fora deste mandato.", causa="Deploy estático padrão. Confiança: alta.",
  rec="Em rodada autorizada: adicionar cabeçalhos (arquivo _headers de static assets ou configuração do Worker) e validar que o app não usa inline script (index.html confirma módulo externo).",
  alt="CSP em <meta> (não cobre frame-ancestors).", aceite="curl mostra os cinco cabeçalhos; app funciona sem violações de CSP no console.", teste="Verificação HTTP + E2E.", est="CONFIRMADO")

f(id="GUX-016", t="Nomes reais de docentes no snapshot 2027/1 e nos betas públicos, em contradição com a política documentada", cam="Segurança / Governança de dados", sev="média",
  lux="LUX-082, LUX-110; política D-015 em Contexto/README.md",
  arq="src/modules/grade-2027-1-snapshot.js (52 registros, campo docente); Contexto/README.md (\"Nenhum dado institucional real… no beta visual\"); docs/GRADE_HORARIA_PREVIA.md (cabeçalho \"dados integralmente fictícios\")",
  comp="Grade Horária (aluno e servidores).", obs="O snapshot contém nomes de docentes extraídos da planilha fornecida; os bundles publicados dos dois portais também os contêm (o de servidores é idêntico ao build do SHA auditado). A documentação do próprio arquivo afirma autorização do responsável, mas o README de contexto e o documento da grade dizem o contrário. Esta auditoria não reproduz nenhum nome.",
  esp="Uma única política vigente e coerente; se dados reais forem autorizados, registro de decisão versionado e indicação na UI (ver GUX-017).",
  evid="Leitura de código e docs; contagem de presença no bundle publicado do aluno (index-Cw_clsJ3.js): 42 de 42 nomes distintos presentes — apenas contagem, nenhum nome extraído ou registrado. Varredura de sanitização das evidências: 0 ocorrências de 42 nomes / 84 sobrenomes.",
  usu="Docentes expostos em grade 'não oficial' pública; risco reputacional se horários divergirem dos oficiais.", tec="Decisão humana pendente; não é defeito técnico em si.",
  causa="Evolução V1.9 sem atualização da política. Confiança: alta.", rec="Decisão do responsável: (a) ratificar e documentar, ou (b) substituir por pseudônimos no beta. Não alterar até decisão.",
  alt="Exibir apenas departamento.", aceite="Política única registrada e código coerente com ela.", teste="Revisão documental.", est="CONFIRMADO")

f(id="GUX-017", t="Indicador de natureza dos dados no cabeçalho incorreto, obsoleto e oculto no mobile", cam="Página / Componente", sev="média",
  lux="LUX-054, LUX-110, LUX-062, LUX-090",
  arq="src/pages/render.js L47 (chip calculado só em renderShell); src/main.js L27–31 (initShell) e L32–55 (paintPage não atualiza o chip); src/styles.css L177–191 (.chip-test oculto ≤ 790 px)",
  comp="Chip do cabeçalho; Grade, Grade do aluno e todas as rotas após navegação.",
  obs="Entrando por Pessoas e navegando para a Grade: chip \"Dados fictícios\" sobre a planilha 2027/1 (\"Prévia da planilha 2027/1 — não oficial\"). Carregando a Grade e trocando para 2026/2: chip \"Prévia 2027/1\" sobre \"Cenário fictício\". O chip continua \"Prévia 2027/1\" em Pessoas. Em 390 px o chip não é exibido.",
  esp="Indicador por tela, sempre correto e visível em todas as larguras.", evid="evidencias/06-verificacoes-pontuais.json (chip) e capturas aluno-grade-aluno-1440-dark-estado.jpg.",
  usu="Usuário pode tomar dados reais por fictícios (ou o contrário) — exatamente o que o indicador existe para evitar.", tec="Estado do shell fora do ciclo de paintPage.",
  causa="Chip faz parte do shell renderizado uma vez. Confiança: alta.", rec="Mover o indicador para o conteúdo da página (ou atualizá-lo em paintPage) e mantê-lo visível no mobile.",
  alt="Banner por página apenas (já existe .gp-alerta na grade).", aceite="Para cada rota/estado da matriz, texto do indicador corresponde à fonte de dados exibida, em todas as larguras.", teste="E2E.", est="CONFIRMADO")

f(id="GUX-018", t="Portal do aluno embarca todos os módulos de servidores; segmentação por perfil só visual", cam="Arquitetura / Segurança", sev="baixa",
  lux="LUX-081, LUX-071", arq="src/modules/catalog.js L105–119 (perfisDemo, podeVisualizar); build --mode aluno (20 módulos, sem divisão de código)",
  comp="Bundle do portal do aluno.", obs="O bundle do aluno (102,59 kB) contém Central de Auditoria, fluxo docente e textos de permissões; a ocultação é feita na UI.",
  esp="Para o protótipo, aceitável; no sistema operacional, autorização no servidor (LUX-081) e, preferencialmente, bundles separados por público.",
  evid="Inspeção dos bundles gerados (build local) e strings do bundle.", usu="Nenhum hoje (dados fictícios).", tec="Requisito futuro dependente do backend — não é defeito do beta.",
  causa="Um só entrypoint para dois públicos. Confiança: alta.", rec="Registrar como requisito: autorização no servidor + import dinâmico por portal.", alt="Dois entrypoints Vite.",
  aceite="Bundle do aluno não contém módulos exclusivos de servidores; APIs negam por perfil.", teste="Análise de bundle + testes de API (futuro).", est="CONFIRMADO")

f(id="GUX-019", t="Repositório sem lockfile; build não reproduzível", cam="Arquitetura", sev="média",
  lux="LUX-014, ENGINEERING_BASELINE (proveniência), LUX-103", arq="package.json (vite ^7.1.0, wrangler ^4.40.0; sem package-lock.json)", comp="Build/deploy.",
  obs="npm install resolveu vite 7.3.8 e wrangler 4.161.0 nesta auditoria; outra máquina pode resolver outras versões.", esp="Lockfile versionado e npm ci no build/deploy.",
  evid="git ls-files; log de instalação (N-EVIDENCIAS).", usu="Indireto.", tec="Builds diferentes para o mesmo SHA; auditoria de dependências impossível.", causa="Lockfile nunca commitado. Confiança: alta.",
  rec="Em rodada autorizada, gerar e versionar package-lock.json; usar npm ci.", alt="pnpm/yarn lock.", aceite="Lockfile presente; npm ci reproduz hashes dos bundles.", teste="Build duplo comparando hashes.", est="CONFIRMADO")

f(id="GUX-020", t="Sem testes automatizados, CI de frontend ou contratos documentados de componentes", cam="Arquitetura", sev="média",
  lux="LUX-020, LUX-100, LUX-104, LUX-036", arq="package.json (scripts sem test/lint); ausência de .github/workflows", comp="Todos.",
  obs="Nenhum script de teste, lint ou verificação de tipos; nenhum componente com contrato (objetivo, estados, semântica, critérios de teste).", esp="Harness mínimo (unidade de contrato + axe + teclado) rodando em CI.",
  evid="package.json; ls do repositório.", usu="Indireto: regressões de acessibilidade chegam ao beta.", tec="Esta auditoria entrega scripts de diagnóstico reaproveitáveis (não são suíte de CI).",
  causa="Fase de protótipo visual. Confiança: alta.", rec="Adotar os scripts desta auditoria como semente de suíte; CI com axe e contratos; contratos por componente em docs.", alt="Apenas revisão manual (não escala).",
  aceite="CI executa contratos e axe em cada PR.", teste="—", est="CONFIRMADO")

f(id="GUX-021", t="Fluxo docente depende de IDs fixos e quebra se o catálogo mudar", cam="Componente", sev="média",
  lux="LUX-100, LUX-004", arq="src/modules/grade-workflow-preview.js L91 ([\"PSA1200\",\"PSA2811\",\"PSA2411\"])", comp="fluxo-grade-docente.",
  obs="Com uma disciplina de ID diferente, a renderização lança TypeError: Cannot read properties of undefined (reading 'id').", esp="Derivar a lista do catálogo e tratar ausência com estado vazio.",
  evid="05-unidade-contratos.json U03a.", usu="Página em branco/erro se os dados de demonstração mudarem.", tec="Bloqueia troca para dados vindos de API.", causa="Acoplamento a dados de demonstração. Confiança: alta.",
  rec="Selecionar disciplinas por propriedade (departamento) e renderizar estado vazio.", alt="—", aceite="Teste com catálogo alterado não lança exceção.", teste="Unidade.", est="CONFIRMADO")

f(id="GUX-022", t="Filtros sem estado de \"nenhum resultado\" e controles que não produzem efeito", cam="Página / Componente", sev="média",
  lux="LUX-093, LUX-004, LUX-091", arq="src/main.js L86–100 (filterCurrentPage usa #no-filter-results se existir); src/pages/render.js L143–144 (Habilitação/Obrigatoriedade), L123–138 (Colação), L152–156 (Servidores)",
  comp="Busca do painel de servidores, gerenciadores, estrutura, fluxo da grade; selects de Estrutura e Diplomas.",
  obs="Pessoas e Auditoria exibem estado vazio; painel-servidores, gerenciador, estrutura e fluxo-grade não. Select Obrigatoriedade de Estrutura: 4 → 4 linhas; selects Habilitação e Colação sem efeito. Na Grade do aluno, a combinação último semestre + natureza Livre mostra apenas \"0 disciplinas\" e um quadro vazio, sem orientação para ampliar o filtro. Em Pessoas o estado vazio existe, mas fica fora de região viva (não é anunciado a leitores de tela).",
  esp="Estado vazio explícito e anunciado; controles sem função removidos ou rotulados como demonstrativos.", evid="02-teclado-foco-estado.json K15, K16; 10-jornadas-secao9.json JA-08, JS-04.",
  usu="Tela vazia sem explicação; controles \"quebrados\" minam confiança.", tec="Componente de filtro sem contrato de estado vazio.", causa="Implementação ad hoc por página. Confiança: alta.",
  rec="Componente FilterableList com estado vazio obrigatório; desabilitar ou ligar os selects.", alt="—", aceite="Filtro sem resultado mostra mensagem em todas as páginas; cada select altera a lista ou não existe.", teste="E2E.", est="CONFIRMADO")

f(id="GUX-023", t="Rotas inválidas redirecionam silenciosamente para o início", cam="Página", sev="baixa", lux="LUX-093, LUX-041",
  arq="src/modules/routes.js (resolveRoute)", comp="Roteador.", obs="#/aluno/xyz, rotas cruzadas e nomes de protótipo canonicalizam para o início sem mensagem.",
  esp="Página \"não encontrada\" ou aviso explicando o redirecionamento.", evid="02 K20; 05 U02.", usu="Link antigo/errado leva ao início sem explicação.", tec="Baixo.",
  causa="Fallback por design. Confiança: alta.", rec="Aviso não intrusivo + link para o início.", alt="Página 404.", aceite="Rota inválida exibe aviso.", teste="E2E.", est="CONFIRMADO")

f(id="GUX-024", t="Seletor de tema desatualizado após sincronização entre abas", cam="Componente", sev="baixa", lux="LUX-022, LUX-004; THEME_IMPLEMENTATION.md §13",
  arq="src/design/legacy-theme.js (evento storage/gradipthemechange); src/main.js L27–31 (valor do select só em initShell)", comp="Seletor Aparência.",
  obs="Outra aba muda para Claro: esta aba aplica o tema, mas o select continua mostrando \"Sistema\".", esp="Select reflete a preferência vigente.", evid="02 K21.",
  usu="Controle mente sobre o estado.", tec="main.js não escuta gradipthemechange.", causa="Sincronização de UI ausente. Confiança: alta.", rec="Escutar gradipthemechange e atualizar o select.",
  alt="—", aceite="Teste de duas abas: select coerente.", teste="E2E.", est="CONFIRMADO")

f(id="GUX-025", t="Alternador sidebar/abas não expõe estado", cam="Componente", sev="baixa", lux="LUX-031, LUX-044", arq="src/pages/render.js L21–59 (toggle-layout); src/main.js L121–206",
  comp="Botão Abas/Menu.", obs="Sem aria-pressed; o texto muda entre \"Abas\" e \"Menu\" enquanto o nome fica fixo (ver GUX-011).", esp="aria-pressed coerente ou rótulo que descreva a ação.",
  evid="02 K22.", usu="Leitor de tela não informa o modo ativo.", tec="Local.", causa="Botão comum. Confiança: alta.", rec="aria-pressed + rótulo estável.", alt="Select de modo.",
  aceite="Estado anunciado.", teste="Inspeção/E2E.", est="CONFIRMADO")

f(id="GUX-026", t="Navegação móvel: menu antes do cabeçalho, sem indicação de rolagem, cabeçalho alto e item ativo oculto em categoria fechada", cam="Página / Responsividade", sev="média",
  lux="LUX-041, LUX-043, LUX-062, LUX-060", arq="src/pages/render.js L21–59 (aside antes do header); src/styles.css L177–233; src/design/sidebar-categorias.css (details name exclusivo)",
  comp="Shell, sidebar categorizada de servidores.", obs="Em ≤ 790 px a navegação aparece antes do cabeçalho e rola horizontalmente sem affordance; cabeçalho ocupa ~230 px; primeira dobra do aluno mostra métricas sem significado (\"Simulado\", \"Centralizada\"). No portal de servidores, abrir outra categoria fecha a do item ativo e o item atual deixa de ser visível; itens só ficam alcançáveis após abrir a categoria.",
  esp="Página atual sempre identificável; navegação móvel com padrão explícito (menu/disclosure) e conteúdo principal acima da dobra.", evid="Capturas 390 px (aluno-painel-solicitacoes-390-light.jpg, servidor-painel-servidores-390-light.jpg); 02 K23, K23b, K29 (timeout ao clicar link oculto).",
  usu="Em celular, o aluno rola antes de ver a tarefa; servidor perde a referência de onde está.", tec="Decisão de padrão de navegação pendente.", causa="Layout desktop reaproveitado. Confiança: alta para o comportamento; média para o impacto (sem teste com usuários).",
  rec="Definir padrão de navegação móvel na receita do design system; manter categoria ativa aberta; revisar primeira dobra.", alt="Barra inferior de navegação para o aluno.",
  aceite="Em 360/390 px, h1 da página visível na primeira dobra; item ativo sempre visível ou indicado.", teste="E2E visual + teste com usuários (LUX-105).", est="CONFIRMADO")

f(id="GUX-027", t="Ícones inexistentes caem no ícone genérico \"info\"", cam="Componente", sev="baixa", lux="LUX-021, LUX-090",
  arq="src/modules/catalog.js L45–99 (shield-check, building-2, book-user, layers-3); src/ui/icons.js (fallback p.info)", comp="Sidebar e cards de servidores.",
  obs="4 itens da sidebar (Auditoria, Secretaria Dept., Visão Docente, Consolidação) exibem o mesmo SVG.", esp="Ícones distintos ou falha explícita em desenvolvimento.",
  evid="06-verificacoes-pontuais.json (icones: 12 itens, 8 SVGs distintos, grupo de 4 idênticos).", usu="Pistas visuais perdidas.", tec="Fallback silencioso esconde erro.", causa="Nomes ausentes no mapa. Confiança: alta.",
  rec="Adicionar ícones ou alias; console.warn em dev.", alt="—", aceite="Nenhum ícone de módulo resolve para o fallback.", teste="Unidade.", est="CONFIRMADO")

f(id="GUX-028", t="Grade e Auditoria usam brilho, escala e gradientes contra o design system", cam="Componente", sev="baixa", lux="LUX-021; docs/UX_DESIGN_SYSTEM.md (sem glow/gradientes sem decisão)",
  arq="src/design/grade-preview.css L122, L127, L130, L155, L168, L205, L207; src/design/auditoria-preview.css (.aud-head gradiente)", comp="Cards de aula, modal da grade, cabeçalho da Auditoria.",
  obs="linear-gradient, box-shadow com glow, transform scale no hover/active.", esp="Seguir o design system ou registrar decisão de exceção.", evid="Leitura de CSS.",
  usu="Inconsistência visual; gradiente piora contraste (GUX-009).", tec="Desvio de identidade.", causa="Módulo V1.9 com estilo próprio. Confiança: alta.", rec="Decisão do responsável: adotar como variante documentada ou remover.",
  alt="—", aceite="CSS conforme design system ou exceção registrada (LUX-111).", teste="Revisão visual.", est="CONFIRMADO")

f(id="GUX-029", t="Títulos h1 e h2 duplicados e rótulo de aluno no portal de servidores", cam="Página", sev="baixa", lux="LUX-101, LUX-090; WCAG 2.4.6",
  arq="src/main.js L32–55 (h1 do shell); auditoria-preview.js e grade-workflow-preview.js (h2 internos); grade-preview.js L134–153", comp="Auditoria, Fluxo (painel e conferência), Pessoas, Grade.",
  obs="H1 \"Central de Auditoria\" seguido de H2 idêntico; idem \"Painel da Secretaria Departamental\" e \"Conferência e Ratificação\". Grade de servidores mostra H2 \"Minha grade horária\". O rodapé do portal do aluno diz \"GRADIP · Laboratório V2.0 · Navegação simulada\" — termo interno de projeto exposto ao aluno.", esp="Hierarquia sem repetição; linguagem do público.",
  evid="06-verificacoes-pontuais.json (titulos); 10-jornadas-secao9.json JA-06, JS-07, JS-11.", usu="Navegação por títulos redundante; \"Minha\" confunde servidor; \"Laboratório\" confunde aluno.", tec="Módulos geram cabeçalho próprio além do shell.", causa="Composição sem contrato de página. Confiança: alta.",
  rec="Contrato de página: shell define h1; módulos começam em h2 diferente ou omitem cabeçalho.", alt="—", aceite="Nenhum h2 igual ao h1.", teste="Unidade/E2E.", est="CONFIRMADO")

f(id="GUX-030", t="Grade renderiza as três visões ao mesmo tempo e esconde duas por CSS", cam="Desempenho / Componente", sev="baixa", lux="LUX-071",
  arq="src/modules/grade-preview.js L134–153", comp="Grade, Grade do aluno.", obs="DOM da rota de servidores: 635 nós; após \"Todos\" os semestres: 1.251 nós. Duração máxima de evento 40 ms (CPU 1×) / 64 ms (CPU 4×) — dentro da meta.",
  esp="Renderizar só a visão ativa quando o custo crescer.", evid="04-interacoes-dom.json.", usu="Nenhum perceptível hoje.", tec="Cresce com a planilha real.", causa="Simplicidade. Confiança: alta.",
  rec="Monitorar; otimizar só se medição de campo indicar (medir antes de reescrever).", alt="—", aceite="INP de campo p75 ≤ 200 ms.", teste="Medição de campo (futuro).", est="CONFIRMADO")

f(id="GUX-031", t="Espaçamento de texto (1.4.12) trunca código e departamento nos cards da grade", cam="Acessibilidade", sev="baixa", lux="LUX-035; WCAG 1.4.12",
  arq="src/design/grade-preview.css (.gp-aula-codigo, .gp-aula-aba com ellipsis)", comp="Card de aula.", obs="Com o bookmarklet de espaçamento WCAG, código/aba ficam com reticências; a informação está disponível no modal da disciplina.",
  esp="Sem perda de conteúdo ou alternativa explícita.", evid="03-zoom-espacamento-alvos.json (espacamento).", usu="Baixo (alternativa existe).", tec="Local.", causa="Altura fixa + ellipsis. Confiança: alta.",
  rec="Permitir quebra de linha nos cards.", alt="Manter com tooltip — não acessível por toque.", aceite="Sem truncamento com espaçamento WCAG.", teste="Automatizado (script 03).", est="CONFIRMADO")

f(id="GUX-032", t="Indicador de progresso do formulário com ARIA inválido e sem posição atual", cam="Componente", sev="baixa", lux="LUX-031, LUX-041",
  arq="src/pages/render.js L91–102 (.form-progress com aria-label em div genérica); src/main.js L203 (scroll-section)", comp="Formulários do aluno.",
  obs="aria-label em div sem papel (aria-prohibited-attr — axe 'incomplete' em 138 nós); etapas sem aria-current; clicar a etapa rola, mas o foco permanece no botão.", esp="nav com rótulo, aria-current na etapa visível, foco movido ao título da seção.",
  evid="02 K14; 10-jornadas-secao9.json JA-03 (aria-current ausente nas 5 etapas; Tab após a etapa 3 vai para o botão da etapa 4, não para a seção); 01-axe-responsivo.json (incomplete aria-prohibited-attr).", usu="Leitor de tela ignora o rótulo; teclado não acompanha a rolagem.", tec="Local.", causa="Markup ad hoc. Confiança: alta.",
  rec="<nav aria-label> + aria-current + foco na seção.", alt="Remover o progresso.", aceite="axe sem aria-prohibited-attr; foco na seção após clicar.", teste="axe + E2E.", est="CONFIRMADO")

f(id="GUX-033", t="Linhas repetíveis renumeram rótulos e contador não decrementa", cam="Componente", sev="baixa", lux="LUX-004, LUX-091",
  arq="src/main.js L101–120 (addDemoDiscipline), L196 (remove-row)", comp="Exclusão de disciplinas, Trancamento parcial.",
  obs="Adicionar move o foco para o novo campo (correto). Após remover a 2ª de 3 linhas restam \"Disciplina 1\" e \"Disciplina 3\" (contador global não decrementa; a próxima seria 4); rótulo visível \"Disciplina N (fictícia)\" difere do aria-label \"Disciplina N\"; após remover, o foco vai a BODY.", esp="Numeração coerente e foco na linha seguinte/botão Adicionar.",
  evid="02 K13; 08-jornadas.json J-A2.", usu="Confusão ao revisar o pedido.", tec="Local.", causa="Contador incremental. Confiança: alta.", rec="Renumerar após remoção; foco gerenciado.", alt="Sem numeração.", aceite="Rótulos 1..n contíguos; foco ≠ BODY.", teste="E2E.", est="CONFIRMADO")

f(id="GUX-034", t="Central de Auditoria: ações com nome genérico, cabeçalho vazio e legenda oculta", cam="Página / Componente", sev="média", lux="LUX-091, LUX-031; WCAG 2.4.6, 1.3.1",
  arq="src/modules/auditoria-preview.js L48, L52", comp="Tabela de eventos de auditoria.", obs="14 botões com o mesmo nome \"Detalhar\"; <th> vazio (axe empty-table-header); caption oculta com font-size 0; ao Detalhar o foco vai a BODY e nada é anunciado.",
  esp="\"Detalhar evento AUD-…\" (ou aria-describedby para a linha), th com texto (mesmo que visualmente oculto por técnica adequada), foco no painel de detalhe.",
  evid="01-axe-resumo.json empty-table-header; 02 K17, K17b.", usu="Lista de botões indistinguíveis para leitor de tela.", tec="Local.", causa="Markup ad hoc. Confiança: alta.",
  rec="Nomes contextuais; classe visually-hidden padrão; foco no detalhe.", alt="Linha inteira clicável — pior para teclado.", aceite="Nomes únicos; axe sem empty-table-header; foco no detalhe.", teste="axe + E2E.", est="CONFIRMADO")

f(id="GUX-035", t="Ausência de favicon", cam="Página", sev="baixa", lux="LUX-101", arq="index.html (sem link rel=icon); public/ (sem favicon)", comp="Documento.",
  obs="Localmente /favicon.ico responde 404 (erro de console contado pelo Lighthouse); no beta responde 200 text/html (fallback SPA).", esp="Ícone declarado.",
  evid="04-lighthouse.json (errors-in-console); curl.", usu="Aba sem identidade.", tec="Ruído em logs.", causa="Omissão. Confiança: alta.", rec="Adicionar ícone em rodada autorizada.", alt="—",
  aceite="Sem 404/HTML para favicon.", teste="HTTP.", est="CONFIRMADO")

f(id="GUX-036", t="Estado de filtros e visões da grade não persiste na URL e a rolagem não é restaurada ao voltar", cam="Jornada", sev="baixa", lux="LUX-004, LUX-005", arq="src/main.js L23 (state.grade em memória), L56–64",
  comp="Grade.", obs="Filtros preservados na sessão, perdidos ao recarregar; não é possível compartilhar uma visão. Ao usar Voltar do navegador, a rota anterior é restaurada (histórico funciona), mas a posição de rolagem não: 250 px antes, 183 px depois (Pessoas).", esp="Parâmetros na URL (sem dados pessoais); rolagem restaurada ao voltar.", evid="02 K29; 11-arquitetura-secao5.json (rolagemEHistorico).",
  usu="Refazer filtros após recarregar.", tec="Baixo.", causa="Estado só em memória. Confiança: alta.", rec="Serializar filtros no hash.", alt="localStorage.", aceite="Recarregar mantém visão.", teste="E2E.", est="CONFIRMADO")

f(id="GUX-037", t="Beta público do aluno defasado em relação a main", cam="Arquitetura / Proveniência", sev="média", lux="LUX-103, LUX-110",
  arq="package.json (deploy:aluno); estado publicado", comp="Portal do aluno publicado.", obs="Beta de servidores serve exatamente o build do SHA auditado (index-DqFstOeB.js); o do aluno serve build anterior (index-Cw_clsJ3.js, 68.543 bytes) — já com o snapshot 2027/1.",
  esp="Registro do SHA publicado por portal.", evid="curl dos betas comparado ao build local (N-EVIDENCIAS).", usu="Alunos veem versão diferente da revisada.", tec="Achados desta auditoria podem não se aplicar 1:1 ao beta do aluno.",
  causa="Deploys independentes sem registro. Confiança: alta.", rec="Exibir/registrar SHA do build; publicar ambos a partir do mesmo SHA.", alt="—", aceite="SHA publicado rastreável por portal.", teste="Verificação HTTP.", est="CONFIRMADO")

f(id="GUX-038", t="Código não utilizado (secoesMenu)", cam="Arquitetura", sev="baixa", lux="LUX-071, LUX-014", arq="src/modules/catalog.js L39–44", comp="—",
  obs="Exportado e não importado em nenhum módulo (busca no src/).", esp="Remover ou usar.", evid="rg secoesMenu src → apenas a definição.", usu="Nenhum.", tec="Ruído.", causa="Resíduo de versão anterior. Confiança: alta.",
  rec="Remover em refatoração autorizada.", alt="—", aceite="Sem exports mortos.", teste="Lint (no-unused).", est="CONFIRMADO")

f(id="GUX-039", t="Rolagem suave por script ignora prefers-reduced-motion", cam="Acessibilidade", sev="baixa", lux="LUX-022; design system (movimento reduzido); WCAG 2.3.3 (AAA, referência)",
  arq="src/main.js L203 (scrollIntoView({behavior:'smooth'})); legacy-theme.css L147–156 (regra CSS não afeta JS)", comp="Etapas do formulário.",
  obs="Com reducedMotion=reduce, scrollY amostrado a cada 60 ms: 0, 27, 315, 561, 701, 769 — animado.", esp="behavior 'auto' quando matchMedia('(prefers-reduced-motion: reduce)').",
  evid="06-verificacoes-pontuais.json (reducedMotionScroll).", usu="Desconforto para pessoas sensíveis a movimento.", tec="Local.", causa="Regra só em CSS. Confiança: alta.", rec="Condicionar behavior à preferência.", alt="—",
  aceite="Com reduce, rolagem instantânea.", teste="E2E.", est="CONFIRMADO")

f(id="GUX-040", t="Decisões administrativas simuladas (devolver, marcar pronto, ação da Auditoria) sem confirmação nem desfazer", cam="Jornada", sev="baixa", lux="LUX-053, LUX-004",
  arq="src/modules/grade-workflow-preview.js L177–185; src/modules/auditoria-preview.js (ação demonstrativa); src/main.js L121–206", comp="Consolidação, Conferência, Central de Auditoria.",
  obs="Ativar \"Devolver\", \"Marcar pronto\" ou a ação demonstrativa da Auditoria aplica a mudança imediatamente, sem diálogo de confirmação e sem desfazer; o foco vai a BODY. As mensagens deixam claro que nada foi gravado (correto para o protótipo).",
  esp="Para o sistema operacional: confirmação ou desfazer proporcional ao risco da decisão administrativa.", evid="08-jornadas.json J-S3, J-S4.",
  usu="Nenhum hoje (simulado); no sistema real, risco de decisão acidental.", tec="Requisito futuro; definir com o fluxo real.", causa="Protótipo de demonstração. Confiança: alta.",
  rec="Registrar como requisito da primitiva Dialog (confirmação) e de Toast com desfazer; não implementar antes do backend.", alt="Desfazer em vez de confirmar (menos atrito).",
  aceite="Decisões irreversíveis exigem confirmação explícita ou oferecem desfazer.", teste="E2E (futuro).", est="CONFIRMADO")

f(id="GUX-041", t="Erro de execução na renderização deixa a tela anterior com a URL nova, sem mensagem", cam="Arquitetura", sev="média", lux="LUX-004, LUX-093, LUX-083",
  arq="src/main.js L32–64 (paintPage/navigate sem try/catch); ausência de window.onerror/unhandledrejection em src/ (busca por try/catch: apenas storage em main.js L19/L177, legacy-theme.js e decodeURIComponent em routes.js L13–14)",
  comp="Todas as rotas (qualquer exceção em renderPage).", obs="Com o bundle interceptado apenas na sessão de teste (lista fixa de IDs do fluxo docente alterada, simulando mudança de catálogo), abrir #/servidor/fluxo-grade-docente lança \"Cannot read properties of undefined (reading 'id')\": a URL muda, mas o h1 e o conteúdo continuam os do Painel dos Servidores, sem alerta nem mensagem. Navegar para outra rota recupera a aplicação.",
  esp="Falha de renderização mostra estado de erro na região de conteúdo (com h1 coerente e opção de voltar), registra o erro e não deixa a UI inconsistente com a URL.",
  evid="evidencias/11-arquitetura-secao5.json (erroInduzido). Nenhum arquivo do repositório foi alterado; a interceptação ocorre só na resposta servida ao navegador de teste.",
  usu="Usuário vê página errada para o endereço e não sabe que algo falhou.", tec="Sem limite de erro, qualquer dado inesperado do futuro backend produz o mesmo efeito.", causa="Ciclo de renderização sem tratamento de exceção. Confiança: alta.",
  rec="Envolver renderPage em limite de erro que renderiza estado de erro acessível (role=alert, foco no título) e registra a falha; combinar com GUX-021.", alt="Somente window.onerror global (não restaura a UI).",
  aceite="Exceção induzida em qualquer renderizador exibe estado de erro coerente com a rota; teste automatizado com renderizador que lança.", teste="Unidade + E2E com falha induzida.", est="CONFIRMADO")

f(id="GUX-042", t="No modo Abas, o painel de categoria não fecha com Escape nem com clique fora e continua aberto após navegar", cam="Componente", sev="baixa", lux="LUX-042, LUX-044, LUX-032; APG Disclosure Navigation Menu",
  arq="src/pages/render.js L21–59 (details name em barra horizontal); src/design/legacy-look.css (.app-shell[data-nav-mode=\"tabs\"]); src/main.js L32–55 (paintPage força a categoria ativa aberta)", comp="Navegação do portal de servidores em modo Abas.",
  obs="Categoria aberta por teclado no modo Abas: Escape não fecha; clique na área de conteúdo não fecha; após escolher Pessoas o painel suspenso permanece aberto sobre a faixa de navegação (não cobre o h1 a 1440 px).",
  esp="Painel suspenso fecha com Escape (foco volta ao gatilho), com clique fora e ao navegar.", evid="10-jornadas-secao9.json JS-03; capturas servidor-modo-abas-categoria-aberta-1440-light.jpg e servidor-modo-abas-apos-navegar-1440-light.jpg.",
  usu="Painel residual atrapalha a leitura no modo Abas; usuário de teclado não tem como fechar sem voltar ao gatilho.", tec="O mesmo <details> serve a dois padrões (acordeão vertical e menu suspenso horizontal) sem comportamento específico.",
  causa="Reaproveitamento de details/summary sem a lógica de menu suspenso. Confiança: alta.", rec="No modo Abas, tratar como disclosure de navegação: Escape, clique fora e fechamento após navegar.", alt="Manter acordeão só no modo sidebar e usar lista plana no modo Abas.",
  aceite="Nos três casos o painel fecha; foco volta ao gatilho no Escape.", teste="E2E teclado/ponteiro.", est="CONFIRMADO")

f(id="GUX-043", t="Visão padrão da grade não se adapta a mudança de viewport após o carregamento", cam="Componente", sev="baixa", lux="LUX-060, LUX-062",
  arq="src/main.js L23 (gradeDefaults(matchMedia('(max-width: 780px)') avaliado uma vez)); src/modules/grade-preview.js L29", comp="Grade, Grade do aluno.",
  obs="Carregada em 1440 px a grade abre em Semana; ao reduzir para 390 px continua em Semana (quadro com rolagem interna, sem overflow de página). Carregada direto em 390 px abre em Agenda.",
  esp="Escolha padrão reavaliada ao cruzar o ponto de quebra enquanto o usuário não escolheu explicitamente uma visão.", evid="11-arquitetura-secao5.json (viewport).",
  usu="Girar o tablet/redimensionar mantém a visão menos adequada; o usuário pode trocar manualmente.", tec="Local.", causa="Padrão calculado só na inicialização. Confiança: alta.",
  rec="Ouvir change do matchMedia e ajustar enquanto não houver escolha explícita.", alt="Manter (impacto baixo).", aceite="Redimensionar de 1440 para 390 sem escolha prévia muda para Agenda.", teste="E2E.", est="CONFIRMADO")

f(id="GUX-044", t="CSS organizado por sobrescrita: seletores redefinidos entre arquivos, !important, especificidade crescente e cores literais", cam="Arquitetura", sev="média", lux="LUX-021, LUX-011, LUX-014",
  arq="src/styles.css, src/design/legacy-look.css, legacy-theme.css, sidebar-categorias.css, grade-preview.css, grade-workflow-preview.css, auditoria-preview.css (ordem de import em main.js L1–8)", comp="Todos (camada visual).",
  obs="42 seletores definidos em mais de um arquivo (38 entre legacy-look.css e styles.css; 4 entre legacy-theme.css e styles.css); 22 declarações !important; especificidade máxima (0,6,0) em sidebar-categorias.css e (0,4,0) em legacy-look.css e grade-preview.css; 82 declarações com cor literal fora de tokens (33 no fluxo, 21 em styles.css, 17 na grade, 9 na auditoria); nenhum seletor com ID; auditoria-preview.css é uma única linha minificada de 5.506 caracteres versionada como fonte.",
  esp="Camadas explícitas (ex.: @layer base, tema, componentes, módulos), um único lugar por seletor, cores apenas por tokens semânticos, fontes legíveis.",
  evid="evidencias/11-arquitetura-secao5.json (css, seletoresEmMaisDeUmArquivo) — análise com postcss 8 e specificity 1.", usu="Indireto: pares de cor não revisados (GUX-009, GUX-010).",
  tec="Mudança visual exige conhecer a ordem de import; risco de regressão ao adicionar módulos; tema escuro precisa de ajustes manuais por módulo.", causa="Camada legacy-look aplicada sobre styles.css para reproduzir o visual legado. Confiança: alta.",
  rec="Consolidar styles.css + legacy-look.css; adotar @layer; mover cores literais para tokens; versionar CSS legível.", alt="Manter e documentar a ordem (paliativo).",
  aceite="0 seletores duplicados entre arquivos de base; !important só em utilitários documentados; 0 cores literais fora de tokens nos módulos.", teste="Lint de CSS (stylelint) em CI + regressão visual.", est="CONFIRMADO")

campos = [("Título","t"),("Camada","cam"),("Severidade (LUX-112)","sev"),("Requisito LUX","lux"),("Arquivo e linha","arq"),("Componente e páginas afetadas","comp"),
 ("Comportamento observado","obs"),("Comportamento esperado","esp"),("Evidência ou reprodução","evid"),("Impacto para o usuário","usu"),("Impacto técnico","tec"),
 ("Causa provável e confiança","causa"),("Correção recomendada","rec"),("Alternativas consideradas","alt"),("Critério de aceite","aceite"),("Tipo de teste necessário","teste"),("Estado","est")]
from collections import Counter
c = Counter(a["sev"] for a in A); e = Counter(a["est"] for a in A)
out = ["# Achados GUX — auditoria de frontend e UX (Grok Bot)", "", "SHA auditado: `4ed21cf52095328140bd15440bcf4f613a2c1de6`. Gerado por `scripts/achados.py` (fonte única).", "",
  f"Total: {len(A)} achados — " + ", ".join(f"{k}: {c.get(k,0)}" for k in ["crítica","alta","média","baixa"]) + ". Estados: " + ", ".join(f"{k}: {v}" for k, v in e.items()) + ".", "",
  "Nenhum achado é declarado como defeito de funcionalidade de backend adiada; esses pontos aparecem como requisito futuro/risco no próprio achado.", "",
  "| ID | Severidade | Estado | Título |", "|---|---|---|---|"] + [f"| {a['id']} | {a['sev']} | {a['est']} | {a['t']} |" for a in A] + [""]
for a in A:
    out += [f"## {a['id']} — {a['t']}", "", f"- **ID:** {a['id']}"] + [f"- **{n}:** {a[k]}" for n, k in campos] + [""]
open(os.path.join(D, "ACHADOS.md"), "w").write("\n".join(out))
ordem = {"crítica": 0, "alta": 1, "média": 2, "baixa": 3}
onda = lambda a: "1 — contratos base" if a["id"] in ("GUX-001","GUX-002","GUX-003","GUX-013","GUX-014","GUX-020","GUX-019","GUX-041") else ("2 — componentes" if ordem[a["sev"]] <= 2 else "3 — acabamento")
bl = ["# L — Backlog priorizado", "", "Ordem: severidade (LUX-112), depois alcance (quantas páginas/jornadas), depois dependência estrutural. As ondas agrupam itens que compartilham a mesma correção de raiz. Nenhum item foi implementado nesta auditoria.", "",
  "| Prioridade | ID | Severidade | Onda | Título | Critério de aceite |", "|---|---|---|---|---|---|"]
for i, a in enumerate(sorted(A, key=lambda a: (ordem[a["sev"]], a["id"])), 1):
    bl.append(f"| {i} | {a['id']} | {a['sev']} | {onda(a)} | {a['t']} | {a['aceite']} |")
bl += ["", "## Dependências", "", "- GUX-014 (primitivas únicas) precede GUX-013, GUX-004, GUX-012 e GUX-022: corrigir na primitiva evita quatro correções.",
  "- GUX-001/GUX-003 (foco pós-render e pós-navegação) são um único utilitário no ciclo paintPage/navigate.", "- GUX-020 (harness/CI) deve vir na onda 1 para que as demais correções tenham teste de regressão.",
  "- GUX-016 e GUX-028 dependem de decisão humana antes de qualquer mudança.", "- GUX-018 e partes de GUX-006/GUX-007 dependem do backend: registrar como requisito, não corrigir no protótipo."]
open(os.path.join(D, "L-BACKLOG.md"), "w").write("\n".join(bl) + "\n")
print(len(A), dict(c), dict(e))
