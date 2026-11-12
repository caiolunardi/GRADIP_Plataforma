# Rodada 007 — Link existente para Aluno, novo link para Servidores

**Data:** 12/11/2026

O responsável alterou a decisão da V1.5: usar o domínio já ativado `gradip-plataforma-beta.gradip-usp.workers.dev` **para alunos**; criar **apenas** o novo endereço `gradip-servidores-beta.gradip-usp.workers.dev` para servidores. Esta decisão substitui a distribuição anterior em três Workers.

Alterações:
- `wrangler.jsonc` permanece com o nome de Worker existente `gradip-plataforma-beta`, porém passa a apontar para `./dist/aluno`.
- `wrangler.servidores.jsonc` segue apontando para `./dist/servidores`, com nome `gradip-servidores-beta`.
- Arquivo redundante `wrangler.aluno.jsonc` removido.
- `npm run build` e `npm run dev` usam aluno como padrão; `npm run dev:laboratorio` preserva o antigo seletor só em desenvolvimento.
- `npm run deploy:aluno` atualiza Worker já existente; `npm run deploy:servidores` cria novo Worker.
- Nenhuma integração funcional, deploy, autenticação ou dados reais nesta rodada.

Comandos no trabalho:
```powershell
cd D:\Projetos\GRADIP_Plataforma
git pull origin main
npm run deploy:aluno
npm run deploy:servidores
```
