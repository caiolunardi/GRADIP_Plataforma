# P3: Google de homologação após as D-047 e D-048

**Estado:** D1 com 13 migrations e catálogo 5/5 (rodada 068). Projeto pessoal de login criado; Branding mostra status Teste (rodada 071). O responsável confirmou usuários Gmail (rodada 072). Suporte institucional, cliente OAuth, escopos e ensaios reais ainda não confirmados.

**O código `2a904de` ainda exige domínio Workspace no login.** A rota Gmail depende do [mandato 12](MANDATO_12_GMAIL.md), da implementação pelo Claude e da revisão independente. Este guia define a configuração e as expectativas; não declara essa rota já habilitada.

## 1. Branding e cliente Web do login

No projeto pessoal **GRADIP - Homologacao** já criado:
- Público/tipo: **Externo**.
- Estado inicial: **Teste**.
- Acesso: somente `openid`, `email` e `profile`, ou os equivalentes de informação básica.
- Suporte: contato institucional elegível. O Google permite a conta atualmente logada ou um grupo gerenciado por ela. Para uma conta institucional com login próprio, conceder Editor apenas nesse projeto à conta, entrar com ela e selecionar o endereço no Branding. Para grupo/alias, confirmar sua natureza antes de conceder acesso.

Depois, criar um cliente OAuth **Aplicativo da Web** com as origens do ensaio. Seu ID será configurado de forma privada em `GOOGLE_CLIENTES`. O cliente do login não pede Drive/Gmail; esses escopos pertencem ao adaptador institucional.

A escolha do suporte é independente do público. Não é necessário ter e-mail Gmail para ser usuário de um app Externo: o requisito aqui inclui Gmail e mantém a rota Workspace admitida.

## 2. Usuários Gmail e autorização do portal

Pela D-048, usuários poderão usar Gmail quando autorizados no GRADIP. Ser proprietário do projeto OAuth ou ter endereço `@gmail.com` não concede perfil, escopo ou administração.

A implementação deverá separar verificação Google da admissão no portal e preservar a identidade por `sub`. A recomendação do auditor é admissão explícita, revogável e auditável para Gmail, com vínculo seguro à pessoa/unidade. Uma simples edição de contato não deverá autorizar outra conta a assumir pessoa privilegiada. A solução concreta aguarda o mandato 12.

Workspace permitido mantém a validação de `hd`. Gmail não deve receber um `hd` inventado; acrescentar `gmail.com` à lista atual não resolve o código existente. A assinatura, audiência, emissor, expiração e e-mail verificado continuam necessários para todos.

A lista Google de usuários de teste não é uma barreira suficiente: para Sign in with Google/escopos básicos, a documentação dispensa a presença nessa lista. O acesso aos dados é decidido no servidor do GRADIP.

## 3. Atualização do H-04 e publicação

O mandato 12 deverá atualizar H-04 e as receitas para demonstrar:
- Gmail explicitamente admitido: login válido e somente permissões previstas.
- Gmail não admitido: recusa ou pendência sem acesso a dados protegidos.
- Workspace não permitido e demais recusas de token: bloqueio preservado.
- Revogação/bloqueio durante a operação: recusa pela guarda no banco.

A expectativa anterior da D-047 — recusar todo Gmail no Worker — está substituída pela D-048. As aprovações técnicas locais anteriores continuam como evidência do SHA antigo; não comprovam esse novo fluxo.

O preparo local permanece fixado em `2a904de`. Após a entrega, revisar os fontes, configuração e comandos auditados antes de qualquer publicação pelo responsável (D-040). As 13 migrations aplicadas não podem mudar; usar 0046 se necessário. Não há nova migration aplicada nem Worker publicado nesta rodada.

## 4. Adaptador e arquivos institucionais

Apps Script, conta de execução, pastas Drive, âncoras e e-mails de serviço continuam institucionais. Login pessoal não muda essa titularidade.

Avaliar o projeto automático do Apps Script institucional no ensaio, com `diagnosticoIdentidade` para medir o `aud` efetivo. Essa alternativa está documentada pelo Google, mas ainda não foi comprovada nesta homologação.

`ADAPTADOR_AUDIENCIAS` deve permanecer distinto de `GOOGLE_CLIENTES`. Não relaxar o contrato do adaptador para acomodar Gmail no login. A eventual política Workspace para autorizar apps externos será verificada nos testes reais.

## 5. Continuidade e referências

O responsável pode concluir Branding e cliente Web enquanto o Claude prepara a mudança local. Cadastro das contas, configuração privada/segredos, publicação isolada e ensaios reais seguem depois da reauditoria. Nenhum identificador, e-mail real ou token entra no Git.

- [Público OAuth e exceção dos escopos básicos](https://support.google.com/cloud/answer/15549945).
- [Verificar ID token, Gmail, domínio hospedado e sujeito](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).
- [Suporte no Branding](https://support.google.com/cloud/answer/15549049).
- [Projetos do Apps Script](https://developers.google.com/apps-script/guides/cloud-platform-projects).
- [Serviços avançados](https://developers.google.com/apps-script/guides/services/advanced).
- [getIdentityToken](https://developers.google.com/apps-script/reference/script/script-app#getIdentityToken()).

Documentação oficial consultada em 18/11/2026. O roteiro original do PR #22 segue como referência; este guia e D-048 atualizam o login/H-04, sem declarar o adaptador homologado.
