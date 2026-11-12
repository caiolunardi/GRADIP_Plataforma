# Solicitações: núcleo sol_ e pedidos de matrícula e habilitação

> Arquivo gerado por `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario` a partir do esquema que o SQLite monta com `ddl/proposta/*.sql`. Não edite à mão. **Estado: PROPOSTO, não aplicado em nenhum banco.**

Módulos: `sol`, `exc`, `trp`, `trt`, `hab`. Entidades com atributos são do grupo; as demais aparecem só pela relação. Atributos mostrados: chave primária (PK), chaves estrangeiras (FK) e colunas únicas (UK). As chaves para `aud_eventos` (coluna `execucao_id`) aparecem só no diagrama da camada transversal. Lista completa de colunas e restrições: [DICIONARIO_DE_DADOS.md](../DICIONARIO_DE_DADOS.md).

```mermaid
erDiagram
  exc_itens {
    TEXT solicitacao_id PK, FK
    INTEGER ordem PK
    TEXT disciplina_id FK
    TEXT concluida_por_pessoa_id FK
  }
  exc_pedido_habilitacoes {
    TEXT solicitacao_id PK, FK
    TEXT habilitacao_id PK, FK
  }
  exc_pedidos {
    TEXT solicitacao_id PK, FK
    TEXT tipo_codigo FK
  }
  hab_habilitacoes_ofertadas {
    TEXT habilitacao_id PK, FK
    INTEGER ordem UK
  }
  hab_pedido_habilitacoes {
    TEXT solicitacao_id PK, FK
    TEXT habilitacao_id PK, FK
  }
  hab_pedidos {
    TEXT solicitacao_id PK, FK
    TEXT tipo_codigo FK
  }
  sol_campos_texto {
    TEXT codigo PK
  }
  sol_decisoes_identificacao {
    TEXT id PK
    TEXT solicitacao_id FK
    TEXT pessoa_id FK
    TEXT decidida_por_pessoa_id FK
  }
  sol_estados {
    TEXT tipo_codigo PK, FK
    TEXT codigo PK
  }
  sol_eventos {
    INTEGER id PK
    TEXT solicitacao_id FK
    TEXT tipo_codigo FK
    TEXT tipo_evento_codigo FK
    TEXT estado_anterior_codigo FK
    TEXT estado_novo_codigo FK
    TEXT ator_pessoa_id FK
    TEXT execucao_id FK
  }
  sol_motivos_identificacao {
    TEXT codigo PK
  }
  sol_notas {
    INTEGER id PK
    TEXT solicitacao_id FK
    TEXT autor_pessoa_id FK
  }
  sol_notificacoes {
    TEXT solicitacao_id PK, FK
    TEXT mensagem_id PK, FK
  }
  sol_sequencias_protocolo {
    TEXT tipo_codigo PK, FK
    TEXT periodo_chave PK
  }
  sol_solicitacoes {
    TEXT id PK
    TEXT tipo_codigo FK
    TEXT protocolo UK
    TEXT chave_envio UK
    TEXT identidade_id FK
    TEXT solicitante_pessoa_id FK
    TEXT identificacao_motivo_codigo FK
    TEXT pessoa_provavel_id FK
    TEXT periodo_letivo_id FK
    TEXT janela_id FK
    TEXT estado_codigo FK
  }
  sol_textos_restritos {
    TEXT solicitacao_id PK, FK
    TEXT campo PK, FK
    INTEGER revisao PK
  }
  sol_tipos {
    TEXT codigo PK
    TEXT modulo_codigo FK
    TEXT servico_codigo FK
    TEXT prefixo_protocolo UK
  }
  sol_tipos_evento {
    TEXT codigo PK
  }
  trp_itens {
    TEXT solicitacao_id PK, FK
    INTEGER ordem PK
    TEXT disciplina_id FK
  }
  trp_pedidos {
    TEXT solicitacao_id PK, FK
    TEXT tipo_codigo FK
  }
  trt_pedidos {
    TEXT solicitacao_id PK, FK
    TEXT tipo_codigo FK
  }
  pes_pessoas |o--o{ exc_itens : "concluida_por_pessoa_id"
  ec_disciplinas |o--o{ exc_itens : "disciplina_id"
  exc_pedidos ||--o{ exc_itens : "solicitacao_id"
  ins_habilitacoes ||--o{ exc_pedido_habilitacoes : "habilitacao_id"
  exc_pedidos ||--o{ exc_pedido_habilitacoes : "solicitacao_id"
  sol_solicitacoes ||--o{ exc_pedidos : "solicitacao_id, tipo_codigo"
  ins_habilitacoes ||--o| hab_habilitacoes_ofertadas : "habilitacao_id"
  hab_habilitacoes_ofertadas ||--o{ hab_pedido_habilitacoes : "habilitacao_id"
  hab_pedidos ||--o{ hab_pedido_habilitacoes : "solicitacao_id"
  sol_solicitacoes ||--o{ hab_pedidos : "solicitacao_id, tipo_codigo"
  pes_pessoas |o--o{ sol_decisoes_identificacao : "decidida_por_pessoa_id"
  pes_pessoas |o--o{ sol_decisoes_identificacao : "pessoa_id"
  sol_solicitacoes ||--o{ sol_decisoes_identificacao : "solicitacao_id"
  sol_tipos ||--o{ sol_estados : "tipo_codigo"
  sol_estados |o--o{ sol_eventos : "tipo_codigo, estado_novo_codigo"
  sol_estados |o--o{ sol_eventos : "tipo_codigo, estado_anterior_codigo"
  sol_solicitacoes ||--o{ sol_eventos : "solicitacao_id, tipo_codigo"
  pes_pessoas |o--o{ sol_eventos : "ator_pessoa_id"
  sol_tipos_evento ||--o{ sol_eventos : "tipo_evento_codigo"
  pes_pessoas |o--o{ sol_notas : "autor_pessoa_id"
  sol_solicitacoes ||--o{ sol_notas : "solicitacao_id"
  int_mensagens ||--o| sol_notificacoes : "mensagem_id"
  sol_solicitacoes ||--o{ sol_notificacoes : "solicitacao_id"
  sol_tipos ||--o{ sol_sequencias_protocolo : "tipo_codigo"
  sol_estados ||--o{ sol_solicitacoes : "tipo_codigo, estado_codigo"
  ins_janelas |o--o{ sol_solicitacoes : "janela_id"
  ins_periodos_letivos |o--o{ sol_solicitacoes : "periodo_letivo_id"
  pes_pessoas |o--o{ sol_solicitacoes : "pessoa_provavel_id"
  sol_motivos_identificacao |o--o{ sol_solicitacoes : "identificacao_motivo_codigo"
  pes_pessoas |o--o{ sol_solicitacoes : "solicitante_pessoa_id"
  ace_identidades |o--o{ sol_solicitacoes : "identidade_id"
  sol_tipos ||--o{ sol_solicitacoes : "tipo_codigo"
  sol_campos_texto ||--o{ sol_textos_restritos : "campo"
  sol_solicitacoes ||--o{ sol_textos_restritos : "solicitacao_id"
  ins_servicos |o--o{ sol_tipos : "servico_codigo"
  sis_modulos ||--o{ sol_tipos : "modulo_codigo"
  ec_disciplinas |o--o{ trp_itens : "disciplina_id"
  trp_pedidos ||--o{ trp_itens : "solicitacao_id"
  sol_solicitacoes ||--o{ trp_pedidos : "solicitacao_id, tipo_codigo"
  sol_solicitacoes ||--o{ trt_pedidos : "solicitacao_id, tipo_codigo"
```
