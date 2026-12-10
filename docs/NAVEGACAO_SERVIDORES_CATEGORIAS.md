# Navegação por categorias — Portal dos Servidores

**Entrega exclusivamente visual, 13/11/2026.** Nenhuma regra operacional, banco, API, autenticação ou permissão foi alterada.

## Referência
O Painel de Solicitações dos alunos no Apps Script organiza os formulários em categorias definidas no catálogo (como Matrícula e disciplinas e Formação e conclusão). Nele a categoria seleciona o conteúdo principal. Nesta adaptação, as categorias da sidebar do Portal dos Servidores são recolhíveis e os links aparecem dentro delas.

Arquivos estudados no repositório Sistemas_IPUSP_GoogleScript: sistemas/painel-solicitacoes/src/Codigo.gs, Painel.html, PainelNavegacaoUI.html e docs/sistemas/painel-solicitacoes/README.md.

## Grupos

**Atualizado em 10/12/2026 (rodada 184):** quatro seções; a seção só agrupa e a permissão é dada por subsistema.

- Atendimento e solicitações: Trancamento total; Trancamento parcial; Exclusão de disciplinas; Matrícula de intercambistas; Habilitações; Colação e diplomas; 2ª via do BUSP.
- Financeiro: Painel BUSP.
- Planejamento acadêmico: Estrutura curricular; Regras curriculares; Grade horária (página com os cards Docentes, Departamento, Serviço de Graduação e Alunos, cada um com a sua permissão).
- Configurações: Comunidade IPUSP; Formulários e períodos; Setores; Auditoria.

A Central de notificações abre pela janelinha da conta e é a página de entrada. Configuração em src/modules/catalog.js (perfil servidor, menus e rotas internas) e shared/portal-acessos.mjs (permissões).

## Comportamento
- src/pages/render.js cria grupos com details/summary e name compartilhado, permitindo abrir uma categoria por vez em navegadores Chromium modernos.
- src/main.js revela automaticamente o grupo da página ativa em navegação por cards, links ou URL.
- src/design/sidebar-categorias.css adapta a interface para desktop, modos Menu e Abas e telas móveis.
- Modo Abas mostra os grupos na horizontal, com seus links sob o cabeçalho expandido, evitando popups recortados pela barra rolável.
- O Portal do Aluno mantém seus menus anteriores. Agrupamento de links é apenas apresentação, não controle de acesso.

## Verificações
Conferidos sintaxe dos JS, cinco categorias, 12 links únicos, abertura inicial da categoria ativa, ativação de Formação e conclusão e Planejamento, modo Abas e navegação do aluno preservada.

Pendências: build Vite e inspeção em navegador real Chrome/Brave (desktop e celular), foco por teclado, cor nos temas claro e escuro e transições entre categorias. Sem deploy Cloudflare nesta rodada.

## Publicação
No PC, após revisão:
1. git pull --ff-only origin main
2. npm run build:servidores
3. npm run deploy:servidores

Somente o Worker de servidores precisa de deploy. Não mexer no Worker do aluno.
