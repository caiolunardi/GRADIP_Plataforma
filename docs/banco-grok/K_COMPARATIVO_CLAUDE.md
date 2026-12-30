# K — Comparativo adversarial com a proposta do Claude

> Fase 8. Branch do Claude lida **somente para leitura**: `claude/arquitetura-banco-rodada-1` @ `4b9227b` (3 commits sobre a `main`, todos "parcial"; 64 arquivos, 15.298 linhas em `docs/banco/`). Nada foi alterado nela. Extração temporária com `git archive` em `/tmp/claude` (fora do repositório).
> **Isolamento:** a proposta independente foi fechada no commit `fa92f92` antes de qualquer acesso à branch do Claude (registro em CHECKPOINTS.md). **Exposição prévia declarada:** a `main` (`AUDITORIA_GRADIP_PREVIA.md`, `FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md`) já citava prefixos "proposta do Claude" (`aud_`, `ace_`, `sol_`, `doc_`); a escolha de prefixos curtos por domínio na proposta Grok pode ter sido influenciada por isso.

## 1. Execuções reais desta fase

| Execução | Resultado | Observação |
|---|---|---|
| Ferramenta do Claude `node ddl.mjs conferir` (Node 24.22.1, `node:sqlite` 3.53.4) | **saída 1 ("há problemas")**: 30/30 cenários `ok`; convenções atendidas; dependências sem ciclo; **13 erros de documentação** (links para `ferramentas/README.md`, `dominios/curriculos|colacoes|diplomas|grade-horaria/README.md` e `PARECER_RODADA_1.md` inexistentes) | branch declaradamente parcial |
| `node ddl.mjs dicionario --conferir` | **divergência**: `DICIONARIO_DE_DADOS.md` e 3 diagramas não correspondem ao DDL | o próprio mecanismo anti-divergência dele detectou a desatualização |
| Carga do DDL do Claude no SQLite 3.46.1 (Python) com limite LIKE/GLOB de 50 bytes | 384 instruções, sem erro | `comparativo_claude_exportar.py` |
| **D1 local (Miniflare 4.20260730.0) com o DDL e o padrão de unidade de trabalho do Claude** | **8/8 PASS** na 4ª execução (`saida_comparativo_claude_d1.txt`) | execuções 1–3 falharam por erros **do meu teste** (divisor de instruções que deixava comentário após `;`; revogação sem `revogada_por_pessoa_id`/`motivo_revogacao` exigidos pelos CHECK dele) — não por defeito do DDL dele |

Detalhe das 8 verificações no D1 local (`comparativo_claude_d1.mjs`):

| Caso | Resultado medido |
|---|---|
| K-D1-01 | DDL dele carrega no D1 local: 103 tabelas, 191 índices, 8 gatilhos, 2 visões (índices parciais aceitos) |
| K-D1-04 | unidade de trabalho (marca → auditoria → UPDATE → linha do tempo → antes/depois → retira marca) em 1 `batch()`: `changes=1,1,1,1,1,1`, **20 `rows_written` / 12 `rows_read`**, nenhuma marca sobra |
| K-D1-05 | versão superada: batch confirma com `0,0,0,0,0,0` (o Worker deduz CONFLITO) |
| K-D1-06 | repetição do mesmo `execucao_id`: `0,0,0,0,0,0`, sem duplicar a linha do tempo |
| K-D1-07 | **portão G-D1-01 dele** (atomicidade com FK violada) passa no D1 local |
| K-D1-08 | gatilhos só-acréscimo de `aud_eventos` funcionam no D1 |
| K-D1-03 (adversarial) | atribuição **revogada** e, em seguida, batch de conclusão: **aplicado** (`CONCLUIDO v2`). O padrão dele confere perfil por leitura antes do batch; o batch não reconfere |

## 2. Onde as propostas convergem (evidência de robustez)

Chegamos de forma independente a: Worker único escritor; um banco D1 por ambiente; **toda alteração = 1 `batch()`** com auditoria no mesmo batch; versão otimista; UUID gerado no Worker; UTC ISO 8601 com GLOB; Apps Script como adaptador que **puxa** tarefas; auditoria só-acréscimo + selo SHA-256 encadeado **assíncrono** + âncora externa; sessão guardada só como hash; nenhuma exclusão física; linhagem de migração com divergência explícita; limite de 50 bytes em LIKE/GLOB conferido; retenção "A VALIDAR INSTITUCIONALMENTE"; produção como última etapa.

## 3. Divergências e julgamento

| Tema | Claude | Grok | Julgamento adversarial |
|---|---|---|---|
| **Autorização na escrita** | consulta de perfil **antes** do batch; recusa vira evento em batch próprio | asserção de permissão **dentro** do batch (`ace_permissao_efetiva`) | **Grok mais forte**: fecha a janela entre checar e gravar (K-D1-03 demonstra a janela no desenho do Claude). A janela é curta (ms) e a revogação dele encerra sessões, então o risco prático é baixo; mas o mandato pede autorização no backend sem ressalva. Correção barata para o Claude: acrescentar o `EXISTS` de perfil à instrução de marca |
| **Detecção de falha** | contagem de `changes` = 0 ⇒ Worker infere CONFLITO/repetição/chave reaproveitada (exige leitura extra para distinguir) | `RAISE(ABORT, 'CÓDIGO')` por gatilho em `sys_assercao` ⇒ erro tipado (`CONFLITO_VERSAO`, `NAO_AUTORIZADO`, `JANELA_FECHADA`…) | Grok dá motivo explícito sem segunda leitura (D1-06 propaga a mensagem). Claude evita gatilhos e "erro como controle de fluxo" — mais portável e mais simples de depurar. **Empate técnico; Grok preferível para auditoria do motivo** |
| **Idempotência** | `aud_eventos.execucao_id UNIQUE` + marca temporária (descobriu e corrigiu o defeito de reaplicação no cenário C1c) | tabela `sys_idempotencia` separada, com hash do pedido e resposta armazenada | ambos corretos no D1 local. Grok devolve a resposta original sem reconstruí-la; Claude acopla idempotência à auditoria (1 evento por execução) |
| **Transições** | **em código** (P5: "sem motor genérico de workflow"); só estados como dado | **como dado** (`sol_transicao`, `col_transicao`) validadas por gatilho; histórico gravado por gatilho | Claude segue mais literalmente a seção 5 do mandato. Grok garante no banco que nenhuma transição não cadastrada ocorre e que o histórico nunca é pulado (V-NEG, D1-10), sem ser um motor (não há execução de regra configurável). **Risco Grok**: lógica dividida entre banco e Worker; 156 gatilhos encarecem reconstrução de tabela (§5). **Recomendação:** manter tabela de transições como *guarda* e o comportamento no código |
| **Abrangência do modelo** | 103 tabelas, 17 módulos (inclui `dip` com 10 tabelas, `ec`, `rc`, `gh` detalhados, contas de setor, nome social simulado); 122 operações, 30 perfis | 76 tabelas, 14 domínios; colação/diplomas e grade mais enxutos | **Claude mais completo** em Diplomas, Estrutura Curricular e Grade; Grok mais completo em verificação executável |
| **Dados sensíveis** | tabela separada `sol_textos_restritos` (N3); `aud_alteracoes` permite **expurgo** controlado | nível 3 em `sol_versao.conteudo_json` e textos no próprio registro; `aud_alteracao` mascara por hash e **proíbe qualquer alteração** | **Claude melhor**: isolar N3 em tabela própria facilita acesso e expurgo; a proibição absoluta da Grok conflita com uma futura decisão de retenção (P-14). Grok deve adotar ambos |
| **Verificação** | SQLite em memória (30 cenários); **não executou D1 local** (portões G-D1-01/02 pendentes); ferramenta de convenções, dicionário, impacto e links | SQLite 51/51 + **D1 local 12/12** com batches reais do serviço; custo em `rows_written` medido; concorrência por threads | **Grok mais forte em prova**; **Claude mais forte em governança automatizada** (anotações obrigatórias por coluna, conferência de dicionário, análise de impacto) |
| **Evolução do esquema** | C9 prova que a receita comum de reconstrução de tabela falha no COMMIT mesmo com `defer_foreign_keys`; define procedimento próprio | nenhuma prova de reconstrução | **lacuna Grok** (vale igualmente para o DDL Grok, que tem FKs em todo lugar e mais gatilhos) |
| **Provedor e cota** | DP-16 adia a escolha de plano para medições futuras | custo medido por operação e projeção (I §5) | Grok cumpre a exigência "não chamar cota de bloqueio sem medir". O custo dele (20 escritas por conclusão sem tarefa) é compatível com o meu (20 com tarefa e idempotência) |
| **Jurisdição/local dos dados** | DP-17: D1 só aceita jurisdição `eu`, `fedramp` ou `us`, definida na criação; sem América do Sul | **não tratado** | **lacuna Grok** relevante para dado pessoal institucional; incorporada em L como P-17 |
| **Cópia fora da Cloudflare** | DP-25: cópia diária no Drive institucional via adaptador | só Time Travel + âncora | **lacuna Grok**; incorporada em L como P-18 |
| **Réplicas de leitura** | trata Sessions API/`bookmark` (beta) e recomenda não ligar | não tratado | ponto a favor do Claude |
| **Protocolo** | só Colação tem prefixo (DP-05) | todos os tipos com prefixo e sequência por tipo/período | decisão do responsável; Grok antecipa |
| **Navegação e leitura sensível** | `aud_navegacao` separada; 20 operações com `le_dado_restrito` | `ace_permissao.sensivel` | equivalentes |
| **Recusa auditada** | `ACE.ACESSO.NEGAR` sempre gravado | código `ACESSO.NEGADO` no dicionário, **não exercitado** no serviço de referência | lacuna menor Grok |

## 4. Defeitos e fragilidades encontrados na proposta do Claude

1. **Branch incompleta**: a própria ferramenta sai com erro (13 links quebrados; dicionário e diagramas divergentes do DDL).
2. **Janela entre autorização e escrita** (K-D1-03).
3. **Deteção de conflito por contagem** exige leitura posterior para distinguir versão superada, estado mudado e pedido inexistente; o conflito é gravado num **segundo** batch (não atômico com a tentativa — aceitável, mas a auditoria do conflito pode faltar se o segundo batch falhar).
4. **Portões do D1 não executados** na rodada dele (G-D1-01 está agora demonstrado no D1 local por este comparativo, não por ele).
5. **Sem medida de cota**: a decisão de plano ficou sem números.

## 5. Defeitos e fragilidades da proposta Grok expostos pela comparação

1. Sem jurisdição/local dos dados (P-17) e sem cópia fora da Cloudflare (P-18).
2. Sem prova de evolução de esquema (reconstrução de tabela referenciada com 156 gatilhos a recriar).
3. Dados N3 não isolados em tabela própria; auditoria sem caminho de expurgo para a futura política de retenção.
4. Recusa de acesso não auditada no serviço de referência.
5. Modelo menos detalhado de Diplomas, Estrutura Curricular e Grade.
6. Governança automatizada menor (o dicionário é gerado, mas não há conferência de divergência em CI nem análise de impacto).

## 6. Síntese

Nenhuma das duas é suficiente sozinha. A base recomendada é a **proposta Grok para o núcleo transacional** (autorização dentro do batch, asserções tipadas, idempotência separada, outbox com lease, custo medido, D1 local verificado) **incorporando do Claude**: módulos de domínio mais completos (Diplomas, `ec`/`rc`, Grade), isolamento de N3 e expurgo auditado, procedimento de reconstrução (C9), jurisdição (DP-17), cópia externa (DP-25), ferramenta de conferência/impacto e o princípio de manter o *comportamento* das transições no código. Detalhe em L e M.
