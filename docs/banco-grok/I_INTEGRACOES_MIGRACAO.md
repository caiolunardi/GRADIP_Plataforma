# I — Integrações, migração, governança e escolha de provedor

> Fase 7. Fontes oficiais consultadas em **13/11/2026** (links em §5.1). Números de custo por operação **medidos** no D1 local (G §4, `saida_d1_miniflare.txt`). Volumes reais do IPUSP **não medidos** (LAC-13: proibido ler planilhas reais) — por isso a análise de cota é paramétrica.

## 1. Integração com Google Workspace (D-004)

### 1.1 Princípios
- O navegador nunca chama Apps Script. O Worker nunca chama Drive/Gmail diretamente na transação.
- Toda necessidade de efeito externo vira **linha em `int_job` no mesmo batch** da mudança (outbox). Se o batch falha, o job não existe; se passa, o job existe com certeza.
- O executor Apps Script **puxa** tarefas (`/int/jobs/reservar`), executa e **devolve** resultado idempotente (`/int/jobs/{id}/concluir|falhar`). Contratos em `F_DDL/CONTRATOS_API.md`.

### 1.2 Tipos de tarefa previstos

| Tipo | Origem | Efeito externo | Idempotência no executor |
|---|---|---|---|
| `EMAIL_RECIBO`, `EMAIL_TRANSICAO`, `EMAIL_DECISAO` | comandos de solicitação | MailApp | marca `ntf_mensagem` + chave do job no cabeçalho `X-GRADIP-Job` do e-mail; antes de reenviar após lease expirado, o executor consulta a caixa de enviados pela chave (reconciliação) |
| `DRIVE_CRIAR_PASTA`, `DRIVE_MOVER_ARQUIVO` | colação/encaminhamento | DriveApp | propriedade de arquivo `gradipJob=<id>`; busca antes de criar |
| `GERAR_DOCUMENTO` | colação | cópia de modelo Docs → PDF | nome determinístico `<modelo>-<entidade>-<versao>`; busca antes de gerar |
| `COLACAO_ENCAMINHAR` | pedido recebido | cria processo e move documentos | `col_encaminhamento` UNIQUE por solicitação |
| `EXPORTAR_PLANILHA_ESPELHO` | publicação/relatórios | escreve planilha **somente leitura** para transição | sobrescreve aba inteira por versão; neutraliza `= + - @` |

### 1.3 Falhas e reconciliação
- Lease (`int.lease_s` = 300 s) + backoff exponencial (`int.backoff_base_s` = 60 s); `max_tentativas` = 5 → `FALHOU` (visível no painel de integrações).
- Cron diário de reconciliação (`int_reconciliacao`): compara o esperado (jobs `CONCLUIDO`, `doc_arquivo.referencia_externa`) com o observado no Workspace (via executor) e registra `int_divergencia` — **nunca corrige sozinho**; resolução exige pessoa, motivo e evento.
- Comprovado localmente: 4 executores × 200 jobs, 0 reservas duplicadas (V-CONC-03); conclusão repetida idempotente (V-IDEM-03).

### 1.4 Júpiter
Sem API: importação por arquivo exportado (CSV/PDF), prévia e ativação atômica (`aca_importacao` + `aca_importacao_alteracao`), como no legado mas sem simular transação com abas `_nova_*`.

## 2. Migração das planilhas

### 2.1 Regras
1. Planilhas reais só são lidas **com autorização expressa** e por pessoa autorizada; nesta rodada nada foi lido (proibição).
2. Cada linha importada ganha linhagem (`mig_linha_origem`: lote, nº da linha, chave de origem, SHA-256 da linha). A chave da planilha é a **chave lógica** do `ID_INDEX`, nunca o ID real.
3. **Sem deduplicação silenciosa**: conflito → `mig_divergencia` (bloqueante por padrão); o lote não pode ser `APLICADO` com divergência bloqueante aberta (gatilho; V-MIG-01).
4. Valores livres do legado (situações, cursos) só entram via `mig_mapa_valor` **aprovado por pessoa** (LAC-12). Valor sem mapeamento = divergência.
5. Auditoria legada importada com `origem = 'IMPORTACAO_LEGADO'` e `hash_legado`, sem recalcular.

### 2.2 Ordem proposta (por dependência e risco)

| Onda | Conteúdo | Por quê |
|---|---|---|
| 0 | catálogos (`sol_tipo`, papéis, permissões), unidades, semestres | sem dado pessoal |
| 1 | `DISCIPLINAS`, `ESTRUTURA_CURRICULAR`, `REGRAS_CURRICULARES` (sem `ANALISE_HISTORICO`) | dado de nível 0–1; base para pedidos |
| 2 | pessoas: `PLANILHA_ALUNOS`, `PLANILHA_DOCENTES`, `SERVIDORES` → `pes_*`, `org_*` | resolve duplicidades de nº USP/e-mail antes dos pedidos |
| 3 | acesso: `PERMISSOES_DE_ACESSO` → `ace_atribuicao` com `concedido_por` NULL e motivo "carga inicial", **revisada pelo responsável** (perfil desconhecido não migra — P-01) | |
| 4 | pedidos com ID estável: Colação 2.0, Habilitações, Trancamento Total | `Registro ID`/`Protocolo ID` viram `mig_linha_origem.chave_origem` |
| 5 | pedidos sem ID: Exclusão (linhas por disciplina agrupadas por `Pedido ID`; linhas antigas = 1 pedido cada), Trancamento Parcial (sem ID: chave = carimbo + e-mail + hash) | maior risco de agrupamento errado → divergências |
| 6 | `EMISSAO_DIPLOMAS` → `col_*`; auditorias legadas | depende de pessoas e colação |
| 7 | grade (`GRADE_HORARIA_*`) | quando o fluxo departamental for decidido (P-08) |

### 2.3 Corte por módulo
Para cada módulo: (a) ensaio com dados fictícios do legado (já feito para Habilitações: V-MIG-01); (b) ensaio com cópia anonimizada autorizada; (c) período de espelho — o novo sistema grava, uma planilha espelho **somente leitura** é exportada para quem ainda consulta; (d) congelamento do formulário Apps Script (janela fechada em `PERIODOS`); (e) carga final + reconciliação de contagens por estado; (f) rollback = reabrir o formulário Apps Script (a planilha original nunca é alterada pela migração).

## 3. Governança do esquema

- DDL versionado em `F_DDL/` com numeração; mudanças futuras como **migrações incrementais** numeradas (`F_DDL/migracoes/NNNN_descricao.sql`) — aplicadas por pipeline só em ambiente autorizado (nada executado aqui).
- Toda migração: revisão por 2 pessoas, ensaio no SQLite local + Miniflare (`G_verificacao` deve continuar 100%), plano de volta (D1 Time Travel cobre 7 dias no Free e 30 no Paid — §5).
- Arquivos gerados (`20_protecoes.sql`, `30_catalogo_base.sql`, `E_DICIONARIO_DADOS.md`, `DIAGRAMAS.md`) nunca editados à mão.
- Dono de cada domínio (tabela em D §2); mudança em catálogo de estados/permissões = evento `CONFIGURACAO.ALTERAR`.
- Limite técnico a respeitar em toda mudança: padrões LIKE/GLOB ≤ 50 bytes; ≤ 100 colunas/tabela; ≤ 100 parâmetros por instrução (limites do D1, §5.1).

## 4. Riscos de integração/migração
Ver L (R-05 a R-09).

## 5. Comparativo de provedores (decisão P-03)

### 5.1 Fontes oficiais (consultadas em 13/11/2026)

| Ref. | Documento | Link |
|---|---|---|
| [CF-D1-LIM] | Cloudflare D1 — Limits (atualizado 30/10/2026) | https://developers.cloudflare.com/d1/platform/limits/ |
| [CF-D1-PRC] | Cloudflare D1 — Pricing (atualizado 30/10/2026) | https://developers.cloudflare.com/d1/platform/pricing/ |
| [CF-D1-API] | Cloudflare D1 — Worker API, `batch()` | https://developers.cloudflare.com/d1/worker-api/d1-database/ |
| [CF-D1-FK] | Cloudflare D1 — Foreign keys (atualizado 10/11/2026) | https://developers.cloudflare.com/d1/sql-api/foreign-keys/ |
| [CF-D1-TT] | Cloudflare D1 — Time Travel and backups (atualizado 06/11/2026) | https://developers.cloudflare.com/d1/reference/time-travel/ |
| [CF-W-LIM] | Cloudflare Workers — Limits (atualizado 29/10/2026) | https://developers.cloudflare.com/workers/platform/limits/ |
| [CF-W-PRC] | Cloudflare Workers — Pricing (atualizado 02/10/2026) | https://developers.cloudflare.com/workers/platform/pricing/ |
| [SB-PRC] | Supabase — Pricing | https://supabase.com/pricing |

### 5.2 Fatos relevantes (citação direta das fontes)

| Item | D1 no Workers Free | D1 no Workers Paid | Supabase Free | Supabase Pro |
|---|---|---|---|---|
| Preço base | US$ 0 | mínimo US$ 5/mês por conta [CF-W-PRC] | US$ 0 | a partir de US$ 25/mês; inclui US$ 10 de crédito de computação (1 Micro) [SB-PRC] |
| Escritas | 100.000 linhas/dia [CF-D1-PRC] | 50 milhões/mês incluídas + US$ 1,00/milhão [CF-D1-PRC] | sem cota por linha; limitado pela instância compartilhada | idem, Micro 1 GB RAM [SB-PRC] |
| Leituras | 5 milhões linhas/dia [CF-D1-PRC] | 25 bilhões/mês incluídas [CF-D1-PRC] | — | — |
| Tamanho máx. do banco | 500 MB por banco; 5 GB por conta [CF-D1-LIM] | 10 GB por banco (não ampliável) [CF-D1-LIM] | 500 MB [SB-PRC] | 8 GB de disco incluídos [SB-PRC] |
| Backup / recuperação | Time Travel 7 dias, sempre ligado, sem custo [CF-D1-LIM][CF-D1-TT] | Time Travel 30 dias [CF-D1-TT] | **sem backup automático** [SB-PRC] | backups diários por 7 dias; PITR US$ 100/mês por 7 dias [SB-PRC] |
| Inatividade | — | — | **pausado após 1 semana de inatividade**; 2 projetos ativos [SB-PRC] | nunca pausa [SB-PRC] |
| Requisições ao Worker | 100.000/dia; ao exceder, erro 1027 [CF-W-LIM] | 10 milhões/mês incluídas [CF-W-PRC] | ilimitadas na API [SB-PRC] | ilimitadas [SB-PRC] |
| CPU por requisição do Worker | 10 ms [CF-W-LIM] | até 5 min (padrão 30 s) [CF-W-LIM] | n/a | n/a |
| Consultas por invocação | 50 (um `batch()` conta como 1) [CF-D1-LIM] | 1.000 [CF-D1-LIM] | n/a | n/a |
| Cron Triggers | 5 por conta [CF-W-LIM] | 250 [CF-W-LIM] | (pg_cron/Edge Functions) | idem |
| Atomicidade multi-instrução | `batch()` é transação SQL: falha em uma instrução desfaz a sequência [CF-D1-API] | idem | transação nativa Postgres (exige função `plpgsql` se acessado via API REST) | idem |
| Chaves estrangeiras | aplicadas por padrão (equivale a `PRAGMA foreign_keys = on`) [CF-D1-FK] | idem | nativas | nativas |
| Padrão LIKE/GLOB | máx. 50 bytes [CF-D1-LIM] | idem | sem esse limite | idem |
| Concorrência | cada banco processa consultas uma por vez; vazão ≈ 1/duração da consulta; fila e erro "overloaded" [CF-D1-LIM] | idem | conexões: Micro 60 diretas / 200 pooler [SB-PRC] | idem |

### 5.3 Cota medida × volume (paramétrico)

Custo **medido** no D1 local por operação real do serviço (G §4, D1-04/05/11):

| Operação | `rows_written` | `rows_read` |
|---|---|---|
| Submissão (1 disciplina) | 31 | 21 |
| Transição | 20 | 21 |
| Job: reservar + concluir | 5 + 11 = 16 | 5 + 12 = 17 |
| Selagem de 1 evento (estimado, **não medido**: 1 linha + 2 índices únicos) | ≈ 3 | ≈ 2 |

**Pedido completo** (submissão + recibo + 1 transição terminal + e-mail de conclusão + selagem de 4 eventos) ≈ 31 + 16 + 20 + 16 + 12 = **≈ 95 linhas escritas**.

| Cenário (pico diário em janela) | Escritas/dia | D1 Free (100 mil/dia) |
|---|---|---|
| 200 pedidos completos | ≈ 19.000 | 19% |
| 500 | ≈ 47.500 | 48% |
| 1.000 | ≈ 95.000 | 95% (sem folga) |
| 2.000 | ≈ 190.000 | **excede** |

Leituras: 5 milhões/dia comportam ≈ 66 mil pedidos completos/dia; o risco real de leitura é consulta sem índice (o plano da fila usa `ix_sol_solicitacao_fila`; G §4).

Armazenamento: 6.436 KiB no arquivo local para 1.000 pedidos + 500 transições + 1.000 pessoas com auditoria → ordem de grandeza ≈ 6,5 KB por pedido com histórico. 500 MB ≈ 75 mil pedidos (estimativa grosseira; o tamanho no D1 pode diferir do arquivo local).

Migração inicial: cada linha migrada custa ~30 escritas (estimativa a medir no ensaio). 20 mil linhas ≈ 600 mil escritas → 6 dias de cota Free cheia, ou 1 mês de Workers Paid (US$ 5).

**Não medidos** (exigem ambiente autorizado): CPU real por requisição com validação OIDC (limite 10 ms no Free); latência e fila do D1 real; volume real por janela (LAC-13).

### 5.4 Avaliação

| Critério | D1 Free | D1 Paid | Supabase Free | Supabase Pro |
|---|---|---|---|---|
| Custo | ★★★ | ★★ (US$ 5) | ★★★ | ★ (US$ 25) |
| Aderência à stack aprovada (Workers, D-012/D-014) | ★★★ binding nativo | ★★★ | ★ (rede + pooler/Hyperdrive) | ★ |
| Atomicidade do padrão proposto | ★★★ provada localmente | ★★★ | ★★ (exige função plpgsql por comando) | ★★ |
| Backup | ★★ 7 dias | ★★★ 30 dias | ✗ nenhum | ★★ 7 dias |
| Risco operacional para uso sazonal | ★★ cota diária pode estourar em pico | ★★★ | ✗ pausa após 7 dias inativo | ★★★ |
| Recursos de banco (RLS, tipos, funções) | ★ | ★ | ★★★ | ★★★ |
| Portabilidade do DDL atual | ★★★ é o dialeto alvo | ★★★ | ★★ (C §8) | ★★ |

**Recomendação (P-03, decisão do responsável):**
1. **Homologação e piloto: D1 no Workers Free** — custo zero, Time Travel de 7 dias, atomicidade comprovada; a cota diária de 100 mil escritas comporta ≈ 1.000 pedidos completos/dia **pelo custo medido**. A cota **não é bloqueio** a menos que o volume real de pico (a medir) se aproxime disso.
2. **Produção: começar no D1 Free com monitoramento de `rows_written`**, e migrar para **Workers Paid (US$ 5/mês)** se (a) o pico medido passar de ~60% da cota, (b) a CPU OIDC passar de 10 ms, ou (c) o responsável quiser 30 dias de Time Travel. A mudança de plano não altera esquema nem código.
3. **Supabase Free: não recomendado para produção** (pausa por inatividade incompatível com uso sazonal; sem backup). **Supabase Pro** só se houver requisito que D1 não atende (ex.: RLS no banco, volumes > 10 GB) — o DDL é portável, com custo de reescrever gatilhos/asserções em `plpgsql`.
