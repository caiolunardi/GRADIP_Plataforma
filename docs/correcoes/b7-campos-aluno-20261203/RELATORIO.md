# B7 — campos do aluno e históricos escolares exclusivos da equipe

Data: 03/12/2026 (Brasília). Base: `7ac6dc3c8aeb9b855328b555730cba6fc8e01ff2`, árvore `960c9afc11300fffa721caee78ed930a21cf5758`. Continuação do PR #73, sem merge ou publicação pelo agente.

## Problema e correção solicitada

O responsável mostrou que a página do aluno ainda oferecia Histórico completo de Psicólogo(a), Bacharelado e Licenciatura. Esses campos foram incluídos indevidamente pelo executor: no fluxo solicitado, o aluno envia RG/CIN e certidão, e a equipe anexa e analisa os históricos pelo gerenciador. O responsável reiterou a exigência de manter os campos do formulário Apps Script.

O [mapa completo de campos](CAMPOS_LEGADO.md) compara a página com `ColacaoApp.html` e `ColacaoPedidos.gs` do legado em `01f944dd429880365e681a8cfb2c3746f5243930`. Não foram acrescentados campos acadêmicos novos. A imagem enviada pelo responsável não foi adicionada ao Git.

## Implementação

- `CAMPOS_COLACAO` contém somente RG e CERTIDAO. `CAMPOS_DOCUMENTOS_DIPLOMAS` conserva esses documentos e os três históricos para o envio pela equipe. A separação não remove a leitura, o parser, a análise de créditos ou a substituição de arquivos no gerenciador.
- O aluno não encontra campo de histórico, reuso nem retomada desses tipos. A consulta do formulário lista apenas documentos de identificação, inclusive ao abrir pedido que tenha histórico associado por uma versão anterior do código. A renderização também filtra respostas antigas em cache.
- `COL.PEDIDO.ENVIAR` e `COL.PEDIDO.CORRIGIR` recusam histórico novo ou reutilizado. Declarar como RG o identificador de um histórico também é recusado: o tipo real do documento continua sendo conferido no banco.
- `DOC.ANEXO.LIBERAR` não emite novo bilhete para os três tipos de histórico. A equipe usa `DIP.DOCUMENTO.ENVIAR` e `DIP.DOCUMENTO.RETOMAR`, com as permissões e versões do processo. O fluxo de envio de RG/certidão pelo aluno continua disponível.
- Arquivos e versões existentes são preservados. Histórico que já entrou pelo pedido no código anterior continua visível à equipe; uma correção dos documentos pessoais não o retira do processo. Documento anterior substituído pela equipe conserva seu registro e seus bytes referenciados.
- O e-mail de acesso é exibido em leitura, obtido da própria sessão, sem criar uma escolha de destinatário ou alterar o login alternativo já autorizado.
- O campo do legado para descrever divergência cadastral foi restaurado. Usa `sol_textos_restritos`, campo DIVERGENCIA_APONTADA já existente, com revisão igual à versão de conteúdo COL. O módulo SOL executa a escrita; a página, a fila de identificação e a consulta de versões recebem o texto correspondente. Não foi criada migration.
- Texto preenchido aciona a marca de divergência e a conferência/retenção já existentes. Clientes antigos que enviam apenas a marca booleana continuam aceitos. Limpar a descrição em uma correção não apaga versões anteriores nem confirma o cadastro automaticamente. Descrição vazia não altera a impressão de conteúdo antiga e não fabrica uma nova versão.

## Provas locais

| Verificação | Resultado | Evidência |
|---|---|---|
| Oito casos novos de banco + nove de interface na base anterior | 9/17 passam; oito falhas esperadas | [antes.log](evidencias/antes.log) |
| Casos direcionados corrigidos, incluindo análise e proveniência de Diplomas | 31/31 | [direcionados.log](evidencias/direcionados.log) |
| Banco completo | 365/365 | [banco.log](evidencias/banco.log) |
| B7 direcionada | 97/97 | [b7.log](evidencias/b7.log) |
| Interface completa | 182/182 | [frontend.log](evidencias/frontend.log) |
| Auditoria original do Grok | 14/14; arquivos preservados | [auditoria.log](evidencias/auditoria.log) |
| Operador e login | 28/28 | [operador-login.log](evidencias/operador-login.log) |
| Chromium, duas jornadas | 2/2 | [navegador.log](evidencias/navegador.log) |
| Migrations | 162/162; continuam 31 migrations | [migrations.log](evidencias/migrations.log) |
| DDL | 51 cenários e 15 planos conferidos | [ddl.log](evidencias/ddl.log) |
| Mapa de campos | Conforme o DDL, 893 colunas | [campos.log](evidencias/campos.log) |
| Builds dos dois portais | Saída 0 | [aluno](evidencias/build-aluno.log), [equipe](evidencias/build-servidores.log) |
| Sintaxe JS/MJS/CJS/GS | 327/327 | [sintaxe.json](evidencias/sintaxe.json) |

As suites se sobrepõem. Os testes diferenciais foram copiados sem mudar as asserções para uma worktree com a árvore de `7ac6dc3`. Foi copiada também a fixture corrigida de Diplomas, que anexa o histórico pela operação da equipe já disponível naquela base. Assim, as falhas do antes não dependem de uma propriedade ausente da fixture antiga. Das oito falhas, seis são dos novos casos de banco e duas são dos novos casos da página; cada teste pode verificar mais de uma invariável.

A fixture de Diplomas deixou de simular o aluno anexando histórico: agora o pedido leva só RG/certidão e a operação da equipe registra o PDF depois. Por esse motivo, dois testes passam a esperar CONFERIR, estado que o envio de um histórico pela equipe já produzia, em vez de NULL. A prova de ausência de novo bilhete em uma recusa compara a contagem anterior/posterior, porque agora a preparação inclui um envio válido da equipe. As provas de confirmação humana, recusa de análise superada e preservação de arquivos continuam presentes. Os 14 testes originais da auditoria não foram editados.

A jornada extensa no Chromium começa sem calendário/referência e configura o serviço pela tela. O aluno envia apenas os dois documentos de identificação; a equipe resolve a identificação, confere os dados pessoais, anexa e substitui um histórico na etapa própria, analisa o PDF e conclui as quatro etapas com documentos/avisos e acompanhamento. A descrição da correção divergente é exibida novamente depois da gravação e da recarga. A segunda jornada continua cobrindo configuração, ensaio, escolhas e desativação/reabertura.

## Reprodução

```sh
npm run test:banco
npm run test:b7
npm run test:b7:auditoria
npm run test:frontend
npm run test:b7:e2e
node --test --test-concurrency=1 tests/banco/p4_col_campos_aluno.test.mjs tests/banco/p4_dip.test.mjs tests/banco/p4_dip_proveniencia.test.mjs tests/frontend/colacao-legado.test.mjs
node --test laboratorio/trt-demo/operador.test.mjs laboratorio/pessoas-reais/atualizar-portal.test.mjs laboratorio/pessoas-reais/login-alternativo.test.mjs laboratorio/pessoas-reais/trt-liberacao.test.mjs
node docs/banco/ferramentas/migracoes.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs campos --conferir
npm run build:aluno
npm run build:servidores
```

Node 24.22.3 e dependências do lockfile preservado. `GRADIP_MODELO` é opcional e aponta somente para um modelo D1 local. `PLAYWRIGHT_CHROMIUM_EXECUTABLE` pode apontar para um Chromium instalado.

## Limites e publicação

Provas feitas com D1 local, PDF.js real e PDFs sintéticos; Google/Drive/Docs/Gmail simulados. Não foram consultadas contas ou implantações reais. Não houve corrida HTTP real adicional, e o parecer independente de `7c19378` não aprova automaticamente este acréscimo.

Não há migration, DDL, Apps Script, dependência ou acionador alterado. O ajuste exige republicar os dois Workers; não exige recolar arquivos no Apps Script nem alterar a configuração de semestre/prazo que já estiver salva. O modo de ensaio permanece.

Depois da publicação, recarregar o portal: o aluno deve ver apenas RG/CIN e certidão como anexos; em Diplomas, a equipe continua encontrando os tipos de histórico na ficha. A homologação institucional real dos modelos, regras, documentos e comunicação permanece separada desses testes locais.

Integridade das evidências em [SHA256SUMS](evidencias/SHA256SUMS), fontes alteradas em [fontes.json](evidencias/fontes.json) e preservação do esquema/Apps Script/testes independentes em [preservacao.json](evidencias/preservacao.json). Logs têm somente formatação e caminhos locais normalizados.
