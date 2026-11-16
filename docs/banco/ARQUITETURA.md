# Arquitetura do banco de dados da GRADIP Plataforma

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Nada aqui está implementado: não existe banco D1 criado, migration aplicada nem API. O documento descreve a arquitetura que a proposta de DDL ([ddl/proposta/](ddl/proposta/)) materializa e que a auditoria independente deve avaliar.

## 1. Escopo

Este documento responde às seções 4 e 5 do mandato: o que é núcleo, quais são os domínios, como os módulos se relacionam, como um módulo novo entra e por que o modelo de processos é híbrido. Os detalhes ficam em documentos próprios:

| Assunto | Onde |
|---|---|
| Convenções de tabela, chave, tipo e índice | [MODELO_LOGICO.md](MODELO_LOGICO.md) |
| Unidade de trabalho, concorrência, auditoria e limites do D1 | [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md) |
| Inclusão de um serviço novo, com a simulação conferida | [EXTENSIBILIDADE.md](EXTENSIBILIDADE.md) |
| Evolução do esquema | [MIGRACOES.md](MIGRACOES.md) |
| Fronteira com o Google Workspace | [INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md) |
| Identidade, perfis e operações | [AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md) |

## 2. Visão de conjunto

```mermaid
flowchart LR
  subgraph Navegador
    A[Portal do Aluno]
    S[Portal dos Servidores]
    P[Páginas públicas<br/>grade horária]
  end
  subgraph Cloudflare
    W[Worker da API<br/>único escritor]
    D[(D1<br/>um banco por ambiente)]
  end
  subgraph Google Workspace institucional
    G[Adaptador Apps Script<br/>sem regra de negócio]
    DR[Drive]
    GM[Gmail]
    SH[Planilhas do legado<br/>durante a transição]
  end
  A -- sessão --> W
  S -- sessão --> W
  P -- leitura pública --> W
  W -- batch --> D
  G -- busca e conclui tarefas<br/>token de identidade --> W
  G --> DR
  G --> GM
  G --> SH
```

1. **Um Worker é o único escritor do D1.** Toda alteração passa por uma operação registrada em `ace_operacoes`, com autorização no servidor, auditoria no mesmo batch e idempotência ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3). Nenhum navegador, planilha ou script grava no banco por fora da API.
2. **Um banco por ambiente, compartilhado pelos módulos.** O mandato não pede um banco por domínio, e a separação física traria custo sem ganho: o D1 não tem transação entre bancos, e as relações entre pessoa, pedido, disciplina e processo de diploma precisam de chave estrangeira. A separação é lógica: prefixo de módulo, dono declarado, contrato e conferência automática ([ferramentas/ddl.mjs](ferramentas/ddl.mjs)).
3. **O Apps Script vira adaptador.** Ele executa no Google o que só o Google faz (mover arquivo no Drive, enviar e-mail pelo Gmail institucional, gerar documento por modelo, escrever cópia em planilha durante a transição). Ele busca tarefas numa fila do banco e devolve o resultado pela API. Não decide nada de negócio ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md)).
4. **Monólito modular.** Um único código de API, organizado por módulo, com um repositório de acesso a dados por módulo. É a forma que dá integridade transacional entre domínios (o mesmo batch pode compor instruções de dois módulos) sem distribuir o sistema ([adr/ADR-B001-monolito-modular-escritor-unico.md](adr/ADR-B001-monolito-modular-escritor-unico.md)).

## 3. Domínios, camadas e módulos

O banco tem três camadas. A camada diz de quem um módulo pode depender (seção 4). O domínio é o nome de negócio da lista da seção 4.2 do mandato, gravado em `sis_modulos.dominio`; os módulos do núcleo usam "Núcleo".

| Camada | Módulo | Prefixo | Domínio (`sis_modulos.dominio`) | Tabelas | O que guarda |
|---|---|---|---|---|---|
| Núcleo | Institucional | `ins_` | Núcleo | 7 | unidades, cursos, habilitações, semestres, serviços e janelas de abertura |
| Núcleo | Pessoas | `pes_` | Núcleo — Gestão de Pessoas | 6 | pessoa, e-mails, vínculos (aluno, docente, servidor), gênero gramatical |
| Núcleo | Acesso | `ace_` | Núcleo | 6 | contas Google, sessões, operações, perfis, atribuições |
| Transversal | Sistema | `sis_` | Transversal | 3 | registro de módulos e de migrations, marca da unidade de trabalho |
| Transversal | Auditoria | `aud_` | Auditoria e Integrações | 5 | eventos, alterações, selo, âncoras, navegação |
| Transversal | Integrações | `int_` | Auditoria e Integrações | 8 | fila de tarefas do adaptador, mensagens, divergências |
| Transversal | Documentos | `doc_` | Auditoria e Integrações | 6 | registro de arquivos e pastas do Drive, formatos e tipos |
| Transversal | Solicitações | `sol_` | Solicitações Acadêmicas | 12 | supertipo dos pedidos: protocolo, identificação, estado, linha do tempo, textos restritos, notas, notificações |
| Transversal | Migração | `mig_` | Auditoria e Integrações | 5 | fontes, lotes, linhagem, divergências e equivalências da carga do legado |
| Domínio | Estrutura curricular | `ec_` | Estrutura Curricular | 10 | disciplinas, currículos, ofertas, requisitos, ajustes e importações do Júpiter |
| Domínio | Regras curriculares | `rc_` | Estrutura Curricular | 6 | conjuntos de regras de integralização e revisões |
| Domínio | Exclusão de disciplinas | `exc_` | Matrículas e Trancamentos | 3 | pedido e disciplinas pedidas |
| Domínio | Trancamento parcial | `trp_` | Matrículas e Trancamentos | 2 | pedido e disciplinas em ordem de preferência |
| Domínio | Trancamento total | `trt_` | Matrículas e Trancamentos | 1 | pedido |
| Domínio | Abertura de habilitações | `hab_` | Habilitações | 3 | habilitações ofertadas, pedido e habilitações pedidas |
| Domínio | Pedido de colação | `col_` | Colação de Grau | 4 | pedido, versões, habilitações declaradas, documentos |
| Domínio | Colação e diplomas | `dip_` | Diplomas | 10 | processo por pessoa e colação, etapas, habilitações, encaminhamentos, documentos, análise de histórico, comunicações, signatários |
| Domínio | Grade horária | `gh_` | Planejamento e Grade Horária | 6 | grade por semestre, grupos (abas), envios, linhas, docentes e escopo das secretarias |

Total da proposta: 103 tabelas, 196 índices, 2 visões e 8 gatilhos, conferidos pela ferramenta em 15/11/2026. A contagem por tabela e a lista de colunas estão no [DICIONARIO_DE_DADOS.md](DICIONARIO_DE_DADOS.md), gerado do DDL.

"Configurações Administrativas" não virou módulo próprio. Cada configuração tem dono: janelas e serviços são de `ins`, tipos e estados de pedido são de `sol` e do módulo do tipo, operações e perfis são de `ace`. Um módulo genérico de "configurações" seria uma tabela chave-valor sem tipo nem chave estrangeira, que o mandato pede para evitar (seção 1.2 do mandato; [EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 2).

### 3.1 Por que cada candidato está ou não no núcleo

O mandato (seção 4.1) lista candidatos e pede justificativa de cada um. O critério usado: entra no núcleo o que tem a mesma identidade para todos os módulos e cujo ciclo de vida não é governado por um processo de domínio.

| Candidato | Decisão | Justificativa |
|---|---|---|
| Pessoas | Núcleo (`pes_pessoas`) | Todos os módulos falam da mesma pessoa. No legado ela existe em três planilhas (alunos, docentes, servidores) e em cópias dentro dos pedidos, e a duplicidade já causou erro (autocadastro concorrente, Nº USP repetido na central; revisão 4.0.1 do Gerenciador de Diplomas). |
| Identificadores institucionais | Núcleo, como colunas com unicidade (`pes_pessoas.numero_usp`) | O Nº USP é chave de negócio, não chave técnica: pode faltar (pessoa externa) e pode ter sido digitado errado. Fica como coluna única e opcional; a chave técnica é o UUID. Uma tabela genérica de identificadores só se justificaria com um segundo identificador institucional real, que não apareceu no legado. |
| Alunos, docentes, servidores | Núcleo, como vínculos (`pes_vinculos` e o subtipo `pes_vinculos_aluno`) | Não são pessoas diferentes: são papéis da mesma pessoa ao longo do tempo (um servidor pode ser aluno). Três tabelas de pessoa repetiriam nome e e-mail. O vínculo tem tipo (tabela de referência `pes_tipos_vinculo`), unidade e período; o dado próprio do aluno (curso, ingresso) fica no subtipo. |
| E-mails | Núcleo (`pes_emails`) | O e-mail é como a conta Google chega à pessoa, e um endereço só pode pertencer a uma pessoa (PES-R02). No legado há e-mail principal e secundário em colunas e repetição entre linhas (DP-23). |
| Usuários | Não existe como entidade | Usuário é a pessoa com uma conta e uma atribuição. Uma tabela de usuários duplicaria pessoa e e-mail, que é o problema do legado (abas de permissão com Nº USP, nome e e-mail digitados). |
| Identidades Google | Núcleo (`ace_identidades`) | A conta é identificada pelo sujeito do token (claim `sub`), que não muda quando o e-mail muda. Separada da pessoa porque uma conta de setor não é pessoa (DP-02) e porque a conta existe antes de ser vinculada. |
| Perfis e permissões | Núcleo (`ace_operacoes`, `ace_perfis`, `ace_perfil_operacoes`, `ace_atribuicoes`) | A autorização tem de ser conferida no servidor em toda operação (ACE-R05, D-013). O catálogo de operações é o mesmo para autorização e auditoria. Cada módulo acrescenta os seus perfis e operações por linha, sem mudar tabela. |
| Unidades administrativas | Núcleo (`ins_unidades`, `ins_tipos_unidade`) | Departamentos, serviços, outras unidades da USP e órgãos externos aparecem em grade, vínculos, ofícios e aproveitamento de estudos. No legado são siglas digitadas. |
| Cursos e habilitações | Núcleo (`ins_cursos`, `ins_habilitacoes`) | São a referência comum de pedidos, diplomas, regras curriculares e grade. O formato do código de habilitação diverge no legado (`0`, `100`, `200` contra `0100`; DP-07, L-07). |
| Semestres letivos | Núcleo (`ins_periodos_letivos`) | Chave de janelas, colações, grades e pedidos. O identificador é o próprio semestre no formato AAAAS (INS-R01). |
| Configurações institucionais | Núcleo só para serviços e janelas (`ins_servicos`, `ins_janelas`) | É o que a planilha PERIODOS faz hoje para todos os formulários. As demais configurações pertencem a um módulo (ver o parágrafo acima da tabela). |
| Disciplinas | Domínio `ec`, com contrato de cadastro compartilhado | É cadastro compartilhado (exclusão, trancamento parcial, grade, regras curriculares e o serviço simulado usam), mas o ciclo de vida é governado pela importação do Júpiter e pelas decisões da Estrutura Curricular (EC-R01 a EC-R13). Fica no domínio dono, e os outros módulos guardam `disciplina_id` (princípio P2). |

### 3.2 Dependências entre os módulos

O grafo de dependências é gerado do DDL em [diagramas/modulos.md](diagramas/modulos.md), e a lista de cada chave estrangeira entre módulos está na seção "Dependências entre módulos" do [DICIONARIO_DE_DADOS.md](DICIONARIO_DE_DADOS.md). A ferramenta recusa dependência para cima e ciclo (seção 4, R1 e R2). Em 12/11/2026 o grafo tem estas características:

- Todo módulo depende de `pes` (quem fez, quem é a pessoa) e quase todos de `ins` (semestre, habilitação, unidade).
- Os tipos de pedido (`exc`, `trp`, `trt`, `hab`, `col`) dependem de `sol` só pela chave composta do subtipo. `sol` não depende de nenhum tipo.
- As dependências entre domínios são seis: `exc → ec`, `trp → ec`, `gh → ec` e `rc → ec` (disciplinas e currículos), `dip → rc` (conjunto de regras usado na análise de histórico) e `dip → col` (o processo nasce do pedido de colação e o encaminhamento aponta a versão encaminhada).
- `gh → ace` é a permissão por recurso (`gh_escopos_edicao` aponta uma atribuição) e `col → ace` guarda a conta que enviou cada versão.
- As chaves para `aud_eventos.execucao_id` ligam a linha do tempo, os envios da grade, as revisões de regras e os encaminhamentos ao evento de auditoria da mesma operação.
- O grafo das chaves estrangeiras não mostra o que o código lê nem o que um batch compõe. Essa direção é a regra R5 da seção 4: na proposta, ela levou a uma marca (`col_pedidos.conferencia_iniciada_em`, gravada por `dip`) e a quatro reações declaradas ([contratos/README.md](contratos/README.md), seção 6.6).

## 4. Regras de dependência entre módulos

**R1. A dependência só desce ou fica na mesma camada.** Um módulo de domínio pode referenciar transversal e núcleo; um transversal pode referenciar núcleo; o núcleo só referencia o próprio núcleo e `sis_modulos`. Assim um serviço novo nunca obriga a mexer no núcleo. A exceção é a referência polimórfica de infraestrutura (seção 4.2 adiante).

**R2. Dependência entre domínios é declarada e sem ciclo.** Hoje existem: `dip → col` (o processo de diploma nasce de um pedido de colação), `dip → rc` (a análise de histórico usa um conjunto de regras), `rc → ec`, `exc → ec`, `trp → ec` e `gh → ec` (disciplinas). Uma dependência nova entre domínios exige registro no contrato do módulo ([contratos/README.md](contratos/README.md)) e análise de impacto ([GUIA_NOVO_MODULO.md](GUIA_NOVO_MODULO.md), passo 5).

**R3. Ler é livre por contrato; escrever é só do dono.** Um módulo lê tabelas de outro módulo apenas pelo que o contrato do dono publica (colunas e visões estáveis). Escrever numa tabela de outro módulo é proibido: a operação chama o repositório do módulo dono, que gera as instruções, e o batch pode compor instruções de vários donos, na direção da regra R5 (princípio P4).

**R4. Regra de promoção.** Uma entidade de domínio sobe para o núcleo quando dois ou mais módulos passam a precisar dela com o mesmo significado e o processo que a governava deixa de ser o único a criá-la. A promoção é uma mudança de contrato, feita por expansão e contração ([MIGRACOES.md](MIGRACOES.md), seção 5), nunca por cópia.

**R5. Leitura e composição seguem a mesma direção.** R1 e R2 valem também para o que o código lê e para o que um batch compõe, não só para as chaves estrangeiras. A operação de um módulo lê e gera instruções só do próprio módulo e dos módulos de que ele depende, e um módulo de baixo nunca decide pelo código de um item do módulo de cima: o serviço de `sol` escolhe o estado pelo papel marcado na linha de `sol_estados` (`inicial`, `identificacao_rejeitada`), não pelo código do estado. Quando um fato precisa atravessar no sentido contrário, há duas formas, e em nenhuma o módulo de baixo nomeia o de cima:

1. **Marca no módulo de baixo.** O módulo de baixo precisa saber de um fato que acontece no de cima: o módulo de cima grava o fato numa coluna do módulo de baixo, pelo repositório do dono, no batch em que o fato acontece. Hoje há uma: a primeira gravação da etapa DADOS_PESSOAIS (`DIP.ETAPA.SALVAR`) preenche `col_pedidos.conferencia_iniciada_em`, e `COL.PEDIDO.CORRIGIR` lê só `col` (COL-R02).
2. **Reação declarada.** Um fato do módulo de baixo precisa de efeito no de cima: o módulo de baixo publica o fato no seu contrato, e o módulo de cima declara a reação no próprio contrato e a registra no próprio código. A reação tem um de dois modos, escolhido e justificado no contrato de quem reage ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3.1):
   - **no mesmo batch**, quando o fato não pode valer sem o efeito. Uma recusa da reação recusa o fato. Exemplos: o efeito da conclusão de uma tarefa no módulo que a pediu ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 3) e o reapontamento das referências de estado atual na incorporação de pessoa (DP-26);
   - **depois do batch**, quando o fato vale sozinho. O Worker executa a reação logo em seguida, numa unidade de trabalho própria, e o que falhar fica para o reprocessamento do módulo de cima. Exemplo: o encaminhamento da colação ao processo de diploma depois do envio, da correção ou da confirmação da identificação (DP-19), porque o pedido do aluno e a decisão da equipe de Pessoas não podem ser recusados por causa do Gerenciador de Diplomas.

As reações são código, numa lista fixa montada na inicialização do Worker e coberta por testes, e cada uma está no contrato dos dois módulos ([contratos/README.md](contratos/README.md), seção 6.6). Não há tabela de regras, fila nem estado próprio da reação: não é um motor de workflow (mandato, seção 5; [ADR-B002](adr/ADR-B002-modelo-hibrido-de-solicitacoes.md)). A decisão está no [ADR-B010](adr/ADR-B010-direcao-das-dependencias-em-execucao.md).

### 4.1 Critérios de relacionamento (mandato, seção 4.4)

| Situação | Critério adotado | Exemplo no modelo |
|---|---|---|
| Relação direta | Chave estrangeira declarada, com índice que comece pelas colunas da chave (conferido pela ferramenta) | `exc_itens.disciplina_id → ec_disciplinas.id` |
| Identificador compartilhado | O módulo guarda a chave técnica do dono, nunca a chave de negócio | pedidos guardam `pessoa_id`, não Nº USP nem e-mail |
| Relação histórica | O valor do momento é gravado no próprio registro, ao lado da chave | `gh_linhas.codigo_no_envio` e `nome_no_envio` guardam a foto do envio; `exc_itens.codigo_no_envio` guarda o código pedido |
| Associação N:N | Tabela associativa com chave composta e índice reverso | `col_versao_habilitacoes`, `gh_linha_docentes`, `doc_tipo_formatos` |
| Dependência opcional | Coluna NULL com regra explícita de quando pode faltar, e CHECK que amarra a nulidade ao estado | `sol_solicitacoes.solicitante_pessoa_id` só falta com identificação pendente ou rejeitada |
| Subtipo | Chave estrangeira composta (id, tipo) para o supertipo, com o tipo fixo por CHECK | `exc_pedidos (solicitacao_id, tipo_codigo) → sol_solicitacoes (id, tipo_codigo)` com `tipo_codigo = 'EXC'` |
| Integridade transacional | As instruções de vários módulos vão no mesmo batch, cada uma gerada pelo dono, na direção das dependências; no sentido contrário, por reação declarada (R5) | encaminhamento da colação ao processo de diploma ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 8) |
| Referência externa | ID do Google guardado em coluna própria, classe N1, com unicidade, nunca no Git | `doc_documentos.drive_arquivo_id` |
| Consulta agregada entre domínios | Pelo supertipo `sol_` ou por visão publicada no contrato, sem UNION entre tabelas de módulos | "Meus pedidos" e contagem de pendências usam só `sol_solicitacoes` e `sol_estados` |

### 4.2 Exceção: referências polimórficas

Auditoria, fila de tarefas, divergências de reconciliação e linhagem de migração precisam apontar para qualquer tabela (`entidade_tabela`, `entidade_id`). Uma chave estrangeira por tabela-alvo tornaria a infraestrutura dependente de todos os domínios, o que inverte a regra R1. A exceção está delimitada a seis tabelas (`aud_eventos`, `aud_alteracoes`, `int_tarefas`, `int_divergencias`, `mig_origens`, `mig_divergencias`) e tem três salvaguardas: o nome da tabela é conferido por CHECK de formato; a escrita é sempre do Worker, que conhece a tabela; e a reconciliação compara essas referências com as tabelas reais ([MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.9).

## 5. Processos administrativos: alternativa A, B ou híbrida

O mandato pede comparar processos especializados (A) com um núcleo compartilhado de processos (B). A tabela resume a avaliação feita sobre os cinco tipos de pedido reais (exclusão, trancamento parcial, trancamento total, abertura de habilitação, colação) e os dois processos internos (diploma, grade).

| Critério | A. Tabelas próprias por domínio | B. Núcleo de processos com tabelas especializadas | Escolha |
|---|---|---|---|
| Integridade relacional | Boa dentro de cada domínio; protocolo, identificação e estado repetidos em cinco tabelas, cada um com as suas restrições | Boa: o comum tem uma definição só, e o específico continua tipado nas tabelas do subtipo | B |
| Simplicidade | Cada tabela é simples, mas a mesma lógica (protocolo, chave de envio, identificação pendente, "Meus pedidos") é implementada cinco vezes | Uma camada a mais para entender, compensada por um único lugar para o que é comum | B |
| Capacidade de expansão | Serviço novo copia a estrutura de um existente | Serviço novo acrescenta um tipo por linha e as tabelas do subtipo (conferido na simulação, [EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 5) | B |
| Regras específicas | Livres | Livres, desde que fiquem nas tabelas e no código do módulo | empate |
| Custo de manutenção | Corrigir um erro comum exige corrigir cinco módulos | Corrigir uma vez; o risco é o núcleo crescer com campos de um tipo só | B, com a regra de que o núcleo só recebe o que todos os tipos têm |
| Consultas transversais | "Meus pedidos" e contagem de pendências viram UNION de cinco tabelas | Uma tabela | B |

**Decisão proposta: híbrido** ([adr/ADR-B002-modelo-hibrido-de-solicitacoes.md](adr/ADR-B002-modelo-hibrido-de-solicitacoes.md)).

1. **Pedidos feitos por pessoas** usam o núcleo `sol_`: o supertipo `sol_solicitacoes` tem o que todos os tipos têm (protocolo, chave de envio, conta, solicitante ou identificação pendente, semestre, janela, estado, versão), e cada tipo tem a sua tabela de subtipo (`exc_pedidos`, `trt_pedidos` etc.) com chave estrangeira composta.
2. **Processos internos da equipe** (processo de diploma, grade horária e futuros como ofícios) têm tabelas próprias. Eles não têm solicitante, protocolo nem identificação pendente; forçá-los no supertipo deixaria colunas sem sentido.
3. **Os estados são linhas** (`sol_estados`, por tipo, com rótulo público e o critério único de pendência `requer_acao_equipe`, DP-14). **As transições ficam no código do módulo**, com testes. Não há tabela de transições nem motor de workflow.

Onde fica cada conceito da seção 5 do mandato:

| Conceito | Onde | Observação |
|---|---|---|
| Solicitação | `sol_solicitacoes` + subtipo | |
| Protocolo | `sol_solicitacoes.protocolo`, `sol_sequencias_protocolo` | Só a colação tem prefixo hoje (PCG); os demais são DP-05 |
| Solicitante | `sol_solicitacoes.solicitante_pessoa_id` | Pendente enquanto a identificação não é confirmada (SOL-R02) |
| Responsável | Não modelado como atribuição de pedido | Nenhum processo do legado distribui pedidos entre pessoas da equipe. Quem agiu fica no evento (`sol_eventos.ator_pessoa_id`) e na auditoria. Distribuição real fica no módulo que a tiver (na simulação, `apr_pareceres`) |
| Status | `sol_solicitacoes.estado_codigo` → `sol_estados` | Chave composta com o tipo: estado de outro tipo é recusado |
| Transição de estado | Código do módulo; o efeito fica em `sol_eventos` (estado anterior e novo) | |
| Evento e histórico | `sol_eventos` (linha do tempo de negócio) e `aud_eventos` (auditoria) | Separados porque têm leitores, retenção e visibilidade diferentes |
| Documento | `doc_documentos` + tabela de ligação do módulo (`col_documentos`, `dip_processo_documentos`) | |
| Comunicação | `int_mensagens` + `sol_notificacoes` (ou `dip_comunicacoes`) | |
| Prazo | `ins_janelas` + `sol_solicitacoes.recebido_em` e `janela_id` | O prazo é conferido uma vez, com o instante do servidor (SOL-R04) |
| Decisão administrativa | No módulo (`sol_decisoes_identificacao`, `dip_processo_etapas`, `exc_itens.situacao`) | Não há tabela genérica de decisões: cada decisão tem campos e consequências próprias |

**Quando um motor configurável passaria a valer a pena:** se dois ou mais processos reais precisarem mudar estados e transições em tempo de execução, sem nova versão de código, e essa mudança for frequente. Nenhum dos processos levantados tem isso: os estados mudam quando a regra muda, e a regra muda por decisão registrada, que já exige teste e revisão. Revisar este ponto se a condição aparecer (critério de revisão do ADR-B002).

## 6. Operações e unidade de trabalho

Toda chamada da API é uma operação `MODULO.OBJETO.ACAO` do catálogo `ace_operacoes`, com natureza (LEITURA, ALTERACAO, ACESSO, MANUTENCAO, INTEGRACAO), exigência (PUBLICO, CONTA_INSTITUCIONAL, PERFIL, SISTEMA), criticidade e a marca `le_dado_restrito`. O mesmo código identifica a operação na autorização e na auditoria, como o dicionário de eventos `OBJETO.ACAO` do legado (`docs/auditoria/MODELO.md`).

Uma operação de alteração é um único batch do D1 com: a marca da execução, que só entra se a autorização vale no estado da transação que grava (ACE-R09) e a pré-condição de negócio vale; o evento de auditoria, as alterações, a linha do tempo, as tarefas para o Google e a retirada da marca. A conferência que o Worker faz antes do batch responde logo, mas não admite escrita ([AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md), seção 3.1). O padrão e o motivo da marca estão em [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3; o portão que confirma o comportamento do batch no D1 é o G-D1-01 do [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md).

## 7. Ambientes

| Ambiente | Banco | Dados | Estado |
|---|---|---|---|
| Local | SQLite do `wrangler dev` | fictícios, gerados por script | a criar no pacote P1 |
| Homologação | D1 próprio | fictícios; nunca cópia de produção | a criar no pacote P2, com autorização |
| Preparação da migração | D1 separado ou local (DP-18) | cópias das planilhas, só no ensaio | depende de DP-18 e DP-11 |
| Produção | D1 próprio, jurisdição a decidir (DP-17) | reais | última etapa; não antecipada |

A escolha do plano da Cloudflare (DP-16) e da jurisdição (DP-17) é institucional (princípio P17). A conta, a região e o plano não são decididos por esta proposta.

**Catálogo global, habilitação por ambiente.** As mesmas migrations são aplicadas em todos os ambientes ([MIGRACOES.md](MIGRACOES.md), seção 9), então nada que dependa do ambiente é decidido por migration. O catálogo é global: `ace_operacoes.ativa` e `sol_tipos.ativo` dizem se a operação ou o tipo de pedido existe e vale, e `sis_modulos.estado` registra a etapa do módulo no projeto. Serviços e janelas (`ins_servicos`, `ins_janelas`) são dados de cada ambiente, mantidos pela tela com operação auditada ([MIGRACOES.md](MIGRACOES.md), seção 8). Quais módulos funcionam em cada ambiente é configuração do Worker daquele ambiente: uma lista de códigos de módulo, sem segredo, versionada com o resto da configuração. O Worker recusa, antes de conferir o perfil, a operação de um módulo que não está habilitado no ambiente, e a recusa é auditada como as outras. Assim um módulo ligado na homologação não aparece ligado na produção quando o banco de produção recebe as mesmas migrations; ligá-lo na produção é uma mudança de configuração com PR e autorização de publicação.

## 8. O que esta arquitetura não decide

As decisões que dependem do responsável ou da instituição estão numeradas em [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md). As que mais afetam a arquitetura são: DP-01 (governança das mudanças do banco, decidida pela D-039 em 16/11/2026), DP-02 (contas de setor), DP-11 (base legal e prazos de guarda), DP-14 (critério único de pendência), DP-16 e DP-17 (plano e jurisdição) e DP-19 (encaminhamento da colação na mesma transação).
