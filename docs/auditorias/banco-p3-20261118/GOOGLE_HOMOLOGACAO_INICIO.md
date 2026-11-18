# P3: início da configuração Google de homologação

**Estado:** migrations do P3 aplicadas pelo responsável no D1 de homologação, rodada 068. OAuth, Apps Script e recursos Google ainda não foram criados/confirmados nesta etapa.

O procedimento segue G-1 e G-2 do [roteiro auditado](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2a904de5e6c2fe79e2bd1e6343dda56e241f8c39/docs/banco/ensaios/P3_HOMOLOGACAO.md). Quem cria e configura os recursos é o responsável, com a conta institucional, conforme D-040.

## 1. Projeto de teste

No [Console do Google Cloud](https://console.cloud.google.com/projectcreate), com a conta institucional:

- Nome sugerido do projeto: **GRADIP - Homologacao**.
- Local/organização: a organização institucional da USP disponível para essa conta.
- ID do projeto: pode manter o valor gerado pelo Google.
- Concluir a criação e selecionar o novo projeto.

O projeto será o contexto de configuração do login e do Apps Script de teste. Os IDs reais ficam nos serviços/configurações privadas, não no Git.

## 2. Consentimento OAuth

Com o projeto selecionado, abrir **Google Auth Platform → Branding** e iniciar a configuração do consentimento:

- Nome do aplicativo: **GRADIP - Homologacao**.
- E-mail de suporte e contato: os endereços institucionais que o responsável acompanha.
- Público/tipo de usuário: **Interno**, conforme o contrato de homologação.
- Concluir o cadastro apresentado pelo Google.

A criação do cliente OAuth, suas origens autorizadas e os escopos do adaptador serão orientados na etapa seguinte, com o projeto selecionado. A existência e a configuração desses recursos só serão registradas após o retorno do responsável.

## Continuidade

G-3 a G-10: cliente OAuth do login, Apps Script de teste associado ao projeto padrão, conta de execução, pastas Drive, planilha de âncoras, destinos/contas de teste e modelo Docs. O público OAuth real do adaptador precisa ser medido por `diagnosticoIdentidade` e ser diferente do público do login, como exige o código auditado.

Depois entram os cinco segredos do Worker pelo canal de configuração, a publicação isolada e os cenários reais. Nenhum desses passos foi executado pelo auditor nem é declarado concluído pela aplicação das migrations.

Referências oficiais consultadas em 18/11/2026:

- [Criar um projeto Google Cloud](https://developers.google.com/workspace/guides/create-project?hl=pt-BR).
- [Configurar consentimento OAuth](https://developers.google.com/workspace/guides/configure-oauth-consent).
