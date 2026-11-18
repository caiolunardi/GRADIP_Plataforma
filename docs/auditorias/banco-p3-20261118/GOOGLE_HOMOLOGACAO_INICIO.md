# P3: Google de homologação após a D-047

**Estado:** D1 com 13 migrations (rodada 068). O responsável confirmou a criação do projeto pessoal; Branding mostra status Teste (rodada 071). Suporte institucional, cliente OAuth, escopos e ensaios reais ainda não confirmados.

## Suporte institucional no Branding (rodada 071)

O responsável prefere o contato institucional em vez do pessoal. Google aceita a conta atualmente logada ou um grupo que ela gerencia. Se o contato tiver login Google próprio: a conta pessoal concede **Editor** nesse projeto à conta institucional; depois, entrar pela institucional, abrir o mesmo projeto e selecionar o suporte no Branding. Para grupo/alias, verificar a natureza do endereço antes de conceder acesso.

A preferência não muda a propriedade do projeto nem o público OAuth. **Interno** limita a autenticação à organização vinculada ao projeto; **Externo** admite outras contas Google. **Teste** é estado de publicação separado. Neste projeto de login, segue Externo conforme D-047, com restrição de domínio/perfis no Worker.

[Regra oficial do suporte](https://support.google.com/cloud/answer/15549049) · [Público e estado](https://support.google.com/cloud/answer/15549945).

## 1. Cliente do login: projeto pessoal

O responsável confirmou esse projeto criado em sua conta pessoal, conforme a D-047. Prosseguir com o projeto **GRADIP - Homologacao** já selecionado.

Configurar **Google Auth Platform → Branding/Audience**:

- Aplicativo: GRADIP - Homologacao.
- Público/tipo: **Externo**.
- Estado inicial de publicação: **Teste**.
- Suporte/contato: e-mails que o responsável acompanha e que estejam disponíveis nessa configuração.
- Acesso solicitado: somente `openid`, `email` e `profile`, ou as formas equivalentes de informação básica do usuário. Esse cliente não solicita Drive/Gmail.

Na próxima etapa, criar um cliente OAuth do tipo Aplicativo da Web e configurar as origens usadas no ensaio. O ID desse cliente irá para `GOOGLE_CLIENTES`, pelo canal privado de configuração do Worker.

## 2. Restrição do portal

Externo é o público do cliente OAuth, não uma concessão de permissões no GRADIP. O Worker continua conferindo assinatura Google, `aud`, `iss`, `exp`, e-mail verificado e o `hd` institucional aceito. Depois, aplica as permissões e o escopo da plataforma.

A conta pessoal administra o projeto OAuth, mas não ganha acesso ao portal por ser dona desse projeto. Não incluir `gmail.com` em `DOMINIOS_PERMITIDOS` por causa desta decisão.

A documentação Google prevê exceção à lista de usuários de teste para Sign in with Google/escopos básicos. Portanto, a lista não será usada como garantia de que apenas contas de teste conseguem obter tokens. O controle de acesso relevante permanece no Worker.

**H-04 atualizado:** obter um token de conta pessoal/externa e confirmar `DOMINIO_NAO_PERMITIDO` no Worker. A condição antiga de recusa antecipada no Google por cliente Interno não se aplica ao novo cliente Externo. Os demais testes de token/cliente/domínio permanecem necessários. A política do Workspace institucional continua podendo afetar a autorização de um cliente Externo; o ensaio com conta real confirmará o comportamento.

## 3. Adaptador e arquivos: conta institucional

O Apps Script, sua conta de execução, pastas Drive, planilha das âncoras e e-mails de teste continuam institucionais. A D-047 não autoriza colocá-los na conta pessoal.

O plano original de um projeto padrão configurado manualmente na organização não é uma dependência do cliente pessoal de login. Para o adaptador, será avaliado o projeto automático do Apps Script institucional no ensaio: o Google documenta criação automática desse projeto e habilitação automática da API correspondente ao adicionar um serviço avançado. O manifesto auditado já inclui Drive v3, `openid` e `userinfo.email`.

Isso é uma alternativa operacional a validar, não um resultado real já obtido. Será necessário executar `diagnosticoIdentidade`, medir o `aud` efetivo, conferir emissor/e-mail verificado e configurar `ADAPTADOR_AUDIENCIAS`. O público do adaptador deve continuar diferente do público do login; o código recusa sobreposição. Os escopos amplos de Drive/Gmail pertencem ao adaptador institucional, não ao cliente pessoal de login.

## 4. Continuidade

O responsável cria/configura os recursos (D-040). Projeto e cliente pessoal, adaptador institucional, recursos Google, cinco segredos, publicação isolada e testes reais seguem pendentes até evidências. Nenhum dado institucional, identificador ou segredo real entra no Git.

Histórico: a rodada 069 registrou ausência de `resourcemanager.projects.create` na raiz institucional. A D-047 muda o caminho do cliente de login; não é uma concessão de IAM nessa organização.

Referências oficiais consultadas em 18/11/2026:

- [Público OAuth e exceção dos escopos básicos](https://support.google.com/cloud/answer/15549945).
- [Verificar ID token e domínio hospedado](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).
- [Consentimento OAuth](https://developers.google.com/workspace/guides/configure-oauth-consent).
- [Projetos do Apps Script](https://developers.google.com/apps-script/guides/cloud-platform-projects).
- [Serviços avançados e habilitação automática](https://developers.google.com/apps-script/guides/services/advanced).
- [getIdentityToken e escopo openid](https://developers.google.com/apps-script/reference/script/script-app#getIdentityToken()).

O roteiro original do PR #22 permanece como referência técnica; a D-047 e este guia atualizam G-1/G-2 do login e a expectativa H-04. O uso do projeto automático para o adaptador ainda depende da prova real.
