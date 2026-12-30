# Núcleo: instituição, pessoas e acesso

> Arquivo gerado por `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario` a partir do esquema que o SQLite monta com `ddl/proposta/*.sql`. Não edite à mão. **Estado: PROPOSTO, não aplicado em nenhum banco.**

Módulos: `ins`, `pes`, `ace`. Entidades com atributos são do grupo; as demais aparecem só pela relação. Atributos mostrados: chave primária (PK), chaves estrangeiras (FK) e colunas únicas (UK). As chaves para `aud_eventos` (coluna `execucao_id`) aparecem só no diagrama da camada transversal. Lista completa de colunas e restrições: [DICIONARIO_DE_DADOS.md](../DICIONARIO_DE_DADOS.md).

```mermaid
erDiagram
  ace_admissoes {
    TEXT id PK
    TEXT pessoa_id FK
    TEXT unidade_id FK
    TEXT admitida_por_pessoa_id FK
    TEXT identidade_id FK
    TEXT revogada_por_pessoa_id FK
  }
  ace_areas_permissao {
    TEXT id PK
  }
  ace_areas_permissao_menus {
    TEXT menu_id PK
    TEXT area_id FK
  }
  ace_atribuicoes {
    TEXT id PK
    TEXT pessoa_id FK
    TEXT unidade_id FK
    TEXT modulo_codigo FK
    TEXT perfil_codigo FK
    TEXT concedida_por_pessoa_id FK
    TEXT revogada_por_pessoa_id FK
    TEXT escopo_unidade_id FK
  }
  ace_entradas_recusadas {
    INTEGER id PK
  }
  ace_identidades {
    TEXT id PK
    TEXT pessoa_id FK
    TEXT unidade_id FK
  }
  ace_mestres {
    TEXT pessoa_id PK, FK
    TEXT identidade_id FK, UK
  }
  ace_operacoes {
    TEXT codigo PK
    TEXT modulo_codigo FK
  }
  ace_perfil_operacoes {
    TEXT modulo_codigo PK, FK
    TEXT perfil_codigo PK, FK
    TEXT operacao_codigo PK, FK
  }
  ace_perfis {
    TEXT modulo_codigo PK, FK
    TEXT codigo PK
  }
  ace_portal_acessos {
    TEXT id PK
    TEXT pessoa_id FK, UK
    TEXT unidade_id FK, UK
    TEXT atualizada_por_pessoa_id FK
  }
  ace_sessoes {
    TEXT id PK
    TEXT identidade_id FK
    TEXT token_hash UK
  }
  ins_contatos_setor {
    TEXT email PK
    TEXT unidade_id FK
  }
  ins_cursos {
    TEXT id PK
    TEXT codigo_jupiter UK
    TEXT unidade_id FK
  }
  ins_dias_sem_expediente {
    TEXT id PK
  }
  ins_habilitacoes {
    TEXT id PK
    TEXT curso_id FK
  }
  ins_janelas {
    TEXT id PK
    TEXT servico_codigo FK
    TEXT periodo_letivo_id FK
  }
  ins_periodos_letivos {
    TEXT id PK
  }
  ins_servicos {
    TEXT codigo PK
    TEXT nome_legado UK
    TEXT modulo_codigo FK
  }
  ins_tipos_unidade {
    TEXT codigo PK
  }
  ins_unidades {
    TEXT id PK
    TEXT tipo_codigo FK
    TEXT unidade_superior_id FK
  }
  pes_contatos {
    TEXT pessoa_id PK, FK
    TEXT email_usp FK
    TEXT email_alternativo FK
  }
  pes_emails {
    TEXT endereco PK
    TEXT pessoa_id FK
  }
  pes_generos_gramaticais {
    TEXT codigo PK
  }
  pes_importacoes {
    TEXT id PK
    TEXT responsavel_pessoa_id FK
  }
  pes_pessoas {
    TEXT id PK
    TEXT numero_usp UK
    TEXT genero_gramatical FK
    TEXT incorporada_por_id FK
  }
  pes_tipos_vinculo {
    TEXT codigo PK
  }
  pes_vinculos {
    TEXT id PK
    TEXT pessoa_id FK
    TEXT tipo_codigo FK
    TEXT unidade_id FK
  }
  pes_vinculos_aluno {
    TEXT vinculo_id PK, FK
    TEXT curso_id FK
  }
  pes_pessoas |o--o{ ace_admissoes : "revogada_por_pessoa_id"
  ace_identidades |o--o{ ace_admissoes : "identidade_id"
  pes_pessoas |o--o{ ace_admissoes : "admitida_por_pessoa_id"
  ins_unidades |o--o{ ace_admissoes : "unidade_id"
  pes_pessoas |o--o{ ace_admissoes : "pessoa_id"
  ace_areas_permissao |o--o{ ace_areas_permissao_menus : "area_id"
  ace_perfis ||--o{ ace_atribuicoes : "modulo_codigo, perfil_codigo"
  ins_unidades |o--o{ ace_atribuicoes : "escopo_unidade_id"
  pes_pessoas |o--o{ ace_atribuicoes : "revogada_por_pessoa_id"
  pes_pessoas |o--o{ ace_atribuicoes : "concedida_por_pessoa_id"
  ins_unidades |o--o{ ace_atribuicoes : "unidade_id"
  pes_pessoas |o--o{ ace_atribuicoes : "pessoa_id"
  ins_unidades |o--o{ ace_identidades : "unidade_id"
  pes_pessoas |o--o{ ace_identidades : "pessoa_id"
  ace_identidades ||--o| ace_mestres : "identidade_id"
  pes_pessoas ||--o| ace_mestres : "pessoa_id"
  sis_modulos ||--o{ ace_operacoes : "modulo_codigo"
  ace_perfis ||--o{ ace_perfil_operacoes : "modulo_codigo, perfil_codigo"
  ace_operacoes ||--o{ ace_perfil_operacoes : "operacao_codigo"
  sis_modulos ||--o{ ace_perfis : "modulo_codigo"
  pes_pessoas ||--o{ ace_portal_acessos : "atualizada_por_pessoa_id"
  ins_unidades |o--o| ace_portal_acessos : "unidade_id"
  pes_pessoas |o--o| ace_portal_acessos : "pessoa_id"
  ace_identidades ||--o{ ace_sessoes : "identidade_id"
  ins_unidades ||--o{ ins_contatos_setor : "unidade_id"
  ins_unidades |o--o{ ins_cursos : "unidade_id"
  ins_cursos ||--o{ ins_habilitacoes : "curso_id"
  ins_periodos_letivos ||--o{ ins_janelas : "periodo_letivo_id"
  ins_servicos ||--o{ ins_janelas : "servico_codigo"
  sis_modulos |o--o{ ins_servicos : "modulo_codigo"
  ins_unidades |o--o{ ins_unidades : "unidade_superior_id"
  ins_tipos_unidade ||--o{ ins_unidades : "tipo_codigo"
  pes_emails |o--o{ pes_contatos : "email_alternativo, pessoa_id"
  pes_emails ||--o{ pes_contatos : "email_usp, pessoa_id"
  pes_pessoas ||--o| pes_contatos : "pessoa_id"
  pes_pessoas ||--o{ pes_emails : "pessoa_id"
  pes_pessoas ||--o{ pes_importacoes : "responsavel_pessoa_id"
  pes_pessoas |o--o{ pes_pessoas : "incorporada_por_id"
  pes_generos_gramaticais |o--o{ pes_pessoas : "genero_gramatical"
  ins_unidades |o--o{ pes_vinculos : "unidade_id"
  pes_tipos_vinculo ||--o{ pes_vinculos : "tipo_codigo"
  pes_pessoas ||--o{ pes_vinculos : "pessoa_id"
  ins_cursos |o--o{ pes_vinculos_aluno : "curso_id"
  pes_vinculos ||--o| pes_vinculos_aluno : "vinculo_id"
```
