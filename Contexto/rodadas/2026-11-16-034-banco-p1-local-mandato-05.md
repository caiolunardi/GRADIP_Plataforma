# Rodada 034 — Banco, P1 local, mandato 05: o esquema aplicado como migrations no D1 local

**Data local:** 16/11/2026, 09h21 (America/Sao_Paulo). **Branch:** `claude/p1-ensaio-local-d1`, aberta a partir de `743a406`. **PR:** [#19](https://github.com/caiolunardi/GRADIP_Plataforma/pull/19), ensaio em rascunho, **sem merge**, com destino `claude/arquitetura-banco-rodada-1` (a branch do PR #13), para o diff mostrar só a prova local. **Mandato:** [Rodada 033 e Mandato 05](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0dcb73b734449c534a3a195c23ab50b3b198005f/Contexto/rodadas/2026-11-16-033-banco-p0-encerramento-e-mandato-05.md), no PR [#15](https://github.com/caiolunardi/GRADIP_Plataforma/pull/15), pedido pelo responsável em 16/11/2026 às 07h46. **Decisões:** [D-039 e D-040](https://github.com/caiolunardi/GRADIP_Plataforma/blob/19595db4d8785d8856b30ba67d26c70826021453/Contexto/DECISOES.md#d-039--base-do-banco-escolhida-na-p0-16112026). **Hipóteses:** [D1_E_MANUTENCAO.md, seção 8](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/D1_E_MANUTENCAO.md#8-hipóteses-a-verificar-no-p1), no PR [#18](https://github.com/caiolunardi/GRADIP_Plataforma/pull/18).

**Natureza.** Ensaio local, sem conta. O Wrangler rodou só com `--local` e `--persist-to`, numa pasta temporária fora do repositório, com dados fictícios. Nenhum banco remoto foi criado ou consultado, nenhuma conta ou token da Cloudflare foi usado, e nada foi publicado. As migrations de ensaio são geradas pelo roteiro numa pasta temporária; a pasta `migrations/` de implementação continua sendo do P2. O DDL, a ferramenta e os demais documentos de `docs/banco/` não mudaram. Parecer do autor não é aprovação: a conferência independente e a decisão do responsável vêm depois.

## Versões

| | SHA ou versão |
|---|---|
| Partida | `743a406c311c65c085fc40d0fd51a9bc8f36ff15`. Antes de começar e antes do push, a branch `claude/arquitetura-banco-rodada-1` no GitHub (`git ls-remote`) e o head do PR #13 eram esse SHA, sem commit posterior. |
| Ensaio, SHA testado | `f98b04c4fff3713d5de2ee36fc28c1fa25154c09`: relatório `docs/banco/ensaios/P1.md`, roteiro e saídas em `docs/banco/ensaios/p1-local/` |
| Entrega | o commit que traz este registro. Ele só muda `Contexto/`. O SHA dele está na descrição do PR, porque um commit não pode conter o próprio SHA. |
| `main` | `c337c65addbc0295c8cc09d0a6617023f114c6c7`, sem mudança; nada a incorporar |
| PR #15 | lido em `0dcb73b` (rodada 033 e Mandato 05) e em `2df64ae` (início da P1 local, uma mudança só no `ATUAL.md`, sem instrução nova); não alterado |
| PR #18 | lido em `eef7ec7` (seção 8 do `D1_E_MANUTENCAO.md`); não alterado |
| Ferramentas | Node.js v22.23.4 e npm 10.9.9 (linux-x64); Wrangler 4.162.0, com Miniflare 5.20261113.0-beta e workerd 1.20261113.1, instalado pelo roteiro fora do repositório; SQLite 3.53.4 no `node:sqlite` e 3.54.1 nos arquivos gravados pelo D1 local |

## Resultado

A matriz tem 41 itens, todos com o critério atendido: 37 dos portões e 4 que reproduzem as diferenças entre o D1 local e o SQLite da ferramenta. A tabela completa está na seção 5 do `docs/banco/ensaios/P1.md`, e cada linha aponta a saída em `docs/banco/ensaios/p1-local/saidas/`.

| Portão | Resultado local |
|---|---|
| CL-2, H-P1-03 | os 18 arquivos da proposta, como estão (198 comentários depois do `;`), entram por `wrangler d1 migrations apply --local`, com `d1_migrations` na ordem dos arquivos; esquema e linhas semeadas iguais aos da ferramenta; a variante com os comentários reposicionados tem o mesmo SQL executável, instrução a instrução, e o mesmo esquema; `integrity_check` `ok` numa cópia do arquivo e `foreign_key_check` 0; pelo binding, o `integrity_check` é recusado e o `quick_check` responde `ok` |
| G-D1-03, H-P1-04 | C1 a C13 contra cópias dos bancos das duas rotas, sem reescrita: 50 de 51 iguais ao SQLite; o C9 tem o mesmo efeito, com outra mensagem ("internal error" em vez de "FOREIGN KEY constraint failed"); valores e tipos gravados iguais nos dois motores; adaptações explícitas (parâmetros ordinais, `exec()` dividido, `BEGIN … COMMIT` num batch, contagem por `SELECT changes()`) |
| G-D1-01 | o batch que falha desfaz tudo (C2, C3b, C13f); guarda, classificação e recusa leem o estado do batch e o instante da marca, com a vigência da atribuição e da sessão (C12, C13); medido de dentro de um Worker local, o relógio do banco tem milissegundos, um valor por instrução, valor novo a cada instrução do batch e nenhum recuo entre batches; C13g passa no Worker; nenhuma marca sobrou em 70 bancos por rota |
| G-D1-02, H-P1-05 | a migration que falha na última instrução não deixa nada e continua pendente; a reconstrução de `gh_grupos` (C8d) como migration, com `defer_foreign_keys`, preserva as referências; os três controles (com `BEGIN;`, sem `defer_foreign_keys` e a receita comum) são recusados sem mudar nada |
| H-P1-06 | número menor posto depois é aplicado e registrado; reaplicar não faz nada; executar à mão uma migration aplicada é recusado pelo registro; o Wrangler compara só nomes, e o checksum de ensaio detecta o arquivo alterado depois de aplicado |
| DN-2, DN-3 | NEGADO e CONFLITO registrados no mesmo batch da tentativa, em 8 casos, com o mesmo resultado no SQLite e no D1 e no caminho de dois batches; a trilha existe já ao fim do primeiro batch; só a falha do próprio batch ainda pediria outro batch, com a janela descrita no relatório |

**Diferenças do D1 local** (seção 6 do relatório): o `prepare()` recusa a instrução com comentário depois do `;`, que o `node:sqlite` aceita; duas instruções num `prepare()` são executadas as duas no D1 e só a primeira no `node:sqlite`; `PRAGMA foreign_keys = OFF` não tem efeito; o binding recusa `BEGIN`, `SAVEPOINT`, `sqlite_version()` e `integrity_check`; o `meta.changes` soma as linhas alteradas por gatilho; a chave estrangeira adiada que falha no fim do batch dá "internal error". Nenhuma delas fez um portão local falhar.

**Efeito nos ADRs e na CL-2.** ADR-B004 e ADR-B007 continuam PROPOSTOS: os riscos que os dois ligam ao P1 não se confirmaram no local, e a parte remota é condição dos dois. A CL-2 não é necessária para a rota local das migrations; a recomendação para o gerador do P2 é reposicionar mesmo assim, porque a rota remota manda o texto inteiro para a API do D1, que não foi testada. A troca do segundo batch da recusa e do conflito pelas duas instruções no próprio batch muda o desenho do ADR-B004. As duas decisões são do responsável, depois da parte remota.

## Como refazer

Num checkout limpo da branch, com git, Node.js 22.13 ou mais novo e npm:

```bash
bash docs/banco/ensaios/p1-local/reproduzir.sh /tmp/ensaio-p1 /tmp/ensaio-p1-saidas
```

O roteiro instala o `wrangler@4.162.0` numa pasta de trabalho, extrai `docs/banco` de `743a406` por `git archive`, gera as migrations de ensaio, roda os passos e grava as saídas sem caminhos locais. Leva uns 4 minutos e termina com `{"resumo":{"itens":41,"ok":41,"falhos":[]}}`. A execução registrada está em `docs/banco/ensaios/p1-local/saidas/`, com `SHA256SUMS`; horários, durações e os identificadores aleatórios do "internal error" mudam de uma execução para outra (lista na seção 3 do `P1.md`).

**Reexecução antes do push.** O roteiro rodou de novo num clone limpo da branch, em `f98b04c`, com a mesma instalação do Wrangler: 41 de 41 itens, e o `comparar.mjs` achou os 11 arquivos de saída iguais aos registrados (fora os campos voláteis da seção 3 do `P1.md`). Antes disso, duas reexecuções em clone limpo, com os mesmos roteiros e antes de o `comparar.mjs` entrar no commit, deram o mesmo resultado.

## Arquivos

Diferença entre `743a406` e `f98b04c`: 27 arquivos, todos novos, em `docs/banco/ensaios/`.

```
 docs/banco/ensaios/P1.md                                 | 231 ++++++++++++++++++
 docs/banco/ensaios/p1-local/cenarios_d1.mjs              | 154 ++++++++++++
 docs/banco/ensaios/p1-local/comparar.mjs                 |  51 ++++
 docs/banco/ensaios/p1-local/d1_sincrono.mjs              | 104 ++++++++
 docs/banco/ensaios/p1-local/gerar.mjs                    | 151 ++++++++++++
 docs/banco/ensaios/p1-local/matriz.mjs                   | 106 ++++++++
 docs/banco/ensaios/p1-local/migracoes_cli.mjs            | 148 ++++++++++++
 docs/banco/ensaios/p1-local/montar_lib.mjs               |  44 ++++
 docs/banco/ensaios/p1-local/ponte.mjs                    |  51 ++++
 docs/banco/ensaios/p1-local/recusa_no_lote.mjs           | 177 ++++++++++++++
 docs/banco/ensaios/p1-local/relogio.mjs                  |  83 +++++++
 docs/banco/ensaios/p1-local/relogio_worker.js            |  50 ++++
 docs/banco/ensaios/p1-local/reproduzir.sh                |  68 ++++++
 docs/banco/ensaios/p1-local/retrato.mjs                  | 135 +++++++++++
 docs/banco/ensaios/p1-local/saidas/SHA256SUMS            |  11 +
 docs/banco/ensaios/p1-local/saidas/cenarios_rota_A.jsonl |  59 +++++
 docs/banco/ensaios/p1-local/saidas/cenarios_rota_B.jsonl |  59 +++++
 docs/banco/ensaios/p1-local/saidas/equivalencia.json     | 182 ++++++++++++++
 docs/banco/ensaios/p1-local/saidas/gerar.json            |   1 +
 docs/banco/ensaios/p1-local/saidas/manifesto.json        | 451 +++++++++++++++++++++++++++++++++++
 docs/banco/ensaios/p1-local/saidas/matriz.jsonl          |  42 ++++
 docs/banco/ensaios/p1-local/saidas/migracoes_cli.jsonl   |   8 +
 docs/banco/ensaios/p1-local/saidas/montar_lib.json       |   1 +
 docs/banco/ensaios/p1-local/saidas/recusa_no_lote.jsonl  |   9 +
 docs/banco/ensaios/p1-local/saidas/relogio.jsonl         |   3 +
 docs/banco/ensaios/p1-local/saidas/versoes.json          |   1 +
 docs/banco/ensaios/p1-local/sql.mjs                      |  89 +++++++
 27 files changed, 2469 insertions(+)
```

A entrega acrescenta este registro e muda `Contexto/ATUAL.md` (uma seção no topo e um item na lista do ponto de entrada) e `Contexto/MANDATOS_BANCO_CLAUDE_GROK.md` (seção B). Nenhum arquivo fora de `docs/banco/ensaios/` e de `Contexto/` muda.

## Pendências

- **Reexecução independente** do roteiro no SHA final, como pede o mandato (pela D-040, o ChatGPT audita e testa no D1 local).
- **P1 remoto, com autorização específica:** G-D1-01, G-D1-02, G-D1-03, a ordem de aplicação e a DN-2 e a DN-3 num D1 descartável, com `--remote`; medições (latência, linhas lidas, volume, CPU diante dos 10 ms da DP-16), recuperação e a leitura dos limites oficiais na data. Pela D-040, quem roda o Wrangler no banco remoto é o responsável; o banco é apagado no fim.
- **Decisões do responsável, com o resultado remoto:** CL-2 no gerador do P2; recusa e conflito no próprio batch (ADR-B004); estado de ADR-B004 e ADR-B007.
- **Para o P2:** uma instrução por `prepare()` no Worker; booleano convertido em 0 ou 1 antes do parâmetro; `SELECT changes()` no mesmo batch quando a contagem direta for necessária; conferência do C9 pelo efeito; o `integrity_check` conferido no remoto, ou o `quick_check` no banco e o `integrity_check` numa cópia exportada.

## Limites respeitados

- Nenhum SQL em banco remoto, nenhum D1 criado, nenhuma migration de implementação, Worker publicado, API, autenticação ou Apps Script; nenhum dado real ou pessoal, credencial ou identificador real. O Worker de ensaio do relógio roda só no Miniflare local.
- O `wrangler.jsonc` e o `package.json` da raiz não foram usados nem alterados; nenhum `package.json`, lockfile ou `node_modules` entrou no Git.
- Os PRs #13, #15 e #18 só foram lidos. `Contexto/ATUAL.md` recebe uma seção no topo, como nos PRs #13 e #15; o merge de mais de um deles pode pedir resolução de conflito nesse arquivo.

## Próximo passo

Reexecução independente do roteiro no SHA final do PR de ensaio e conferência do relatório. Depois, a parte remota do P1, só com a autorização expressa do responsável.
