# Cliente configurado; primeiro ciclo manual do Apps Script

23/11/2026. Produto fixado em 5c8376c. Responsavel enviou **cliente_adaptador_p3 OK**: operacao INT.CLIENTE.SALVAR com HTTP 200/SUCESSO, ADAPTADOR_WORKSPACE ativo/configurado, login EQUIPE/MANUAL e saida 200 com sessao encerrada. Isso exercitou a autorizacao de int.ADMINISTRADOR na API. Nao prova ainda o token da execucao Apps Script, reserva/conclusao, Drive, Gmail ou ancoras.

## Observacao de diagnostico P3-OBS-01

O Nucleo.ciclo original usa `(r && r.tarefas) || []` apos chamar reservar. Codigo.js retorna o JSON do Worker sem conservar o status HTTP. Assim, uma recusa JSON sem tarefas tambem pode virar lista vazia no log normal do ciclo. Nao e execucao indevida: a tarefa nao e executada; e ambiguidade de observabilidade para esta homologacao. Nao interpretar `tarefas: []` como prova de autenticacao.

Outra limitacao: a rota reservar valida o token primeiro, mas retorna SUCESSO/tarefas vazias antes da guarda de INT.TAREFA.RESERVAR se nao encontrar candidatas. Sem tarefa, nao exercita a comparacao da conta executora com o cadastro. O diagnostico distingue **CONEXAO_OK_FILA_VAZIA**, com token/transporte validados, de **CICLO_OK_COM_TAREFA**, que passou pela reserva/conclusao. Nenhum desses resultados aceita o P3 inteiro.

## Passo manual preparado

Adicionar **um arquivo separado** `DiagnosticoCicloP3` no projeto Apps Script institucional dedicado de homologacao. Copiar o conteudo de DiagnosticoCicloP3.js para esse arquivo; preservar Codigo.js, Nucleo.js e appsscript.json. O arquivo nao contem valor de conta ou recurso privado. Nao implantar Web App nem criar gatilho para essa funcao.

Executar **diagnosticarCicloP3** manualmente pelo editor, com a **mesma conta institucional** que executou diagnosticoIdentidade e foi cadastrada como executora. O Gmail administrador e somente o ator do cadastro no portal, nao a conta desta execucao.

A funcao confere AMBIENTE=homologacao, CLIENTE=ADAPTADOR_WORKSPACE e URL exata do Worker. Usa a trava do script e o Nucleo.ciclo/fachada_ originais. Instrumenta somente o transporte para conservar HTTP e codigos, recusar respostas invalidas e limitar a reserva a **uma tarefa existente na fila de homologacao**. Se houver tarefa, executa o efeito de teste correspondente (Drive/Gmail/planilha) e tenta concluir no Worker; nao e consulta somente de leitura. Nao cria tarefa de teste, arquivo arbitrario ou gatilho por conta propria.

O JSON do registro tem status/codigos/contagens e tipos/resultados, sem token, e-mail, payload, ID de tarefa/reserva, ID de recurso Google ou corpos brutos. Enviar somente essa linha JSON. Se o ciclo falhar depois da reserva, `efeito_pode_ter_ocorrido` sinaliza a incerteza; nao assumir que nada foi gravado no Google. Preservar o resultado para diagnostico antes de repetir.

## Resultados possiveis

| Resultado | Alcance |
|---|---|
| CONEXAO_OK_FILA_VAZIA | Token e transporte funcionaram; falta tarefa para exercitar conta executora, efeito e conclusao. |
| CICLO_OK_COM_TAREFA | Uma tarefa executada com SUCESSO e conclusao aceita; conferir o tipo e o efeito de teste. |
| CICLO_COM_FALHA_DE_TAREFA | Transporte/conclusao funcionaram, mas a tarefa informou falha. Conferir tipo/codigo. |
| INTERROMPIDO | Conferir provas HTTP/erro ou configuracao local; sem declarar integracao aprovada. |

## Verificacao

**13/13 controles locais**, com Nucleo.js original e fachadas/HTTP Google simulados: fila vazia, uma tarefa, token/conta recusados, HTML, rede, ambiente divergente, trava ocupada, conclusao recusada, efeito Google com falha, lista ausente/excessiva e erro privado omitido. Trava liberada e ausencia de dados privados nos logs conferidas. Nenhuma execucao real de Apps Script ou operacao remota pelo auditor. Codigo original, Worker e migrations intactos.

Depois do retorno: diagnosticar divergencias ou preparar uma tarefa sintetica apropriada se a fila estiver vazia; conferir efeito/conclusao e so entao prosseguir aos demais ensaios e ao gatilho. H/E, inclusive H-51 a H-56, parametros separados propostos e aceite integral do P3 ainda pendentes.
