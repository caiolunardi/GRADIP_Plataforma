# Contratos dos módulos

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Nenhum contrato está publicado, porque nenhum módulo existe. Os arquivos `contratos/<módulo>.md` são escritos quando o módulo é implementado: núcleo e camada transversal no pacote P2, acesso no P3, cada domínio no seu P4 ([PLANO_IMPLEMENTACAO.md](../PLANO_IMPLEMENTACAO.md)). Este documento define o que é um contrato, o formato, a versão e a política de compatibilidade, e registra (seção 6) a superfície que a proposta de DDL já expõe entre módulos.

## 1. O que é

O contrato é a única parte de um módulo da qual outro módulo, uma página ou o adaptador podem depender. Tudo o que não está no contrato pode mudar sem aviso, desde que os testes do próprio módulo continuem passando.

| Parte | O que é | Exemplo na proposta |
|---|---|---|
| Chaves referenciadas | colunas que outros módulos usam em chave estrangeira; o significado nunca muda e o valor nunca é reaproveitado | `pes_pessoas.id`, `sol_solicitacoes (id, tipo_codigo)` |
| Leituras publicadas | colunas, visões e funções de leitura do repositório que outros módulos podem usar, com significado fixo | `sol_vw_pendencias`, `ec_vw_disciplinas_efetivas`, serviço da oferta efetiva de `ec` |
| Estados (tipos de pedido) | os estados do tipo, com rótulo público, classe e `requer_acao_equipe` | os seis estados da colação em [24_col.sql](../ddl/proposta/24_col.sql) |
| Operações | os códigos `MODULO.OBJETO.ACAO` do catálogo, com entrada, saída, recusas e idempotência | `COL.PEDIDO.ENVIAR` |
| Permissões entre módulos | perfis de outro módulo que executam operações deste | `dip.LEITOR` executa `COL.PEDIDO.ABRIR` |
| Tarefas para o Google | tipos de tarefa que o módulo cria e os campos do `payload_json` | `DRIVE.ARQUIVO.MOVER`, criada pelo encaminhamento da colação |
| Eventos | códigos de evento que o módulo grava na linha do tempo e na auditoria | `ENCAMINHADA` em `sol_tipos_evento` |
| Fatos publicados | o que o módulo anuncia para que módulos de cima reajam, sem saber quem reage | `col.VERSAO_RECEBIDA`, publicado por `COL.PEDIDO.ENVIAR` e `COL.PEDIDO.CORRIGIR` |
| Reações | fatos de módulos de baixo aos quais este módulo reage, com o modo (no mesmo batch ou depois dele) e o reprocessamento | `dip` reage a `col.VERSAO_RECEBIDA` depois do batch (DP-19) |

As regras R3 e R5 da [ARQUITETURA.md](../ARQUITETURA.md), seção 4, dizem o resto: ler é livre pelo que o contrato publica; escrever numa tabela de outro módulo é sempre pelo repositório do módulo dono; leitura e composição seguem a direção das dependências, e o sentido contrário só existe como marca no módulo de baixo ou como reação declarada.

## 2. Formato de `contratos/<módulo>.md`

Um arquivo por módulo, com o nome do prefixo (`pes.md`, `col.md`). As seções vazias ficam de fora.

```markdown
# Contrato do módulo <código> — versão <maior.menor.correção>

Estado: PROPOSTO | VIGENTE NA HOMOLOGAÇÃO | VIGENTE NA PRODUÇÃO

## Chaves referenciadas
| Chave | Significado | Garantias | Consumidores |

## Leituras publicadas
| Coluna ou visão | Significado | Classe (N0 a N3) | Consumidores |

## Estados
| Código | Rótulo público | Classe | Requer ação da equipe | Desde |

## Operações
| Código | Exige | Entrada | Saída | Recusas | Idempotência | Desde |

## Permissões entre módulos
| Perfil | Operação | Motivo |

## Tarefas para o Google
| Tipo | Campos do payload | Desde |

## Eventos
| Código | Quando | Visível ao titular |

## Fatos publicados
| Fato | Publicado por | Dados | Desde |

## Reações
| Fato (módulo dono) | Modo | O que este módulo faz | Reprocessamento | Desde |

## Dependências deste módulo
| Módulo | O que usa | Versão mínima |

## Itens obsoletos
| Item | Obsoleto desde | Substituto | Consumidores que ainda usam |

## Histórico de versões
| Versão | Data | Mudança | Natureza | Migration | PR |
```

O que o contrato não repete: a lista de colunas (está no [DICIONARIO_DE_DADOS.md](../DICIONARIO_DE_DADOS.md), gerado) e o texto das regras (está no [REGRAS_DE_NEGOCIO.md](../REGRAS_DE_NEGOCIO.md)). Ele cita o ID da regra.

## 3. Versão

A versão segue a [GOVERNANCA.md](../GOVERNANCA.md), seção 4, e fica em `sis_modulos.versao_contrato`. Os casos que mais aparecem:

| Mudança | Natureza |
|---|---|
| texto da descrição de uma operação, sem mudar o comportamento | correção |
| coluna ou visão nova publicada; operação nova; tipo de tarefa novo | menor |
| estado novo num tipo de pedido | menor, porque a lista de estados é aberta (seção 4, item 5) |
| campo novo e opcional na entrada ou na saída de uma operação | menor |
| campo novo e obrigatório na entrada de uma operação ou no `payload_json` de uma tarefa | maior, salvo se feito em duas etapas: primeiro o consumidor aceita o campo, depois o dono passa a exigi-lo |
| permissão nova entre módulos | menor, nos dois contratos |
| fato novo publicado; reação nova a um fato existente | menor, nos dois contratos |
| mudar o modo de uma reação (do mesmo batch para depois dele, ou o contrário) | maior para quem reage, porque muda o que acontece quando ela falha |
| retirar coluna, visão, operação, estado, permissão entre módulos ou fato publicado | maior, só depois da contração |
| mudar o significado de qualquer item publicado | não existe: é item novo, transição e retirada do antigo ([MIGRACOES.md](../MIGRACOES.md), seção 5) |

## 4. Política de compatibilidade

1. **Consumidor depende de uma versão maior.** A seção "Dependências deste módulo" diz a menor versão que ele aceita; qualquer versão menor ou de correção posterior, na mesma versão maior, serve.
2. **Nada quebra numa etapa só.** Expandir, migrar os consumidores, contrair ([MIGRACOES.md](../MIGRACOES.md), seção 5). Enquanto houver consumidor da forma antiga, ela continua existindo.
3. **Obsolescência sem prazo inventado.** O item a retirar vai para "Itens obsoletos" com o substituto e a lista dos consumidores que ainda o usam. A contração acontece quando a lista fica vazia, e não depois de um prazo fixo.
4. **Chave referenciada é para sempre.** Uma chave citada por outro módulo, pela auditoria ou pela linhagem da migração nunca muda de significado e o valor nunca é reaproveitado. Tabela não é renomeada (princípio P9; [MODELO_LOGICO.md](../MODELO_LOGICO.md), seção 2.9).
5. **Listas abertas são tratadas como abertas.** Tipos de pedido, estados, tipos de documento e tipos de tarefa crescem por linha. O consumidor mostra o rótulo e usa as propriedades da linha (`requer_acao_equipe`, `classe`), e nunca decide nada comparando o código de um estado de outro módulo.
6. **Consumidores fora do Worker têm publicação própria.** As páginas dos dois portais e o adaptador Apps Script são publicados separadamente do Worker da API. Por isso a API aceita a página da versão anterior até a nova estar publicada, e o adaptador passa a aceitar um campo novo do `payload_json` antes de o Worker começar a mandá-lo. A cópia de transição para uma planilha do legado também é consumidor: o formato dela faz parte do contrato do módulo enquanto ela existir ([ESTRATEGIA_MIGRACAO_LEGADO.md](../ESTRATEGIA_MIGRACAO_LEGADO.md), seção 6).
7. **Dependência nova entre domínios é registrada nos dois lados.** No contrato do consumidor (dependências) e no do dono (consumidores), no mesmo PR, com a análise de impacto do [MAPA_DE_DEPENDENCIAS.md](../MAPA_DE_DEPENDENCIAS.md), seção 4. O mesmo vale para uma permissão nova entre módulos.

**Conferência proposta para o pacote P2.** Hoje a ferramenta confere as chaves estrangeiras e a direção das dependências, mas não as leituras feitas pelo código. Quando houver código, ela passa a conferir que o SQL de cada repositório só cita tabelas do próprio módulo, e as de outros módulos só pelas leituras publicadas no contrato do dono.

## 5. Contrato de API

A API é o conjunto das operações. O código da operação é a identidade dela na autorização, na auditoria e na API; a forma HTTP (rota, método, corpo) é definida no pacote P2 e registrada no contrato do módulo. Mudar a entrada, a saída ou as recusas de uma operação segue as seções 3 e 4: os consumidores são as páginas, o adaptador (nas operações `INT.TAREFA.*`) e, quando houver, outro módulo que chama o serviço do dono dentro da mesma unidade de trabalho. Os códigos de recusa fazem parte da saída: CONFLITO (versão superada, princípio P8), por exemplo, nunca muda de significado.

## 6. Superfície entre módulos na proposta

Registro inicial, versão 0.1.0 de todos os módulos, tirado do DDL proposto em 12/11/2026. Quando o contrato de cada módulo for escrito, esta seção passa a ser só o índice dos arquivos.

### 6.1 Chaves referenciadas por outros módulos

| Dono | Chave | Consumidores |
|---|---|---|
| `sis` | `sis_modulos (codigo)` | `ins`, `ace`, `int`, `aud`, `doc`, `sol`, `mig` |
| `ins` | `ins_unidades (id)` | `pes`, `ace`, `ec`, `gh` |
| `ins` | `ins_cursos (id)` | `pes`, `ec` |
| `ins` | `ins_habilitacoes (id)` | `ec`, `rc`, `exc`, `hab`, `col`, `dip` |
| `ins` | `ins_periodos_letivos (id)` | `sol`, `col`, `dip`, `gh` |
| `ins` | `ins_servicos (codigo)`, `ins_janelas (id)` | `sol` |
| `pes` | `pes_pessoas (id)` | `ace`, `int`, `aud`, `doc`, `sol`, `ec`, `rc`, `exc`, `dip`, `gh`, `mig` |
| `pes` | `pes_generos_gramaticais (codigo)` | `dip` |
| `ace` | `ace_identidades (id)` | `aud`, `sol`, `col` |
| `ace` | `ace_operacoes (codigo)`, `ace_sessoes (id)` | `aud` |
| `ace` | `ace_atribuicoes (id)` | `gh` (escopo das secretarias) |
| `int` | `int_tarefas (id)` | `aud` |
| `int` | `int_mensagens (id)` | `sol`, `dip` |
| `aud` | `aud_eventos (execucao_id)` | `sol`, `rc`, `dip`, `gh` |
| `doc` | `doc_documentos (id)` | `col`, `dip` |
| `doc` | `doc_pastas (id)`, `doc_tipos (codigo)` | `col` |
| `sol` | `sol_solicitacoes (id, tipo_codigo)` | `exc`, `trp`, `trt`, `hab`, `col` |
| `ec` | `ec_disciplinas (id)` | `rc`, `exc`, `trp`, `gh` |
| `ec` | `ec_curriculos (codigo)` | `rc` |
| `rc` | `rc_conjuntos (id)` | `dip` |
| `col` | `col_pedidos (solicitacao_id)`, `col_versoes (solicitacao_id, versao)` | `dip` |

Além delas, as seis referências polimórficas ([MODELO_LOGICO.md](../MODELO_LOGICO.md), seção 2.9) gravam o nome de qualquer tabela. Por isso todo nome de tabela é, na prática, uma chave referenciada.

### 6.2 Leituras publicadas

| Dono | Leitura | Para quem | Observação |
|---|---|---|---|
| `sol` | visão `sol_vw_pendencias` | Painel da equipe (`SOL.PENDENCIAS.CONSULTAR`) | critério único de pendência (DP-14) |
| `sol` | supertipo `sol_solicitacoes` com `sol_estados` | "Meus pedidos" (`SOL.PROPRIAS.CONSULTAR`) e qualquer consulta transversal | nunca UNION entre tabelas de tipos ([ARQUITETURA.md](../ARQUITETURA.md), seção 4.1) |
| `ec` | visão `ec_vw_disciplinas_efetivas` | telas da estrutura e prévia do envio da grade | dado do Júpiter combinado com os ajustes da ficha (EC-R09) |
| `ec` | serviço da oferta efetiva (função do repositório de `ec`, sem tabela própria) | telas da estrutura e prévia do envio da grade (`GH.ENVIO.PREVIA`) | oferta do Júpiter ou lista ajustada, com a sucessão de currículos; tipo, semestre ideal e semestre de oferecimento (EC-R06, EC-R07, EC-R14) |
| `ec` | `EC.CATALOGO.CONSULTAR` | formulários dos alunos (exclusão, trancamento parcial) | sem observação interna |
| `ins` | `INS.SERVICOS.CONSULTAR` | cards do Portal do Aluno | serviço e janela aberta |
| `aud` | eventos, alterações e navegação de um módulo (função do repositório de `aud`, filtrada pelo módulo que pede) | painel de auditoria da grade (`GH.AUDITORIA.CONSULTAR`) | só eventos das operações do próprio módulo; valor omitido continua omitido (AUD-R04) |
| `rc` | `RC.CONTAGEM.CONSULTAR` | contagem de créditos no navegador do aluno; com `{conferencia:true}`, as regras completas para a GRADIP Bridge | nada do aluno vai ao servidor (RC-R07) |
| `gh` | `GH.GRADE.CONSULTAR` | página pública da grade | sem IDs de arquivo (GH-R08, GH-R12) |

### 6.3 Dependências entre domínios

As seis dependências declaradas pela regra R2 da [ARQUITETURA.md](../ARQUITETURA.md), seção 4: `dip → col` (o processo nasce do pedido e o encaminhamento aponta a versão), `dip → rc` (conjunto de regras da análise de histórico), `rc → ec`, `exc → ec`, `trp → ec` e `gh → ec` (disciplinas e currículos).

### 6.4 Permissões entre módulos

| Perfil | Operações de outro módulo | Motivo |
|---|---|---|
| `pes.ADMINISTRADOR` | `SOL.IDENTIFICACAO.FILA_CONSULTAR`, `SOL.IDENTIFICACAO.DECIDIR` | a fila de identificação dos pedidos é trabalho da equipe de Pessoas, como a fila de cadastro da colação no legado; o LEITOR de Pessoas não vê a fila, como no legado |
| `dip.ADMINISTRADOR`, `dip.LEITOR` | `COL.PEDIDOS.LISTAR`, `COL.PEDIDO.ABRIR` | o acesso ao Gerenciador de Diplomas inclui a leitura dos pedidos de colação ([AUTENTICACAO_E_PERMISSOES.md](../AUTENTICACAO_E_PERMISSOES.md), seção 7) |
| `ec.ADMINISTRADOR` | `GH.ENVIO.PREVIA`, `GH.ENVIO.APLICAR` | no legado, o envio da grade sai da Estrutura Curricular |

Uma quarta permissão entre módulos segue o item 7 da seção 4.

### 6.5 Tarefas para o Google

Os sete tipos de `int_tipos_tarefa` são do contrato de `int` com o adaptador ([INTEGRACOES_GOOGLE.md](../INTEGRACOES_GOOGLE.md), seção 4). Os campos de `payload_json` de cada tipo ainda não estão definidos: são escritos no contrato de `int` no pacote P3, junto com a primeira versão do adaptador.

### 6.6 Marcas e reações (regra R5)

O grafo das chaves estrangeiras não mostra o que o código lê nem o que um batch compõe. A regra R5 da [ARQUITETURA.md](../ARQUITETURA.md), seção 4, leva a direção também para isso, e a proposta tem uma marca e quatro reações. Cada uma entra nos dois contratos quando o módulo for escrito.

**Marca no módulo de baixo**

| Coluna (dono) | Quem grava | Quando | Quem lê |
|---|---|---|---|
| `col_pedidos.conferencia_iniciada_em` (`col`) | `dip`, pelo repositório de `col` | batch de `DIP.ETAPA.SALVAR` que grava a primeira linha da etapa DADOS_PESSOAIS; na migração, o programa de `dip` | `COL.FORMULARIO.ABRIR` e `COL.PEDIDO.CORRIGIR` (COL-R02) |

**Reações**

| Fato (dono) | Publicado por | Quem reage | Modo | O que faz | Reprocessamento |
|---|---|---|---|---|---|
| `int.TAREFA_CONCLUIDA` (`int`) | `INT.TAREFA.CONCLUIR` | o módulo que pediu a tarefa (`int_tarefas.modulo_codigo`) | no mesmo batch | grava o efeito no módulo: `doc` registra o ID do arquivo e da pasta; `sol` registra RECIBO_ENVIADO ou RECIBO_FALHOU; `dip` atualiza a comunicação e liga o documento gerado ([INTEGRACOES_GOOGLE.md](../INTEGRACOES_GOOGLE.md), seção 3) | a tarefa volta à fila se o batch falhar |
| `pes.PESSOA_INCORPORADA` (`pes`) | `PES.PESSOA.INCORPORAR` | cada módulo com referência de estado atual à pessoa (`ace`, `sol`, `doc`, `dip`, `gh` na proposta) | no mesmo batch | reaponta as referências de estado atual; o histórico fica no registro incorporado (DP-26) | não há: uma recusa recusa a incorporação, com o conflito na tela |
| `col.VERSAO_RECEBIDA` (`col`) | `COL.PEDIDO.ENVIAR`, `COL.PEDIDO.CORRIGIR` | `dip` | depois do batch | `DIP.ENCAMINHAMENTO.AUTOMATICO` encaminha a versão, se elegível (COL-R09), ou retém a correção (COL-R14) | `DIP.ENCAMINHAMENTO.EXECUTAR` |
| `sol.IDENTIFICACAO_CONFIRMADA` (`sol`) | `SOL.IDENTIFICACAO.DECIDIR` | `dip`, só para pedidos do tipo COL | depois do batch | o mesmo encaminhamento | `DIP.ENCAMINHAMENTO.EXECUTAR` |

As duas últimas existem só se a DP-19 for aprovada. Sem ela, os dois fatos continuam publicados, ninguém reage, e o encaminhamento é o do administrador (D15 do legado). Um fato publicado sem reação não custa nada.

