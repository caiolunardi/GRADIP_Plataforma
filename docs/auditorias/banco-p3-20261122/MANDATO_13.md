# Mandato 13 — Fechar a preparação do P3 para usuários Gmail

22/11/2026. Claude implementa; ChatGPT reaudita. Partida: PR #22 em `5a21edc48f6466786d4473184ea81d8c04a4d5dd`, código do mandato 12 em `803dc8b`.

## Resultado pretendido

O núcleo local do mandato 12 recebeu parecer favorável: login/admissão Gmail, vínculo por sujeito e migration 0046. A reauditoria consolidou 171/171 testes, 134 registros de casos e 6/6 provas independentes; migrations 77/77 e catálogos 5/5. A saída geral do DDL não ficou verde no Windows por C13g.

Este mandato é delimitado a três pontos: permitir preparar o envio direto para Gmail; corrigir a comparação de relógios do verificador; e unificar o roteiro Google. Não redesenhar o banco, refazer o login ou implementar novas telas.

Ler [parecer](PARECER_MANDATO_12.md), [reexecução](REEXECUCAO_MANDATO_12.md), evidências e Contexto atualizado da branch de auditoria antes de alterar. A rodada 074 distingue aceite local do núcleo e pendência da integração.

## 1. P3-M12-B-01 — Envio direto compatível com Gmail

### Evidência e requisito

O manifesto do adaptador mantém `webapp.access = DOMAIN`; a fachada `doPost` recebe o arquivo diretamente da página. A publicação instruída no roteiro é para usuários do domínio institucional. A documentação Google define DOMAIN como somente o domínio do implantador. Publicado dessa forma pela conta institucional, um usuário apenas Gmail não executa o Web App.

É incompatibilidade estática do contrato, não uma recusa real já observada. Os testes locais chamam a fachada/núcleo sem a barreira de implantação do Google.

Preparar uma solução para um usuário autorizado do portal, autenticado somente pelo seu Gmail, enviar o arquivo à conta institucional pelo fluxo de bilhete. Não exigir conta Workspace adicional ou acesso de edição no script/Drive. A decisão D-048 cobre Gmail no portal; a execução, arquivos, âncoras e e-mails de serviço continuam institucionais.

### Escolha técnica

Avaliar e implementar o menor caminho compatível com as limitações de Web App/ContentService, autenticação de acesso, redirecionamentos, cookies e CORS do Google. Alinhar manifesto, configuração de implantação e receita do navegador. Não declarar que mudar DOMAIN para ANYONE resolve o transporte sem explicar esse caminho.

Se a solução requer um endpoint acessível sem a sessão institucional do Google, a autorização continua no bilhete e no Worker. Explicar o alcance da exposição proposta e os controles antes da publicação pelo responsável. Nenhum endpoint deve executar tarefa arbitrária, devolver credencial ou permitir escrita no Drive sem o aceite do bilhete.

Não publicar, mudar políticas Workspace, usar contas reais ou pedir segredo para executar localmente. A escolha remota continua pela D-040 após a revisão. Se uma política institucional impedir a implantação sugerida, documentar o teste e uma alternativa concreta; não presumir permissão de administrador.

Preservar:
- execução institucional e públicos OAuth separados;
- validação Google da conta do adaptador e cliente ativo no Worker;
- emissão do bilhete só por sessão/conta autorizada;
- hash/tamanho/formato, prazo, exclusividade da transferência, máximo de tentativas, retomada sem duplicar arquivo e limite de tamanho;
- ausência de token de execução ou bilhete em log/relatório;
- recusa de bilhete inválido, vencido, revogado, de outro documento ou conteúdo divergente antes de uma escrita indevida.

Para um endpoint exposto a usuários externos, manter validação de tamanho/formato e trabalho limitado também nas recusas. Não acrescentar escopos Drive/Gmail ao cliente pessoal do login.

### Provas

No local: teste da configuração/caminho de publicação que impeça regressar silenciosamente a DOMAIN para um envio destinado a Gmail; exercício da fachada real com bilhete válido; recusas sem criação indevida; preservação das regressões do envio/transferência.

No roteiro real: receita com navegador autenticado apenas no Gmail de teste, envio válido até o Drive institucional e retorno verificável; arquivo já recebido em uma repetição; recusas de bilhete inválido/vencido e conteúdo divergente. Explicitar permissões Google, resposta esperada e evidência mínima, sem alegar execução real.

Uma prova estrutural/simulação local não será apresentada como homologação de acesso ou CORS do Google.

## 2. P3-M12-N-01 — Corrigir C13g sem relaxar a autorização

`docs/banco/ferramentas/ddl.mjs:917–922` limita o instante SQLite por horas JavaScript. No Windows do auditor, uma diferença de 1–2 ms reprova o cenário mesmo com decisão/datas/marca corretas. O observador reproduziu isso na base e no HEAD. O teste C13g do D1 (`tests/banco/unidade.test.mjs:328–338`) usa comparação parecida, embora tenha passado nesta rodada.

Usar leituras do próprio banco antes/depois do batch para conferir a origem do instante; manter UTC com milissegundos, igualdade entre classificação/eventos/datas e limpeza da marca. Revisar os dois lugares.

Não resolver com tentativas até ficar verde, sleeps, hora do Worker na guarda, remoção da asserção ou uma tolerância que aceite uma autorização depois do vencimento. C12/C13, fronteiras exclusivas de expiração e rollback continuam obrigatórios. Se acrescentar prova de divergência entre relógios, fazê-la determinística e limitada à infraestrutura de teste.

Rodar o verificador geral novamente e registrar sua saída de forma separada da suíte de testes. O novo roteiro deve exigir todos os passos aprovados; a continuação diagnóstica do auditor não é o gate de implementação.

## 3. P3-M12-N-03 — Unificar o roteiro de projetos e implantação

Corrigir a tabela G-1/G-3/G-4 e referências que ainda fazem o cliente Web pessoal depender de um projeto padrão na organização institucional. D-047 já autorizou o projeto pessoal Externo exclusivamente para o login da homologação; o bloqueio de criação institucional foi registrado.

Separar claramente:
- projeto/cliente Web pessoal do login, Externo, escopos básicos;
- Apps Script e conta de execução institucionais, com público próprio;
- possibilidade de avaliar o projeto automático do Apps Script institucional, conforme D-047, com `diagnosticoIdentidade` real depois pelo responsável;
- recursos institucionais de arquivos/e-mails/âncoras e implantação do envio compatível com Gmail.

Manter explícito que o projeto automático, o token efetivo e a política de publicação ainda precisam de prova real. Teste Google para nome/e-mail/perfil não usa a lista de usuários de teste como barreira de autorização.

## 4. Resposta à P3-M12-N-02

A recusa Gmail CONTA_NAO_ADMITIDA é persistida como DOMINIO_NAO_PERMITIDO com domínio NULL. Responder à limitação de auditoria no parecer. Não interpretar esses registros como contagem exata de erros de domínio.

Não é obrigatório reconstruir tabela ou criar migration neste mandato apenas para isso. Se propor evolução, justificar o contrato e a preservação do histórico, sem editar migrations aplicadas nem atribuir uma aprovação nova ao responsável.

## 5. Preservação, verificação e entrega

As 13 migrations 0001–0008 e 0041–0045 já estão no remoto e são imutáveis. A 0046 foi auditada localmente e ainda não foi aplicada remotamente nesta rodada. Este mandato não requer alteração de schema; preservar também a 0046 auditada. Se uma mudança de banco se tornar indispensável, justificar a necessidade antes de ampliar o diff e usar evolução compatível.

Preservar o núcleo Gmail, DP-02, sessões absolutas 480/720 min da D-046, autorização por operação e instante do banco, DP-09/10/21, idempotência e integridade de migrations. Não aprovar os parâmetros separados ainda propostos.

Trabalhar no PR #22 em commits novos, sem rebase/merge. Não usar CI (D-042). D1 somente local, Google simulado, dados fictícios.

Rodar conferências e suíte completa em checkout limpo, incluindo expansão de P3 povoado e as regressões do mandato 12. Registrar SHA inicial, SHA de código testado, SHA final, versões, comandos, saídas e controles. Falha de ambiente deve ser separada de falha de contrato, com reteste controlado quando necessário; não substituir resultados por um 171/171 sem proveniência.

Atualizar Contexto/ATUAL, PENDENCIAS, DECISOES e rodada nova. Preservar a distinção entre decisão do responsável, recomendação técnica do autor e resultado homologado. Atualizar roteiro, matriz e documentação de integração.

Entregar para reauditoria independente. Não aplicar 0046, configurar segredos ou publicar Worker/Apps Script. O próximo comando remoto deverá usar o SHA que vier a ser reauditado, pela D-040.

## Referências primárias

- [Manifesto do Web App: acesso e identidade de execução](https://developers.google.com/apps-script/manifest/web-app-api-executable).
- [Implantação e permissões de Web Apps](https://developers.google.com/apps-script/guides/web).
- [Validação do ID token Google](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

Consultadas pelo auditor em 22/11/2026.
