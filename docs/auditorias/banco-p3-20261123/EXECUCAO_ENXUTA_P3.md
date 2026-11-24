# Execucao enxuta dos testes restantes — rodada118

Responsavel confirmou continuidade dos testes completos e pediu enxugar/agrupar o que for possivel. Mantido o escopo P3 integral e o gate antes de conectar P4; nao adotado o recorte de piloto sugerido na rodada117. Nao eliminar criterio nem transformar preparo local em aprovacao remota.

Reduzir interacoes, nao cobertura: reaproveitar provas encerradas; uma preparacao/backup por lote compativel; um fecho agregado com casos e contagens; esperas reais automaticas/em paralelo; diagnostico seguro no proprio JSON. Nao repetir positivos para alimentar novamente o mesmo checklist.

| Bloco | Casos/recursos | Agrupamento operacional |
|---|---|---|
| Acesso — vigencia | H22/H25/H26 ENCERRADOS na rodada119 | Provas reais do nucleo/D1 recebidas; nao repetir. |
| Acesso — sessoes | H11/H13 | Planejar mesma sessao de teste para expiracao e ultimo uso/custo; aproveitar intervalo para observacao. Preparacao ainda pendente. |
| Acesso — tokens/entrada | H04a/H04g/H05/H06 | Agrupar por conta/token real necessario; reaproveitar cliente OAuth diferente ja configurado se satisfizer a receita. Expiracao de token exige prazo real. Nao substituir prova Google por JWT fabricado. |
| Acesso — retirada | H04e/H04f/H12/H48 | Agrupar bloqueio/revogacao e conferir no mesmo fecho. Executar depois dos casos que ainda usam a admissao. Provas de novo login exigem Google real. |
| Workspace/escopo | L3,8 H | Um preparo e fecho por conjunto de contas,login uma vez por conta quando possivel. Registrar indisponibilidade real de conta,sem aprovar por simulacao. |
| Fila/Google | L4,8 H,inclui H31 com seis tipos restantes | Agrupar fixtures/recursos e ciclo de tarefas; comparar efeitos uma vez por tipo. Envio direto ja aprovado nao substitui upload pela fila. Testes de perda/reserva usam seus prazos reais. |
| Auditoria/reconciliacao | L5,5 H+E3 | Reaproveitar objetos ficticios de L4,alteracoes controladas e fecho D1/Drive/ancoras conjunto. |
| Recuperacao D1 | L6,H37 | Preparo proprio,isolamento e autorizacao operacional de restauracao conforme D040; nao misturar com banco que guarda as provas. |
| Observacao | L7,H39+4 E | Coletar metricas/cotas/custo/recibos em paralelo. H39 tem31o dia ou pendencia explicita,E1 requer um dia. E6 so se acionado pelos resultados de E1. |
| Fecho pendente de envio | H43,L1 | Apenas leitura D1 apos cron; nao repetir fixture,Drive ou envio. |

As linhas desta tabela sao agrupamentos de trabalho,nao promessa de dez comandos. Alguns compartilham recursos; outros exigem conta/medicao/recuperacao propria. O roteiro atual implementa o primeiro bloco; os demais dependem de preparacao e validacao antes de serem entregues ao responsavel.

H22/H25/H26 seguem PENDENTES ate retorno remoto e avaliacao de alcance; matriz inalterada17 H encerrados(um com errata),2 parciais,35 pendentes e5 E pendentes,E6 condicional nao acionado.37 H+5 E em aberto. Nao prometer numero de comandos/rodadas sem considerar as dependencias.


## Atualizacao119

Matriz:20 H encerrados(19 ENCERRADO+1 ENCERRADO_COM_ERRATA),32 pendentes e2 parciais=34 H em aberto;1 E encerrado,5 E pendentes eE6 condicional nao acionado.39 itens nao condicionais em aberto,nunca39 comandos garantidos. P3 integral e passagem ao P4 continuam pendentes.

Proximo agrupamento recomendado: H11/H13(sessao expirada e custo/limitacao de ultimo_uso_em),a preparar sem repetir os casos encerrados. H11 exige demonstrar prazo de cinco minutos e encerramento EXPIRACAO pela rotina; H13 exige medir escritas,nao apenas ausencia de erro. Nao declarar essas linhas aprovadas por analogia com H09/H10. H43 continua aguardando rotina diaria e leitura D1 posterior,sem repetir Drive/envio. Manter execucao integral/agrupada da rodada118.
