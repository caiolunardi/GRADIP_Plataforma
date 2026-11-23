# P3: Google de homologação após as D-047 e D-048

**Recursos informados prontos em 23/11/2026 (rodada 081):** recebida a tela das seis propriedades do Apps Script. Salvar as propriedades. O [roteiro de publicação do Worker com cinco segredos](../banco-p3-20261123/PUBLICAR_WORKER.md) foi preparado e validado localmente; a execução remota pelo responsável ainda está pendente.

**Diagnóstico manual confirmado em 23/11/2026 (rodada 080):** o Apps Script emitiu token e concluiu o diagnóstico com email_verified true, tem_hd true e público distinto do login. A próxima etapa é [preparar recursos fictícios e propriedades](../banco-p3-20261123/RECURSOS_GOOGLE_PROXIMO_PASSO.md). A verificação pelo Worker e o doPost anônimo seguem pendentes.

**Cliente Web confirmado em 23/11/2026 (rodada 079):** imagem do responsável confirma Aplicativo da Web e as duas origens dos portais. O cliente está criado; seu ID e segredo ficam fora do Git. Próximo: [Apps Script institucional e diagnóstico da identidade](../banco-p3-20261123/APPS_SCRIPT_PROXIMO_PASSO.md).

**0046 aplicada em 23/11/2026 (rodada 078):** o responsável confirmou 13 → 14 migrations, pasta 77/77, catálogo 5/5, FK zero, backup/marcador salvos e segunda aplicação sem pendências. O comando não publicou o Worker. O próximo recurso é o [cliente OAuth Web do login](../banco-p3-20261123/LOGIN_GOOGLE_PROXIMO_PASSO.md).

**Estado técnico em 23/11/2026:** mandato 13 aprovado tecnicamente no local no PR #22 em `5c8376c`, código `d60b798`: saída 0, 178/178 testes, 140 registros e seis provas adicionais. D1 remoto com 14 migrations, após a aplicação da 0046 pelo responsável na rodada 078. Projeto pessoal e cliente Web criados, com as duas origens confirmadas. Suporte do Branding, segredos do Worker e integrações reais ainda não foram confirmados.

**Não publicar o preparo antigo `2a904de` para Gmail.** Usar o [preparo local atualizado](../banco-p3-20261123/preparar_p3_m13.ps1), fixado em `5c8376c`. Ele prepara configuração/bundle/consulta sem executar operação remota. Os invólucros de 18/11 permanecem como histórico do código antigo; usar o roteiro exclusivo da 0046 da rodada 077 com o novo pacote.

O manifesto agora permite `ANYONE_ANONYMOUS` no envio, executando pela conta institucional. A autorização permanece no bilhete conferido pelo Worker. A disponibilidade dessa implantação, CORS, redirecionamento e token da execução são provas de homologação ainda pendentes, não resultados locais.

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

A implementação local usa admissão prévia em `ace_admissoes`, com vínculo seguro à pessoa/unidade e sujeito `sub` fixado no primeiro acesso. A revogação usada bloqueia a identidade e encerra as sessões. Perfil exige vínculo MANUAL; uma simples edição de contato não entrega as atribuições da pessoa a outra conta. Essas regras foram reauditadas nas rodadas 074 e 076; o Google real continua pendente.

Workspace permitido mantém a validação de `hd`. Gmail não deve receber um `hd` inventado; acrescentar `gmail.com` à lista atual não resolve o código existente. A assinatura, audiência, emissor, expiração e e-mail verificado continuam necessários para todos.

A lista Google de usuários de teste não é uma barreira suficiente: para Sign in with Google/escopos básicos, a documentação dispensa a presença nessa lista. O acesso aos dados é decidido no servidor do GRADIP.

## 3. Atualização do H-04 e publicação

O mandato 12 atualizou H-04 e as receitas. O ensaio real ainda deverá demonstrar:
- Gmail explicitamente admitido: login válido e somente permissões previstas.
- Gmail não admitido: recusa ou pendência sem acesso a dados protegidos.
- Workspace não permitido e demais recusas de token: bloqueio preservado.
- Revogação/bloqueio durante a operação: recusa pela guarda no banco.

A expectativa anterior da D-047 — recusar todo Gmail no Worker — está substituída pela D-048. As aprovações técnicas locais anteriores continuam como evidência do SHA antigo; não comprovam esse novo fluxo.

O preparo antigo permanece fixado em `2a904de`; o novo invólucro local fixa a revisão aprovada `5c8376c`. As 14 migrations já aplicadas em homologação são imutáveis; a 0046 foi concluída na rodada 078. Não há aplicação remota nova nem Worker publicado pelo auditor nesta rodada.

## 4. Adaptador e arquivos institucionais

Apps Script, conta de execução, pastas Drive, âncoras e e-mails de serviço continuam institucionais. Login pessoal não muda essa titularidade.

Avaliar o projeto automático do Apps Script institucional no ensaio, com `diagnosticoIdentidade` para medir o `aud` efetivo. Essa alternativa está documentada pelo Google, mas ainda não foi comprovada nesta homologação.

`ADAPTADOR_AUDIENCIAS` deve permanecer distinto de `GOOGLE_CLIENTES`. Não relaxar o contrato do adaptador para acomodar Gmail no login. A eventual política Workspace para autorizar apps externos será verificada nos testes reais.

## 5. Continuidade e referências

O responsável pode concluir Branding e cliente Web. O roteiro do mandato 13 já separa G-1 a G-3 (login pessoal) de G-4 em diante (Apps Script e recursos institucionais), coerente com a D-047. Cadastro das contas, configuração privada/segredos, publicação isolada e ensaios reais seguem o roteiro da revisão aprovada, com execução remota pelo responsável. Nenhum identificador, e-mail real ou token entra no Git.

- [Público OAuth e exceção dos escopos básicos](https://support.google.com/cloud/answer/15549945).
- [Verificar ID token, Gmail, domínio hospedado e sujeito](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).
- [Suporte no Branding](https://support.google.com/cloud/answer/15549049).
- [Projetos do Apps Script](https://developers.google.com/apps-script/guides/cloud-platform-projects).
- [Serviços avançados](https://developers.google.com/apps-script/guides/services/advanced).
- [getIdentityToken](https://developers.google.com/apps-script/reference/script/script-app#getIdentityToken()).

Documentação oficial consultada em 18/11/2026. O roteiro original do PR #22 segue como referência; este guia e D-048 atualizam o login/H-04, sem declarar o adaptador homologado.


## 6. Envio direto: conferências reais do mandato 13

Usar a página `envio_ensaio.html` e receitas H-51 a H-56 da revisão `5c8376c`, num perfil de navegador conectado somente ao Gmail de teste. A conta institucional continua sendo a executora do script e a dona dos recursos de teste. A conta de envio precisa de admissão explícita no GRADIP; ter Gmail ou constar como usuária de teste do OAuth não concede acesso ao portal.

A implantação proposta é "Executar como: eu" e "Quem tem acesso: Qualquer pessoa". Só definir `ENVIO_DIRETO=ABERTO` durante o ensaio; apagar ao fim. H-51 precisa comprovar acesso, redirecionamento, CORS e identidade da execução antes de se considerar o envio homologado. Se a opção não existir ou o transporte falhar, registrar o resultado e avaliar a alternativa DP-08(a), sem presumir implementação em R2.

**Ajuste ao custo descrito na seção 0.1 do roteiro do autor:** um envio novo pode chamar o Worker duas vezes (`bilhetes/usar` e `bilhetes/concluir`); uma repetição já concluída chama uma vez. Pedidos recusados pela conferência prévia não chamam o Worker. M13-A05 comprovou duas chamadas e depois uma, sem arquivo duplicado.

[Parecer independente do mandato 13](../banco-p3-20261123/REAUDITORIA_MANDATO_13.md) · [Roteiro completo H/E](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/docs/banco/ensaios/P3_HOMOLOGACAO.md)

Referências de manifesto, Web Apps, ContentService e getIdentityToken reconferidas em 23/11/2026; ver o parecer. A documentação não substitui a prova real de política, token e CORS.



