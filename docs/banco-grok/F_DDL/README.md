# F — DDL físico por domínio

Dialeto: SQLite 3.46 / Cloudflare D1 (portável para PostgreSQL — ver `../C_ARQUITETURA.md` §8). Aplicar **na ordem dos prefixos numéricos**.

| Arquivo | Domínio | Conteúdo |
|---|---|---|
| `00_sys.sql` | Sistema | módulos, parâmetros, recursos externos (chave lógica × ambiente), idempotência, asserção transacional `sys_assercao` |
| `01_pes_org.sql` | Pessoas e unidades | `org_unidade`, `org_contato`, `pes_pessoa`, `pes_identificador` (vigência, unicidade parcial) |
| `02_aca.sql` | Acadêmico | semestre, curso, habilitação, importação Júpiter, currículo, disciplina (+ códigos), oferta curricular, requisito, ajuste manual |
| `03_pes_vinculo.sql` | Pessoas | vínculos (depende de `aca_`) |
| `04_ace.sql` | Acesso | papéis, permissões, atribuições com escopo e revogação, sessões (hash), visão `ace_permissao_efetiva` |
| `05_reg.sql` | Regras curriculares | rulesets imutáveis após ativação, requisitos, grupos, regras por disciplina, análises de histórico |
| `06_per_sol.sql` | Períodos e solicitações | núcleo de pedidos: tipos, estados, transições, janelas, protocolo, solicitação, versões, itens, histórico automático, comentários, detalhes por tipo, visão de pendências |
| `07_doc.sql` | Documentos | tipos, arquivos (metadados + SHA-256), vínculos, modelos, gerados |
| `08_col.sql` | Colação e diplomas | colação, processo com máquina de etapas, histórico automático, processo × habilitação, decisões de cadastro, encaminhamentos |
| `09_grd.sql` | Grade horária | grade, oferta, docentes, horários, submissões departamentais (proposto), visões pública e de conflitos |
| `10_aud.sql` | Auditoria | dicionário, eventos, alterações, selo encadeado |
| `11_int_ntf.sql` | Integração e notificação | fila outbox com lease, tentativas, reconciliação, divergências, modelos e mensagens |
| `12_mig.sql` | Migração | lotes, linhagem por linha, divergências bloqueantes, mapa de valores aprovado |
| `20_protecoes.sql` | Transversal | **gerado** por `gerar_protecoes.py`: append-only, proibição de DELETE, incremento obrigatório de `versao` |
| `30_catalogo_base.sql` | Catálogo | **gerado** por `gerar_catalogo.py`: módulos, parâmetros, 33 permissões, 11 papéis, 5 tipos de solicitação com estados/transições, etapas de colação, 32 códigos de auditoria, tipos de documento, modelos |

Medidas reais (carga em SQLite 3.46.1, `PRAGMA foreign_key_check` vazio): **76 tabelas, 614 colunas, 156 gatilhos, 5 visões, 27 índices explícitos** (antes da carga de catálogo).

Outros artefatos:
- [`DIAGRAMAS.md`](DIAGRAMAS.md) — ER mermaid por domínio, gerado do DDL.
- [`CONTRATOS_API.md`](CONTRATOS_API.md) — contratos de comando/consulta do Worker e composição do batch atômico de cada um.
- [`../E_DICIONARIO_DADOS.md`](../E_DICIONARIO_DADOS.md) — dicionário gerado do DDL com classificação por coluna.

## Escolhas físicas relevantes

1. **IDs `TEXT`** (UUID gerado no Worker). Linhas criadas por gatilho (`*_historico_*`) usam `lower(hex(randomblob(16)))` — opaco, único, sem formato UUID (documentado).
2. **Instantes como texto ISO 8601 UTC** com `CHECK GLOB` — ordenação lexicográfica = cronológica.
3. **Histórico de estado gravado por gatilho** (`trg_sol_historico_*`, `trg_col_historico_*`): é impossível mudar estado sem histórico, inclusive por erro do serviço.
4. **Transições validadas por gatilho** contra `sol_transicao`/`col_transicao`: a máquina de estados é dado; o Worker valida a *permissão* da transição (o banco não conhece a sessão).
5. **Sem `ON DELETE CASCADE`** em lugar algum: exclusão física é proibida (INV-05) salvo as 9 tabelas listadas em `gerar_protecoes.py`.
6. **Sem `STRICT`**: adiado até confirmar suporte em todos os ambientes; tipos garantidos por `CHECK`.
7. **D1**: `PRAGMA foreign_keys` é ligado por padrão no D1 (a confirmar na Fase 7); localmente, os verificadores ligam explicitamente.
