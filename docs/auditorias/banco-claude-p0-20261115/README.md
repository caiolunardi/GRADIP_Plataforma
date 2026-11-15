# GRADIP — auditoria independente P0 do banco proposto por Claude

**Alvo:** [PR #13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13), SHA `0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9`.

**Veredito:** **P0 NÃO APROVADO NESTA RODADA**, com um achado arquitetural bloqueante de autorização de escrita, um gate de reexecução independente pendente, e observações não bloqueantes. Parecer independente do PR auditado, sem alterações na arquitetura Claude.

## Arquivos

- [PARECER_P0.md](PARECER_P0.md) — juízo, achados classificados, critérios de reprovação, amostra de dez regras e teste de extensibilidade no papel.
- [MATRIZ_DECISOES_P0.md](MATRIZ_DECISOES_P0.md) — análise individual das 29 decisões DP, indicando alternativas e gates.
- [EVIDENCIAS_P0.md](EVIDENCIAS_P0.md) — proveniência, contagem independente de DDL, rastreamento do legado, provas e limites da reexecução.
- [repro_p0.py](repro_p0.py) — reproduções mínimas com SQLite em memória, usando exclusivamente valores fictícios, de falta de guarda de autorização na escrita e validação insuficiente de UUID.

## Reprodutibilidade e limites

A auditoria leu os arquivos da proposta e do legado diretamente no GitHub. A contagem estática de 18 arquivos SQL coincidiu com a do autor. Os testes mínimos em SQLite não representam o esquema completo; os comandos de `ddl.mjs` do PR #13 **não foram reexecutados por este auditor**, por falta de checkout executável do repositório privado no runtime. O gate está explicitamente pendente.

```sh
python docs/auditorias/banco-claude-p0-20261115/repro_p0.py
```

Esta branch contém **somente** documentação e teste sintético; não envolve banco institucional, Worker, D1 remoto, planilhas nem dados reais. **Nenhum merge autorizado.**
