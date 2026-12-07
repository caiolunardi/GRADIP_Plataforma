# B7 — correção da primeira configuração do calendário COL

Data: 03/12/2026. Base: head publicado para avaliação `7c1937814ca04d735343c44b31436ca397d415d1`, árvore `c44eb53675db4d28f0af1437a0f2c5e46f5b8660`. PR #73 permanece aberto. Esta correção posterior não está abrangida pelo parecer independente de `7c19378`.

## Problema comprovado e impacto

Ao salvar o calendário de Colação, a interface apresentava “Este formulário ainda não pode ser configurado por esta tela”. A leitura do calendário incluía COL, mas a guarda de `INS.SERVICO.SALVAR` mantinha uma segunda lista, limitada a `trt`, `hab`, `exc` e `trp`. Assim, mesmo com permissão de edição, a primeira configuração falhava com `FORMULARIO_NAO_CONFIGURAVEL`.

O defeito impede habilitar o recebimento sazonal e completar a configuração inicial pela interface. A causa foi reproduzida localmente; não foi necessário alterar a conta do responsável, seus perfis, o banco publicado ou a restrição do ensaio.

## Correção

Consulta, catálogo público e gravação passam a usar `MODULOS_CONFIGURAVEIS_SQL`, derivado de `FORMULARIOS.filter(f => f.configuravel)`. A gravação aceita os mesmos cinco módulos que já aparecem na consulta, incluindo COL. Módulos fora desse catálogo continuam recusados.

Fontes de produção alteradas:

- [ins-formularios.mjs](../../../worker/banco/ins-formularios.mjs): exporta a lista compartilhada que já era usada pelas duas projeções.
- [ins.mjs](../../../worker/banco/modulos/ins.mjs): usa essa lista na guarda da gravação.

Permanecem as mesmas permissões, escopo de equipe, controle de versão, validação de datas, prevenção de sobreposição e auditoria. Configurar o calendário não altera `COL_LIBERADO`; o modo de ensaio continua restrito à identidade mestre. Não houve mudança de migration, DDL, dependência, manifesto ou código do Apps Script.

## Lacuna de cobertura identificada

Os testes anteriores de Colação e a jornada de emissão preparavam `ins_servicos` e `col_configuracao` diretamente no banco local, pois se concentravam no pedido e no processo já configurados. Isso não verificava a gravação do primeiro calendário pela operação usada pela tela.

A fixture agora admite explicitamente `configurarColacao: false`. A nova jornada usa essa opção e confere que o serviço começa desativado e sem referência. A configuração ocorre por formulários reais, operações HTTP e D1 local, sem SQL de ativação ou preenchimento da referência. As demais jornadas conservam sua preparação anterior.

## Provas antes e depois

Três testes novos de banco, mantidos com as mesmas asserções, foram executados antes da correção: **0/3 passaram**, todos por `FORMULARIO_NAO_CONFIGURAVEL` ao tentar salvar COL. Depois da correção, **3/3 passam**. A execução conjunta com os 11 testes anteriores de calendário fechou **14/14**.

Esses casos verificam:

1. Configuração inicial do calendário sazonal e da referência pela operação, envio do mestre marcado como ensaio, vínculo à janela e ausência de mensagem de e-mail. Outra conta continua impedida de enviar.
2. Gravação para todos os módulos configuráveis, mantendo a recusa e o estado do serviço fora do catálogo.
3. Edição recusada para acesso somente de leitura, revogação entre preparação e execução, versão superada e ausência de janela duplicada.

Fontes: [testes de banco](../../../tests/banco/p4_col_calendario.test.mjs), [jornada Chromium](../../../tests/colacao/browser.test.mjs) e [fixture](../../../tests/colacao/portal-fixture.mjs).

| Verificação | Resultado | Evidência |
|---|---|---|
| Regressões novas no código anterior | 0/3 passam; três falhas esperadas | [antes.log](evidencias/antes.log) |
| Calendário existente e novos casos após correção | 14/14 | [depois.log](evidencias/depois.log) |
| Banco completo | 349/349 | [banco.log](evidencias/banco.log) |
| B7 direcionada | 81/81 | [b7.log](evidencias/b7.log) |
| Auditoria original preservada | 14/14 | [auditoria.log](evidencias/auditoria.log) |
| Interface | 173/173 | [frontend.log](evidencias/frontend.log) |
| Operador/login | 28/28 | [operador-login.log](evidencias/operador-login.log) |
| Chromium | 2/2 | [navegador.log](evidencias/navegador.log) |
| Migrations | 162/162 | [migrations.log](evidencias/migrations.log) |
| Builds dos dois portais | Saída 0 | [aluno](evidencias/build-aluno.log), [equipe](evidencias/build-servidores.log) |
| Sintaxe das seis fontes alteradas | 6/6 | [fontes.json](evidencias/fontes.json) |

Os recortes se sobrepõem; não somar como testes únicos. A nova jornada do navegador configura o calendário e a referência, envia o ensaio do mestre com dois anexos ao Drive simulado, confirma que nenhum e-mail foi preparado/enviado e verifica o formulário desabilitado para outra conta. A jornada anterior de análise, quatro etapas e emissão continua sendo executada.

## Reprodução local

Node 24.22.3, dependências do lockfile inalterado, D1 local e Chromium 158. O runner do navegador compila os portais em pasta temporária e usa apenas Google/Drive/Docs/Gmail simulados.

```sh
npm run test:banco
npm run test:b7
npm run test:b7:auditoria
npm run test:frontend
npm run test:b7:e2e
node --test --test-concurrency=1 tests/banco/p4_col_calendario.test.mjs tests/banco/formularios_periodos.test.mjs
node --test laboratorio/trt-demo/operador.test.mjs laboratorio/pessoas-reais/atualizar-portal.test.mjs laboratorio/pessoas-reais/login-alternativo.test.mjs laboratorio/pessoas-reais/trt-liberacao.test.mjs
node docs/banco/ferramentas/migracoes.mjs conferir
npm run build:aluno
npm run build:servidores
```

Opcionalmente, `GRADIP_MODELO` aponta para um modelo D1 local com as 31 migrations, e `PLAYWRIGHT_CHROMIUM_EXECUTABLE` escolhe um navegador instalado. Para o antes, usar o código de `7c19378` com o novo arquivo de testes, sem modificar suas asserções.

Logs com formatação normalizada, sem alterar resultados. Integridade em `evidencias/SHA256SUMS`; hashes das seis fontes alteradas em `evidencias/fontes.json`.

## Publicação e reteste do responsável

A publicação anterior foi [informada pelo responsável](PUBLICACAO_INFORMADA.md). O agente não executou novo deploy, não consultou D1 remoto e não acessou contas ou recursos Google reais nesta correção.

Publicar os Workers pela revisão corrigida, com `ImportarPessoas.ps1 -AtualizarPortais`. Esperado, se a publicação anterior descrita foi concluída: banco preservado, sem repetir importação, 31 migrations e zero migrations novas. O Apps Script que o responsável já atualizou não precisa ser alterado novamente para esta correção.

Depois, salvar a janela de COL em Formulários e períodos, salvar o mesmo semestre como Colação de referência e recarregar o formulário do aluno. A janela deve incluir o momento do ensaio. Isso habilita a configuração e conserva a restrição de envio ao mestre; a abertura aos alunos continua dependendo de homologação e liberação explícitas. Os testes locais não certificam a identidade da sessão atual do responsável nem os recursos publicados.
