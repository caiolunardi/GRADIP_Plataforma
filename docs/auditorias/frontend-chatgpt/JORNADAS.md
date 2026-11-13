# G — Jornadas representativas; roteiro e grau de prova

**Estágio das jornadas:** `TRACE_ESTATICO` para sequências de eventos inferidas de `main.js`; `VM_FUNCAO` para helpers realmente executados no isolate; **`E2E_BROWSER=NAO_EXECUTADO` em todas**. Não registrar “usuário conseguiu clicar” sem engine. Entradas são fictícias (nomes Exemplo, códigos DEMO, XSS sintético).

## Aluno — localização e formulário

| Passo de avaliação | Evidência e resultado restrito | Obstáculo / critério de aceitação |
|---|---|---|
| A01 abrir portal aluno | build `--mode aluno` fixa `audience=aluno` e rota padrão solicitações, por `resolveRoute` [VM] | landing real e foco inicial BROWSER_PENDENTE |
| A02 escolher formulário | `modulesGrid(formIds)` renderiza 5 links reais de navegação [VM] | verificar labels/ordem de tabulação |
| A03 abrir Abertura/Exclusão/Trancamento/Colação | as 5 entradas geraram HTML [VM] | navegação `hashchange` repinta e rola topo sem foco GUX-003 |
| A04 percorrer seções | botões `scroll-section` consultam IDs por índice, sem troca de etapa [FONTE] | foco e redução de movimento GUX-017 |
| A05 preencher valores fictícios | inputs e labels existem; adicionador usa DOM nativo [FONTE] | required apenas visual GUX-005; não é validação de negócio |
| A06 corrigir e remover disciplina | botão remove a `.repeatable-row` selecionada [FONTE] | repetição/teclado/retorno de foco BROWSER_PENDENTE |
| A07 enviar ilustração | `data-action=demo-submit` exibe “nenhum pedido foi enviado”, submit preventDefault [FONTE] | verificar anúncio para leitor de tela; não afirmar protocolo |
| A08 limpar | `reset()`, remove linhas dinâmicas, mensagem [FONTE] | avaliar prevenção de perda acidental quando migrar |
| A09 consultar grade | `grade-aluno` renderizada; `gradeFiltrada` testada (8 disciplinas padrão 2027/1) [VM] | horário não oficial claro; densidade no telefone BROWSER_PENDENTE |
| A10 filtrar e ver aula | `gradeDefaults`, filtros, heatmap e `renderGradeModal` disponíveis [VM/FONTE] | perca de foco em atualização e falta trap GUX-001/004 |
| A11 retornar ao principal | links/canonical roteados [VM] | foco SPA não atualizado GUX-003 |

## Servidor — navegação e gerenciadores

| Passo | Evidência / resultado restrito | Obstáculo |
|---|---|---|
| S01 abrir portal servidor | `--mode servidores` fixa `servidor` e `painel-servidores` [VM] | browser inicial pendente |
| S02 localizar gerenciador pela sidebar | `perfisDemo.servidor.menus` tem 5 grupos e 12 destinos; `<details><summary>` nativo [FONTE] | foco e rolagem horizontal no mobile pendentes |
| S03 expandir/recolher | HTML define `name=gradip-servidor-menu`, item atual `open` [FONTE] | browser teclado e alternância física pendentes |
| S04 alternar sidebar/abas | muda `navMode` e `data-nav-mode` e localStorage, sem mudança de rota [FONTE] | medir preservação da escolha após reload |
| S05 filtrar tabela Pessoas | `filterCurrentPage` oculta linhas; mensagem `no-filter-results` disponível [FONTE] | performance/label teclado pendentes |
| S06 abrir/fechar modal | person modal e `openModal/closeModal` com foco/ESC [FONTE] | falta focus containment GUX-001; pessoa ID inválida GUX-010 |
| S07 mudar tema | `GradipTheme.setPreference` e controle select [FONTE] | tela atual não sincroniza com storage externo GUX-015 |
| S08 consultar grade/mapa calor | `calcularMapaCalor` gerou 50 células, pico 9 no dado filtrado de 52 aulas [VM] | foco após filtro GUX-004, teclado e aria de heatmap pendentes |
| S09 abrir fluxo colaborativo 1→4 | renderizações das quatro entradas concluíram [VM] | navigation focus após cada etapa GUX-003 |
| S10 selecionar disciplina e editar docente | form nativo, state in-memory, validação de quantidade [VM] | perdendo input não salvo GUX-006 |
| S11 salvar rascunho fictício | `runGradeFlowAction` confirmou estado `rascunho` e texto “sem gravação” [VM] | toast em erro não aponta campo GUX-014 |
| S12 conferir e consolidar | botões alteram objetos locais conforme estado; não há envio Júpiter [FONTE] | não presumir autorização/ratificação funcional |
| S13 entrar na Auditoria | HTML do módulo, 14 eventos fake, filtros, detalhes [VM] | UI densa + re-render em busca GUX-012 |
| S14 aplicar filtro impossível | 0 registros e mensagem vazia explícita [VM] | retorno de foco/clique, contagem e leitores pendentes |

## Jornadas negativas exigidas

- Sem resultado: Grade e Auditoria explicitam; Gerenciador/Secretaria têm lacunas GUX-008/009/016.
- URL incorreta e audiência cruzada: `resolveRoute` caiu no painel permitido em testes isolados.
- Campo de vagas `-1`: ação rejeitada antes de mutar state (teste isolado); falta vincular erro a input (GUX-014).
- Modal de pessoa inexistente: retorna Ana Exemplo em vez de mostrar não localizado (GUX-010).
- Nome malicioso no cadastro em memória: escape textual observado; ID sintético malicioso da secretaria aparece sem escape na string HTML (GUX-011). Nenhum destes dois ensaios tocou a produção.

## Registro de cobertura

| Tipo | Exercitados | Total proposto | Situação |
|---|---:|---:|---|
| Rotas com renderizador | 20 | 20 | VM, não E2E |
| Jornadas completas no navegador | 0 | 2 | NAO_EXECUTADO |
| Ações físicas com mouse/teclado | 0 | 14+ | NAO_EXECUTADO |
| Validações de função com entradas sintéticas | 14 satisfeitas + 1 ensaio inválido e posterior reprodução dirigida | 15 iniciais | Executadas em isolate, ver PROVAS |

**Aprovação de UX/fluxo:** não concedida. O roteiro reproduz a sequência lógica e identifica onde a prova visual é indispensável.
