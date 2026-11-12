# Estado atual — GRADIP Plataforma

**Data:** 2026-11-11 · **Fase:** V1.3 — centralização visual beta, ainda sem deploy remoto verificado.

## Entrega implementada na main

- 14 telas principais adaptadas visualmente dos frontends Apps Script (ver `docs/INVENTARIO_FRONTENDS.md`).
- Shell único: sidebar ou abas, cabeçalho institucional, rodapé, temas Sistema/Claro/Escuro, ajuda geral.
- Tokens do design system original GRADIP reaproveitados diretamente.
- Marcas IPUSP/USP em SVG copiadas do repositório institucional de códigos.
- Cinco formulários de alunos com etapas e campos ilustrativos.
- Telas administrativas demonstrativas com tabelas, abas, modais, pesquisa e grade semanal fictícia.
- Navegação SPA por hash e feedback visual para ações não conectadas.
- Apenas dados fictícios em memória; sem autenticação, banco, API, Drive ou Apps Script.
- Fluxo de trabalho leve: alterações direto na main, sem workflows de CI.

## Verificação feita nesta rodada

- Sintaxe JavaScript checada para os cinco arquivos fonte principais.
- Renderização por função das 14 telas e shell: nenhuma exceção no teste de lógica.
- **Não** foi executado `npm run build` nem teste em navegador automatizado; pedir ao responsável que execute localmente e reporte problemas.
- Nenhuma publicação Cloudflare/Google Sites e nenhuma alteração no repositório legado.

## Próxima ação

Rodar localmente (`npm install && npm run dev`) e experimentar os 14 módulos, sidebar/abas, pesquisa, modais, formulários, tema claro/escuro e responsividade. Registrar preferências visuais e diferenças em relação aos sistemas atuais; fazer V1.3 com refinamento de fidelidade. Banco D1 permanece futuro.

## V1.3 — divisão de públicos (11/11/2026)
- Painel do Aluno e Painel dos Servidores separados, como no legado.
- Entrada: `#/inicio`, escolha visual **Aluno** ou **Servidor**.
- Menu aluno: solicitações e cinco formulários; menu servidor: pessoas, gerenciadores, diplomas, estrutura e grade.
- Links de outro público redirecionam para a página inicial do próprio público (somente UX).
- Link `Trocar visualização beta` permite explorar ambos em ambiente fictício.
- **Não é autenticação nem autorização.** Futuro backend deve controlar acesso de verdade.
- Sem deploy e sem alterações nos Apps Scripts.
