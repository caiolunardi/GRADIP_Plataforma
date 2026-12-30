# Dependências entre módulos

> Arquivo gerado por `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario` a partir do esquema que o SQLite monta com `ddl/proposta/*.sql`. Não edite à mão. **Estado: PROPOSTO, não aplicado em nenhum banco.**

Cada seta vai do módulo que guarda a chave estrangeira para o módulo dono da tabela referenciada; o número é a quantidade de chaves. As setas para `sis` (registro de módulos) e para `aud` (coluna `execucao_id`) estão omitidas para não esconder o resto; a lista completa, com cada chave, está na seção "Dependências entre módulos" do [DICIONARIO_DE_DADOS.md](../DICIONARIO_DE_DADOS.md).

```mermaid
flowchart BT
  subgraph DOMINIO
    ec
    rc
    exc
    trp
    trt
    hab
    col
    dip
    gh
    apr
    fin
    busp
    mix
    ate
    cha
  end
  subgraph TRANSVERSAL
    sis
    aud
    int
    doc
    sol
    mig
  end
  subgraph NUCLEO
    ins
    pes
    ace
  end
  ace -->|5| ins
  ace -->|10| pes
  ate -->|1| ace
  ate -->|14| ins
  ate -->|1| int
  ate -->|33| pes
  aud -->|4| ace
  aud -->|1| int
  aud -->|1| pes
  busp -->|5| pes
  busp -->|1| sol
  cha -->|1| ace
  cha -->|2| ate
  cha -->|3| doc
  cha -->|1| ins
  cha -->|1| int
  cha -->|11| pes
  col -->|1| ace
  col -->|3| doc
  col -->|3| ins
  col -->|1| sol
  dip -->|2| col
  dip -->|2| doc
  dip -->|4| ins
  dip -->|1| int
  dip -->|9| pes
  dip -->|1| rc
  doc -->|3| ace
  doc -->|4| pes
  doc -->|2| sol
  ec -->|1| ace
  ec -->|7| ins
  ec -->|6| pes
  exc -->|1| ec
  exc -->|1| ins
  exc -->|1| pes
  exc -->|1| sol
  gh -->|1| ace
  gh -->|2| ec
  gh -->|8| ins
  gh -->|17| pes
  hab -->|1| ins
  hab -->|1| sol
  int -->|2| pes
  mig -->|3| pes
  mix -->|1| ins
  mix -->|1| pes
  mix -->|1| sol
  pes -->|2| ins
  rc -->|2| ec
  rc -->|1| ins
  rc -->|3| pes
  sol -->|1| ace
  sol -->|2| ins
  sol -->|1| int
  sol -->|6| pes
  trp -->|1| ec
  trp -->|1| pes
  trp -->|1| sol
  trt -->|1| sol
```
