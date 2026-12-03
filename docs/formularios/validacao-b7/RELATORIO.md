# B7 — validação da candidata de Colação e Diplomas

03/12/2026. Executor: ChatGPT. Branch `feat/b7-colacao-diplomas-20261203`, base `main` `4a566b511ac8517d7b2ee39e1e206ab2ab45a93c`. Implementação para revisão independente, sem integração ou publicação.

## Resultado e escopo

Formulário e gerenciador estão conectados de ponta a ponta no ambiente local: protocolo/versões/anexos, identificação em Pessoas, encaminhamento, quatro etapas, leitura de histórico, confirmação acadêmica humana, certificado/ofício em PDF, avisos, lista e lote. O parser e o motor deterministas foram adaptados do Apps Script; as regras do B6 continuam sendo a fonte dos critérios acadêmicos. [Contrato funcional](../COLACAO_DIPLOMAS.md).

A entrega inclui 0061–0063 e preserva byte a byte as 28 migrations anteriores. O DDL vigente mantém uma definição por tabela: as propostas não aplicadas 24/25 foram preservadas em `docs/banco/ddl/historico/b7`, com remissão nos caminhos antigos. Dicionário e diagramas foram gerados novamente a partir do DDL anotado.

## Evidências observadas

| Verificação | Resultado | Evidência |
|---|---|---|
| Suíte completa do banco sobre modelo migrado local | 338/338 na execução geral; +2 casos novos de retorno em emissão 12/12 | [banco-completo.log](evidencias/banco-completo.log) |
| B7: domínio, créditos, parser, entrada e adaptador | 71/71 | [b7-direcionado.log](evidencias/b7-direcionado.log) |
| Interface: suíte existente | 171/171 | [frontend.log](evidencias/frontend.log) |
| Operador, publicação preservadora e login alternativo/TRT | 28/28 | [operador-login.log](evidencias/operador-login.log) |
| Jornada no Chromium com portais compilados | 1/1 | [browser.log](evidencias/browser.log) |
| Migrations: fontes, checksums, esquema, referência, FK e prepare | 162/162; 31 arquivos | [migrations.log](evidencias/migrations.log) |
| DDL completo, convenções e dependências | íntegro, 51 cenários e 15 planos com índice | [ddl.log](evidencias/ddl.log) |
| Dicionário e diagramas gerados | de acordo com o DDL | [dicionario.log](evidencias/dicionario.log) |
| Compilação dos dois portais | ambas concluídas | [aluno](evidencias/build-aluno.log), [equipe](evidencias/build-equipe.log) |
| Sintaxe JavaScript e Apps Script | 74 arquivos, sem erro | [sintaxe.json](evidencias/sintaxe.json) |
| Migrations antigas, fontes do legado e propostas arquivadas | SHA-256/preservação conferidos | [preservacao.json](evidencias/preservacao.json) |

A execução geral do banco terminou com 338 casos. Os dois casos de retorno foram acrescentados depois e passaram no complemento [emissao-retorno.log](evidencias/emissao-retorno.log), que repete dez casos de emissão e acrescenta os dois de retorno: 12/12. Assim, há 340 casos distintos de banco cobertos, sem alegar uma execução geral única de 340. Os 71 testes direcionados sobrepõem os casos incluídos na suíte do banco; as contagens não são somadas como se fossem testes distintos. Ambiente: Node.js 24.22.3, Wrangler 4.170.0/workerd local, Playwright 1.65.0, Chromium 158 e PDF.js 6.5.438. Não houve acesso ao D1 remoto, envio real de e-mail ou movimentação em Drive real. O navegador bloqueia chamadas externas e usa contas, PDFs, modelos e pastas fictícios.

A comparação com o legado cobre **16 casos diferenciais do motor**, além dos casos do parser/contrato. Não foi executada nem alegada a totalidade da antiga campanha de testes do Apps Script. Os hashes das três fontes de referência estão em `tests/colacao/legado/PROVENIENCIA.json`.

## O que os testes provaram

- **Prazo e identidade:** conta sem cadastro protocola Colação no caminho restrito, sem se tornar a pessoa do número USP digitado. Outras contas não leem o pedido/anexo; o acesso à equipe e aos demais formulários continua recusado. Criar pessoa é decisão humana, sem inventar semestre. Gmail já cadastrado continua entrando e não substitui o campo do contato USP.
- **Pedido e recuperação:** repetir a mesma intenção/resposta perdida não duplica protocolo ou versão. Correção mantém o histórico e é barrada após o início da conferência. O navegador fechou/recarregou a página e retomou o mesmo anexo, sem novo pedido.
- **DP-19:** falha forçada na criação do processo preserva protocolo, anexos e identificação humana. A reação tem canal/causa de sucesso próprios; reprocessar ou repetir a resposta perdida recupera o encaminhamento. Sessão de usuário e causa de outro pedido não autorizam a operação automática.
- **Anexos e pastas:** conta pendente usa pasta do protocolo. Identificação durante transferência conserva o destino até concluir. Escolher a pasta importada em Pessoas também agenda os anexos provisórios da pessoa confirmada; a jornada executou as movimentações pelo núcleo real do adaptador com Drive simulado.
- **Leitura:** bilhete de uso único, prazo, revogação de sessão/perfil, retirada do documento, cancelamento e decisão de identificação impedem leitura posterior. O `doPost` e a fachada reais não entregam conteúdo recusado, alterado ou acima do limite, nem aceitam referência arbitrária de arquivo.
- **Créditos e proveniência:** PDF sintético lido pelo PDF.js real no Chromium; semestres recalculados, regras do banco aplicadas no servidor e resultado sem alteração acadêmica até confirmar. Cadastro, documento ou regras alterados invalidam resultado antigo. Mais de uma análise da mesma habilitação não é confirmada em conjunto. Reuso Psicólogo/Bacharelado exige os dois alvos e cabeçalho correspondente; não basta o rótulo do anexo.
- **Etapas e emissão:** não salta conferências nem considera arquivo pendente como recebido. Certificado só é marcado após confirmação do PDF, com hash/tamanho. Falha de exportação e resposta perdida da criação retomam a mesma cópia/arquivo. Ofício usa signatário configurado; cerimônias distintas preservam suas datas. Cancelamento/retorno não deixam tarefa pendente emitir depois; tarefa em execução impede essas mudanças até concluir.
- **Avisos e ensaio:** a jornada percorreu certificado, convocação, ofício, expedição e aviso final; os destinatários foram a conta do recibo e o contato institucional cadastrado, sem CC/CCO para o contato apenas declarado. Registro criado em ensaio permanece ensaio após liberação, inclusive na rejeição; não gera documento oficial, aviso ou lista de formandos.
- **Interface:** jornada em 320 e 1280 px, temas claro/escuro, sem rolagem horizontal nem erro JavaScript. Isso cobre essa jornada, não toda a matriz visual/acessível do produto.

## Limites e conferências operacionais pendentes

Estes itens não foram provados pelos testes locais:

1. Comportamento do Web App publicado, permissões Google, CORS real, disponibilidade/quotas e autorização do novo escopo de Docs. O Apps Script real foi exercitado com serviços simulados; nenhum serviço Google institucional foi chamado.
2. Correção acadêmica dos conjuntos realmente ativos, diversidade dos PDFs reais do Júpiter e aderência dos modelos institucionais. Conferir amostra com a equipe e comparar ao atendimento manual antes de abrir o recebimento. Sem regra única aplicável ou extração suficiente, o sistema conserva CONFERIR. Licenciatura e arquivos digitalizados sem texto seguem conferência manual, sem OCR.
3. Conteúdo/formatação final de certificado e ofício, assinatura/signatário, concordância, cerimônia de cada período e destinatário real dos avisos. Os modelos de teste são textos fictícios; não atestam o documento institucional pronto.
4. Tarefa já preparada conserva o retrato do momento da solicitação. Mudar cadastro, modelo ou cerimônia depois não recompõe seu conteúdo; exige avaliar cancelamento/regeneração/reenvio explícito. Vale também a limitação já aceita para e-mail montado antes de uma troca de contato.
5. Carga/migração do histórico operacional das planilhas, volume de produção, recuperação de backup real, rotação de contas e campanha completa de acessibilidade/desempenho. A implementação não migrou processos antigos nem reimportou Pessoas. Drive por secretaria continua na B11.
6. Os demais achados da auditoria geral anterior, inclusive os que estavam fora do PR #72, conservam seu estado. Esta implementação não declara que toda a plataforma foi homologada nem encerra esses achados.

A revisão independente do PR precede integração e publicação (D-015). Depois: atualização do Worker e da versão do Web App existente, autorização de Docs, configuração e homologação dos recursos reais. O acionador existente é preservado. [Roteiro do adaptador](../../../adaptador/producao-email/LEIA-ME.md#6-b7--colação-leitura-privada-e-geração-de-pdf).

## Reprodução local

Com Node.js 24 e dependências do lockfile:

```sh
npm ci
npm run test:b7
npx playwright install chromium
npm run test:b7:e2e
npm run test:frontend
node --test --test-concurrency=1 tests/banco/*.test.mjs
node --test laboratorio/trt-demo/operador.test.mjs laboratorio/pessoas-reais/atualizar-portal.test.mjs laboratorio/pessoas-reais/login-alternativo.test.mjs laboratorio/pessoas-reais/trt-liberacao.test.mjs
node docs/banco/ferramentas/migracoes.mjs conferir
node docs/banco/ferramentas/ddl.mjs conferir
node docs/banco/ferramentas/ddl.mjs dicionario --conferir
npm run build:aluno
npm run build:servidores
```

`test:b7` cria/descarta um modelo D1 local. `test:b7:e2e` também compila os portais em uma pasta temporária, com cliente OAuth fictício, e usa apenas os serviços simulados. Opcionalmente, `PLAYWRIGHT_CHROMIUM_EXECUTABLE` escolhe um Chromium já instalado. As portas locais 4566/4567 precisam estar livres. Nenhum comando desta lista publica código ou solicita credenciais institucionais.

Os builds exibem aviso de tamanho de chunk acima de 500 kB, sem falha. PDF.js e seu worker são carregados sob demanda e não vêm de CDN. Desempenho com PDFs/volume reais continua a ser medido na homologação.

Mensagens de erro de restrição em cenários negativos, como C9, são esperadas; o resumo da suíte distingue esses controles de uma falha do teste. Os logs preservam o resultado dos testes; sequências ANSI e caminhos transitórios podem ser normalizados. Integridade dos arquivos de evidência em `evidencias/SHA256SUMS`.
