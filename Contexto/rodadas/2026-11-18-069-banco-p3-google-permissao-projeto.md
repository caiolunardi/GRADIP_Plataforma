# Rodada 069 — Falta de permissão IAM no projeto Google de homologação

**Data:** 18/11/2026 (São Paulo).
**Fonte:** duas capturas do formulário de criação de projeto fornecidas pelo responsável.
**Estado anterior:** migrations do P3 aplicadas no D1 de homologação, rodada 068.

## Observação

O formulário exigiu um recurso pai. No seletor, a raiz da organização institucional exibiu a mensagem de ausência da permissão `resourcemanager.projects.create` necessária para criar projetos naquele local. Não há confirmação de criação do projeto Google nem de configuração do consentimento OAuth.

Recurso pai, nesse formulário, é uma organização ou pasta administrativa do Google Cloud. Não é uma pasta do Google Drive. A captura demonstra ausência da permissão na raiz selecionada; não demonstra ausência de permissões em toda pasta/projeto da instituição.

O ID numérico da organização visível na captura não foi transcrito nem publicado. Nenhum e-mail, token ou segredo foi solicitado.

## Encaminhamento

Primeiro verificar se há um **projeto institucional de testes já existente** que o responsável possa configurar e que satisfaça G-1. Se houver, pode ser selecionado sem criar novo projeto.

Caso não exista projeto adequado, solicitar ao administrador do Google Cloud institucional que crie o projeto dedicado e conceda acesso necessário para configurar OAuth/APIs/Apps Script, ou que conceda o papel `roles/resourcemanager.projectCreator` em uma pasta institucional autorizada. Não é necessário conceder criação de projetos na raiz para satisfazer esse segundo caminho.

Esse é um requisito técnico do IAM do Google, não uma nova aprovação institucional de negócio solicitada ao responsável. As aprovações anteriores permanecem válidas. Não houve troca para conta pessoal, projeto sem organização ou público OAuth Externo; o contrato planejado continua sendo OAuth Interno no ambiente institucional.

Referências oficiais consultadas:

- https://docs.cloud.google.com/resource-manager/docs/creating-managing-projects
- https://docs.cloud.google.com/resource-manager/docs/manage-projects-within-folder
- https://docs.cloud.google.com/iam/docs/roles-permissions/resourcemanager

## Continuidade e limites

Projeto Google acessível/criado e consentimento Interno permanecem pendentes. Uma seleção de projeto existente ou concessão IAM só será registrada como concluída depois de evidência do responsável.

D1 de homologação segue com 13 migrations, catálogo 5/5 e FK zero conforme a rodada 068. Nenhum código, migration, Worker, conta ou política IAM foi alterado nesta rodada. Nenhuma solicitação foi enviada a terceiros pelo agente. D-040, D-042 e D-046 preservadas.

[Roteiro Google atualizado](../../docs/auditorias/banco-p3-20261118/GOOGLE_HOMOLOGACAO_INICIO.md).
