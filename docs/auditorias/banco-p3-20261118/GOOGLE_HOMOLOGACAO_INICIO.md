# P3: Google de homologação após as D-047 e D-048

**Estado em 22/11/2026:** D1 remoto com 13 migrations e catálogo 5/5 (rodada 068). Núcleo local Gmail e 0046 reauditados em `5a21edc` (rodada 074), com parecer favorável e ressalvas de verificação. A 0046 ainda não foi aplicada remotamente. Projeto pessoal de login criado; conclusão de Branding, cliente/escopos e ensaios reais não foi informada.

**Não publicar o preparo antigo `2a904de` para Gmail.** O login foi implementado no mandato 12 e reauditado; o próximo preparo deverá usar o SHA que vier a ser aprovado após o [mandato 13](../banco-p3-20261122/MANDATO_13.md). Ainda falta alinhar o envio direto: `access: DOMAIN` exclui o Gmail externo quando o Web App é implantado no domínio institucional. A reauditoria não executou essa integração no Google real.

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

A implementação local usa admissão prévia em `ace_admissoes`, com vínculo seguro à pessoa/unidade e sujeito `sub` fixado no primeiro acesso. A revogação usada bloqueia a identidade e encerra as sessões. Perfil exige vínculo MANUAL; uma simples edição de contato não entrega as atribuições da pessoa a outra conta. Essas regras foram reauditadas no local na rodada 074; o Google real continua pendente.

Workspace permitido mantém a validação de `hd`. Gmail não deve receber um `hd` inventado; acrescentar `gmail.com` à lista atual não resolve o código existente. A assinatura, audiência, emissor, expiração e e-mail verificado continuam necessários para todos.

A lista Google de usuários de teste não é uma barreira suficiente: para Sign in with Google/escopos básicos, a documentação dispensa a presença nessa lista. O acesso aos dados é decidido no servidor do GRADIP.

## 3. Atualização do H-04 e publicação

O mandato 12 atualizou H-04 e as receitas. O ensaio real ainda deverá demonstrar:
- Gmail explicitamente admitido: login válido e somente permissões previstas.
- Gmail não admitido: recusa ou pendência sem acesso a dados protegidos.
- Workspace não permitido e demais recusas de token: bloqueio preservado.
- Revogação/bloqueio durante a operação: recusa pela guarda no banco.

A expectativa anterior da D-047 — recusar todo Gmail no Worker — está substituída pela D-048. As aprovações técnicas locais anteriores continuam como evidência do SHA antigo; não comprovam esse novo fluxo.

O preparo local anterior permanece fixado em `2a904de`; aguardar a atualização auditada após o mandato 13. As 13 migrations remotas não podem mudar; a única nova do mandato 12 é a 0046, já conferida localmente. Não há aplicação remota nova nem Worker publicado pelo auditor nesta rodada.

## 4. Adaptador e arquivos institucionais

Apps Script, conta de execução, pastas Drive, âncoras e e-mails de serviço continuam institucionais. Login pessoal não muda essa titularidade.

Avaliar o projeto automático do Apps Script institucional no ensaio, com `diagnosticoIdentidade` para medir o `aud` efetivo. Essa alternativa está documentada pelo Google, mas ainda não foi comprovada nesta homologação.

`ADAPTADOR_AUDIENCIAS` deve permanecer distinto de `GOOGLE_CLIENTES`. Não relaxar o contrato do adaptador para acomodar Gmail no login. A eventual política Workspace para autorizar apps externos será verificada nos testes reais.

## 5. Continuidade e referências

O responsável pode concluir Branding e cliente Web enquanto o Claude prepara os ajustes do mandato 13. O cliente pessoal do login não depende de criar um projeto padrão na organização: a tabela G-1/G-3/G-4 do roteiro do autor ainda precisa ser alinhada à D-047. Cadastro das contas, configuração privada/segredos, publicação isolada e ensaios reais seguem depois da reauditoria. Nenhum identificador, e-mail real ou token entra no Git.

- [Público OAuth e exceção dos escopos básicos](https://support.google.com/cloud/answer/15549945).
- [Verificar ID token, Gmail, domínio hospedado e sujeito](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).
- [Suporte no Branding](https://support.google.com/cloud/answer/15549049).
- [Projetos do Apps Script](https://developers.google.com/apps-script/guides/cloud-platform-projects).
- [Serviços avançados](https://developers.google.com/apps-script/guides/services/advanced).
- [getIdentityToken](https://developers.google.com/apps-script/reference/script/script-app#getIdentityToken()).

Documentação oficial consultada em 18/11/2026. O roteiro original do PR #22 segue como referência; este guia e D-048 atualizam o login/H-04, sem declarar o adaptador homologado.
