# M — Plano de implementação

> Fase 9. Cada etapa só começa com autorização expressa do responsável. Nenhuma etapa abaixo foi executada além do que está em G (verificação local).

| Etapa | Objetivo | Entregas | Critério de saída | Decisões exigidas |
|---|---|---|---|---|
| **M-0 Consolidação** | unir o melhor das duas propostas (K §6) | DDL consolidado: núcleo Grok + `dip`/`ec`/`rc`/`gh` do Claude; `sol_texto_restrito` (N3); expurgo auditado; anotações por coluna; ferramenta de conferência de dicionário/impacto | `G_verificacao` 100% + conferência do Claude sem erro, no mesmo DDL | aprovação da base pelo responsável |
| **M-1 Prova técnica local + CI** | provar o que falta sem nuvem | prova de reconstrução de tabela referenciada (LAC-15); testes do Worker contra Miniflare; medidas de CPU da validação OIDC com token sintético; reconferência das fontes oficiais | todos os testes verdes em CI; CPU OIDC medida | P-03 (provisório) |
| **M-2 Homologação** (exige recursos Cloudflare **autorizados**) | medir no D1 real | banco descartável; batches reais; `rows_written`/latência; Time Travel e restauração ensaiados | custo por operação igual ao local ± margem; restauração ensaiada | P-03, P-17 (para produção) |
| **M-3 Acesso e integração** | login, autorização, executor | OIDC no Worker; matriz de papéis aprovada; executor Apps Script com lease; selo + âncora | V-SEG/V-INT replicados no Worker; executor idempotente | P-01, P-04, P-15, P-16 |
| **M-4 Módulos, um por vez** | Habilitações → Trancamento Total → Colação → Exclusão/Parcial → Grade | telas + operações + testes por módulo | regras B do módulo cobertas por teste | P-02, P-05..P-13 conforme o módulo |
| **M-5 Migração por módulo** | carga com linhagem | ensaio com cópia anonimizada **autorizada**; espelho somente leitura; congelamento; carga final; reconciliação de contagens | 0 divergência bloqueante; contagens por estado iguais | LAC-05/12/13 resolvidas para o módulo |
| **M-6 Produção** | virada | banco de produção na jurisdição aprovada; cópia externa diária; monitoramento de cota; plano de volta | ensaio de restauração; aprovação formal | P-14, P-17, P-18 |

**Ordem dos módulos (justificativa):** Habilitações e Trancamento Total têm ID estável e versão no legado (menor risco de migração); Colação depende de Pessoas e Documentos; Exclusão/Parcial dependem de P-02 e têm agrupamento arriscado; Grade depende de P-08/P-12/P-13.

**Fora de escopo até nova autorização:** criar bancos D1/Supabase, contas, credenciais ou recursos Cloudflare; ler planilhas reais; `clasp push`; deploy.

## Parecer final (Fase 9)

1. **A arquitetura proposta é viável no D1** e foi demonstrada localmente: 51/51 no SQLite e 12/12 no D1 local (Miniflare) com os batches reais do serviço de referência; atomicidade, asserções tipadas, autorização dentro do batch, histórico por gatilho, idempotência e outbox com lease funcionam no motor do D1.
2. **A cota do D1 Free não é bloqueio demonstrado**: pelo custo medido (≈ 95 escritas por pedido completo) comporta ≈ 1.000 pedidos completos/dia; a decisão final depende do volume real (LAC-13).
3. **Não há base para produção ainda**: faltam jurisdição (P-17), cópia externa (P-18), retenção (P-14), prova de evolução de esquema (LAC-15) e medidas em D1 real (LAC-14).
4. **Recomendação:** aprovar M-0 (consolidação Grok + Claude) e M-1 (prova local + CI); só depois autorizar recursos de homologação (M-2).
