# Colação de Grau — recebimento e formulário nos moldes do legado

Data: 03/12/2026 (Brasília). Continuação do PR #73. Base deste acréscimo: `9400aa8b9dd5d900a44bd68168b052f792bde032`, árvore `d540270e3ff45f4e2d6795a8be59f2fa7d7f77ab`. O parecer independente de aptidão de `7c19378` permanece válido para aquele head e não constitui aprovação automática destas alterações.

## Resultado e pedido atendido

O responsável apontou, em PDF, que o novo formulário exigia escolher situação e digitar ano para cada habilitação, e que a configuração separava o calendário em dois semestres. Pediu o fluxo anterior: início, fim e semestre da colação; cursos concluídos em checklist e escolha do que permanecerá aberto.

A implementação reúne essas escolhas e a configuração no app. O prazo é único, pode atravessar o ano e não determina a referência acadêmica. O ano de conclusão é derivado do semestre pelo servidor. O gerenciador, anexos, parser, conferência e emissão existentes continuam integrados. O PDF e as capturas fornecidos pelo responsável não foram adicionados ao Git.

Fonte de comparação: [legado em revisão fixa](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/tree/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/pedido-colacao-grau), especialmente `ColacaoApp.html`, `ColacaoConfig.gs` e `ColacaoPedidos.gs`. O legado confirma checklist, respostas Sim/Não, exclusão entre concluídas/pendentes e ano proveniente da configuração; não exige pendência selecionada para toda resposta Sim. Essa obrigação não foi inventada aqui.

## Alterações e efeitos

| Item | Comportamento final | Evidência local |
|---|---|---|
| Prazo e semestre | Um editor em Formulários e períodos → Pedido de Colação de Grau. Abertura, encerramento, semestre e habilitação são salvos juntos. Não há duas seções semestrais em COL. | Teste de dezembro/2026 a janeiro/2027 sem período prévio; duas jornadas no Chromium desde o serviço desativado e referência vazia. |
| Ano de conclusão | Nenhum campo de ano de conclusão no formulário do aluno. Concluídas recebem o ano da referência; pendentes, NULL. Ano divergente ou ausente no cliente não muda o dado derivado. | Teste com ano recebido 2099 na referência 2026/2 e correção sem ano, ambos persistindo 2026. Versões antigas permanecem. |
| Escolhas de curso | Checklist Curso concluído; Sim/Não sobre permanecer matriculado; checklist de pendências. Concluir oculta e desmarca a mesma habilitação das pendências, e responder Não limpa as pendências da tela. | Chromium verifica ocultação, desmarcação, preservação dos demais campos e gravação de concluída + pendente distintas. Servidor rejeita código repetido nos dois grupos. |
| Respostas explícitas | Permanência, procuração e antecipação exigem Sim/Não; novos pedidos não recebem uma resposta implícita. Dados de pedidos existentes, retornados como 0/1, restauram a seleção. Procuração exige os campos correspondentes somente quando escolhida. | Interface e Chromium, incluindo recarga do pedido e alternância da procuração. |
| Calendário antigo | Uma janela de outra referência não abre a colação atual. Catálogo público, lista da equipe, formulário e guarda de envio concordam. Janelas e pedidos antigos não são apagados. | Troca 2026/2 → 2027/1 com janela antiga aberta e nova futura: PROGRAMADO no catálogo/lista, formulário fechado, envio recusado. Retorno à referência anterior recupera seu prazo. |
| Gravação completa | Falha na referência desfaz calendário, período institucional novo e versão do serviço. Conflito ou permissão revogada antes da execução recusa o conjunto. | Gatilho local de falha; preparação seguida de alteração da referência/revogação da permissão; conferência de dados e versões. |
| Resposta perdida | Confirmar a mesma gravação mantém execução e conteúdo, sem evento, janela ou pedido duplicados. | Banco e Chromium interrompem a resposta depois da gravação e confirmam a mesma intenção. |
| Habilitar/desabilitar | A equipe fecha e reabre o recebimento pelo mesmo editor; pedidos e versões existentes continuam preservados. | Chromium fecha o prazo, verifica a correção desabilitada para o mestre e reabre; uma janela e uma versão permanecem. |
| Configuração de Diplomas | Modelos, cerimônia por período e signatário continuam ali. A tela aponta para o editor único de recebimento e não oferece uma segunda gravação de referência. | Renderização e jornada extensa de configuração, geração e comunicação. |

A operação completa usa `COL.CONFIGURACAO.SALVAR` com o agregado `recebimento`, reutilizando a escrita de calendário INS dentro do mesmo batch. Exige as permissões atuais de edição de Formulários e Diplomas, revalidadas no instante da escrita. A forma antiga de salvar apenas referência continua aceita por compatibilidade. Não foi criado um acesso mais amplo para a equipe.

O arquivo gerado `worker/banco/campos.mjs` estava desatualizado em relação ao DDL já existente. Foi regenerado pelo comando oficial: acrescentou 174 entradas, totalizando 893 colunas, e permite auditar também a alteração da referência COL. Não é alteração de esquema, migration nem criação de dados de alunos.

## Verificações executadas

| Verificação | Resultado | Evidência |
|---|---|---|
| Oito testes novos na base anterior | 1/8 passa; sete falhas esperadas | [antes.log](evidencias/antes.log) |
| Calendário + novos casos + interface direcionada | 29/29 | [direcionados.log](evidencias/direcionados.log) |
| Banco completo | 357/357 | [banco.log](evidencias/banco.log) |
| B7 direcionada | 89/89 | [b7.log](evidencias/b7.log) |
| Auditoria original do Grok | 14/14, arquivos preservados | [auditoria.log](evidencias/auditoria.log) |
| Interface completa | 180/180 | [frontend.log](evidencias/frontend.log) |
| Operador/login alternativo | 28/28 | [operador-login.log](evidencias/operador-login.log) |
| Chromium | 2/2 | [navegador.log](evidencias/navegador.log) |
| Migrations | 162/162, 31 arquivos, FK sem violação | [migrations.log](evidencias/migrations.log) |
| DDL | 51 cenários e 15 planos conferidos | [ddl.log](evidencias/ddl.log) |
| Mapa gerado de campos | Conforme o DDL, 893 colunas | [campos.log](evidencias/campos.log) |
| Builds de aluno e equipe | Saída 0 | [aluno](evidencias/build-aluno.log), [equipe](evidencias/build-servidores.log) |
| Sintaxe | 326/326 arquivos JS/MJS/CJS/GS | [sintaxe.json](evidencias/sintaxe.json) |

Os recortes se sobrepõem e não devem ser somados como testes únicos. O teste de banco novo foi copiado sem alteração para uma worktree com a mesma árvore da base remota. As sete falhas anteriores demonstram sobretudo a ausência do novo contrato agregado: a base recusa `recebimento`. Não significam sete defeitos distintos comprovados independentemente; a regra de ano e as demais invariantes estão verificadas no código corrigido pelos casos descritos na tabela.

Um teste anterior de calendário teve a expectativa de estado atualizada: salvar só o calendário, sem referência COL, agora devolve SEM_PERIODO em vez de ABERTO. A nova expectativa é intencional e verifica a coerência entre configuração, catálogo e formulário. Nenhum teste original do Grok foi alterado.

A jornada extensa foi atualizada para remover a ativação por SQL: prepara apenas infraestrutura e pessoas fictícias, configura recebimento/referência pela interface, recebe pedido de conta sem cadastro, retoma anexo interrompido, confirma identificação, retém correção divergente, configura modelos e signatário, analisa PDF com PDF.js, percorre quatro etapas, gera documentos, comunica e acompanha o encerramento. A outra jornada roda com COL_LIBERADO=0, confirma restrição ao mestre, recarga, exclusão dos cursos, perda de resposta, desativação/reabertura e ausência de e-mail no ensaio.

As telas novas também foram verificadas em 320 e 1280 px, nos temas claro/escuro, sem rolagem lateral. Avisos já existentes de tamanho de chunks não impediram os builds.

## Reprodução local

Node 24.22.3, dependências do lockfile preservado, D1 local e Chromium 158. Todos os serviços Google são simulados; nenhum token, documento ou e-mail real é necessário.

```sh
npm ci
npm run test:banco
npm run test:b7
npm run test:b7:auditoria
npm run test:frontend
npm run test:b7:e2e
node --test laboratorio/trt-demo/operador.test.mjs laboratorio/pessoas-reais/atualizar-portal.test.mjs laboratorio/pessoas-reais/login-alternativo.test.mjs laboratorio/pessoas-reais/trt-liberacao.test.mjs
node docs/banco/ferramentas/migracoes.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs campos --conferir
npm run build:aluno
npm run build:servidores
```

`GRADIP_MODELO` pode apontar para um modelo local das 31 migrations; sem ele os runners geram banco temporário. `PLAYWRIGHT_CHROMIUM_EXECUTABLE` pode escolher um Chromium instalado. Os oito casos diferenciais estão em `tests/banco/p4_col_recebimento.test.mjs`; a base anterior é a árvore de `9400aa8`. Os sete testes novos de interface estão em `tests/frontend/colacao-legado.test.mjs`.

## Comprovado, limites e publicação

Comprovados localmente: persistência, atomicidade, versões, autorizações, referência correta, ano derivado, escolhas e retomada no app; parser real com PDF sintético; processamento e comunicação com adaptador Google simulado. Não foi feita uma corrida HTTP real adicional: a alteração entre preparo e execução é controlada no teste. A corrida entre commit de correção e reação continua coberta pela pausa local já documentada na auditoria anterior.

Não comprovados por esta rodada: versão hoje publicada do Worker/Web App, PDF institucional real do Júpiter, modelos e assinatura reais, cotas e destinatários efetivos do Gmail, pasta/escopo Docs reais e reconciliação dos documentos antigos sem metadados. Esses pontos continuam na homologação operacional, sem reabrir decisões do responsável sobre contatos e login alternativo.

Migrations, DDL, Apps Script, dependências/lockfile e testes originais da auditoria permanecem iguais à base deste acréscimo; ver [preservacao.json](evidencias/preservacao.json). Nenhum dado institucional foi incluído. Não houve merge, publicação ou acesso ao D1/Drive/Docs/Gmail reais pelo agente.

Para o responsável avaliar a revisão, basta republicar os dois Workers com `ImportarPessoas.ps1 -AtualizarPortais` no head fixado. Para quem já publicou 7c19378 com sucesso: continuam 31 migrations, nenhuma nova deste ajuste; não é preciso recolar os arquivos do Apps Script nem alterar acionadores. A restrição do ensaio é preservada. Após publicar: configurar o prazo único e o semestre em Formulários e períodos, recarregar, abrir o formulário pela conta mestre e testar as escolhas e o envio de ensaio. Abertura aos alunos com recursos reais continua dependente da homologação e do aceite institucional.

Logs têm somente formatação e caminhos locais normalizados. Hashes das fontes em [fontes.json](evidencias/fontes.json) e integridade dos arquivos de evidência em [SHA256SUMS](evidencias/SHA256SUMS).
