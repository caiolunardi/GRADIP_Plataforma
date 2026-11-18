# P3: início da configuração Google de homologação

**Estado:** migrations do P3 aplicadas pelo responsável no D1 de homologação, rodada 068. OAuth, Apps Script e recursos Google ainda não foram criados/confirmados nesta etapa.

O procedimento segue G-1 e G-2 do [roteiro auditado](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2a904de5e6c2fe79e2bd1e6343dda56e241f8c39/docs/banco/ensaios/P3_HOMOLOGACAO.md). Quem cria e configura os recursos é o responsável, com a conta institucional, conforme D-040.

## Acesso ao recurso pai — ocorrência da rodada 069

O seletor da raiz institucional informou falta de `resourcemanager.projects.create`. O projeto ainda não foi criado/confirmado. Recurso pai é a organização ou uma pasta administrativa do Google Cloud, não uma pasta do Drive.

Primeiro procurar no seletor de projetos um projeto institucional de testes já existente que o responsável possa configurar. Um projeto adequado já disponível satisfaz G-1.

Se for necessário criar outro, um administrador pode criá-lo e conceder os acessos de configuração, ou delegar **Project Creator** (`roles/resourcemanager.projectCreator`) em uma pasta institucional autorizada. A permissão deve existir no recurso pai escolhido. A falta de permissão na raiz não exclui a possibilidade de permissão numa pasta.

Texto sugerido para encaminhamento pelo próprio responsável:

> Solicito um projeto Google Cloud de homologação do GRADIP na organização institucional, com acesso para configurar OAuth, APIs e Apps Script. Alternativamente, solicito o papel Criador de projetos em uma pasta institucional autorizada para criar esse ambiente de testes.

Nenhuma mensagem foi enviada pelo agente. As aprovações institucionais já dadas seguem válidas; o ponto pendente é a concessão técnica IAM ou a seleção de um projeto acessível. O roteiro não mudou para conta pessoal, projeto sem organização ou público Externo.

Referências: [criação e recurso pai](https://docs.cloud.google.com/resource-manager/docs/creating-managing-projects), [criação em pastas](https://docs.cloud.google.com/resource-manager/docs/manage-projects-within-folder).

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
