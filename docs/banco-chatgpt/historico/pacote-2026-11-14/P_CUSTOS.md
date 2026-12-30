# P — Comparativo tecnológico, financeiro e de jurisdição

**Fontes:** documentação oficial de Cloudflare e Supabase consultada em 14/11/2026. Preços e cotas podem mudar e dependem de contratação, impostos e região. **Não foram medidas requisições, leituras, escrita, armazenamento, CPU ou custo do GRADIP**; todas as estimativas de carga são cenários, não contagem de alunos da USP.

| Critério | D1 + Workers Free | D1 + Workers Paid | Supabase/Postgres Free | Supabase/Postgres Pro |
|---|---|---|---|---|
| Banco e abordagem | SQLite gerenciado por Cloudflare, via Worker | mesmo D1 com limites pagos | PostgreSQL hospedado | PostgreSQL hospedado, maior escala e operação |
| Limite base documentado | 5 milhões de linhas lidas/dia; 100 mil escritas/dia; até 5 GB no plano; **500MB por banco** | 25 bilhões linhas lidas/mês e 50 milhões escritas/mês incluídas; até 10 GB por banco | 500MB banco/projeto Free | 8GB disco incluído no Pro, conforme plano atual |
| Computação API | Worker Free 100 mil pedidos/dia, CPU 10ms por requisição | Worker Paid com limites/CPU configuráveis e cobrança específica | usar Edge Functions ou serviço externo; preços/limites próprios | idem, com cotas maiores |
| Fator de custo | zero contratual até limites; **erros quando cota estoura** | Workers Paid começa no patamar do plano + consumo; D1 inclui cotas e excesso | zero contratual até quotas, projeto pode pausar por inatividade | assinatura base **US$25/mês** antes de extras |
| Backup/PITR | D1 Time Travel conforme plano, 7 dias Free/30 dias Paid | idem, cobertura/recuperação devem ser ensaiadas | política conforme tier; confirmar antes de dados | backups diários incluídos, PITR de maior nível pode ter custo extra |
| Segurança SQL | Worker é fronteira da autorização; SQL não oferece RLS PostgreSQL nativo | mesma limitação | Postgres com RLS disponível, exige política testada | Postgres com RLS disponível, exige política testada |
| Região/jurisdição | jurisdição D1 UE/EUA/FedRAMP; **Brasil não é jurisdição prometida** | igual | escolher região elegível da infraestrutura; conferir contrato e controles | mesmo |
| Risco dominante | free tier falha ao estourar limites; sem isolamento por role SQL | custo de writes/leitura por plano; limites por banco e governança | limites e suspensão/free; dependência de operação | custo fixo e configuração correta de RLS/backup |

**Cloudflare D1 cobrança excedente declarada:** US$0,001 por 1 milhão de linhas lidas, US$1 por 1 milhão de linhas gravadas, US$0,75 por GB-mês além dos inclusos. Não transformar essas tarifas em custo GRADIP sem `rows_read`, `rows_written`, volumes, requisições Workers e storage medidos. D1 Free passou a ter enforcement de cotas de leitura/escrita em 01/09/2026. Uma operação SQL que altera índice também consome writes relevantes.

## Cenários ilustrativos, não predição

| Cenário | Padrão hipotético | Validação exigida |
|---|---|---|
| Consulta baixa | 300 estudantes × 3 consultas/dia × 50 linhas lidas | medir por endpoint e metadados D1; contagem total de leituras = 45 mil linhas/dia se essas hipóteses valerem |
| Pico acadêmico | 3.000 estudantes × 10 consultas/dia × 200 linhas lidas | 6 milhões de linhas lidas/dia hipotéticas: supera quota Free; cache e índices têm efeito grande |
| Campanha grande | 2.000 solicitações com 5 linhas inseridas por operação | 10 mil inserções brutas, mas índices e auditoria elevam rows_written; medir |
| Histórico longo | milhões de eventos de auditoria + documentos versionados | planejamento de partição lógica, retenção, backup e consulta, independentemente do preço unitário |

### Recomendação condicional

**Não escolher provedor definitivo hoje.** D1 Paid é candidato pragmático por proximidade da infraestrutura já escolhida do frontend, baixa fricção operacional e preço previsível em volumes baixos; Supabase/Postgres Pro é candidato se RLS, consultas complexas, transações multifuncionais e governança justificarem custo e operação. D1 Free só serviria laboratório, não produção institucional com picos e dados sujeitos a garantias. **Jurisdição, DPA, permissão institucional, recuperação e ensaio de carga são gates anteriores à contratação.**

Fontes oficiais:
- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/d1/platform/limits/
- https://developers.cloudflare.com/d1/configuration/data-location/
- https://developers.cloudflare.com/d1/worker-api/d1-database/
- https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/
- https://developers.cloudflare.com/workers/platform/limits/
- https://supabase.com/pricing
- https://supabase.com/docs/guides/platform/billing-on-supabase

**Não somar custos de serviço com custos de universidade sem conhecer a contratação institucional.**
