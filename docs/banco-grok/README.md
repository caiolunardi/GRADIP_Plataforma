# Proposta independente de arquitetura de banco — GRADIP (Grok)

Produzida pelo Grok Bot sob o "MANDATO TÉCNICO — GRADIP" em 13/11/2026. Estado e histórico de cada fase: [CHECKPOINTS.md](CHECKPOINTS.md). Comece por [N](N_RELATORIO_EXECUTIVO.md).

| Entregável | Arquivo |
|---|---|
| A — Inventário do legado | [A_INVENTARIO_LEGADO.md](A_INVENTARIO_LEGADO.md) · fichas: [A1_FICHAS_PLANILHAS.md](A1_FICHAS_PLANILHAS.md) |
| B — Catálogo de regras | [B_CATALOGO_REGRAS.md](B_CATALOGO_REGRAS.md) |
| C — Arquitetura | [C_ARQUITETURA.md](C_ARQUITETURA.md) |
| D — Modelo conceitual e lógico | [D_MODELO_CONCEITUAL_LOGICO.md](D_MODELO_CONCEITUAL_LOGICO.md) |
| E — Dicionário de dados (gerado) | [E_DICIONARIO_DADOS.md](E_DICIONARIO_DADOS.md) |
| F — DDL por domínio, diagramas, contratos | [F_DDL/README.md](F_DDL/README.md) · [F_DDL/DIAGRAMAS.md](F_DDL/DIAGRAMAS.md) · [F_DDL/CONTRATOS_API.md](F_DDL/CONTRATOS_API.md) |
| G — Verificações (SQLite + D1 local) | [G_VERIFICACOES.md](G_VERIFICACOES.md) · [G_verificacao/](G_verificacao/) |
| H — Segurança, autorização e auditoria | [H_SEGURANCA_AUDITORIA.md](H_SEGURANCA_AUDITORIA.md) |
| I — Integrações, migração, governança e provedor | [I_INTEGRACOES_MIGRACAO.md](I_INTEGRACOES_MIGRACAO.md) |
| J — Extensibilidade (módulo fictício) | [J_EXTENSIBILIDADE.md](J_EXTENSIBILIDADE.md) · [J_modulo_ficticio/](J_modulo_ficticio/) |
| K — Comparativo adversarial com o Claude | [K_COMPARATIVO_CLAUDE.md](K_COMPARATIVO_CLAUDE.md) |
| L — Riscos, lacunas e decisões pendentes | [L_RISCOS_PENDENCIAS.md](L_RISCOS_PENDENCIAS.md) |
| M — Plano de implementação e parecer | [M_PLANO_IMPLEMENTACAO.md](M_PLANO_IMPLEMENTACAO.md) |
| N — Relatório executivo | [N_RELATORIO_EXECUTIVO.md](N_RELATORIO_EXECUTIVO.md) |

## Como reproduzir as verificações (somente local, dados sintéticos)

```bash
cd docs/banco-grok/G_verificacao
python3 verificar.py                                   # SQLite: 51 casos
python3 exportar_plano_d1.py /tmp/plano.json           # batches reais do serviço
(mkdir -p /tmp/d1mf4 && cd /tmp/d1mf4 && npm i miniflare@4)
MINIFLARE=/tmp/d1mf4/node_modules/miniflare/dist/src/index.js node d1_miniflare.mjs /tmp/plano.json   # D1 local: 12 casos
```
