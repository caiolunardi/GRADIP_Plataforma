# N — Relatório executivo

**Proposta independente de arquitetura de banco de dados da GRADIP (Grok Bot) — 13/11/2026**

## O que foi feito
- Engenharia reversa do legado Apps Script/Sheets (`a08959c`, somente leitura): 23 planilhas fichadas, 95 regras catalogadas (19 defeitos que **não** serão reproduzidos), 15 lacunas formais.
- Modelo completo para D1/SQLite: 76 tabelas, 614 colunas classificadas (níveis 0–4), 156 gatilhos, 5 visões, 27 índices, catálogo base (11 papéis, 33 permissões, 32 códigos de auditoria), contratos de API, módulo fictício de extensibilidade.
- Verificação **executada** com dados sintéticos: **SQLite 51/51**, **D1 local (Miniflare/workerd) 12/12**, incluindo concorrência (8 threads × 50 envios → protocolos 1..400 contíguos, 0 erros; 4 executores × 200 tarefas → 0 reservas duplicadas).
- Uma incompatibilidade real com o D1 foi **encontrada e corrigida** (padrão GLOB de 57 bytes > limite de 50 do D1).
- Comparativo adversarial com a proposta do Claude, com o DDL dele executado no D1 local (8/8).

## Decisões de arquitetura
1. Toda alteração = um `batch()` do D1 (transação): **asserções → autorização → negócio → auditoria → tarefas externas → idempotência**. Falha em qualquer passo desfaz tudo.
2. Autorização **dentro** do batch (revogação vale imediatamente; negação por padrão).
3. Histórico de estado por gatilho; transições cadastradas; nenhuma exclusão física; auditoria só-acréscimo com selo SHA-256 encadeado.
4. Google Workspace só por fila (`int_job`) consumida pelo Apps Script com lease, idempotência e reconciliação.
5. Migração com linhagem por linha e divergência bloqueante; nada é deduplicado em silêncio.

## Custo e provedor (fontes oficiais de 13/11/2026)
- Custo medido: submissão 31 linhas escritas, transição 20, tarefa externa 16 ⇒ **≈ 95 por pedido completo**.
- **D1 Free** (100 mil escritas/dia) comporta **≈ 1.000 pedidos completos/dia** — recomendado para homologação/piloto; **Workers Paid (US$ 5/mês)** se o pico real passar de ~60% da cota.
- Supabase Free não recomendado (pausa após 1 semana inativo; sem backup). Supabase Pro (US$ 25/mês) só se houver requisito que o D1 não atenda.

## Parecer
**Viável e demonstrado localmente; não pronto para produção.** Antes de produção: jurisdição dos dados (P-17 — o D1 não oferece América do Sul), cópia fora da Cloudflare (P-18), política de retenção (P-14), prova de evolução de esquema e medidas em D1 real.

## Decisões que precisam do responsável (prioridade)
P-03 provedor · P-17 jurisdição · P-01 perfil desconhecido · P-15 credencial do executor · P-14 retenção · P-18 cópia externa · P-02 estados dos tipos sem gerenciador · demais em L.

## Próximo passo recomendado
Autorizar **M-0** (consolidar Grok + Claude) e **M-1** (prova local + CI). Nenhum recurso de nuvem é necessário para essas duas etapas.

## Limites deste trabalho
Nenhum banco real, planilha real, documento de estudante, credencial, deploy ou recurso Cloudflare foi criado ou acessado. Volumes reais, latência do D1 remoto e CPU da validação OIDC **não** foram medidos.
