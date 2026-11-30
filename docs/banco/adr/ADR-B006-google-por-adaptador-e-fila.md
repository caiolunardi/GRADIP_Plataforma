# ADR-B006 — O Google é alcançado só por um adaptador Apps Script que busca tarefas numa fila

| Campo | Conteúdo |
|---|---|
| Data e estado | 12/11/2026; APROVADO (16/11/2026, pelo responsável, decisão D-039 do repositório), com a condição de implementação I-4 |

## 1. Contexto

Os documentos dos alunos estão no Drive institucional, os e-mails saem do Gmail do Serviço e os ofícios e certificados são gerados por modelos do Google Docs. Só o Apps Script, executado pela conta institucional, age no Workspace com a custódia que o legado já tem (princípio P17). O segundo parecer recomendou que a Cloudflare não guarde credencial do Google. O mandato (seção 9) diz que operações no Google não acontecem junto com a transação SQL.

## 2. Problema

Como a plataforma cria pastas, move arquivos, envia e-mails e gera documentos sem guardar credencial do Google na Cloudflare, sem perder o que foi pedido quando o Google falha e sem duplicar o efeito quando a tarefa é repetida.

## 3. Alternativas avaliadas

| Alternativa | Avaliação |
|---|---|
| Worker chamando as APIs do Google com conta de serviço | credencial do Google guardada na Cloudflare; a conta de serviço não é a conta do Serviço que hoje envia e guarda |
| Apps Script chamado pelo Worker como serviço web | o Worker esperaria o Google dentro da operação; falha do Google viraria falha da operação |
| Apps Script gravando direto no banco | segunda porta de escrita ([ADR-B001](ADR-B001-monolito-modular-escritor-unico.md), alternativa C) |
| Adaptador Apps Script que busca tarefas numa fila do banco pela API, executa e devolve o resultado | escolhida |

## 4. Decisão

O fato de negócio e a tarefa que ele exige nascem no mesmo batch (`int_tarefas`); o adaptador, um projeto Apps Script por ambiente, reserva tarefas pela API com um token de identidade da conta de execução, executa no Google e conclui pela API; o efeito no módulo é gravado na conclusão. O Worker nunca chama o Google. Cada tipo de tarefa declara como repetir não duplica o efeito (propriedade `gradipTarefa` no objeto do Google; reserva ENVIANDO e ENVIADA para e-mail, que nunca é reenviado sozinho). Arquivo nunca é sobrescrito nem enviado à lixeira pela plataforma ([INTEGRACOES_GOOGLE.md](../INTEGRACOES_GOOGLE.md)).

## 5. Justificativa

- Nenhuma credencial do Google na Cloudflare, nenhuma credencial da Cloudflare no Google (exceto, talvez, a cópia de segurança, DP-25).
- Falha do Google atrasa a tarefa, não desfaz o fato nem o perde (RI-10).
- A fila registra cada tentativa, o que dá reprocessamento e reconciliação.

## 6. Consequências

- A tela mostra "arquivo no Drive" só depois de o adaptador confirmar.
- O e-mail pode ficar em ENVIO_INCERTO, e só a equipe decide reenviar (INT-R05).
- O arquivo enviado pela página precisa esperar em algum lugar antes do Drive (DP-08).
- As cotas do Apps Script da conta de execução limitam a frequência do adaptador ([INTEGRACOES_GOOGLE.md](../INTEGRACOES_GOOGLE.md), seção 9).

## 7. Riscos

- **O token de identidade não funcionar como esperado (RI-15).** Ensaio no pacote P3; alternativa por HMAC, com o segredo nas propriedades do script e nos segredos do Worker.
- **Cota de execução ou de e-mail esgotada (RI-10).** As tarefas esperam; o painel técnico mostra a fila crescendo.
- **Restauração do banco não volta o Drive.** A propriedade `gradipTarefa` e a reconciliação permitem achar o que ficou sem registro (RI-09).

## 8. Data e estado de aprovação

Proposto em 12/11/2026, na rodada 1 da arquitetura de dados. Aprovado em 16/11/2026 pelo responsável, que aceitou a recomendação do confronto das três propostas depois da revisão independente (decisão D-039 do repositório). A aprovação tem uma condição de implementação, a incorporação I-4 do confronto: a reserva leva um identificador por tentativa e um prazo pelo relógio do banco, e um desfecho incerto marca a tarefa para reconciliação, sem reenvio automático. Ela entra no pacote P3, com o adaptador mínimo e os ensaios já previstos ([PLANO_IMPLEMENTACAO.md](../PLANO_IMPLEMENTACAO.md), seção 6).

**Implementação local da I-4 e ensaio do token (17/11/2026, mandato 09).** A migration 0042 dá a cada reserva um `reserva_id` novo, gravado na tarefa e na tentativa; a conclusão só vale com o `reserva_id` ativo e antes de `reservada_ate`, comparado com o instante da decisão do relógio do banco; o desfecho incerto do e-mail deixa a tarefa em FALHA_DEFINITIVA com `ENVIO_INCERTO`, que a reconciliação lista e só a equipe reprocessa, com `confirmar_reenvio` ([ensaios/P3.md](../ensaios/P3.md)). O token de identidade foi ensaiado no D1 local com um Google simulado: assinatura RS256, emissor, público do cliente OAuth do projeto, validade, e-mail verificado e conta de execução registrada, com a recusa de cada desvio. **O HMAC não foi adotado**: o ensaio local não mostra motivo para trocá-lo, e o que pode mostrar (latência do `getIdentityToken` e indisponibilidade das chaves do Google) só se mede na homologação, no ensaio E-6 do [roteiro](../ensaios/P3_HOMOLOGACAO.md). Se ele justificar o HMAC, o segredo vai pelo canal de configuração do Worker e pelas propriedades do script, e este ADR registra o risco.

## 9. Critérios para revisão

- O ensaio do pacote P3 reprovar o envio direto ao adaptador (DP-08) ou a identidade por token (RI-15).
- As cotas medidas da conta institucional não comportarem o volume de tarefas.
- A instituição oferecer outro meio aprovado de acesso ao Workspace.
