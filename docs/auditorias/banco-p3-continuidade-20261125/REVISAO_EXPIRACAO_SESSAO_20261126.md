# Sessão EQUIPE de ensaio — expiração comprovada

26/11/2026. Revisão documental do complemento do Grokbot em PR32,commit `38b3aa894b34598df14d6157f439919bb881f149`, e do relatório enviado pelo responsável. **Aceita a prova de encerramento da pendência operacional da sessão cujo cookie foi perdido.** Não houve nova consulta D1/Google ou teste de produto pelo revisor.

## Evidência

- Sessão EQUIPE,evento de início148. Prazo:26/11/2026 às20:17:17.521 de Brasília. Encerramento:20:20:03.375,`motivo_encerramento=EXPIRACAO`,aberta=false.
- Evento171:`ACE.SESSOES.EXPIRAR`,SUCESSO,ROTINA_AGENDADA,`expiradas=1`,ocorrido exatamente no mesmo instante do encerramento.
- Leitura do executor às20:32:37.931; relógio D1 às20:32:48.874,posterior ao encerramento. Preflight institucional JA_APLICADA,conta e UUID conferidos contra P2.
- Intervalo entre prazo e encerramento:165,854segundos,aproximadamente2min46s,compatível com a rotina de cinco minutos.

A correlação usa o instante exato e a contagem de uma expiração. O evento não fornece entidade_id da sessão. Isso é compatível com a operação original,que registra o total e encerra sessões vencidas com o mesmo INSTANTE. A prova é aceita para esta pendência com esse limite explícito; não é apresentada como vínculo direto de auditoria por chave da sessão.

O executor relata que não criou login substituto,não chamou logout e não escreveu no banco para forçar o encerramento. A atualização automática da rotina é o efeito real observado. O hash do original privado é referência do executor; o revisor não acessou esse original.

## Integridade e registro

Conferidos os três SHA-256 citados no relatório: JSON da sessão,REGISTRO_CONTINUIDADE e MANIFESTO_PACOTE. Tamanhos dos dois primeiros também conferem com o manifesto. O commit fonte modifica somente os dois documentos e acrescenta o JSON da sessão. A [cópia sanitizada](SESSAO_EQUIPE_EXPIRACAO_20261126.json) é idêntica em bytes ao JSON publicado; os valores completos de verificação ficam no [fecho](FECHO_EXPIRACAO_SESSAO_20261126.json).

Fonte imutável:[complemento do executor](https://github.com/caiolunardi/GRADIP_Plataforma/blob/38b3aa894b34598df14d6157f439919bb881f149/docs/auditorias/banco-p3-b4-homologacao-20261126/sessao-equipe-expiracao-sanitizado.json).

## Saldo e continuidade

**Saldo vigente:28 itens não condicionais abertos**,conforme a revisão LA do PR35. Os31 citados no relatório são o corte anterior a essa revisão. Esta prova encerra uma pendência operacional,sem fechar novamente H11 nem reduzir o saldo de critérios H/E. H12 continua parcial; B5 e S2–S4 permanecem pendentes. A prova não mede CPU da rotina nem o intervalo do gatilho do adaptador.

B5 segue no encaminhamento autorizado de27–29/11. FAIL dos drivers,teto de dois e-mails e restrições anteriores preservados. Nenhuma nova autorização de deploy,merge,restauração ou envio decorre deste registro.
