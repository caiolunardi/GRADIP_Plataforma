# Parecer do confronto das propostas de banco (mandato 03)

**Data.** 16/11/2026 (São Paulo).
**Objeto.** As três propostas congeladas: Claude, PR #13, `fb9d6077b6e125e7a6c6544e8e51586762b07a1e`; Grok, PR #1, `1e6297bf4290071979ab0407c38d3e238af6b0c3`; GPT, PR #11, `c0b6e15a73be93c2c6cd3917c0bea8ad70a1f374`. Legado: `caiolunardi/Sistemas_IPUSP_GoogleScript` @ `a08959c`.
**Mandato.** [`Contexto/rodadas/2026-11-15-banco-p0-mandato-03-comparativo.md` @ `fccd094`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/fccd0947e20f24cb74d21c4d759c37a83429436d/Contexto/rodadas/2026-11-15-banco-p0-mandato-03-comparativo.md).

**Estado.** Análise entregue para revisão independente. Este parecer não aprova nada. A aprovação da arquitetura-base cabe ao responsável, depois da revisão independente do parecer. Parecer de IA não é aprovação humana.

**Conflito de interesse.** Eu, Claude, escrevi o PR #13, uma das três propostas. Para reduzir o efeito disso, os casos, os critérios e o nível de prova são os mesmos nas três (seção 9), os roteiros chamam o código de cada autor e um único roteiro refaz tudo do zero ([EVIDENCIAS.md](EVIDENCIAS.md)). A seção 4 lista as falhas da minha proposta com o mesmo rigor das outras. A revisão independente deve olhar com atenção redobrada os pontos em que esta recomendação favorece o PR #13.

## 1. Recomendação

**Base recomendada: a proposta do Claude em `fb9d607`, com quatro correções (CL-1 a CL-4 da seção 4; a CL-4 ainda no P0, as outras antes do P2) e cinco elementos das outras propostas (seção 5), o último opcional.**

Nenhuma das três está pronta para implementação como está. A do Claude é a única sem bloqueante demonstrado, a que acomodou um módulo novo sem tocar o núcleo e a que tem o domínio mais completo. Os defeitos dela são locais e têm correção pequena. Os bloqueantes do Grok e do GPT também têm correção, mas a correção mexe no núcleo de autorização deles e, no GPT, também na fila e no catálogo de capacidades.

## 2. Critérios decisivos

Todas as provas são reexecução própria (RE), salvo indicação. Os casos estão na [MATRIZ.md](MATRIZ.md).

| Critério | Claude | Grok | GPT |
|---|---|---|---|
| Autorização e vigência no instante da escrita (CC-A0 a CC-A5) | 7 de 7 conformes; atribuição revogada, vencida, sessão expirada, perfil e escopo recusados no batch, pelo relógio do banco | CC-A2 e CC-A3 gravam depois de a vigência ou a sessão vencer | CC-A3 grava depois de a sessão vencer |
| Rollback e auditoria (CC-B1, CC-B2) | conformes | conformes | conformes |
| Idempotência e concorrência (CC-C1 a CC-C3) | CC-C2 não conforme: conteúdo divergente com a mesma execução devolve o resultado da primeira | conformes; na corrida, resposta não tipada | conformes e tipados, inclusive na corrida |
| Evolução e migração com dados existentes (CC-D1) | conformes; histórico dos migrados com a data da fonte; reaplicação barrada pelo esquema | conformes; reaplicação barrada pelo carregador, não pelo esquema | CC-D1-carga não conforme: histórico dos migrados com a data da carga |
| Extensão por módulo (CC-E1, Ofícios) | 5 de 5; nenhum objeto existente alterado | 5 de 5; nenhum objeto alterado; vínculo de documentos com lista fechada | 5 de 6; visão de autorização do núcleo recriada; fila comum recusa o ofício |
| Fidelidade ao TT (12 regras) | 4 fiéis, 6 previstas, nenhuma divergente | 4 fiéis, 4 divergentes, 1 lacuna | 7 fiéis, 2 divergentes, 1 lacuna |
| Abrangência do domínio | 103 tabelas, com Diplomas, Estrutura Curricular e Grade detalhados | 76 tabelas | 48 tabelas |
| D1 local | 7/7 nesta rodada; DDL só carrega sem os comentários depois do `;` | 12/12 do autor | 22/22 do autor |

O peso dos critérios segue o mandato: primeiro o que impede adotar o desenho (escrita indevida, perda ou duplicação), depois o requisito do responsável de permitir apps novos com tabelas e relações próprias, depois a fidelidade e a manutenção. A fidelidade ao TT favorece o GPT hoje, porque o laboratório dele já tem o envio validado. Isso pesa menos que a extensão e a autorização porque as regras previstas do Claude estão registradas com pacote e teste, e a seção 5 traz a validação do GPT como modelo (I-2).

## 3. Bloqueantes demonstrados

A régua é a mesma que fez do B-01 um bloqueio na P0: o fim da atribuição e a expiração da sessão comparados com a hora capturada no Worker antes da decisão eram o bloqueante residual do Claude em `a5e58d5` ([REAUDITORIA_P0.md @ `a6e369a`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a6e369af07920bdac0a0bdb8c8e1c6241f57107e/docs/auditorias/banco-claude-p0-20261115/REAUDITORIA_P0.md), L11). O Claude corrigiu isso em `fb9d607`, e a reauditoria do mandato 02 encerrou o B-01.

| ID | Proposta | Critério que falhou | Demonstração | Ajuste necessário | Teste que valida |
|---|---|---|---|---|---|
| BQ-1 | Grok | Nenhuma escrita depois do fim da vigência da permissão | CC-A2 (RE): a permissão vence cerca de 1 s depois da checagem prévia; o batch grava CONCLUIDO v2. `SQL_AUTORIZADO` compara `valido_desde` e `valido_ate` com o `t` do Worker (`G_verificacao/servico.py` L6–9). Controle: com `t` novo, NAO_AUTORIZADO | ler o relógio do banco uma vez no batch e usá-lo em todas as asserções de vigência | CC-A2 conforme em SQLite e em D1 local; G-D1-01 no D1 remoto |
| BQ-2 | Grok | Nenhuma escrita depois de a sessão expirar | CC-A3 (RE): `ace_sessao` existe, mas `servico.transicionar` não confere a sessão no batch | incluir a sessão (não revogada e não expirada pelo relógio do banco) na asserção de autorização | CC-A3 conforme |
| BQ-3 | GPT | Nenhuma escrita depois de a sessão expirar | CC-A3 (RE): não há sessão no banco; o batch confere conta, pessoa, vínculo e grant, e a identidade chega validada de outra fronteira (`revisao/lab/service.mjs` L1 e L37) | sessão no banco, com o resumo do token e o prazo, conferida em `current_grant` pelo relógio do banco | CC-A3 conforme |

**Saída por decisão.** BQ-2 e BQ-3 deixam de ser bloqueantes se o responsável decidir que a sessão só vale na entrada da requisição (decisão DN-1, seção 7). Nesse caso, a sessão revogada no meio da operação não impede a escrita em curso, e o Claude pode simplificar a guarda dele. BQ-1 não tem saída por decisão: a vigência da permissão é a do próprio mandato.

## 4. A proposta do Claude no mesmo nível de prova

| ID | Achado | Severidade | Prova | Correção | Antes de |
|---|---|---|---|---|---|
| CL-1 | CC-C2: a mesma `execucao_id` com outro conteúdo devolve REPETICAO com o resultado da primeira; a mesma `chave_envio` com outro conteúdo dá FALHA genérica (UNIQUE). Nenhuma escrita dupla | A CORRIGIR | RE, `cc-claude.jsonl` | incorporação I-1 | P2 |
| CL-2 | 198 instruções do DDL terminam com comentário depois do `;`, e o `prepare()` do D1 as recusa ("SQL code did not contain a statement") | A CORRIGIR | RE, D1-C01 | o gerador das migrations do P2 põe o comentário antes da instrução; a ferramenta confere que nenhuma migration termina assim | P1 (hipótese H-P1-03) e P2 |
| CL-3 | O CHECK de UUID aceita 36 hífens (N-02 da P0) | A CORRIGIR | reprodução da P0; a expressão continua em `01_sis.sql` L44 e nas demais colunas UUID | CHECK com os grupos 8-4-4-4-12 ou limite documentado e teste de entrada malformada | P2 |
| CL-4 | `EXC-R07` e `AUD-R04` continuam CI e Confirmado (N-01 e C3 da P0) | A CORRIGIR | IC, `REGRAS_DE_NEGOCIO.md` L326 e L272 | reclassificar como em [FIDELIDADE_LEGADO.md](FIDELIDADE_LEGADO.md), seção 5 | aceite do P0 |
| CL-5 | Seis regras do TT só previstas: o envio (TRT-R01, R04, R08), a reabertura, o recibo e o aviso não têm roteiro na ferramenta | OBSERVAÇÃO | RE, `f1-claude.jsonl` | testes da seção 6 de FIDELIDADE_LEGADO.md; modelo de validação I-2 | P2 e P4 |
| CL-6 | A recusa é registrada num segundo batch; uma falha entre os dois perde o registro (nunca o negócio). O CONFLITO não é registrado | OBSERVAÇÃO | RE, D1-C04 e CC-C3 | decisão DN-2 | P2 |
| CL-7 | O DDL aceita um INSERT direto já em estado final: a regra é da unidade de trabalho | OBSERVAÇÃO | RE, CC-D1-evolucao | depende do escritor único (ADR-B001) e da manutenção registrada; I-5 opcional | P2 |
| CL-8 | A reserva e a conclusão de tarefas não estão implementadas (só o contrato) | OBSERVAÇÃO | RE e IC, CC-E1e | P3, com I-4 | P3 |
| CL-9 | Mais linhas lidas na operação equivalente (46, contra 21 e 31) | OBSERVAÇÃO | RE, D1-L6 | medir no P1; as composições diferem ([D1_E_MANUTENCAO.md](D1_E_MANUTENCAO.md), seção 3) | P1 |
| CL-10 | Nada foi provado em D1 remoto | PP | — | P1 | P2 |

## 5. Elementos das outras propostas que valem incorporar

| ID | Origem | Contribuição | Contrato afetado no Claude | Custo ou risco | Teste que valida |
|---|---|---|---|---|---|
| I-1 | GPT, `revisao/lab/service.mjs` L88–121 (`payloadFingerprint` e `changeOnce`) | impressão digital do conteúdo (HMAC-SHA-256 do conteúdo canônico) guardada com a execução e com a `chave_envio`; repetição só com a mesma impressão; conteúdo divergente dá recusa tipada. Na corrida, a pré-condição `NOT EXISTS` da chave na guarda dá a resposta tipada em vez da UNIQUE genérica | `INTEGRIDADE_E_CONCORRENCIA.md`, seções 3 e 9; respostas de `decidir()`; uma coluna na marca e no evento de auditoria | um segredo do Worker (RI-15); a forma canônica do conteúdo precisa ser estável entre versões do Worker, porque `JSON.stringify` depende da ordem das chaves; trocar o segredo invalida a comparação das chaves antigas | CC-C2 conforme, em sequência e em corrida; CC-C1 e CC-A5 sem mudança |
| I-2 | GPT, `service.mjs` L54–86 (`validateSubmission`) e L128–132 (guarda DUPLICATE no batch) | lista de validações do envio do TT e conferência do pedido pendente dentro do batch, como a trava do legado (F L608–615), traduzidas para a pré-condição da guarda e a classificação do Claude, sem `RAISE` | TRT-R01 e TRT-R04 (`REGRAS_DE_NEGOCIO.md` L348, L351); operação `TRT.PEDIDO.ENVIAR` | baixo; o ano atual deve vir do relógio do banco; a chave do pendente é a pessoa, o que depende da DP-23. A regra do e-mail de contato (TRT-R08) é do próprio Claude, porque o GPT não a tem | FL-04 e FL-05 passam a FIEL; FL-06 pela TRT-R08 |
| I-3 | GPT, `schema_migrations` (versão e `sha256`) | checksum de cada migration no registro, conferido pela ferramenta | `MIGRACOES.md`, seção 3; `sis_migracoes_registro`; conferências do P2 (`GOVERNANCA.md`, seção 5) | uma coluna; o hash precisa ser do arquivo exato, com fim de linha normalizado | migration alterada depois de aplicada é detectada; H-P1-06 |
| I-4 | GPT, `service.mjs` L220–240 (`claimJob` e `finishJob`) e o teste T06 | reserva com identificador por tentativa e prazo pelo relógio do banco; desfecho incerto (`UNKNOWN`) que marca a tarefa para reconciliação, sem reenvio automático | `INTEGRACOES_GOOGLE.md`, seções 3 e 8; `int_tarefas` e `int_tentativas`, que já têm `reservada_por`, `reservada_ate` e `versao` | baixo. Não se incorpora o CHECK de três entidades da fila do GPT, que recusou o ofício (CC-E1f), nem a reserva do Grok, que usa a hora do Worker | T06 traduzido: duas reservas, identificador errado e resultado incerto; CC-E1e com a reação do módulo no executor |
| I-5 (opcional) | Grok, `F_DDL/gerar_protecoes.py` | proteções estruturais geradas do DDL anotado (sem exclusão física nas tabelas de negócio, só acréscimo no histórico), sempre por omissão: o que não estiver anotado como exceção fica protegido. Opcionalmente, a guarda do estado inicial no banco para toda origem, salvo a carga com lote, como o `REQUEST_INITIAL_STATE` do GPT | `ADR-B007`; convenções da ferramenta; procedimento de reconstrução (`MIGRACOES.md`, seção 6) | mais gatilhos a recriar em cada reconstrução (9 numa só tabela no Grok); a regra de negócio continua no Worker, e só a proteção estrutural vai para o banco | DELETE direto numa tabela de negócio recusado; D1-C07 recriando os gatilhos gerados; CC-D1-evolucao com o estado final pela origem nova recusado |

O que **não** vale incorporar, com o motivo demonstrado: a comparação de vigência com a hora do Worker (BQ-1); a guarda por lista de permissão `origem = 'API'` (CC-D1-evolucao no Grok); as listas fechadas em tabelas e visões do núcleo (`doc_vinculo` no Grok; `current_grant` e `integration_job` no GPT, CC-E1a e CC-E1f); o histórico de carga com a data da carga (CC-D1-carga no GPT); as contagens fixas na suíte (CC-E1g no GPT).

## 6. Como a base comporta apps novos e o caminho até o piloto de escrita

**App novo.** O ensaio de Ofícios mostra o caminho: um arquivo de DDL do módulo com o prefixo dele, as tabelas e as chaves estrangeiras para pessoa, unidade, documento e fila; as linhas de catálogo (módulo, operações, perfis, tipo de tarefa), todas desligadas; o README do domínio; o dicionário gerado de novo. Nenhum objeto existente muda, a fila comum aceita a tarefa e a ferramenta confere as convenções (CC-E1a, CC-E1g). O módulo entra desligado e é habilitado por ambiente (ADR-B009). Com I-5, o módulo também recebe as proteções estruturais geradas.

**Caminho mínimo até o piloto de escrita.** O piloto recomendado é o Trancamento Total: só depende do núcleo, tem dois estados, as regras do legado estão levantadas (doze, com citação) e os casos deste confronto já o exercitam. A ordem do P4 continua sendo decisão do responsável; esta é uma recomendação.

1. **P0.** Revisão independente deste parecer; decisões da seção 7; correção CL-4 no PR #13.
2. **P1 local, sem conta.** G-D1-01 a G-D1-03 no D1 local, aplicando o DDL pelo caminho das migrations (`wrangler d1 migrations apply --local`) e não só pelo `prepare()` usado nesta rodada, com o DDL sem comentário depois do `;` (CL-2) e as hipóteses H-P1-03 a H-P1-06.
3. **P1 remoto, com autorização própria.** O mesmo num D1 descartável, mais as medições, a recuperação e os limites (H-P1-01, H-P1-02, H-P1-07 a H-P1-10). O banco é apagado no fim.
4. **P2.** Migrations do núcleo (0001 a 0008) com I-3; a unidade de trabalho no Worker com I-1 e CL-3; os cenários C1 a C13 e os casos comuns deste confronto como testes.
5. **P3.** Login, autorização no servidor e adaptador mínimo, com I-4; DP-02, DP-09, DP-10 e DP-21 decididas.
6. **P4, primeiro módulo de escrita: TT** (migration 0022), com I-2 e os testes das seis regras previstas; dados fictícios; homologação pela equipe.

Nada nesta sequência encurta o plano. A única mudança proposta é pôr o TT como primeiro módulo de escrita do P4. A consulta pública da Grade, que só lê, pode vir antes ou junto.

## 7. Decisões para fechar o P0

| ID | Decisão | Recomendação | Consequência | Quem |
|---|---|---|---|---|
| DN-0 | Arquitetura-base | Claude `fb9d607`, com CL-1 a CL-4 e I-1 a I-4; I-5 a decidir | define o DDL e a ferramenta que o P1 ensaia | responsável, depois da revisão independente |
| DP-01 | Detalhes de como mudanças do banco entram no repositório (`GOVERNANCA.md`, seção 2) | aceitar os detalhes e decidir quando a ferramenta passa a rodar na integração contínua do PR (proposta: a partir do P2, quando entram as migrations) | sem a integração contínua, a conferência das migrations contra o DDL depende de alguém rodar a ferramenta à mão | responsável |
| ADR | Estado dos ADR-B001 a B010 | aprovar B001, B002, B003 (com CL-3), B005, B006 (com I-4), B008, B009 e B010; manter B004 e B007 PROPOSTOS até o P1, porque dependem do batch e do DDL no D1 remoto (G-D1-01 e H-P1-03) | os aprovados viram premissa do P2; os PROPOSTOS voltam com o resultado do P1 | responsável |
| P4 | Ordem dos módulos | TT como primeiro módulo de escrita; Grade pública antes ou junto | define o piloto de escrita | responsável |
| DN-1 | A sessão vale na escrita ou só na entrada? | na escrita, como já faz o Claude | na escrita: BQ-2 e BQ-3 ficam bloqueantes. Na entrada: deixam de ser, e a guarda do Claude fica mais simples, mas a sessão revogada não para a escrita em curso | responsável |
| DN-2 | A recusa precisa ser registrada no mesmo batch da tentativa? | ensaiar no P1 a recusa no mesmo batch, numa instrução condicionada à marca não admitida; se não passar, aceitar o segundo batch com o risco registrado | no mesmo batch, a trilha de recusas fica completa. No segundo batch, uma queda entre os dois perde o registro, nunca o negócio | responsável |
| DN-3 | Registrar o CONFLITO de versão? | registrar no mesmo mecanismo da DN-2 | sem registro, a disputa entre duas pessoas da equipe não aparece na trilha | responsável |
| DN-4 | Proteções estruturais geradas (I-5) | adotar só as estruturais, por omissão | mais defesa contra escrita fora da unidade de trabalho, ao custo de mais gatilhos por reconstrução | responsável |
| DN-5 | Ordem da DP-10 e da DP-21 diante de `AUD-R04` | decidir as duas antes do P3, como o plano já prevê | até lá, `AUD-R04` é diferença deliberada pendente, não equivalência ao legado | responsável e instituição |

As decisões acadêmicas e de serviço do TT (estados, reabertura, aviso, faixa do ano, e-mail de contato, janela, chave da duplicidade) estão em [FIDELIDADE_LEGADO.md](FIDELIDADE_LEGADO.md), seção 4. Elas não bloqueiam o P0, mas cada uma precisa estar decidida antes do pacote indicado lá. Base legal, prazos de guarda e política de dados pessoais continuam A VALIDAR INSTITUCIONALMENTE (DP-11).

## 8. Provas do P1 e hipóteses anteriores

**Provas do P1 e critérios de aceite.** Estão em [D1_E_MANUTENCAO.md](D1_E_MANUTENCAO.md), seção 8 (H-P1-01 a H-P1-10), ligadas aos itens do `PLANO_IMPLEMENTACAO.md`, seção 4, @ `fb9d607`. As que mais pesam são o relógio e a atomicidade do batch remoto (G-D1-01), o DDL como migration (H-P1-03), a reconstrução dentro de uma migration (G-D1-02), o registro das migrations com checksum (I-3), o custo medido diante do plano e do limite de 10 ms de CPU (DP-16) e a recuperação pelo Time Travel e pela cópia fora da Cloudflare (DP-25).

**Hipóteses levantadas sobre o Claude `4b9227b`, reavaliadas contra `fb9d607`.** Fontes: comparativo do Grok (`docs/banco-grok/K_COMPARATIVO_CLAUDE.md` @ `1e6297b`, seção 4 e K-D1-03), comparativos do GPT (`docs/banco-chatgpt/R_COMPARATIVO.md` L20 e `revisao/COMPARACAO_ATUALIZADA.md` L9 e L13 @ `c0b6e15`) e o parecer da P0 (N-01, N-02 e C3).

| ID | Hipótese | Origem | Estado em `fb9d607` | Evidência |
|---|---|---|---|---|
| H1 | A ferramenta sai com erro (links quebrados, dicionário divergente) | Grok, K §4.1 | encerrada | RE: `conferir` com 51 verificações ok e `dicionario --conferir` de acordo; B-02 da P0 |
| H2 | A autorização conferida antes do batch deixa a revogação passar (K-D1-03) | Grok, K §4.2; GPT, R L20 | encerrada | RE: CC-A1 a CC-A3 conformes; D1-C04 em D1 local. O D1 remoto fica para o G-D1-01 |
| H3 | O conflito é deduzido por contagem e gravado num segundo batch | Grok, K §4.3 | parcial | RE: a classificação do próprio batch devolve CONFLITO tipado, sem leitura extra (CC-C3). O registro do conflito continua fora do batch e não está implementado (DN-3) |
| H4 | Os portões do D1 não foram executados | Grok, K §4.4 | parcial | RE: G-D1-01 a G-D1-03, parte local, nesta rodada (D1-C01 a D1-C07), com o achado CL-2. Remoto: PP |
| H5 | Não há medida de cota | Grok, K §4.5 | aberta | RE: só a operação equivalente (D1-L6). As medições do plano ficam para o P1 (H-P1-07) |
| H6 | A repetição da mesma execução duplicava a linha do tempo (C1c) | GPT, R L20 | encerrada | RE: REPETICAO sem escrita (CC-A5; D1-C03) |
| H7 | A recusa no segundo batch pode não ser registrada | GPT, R L20; Grok, K §4.3 | aberta | RE: D1-C04 registra a recusa no segundo batch; a janela entre os dois continua (DN-2) |
| H8 | O número de tabelas impõe implementação em fases | GPT, R L20 | mantida, tratada pelo plano | IC: o P2 cria só o núcleo (0001 a 0008) e cada módulo entra no P4, desligado (ADR-B009) |
| H9 | As reações entre módulos e a ordem de execução precisam de governo | GPT, COMPARACAO L9 e L13 | mantida | RE e IC: nenhuma das três tem a reação de módulo pronta no executor (CC-E1e); P3 |
| H10 | `EXC-R07` e `AUD-R04` com confiança e escopo acima da prova | P0, N-01 e C3 | mantida | IC: `REGRAS_DE_NEGOCIO.md` L326 e L272 sem ajuste (CL-4) |
| H11 | O CHECK de UUID não valida a estrutura | P0, N-02 | aberta | IC: `01_sis.sql` L44 sem ajuste (CL-3) |

## 9. Igualdade dos critérios e limites desta análise

**Assimetrias corrigidas durante a rodada.** Três critérios estavam diferentes entre as propostas na primeira versão dos roteiros e foram igualados antes da rodada final. Todos estão nos roteiros e nos logs.

- **CC-D1-carga.** O resultado esperado do GPT falava da data do histórico, mas só o do Claude a conferia. O critério passou a valer para as três, e o GPT ficou NÃO CONFORME.
- **CC-D1-evolucao.** Cada roteiro conferia coisas diferentes depois da reconstrução. Os três passaram a conferir o valor novo e a escrita do serviço. O registro das migrations e o estado final pela origem nova viraram atributos anotados à parte, sem entrar no veredito.
- **CC-E1c.** O roteiro do Claude sondava só o perfil, e os outros sondavam também o órgão fora do escopo. O ensaio do Claude ganhou a tabela de escopo de emissão e a mesma sondagem.

**Onde o desenho do ensaio pode favorecer o Claude.** O módulo de Ofícios foi escrito primeiro nas convenções do Claude e depois traduzido. A tradução seguiu o estilo de cada autor (STRICT e gatilhos de histórico no GPT, gerador de proteções no Grok), mas a revisão independente deve conferir se alguma escolha do enunciado (por exemplo, a tarefa sem documento, pedido nem processo) foi feita para expor um limite que o enunciado original do mandato não pedia. O mandato pede "um processo interno sem aluno solicitante" ligado a pessoa, unidade e documento, e a P0 recomendou testar "um processo sem documento, dois destinatários e uma falha na expedição" (`PARECER_P0.md` @ `a6e369a`, seção 5).

**Fora do escopo.** Latência e desempenho reais; D1 remoto; dados reais do legado; páginas e API; base legal, retenção e política de dados pessoais (A VALIDAR INSTITUCIONALMENTE); prontidão para produção. Nada aqui autoriza criar banco, aplicar migration, configurar autenticação ou publicar.
