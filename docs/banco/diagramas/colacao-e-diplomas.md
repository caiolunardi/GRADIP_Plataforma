# Pedido de colação e processo de diploma

> Arquivo gerado por `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario` a partir do esquema que o SQLite monta com `ddl/proposta/*.sql`. Não edite à mão. **Estado: PROPOSTO, não aplicado em nenhum banco.**

Módulos: `col`, `dip`. Entidades com atributos são do grupo; as demais aparecem só pela relação. Atributos mostrados: chave primária (PK), chaves estrangeiras (FK) e colunas únicas (UK). As chaves para `aud_eventos` (coluna `execucao_id`) aparecem só no diagrama da camada transversal. Lista completa de colunas e restrições: [DICIONARIO_DE_DADOS.md](../DICIONARIO_DE_DADOS.md).

```mermaid
erDiagram
  col_configuracao {
    INTEGER id PK
    TEXT periodo_letivo_id FK
  }
  col_documentos {
    TEXT solicitacao_id PK, FK
    INTEGER versao PK, FK
    TEXT tipo_codigo PK, FK
    INTEGER ordem PK
    TEXT documento_id FK
  }
  col_pedidos {
    TEXT solicitacao_id PK, FK
    TEXT tipo_codigo FK
    TEXT colacao_periodo_id FK
    TEXT pasta_id FK
  }
  col_versao_habilitacoes {
    TEXT solicitacao_id PK, FK
    INTEGER versao PK, FK
    TEXT habilitacao_id PK, FK
  }
  col_versoes {
    TEXT solicitacao_id PK, FK
    INTEGER versao PK
    TEXT chave_envio UK
    TEXT identidade_id FK
  }
  dip_analises_historico {
    INTEGER id PK
    TEXT processo_id FK
    TEXT pessoa_id FK
    TEXT habilitacao_id FK
    TEXT conjunto_id FK
    TEXT documento_id FK
    TEXT confirmado_por_pessoa_id FK
  }
  dip_cerimonias {
    TEXT periodo_id PK, FK
  }
  dip_comunicacoes {
    INTEGER id PK
    TEXT processo_id FK
    TEXT mensagem_id FK, UK
  }
  dip_configuracao {
    INTEGER id PK
  }
  dip_encaminhamentos {
    INTEGER id PK
    TEXT solicitacao_id FK
    INTEGER versao FK
    TEXT processo_id FK
    TEXT execucao_id FK
  }
  dip_etapas {
    TEXT codigo PK
    INTEGER ordem UK
  }
  dip_habilitacoes {
    TEXT processo_id PK, FK
    TEXT habilitacao_id PK, FK
    INTEGER analise_confirmada_id FK
  }
  dip_notas {
    INTEGER id PK
    TEXT processo_id FK
    TEXT autor_pessoa_id FK
  }
  dip_processo_documentos {
    TEXT processo_id PK, FK
    TEXT documento_id PK, FK
    TEXT vinculado_por_pessoa_id FK
  }
  dip_processo_etapas {
    TEXT processo_id PK, FK
    TEXT etapa_codigo PK, FK
    TEXT atualizada_por_pessoa_id FK
  }
  dip_processos {
    TEXT id PK
    TEXT pessoa_id FK
    TEXT colacao_periodo_id FK
    TEXT solicitacao_id FK, UK
    TEXT criado_por_pessoa_id FK
  }
  dip_signatarios {
    TEXT id PK
    TEXT genero_gramatical FK
    TEXT registrado_por_pessoa_id FK
  }
  ins_periodos_letivos |o--o{ col_configuracao : "periodo_letivo_id"
  col_versoes ||--o{ col_documentos : "solicitacao_id, versao"
  doc_documentos ||--o{ col_documentos : "documento_id"
  doc_tipos ||--o{ col_documentos : "tipo_codigo"
  sol_solicitacoes ||--o{ col_pedidos : "solicitacao_id, tipo_codigo"
  doc_pastas |o--o{ col_pedidos : "pasta_id"
  ins_periodos_letivos ||--o{ col_pedidos : "colacao_periodo_id"
  col_versoes ||--o{ col_versao_habilitacoes : "solicitacao_id, versao"
  ins_habilitacoes ||--o{ col_versao_habilitacoes : "habilitacao_id"
  ace_identidades |o--o{ col_versoes : "identidade_id"
  col_pedidos ||--o{ col_versoes : "solicitacao_id"
  pes_pessoas |o--o{ dip_analises_historico : "confirmado_por_pessoa_id"
  doc_documentos |o--o{ dip_analises_historico : "documento_id"
  rc_conjuntos |o--o{ dip_analises_historico : "conjunto_id"
  ins_habilitacoes ||--o{ dip_analises_historico : "habilitacao_id"
  pes_pessoas ||--o{ dip_analises_historico : "pessoa_id"
  dip_processos ||--o{ dip_analises_historico : "processo_id"
  ins_periodos_letivos |o--o| dip_cerimonias : "periodo_id"
  int_mensagens |o--o| dip_comunicacoes : "mensagem_id"
  dip_processos ||--o{ dip_comunicacoes : "processo_id"
  col_versoes ||--o{ dip_encaminhamentos : "solicitacao_id, versao"
  dip_processos |o--o{ dip_encaminhamentos : "processo_id"
  dip_analises_historico |o--o{ dip_habilitacoes : "analise_confirmada_id"
  ins_habilitacoes ||--o{ dip_habilitacoes : "habilitacao_id"
  dip_processos ||--o{ dip_habilitacoes : "processo_id"
  pes_pessoas ||--o{ dip_notas : "autor_pessoa_id"
  dip_processos ||--o{ dip_notas : "processo_id"
  pes_pessoas |o--o{ dip_processo_documentos : "vinculado_por_pessoa_id"
  doc_documentos ||--o{ dip_processo_documentos : "documento_id"
  dip_processos ||--o{ dip_processo_documentos : "processo_id"
  pes_pessoas |o--o{ dip_processo_etapas : "atualizada_por_pessoa_id"
  dip_etapas ||--o{ dip_processo_etapas : "etapa_codigo"
  dip_processos ||--o{ dip_processo_etapas : "processo_id"
  pes_pessoas |o--o{ dip_processos : "criado_por_pessoa_id"
  col_pedidos |o--o| dip_processos : "solicitacao_id"
  ins_periodos_letivos ||--o{ dip_processos : "colacao_periodo_id"
  pes_pessoas ||--o{ dip_processos : "pessoa_id"
  pes_pessoas |o--o{ dip_signatarios : "registrado_por_pessoa_id"
  pes_generos_gramaticais ||--o{ dip_signatarios : "genero_gramatical"
```
