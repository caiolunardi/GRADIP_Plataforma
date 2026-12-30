# Diagramas ER por domínio (gerados do DDL)

> Gerado por `gerar_dicionario.py`. Tabelas de outros domínios aparecem só como destino de FK.

## Acadêmico

```mermaid
erDiagram
  aca_ajuste_manual {
    TEXT id PK
    TEXT entidade_tipo
    TEXT entidade_id
    TEXT campo
    TEXT valor_json
    TEXT motivo
    TEXT autor_id
    TEXT criado_em
    TEXT mais_2_colunas
  }
  aca_curriculo {
    TEXT id PK
    TEXT habilitacao_id
    TEXT codigo_jupiter
    TEXT vigente_desde
    TEXT vigente_ate
    TEXT situacao
    TEXT importacao_id
    INTEGER versao
  }
  aca_curso {
    TEXT id PK
    TEXT codigo_jupiter
    TEXT nome
    TEXT unidade_id
    INTEGER ativo
  }
  aca_disciplina {
    TEXT id PK
    TEXT codigo
    TEXT nome
    TEXT universo
    INTEGER creditos_aula
    INTEGER creditos_trabalho
    INTEGER carga_horaria
    TEXT unidade_responsavel_id
    TEXT mais_5_colunas
  }
  aca_disciplina_codigo {
    TEXT id PK
    TEXT disciplina_id
    TEXT codigo
    TEXT valido_ate
    TEXT origem
  }
  aca_habilitacao {
    TEXT id PK
    TEXT curso_id
    TEXT codigo
    TEXT nome
    TEXT tipo
    INTEGER prioridade_grade
    INTEGER ativo
  }
  aca_importacao {
    TEXT id PK
    TEXT origem
    TEXT arquivo_sha256
    TEXT situacao
    TEXT resumo_json
    TEXT preparada_por
    TEXT preparada_em
    TEXT decidida_por
    TEXT mais_2_colunas
  }
  aca_importacao_alteracao {
    TEXT id PK
    TEXT importacao_id
    TEXT entidade_tipo
    TEXT chave_natural
    TEXT operacao
    TEXT antes_json
    TEXT depois_json
  }
  aca_oferta_curricular {
    TEXT id PK
    TEXT curriculo_id
    TEXT disciplina_id
    TEXT tipo
    INTEGER semestre_ideal
    TEXT origem
    TEXT importacao_id
  }
  aca_requisito {
    TEXT id PK
    TEXT curriculo_id
    TEXT disciplina_id
    TEXT requisito_disciplina_id
    TEXT tipo
  }
  aca_semestre {
    TEXT id PK
    INTEGER ano
    INTEGER periodo
    TEXT inicio_data
    TEXT fim_data
  }
  pes_pessoa ||--o{ aca_ajuste_manual : revogado_por
  pes_pessoa ||--o{ aca_ajuste_manual : autor_id
  aca_importacao ||--o{ aca_curriculo : importacao_id
  aca_semestre ||--o{ aca_curriculo : vigente_ate
  aca_semestre ||--o{ aca_curriculo : vigente_desde
  aca_habilitacao ||--o{ aca_curriculo : habilitacao_id
  org_unidade ||--o{ aca_curso : unidade_id
  org_unidade ||--o{ aca_disciplina : unidade_responsavel_id
  aca_semestre ||--o{ aca_disciplina_codigo : valido_ate
  aca_disciplina ||--o{ aca_disciplina_codigo : disciplina_id
  aca_curso ||--o{ aca_habilitacao : curso_id
  pes_pessoa ||--o{ aca_importacao : decidida_por
  pes_pessoa ||--o{ aca_importacao : preparada_por
  aca_importacao ||--o{ aca_importacao_alteracao : importacao_id
  aca_importacao ||--o{ aca_oferta_curricular : importacao_id
  aca_disciplina ||--o{ aca_oferta_curricular : disciplina_id
  aca_curriculo ||--o{ aca_oferta_curricular : curriculo_id
  aca_disciplina ||--o{ aca_requisito : requisito_disciplina_id
  aca_disciplina ||--o{ aca_requisito : disciplina_id
  aca_curriculo ||--o{ aca_requisito : curriculo_id
```

## Acesso

```mermaid
erDiagram
  ace_atribuicao {
    TEXT id PK
    TEXT pessoa_id
    TEXT papel_codigo
    TEXT escopo_tipo
    TEXT escopo_ref
    TEXT valido_desde
    TEXT valido_ate
    TEXT motivo
    TEXT mais_5_colunas
  }
  ace_papel {
    TEXT codigo PK
    TEXT nome
    TEXT descricao
    INTEGER ativo
    TEXT criado_em
  }
  ace_papel_permissao {
    TEXT papel_codigo PK
    TEXT permissao_codigo PK
  }
  ace_permissao {
    TEXT codigo PK
    TEXT recurso
    TEXT operacao
    TEXT descricao
    INTEGER sensivel
    TEXT criado_em
  }
  ace_sessao {
    TEXT id PK
    TEXT pessoa_id
    TEXT sessao_hash
    TEXT emissor
    TEXT identificador_id
    TEXT criada_em
    TEXT expira_em
    TEXT ultimo_uso_em
    TEXT mais_2_colunas
  }
  pes_pessoa ||--o{ ace_atribuicao : revogado_por
  pes_pessoa ||--o{ ace_atribuicao : concedido_por
  ace_papel ||--o{ ace_atribuicao : papel_codigo
  pes_pessoa ||--o{ ace_atribuicao : pessoa_id
  ace_permissao ||--o{ ace_papel_permissao : permissao_codigo
  ace_papel ||--o{ ace_papel_permissao : papel_codigo
  pes_identificador ||--o{ ace_sessao : identificador_id
  pes_pessoa ||--o{ ace_sessao : pessoa_id
```

## Auditoria

```mermaid
erDiagram
  aud_alteracao {
    TEXT id PK
    TEXT evento_id
    TEXT campo
    TEXT antes
    TEXT depois
    INTEGER mascarado
  }
  aud_dicionario_evento {
    TEXT codigo PK
    TEXT categoria
    TEXT criticidade
    TEXT descricao
    TEXT criado_em
  }
  aud_evento {
    TEXT id PK
    TEXT codigo
    TEXT ator_tipo
    TEXT ator_pessoa_id
    TEXT sessao_id
    TEXT permissao_codigo
    TEXT entidade_tipo
    TEXT entidade_id
    TEXT mais_7_colunas
  }
  aud_selo {
    INTEGER seq PK
    TEXT evento_id
    TEXT hash_anterior
    TEXT hash
    TEXT selado_em
  }
  aud_evento ||--o{ aud_alteracao : evento_id
  ace_sessao ||--o{ aud_evento : sessao_id
  pes_pessoa ||--o{ aud_evento : ator_pessoa_id
  aud_dicionario_evento ||--o{ aud_evento : codigo
  aud_evento ||--o{ aud_selo : evento_id
```

## Colação e diplomas

```mermaid
erDiagram
  col_colacao {
    TEXT id PK
    TEXT semestre_id
    TEXT data_cerimonia
    TEXT situacao
    INTEGER versao
    TEXT criado_em
    TEXT atualizado_em
  }
  col_decisao_cadastro {
    TEXT id PK
    TEXT solicitacao_id
    INTEGER versao_numero
    TEXT decisao
    TEXT pessoa_id
    TEXT identificador_anterior_id
    TEXT identificador_novo_id
    TEXT motivo
    TEXT mais_2_colunas
  }
  col_encaminhamento {
    TEXT id PK
    TEXT solicitacao_id
    TEXT processo_id
    TEXT situacao
    TEXT job_id
    INTEGER versao
    TEXT criado_em
    TEXT atualizado_em
  }
  col_historico_etapa {
    TEXT id PK
    TEXT processo_id
    TEXT de_etapa
    TEXT para_etapa
    TEXT autor_id
    TEXT motivo
    TEXT criado_em
  }
  col_processo {
    TEXT id PK
    TEXT colacao_id
    TEXT pessoa_id
    TEXT etapa
    TEXT decisao_historico
    TEXT dados_pessoais_ok_em
    TEXT historico_ok_em
    TEXT colacao_ok_em
    TEXT mais_6_colunas
  }
  col_processo_habilitacao {
    TEXT processo_id PK
    TEXT habilitacao_id PK
    TEXT conclusao_semestre_id
    TEXT cumpre_requisitos
    TEXT colacao_realizada_em
    TEXT diploma_emitido_em
    INTEGER versao
  }
  col_transicao {
    TEXT de_etapa PK
    TEXT para_etapa PK
    TEXT permissao_codigo
    INTEGER exige_motivo
  }
  aca_semestre ||--o{ col_colacao : semestre_id
  sol_versao ||--o{ col_decisao_cadastro : solicitacao_id
  sol_versao ||--o{ col_decisao_cadastro : versao_numero
  pes_pessoa ||--o{ col_decisao_cadastro : decidido_por
  pes_identificador ||--o{ col_decisao_cadastro : identificador_novo_id
  pes_identificador ||--o{ col_decisao_cadastro : identificador_anterior_id
  pes_pessoa ||--o{ col_decisao_cadastro : pessoa_id
  sol_solicitacao ||--o{ col_decisao_cadastro : solicitacao_id
  col_processo ||--o{ col_encaminhamento : processo_id
  sol_solicitacao ||--o{ col_encaminhamento : solicitacao_id
  pes_pessoa ||--o{ col_historico_etapa : autor_id
  col_processo ||--o{ col_historico_etapa : processo_id
  pes_pessoa ||--o{ col_processo : atualizado_por
  pes_pessoa ||--o{ col_processo : pessoa_id
  col_colacao ||--o{ col_processo : colacao_id
  aca_semestre ||--o{ col_processo_habilitacao : conclusao_semestre_id
  aca_habilitacao ||--o{ col_processo_habilitacao : habilitacao_id
  col_processo ||--o{ col_processo_habilitacao : processo_id
  ace_permissao ||--o{ col_transicao : permissao_codigo
```

## Documentos

```mermaid
erDiagram
  doc_arquivo {
    TEXT id PK
    TEXT tipo_codigo
    TEXT armazenamento
    TEXT referencia_externa
    TEXT nome_arquivo
    TEXT mime
    INTEGER bytes
    TEXT sha256
    TEXT mais_8_colunas
  }
  doc_gerado {
    TEXT id PK
    TEXT modelo_codigo
    INTEGER versao_modelo
    TEXT entidade_tipo
    TEXT entidade_id
    TEXT arquivo_id
    TEXT job_id
    TEXT situacao
    TEXT mais_3_colunas
  }
  doc_modelo {
    TEXT codigo PK
    TEXT nome
    TEXT recurso_chave
    INTEGER versao_modelo
    INTEGER ativo
  }
  doc_tipo {
    TEXT codigo PK
    TEXT nome
    TEXT mimes_permitidos
    INTEGER max_bytes
    INTEGER classificacao
    INTEGER ativo
  }
  doc_vinculo {
    TEXT id PK
    TEXT arquivo_id
    TEXT entidade_tipo
    TEXT entidade_id
    TEXT origem
    TEXT criado_por
    TEXT criado_em
  }
  pes_pessoa ||--o{ doc_arquivo : removido_por
  pes_pessoa ||--o{ doc_arquivo : enviado_por
  doc_tipo ||--o{ doc_arquivo : tipo_codigo
  pes_pessoa ||--o{ doc_gerado : solicitado_por
  doc_arquivo ||--o{ doc_gerado : arquivo_id
  doc_modelo ||--o{ doc_gerado : modelo_codigo
  pes_pessoa ||--o{ doc_vinculo : criado_por
  doc_arquivo ||--o{ doc_vinculo : arquivo_id
```

## Grade horária

```mermaid
erDiagram
  grd_grade {
    TEXT id PK
    TEXT semestre_id
    TEXT situacao
    TEXT publicada_em
    INTEGER versao
    TEXT criado_em
    TEXT atualizado_em
  }
  grd_horario {
    TEXT id PK
    TEXT oferta_id
    INTEGER dia_semana
    TEXT inicio
    TEXT fim
    TEXT sala
  }
  grd_oferta {
    TEXT id PK
    TEXT grade_id
    TEXT disciplina_id
    TEXT turma
    TEXT unidade_id
    TEXT modalidade
    INTEGER sera_oferecida
    INTEGER vagas
    TEXT mais_4_colunas
  }
  grd_oferta_docente {
    TEXT oferta_id PK
    TEXT pessoa_id PK
    TEXT papel
  }
  grd_submissao {
    TEXT id PK
    TEXT grade_id
    TEXT unidade_id
    INTEGER numero
    TEXT situacao
    TEXT conteudo_sha256
    TEXT enviado_por
    TEXT enviado_em
    TEXT mais_4_colunas
  }
  aca_semestre ||--o{ grd_grade : semestre_id
  grd_oferta ||--o{ grd_horario : oferta_id
  org_unidade ||--o{ grd_oferta : unidade_id
  aca_disciplina ||--o{ grd_oferta : disciplina_id
  grd_grade ||--o{ grd_oferta : grade_id
  pes_pessoa ||--o{ grd_oferta_docente : pessoa_id
  grd_oferta ||--o{ grd_oferta_docente : oferta_id
  pes_pessoa ||--o{ grd_submissao : ratificado_por
  pes_pessoa ||--o{ grd_submissao : conferido_por
  pes_pessoa ||--o{ grd_submissao : enviado_por
  org_unidade ||--o{ grd_submissao : unidade_id
  grd_grade ||--o{ grd_submissao : grade_id
```

## Integração e notificação

```mermaid
erDiagram
  int_divergencia {
    TEXT id PK
    TEXT reconciliacao_id
    TEXT entidade_tipo
    TEXT entidade_id
    TEXT esperado_json
    TEXT observado_json
    TEXT situacao
    TEXT resolvido_por
    TEXT mais_3_colunas
  }
  int_job {
    TEXT id PK
    TEXT tipo
    TEXT chave_idempotencia
    TEXT payload_json
    TEXT entidade_tipo
    TEXT entidade_id
    TEXT estado
    INTEGER tentativas
    TEXT mais_9_colunas
  }
  int_reconciliacao {
    TEXT id PK
    TEXT tipo
    TEXT iniciado_em
    TEXT terminado_em
    TEXT situacao
    TEXT resumo_json
  }
  int_tentativa {
    TEXT id PK
    TEXT job_id
    INTEGER numero
    TEXT executor
    TEXT iniciado_em
    TEXT terminado_em
    TEXT resultado
    TEXT erro
  }
  ntf_mensagem {
    TEXT id PK
    TEXT modelo_codigo
    INTEGER versao_modelo
    TEXT destinatario_pessoa_id
    TEXT destinatario_identificador_id
    TEXT destinatario_unidade_id
    TEXT entidade_tipo
    TEXT entidade_id
    TEXT mais_5_colunas
  }
  ntf_modelo {
    TEXT codigo PK
    TEXT assunto
    TEXT corpo
    INTEGER versao_modelo
    INTEGER ativo
  }
  pes_pessoa ||--o{ int_divergencia : resolvido_por
  int_reconciliacao ||--o{ int_divergencia : reconciliacao_id
  int_job ||--o{ int_tentativa : job_id
  int_job ||--o{ ntf_mensagem : job_id
  org_unidade ||--o{ ntf_mensagem : destinatario_unidade_id
  pes_identificador ||--o{ ntf_mensagem : destinatario_identificador_id
  pes_pessoa ||--o{ ntf_mensagem : destinatario_pessoa_id
  ntf_modelo ||--o{ ntf_mensagem : modelo_codigo
```

## Migração

```mermaid
erDiagram
  mig_divergencia {
    TEXT id PK
    TEXT lote_id
    TEXT linha_origem_id
    TEXT codigo
    TEXT descricao
    INTEGER bloqueante
    TEXT situacao
    TEXT decisao
    TEXT mais_3_colunas
  }
  mig_linha_origem {
    TEXT id PK
    TEXT lote_id
    INTEGER linha_numero
    TEXT chave_origem
    TEXT linha_sha256
    TEXT entidade_tipo
    TEXT entidade_id
    TEXT situacao
  }
  mig_lote {
    TEXT id PK
    TEXT origem_chave
    TEXT aba
    TEXT extracao_sha256
    TEXT situacao
    INTEGER linhas_lidas
    TEXT iniciado_por
    TEXT criado_em
    TEXT mais_3_colunas
  }
  mig_mapa_valor {
    TEXT id PK
    TEXT dominio
    TEXT valor_legado
    TEXT valor_novo
    TEXT aprovado_por
    TEXT aprovado_em
  }
  pes_pessoa ||--o{ mig_divergencia : decidido_por
  mig_linha_origem ||--o{ mig_divergencia : linha_origem_id
  mig_lote ||--o{ mig_divergencia : lote_id
  mig_lote ||--o{ mig_linha_origem : lote_id
  pes_pessoa ||--o{ mig_lote : iniciado_por
  pes_pessoa ||--o{ mig_mapa_valor : aprovado_por
```

## Pessoas e unidades

```mermaid
erDiagram
  org_contato {
    TEXT id PK
    TEXT unidade_id
    TEXT tipo
    TEXT valor
    INTEGER principal
    TEXT valido_ate
    TEXT criado_em
  }
  org_unidade {
    TEXT id PK
    TEXT sigla
    TEXT nome
    TEXT tipo
    TEXT unidade_pai_id
    INTEGER ativo
    INTEGER versao
    TEXT criado_em
    TEXT mais_1_colunas
  }
  pes_identificador {
    TEXT id PK
    TEXT pessoa_id
    TEXT tipo
    TEXT valor_normalizado
    INTEGER uso_login
    TEXT verificado_em
    TEXT origem
    TEXT valido_desde
    TEXT mais_4_colunas
  }
  pes_pessoa {
    TEXT id PK
    TEXT nome_civil
    TEXT nome_social
    TEXT tratamento
    TEXT situacao
    TEXT mesclada_em_id
    INTEGER versao
    TEXT criado_em
    TEXT mais_2_colunas
  }
  pes_vinculo {
    TEXT id PK
    TEXT pessoa_id
    TEXT categoria
    TEXT unidade_id
    TEXT curso_id
    TEXT ingresso_semestre_id
    TEXT valido_desde
    TEXT valido_ate
    TEXT mais_4_colunas
  }
  org_unidade ||--o{ org_contato : unidade_id
  pes_pessoa ||--o{ pes_identificador : encerrado_por
  pes_pessoa ||--o{ pes_identificador : pessoa_id
  aca_semestre ||--o{ pes_vinculo : ingresso_semestre_id
  aca_curso ||--o{ pes_vinculo : curso_id
  org_unidade ||--o{ pes_vinculo : unidade_id
  pes_pessoa ||--o{ pes_vinculo : pessoa_id
```

## Períodos e solicitações

```mermaid
erDiagram
  per_janela {
    TEXT id PK
    TEXT tipo_codigo
    TEXT semestre_id
    TEXT finalidade
    TEXT abre_em
    TEXT fecha_em
    TEXT observacao
    INTEGER ativa
    TEXT mais_4_colunas
  }
  sol_comentario {
    TEXT id PK
    TEXT solicitacao_id
    TEXT autor_id
    TEXT autor_tipo
    TEXT visibilidade
    TEXT texto
    TEXT criado_em
  }
  sol_det_colacao {
    TEXT solicitacao_id PK
    TEXT colacao_id
    TEXT chave_envio
    TEXT situacao_recebimento
    TEXT situacao_cadastro
    TEXT motivo_cadastro
    TEXT observacoes_aluno
    INTEGER versao
    TEXT mais_1_colunas
  }
  sol_det_exclusao {
    TEXT solicitacao_id PK
    INTEGER ano_ingresso
    INTEGER concluira_no_semestre
    TEXT observacoes
  }
  sol_det_trancamento_parcial {
    TEXT solicitacao_id PK
    INTEGER creditos_matriculados
    INTEGER ficara_abaixo_minimo
    INTEGER concluira_no_semestre
    TEXT justificativa
  }
  sol_det_trancamento_total {
    TEXT solicitacao_id PK
    INTEGER ano_ingresso
    TEXT email_contato_id
    TEXT justificativa
  }
  sol_estado {
    TEXT tipo_codigo PK
    TEXT codigo PK
    TEXT nome
    INTEGER terminal
    INTEGER conta_como_pendente
    INTEGER ordem
  }
  sol_habilitacao_pedida {
    TEXT solicitacao_id PK
    TEXT habilitacao_id PK
  }
  sol_historico_estado {
    TEXT id PK
    TEXT solicitacao_id
    TEXT de_codigo
    TEXT para_codigo
    TEXT autor_id
    TEXT motivo
    TEXT criado_em
  }
  sol_item_disciplina {
    TEXT id PK
    TEXT solicitacao_id
    INTEGER versao_numero
    INTEGER ordem
    TEXT disciplina_id
    TEXT codigo_informado
    TEXT nome_informado
    TEXT turma
  }
  sol_protocolo_seq {
    TEXT tipo_codigo PK
    TEXT semestre_id PK
    INTEGER ultimo
  }
  sol_solicitacao {
    TEXT id PK
    TEXT tipo_codigo
    TEXT solicitante_id
    TEXT semestre_id
    TEXT protocolo
    TEXT estado_codigo
    INTEGER versao_conteudo
    TEXT submetida_em
    TEXT mais_7_colunas
  }
  sol_tipo {
    TEXT codigo PK
    TEXT nome
    TEXT modulo_codigo
    TEXT prefixo_protocolo
    TEXT publico
    TEXT modo_abertura
    TEXT politica_duplicidade
    TEXT estado_inicial
    TEXT mais_6_colunas
  }
  sol_transicao {
    TEXT tipo_codigo PK
    TEXT de_codigo PK
    TEXT para_codigo PK
    TEXT permissao_codigo
    INTEGER exige_motivo
  }
  sol_versao {
    TEXT id PK
    TEXT solicitacao_id
    INTEGER numero
    TEXT conteudo_json
    TEXT conteudo_sha256
    TEXT declaracoes_json
    TEXT autor_id
    TEXT criado_em
  }
  pes_pessoa ||--o{ per_janela : atualizado_por
  aca_semestre ||--o{ per_janela : semestre_id
  sol_tipo ||--o{ per_janela : tipo_codigo
  pes_pessoa ||--o{ sol_comentario : autor_id
  sol_solicitacao ||--o{ sol_comentario : solicitacao_id
  sol_solicitacao ||--o{ sol_det_colacao : solicitacao_id
  sol_solicitacao ||--o{ sol_det_exclusao : solicitacao_id
  sol_solicitacao ||--o{ sol_det_trancamento_parcial : solicitacao_id
  pes_identificador ||--o{ sol_det_trancamento_total : email_contato_id
  sol_solicitacao ||--o{ sol_det_trancamento_total : solicitacao_id
  sol_tipo ||--o{ sol_estado : tipo_codigo
  aca_habilitacao ||--o{ sol_habilitacao_pedida : habilitacao_id
  sol_solicitacao ||--o{ sol_habilitacao_pedida : solicitacao_id
  pes_pessoa ||--o{ sol_historico_estado : autor_id
  sol_solicitacao ||--o{ sol_historico_estado : solicitacao_id
  sol_versao ||--o{ sol_item_disciplina : solicitacao_id
  sol_versao ||--o{ sol_item_disciplina : versao_numero
  aca_disciplina ||--o{ sol_item_disciplina : disciplina_id
  sol_solicitacao ||--o{ sol_item_disciplina : solicitacao_id
  aca_semestre ||--o{ sol_protocolo_seq : semestre_id
  sol_tipo ||--o{ sol_protocolo_seq : tipo_codigo
  sol_estado ||--o{ sol_solicitacao : tipo_codigo
  sol_estado ||--o{ sol_solicitacao : estado_codigo
  pes_pessoa ||--o{ sol_solicitacao : atualizado_por
  aca_semestre ||--o{ sol_solicitacao : semestre_id
  pes_pessoa ||--o{ sol_solicitacao : solicitante_id
  sol_tipo ||--o{ sol_solicitacao : tipo_codigo
  sys_modulo ||--o{ sol_tipo : modulo_codigo
  sol_estado ||--o{ sol_transicao : tipo_codigo
  sol_estado ||--o{ sol_transicao : para_codigo
  sol_estado ||--o{ sol_transicao : de_codigo
  ace_permissao ||--o{ sol_transicao : permissao_codigo
  pes_pessoa ||--o{ sol_versao : autor_id
  sol_solicitacao ||--o{ sol_versao : solicitacao_id
```

## Regras curriculares

```mermaid
erDiagram
  reg_analise_historico {
    TEXT id PK
    TEXT pessoa_id
    TEXT ruleset_id
    TEXT processo_id
    TEXT resultado
    TEXT resumo_json
    TEXT documento_sha256
    TEXT motor_versao
    TEXT mais_2_colunas
  }
  reg_grupo {
    TEXT id PK
    TEXT ruleset_id
    TEXT codigo
    TEXT nome
    TEXT descricao
  }
  reg_regra_disciplina {
    TEXT id PK
    TEXT ruleset_id
    TEXT disciplina_id
    TEXT grupo_id
    TEXT papel
    TEXT observacao
  }
  reg_requisito_numerico {
    TEXT id PK
    TEXT ruleset_id
    TEXT grupo_id
    TEXT criterio
    TEXT operador
    REAL valor
    TEXT descricao
  }
  reg_ruleset {
    TEXT id PK
    TEXT curriculo_id
    INTEGER revisao
    TEXT status
    TEXT descricao
    TEXT derivado_de_id
    TEXT ativado_em
    TEXT ativado_por
    TEXT mais_3_colunas
  }
  pes_pessoa ||--o{ reg_analise_historico : analisado_por
  reg_ruleset ||--o{ reg_analise_historico : ruleset_id
  pes_pessoa ||--o{ reg_analise_historico : pessoa_id
  reg_ruleset ||--o{ reg_grupo : ruleset_id
  reg_grupo ||--o{ reg_regra_disciplina : grupo_id
  aca_disciplina ||--o{ reg_regra_disciplina : disciplina_id
  reg_ruleset ||--o{ reg_regra_disciplina : ruleset_id
  reg_grupo ||--o{ reg_requisito_numerico : grupo_id
  reg_ruleset ||--o{ reg_requisito_numerico : ruleset_id
  pes_pessoa ||--o{ reg_ruleset : ativado_por
  aca_curriculo ||--o{ reg_ruleset : curriculo_id
```

## Sistema

```mermaid
erDiagram
  sys_idempotencia {
    TEXT escopo PK
    TEXT chave PK
    TEXT hash_requisicao
    TEXT resposta_json
    TEXT pessoa_id
    TEXT criado_em
    TEXT expira_em
  }
  sys_modulo {
    TEXT codigo PK
    TEXT nome
    TEXT descricao
    INTEGER ativo
    TEXT criado_em
  }
  sys_parametro {
    TEXT chave PK
    TEXT valor
    TEXT tipo
    TEXT descricao
    INTEGER classificacao
    INTEGER versao
    TEXT atualizado_em
    TEXT atualizado_por
  }
  sys_recurso_externo {
    TEXT id PK
    TEXT chave
    TEXT tipo
    TEXT ambiente
    TEXT referencia
    INTEGER ativo
    INTEGER versao
    TEXT criado_em
    TEXT mais_1_colunas
  }
```
