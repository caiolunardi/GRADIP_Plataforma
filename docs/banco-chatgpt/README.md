# GRADIP — terceira arquitetura de banco de dados

**Estado da revisão: APTA_PARA_AUDITORIA_COMPARATIVA, com ressalvas de domínio.** Pacote original integralmente publicado, 21 cenários em SQLite e 22 em D1 local, incluindo Worker com identidade sintética. O [parecer](PARECER_REVISAO.md) registra as lacunas de equivalência e os gates.

| Período | Entrada |
| --- | --- |
| Proposta e testes congelados | [Cópia literal do ZIP](historico/pacote-2026-11-14/README.md), [recuperação R0](RECUPERACAO_R0.md) |
| Confronto original | [Síntese no Git da rodada anterior](R_COMPARATIVO.md), [documento integral](historico/pacote-2026-11-14/R_COMPARATIVO.md), [DDL 005](historico/pacote-2026-11-14/sql/005_hardening_post_comparison.sql) |
| Revisão atual | [Mudanças pós-confronto](CORRECOES_POS_CONFRONTO.md), [checkpoints](CHECKPOINTS.md), [manifesto](MANIFESTO_ARTEFATOS.md) |

## Índice A–V

| Seções | Entrega |
| --- | --- |
| A–B — sistemas/planilhas | [Inventário](revisao/INVENTARIO_LEGADO.md) |
| C — regras | [Matriz de rastreabilidade](MATRIZ_RASTREABILIDADE.md) |
| D–H — arquitetura, diagramas, modelo físico e dicionário | [Modelo revisado](revisao/MODELO_REVISTO.md), [SQL](revisao/sql/) e [dicionário original](historico/pacote-2026-11-14/H_DICIONARIO.md) |
| I–K — identidade, transações, auditoria | [Contratos de segurança e unidade de trabalho](revisao/SEGURANCA_TRANSACOES.md) |
| L–M — Google e migração de dados | [Integração e migração](revisao/GOOGLE_MIGRACAO.md) |
| N–O — migrations e extensão | [Modelo revisado e evolução](revisao/MODELO_REVISTO.md) |
| P — opções de infraestrutura e custo | [Comparação e medição](revisao/INFRA_CUSTOS.md) |
| Q — testes | [Matriz de testes e comandos](revisao/TESTES_E_EVIDENCIAS.md) |
| R — confronto atual | [Comparativo pós-confronto](revisao/COMPARACAO_ATUALIZADA.md) |
| S–V — riscos, plano, parecer e continuidade | [Lacunas](LACUNAS_E_EXCECOES.md), [parecer e gates](PARECER_REVISAO.md), [checkpoints](CHECKPOINTS.md) |

## Reprodução

Da raiz do repositório:

~~~sh
cd docs/banco-chatgpt
python -X utf8 ferramentas/verify_original.py --sqlite
python -X utf8 ferramentas/verify_revision.py
cd revisao/lab
python -X utf8 prepare.py plan.json
node run-unit.mjs
node run-migration.mjs
node run-sqlite.mjs plan.json
npm ci
node run-d1.mjs --smoke
node run-d1.mjs plan.json
~~~

Os testes originais rodam em cópia temporária. SQL da proposta só para ambiente local sintético. O runner D1 usa workerd, módulos oficiais e binding local. O pacote de laboratório é separado do produto. Detalhes de versões, flags e limites em [TESTES_E_EVIDENCIAS.md](revisao/TESTES_E_EVIDENCIAS.md).
