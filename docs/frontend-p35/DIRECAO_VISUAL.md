# Direção visual — Clareza Institucional

## Personalidade da GRADIP
**Institucional. Serena. Eficiente.** O sistema deve comunicar confiança administrativa, precisão acadêmica e acessibilidade, evitando linguagem visual de entretenimento, marketing promocional ou terminal financeiro.

A hierarquia deve ajudar o usuário a responder rapidamente: **onde estou? de que fonte vem a informação? qual tarefa posso realizar? o que acontecerá após agir?** O beta não deve parecer transacional onde não existe backend.

## Preservar e evoluir

- Azul institucional do tema: `--gradip-primary`, derivado de `#00509d` no claro. A USP/IPUSP continuam com logos oficiais originais e variantes claro/escuro reais, nunca filtros de inversão.
- Superfícies claras e escuras por contraste, borda e ritmo, não por brilho artificial.
- Gradientes exuberantes e glow heterogêneos em áreas administrativas são retirados da direção V3; a Grade conserva cores de **categorias acadêmicas**, porque nelas a cor ajuda a distinguir os tipos.
- Fonte do sistema local (Segoe UI no Windows quando disponível). Nenhuma dependência externa de fontes, bibliotecas de ícones ou CDN.
- Status comunicam texto + cor. Dados da prévia 2027/1 são rotulados **não oficiais**, e cenários fictícios permanecem explicitamente fictícios.

## Quatro níveis de hierarquia

1. **Instituição e navegação:** marcas, nome do público, sidebar, controles globais, tema e ajuda.
2. **Orientação:** eyebrow, h1 único, subtítulo útil e selo de prévia.
3. **Trabalho:** filtro + resultado + ação, bloco de formulário ou ferramenta especializada.
4. **Feedback e recuperação:** vazio, erro, validação contextual, descrição persistente, modal com foco e opção de retorno.

Um único h1 por tela. H2 deve nomear o bloco de trabalho, não repetir o título principal. Tamanho/tipografia indicam hierarquia antes de qualquer cor.

## Padrões por público

**Aluno:** navegação compacta, prioridade aos cinco formulários e Grade; auxílio contextual, obrigatório visível, progresso, recuperação de erros e ausência de envio real.

**Servidor:** sidebar agrupada por atividade, tabelas e filtros próximos, métricas apenas quando ajudam decisões; dados de exemplo distinguíveis de registros.

**Grade:** leitura temporal e comparação; semana com posições fixas (não alterar algoritmos/horários) e Agenda adequada a dispositivos estreitos e texto espaçado.

**Auditoria:** rastreabilidade acima de ornamento; eventos, status, responsável e dados de confirmação sem linha do tempo teatral.

**Fluxo colaborativo:** sequência perceptível, estados e responsáveis ilustrativos, sem simular autorização institucional real.

## Sistema dimensional

- Corpo no shell: 15px / line-height 1.58. H1 responsivo 26–36px, h2 ~19px.
- Escala 4/8/12/16/20/24/32/40/48px; bordas 6/9/12/16/20px; botões com altura ≥44px na receita principal.
- Bordas e superfícies expressam agrupamento, sombras leves são secundárias. Tema escuro usa sobretudo bordas/superfícies.
- Formulários priorizam 14–16px legíveis; tabelas densas 12–14px somente quando a leitura continuar adequada. Valores menores preexistentes em módulos especializados ainda exigem auditoria visual.
- Alvos essenciais devem satisfazer WCAG 2.2, inclusive espaço de separação; altura de botão isolada não garante critério de alvo.

## Uma plataforma, três densidades

- **Orientação:** entrada e painéis com cards grandes e poucas escolhas por bloco.
- **Trabalho:** formulário e gerenciamento com blocos claros, controles 44px e ações contextualizadas.
- **Exploração temporal:** Grade/Workflow/Auditoria com ferramentas específicas e leitura granular, mas mesma marca/tokens.

## Critérios de aceitação

Coerência entre ambos os portais; marcas originais corretas; estados legíveis; teclado e foco visíveis; tema Sistema/Claro/Escuro; largura 320–1440; zoom 200/400 e espaçamento ampliado; tabelas roláveis sem perda; ajuda/modal correto; ausência de overflow da página.

**Limite da prova atual:** código e testes isolados foram produzidos sem screenshot de browser. Preferência estética do responsável e conformidade WCAG dependem de teste humano/automático posterior.
