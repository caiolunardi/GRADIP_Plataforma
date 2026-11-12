# Arquitetura exploratória — GRADIP Plataforma

**Estado real: V1.2 visual.** O laboratório não tem backend, banco de dados nem login.

## Objetivo principal

Unificar os formulários e gerenciadores existentes em uma experiência visual coerente, evitando repetir tema, marcas, cabeçalho, sidebar, estilos, ajuda e componentes em cada aplicativo.

## Implementado

- Uma aplicação Vite, HTML/CSS/JS, com navegação por hash entre 14 telas.
- Shell institucional e menu central, com apresentação em sidebar ou abas.
- Os tokens e a preferência Light/Dark/Sistema do design system oficial GRADIP, divididos em \`src/design/legacy-theme.css\` e \`.js\`.
- SVGs institucionais da pasta \`assets/\` do legado, armazenados uma vez em \`public/assets/\`.
- Catálogo declarativo de módulos e formulários em \`src/modules/catalog.js\`, páginas em \`src/pages/render.js\`.
- Um único \`src/styles.css\` para componentes comuns: cards, filtros, campos, modais, tabelas, estados, grade semanal e formulários.
- Dados fictícios em memória, botões com interação demonstrativa e sem envio.

A navegação interna é do tipo SPA: o aplicativo não solicita outra página HTML nem recarrega tema, cabeçalho e sidebar a cada mudança de módulo. Quando houver backend, o carregamento de dados será separado.

## Separação intencional

| Responsabilidade | Protótipo V1.2 | Candidato futuro |
| --- | --- | --- |
| Navegação e visual | SPA Cloudflare, arquivos estáticos | Permanecer na aplicação web |
| Dados acadêmicos estruturados | Fictícios em memória | Worker + D1 compartilhado, com PK/FK |
| Autenticação e permissões | Nenhuma | Google OIDC validado no backend |
| Processamento documental | Nenhum | Apps Script / Drive institucional |
| E-mail | Nenhum | Apps Script auxiliar / MailApp |
| Auditorias dependentes de Sheets | Não executadas | Apps Script, se fizer sentido |
| Portal institucional | Não conectado | Google Sites, com teste de iframe/login |

## Princípios para o futuro

- Nenhuma migração automática das rotinas \`.gs\`.
- Manter no Worker as operações rápidas necessárias à UX; admitir Apps Script como executor assíncrono para tarefas internas.
- Um só cadastro de pessoas e vínculos, sem duplicação entre módulos.
- Integridade SQL, autorização real no servidor e backup testado **antes** de qualquer dado real.
- Google Sites pode apontar para o frontend; iframe autenticado depende de testes, e links externos são fallback.
- Código direto na main, sem CI/PR obrigatório neste estágio; contexto sempre atualizado.

## Fontes e abrangência

Ver [INVENTARIO_FRONTENDS.md](INVENTARIO_FRONTENDS.md). O repositório legado permanece inalterado. O material foi adaptado como **prévia de UX**, não como reprodução fiel de cada fluxo ou migração de algoritmos.
