# CHECKPOINTS — Arquitetura de banco independente (Grok)

Branch: `grok/arquitetura-banco-independente` (criada a partir de `main` @ `5827c1a`). Datas e horas em America/Sao_Paulo (UTC-3).

## CP-01 — Fase 1: Reconhecimento (13/11/2026)

- **Commits analisados:** legado `Sistemas_IPUSP_GoogleScript@a08959c557bce551907e75f1db3e1183c5647064`; alvo `GRADIP_Plataforma@5827c1a9d553a5427a1792c416febc5351c85a06`.
- **Sistemas examinados:** os 11 do mandato + geradores de documentos, integrações e `shared/` (mapa em `A_INVENTARIO_LEGADO.md` §3.5). No alvo: `README.md`, `Contexto/*`, `docs/*`, `src/modules/catalog.js`, `src/modules/*`, `src/pages/render.js` (telas tratadas só como prévia visual).
- **Arquivos produzidos:** `A_INVENTARIO_LEGADO.md` (§1–3), `CHECKPOINTS.md`, `README.md` (índice inicial).
- **Decisões tomadas:** (1) legado é fonte primária e o comportamento dele é *evidência*, não regra; (2) recursos citados só pela chave lógica do `ID_INDEX`; (3) branch do Claude não será aberta antes do commit da proposta independente (fases 1–7).
- **Decisões pendentes:** nenhuma nova nesta fase (as do alvo D-013/D-004 viram restrições).
- **Testes executados:** 20 suítes de backend do legado (cópia em `/tmp`), 20/20 com saída 0 (contagens em `A_INVENTARIO_LEGADO.md` §3.4). Varredura de segredos nos `.gs`: nenhum ID literal; URLs `/exec` públicas no Painel de Solicitações (não copiadas).
- **Riscos conhecidos:** sistemas com código fora do Git (gerenciadores de Exclusão, Trancamento Parcial, BUSP, Intercambistas; Colação legado; Habilitação form v1.0; Trancamento Total ger. v1.0); snapshot real de 2027/1 versionado no alvo.
- **Próxima ação exata:** Fase 2 — engenharia reversa por sistema (endpoints, estados, gravações, travas) e fichas de 15 itens das planilhas em `A1_FICHAS_PLANILHAS.md`; registrar lacunas formais.

## CP-02 — Fase 2: Engenharia reversa e fichas (13/11/2026)

- **Commits analisados:** legado `a08959c557bce551907e75f1db3e1183c5647064`; alvo `5827c1a9d553a5427a1792c416febc5351c85a06` (sem mudança).
- **Sistemas examinados:** os 11 sistemas (§4.1–4.11), geradores/integrações/módulos compartilhados (§4.12).
- **Arquivos produzidos:** `A_INVENTARIO_LEGADO.md` §4 (engenharia reversa), §5 (contratos escritor × leitor), §6 (lacunas LAC-01..LAC-13); `A1_FICHAS_PLANILHAS.md` (23 fichas de 15 itens: 21 planilhas/famílias + `SISTEMAS` + recursos Drive).
- **Decisões tomadas:** fichas feitas só por código/documentação (nenhuma planilha real aberta); destinos das planilhas apontados para os prefixos `sys_ pes_ org_ ace_ aca_ reg_ per_ sol_ doc_ col_ grd_ aud_ int_ ntf_ mig_`.
- **Decisões pendentes (para o catálogo B):** semântica de perfil desconhecido (leitor × sem acesso); estados de Exclusão/Parcial/BUSP/Intercambistas (gerenciadores ausentes); separação comentário do aluno × observação da equipe; data de conclusão ao reabrir.
- **Testes executados:** nenhum novo (baseline do CP-01 continua válido: 20/20).
- **Riscos conhecidos:** 7 lacunas de código (LAC-01..07); exclusões físicas sem auditoria (Diplomas, Regras); gerenciador de Trancamento Total sem autorização no servidor; auditoria legada não atômica.
- **Próxima ação exata:** Fase 3 — `B_CATALOGO_REGRAS.md` com regras rastreáveis e classificadas.

## CP-03 — Fase 3: Catálogo de regras (13/11/2026)

- **Commits analisados:** legado `a08959c`; alvo `5827c1a` (inalterados).
- **Arquivos produzidos:** `B_CATALOGO_REGRAS.md` — 95 regras em 8 domínios (ACE, PES, PER, SOL, COL, ACA/REG, GRD, AUD/INT), classes DOC/APR/COD/DEF/PROP/PEND, evidência por arquivo e tratamento.
- **Decisões tomadas:** comportamento legado = evidência (`COD`), nunca norma; defeitos (`DEF`, 19) não serão reproduzidos e geram testes negativos; perfil desconhecido proposto como negação (fail closed).
- **Decisões pendentes:** P-01..P-14 (lista em B §9, detalhe em L).
- **Testes executados:** nenhum (fase documental).
- **Riscos conhecidos:** 15 regras dependem de decisão do responsável; estados de 4 tipos sem código.
- **Próxima ação exata:** Fase 4 — `D_MODELO_CONCEITUAL_LOGICO.md` (entidades, relacionamentos, invariantes, ciclo de vida).

## CP-04 — Fase 4: Modelo conceitual/lógico e arquitetura (13/11/2026)

- **Commits analisados:** legado `a08959c`; alvo `5827c1a`.
- **Arquivos produzidos:** `D_MODELO_CONCEITUAL_LOGICO.md` (14 domínios, entidades, ER mermaid do núcleo, 14 invariantes, ciclos de vida); `C_ARQUITETURA.md` (camadas do Worker, unidade atômica, padrão de escrita com asserção, auditoria síncrona + selagem assíncrona, ambientes, portabilidade).
- **Decisões tomadas:** UUID gerado no Worker; UTC ISO 8601; máquina de estados como dado; nenhuma exclusão física; outbox para Workspace; hash encadeado assíncrono; negação por padrão.
- **Decisões pendentes:** P-01..P-14 (inalteradas); P-03 provedor.
- **Testes executados:** nenhum (o mecanismo `sys_assercao` será provado na Fase 6).
- **Riscos conhecidos:** a atomicidade depende de `batch()` do D1 ser transacional — a confirmar em documentação oficial (Fase 7) e simular localmente (Fase 6).
- **Próxima ação exata:** Fase 5 — DDL por domínio em `F_DDL/`, dicionário E gerado do DDL, diagramas por domínio, contratos de API.

## CP-05 — Fase 5: DDL físico, dicionário, diagramas, contratos (13/11/2026)

- **Commits analisados:** legado `a08959c`; alvo `5827c1a`.
- **Arquivos produzidos:** `F_DDL/00…12_*.sql` (13 arquivos por domínio), `F_DDL/20_protecoes.sql` e `30_catalogo_base.sql` (gerados por `gerar_protecoes.py` e `gerar_catalogo.py`), `F_DDL/gerar_dicionario.py` → `E_DICIONARIO_DADOS.md` + `F_DDL/DIAGRAMAS.md`, `F_DDL/README.md`, `F_DDL/CONTRATOS_API.md`.
- **Medidas reais:** carga completa em SQLite 3.46.1 (Python `sqlite3`) sem erro; `PRAGMA foreign_key_check` vazio; 76 tabelas, 614 colunas, 156 gatilhos, 5 visões, 27 índices explícitos; catálogo base com 207 INSERTs.
- **Decisões tomadas:** histórico de estado por gatilho; transições como dado validadas por gatilho; append-only e proibição de DELETE gerados; `versao` com incremento obrigatório; sem CASCADE; sem STRICT (portabilidade a confirmar).
- **Decisões pendentes:** P-01..P-14; nova P-15 (credencial do executor Apps Script — nenhuma criada).
- **Testes executados:** apenas carga do DDL (verificações completas na Fase 6).
- **Riscos conhecidos:** gatilhos com subconsulta a cada UPDATE (custo a medir na Fase 6); suporte D1 a `json_each` em gatilho, `randomblob` e visões com `INSTEAD OF` a confirmar em documentação/Miniflare.
- **Próxima ação exata:** Fase 6 — `G_verificacao/` com dados sintéticos: integridade, relações, negativos, rollback, idempotência, concorrência, extensibilidade (módulo fictício), saídas reais commitadas.

## CP-06 — Fase 6: Verificação local com dados sintéticos (13/11/2026)

- **Commits analisados:** legado `a08959c` (CSV fictício de Habilitações lido em tempo de execução); alvo `5827c1a`.
- **Arquivos produzidos:** `G_VERIFICACOES.md`; `G_verificacao/` (`lib.py`, `servico.py`, `dados_sinteticos.py`, `verificar.py`, `exportar_plano_d1.py`, `d1_miniflare.mjs`, saídas reais `saida_verificacao.txt`, `resultado.json`, `saida_d1_miniflare.txt`); `J_EXTENSIBILIDADE.md` + `J_modulo_ficticio/reserva_sala_estudo.sql`. DDL ajustado (CHECK do protocolo) e dicionário regenerado.
- **Testes executados:** SQLite 3.46.1 — **51/51 PASS** (integridade 9, relacionamentos 4, negativos 15, rollback 4, idempotência 4, segurança 6, auditoria 3, concorrência 3, extensibilidade 1, migração 1, desempenho 1). D1 local Miniflare 4.20260730.0 — **10/10 PASS** (1ª execução 6/10, ver G §3). Custos: 31 `rows_written`/21 `rows_read` por submissão; 20/21 por transição.
- **Decisões tomadas:** asserção de versão sempre primeiro; limite LIKE/GLOB de 50 bytes emulado localmente; nenhum padrão > 50 bytes.
- **Decisões pendentes:** P-01..P-15 (inalteradas).
- **Riscos conhecidos:** latência/vazão do D1 real não medidas (exige ambiente autorizado); Worker real precisa reproduzir a ordem dos batches; Postgres não executado.
- **Próxima ação exata:** Fase 7 — `H_SEGURANCA_AUDITORIA.md`, `I_INTEGRACOES_MIGRACAO.md` (incl. comparativo D1 Free / D1 Workers Paid / Supabase Free / Supabase Pro com documentação oficial consultada em 13/11/2026); commit da proposta independente e registro do SHA antes de abrir a branch do Claude.

## CP-07 — Fase 7: Segurança, auditoria, integração, migração, governança e provedor (13/11/2026)

- **Commits analisados:** legado `a08959c`; alvo `5827c1a` (inalterados). Branch do Claude **não aberta** (isolamento mantido).
- **Arquivos produzidos:** `H_SEGURANCA_AUDITORIA.md` (12 ameaças com controle e verificação; OIDC; autorização dentro do batch; auditoria atômica; selagem; minimização; segredos); `I_INTEGRACOES_MIGRACAO.md` (outbox/executor/reconciliação; migração em 8 ondas com linhagem; corte por módulo com rollback; governança do esquema; comparativo D1 Free / D1 Workers Paid / Supabase Free / Supabase Pro com 8 fontes oficiais consultadas em 13/11/2026 e projeção de cota pelo custo medido). `G_VERIFICACOES.md` atualizado; `exportar_plano_d1.py` e `d1_miniflare.mjs` estendidos (D1-11, D1-12).
- **Testes executados (reais):** D1 local Miniflare 4.20260730.0 — **12/12 PASS** (13/11/2026 09:39 BRT): reservar job 5 escritas/5 leituras; concluir job 11/12; fila 0 leituras (nenhum pendente; índice); visão de pendências 35 leituras com 1 pedido. SQLite reexecutado após as mudanças — **51/51 PASS** (saídas commitadas mantidas da execução de referência; a reexecução variou só tempos: p95 submissão 0,69 ms vs 0,66 ms).
- **Decisões tomadas (propostas):** D1 no Workers Free para homologação/piloto e início de produção com monitoramento de `rows_written`; subir para Workers Paid (US$ 5/mês) se pico > ~60% da cota, CPU OIDC > 10 ms ou necessidade de 30 dias de Time Travel; Supabase Free não recomendado (pausa por inatividade, sem backup). Pedido completo ≈ 95 linhas escritas ⇒ ≈ 1.000 pedidos completos/dia no Free.
- **Decisões pendentes:** P-01..P-15; P-03 (provedor) com recomendação; nova **P-16** (âncora externa do selo de auditoria).
- **Riscos conhecidos:** volume real de pico desconhecido (LAC-13); CPU de validação OIDC no Worker Free não medida; carga de migração pode exigir vários dias de cota Free; custo de selagem estimado, não medido.
- **Próxima ação exata:** registrar o SHA deste commit como "commit da proposta independente" e só então iniciar a Fase 8 (leitura somente da branch `claude/arquitetura-banco-rodada-1`).

## Registro de isolamento — commit da proposta independente

- **Commit da proposta independente (Fases 1–7, sem qualquer leitura da branch do Claude):** `fa92f92317bd5841fc1d6f5b05430e2ebf8ca7ea` (enviado a `origin/grok/arquitetura-banco-independente` em 13/11/2026).
- Até este commit, nenhum `fetch`, `checkout`, `diff` ou leitura de `claude/arquitetura-banco-rodada-1` foi feito. Única exposição prévia: menções na `main` (`AUDITORIA_GRADIP_PREVIA.md`, `FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md`) a prefixos "proposta do Claude" (`aud_`, `ace_`, `sol_`, `doc_`) — declarada em K.

## CP-08 — Fase 8: Comparativo adversarial com a proposta do Claude (13/11/2026)

- **Commits analisados:** Claude `4b9227b` (somente leitura, extraído com `git archive` para `/tmp`); Grok `f0f6331`; legado `a08959c`; alvo `5827c1a`.
- **Arquivos produzidos:** `K_COMPARATIVO_CLAUDE.md`; `G_verificacao/comparativo_claude_exportar.py`, `comparativo_claude_d1.mjs`, `saida_comparativo_claude_d1.txt` (o DDL do Claude **não** foi copiado; é lido da extração temporária).
- **Testes executados (reais):** ferramenta do Claude `ddl.mjs conferir` → saída 1: 30/30 cenários ok, 13 erros de documentação; `dicionario --conferir` → divergência em 4 arquivos. DDL do Claude no D1 local → **8/8 PASS** na 4ª execução (as 3 primeiras falharam por erros do meu teste, corrigidos: comentário após `;` no divisor; CHECKs de revogação). Medido: unidade de trabalho do Claude = 20 `rows_written`/12 `rows_read`; atribuição revogada não impede o batch dele (K-D1-03).
- **Decisões tomadas:** base recomendada = núcleo transacional Grok + módulos de domínio, isolamento N3/expurgo, procedimento de reconstrução, jurisdição e cópia externa do Claude.
- **Decisões pendentes:** P-01..P-16 + novas **P-17** (jurisdição D1) e **P-18** (cópia fora da Cloudflare), vindas da comparação.
- **Riscos conhecidos:** exposição prévia a prefixos do Claude via `main` (declarada); comparação de abrangência é qualitativa.
- **Próxima ação exata:** Fase 9 — `L_RISCOS_PENDENCIAS.md`, `M_PLANO_IMPLEMENTACAO.md`, parecer final.

## CP-09 — Fase 9: Riscos, pendências, plano e parecer (13/11/2026)

- **Commits analisados:** Grok `938feb3`; Claude `4b9227b` (somente leitura); legado `a08959c`; alvo `5827c1a`.
- **Arquivos produzidos:** `L_RISCOS_PENDENCIAS.md` (P-01..P-18 com recomendação, quem decide e etapa bloqueada; LAC-01..LAC-15; riscos R-01..R-11); `M_PLANO_IMPLEMENTACAO.md` (etapas M-0..M-6 e parecer final). Correções de consistência em B e A (nomes de colunas que não existiam no DDL: limite de disciplinas = `sol_tipo.max_itens_disciplina`; escopo = `ace_atribuicao.escopo_tipo`; coluna de retenção não incluída até P-14).
- **Decisões tomadas:** parecer — viável no D1; cota Free não é bloqueio demonstrado; sem base para produção ainda; aprovar M-0 e M-1 primeiro.
- **Decisões pendentes:** P-01..P-18.
- **Testes executados:** nenhum novo (fase documental); resultados vigentes: SQLite 51/51, D1 local 12/12, comparativo D1 local 8/8.
- **Riscos conhecidos:** R-01 (cota em pico), R-02 (jurisdição), R-03 (divergência Worker × batches validados).
- **Próxima ação exata:** Fase 10 — `N_RELATORIO_EXECUTIVO.md`, índice A–N no README, CP-10, PR em rascunho para `main` (sem merge).

## CP-10 — Fase 10: Entregáveis A–N, índice e PR em rascunho (13/11/2026)

- **Commits analisados:** Grok `9afae11`; Claude `4b9227b` (somente leitura); legado `a08959c`; alvo `5827c1a`.
- **Arquivos produzidos:** `N_RELATORIO_EXECUTIVO.md`; `README.md` com índice A–N e reprodução; `G_VERIFICACOES.md` com instruções do comparativo.
- **Decisões tomadas:** nenhuma nova; PR aberto **em rascunho**, sem merge.
- **Decisões pendentes:** P-01..P-18 (L §1).
- **Testes executados:** resultados vigentes — SQLite 51/51; D1 local 12/12; DDL do Claude no D1 local 8/8; varredura de segredos/IDs no diretório antes do commit final (nenhum token, ID de planilha/script ou e-mail pessoal; única ocorrência de `@usp.br` é a regra de domínio de login).
- **Riscos conhecidos:** ver L §3.
- **Próxima ação exata:** responsável revisar o PR em rascunho e decidir P-03/P-17 e a autorização de M-0/M-1.
