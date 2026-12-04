# Revalidação independente — correções B7 / PR #73

Revisão só local. Não houve correção do produto, merge, publicação, D1 remoto nem serviço Google real. Este texto não registra aceite do responsável.

## Revisões

| Papel | SHA |
|---|---|
| Head revalidado | `7c1937814ca04d735343c44b31436ca397d415d1` |
| Árvore | `c44eb53675db4d28f0af1437a0f2c5e46f5b8660` |
| Pai imediato, já auditado | `fa74994d038ccd99829295c61c6f7e47b54b1893` |
| Base original do PR | `4a566b511ac8517d7b2ee39e1e206ab2ab45a93c` |
| Auditoria anterior | `5d819f0cfc626393cec78794639e12497873aec9` |

O head do PR #73 era esse SHA no início e no encerramento. A comparação principal é `7c19378` contra `fa74994`. As 31 migrations desse intervalo são idênticas; esta rodada não cria nem altera SQL.

## Respostas

1. **O head fixado está apto à integração?** Sim. Aptidão de código: APTO, para `7c19378`.
2. **Sobrou defeito de código que precise ser corrigido antes da abertura?** Não identifiquei defeito de código remanescente com esse efeito. Os cinco achados anteriores ficaram corrigidos nas provas abaixo.
3. **O que é só homologação real?** Publicação do Worker e da versão do Web App, escopo Docs, Drive/Docs/Gmail reais, PDF institucional do Júpiter, modelos, signatário, cerimônia, destinatários, cotas e conjuntos ativos. Documento antigo sem resumo e tamanho continua ilegível neste fluxo até reconciliação legítima; isso está documentado e não é regressão dos envios novos.
4. **As alegações do executor se confirmaram?** Sim, nas contagens e nos quatro controles antes/depois. A pausa entre commit e reação é de duas operações do serviço local, não corrida HTTP. O próprio relatório já dizia isso, e o código do teste confirma.

## Cada achado

### B7-AUD-004 — Corrigido

Prova executada. No código antigo, o teste original falha: a conta remetente grava outro RG na ficha. No código novo, o mesmo teste passa. O predicado `podeAlterarColacao` deixa o remetente escrever só enquanto a identificação está pendente; depois, exige a pessoa confirmada. O teste novo do executor mostra que um plano preparado antes da decisão, ao ser executado depois, recebe recusa e não cria versão nem bilhete. A titular consegue corrigir e pedir bilhete. O formulário do remetente devolve só protocolo e situação.

Teste adicional desta revalidação: outra conta não corrige o pedido pendente, e a vinculação não preenche a pessoa da identidade remetente. A identidade continua pendente e sem pessoa.

Inferência, não uma corrida medida: a revalidação no batch vale para qualquer escrita que use esse predicado, porque a guarda relê a condição na execução. Não medi duas requisições HTTP simultâneas.

Não impede integração nem exige correção antes da abertura.

### B7-AUD-005 — Corrigido

Prova executada. No código antigo, a correção com divergência troca o RG da ficha. No novo, a ficha permanece e o encaminhamento volta `CORRECAO_RETIDA` / `DIVERGENCIA_APONTADA`. O teste do executor compara também habilitações e documentos e mostra que repetir a mesma operação não duplica o evento. A primeira identificação de um pedido pendente, mesmo depois de uma correção ainda não encaminhada, continua aplicando a versão elegível. A condição exige um encaminhamento anterior bem-sucedido, então não retém o fluxo inicial.

Não impede integração nem exige correção antes da abertura.

### B7-AUD-002 — Corrigido para a sequência alegada

Prova executada, com limite explícito. O teste original passa: a resposta inclui a retenção. O teste novo pausa o serviço depois que o lote da correção já voltou do banco e antes da reação. Nesse intervalo, a equipe grava outro RG e inicia a conferência. A reação então devolve retenção, preserva o RG da equipe e grava um único evento público. Não é corrida de duas requisições HTTP; não tentei fabricar essa corrida porque o agendamento não seria determinístico sem alterar o produto.

O formulário e Meus pedidos usam o mesmo texto de aviso. A jornada Chromium, reexecutada aqui, recarrega a página e abre Meus pedidos com esse aviso. A linha do tempo usa o evento de correção retida, não o de encaminhamento aplicado.

Não impede integração. A limitação que permanece é a ausência de prova HTTP simultânea, não um defeito demonstrado.

### B7-AUD-001 — Corrigido

Prova executada. No código antigo, a fachada entrega bytes quando o resumo não vem. No novo, o mesmo caso recusa. O Worker exige resumo de 64 dígitos hexadecimais minúsculos e tamanho inteiro de 1 a 10 MiB antes de marcar o bilhete como usado. O teste do executor anula o resumo e o tamanho, vê a recusa com o bilhete ainda livre, e só então a leitura válida consome o bilhete. A fachada compara resumo e tamanho dos bytes. Resumo divergente, tamanho divergente e arquivo acima do limite não entregam conteúdo.

Documento migrado sem esses metadados fica ilegível até receber resumo e tamanho reais. Envio novo já exige os metadados. Isso é incompatibilidade operacional documentada, não regressão do fluxo que grava o arquivo com resumo.

Não impede integração.

### B7-AUD-003 — Corrigido

Prova por inspeção e pelos conferidores. Plano e READMEs de Colação e Diplomas apontam para 0061, 0062 e 0063. As propostas 24 e 25 ficam identificadas como histórico. Nenhuma migration ou DDL mudou entre `fa74994` e `7c19378`. O conferidor de migrations fechou 162/162.

Não impede integração.

## Achados novos

Nenhum defeito novo foi reproduzido. A atualização do teste de movimentação está correta: depois da vinculação, o remetente recebe recusa e a titular conclui a transferência. As verificações de pasta provisória e de histórico do arquivo permanecem.

## Aptidão e abertura

**Integração do código `7c19378`:** APTO.

**Abertura aos alunos com e-mail real:** ainda não, só por homologação. Publicar a revisão fixada, autorizar Docs, configurar modelos, cerimônia e signatário, conferir conjuntos e uma amostra real de históricos, e só então abrir a janela. Simulador não homologa produção.
