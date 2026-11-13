# GRADIP — P2: componentes frontend/UX

**Estado:** implementação na branch feat/p2-componentes-ux-20261113. Sem merge ou deploy. **Base:** main fde99e4b96e0e72405c27901908c7c8f98f19011. Norma de referência: Context/LUX ratificada em 1bf1b6b9, não modificada.

## Origem: P1 publicada

Os logs PowerShell do responsável em 13/11/2026 comprovaram publicação dos dois Workers, ainda **sem** código da P2:

- Aluno: gradip-plataforma-beta — versão 3945cf72-4a1f-4ae7-bd97-1144044096f4.
- Servidores: gradip-servidores-beta — versão 3c1188a5-8af6-48b7-8ddb-ea9c411dcd50.

## Componentes implementados

| Contrato | Fonte | Consumidores | Limite |
|---|---|---|---|
| Dialog | src/ui/dialog.js | Ajuda, Pessoas, Grade | trap Tab/Shift+Tab, Escape, fundo inert, scroll lock, retorno do foco |
| Tabs | src/ui/tabs.js | Gerenciadores, Diplomas, Estrutura | tablist e tabpanels, roving tabindex, setas/Home/End |
| ToggleGroup | src/ui/toggle-group.js | Grade e Auditoria | role group e aria-pressed, diferente de Tabs |
| Field | src/ui/fields.js | Formulários dos alunos e ficha docente | required, dica/erro local, foco primeiro inválido; apenas demo |
| TableScroll | src/ui/table.js + wrappers | Pessoas, gerenciadores, Estrutura, Workflow, Auditoria | caption, th scope, região nomeada e foco |
| Toast | src/ui/toast.js | Mensagens da SPA | região viva montada, textContent, status/alert |
| EmptyState | src/ui/empty-state.js | Grade, Pessoas, Auditoria e tabelas | no-results/no-data/error/permission; sem linha inventada |
| DirtyGuard | src/ui/dirty-guard.js | Formulários do aluno | confirmação ao navegar/limpar, sem persistência de dados |
| CSS | src/design/components-p2.css | Toda a SPA | foco/erro, fonte visível mobile, contraste heatmap |

Corrigidos também: pessoa com ID ausente não mostra outra ficha, fallback docente vazio sem exceção, origem 2027/1 descrita como prévia não oficial, botão Menu/Abas com nome acessível compatível e rolagem reduzida no scroll de seções.

**Preservados:** Grade acadêmica/algoritmos, snapshot 2027/1, tokens globais e logos, autenticação inexistente, banco, Apps Script e configuração Cloudflare. Sem dependências novas de runtime.

**Provas isoladas:** 24/24 casos P2 e 20/20 rotas renderizadas em executor V8, além da sintaxe do controlador. **Não são** Node/Vite/axe nem certificação WCAG. O novo npm test contém 36 casos declarados (12 P1 + 24 P2) a executar localmente.

Leia: [MATRIZ_CFUX.md](MATRIZ_CFUX.md), [VALIDACAO.md](VALIDACAO.md) e [ROTEIRO.md](ROTEIRO.md).
