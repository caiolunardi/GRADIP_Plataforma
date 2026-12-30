# Próximo passo — criar o adaptador Apps Script institucional

**23/11/2026.** O responsável confirmou, por imagem, o cliente OAuth **Aplicativo da Web** no projeto de homologação e as duas origens previstas. O ID do cliente e o segredo não são copiados para este documento ou para o contexto.

O próximo passo é preparar o **projeto Apps Script institucional** e executar apenas `diagnosticoIdentidade`. Esse diagnóstico obtém o público efetivo do token do adaptador, necessário ao futuro segredo `ADAPTADOR_AUDIENCIAS`. Nenhuma publicação ou execução de fila é necessária para este passo.

## 1. Projeto novo na conta institucional

Abrir [Apps Script](https://script.google.com/home) com a conta institucional que vai executar o adaptador (a conta de execução G-5). Criar um projeto dedicado com o nome:

**GRADIP — Adaptador do banco — HOMOLOGAÇÃO**

O projeto usa inicialmente o projeto Google Cloud automático do Apps Script, alternativa prevista na D-047 e ainda sujeita ao teste real. O cliente pessoal do login continua separado; não associar o adaptador ao projeto pessoal de OAuth.

## 2. Copiar os três arquivos da revisão auditada

| No editor Apps Script | Conteúdo de origem |
|---|---|
| `Codigo.gs` | [Codigo.js](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/adaptador/apps-script/Codigo.js) |
| `Nucleo.gs` | [Nucleo.js](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/adaptador/apps-script/Nucleo.js) |
| `appsscript.json` | [appsscript.json](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/adaptador/apps-script/appsscript.json) |

Usar o botão de cópia do arquivo/visualização Raw para copiar o conteúdo inteiro. O editor usa extensão `.gs` para os dois arquivos JavaScript. Substituir o conteúdo inicial do arquivo de código, criar o segundo pelo botão de adicionar arquivo de script e salvar.

Para mostrar o manifesto, abrir **Configurações do projeto → Mostrar o arquivo de manifesto appsscript.json no editor**; voltar ao editor e substituir seu conteúdo pelo manifesto auditado. Ele já declara V8, fuso São Paulo, Drive avançado v3 e os escopos previstos do adaptador.

Os mesmos três arquivos já existem no PC do preparo, em:

```text
<LOCALAPPDATA>\GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c\codigo\adaptador\apps-script
```

## 3. Propriedade necessária ao diagnóstico

Em **Configurações do projeto → Propriedades do script**, cadastrar e salvar:

| Propriedade | Valor |
|---|---|
| `AMBIENTE` | `homologacao` |

Esta função só lê `AMBIENTE` e o token da execução. As demais propriedades de recursos e Worker serão preenchidas depois. `ENVIO_DIRETO` permanece ausente nesta preparação.

## 4. Executar o diagnóstico

Voltar ao editor, selecionar **diagnosticoIdentidade** no seletor de funções e clicar em **Executar**. Autorizar os escopos previstos com a conta institucional de execução.

A função auditada registra um JSON com `aud`, `iss`, `exp`, `email_verified` e `tem_hd`. Não registra o token nem o e-mail. Ela não chama Worker, não envia e-mail e não grava no Drive; o código solicita consentimento dos escopos declarados no manifesto.

Guardar o valor `aud` na configuração privada local para `ADAPTADOR_AUDIENCIAS` e conferir que é diferente do ID do cliente Web pessoal, guardado para `GOOGLE_CLIENTES`. O contrato do Worker recusa públicos coincidentes.

O responsável pode informar apenas se a execução terminou e se apareceu `email_verified: true`; não é necessário publicar o token, o ID do script ou o público completo no chat/Git.

## Continuidade

Depois do diagnóstico: preparar pastas Drive, planilha de âncoras, modelo e destinos de e-mail de teste institucionais; configurar os cinco segredos/origens; fazer admissão inicial; publicar e executar H/E pelo responsável, sob D-040. O Web App público para envio será implantado na etapa correspondente, com `ENVIO_DIRETO` aberto somente durante o ensaio. Não foi publicado neste passo.

D1 permanece com 14 migrations, catálogo 5/5 e FK zero, conforme rodada 078. P3 integral ainda em homologação.

Referências oficiais conferidas em 23/11/2026: [manifesto no editor](https://developers.google.com/apps-script/concepts/manifests), [ScriptApp.getIdentityToken](https://developers.google.com/apps-script/reference/script/script-app#getIdentityToken()) e [roteiro auditado](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/docs/banco/ensaios/P3_HOMOLOGACAO.md).
