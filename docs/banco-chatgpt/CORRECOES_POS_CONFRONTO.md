# Correções pós-confronto

| Período | Artefato autoritativo | Verificação |
| --- | --- | --- |
| I — independente | 001–004, docs A–Q/S–U, README e CHECKPOINTS no pacote histórico | SHA agregado das 28 entradas reproduzido. SQLite histórico reexecutado nesta rodada |
| II — confronto anterior | SQL 005, contratos/R comparativo histórico, testes específicos e checkpoints correspondentes | 10/10 SQLite reexecutados. A síntese Git anterior tem seus próprios arquivos e SHAs |
| III — revisão atual | SQL 006–008, laboratório Node/Python, inventário e matriz por regra, comparação atual | Candidato executado em SQLite e D1 local. Worker validado com identidade sintética. Migração de exclusão demonstrada até staging |
| IV — consolidação futura | Decisão após revisão, deliberação e oráculos comuns | Sem escolha de vencedor ou combinação de schemas nesta rodada |

| Inconsistência | Incorporação da revisão | Evidência e limite |
| --- | --- | --- |
| UNIQUE com NULL, relações documentais e atualizações | Mantém os índices parciais distintos de 005, protege mudanças de alvo, finalidade, titular e custódia e inclui índice para janela sem semestre | I04 e I06 passaram em SQLite e D1 |
| Pedido e incompatibilidade de subtipo | Triggers por domínio, declaração tipada, escopo e itens 1–6 no serviço. Estado de exclusão no item, parcial no pedido | J01–J12 passaram em V8. I01–I04 e T04 passaram nos dois bancos |
| Currículo, curso e regra acadêmica | FKs compostas para alternativas, revisão ativa singular, vínculo histórico, avaliação com algoritmo, arquivo e currículo | I05 e T04 passaram no subconjunto modelado. Motor de regras institucionais e avaliação completa seguem em aberto |
| Colação, diplomas, documentos | Sessão, emissão versionada e análise com chave de caso. Preflight exige mapear casos antigos | I06 e T04 passaram. D3, provisoriedade e encaminhamento exigem modelagem adicional |
| Segurança por ato e leitura | Escopo de unidade, concessão vigente, verificação no batch, projeções, texto restrito, HMAC de payload e CAS | S01/S02 e rollback confirmados nos bancos. W01 passou no Worker local. OIDC, sessão e executor externo requerem homologação própria |
| Rebuild de pai com FKs | 007 recompõe referências e 008 aplica uma evolução posterior | M02–M04 passaram nos dois bancos. SQLite usa `integrity_check` e D1 usa `quick_check`. Ambos verificam FKs, valores, índice, gatilhos e ledger |

A pasta histórica não recebeu correções de conteúdo. O código revisado foi reconstituído a partir do desenho e das fontes da presente rodada após a queda do executor. Os artefatos de R0 vieram do ZIP literal e têm comprovação separada. Decisões de desenho na revisão são propostas na [matriz](MATRIZ_RASTREABILIDADE.md) e no [modelo](revisao/MODELO_REVISTO.md).
