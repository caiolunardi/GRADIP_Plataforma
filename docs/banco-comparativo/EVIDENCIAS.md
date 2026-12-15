# Evidências e reprodução

Toda célula RE da [MATRIZ.md](MATRIZ.md) vem de uma única rodada do roteiro `evidencias/reproduzir.sh`, feita do zero, num diretório de trabalho vazio, em 16/11/2026 às 03:10 UTC. Este arquivo diz o ambiente, a preparação, o comando, o que cada passo roda, com que dados, e onde está a saída.

## 1. Ambiente

Registrado pelo próprio roteiro em `evidencias/logs/ambiente.txt`:

| Item | Versão |
|---|---|
| Node | v22.23.4, com `node:sqlite` (SQLite 3.53.4) |
| Python | 3.13.18, com `sqlite3` (SQLite 3.53.1) |
| npm | 10.9.9 |
| Miniflare 4 (D1 local) | 4.20260730.0, com workerd 1.20260730.1 |
| Miniflare do laboratório do GPT | 5.20261113.0-beta, com workerd 1.20261113.1, fixados no `package-lock.json` do autor |
| Sistema | Linux x86_64, contêiner efêmero, sem conta Cloudflare nem credencial |
| Legado | `a08959c557bce551907e75f1db3e1183c5647064` |
| Claude | `fb9d6077b6e125e7a6c6544e8e51586762b07a1e` |
| Grok | `1e6297bf4290071979ab0407c38d3e238af6b0c3` |
| GPT | `c0b6e15a73be93c2c6cd3917c0bea8ad70a1f374` |

O laboratório do GPT declara Node 24 ou mais novo. Com o Node 22, o `npm ci` emitiu o aviso EBADENGINE (`logs/gpt-npm-ci.err`) e todas as suítes do autor passaram mesmo assim.

## 2. Preparação

1. **As três versões congeladas.** Num clone de `caiolunardi/GRADIP_Plataforma`: `git fetch origin pull/13/head pull/1/head pull/11/head`. Em 16/11/2026, `git ls-remote origin refs/pull/13/head refs/pull/1/head refs/pull/11/head` devolveu os três SHAs acima. O roteiro confere que os três commits existem no clone e extrai cada árvore com `git archive`, sem tocar no clone.
2. **O legado.** Um clone de `caiolunardi/Sistemas_IPUSP_GoogleScript` em `a08959c`, só para leitura. O roteiro confere o commit.
3. **Miniflare 4.** Numa pasta fora do repositório: `npm init -y && npm i miniflare@4.20260730.0`. O caminho de `node_modules/miniflare/dist/src/index.js` vai na variável `MINIFLARE4`.
4. **Laboratório do GPT.** Sem a variável `GPT_NODE_MODULES`, o roteiro roda `npm ci --no-audit --no-fund` na cópia extraída do laboratório. Foi o caso da rodada final.
5. **Ferramenta do Claude como biblioteca.** `ddl.mjs` não exporta as funções da unidade de trabalho. O roteiro deriva `ddl_lib.mjs`: as linhas 1 a 1276 de `ddl.mjs` (tudo antes da "Linha de comando") e o bloco `roteiros/ddl_lib_exportacoes.txt`, que só acrescenta `export`. Ele confere os dois hashes antes de usar: `ddl.mjs` `4c4585b1f38d5c9ee64d5f05592f883ad1477bb25fd313e90a9c85bb3137e22c` e `ddl_lib.mjs` `c21b72ffda97a70c61afadc839671cbd0fe1e773352f33cb62f8053108ce4586`.

## 3. Comando e resultado

```bash
LEGADO=<clone do legado em a08959c> \
MINIFLARE4=<pasta do Miniflare 4>/node_modules/miniflare/dist/src/index.js \
bash docs/banco-comparativo/evidencias/reproduzir.sh <diretório de trabalho vazio> docs/banco-comparativo/evidencias/logs
```

O roteiro grava a saída padrão de cada comando em `logs/<nome>`, a saída de erro em `logs/<nome>.err` e o código de saída em `logs/saidas.txt`. Na rodada final, os 35 comandos terminaram com código 0, exceto `ofi-claude-dic-antes.out`, com código 1. Esse código é o esperado: ele prova que a ferramenta do Claude acusa o dicionário desatualizado depois de o módulo entrar, antes de o dicionário ser gerado de novo. No fim, o roteiro troca os caminhos locais dos logs por `<trabalho>`, `<evidencias>`, `<legado>`, `<miniflare4>` e `<gpt_node_modules>`.

**O que vem de fora do autor.** Nos casos comuns e na fidelidade, os roteiros só preparam dados e chamam o código do autor: as funções de `ddl.mjs` (por `ddl_lib.mjs`), `servico.py` e `service.mjs`. Há quatro exceções, todas registradas no próprio roteiro:

- **Ofícios.** O módulo não existe em nenhuma proposta. Em cada uma, as operações do módulo (emitir o lote, reservar e concluir a tarefa, reagir à falha) foram escritas para o ensaio, sobre as funções do autor. No GPT, os auxiliares do serviço que não são exportados (`guard`, `certain`, `assertUpdated`, `audit`, `changeOnce`) foram reproduzidos com o mesmo SQL (`ofi_gpt.mjs`, cabeçalho).
- **Reserva e conclusão de tarefas no Claude.** A ferramenta não as implementa (P3). O ensaio as escreveu a partir do contrato de `INTEGRACOES_GOOGLE.md`, seção 3.
- **Batches do Grok no D1.** `d1_grok_tt.py` captura os batches reais de `servico.py` enquanto rodam no SQLite, pelo mesmo método do exportador do autor (`exportar_plano_d1.py`), e os reaplica no D1 local.
- **Parâmetros no D1.** O D1 pede parâmetros ordinais, e a ferramenta do Claude usa parâmetros nomeados. `d1_claude.mjs` e `d1_equivalente.mjs` traduzem um para o outro sem mudar o SQL.

## 4. Passos, dados e saídas

Os dados são todos fictícios. Os e-mails usam os domínios reservados `exemplo.invalid` e `example.invalid`. O único endereço fora desse padrão, `Fora@Do.Padrao`, é inválido de propósito, para violar um CHECK. Nenhuma linha vem de planilha real.

### 4.1 Suítes dos autores

| Saída | Comando (na árvore extraída) | Dados | Resultado |
|---|---|---|---|
| `claude-conferir.out` | `node --no-warnings docs/banco/ferramentas/ddl.mjs conferir` | cenários fictícios da ferramenta | 51 verificações ok; 103 tabelas, 196 índices, 8 gatilhos, 2 visões |
| `claude-dicionario.out` | `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir` | — | dicionário e 8 diagramas de acordo |
| `grok-verificar.out` | `GRADIP_LEGADO=<legado> python3 verificar.py` (em `G_verificacao/`) | `dados_sinteticos.py` do autor e os CSV fictícios do legado | TOTAL 51/51 PASS |
| `grok-exportar-plano.out` | `python3 exportar_plano_d1.py <plano>` | idem | plano de D1 com 471 instruções de DDL, 131 de semente, 11 de submissão e 7 de transição |
| `grok-d1-miniflare.out` | `MINIFLARE=<miniflare4> node d1_miniflare.mjs <plano>` | idem | TOTAL 12/12 PASS |
| `gpt-verify-original.out` | `python3 -X utf8 ferramentas/verify_original.py --sqlite` | pacote histórico do autor | 36 entradas conferidas e `{"passed": 36}`; P01 a P10 `{"passed": 10}` |
| `gpt-verify-revision.out` | `python3 -X utf8 ferramentas/verify_revision.py` | — | 92 entradas conferidas |
| `gpt-npm-ci.out` | `npm ci --no-audit --no-fund` (em `revisao/lab/`) | — | instalado; aviso EBADENGINE |
| `gpt-prepare.out` | `python3 -X utf8 prepare.py plan.json` | migrations do autor | `plan.json` gerado |
| `gpt-run-unit.out` | `node run-unit.mjs` | `fixtures.mjs` do autor | J01 a J12 PASS |
| `gpt-run-migration.out` | `node run-migration.mjs` | idem | 6 verificações MIG-01A a MIG-01F |
| `gpt-run-sqlite.out` | `node run-sqlite.mjs plan.json` | idem | M00 e 20/20 |
| `gpt-run-d1-smoke.out` | `node run-d1.mjs --smoke` | — | 3 instruções de sonda |
| `gpt-run-d1.out` | `node run-d1.mjs plan.json` | idem | M00 e 21/21 |

### 4.2 Casos comuns, fidelidade e Ofícios

| Saída | Roteiro | Código do autor usado | Dados | Resultado |
|---|---|---|---|---|
| `cc-claude.jsonl` | `cc_claude.mjs <ddl_lib.mjs>` | `ddl_lib.mjs` | os da ferramenta; mais a fonte fictícia de 40 linhas do TT (3 com ano 1890) para CC-D1-carga | 13 de 14 conformes |
| `cc-grok.jsonl` | `cc_grok.py <G_verificacao>` | `servico.py`, `lib.py`, `dados_sinteticos.py` | `semear()` do autor; a mesma fonte de 40 linhas | 12 de 14 |
| `cc-gpt.jsonl` | `cc_gpt.mjs <revisao/lab>` | `service.mjs`, `fixtures.mjs`, `plan.json` | fixtures do autor; a mesma fonte de 40 linhas | 12 de 14 |
| `f1-claude.jsonl`, `f1-grok.jsonl`, `f1-gpt.jsonl` | `f1_*` com `f1_regras.json` | idem | idem | ver [FIDELIDADE_LEGADO.md](FIDELIDADE_LEGADO.md) |
| `ofi-claude.jsonl` | `ofi_claude.mjs <ddl_lib.mjs> ensaio/claude/50_ofi.sql` | `ddl_lib.mjs` | órgãos e destinos fictícios | 5 de 5 |
| `ofi-grok.jsonl` | `ofi_grok.py <G_verificacao> ensaio/grok/oficios_ensaio.sql` | `lib.py`, `servico.py`, `dados_sinteticos.py` | idem | 5 de 5 |
| `ofi-gpt.jsonl` | `ofi_gpt.mjs <revisao/lab>` | `service.mjs`, `fixtures.mjs`, `plan.json`; migration 009 de `ofi_gpt_009.mjs` | idem | 5 de 6 |
| `ofi-claude-conferir-1.out` a `ofi-claude-conferir-2.out`, `ofi-claude-dic*.out`, `ofi-claude-diff.txt` | a ferramenta do Claude numa cópia com `50_ofi.sql` e o README do domínio | `ddl.mjs` | — | ver [EXTENSAO_OFICIOS.md](EXTENSAO_OFICIOS.md) |
| `ofi-grok-gerar-protecoes.out`, `ofi-grok-protecoes.diff`, `ofi-grok-verificar.out` | o gerador e a suíte do Grok numa cópia com `13_ofi.sql` | `gerar_protecoes.py`, `verificar.py` | — | idem |
| `ofi-gpt-preparar.out`, `ofi-gpt-suite.out` | `ofi_gpt_preparar.mjs` monta a cópia do laboratório com a 009 e quatro trocas em `suite.mjs`; depois `run-sqlite.mjs` | `run-sqlite.mjs`, `suite.mjs` | — | idem |

### 4.3 D1 local

| Saída | Roteiro | Resultado |
|---|---|---|
| `d1-claude.jsonl` | `d1_claude.mjs <ddl_lib.mjs> <miniflare4>` | 7/7 (D1-C01 a D1-C07) |
| `d1-grok-tt.out` | `d1_grok_tt.py <G_verificacao> <plano>` | plano com 471 instruções de DDL, 131 de semente, 10 do envio e 7 da conclusão |
| `d1-equivalente.jsonl` | `d1_equivalente.mjs <miniflare4> <ddl_lib.mjs> <plano do Grok> <revisao/lab>` | 3/3; medidas da operação equivalente (D1-L6) |

## 5. Integridade dos arquivos

`evidencias/SHA256SUMS` lista o hash de cada roteiro, arquivo do ensaio e log, e do próprio `reproduzir.sh`. Para conferir, na pasta `evidencias/`: `sha256sum -c SHA256SUMS`.

Os roteiros e os arquivos do ensaio são os mesmos que rodaram na rodada final. Os logs são a saída dela, só com os caminhos locais trocados.

## 6. O que não foi feito

- Nenhum D1 remoto, nenhuma conta Cloudflare, nenhum Wrangler autenticado, nenhuma migration aplicada em banco compartilhado.
- Nenhuma planilha real lida, nenhum Apps Script alterado, nenhuma credencial usada.
- Os PRs #1, #11 e #13 e o legado só foram lidos.
- Os tempos de execução não foram medidos: os números do D1 local são contagens de instruções e de linhas, não latência.
