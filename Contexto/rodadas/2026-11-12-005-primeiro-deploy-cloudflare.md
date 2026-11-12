# Rodada 005 — Primeiro deploy de homologação Cloudflare

**Data:** 12/11/2026

- Execução local de `npm run build` no computador do trabalho (`D:\Projetos\GRADIP_Plataforma`) concluída com êxito: Vite 7.3.8, 11 módulos transformados.
- `npx wrangler whoami` confirmado na conta Cloudflare da equipe: `gradip@usp.br`.
- Registro do subdomínio `gradip-usp.workers.dev`.
- `npx wrangler deploy` bem-sucedido: Worker `gradip-plataforma-beta`, 7 assets publicados.
- URL: https://gradip-plataforma-beta.gradip-usp.workers.dev
- Version ID: `35f5cc84-33c9-481b-a42e-cb31e64dda8f`.
- O repositório privado permanece `caiolunardi/GRADIP_Plataforma`. Contas de GitHub e Cloudflare são independentes.
- Nenhum banco, autenticação ou dado real foi configurado. Ainda falta teste manual de abertura da URL e mobile.
