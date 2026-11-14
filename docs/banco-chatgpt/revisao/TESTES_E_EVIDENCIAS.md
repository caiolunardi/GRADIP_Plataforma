# Testes, resultados e reprodução

| Prova | Ambiente | Resultado efetivo | Reprodução | Evidência |
| --- | --- | --- | --- | --- |
| Suíte original 001–004 | Python 3.12.0 / SQLite 3.42.0 | 36/36 asserções, mais fechamento da conexão na cópia para limpar Windows. Execução literal encerrou com erro de limpeza após passar as asserções | python -X utf8 ferramentas/verify_original.py --sqlite | [R0](../evidencias/r0-reexecucao.json) |
| Complemento histórico 005 | Python 3.12.0 / SQLite 3.42.0 | 10/10, saída 0 | mesmo comando | [R0](../evidencias/r0-reexecucao.json) |
| Sonda de runtime D1 | workerd 2026-11-13 / D1 Miniflare 5.20261113.0-beta | PASS, binding real batch com DDL STRICT, INSERT e SELECT, metadados de custo; somente tabela t | node run-d1.mjs --smoke, equivalente à sonda manual; o runner publicado precisa da sua própria reexecução | [Log local](../evidencias/r5-sonda-workerd.txt) |
| J01–J12, submissão tipada | JavaScript V8 | 12/12, funções do serviço avaliadas sem banco | node run-unit.mjs | [Validação](../evidencias/r4-validacao-v8.json) |
| MIG-01A…F | JavaScript V8 | 6/6 controles de transformação e reconciliação, 11 linhas e 2 pedidos; sem carga SQL | node run-migration.mjs | [Fixture e saída](../evidencias/r7-migracao-sintetica.json) |
| Revisão 006–008 | node:sqlite e D1 local | BLOQUEADO_POR_AMBIENTE. O computador foi desconectado antes de executar a suíte completa | comandos abaixo | Sem log de execução |
| Worker Request/Response da proposta | workerd test | NAO_EXECUTADO. Modo de autenticação sintética sem DNS/HTTP externo | parte do run-d1.mjs | Sem log de execução |
| Custos da proposta | D1 metadata | NAO_EXECUTADO. Apenas sonda mínima mediu linhas e tamanho | parte do run-d1.mjs | [Custos](INFRA_CUSTOS.md) |

## Matriz da suíte de arquitetura

As fixtures declaram a entrada, os scripts definem a pré-condição em cada etapa e cada caso usa asserções explícitas. Para todos os casos abaixo, situação e resultado efetivo são **NAO_EXECUTADO — BLOQUEADO_POR_AMBIENTE** nesta rodada. M00–E01 destinam-se ao SQLite e D1 local. W01 roda só no Worker test de workerd com D1 real. O log JSON emitido pela suíte, com ambiente e status de saída, deve ir para a pasta evidencias após a execução. O comando atual não regrava os artefatos históricos.

| Caso | Requisito | Entrada / pré-condição | Resultado esperado |
| --- | --- | --- | --- |
| M00/M01 | EV-01 | Banco vazio, baseline e schema final | FK habilitada, 36/48 tabelas declaradas e rejeições de PK/FK/CHECK/STRICT |
| M02 | EV-01 | 001 com pedido e e-mail sintéticos antes dos upgrades | Notas segregadas, versão e e-mail íntegros, 002–006 aplicadas |
| M03 | EV-02 | Grade com salas e três slots, DROP direto, rebuild com inserção inválida no fim | Falha transacional, FK e dados antigos íntegros, ledger sem 007 |
| M04 | EV-02 | Repetir 007 válida, aplicar 008 e repetir checksum | Preservar três FKs, índices/gatilhos, integridade ok, detectar checksum divergente |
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
| E01 | EXT-01 | Extensão de salas histórica 003 aplicada ao schema revisado | Sem mudança no núcleo e sem sobreposição; trilha preservada |
| W01 | SEC-01/SEC-02/TRX-02 | Request/Response no Worker local com tokens sintéticos | 401/404 isolados, 422 para inválido, 201/200 para replay, 403/409 para revogação e versão |

## Comandos

Da raiz de `docs/banco-chatgpt`:

~~~sh
python -X utf8 ferramentas/verify_original.py --sqlite
cd revisao/lab
python -X utf8 prepare.py plan.json
node run-unit.mjs
node run-migration.mjs
node run-sqlite.mjs plan.json
npm install --no-package-lock
node run-d1.mjs --smoke
node run-d1.mjs plan.json
~~~

Node 24 é o alvo do runner. O pacote local fixa a versão Miniflare 5.20261113.0-beta e workerd 1.20261113.1. A instalação é exclusiva da pasta lab. Quando disponíveis, GRADIP_MINIFLARE (pasta do pacote) e GRADIP_WORKERD (caminho do binário) reutilizam dependências instaladas. O runner gera configuração de workerd temporária com os módulos D1 do pacote, monta binding em storage descartável e executa test, sem socket de entrada nem endpoint da USP. O executável oficial é a dependência técnica. O importador cria um plano que mantém o SQL literal e seleciona cada instrução completa, com wrappers de transação adaptados aos dois motores. O setup testado para a sonda não certifica o runner completo; registre erro de inicialização como bloqueio.

O limite deste modo é o isolamento do runtime local. Eventual PASS demonstra compilação, DDL, batches, regras e Request/Response para fixtures. DNS, HTTP/TLS real, limites regionais, autenticação do Google, CPU de borda e testes com recursos institucionais continuam separados. Cada caso D1 deve registrar versão do runtime, SHA das migrations, instruções, métricas e status de saída.
