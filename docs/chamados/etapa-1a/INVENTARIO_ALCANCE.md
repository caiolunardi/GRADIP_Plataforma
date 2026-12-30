# Inventário do alcance das operações

> Gerado por `node scripts/inventario-alcance.mjs --gravar`. Não edite à mão: o teste `tests/banco/alcance_inventario.test.mjs` compara.

## Contagens

| Origem | Total | Por exigência |
| --- | ---: | --- |
| Catálogo do código (`montarCatalogo()`) | 258 | 35 CONTA_INSTITUCIONAL, 205 PERFIL, 1 PUBLICO, 17 SISTEMA |
| Sem as operações dos chamados | 217 | 34 CONTA_INSTITUCIONAL, 168 PERFIL, 1 PUBLICO, 14 SISTEMA |
| Operações da 1A (`ATE.*`) | 14 | 14 PERFIL |
| Operações da 1B (`ATE.*`) | 23 | 23 PERFIL |
| Registros em `ace_operacoes` | 282 | 39 CONTA_INSTITUCIONAL, 221 PERFIL, 1 PUBLICO, 21 SISTEMA |
| Só no banco, sem código | 24 | 4 CONTA_INSTITUCIONAL, 16 PERFIL, 4 SISTEMA |

A referência histórica de 189 operações (148 `PERFIL`, 27 `CONTA_INSTITUCIONAL`, 1 `PUBLICO` e 13 `SISTEMA`) é a linha "Sem as operações dos chamados". As "4 só no SQL" da arquitetura são só as de `CONTA_INSTITUCIONAL`; contando todas as exigências, os registros sem código são os da última linha.

| Tipo de alcance | Operações | Observada na 1A |
| --- | ---: | --- |
| PEDIDO | 53 | sim |
| CONJUNTO | 17 | sim |
| CONFIGURACAO | 7 | sim |
| MESTRE | 1 | sim |
| CARGO | 21 | não |
| FILAS | 36 | não |
| TITULAR | 31 | não |
| SISTEMA | 17 | não |
| DISPENSA | 75 | não |

## PEDIDO

| Operação | Natureza | Serviço | Como acha o pedido ou o conjunto |
| --- | --- | --- | --- |
| `BUSP.DOCUMENTO.ABRIR` | LEITURA | BUSP | pedido em `id` |
| `BUSP.FINANCEIRO.ABRIR` | LEITURA | BUSP.FINANCEIRO | pedido em `id` |
| `BUSP.FINANCEIRO.CONFIRMAR` | ALTERACAO | BUSP.FINANCEIRO | pedido em `id` |
| `BUSP.FINANCEIRO.DOCUMENTO_ABRIR` | LEITURA | BUSP.FINANCEIRO | pedido em `id` |
| `BUSP.PEDIDO.ABRIR` | LEITURA | BUSP | pedido em `id` |
| `BUSP.PEDIDO.AVISAR` | ALTERACAO | BUSP | pedido em `id` |
| `BUSP.PEDIDO.CANCELAR` | ALTERACAO | BUSP | pedido em `id` |
| `BUSP.PEDIDO.EMITIR` | ALTERACAO | BUSP | pedido em `id` |
| `COL.DOCUMENTO.ABRIR` | LEITURA | COL | pedido em `id` |
| `COL.PEDIDO.ABRIR` | LEITURA | COL | pedido em `id` |
| `COL.VERSAO.ABRIR` | LEITURA | COL | pedido em `id` |
| `DIP.ALUNO.AVISAR` | ALTERACAO | DIP | processo de diploma em `id` |
| `DIP.DOCUMENTO.ABRIR` | LEITURA | DIP | processo de diploma em `id` |
| `DIP.DOCUMENTO.DESVINCULAR` | ALTERACAO | DIP | processo de diploma em `id` |
| `DIP.DOCUMENTO.ENVIAR` | ALTERACAO | DIP | processo de diploma em `id` |
| `DIP.DOCUMENTO.GERAR` | ALTERACAO | DIP | processo de diploma em `id` |
| `DIP.DOCUMENTO.RETOMAR` | ALTERACAO | DIP | processo de diploma em `id` |
| `DIP.ENCAMINHAMENTO.EXECUTAR` | ALTERACAO | COL e DIP | pedido em `id`; cria processo DIP |
| `DIP.ETAPA.SALVAR` | ALTERACAO | DIP | processo de diploma em `id` |
| `DIP.HABILITACAO.SALVAR` | ALTERACAO | DIP | processo de diploma em `id` |
| `DIP.HISTORICO.ANALISAR` | ALTERACAO | DIP | processo de diploma em `id` |
| `DIP.HISTORICO.CONFIRMAR` | ALTERACAO | DIP | processo de diploma em `id` |
| `DIP.NOTA.ACRESCENTAR` | ALTERACAO | DIP | processo de diploma em `id` |
| `DIP.PEDIDO.VINCULAR` | ALTERACAO | DIP e COL | processo de diploma em `id`; COL em `solicitacao_id` |
| `DIP.PROCESSO.ABRIR` | LEITURA | DIP | processo de diploma em `id` |
| `DIP.PROCESSO.ADICIONAR` | ALTERACAO | DIP | processo de diploma em `id`; cria processo DIP |
| `DIP.PROCESSO.CANCELAR` | ALTERACAO | DIP | processo de diploma em `id` |
| `DIP.PROCESSO.SALVAR` | ALTERACAO | DIP | processo de diploma em `id` |
| `EXC.ALUNO.AVISAR` | ALTERACAO | EXC | pedido em `id` |
| `EXC.ITEM.DECIDIR` | ALTERACAO | EXC | pedido em `id` |
| `EXC.ITEM.REABRIR` | ALTERACAO | EXC | pedido em `id` |
| `EXC.NOTA.ACRESCENTAR` | ALTERACAO | EXC | pedido em `id` |
| `EXC.PEDIDO.ABRIR` | LEITURA | EXC | pedido em `id` |
| `HAB.ALUNO.AVISAR` | ALTERACAO | HAB | pedido em `id` |
| `HAB.NOTA.ACRESCENTAR` | ALTERACAO | HAB | pedido em `id` |
| `HAB.PEDIDO.ABRIR` | LEITURA | HAB | pedido em `id` |
| `HAB.PEDIDO.CONCLUIR` | ALTERACAO | HAB | pedido em `id` |
| `HAB.PEDIDO.INDEFERIR` | ALTERACAO | HAB | pedido em `id` |
| `HAB.PEDIDO.REABRIR` | ALTERACAO | HAB | pedido em `id` |
| `MIX.DECISOES.SALVAR` | ALTERACAO | MIX_INC e MIX_EXC (o da modalidade) | pedido em `id` |
| `MIX.PEDIDO.ABRIR` | LEITURA | MIX_INC e MIX_EXC (o da modalidade) | pedido em `id` |
| `SOL.IDENTIFICACAO.ANEXO_ABRIR` | LEITURA | SOL.IDENTIFICACAO | pedido em `id` |
| `SOL.IDENTIFICACAO.DECIDIR` | ALTERACAO | SOL.IDENTIFICACAO | pedido em `solicitacao_id` |
| `TRP.ALUNO.AVISAR` | ALTERACAO | TRP | pedido em `id` |
| `TRP.ITEM.DECIDIR` | ALTERACAO | TRP | pedido em `id` |
| `TRP.ITEM.REABRIR` | ALTERACAO | TRP | pedido em `id` |
| `TRP.NOTA.ACRESCENTAR` | ALTERACAO | TRP | pedido em `id` |
| `TRP.PEDIDO.ABRIR` | LEITURA | TRP | pedido em `id` |
| `TRT.ALUNO.AVISAR` | ALTERACAO | TRT | pedido em `id` |
| `TRT.PEDIDO.ABRIR` | LEITURA | TRT | pedido em `id` |
| `TRT.PEDIDO.CONCLUIR` | ALTERACAO | TRT | pedido em `id` |
| `TRT.PEDIDO.INDEFERIR` | ALTERACAO | TRT | pedido em `id` |
| `TRT.PEDIDO.REABRIR` | ALTERACAO | TRT | pedido em `id` |

## CONJUNTO

| Operação | Natureza | Serviço | Como acha o pedido ou o conjunto |
| --- | --- | --- | --- |
| `BUSP.FINANCEIRO.LISTAR` | LEITURA | BUSP.FINANCEIRO | menu do serviço |
| `BUSP.PAINEL.RESUMO` | LEITURA | BUSP | menu do serviço |
| `BUSP.PEDIDOS.LISTAR` | LEITURA | BUSP | menu do serviço |
| `COL.PEDIDOS.LISTAR` | LEITURA | COL | menu do serviço |
| `DIP.PROCESSOS.LISTAR` | LEITURA | DIP e COL | menu do serviço |
| `DIP.RELATORIO.GERAR` | LEITURA | DIP | relatório |
| `DIP.RESUMO.CONSULTAR` | LEITURA | DIP e COL | menu do serviço |
| `EXC.PEDIDOS.LISTAR` | LEITURA | EXC | menu do serviço |
| `EXC.RELATORIO.GERAR` | LEITURA | EXC | relatório |
| `HAB.PEDIDOS.LISTAR` | LEITURA | HAB | menu do serviço |
| `HAB.RELATORIO.GERAR` | LEITURA | HAB | relatório |
| `MIX.PEDIDOS.LISTAR` | LEITURA | MIX_INC e MIX_EXC | menu do serviço |
| `SOL.IDENTIFICACAO.FILA_CONSULTAR` | LEITURA | SOL.IDENTIFICACAO | menu do serviço |
| `TRP.PEDIDOS.LISTAR` | LEITURA | TRP | menu do serviço |
| `TRP.RELATORIO.GERAR` | LEITURA | TRP | relatório |
| `TRT.PEDIDOS.LISTAR` | LEITURA | TRT | menu do serviço |
| `TRT.RELATORIO.GERAR` | LEITURA | TRT | relatório |

## CONFIGURACAO

| Operação | Natureza | Serviço | Como acha o pedido ou o conjunto |
| --- | --- | --- | --- |
| `BUSP.CONFIGURACAO.CONSULTAR` | LEITURA | BUSP | menu do serviço |
| `BUSP.CONFIGURACAO.SALVAR` | ALTERACAO | BUSP | menu do serviço |
| `COL.CONFIGURACAO.CONSULTAR` | LEITURA | COL | menu do serviço |
| `COL.CONFIGURACAO.SALVAR` | ALTERACAO | COL | menu do serviço |
| `DIP.CONFIGURACAO.CONSULTAR` | LEITURA | DIP | menu do serviço |
| `DIP.CONFIGURACAO.SALVAR` | ALTERACAO | DIP | menu do serviço |
| `DIP.SIGNATARIO.SALVAR` | ALTERACAO | DIP | menu do serviço |

## MESTRE

- Refaz um envio que pode ser de um pedido (sol_notificacoes, dip_comunicacoes). Exclusiva do mestre; na 1B a equipe usa ATE.NOTIFICACAO.REENVIAR. `INT.TAREFA.REPROCESSAR`

## CARGO

- Configura cargos e distribuição, sem ler nem mudar pedido. A autoridade já é conferida de verdade no servidor. `ATE.AFASTAMENTO.GRAVAR`, `ATE.AUTORIZACAO.GRAVAR`, `ATE.CARGOS.CONSULTAR`, `ATE.CARGOS.MEUS`, `ATE.CHEFIA.GRAVAR`, `ATE.CHEFIA.SUBSTITUIR`, `ATE.CONFIG.CONSULTAR`, `ATE.DESTINO.GRAVAR`, `ATE.OBSERVACAO.CONSULTAR`, `ATE.PARAMETRO.GRAVAR`, `ATE.PARECERISTA.GRAVAR`, `ATE.PRAZO.GRAVAR`, `ATE.SERVICO.SETOR`
- Configuração dos chamados e calendário: exige o cargo no setor ou o mestre, conferido no banco, e não abre pedido. `ATE.AVISO.GRAVAR`, `CHA.ASSUNTO.GRAVAR`, `CHA.CONFIG.CONSULTAR`, `CHA.ENTRADA.CONSULTAR`, `CHA.ENTRADA.GRAVAR`, `CHA.PRONTA.GRAVAR`, `INS.DIAS.CONSULTAR`, `INS.DIAS.GRAVAR`

## FILAS

- Chamados (etapa 2): a própria operação declara o assunto e o pedido, e a guarda recusa quem não alcança. `ATE.AVALIACAO.EXPORTAR`, `ATE.AVALIACAO.LISTAR`, `ATE.AVALIACAO.RESUMIR`, `ATE.NOTIFICACAO.REENVIAR`, `CHA.ANEXO.ABRIR`, `CHA.CHAMADO.AGUARDAR_AREA`, `CHA.CHAMADO.ANOTAR`, `CHA.CHAMADO.CONSULTAR`, `CHA.CHAMADO.DESTINO`, `CHA.CHAMADO.ENCERRAR`, `CHA.CHAMADO.MUDAR_ASSUNTO`, `CHA.CHAMADO.PREVISAO`, `CHA.CHAMADO.REABRIR`, `CHA.CHAMADO.REGISTRAR`, `CHA.CHAMADO.RESPONDER`, `CHA.CHAMADO.RETOMAR`, `CHA.REGISTRO.CONSULTAR`
- Filas e responsáveis (etapa 1B): a própria operação declara os serviços e o pedido, e a guarda recusa quem não alcança. `ATE.ANTERIORES.ATRIBUIR`, `ATE.ANTERIORES.CONSULTAR`, `ATE.ANTERIORES.PREVER`, `ATE.ANTERIORES.RETIRAR`, `ATE.DESTINO.LISTAR`, `ATE.DIPLOMAS.ATRIBUIR`, `ATE.FILA.CONSULTAR`, `ATE.FILA.MINHA`, `ATE.ITEM.ATRIBUIR`, `ATE.ITEM.DESFAZER`, `ATE.ITEM.DEVOLVER`, `ATE.ITEM.HISTORICO`, `ATE.ITEM.TRANSFERIR`, `ATE.LOTE.MOVER`, `ATE.NOVIDADE.CONSULTAR`, `ATE.PAINEL.CONSULTAR`, `ATE.VER_COMO.CONSULTAR`, `ATE.VIRADA.CONSULTAR`, `ATE.VIRADA.GRAVAR`

## TITULAR

- Arquivos da própria conta; a operação confere o titular. A equipe abre anexo pelas operações de cada serviço. `DOC.ANEXO.LIBERAR`, `DOC.ANEXO.TROCAR`, `DOC.ARQUIVO.RECEBER`, `DOC.BILHETE.EMITIR`, `DOC.DOCUMENTO.ABRIR`, `DOC.DOCUMENTOS.CONSULTAR`
- Avaliação de quem pediu, sobre um pedido próprio já concluído. `ATE.AVALIACAO.ENVIAR`
- Chamados de quem pede: a própria operação confere que o pedido é da pessoa. `CHA.FORMULARIO.CONSULTAR`, `CHA.PEDIDO.CANCELAR`, `CHA.PEDIDO.COBRAR`, `CHA.PEDIDO.COMPLEMENTAR`, `CHA.PEDIDO.CONSULTAR`, `CHA.PEDIDO.ENVIAR`, `CHA.PEDIDO.RESPONDER`
- Cria o pedido da própria conta. `BUSP.PEDIDO.ENVIAR`, `COL.PEDIDO.ENVIAR`, `EXC.PEDIDO.ENVIAR`, `HAB.PEDIDO.ENVIAR`, `MIX.PEDIDO.ENVIAR`, `TRP.PEDIDO.ENVIAR`, `TRT.PEDIDO.ENVIAR`
- Mostra o formulário e os pedidos da própria conta. `BUSP.FORMULARIO.CONSULTAR`, `COL.FORMULARIO.ABRIR`, `EXC.FORMULARIO.CONSULTAR`, `HAB.FORMULARIO.CONSULTAR`, `MIX.FORMULARIO.CONSULTAR`, `TRP.FORMULARIO.CONSULTAR`, `TRT.FORMULARIO.CONSULTAR`
- Muda ou reenvia o recibo só do próprio pedido; a operação confere o titular. `BUSP.ALUNO.CANCELAR`, `COL.PEDIDO.CORRIGIR`, `SOL.RECIBO.REENVIAR`

## SISTEMA

- Envio de arquivo pelo adaptador, com bilhete já autorizado. `DOC.BILHETE.CONCLUIR`, `DOC.BILHETE.USAR`, `DOC.BILHETES.ENCERRAR`
- Fila do adaptador (e-mails e Drive). O aviso à equipe passa a conferir o destinatário na 1B (AVI-R11). `INT.RECONCILIACAO.EXECUTAR`, `INT.TAREFA.CONCLUIR`, `INT.TAREFA.RESERVAR`
- O adaptador usa o bilhete de leitura e confere de novo o menu da conta que o emitiu. A emissão já é observada na operação do serviço; o alcance no uso entra na 1B (AUD-09). `DOC.LEITURA.AUSENTE`, `DOC.LEITURA.USAR`
- Reação à identificação confirmada; cria o processo sem pessoa. `DIP.ENCAMINHAMENTO.AUTOMATICO`
- Rotina agendada da etapa 1B: registra a volta a "Sem responsável" de quem perdeu o acesso. Não lê o conteúdo de nenhum pedido. `ATE.ROTINA.ACESSOS`
- Rotina agendada, sem pedido. `ACE.SESSOES.EXPIRAR`, `AUD.ANCORA.CRIAR`, `AUD.NAVEGACAO.EXPURGAR`, `AUD.SELO.GERAR`
- Rotinas dos chamados: lembrete, avisos e resumo diário, sem pessoa. `ATE.ROTINA.AVISAR`, `ATE.ROTINA.RESUMIR`, `CHA.ROTINA.LEMBRAR`

## DISPENSA

- Cadastro de pessoas: a ficha não lista pedidos (13.3, linha Comunidade IPUSP). `PES.EMAIL.SALVAR`, `PES.FICHA.ABRIR`, `PES.FICHA.SALVAR`, `PES.GERENCIADOR.CONSULTAR`, `PES.PESSOA.ABRIR`, `PES.PESSOA.BUSCAR`, `PES.PESSOA.INCORPORAR`, `PES.PESSOA.SALVAR`, `PES.PESSOAS.EXPORTAR`, `PES.PESSOAS.LISTAR`, `PES.PORTAL.CONSULTAR`, `PES.VINCULO.ENCERRAR`, `PES.VINCULO.SALVAR`
- Cadastro do adaptador e conferência dos selos da auditoria. `AUD.SELO.CONFERIR`, `INT.CLIENTE.SALVAR`
- Conta, sessão, perfil ou permissão do portal: não lê pedido. `ACE.ADMISSAO.CONCEDER`, `ACE.ADMISSAO.REVOGAR`, `ACE.AREA.EXCLUIR`, `ACE.AREA.SALVAR`, `ACE.AREAS.CONSULTAR`, `ACE.AREAS.ORDENAR`, `ACE.ATRIBUICAO.CONCEDER`, `ACE.ATRIBUICAO.REVOGAR`, `ACE.IDENTIDADE.BLOQUEAR`, `ACE.IDENTIDADE.VINCULAR`, `ACE.PERFIL.SALVAR`, `ACE.PERFIS.CONSULTAR`, `ACE.PORTAL.CONFIGURAR`, `ACE.PORTAL.CONSULTAR`, `ACE.SESSAO.ENCERRAR`, `ACE.SESSAO.INICIAR`
- Disciplinas e estrutura curricular. `EC.CATALOGO.CONSULTAR`, `EC.CONFIGURACAO.SALVAR`, `EC.DISCIPLINA.SALVAR`, `EC.DISCIPLINA.TROCAR_CODIGO`, `EC.DISCIPLINAS.CONSULTAR`, `EC.DISCIPLINAS.MARCAR`, `EC.ESTRUTURA.CONSULTAR`, `EC.ESTRUTURA.SALVAR`, `EC.IMPORTACAO.APLICAR`, `EC.IMPORTACAO.PREVIA`, `EC.IMPORTACAO.REVISAO`, `EC.LISTA_UNIDADE.INCLUIR`, `EC.LISTA_UNIDADE.PREVIA`, `EC.PREPARACAO.PREVIA`
- Grade horária: turmas e ciclos, com escopo próprio por docente e departamento. `GH.CICLO.CRIAR`, `GH.CICLO.LIBERAR`, `GH.CONFERENCIA.SALVAR`, `GH.DEPARTAMENTO.CONSULTAR`, `GH.DOCENTE.CONSULTAR`, `GH.ENTREGA.ENVIAR`, `GH.FICHA.SALVAR`, `GH.GRADE.CARREGAR`, `GH.GRADE.PUBLICAR`, `GH.GRADE.RETIRAR`, `GH.GRADUACAO.CONSULTAR`, `GH.MINISTRANTE.SALVAR`, `GH.PARTICIPACAO.SALVAR`, `GH.TURMA.FECHAR`, `GH.TURMA.INCLUIR`, `GH.TURMA.REABRIR`, `GH.TURMA.SALVAR`
- Regras curriculares e contagem de créditos. `RC.CONJUNTO.ATIVAR`, `RC.CONJUNTO.COPIAR`, `RC.CONJUNTO.INATIVAR`, `RC.CONJUNTO.SALVAR`, `RC.CONJUNTOS.CONSULTAR`, `RC.CONTAGEM.CONSULTAR`
- Setores, serviços, janelas e habilitações do instituto. `INS.CADASTROS.CONSULTAR`, `INS.HABILITACAO.SALVAR`, `INS.SERVICO.SALVAR`, `INS.SETOR.SALVAR`, `INS.SETORES.CONSULTAR`, `INS.SETORES.EXCLUIR`, `INS.SETORES.SALVAR`

## Só no banco

Chamar uma destas pela API responde `OPERACAO_DESCONHECIDA`. "Toca pedido" marca as que precisam de alcance de verdade no dia em que ganharem código.

| Registro | Exige | Ativa | Situação | Toca pedido | Por quê |
| --- | --- | --- | --- | --- | --- |
| `ACE.ACESSO.NEGAR` | SISTEMA | sim | EVENTO | não | Nome do evento gravado pela guarda quando recusa. |
| `ACE.ATRIBUICOES.CONSULTAR` | PERFIL | sim | SEM_CODIGO | não | Prevista no P1. |
| `AUD.EVENTOS.CONSULTAR` | PERFIL | sim | SEM_CODIGO | sim | Prevista no P1. |
| `AUD.EXPURGO.EXECUTAR` | PERFIL | não | DESATIVADA | não | Nasceu inativa; depende de decisão sobre o prazo de guarda. |
| `AUD.MANUTENCAO.REGISTRAR` | SISTEMA | sim | PROCEDIMENTO | não | Registro de manutenção direta no banco. |
| `AUD.NAVEGACAO.REGISTRAR` | CONTA_INSTITUCIONAL | sim | FORA_DO_CATALOGO | não | Executada por registrarNavegacao (aud.mjs), sem dado de pedido. |
| `DOC.TIPO.SALVAR` | PERFIL | sim | SEM_CODIGO | não | Prevista no P1. |
| `INS.CURSO.SALVAR` | PERFIL | sim | SEM_CODIGO | não | Prevista no P1. |
| `INS.JANELA.SALVAR` | PERFIL | sim | SEM_CODIGO | não | Prevista no P1; as janelas são gravadas por INS.SERVICO.SALVAR. |
| `INS.PERIODO.SALVAR` | PERFIL | sim | SEM_CODIGO | não | Prevista no P1. |
| `INS.SERVICOS.CONSULTAR` | CONTA_INSTITUCIONAL | sim | SEM_CODIGO | não | Prevista no P1; o catálogo público atende os alunos. |
| `INS.TIPO_UNIDADE.SALVAR` | PERFIL | sim | SEM_CODIGO | não | Prevista no P1. |
| `INS.UNIDADE.SALVAR` | PERFIL | sim | SEM_CODIGO | não | Prevista no P1; hoje é INS.SETORES.SALVAR. |
| `INT.DIVERGENCIA.RESOLVER` | PERFIL | sim | SEM_CODIGO | não | Prevista no P1. |
| `INT.TAREFA.CANCELAR` | PERFIL | sim | SEM_CODIGO | sim | Prevista no P1. |
| `INT.TAREFAS.CONSULTAR` | PERFIL | sim | SEM_CODIGO | sim | Prevista no P1. |
| `PES.EMAIL.REMOVER` | PERFIL | sim | SEM_CODIGO | não | Prevista no P1. |
| `PES.IMPORTACAO.CONCLUIR` | SISTEMA | sim | PROCEDIMENTO | não | Evento da importação feita pelo operador. |
| `PES.IMPORTACAO.INICIAR` | SISTEMA | sim | PROCEDIMENTO | não | Evento da importação feita pelo operador. |
| `PES.PROPRIO.CONSULTAR` | CONTA_INSTITUCIONAL | sim | SEM_CODIGO | não | Prevista no P1. |
| `SOL.PENDENCIAS.CONSULTAR` | PERFIL | sim | SEM_CODIGO | sim | Prevista no P1. |
| `SOL.PROPRIAS.CONSULTAR` | CONTA_INSTITUCIONAL | sim | SEM_CODIGO | sim | Prevista no P1; o aluno vê os pedidos pelas consultas de cada formulário. |
| `TRT.HISTORICO.BUSCAR` | PERFIL | sim | SEM_CODIGO | sim | Busca do gerenciador antigo; a lista do trancamento já busca. |
| `TRT.NOTA.ACRESCENTAR` | PERFIL | sim | SEM_CODIGO | sim | O trancamento total não tem nota no portal. |
