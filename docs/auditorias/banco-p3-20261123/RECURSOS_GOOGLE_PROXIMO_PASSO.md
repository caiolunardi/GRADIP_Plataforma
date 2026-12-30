# Próximo passo — recursos Google de teste do P3

**23/11/2026.** O responsável executou `diagnosticoIdentidade` no Apps Script institucional: execução concluída, `email_verified: true`, `tem_hd: true`, emissor Google e audiência diferente da do cliente Web. [Resumo sem IDs](DIAGNOSTICO_ADAPTADOR_OK.json). Essa evidência é da função manual; a verificação no Worker e o token dentro do Web App anônimo continuam pendentes.

## 1. Criar os recursos na conta institucional

No Drive da conta que executa o adaptador, preparar:

| Recurso | Nome sugerido | Preparação |
|---|---|---|
| Pasta raiz | `GRADIP_HOMOLOGACAO` | Nova pasta dedicada aos testes. |
| Subpasta de recebidos | `RECEBIDOS` | Criar dentro da raiz; destino dos arquivos fictícios do envio. |
| Planilha Google | `GRADIP_ANCORAS_HOMOLOGACAO` | Criar dentro da raiz; deixar a primeira aba vazia, sem cabeçalho. |
| Documento Google | `GRADIP_MODELO_TESTE` | Criar dentro da raiz com o texto fictício abaixo. |

Texto sugerido do modelo:

```text
Documento fictício de homologação de {{NOME}}.
```

O marcador é literal e obrigatório. Nos ensaios, o payload deverá incluir `NOME`; o caso negativo H-47 o omite deliberadamente. O nome de um arquivo de teste não o transforma em documento institucional real.

A conta de execução precisa de acesso de edição. Se o responsável for outra conta, conceder a ela o acesso restrito previsto no roteiro. Os usuários Gmail dos testes não recebem acesso direto a essas pastas ou à planilha.

Guardar privadamente o ID da raiz e do modelo para os payloads dos ensaios. Eles não são propriedades do script nessa interface. Guardar os IDs da subpasta RECEBIDOS e da planilha para as propriedades abaixo.

## 2. Preencher as propriedades do Apps Script

Em **Configurações do projeto → Propriedades do script**, manter `AMBIENTE` e acrescentar:

| Propriedade | Valor |
|---|---|
| `AMBIENTE` | `homologacao` |
| `CLIENTE` | `ADAPTADOR_WORKSPACE` |
| `WORKER_URL` | `https://gradip-banco-homologacao.gradip-usp.workers.dev` |
| `PASTA_RECEBIDOS_ID` | ID da subpasta RECEBIDOS criada acima |
| `PLANILHA_ANCORAS_ID` | ID da planilha criada acima |
| `DESTINOS_PERMITIDOS` | Um endereço institucional de teste cuja caixa o responsável lê; para vários, separar por vírgula |

Usar somente o ID, não o URL completo, nas duas propriedades terminadas em `_ID`. Por exemplo, na URL `https://docs.google.com/spreadsheets/d/ID/edit`, o valor é a parte `ID`; para a pasta, a parte depois de `/folders/`.

`WORKER_URL` é o endereço já gerado no preparo, ainda não confirmado como publicado. Preencher a propriedade não publica o Worker. `DESTINOS_PERMITIDOS` é a lista fechada dos destinatários de ensaio; PARA, CC e CCO têm de pertencer a ela.

`ENVIO_DIRETO` permanece ausente até os ensaios específicos. Nesta etapa não executar fila, criar gatilho ou implantar o Web App: a execução ocorrerá após configurar o Worker e seus segredos.

## 3. Continuidade

Após o responsável confirmar os recursos e as propriedades: preparar os cinco segredos do Worker no canal privado, admissão inicial, configuração/publicação isolada e a conexão do adaptador, sob D-040. Os valores de `GOOGLE_CLIENTES` e `ADAPTADOR_AUDIENCIAS` ficam fora do Git e têm de ser diferentes.

O banco segue com 14 migrations, catálogo 5/5 e FK zero. P3 integral continua pendente de testes reais de login, autorização, tarefas, auditoria e envio H-51 a H-56.

Fontes: [roteiro auditado do P3](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/docs/banco/ensaios/P3_HOMOLOGACAO.md), [fachada do adaptador](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/adaptador/apps-script/Codigo.js), [núcleo do adaptador](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/adaptador/apps-script/Nucleo.js) e [propriedades do Apps Script](https://developers.google.com/apps-script/guides/properties), consultados em 23/11/2026.
