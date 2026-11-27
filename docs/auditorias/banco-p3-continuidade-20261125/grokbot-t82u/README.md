# Grokbot t82u: complementos do t49u (27/11/2026)

Escopo: o encaminhamento [PROXIMO_T49U_GROKBOT_20261127.md](../PROXIMO_T49U_GROKBOT_20261127.md), itens 3, 5 e o registro de H-39. Os itens 1, 2 e 4 ficaram planejados. Esta rodada não repetiu H-02, H-50 nem H-06, não fez login, não enviou e-mail, não publicou nem fez deploy, não mudou relógio e não gravou no D1. Todas as consultas ao D1 foram `SELECT`.
Horários em BRT (UTC-3). Neste pacote não há IDs reais, e-mails, hashes, cookies, scriptId nem IDs de pasta. As sessões aparecem com aliases.

## Natureza de cada evidência

| Afirmação | Natureza | Arquivo |
|---|---|---|
| Status HTTP/CPU/parede de login, operações, sair, navegação e H-06 (401) | **EXTRATO** (JSONL sanitizado original, sha256 conferido) | `E7_TAIL_LOGIN_20261127.jsonl`, `E7_RECONTAGEM_20261127.json` |
| H-02: PENDENTE na inclusão e negação PERFIL_SEM_OPERACAO | **EXTRATO D1** (seq190 vinculacao ->PENDENTE; NEGAR às 12:12:36.730) | `D1_EXTRATO_T49U_SANITIZADO_20261127.json` |
| H-50: NEGAR VINCULO_NAO_CONFIRMADO, AUTOMATICA->MANUAL, leituras 200, revogação | **EXTRATO D1** | idem |
| H-06: linha TOKEN_EXPIRADO, 0 sessões novas | **EXTRATO D1** + tail 401 | idem |
| H-06: `atraso_apos_exp_s = 213`, momento do clique (13:00:04.986) | **RELATO** (log do painel na guia, não arquivado) | — |
| Precondição sem cadastro da conta pessoal | **EXTRATO privado**, publicado só como contagens | idem |
| H-01: HttpOnly e Secure no DevTools | **RELATO** (captura de tela do responsável). SameSite **não lido** | — |
| H-01: token_hash com 64 caracteres hex em todas as sessões da rodada | **EXTRATO D1** (só booleano) | idem |
| Versão 37d47335 = publicação de 26/11 | **EXTRATO** (prova privada de publicação + `deployments list`/`versions view` atuais) | `WORKER_VERSAO_PLANO_20261127.json` |
| E-2: durações/erros existentes | **EXTRATO D1**. Painel 24/11 é **RELATO** | `E2_REGISTROS_EXISTENTES_20261127.json` |

## E-7: recontagem
- O JSONL tem 64 linhas, 64 timestamps únicos e 0 duplicatas. Não há cabeçalho.
- A tabela do relatório t49u somava 65 por **erro de tabulação manual**: listava 11 operações (são 9), 24 OPTIONS (são 23) e 16 crons (são 18).
- Tabela corrigida: LOGIN 200 = 8, LOGIN 401 = 1, SAIR = 4, OPERAÇÕES = 9, NAVEGAÇÃO = 1, OPTIONS = 23, CRON 5 min = 18. Total: 64.
- Houve 1 reconexão do tail às 13:06:30. Os 18 crons esperados entre 11:45 e 13:10 foram capturados, mas isso não prova captura integral.
- Estatísticas recalculadas (CPU / parede, em ms):

| Grupo | n | CPU mín / mediana / máx | Parede mín / mediana / máx |
|---|---|---|---|
| Login 200 | 8 | 4 / 8,5 / 12 | 552 / 671 / 838 |
| Login 401 (H-06) | 1 | 6 | 251 |
| Operações (todas) | 9 | 5 / 7 / 16 | 629 / 811 / 1000 |
| Sair | 4 | 4 / 4,5 / 14 | 565 / 593 / 637 |
| Navegação | 1 | 10 | 498 |
| Cron 5 min com selo | 10 | 9 / 16,5 / 24 | 350 / 599 / 2297 |
| Cron 5 min sem tarefa | 8 | 2 / 4 / 7 | 149 / 292 / 824 |
| OPTIONS | 23 | 0 / 1 / 2 | 0 / 1 / 3 |

- 12 amostras passaram de 10 ms de CPU, todas com outcome `ok`.
- Parede − CPU **não** é medição isolada de Google, D1 ou RS256. A CPU do login inclui o RS256 sem isolá-lo.
- A diária das 06:15 não está nesta coleta. A coleta passiva de 28/11 segue pela rotina já existente.

## Plano e limite de CPU
- No config efetivo não existe `limits.cpu_ms`.
- O plano da conta **não é exposto** pelo wrangler (whoami, deployments e versions). Sem esse dado, não há como saber se os picos de 12–24 ms são excessos tolerados do Free ou se valem os limites do Paid. **Inconclusivo**: para fechar, falta ler o plano no painel Cloudflare, sem alterar nada. DP-16 continua pendente.

## Worker, D1 e versão
- Worker `gradip-banco-homologacao` (env homologacao) ≠ D1 `gradip-homologacao`. Os relatórios t49u erraram ao dar a ambos o nome do Worker.
- A versão 37d47335 (tag `gra2a1-06949b7`) é a publicação de 26/11 às 10:10 BRT, conforme a prova privada. Continua a 100% no deployment atual.

## Sessões (estado às ~15:00 BRT)
- A conta pessoal está MANUAL, na versão 4, com 3 sessões, todas encerradas por SAIDA. Restam 4 órfãs (S-EXEC, S-ADM-1, S-ADM-2, S-ADM-3), com expiração prevista entre 19:50 e 19:53. A conferência real será na coleta das 20:00.
- O Sair administrativo encerrou S-ADM-PAINEL.
- A sessão acidental S-EXEC fez **0 operações**: o único evento é o de início, não há navegação e o último uso é igual à criação.
- A correlação entre o cookie exposto e S-PES-3 (encerrada por SAIDA às 12:39:31.726) vai ser conferida em privado às 20:00. Ainda **não foi publicada**.

## DIAGNÓSTICO para GPT/Claude (sem correção)
- **O quê:** na passagem PENDENTE→AUTOMATICA de uma conta Workspace que já existia (login posterior), `ACE.SESSAO.INICIAR` audita só `pessoa_id`. O campo `vinculacao` não aparece em `aud_alteracoes`.
- **Evidência:** seq200 só tem `pessoa_id`. O valor anterior (AUTOMATICA) só aparece em seq205 (AUTOMATICA→MANUAL).
- **Código:** runtime 06949b7, `worker/banco/modulos/ace.mjs`. Há `alteracao(... campo: 'pessoa_id' ...)` para esse caso, mas não há uma `alteracao` equivalente para `campo: 'vinculacao'` com a mesma condição. Na conta nova, a inclusão audita os dois campos.
- **Impacto:** a trilha fica incompleta, mas a transição pode ser deduzida. Não bloqueia H-01. Decidir se é requisito e, se for, acrescentar a alteração e um teste.

## H-39
Continua PARCIAL. A recepção foi em 27/11 às 12:07:32.663. Se o cron for mantido, a primeira diária natural depois dos 30 dias será em **28/12/2026 às 06:15 BRT**. O registro não foi alterado e o expurgo não foi antecipado.

## Helpers
Os helpers estão em `laboratorio/p3-externo/t49u/`, com verificação local em `VERIFICACAO_LOCAL_T82U.md`.
