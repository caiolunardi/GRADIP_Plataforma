# Camada transversal: sistema, auditoria, integrações, documentos e migração

> Arquivo gerado por `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario` a partir do esquema que o SQLite monta com `ddl/proposta/*.sql`. Não edite à mão. **Estado: PROPOSTO, não aplicado em nenhum banco.**

Módulos: `sis`, `aud`, `int`, `doc`, `mig`. Entidades com atributos são do grupo; as demais aparecem só pela relação. Atributos mostrados: chave primária (PK), chaves estrangeiras (FK) e colunas únicas (UK). As chaves para `aud_eventos` (coluna `execucao_id`) aparecem só no diagrama da camada transversal. Lista completa de colunas e restrições: [DICIONARIO_DE_DADOS.md](../DICIONARIO_DE_DADOS.md).

```mermaid
erDiagram
  aud_alteracoes {
    INTEGER id PK
    INTEGER evento_seq FK
  }
  aud_ancoras {
    INTEGER id PK
    INTEGER evento_seq FK, UK
    TEXT tarefa_id FK, UK
  }
  aud_eventos {
    INTEGER seq PK
    TEXT execucao_id UK
    TEXT operacao_codigo FK
    TEXT ator_identidade_id FK
    TEXT ator_pessoa_id FK
    TEXT sessao_id FK
    TEXT causa_execucao_id FK
  }
  aud_navegacao {
    INTEGER id PK
    TEXT sessao_id FK
    TEXT modulo_codigo FK
  }
  aud_selos {
    INTEGER evento_seq PK, FK
    TEXT hash UK
  }
  doc_bilhetes {
    TEXT id PK
    TEXT documento_id FK, UK
    TEXT token_hash UK
  }
  doc_documentos {
    TEXT id PK
    TEXT tipo_codigo FK
    TEXT pessoa_id FK
    TEXT formato FK
    TEXT drive_arquivo_id UK
    TEXT pasta_id FK
    TEXT substitui_documento_id FK
    TEXT conferido_por_pessoa_id FK
  }
  doc_finalidades_pasta {
    TEXT codigo PK
    TEXT modulo_codigo FK
  }
  doc_formatos {
    TEXT codigo PK
  }
  doc_leituras {
    TEXT id PK
    TEXT documento_id FK
    TEXT operacao_codigo FK
    TEXT identidade_id FK
    TEXT sessao_id FK
    TEXT token_hash UK
  }
  doc_pastas {
    TEXT id PK
    TEXT finalidade FK
    TEXT pessoa_id FK
    TEXT pasta_superior_id FK
    TEXT drive_pasta_id UK
  }
  doc_pastas_importadas {
    TEXT pessoa_id PK, FK
    TEXT drive_pasta_id PK
  }
  doc_pastas_solicitacoes {
    TEXT solicitacao_id PK, FK
    TEXT pasta_id FK, UK
  }
  doc_solicitacao_documentos {
    TEXT solicitacao_id PK, FK
    TEXT documento_id PK, FK
  }
  doc_tipo_formatos {
    TEXT tipo_codigo PK, FK
    TEXT formato_codigo PK, FK
  }
  doc_tipos {
    TEXT codigo PK
  }
  int_cliente_tipos {
    TEXT cliente_codigo PK, FK
    TEXT tipo_codigo PK, FK
  }
  int_clientes {
    TEXT codigo PK
  }
  int_divergencias {
    TEXT id PK
    TEXT modulo_codigo FK
    TEXT resolvida_por_pessoa_id FK
  }
  int_mensagem_destinatarios {
    TEXT mensagem_id PK, FK
    TEXT endereco PK
    TEXT papel PK
    TEXT pessoa_id FK
  }
  int_mensagens {
    TEXT id PK
    TEXT modulo_codigo FK
    TEXT tarefa_id FK, UK
  }
  int_tarefas {
    TEXT id PK
    TEXT tipo_codigo FK
    TEXT modulo_codigo FK
    TEXT chave_deduplicacao UK
    TEXT reservada_por FK
  }
  int_tentativas {
    INTEGER id PK
    TEXT tarefa_id FK
    TEXT cliente_codigo FK
  }
  int_tipos_tarefa {
    TEXT codigo PK
  }
  mig_divergencias {
    TEXT id PK
    TEXT lote_id FK
    TEXT resolvida_por_pessoa_id FK
  }
  mig_equivalencias {
    TEXT dominio PK
    TEXT valor_legado_normalizado PK
    TEXT definida_por_pessoa_id FK
  }
  mig_fontes {
    TEXT codigo PK
    TEXT modulo_destino_codigo FK
  }
  mig_lotes {
    TEXT id PK
    TEXT fonte_codigo FK
    TEXT substitui_lote_id FK
    TEXT executado_por_pessoa_id FK
  }
  mig_origens {
    INTEGER id PK
    TEXT lote_id FK
  }
  sis_execucoes_em_curso {
    TEXT execucao_id PK
  }
  sis_migracoes_registro {
    TEXT nome PK
    TEXT modulo_codigo FK
  }
  sis_modulos {
    TEXT codigo PK
  }
  aud_eventos ||--o{ aud_alteracoes : "evento_seq"
  int_tarefas ||--o| aud_ancoras : "tarefa_id"
  aud_selos ||--o| aud_ancoras : "evento_seq"
  aud_eventos |o--o{ aud_eventos : "causa_execucao_id"
  ace_sessoes |o--o{ aud_eventos : "sessao_id"
  pes_pessoas |o--o{ aud_eventos : "ator_pessoa_id"
  ace_identidades |o--o{ aud_eventos : "ator_identidade_id"
  ace_operacoes ||--o{ aud_eventos : "operacao_codigo"
  sis_modulos ||--o{ aud_navegacao : "modulo_codigo"
  ace_sessoes ||--o{ aud_navegacao : "sessao_id"
  aud_eventos ||--o| aud_selos : "evento_seq"
  doc_documentos ||--o| doc_bilhetes : "documento_id"
  pes_pessoas |o--o{ doc_documentos : "conferido_por_pessoa_id"
  doc_documentos |o--o{ doc_documentos : "substitui_documento_id"
  doc_pastas |o--o{ doc_documentos : "pasta_id"
  doc_formatos ||--o{ doc_documentos : "formato"
  pes_pessoas |o--o{ doc_documentos : "pessoa_id"
  doc_tipos ||--o{ doc_documentos : "tipo_codigo"
  sis_modulos |o--o{ doc_finalidades_pasta : "modulo_codigo"
  ace_sessoes ||--o{ doc_leituras : "sessao_id"
  ace_identidades ||--o{ doc_leituras : "identidade_id"
  ace_operacoes ||--o{ doc_leituras : "operacao_codigo"
  doc_documentos ||--o{ doc_leituras : "documento_id"
  doc_pastas |o--o{ doc_pastas : "pasta_superior_id"
  pes_pessoas |o--o{ doc_pastas : "pessoa_id"
  doc_finalidades_pasta ||--o{ doc_pastas : "finalidade"
  pes_pessoas ||--o{ doc_pastas_importadas : "pessoa_id"
  doc_pastas ||--o| doc_pastas_solicitacoes : "pasta_id"
  sol_solicitacoes |o--o| doc_pastas_solicitacoes : "solicitacao_id"
  doc_documentos ||--o| doc_solicitacao_documentos : "documento_id"
  sol_solicitacoes ||--o{ doc_solicitacao_documentos : "solicitacao_id"
  doc_formatos ||--o{ doc_tipo_formatos : "formato_codigo"
  doc_tipos ||--o{ doc_tipo_formatos : "tipo_codigo"
  int_tipos_tarefa ||--o{ int_cliente_tipos : "tipo_codigo"
  int_clientes ||--o{ int_cliente_tipos : "cliente_codigo"
  pes_pessoas |o--o{ int_divergencias : "resolvida_por_pessoa_id"
  sis_modulos ||--o{ int_divergencias : "modulo_codigo"
  pes_pessoas |o--o{ int_mensagem_destinatarios : "pessoa_id"
  int_mensagens ||--o{ int_mensagem_destinatarios : "mensagem_id"
  int_tarefas |o--o| int_mensagens : "tarefa_id"
  sis_modulos ||--o{ int_mensagens : "modulo_codigo"
  int_clientes |o--o{ int_tarefas : "reservada_por"
  sis_modulos ||--o{ int_tarefas : "modulo_codigo"
  int_tipos_tarefa ||--o{ int_tarefas : "tipo_codigo"
  int_clientes ||--o{ int_tentativas : "cliente_codigo"
  int_tarefas ||--o{ int_tentativas : "tarefa_id"
  pes_pessoas |o--o{ mig_divergencias : "resolvida_por_pessoa_id"
  mig_lotes ||--o{ mig_divergencias : "lote_id"
  pes_pessoas ||--o{ mig_equivalencias : "definida_por_pessoa_id"
  sis_modulos ||--o{ mig_fontes : "modulo_destino_codigo"
  pes_pessoas ||--o{ mig_lotes : "executado_por_pessoa_id"
  mig_lotes |o--o{ mig_lotes : "substitui_lote_id"
  mig_fontes ||--o{ mig_lotes : "fonte_codigo"
  mig_lotes ||--o{ mig_origens : "lote_id"
  sis_modulos ||--o{ sis_migracoes_registro : "modulo_codigo"
```
