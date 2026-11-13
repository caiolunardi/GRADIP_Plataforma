# Backlog consolidado — proposta para P1–P5, sem autorização de implementar

Os 36 grupos CFUX estão na [MATRIZ_CRUZADA_CFUX.md](MATRIZ_CRUZADA_CFUX.md). Prioridades abaixo são por **risco para pessoas e dados, reutilização, custo de corrigir na raiz e ordem de dependência**, e não simplesmente por somar severidades originais. Todos exigem aprovação humana antes de alterar o produto.

## R0 — decisão urgente de governança (separada de implementação)

| Item | CFUX | Responsável decisor | Por quê | Critério de encerramento |
|---|---|---|---|---|
| R0-01 | CFUX-015 | responsável do produto + autoridade institucional competente | snapshot 2027/1 com nomes de docentes em beta público, política base diz dados fictícios | decisão sobre divulgação expressa e registrada; se não autorizada, plano seguro de remoção/restrição em PR próprio com publicação controlada |
| R0-02 | CFUX-018 | responsável do produto | Worker do aluno estava em hash anterior à baseline no horário do Grok | registrar hash publicado e estratégia de atualização/rollback, sem deploy nesta P0 |
| R0-03 | CFUX-027 | responsável do produto/design | efeitos visuais da Grade/Auditoria divergem da receita de identidade | optar por exceção documentada ou mudança visual futura; sem mexer na norma universal |

## Onda F1 — fundação compartilhada (futura P1, requer aprovação)

| Ordem | CFUX | Entrega mínima | Testes/critério de aceite | Consumidores/regressão |
|---|---|---|---|---|
| F1-01 | CFUX-013 | catálogo e contrato de primitivas, convenção semântica/atributos | contrato para botão, campo, Dialog, Tabs, ToggleGroup, Toast, TableScroll, EmptyState; exemplos de estados | pelo menos todas as rotas consumidoras C-XX/CMP-XX |
| F1-02 | CFUX-012 | escape por contexto/entrada segura para templates | fixture com aspas, tags, URL e atributos: nenhum elemento executável criado; não interpolar campos externos crus | Pessoas, Diplomas, Estrutura, Fluxo, Auditoria, Grade |
| F1-03 | CFUX-001, CFUX-003 | contrato de foco em repaint e navegação SPA | Tab depois de filtros/abas não reinicia no skip link; título e foco mudam por rota; browser Back coerente | Grade, Auditoria, gerenciadores, quatro etapas |
| F1-04 | CFUX-035, CFUX-018 | error boundary/instalação determinística e rastreabilidade de build | erro induzido mostra estado coerente; build repetível via lockfile, SHA por portal | shell, dois builds |
| F1-05 | CFUX-013 | testes automatizados mínimos + execução em PR | unit/DOM, teclado/axe por primitive, regressão de fontes e CI com falha real | todo frontend |
| F1-06 | CFUX-015, CFUX-014 | normas de promoção de dados e cabeçalhos HTTP | política aprovada; CSP/headers medidos de forma compatível com assets estáticos e novos APIs quando existirem | beta aluno/servidor; nenhum OAuth/D1 criado |

**Reversibilidade:** cada item em PR isolado com baseline de comparação, mudança mínima, teste, condição de rollback e avaliação dos consumidores. Não mexer em código de backend/banco. Proposta de classes, não nomes impostos de diretório.

## Onda F2 — componentes acessíveis (futura P2)

| Ordem | CFUX | Entrega | Critério de aceitação |
|---|---|---|---|
| F2-01 | CFUX-002 | Dialog acessível | focus trap/inert/scroll lock, Escape/close retorna invocador, sem landmarks duplicados; axe+teclado+AT |
| F2-02 | CFUX-004, CFUX-024 | Tabs e ToggleGroup separados | setas/Home/End, roving tabindex, aria-controls/tabpanels quando semântica tab, rótulo de ação coerente |
| F2-03 | CFUX-005, CFUX-006, CFUX-007, CFUX-008 | Campo, feedback, dirty state, toast | required e dicas corretos; erro persistente e anunciado; não confundir demo e backend; teste de reader e duplo click |
| F2-04 | CFUX-011, CFUX-020, CFUX-031 | Tabela rolável, filtros e empty states | regiões operáveis por teclado, caption/header contextual, no result claro, zero registros fantasmas, detalhar com nome/distinção |
| F2-05 | CFUX-009, CFUX-010 | Contraste e nome acessível | zero violações atribuíveis nas amostras axe, pares e gradientes confirmados por cálculo/manual, label-content-name correto |
| F2-06 | CFUX-016, CFUX-023 | Fonte de dados e seletor de tema | chip condiz com rota/ref e alerta, inclusive mobile; duas abas de mesma origem mostram preferência correta |
| F2-07 | CFUX-019, CFUX-021, CFUX-030, CFUX-032 | robustez IDs, dados ausentes, progresso/repetições, movimento | catálogo alterado não derruba render; modal person inexistente não mostra outro; progresso acessível; reduce sem scroll JS |
| F2-08 | CFUX-025 | navegação móvel e descobribilidade | usuários de teste encontram gerenciador/retorno; item atual identificável em 320/390, sem ocultar funções |
| F2-09 | CFUX-036 | CSS governado com risco controlado | casos de cascata identificados, variações GRADIP resolvidas, snapshots claro/escuro sem regressão |

## Onda F3 — adequação seletiva das páginas (futura P3)

- Reabrir as 19 rotas de público fixo e início do laboratório. Não refatorar página sem problema/necessidade funcional.
- Avaliar em cada rota hierarquia, conteúdo, filtros que realmente funcionam, tabela/caption, estados vazios, densidade e orientação mobile.
- Prioridades locais: CFUX-028 (títulos redundantes); CFUX-029 (text spacing / grade modal); CFUX-026 (fallback ícones e favicon); CFUX-022 (URLs de filtros públicos se necessário); CFUX-027 (decisão de estilo); CFUX-033 e CFUX-017 (otimização após benchmark, não antes).
- O item CFUX-034 (“confirmar decisões administrativas”) permanece como requisito do sistema funcional futuro, sem transformar simulação em ato administrativo na prévia.

## Onda F4 — homologação da experiência demonstrativa (futura P4)

| Prova | Cobertura exigida | Não equivale a |
|---|---|---|
| Playwright teclado + axe | 19 rotas × 7 larguras × 2 temas + estados críticos, foco e recuperação | certificação WCAG integral |
| Reflow/zoom 200/400 | tabelas, grade, texto longo, landscape, mobile e alvos | teste com dispositivo físico |
| NVDA/Firefox e VoiceOver/Safari | modal, tabbar, alerts, tabela, Grade, fluxo e Auditoria | teste com usuários representativos |
| Jornadas sintéticas | aluno localizar/preencher/grade/voltar; servidor gerenciar/conferir/auditar e erros | backend homologado |
| Perf em laboratório | gradip aluno/servidor, 52/500/5000 disciplinas fictícias, CPU/rede simuladas, DOM update e bundle | INP p75 de usuários reais |
| Identidade e divulgação | alertas de fonte, avisos de simulação, dados sem PII não autorizada | autorização de produção real |
| Regressão | comportamento de módulos consumidores e interfaces legadas relevantes | merge ou deploy automático |

A P4 só pode dar aceite de UX demonstrativa e dos requisitos efetivamente testados; homologação funcional depende de backend e governança em outras frentes.

## Onda F5 — maturação Lunaris DEV (futura P5)

1. Separar não conformidade do produto de falta de contrato/receita e de lacuna normativa real (ver `LUNARIS_LUX_PROPOSTAS.md`).
2. Reavaliar propostas de norma nova após evidência das ondas anteriores, com referenciais W3C/OWASP e outros produtos.
3. Registrar decisão humana/versionamento no Context separadamente, sem retroatividade nem alteração do release/gates sem mandato específico.
4. Publicar receitas por tipo de componente e matriz de testes proporcionais como referência de construção transversal.

## Dependências bloqueantes

- CFUX-015 é decisão de divulgação antes de promover mais dados reais; não exige esperar implementação de foco para decidir política.
- CFUX-012 exige validação antes de API e não exige framework.
- CFUX-001/002/003/004/005/009/010/011 são prioridades de acessibilidade para qualquer lançamento institucional.
- CFUX-014 é segurança da entrega, não causa de um bug atual específico.
- CFUX-013 é o contrato base; nenhuma implementação de dezenas de primitivos sem prova positiva e regressão.

**Sem autorização para começar F1/F2:** este documento não é cronograma aprovado, apenas sequenciamento técnico P1–P5.
