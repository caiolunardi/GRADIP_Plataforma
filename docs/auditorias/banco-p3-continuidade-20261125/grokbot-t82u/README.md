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

## DIAGNÓSTICO para GPT/Claude (sem correção): GRA-AUD-01, confirmado pelo revisor em t83u
- **O quê:** na passagem PENDENTE→AUTOMATICA de uma conta Workspace que já existia (login posterior), `ACE.SESSAO.INICIAR` audita só `pessoa_id`. O campo `vinculacao` não aparece em `aud_alteracoes`.
- **Evidência:** seq200 só tem `pessoa_id`. O valor anterior (AUTOMATICA) só aparece em seq205 (AUTOMATICA→MANUAL).
- **Código:** runtime 06949b7, `worker/banco/modulos/ace.mjs`. Há `alteracao(... campo: 'pessoa_id' ...)` para esse caso, mas não há uma `alteracao` equivalente para `campo: 'vinculacao'` com a mesma condição. Na conta nova, a inclusão audita os dois campos.
- **Impacto:** a trilha fica incompleta, mas a transição pode ser deduzida. Não bloqueia H-01. Decidir se é requisito e, se for, acrescentar a alteração e um teste.

## H-39
Continua PARCIAL. A recepção foi em 27/11 às 12:07:32.663. Se o cron for mantido, a primeira diária natural depois dos 30 dias será em **28/12/2026 às 06:15 BRT**. O registro não foi alterado e o expurgo não foi antecipado.

## Helpers
Os helpers estão em `laboratorio/p3-externo/t49u/`, com verificação local em `VERIFICACAO_LOCAL_T82U.md`. **Errata t83u:** o `coleta_e7_tail.ps1` usado no t49u encerrava processos por nome. Foi corrigido pelo patch PID e validado em simulação local; ver abaixo.

## Complementos t83u (27/11/2026, após a revisão do PR #36)

### Coletor E-7: patch PID aplicado
- Patch: `COLETA_E7_PID_CANDIDATO.patch` (branch do PR #35 @8146f71), aplicado sem conflito. Resultado: `coleta_e7_tail.ps1` com sha256 5061488d….
- PowerShell 5.1: o parser acusou 0 erros.
- Simulação com duas árvores fictícias, sem rede e sem tail remoto:
  - a árvore do coletor foi encerrada, com 0 processos restantes;
  - a árvore alheia sobreviveu (4/4), embora 3 dos processos dela casassem com o filtro antigo por nome.
- Resultado: **OK** (`laboratorio/p3-externo/t49u/simulacao-t83u/`).
- A afirmação anterior, "mata só os próprios processos", foi corrigida na errata de `VERIFICACAO_LOCAL_T82U.md`.
- É controle local: não fecha E-7. A coleta da diária de 28/11 continua pela rotina existente.

### E-2: painel Execuções (`E2_PAINEL_EXECUCOES_20261127.json`)
- **Natureza: RELATO DE LEITURA DE NAVEGADOR** transcrito pelo agente. A captura de tela fica privada e o painel não foi relido.
- 39 execuções em 7 dias: 39 Concluído, 0 Falha, 0 Tempo esgotado. Nenhuma mensagem de cota ou erro e nenhuma linha de acionador.
- Maior duração: 128,22 s (diagnosticarRetomadaP3, Editor, 24/11 12:19:16). O ciclo mais longo do adaptador levou 25 s (26/11 10:39:15).
- Último doPost: 24/11 11:18:57.
- **Divergência registrada:** o resumo dá 14 Editor / 25 doPost, mas a tabela transcrita soma 15 / 24. O total (39) confere.
- **Correção de fuso:** a "execução de 26/11 13:39" pedida no E-2 era horário UTC do D1, ou seja, 10:39 BRT. Ela corresponde ao cicloDoAdaptador de 10:39:15. O erro foi meu.
- **E-2 continua PARCIAL**, por dois motivos: faltam consumo e contadores diários, e há o defeito **GRA-COTA-01**. **Não** é por não termos forçado uma cota, o que segue proibido.

### Defeitos para a branch separada GPT/Claude (sem correção aqui; o runtime B5 não muda)
- **GRA-AUD-01** (confirmado pelo revisor): a passagem PENDENTE→AUTOMATICA de uma conta existente não grava `vinculacao` em `aud_alteracoes`. Nota do revisor: incluir a alteração no mesmo predicado/batch da associação de pessoa; testar antes e depois, a ausência de promoção sem pessoa e a ausência de duplicação em MANUAL/AUTOMATICA; nunca completar o histórico remoto por edição.
- **GRA-COTA-01** (reproduzido pelo revisor): o classificador do adaptador (`adaptador/apps-script/Nucleo.js`) devolve `ERRO_GOOGLE` em vez de `COTA_EXCEDIDA` para dois formatos oficiais de mensagem: "Service invoked too many times: …" e "Service using too much computer time for one day.". Reprodução: `docs/auditorias/banco-p3-continuidade-20261125/REPRO_COTAS_T82U.mjs` (branch do PR #35 @8146f71), que injeta erros sintéticos sem Google e tem um controle de rate limit já conhecido. Nota do revisor: ampliar a classificação para as mensagens documentadas de excesso de chamadas/tempo diário, com controles negativos; preservar a privacidade, o reprocessamento limitado e o fluxo `ENVIO_INCERTO` do Gmail, sem reenvio automático; não fabricar prova de cota real a partir da simulação.

### Leituras que dependem do responsável
- **H-01:** ler os atributos completos do cookie (SameSite, Path, ausência de Domain, HttpOnly, Secure, com o valor oculto) **no próximo login que já for necessário** e sair em seguida pelo Sair normal. Nada de login só para isso, e o estado AUTOMATICA não deve ser recriado.
- **Plano Workers:** basta o nome **Free/Paid** do plano Workers **na conta institucional correta**. O plano Free do domínio (zona) é outra coisa e não serve. Essa leitura depende do Caio.

### Sem mudança
H-02, H-50 e H-06 continuam encerrados, sem repetição. E-7, E-2, H-01 e H-39 continuam PARCIAL. O saldo continua em **25 abertos não condicionais (20 H + 5 E)**. Os controles locais não transformam nada em PASS.

## Complemento t84u (27/11/2026, ~15:45 BRT): plano Workers
- **Natureza: RELATO DO RESPONSÁVEL**, não extrato. Caio leu no painel: "esse cloudflare é o do gradip e o plano é free". Ou seja: conta Cloudflare institucional do GRADIP, plano Workers **Free**.
- **DP-16: RESPONDIDA**, porque o plano agora é conhecido.
- **Consequência:** vale o limite oficial do Free, 10 ms de CPU por invocação, para HTTP e para Cron. Na coleta t49u, **12 de 64 amostras ficaram entre 12 e 24 ms**, todas com outcome `ok`:
  - 7 crons de 5 min com selo, até 24 ms;
  - 5 requisições HTTP, até 16 ms: 1 login 200, 2 operações 200, 1 operação 403 e 1 sair.

  Fonte: `E7_RECONTAGEM_20261127.json`, campo `amostras_cpu_acima_de_10ms`.
  
  A documentação oficial admite excessos ocasionais. Este pacote **não** afirma se a Cloudflare vai ou não aplicar o limite a essas amostras ou a outras.
- **E-7 continua PARCIAL.** É um achado que pede decisão de produto ou de plano, a cargo de GPT/Claude:
  - otimizar o caminho do selo no cron de 5 min (AUD.SELO.GERAR, a maior CPU) e as requisições HTTP de login, operações e sair que passam de 10 ms;
  - ou decidir uma mudança de plano.
  
  Nada foi mudado: nem plano, nem `cpu_ms`, nem deploy. A diária das 06:15 ainda não foi medida e entra na coleta de 28/11.
- O saldo continua em **25** (nenhum critério fechou).

## Decisão do responsável sobre E-7 (t88u, 27/11/2026)
- **Natureza: DECISÃO DO RESPONSÁVEL.** Caio respondeu "combinado, bora fazer os dois" à recomendação.
  1. **Otimizar primeiro:** GPT/Claude devem reduzir a CPU do caminho do selo no cron de 5 min (AUD.SELO.GERAR: lotes menores por invocação, sem recalcular o que não mudou) e dos caminhos HTTP acima do limite (login, operações e sair, até 16 ms). A especificação está em [`PEDIDO_OTIMIZACAO_CPU_E7.md`](PEDIDO_OTIMIZACAO_CPU_E7.md).
  2. **Antes da produção, contratar Workers Paid (US$ 5/mês) na conta Cloudflare institucional do GRADIP**, não na conta pessoal. Quem faz é o Caio.
- Nada foi comprado, configurado ou publicado agora. E-7 continua **PARCIAL** até haver medição depois da otimização e da diária. O saldo continua em **25**.
