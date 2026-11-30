# Diagramas do modelo

> Arquivo gerado por `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario` a partir do esquema que o SQLite monta com `ddl/proposta/*.sql`. Não edite à mão. **Estado: PROPOSTO, não aplicado em nenhum banco.**

Diagramas entidade-relacionamento em Mermaid, gerados do DDL para não divergirem dele. O modelo conceitual, escrito à mão e sem colunas, está em [MODELO_CONCEITUAL.md](../MODELO_CONCEITUAL.md).

| Diagrama | Módulos |
|---|---|
| [Dependências entre módulos](modulos.md) | todos |
| [Núcleo: instituição, pessoas e acesso](nucleo.md) | ins, pes, ace |
| [Camada transversal: sistema, auditoria, integrações, documentos e migração](transversal.md) | sis, aud, int, doc, mig |
| [Solicitações: núcleo sol_ e pedidos de matrícula e habilitação](solicitacoes.md) | sol, exc, trp, trt, hab |
| [Pedido de colação e processo de diploma](colacao-e-diplomas.md) | col, dip |
| [Estrutura curricular e regras curriculares](curriculos.md) | ec, rc |
| [Grade horária](grade-horaria.md) | gh |
