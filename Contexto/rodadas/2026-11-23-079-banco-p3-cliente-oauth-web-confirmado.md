# Rodada 079 — Cliente OAuth Web confirmado; preparar Apps Script institucional

**Data:** 23/11/2026, America/Sao_Paulo. **Branch:** `audit/chatgpt-p0-banco-claude-20261115`, PR #15.

O responsável informou "Tá feito" e enviou imagem da tela do cliente Google OAuth no projeto **GRADIP - Homologacao**. A imagem confirma o tipo **Aplicativo da Web** e as duas origens JavaScript previstas:
- `https://gradip-plataforma-beta.gradip-usp.workers.dev`;
- `https://gradip-servidores-beta.gradip-usp.workers.dev`.

O cliente Web está criado. O ID do cliente e o segredo, parcialmente mascarado na tela, não são transcritos para o repositório. Não há evidência nova de segredo configurado no Worker, login funcional, suporte do Branding concluído ou ensaio de autorização real.

**Próximo passo:** projeto novo **GRADIP — Adaptador do banco — HOMOLOGAÇÃO**, pela conta institucional de execução, com os três arquivos auditados de `adaptador/apps-script/` da revisão `5c8376c`. Cadastrar `AMBIENTE=homologacao` e executar `diagnosticoIdentidade` para medir o público real do token do adaptador. Não associar o adaptador ao projeto pessoal do login; guardar o público no canal privado de configuração.

As instruções foram preparadas a partir do código auditado e da documentação oficial do manifesto e do token, sem alterar o código. O auditor não criou projeto, autorizou escopos, publicou ou operou Google/Cloudflare. Diagnóstico e demais recursos institucionais ainda pendentes até o retorno do responsável.

D1 de homologação segue com **14 migrations**, catálogo **5/5**, FK zero e reaplicação sem pendências (rodada 078). P3 integral permanece em homologação; D-040/D-042/D-045/D-046/D-047/D-048 e prazos separados ainda propostos preservados.

[Próximo passo detalhado](../../docs/auditorias/banco-p3-20261123/APPS_SCRIPT_PROXIMO_PASSO.md) · [Guia Google](../../docs/auditorias/banco-p3-20261118/GOOGLE_HOMOLOGACAO_INICIO.md).
