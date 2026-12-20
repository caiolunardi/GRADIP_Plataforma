# Próximo passo do P3 — cliente Google do login

**23/11/2026.** O responsável confirmou a aplicação da 0046 em `gradip-homologacao`: **14 migrations**, catálogo **5/5**, FK zero, backup/marcador salvos e reaplicação sem pendências. [Resumo recebido](APLICACAO_0046_RESPONSAVEL_OK.json). A aplicação não publicou o Worker e não fez a admissão inicial de usuários.

O próximo recurso é o **cliente OAuth do login**, no projeto pessoal **GRADIP - Homologacao**, já criado (D-047). Só a criação do projeto foi confirmada no contexto anterior; criação do cliente Web e seu ID ainda não foram informados.

## Configuração do cliente

1. Abrir o projeto correto no [Google Cloud](https://console.cloud.google.com/auth/clients).
2. Ir a **Google Auth Platform → Clientes**.
3. Se ainda não existir o cliente do login, **Criar cliente → Aplicativo da Web**. Se já existir, usar esse cliente de homologação.
4. Nome sugerido: **GRADIP — Login — Homologação**.
5. Em **Origens JavaScript autorizadas**, cadastrar as origens dos dois portais existentes:

```text
https://gradip-plataforma-beta.gradip-usp.workers.dev
https://gradip-servidores-beta.gradip-usp.workers.dev
```

Usar somente a origem, sem `/#/`, rota de formulário ou barra final. As URLs constam no README da revisão auditada. São as origens previstas para as páginas de ensaio e para a futura integração das telas; cadastrar a origem no Google não publica essas páginas nem ativa o login.

6. O login usa Google Identity Services com callback JavaScript; não há URI de redirecionamento específica exigida por este fluxo. Não inventar `/callback` ou `/auth/google`.
7. Manter público **Externo**, inicialmente **Teste**, e dados básicos de identidade (`openid`, `email`, `profile`), conforme D-047/D-048.
8. Guardar o **ID do cliente**, terminado em `.apps.googleusercontent.com`, na configuração privada local para o futuro segredo `GOOGLE_CLIENTES`. O fluxo do login não usa segredo do cliente OAuth no navegador.

Drive/Gmail e a audiência do Apps Script pertencem ao adaptador **institucional**, de outro projeto, e serão configurados separadamente. Não usar o cliente pessoal para autorizar o adaptador.

## Depois do cliente

Preparar o projeto Apps Script e recursos de teste institucionais, executar `diagnosticoIdentidade` para obter o público real do adaptador, configurar os cinco segredos e as origens no Worker, fazer a admissão inicial do responsável e a publicação isolada pelo responsável, segundo D-040. Os ensaios reais H/E ainda são necessários para o aceite integral do P3; nenhum desses passos foi presumido concluído a partir do JSON da migration.

O guia completo é [GOOGLE_HOMOLOGACAO_INICIO.md](../banco-p3-20261118/GOOGLE_HOMOLOGACAO_INICIO.md), atualizado com o estado remoto de 14 migrations.

## Referências verificadas em 23/11/2026

- [Google Identity Services: cliente Web, origens e callback](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).
- [Google Auth Platform: criar credenciais Web](https://developers.google.com/workspace/guides/create-credentials).
- [Origens dos portais na revisão auditada](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/README.md).
