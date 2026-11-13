# Inventário de frontends do legado e adaptação V1.2

**Origem consultada:** [Sistemas_IPUSP_GoogleScript](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript), árvore `main` em 11/11/2026 (tree SHA `a08959c557bce551907e75f1db3e1183c5647064`). Nenhum arquivo da origem foi alterado.

## Achado: repetição do núcleo visual

Inventário automático do código da pasta `sistemas/*/src`: **140 arquivos HTML**, aproximadamente **2,9 MB** somados. Os mesmos quatro fragmentos existem em **12 cópias por arquivo**:

| Fragmento repetido | Cópias no legado | Tamanho total aproximado | Destino no laboratório |
| --- | ---: | ---: | --- |
| GradipTema.html | 12 | 85 KB | `src/design/legacy-theme.css` e `.js` |
| GradipTemaControle.html | 12 | 29 KB | controle de tema único no topo |
| GradipMarcaIPUSP.html | 12 | 309 KB | SVG institucional em `public/assets/` |
| GradipMarcaUSP.html | 12 | 79 KB | SVG institucional em `public/assets/` |

Esses quatro conjuntos representam cerca de **502 KB de código-fonte repetido**. Isso não equivale diretamente a 502 KB de tráfego evitado por acesso: o cache dos aplicativos pode alterar a transferência real. A redução comprovada é de **duplicação e manutenção**.

A referência normativa e os padrões de componentes vêm de:
- `docs/UX_DESIGN_SYSTEM.md`
- `docs/UX_COMPONENT_RECIPES.md`
- `docs/THEME_IMPLEMENTATION.md`
- `shared/GradipTema.html`
- `shared/GradipTemaControle.html`
- `shared/ajuda/GradipAjudaEstilos.html`

Foram também lidas as implementações representativas de navegação da Estrutura Curricular, Painel dos Servidores e Gerenciador de Habilitações. Os SVGs das marcas foram copiados dos arquivos oficiais do próprio repositório, sem redesenho.

## Cobertura das entradas principais

| Tela V1.2 | Arquivo frontend principal consultado | Adaptação visual feita |
| --- | --- | --- |
| Painel GRADIP | `sistemas/painel-servidores/src/Painel.html` e Painel de Solicitações | Portal único com cards de gerenciadores |
| Painel de Solicitações | `sistemas/painel-solicitacoes/src/Painel.html` | Catálogo navegável de formulários |
| Abertura de Habilitação | `sistemas/abertura-habilitacoes/formulario/src/HabilitacaoFormApp.html` | Etapas, identificação, habilitação, declaração |
| Exclusão de Disciplinas | `sistemas/exclusao-disciplinas/formulario/src/ExclusaoApp.html` | Etapas, curso, disciplinas, observações |
| Trancamento Parcial | `sistemas/trancamento-parcial/formulario/src/TrancamentoParcialApp.html` | Ciência, créditos, disciplinas, justificativa |
| Trancamento Total | `sistemas/trancamento-total/formulario/src/TrancamentoFormApp.html` | Identificação, justificativa, confirmação |
| Pedido de Colação | `sistemas/pedido-colacao-grau/src/ColacaoApp.html` | Identificação, documentos, curso, dados complementares |
| Comunidade IPUSP / Pessoas | `sistemas/busca-alunos/src/BuscaAlunosApp.html` | Busca, vínculo, ficha modal |
| Gerenciador de Habilitações | `sistemas/abertura-habilitacoes/gerenciador/src/GerenciadorApp.html` e `GerenciadorAppUI.html` | Pendentes, concluídos, relatórios |
| Gerenciador de Trancamento | `sistemas/trancamento-total/gerenciador/src/TrancamentoApp.html` | Pendentes, concluídos, histórico |
| Gerenciador de Diplomas | `sistemas/emissao-diplomas/src/DiplomasApp.html` | Colações, alunos e quatro etapas principais |
| Estrutura Curricular | `sistemas/estrutura-curricular/src/Painel.html` e `PainelApp.html` | Disciplinas, currículos, importações, preparação, auditoria |
| Grade Horária Visual | `sistemas/grade-horaria-visual/src/GradeGrid.html` | Grade semanal com aulas fictícias |
| Painel dos Servidores | `sistemas/painel-servidores/src/Painel.html` | Catálogo e configuração ilustrativa |

## Limites da migração V1.2

**Não foram portados** todos os HTMLs e JS auxiliares do legado, o conteúdo completo dos arquivos de ajuda, validadores, leitores de PDF, motores de auditoria, regras acadêmicas, políticas de acesso, scripts de servidor nem geradores documentais. Em especial:

- `HistoricoAnaliseUI.html` e `HistoricoParser.html`: ainda sem análise funcional ou migração.
- `PainelImportacao.html`, `PainelPreparacao.html` e `PainelAuditoria.html`: apenas seções de demonstração.
- `ConfigFormulariosUI.html` e `ConfigRegrasCurricularesUI.html`: somente atalhos visuais genéricos.
- `PainelContagemUI.html`, `PainelAtendimento.html`: fluxos ainda não reproduzidos.
- Conteúdos específicos de `*Ajuda.html`: não foram copiados, para não expor instruções operacionais numa interface não funcional.
- HTML com `<?!= include_(...)`, `google.script.run`, variáveis injetadas pelo servidor ou dependências do HTML Service **não foi copiado integralmente**: essas construções não funcionariam numa página estática do Cloudflare.

**Conclusão:** inventário amplo e adaptação visual das entradas principais; não reivindicar equivalência de funcionalidades ou cobertura total de todos os componentes internos. A próxima fase visual deve priorizar fidelidade de componentes escolhidos e feedback do usuário antes de novas implementações.

## Regras de continuidade

1. Manter o design system em um único lugar.
2. Não copiar `GradipTema`, logos ou ajuda de novo por tela.
3. Criar componentes de apresentação compartilhados; separar dados e operações por módulo.
4. Não afirmar que uma chamada `google.script.run` funciona fora do HTML Service.
5. Não migrar códigos com IDs institucionais reais, credenciais ou dados pessoais.
6. Contexto atualizado na main, sem CI obrigatório.

## Atualização V1.7 (12/11/2026)

O módulo Grade Horária Visual passou a usar prévia web responsiva com filtros, agenda e ficha modal, compartilhada entre alunos e servidores. Nenhum dado real ou API legada foi consumido. Consulte `docs/GRADE_HORARIA_PREVIA.md`.
