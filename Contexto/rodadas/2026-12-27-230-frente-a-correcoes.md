# Rodada 230 — Correções do parecer da Frente A

**Retomada do [PR #153](https://github.com/caiolunardi/GRADIP_Plataforma/pull/153).** Corrigidos AUD-A01-01 e AUD-A01-04 no [delta técnico](https://github.com/caiolunardi/GRADIP_Plataforma/compare/9be828e9f13ae3b721f158186ea35e12d2aaa7bd...6a7215f42b4d137eab2257b8c64b863d16eeb3ae). Caio autorizou a rodada de correções. Aguardar aceite do PR. Sem merge, deploy, mensagem real, operação remota do Apps Script ou avanço de etapa.

## Evidência herdada

O [parecer do Claude](../../docs/chamados/frente-a/CHAMADOS-AUD-A01_PARECER.md) classificou o código `05ddf36` como **APTO COM RESSALVAS** para preparar a homologação. O revisor participou da arquitetura e não implementou o código. O arquivo original tem SHA-256 `c897de06c532d2649649f140195ecfc06898b50e0f3cbbbb7174a476636a6dbd`. O parecer antecede esta correção.

A [rodada 229](2026-12-27-229-frente-a-adaptador.md) mantém os 222 testes Node e três jornadas locais, as fontes de paridade, as hipóteses de carga e a ordem protegida de publicação e volta. A [CI anterior](https://github.com/caiolunardi/GRADIP_Plataforma/actions/runs/52117009099) passou nas suítes, navegador e P4. A etapa de dados falhou nos mesmos 22 locais da base. O contrato de envio, as duas travas, a decisão D-37 sobre o remetente futuro e a ordem das etapas permanecem.

## Mudanças e provas locais

Commit `6a7215f42b4d137eab2257b8c64b863d16eeb3ae`, árvore `2f016bbcefeaa4424104ad781391701482d81957`. O commit seguinte registra apenas contexto, parecer e contrato.

- **AUD-A01-01.** Em `adaptador/apps-script/Nucleo.js`, a validação da resposta de reserva permanece obrigatória antes de entrar no lote. Cada tarefa passa pela validação individual na sua vez. A inválida não chama o Gmail nem o retorno de conclusão. O aviso contém só `RESERVA_INVALIDA`. O vencimento da reserva inválida continua com o Worker. A confirmação de marcas para exclusão continua validando o grupo todo.
- **AUD-A01-04.** O grupo de e-mails de `scripts/dados-publicos.json` recebeu os três valores exatos da REV-02 e sua justificativa. O remetente de D-37 e os dois exemplos de AT-16 são permitidos para a varredura documental. Não houve liberação de domínio, alteração de destinatários, permissões de envio, verificador ou workflow. A árvore Git de `docs/chamados/rev-02` permanece `fa63a044bbc77156b8cf707c84a23a0c027f701f`.

| Verificação | Resultado |
|---|---|
| Novo caso em `tests/banco/frente_a_adaptador.test.mjs` sobre `9be828e` | Uma cancelada entre duas prontas. Falha reproduzida com zero envios em vez de dois |
| Mesmo caso após correção | Duas entregas com marcas distintas, nenhuma para a cancelada e um aviso sem IDs ou endereços. Duas conclusões no ciclo normal e zero no ensaio de perda de conclusão |
| Frente A e regressões P3 afetadas, Node 22.24.0, D1 local, Google simulado | 52 passaram, zero falhas, cancelamentos ou pulos em 18,57 s. Inclui o novo caso. Há sobreposição com a rodada anterior |
| Controle da lista em cópia sintética isolada | Os três valores passaram. Uma variação de cada domínio foi sinalizada, duas de duas |
| `node scripts/verificar.mjs --etapa dados` | Zero achados após incluir as evidências |

Com o ambiente local da [rodada 229](../../docs/chamados/frente-a/TESTES.txt), o comando dirigido foi

```bash
node --test --test-reporter=tap --test-concurrency=3 tests/banco/{frente_a_adaptador,frente_a_worker,p3_adaptador,p3_correcoes_adaptador,p3_correcoes_reconciliacao,p3_ensaio_homologacao,p3_envio_gmail,p3_gra2a1_retorno_conferencia}.test.mjs
```

## Próximas decisões

1. Conferir apenas o delta posterior ao parecer e os resultados do SHA final no PR. A validação VL 1.0 exige Docker (AUD-A01-05), indisponível neste executor. Em ambiente com Docker ativo, usar `node scripts/validar-local.mjs --ref <SHA-final>` e verificar o relatório conforme [CI.md](../../docs/governanca/CI.md). Aguardar o aceite do responsável.
2. **AUD-A01-02.** Até o alerta da 1B, acompanhar o registro de execuções do Apps Script. Nenhuma divergência diária nova foi introduzida.
3. **AUD-A01-03.** Medir na homologação autorizada a espera pela trava de pasta, as tentativas e o prazo das reservas. A hipótese continua aberta. Não mudar retentativas sem evidência.
4. Homologação, publicação e recuperação de banco exigem autorização própria. Não repetir a auditoria de arquitetura, a maquete ou as suítes sem alteração relevante ou falha específica.
