# G — Jornadas

São as 22 jornadas listadas literalmente na seção 9 do mandato (10 do aluno, 12 dos servidores). Foram executadas em Chromium headless (Playwright 1.65), com dados fictícios, contra o preview local do SHA auditado, preferencialmente só com teclado.

- **Evidência principal:** `evidencias/10-jornadas-secao9.json` (script `10-jornadas-secao9.cjs`). Cada passo registra o foco resultante, se o foco caiu em BODY, o scrollY, o h1, o hash e a mensagem do toast.
- **Evidência complementar:** `08-jornadas.json` (6 jornadas ponta a ponta da rodada anterior) e `02-teclado-foco-estado.json`.

**Perda de foco** = o foco foi para BODY depois de ativar um controle. O estado do carregamento inicial e o de recarga não contam. **Tabs** = pressionamentos de Tab até o alvo.

Os fluxos **não** estão homologados: avaliei a experiência demonstrativa e a preparação da arquitetura. Leitores de tela, dispositivos reais e usuários representativos ficaram **NAO_EXECUTADO** (ver N §5). Jornadas que dependem de backend (protocolo, notificação, permissão) não existem no produto e não foram tratadas como defeito.

## Portal do Aluno

| ID | Jornada | Etapas executadas | Resultado | Obstáculos | Perdas de contexto | Mensagens confusas | Dificuldades de navegação | Achados |
|---|---|---|---|---|---|---|---|---|
| JA-01 | Identificar um serviço | Ler os 6 serviços listados no painel (1440 px); Tab até o 1º serviço; repetir em 390 px | Concluída: 6 serviços com nome e descrição; 1º alcançado em 13 Tabs | Em 390 px o h1 começa em y = 318 px, abaixo da navegação e de um cabeçalho alto | 0 | Métricas sem significado na primeira dobra ("Simulado", "Centralizada") | Menu antes do cabeçalho no mobile, com rolagem horizontal sem indicação | GUX-026 |
| JA-02 | Encontrar o formulário desejado (Trancamento Parcial) | Tab pelos cards do conteúdo até "Trancamento Parcial" (15 Tabs) e Enter | Concluída: formulário aberto | — | 1: o foco vai para BODY após navegar pelo card | Título da aba não muda | Depois do card é preciso recomeçar do topo | GUX-001, GUX-003 |
| JA-03 | Navegar entre etapas | Tab até a etapa 3 do indicador (15 Tabs), Enter, Tab seguinte | Concluída com falha: a página rola até a seção | O próximo Tab vai para o botão da etapa 4, não para dentro da seção 3 | Foco fica no indicador, longe da seção exibida | Nenhuma etapa tem `aria-current` (5/5) | Rolagem animada mesmo com movimento reduzido | GUX-032, GUX-039 |
| JA-04 | Preencher e corrigir informações | Digitar nome errado, corrigir com Ctrl+A; e-mail inválido e sair do campo; Simular envio | Concluída: a correção funciona; o envio mostra "Prévia concluída" | E-mail inválido (`checkValidity()` = false) sem `aria-invalid` e sem mensagem | 0 | Envio com e-mail inválido é apresentado como concluído | — | GUX-005 |
| JA-05 | Compreender campos obrigatórios | Inspecionar Trancamento Total | Falha de compreensão: 7 campos, 3 com "*", 0 `required`/`aria-required`, nenhuma legenda do asterisco, nenhuma ocorrência de "obrigatório" | O significado do "*" não é explicado | 0 | "*" sem explicação | — | GUX-005 |
| JA-06 | Entender o comportamento demonstrativo do envio | Ler avisos; Simular envio vazio; aguardar 5 s | Concluída: aviso "Formulário demonstrativo…" e toast "nenhum pedido foi enviado ou registrado" | O toast some em 4,5 s; no celular o chip "Dados fictícios" fica oculto | 0 | Rodapé "GRADIP · Laboratório V2.0 · Navegação simulada" no portal do aluno; envio vazio "concluído" | — | GUX-029, GUX-008, GUX-017, GUX-005 |
| JA-07 | Consultar Grade Horária | Sidebar → Grade Horária (9 Tabs) | Concluída: o foco permanece no link | O chip diz "Dados fictícios" enquanto o alerta da página diz "Prévia da planilha 2027/1 — não oficial" | 0 | Chip e alerta se contradizem | — | GUX-017 |
| JA-08 | Filtrar semestres e disciplinas | Cenário 2026/2; natureza Obrigatória (4 disciplinas); 2º semestre ideal; último semestre + Livre | Concluída: filtros aplicados | A combinação sem resultado mostra só "0 disciplinas" e um quadro vazio | 4: foco em BODY após cada filtro | Nenhuma orientação no estado vazio | Após cada filtro, Tab recomeça no início do documento | GUX-001, GUX-022 |
| JA-09 | Consultar detalhes de uma aula | Focar o 1º card e Enter; Tab ×3; Escape | Concluída: ficha "Introdução à Pesquisa" abre com foco em "Fechar ficha"; Escape devolve o foco ao card | No 3º Tab o foco sai do diálogo e vai para "Pular para o conteúdo" | 1 (troca de cenário) | — | Foco escapa do modal | GUX-002, GUX-001 |
| JA-10 | Retornar à navegação principal | Shift+Tab do 1º card até a sidebar (26); Voltar do navegador; ir ao link Solicitações | Concluída: Voltar restaura a rota anterior | 26 Shift+Tab para voltar ao menu; sem atalho de retorno ao menu | 0 | — | Sem link "voltar ao menu" ou landmark de atalho além do skip link | GUX-026 |

## Portal dos Servidores

| ID | Jornada | Etapas executadas | Resultado | Obstáculos | Perdas de contexto | Mensagens confusas | Dificuldades de navegação | Achados |
|---|---|---|---|---|---|---|---|---|
| JS-01 | Localizar um gerenciador pela sidebar | Inventariar a sidebar; Tab pelas categorias abrindo as fechadas até "Gerenc. Trancamento" | Concluída em 8 Tabs e 1 abertura de categoria | Só 2 de 12 links visíveis no início (5 categorias, 1 aberta) | 0 (foco permanece no link) | Abreviações ("Gerenc.") | É preciso saber em que categoria está cada gerenciador | GUX-026 |
| JS-02 | Expandir e recolher categorias | Espaço na 1ª categoria fechada; Espaço de novo; abrir outra | Concluída: abre e fecha por teclado; o estado expandido é nativo do `summary` | As categorias são exclusivas (`details name`): abrir uma fecha a outra (1 aberta) | 0 | — | O item ativo some ao abrir outra categoria (K23b) | GUX-026 |
| JS-03 | Alternar entre sidebar e abas | Botão Abas; abrir categoria no modo Abas (23 Tabs); Escape; clique fora; ir a Pessoas; voltar à sidebar | Concluída: o modo alterna e persiste | Painel suspenso não fecha com Escape nem com clique fora; permanece aberto após navegar | 0 | Botão mostra "Menu" com nome "Alternar entre sidebar e abas"; sem `aria-pressed` | Painel residual sobre a faixa de navegação | GUX-042, GUX-011, GUX-025 |
| JS-04 | Consultar e filtrar uma tabela (Pessoas) | Ler 5 linhas e 6 cabeçalhos; buscar "Exemplo" (5); buscar "zzzz" (0); limpar (5) | Concluída: estado vazio "Nenhuma pessoa fictícia encontrada." | O estado vazio não está em região viva (não é anunciado) | 0 | — | — | GUX-022 (anúncio) |
| JS-05 | Abrir e fechar um modal | Abrir "Ficha de pessoa" por teclado; Tab ×4; Fechar | Concluída: `aria-modal=true`, foco inicial em Fechar, retorno ao nome da pessoa | Após 4 Tabs o foco está no link da marca GRADIP, atrás do modal | 0 | — | Foco escapa do modal | GUX-002 |
| JS-06 | Alterar o tema | Tab até Aparência (10); seta para baixo (Sistema → Claro); recarregar | Concluída: preferência salva (`gradip-theme`) e reaplicada | — | 0 | — | — | GUX-024 (sincronização entre abas, K21) |
| JS-07 | Consultar a Grade Horária | Estado inicial; trocar dia; Agenda | Concluída | — | 2: foco em BODY após dia e Agenda | H2 "Minha grade horária" no portal de servidores | Recomeço do topo após cada controle | GUX-001, GUX-029 |
| JS-08 | Usar o mapa de calor | Visão mapa de calor; ativar a 1ª das 28 células; ler a legenda | Concluída: detalhe "Segunda-feira, 08h · 1 disciplina"; célula com nome "Segunda às 8 horas: 1 disciplina"; legenda textual "mais intenso o azul, maior a concentração" | Nível 3 com contraste 3,68:1 no tema claro | 1: troca de visão | — | — | GUX-009, GUX-001 |
| JS-09 | Navegar pelas quatro etapas da grade colaborativa | Etapas 1→2→3→4 pelos links | Concluída: `aria-current` acompanha a etapa (1. Secretaria … 4. Graduação) | — | 3: foco em BODY após cada etapa | h1 repetido em h2 nas etapas 1 e 3 | Recomeço do topo a cada etapa | GUX-001, GUX-003, GUX-029 |
| JS-10 | Preencher uma ficha fictícia de docente | Ler os 10 campos (todos rotulados); docente fictício + vagas −5; enviar; corrigir para 10; enviar | Concluída após correção | Erro só no toast; 0 `aria-invalid`; os valores são preservados | 1: foco em BODY após o envio válido | "Informe quantidades válidas de vagas (0 a 2000 em cada categoria)." não indica qual dos 3 campos de vagas | Localizar o campo errado sem indicação | GUX-007, GUX-008 |
| JS-11 | Consultar a Central de Auditoria | Ler a estrutura | Concluída: 3 origens, 4 filtros, 8 eventos, aviso demonstrativo presente | — | 0 | h1 e h2 iguais ("Central de Auditoria") | — | GUX-029 |
| JS-12 | Filtrar eventos e abrir detalhes | Origem 2 (6 eventos); tipo 2ª opção (1); busca "zzzz" (0); limpar e Detalhar | Concluída: o detalhe "Inspeção de evento" é exibido | Botões "Detalhar" indistinguíveis | 3: foco em BODY após origem, filtro e Detalhar | — | Após Detalhar é preciso procurar o painel de detalhe | GUX-034, GUX-001 |

## Síntese

- **22 de 22** jornadas exercitadas e concluídas por teclado. **Nenhum bloqueio total.**
- **16 perdas de foco** após ativação: 6 nas jornadas do aluno e 10 nas dos servidores. Estão concentradas em filtros da grade, etapas do fluxo e auditoria, todas com a mesma causa (GUX-001).
- **Falhas de compreensão:** obrigatoriedade (JA-05), validação (JA-04, JS-10), natureza dos dados (JA-07) e estado vazio da grade (JA-08).
- **Positivos:**
  - mensagens honestas de que nada é gravado (JA-06, fluxo);
  - retorno de foco dos modais;
  - histórico do navegador funcional (JA-10);
  - foco mantido na navegação pela sidebar (JA-07, JS-01);
  - célula do mapa de calor com nome descritivo e legenda textual (JS-08);
  - `aria-current` nas etapas do fluxo (JS-09);
  - estado vazio em Pessoas (JS-04);
  - preferência de tema persistente (JS-06).
- **Jornadas ponta a ponta complementares (08):** J-A1, J-A2, J-A3, J-S1, J-S3 (rascunho → envio → conferência → consolidação) e J-S4. Os resultados são coerentes com os desta tabela.
