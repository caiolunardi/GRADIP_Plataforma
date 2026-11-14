# Correções pós-confronto

| Período | Artefato autoritativo | Verificação |
| --- | --- | --- |
| I — independente | 001–004, docs A–Q/S–U, README e CHECKPOINTS no pacote histórico | SHA agregado das 28 entradas reproduzido. SQLite histórico reexecutado nesta rodada |
| II — confronto anterior | SQL 005, contratos/R comparativo histórico, testes específicos e checkpoints correspondentes | 10/10 SQLite reexecutados. A síntese Git anterior tem seus próprios arquivos e SHAs |
| III — revisão atual | SQL 006–008, laboratório Node/Python, inventário e matriz por regra, comparação atual | Implementação de candidato e provas parciais. A suíte completa requer executor |
| IV — consolidação futura | Decisão após revisão, deliberação e oráculos comuns | Sem escolha de vencedor ou combinação de schemas nesta rodada |

| Inconsistência | Incorporação da revisão | Evidência e limite |
| --- | --- | --- |
| UNIQUE com NULL, relações documentais e atualizações | Mantém os índices parciais distintos de 005, protege mudanças de alvo, finalidade, titular e custódia; índice equivalente para janela sem semestre | 005 reexecutado no SQLite; garantias novas aguardam I04/I06 |
| Pedido e incompatibilidade de subtipo | Triggers por domínio, declaração tipada, escopo e itens 1–6 no serviço. Estado de exclusão no item, parcial no pedido | Validador J01–J12 passa em V8. I01–I04 e T04 integram banco no futuro ensaio |
| Currículo, curso e regra acadêmica | FKs compostas para alternativas; revisão ativa singular, vínculo histórico, avaliação com algoritmo/arquivo/currículo | I05/T04 pendentes. Regras completas e transformação das avaliações continuam pendentes |
| Colação, diplomas, documentos | Sessão de colação, emissão versionada e análise com chave de caso. Preflight exige mapear casos antigos antes de adicionar vínculo | I06/T04 pendentes. D3, provisoriedade e encaminhamento requerem desenho adicional |
| Segurança por ato e leitura | Escopo de unidade, concessão vigente, verificação no batch, projeções, texto restrito, HMAC de payload, CAS/auditoria | S01/S02/W01 e rollback amplo pendentes. OIDC, sessão e retentativas externas não provados |
| Rebuild de pai com FKs | 007 prepara pai/filha paralelos, recompõe referências e protege atomicamente ledger. 008 comprova segunda evolução quando executada | M03/M04 pendentes. O D1 mínimo comprova runtime, não a migration |

A pasta histórica não recebeu correções de conteúdo. O código revisado foi reconstituído a partir do desenho e das fontes da presente rodada após a queda do executor. Os artefatos de R0 vieram do ZIP literal e têm comprovação separada. Decisões de desenho na revisão são propostas na [matriz](MATRIZ_RASTREABILIDADE.md) e no [modelo](revisao/MODELO_REVISTO.md).
