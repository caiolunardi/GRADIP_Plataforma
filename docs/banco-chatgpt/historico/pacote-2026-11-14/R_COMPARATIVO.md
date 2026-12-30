# R — Confronto adversarial posterior ao congelamento independente

**Elaborado após** a documentação independente ser congelada por SHA-256 `88939999cf6686b435404f5401ba4caf210fceeb030b896889c6d21459ede302` (28 arquivos) e registrada inicialmente no GitHub no commit `42e13928dabb95753999acbbc06393f73235ab19` da branch `chatgpt/arquitetura-banco-independente-20261114`. **Não houve leitura das propostas concorrentes antes desse checkpoint.** O congelamento do pacote local não implica que todos os arquivos tenham sido enviados ao GitHub; a branch só registra uma síntese e o checksum.

## 1. Proveniência do confronto

| Proposta | Branch/commit verificado | Documentação lida e limitações |
|---|---|---|
| **Claude** | `claude/arquitetura-banco-rodada-1` @ `4b9227bc394eac094479c0696edaebf8b7c06702` | `docs/banco/ARQUITETURA.md`, `PRINCIPIOS.md`, `INTEGRIDADE_E_CONCORRENCIA.md`, `AUTENTICACAO_E_PERMISSOES.md`, `EXTENSIBILIDADE.md`, `RISCOS_E_LACUNAS.md`, `PLANO_IMPLEMENTACAO.md`; catálogo de DDL localizado. Não se executou sua suíte independente nesta rodada. |
| **Grok** | `grok/arquitetura-banco-independente` @ `1e6297bf4290071979ab0407c38d3e238af6b0c3` | `README.md`, `C_ARQUITETURA.md`, `D_MODELO_CONCEITUAL_LOGICO.md`, `G_VERIFICACOES.md`, `H_SEGURANCA_AUDITORIA.md`, `I_INTEGRACOES_MIGRACAO.md`, `J_EXTENSIBILIDADE.md`, `K_COMPARATIVO_CLAUDE.md`, `N_RELATORIO_EXECUTIVO.md`; DDL localizado. Os resultados relatados não foram reexecutados por esta terceira proposta. |
| **ChatGPT — independente** | checkout local congelado, hash acima; Git checkpoint `42e13928` | A–Q, S–V, baseline/expansão/extensão/rebuild, 36/36 SQLite locais; complemento pós-confronto 005 + 10/10 testes SQLite. Sem D1 local. |

Os números de tabelas/testes de Claude e Grok são **afirmações presentes nos respectivos relatórios versionados**; não constituem verificação externa aqui. Nenhum banco Cloudflare, planilha real ou ambiente de produção foi acessado.

## 2. Matriz adversarial A × B × C

| Critério | Claude | Grok | ChatGPT independente | Avaliação e escolha provisória |
|---|---|---|---|---|
| Abrangência do legado | Inventário, regras e fichas extensos; 103 tabelas DDL conforme comparação do Grok | 23 fichas de planilha, 95 regras, 76 tabelas; 614 colunas declaradas | 11 módulos inventariados, 24 regras rastreadas e 37 tabelas-base | **Claude/Grok mais completos** para migração. A proposta ChatGPT não pode reivindicar cobertura funcional equivalente. |
| Núcleo de pessoas | IDs e vínculos; atenção à incorporação de pessoas duplicadas, `DP-26` | identificadores temporalizados e papéis por escopo | identificadores/contas/vínculos temporalizados; sem operação formal de fusão | Adotar protocolo de fusão do Claude após testar reatribuição e rastreabilidade; não copiar sem oráculo. |
| Modelagem de solicitações | Estado no domínio, lógica de transição no código, histórico apartado | catálogo `sol_tipo`, `sol_estado`, `sol_transicao` + detalhes por tipo | `academic_request.kind/status` via CHECK fixos + filhos parciais | **Grok mais extensível para novos tipos**; Claude evita workflow genérico excessivo. Recomendar catálogo de estado/transição como guarda, execução no serviço, sem motor programável. |
| Modelagem curricular/diplomas | Domínios diferenciados de estruturas, rulesets, colação, diplomas | também preserva importação, códigos históricos, grupos e colação | versões e etapas simplificadas; grupos e regras incompletos | Claude/Grok vencem em abrangência. Copiar apenas contratos após equivalência ao legado. |
| Versionamento e conflito | Unidade de trabalho com marca temporária, corrigiu reexecução no C1c | asserção SQL tipada `sys_assercao`, primeiro versão, depois permissão | `UPDATE WHERE version`, trigger `version+1` e rollback de auditoria | Grok fornece motivo tipado e teste no D1; Claude marca robusta. Mesclar só após prova dos cenários de falha de ambos. |
| Revogação ao gravar | Autorização descrita em geral antes do batch; lacuna TOCTOU verificada na comparação Grok | autorização verificada **dentro** do batch, D1 local testado | trigger verifica grant atual para `academic_request` e módulo fictício no SQLite | **Grok tem maior cobertura demonstrada em D1 local**. Nossa prova só cobre escrita de pedidos e não leitura. |
| Auditoria | Evento/histórico separado, proteção e plano de selo externo; N3 isolado | evento+alteração, 156 triggers declarados, selo async, hash N3 | trigger de auditoria/status, append-only SQL comum | Convergência: atomicidade e selo externo. **Claude favorece isolamento de dado restrito e eventual expurgo**; Grok prova selo adulterado em SQLite. Nenhum provou WORM institucional completo. |
| Dados sensíveis | Texto N3 em tabela própria, minimização e revisão de retenção | `sol_versao.conteudo_json` com nível 3 e hashes de campos auditados | notas público/administrativo no mesmo registro de solicitação | **Ponto fraco ChatGPT:** migrar texto restrito para tabela separada e política de acesso, sem trazer payload para auditoria. Hash sem segredo também pode revelar valores de baixo espaço. |
| Google Workspace | outbox + reação e conciliação; desenho de credencial própria | executor pull com lease, idempotência, reconciliador | job + tentativas + manifesto de documento; executor proposto | Todos convergem; implementar prova de timeout após efeito externo e estado incerto, não aceitar apenas unicidade do SQL. |
| Migrations | caso C9 identificou falha de rebuild com FK; ferramenta de governança/impacto | migração ampla, DDL 471 instruções; sem prova de rebuild segundo comparação própria | replicou falha de pai; reconstruiu tabela-folha com FK check | **Claude mais maduro em governança/impacto**; nossa comprovação é parcial e Grok tem risco adicional com grande quantidade de triggers. |
| Extensibilidade | módulo fictício de aproveitamento de estudos com isolamento de schema | novo tipo genérico reserva de sala + uma tabela de detalhe, sem alterar núcleo | reserva de sala adiciona 3 tabelas + guards, não altera núcleo | **Teste ChatGPT é menos exigente:** prova extensão isolada, não integração de novo pedido ao workflow genérico. Reprovar essa dimensão como plena até complementar. |
| Provas executáveis | cenário SQLite local ~30 conforme relatório, D1 próprio não executado; Grok executou DDL de Claude 8/8 no D1 local | 51/51 SQLite e 12/12 D1 local Miniflare; achou e corrigiu GLOB >50 bytes | 36/36 SQLite pré-confronto + 10/10 pós-confronto; D1 zero | **Grok maior evidência verificável relatada**, porém medições feitas em simulador, não remoto e não repetidas por terceiro. |
| Complexidade do schema | 103 tabelas, 8 triggers, 191 índices e 2 views segundo comparação Grok | 76 tabelas, 156 triggers, 27 índices, 5 views declarados | 37 tabelas, 7 triggers baseline, +3 tabelas/2 guards de extensão | Mais tabelas trazem cobertura; mais triggers trazem risco de manutenção/DDL, e menos tabelas podem ocultar requisitos. Nenhum número bruto equivale a qualidade. |
| Custos | prudência sobre pico, D1 Free/Paid, backup e jurisdição; sem D1 medido diretamente | linhas escritas D1 local por operação (31 submissão, 20 transição), estimativa paramétrica | preços oficiais, cenários hipotéticos; nenhuma medição de consumo | Usar medição Grok como **insumo do desenho dele**, nunca como custo medido da arquitetura ChatGPT. Seleção final depende do schema e da carga reais. |
| Jurisdição/LGPD | DP-17 e DP-11 bloqueiam produção | P-17 e retenção bloqueiam produção | R01/R02 bloqueiam produção | **Empate em reconhecimento de bloqueio**: D1 não promete residência em território brasileiro. Consulta institucional é indispensável. |

## 3. Achados adversariais contra a minha proposta (priorizados)

1. **BLOQUEANTE PARA IMPLEMENTAR — abrangência:** 24 regras iniciais são insuficientes diante dos 95 registros do Grok e do mapa extenso do Claude; é preciso rastrear também algoritmos de PDF, grupos/regras, cargos, órgãos, matrícula e exceções por versão implantada. Somente o catálogo atual do ChatGPT está auditável; não alegar paridade.
2. **BLOQUEANTE — autorização incompleta:** o `request_insert_guard`/`request_update_guard` não protege SELECT nem os demais domínios. O Worker real deve aplicar filtros de proprietário/escopo, e o SQL precisará de guardas ou política alternativa para cada mutação.
3. **BLOQUEANTE — dado sensível:** `public_note` e `admin_note` dentro de `academic_request` são inadequados para granularidade de acesso, minimização e retenção diferentes; separar conteúdo restrito e versões imutáveis de submissão.
4. **ALTO — acoplamento de negócio:** `kind/status` via `CHECK` exige rebuild para novos tipos; teste fictício atual não provou flexibilidade do núcleo de solicitações. Estudar catálogo tipado de Grok mais domínio comportamental de Claude.
5. **ALTO — invariantes de subtipo/arquivo/janela:** faltavam coerência entre pessoa, pasta, processo e tipo, e `UNIQUE` com `NULL` permitia relações repetidas. Foi produzido **complemento pós-confronto `005_hardening_post_comparison.sql` com 10/10 testes locais**, sem alterar a baseline congelada. O patch não resolve tudo (ex.: limites de 1–6 itens e retificação).
6. **ALTO — custo/escala:** sem Miniflare não há amostra de `rows_read/rows_written` própria. Não derivar a quota da DDL Grok para esta terceira DDL.
7. **ALTO — cadeia de auditoria:** só triggers append-only simples. Não há selagem, âncora externa, expurgo validado, trilha de leitura, nem política de dados restritos.
8. **MÉDIO — testes:** falta prova D1 real do padrão `batch()` e de adversários externos, inclusive timeouts de Drive/Mail e race de claims.

## 4. Riscos adversariais na arquitetura Claude

- **TOCTOU de concessão:** se autorização não estiver na mesma unidade atômica de mudança, uma revogação confirmada entre a consulta do Worker e o batch pode permitir escrita. Mover `EXISTS(grant vigente)` para asserção no batch.
- **Prova D1 da própria execução:** o projeto deixava G-D1-01/02/03 pendentes; Grok informa ter executado 8/8 sobre parte do DDL Claude em D1 local. Não atribuir esse ensaio ao autor original nem tomar como CI ou homologação.
- **Idempotência pela marca temporária:** cenários de marca residual, replay de execução e erro em reação exigem teste contínuo. O C1c documentado mostra que um defeito de replay foi real e corrigido; preservar regression.
- **Auditoria de recusas em segundo batch:** conflito/negativa registrado separadamente pode falhar após rejeição do negócio. Classificar como tentativa best-effort distinta da trilha de mudanças confirmadas.
- **Escopo largo:** 103 tabelas e dezenas de decisões de negócio sem validação de operação real aumentam custo da homologação; portar em ondas e simplificar somente onde a cobertura for demonstrada.

## 5. Riscos adversariais na arquitetura Grok

- **Gatilhos em massa:** 156 gatilhos e regras de transição dentro do banco complicam diff, reconstrução de tabelas, incidentes de auditoria e portabilidade PostgreSQL. Exigir matriz que relaciona cada trigger a regra, cenário e migration.
- **Unidade de trabalho:** ordem das asserções importa. O Grok documenta bug corrigido: conflito de versão inicialmente respondia como `NAO_AUTORIZADO`; manter teste regressivo da prioridade de erro.
- **Retenção/N3:** hash não substitui segregação de acesso; um SHA-256 comum de domínio pequeno pode permitir ataque de dicionário. Separar texto sensível/criptografia quando apropriado; discutir LGPD e expurgo.
- **Falta teste de rebuild:** o próprio comparativo Grok identifica que o problema de FK em rebuild do Claude não foi testado na proposta Grok. Fazer isso antes de qualquer migration que reestruture tabela referenciada.
- **Cota por modelo:** “≈1.000 pedidos completos/dia” depende de 95 writes por pedido de fluxo específico, sem carga real da USP. O custo medido em Miniflare não valida comportamento remoto de picos, filas, CPU e Workers.
- **Credencial de Apps Script:** executor autenticado por OIDC de serviço requer provas de emissão/renovação/limites e operação institucional autorizada; hoje é contrato, não adaptador implementado.

## 6. Síntese recomendada e decisão

**Não escolher uma arquitetura inteira nem combinar os três esquemas fisicamente.** Escolher contratos de domínio do Claude (especialmente currículo, diplomas, dados sensíveis, governança de migração) como referência funcional; usar do Grok a autorização dentro do `batch`, asserções tipadas, catálogo de estados/transições como guarda, suíte D1 local e contabilidade de rows; preservar da proposta ChatGPT a auditabilidade por triggers mínimos e a separação da pasta da pessoa, e absorver o complemento 005 somente após revisão. Redesenhar um **schema V1 consolidado** requer linha de base nova, documentação das divergências e uma suíte de oráculos comum; não colar 103, 76 e 37 tabelas.

### Gates para escolha racional

- G0: lista única de regras e fontes por versão efetivamente implantada, incluindo gerenciadores fora do Git, com classificação de lacunas.
- G1: D1 local executa a mesma suíte compartilhada, contra cada DDL sem adaptação oculta, incluindo INSERT/UPDATE e rollback de grant/auditoria.
- G2: testes de isolamento de leitura/IDOR, RLS se Postgres, registro de negativa e egressos sem conta USP.
- G3: migração, backup e reconstrução FK ensaiados em bases sintéticas e comparação dos dados do legado.
- G4: cenários de cota, CPU, rows e restauração medidos no schema escolhido, não reaproveitados de outra proposta.
- G5: decisão institucional sobre LGPD/jurisdição, provedor, retenção, contas Google e autorização de dados reais.

**Parecer comparativo:** a arquitetura Grok tem melhor evidência de D1 local relatada, a arquitetura Claude tem desenho de domínio e governança mais completo, e a terceira proposta tem a contribuição de um núcleo demonstrável e relativamente enxuto, mas **é inferior a ambas na cobertura funcional**. Nenhuma das três está apta a produção sem os gates. **Consolidar decisões, não declarar um vencedor definitivo.**
