# Arquétipos V3 e matriz das 20 rotas

## Regra de composição

A identidade visual compartilha logo, tema, navegação e componentes. O layout é escolhido pela **tarefa**, usando `data-page-kind` derivado de `m.type` no catálogo (`src/modules/catalog.js`). Esse atributo orienta CSS e **não é perfil de autorização**.

| Arquétipo | Valores de tipo | Tarefa predominante | Hierarquia e densidade V3 |
|---|---|---|---|
| Entrada | `home`, `requests`, `servers` | localizar uma ferramenta/formulário | page-heading contextual, cartões de escolha, poucos KPIs |
| Formulário | `form` | compreender, preencher, revisar | instrução, etapas, campos 44px e ajuda lateral |
| Gestão de registros | `people`, `manager`, `diplomas`, `curriculum` | filtrar/inspecionar/agir | busca próxima da tabela, badges, Tabs, empty states |
| Consulta temporal | `timetable` | comparar disciplinas e horários | filtros por período/semestre, Semana/Agenda/Calor, modal |
| Auditoria | `audit-preview` | rastrear evento e contexto | título claro, filtros, tabela/detalhe, ênfase em evidências |
| Fluxo colaborativo | `grade-workflow` | percorrer estados, responsáveis e revisão | etapas, status, lista + contexto lateral |

## Matriz de rotas

| Público | ID | Arquétipo | Regra visual e teste prioritário |
|---|---|---|---|
| Laboratório | `inicio` | Entrada | escolha de público e marcas no tema sem sugerir login |
| Aluno | `painel-solicitacoes` | Entrada | cinco formulários e consulta, CTA legível |
| Aluno | `abertura-form` | Formulário | ciência, identificação, validação e descarte recuperável |
| Aluno | `exclusao-form` | Formulário | campos repetíveis sem perda nem confusão de ações |
| Aluno | `trancamento-parcial` | Formulário | instrução/justificativa e hierarquia das seções |
| Aluno | `trancamento-total` | Formulário | avisos e confirmação de demo vs envio verdadeiro |
| Aluno | `colacao-form` | Formulário | campos de anexos sem upload real, layout em 320px |
| Aluno | `grade-aluno` | Consulta temporal | Agenda responsiva, fonte 2027/1 não oficial |
| Servidores | `painel-servidores` | Entrada | cards de gerenciadores, áreas de configuração e fluxo fictício |
| Servidores | `pessoas` | Gestão | filtro+faceta, contador, ficha e foco no modal |
| Servidores | `gerenciador-habilitacoes` | Gestão | tabs e busca, ação simulada claramente identificada |
| Servidores | `gerenciador-trancamento` | Gestão | resultado/empty e estado de pedido demonstrativo |
| Servidores | `diplomas` | Gestão | etapas, alunos, simulação de emissão sem resultado falso |
| Servidores | `estrutura` | Gestão | disciplina, currículo, natureza, scroll de tabela e tabs |
| Servidores | `grade` | Consulta temporal | grade não pessoal do servidor, especialização por tarefa |
| Servidores | `auditoria` | Auditoria | identificação de evento, detalhe e contraste dos status |
| Servidores | `fluxo-grade` | Fluxo colaborativo | lista filtrável, etapas do departamento e contagem |
| Servidores | `fluxo-grade-docente` | Fluxo colaborativo | edição demo, erros/labels, distinção de não envio |
| Servidores | `fluxo-grade-revisao` | Fluxo colaborativo | conferir/ajustar sem declarar ratificação verdadeira |
| Servidores | `fluxo-grade-consolidacao` | Fluxo colaborativo | status da consolidação e Júpiter como futuro, não serviço conectado |

## O que é compartilhado e o que não é

**Comum às 20:** marca institucional, topbar, área, fonte de dados, tipografia, cartões, controles, feedback, foco, temas e navegação.

**Especializado por natureza:** calendário semanal depende de posicionamento; formulário depende de labels/progresso; tabela administrativa depende de filtros, coluna e estados; Auditoria depende de contexto e evidências. Não forçar um componente visual que destrua semântica do domínio.

**Fronteira funcional:** tipo de tela não concede permissões. A prévia mantém `podeVisualizar` apenas como segmentação visual; backend deve autorizar futuramente.

## Matrix de validação mínima

- **Entrada:** Painel de Solicitações, Painel de Servidores e laboratório, 360/1440 claro/escuro.
- **Formulário:** Abertura e Colação de Grau, 320/390/768, erros/dirty guard/upload.
- **Gestão:** Pessoas, Habilitações, Diplomas, Estrutura, 390/1024, teclado e tabela horizontal.
- **Temporal:** Grade aluno/servidor, Semana/Agenda/Calor, 320/768/1440, zoom 200/400 e fonte.
- **Rastreabilidade:** Auditoria/Secretaria/Docente/Revisão/Consolidação, 390/1440, títulos e status.

O conjunto representativo não dispensa smoke das outras rotas; a V3 se aplica transversalmente.
