# Estado atual — GRADIP Plataforma

**Data:** 2026-11-11  
**Estado:** V1 visual, laboratório privado. Sem publicação remota verificada.

## Implementado

- Repositório isolado de Sistemas_IPUSP_GoogleScript.
- Site inicial com sidebar, painel, tabela de pessoas e tabela de diplomas.
- Navegação entre telas, busca local por pessoas e alternância visual claro/escuro.
- Dados explicitamente fictícios e sem persistência.
- Projeto Vite simples e Wrangler preparado para futuro teste estático.
- Contexto de continuidade registrado neste repositório.

## Não implementado

- D1, migrations, API Worker e autenticação Google.
- Google Sites e incorporação.
- Comunicação com Apps Script/Drive, documentos e e-mail.
- Deploy, homologação institucional e migração de qualquer dado real.

## Próxima ação sugerida

Avaliar visualmente o protótipo em desktop e celular; escolher o padrão de identidade visual a consolidar. Somente depois planejar V2 (núcleo relacional beta).

## Operação

- \`npm install && npm run dev\` para abrir localmente.
- \`npm run build\` para validar o empacotamento se desejado.
- Sem deploy automático, CI ou proteção especial de branch solicitados.
