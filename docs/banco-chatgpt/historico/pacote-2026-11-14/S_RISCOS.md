# S — Riscos, severidade e decisões pendentes

| ID | Severidade | Problema / evidência | Ação e responsável proposto | Gate |
|---|---|---|---|---|
| R01 | CRÍTICA | Base e transferência internacional de dados acadêmicos não autorizadas | parecer DPO/USP + Segurança da Informação + controlador | proíbe dados reais |
| R02 | CRÍTICA | No D1 o Worker guarda a autorização; sem RLS SQL, erro de handler expõe outra pessoa | revisão de API, testes IDOR, segregação de operações | proíbe alunos reais |
| R03 | CRÍTICA | GRADIP frontend ainda é demo e não possui backend/login | implementação OIDC real, APIs e QA | proíbe operação |
| R04 | ALTA | Falta oráculo completo das regras curriculares, compensações, análise PDF | extração e equivalência por caso com responsável acadêmico | bloqueia migração curricular/diploma |
| R05 | ALTA | Logs de auditoria local são alteráveis por admin; não há WORM nem digest externo | cadeia assinada e retenção, Auditoria institucional | bloqueia produção |
| R06 | ALTA | Pastas compartilhadas por pessoa e anexos com versões; remoção acidental atinge outras colações | políticas de propriedade, versionamento e backup | bloqueia migração documental |
| R07 | ALTA | Gerenciadores externos de exclusão/parcial e código bruto de colação não disponíveis publicamente | receber fontes controladas, inventário de campos sem PII | bloqueia equivalência completa |
| R08 | ALTA | Baseline SQL não impõe todas consistências cruzadas e todos guards | completar DB invariants/Worker policies, reexecutar testes | bloqueia dados reais |
| R09 | ALTA | Envio Google não é transação SQL; timeout pode duplicar e-mail/arquivo | protocolo de reconciliação e token externo | bloqueia automação de efeitos reais |
| R10 | MÉDIA | D1 Free tem hard quota; pico de matrículas e consultas pode falhar | orçamento de carga e contingência, Operações | bloqueia definição de tier |
| R11 | MÉDIA | Reconstruction de tabela referenciada falhou em SQLite | plano específico de rebuild com child FKs e recovery | bloqueia migration destrutiva |
| R12 | MÉDIA | Janela e status no legado têm critérios divergentes | decisão de negócio formal, comparação de indicadores | bloqueia cortes de módulos |
| R13 | MÉDIA | Não há teste D1 executado nem medição de índices/latência | instalar Wrangler aprovado e CI HML sintética | bloqueia escolha final técnica |
| R14 | MÉDIA | Consentimento/reuso documental e identificação de egressos sem conta USP | protocolo de prova, comunicação e UX | bloqueia fluxo público novo |
| R15 | MÉDIA | Documento `UNIQUE` com NULL não cobre exclusividade pretendida | índices únicos parciais, teste negativo | bloqueia DDL final |
| R16 | BAIXA | Versão exata do Git implantada difere do Git versionado | inventário implantação por sistema e freeze | bloqueia pretensão de equivalência |

## Decisões técnicas provisórias — não aprovadas

- DEC-BD-01: banco relacional único com domínios separados; candidato SQLite D1 ou Postgres.
- DEC-BD-02: `person.id` interno estável, `USP_NUMBER` como identificador vinculado e verificado.
- DEC-BD-03: gravações com autorização corrente, versionamento e audit trail atômicos.
- DEC-BD-04: anexos no Drive por pessoa e relação versionada com processo; proibir delete em cascata.
- DEC-BD-05: fila durável de integração, retries conservadores e reconciliação.
- DEC-BD-06: publicação da grade por snapshot ratificado; rascunho separado.
- DEC-BD-07: migração incremental por onda com shadow read, freeze e rollback ensaiados.
- DEC-BD-08: provedor final **ADIADO** por segurança/jurisdição, custos e D1 não validado.

Risco residual é **próprio do projeto** e requer aceite de responsáveis autorizados; nenhum item desta matriz é autorização para execução institucional.
