# Pacote P1, parte remota: o roteiro da prova no D1 descartável

> **Estado: PREPARAÇÃO, 16/11/2026 (mandatos 06 e 07).** Este documento entrega o roteiro, os insumos e a matriz de evidências da prova remota, testados só no modo local, sem conta. Nada rodou na Cloudflare: nenhum banco foi criado, nenhuma conta ou token foi usado, nenhum Worker foi publicado. Quem roda o modo remoto é o responsável, depois da auditoria, do registro do G0 e da autorização própria da parte remota (D-040). O resultado remoto é registrado depois, em outro documento e outra rodada. O mandato 07 corrigiu a conferência da conta e do UUID, a reconfirmação do alvo e a prova do Time Travel, apontadas na auditoria da rodada 037 (seção 17).

## 1. Resultado

- **Correções do mandato 07 (seção 17).** A conta, o nome e o UUID são comparados na saída original do Wrangler, em memória, e só o que é gravado sai sem identificadores, inclusive o UUID do `d1 create`. Antes de escrever, restaurar ou excluir, cada etapa reconfirma a conta, o nome e o UUID, também na retomada por `-Etapas`. A restauração só roda depois de uma consulta confirmar a mudança de controle, e a limpeza só passa com a exclusão confirmada e uma nova listagem válida. A matriz falha com saída vazia, registro obrigatório ausente ou alvo não reconfirmado. Os controles com um Wrangler falso, sem rede, passaram 32 de 32.
- **O roteiro roda inteiro no modo local.** `prova_remota.ps1 -Modo Local` passou pelas dez etapas no PowerShell 7.7.0 (Linux), com o D1 local do Wrangler 4.162.0, e a matriz de evidências deu **55 de 55 itens** (seção 12). O modo local exercita os mesmos comandos, na mesma ordem, com `--local` no lugar de `--remote`. O que só existe no remoto (Time Travel, conta, CPU na Cloudflare, limite de consultas por invocação) aparece como item "só local" ou fica para a execução do responsável.
- **As três correções pedidas na auditoria do mandato 05 estão feitas e testadas** (seção 3). A matriz termina com código 1 quando algum item falha. Os avisos do Node e do Wrangler ficam separados do erro de SQL, e o log bruto é preservado. O C9 é julgado pelo efeito esperado em cada motor. O controle de falha da matriz passou 10 de 10, com os códigos `[0,1,1,1,1,1,1,1,1,1]`.
- **O G0 não está registrado no `Contexto/`.** O roteiro para na parada 0 sem o registro dele e sem a palavra de autorização (seção 4).
- **Recursos remotos.** São três: R1, o D1 descartável; R2, a sessão remota do Wrangler, um Worker de proxy temporário que o próprio Wrangler cria e encerra nas etapas pelo binding; e R3, opcional, um Worker temporário de medição, para a CPU (RI-17) e o limite por invocação (H-P1-08). Cada um tem parada própria (seção 5).
- **Achado da recuperação: a exportação do D1 não recarrega num D1 vazio depois de uma reconstrução de tabela.** O `d1 export` segue a ordem de criação das tabelas. Depois da reconstrução de `gh_grupos`, aplicada como migration no padrão do C8d, a tabela mãe recriada vem no arquivo depois das filhas que a referenciam. O D1 mantém as chaves estrangeiras ligadas, e o `d1 execute --file` recusa o `INSERT` na filha com `no such table: main.gh_grupos`. A mesma cópia, com as instruções reordenadas (todas as tabelas, depois os dados, depois índices, gatilhos e visões), carrega e fica igual ao ponto escolhido. Isso entra no procedimento de cópia fora da Cloudflare (DP-25, seção 9).
- **Achado do volume, preliminar.** Os volumes de linhas do cenário base do segundo parecer, aplicados ao DDL real, dão **756 MB em 10 anos** (529 MB com páginas cheias e 756 MB com 70% de ocupação). Isso fica acima da metade do limite do Free, que é o critério de aceite (MODELO_LOGICO, seção 7), e o valor medido em 11/11/2026 tinha sido de 183 MB. A diferença vem do DDL real: chaves UUID em texto, 196 índices e o selo por evento. É uma projeção local com volumes de hipótese, e a calibração contra o tamanho real do banco fica para a etapa remota. Se ela se confirmar, a decisão volta ao responsável antes do P2 (seção 8.3).

## 2. Versões e ponto de partida

| Item | Valor |
|---|---|
| Ponto de partida | `e50aa5b3997189763cf2b1f539dc5dae7a4af356` (PR #19); a árvore de `docs/banco` usada nas provas continua sendo a de `743a406c311c65c085fc40d0fd51a9bc8f36ff15`, extraída por `git archive` |
| SHA testado no mandato 07 | `10d3ab73b8de68b1a2bff601bfe51409863ab704` (correções em `0341563` e `10d3ab7`); o mandato 06 tinha testado `4c57bf3` |
| SHA final | na descrição do PR e nas rodadas 036 e 038 do `Contexto/` |
| Wrangler | 4.162.0, a mesma versão do mandato 05, com o Miniflare 5.20261113.0-beta e o workerd 1.20261113.1; o roteiro recusa outra versão |
| Node.js | 22.13 ou mais novo; testado com v22.23.4 (linux-x64) |
| PowerShell | testado no PowerShell 7.7.0 (pwsh, linux-x64). Foi escrito para o Windows PowerShell 5.1 também (sem `??`, sem operador ternário, sem `&&`; arquivo em UTF-8 com BOM), mas não foi testado nele nem no Windows. No PowerShell 7, a telemetria e a busca de atualização se desligam pelas variáveis oficiais `POWERSHELL_TELEMETRY_OPTOUT=1` e `POWERSHELL_UPDATECHECK=Off`, definidas antes de abrir o `pwsh`; foram usadas nos testes |
| `ddl.mjs` | sha256 `4c4585b1f38d5c9ee64d5f05592f883ad1477bb25fd313e90a9c85bb3137e22c` |
| Evidências do teste local | [`p1-remoto/saidas-teste-local/`](p1-remoto/saidas-teste-local/), com `matriz_remota.jsonl`, os brutos de cada chamada e `SHA256SUMS`, gravados pelo roteiro no SHA testado (`head_do_roteiro` em `00-preparar.jsonl`); `console-pwsh.txt` é a saída do console, com os caminhos trocados, fora do `SHA256SUMS` |
| Evidências dos controles com o Wrangler falso | [`p1-remoto/saidas-controle-remoto/`](p1-remoto/saidas-controle-remoto/) (seção 17.6) |
| Evidências do ensaio local refeito | [`p1-local/saidas/`](p1-local/saidas/), com `controle_matriz.jsonl`, `brutos/` e `SHA256SUMS` |

## 3. As três correções do ensaio local

### 3.1 Código de saída da matriz

O `matriz.mjs` imprime a matriz inteira e termina com `process.exitCode = 1` quando algum item falha. Se faltar um arquivo de saída, ou se uma saída estiver incompleta, a avaliação não morre no meio: um tratador imprime os itens já avaliados, um item falho "Matriz: avaliação completa das saídas" e o resumo, e termina com código 1. O `reproduzir.sh` guarda o código da matriz, grava as somas mesmo com falha e devolve código diferente de zero se a matriz ou o controle falharem. A `matriz_remota.mjs` segue a mesma regra.

### 3.2 Avisos de runtime e erro de SQL

O [`mensagens.mjs`](p1-local/mensagens.mjs) separa o stderr de cada chamada do Wrangler em duas listas:

- **`avisos_runtime`** fica com as linhas `(node:N) …`, a linha `(Use \`node --trace-warnings …\`)`, as linhas `at …` que vêm logo depois e o aviso "Proxy environment variables detected", com os códigos encontrados (`UNDICI-EHPA`, `PROXY`).
- **`erros`** fica com todo o resto, até 12 linhas.

Quando a chamada falha, o `erroSql()` escolhe o erro que explica a falha, nesta ordem:

1. a causa que o workerd põe em `dbErrorMessage(…) = …`;
2. uma linha `✘ [ERROR]` com sinal de SQL (`SQLITE_`, `constraint failed`, `no such`, `syntax error` e afins);
3. qualquer linha com sinal de SQL;
4. a primeira linha `✘ [ERROR]`.

O resultado vai em `erro_sql`, com a linha do Wrangler em `erro_wrangler` e a regra usada em `origem`. O stdout e o stderr brutos de cada chamada ficam em `brutos/NNN-<projeto>-<comando>.stdout.txt` e `.stderr.txt`, com os caminhos locais trocados por `<trabalho>` e `<ferramentas>`. O `comparar.mjs` trata `avisos_runtime` como campo volátil, porque ele depende do proxy da máquina.

Erros de SQL selecionados na reexecução (de `matriz.jsonl` e do caso "saídas intactas" de `controle_matriz.jsonl`):

| Passo | `erro_sql` |
|---|---|
| `0043` (falha na última instrução) | `CHECK constraint failed: natureza IN ('CRIACAO', …): SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_CHECK)` |
| `0042-com-begin` | `To execute a transaction, please use the state.storage.transaction() or state.storage.transactionSync() APIs instead of the SQL BEGIN TRANSACTION or SAVEPOINT statements. …` |
| `0042-sem-defer` | `FOREIGN KEY constraint failed: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_FOREIGNKEY)` |
| `0042-receita-comum` | `FOREIGN KEY constraint failed: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_FOREIGNKEY)`; a linha do Wrangler diz só "internal error", e o `erroSql()` tira a causa do `dbErrorMessage` |
| execução manual da `0050` | `UNIQUE constraint failed: sis_migracoes_registro.nome: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_PRIMARYKEY)` |

A matriz exige o código de cada um (`SQLITE_CONSTRAINT_CHECK`, `BEGIN TRANSACTION or SAVEPOINT`, `SQLITE_CONSTRAINT_FOREIGNKEY` e `UNIQUE constraint failed: sis_migracoes_registro.nome`), e não apenas um código de saída diferente de zero.

### 3.3 O C9 pelo efeito esperado em cada motor

O item do C9 deixou de comparar um motor com o outro. A matriz agora exige, em cada motor, quatro coisas: a receita foi recusada, com erro não vazio; o esquema ficou igual ao de antes; o `foreign_key_check` deu 0; e nenhuma tabela intermediária `gh_grupos_nova` sobrou. Na reexecução, o SQLite e o D1 local deram `{"recusada":true,"esquema_preservado":true,"violacoes_fk":0,"tabela_intermediaria":0}`. As mensagens continuam diferentes ("FOREIGN KEY constraint failed" no SQLite e "internal error; reference = …" no D1 local), e a matriz as mostra sem julgá-las.

### 3.4 Controle de falha da matriz

O [`controle_matriz.mjs`](p1-local/controle_matriz.mjs) copia as saídas, estraga cada cópia de um jeito e roda a matriz nela. Ele confere o código de saída e o item que tem de falhar:

| Caso | Código esperado | Código obtido |
|---|---|---|
| saídas intactas | 0 | 0 |
| rota A: `migrations apply` com falha | 1 | 1 |
| C9 no D1: esquema mudou | 1 | 1 |
| C9 no SQLite: receita não recusada | 1 | 1 |
| C9 no D1: tabela intermediária sobrando | 1 | 1 |
| C9 no D1: violação de chave estrangeira | 1 | 1 |
| `0043`: `erro_sql` trocado pelo aviso `UNDICI-EHPA` | 1 | 1 |
| `0042-receita-comum`: só "internal error" | 1 | 1 |
| DN-2 e DN-3: SQLite diferente do D1 | 1 | 1 |
| `migracoes_cli.jsonl` ausente | 1 | 1 |

O resumo dá `{"casos":10,"passaram":10,"codigos":[0,1,1,1,1,1,1,1,1,1],"passou":true}`. O `reproduzir.sh` roda o controle como passo 9, e o resultado fica em `p1-local/saidas/controle_matriz.jsonl`.

### 3.5 O ensaio local refeito

O `reproduzir.sh` rodou num checkout limpo, com o resultado `{"itens":41,"ok":41,"falhos":[]}` e o controle 10 de 10. Comparadas com as saídas registradas do mandato 05 pelo `comparar.mjs`, 8 de 11 arquivos ficaram iguais. Duas execuções seguidas, num checkout limpo, deram as 12 saídas iguais entre si, já contando o `controle_matriz.jsonl` novo. As diferenças são as esperadas: o critério do C9 (seção 3.3); o `erro_sql` sem o prefixo `✘ [ERROR]` (seção 3.2); o campo novo `avisos_runtime`; e o `lib_sha256` da ferramenta montada, porque o `montar_lib.mjs` agora exporta também `CONSULTAS` e `GUARDAS`, usadas nas medições. As saídas novas substituem as antigas em `p1-local/saidas/`.

## 4. Antes de começar: G0, conta e banco

**G0.** O PLANO_IMPLEMENTACAO, seção 11, pede o G0 (ciência da chefia e regras da conta) antes do primeiro recurso remoto. O `Contexto/` não tem esse registro: nem o ATUAL.md, nem as decisões, nem as rodadas até a 035. Por isso o modo remoto começa pela **parada 0**: o roteiro não roda sem `-G0 '<registro do G0>'`, que é o texto ou a referência do registro, e sem que o responsável digite `AUTORIZADO`. O roteiro não confere o conteúdo do G0. Ele só impede que a parte remota comece sem que alguém o informe.

**Conta.** O Account ID entra por parâmetro (`-ContaEsperada`) e pela variável `CLOUDFLARE_ACCOUNT_ID` da sessão do responsável. Não fica no Git, e as saídas o trocam por `<conta>`. No preflight, o `wrangler whoami --json` mostra as contas visíveis só no console. O roteiro para se a conta esperada não aparecer, se houver mais de uma conta visível sem `CLOUDFLARE_ACCOUNT_ID` igual à esperada, ou se a variável apontar para outra conta. Depois, o responsável digita os seis últimos caracteres da conta. A comparação usa a saída original do `whoami`, em memória, e falha de comando ou saída sem JSON também param o roteiro (seção 17.2).

**Banco proposto.** O nome padrão é `gradip-ensaio-p1-descartavel`, que pode ser trocado por `-NomeBanco`. A localização é a padrão da Cloudflare, ou a de `-Localizacao`. Ele recebe só dados fictícios e é excluído na etapa `limpeza`. O ID é lido da saída original do `d1 create` e conferido pelo `d1 list` e pelo `d1 info`. Daí em diante, conta, nome e ID formam o alvo da prova, reconfirmado antes de cada operação que escreve, restaura ou exclui (seção 17.3). Ele fica só em `prova.json`, na pasta de trabalho, e as saídas o trocam por `<id-do-banco>`. Se já existir um banco com o nome proposto, o preflight para, e o responsável escolhe outro nome ou informa `-IdBanco` para usar o existente.

**Recursos remotos.**

| Recurso | O que é | Quando | Como some |
|---|---|---|---|
| R1 | o D1 descartável | criado na etapa `criar` | etapa `limpeza` (`wrangler d1 delete`), separada da prova |
| R2 | a sessão remota do Wrangler: o `getPlatformProxy` com `"remote": true` no binding cria um Worker de proxy temporário, de nome aleatório, para o binding do processo Node falar com o D1 remoto | etapas `binding`, `medicoes` e `recuperacao` (selo) | o próprio Wrangler encerra no fim de cada processo; o roteiro não o publica nem o nomeia |
| R3 | opcional: um Worker temporário de medição, `gradip-ensaio-p1-medicao-xxxxxx` em `workers.dev`, ligado só ao D1 descartável, com uma chave aleatória por publicação | etapa `worker`, só com `-AutorizarWorker` | `wrangler delete` no fim da etapa, mesmo em caso de falha |

O R2 e o R3 são recursos adicionais, além do banco. O R2 é necessário para rodar os cenários C1 a C13, a DN-2 e a DN-3 e as medições pelo binding contra o banco remoto. Sem ele, a prova remota se limita à rota da CLI (etapas `migracoes`, `controles` e `recuperacao` sem o selo). O R3 é a única forma de medir a CPU de um Worker na Cloudflare e o limite de consultas por invocação. Sem ele, esses dois itens ficam sem medição remota.

## 5. Paradas

Cada parada mostra o que vai acontecer e exige que o responsável digite um texto exato. Qualquer outra resposta encerra o roteiro sem fazer nada naquela etapa. No modo local, `-Automatico` confirma as paradas sozinho; no remoto, o roteiro recusa `-Automatico`.

| Parada | Antes de | Texto a digitar |
|---|---|---|
| 0 | qualquer recurso remoto | `AUTORIZADO` (e `-G0` informado) |
| conta | criar o banco, depois do preflight | os 6 últimos caracteres do Account ID |
| criar | `wrangler d1 create` | `CRIAR <nome>` |
| migrations | `migrations apply` das 18 | `<nome> <8 primeiros caracteres do ID>` |
| sessão | abrir o R2 (binding) | `SESSAO` |
| controles | carregar os dados fictícios e aplicar as migrations de controle 0041 a 0050 | `<nome> <8 primeiros do ID>` |
| recuperação | selar, marcar o ponto e restaurar pelo Time Travel | `RESTAURAR <nome> <8 primeiros do ID>` |
| worker | publicar o R3 | `WORKER` (e `-AutorizarWorker`) |
| limpeza | `wrangler d1 delete` | `EXCLUIR <nome> <ID completo>` |

A etapa também para sozinha, com código 3 e o motivo na última linha da saída, quando uma conferência não bate. Isso acontece, por exemplo, com outra versão do Wrangler, uma conta não visível, um ID que não confere, um `migrations apply` com falha ou uma exportação que não carrega. Nesse caso o roteiro não segue para a próxima etapa.

**Reconfirmação do alvo.** Além das paradas, antes de cada operação que escreve, restaura ou exclui, a etapa confere de novo a conta, o nome e o UUID na Cloudflare, e para sem fazer a operação se algo não conferir (seção 17.3).

## 6. Etapas, CLI e binding

O [`prova_remota.ps1`](p1-remoto/prova_remota.ps1) chama, para cada etapa, `node etapa.mjs <etapa> <prova.json>`. O [`etapa.mjs`](p1-remoto/etapa.mjs) chama o Wrangler por lista de argumentos, sem shell, e grava uma linha JSON por passo em `<saídas>/NN-<etapa>.jsonl`. O stdout e o stderr de cada chamada vão para `<saídas>/brutos/`. As provas separam duas rotas:

- **CLI:** `wrangler d1 migrations apply|list`, `d1 execute --file|--command`, `d1 export`, `d1 time-travel`, `d1 info|create|delete`. No remoto, o `migrations apply` manda o texto de cada migration num pedido `query` da API. O `d1 execute --remote --file` usa o caminho de importação do Wrangler, que sobe o arquivo e o executa.
- **Binding:** `env.DB.prepare/batch` num processo Node, pelo `getPlatformProxy`. No remoto, passa pelo R2. Na etapa `binding`, o código do Worker do relógio (`relogio_worker.js`) roda nesse mesmo processo, com o binding do proxy. Dentro de um Worker na Cloudflare, só na etapa `worker` (R3).

| Etapa | Rota | O que faz | Portões | Saída |
|---|---|---|---|---|
| `preparar` | local | confere o Wrangler 4.162.0; extrai `docs/banco` de `743a406` por `git archive` (com `core.autocrlf=false`, para o sha256 conferir no Windows); monta a ferramenta; gera as migrations das formas A e B, as variantes de controle e os dados fictícios | — | `00-preparar.jsonl` |
| `preflight` | CLI | `whoami --json` e `d1 list --json`; nada é criado | parada 0 e conta | `01-preflight.jsonl` |
| `criar` | CLI | `d1 create`, rodado numa pasta sem configuração, para o Wrangler não oferecer mudar arquivo; depois `d1 info --json` | — | `02-criar.jsonl` |
| `migracoes` | CLI | `migrations apply` dos 18 arquivos da forma pedida; exportação; comparação do esquema com o da ferramenta e com o do ensaio local (`p1-local/saidas/migracoes_cli.jsonl`) | CL-2, H-P1-03, G-D1-03 | `03-migracoes.jsonl` |
| `binding` | binding (R2) | foto do banco; C1 a C13 e H-P1-04 (`cenarios_d1.mjs`), DN-2 e DN-3 (`recusa_no_lote.mjs`) e o relógio (`relogio.mjs`); volta do banco à foto; exportação | G-D1-01, G-D1-03, H-P1-01, H-P1-02, H-P1-04, DN-2, DN-3 | `04-binding.jsonl`, `04a`, `04b`, `04c` |
| `controles` | CLI | carga dos dados fictícios; `0041`; os três controles da `0042`; a reconstrução da `0042`; a `0043` que falha na última instrução; reaplicação; `0050` antes de `0045`; execução manual de migration aplicada; arquivo alterado depois de aplicado | G-D1-02, H-P1-05, H-P1-06, ordem de aplicação | `05-controles.jsonl` |
| `medicoes` | binding (R2) e CLI | latência, `rows_read` das 13 consultas e das 2 guardas, batch de 60 instruções, tamanho do banco, tempo da exportação e projeção de 10 anos | H-P1-07 | `06-medicoes.jsonl`, `06b-volume.jsonl` |
| `recuperacao` | binding (selo) e CLI | selo de ensaio; exportação do ponto; cópia carregada num D1 local vazio; no remoto, bookmark, mudança conferida por consulta, reconfirmação do alvo, restauração ao ponto e conferências | H-P1-09, DP-25 | `07-recuperacao.jsonl` |
| `worker` | Worker (R3) | operações pesadas, limite por invocação e CPU pelo `wrangler tail` | RI-17, H-P1-07, H-P1-08 | `09-worker.jsonl` |
| `limpeza` | CLI | reconfirmação do alvo, `d1 delete` e uma nova `d1 list --json`, que tem de ser válida e sem o banco | encerramento | `08-limpeza.jsonl` |

**Um banco só.** No ensaio local, cada cenário rodava numa cópia nova da pasta do banco. No remoto não há cópia de pasta, e recriar o banco a cada cenário gastaria a cota de escrita: cerca de 2 mil linhas escritas por recriação, vezes 71 cenários. Por isso, com `ENSAIO_BANCO_UNICO`, o [`d1_sincrono.mjs`](p1-local/d1_sincrono.mjs) usa um banco só e o devolve, entre um cenário e outro, ao retrato tirado depois das migrations. Ele reescreve só as tabelas que mudaram, com as linhas e o `rowid` originais, e derruba e recria os gatilhos. Quando um objeto do esquema muda, refaz o esquema inteiro na ordem de criação. Depois de cada volta, confere o retrato e, se sobrar diferença, refaz tudo. No modo local, com essa reinicialização, os C1 a C13 deram os mesmos 50 de 51 e as DN os mesmos 8 casos do ensaio por cópia, e o banco voltou igual à foto ao fim da etapa.

## 7. A forma do DDL e o registro das migrations

O roteiro aplica por padrão a **forma A**: os 18 arquivos da proposta como estão, com os 198 comentários depois do `;`. É ela que responde à CL-2 na rota remota, porque o `migrations apply --remote` manda o texto inteiro para a API, e esse caminho não foi testado no local (P1.md, seção 9). Efeito no registro: a forma A não grava `sis_migracoes_registro`. As 18 ficam só em `d1_migrations`, e o registro do ensaio, com o checksum de cada corpo, vale a partir da `0041`. A conferência do passo 5 leva isso em conta (`ok_considerada_a_forma`).

Se a forma A falhar no remoto, o roteiro para na etapa `migracoes`, com o `erro_sql` e a quantidade de migrations aplicadas. O responsável então exclui o banco (etapa `limpeza`), recomeça com `-Forma B` (os comentários reposicionados e as 18 gravadas também em `sis_migracoes_registro`) e registra a falha da forma A como o resultado da CL-2 na rota remota. As duas formas têm o mesmo SQL executável, conferido instrução a instrução no `equivalencia.json`.

## 8. Medições e limites

### 8.1 Tempo decorrido e CPU

| Medida | Onde se mede | O que é |
|---|---|---|
| `decorrido_ms` | no processo Node do roteiro, em volta de cada chamada do binding | ida e volta: rede, o Worker de proxy do R2, a fila do D1 e o SQL; no remoto, inclui o caminho da máquina do responsável até a Cloudflare |
| `meta.duration`, `meta.timings.sql_duration_ms` | resposta do D1, por instrução | tempo de SQL no D1 |
| `meta.rows_read`, `meta.rows_written` | resposta do D1, por instrução | o que conta na cota diária |
| `decorrido_no_worker_ms` | dentro do Worker (R3) | **não é CPU**: dentro de um Worker, `Date.now()` só avança quando há E/S, então o tempo de computação pura aparece como zero |
| CPU | registro de cada invocação na Cloudflare: `wrangler tail --format json` e o painel do Worker | a única medida de CPU válida para o limite de 10 ms do Free (RI-17) |

O registro do `tail` não documenta o nome do campo da CPU. O `worker.mjs` grava a lista de campos dos eventos e procura `cpuTime`. Se o campo não vier, a execução de novo com `-PausaWorker 600` mantém o Worker no ar por dez minutos, para o responsável ler a CPU no painel (Workers e Pages, depois o Worker, depois Métricas) antes de ele ser apagado.

**Operações do R3** ([`worker_medicao.js`](p1-remoto/worker_medicao.js)):

- `sondas`: o relógio medido de dentro de um Worker na Cloudflare, com 2 mil linhas.
- `limite`, em duas invocações: 60 consultas avulsas numa, e as mesmas 60 num só `batch` na outra. Ficam separadas porque, depois de estourar o limite com as avulsas, o `batch` da mesma invocação também seria recusado.
- `importacao`: 3.000 disciplinas e 30 currículos, em lotes de 500 e num lote só de 3.000, o tamanho máximo do RI-17.
- `selo`: o SHA-256 encadeado de 2 mil e de 20 mil eventos.

O envio da grade e um lote da migração, também citados no RI-17, não têm operação definida antes do P2, e ficam sem medida nesta prova.

### 8.2 Latência e linhas lidas

O [`medicoes.mjs`](p1-remoto/medicoes.mjs) mede três coisas: o batch mínimo, de uma instrução; o batch típico, a unidade de trabalho `TRT.PEDIDO.CONCLUIR` da ferramenta com 8 instruções, uma vez com SUCESSO e depois com CONFLITO; e o `meta.rows_read` de cada uma das 13 consultas frequentes e das duas guardas de escrita (`CONSULTAS` e `GUARDAS` da ferramenta). São 20 repetições, ou o número de `-Repeticoes`. No teste local, o batch mínimo teve mediana de 6 ms e o típico de 59 ms. As consultas leram de 0 a 2 linhas, e as guardas 14 e 7. Esses tempos são do D1 local, só para conferir o método. O resultado que vale é o remoto, e o plano não fixa aceite de latência.

### 8.3 Volume em 10 anos

O [`volume.mjs`](p1-remoto/volume.mjs) monta o banco da ferramenta com os dados fictícios e as escritas do H-P1-04, e um selo de ensaio por evento. Pelo `dbstat`, mede os bytes de cada linha nas tabelas que mais crescem, somando a tabela e os índices: carga útil mais 7 bytes por célula de tabela e 4 por célula de índice. Depois divide pelo fator de ocupação das páginas (0,7) e multiplica pelos volumes do [`volumes_hipotese.json`](p1-remoto/volumes_hipotese.json). Os volumes são o cenário base do segundo parecer (5.000 pessoas, 20.000 pedidos, 80.000 eventos, 400.000 registros de auditoria e 60.000 tarefas em dez anos). Três proporções são do ensaio e estão marcadas como hipótese: uma linha de `aud_alteracoes`, uma de `aud_selos` e uma de `int_mensagens` por evento ou tarefa.

Resultado local, em bytes úteis e com 70% de ocupação:

| Tabela | Linhas por ano | Bytes úteis por linha | Bytes por linha (0,7) | MB em 10 anos |
|---|---|---|---|---|
| `pes_pessoas` | 500 | 226 | 323 | 1,6 |
| `sol_solicitacoes` | 2.000 | 565 | 808 | 16,2 |
| `sol_textos_restritos` | — | sem linha de amostra | — | fora da soma |
| `sol_eventos` | 8.000 | 344 | 491 | 39,3 |
| `aud_eventos` | 40.000 | 621 | 887 | 354,9 |
| `aud_alteracoes` | 40.000 | 176 | 251 | 100,6 |
| `aud_selos` | 40.000 | 316 | 451 | 180,4 |
| `int_tarefas` | 6.000 | 460 | 657 | 39,4 |
| `int_mensagens` | 6.000 | 277 | 396 | 23,7 |

O total é **756 MB** em 10 anos, ou 529 MB com páginas cheias. O cenário 10x dá 7,6 GB. `sol_textos_restritos` ficou de fora porque os dados fictícios não têm linha nela. O "todo o resto" do parecer (32,5 MB) também não está na soma. As tabelas de auditoria pesam mais do que no esquema simplificado do parecer: `aud_eventos` tem 8 índices e seis colunas UUID em texto, e o selo de ensaio tem três hashes de 64 caracteres por evento. O critério do plano (abaixo de metade do limite do Free) **não é atendido** com esses volumes, nem com páginas cheias. Cabem três ressalvas:

- as amostras têm de 1 a 4 linhas por tabela;
- o fator 0,7 é uma suposição;
- o formato do selo ainda depende da DP-09.

A etapa `medicoes` remota registra o `database_size` do `d1 info` e o tamanho do mesmo estado no SQLite local, o que calibra o método. Retenção (tarefas concluídas e auditoria antiga fora do banco), selo por lote em vez de por evento e o plano Paid são as alternativas que o parecer já apontava (DP-16). A decisão é do responsável.

O pico diário de linhas lidas, com as frequências de hipótese do mesmo arquivo e os `rows_read` medidos, foi de 143 mil linhas, abaixo de metade dos 5 milhões do Free.

### 8.4 Limites, conferidos em 16/11/2026 (H-P1-10)

Páginas oficiais lidas em 16/11/2026: [D1 Limits](https://developers.cloudflare.com/d1/platform/limits/) (atualizada em 30/10/2026), [D1 Pricing](https://developers.cloudflare.com/d1/platform/pricing/) (30/10/2026), [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) (06/11/2026), [Wrangler commands](https://developers.cloudflare.com/d1/wrangler-commands/) e [D1 Result](https://developers.cloudflare.com/d1/worker-api/return-object/) (21/04/2026), e [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/).

| Limite | Free | Paid | Em 12/11/2026 (INTEGRIDADE_E_CONCORRENCIA, seção 10) |
|---|---|---|---|
| Bancos por conta | 10 | 1.000.000 (100 mil incluídos) | não constava |
| Tamanho do banco | 500 MB | 10 GB | igual |
| Armazenamento por conta | 5 GB | 1 TB | não constava |
| Consultas por invocação do Worker | 50 | 1.000 | igual; a página diz que um `batch()` conta como uma consulta e que os limites de cada instrução continuam valendo (H-P1-08) |
| Parâmetros por consulta | 100 | 100 | igual |
| Linha ou texto | 2 MB | 2 MB | igual |
| Instrução SQL | 100 KB | 100 KB | igual |
| Colunas por tabela | 100 | 100 | igual |
| Argumentos de função | 32 | 32 | não constava |
| Padrão de LIKE ou GLOB | 50 bytes | 50 bytes | igual |
| Duração de consulta (vale para o batch inteiro) | 30 s | 30 s | igual |
| Resultado de uma consulta | 50 MB, desde 04/11/2026; não vale para importação e exportação pela API | 50 MB | **novo** |
| Linhas lidas por dia | 5 milhões | por uso | igual; zera às 00:00 UTC |
| Linhas escritas por dia | 100 mil | por uso | igual; índices contam |
| Time Travel | 7 dias | 30 dias | igual |
| Restaurações pelo Time Travel | 10 a cada 10 minutos, por banco | a página não separa por plano | não constava |
| CPU por requisição do Worker | 10 ms | 30 s por padrão, até 5 min | igual |

O limite novo de resultado (50 MB) não afeta o desenho: as listas são paginadas por chave. A memória do Worker, o `waitUntil` e a localização dos dados não foram reconferidos nesta rodada e continuam como em 12/11/2026. A tabela da INTEGRIDADE_E_CONCORRENCIA, seção 10, é atualizada no P1 remoto, com o resultado do H-P1-08 medido.

## 9. Recuperação (H-P1-09)

Na ordem da etapa `recuperacao`:

1. **Selo de ensaio.** O [`selo.mjs`](p1-remoto/selo.mjs) grava, em `aud_selos`, o hash encadeado de cada evento de `aud_eventos` ainda sem selo, no formato `aud-selo/0`. O formato definitivo `aud-selo/1` depende da DP-09 e ainda não existe.
2. **Ponto escolhido.** É a exportação do banco logo depois do selo (`wrangler d1 export`).
3. **Cópia fora da Cloudflare (DP-25).** O arquivo exportado é carregado inteiro num D1 local vazio, numa pasta própria e com um ID fictício, pelo `d1 execute --local --file`. Depois é exportado de novo e comparado com o ponto pelo retrato. Se a carga do arquivo como sai falhar, o roteiro registra o erro e tenta de novo com as instruções reordenadas: o `PRAGMA`, todas as `CREATE TABLE`, os `INSERT` e `DELETE`, e por fim índices, gatilhos e visões, na ordem original de cada grupo.
4. **Só no remoto:** `d1 time-travel info --json`, que dá o bookmark do ponto; uma mudança depois dele (uma tabela `ens_depois_do_ponto` com uma linha), conferida por `SELECT count(*)` antes da restauração, porque sem ela a etapa para sem restaurar; a reconfirmação do alvo; `d1 time-travel restore --bookmark <ponto> --json`, que não pede confirmação com `--json` e devolve o bookmark de desfazer; a exportação depois da restauração, comparada com o ponto; e a conferência do selo.

**Alcance de cada conferência.** O binding recusa `integrity_check` (SQLITE_AUTH, P1.md, seção 6), então a integridade é conferida na cópia exportada:

| Conferência | Onde | O que garante | O que não garante |
|---|---|---|---|
| `integrity_check` da cópia | SQLite em memória, carregado com o arquivo exportado | o conteúdo lógico exportado é coerente: tipos, `CHECK` e `NOT NULL` aceitos na carga, unicidade ao recriar os índices, índices coerentes com as tabelas | as páginas do arquivo remoto, que a exportação não lê |
| `foreign_key_check` da cópia | o mesmo SQLite, depois da carga | nenhuma referência órfã no conteúdo exportado | — |
| `foreign_key_check` e `quick_check` pelo binding | o banco remoto | as referências e uma checagem parcial do arquivo, no próprio banco | o `quick_check` não confere índices contra tabelas |
| retrato igual ao ponto | comparação dos retratos (esquema, linhas por tabela, sha256 do conteúdo, `d1_migrations` e registro) | a restauração voltou exatamente ao ponto, e a mudança feita depois sumiu | — |
| selo | `selo.mjs conferir`, pelo binding | a cadeia de hashes refeita a partir dos eventos bate com a gravada | o formato definitivo (DP-09) |
| cópia carregada num D1 local vazio | `d1 execute --local --file` e reexportação, como sai e reordenada | a exportação serve de cópia fora da Cloudflare e volta a um D1 igual ao ponto | o tempo de uma restauração de produção; a carga num D1 remoto novo, que criaria outro recurso |

**Ordem da exportação.** O `d1 export` grava as tabelas na ordem de criação, cada uma seguida das suas linhas, e começa com `PRAGMA defer_foreign_keys=TRUE`. Depois de uma reconstrução de tabela (cria a nova, copia, apaga a antiga, renomeia), a tabela mãe passa a vir depois das filhas. O `defer_foreign_keys` adia a checagem das linhas, mas não resolve uma tabela mãe que ainda não existe: com as chaves ligadas, o `INSERT` na filha falha com `no such table`. No D1 as chaves não se desligam (o `PRAGMA foreign_keys = OFF` não tem efeito, P1.md, seção 6), então a exportação, como sai, não recarrega num D1 vazio. No teste local, a carga parou em `no such table: main.gh_grupos` (`07-recuperacao.jsonl`, `como_sai`). Reordenada, ela carrega e fica igual ao ponto (`reordenada`). Num SQLite comum, a carga funciona com as chaves desligadas (`enableForeignKeyConstraints: false`) e o `foreign_key_check` feito depois, que é como o roteiro lê as exportações. Para a DP-25: a cópia fora da Cloudflare é o arquivo do `d1 export`, e a restauração num D1 novo passa pela reordenação, que o P2 precisa transformar em procedimento (e o ensaio do backup, em teste).

## 10. Encerramento

A prova de recuperação e a exclusão do banco são etapas separadas, e a `limpeza` não está entre as etapas padrão. O responsável a roda depois de copiar as evidências, com `-Etapas limpeza`. Ela pede `EXCLUIR <nome> <ID completo>`, reconfirma a conta, o nome e o UUID, roda `wrangler d1 delete --skip-confirmation` e exige uma nova `d1 list --json` válida em que o banco não aparece. Exclusão com falha, listagem inválida ou banco ainda listado fazem a etapa parar com código 3. O R2 some sozinho no fim de cada processo. O R3 é apagado no fim da própria etapa `worker`, mesmo em caso de falha, e o passo `worker-exclusao` registra o resultado. Se algum recurso sobrar, o critério do plano "nenhum recurso remoto sobrando" fica em aberto até o responsável o apagar no painel.

## 11. Comandos para o responsável (PowerShell)

**Pré-requisitos:** Node.js 22.13 ou mais novo, git e tar no PATH (o Windows 10 e o 11 trazem o `tar`), um checkout da branch do PR e o Wrangler autenticado na conta institucional. O roteiro instala o Wrangler em `<Trabalho>\ferramentas` com `-Instalar`; para autenticar com essa mesma versão, use `node C:\ensaio\p1-remoto\ferramentas\node_modules\wrangler\bin\wrangler.js login` depois da instalação, ou um token com permissão de D1 e de Workers na variável `CLOUDFLARE_API_TOKEN` da sessão. O `npx wrangler` sem versão pode baixar outra. As pastas de trabalho e de saídas têm de ficar **fora do repositório**, e o roteiro recusa o contrário.

**1. Teste do roteiro, sem conta (opcional, uns 5 minutos):**

```powershell
cd <checkout>\docs\banco\ensaios\p1-remoto
.\prova_remota.ps1 -Modo Local -Trabalho C:\ensaio\p1-teste -Instalar -Automatico
```

Resultado esperado: a última linha é `{"resumo":{"modo":"local","itens":45,"ok":45,"falhos":[]}}`, com código 0. Se a política de execução bloquear o script, use `powershell -ExecutionPolicy Bypass -File .\prova_remota.ps1 …` só nesta sessão.

**2. Prova remota (depois da auditoria, do G0 e da autorização):**

```powershell
$env:CLOUDFLARE_ACCOUNT_ID = '<Account ID da conta institucional>'
.\prova_remota.ps1 -Modo Remoto -Trabalho C:\ensaio\p1-remoto -Instalar `
  -ContaEsperada $env:CLOUDFLARE_ACCOUNT_ID -G0 '<registro do G0>'
```

O roteiro roda `preparar`, `preflight`, `criar`, `migracoes`, `binding`, `controles`, `medicoes` e `recuperacao`, com as paradas da seção 5. A duração é estimativa: no local foram uns 5 minutos, e no remoto cada chamada pelo R2 leva a ida e volta até a Cloudflare, e a etapa `binding` faz cerca de 4.800 chamadas, então conte com 15 a 40 minutos.

**3. Opcional, com autorização própria, para a CPU e o H-P1-08:**

```powershell
.\prova_remota.ps1 -Modo Remoto -Trabalho C:\ensaio\p1-remoto -ContaEsperada $env:CLOUDFLARE_ACCOUNT_ID `
  -G0 '<registro do G0>' -Etapas worker -AutorizarWorker
# se o tail não trouxer a CPU: acrescente -PausaWorker 600 e leia no painel antes de o Worker ser apagado
```

**4. Encerramento, depois de copiar as evidências:**

```powershell
.\prova_remota.ps1 -Modo Remoto -Trabalho C:\ensaio\p1-remoto -ContaEsperada $env:CLOUDFLARE_ACCOUNT_ID `
  -G0 '<registro do G0>' -Etapas limpeza
```

Rodar com a mesma `-Trabalho` reaproveita o `prova.json` (nome e ID do banco) e acrescenta as saídas da etapa às anteriores. A matriz e o `SHA256SUMS` são refeitos sobre todas.

**Resultados esperados no remoto.** Os itens de portão com `ok: true`, como no teste local. As diferenças conhecidas do D1 local, como o C9 com "internal error" e o `prepare()` com comentário depois do `;`, podem se repetir ou não: a matriz registra o que vier, sem julgar a mensagem. Os itens de medição têm `ok` igual a "medição registrada", e o `aceite` à parte (`null` quando o plano não fixa critério ou quando a decisão é do responsável).

**Tratamento de falhas.**

| Sintoma | O que fazer |
|---|---|
| `PARADA: confirmação não conferiu` | nada foi feito naquela etapa; rode de novo a partir dela com `-Etapas <etapa>,<seguintes>` |
| parada no preflight (conta, banco já existente, ID que não confere) | corrija a conta ou a variável, ou use outro `-NomeBanco`, ou informe `-IdBanco`; nada foi criado |
| `migrations apply da forma A falhou` | é um resultado da CL-2: copie as saídas; rode `-Etapas limpeza`; recomece com `-Forma B` numa `-Trabalho` nova |
| falha no `binding` (rede, sessão remota) | rode de novo `-Etapas binding,controles,medicoes,recuperacao`; a etapa fotografa o banco antes e o devolve à foto no fim; se ela tiver parado no meio, o banco pode ter ficado fora da foto, e o mais seguro é excluir e recomeçar |
| cota diária (`D1_ERROR … limit`) | pare; a cota zera às 00:00 UTC (21h em Brasília); retome no dia seguinte a partir da etapa que falhou |
| restauração do Time Travel com falha | o bookmark de desfazer está em `07-recuperacao.jsonl`; o banco é descartável, então basta excluí-lo |
| `alvo não confirmado antes de …` | nada foi feito naquela operação; confira a `-ContaEsperada`, a `CLOUDFLARE_ACCOUNT_ID` e se a `-Trabalho` é a da criação (o `prova.json` guarda o alvo); não edite o ID à mão |
| `a mudança de controle … nada foi restaurado` | o banco não foi restaurado; copie as saídas, rode `-Etapas limpeza` e registre o resultado |
| `a exclusão não foi confirmada` ou `o banco ainda aparece` | confira no painel se o banco ainda existe; se a exclusão já tiver acontecido, rodar de novo a `limpeza` para na reconfirmação, porque o banco não aparece mais, e isso é esperado |
| item da matriz com `ok: false` | não é motivo para repetir a prova: copie as saídas como estão, que o item é a evidência |

**O que copiar de volta.** A pasta `-Saidas` inteira, que é `C:\ensaio\p1-remoto\saidas` por padrão: os `NN-<etapa>.jsonl`, `brutos/`, `matriz_remota.jsonl` e `SHA256SUMS`. As saídas não levam o ID do banco, o Account ID, e-mails nem caminhos locais, que saem como `<id-do-banco>`, `<conta>`, `<e-mail>`, `<trabalho>` e `<ferramentas>`. Mesmo assim, vale uma busca pelo ID e pela conta antes de publicar: `Select-String -Path C:\ensaio\p1-remoto\saidas\* -Pattern '<8 primeiros do ID>' -SimpleMatch`. **Não copie** o `prova.json` nem a `transcricao-*.txt` da pasta de trabalho, porque eles têm o ID e as contas visíveis. As exportações em `exportacoes/` têm só dados fictícios e não precisam voltar.

## 12. Matriz de evidências (teste local de 16/11/2026, mandato 07)

Gerada pela [`matriz_remota.mjs`](p1-remoto/matriz_remota.mjs) a partir de [`saidas-teste-local/`](p1-remoto/saidas-teste-local/) (`matriz_remota.jsonl`), com todas as etapas, inclusive `worker` e `limpeza`.

| Portão | Critério | Resultado | ok | Aceite | Fonte |
|---|---|---|---|---|---|
| Preparação | Wrangler 4.162.0 real, árvore de docs/banco no SHA de partida, docs/banco sem mudança local | wrangler 4.162.0; node v22.23.4; linux-x64; head 10d3ab7; sem mudança local: true | sim | — | `00-preparar.jsonl, versoes` |
| Preflight | modo local, sem conta | modo local: sem conta, sem token; o banco é o D1 local do Wrangler, com ID fictício | sim | — | `01-preflight.jsonl, conta` |
| Criação | D1 local iniciado | criado: true | sim | — | `02-criar.jsonl, banco` |
| Alvo da prova | conta (só no remoto), nome e UUID reconfirmados na etapa migracoes, antes de escrever, restaurar ou excluir | aplicar as migrations: local, ID fictício | sim | — | `03-migracoes.jsonl, alvo-confirmado` |
| CL-2 / H-P1-03 | os 18 arquivos da forma A aplicados por wrangler d1 migrations apply (local) | status 0; 18 aplicadas | sim | — | `03-migracoes.jsonl, aplicar` |
| CL-2 / H-P1-03 | d1_migrations com os 18 nomes, na ordem dos arquivos | 18 linhas; em ordem: true | sim | — | `03-migracoes.jsonl, retrato` |
| G-D1-03 | os mesmos objetos da ferramenta e do ensaio local (pela exportação) | {"index":196,"table":105,"trigger":8,"view":2}; igual à ferramenta: true; ao ensaio local: true | sim | — | `03-migracoes.jsonl` |
| G-D1-03 | linhas de referência iguais às da ferramenta (valor e tipo) | true | sim | — | `03-migracoes.jsonl` |
| G-D1-03 | integrity_check e foreign_key_check na cópia exportada | integrity_check ok; foreign_key_check 0 | sim | — | `03-migracoes.jsonl, retrato` |
| Registro (forma do DDL) | efeito da forma aplicada no registro das migrations | forma A: 0 linhas em sis_migracoes_registro; a forma A não grava sis_migracoes_registro: as 18 ficam só em d1_migrations; o registro e o checksum valem a partir das 0041 | sim | — | `03-migracoes.jsonl, registro` |
| Alvo da prova | conta (só no remoto), nome e UUID reconfirmados na etapa binding, antes de escrever, restaurar ou excluir | abrir a sessão pelo binding: local, ID fictício | sim | — | `04-binding.jsonl, alvo-confirmado` |
| G-D1-03 / H-P1-04 | C1 a C13 pelo binding com o mesmo resultado do SQLite local (contagem por changes()) | 50 de 51; diferentes: C9 | sim | — | `04a-cenarios.jsonl, resumo_cenarios` |
| G-D1-03 | C9 pelo efeito esperado em cada motor | SQLite {"recusada":true,"esquema_preservado":true,"violacoes_fk":0,"tabela_intermediaria":0}; D1 "internal error; reference = …" {"recusada":true,"esquema_preservado":true,"violacoes_fk":0,"tabela_intermediaria":0} | sim | — | `04a-cenarios.jsonl, C9-detalhe` |
| H-P1-04 | a mesma sequência de escritas grava os mesmos valores com os mesmos tipos | 104 de 104 tabelas | sim | — | `04a-cenarios.jsonl, H-P1-04-gravados` |
| G-D1-01 / H-P1-02 | batch com instrução que falha desfaz as anteriores (C2, C3b, C13f) | C2 true; C3b true; C13f true | sim | — | `04a-cenarios.jsonl` |
| G-D1-01 | guarda, classificação e recusa no estado do batch e no instante da marca (C1, C12, C13) | 24 de 24 | sim | — | `04a-cenarios.jsonl` |
| G-D1-01 | nenhuma marca sobrando ao fim de cada cenário | 71 reinícios; 0 com marca; 0 marcas | sim | — | `04a-cenarios.jsonl, marcas-sobrando` |
| Diferença (CL-2), registro | prepare() com comentário depois do ";" no binding (no local: recusado) | linha: recusado (D1_ERROR: SQL code did not contain a statement.); bloco: recusado (D1_ERROR: SQL code did not contain a statement.) | sim (registro) | — | `04a-cenarios.jsonl, D1-limites-locais` |
| Diferença, registro | o que o binding recusa (no local: BEGIN, SAVEPOINT, sqlite_version(), integrity_check) | begin: recusado (D1_ERROR: To execute a transaction, please use the state.sto); savepoint: recusado (D1_ERROR: To execute a transaction, please use the state.sto); sqlite_version: recusado (D1_ERROR: not authorized to use function: sqlite_version at ); integrity_check: recusado (D1_ERROR: not author… | sim (registro) | — | `04a-cenarios.jsonl, D1-limites-locais` |
| DN-2 / DN-3 | NEGADO e CONFLITO registrados no mesmo batch, iguais ao SQLite, mesmo resultado em um e dois batches | 8 casos; ok: true; SQLite = D1: true; um = dois: true | sim | — | `04b-recusa_no_lote.jsonl` |
| G-D1-01 / H-P1-01 | formato com milissegundos; valor igual dentro de uma instrução; muda entre instruções do batch | 2026-11-16T17:21:22.362Z; mesma instrução: 1/1/1; no batch: 42 ms | sim | — | `04c-relogio.jsonl` |
| G-D1-01 / H-P1-01 | avanço entre batches e diferença para a hora do executor (processo Node local com o binding do getPlatformProxy (não é um Worker na Cloudflare)) | nunca recua: true; menor passo 5 ms; banco entre as horas do executor: true (4 a 9 ms) | sim | — | `04c-relogio.jsonl` |
| G-D1-01 | C13g com o relógio real do banco: SUCESSO e o mesmo instante nas datas gravadas | SUCESSO 2026-11-16T17:21:23.076Z; datas iguais: true | sim | — | `04c-relogio.jsonl, C13g` |
| Banco único | o banco volta ao estado das migrations ao fim da etapa (para os controles) | igual à foto: true | sim | — | `04-binding.jsonl, volta-a-foto` |
| Custo da etapa | linhas lidas e escritas pelo binding (cota diária do Free: 5 milhões lidas, 100 mil escritas) | cenários {"chamadas":4226,"instrucoes":37703,"linhas_lidas":1109349,"linhas_escritas":12107,"duracao_sql_ms":2018}; DN {"chamadas":618,"instrucoes":8236,"linhas_lidas":148709,"linhas_escritas":1988,"duracao_sql_ms":442} | sim (registro) | — | `04-binding.jsonl` |
| Alvo da prova | conta (só no remoto), nome e UUID reconfirmados na etapa controles, antes de escrever, restaurar ou excluir | rodar os controles: local, ID fictício | sim | — | `05-controles.jsonl, alvo-confirmado` |
| G-D1-02 | migration que falha na última instrução deixa o banco como estava | status 1: CHECK constraint failed: natureza IN ('CRIACAO', 'EXPANSAO', 'CONTRACAO', 'RECONSTRUCAO', 'DADOS_REFERENCIA', 'TRANSFORMACAO_DADOS'): SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_CHECK); igual: true; pendente: 0043_ensaio_falha_tardia.sql | sim | — | `05-controles.jsonl, passo 4` |
| G-D1-02 / H-P1-05 | reconstrução de gh_grupos como migration, com defer_foreign_keys: referências preservadas | status 0; fk 0; filhos iguais: true/true; sem departamento_id: true | sim | — | `05-controles.jsonl, 3c` |
| G-D1-02 / H-P1-05 | controle 0042-com-begin: recusado e banco igual | status 1: To execute a transaction, please use the state.storage.transaction() or state.storage.transactionSync() APIs instead of the SQL BEGIN TRANSA (wrangler); igual: true | sim | — | `05-controles.jsonl, 3b` |
| G-D1-02 / H-P1-05 | controle 0042-sem-defer: recusado e banco igual | status 1: FOREIGN KEY constraint failed: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_FOREIGNKEY) (wrangler); igual: true | sim | — | `05-controles.jsonl, 3b` |
| G-D1-02 / H-P1-05 | controle 0042-receita-comum: recusado e banco igual | status 1: FOREIGN KEY constraint failed: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_FOREIGNKEY) (workerd); igual: true | sim | — | `05-controles.jsonl, 3b` |
| Ordem de aplicação / H-P1-06 | migration de número menor, posta depois, aplicada e registrada | 19 0041_pes_nome_social.sql; 20 0042_gh_grupos_sem_departamento.sql; 21 0050_ensaio_ordem_b.sql; 22 0045_ensaio_ordem_a.sql; 0045_ensaio_ordem_a.sql aplicada depois de 0050_ensaio_ordem_b.sql | sim | — | `05-controles.jsonl, passo 5` |
| H-P1-06 | reaplicar não faz nada | nada a aplicar: true; igual: true | sim | — | `05-controles.jsonl, passo 5` |
| H-P1-06 | executar à mão uma migration já aplicada: o registro recusa | UNIQUE constraint failed: sis_migracoes_registro.nome: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_PRIMARYKEY); igual: true | sim | — | `05-controles.jsonl, passo 5` |
| H-P1-06 | arquivo alterado depois de aplicado: o Wrangler não percebe; o checksum detecta | nada a aplicar: true; divergente: 0045_ensaio_ordem_a.sql; restaurado: true | sim | — | `05-controles.jsonl, passo 5` |
| Alvo da prova | conta (só no remoto), nome e UUID reconfirmados na etapa medicoes, antes de escrever, restaurar ou excluir | rodar as medições: local, ID fictício | sim | — | `06-medicoes.jsonl, alvo-confirmado` |
| Medições / H-P1-07 | latência de um batch mínimo e de um batch típico (decorrido neste processo; tempo de SQL do D1) | mínimo: mediana 7 ms, p90 11; típico (8 instruções): mediana 55 ms, p90 60; SQL somado: mediana 1 ms; respostas {"SUCESSO":1,"CONFLITO":19} | sim | do responsável | `06-medicoes.jsonl` |
| Medições / H-P1-07 | meta.rows_read das 13 consultas frequentes | Pedido pelo protocolo: 0; Pedidos de uma pessoa (Meus pedidos): 2; Fila de um tipo e estado: 0; Pessoa pelo Nº USP: 0; Pessoa pelo e-mail: 0; Conta pelo sujeito do Google: 1; Sessão pelo resumo do token: 1; Perfil vigente da pessoa no módulo: 1; Disciplina pelo código: 1; Uma aba da grade: 1; Próxim… | sim | do responsável | `06-medicoes.jsonl` |
| Medições / H-P1-07 | meta.rows_read das guardas de escrita (instrução 2 da unidade de trabalho) | Guarda da escrita TRT.PEDIDO.CONCLUIR (a: guarda 14; total 33 lidas, 3 escritas; Guarda da escrita GH.LINHA.SALVAR, com o: guarda 7; total 29 lidas, 3 escritas | sim | do responsável | `06-medicoes.jsonl` |
| Medições / H-P1-07 | tamanho do banco informado pelo D1 (calibração da projeção) | D1: —; arquivo local: 2674688; exportação 260878 bytes | sim | do responsável | `06-medicoes.jsonl` |
| Medições | tempo da exportação do banco inteiro (wrangler d1 export, decorrido no cliente) | 1834 ms para 260878 bytes e 436 linhas | sim | do responsável | `06-medicoes.jsonl, calibracao-do-volume` |
| Medições / H-P1-07 | projeção de 10 anos com o DDL real (volumes de HIPÓTESE, a validar) | esperado 756.1 MB (páginas cheias: 529.3 MB); 10x 7561.1 MB; metade do Free 250 MB | sim | não (hipótese) | `06b-volume.jsonl` |
| Medições / H-P1-07 | pico estimado de linhas lidas por dia (frequências de HIPÓTESE) | 143000 por dia; metade do limite 2500000 | sim | sim (hipótese) | `06b-volume.jsonl` |
| H-P1-08 (fora do Worker) | um batch de 60 instruções numa chamada do binding | ok, 60 resultados | sim | do responsável | `06-medicoes.jsonl` |
| Alvo da prova | conta (só no remoto), nome e UUID reconfirmados na etapa recuperacao, antes de escrever, restaurar ou excluir | selar e exportar o ponto: local, ID fictício | sim | — | `07-recuperacao.jsonl, alvo-confirmado` |
| H-P1-09 | selo de ensaio (aud-selo/0) gravado antes do ponto escolhido | 2 eventos; selados agora 2 | sim | — | `07-recuperacao.jsonl, selo` |
| H-P1-09 / DP-25 | a exportação, como sai, carregada num D1 local vazio (registro) | falhou: no such table: main.gh_grupos: SQLITE_ERROR | sim (registro) | — | `07-recuperacao.jsonl, copia-fora-da-cloudflare.como_sai` |
| H-P1-09 / DP-25 | cópia exportada restaurada num D1 local vazio, fora da Cloudflare, igual ao ponto escolhido (como sai ou reordenada) | reordenada: tabelas, dados, depois índices, gatilhos e visões: igual ao ponto, integrity ok, fk 0, carga 3432 ms | sim | — | `07-recuperacao.jsonl, copia-fora-da-cloudflare` |
| H-P1-09 (só local) | Time Travel: leitura das saídas de exemplo e do formato --json (o Time Travel não existe no D1 local) | 5 casos; ok: true | sim | — | `07-recuperacao.jsonl, leitura-das-amostras` |
| H-P1-09 (só local) | cópia exportada: integrity_check, foreign_key_check e selo conferido | integrity ok; fk 0; selo ok: true | sim | — | `07-recuperacao.jsonl` |
| Alvo da prova | conta (só no remoto), nome e UUID reconfirmados na etapa limpeza, antes de escrever, restaurar ou excluir | excluir o banco: local, ID fictício | sim | — | `08-limpeza.jsonl, alvo-confirmado` |
| Encerramento | estado do D1 local apagado | apagado: true | sim | — | `08-limpeza.jsonl` |
| Alvo da prova | conta (só no remoto), nome e UUID reconfirmados na etapa worker, antes de escrever, restaurar ou excluir | publicar o Worker de medição: local, ID fictício | sim | — | `09-worker.jsonl, alvo-confirmado` |
| RI-17 / H-P1-07 | operações pesadas no Worker de ensaio (sondas, importação 3.000 + 30 em lotes de 500 e de 3.000, selo de 2 mil e 20 mil eventos) | sondas: concluída (— ms pelo relógio do Worker, que só avança na E/S); importacao/500: concluída (152 ms pelo relógio do Worker, que só avança na E/S); importacao/3000: concluída (118 ms pelo relógio do Worker, que só avança na E/S); selo/2000: concluída (32 ms pelo relógio do Worker, que só avança … | sim | do responsável | `09-worker.jsonl` |
| H-P1-08 | limite por invocação: 60 consultas avulsas numa invocação; as mesmas 60 num só batch, em outra | avulsas: 60 feitas; batch: ok, 60 resultados | sim | do responsável | `09-worker.jsonl` |

Resumo: `{"resumo":{"modo":"local","itens":55,"ok":55,"falhos":[]}}`, com código 0. Os sete itens novos em relação ao mandato 06 são os de "Alvo da prova", um por etapa que escreve, restaura ou exclui. Com as etapas padrão (sem `worker` e `limpeza`), são 50 itens. No modo remoto, os dois itens "só local" dão lugar aos quatro do Time Travel (mudança de controle conferida antes, restauração, igual e sem a mudança, integridade), e a etapa `worker` acrescenta a CPU pelo `tail` e a exclusão do Worker.

## 13. Hipóteses H-P1-01 a H-P1-10

| Hipótese | Item da matriz | Local (este teste) | Falta no remoto |
|---|---|---|---|
| H-P1-01 relógio | G-D1-01 / H-P1-01 (formato, mesma instrução, entre batches, diferença para o executor) | sim, pelo binding num processo Node | o relógio pelo R2 e, com o R3, de dentro de um Worker na Cloudflare |
| H-P1-02 batch que falha | G-D1-01 / H-P1-02 (C2, C3b, C13f) | sim | o mesmo, pelo R2 |
| H-P1-03 DDL como migration | CL-2 / H-P1-03 | sim, forma A | a forma A pelo pedido `query` da API |
| H-P1-04 parâmetros e tipos | G-D1-03 / H-P1-04 | 104 de 104 tabelas | o mesmo, pelo R2 |
| H-P1-05 `defer_foreign_keys` na migration | G-D1-02 / H-P1-05 | sim | o mesmo, pela API |
| H-P1-06 registro coerente | ordem de aplicação / H-P1-06 | sim | o mesmo, no remoto |
| H-P1-07 custo | medições, RI-17 | método conferido; volume acima do critério com os volumes de hipótese | latência e `rows_read` reais, tamanho real e CPU pelo R3 |
| H-P1-08 batch como uma consulta | H-P1-08 | só a forma (sem limite fora da Cloudflare) | com o R3: 60 avulsas param em 50 no Free, e o batch de 60 passa |
| H-P1-09 recuperação | H-P1-09, DP-25 | exportação; a cópia não recarrega como sai e recarrega reordenada; selo e leitura das saídas do Time Travel | restauração pelo Time Travel e bookmark de desfazer |
| H-P1-10 limites | seção 8.4 | conferidos em 16/11/2026 | conferir de novo se a prova remota for em outro dia |

## 14. Custo previsto na cota diária do Free

Medido no modo local, pela soma de `rows_read` e `rows_written` de cada resposta: os cenários leram 1,1 milhão de linhas e escreveram 12 mil (71 voltas ao retrato, 2 delas refazendo o esquema); as DN leram 149 mil e escreveram 2 mil; o relógio escreve 20 mil (`-LinhasRelogio`). As migrations, os controles (cerca de 20 aplicações e 15 exportações) e as medições somam poucos milhares. O total previsto fica perto de **1,3 milhão de linhas lidas e 40 mil escritas**, abaixo dos 5 milhões e dos 100 mil do Free. O R3 escreve mais cerca de 6 mil linhas nas duas importações, mais as dos índices. As páginas oficiais não dizem se a exportação conta como leitura. São cerca de 15 exportações de um banco de uns 450 linhas, então o efeito é pequeno, mas o valor real aparece no painel do banco depois da prova. A prova pode rodar inteira num dia, mas não duas vezes seguidas. Se for preciso repetir, `-LinhasRelogio 2000` reduz a escrita do relógio.

## 15. Limites respeitados nesta rodada

- Nada remoto: nenhum banco criado ou consultado, nenhuma conta ou token, nenhum Worker publicado. O modo remoto foi testado só até onde se testa sem conta: a sintaxe do PowerShell, as paradas e a leitura das saídas de exemplo da documentação (`amostras.mjs`). Os trechos só remotos ainda não rodaram na Cloudflare: a leitura do `whoami`, do `d1 create`, do `d1 info` e do Time Travel, o `getPlatformProxy` com `"remote": true` e a publicação do R3. Eles foram escritos a partir do código do Wrangler 4.162.0 e das páginas oficiais. Uma diferença de formato faz a etapa parar com código 3, sem seguir adiante, e o bruto da chamada fica em `brutos/`. Desde o mandato 07, a lógica das conferências do `whoami`, do `d1 list`, do `create`, do `info`, do `delete` e do Time Travel roda contra o Wrangler falso (seção 17.6), o que não prova o formato real.
- Nenhuma credencial, ID real, e-mail ou dado pessoal no Git. O Account ID é parâmetro. Os dados são fictícios, com e-mails em `.invalid` e UUIDs de teste.
- A pasta `migrations/` do repositório não existe, e o `wrangler.jsonc` e o `package.json` da raiz não foram usados nem alterados. O Wrangler é instalado fora do repositório.
- Nenhuma aplicação Apps Script, planilha, API ou autenticação foi tocada.
- ADR-B004 e ADR-B007 continuam PROPOSTOS. A decisão sobre a recusa e o conflito no batch, sobre a forma do DDL e sobre o volume é do responsável, com o resultado remoto.

## 16. Arquivos

| Arquivo | O que faz |
|---|---|
| [`p1-remoto/prova_remota.ps1`](p1-remoto/prova_remota.ps1) | o roteiro do responsável: paradas, etapas, matriz e somas |
| [`p1-remoto/etapa.mjs`](p1-remoto/etapa.mjs) | as dez etapas; chamadas do Wrangler, brutos e saídas sem identificadores |
| [`p1-remoto/matriz_remota.mjs`](p1-remoto/matriz_remota.mjs) | a matriz da seção 12 |
| [`p1-remoto/banco_unico.mjs`](p1-remoto/banco_unico.mjs) | foto e volta do banco pelo binding |
| [`p1-remoto/medicoes.mjs`](p1-remoto/medicoes.mjs), [`volume.mjs`](p1-remoto/volume.mjs), [`volumes_hipotese.json`](p1-remoto/volumes_hipotese.json) | latência, `rows_read`, projeção de 10 anos e pico de linhas lidas |
| [`p1-remoto/selo.mjs`](p1-remoto/selo.mjs) | selo de ensaio `aud-selo/0`, gravado e conferido |
| [`p1-remoto/tt.mjs`](p1-remoto/tt.mjs), [`amostras.mjs`](p1-remoto/amostras.mjs) | leitura das saídas do Time Travel (texto e `--json`) e a conferência com as saídas de exemplo da documentação |
| [`p1-remoto/proxy.mjs`](p1-remoto/proxy.mjs) | abre o binding, local ou remoto |
| [`p1-remoto/worker.mjs`](p1-remoto/worker.mjs), [`worker_medicao.js`](p1-remoto/worker_medicao.js) | o R3: publicação, chamadas, `tail` e exclusão |
| [`p1-remoto/saidas-teste-local/`](p1-remoto/saidas-teste-local/) | as saídas do teste local, com `SHA256SUMS` |
| [`p1-local/mensagens.mjs`](p1-local/mensagens.mjs), [`controle_matriz.mjs`](p1-local/controle_matriz.mjs) | as correções da seção 3 |
| [`p1-remoto/controle_remoto.mjs`](p1-remoto/controle_remoto.mjs) | os controles com o Wrangler falso (seção 17.6) |
| [`p1-remoto/controle/wrangler_falso.cjs`](p1-remoto/controle/wrangler_falso.cjs), [`controle/selo_falso.mjs`](p1-remoto/controle/selo_falso.mjs) | o Wrangler e o selo falsos, só para os controles |
| [`p1-remoto/saidas-controle-remoto/`](p1-remoto/saidas-controle-remoto/) | o resultado dos controles, nas saídas novas e nas do mandato 06 |

## 17. Mandato 07: conta, alvo e Time Travel provados com respostas fictícias

O mandato 07 (rodada 037) pediu quatro correções, a partir da auditoria do roteiro do mandato 06. Elas foram feitas em `0341563` e `10d3ab7`, e as evidências desta seção e da seção 12 foram gravadas no `10d3ab7`. Como antes, nada rodou na Cloudflare.

### 17.1 O que a auditoria achou e o que mudou

| Achado da rodada 037 | Correção | Onde está a prova |
|---|---|---|
| O `limpar()` trocava os identificadores antes da comparação. Por isso o preflight e o `create`/`info` paravam com código 3 na conta certa, e o bruto do `create` guardava o UUID | a conta, o nome e o UUID são comparados na saída original, em memória; só o que é gravado (saídas e brutos) passa pela ocultação, depois de o UUID do `create` entrar na lista de trocas | casos 1 a 7 da seção 17.6 |
| A limpeza não reconfirmava o alvo | antes de escrever, restaurar ou excluir, cada etapa reconfirma a conta, o nome e o UUID (seção 17.3); a limpeza só passa com a exclusão confirmada e uma nova listagem válida sem o banco | casos 8 a 16 |
| A matriz do Time Travel passava com a mudança de controle falha, e um preflight vazio ainda dava 47 de 47 com código 0 | a mudança de controle é conferida por consulta antes da restauração, e a matriz exige o registro dela; saída vazia e registro obrigatório ausente viram itens falhos | casos 17 e 18 e os 14 da matriz |

### 17.2 A conferência da identidade

- **`wrangler whoami --json`.** Falha de comando, saída sem JSON ou sem a lista `accounts`, conta esperada ausente, mais de uma conta visível sem `CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_ACCOUNT_ID` diferente da conta esperada: em qualquer desses casos, a conta não está verificada e a etapa para. As contas visíveis aparecem só no console. No bruto, a esperada sai como `<conta>`, e as outras, como `<outra conta>`.
- **`wrangler d1 list --json`.** A saída tem de ser uma lista em que cada banco tenha `uuid` e `name` em texto. Na reconfirmação, tem de haver exatamente um banco com o nome da prova, e o UUID dele tem de ser o fixado na criação. No bruto, os outros bancos da conta saem como `<outro banco>`.
- **`wrangler d1 create`.** O UUID é lido do `database_id` na saída original. Ele entra no `prova.json` e na lista de trocas, e só então o bruto é gravado. Depois, o `d1 list` tem de mostrar um só banco com o nome e esse UUID, e o `d1 info --json` tem de devolver o mesmo UUID e o mesmo nome.
- **Ocultação do que é gravado.** O ID do banco vira `<id-do-banco>`, a conta, `<conta>`, e os caminhos, `<trabalho>`, `<ferramentas>` e `<repositorio>`. Outros UUIDs, com exceção dos fictícios `00000000-…`, viram `<uuid>`. Um hexadecimal isolado de 32 caracteres vira `<id-hex>`, e os bookmarks são preservados. E-mails viram `<e-mail>`.

### 17.3 A reconfirmação do alvo

A criação grava em `prova.json` o alvo `{conta, nome, id}`, depois de conferido pelo `whoami`, pelo `d1 list` e pelo `d1 info`. A cada operação que escreve, restaura ou exclui, a etapa confere:

1. que o alvo existe e que a `-ContaEsperada`, o nome e o ID desta execução são os do alvo. Isso vale na retomada por `-Etapas`, em que outra `-ContaEsperada` ou um `prova.json` sem alvo fazem a etapa parar;
2. a conta no `whoami`;
3. no `d1 list`, um só banco com o nome, com o UUID do alvo;
4. no `d1 info`, o mesmo UUID e o mesmo nome.

Se uma conferência falhar, a etapa para com código 3 e a mensagem "alvo não confirmado antes de …: <motivo>. Nada foi feito nesta operação." O registro `alvo-confirmado` vai para a saída da etapa. Os pontos de reconfirmação são estes: aplicar as migrations, abrir a sessão pelo binding, rodar os controles, rodar as medições, selar e exportar o ponto, restaurar pelo Time Travel (logo antes do `restore`), publicar o Worker de medição e excluir o banco. O `whoami`, o `d1 info` e o `d1 delete` rodam sem o `wrangler.jsonc` da prova, porque a identidade não pode depender da configuração.

No modo local, não há conta. A etapa confere que o banco é o D1 local com o ID fictício fixado na criação, e a matriz só aceita esse registro numa prova local.

### 17.4 Time Travel e limpeza

- **Mudança de controle.** Depois do bookmark do ponto, a etapa cria `ens_depois_do_ponto` com uma linha e a confere com `SELECT count(*) AS n FROM ens_depois_do_ponto`. O registro `mudanca-de-controle` guarda o status e se a mudança estava presente antes da restauração. Se o comando falhar, ou se a consulta não der 1, a etapa para sem restaurar. Depois da restauração, a matriz exige três coisas: a mudança presente antes, o banco igual ao ponto e a mudança ausente.
- **Limpeza.** O alvo é reconfirmado, e só então roda o `d1 delete`. Depois vem uma nova `d1 list --json`. A etapa para com código 3 em três casos: a exclusão falhou, a listagem é inválida ou o banco ainda aparece. A matriz exige exclusão com código 0, listagem válida e banco ausente.

### 17.5 A matriz

Agora são itens falhos: uma saída de etapa vazia, a falta de um registro obrigatório (`versoes`, `conta`, `banco-proposto`, `banco`, `alvo-fixado`, `mudanca-de-controle`, `time-travel`, `limpeza` e os arquivos `04a`, `04b`, `04c` e `06b`), uma etapa sem `alvo-confirmado` e uma exceção na leitura de um bloco. A matriz também recusa as saídas geradas com o Wrangler falso (`wrangler_falso: true`).

### 17.6 Controles com o Wrangler falso

O [`controle_remoto.mjs`](p1-remoto/controle_remoto.mjs) monta uma pasta de ferramentas falsa com o [`controle/wrangler_falso.cjs`](p1-remoto/controle/wrangler_falso.cjs) no lugar do Wrangler 4.162.0. O `package.json` dessa pasta tem `"ensaio_falso": true`, e o [`controle/selo_falso.mjs`](p1-remoto/controle/selo_falso.mjs) entra no lugar do selo. O controle roda o `etapa.mjs` de verdade no modo remoto, contra respostas fictícias, sem rede. Os bancos fictícios são arquivos SQLite com as chaves estrangeiras ligadas. Conta, UUIDs e e-mail são fictícios. O UUID não começa com `00000000-`, para exercitar a ocultação. Depois, o controle roda a `matriz_remota.mjs` sobre cópias das saídas do teste local, com arquivos faltando, vazios ou adulterados. O `etapa.mjs` só troca o Wrangler pelo falso quando a pasta de ferramentas traz a marca, e a matriz recusa essas execuções.

Resultado: `{"casos":32,"passaram":32,"falhos":[]}`, com código 0, em [`saidas-controle-remoto/controle_remoto.jsonl`](p1-remoto/saidas-controle-remoto/controle_remoto.jsonl). A coluna "Códigos" traz o esperado e o obtido de cada etapa. Os casos 1 a 18 conferem também as chamadas feitas, pelo registro do Wrangler falso: nenhum `create`, `apply`, `execute`, `restore` ou `delete` depois de uma parada, e a ordem `whoami > list > info > delete > list` na limpeza correta. O caso 1 confere ainda que nenhum identificador fictício aparece nas saídas e que o bruto do `create` traz `<id-do-banco>` no lugar do UUID.

| # | Caso | Códigos (esperado/obtido) | Passou |
|---|---|---|---|
| 1 | conta e UUID corretos, com outra conta visível e `CLOUDFLARE_ACCOUNT_ID` fixando a esperada | preflight 0/0, criar 0/0 | sim |
| 2 | conta errada: preflight e criar param, nenhum create | preflight 3/3, criar 3/3 | sim |
| 3 | duas contas visíveis sem `CLOUDFLARE_ACCOUNT_ID`: preflight para | preflight 3/3 | sim |
| 4 | identidade indisponível (whoami com falha): preflight e criar param, nenhum create | preflight 3/3, criar 3/3 | sim |
| 5 | identidade indisponível (whoami sem JSON): preflight e criar param, nenhum create | preflight 3/3, criar 3/3 | sim |
| 6 | identidade indisponível (d1 list sem JSON): preflight e criar param, nenhum create | preflight 3/3, criar 3/3 | sim |
| 7 | identidade indisponível (d1 list com falha): preflight e criar param, nenhum create | preflight 3/3, criar 3/3 | sim |
| 8 | nome igual com UUID diferente: migracoes, controles, recuperacao e limpeza param antes de agir | migracoes 3/3, controles 3/3, recuperacao 3/3, limpeza 3/3 | sim |
| 9 | d1 info devolve outro UUID: limpeza para, nenhuma exclusão | limpeza 3/3 | sim |
| 10 | retomada com outra `-ContaEsperada`: limpeza e recuperacao param, nenhuma exclusão ou restauração | limpeza 3/3, recuperacao 3/3 | sim |
| 11 | retomada sem o alvo fixado na criação: migracoes e limpeza param | migracoes 3/3, limpeza 3/3 | sim |
| 12 | limpeza com whoami indisponível: para, nenhuma exclusão | limpeza 3/3 | sim |
| 13 | limpeza correta: whoami, list e info antes do delete, e list válida depois | limpeza 0/0 | sim |
| 14 | limpeza com listagem depois da exclusão sem JSON: não passa | limpeza 3/3 | sim |
| 15 | limpeza com listagem depois da exclusão com falha: não passa | limpeza 3/3 | sim |
| 16 | limpeza com exclusão com falha: não passa | limpeza 3/3 | sim |
| 17 | recuperação correta: mudança confirmada antes da restauração e ausente depois | recuperacao 0/0 | sim |
| 18 | recuperação com a mudança de controle falha: para sem restaurar | recuperacao 3/3 | sim |
| 19 | matriz: saídas intactas | matriz 0/0 | sim |
| 20 | matriz: preflight vazio | matriz 1/1 | sim |
| 21 | matriz: preflight sem o registro da conta | matriz 1/1 | sim |
| 22 | matriz: 04a-cenarios ausente | matriz 1/1 | sim |
| 23 | matriz: recuperação sem o alvo confirmado | matriz 1/1 | sim |
| 24 | matriz: limpeza pedida e ausente | matriz 1/1 | sim |
| 25 | matriz: alvo do modo local numa prova remota | matriz 1/1 | sim |
| 26 | matriz: Wrangler falso nas versões | matriz 1/1 | sim |
| 27 | matriz: Time Travel remoto correto (saída do caso 13) | matriz 0/0 | sim |
| 28 | matriz: Time Travel remoto sem a mudança confirmada antes | matriz 1/1 | sim |
| 29 | matriz: Time Travel remoto com a mudança ainda presente depois | matriz 1/1 | sim |
| 30 | matriz: Time Travel remoto com a mudança falha (saída do caso 14) | matriz 1/1 | sim |
| 31 | matriz: limpeza remota correta (saída do caso 11) | matriz 0/0 | sim |
| 32 | matriz: limpeza remota com listagem inválida | matriz 1/1 | sim |

O mesmo controle, rodado sobre as saídas do mandato 06, passa 29 de 32 e termina com código 1 ([`controle_remoto_com_evidencias_do_mandato_06.jsonl`](p1-remoto/saidas-controle-remoto/controle_remoto_com_evidencias_do_mandato_06.jsonl)). Os três casos que esperam código 0 da matriz falham, porque aquelas saídas não têm os registros `alvo-confirmado` nem o campo `wrangler_falso`.

### 17.7 As reexecuções

| O quê | Comando | Resultado |
|---|---|---|
| Ensaio local (41 itens e controle da matriz) | `bash docs/banco/ensaios/p1-local/reproduzir.sh <tmp> <saídas>` | `{"itens":41,"ok":41,"falhos":[]}`; controle `{"casos":10,"passaram":10,"codigos":[0,1,1,1,1,1,1,1,1,1]}`; código 0. Pelo `comparar.mjs`, 12 de 12 arquivos iguais às saídas registradas em `p1-local/saidas/`, que ficaram como estavam (o `p1-local/` não mudou) |
| Roteiro, dez etapas | `pwsh -NoProfile -File docs/banco/ensaios/p1-remoto/prova_remota.ps1 -Modo Local -Trabalho <tmp> -Ferramentas <ferramentas> -Automatico -Etapas preparar,preflight,criar,migracoes,binding,controles,medicoes,recuperacao,worker,limpeza -AutorizarWorker` | código 0 nas dez etapas; matriz `{"modo":"local","itens":55,"ok":55,"falhos":[]}`; `head_do_roteiro` `10d3ab7` |
| Controles com o Wrangler falso | `node --no-warnings docs/banco/ensaios/p1-remoto/controle_remoto.mjs <pasta vazia> <saídas do roteiro>` | 32 de 32, código 0 (seção 17.6) |

Ferramentas: Node.js v22.23.4, Wrangler 4.162.0 (Miniflare 5.20261113.0-beta, workerd 1.20261113.1) e PowerShell 7.7.0 (linux-x64), com `POWERSHELL_TELEMETRY_OPTOUT=1` e `POWERSHELL_UPDATECHECK=Off`.

### 17.8 O que continua sem prova

- **O formato real das respostas da Cloudflare.** O Wrangler falso responde no formato que o código do Wrangler 4.162.0 e as páginas oficiais descrevem. Os controles provam a lógica das conferências, mas não esse formato. Se o real for diferente, a etapa para com código 3, e o bruto fica em `brutos/`.
- **O `getPlatformProxy` com `"remote": true` (R2) e a publicação do R3.** Não rodaram, nem com o Wrangler falso.
- **O Windows PowerShell 5.1 e o Windows.** O roteiro foi escrito para os dois e testado só no PowerShell 7.7.0 em Linux.
