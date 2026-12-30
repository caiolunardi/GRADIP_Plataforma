# Testes, resultados e reprodução

| Prova | Ambiente | Resultado efetivo | Reprodução | Evidência |
| --- | --- | --- | --- | --- |
| Suíte original 001–004 | Python 3.12.14 / SQLite 3.53.1, Linux | 36/36. Reexecução Windows anterior precisou fechar a conexão na cópia para limpar | `python -X utf8 ferramentas/verify_original.py --sqlite` | [Linux](../evidencias/r0-sqlite-historico-linux.log), [Windows](../evidencias/r0-reexecucao.json) |
| Complemento histórico 005 | Mesmo ambiente | 10/10, saída 0 | Mesmo comando | [Linux](../evidencias/r0-sqlite-historico-linux.log) |
| J01–J12, submissão tipada | Node v24.22.1 | 12/12, validação de entrada | `node run-unit.mjs` | [Validação](../evidencias/r4-validacao-v8.json) |
| MIG-01A…F | Node v24.22.1 | 6/6 de transformação e reconciliação, 11 linhas e 2 pedidos. O cenário MIG02 demonstra staging nos bancos | `node run-migration.mjs` | [Fixture e saída](../evidencias/r7-migracao-sintetica.json) |
| Revisão 006–008 e extensão 003 | node:sqlite 3.53.4, Linux | 21/21, incluindo M00 antes do resumo de 20 cenários | `node run-sqlite.mjs plan.json` | [Log SQLite](../evidencias/r4-sqlite-revisao-linux.log) |
| Revisão 006–008, extensão 003 e W01 | Miniflare 5.20261113.0-beta e workerd 2026-11-13, Linux | 22/22, incluindo M00 e o cenário Worker W01. O JSON de resumo lista 21 casos após M00 | `node run-d1.mjs plan.json` | [Log D1 e Worker](../evidencias/r5-d1-worker-linux.log) |
| Sonda de runtime D1 | Mesmo runtime D1 | PASS nas três instruções de sonda | `node run-d1.mjs --smoke` | [Linux](../evidencias/r5-sonda-workerd-linux.log), [Windows](../evidencias/r5-sonda-workerd.txt) |
| Custos da proposta | Metadados de D1 local | Cinco operações medidas com instruções, leituras, escritas e tamanho | Parte de `node run-d1.mjs plan.json` | [Custos](INFRA_CUSTOS.md) |

## Matriz da suíte de arquitetura

As fixtures declaram a entrada, os scripts definem as pré-condições e os logs mostram o resultado por ID. Os cenários de banco passaram em SQLite e D1 local. W01 passou em workerd com D1 local e exercitou Request/Response com identidade fictícia. Os comandos preservam os artefatos históricos.

| Caso | Requisito | Entrada / pré-condição | Resultado esperado |
| --- | --- | --- | --- |
| M00/M01 | EV-01 | Banco vazio, baseline e schema final | FK habilitada, 36/48 tabelas declaradas e rejeições de PK/FK/CHECK/STRICT |
| M02 | EV-01 | 001 com pedido e e-mail sintéticos, seguida de 005 com item incompatível herdado | 006 bloqueia o dado inválido e reverte schema e ledger. Após saneamento do fixture, notas segregadas, versão e e-mail íntegros |
| M03 | EV-02 | Grade com salas e três slots, DROP direto, rebuild com inserção inválida no fim | Falha transacional, FK e dados antigos íntegros, ledger sem 007 |
| M04 | EV-02 | Repetir 007 válida, aplicar 008 e repetir checksum | Três linhas com valores exatos, FK para o pai definitivo, índice e gatilhos, integridade e checksum |
| I01/I02 | EX-01/TRP-01 | Pedido com itens e declaração, falso válido, vazio, sete itens e duplicata | Efeito completo no positivo, rejeições e sem escrita residual no negativo |
| I03/I04 | HAB-01/TRT-01/HAB-02 | Mais de um programa/pedido, confirmação, janela nula, de outro tipo ou fechada | Semântica por domínio e índice parcial com NULL |
| I05 | CUR-01 | Duas revisões, opção fora do escopo e vínculo de programa divergente | Recusa de cruzamento, histórico preservado depois de ativar nova versão |
| I06 | DIP-01/COL-01 | Mesma pessoa em duas sessões, documentos válidos e inválidos | Aprovação de vínculo legítimo; rejeição de caso cruzado, finalidade errada e exclusão da pasta |
| S01/S02 | SEC-01/SEC-02 | Titular, revisor, aluno distinto, servidor fora da unidade, vínculo/conta/grant inválidos | Isolamento de projeção e recusa quando grant revoga depois da leitura |
| T01/T02 | TRX-01 | Falha na escrita de auditoria e depois da inserção de job, versão antiga e transição inválida | Nenhum efeito parcial. Sucesso confirmado só com auditoria e histórico corretos |
| T03 | TRX-02 | Duas submissões com a mesma chave e dois updates em paralelo | Uma execução por chave; payload divergente recusa; um escritor vence por versão |
| T04 | EX-02/COL-02/DIP-02 | Decisão por item, etapas de caso e emissão | Auditoria e job na passagem de fase; escopo e vínculo de documento validados |
| T05 | GH-01/GH-02 | Rascunho, alterações e segunda publicação | Cópia por revisão, prática excluída e edição preserva versão publicada anterior |
| T06 | JOB-01 | Claim concorrente, token incorreto e resultado incerto | Claim único, tentativa coerente e efeito incerto bloqueia reprocesso cego |
| MIG02 | MIG-01/EX-02 | Fixture de exclusão com 11 linhas e falha na última escrita da linhagem | Rollback integral, retry sem duplicar staging, 4 prontas, 6 conflitos, 1 rejeitada, sem alterar pedidos |
| E01 | EXT-01 | Extensão de salas histórica 003 aplicada ao schema revisado | Sem mudança no núcleo e sem sobreposição; trilha preservada |
| W01 | SEC-01/SEC-02/TRX-02 | Request/Response no Worker local com tokens sintéticos | 401/404 isolados, projeção de campos, 422 para inválido, 201/200 para replay e escrita autorizada, 403/409 para revogação e versão |

## Comandos

Da raiz de `docs/banco-chatgpt`:

~~~sh
python -X utf8 ferramentas/verify_original.py --sqlite
cd revisao/lab
python -X utf8 prepare.py plan.json
node run-unit.mjs
node run-migration.mjs
node run-sqlite.mjs plan.json
npm ci
node run-d1.mjs --smoke
node run-d1.mjs plan.json
~~~

Node 24 é o alvo do runner. O pacote e seu lockfile fixam Miniflare 5.20261113.0-beta e workerd 1.20261113.1. A instalação é exclusiva da pasta lab. GRADIP_MINIFLARE (pasta do pacote) e GRADIP_WORKERD (caminho do binário) permitem reutilizar essas versões. O runner cria storage descartável, carrega o binding D1 do Miniflare e executa o Worker no workerd sem socket de entrada. O importador seleciona as instruções completas dos arquivos SQL e adapta os wrappers transacionais aos dois motores. Versões, hashes e comandos estão no [registro de execução](../evidencias/r11-execucao-linux.json).

Na primeira execução D1, M04 falhou com `SQLITE_AUTH` ao chamar `PRAGMA integrity_check`. O SQL 006–008 já havia sido aplicado. O teste mantém `integrity_check` no SQLite e usa `PRAGMA quick_check` no D1, com reconciliação de dados e verificação de chaves estrangeiras nos dois motores. [Log da primeira execução](../evidencias/r5-d1-primeira-execucao-linux.log) · [PRAGMAs do D1](https://developers.cloudflare.com/d1/sql-api/sql-statements/#pragma-quick_check).

O resultado cobre DDL, batches, regras e Request/Response para as fixtures. Autenticação Google, DNS/HTTP/TLS externos, CPU de borda, latência, cotas remotas e Workspace real exigem outros ensaios.
