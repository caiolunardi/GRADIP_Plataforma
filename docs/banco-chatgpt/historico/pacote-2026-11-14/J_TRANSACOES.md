# J — Integridade, concorrência e idempotência

## Operação A: concluir abertura de habilitação

**Entrada:** sessão OIDC válida, id do pedido, `expectedVersion`, ação, observação da equipe, `Idempotency-Key` e `correlationId` do servidor. **Pré-condição:** grant ativo de servidor, pedido do tipo correto, versão, janela/política, sem alteração posterior.

**Transação proposta:** validar permissão atual e estado → `UPDATE academic_request SET status=?,version=version+1,... WHERE id=? AND version=?` → triggers de autorização e histórico + auditoria → INSERT de `integration_job` se houver e-mail, com chave única → COMMIT. Com retorno `rowcount=0`: `409 CONFLICT` sem efeito. Revogação anterior à escrita: aborta `AUTH_NOT_CURRENT`, sem efeito. Usuário que clica duas vezes: mesma chave dá o mesmo resultado, payload divergente dá `409 IDEMPOTENCY_MISMATCH`.

**Garantia atual:** `UPDATE` com versão e triggers + atomicidade auditória em SQLite local testados. **Não há API HTTP implementada nem job criado nesse mesmo lote no teste**. Em D1, o uso de `batch()` exige comando DML auto-condicional, porque um SELECT prévio separado fica vulnerável a TOCTOU; validar transações de múltiplas instruções e rollback no executor real.

## Operação B: enviar solicitação de exclusão / trancamento

Verificar identidade do estudante no token, período vigente e número de disciplinas 1–6; inserir cabeçalho + cada item + comprovante idempotente + auditoria **atomicamente**. Se qualquer item quebrar disciplina duplicada, número de turma ou integridade, reverter a operação inteira. Resubmissão nova permitida por regra funcional quando declarada; não confundir com reexecução por erro de rede. **Ainda não testado como operação composta HTTP/SQL.**

## Operação C: colação e documentos

Criar o protocolo na transação relacional, gravar intenção de processamento em job e confirmar recebimento apenas após persistência local. Fora da transação, serviço Google faz upload; armazena referência física, checksum e versão; associa à pessoa e ao pedido específico. Em timeout após upload, procurar por `external_idempotency_key`/metadata antes de tentar novamente. Nunca apagar pasta da pessoa nem arquivo antigo com simples `DELETE` de processo. Reutilização precisa de consentimento/seleção explícita.

## Operação D: grade departamental

Controle otimista por `grade_submission.version`, validação de papel/departamento no momento do write; ofertas compõem snapshot ratificável. Ratificação registra **hash do conjunto de ofertas**, quem decidiu e carimbo, sem alteração posterior silenciosa. Publicação resulta numa versão estável para leitura pública. **O baseline ainda não implementa hash de snapshot nem todos os guards**.

## Concorrência e modelo de falha

- Uma conexão SQL escreve em ordem serial; testes com duas conexões SQLite verificam perda de atualização por `WHERE version=?`. Não confundir concorrência de laboratório com throughput de Workers/D1 em produção.
- `SELECT` seguido por `UPDATE` independente permite corrida. Guardas do SQL não dispensam verificação de direitos de *leitura* no Worker.
- A auditoria por trigger está na mesma instrução: um erro de auditoria rejeita a alteração (teste de falha induzida). O envio Google não participa desta transação.
- NUNCA prometer exatamente-uma-vez para API externa sem mecanismo de idempotência verificável. Contrato mínimo: **at-least-once com deduplicação e reconciliação explícitas**.

## Matriz compacta de provas

`tests/run_sqlite.py`: 03/FK/unique; 05/permission insert; 07–12/versionamento, autorização, auditoria e revogação; 13–15/imutabilidade; 16/rollback; 17–18/idempotência; 25–26/duas conexões; 30–36/schema/extensão/rebuild. Ver Q para limitações.
