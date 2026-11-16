# Workers + D1 e manutenção de longo prazo

Consequências de cada desenho para a operação num Worker com D1 e para quem mantiver o banco depois. As células citam a classe da evidência (RE, PA, IC, PP), como na [MATRIZ.md](MATRIZ.md). Nada aqui foi executado em D1 remoto: todas as provas de D1 são locais, no runtime do Miniflare.

## 1. Ambiente das provas de D1 que existem

| Prova | Proposta e versão | Runtime | Classe | Onde |
|---|---|---|---|---|
| Unidade de trabalho, relógio, rollback e reconstrução (D1-C01 a D1-C07), 7/7 | Claude `fb9d607` | Miniflare 4.20260730.0, Node v22.23.4 | RE | `evidencias/roteiros/d1_claude.mjs`; `evidencias/logs/d1-claude.jsonl` |
| Operação equivalente nas três (EQ) | as três | Miniflare 4.20260730.0, Node v22.23.4 | RE | `d1_equivalente.mjs`; `logs/d1-equivalente.jsonl` |
| Suíte D1 do Grok, 12/12 | Grok `1e6297b` | Miniflare 4.20260730.0 nesta rodada; o autor publicou a mesma versão em 13/11/2026 (`G_VERIFICACOES.md` L48) | RE e PA | `G_verificacao/d1_miniflare.mjs`; `logs/grok-d1-miniflare.out` |
| Suíte D1 do GPT, 22/22 (M00 e 21 casos) e sonda | GPT `c0b6e15` | Miniflare 5.20261113.0-beta e workerd 1.20261113.1, fixados no `package-lock` do laboratório; Node v22.23.4 nesta rodada, com aviso EBADENGINE porque o laboratório pede Node 24 | RE e PA | `revisao/lab/run-d1.mjs`; `logs/gpt-run-d1.out` e `logs/gpt-run-d1-smoke.out` |
| Comparativo do Grok sobre o Claude parcial | Claude `4b9227b`, não `fb9d607` | Miniflare 4 (`comparativo_claude_d1.mjs`) | PA | `docs/banco-grok/K_COMPARATIVO_CLAUDE.md` @ `1e6297b`, K-D1-01 a K-D1-08 |
| D1 remoto descartável | nenhuma | — | PP | P1, com autorização própria |

As versões do runtime não são as mesmas nas três suítes. O Claude e o Grok rodaram no Miniflare 4; o GPT, no Miniflare 5 beta. Os resultados de uma suíte não valem automaticamente para outro runtime.

## 2. Dependência de tabelas e gatilhos centrais

| Aspecto | Claude | Grok | GPT |
|---|---|---|---|
| Tamanho do esquema | 103 tabelas, 196 índices, 8 gatilhos, 2 visões (RE, `claude-conferir.out`) | 76 tabelas, 27 índices, 156 gatilhos, 5 visões (RE, `grok-verificar.out`, V-INT-01) | 48 tabelas e 7 migrations no ledger (RE, M00); gatilhos de guarda e de histórico, 5 só em `academic_request` (RE, CC-D1-evolucao) |
| Onde ficam as regras de escrita | na unidade de trabalho do Worker: marca, guarda e classificação. Os 8 gatilhos só protegem auditoria e origem da migração contra alteração e exclusão | em gatilhos gerados (proteções, versão, transições, histórico) e na tabela de asserções `sys_assercao` | em gatilhos de guarda (`request_insert_guard`, `request_update_guard`), na tabela de asserções `command_guard` e na visão `current_grant` |
| Peças que toda escrita usa | `sis_execucoes_em_curso` (marca), `aud_eventos` (uma linha por execução, `execucao_id` único), `ace_*` (autorização) | `sys_assercao`, `sys_idempotencia`, `ace_*`, `sol_transicao` | `command_guard`, `idempotency_record`, `current_grant` |
| Risco de manutenção | a regra fica num lugar só (o Worker), e uma escrita fora da unidade de trabalho não é barrada pelo banco (ver seção 7) | uma mudança de tabela recria muitos gatilhos (9 só em `sol_solicitacao`, CC-D1-evolucao), e a lógica fica dividida entre o banco e o serviço | a visão de autorização e o CHECK da fila são listas fechadas que um módulo novo precisa reconstruir (CC-E1a, CC-E1f) |

## 3. Formato do lote

| Aspecto | Claude | Grok | GPT |
|---|---|---|---|
| Idas ao banco por escrita (RE, EQ) | 1 batch | 2: leitura de idempotência e batch | 2: batch de repetição e batch de escrita |
| Composição | marca com o instante lido do banco; guarda `UPDATE … SET admitida = 1` com autorização, pré-condição e execução nova; `SELECT` de classificação; escritas condicionadas à marca admitida; retirada da marca | asserções em `sys_assercao` que abortam com erro tipado (`RAISE`); UPDATE; histórico por gatilho; auditoria; tarefa | `INSERT INTO command_guard SELECT CASE … END`, que aborta com erro tipado; registro de idempotência; passos; `assertUpdated` |
| Recusa | não aborta: a classificação diz o motivo (NEGADO, CONFLITO, REPETICAO, RECUSADO) e o batch termina sem efeito no negócio | aborta o batch; o motivo vem no erro | aborta o batch; o motivo vem no erro |
| Hora da decisão | relógio do banco, lido uma vez na marca (RE, D1-C06) | `t` do Worker, passado como parâmetro (RE, CC-A2) | relógio do banco: `julianday('now')` em `current_grant`; o histórico e a reserva gravam com resolução de segundo (`CURRENT_TIMESTAMP`, `datetime('now')`) (IC) |
| Registro da recusa | `ACE.ACESSO.NEGAR` num segundo batch (RE, D1-C04) | não registra (`ACESSO.NEGADO` existe no dicionário, sem uso no serviço) | não registra |

**O que a diferença de formato implica.** Como o desenho do Claude não usa erro como controle de fluxo, a recusa poderia ser gravada no mesmo batch, numa instrução condicionada a `admitida = 0`. Isso eliminaria a janela entre os dois batches (hipótese H7 do [PARECER.md](PARECER.md), seção 8). Nas outras duas, o `RAISE` desfaz tudo, inclusive qualquer registro da recusa, e o registro só pode ir num segundo batch. Essa alternativa não foi ensaiada nesta rodada.

**Operação equivalente (D1-L6).** Concluir o TT pendente, da versão 1 para a 2, com auditoria e histórico, no Miniflare 4.20260730.0:

| | Claude | Grok | GPT |
|---|---|---|---|
| Idas ao banco | 1 | 2 | 2 |
| Instruções | 8 | 8 | 6 |
| Linhas lidas / escritas | 46 / 22 | 21 / 20 | 31 / 16 |
| Linhas novas por tabela | `aud_eventos` 1, `aud_alteracoes` 1, `sol_eventos` 1 | `sys_idempotencia` 1, `sol_historico_estado` 1, `aud_evento` 1, `aud_alteracao` 1, `int_job` 1 | `idempotency_record` 1, `security_audit_event` 1, `request_history` 1 |

A operação de negócio é a mesma, mas o trabalho não é: o Grok grava também a tarefa do aviso automático, que o Claude e o GPT só gravam numa operação própria ou quando pedida; o Claude grava a marca e a apaga no mesmo batch; `rows_written` conta também as escritas de índice. Os números servem para a ordem de grandeza diante das cotas (seção 8, H-P1-07), não para classificar as três por custo.

## 4. Isolamento entre módulos

| Aspecto | Claude | Grok | GPT |
|---|---|---|---|
| Fronteira | prefixo por módulo, conferido pela ferramenta; dependências só para a mesma camada ou para baixo, sem ciclo (conferido, `claude-conferir.out`); módulo habilitado por ambiente (ADR-B009) | prefixo por módulo; o gerador de proteções cobre tabelas novas | não há catálogo de módulos; os tipos de pedido ficam num CHECK e num `Set` do serviço |
| Módulo novo (Ofícios) | sem tocar objeto existente; só linhas de catálogo (RE, CC-E1a) | sem tocar objeto existente; lista fechada em `doc_vinculo` (IC) | recria `current_grant`; fila comum recusa a tarefa (RE, CC-E1a e CC-E1f) |

Detalhe em [EXTENSAO_OFICIOS.md](EXTENSAO_OFICIOS.md).

## 5. Auditoria

| Aspecto | Claude | Grok | GPT |
|---|---|---|---|
| Sucesso | `aud_eventos` e `aud_alteracoes` no mesmo batch, mais `sol_eventos` (RE, CC-A0) | `aud_evento` e `aud_alteracao` no batch; histórico por gatilho (RE) | `security_audit_event` no batch; histórico por gatilho (RE) |
| Recusa | segundo batch (RE, D1-C04) | não registra (RE, CC-A1) | não registra (RE, CC-A1) |
| Proteção | gatilhos sem alteração e sem exclusão em `aud_eventos`, `aud_selos` e `mig_origens`; em `aud_alteracoes`, só expurgo | gatilhos só-acréscimo gerados | gatilhos só-acréscimo no histórico |
| Selo encadeado | proposto (DP-09, P3) | `servico.selar` assíncrono, com âncora externa (IC) | não ensaiado |
| Data dos migrados | data da fonte (RE, CC-D1-carga) | data da fonte (RE) | data da carga (RE, NÃO CONFORME) |

## 6. Fila do adaptador Apps Script

| Aspecto | Claude | Grok | GPT |
|---|---|---|---|
| Tabela | `int_tarefas`, genérica, com o tipo em `int_tipos_tarefa` (descrição da idempotência, tentativas, prazo de reserva) | `int_job`, genérica | `integration_job`, presa por CHECK a documento, pedido ou processo de diploma (`001_baseline.sql` L204) |
| Reserva | contrato em `INTEGRACOES_GOOGLE.md`, seção 3; não implementada na ferramenta (P3). O ensaio de Ofícios a escreveu a partir do contrato (RE e IC, CC-E1e) | `reservar_jobs` com `lease_dono` e `lease_ate` pela hora do Worker (`servico.py` L126–136) | `claimJob` com `lease_token` por tentativa e `lease_until` pelo relógio do banco; `jobScope` só reserva tarefa ligada a pedido (`service.mjs` L218–229) |
| Resultado incerto | ENVIO_INCERTO nunca reenviado sozinho (critério do P3) | não tratado | `outcome = UNKNOWN` marca `reconciliation_required` (`service.mjs` L231–240; teste T06) |
| Reação do módulo | reação R5 depois do batch (P3); não existe no executor | `concluir_job` sem gancho para o módulo | fila própria do módulo no ensaio |

O GPT tem o modelo mais completo de reserva e de resultado incerto. O Claude e o Grok têm filas genéricas, que aceitaram a tarefa de um módulo novo sem mudar o núcleo. A incorporação I-4 do [PARECER.md](PARECER.md) junta o modelo de reserva do GPT à fila genérica do Claude.

## 7. Evolução com dados existentes

| Aspecto | Claude | Grok | GPT |
|---|---|---|---|
| Reconstruir a tabela-pai referenciada | procedimento próprio (`MIGRACOES.md`, seção 6); RE em SQLite (CC-D1-evolucao) e em D1 local, num batch com `defer_foreign_keys` (D1-C07) | sem procedimento publicado; o de mesmo nome funcionou em SQLite (RE); D1 local PP | procedimento próprio (007); RE em SQLite e D1 local (M03, M04) |
| Objetos recriados | 8 índices em `sol_solicitacoes` | 9 gatilhos e os índices em `sol_solicitacao` | 5 gatilhos e os índices em `academic_request` |
| Registro das migrations | `sis_migracoes_registro`, PK `nome`, sem checksum (RE) | não há; depende do `d1_migrations` do Wrangler (RE e PP) | `schema_migrations`, versão e `sha256` (RE) |
| Valor novo num CHECK | aceito depois da reconstrução (RE) | aceito (RE) | aceito, mas o kind novo também exige mudar `requestKinds` e `validateSubmission` no serviço (RE e IC) |
| Guarda por omissão | a regra do estado inicial é da unidade de trabalho; o DDL aceita um INSERT direto já em estado final (RE). Depende de que só o Worker escreva (ADR-B001) e de a manutenção direta ser registrada (`GOVERNANCA.md`, seção 6) | os gatilhos de estado inicial só valem para `origem = 'API'`: cada origem nova passa sem eles (RE). É uma lista de permissão, e não uma regra por omissão | `REQUEST_INITIAL_STATE` recusa o estado final por qualquer origem (RE) |
| Testes com contagens fixas | a ferramenta conta a partir do DDL | a suíte conta a partir do DDL | a suíte tem contagens fixas de tabelas e do ledger, que mudam a cada módulo (RE, CC-E1g) |

## 8. Hipóteses a verificar no P1

Cada hipótese diz o que já se sabe no D1 local, o que falta e o critério de aceite. Os itens G-D1-01 a G-D1-03, "Ordem de aplicação", "Medições" e "Limites" são os do `PLANO_IMPLEMENTACAO.md`, seção 4, @ `fb9d607`.

| ID | Hipótese | Já sabido (local) | Falta | Aceite | Item do plano |
|---|---|---|---|---|---|
| H-P1-01 | O relógio do banco serve ao instante da decisão | ms no formato do DDL; não recua entre batches; `'now'` muda entre instruções do mesmo batch (RE, D1-C06) | D1 remoto: resolução, monotonicidade entre batches, diferença para a hora do Worker | formato com ms; a marca lida uma vez basta para guarda, classificação e recusa; diferença para o Worker registrada | G-D1-01 |
| H-P1-02 | Uma falha no meio do batch desfaz as instruções anteriores | sim, nas três suítes (RE: D1-C05, D1-07 do Grok, T01 e T02 do GPT) | D1 remoto | nenhum efeito da primeira instrução; a guarda e a classificação leem o estado do próprio batch | G-D1-01 |
| H-P1-03 | O DDL do Claude carrega como migration | só sem o comentário depois do `;`: o `prepare()` recusa 198 instruções como estão (RE, D1-C01) | como o `wrangler d1 migrations apply` trata esse comentário | o gerador de migrations do P2 move o comentário para antes da instrução, e a ferramenta confere | G-D1-03 |
| H-P1-04 | Parâmetros e tipos se comportam como no `node:sqlite` | o D1 pede parâmetros ordinais; o roteiro converteu os nomeados (RE) | conferir o tipo de cada valor gravado (inteiro, real, texto) no D1 remoto | os cenários C1 a C13 com o mesmo resultado do SQLite local | G-D1-03 |
| H-P1-05 | `defer_foreign_keys` vale numa migration que reconstrói tabela referenciada | vale num batch (RE, D1-C07; M03 do GPT) | dentro do `wrangler d1 migrations apply`, local e remoto | banco igual ao de antes da falha; reconstrução preserva as referências | G-D1-02 |
| H-P1-06 | O registro das migrations fica coerente | `sis_migracoes_registro` recusa a reaplicação (RE) | ordem fora do número no `d1_migrations`; nomes iguais nos dois registros; checksum (I-3) | `d1_migrations` e `sis_migracoes_registro` com os mesmos nomes; migration alterada depois de aplicada é detectada | Ordem de aplicação |
| H-P1-07 | O custo cabe no plano | 46 linhas lidas e 22 escritas por conclusão de TT (RE, D1-L6); um batch é uma ida ao banco | as medições do plano: latência, linhas das 13 consultas frequentes e das guardas, tamanho em 10 anos, CPU das operações pesadas com o limite de 10 ms do Free (RI-17) | volume abaixo de metade do limite; pico de linhas lidas abaixo de metade do limite diário; operação pesada dentro do limite de CPU ou dividida (DP-16) | Medições |
| H-P1-08 | Um batch conta como uma consulta no limite de consultas por invocação | é o que a proposta assume (`INTEGRIDADE_E_CONCORRENCIA.md`, seção 10) | conferir nas páginas oficiais e medir | a unidade de trabalho usa uma ou duas consultas por requisição | Limites |
| H-P1-09 | A recuperação funciona | — | restauração pelo Time Travel, exportação e cópia fora da Cloudflare (DP-25) num banco descartável | restaurado com `integrity_check`, `foreign_key_check` e o selo conferidos; bookmark de desfazer registrado | Medições |
| H-P1-10 | Os limites ainda são os de 12/11/2026 | — | leitura das páginas oficiais na data do P1 | tabela atualizada, com data | Limites |

## 9. Manutenção: o que cada base pede de quem vier depois

- **Claude.** Uma ferramenta (`ddl.mjs`) que confere convenções, dicionário, diagramas, documentação e planos de consulta, e que passa a conferir migrations contra o DDL no P2. O custo é manter o DDL anotado como fonte e a ferramenta em dia. A regra de escrita fica no Worker, num lugar só, e por isso a disciplina do escritor único é essencial.
- **Grok.** Um gerador de proteções e uma suíte executável forte. O custo é a quantidade de gatilhos a recriar em cada reconstrução e a regra dividida entre banco e serviço. As guardas por lista de permissão precisam virar regra por omissão.
- **GPT.** Um laboratório com Worker, D1 local e migrations, com o melhor modelo de idempotência e de fila. O custo é o núcleo genérico (tipos de pedido num CHECK, capacidades numa visão, fila presa a três entidades), que um módulo novo precisa reconstruir, e as contagens fixas da suíte.
