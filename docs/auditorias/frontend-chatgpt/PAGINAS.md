# F — Auditoria das 20 entradas de rota

**Método:** inferência sobre árvore real, `catalog.js` e renderização com `renderPage` em ambiente JavaScript isolado. **Não houve inspeção visual em navegador** nem avaliação empírica de hierarquia, contraste, zoom, leitor de tela ou operação final. Cada rota teve saída HTML não vazia no harness, mas isso não prova layout ou usabilidade.

| Público/rota | Objetivo e ação central | Organização / elementos auditados | Risco e UX específica | Execução |
|---|---|---|---|---|
| Laboratório `inicio` | escolher público ilustrativo | 2 cards de escolha e nota | presença somente no build sem público fixo; não é login | VM_RENDER |
| Aluno `painel-solicitacoes` | localizar formulário e grade | métricas, catálogo de 5 formulários, consulta | card expõe descrições gerais, não disponibilidade real; disclaimer existe | VM_RENDER |
| Aluno `abertura-form` | explorar declaração/identificação/habilitação | 5 seções e botões de scroll | obrigatoriedade asterisco não semântica (GUX-005), etapas não são wizard real | VM_RENDER |
| Aluno `exclusao-form` | identificação e disciplinas | 6 seções, linhas dinâmicas | adição de linha conserva DOM; nenhuma validação de envio, por desenho | VM_RENDER |
| Aluno `trancamento-parcial` | créditos/disciplina/justificativa | 5 seções + repeatable | GUX-005; ausência de validações acadêmicas é escopo futuro, não bug atual | VM_RENDER |
| Aluno `trancamento-total` | identificação, justificativa e ciência | 4 seções | GUX-005, texto de declaração demonstrativo; não confundir confirmação real | VM_RENDER |
| Aluno `colacao-form` | visualizar documentos/curso/dados extras | 4 seções com input file | form é demonstrativo; anexos selecionados não transmitidos; ainda induz entrada local | VM_RENDER |
| Aluno `grade-aluno` | consultar semana/agenda/mapa, abrir aula | 2027/1 planilha não oficial, filtros, heatmap | atualização de foco GUX-004; densidade e mobile BROWSER_PENDENTE | VM_RENDER+FUNCOES |
| Servidor `painel-servidores` | acessar gerenciadores e 4 etapas | cards de sistemas/atalhos/futuro | distinção demo/futuro explícita, caminhos ricos precisam de teste de orientação | VM_RENDER |
| Servidor `pessoas` | buscar pessoas fictícias, abrir ficha | filtros, tabela, modal | modal sem trap GUX-001; ID desconhecido mostra outro registro GUX-010 | VM_RENDER+FUNCOES |
| Servidor `gerenciador-habilitacoes` | consultar pendentes, concluídos, indicadores | 3 abas e tabela | tabs APG GUX-002, linha fantasma GUX-008, filtro vazio GUX-009 | VM_RENDER |
| Servidor `gerenciador-trancamento` | mesmo fluxo de acompanhamento | 3 abas e tabela | mesma raiz compartilhada GUX-002/008/009 | VM_RENDER |
| Servidor `diplomas` | selecionar colação/aluno e etapa | 4 abas, tabela e inputs | tabs GUX-002; campos são demonstração, não emissão real | VM_RENDER |
| Servidor `estrutura` | consultar disciplinas/currículos/etapas | 5 abas, filtros e tabela | tabs GUX-002; botões de importação/auditoria são pró-forma | VM_RENDER |
| Servidor `grade` | mesma consulta de grade, cenário servidor | Grade reutilizada e seção planejamento futuro | mesmo GUX-004; fluxos de publicação são texto futuro | VM_RENDER+FUNCOES |
| Servidor `auditoria` | inspecionar eventos fictícios | filtros, tabela, painel antes/depois e indicadores | repaint na busca GUX-012; não há trilha institucional real | VM_RENDER+FUNCOES |
| Servidor `fluxo-grade` | secretaria consulta lista departamental | cards, filtros, tabela, mini-grade | GUX-016 e identificador sem escape GUX-011 (condicional) | VM_RENDER |
| Servidor `fluxo-grade-docente` | docente edita ficha fictícia | lista de disciplinas, formulário, prévia de horário | alterações não submetidas perdem-se GUX-006; validação toast GUX-014 | VM_RENDER+FUNCOES |
| Servidor `fluxo-grade-revisao` | conferir e solicitar ajustes | lista de status, checklist e ações | estados em memória não substituem ratificação administrativa | VM_RENDER |
| Servidor `fluxo-grade-consolidacao` | visualizar recebimento e pendências | cards, departamentos e heatmap | atos Pronta/Devolver simulados; integridade/autoridade só no backend | VM_RENDER |

## Considerações transversais de composição

- **Identidade visual:** a leitura do código confirma componentes e CSS comuns, não aparência correta em cada viewport. `src/design/legacy-theme.css` contém tokens semânticos; layouts localizados têm seletores separados `.gp-`, `.wf-`, `.aud-`.
- **Informação e carga cognitiva:** grade/fluxo colaborativo reúnem muitas informações em blocos. Sem testar leitura humana e reflow, classificar como *risco de densidade*, não defeito comprovado.
- **Cabeçalho e navegação:** todas as rotas são compostas sob o mesmo `renderShell`; rota ativa marcada `aria-current`; falta mudança de foco após navegação (GUX-003).
- **Tratamento de ausências:** Grade e Auditoria possuem estados vazios reconhecíveis; Gerenciadores fabricam linha e Secretaria pode ocultar todas sem informar.
- **Terminologia institucional:** exemplos, protótipos e caráter não oficial são explicitados; textos de ratificação, colação e Júpiter demandarão validação administrativa humana antes da produção.
- **Responsividade:** presença de breakpoints não é evidência de comportamento bem-sucedido em 320, zoom 400% ou landscape; 0 testes executados. Ver relatório H.

## Requisitos que aguardam o backend (não são achados atuais)

Envio de solicitações, persistência de rascunho institucional, emissão documental, processamento de arquivos e históricos, autorização por perfis e transações de auditoria. A prévia deve evitar aparentar que essas tarefas já ocorreram; isso foi observado como preocupação explícita dos textos atuais.
