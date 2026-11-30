# Modelo lógico

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** O modelo lógico é o DDL anotado de [ddl/proposta/](ddl/proposta/). Ele não foi aplicado em nenhum banco: só foi carregado num SQLite temporário em memória pela ferramenta de conferência ([ferramentas/README.md](ferramentas/README.md)). Este documento explica as convenções que o DDL segue e por quê; o que cada coluna é está no [DICIONARIO_DE_DADOS.md](DICIONARIO_DE_DADOS.md) e os diagramas estão em [diagramas/](diagramas/README.md), os dois gerados do DDL.

## 1. Fonte única

| Artefato | Como nasce | Quem confere |
|---|---|---|
| DDL anotado (`ddl/proposta/NN_modulo.sql`) | escrito à mão, um arquivo por módulo e futura migration | `ddl.mjs conferir` (compila, convenções, dependências, documentação, cenários, planos de consulta) |
| [DICIONARIO_DE_DADOS.md](DICIONARIO_DE_DADOS.md) | gerado do DDL | `ddl.mjs dicionario --conferir` |
| [diagramas/](diagramas/README.md) | gerados do DDL | `ddl.mjs dicionario --conferir` |
| Este documento, [MODELO_CONCEITUAL.md](MODELO_CONCEITUAL.md) | escritos à mão | revisão humana; a ferramenta confere os links e os IDs de regra citados |

Cada arquivo de `ddl/proposta/` diz no cabeçalho qual será a futura migration (`Futura migration: 00NN_….sql`). Os arquivos não são migrations: o pacote P2 vai transformá-los em migrations do Wrangler, depois do ensaio do pacote P1 ([PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md)).

## 2. Convenções

### 2.1 Nomes

| Objeto | Forma | Exemplo |
|---|---|---|
| Tabela | `<módulo>_<entidade no plural>`, minúsculas, sem acento | `sol_solicitacoes`, `gh_linhas` |
| Coluna de chave estrangeira para UUID | `<papel>_id` ou `<entidade>_id` | `solicitante_pessoa_id`, `disciplina_id` |
| Coluna de chave estrangeira para código | `<entidade>_codigo` | `tipo_codigo`, `estado_codigo` |
| Instante | `<fato>_em` | `recebido_em`, `revogada_em` |
| Quem agiu | `<fato>_por_pessoa_id` | `concedida_por_pessoa_id` |
| Valor como veio do aluno ou do envio | `<campo>_informado`, `<campo>_no_envio` | `numero_usp_informado`, `codigo_no_envio` |
| Identificador do Google | `drive_<coisa>_id`, `<coisa>_drive_id` | `drive_arquivo_id` |
| JSON | `<conteúdo>_json` | `payload_json` |
| Índice | `<tabela>_<finalidade>` | `sol_solicitacoes_fila` |
| Visão | `<módulo>_vw_<nome>` | `sol_vw_pendencias` |
| Gatilho | `<tabela>_sem_alteracao`, `_sem_exclusao`, `_so_expurgo` | `aud_eventos_sem_exclusao` |
| Operação da API | `MODULO.OBJETO.ACAO` | `TRT.PEDIDO.CONCLUIR` |
| Código de tabela de referência | maiúsculas, dígitos e `_` | `PENDENTE`, `HISTORICO_ESCOLAR` |

O prefixo do módulo é obrigatório e conferido: toda tabela começa pelo código de um módulo registrado em `sis_modulos`.

### 2.2 Chaves primárias

| Forma | Tabelas | Quando |
|---|---|---|
| UUID em texto minúsculo (36 caracteres, CHECK de formato) | 22 | entidade criada pela plataforma: pessoa, pedido, processo, documento, tarefa, envio |
| `disc_` + UUID | `ec_disciplinas` | decisão do legado de 15/10/2026 (EC-R01): os IDs da base DISCIPLINAS migram sem mudança |
| Inteiro sequencial | 15 | registros só acrescentados cuja ordem faz parte do sentido: `aud_eventos` (a ordem do selo), `aud_alteracoes`, `sol_eventos`, `int_tentativas`, `mig_origens` e semelhantes |
| Código natural | 39 | tabelas de referência (`sol_tipos.codigo`), semestre (`ins_periodos_letivos.id` = AAAAS), e subtipos, cuja chave é a do supertipo (`exc_pedidos.solicitacao_id`) |
| Composta | 27 | tabelas associativas e filhas por posição (`col_versoes (solicitacao_id, versao)`, `trp_itens (solicitacao_id, ordem)`) |

Por que UUID e não inteiro nas entidades:

1. **Idempotência.** O Worker conhece o ID antes do batch. Repetir a mesma operação gera as mesmas instruções com o mesmo ID, e a unicidade recusa a segunda gravação.
2. **Migração.** O legado já usa UUID no "Registro ID" (Trancamento total, Habilitações, Diplomas, Colação 2.0). Esses IDs viram a chave primária sem tradução (`sol_solicitacoes.id`, `dip_processos.id`).
3. **Precisão.** A documentação de importação e exportação do D1 avisa que inteiros de 64 bits passam pela precisão de 53 bits do JavaScript. As chaves inteiras desta proposta são sequenciais e ficam muito abaixo de 2^53; as demais são texto.
4. **Nenhuma informação no ID.** O número de protocolo (`PCG-20271-00001`) é separado da chave e só existe onde o legado já o mostra ao aluno.

O UUID de um registro novo é gerado pelo Worker (`crypto.randomUUID()`, versão 4), nunca pelo navegador. O registro migrado tem ID estável (MIG-R07): o Registro ID do legado, quando existe, ou um ID derivado da fonte e da chave da linha, para que importar de novo não duplique ([ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md), seção 5). A chave de envio (`sol_solicitacoes.chave_envio`) é sorteada pela página, mas é só chave de idempotência, não identidade.

### 2.3 Tipos e afinidade

O DDL usa só `TEXT`, `INTEGER` e, em três colunas de cargas e exigências numéricas, `REAL`. Não há `BLOB`: arquivo fica no Drive ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md)).

A documentação do D1 não declara suporte a tabelas `STRICT` (princípio P14). Sem `STRICT`, o SQLite aplica afinidade e aceitaria, por exemplo, o texto `'3'` numa coluna `INTEGER`. Por isso:

- coluna inteira tem `CHECK (typeof(coluna) = 'integer')`;
- coluna booleana tem `CHECK (coluna IN (0, 1))`;
- coluna de texto tem limite de tamanho (`length(...) BETWEEN ...`) e, quando há formato, `GLOB`.

Se o pacote P1 mostrar que o D1 aceita `STRICT`, as tabelas podem passar a `STRICT` numa migration de reconstrução, sem mudar contrato. Não é pré-requisito.

### 2.4 Datas, instantes e semestres

| Valor | Formato | Conferência |
|---|---|---|
| Instante | ISO 8601 em UTC com milissegundos e `Z`: `2027-03-01T12:00:00.000Z` | `GLOB '????-??-??T??:??:??.???Z'` |
| Data sem hora | `AAAA-MM-DD` | `GLOB '????-??-??'` |
| Semestre letivo | `AAAAS` (S = 1 ou 2), por exemplo `20271` | cinco dígitos, o último 1 ou 2 (INS-R01) |
| Horário de aula | `HH:MM` | `GLOB '[0-2][0-9]:[0-5][0-9]'` |

O instante de uma operação de alteração é lido do relógio do banco uma única vez, pela primeira instrução do batch, com `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`, e gravado na marca da unidade de trabalho; as demais instruções leem esse valor, em vez de `CURRENT_TIMESTAMP` (que não tem milissegundos) ou de uma nova leitura do relógio. Assim todas as linhas da mesma operação têm o mesmo instante, com milissegundos e fuso explícito, e é o mesmo instante que decidiu a autorização ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3; mandato 02 da P0). A hora do Worker só serve à checagem prévia e às recusas decididas antes do batch. A tela converte para o horário de São Paulo. Datas e horas locais do legado (janelas da PERIODOS) são convertidas para UTC na migração com a base de fusos horários, nunca somando um deslocamento fixo.

O legado escreve o semestre de várias formas (`AAAA/S`, `AAAAS`, nome do arquivo da grade). Todas são aceitas na leitura da migração (MIG-R05, princípio P12); o banco guarda só `AAAAS`.

### 2.5 Domínios: CHECK ou tabela de referência

| Tipo de domínio | Forma | Exemplos | Mudança |
|---|---|---|---|
| Técnico e fechado, que só muda junto com o código | `CHECK (coluna IN (...))` | `int_tarefas.estado`, `sol_solicitacoes.identificacao_estado`, `origem` | reconstrução da tabela ([MIGRACOES.md](MIGRACOES.md), seção 6), aceitável porque a mudança já exige código novo |
| De negócio ou que um módulo novo pode estender | tabela de referência com `codigo`, `descricao`, `ativo` | `pes_tipos_vinculo`, `ins_tipos_unidade`, `doc_tipos`, `doc_formatos`, `doc_finalidades_pasta`, `sol_estados`, `sol_motivos_identificacao`, `sol_campos_texto`, `pes_generos_gramaticais`, `dip_etapas`, `gh_grupos` | linha nova por migration de dados de referência, sem reconstruir nada |

Critério de escolha: se uma decisão administrativa ou um módulo novo puder acrescentar um valor, o domínio é tabela de referência. A revisão desta rodada converteu quatro domínios fechados em tabelas de referência pelo teste de extensibilidade ([EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 6). Código de tabela de referência nunca é reaproveitado; valor que deixa de valer fica com `ativo = 0`.

### 2.6 Unicidade condicional e índices parciais

Invariantes do tipo "no máximo um vigente" são índices únicos parciais. A proposta tem 20:

| Índice | Invariante |
|---|---|
| `gh_grades_atual` | uma grade ATUAL |
| `ace_atribuicoes_vigente_pessoa`, `ace_atribuicoes_vigente_unidade` | um perfil vigente por pessoa (ou conta de setor) e módulo |
| `pes_emails_principal` | um e-mail principal por pessoa |
| `pes_vinculos_ativo` | um vínculo ativo por pessoa e tipo (DP-22) |
| `ec_disciplinas_codigo` | código único entre as disciplinas não substituídas (EC-R02) |
| `dip_processos_pessoa_colacao` | um processo vigente por pessoa e colação (COL-R11) |
| `doc_pastas_pessoa` | uma pasta por pessoa |
| `dip_signatarios_atual` | um signatário atual por cargo |
| `sol_estados_inicial`, `sol_estados_identificacao_rejeitada`, `gh_grupos_padrao` | um estado inicial e um de identificação rejeitada por tipo (COL-R13); um grupo padrão na grade |
| `ins_habilitacoes_codigo`, `ins_habilitacoes_ordem` | código do Júpiter e ordem de precedência únicos por curso, quando informados |
| `ins_servicos_modulo` | um serviço por módulo da plataforma; o envio de um pedido acha a janela por ele (INS-R06) |
| `gh_linhas_disciplina_envio` | uma linha por disciplina enviada na grade (GH-R13) |
| `mig_lotes_execucao_unica`, `mig_lotes_em_andamento` | uma execução concluída por instantâneo da fonte; um lote em andamento por fonte (MIG-R06) |
| `rc_conjuntos_ativo` | um conjunto de regras ATIVO por habilitação e currículo; currículos diferentes podem ter um ATIVO cada (RC-R08) |
| `rc_requisitos_numericos_criterio` | um requisito numérico ativo por critério no conjunto (RC-R10) |

Os outros 72 índices parciais não são únicos. Em 68 deles a condição é `WHERE coluna IS NOT NULL`: o índice só guarda as linhas em que a coluna está preenchida, para não gastar uma linha escrita a mais em cada gravação de linha sem valor (na cobrança do D1, cada índice acrescenta uma linha escrita). Os outros quatro guardam só as linhas de uma fila de trabalho: sessões não encerradas (`ace_sessoes_expira`), documentos ainda fora do Drive (`doc_documentos_estado`), divergências de migração abertas (`mig_divergencias_abertas`) e pedidos com identificação pendente (`sol_solicitacoes_identificacao`).

A documentação do D1 não declara índice parcial. A proposta conta com ele, mas tem alternativa para o caso de o pacote P1 mostrar o contrário:

1. **Índice único parcial:** coluna gerada que só tem valor quando a condição vale (`CASE WHEN revogada_em IS NULL THEN pessoa_id END`) com índice único comum. No SQLite, valores NULL não colidem em índice único. Depende de colunas geradas, também a confirmar.
2. **Se nem isso valer:** inserção guardada dentro da unidade de trabalho (`INSERT … SELECT … WHERE NOT EXISTS`), como já se faz para a unicidade entre tabelas ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 4). É segura porque cada banco D1 processa uma consulta por vez, mas sai do banco para a API e precisa de teste por invariante.
3. **Índice parcial não único:** vira índice comum, com custo de escrita um pouco maior.

**Unicidade entre tabelas** (por exemplo, um pedido de colação ativo por conta e colação, COL-R04: o estado está em `sol_solicitacoes` e a colação em `col_pedidos`) não cabe em índice. É conferida por inserção guardada ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 4).

### 2.7 Chaves estrangeiras e índices

- **Toda relação é chave estrangeira** (princípio P3), com a exceção da seção 2.9. A proposta tem 205.
- **Ação NO ACTION** na exclusão e na atualização, sem `CASCADE` nem `RESTRICT`. Nada de negócio é apagado (princípio P9), e `CASCADE` apagaria histórico sem aviso. `RESTRICT` dá erro imediato mesmo com `defer_foreign_keys`, o que impede migrations que reconstroem tabela (documentação de chaves estrangeiras do D1). O D1 aplica chaves estrangeiras por padrão e não permite desligá-las.
- **Toda chave estrangeira tem índice que comece pelas suas colunas**, ou é prefixo de uma chave primária ou única. Sem índice, conferir a chave ao alterar o pai varre a tabela filha, e no D1 cada linha varrida é cobrada como lida. A ferramenta confere. Exceção só declarada no DDL, com motivo: `-- @fk_sem_indice (colunas): motivo`. Hoje há uma, em `sol_eventos` (as chaves de estado anterior e novo para `sol_estados`, tabela de referência que nunca tem linha apagada).
- **Subtipo:** o supertipo tem `UNIQUE (id, tipo_codigo)` e o subtipo referencia o par, com o tipo fixo por CHECK. Assim um `exc_pedidos` nunca aponta um pedido de outro tipo.
- **Estado por tipo:** `(tipo_codigo, estado_codigo) → sol_estados (tipo_codigo, codigo)`. Estado de outro tipo é recusado pelo banco (cenário C2 da ferramenta).

### 2.8 Exclusão, histórico e versões

Nada de negócio é apagado (princípio P9). Cada caso tem a sua forma:

| Situação | Forma | Exemplo |
|---|---|---|
| Fim de um ciclo | data de encerramento | `sol_solicitacoes.encerrado_em`, `pes_vinculos.encerrado_em` |
| Perda de direito | data de revogação, com quem e por quê | `ace_atribuicoes.revogada_em` |
| Cadastro duplicado | incorporação no registro que fica | `pes_pessoas.incorporada_por_id` |
| Processo desfeito | cancelamento com motivo | `dip_processos.cancelado_em` |
| Linha que saiu da grade | retirada com o envio que a retirou | `gh_linhas.retirada_em`, `retirada_por_envio_id` |
| Nova versão de conteúdo | linha nova, nunca regravação | `col_versoes`, `rc_revisoes` |
| Substituição de parecer ou documento | registro novo que aponta o anterior | `doc_documentos` (princípio P10) |
| Disciplina com código trocado | situação SUBSTITUIDA e `substituida_por_id` | `ec_disciplinas` (EC-R03) |

Registro que duas pessoas podem editar tem `versao` (princípio P8). Registros só acrescentados são protegidos por gatilho: `aud_eventos`, `aud_selos` e `mig_origens` recusam alteração e exclusão; `aud_alteracoes` só aceita o expurgo (apagar valores e marcar a data), que fica desligado até a decisão DP-11.

A exclusão física existe só nos casos declarados na anotação `@exclusao` de cada tabela, em quatro grupos: (1) a marca da unidade de trabalho (`sis_execucoes_em_curso`), apagada no mesmo batch; (2) ligações e configurações desfeitas por operação auditada ou por migration, com o valor anterior na auditoria (`pes_emails`, `gh_linha_docentes`, `gh_escopos_edicao`, `dip_processo_documentos`, `doc_tipo_formatos`, `ace_perfil_operacoes`, `int_cliente_tipos`, os ajustes da Estrutura Curricular e `ins_janelas` antes de qualquer pedido usar a janela); (3) dados recalculados pela importação do Júpiter (`ec_ofertas`, `ec_requisitos`, com o registro em `ec_alteracoes_importacao`); (4) limpeza por prazo de guarda (`ace_sessoes`, `int_tentativas`, `aud_navegacao`, `sol_textos_restritos`, `int_mensagem_destinatarios`), que só roda depois da decisão DP-11.

### 2.9 Referências polimórficas

Seis tabelas de infraestrutura apontam para qualquer tabela por par de colunas, sem chave estrangeira:

| Tabela | Colunas | Para quê |
|---|---|---|
| `aud_eventos` | `entidade_tabela`, `entidade_id` | registro afetado pela operação |
| `aud_alteracoes` | `tabela`, `registro_id` | registro de cada campo alterado |
| `int_tarefas` | `entidade_tabela`, `entidade_id` | fato que originou a tarefa no Google |
| `int_divergencias` | `entidade_tabela`, `entidade_id` | registro que diverge do Google |
| `mig_origens` | `tabela_destino`, `registro_id` | registro criado pela migração |
| `mig_divergencias` | `tabela_destino`, `registro_id` | registro afetado por uma divergência da migração |

Salvaguardas: o nome da tabela tem CHECK de formato; só o Worker grava essas colunas, a partir do repositório do módulo dono do registro; a reconciliação ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 8) e o ensaio da migração conferem que todo par aponta para um registro existente. Fora dessas seis colunas de nome de tabela, coluna polimórfica é recusada pela ferramenta (`ddl.mjs conferir`). Como a auditoria não aceita alteração (AUD-R02), o nome de uma tabela fica gravado para sempre: tabela não é renomeada nem tem o nome reaproveitado ([MIGRACOES.md](MIGRACOES.md), seção 5).

### 2.10 JSON

O JSON é guardado como `TEXT` (é como o D1 trata JSON) e tem `CHECK (json_valid(...))`. Há 8 colunas, em três usos:

1. **Foto congelada** que nunca é consultada por campo: `rc_revisoes.copia_antes_json` e `copia_depois_json` (cópia do conjunto de regras antes e depois de uma correção), `dip_analises_historico.motivos_json` e `dados_extraidos_json` (a saída do leitor de histórico).
2. **Mensagem técnica** cujo formato pertence ao tipo de tarefa: `int_tarefas.payload_json` e `resultado_json`.
3. **Detalhe de diagnóstico sem dado pessoal**: `aud_eventos.detalhe_json`, `aud_navegacao.detalhe_json`.

JSON nunca substitui coluna de dado consultado, filtrado, relacionado ou validado, e nunca guarda par atributo-valor de negócio. O motivo está em [EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 2.

### 2.11 Anotações do DDL

O dicionário e as conferências dependem destas anotações:

```sql
-- @tabela      nome da tabela (igual ao CREATE TABLE logo abaixo)
-- @dominio     domínio de negócio
-- @modulo      módulo dono (prefixo da tabela)
-- @finalidade  para que a tabela existe, em linguagem administrativa
-- @classe      classe de dados mais restritiva da tabela (N0 a N4)
-- @retencao    prazo de guarda, ou A VALIDAR INSTITUCIONALMENTE (DP-11)
-- @origem      de onde vêm os dados no legado (planilha, aba, colunas) ou "Novo"
-- @consumidores quem lê
-- @alteracao   quem grava e por qual operação
-- @exclusao    se e como uma linha pode deixar de existir
-- @fk_sem_indice (colunas): motivo     opcional; exceção à regra de índice
CREATE TABLE exemplo (
  coluna TEXT NOT NULL CHECK (...), -- N1 | Descrição da coluna (regra XXX-Rnn).
  CHECK (...)
);
CREATE INDEX exemplo_finalidade ON exemplo (coluna); -- Motivo do índice.
```

Coluna sem `-- Nx | descrição`, índice sem motivo, tabela sem uma das anotações obrigatórias ou de módulo não registrado fazem a ferramenta falhar.

### 2.12 Recursos que dependem de confirmação no D1

A página de SQL do D1 diz que ele é compatível com a maior parte das convenções do SQLite, mas não lista tudo o que a proposta usa (princípio P14). O pacote P1 confere cada item no D1 local e num D1 remoto descartável, criado só para o ensaio, antes de qualquer migration:

| Recurso | Onde a proposta usa | Alternativa se o D1 não aceitar |
|---|---|---|
| Índice parcial | 92 índices (20 deles únicos) | seção 2.6 |
| Coluna gerada | `ec_disciplinas.uso_grade`, `ec_ofertas.semestre_oferecimento`, `ec_curriculos.cadastro_codigo` | coluna comum calculada pela API, com CHECK de coerência |
| Visão | `sol_vw_pendencias`, `ec_vw_disciplinas_efetivas` | a mesma consulta no repositório do módulo |
| Gatilho | 8, todos de proteção de tabelas só acrescentadas | operação única de escrita no Worker e conferência pelo selo (a proteção fica mais fraca: registrar em ADR) |
| CHECK com `typeof`, `GLOB`, `json_valid` | todo o DDL | os mesmos testes na API, com teste de contrato |
| `INSERT … ON CONFLICT DO NOTHING` | numeração de protocolo | `INSERT … SELECT … WHERE NOT EXISTS` |
| `PRAGMA defer_foreign_keys` dentro de migration | reconstrução de tabela | portão G-D1-02: sem ele, reconstrução de tabela referenciada fica proibida |
| Atomicidade do `batch()` | toda alteração | portão G-D1-01: sem ela, a proposta de unidade de trabalho precisa ser refeita |

## 3. Padrões estruturais

| Padrão | Como é | Onde |
|---|---|---|
| Supertipo e subtipo | o comum em `sol_solicitacoes`; o específico na tabela do tipo, com chave composta | `exc_pedidos`, `trp_pedidos`, `trt_pedidos`, `hab_pedidos`, `col_pedidos` |
| Grupo repetido normalizado | colunas repetidas do legado viram linhas | "Disciplina 1 a 6" → `trp_itens`; colunas por habilitação da aba Diplomas → `dip_habilitacoes`; habilitações numa célula → `hab_pedido_habilitacoes`, `exc_pedido_habilitacoes` |
| Foto do momento | o valor da época fica gravado ao lado da chave | `gh_linhas.codigo_no_envio`, `nome_no_envio`; `exc_itens.codigo_no_envio` |
| Camada de ajuste | o dado importado nunca é sobrescrito; o ajuste da equipe fica em tabela própria e a visão combina os dois; a oferta ajustada, que é uma lista inteira no lugar da oferta do Júpiter, é combinada em código pelo serviço da oferta efetiva | `ec_ajustes_disciplina`, `ec_ajustes_oferta`, `ec_vw_disciplinas_efetivas` (EC-R09), serviço da oferta efetiva (EC-R14) |
| Versão de conteúdo | cada envio ou correção é uma versão numerada | `col_versoes` |
| Linha do tempo separada da auditoria | o que a equipe e o aluno leem fica em `sol_eventos`; o que a auditoria precisa fica em `aud_eventos`; os dois se ligam por `execucao_id` | `sol_eventos.execucao_id` |
| Texto restrito separado | texto livre que pode citar saúde fica fora do registro principal, com classe própria | `sol_textos_restritos` |
| Ligação a documento | o arquivo é registrado uma vez em `doc_documentos`; cada módulo liga o arquivo ao seu registro | `col_documentos`, `dip_processo_documentos` |

## 4. Diagramas

- Modelo conceitual, sem colunas, com as entidades de negócio: [MODELO_CONCEITUAL.md](MODELO_CONCEITUAL.md).
- Diagramas entidade-relacionamento por grupo de módulos, gerados do DDL: [diagramas/](diagramas/README.md).
- Grafo de dependências entre módulos, gerado do DDL: [diagramas/modulos.md](diagramas/modulos.md).

## 5. Cardinalidades e justificativas

As cardinalidades de todas as chaves estrangeiras estão no dicionário. As que decidem o desenho:

| Relação | Cardinalidade | Justificativa | Fonte |
|---|---|---|---|
| pessoa → e-mails | 1:N, cada e-mail de uma pessoa só | a conta Google chega à pessoa pelo e-mail; e-mail repetido entre pessoas impede vincular a conta | PES-R02, DP-23 |
| pessoa → vínculos | 1:N ao longo do tempo, um ativo por tipo | a mesma pessoa pode ser servidora e aluna | DP-22 |
| pessoa → contas Google | 1:N | uma pessoa pode ter conta pessoal e acesso por mais de uma conta institucional | ACE-R07 |
| pessoa e módulo → perfil vigente | no máximo 1 | o legado dá o menor perfil quando o e-mail se repete; aqui a repetição é recusada | ACE-R04 |
| pedido → subtipo | 1:1 obrigatória | todo pedido tem os dados do seu tipo | ADR-B002 |
| pedido → linha do tempo | 1:N | cada mudança é um evento | SOL-R01 |
| pedido de exclusão → disciplinas | 1:N (1 a 6 na API) | o legado grava uma linha por disciplina com o mesmo Pedido ID | EXC-R01, EXC-R02 |
| pedido de colação → versões | 1:N, numeradas | cada correção é uma versão nova; a anterior não muda | COL-R02, COL-R03 |
| versão → habilitações declaradas | 1:N, cada habilitação uma vez | impede declarar a mesma habilitação concluída e pendente | COL-R05 |
| pessoa e colação → processo de diploma | no máximo 1 vigente | imposto na 4.0.1 do Gerenciador de Diplomas | COL-R11 |
| processo → habilitações | 1:N | substitui o grupo de colunas repetido da aba Diplomas | DIP-R01 |
| pedido de colação (versão) → encaminhamentos | 1:N | cada tentativa de levar uma versão ao processo é registrada, inclusive as bloqueadas | COL-R09, COL-R14 |
| pessoa → pasta no Drive | 1:1 | a pasta é da pessoa e compartilhada entre colações | DIP-R03 |
| disciplina → códigos anteriores | 1:N | a troca de código "mesma disciplina" guarda o código antigo | EC-R03 |
| disciplina e currículo → oferta | N:N com dados (tipo, período ideal) | a mesma disciplina é obrigatória numa habilitação e eletiva em outra | EC-R06 |
| semestre → grade | 1:0..1; uma ATUAL | o legado tem uma planilha de preenchimento por vez | GH-R09 |
| grade → linhas | 1:N, uma linha por disciplina enviada | regra do envio (revisar com L-21) | GH-R13 |
| linha da grade → docentes | N:N ordenado | a coluna H aceita mais de um docente | GH-R13 |
| atribuição SECRETARIA → abas | 1:N | cada secretaria edita só as suas abas | GH-R07 |
| registro migrado → linhas de origem | N:N | um pedido da Exclusão vem de várias linhas; uma linha pode gerar vários registros | MIG-R03 |

## 6. Buscas e consultas

- **Busca de pessoa por nome** usa `pes_pessoas.nome_normalizado` (minúsculas e sem acento, mantido pela API) com índice. Busca por **prefixo** (`nome_normalizado >= ? AND nome_normalizado < ?`) usa o índice. Busca por **trecho no meio do nome** varre a tabela: aceitável para alguns milhares de pessoas, mas cada busca conta todas as linhas como lidas na cota do D1. A busca roda no servidor: o navegador não recebe o cadastro inteiro, como acontece hoje no Gerenciador de Pessoas (`PES.PESSOA.BUSCAR`).
- **Busca textual completa (FTS5)** não é usada no banco principal: a documentação do D1 diz que a exportação não funciona em banco com tabela virtual, e a exportação é parte da estratégia de cópia de segurança ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 11). Se for necessária, fica num banco separado só de busca, reconstruível.
- **Padrões de LIKE e GLOB** têm no máximo 50 bytes no D1. A ferramenta confere os padrões do DDL; a API tem de conferir os padrões que montar.
- **Consultas frequentes** têm o plano conferido pela ferramenta (`EXPLAIN QUERY PLAN`): 13 consultas, todas por índice em 12/11/2026. "Meus pedidos" ordena em memória (`USE TEMP B-TREE FOR ORDER BY`), aceitável para os pedidos de uma pessoa.
- **Paginação** é por chave (`WHERE (recebido_em, id) > (?, ?) ORDER BY recebido_em, id LIMIT ?`), não por `OFFSET`, que lê e descarta as linhas puladas ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 10).

## 7. Volumes e capacidade

A medição de bancada do segundo parecer (11/11/2026, SQLite com dados sintéticos e um esquema mais simples) deu 183 MB em 10 anos, 37% do limite de 500 MB do plano Free, e 1,85 GB no cenário de dez vezes o volume. Esta proposta tem mais índices (196) e mais tabelas de histórico, então a medição precisa ser refeita com o DDL real no pacote P1, com o mesmo método. Critério de aceite proposto: o volume de 10 anos no cenário esperado fica abaixo de metade do limite do plano escolhido (DP-16); se passar, a decisão volta ao responsável antes do pacote P2.

O que mais pesa, pela ordem esperada:

1. `aud_eventos` e `aud_alteracoes`: um evento por operação, com antes e depois de cada campo alterado.
2. `aud_navegacao`, se a decisão DP-10 mantiver o registro de navegação do legado (é a tabela de maior volume e tem prazo de guarda próprio).
3. `sol_eventos`, `int_tarefas`, `int_tentativas` e `int_mensagens`.
4. `gh_linhas` (cerca de algumas centenas de linhas por semestre, crescimento linear e pequeno).

O risco maior não é o tamanho, e sim a cota diária de linhas lidas do plano Free (5 milhões por dia, com falha das consultas até 00:00 UTC quando passa): consulta sem índice e busca por trecho são as que consomem. Por isso a ferramenta recusa chave estrangeira sem índice e confere os planos das consultas frequentes.
