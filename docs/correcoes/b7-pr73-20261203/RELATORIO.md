# B7 / PR #73 — correções da auditoria e revalidação local

Data: 03/12/2026. Escopo: corrigir os cinco achados do parecer independente do Grok, preservando as regras de negócio e a publicação atual. Este relatório registra implementação e testes do executor; não substitui a rechecagem independente nem a homologação institucional.

## Referências e situação

- PR: [#73](https://github.com/caiolunardi/GRADIP_Plataforma/pull/73), branch `feat/b7-colacao-diplomas-20261203`.
- Base original do PR: `4a566b511ac8517d7b2ee39e1e206ab2ab45a93c`.
- Head analisado pelo Grok, anterior a estas correções: `fa74994d038ccd99829295c61c6f7e47b54b1893`, árvore `a16bb598202b601879ab333be258748100a422aa`.
- Fonte da auditoria: commit `5d819f0cfc626393cec78794639e12497873aec9` da branch `audit/b7-pr73-fa74994-20261203`; [parecer](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5d819f0cfc626393cec78794639e12497873aec9/docs/auditorias/b7-pr73-20261203/PARECER.md).
- O parecer de aptidão com ressalvas refere-se a `fa74994`. O novo head requer rechecagem e aceite antes da integração. Não houve aceite formal dos defeitos: foram implementadas correções.

Não houve merge, deploy, acesso ao D1 remoto, envio real de e-mail, alteração de conta Google ou acionador. As 31 migrations da candidata auditada foram preservadas byte a byte; esta rodada não adiciona migrations nem altera o DDL.

## Achados e correções

| Achado | Prioridade no parecer | Efeito corrigido | Implementação e comprovação local |
|---|---|---|---|
| B7-AUD-004 | Importante | Uma conta que apenas enviou o pedido continuava podendo alterar dados da pessoa confirmada pela equipe. | Predicado comum de titularidade: pendente permite o remetente; confirmado exige a pessoa confirmada. Aplicado à correção, ao formulário privado, ao reuso do pedido e à emissão de novo bilhete. A condição é revalidada no batch, inclusive se o plano foi preparado antes da decisão. O remetente conserva somente protocolo/situação e acompanhamento público. Teste original e regressões de decisão entre preparação/escrita passam; a conta titular continua corrigindo e enviando anexo. |
| B7-AUD-005 | Importante | Uma nova versão com divergência declarada substituía dados ainda não conferidos da ficha. | Após encaminhamento anterior bem-sucedido, a versão divergente produz `CORRECAO_RETIDA` / `DIVERGENCIA_APONTADA`; dados, habilitações e documentos em uso permanecem iguais. A primeira versão elegível depois da identificação humana continua sendo encaminhada. Teste original, comparação da ficha e repetição idempotente passam. |
| B7-AUD-002 | Importante | Recebimento de uma versão era apresentado apenas como sucesso, mesmo quando a reação não a aplicava à ficha por início da conferência. | Resposta do envio/correção relê resultado e motivo do encaminhamento da versão atual. Evento público específico e avisos no formulário/Meus pedidos dizem que a versão foi recebida sem ser aplicada. O trabalho da equipe permanece preservado. Teste original, interleaving controlado de operações reais do serviço e testes de interface passam. |
| B7-AUD-001 | Melhoria | Leitura com autorização sem resumo podia devolver o PDF sem comparar seu conteúdo com o registro. | Worker exige SHA-256 válido e tamanho positivo até 10 MiB antes de consumir o bilhete. Web App exige os mesmos metadados antes da leitura e compara resumo e tamanho dos bytes. Ausência/inconsistência recusa a entrega. Quatro testes originais da fachada e regressões adicionais passam. |
| B7-AUD-003 | Documentação | READMEs e plano ainda tratavam as propostas 24/25 como migrations futuras. | Textos apontam para DDL 61/62, migrations 0061/0062 e complemento 0063; 24/25 continuam como histórico. Conferência de DDL, migrations e dicionário continua passando, sem alteração das fontes SQL. |

Arquivos centrais: [titularidade](../../../worker/banco/col-titularidade.mjs), [Colação](../../../worker/banco/modulos/col.mjs), [encaminhamento](../../../worker/banco/modulos/dip/dip-encaminhamento.mjs), [bilhetes de anexo](../../../worker/banco/modulos/doc.mjs), [leitura](../../../worker/banco/modulos/doc/doc-leitura.mjs), [Web App](../../../adaptador/apps-script/Codigo.js), [formulário](../../../src/modules/colacao.js) e [acompanhamento](../../../src/modules/meus-pedidos.js).

## Evidência antes e depois

Os seis arquivos originais de `tests/auditoria-b7/` foram obtidos diretamente do commit da auditoria. Seus conteúdos e asserções não foram alterados. O [manifesto de proveniência](../../../tests/auditoria-b7/PROVENIENCIA.json) registra o SHA Git de cada arquivo, conferido contra a cópia local. O `LEIA-ME.md` original continua descrevendo o resultado histórico de `fa74994`.

| Execução dos mesmos testes independentes | Total | Passam | Falham |
|---|---:|---:|---:|
| Antes, código de `fa74994` | 14 | 10 | 4 |
| Depois, código corrigido desta rodada | 14 | 14 | 0 |

Os quatro casos que mudaram de resultado correspondem a B7-AUD-001, 002, 004 e 005. Logs: [antes](evidencias/antes-auditoria.log) e [depois](evidencias/depois-auditoria.log). As falhas do primeiro log são os controles negativos esperados; não devem ser apagadas ou contabilizadas como falhas do código corrigido.

A suíte antiga de movimentação de anexos assumia que o remetente poderia pedir outro bilhete depois da vinculação a uma pessoa diferente. Esse trecho de `p4_col_documentos.test.mjs` passou a exigir recusa do remetente e sucesso da conta titular, conservando as verificações de destino provisório, movimentação posterior e histórico. Os testes originais do Grok permaneceram intactos.

## Verificações do código corrigido

| Verificação | Resultado | Evidência |
|---|---|---|
| Banco completo | 346/346, incluindo 12/12 de emissão | [banco.log](evidencias/banco.log) |
| B7 direcionada | 78/78 | [b7.log](evidencias/b7.log) |
| Auditoria original do Grok | 14/14 | [depois-auditoria.log](evidencias/depois-auditoria.log) |
| Regressões adicionais, movimentação e anexos dos outros formulários | 24/24 | [regressoes-adicionais.log](evidencias/regressoes-adicionais.log) |
| Interface | 173/173 | [frontend.log](evidencias/frontend.log) |
| Operador, atualização preservadora e login | 28/28 | [operador-login.log](evidencias/operador-login.log) |
| Jornada no Chromium | 1/1 | [navegador.log](evidencias/navegador.log) |
| Migrations | 162/162 | [migrations.log](evidencias/migrations.log) |
| DDL | 51 cenários; 15 planos; conferido | [ddl.log](evidencias/ddl.log) |
| Dicionário e diagramas | Dicionário e 8 diagramas conferidos | [dicionario.log](evidencias/dicionario.log) |
| Builds dos portais | Ambos com saída 0 | [aluno](evidencias/build-aluno.log), [equipe](evidencias/build-servidores.log) |
| Sintaxe | 319 arquivos; 319 sem erro | [Lista exata e resultados](evidencias/sintaxe.json) |
| Preservação de migrations | 31 arquivos iguais ao head auditado; nenhuma nova | [preservacao.json](evidencias/preservacao.json) |

Os recortes se sobrepõem: não somar as contagens como testes únicos. A B7 tinha 71 casos e ganhou seis casos de banco e um da fachada; a interface tinha 171 e ganhou dois. A contagem ampla de sintaxe tem inventário próprio e não tenta reconstruir o recorte antigo de 74 arquivos ou a seleção do Grok.

O [inventário das fontes testadas](evidencias/FONTES_TESTADAS.json) registra SHA-256 de 396 arquivos JavaScript/Apps Script/SQL e dos manifestos de dependências. Os hashes foram conferidos novamente no fechamento, sem mudança dessas fontes depois das execuções finais.

### O que os testes novos demonstram

- Decisão humana entre preparação e execução: o plano antigo da conta remetente não altera a ficha nem emite novo bilhete; a titular continua autorizada. O formulário privado deixa de devolver dados atuais ao remetente.
- Início da conferência entre commit e reação: duas operações do serviço local são intercaladas por uma pausa controlada. A edição real da equipe permanece; a correção devolve retenção explícita e produz um único evento público. Não se usou gatilho para fabricar esse novo caso.
- Divergência antes da conferência: compara-se a ficha inteira, inclusive habilitações/documentos, e repete-se a mesma operação para verificar ausência de duplicação.
- Primeira identificação humana após uma correção pendente: a versão elegível continua encaminhando, sem retenção indevida apenas por não ser a versão 1.
- Documento migrado sem metadados: leitura recusada sem consumir o bilhete; com resumo e tamanho válidos, o mesmo bilhete volta a funcionar. Documentos enviados já exigem esses metadados pelo DDL.
- Fachada Apps Script: resumo malformado, tamanho ausente/inválido ou divergente não devolvem bytes. O fluxo normal com metadados corretos permanece válido.
- Jornada HTTP no Chromium: remetente sem cadastro envia e retoma anexo; a equipe vincula a titular; o remetente fica sem formulário privado; a titular envia correção divergente; a ficha não é reescrita; o aviso aparece na resposta, após recarregar e em Meus pedidos. A jornada prossegue pelas quatro etapas, leitura PDF.js, emissão e avisos simulados.

Fontes: [regressões de banco](../../../tests/banco/p4_col_correcoes_auditoria.test.mjs), [fachada](../../../tests/colacao/adaptador-leitura.test.mjs), [interface](../../../tests/frontend/colacao-correcoes.test.mjs), [jornada](../../../tests/colacao/browser.test.mjs).

## Reprodução local

Node.js 24.22.3; dependências fixadas pelo lockfile da candidata. O ambiente desta rodada usou Wrangler 4.170.0 e Chromium 158. Todos os bancos e serviços Google são locais/simulados. O runner prepara/descarta um modelo local, salvo se `GRADIP_MODELO` apontar explicitamente para um modelo local já migrado.

```sh
npm ci
npm run test:b7:auditoria
npm run test:b7
npm run test:frontend
node --test --test-concurrency=1 tests/banco/*.test.mjs
node --test laboratorio/trt-demo/operador.test.mjs laboratorio/pessoas-reais/atualizar-portal.test.mjs laboratorio/pessoas-reais/login-alternativo.test.mjs laboratorio/pessoas-reais/trt-liberacao.test.mjs
npm run test:b7:e2e
node docs/banco/ferramentas/migracoes.mjs conferir
node docs/banco/ferramentas/ddl.mjs conferir
node docs/banco/ferramentas/ddl.mjs dicionario --conferir
npm run build:aluno
npm run build:servidores
```

Para o Chromium, instalar o navegador do Playwright ou apontar `PLAYWRIGHT_CHROMIUM_EXECUTABLE` para um executável compatível já instalado. O runner compila portais temporários; as portas 4566/4567 precisam estar livres. `test:b7:auditoria` não publica e não pede credenciais. Para conferir o antes, preparar uma worktree de `fa74994` e copiar apenas os arquivos originais indicados no manifesto, mantendo as asserções e usando o mesmo recorte local de dependências/modelo.

Os builds continuam exibindo aviso de chunk acima de 500 kB; não foi introduzido bloqueio de compilação. Os logs podem conter recusas esperadas de casos negativos. Sequências ANSI e caminhos temporários podem ser normalizados sem alterar resultados. Integridade em [SHA256SUMS](evidencias/SHA256SUMS).

## Limites e próximos passos

Provado localmente: os efeitos dos quatro achados executáveis deixam de ocorrer nos testes originais; as regressões adicionais e a jornada verificam as permissões, a retenção e a comunicação do resultado. A correção documental foi conferida pelas referências vigentes e verificações do banco.

Não provado nesta rodada: concorrência real com duas requisições HTTP disputando o mesmo pedido, comportamento de um PDF institucional real do Júpiter, permissões/quota de Drive/Docs/Gmail reais, modelos e assinatura institucionais, validade operacional dos conjuntos curriculares, versão efetivamente publicada do Web App/Workers, entrega real de e-mail e carga de produção. A pausa controlada prova a sequência commit/conferência/reação, sem garantir todos os escalonamentos possíveis em produção.

Bilhetes de transferência já emitidos mantêm o conteúdo fixo e a política anterior; a correção impede novas autorizações da conta que perdeu titularidade. Não altera conteúdo de tarefas já montadas, login alternativo, parser, regras acadêmicas ou conexão de Drive por secretaria. Documentos antigos sem metadados precisarão tê-los reconciliados legitimamente antes da leitura por este fluxo; não se inventa resumo/tamanho.

1. Revisor independente: fixar novo head e comparar com `fa74994`; conferir os quatro controles antes/depois e as regressões adicionais, sem editar a branch do PR.
2. Após rechecagem e aceite do responsável, integrar a revisão aprovada. Este relatório não executa a integração.
3. Operador: publicar a revisão fixada nos Workers e na versão do Web App existente, com o manifesto/escopos de Docs e as migrations 0061–0063 da B7, preservando Pessoas, permissões, calendário e acionador. Esta rodada não acrescenta SQL à publicação anterior da candidata.
4. Homologar o ciclo real controlado: PDF do Júpiter, anexos e acesso por pessoa, configuração dos modelos/cerimônia/signatário, análise e conferência, geração e destinatários de e-mail, retomada e histórico. Somente depois abrir a janela de Colação para alunos reais.
