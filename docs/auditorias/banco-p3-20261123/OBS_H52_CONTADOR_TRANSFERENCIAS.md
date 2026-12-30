# H-52 — Errata documental do contador de tentativas

Rodada 095, 23/11/2026. Produto fixo `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`.

O roteiro original `docs/banco/ensaios/P3_HOMOLOGACAO.md`, H-52, diz que a repeticao acresce uma tentativa ao bilhete. O codigo original tem uma semantica mais precisa: `doc_bilhetes.tentativas` conta **transferencias abertas**, nao todas as apresentacoes de bilhete.

Em `worker/banco/modulos/doc.mjs`, DOC.BILHETE.USAR so incrementa `tentativas` e troca a transferencia quando `concluido_em IS NULL`. A apresentacao posterior a conclusao gera outro evento de uso, com `detalhe_json.concluido = 1`, e devolve o documento concluido. Em `adaptador/apps-script/Nucleo.js`, esse retorno sai antes das chamadas que procuram/criam arquivo no Drive e antes de concluir outra transferencia.

As provas locais com API/Nucleo originais e a leitura real do D1 enviada pelo responsavel concordam: duas apresentacoes bem-sucedidas (uma abre transferencia, a outra ve concluido), uma tentativa, uma conclusao, uma mudanca para NO_DRIVE e um documento. O painel real tambem recebeu `ja_concluido: true` na reapresentacao.

Critério coerente com o produto para este subcaso: `tentativas` fica em 1 apos a primeira transferencia concluida; a reapresentacao deve acrescentar o evento de uso sem abrir outra transferencia ou criar outro arquivo. Nao contar a segunda apresentacao como segunda transferencia. A verificacao direta de unicidade no Drive continua pendente na rodada 095.

Trata-se de inconsistencia documental nao bloqueante da funcionalidade observada. A errata fica registrada nesta branch de auditoria; nao foi alterado o produto, a migration aplicada ou a branch do autor. Nao e evidência de H-54 (vencimento) ou de retomada de transferencia incompleta, cujos contadores podem subir.
