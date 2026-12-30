# Proposta de mandato CHAMADOS-IMP-1B01

**Para avaliação do responsável. Não autoriza implementação, ativação ou publicação.**

## Quando iniciar

Aguardar mandato expresso e o relatório da [observação da 1A](etapa-1a/OBSERVACAO.md). A entrega de 29/12 terminou com a chave desligada. São sete dias corridos de observação, incluindo cinco úteis de atendimento. Exigir lista completa, conferir totais e explicar falhas de medição. Registrar papéis não medidos e volume observado frente à hipótese D-27. Resolver recusas inesperadas e decidir qualquer ampliação de acesso antes da transição.

Conferir chefia em exercício nos setores que recebem pedidos, exceto os que usam “Qualquer pessoa do setor” em todos os serviços. No apoio financeiro, conferir vínculo e permissão pessoal até a correção setorial em PR próprio. GRADIP começa em “A chefia distribui”.

## Entrega proposta

Em branch e PR próprios, a partir da main conferida na abertura, entregar o percurso do pedido até o atendimento. Usar o [cronograma vigente](CRONOGRAMA.md), a linha 1B e a virada do [cronograma REV-02](rev-02/CHAMADOS-AUD-01_CRONOGRAMA_DEFINITIVO.md), com as [decisões posteriores](../../Contexto/DECISOES.md). Consultar o legado dos serviços atingidos e preservar as regras já aceitas.

1. **Filas e painel.** Minha fila, painel da chefia por pessoa, cobertura e afastamentos, pedidos sem responsável, “Com a equipe desde” e Pedidos anteriores com filtros, paginação e HIS-R09. Conferir cartões na lista e ao arrastar, teclado e celular sem corte de texto.
2. **Movimentação.** Atribuir com prévia, transferir com recado persistido, devolver e transferir em lote de 100 UUIDs por JSON e `json_each`. Garantir atomicidade, repetição segura, concorrência e coerência entre fila, aviso, rota e histórico. Cancelar o aviso no lote da transferência (AVI-R11) e sinalizar envio parado (AUD-A01-02).
3. **Alcance efetivo.** Aplicar no servidor a regra observada, incluindo conta setorial, leitura de documentos, intercâmbio antes de agrupar, subconsultas e totais, consultas de diploma, criação de processo (N-04) e conferência dos dois lados do vínculo. Preservar a separação Graduação/Contabilidade. Verificar acesso direto, listas, anexos e gravações. Em fila aberta, provar que dois servidores não concluem o mesmo pedido.

## Provas obrigatórias sobre o histórico

| Referência | Critério de aceite |
| --- | --- |
| SA-01 e D-62 | Gravar os identificadores dos setores de origem e destino em cada movimento. A primeira entrada não tem origem. Transferir de X para Y, mudar a lotação da pessoa e demonstrar que o movimento continua X → Y. Sem movimento, recuperar o setor do serviço vigente na conclusão. |
| Ressalva 03 · Autoridade exercida | Identificar por execução o autor, o cargo em exercício e qual autoridade permitiu o ato, sem deduzir pelo cargo atual. Provar um ato exclusivo de mestre durante substituição e o controle de uma substituta comum recusada sem alteração. Conferir a concordância entre evento e histórico. |
| Ressalva 06 · Responsável na conclusão | Preservar ordem inequívoca entre movimentação e encerramento, mesmo com horários iguais. Provar transferência antes e depois do encerramento, inclusive conclusão sem responsável individual. Deve ser possível recuperar setor e responsável de cada conclusão sem usar a lotação atual. Na etapa 2, verificar que reabrir e transferir não muda a atribuição da primeira avaliação. |

## Evidência, entrega e limites

- Mapear os critérios da linha 1B da REV-02 para provas e resultados. Repetir G-19 com transferência real no ambiente de teste. Incluir AT-09 em D1 real autorizado, AT-10, AT-12, AT-14B, AT-19 e AT-21. Registrar separadamente tudo que depender de infraestrutura ou autorização.
- Usar dados fictícios. Aproveitar provas válidas de componentes inalterados. Entregar matriz de aceite, roteiro de virada e retorno, CI e VL 1.0 do SHA final e revisão independente de segurança. Parar no PR em rascunho para aceite.
- Reservar para outra autorização a integração e a virada. Antes de ativar, copiar o D1 e contar abertos por formulário. Na entrada, manter os abertos sem responsável, sem distribuição automática. Conferir prévia e soma das filas (G-27). Na volta, preservar as atribuições e restaurar o comportamento anterior enquanto não houver chamado aberto. Com chamado aberto, a chave da 1B não pode ser desligada.
- Antes da etapa 2, comprovar uma semana de uso sem pedido perdido e a Frente A completa em produção. Não confundir essa semana com a observação da 1A.
- Ficam fora desta entrega a correção da herança setorial BUSP, Apps Script, chamados de outros assuntos, pesquisa, pareceres, relatórios e integração com Hermes. Preservar os registros da [CHAMADOS-ARQ-02](avaliacao/CHAMADOS-ARQ-02_AVALIACAO_E_REGISTROS.md) necessários às fases futuras.
