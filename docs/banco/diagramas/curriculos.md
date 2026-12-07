# Estrutura curricular e regras curriculares

> Arquivo gerado por `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario` a partir do esquema que o SQLite monta com `ddl/proposta/*.sql`. Não edite à mão. **Estado: PROPOSTO, não aplicado em nenhum banco.**

Módulos: `ec`, `rc`. Entidades com atributos são do grupo; as demais aparecem só pela relação. Atributos mostrados: chave primária (PK), chaves estrangeiras (FK) e colunas únicas (UK). As chaves para `aud_eventos` (coluna `execucao_id`) aparecem só no diagrama da camada transversal. Lista completa de colunas e restrições: [DICIONARIO_DE_DADOS.md](../DICIONARIO_DE_DADOS.md).

```mermaid
erDiagram
  ec_ajustes_disciplina {
    TEXT disciplina_id PK, FK
    TEXT departamento_id FK
    TEXT alterado_por_pessoa_id FK
  }
  ec_ajustes_oferta {
    TEXT disciplina_id PK, FK
    TEXT curriculo_codigo PK, FK
    TEXT alterado_por_pessoa_id FK
  }
  ec_alteracoes_importacao {
    INTEGER id PK
    TEXT importacao_id FK
    TEXT disciplina_id FK
    TEXT curriculo_codigo FK
  }
  ec_cargas {
    TEXT id PK
  }
  ec_codigos_anteriores {
    TEXT disciplina_id PK, FK
    TEXT codigo PK
  }
  ec_curriculos {
    TEXT codigo PK
    TEXT curso_id FK
    TEXT habilitacao_id FK
    TEXT substituido_por_codigo FK
  }
  ec_disciplinas {
    TEXT id PK
    TEXT substituida_por_id FK
    TEXT importacao_id FK
    TEXT criada_por_pessoa_id FK
    TEXT atualizada_por_pessoa_id FK
    TEXT unidade_atendida_id FK
    TEXT unidade_id FK
    TEXT departamento_id FK
  }
  ec_estado {
    INTEGER id PK
    TEXT periodo_grade FK
  }
  ec_historico {
    INTEGER id PK
    TEXT disciplina_id FK
    TEXT importacao_id FK
    TEXT pessoa_id FK
  }
  ec_importacao_curriculos {
    TEXT importacao_id PK, FK
    TEXT curriculo_codigo PK, FK
  }
  ec_importacao_partes {
    TEXT importacao_id PK, FK
    INTEGER numero PK
  }
  ec_importacoes {
    TEXT id PK
    TEXT realizada_por_pessoa_id FK
    TEXT previa_assinatura UK
  }
  ec_ofertas {
    TEXT curriculo_codigo PK, FK
    TEXT disciplina_id PK, FK
  }
  ec_requisitos {
    INTEGER id PK
    TEXT curriculo_codigo FK
    TEXT disciplina_id FK
    TEXT requisito_disciplina_id FK
  }
  ec_revisao_paginas {
    TEXT identidade_id PK, FK
    TEXT assinatura PK
    INTEGER pagina PK
  }
  rc_campos_parser {
    TEXT codigo PK
  }
  rc_conjuntos {
    TEXT id PK
    TEXT habilitacao_id FK
    TEXT curriculo_codigo FK
    TEXT copiado_de_id FK
    TEXT criado_por_pessoa_id FK
    TEXT ultima_revisao_por_pessoa_id FK
  }
  rc_disciplinas_regra {
    TEXT id PK
    TEXT conjunto_id FK
    TEXT disciplina_id FK
    TEXT grupo_id FK
  }
  rc_grupos {
    TEXT id PK
    TEXT conjunto_id FK
  }
  rc_requisitos_numericos {
    TEXT id PK
    TEXT conjunto_id FK
    TEXT campo_parser_codigo FK
  }
  rc_revisoes {
    TEXT conjunto_id PK, FK
    INTEGER revisao PK
    TEXT registrada_por_pessoa_id FK
    TEXT execucao_id FK
  }
  pes_pessoas |o--o{ ec_ajustes_disciplina : "alterado_por_pessoa_id"
  ins_unidades |o--o{ ec_ajustes_disciplina : "departamento_id"
  ec_disciplinas ||--o| ec_ajustes_disciplina : "disciplina_id"
  pes_pessoas |o--o{ ec_ajustes_oferta : "alterado_por_pessoa_id"
  ec_curriculos ||--o{ ec_ajustes_oferta : "curriculo_codigo"
  ec_disciplinas ||--o{ ec_ajustes_oferta : "disciplina_id"
  ec_curriculos |o--o{ ec_alteracoes_importacao : "curriculo_codigo"
  ec_disciplinas |o--o{ ec_alteracoes_importacao : "disciplina_id"
  ec_importacoes ||--o{ ec_alteracoes_importacao : "importacao_id"
  ec_disciplinas ||--o{ ec_codigos_anteriores : "disciplina_id"
  ec_curriculos |o--o{ ec_curriculos : "substituido_por_codigo"
  ins_habilitacoes ||--o{ ec_curriculos : "habilitacao_id"
  ins_cursos ||--o{ ec_curriculos : "curso_id"
  ins_unidades |o--o{ ec_disciplinas : "departamento_id"
  ins_unidades |o--o{ ec_disciplinas : "unidade_id"
  ins_unidades |o--o{ ec_disciplinas : "unidade_atendida_id"
  pes_pessoas |o--o{ ec_disciplinas : "atualizada_por_pessoa_id"
  pes_pessoas |o--o{ ec_disciplinas : "criada_por_pessoa_id"
  ec_cargas |o--o{ ec_disciplinas : "importacao_id"
  ec_disciplinas |o--o{ ec_disciplinas : "substituida_por_id"
  ins_periodos_letivos |o--o{ ec_estado : "periodo_grade"
  pes_pessoas |o--o{ ec_historico : "pessoa_id"
  ec_cargas |o--o{ ec_historico : "importacao_id"
  ec_disciplinas ||--o{ ec_historico : "disciplina_id"
  ec_curriculos ||--o{ ec_importacao_curriculos : "curriculo_codigo"
  ec_importacoes ||--o{ ec_importacao_curriculos : "importacao_id"
  ec_importacoes ||--o{ ec_importacao_partes : "importacao_id"
  pes_pessoas |o--o{ ec_importacoes : "realizada_por_pessoa_id"
  ec_disciplinas ||--o{ ec_ofertas : "disciplina_id"
  ec_curriculos ||--o{ ec_ofertas : "curriculo_codigo"
  ec_ofertas ||--o{ ec_requisitos : "curriculo_codigo, disciplina_id"
  ec_disciplinas |o--o{ ec_requisitos : "requisito_disciplina_id"
  ec_disciplinas ||--o{ ec_requisitos : "disciplina_id"
  ec_curriculos ||--o{ ec_requisitos : "curriculo_codigo"
  ace_identidades ||--o{ ec_revisao_paginas : "identidade_id"
  pes_pessoas |o--o{ rc_conjuntos : "ultima_revisao_por_pessoa_id"
  pes_pessoas |o--o{ rc_conjuntos : "criado_por_pessoa_id"
  rc_conjuntos |o--o{ rc_conjuntos : "copiado_de_id"
  ec_curriculos |o--o{ rc_conjuntos : "curriculo_codigo"
  ins_habilitacoes ||--o{ rc_conjuntos : "habilitacao_id"
  rc_grupos |o--o{ rc_disciplinas_regra : "grupo_id, conjunto_id"
  ec_disciplinas |o--o{ rc_disciplinas_regra : "disciplina_id"
  rc_conjuntos ||--o{ rc_disciplinas_regra : "conjunto_id"
  rc_conjuntos ||--o{ rc_grupos : "conjunto_id"
  rc_campos_parser ||--o{ rc_requisitos_numericos : "campo_parser_codigo"
  rc_conjuntos ||--o{ rc_requisitos_numericos : "conjunto_id"
  pes_pessoas |o--o{ rc_revisoes : "registrada_por_pessoa_id"
  rc_conjuntos ||--o{ rc_revisoes : "conjunto_id"
```
