# Rodada 045 — Encerramento do ensaio remoto do P1

Em 17/11/2026, o responsável concluiu a etapa `limpeza` do ensaio com dados fictícios no D1 descartável. Usou o PowerShell 5.1 e o Wrangler 4.162.0 com o roteiro em `6828248735233c107dff93ba45d333bcc582b018`. Uma tentativa anterior parou na verificação da conta. Após renovar a sessão institucional, o roteiro reconfirmou a conta, o nome e o UUID do alvo antes de excluir.

| Evidência informada pelo responsável | Resultado |
|---|---|
| `08-limpeza.jsonl`, passo `alvo-confirmado` | `modo: remoto`, `conta: true`, `nome: true` e `uuid: true` |
| `08-limpeza.jsonl`, passo `limpeza` | Exclusão com `status: 0` e nova listagem com `lista_valida: true` e `ainda_listado: false` |
| `matriz_remota.jsonl`, resumo da execução | `{"resumo":{"modo":"remoto","itens":55,"ok":55,"falhos":[]}}` |

O ensaio remoto ficou encerrado com a ausência do banco descartável confirmada. A cópia local das evidências foi preservada antes da limpeza.

## Consolidação técnica

| Critério do P1 | Resultado e evidência |
|---|---|
| G-D1-01 e DN-2/DN-3 | Rollback do batch, guarda e classificação no estado da transação e registro de recusa e conflito no mesmo batch, com o instante do D1. A sonda C13g confirmou o instante e as datas gravadas no ensaio dedicado. [Rodada 043](2026-11-16-043-banco-p1-reavaliacao-do-relogio.md) |
| G-D1-02 | Falha na última instrução da migration revertida. A reconstrução com `defer_foreign_keys` preservou as referências. [Rodada 042](2026-11-16-042-banco-p1-resultado-remoto.md) |
| G-D1-03 e CL-2 | As 18 migrations de ensaio da forma A entraram pela rota do Wrangler em D1 local e remoto. A matriz revisada conferiu os cenários e julgou C9 pelo efeito da recusa. [Ensaio local](https://github.com/caiolunardi/GRADIP_Plataforma/blob/6828248735233c107dff93ba45d333bcc582b018/docs/banco/ensaios/P1.md) · [Rodada 044](2026-11-17-044-banco-p1-matriz-remota-validada.md) |
| Ordem e checksum | A matriz conferiu a aplicação tardia de uma migration de número menor e a detecção, por checksum, de alteração posterior à aplicação. [Etapa de controles](https://github.com/caiolunardi/GRADIP_Plataforma/blob/6828248735233c107dff93ba45d333bcc582b018/docs/banco/ensaios/P1_REMOTO.md#6-etapas-cli-e-binding) |
| Medições | Lote típico de oito instruções com mediana de 195 ms em 20 repetições. Foram registradas as leituras das consultas e das guardas, a exportação e a projeção de volume. CPU e limite de consultas por invocação seguem sem a medição remota do Worker opcional. [Rodada 042](2026-11-16-042-banco-p1-resultado-remoto.md) · [Medições](https://github.com/caiolunardi/GRADIP_Plataforma/blob/6828248735233c107dff93ba45d333bcc582b018/docs/banco/ensaios/P1_REMOTO.md#8-medições-e-limites) |
| Recuperação | Time Travel restaurou o ponto escolhido e removeu a mudança de controle. A exportação reordenada recarregou em D1 local vazio, com igualdade do ponto, integridade e zero violações de FK. [Rodada 042](2026-11-16-042-banco-p1-resultado-remoto.md) |
| Limites | Conferidos em 17/11/2026 os limites relevantes à capacidade. Por banco, 500 MB no Free e 10 GB no Paid. CPU por requisição HTTP de 10 ms no Workers Free. [Limites do D1](https://developers.cloudflare.com/d1/platform/limits/) · [Limites do Workers](https://developers.cloudflare.com/workers/platform/limits/) |

## Aceite do P1

- **ADR-B004.** A evidência sustenta a unidade de trabalho em batch único, com autorização e relógio no D1. O ensaio também sustenta incorporar NEGADO e CONFLITO ao mesmo batch. A atualização do ADR fica para a decisão do responsável. [ADR-B004](https://github.com/caiolunardi/GRADIP_Plataforma/blob/6828248735233c107dff93ba45d333bcc582b018/docs/banco/adr/ADR-B004-unidade-de-trabalho-em-um-batch.md)
- **ADR-B007 e CL-2.** A evidência sustenta manter o DDL anotado como fonte e usar a forma A no gerador das migrations. Para instruções isoladas enviadas a `prepare()`, preservar o tratamento de comentários que a prova local identificou. Registrar a escolha no aceite. [ADR-B007](https://github.com/caiolunardi/GRADIP_Plataforma/blob/6828248735233c107dff93ba45d333bcc582b018/docs/banco/adr/ADR-B007-ddl-anotado-como-fonte.md) · [CL-2](https://github.com/caiolunardi/GRADIP_Plataforma/blob/6828248735233c107dff93ba45d333bcc582b018/docs/banco/ensaios/P1.md#9-comparação-com-o-plano-e-efeito-nos-adrs-e-na-cl-2)
- **DP-16.** A projeção de 756 MB em dez anos usa as hipóteses de volume e ocupação do roteiro e fica acima da meta de 250 MB do Free. A decisão precisa estabelecer a estratégia de capacidade e como demonstrar folga de CPU nas operações pesadas. A matriz registra o cálculo de capacidade. A medição de CPU remota fica fora dos 55 itens executados. [Roteiro, seção 8](https://github.com/caiolunardi/GRADIP_Plataforma/blob/6828248735233c107dff93ba45d333bcc582b018/docs/banco/ensaios/P1_REMOTO.md#8-medições-e-limites)

O P1 fica pronto para a decisão do responsável com essas evidências. O P2 começa pelo núcleo de migrations `0001` a `0008` após o aceite do P1 e as decisões de entrada do pacote. [Plano de implementação](https://github.com/caiolunardi/GRADIP_Plataforma/blob/6828248735233c107dff93ba45d333bcc582b018/docs/banco/PLANO_IMPLEMENTACAO.md#5-pacote-p2-migrations-do-núcleo-unidade-de-trabalho-e-homologação)
