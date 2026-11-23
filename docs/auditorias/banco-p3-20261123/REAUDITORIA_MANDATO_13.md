# Reauditoria independente — Mandato 13 do P3

**23/11/2026 · Parecer: APROVADO TECNICAMENTE NO ESCOPO LOCAL.** O PR [#22](https://github.com/caiolunardi/GRADIP_Plataforma/pull/22) foi examinado em `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`, com código em `d60b798f20e3dff840fe6b67b7547c5cd173549e`. Nenhum impedimento local do mandato 13 permanece aberto. A aprovação integral do P3 depende dos ensaios reais de homologação.

A execução independente do **roteiro Bash original**, sem alteração no código auditado, terminou com **saída 0, 178/178 testes, 140 registros de casos, migrations 77/77 e dois catálogos 5/5**. O verificador geral DDL e os controles JavaScript ±5 s terminaram com 0. As seis provas adicionais do auditor passaram. Os números abaixo são reexecução independente, não reprodução do relato do autor.

## 1. Origem e alcance

| Item | Evidência |
|---|---|
| Entrega auditada | HEAD `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`; árvore `68bf66a5f550bad730e0e764c7e18d8c8c72cbc7` |
| Código do autor | `d60b798f20e3dff840fe6b67b7547c5cd173549e`; comparação até o HEAD contém somente 45 arquivos de documentação/contexto/evidências |
| Fontes | 601 arquivos; blobs, árvore e objeto de commit reconstruídos e conferidos pelos identificadores Git; checkout limpo antes e depois |
| Ambiente da reexecução completa | Linux x64; Node v24.22.3; npm 11.19.1; Wrangler 4.162.0; Miniflare 5.20261113.0-beta; workerd 1.20261113.1 |
| Ferramenta | [reproduzir.sh original](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/docs/banco/ensaios/p3-local/reproduzir.sh); D1 exclusivamente local; Google simulado |
| Limite | Sem login real, Cloudflare remota, envio de e-mail, gravação no Google, publicação, merge ou GitHub Actions pelo auditor |

A sessão anterior no Windows foi interrompida antes de se observar o fim da suíte. **Não se declara uma execução completa de 178 testes no Windows.** O resultado integral desta rodada é o do Linux. O Node é diferente do v22.23.4 do autor e satisfaz o requisito mínimo do roteiro.

## 2. Resposta aos achados do mandato 12

| Achado anterior | Verificação e conclusão |
|---|---|
| **P3-M12-B-01 — envio para Gmail** | Encerrado na preparação local. O manifesto usa `ANYONE_ANONYMOUS` e `USER_DEPLOYING`, sem acrescentar escopos ao adaptador. `doPost` recebe só bilhete/base64; não expõe executor genérico nem `doGet`. Interruptor, tipo, tamanho do corpo, JSON, chaves, bilhete e base64 são conferidos antes da trava ou do Worker. Formato e tamanho decodificado são conferidos antes do Worker/Drive. A aceitação do bilhete continua no Worker. H-51 a H-56 explicitam a prova real ainda necessária. |
| **P3-M12-N-01 — C13g** | Encerrado. DDL e teste D1 comparam o instante da decisão com leituras do próprio banco, antes e depois. O DDL passa normalmente e com JavaScript +5 s e −5 s; o teste C13g do D1 também passa nos dois controles. Não se mascara uma falha global nem se aumenta uma tolerância arbitrária entre relógios. |
| **P3-M12-N-03 — projetos Google** | Encerrado documentalmente. G-1 a G-3 são o login pessoal Externo da D-047; G-4 em diante são adaptador e recursos institucionais. O público efetivo do token do adaptador será medido. A configuração recusa audiências de login e adaptador coincidentes. |
| **P3-M12-N-02 — motivo genérico de recusa** | Resposta aceita como limitação documentada, sem nova migration. `DOMINIO_NAO_PERMITIDO` com domínio NULL agrega Gmail sem admissão, rota Gmail fechada e outra conta sem `hd`. Não interpretar esse conjunto como contagem de erros de domínio. |

Fontes principais: [manifesto](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/adaptador/apps-script/appsscript.json), [Nucleo.js](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/adaptador/apps-script/Nucleo.js), [Codigo.js](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/adaptador/apps-script/Codigo.js), [C13g do D1](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/tests/banco/unidade.test.mjs), [roteiro de homologação](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/docs/banco/ensaios/P3_HOMOLOGACAO.md) e [resposta do autor](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/docs/banco/ensaios/P3.md).

## 3. Resultados independentes

| Verificação | Obtido |
|---|---|
| Roteiro completo original | saída 0; 11 etapas com saída 0 |
| Testes | 178 passam; 0 falham; 18 arquivos |
| Casos registrados | 140; complementam os testes, não são 140 testes adicionais |
| DDL, dicionário e campos | saída 0 |
| DDL com JavaScript +5 s / −5 s | 0 / 0 |
| C13g D1 com JavaScript +5 s / −5 s | 1/1 / 1/1 |
| Conferência da pasta de migrations | 77/77 |
| D1 vazio com 14 migrations | catálogo 5/5; segunda aplicação sem pendências; FK zero |
| Expansão local 8 → 13 → 14 | apenas 0046 pendente após as 13; catálogo 5/5; segunda aplicação sem pendências; dados fictícios preservados |
| Provas independentes da fachada | 6/6, em execução adicional com Google simulado |
| Migrations existentes | as 13 do remoto são idênticas às de `2a904de`; as 14 atuais são idênticas às de `5a21edc` |

As seis provas adicionais usam `doPost`, `Codigo.js` e `Nucleo.js` reais, com serviços Google simulados: interruptor exato; 13 formas malformadas recusadas antes dos serviços; bilhete desconhecido sem arquivo; arquivo de 10 MiB + 1 recusado mesmo quando o corpo codificado cabe no limite; resposta perdida após conclusão retomada sem duplicar; falha do Worker com liberação da trava e desligamento subsequente. Não são seis testes de acesso/CORS no Google.

[Reexecução e comandos](REEXECUCAO_MANDATO_13.md) · [Resumo](RESUMO_MANDATO_13.json) · [Etapas](evidencias/etapas.jsonl) · [Matriz](evidencias/matriz.jsonl) · [Provas adicionais](provas_independentes.jsonl)

## 4. Uma correção documental não bloqueante

A seção 0.1 do roteiro do autor afirma que cada pedido faz no máximo uma chamada ao Worker. O caminho de um envio novo faz **até duas**: `bilhetes/usar` e `bilhetes/concluir`. Uma repetição de bilhete já concluído faz uma. A prova M13-A05 registrou duas chamadas no primeiro pedido e uma na retomada.

A validação antes dos serviços e a ausência de escrita indevida continuam corretas. A correção foi incorporada ao [guia operacional do auditor](../banco-p3-20261118/GOOGLE_HOMOLOGACAO_INICIO.md); não exige novo mandato corretivo de código nem bloqueia a homologação.

## 5. O que falta no Google real

A documentação oficial confirma o significado de `ANYONE_ANONYMOUS`, execução como implantador e o redirecionamento do ContentService. Isso **não comprova** o CORS efetivo, a política da conta Workspace ou o token obtido neste Web App. O texto do autor sobre o transporte esperado deve ser lido como hipótese de homologação, não resultado medido.

Verificar H-51 primeiro: opção de implantação disponível, POST sem cookie da conta institucional, redirecionamento, resposta legível no navegador e token válido da execução chegando ao Worker. Depois, H-52 a H-56: repetição, bilhete desconhecido/vencido, conteúdo divergente e envio desligado. Drive, conta executora e demais recursos permanecem institucionais. Nenhuma credencial de execução é devolvida à página.

Se a política ou o transporte impedir o caminho, registrar a recusa e avaliar DP-08(a), passagem temporária por R2. Essa alternativa é proposta documentada, sem implementação ou ativação nesta rodada.

## 6. Continuidade operacional

1. Refazer a preparação **local** na revisão aprovada `5c8376c`, sem reutilizar o pacote `2a904de` para Gmail. [Roteiro atualizado](preparar_p3_m13.ps1), sem operações remotas.
2. Concluir Branding e cliente OAuth Web Externo de login; preparar Apps Script e recursos institucionais e medir a audiência do adaptador.
3. Com roteiro próprio para a revisão atual, o responsável aplica somente 0046 no D1 de homologação, configura segredos/admissão inicial e publica o Worker isolado. Os invólucros antigos de aplicação/preflight permanecem fixados no código anterior e não devem ser usados com este novo pacote.
4. Executar os cenários H e E do [roteiro atualizado do autor](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/docs/banco/ensaios/P3_HOMOLOGACAO.md), registrar evidências sanitizadas e concluir o aceite integral do P3.
5. Seguir ao P4 com as telas existentes: Grade pública e Trancamento Total como primeiro piloto de escrita.

D-040/D-042/D-045/D-046/D-047/D-048 preservadas. Sessões de 8 h para equipe e 12 h para alunos continuam aprovadas. Último uso a cada 5 min, bilhete de 10 min e transferência de 120 s seguem como parâmetros propostos separados. Esta auditoria não cria decisão do responsável sobre eles.

## 7. Referências oficiais verificadas em 23/11/2026

- [Manifesto Web App: acesso e identidade de execução](https://developers.google.com/apps-script/manifest/web-app-api-executable).
- [ContentService: redirecionamento para URL de uso único](https://developers.google.com/apps-script/guides/content#redirects).
- [Web Apps: permissões e execução como proprietário](https://developers.google.com/apps-script/guides/web#permissions).
- [ScriptApp.getIdentityToken: usuário efetivo e escopo openid](https://developers.google.com/apps-script/reference/script/script-app#getIdentityToken()).

**Registro de continuidade:** [rodada 076](../../../Contexto/rodadas/2026-11-23-076-banco-p3-reauditoria-mandato-13.md). Nenhum teste local é apresentado como prova de homologação remota.


[Comando do próximo preparo local](PROXIMO_PASSO.md).
