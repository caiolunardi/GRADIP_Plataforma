# E — Dicionário de dados

> **Gerado** por `F_DDL/gerar_dicionario.py` a partir do DDL carregado em SQLite 3.46.1 — não editar à mão.
> Nível = classificação 0 público · 1 interno · 2 pessoal · 3 pessoal de alto impacto/sensível · 4 segredo (critério de `docs/CLASSIFICACAO_DE_DADOS.md` do legado).
> Instantes `*_em` são UTC ISO 8601; `versao` é a versão otimista (INV-10).

## Resumo por domínio

| Domínio | Tabelas | Colunas |
|---|---|---|
| Acadêmico | 11 | 82 |
| Acesso | 5 | 36 |
| Auditoria | 4 | 31 |
| Colação e diplomas | 7 | 57 |
| Documentos | 5 | 45 |
| Grade horária | 5 | 40 |
| Integração e notificação | 6 | 60 |
| Migração | 4 | 36 |
| Pessoas e unidades | 5 | 50 |
| Períodos e solicitações | 15 | 109 |
| Regras curriculares | 5 | 39 |
| Sistema | 4 | 29 |
| **Total** | **76** | **614** |


## `aca_ajuste_manual`

Domínio: Acadêmico.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `entidade_tipo` | TEXT | não |  |  |  | 0 |  |
| `entidade_id` | TEXT | não |  |  |  | 0 |  |
| `campo` | TEXT | não |  |  |  | 0 |  |
| `valor_json` | TEXT | não |  |  |  | 0 |  |
| `motivo` | TEXT | não |  |  |  | 2 |  |
| `autor_id` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `revogado_em` | TEXT | sim |  |  |  | 0 |  |
| `revogado_por` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |

## `aca_curriculo`

Domínio: Acadêmico.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `habilitacao_id` | TEXT | não |  | aca_habilitacao.id |  | 0 |  |
| `codigo_jupiter` | TEXT | não |  |  |  | 0 |  |
| `vigente_desde` | TEXT | não |  | aca_semestre.id |  | 0 |  |
| `vigente_ate` | TEXT | sim |  | aca_semestre.id |  | 0 |  |
| `situacao` | TEXT | não |  |  |  | 0 |  |
| `importacao_id` | TEXT | sim |  | aca_importacao.id |  | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |

## `aca_curso`

Domínio: Acadêmico.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `codigo_jupiter` | TEXT | não |  |  |  | 0 |  |
| `nome` | TEXT | não |  |  |  | 0 |  |
| `unidade_id` | TEXT | não |  | org_unidade.id |  | 0 |  |
| `ativo` | INTEGER | não |  |  | 1 | 0 |  |

## `aca_disciplina`

Domínio: Acadêmico.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `codigo` | TEXT | não |  |  |  | 0 |  |
| `nome` | TEXT | não |  |  |  | 0 |  |
| `universo` | TEXT | não |  |  |  | 0 |  |
| `creditos_aula` | INTEGER | não |  |  | 0 | 0 |  |
| `creditos_trabalho` | INTEGER | não |  |  | 0 | 0 |  |
| `carga_horaria` | INTEGER | sim |  |  |  | 0 |  |
| `unidade_responsavel_id` | TEXT | sim |  | org_unidade.id |  | 0 |  |
| `situacao` | TEXT | não |  |  |  | 0 |  |
| `substituida_por_id` | TEXT | sim |  | aca_disciplina.id |  | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |

## `aca_disciplina_codigo`

Domínio: Acadêmico.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `disciplina_id` | TEXT | não |  | aca_disciplina.id |  | 0 |  |
| `codigo` | TEXT | não |  |  |  | 0 |  |
| `valido_ate` | TEXT | sim |  | aca_semestre.id |  | 0 |  |
| `origem` | TEXT | não |  |  |  | 0 |  |

## `aca_habilitacao`

Domínio: Acadêmico.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `curso_id` | TEXT | não |  | aca_curso.id |  | 0 |  |
| `codigo` | TEXT | não |  |  |  | 0 |  |
| `nome` | TEXT | não |  |  |  | 0 |  |
| `tipo` | TEXT | não |  |  |  | 0 |  |
| `prioridade_grade` | INTEGER | não |  |  | 100 | 0 | ACA-06 / P-12 (parametrizado, não fixo em código) |
| `ativo` | INTEGER | não |  |  | 1 | 0 |  |

## `aca_importacao`

Domínio: Acadêmico.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `origem` | TEXT | não |  |  |  | 0 |  |
| `arquivo_sha256` | TEXT | não |  |  |  | 0 |  |
| `situacao` | TEXT | não |  |  |  | 0 |  |
| `resumo_json` | TEXT | sim |  |  |  | 3 |  |
| `preparada_por` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `preparada_em` | TEXT | não |  |  |  | 0 |  |
| `decidida_por` | TEXT | sim |  | pes_pessoa.id |  | 0 |  |
| `decidida_em` | TEXT | sim |  |  |  | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |

## `aca_importacao_alteracao`

Domínio: Acadêmico.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `importacao_id` | TEXT | não |  | aca_importacao.id |  | 0 |  |
| `entidade_tipo` | TEXT | não |  |  |  | 0 |  |
| `chave_natural` | TEXT | não |  |  |  | 0 |  |
| `operacao` | TEXT | não |  |  |  | 0 |  |
| `antes_json` | TEXT | sim |  |  |  | 0 |  |
| `depois_json` | TEXT | sim |  |  |  | 0 |  |

## `aca_oferta_curricular`

Domínio: Acadêmico.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `curriculo_id` | TEXT | não |  | aca_curriculo.id |  | 0 |  |
| `disciplina_id` | TEXT | não |  | aca_disciplina.id |  | 0 |  |
| `tipo` | TEXT | não |  |  |  | 0 |  |
| `semestre_ideal` | INTEGER | sim |  |  |  | 0 |  |
| `origem` | TEXT | não |  |  |  | 0 |  |
| `importacao_id` | TEXT | sim |  | aca_importacao.id |  | 0 |  |

## `aca_requisito`

Domínio: Acadêmico.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `curriculo_id` | TEXT | não |  | aca_curriculo.id |  | 0 |  |
| `disciplina_id` | TEXT | não |  | aca_disciplina.id |  | 0 |  |
| `requisito_disciplina_id` | TEXT | não |  | aca_disciplina.id |  | 0 |  |
| `tipo` | TEXT | não |  |  |  | 0 |  |

## `aca_semestre`

Domínio: Acadêmico.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 | '2027-1' |
| `ano` | INTEGER | não |  |  |  | 0 |  |
| `periodo` | INTEGER | não |  |  |  | 0 |  |
| `inicio_data` | TEXT | sim |  |  |  | 0 |  |
| `fim_data` | TEXT | sim |  |  |  | 0 |  |

## `ace_atribuicao`

Domínio: Acesso.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `pessoa_id` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `papel_codigo` | TEXT | não |  | ace_papel.codigo |  | 0 |  |
| `escopo_tipo` | TEXT | não |  |  |  | 0 |  |
| `escopo_ref` | TEXT | sim |  |  |  | 0 | org_unidade.id ou sol_tipo.codigo |
| `valido_desde` | TEXT | não |  |  |  | 0 |  |
| `valido_ate` | TEXT | sim |  |  |  | 0 |  |
| `motivo` | TEXT | não |  |  |  | 2 |  |
| `concedido_por` | TEXT | sim |  | pes_pessoa.id |  | 2 | NULL só na carga inicial (migração) |
| `concedido_em` | TEXT | não |  |  |  | 0 |  |
| `revogado_em` | TEXT | sim |  |  |  | 0 |  |
| `revogado_por` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |

## `ace_papel`

Domínio: Acesso.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `codigo` | TEXT | não | ✓ |  |  | 0 |  |
| `nome` | TEXT | não |  |  |  | 0 |  |
| `descricao` | TEXT | não |  |  |  | 0 |  |
| `ativo` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |

## `ace_papel_permissao`

Domínio: Acesso.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `papel_codigo` | TEXT | não | ✓ | ace_papel.codigo |  | 0 |  |
| `permissao_codigo` | TEXT | não | ✓ | ace_permissao.codigo |  | 0 |  |

## `ace_permissao`

Domínio: Acesso.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `codigo` | TEXT | não | ✓ |  |  | 0 | '<recurso>.<operacao>' |
| `recurso` | TEXT | não |  |  |  | 0 |  |
| `operacao` | TEXT | não |  |  |  | 0 |  |
| `descricao` | TEXT | não |  |  |  | 0 |  |
| `sensivel` | INTEGER | não |  |  | 0 | 0 | leitura auditada |
| `criado_em` | TEXT | não |  |  |  | 0 |  |

## `ace_sessao`

Domínio: Acesso.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 1 |  |
| `pessoa_id` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `sessao_hash` | TEXT | não |  |  |  | 4 |  |
| `emissor` | TEXT | não |  |  |  | 1 | 'https://accounts.google.com' |
| `identificador_id` | TEXT | não |  | pes_identificador.id |  | 1 |  |
| `criada_em` | TEXT | não |  |  |  | 1 |  |
| `expira_em` | TEXT | não |  |  |  | 1 |  |
| `ultimo_uso_em` | TEXT | sim |  |  |  | 1 |  |
| `revogada_em` | TEXT | sim |  |  |  | 1 |  |
| `motivo_revogacao` | TEXT | sim |  |  |  | 1 |  |

## `aud_alteracao`

Domínio: Auditoria.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 1 |  |
| `evento_id` | TEXT | não |  | aud_evento.id |  | 1 |  |
| `campo` | TEXT | não |  |  |  | 1 |  |
| `antes` | TEXT | sim |  |  |  | 2 |  |
| `depois` | TEXT | sim |  |  |  | 2 |  |
| `mascarado` | INTEGER | não |  |  | 0 | 1 | 1 = antes/depois são sha256 (AUD-07) |

## `aud_dicionario_evento`

Domínio: Auditoria.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `codigo` | TEXT | não | ✓ |  |  | 1 |  |
| `categoria` | TEXT | não |  |  |  | 1 |  |
| `criticidade` | TEXT | não |  |  |  | 1 |  |
| `descricao` | TEXT | não |  |  |  | 1 |  |
| `criado_em` | TEXT | não |  |  |  | 1 |  |

## `aud_evento`

Domínio: Auditoria.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 1 |  |
| `codigo` | TEXT | não |  | aud_dicionario_evento.codigo |  | 1 |  |
| `ator_tipo` | TEXT | não |  |  |  | 1 |  |
| `ator_pessoa_id` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |
| `sessao_id` | TEXT | sim |  | ace_sessao.id |  | 1 |  |
| `permissao_codigo` | TEXT | sim |  |  |  | 1 | permissão que autorizou |
| `entidade_tipo` | TEXT | não |  |  |  | 1 |  |
| `entidade_id` | TEXT | sim |  |  |  | 1 |  |
| `resultado` | TEXT | não |  |  |  | 1 |  |
| `correlacao_id` | TEXT | não |  |  |  | 1 | liga eventos de uma mesma requisição/job |
| `origem` | TEXT | não |  |  |  | 1 |  |
| `contexto_json` | TEXT | sim |  |  |  | 1 |  |
| `hash_legado` | TEXT | sim |  |  |  | 1 | hash do núcleo Apps Script, importado sem recalcular |
| `ocorrido_em` | TEXT | não |  |  |  | 1 | legado: instante original |
| `criado_em` | TEXT | não |  |  |  | 1 |  |

## `aud_selo`

Domínio: Auditoria.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `seq` | INTEGER | não | ✓ |  |  | 1 |  |
| `evento_id` | TEXT | não |  | aud_evento.id |  | 1 |  |
| `hash_anterior` | TEXT | não |  |  |  | 1 |  |
| `hash` | TEXT | não |  |  |  | 1 |  |
| `selado_em` | TEXT | não |  |  |  | 1 |  |

## `col_colacao`

Domínio: Colação e diplomas.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `semestre_id` | TEXT | não |  | aca_semestre.id |  | 0 |  |
| `data_cerimonia` | TEXT | sim |  |  |  | 0 |  |
| `situacao` | TEXT | não |  |  |  | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |

## `col_decisao_cadastro`

Domínio: Colação e diplomas.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `solicitacao_id` | TEXT | não |  | sol_solicitacao.id |  | 0 |  |
| `versao_numero` | INTEGER | não |  | sol_versao.numero |  | 0 |  |
| `decisao` | TEXT | não |  |  |  | 0 |  |
| `pessoa_id` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |
| `identificador_anterior_id` | TEXT | sim |  | pes_identificador.id |  | 2 |  |
| `identificador_novo_id` | TEXT | sim |  | pes_identificador.id |  | 2 |  |
| `motivo` | TEXT | sim |  |  |  | 2 |  |
| `decidido_por` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |

## `col_encaminhamento`

Domínio: Colação e diplomas.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `solicitacao_id` | TEXT | não |  | sol_solicitacao.id |  | 0 |  |
| `processo_id` | TEXT | sim |  | col_processo.id |  | 0 |  |
| `situacao` | TEXT | não |  |  |  | 0 |  |
| `job_id` | TEXT | sim |  |  |  | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |

## `col_historico_etapa`

Domínio: Colação e diplomas.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `processo_id` | TEXT | não |  | col_processo.id |  | 0 |  |
| `de_etapa` | TEXT | sim |  |  |  | 0 |  |
| `para_etapa` | TEXT | não |  |  |  | 0 |  |
| `autor_id` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `motivo` | TEXT | sim |  |  |  | 2 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |

## `col_processo`

Domínio: Colação e diplomas.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `colacao_id` | TEXT | não |  | col_colacao.id |  | 0 |  |
| `pessoa_id` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `etapa` | TEXT | não |  |  |  | 0 |  |
| `decisao_historico` | TEXT | sim |  |  |  | 3 | decisão humana (COL-05) |
| `dados_pessoais_ok_em` | TEXT | sim |  |  |  | 0 |  |
| `historico_ok_em` | TEXT | sim |  |  |  | 0 |  |
| `colacao_ok_em` | TEXT | sim |  |  |  | 0 |  |
| `diploma_expedido_em` | TEXT | sim |  |  |  | 0 |  |
| `motivo_transicao` | TEXT | sim |  |  |  | 2 |  |
| `atualizado_por` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |

## `col_processo_habilitacao`

Domínio: Colação e diplomas.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `processo_id` | TEXT | não | ✓ | col_processo.id |  | 0 |  |
| `habilitacao_id` | TEXT | não | ✓ | aca_habilitacao.id |  | 0 |  |
| `conclusao_semestre_id` | TEXT | sim |  | aca_semestre.id |  | 0 |  |
| `cumpre_requisitos` | TEXT | sim |  |  |  | 3 |  |
| `colacao_realizada_em` | TEXT | sim |  |  |  | 0 |  |
| `diploma_emitido_em` | TEXT | sim |  |  |  | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |

## `col_transicao`

Domínio: Colação e diplomas.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `de_etapa` | TEXT | não | ✓ |  |  | 0 |  |
| `para_etapa` | TEXT | não | ✓ |  |  | 0 |  |
| `permissao_codigo` | TEXT | não |  | ace_permissao.codigo |  | 0 |  |
| `exige_motivo` | INTEGER | não |  |  | 0 | 0 |  |

## `doc_arquivo`

Domínio: Documentos.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `tipo_codigo` | TEXT | não |  | doc_tipo.codigo |  | 0 |  |
| `armazenamento` | TEXT | não |  |  | 'DRIVE' | 0 |  |
| `referencia_externa` | TEXT | sim |  |  |  | 1 | ID do arquivo no Drive; preenchido pelo executor (job); nível 1 |
| `nome_arquivo` | TEXT | não |  |  |  | 2 |  |
| `mime` | TEXT | não |  |  |  | 0 |  |
| `bytes` | INTEGER | não |  |  |  | 0 |  |
| `sha256` | TEXT | não |  |  |  | 0 |  |
| `classificacao` | INTEGER | não |  |  |  | 0 |  |
| `situacao` | TEXT | não |  |  |  | 0 |  |
| `enviado_por` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `removido_em` | TEXT | sim |  |  |  | 0 |  |
| `removido_por` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |
| `motivo_remocao` | TEXT | sim |  |  |  | 2 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |

## `doc_gerado`

Domínio: Documentos.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `modelo_codigo` | TEXT | não |  | doc_modelo.codigo |  | 0 |  |
| `versao_modelo` | INTEGER | não |  |  |  | 0 |  |
| `entidade_tipo` | TEXT | não |  |  |  | 0 |  |
| `entidade_id` | TEXT | não |  |  |  | 0 |  |
| `arquivo_id` | TEXT | sim |  | doc_arquivo.id |  | 0 |  |
| `job_id` | TEXT | sim |  |  |  | 0 | int_job.id |
| `situacao` | TEXT | não |  |  |  | 0 |  |
| `solicitado_por` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |

## `doc_modelo`

Domínio: Documentos.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `codigo` | TEXT | não | ✓ |  |  | 0 |  |
| `nome` | TEXT | não |  |  |  | 0 |  |
| `recurso_chave` | TEXT | não |  |  |  | 0 | chave lógica em sys_recurso_externo (ex.: TEMPLATE_OFICIO_ID) |
| `versao_modelo` | INTEGER | não |  |  | 1 | 0 |  |
| `ativo` | INTEGER | não |  |  | 1 | 0 |  |

## `doc_tipo`

Domínio: Documentos.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `codigo` | TEXT | não | ✓ |  |  | 0 |  |
| `nome` | TEXT | não |  |  |  | 0 |  |
| `mimes_permitidos` | TEXT | não |  |  |  | 0 |  |
| `max_bytes` | INTEGER | não |  |  |  | 0 |  |
| `classificacao` | INTEGER | não |  |  |  | 0 |  |
| `ativo` | INTEGER | não |  |  | 1 | 0 |  |

## `doc_vinculo`

Domínio: Documentos.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `arquivo_id` | TEXT | não |  | doc_arquivo.id |  | 0 |  |
| `entidade_tipo` | TEXT | não |  |  |  | 0 |  |
| `entidade_id` | TEXT | não |  |  |  | 0 |  |
| `origem` | TEXT | não |  |  |  | 0 |  |
| `criado_por` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |

## `grd_grade`

Domínio: Grade horária.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `semestre_id` | TEXT | não |  | aca_semestre.id |  | 0 | GRD-04: semestre por FK, não por nome de arquivo |
| `situacao` | TEXT | não |  |  |  | 0 |  |
| `publicada_em` | TEXT | sim |  |  |  | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |

## `grd_horario`

Domínio: Grade horária.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `oferta_id` | TEXT | não |  | grd_oferta.id |  | 0 |  |
| `dia_semana` | INTEGER | não |  |  |  | 0 | 1 = segunda |
| `inicio` | TEXT | não |  |  |  | 0 |  |
| `fim` | TEXT | não |  |  |  | 0 |  |
| `sala` | TEXT | sim |  |  |  | 0 |  |

## `grd_oferta`

Domínio: Grade horária.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `grade_id` | TEXT | não |  | grd_grade.id |  | 0 |  |
| `disciplina_id` | TEXT | não |  | aca_disciplina.id |  | 0 |  |
| `turma` | TEXT | não |  |  |  | 0 |  |
| `unidade_id` | TEXT | não |  | org_unidade.id |  | 0 |  |
| `modalidade` | TEXT | não |  |  |  | 0 |  |
| `sera_oferecida` | INTEGER | não |  |  |  | 0 |  |
| `vagas` | INTEGER | sim |  |  |  | 0 |  |
| `observacao` | TEXT | sim |  |  |  | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |

## `grd_oferta_docente`

Domínio: Grade horária.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `oferta_id` | TEXT | não | ✓ | grd_oferta.id |  | 0 |  |
| `pessoa_id` | TEXT | não | ✓ | pes_pessoa.id |  | 2 |  |
| `papel` | TEXT | não |  |  |  | 0 |  |

## `grd_submissao`

Domínio: Grade horária.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `grade_id` | TEXT | não |  | grd_grade.id |  | 0 |  |
| `unidade_id` | TEXT | não |  | org_unidade.id |  | 0 |  |
| `numero` | INTEGER | não |  |  |  | 0 |  |
| `situacao` | TEXT | não |  |  |  | 0 |  |
| `conteudo_sha256` | TEXT | sim |  |  |  | 0 |  |
| `enviado_por` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |
| `enviado_em` | TEXT | sim |  |  |  | 0 |  |
| `conferido_por` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |
| `ratificado_por` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |
| `ratificado_em` | TEXT | sim |  |  |  | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |

## `int_divergencia`

Domínio: Integração e notificação.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 1 |  |
| `reconciliacao_id` | TEXT | não |  | int_reconciliacao.id |  | 1 |  |
| `entidade_tipo` | TEXT | não |  |  |  | 1 |  |
| `entidade_id` | TEXT | não |  |  |  | 1 |  |
| `esperado_json` | TEXT | sim |  |  |  | 1 |  |
| `observado_json` | TEXT | sim |  |  |  | 1 |  |
| `situacao` | TEXT | não |  |  |  | 1 |  |
| `resolvido_por` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |
| `resolvido_em` | TEXT | sim |  |  |  | 1 |  |
| `motivo` | TEXT | sim |  |  |  | 2 |  |
| `versao` | INTEGER | não |  |  | 1 | 1 |  |

## `int_job`

Domínio: Integração e notificação.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 1 |  |
| `tipo` | TEXT | não |  |  |  | 1 |  |
| `chave_idempotencia` | TEXT | não |  |  |  | 1 |  |
| `payload_json` | TEXT | não |  |  |  | 1 |  |
| `entidade_tipo` | TEXT | sim |  |  |  | 1 |  |
| `entidade_id` | TEXT | sim |  |  |  | 1 |  |
| `estado` | TEXT | não |  |  |  | 1 |  |
| `tentativas` | INTEGER | não |  |  | 0 | 1 |  |
| `max_tentativas` | INTEGER | não |  |  | 5 | 1 |  |
| `disponivel_em` | TEXT | não |  |  |  | 1 |  |
| `lease_dono` | TEXT | sim |  |  |  | 1 |  |
| `lease_ate` | TEXT | sim |  |  |  | 1 |  |
| `resultado_json` | TEXT | sim |  |  |  | 1 |  |
| `ultimo_erro` | TEXT | sim |  |  |  | 1 |  |
| `versao` | INTEGER | não |  |  | 1 | 1 |  |
| `criado_em` | TEXT | não |  |  |  | 1 |  |
| `atualizado_em` | TEXT | não |  |  |  | 1 |  |

## `int_reconciliacao`

Domínio: Integração e notificação.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 1 |  |
| `tipo` | TEXT | não |  |  |  | 1 |  |
| `iniciado_em` | TEXT | não |  |  |  | 1 |  |
| `terminado_em` | TEXT | sim |  |  |  | 1 |  |
| `situacao` | TEXT | não |  |  |  | 1 |  |
| `resumo_json` | TEXT | sim |  |  |  | 3 |  |

## `int_tentativa`

Domínio: Integração e notificação.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 1 |  |
| `job_id` | TEXT | não |  | int_job.id |  | 1 |  |
| `numero` | INTEGER | não |  |  |  | 1 |  |
| `executor` | TEXT | não |  |  |  | 1 |  |
| `iniciado_em` | TEXT | não |  |  |  | 1 |  |
| `terminado_em` | TEXT | sim |  |  |  | 1 |  |
| `resultado` | TEXT | sim |  |  |  | 1 |  |
| `erro` | TEXT | sim |  |  |  | 1 |  |

## `mig_divergencia`

Domínio: Migração.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 1 |  |
| `lote_id` | TEXT | não |  | mig_lote.id |  | 1 |  |
| `linha_origem_id` | TEXT | sim |  | mig_linha_origem.id |  | 1 |  |
| `codigo` | TEXT | não |  |  |  | 1 |  |
| `descricao` | TEXT | não |  |  |  | 1 |  |
| `bloqueante` | INTEGER | não |  |  | 1 | 1 |  |
| `situacao` | TEXT | não |  |  |  | 1 |  |
| `decisao` | TEXT | sim |  |  |  | 1 |  |
| `decidido_por` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |
| `decidido_em` | TEXT | sim |  |  |  | 1 |  |
| `versao` | INTEGER | não |  |  | 1 | 1 |  |

## `mig_linha_origem`

Domínio: Migração.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 1 |  |
| `lote_id` | TEXT | não |  | mig_lote.id |  | 1 |  |
| `linha_numero` | INTEGER | não |  |  |  | 1 |  |
| `chave_origem` | TEXT | sim |  |  |  | 1 | ex.: Registro ID / Protocolo ID / Pedido ID |
| `linha_sha256` | TEXT | não |  |  |  | 1 |  |
| `entidade_tipo` | TEXT | sim |  |  |  | 1 |  |
| `entidade_id` | TEXT | sim |  |  |  | 1 |  |
| `situacao` | TEXT | não |  |  |  | 1 |  |

## `mig_lote`

Domínio: Migração.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 1 |  |
| `origem_chave` | TEXT | não |  |  |  | 1 | ex.: PLANILHA_ALUNOS |
| `aba` | TEXT | não |  |  |  | 1 |  |
| `extracao_sha256` | TEXT | não |  |  |  | 1 |  |
| `situacao` | TEXT | não |  |  |  | 1 |  |
| `linhas_lidas` | INTEGER | não |  |  | 0 | 1 |  |
| `iniciado_por` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `criado_em` | TEXT | não |  |  |  | 1 |  |
| `aplicado_em` | TEXT | sim |  |  |  | 1 |  |
| `resumo_json` | TEXT | sim |  |  |  | 3 |  |
| `versao` | INTEGER | não |  |  | 1 | 1 |  |

## `mig_mapa_valor`

Domínio: Migração.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 1 |  |
| `dominio` | TEXT | não |  |  |  | 1 | ex.: 'ESTADO_EXCLUSAO' |
| `valor_legado` | TEXT | não |  |  |  | 1 | valor exato normalizado (trim) |
| `valor_novo` | TEXT | não |  |  |  | 1 |  |
| `aprovado_por` | TEXT | não |  | pes_pessoa.id |  | 1 |  |
| `aprovado_em` | TEXT | não |  |  |  | 1 |  |

## `ntf_mensagem`

Domínio: Integração e notificação.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `modelo_codigo` | TEXT | não |  | ntf_modelo.codigo |  | 0 |  |
| `versao_modelo` | INTEGER | não |  |  |  | 0 |  |
| `destinatario_pessoa_id` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |
| `destinatario_identificador_id` | TEXT | sim |  | pes_identificador.id |  | 2 | endereço resolvido no envio |
| `destinatario_unidade_id` | TEXT | sim |  | org_unidade.id |  | 0 |  |
| `entidade_tipo` | TEXT | sim |  |  |  | 0 |  |
| `entidade_id` | TEXT | sim |  |  |  | 0 |  |
| `situacao` | TEXT | não |  |  |  | 0 |  |
| `job_id` | TEXT | sim |  | int_job.id |  | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `enviado_em` | TEXT | sim |  |  |  | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |

## `ntf_modelo`

Domínio: Integração e notificação.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `codigo` | TEXT | não | ✓ |  |  | 0 |  |
| `assunto` | TEXT | não |  |  |  | 0 |  |
| `corpo` | TEXT | não |  |  |  | 0 |  |
| `versao_modelo` | INTEGER | não |  |  | 1 | 0 |  |
| `ativo` | INTEGER | não |  |  | 1 | 0 |  |

## `org_contato`

Domínio: Pessoas e unidades.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `unidade_id` | TEXT | não |  | org_unidade.id |  | 0 |  |
| `tipo` | TEXT | não |  |  |  | 0 |  |
| `valor` | TEXT | não |  |  |  | 0 |  |
| `principal` | INTEGER | não |  |  | 0 | 0 |  |
| `valido_ate` | TEXT | sim |  |  |  | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |

## `org_unidade`

Domínio: Pessoas e unidades.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `sigla` | TEXT | não |  |  |  | 0 |  |
| `nome` | TEXT | não |  |  |  | 0 |  |
| `tipo` | TEXT | não |  |  |  | 0 |  |
| `unidade_pai_id` | TEXT | sim |  | org_unidade.id |  | 0 |  |
| `ativo` | INTEGER | não |  |  | 1 | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |

## `per_janela`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `tipo_codigo` | TEXT | não |  | sol_tipo.codigo |  | 0 |  |
| `semestre_id` | TEXT | não |  | aca_semestre.id |  | 0 |  |
| `finalidade` | TEXT | não |  |  |  | 0 |  |
| `abre_em` | TEXT | não |  |  |  | 0 |  |
| `fecha_em` | TEXT | não |  |  |  | 0 |  |
| `observacao` | TEXT | sim |  |  |  | 0 |  |
| `ativa` | INTEGER | não |  |  | 1 | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_por` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |

## `pes_identificador`

Domínio: Pessoas e unidades.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `pessoa_id` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `tipo` | TEXT | não |  |  |  | 0 |  |
| `valor_normalizado` | TEXT | não |  |  |  | 2 |  |
| `uso_login` | INTEGER | não |  |  | 0 | 0 |  |
| `verificado_em` | TEXT | sim |  |  |  | 0 |  |
| `origem` | TEXT | não |  |  |  | 0 |  |
| `valido_desde` | TEXT | não |  |  |  | 0 |  |
| `valido_ate` | TEXT | sim |  |  |  | 0 |  |
| `encerrado_por` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |
| `motivo_encerramento` | TEXT | sim |  |  |  | 2 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |

## `pes_pessoa`

Domínio: Pessoas e unidades.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `nome_civil` | TEXT | não |  |  |  | 2 | nível 2 |
| `nome_social` | TEXT | sim |  |  |  | 2 |  |
| `tratamento` | TEXT | sim |  |  |  | 2 | P-05 |
| `situacao` | TEXT | não |  |  | 'ATIVA' | 0 |  |
| `mesclada_em_id` | TEXT | sim |  | pes_pessoa.id |  | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_por` | TEXT | sim |  | pes_pessoa.id |  | 2 |  |

## `pes_vinculo`

Domínio: Pessoas e unidades.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `pessoa_id` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `categoria` | TEXT | não |  |  |  | 0 |  |
| `unidade_id` | TEXT | sim |  | org_unidade.id |  | 0 |  |
| `curso_id` | TEXT | sim |  | aca_curso.id |  | 0 |  |
| `ingresso_semestre_id` | TEXT | sim |  | aca_semestre.id |  | 0 |  |
| `valido_desde` | TEXT | não |  |  |  | 0 |  |
| `valido_ate` | TEXT | sim |  |  |  | 0 |  |
| `origem` | TEXT | não |  |  |  | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |

## `reg_analise_historico`

Domínio: Regras curriculares.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `pessoa_id` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `ruleset_id` | TEXT | não |  | reg_ruleset.id |  | 0 |  |
| `processo_id` | TEXT | sim |  |  |  | 0 | col_processo.id (FK lógica, domínio posterior) |
| `resultado` | TEXT | não |  |  |  | 0 |  |
| `resumo_json` | TEXT | não |  |  |  | 3 |  |
| `documento_sha256` | TEXT | sim |  |  |  | 3 |  |
| `motor_versao` | TEXT | não |  |  |  | 0 |  |
| `analisado_por` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |

## `reg_grupo`

Domínio: Regras curriculares.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `ruleset_id` | TEXT | não |  | reg_ruleset.id |  | 0 |  |
| `codigo` | TEXT | não |  |  |  | 0 |  |
| `nome` | TEXT | não |  |  |  | 0 |  |
| `descricao` | TEXT | sim |  |  |  | 0 |  |

## `reg_regra_disciplina`

Domínio: Regras curriculares.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `ruleset_id` | TEXT | não |  | reg_ruleset.id |  | 0 |  |
| `disciplina_id` | TEXT | não |  | aca_disciplina.id |  | 0 |  |
| `grupo_id` | TEXT | sim |  | reg_grupo.id |  | 0 |  |
| `papel` | TEXT | não |  |  |  | 0 |  |
| `observacao` | TEXT | sim |  |  |  | 0 |  |

## `reg_requisito_numerico`

Domínio: Regras curriculares.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `ruleset_id` | TEXT | não |  | reg_ruleset.id |  | 0 |  |
| `grupo_id` | TEXT | sim |  | reg_grupo.id |  | 0 |  |
| `criterio` | TEXT | não |  |  |  | 0 |  |
| `operador` | TEXT | não |  |  |  | 0 |  |
| `valor` | REAL | não |  |  |  | 0 |  |
| `descricao` | TEXT | não |  |  |  | 0 |  |

## `reg_ruleset`

Domínio: Regras curriculares.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `curriculo_id` | TEXT | não |  | aca_curriculo.id |  | 0 |  |
| `revisao` | INTEGER | não |  |  |  | 0 |  |
| `status` | TEXT | não |  |  |  | 0 |  |
| `descricao` | TEXT | sim |  |  |  | 0 |  |
| `derivado_de_id` | TEXT | sim |  | reg_ruleset.id |  | 0 |  |
| `ativado_em` | TEXT | sim |  |  |  | 0 |  |
| `ativado_por` | TEXT | sim |  | pes_pessoa.id |  | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |

## `sol_comentario`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `solicitacao_id` | TEXT | não |  | sol_solicitacao.id |  | 0 |  |
| `autor_id` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `autor_tipo` | TEXT | não |  |  |  | 0 |  |
| `visibilidade` | TEXT | não |  |  |  | 0 |  |
| `texto` | TEXT | não |  |  |  | 2 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |

## `sol_det_colacao`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não | ✓ | sol_solicitacao.id |  | 0 |  |
| `colacao_id` | TEXT | não |  |  |  | 2 | col_colacao.id (FK lógica: domínio posterior) |
| `chave_envio` | TEXT | não |  |  |  | 2 |  |
| `situacao_recebimento` | TEXT | não |  |  |  | 2 |  |
| `situacao_cadastro` | TEXT | não |  |  |  | 2 |  |
| `motivo_cadastro` | TEXT | sim |  |  |  | 3 |  |
| `observacoes_aluno` | TEXT | sim |  |  |  | 3 |  |
| `versao` | INTEGER | não |  |  | 1 | 2 |  |
| `atualizado_em` | TEXT | não |  |  |  | 2 |  |

## `sol_det_exclusao`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não | ✓ | sol_solicitacao.id |  | 0 |  |
| `ano_ingresso` | INTEGER | não |  |  |  | 2 |  |
| `concluira_no_semestre` | INTEGER | não |  |  |  | 2 |  |
| `observacoes` | TEXT | sim |  |  |  | 3 |  |

## `sol_det_trancamento_parcial`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não | ✓ | sol_solicitacao.id |  | 0 |  |
| `creditos_matriculados` | INTEGER | não |  |  |  | 2 | SOL-17 (declarado) |
| `ficara_abaixo_minimo` | INTEGER | não |  |  |  | 2 |  |
| `concluira_no_semestre` | INTEGER | não |  |  |  | 2 |  |
| `justificativa` | TEXT | sim |  |  |  | 3 | nível 3 |

## `sol_det_trancamento_total`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não | ✓ | sol_solicitacao.id |  | 0 |  |
| `ano_ingresso` | INTEGER | não |  |  |  | 2 |  |
| `email_contato_id` | TEXT | sim |  | pes_identificador.id |  | 2 |  |
| `justificativa` | TEXT | sim |  |  |  | 3 | nível 3; P-11 |

## `sol_estado`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `tipo_codigo` | TEXT | não | ✓ | sol_tipo.codigo |  | 0 |  |
| `codigo` | TEXT | não | ✓ |  |  | 0 |  |
| `nome` | TEXT | não |  |  |  | 0 |  |
| `terminal` | INTEGER | não |  |  | 0 | 0 |  |
| `conta_como_pendente` | INTEGER | não |  |  | 0 | 0 |  |
| `ordem` | INTEGER | não |  |  | 0 | 0 |  |

## `sol_habilitacao_pedida`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não | ✓ | sol_solicitacao.id |  | 0 |  |
| `habilitacao_id` | TEXT | não | ✓ | aca_habilitacao.id |  | 0 |  |

## `sol_historico_estado`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `solicitacao_id` | TEXT | não |  | sol_solicitacao.id |  | 0 |  |
| `de_codigo` | TEXT | sim |  |  |  | 0 | NULL na criação |
| `para_codigo` | TEXT | não |  |  |  | 0 |  |
| `autor_id` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `motivo` | TEXT | sim |  |  |  | 2 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |

## `sol_item_disciplina`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `solicitacao_id` | TEXT | não |  | sol_solicitacao.id |  | 0 |  |
| `versao_numero` | INTEGER | não |  | sol_versao.numero |  | 0 |  |
| `ordem` | INTEGER | não |  |  |  | 0 |  |
| `disciplina_id` | TEXT | sim |  | aca_disciplina.id |  | 0 |  |
| `codigo_informado` | TEXT | sim |  |  |  | 0 |  |
| `nome_informado` | TEXT | sim |  |  |  | 0 |  |
| `turma` | TEXT | sim |  |  |  | 0 |  |

## `sol_protocolo_seq`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `tipo_codigo` | TEXT | não | ✓ | sol_tipo.codigo |  | 0 |  |
| `semestre_id` | TEXT | não | ✓ | aca_semestre.id |  | 0 |  |
| `ultimo` | INTEGER | não |  |  |  | 0 |  |

## `sol_solicitacao`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `tipo_codigo` | TEXT | não |  | sol_tipo.codigo |  | 0 |  |
| `solicitante_id` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `semestre_id` | TEXT | não |  | aca_semestre.id |  | 0 |  |
| `protocolo` | TEXT | não |  |  |  | 2 | PREFIXO-AAAAS-NNNNN; padrões GLOB <= 50 bytes (limite do D1) |
| `estado_codigo` | TEXT | não |  | sol_estado.codigo |  | 0 |  |
| `versao_conteudo` | INTEGER | não |  |  | 1 | 0 |  |
| `submetida_em` | TEXT | não |  |  |  | 0 |  |
| `concluido_em` | TEXT | sim |  |  |  | 0 |  |
| `origem` | TEXT | não |  |  | 'API' | 0 |  |
| `atualizado_por` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `motivo_transicao` | TEXT | sim |  |  |  | 2 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |

## `sol_tipo`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `codigo` | TEXT | não | ✓ |  |  | 0 |  |
| `nome` | TEXT | não |  |  |  | 0 |  |
| `modulo_codigo` | TEXT | não |  | sys_modulo.codigo |  | 0 |  |
| `prefixo_protocolo` | TEXT | não |  |  |  | 0 |  |
| `publico` | TEXT | não |  |  |  | 0 |  |
| `modo_abertura` | TEXT | não |  |  |  | 0 |  |
| `politica_duplicidade` | TEXT | não |  |  |  | 0 |  |
| `estado_inicial` | TEXT | não |  |  |  | 0 |  |
| `max_itens_disciplina` | INTEGER | não |  |  | 0 | 0 |  |
| `max_texto` | INTEGER | não |  |  | 4000 | 0 |  |
| `ativo` | INTEGER | não |  |  | 1 | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |

## `sol_transicao`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `tipo_codigo` | TEXT | não | ✓ | sol_estado.tipo_codigo |  | 0 |  |
| `de_codigo` | TEXT | não | ✓ | sol_estado.codigo |  | 0 |  |
| `para_codigo` | TEXT | não | ✓ | sol_estado.codigo |  | 0 |  |
| `permissao_codigo` | TEXT | não |  | ace_permissao.codigo |  | 0 |  |
| `exige_motivo` | INTEGER | não |  |  | 0 | 0 |  |

## `sol_versao`

Domínio: Períodos e solicitações.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `solicitacao_id` | TEXT | não |  | sol_solicitacao.id |  | 0 |  |
| `numero` | INTEGER | não |  |  |  | 0 |  |
| `conteudo_json` | TEXT | não |  |  |  | 3 |  |
| `conteudo_sha256` | TEXT | não |  |  |  | 0 |  |
| `declaracoes_json` | TEXT | sim |  |  |  | 0 | termo + versão aceitos (SOL-19) |
| `autor_id` | TEXT | não |  | pes_pessoa.id |  | 2 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |

## `sys_idempotencia`

Domínio: Sistema.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `escopo` | TEXT | não | ✓ |  |  | 0 | ex.: 'sol.submeter', 'int.job.concluir' |
| `chave` | TEXT | não | ✓ |  |  | 0 |  |
| `hash_requisicao` | TEXT | não |  |  |  | 0 |  |
| `resposta_json` | TEXT | não |  |  |  | 0 |  |
| `pessoa_id` | TEXT | sim |  |  |  | 2 | quem originou (pode ser NULL para integrações) |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `expira_em` | TEXT | não |  |  |  | 0 |  |

## `sys_modulo`

Domínio: Sistema.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `codigo` | TEXT | não | ✓ |  |  | 0 |  |
| `nome` | TEXT | não |  |  |  | 0 |  |
| `descricao` | TEXT | sim |  |  |  | 0 |  |
| `ativo` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |

## `sys_parametro`

Domínio: Sistema.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `chave` | TEXT | não | ✓ |  |  | 0 |  |
| `valor` | TEXT | não |  |  |  | 0 |  |
| `tipo` | TEXT | não |  |  |  | 0 |  |
| `descricao` | TEXT | não |  |  |  | 0 |  |
| `classificacao` | INTEGER | não |  |  | 0 | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_por` | TEXT | sim |  |  |  | 2 | pes_pessoa.id (sem FK: parâmetros existem antes de pessoas) |

## `sys_recurso_externo`

Domínio: Sistema.

| Coluna | Tipo | Nulo | PK | FK | Padrão | Nível | Observação |
|---|---|---|---|---|---|---|---|
| `id` | TEXT | não | ✓ |  |  | 0 |  |
| `chave` | TEXT | não |  |  |  | 0 |  |
| `tipo` | TEXT | não |  |  |  | 0 |  |
| `ambiente` | TEXT | não |  |  |  | 0 |  |
| `referencia` | TEXT | não |  |  |  | 1 | ID do Drive etc. NUNCA em arquivo versionado |
| `ativo` | INTEGER | não |  |  | 1 | 0 |  |
| `versao` | INTEGER | não |  |  | 1 | 0 |  |
| `criado_em` | TEXT | não |  |  |  | 0 |  |
| `atualizado_em` | TEXT | não |  |  |  | 0 |  |
