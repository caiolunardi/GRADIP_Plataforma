# Rodada 006 — Dois sites públicos de demonstração

**Data:** 12/11/2026 · **Estado:** preparado no GitHub; publicação pendente.

## Pedido
Dois endereços independentes, um para alunos e outro para funcionários. Não expor a navegação de servidores no Portal do Aluno. Não duplicar repositório.

## Solução
- Dois builds Vite por `--mode` com roteamento restrito à área selecionada.
- `dist/aluno` e `dist/servidores` como saídas de compilação.
- Dois Workers de assets estáticos com config própria: `gradip-alunos-beta` e `gradip-servidores-beta`.
- O Worker atual `gradip-plataforma-beta` continua como laboratório com seletor de público.
- Scripts de deploy combinam build e publicação para evitar troca de bundles.
- Marca IPUSP/USP, tema, ícones, componentes e módulos continuam numa única origem de código.

## Limitações
- Não há integração funcional, autenticação ou autorização. A apresentação do perfil no JS não isola dados confidenciais.
- Não publicar pedidos ou cadastros reais até backend seguro e testes.
- Nenhum deploy executado nesta rodada, pois depende do Wrangler no computador do trabalho.

## Passos
```powershell
cd D:\Projetos\GRADIP_Plataforma
git pull origin main
npm install
npx wrangler whoami
npm run deploy:aluno
npm run deploy:servidores
```
