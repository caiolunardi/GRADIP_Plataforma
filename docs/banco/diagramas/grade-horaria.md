# Grade horária

> Arquivo gerado por `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario` a partir do esquema que o SQLite monta com `ddl/proposta/*.sql`. Não edite à mão. **Estado: PROPOSTO, não aplicado em nenhum banco.**

Módulos: `gh`. Entidades com atributos são do grupo; as demais aparecem só pela relação. Atributos mostrados: chave primária (PK), chaves estrangeiras (FK) e colunas únicas (UK). As chaves para `aud_eventos` (coluna `execucao_id`) aparecem só no diagrama da camada transversal. Lista completa de colunas e restrições: [DICIONARIO_DE_DADOS.md](../DICIONARIO_DE_DADOS.md).

```mermaid
erDiagram
  gh_envios {
    TEXT id PK
    TEXT periodo_letivo_id FK
    TEXT precarga_periodo_letivo_id FK
    TEXT aplicado_por_pessoa_id FK
    TEXT execucao_id FK, UK
  }
  gh_escopos_edicao {
    TEXT atribuicao_id PK, FK
    TEXT grupo_codigo PK, FK
    TEXT definido_por_pessoa_id FK
  }
  gh_grades {
    TEXT periodo_letivo_id PK, FK
    TEXT copia_legado_drive_id UK
    TEXT auditoria_legado_drive_id UK
  }
  gh_grupos {
    TEXT codigo PK
    TEXT nome_aba UK
    TEXT prefixo_codigo UK
    TEXT departamento_id FK
    INTEGER ordem UK
  }
  gh_linha_docentes {
    TEXT linha_id PK, FK
    INTEGER ordem PK
    TEXT pessoa_id FK
  }
  gh_linhas {
    TEXT id PK
    TEXT periodo_letivo_id FK
    TEXT grupo_codigo FK
    TEXT envio_id FK
    TEXT disciplina_id FK
    TEXT retirada_por_envio_id FK
    TEXT atualizada_por_pessoa_id FK
  }
  pes_pessoas ||--o{ gh_envios : "aplicado_por_pessoa_id"
  gh_grades |o--o{ gh_envios : "precarga_periodo_letivo_id"
  ins_periodos_letivos ||--o{ gh_envios : "periodo_letivo_id"
  pes_pessoas |o--o{ gh_escopos_edicao : "definido_por_pessoa_id"
  gh_grupos ||--o{ gh_escopos_edicao : "grupo_codigo"
  ace_atribuicoes ||--o{ gh_escopos_edicao : "atribuicao_id"
  ins_periodos_letivos ||--o| gh_grades : "periodo_letivo_id"
  ins_unidades |o--o{ gh_grupos : "departamento_id"
  pes_pessoas ||--o{ gh_linha_docentes : "pessoa_id"
  gh_linhas ||--o{ gh_linha_docentes : "linha_id"
  pes_pessoas |o--o{ gh_linhas : "atualizada_por_pessoa_id"
  gh_envios |o--o{ gh_linhas : "retirada_por_envio_id"
  ec_disciplinas |o--o{ gh_linhas : "disciplina_id"
  gh_envios |o--o{ gh_linhas : "envio_id"
  gh_grupos ||--o{ gh_linhas : "grupo_codigo"
  gh_grades ||--o{ gh_linhas : "periodo_letivo_id"
```
