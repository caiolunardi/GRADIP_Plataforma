# Integridade, concorrência, idempotência e auditoria

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Os padrões abaixo foram conferidos num SQLite temporário em memória pela ferramenta ([ferramentas/README.md](ferramentas/README.md)), com dados fictícios. O SQLite local não é o D1: o que só o D1 responde está na seção 12 e nos portões do pacote P1 ([PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md)).

## 1. Invariantes

Um invariante é o que nunca pode ser violado, em nenhum estado do banco (mandato, seção 8.1). Pelo princípio P6, o que é estrutural fica no banco; o que é limite administrativo mutável fica na API, com o ID da regra e teste.

| Invariante | Onde é garantido | Fonte | Conferido |
|---|---|---|---|
| Todo registro de módulo aponta para pessoa, disciplina, semestre ou habilitação existentes | chave estrangeira | princípios P2 e P3 | carga do DDL com `foreign_keys = ON` |
| Estado de um pedido pertence ao tipo do pedido | chave estrangeira composta para `sol_estados` | SOL-R07 | C2 |
| Subtipo aponta pedido do seu tipo | chave composta (id, tipo) com tipo fixo por CHECK | ADR-B002 | C6 |
| Pedido com identificação confirmada tem solicitante; pendente tem motivo | CHECK em `sol_solicitacoes` | SOL-R02, SOL-R06 | carga do DDL |
| Uma grade ATUAL | índice único parcial `gh_grades_atual` | GH-R09 | C5a |
| Um perfil vigente por pessoa e módulo; atribuição revogada continua registrada | índice único parcial e `revogada_em` | ACE-R04 | C5b, C5c |
| Um processo de diploma vigente por pessoa e colação | índice único parcial | COL-R11 | carga do DDL |
| Um pedido de colação ativo por conta e colação | inserção guardada (seção 4) | COL-R04 | pacote P2 (teste da operação) |
| Mesma chave de envio devolve o mesmo pedido; número de protocolo não é gasto em repetição | `UNIQUE (chave_envio)` e numeração na mesma transação | SOL-R03 | C3a, C3b |
| Repetir uma execução não reaplica nada | marca da unidade de trabalho (seção 3) | princípio P7 | C1c |
| Alteração não aceita versão superada | `UPDATE … WHERE versao = ?` dentro da pré-condição | princípio P8 | C1b |
| Evento de auditoria nunca muda nem some | gatilhos | AUD-R02 | C4a, C4b |
| Valor auditado só pode ser expurgado, nunca reescrito | gatilho `aud_alteracoes_so_expurgo` | AUD-R07, DP-11 | C4c, C4d |
| Código de disciplina único entre as não substituídas | índice único parcial | EC-R02 | carga do DDL |
| Zero não é vazio | colunas numéricas NULL = não informado | EC-R13 | dicionário |
| Instante em UTC com milissegundos | CHECK `GLOB` em todas as colunas `_em` | [MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.4 | carga do DDL |
| Até 6 disciplinas por pedido; anos de ingresso aceitos; horários aceitos na grade | API, com o ID da regra | EXC-R02, TRP-R01, EXC-R10, TRT-R04, COL-R08, GH-R05 | testes do pacote do módulo |

## 2. Transação e batch no D1

O que a documentação oficial diz (conferida em 12/11/2026):

- "D1 runs every query inside an implicit transaction" (página de chaves estrangeiras).
- `batch()`: "Batched statements are SQL transactions"; se uma instrução falha, a sequência inteira é abortada ou desfeita. A mesma página também descreve o batch como execução "sequencial" de instruções em modo de confirmação automática. A redação deixa dúvida sobre o desfazer.
- `exec()` executa várias instruções sem parâmetros, para no primeiro erro e não declara transação; a própria documentação o reserva para manutenção.
- Cada banco D1 processa uma consulta por vez ("inherently single-threaded").
- Não há transação interativa (BEGIN, ler, decidir, COMMIT) a partir do Worker.

Consequência para o desenho: **toda alteração é um único `batch()`**, montado de uma vez pelo Worker, em que cada instrução só age se a pré-condição da operação vale. Não há leitura no meio que decida a instrução seguinte; a decisão é escrita em SQL (`WHERE EXISTS`, `INSERT … SELECT … WHERE`). A atomicidade do batch é o **portão G-D1-01**: no pacote P1, um batch em que a segunda instrução viola uma restrição tem de terminar sem nenhum efeito da primeira, no D1 local e num D1 remoto descartável. Se o portão falhar, a seção 3 precisa ser refeita antes de qualquer migration.

## 3. Unidade de trabalho

Toda operação de alteração segue este molde. O exemplo é a conclusão de um pedido de trancamento total (`TRT.PEDIDO.CONCLUIR`), o mesmo que a ferramenta executa no cenário C1:

```sql
-- 1. Marca: só entra se a pré-condição vale e se esta execução ainda não aconteceu.
INSERT INTO sis_execucoes_em_curso (execucao_id, operacao_codigo, iniciada_em)
  SELECT $exec, 'TRT.PEDIDO.CONCLUIR', $agora
  WHERE EXISTS (SELECT 1 FROM sol_solicitacoes
                WHERE id = $id AND tipo_codigo = 'TRT' AND versao = $versao AND estado_codigo = 'PENDENTE')
    AND NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec);

-- 2. Auditoria, 3. alteração, 4. linha do tempo, 5. antes e depois:
--    cada instrução termina com a mesma condição.
INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id,
                         ator_pessoa_id, perfil_codigo, canal, entidade_tabela, entidade_id)
  SELECT $exec, $agora, 'TRT.PEDIDO.CONCLUIR', 'SUCESSO', $conta, $pessoa, 'ADMINISTRADOR', 'API',
         'sol_solicitacoes', $id
  WHERE EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec);

UPDATE sol_solicitacoes
   SET estado_codigo = 'CONCLUIDO', estado_alterado_em = $agora, encerrado_em = $agora, versao = versao + 1
 WHERE id = $id AND EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec);

INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, estado_anterior_codigo,
                         estado_novo_codigo, versao_solicitacao, ator_pessoa_id, execucao_id, visivel_titular)
  SELECT $id, 'TRT', 'ESTADO_ALTERADO', $agora, 'PENDENTE', 'CONCLUIDO', $versao + 1, $pessoa, $exec, 1
  WHERE EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec);

INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_anterior, valor_novo)
  SELECT seq, 'sol_solicitacoes', $id, 'estado_codigo', 'ALTERACAO', 'PENDENTE', 'CONCLUIDO'
    FROM aud_eventos
   WHERE execucao_id = $exec AND EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec);

-- 6. Retira a marca. Fora de um batch, a tabela fica vazia.
DELETE FROM sis_execucoes_em_curso WHERE execucao_id = $exec;
```

Depois do batch, o Worker lê quantas linhas a instrução 1 inseriu:

| Instrução 1 inseriu | Situação | Resposta |
|---|---|---|
| 1 linha | executou agora | sucesso, com o estado novo |
| 0 linhas e existe evento com este `execucao_id`, da mesma conta e operação | repetição (por exemplo, a rede caiu e a página reenviou) | o resultado já registrado; nada é reaplicado |
| 0 linhas e existe evento com este `execucao_id` de outra conta ou operação | chave reaproveitada indevidamente | recusa sem revelar nada do outro evento |
| 0 linhas e não existe evento | a pré-condição falhou (versão superada, estado mudou) | CONFLITO, gravado num segundo batch como evento com o mesmo `execucao_id` e resultado `CONFLITO`; uma repetição recebe a mesma resposta |

**Por que a marca existe.** A primeira versão desta proposta usava o próprio evento de auditoria como marca: a instrução 1 gravava o evento só se a pré-condição valia, e as seguintes agiam se o evento com aquele `execucao_id` existia. O cenário C1c da ferramenta mostrou o defeito: numa repetição com o mesmo `execucao_id`, a instrução 1 não grava nada, mas as seguintes encontram o evento da primeira execução e reaplicam a alteração; o pedido chegou à versão 3, com a linha do tempo duplicada. A marca separa as duas perguntas ("a pré-condição vale?" e "esta execução já aconteceu?"), é respondida uma vez, na instrução 1, e só existe durante o batch. A ferramenta confere os quatro casos (C1a a C1d) e que nenhuma marca sobra.

**De onde vem o `execucao_id`.** É um UUID por ação da pessoa. Quando a ação pode ser repetida pela rede (enviar pedido, concluir, salvar), a página sorteia a chave e a reenvia igual na repetição; o Worker confere o formato e o dono (tabela acima). Nas rotinas do sistema, o Worker gera a chave.

**Recusa por validação ou permissão** (RECUSADO, NEGADO) não chega ao batch de alteração: o Worker grava só o evento de auditoria, num batch próprio, com o motivo (`motivo_codigo`).

### 3.1 Reações a fatos de outro módulo

A regra R5 da [ARQUITETURA.md](ARQUITETURA.md), seção 4, deixa um fato de um módulo de baixo ter efeito num módulo de cima sem que o de baixo o nomeie. O Worker monta na inicialização a lista fixa das reações (fato, módulo que reage, modo), tirada do código dos módulos; um teste do pacote P2 confere a lista contra os contratos. Os dois modos têm semânticas diferentes:

| | No mesmo batch | Depois do batch |
|---|---|---|
| Quando | o fato não pode valer sem o efeito | o fato vale sozinho |
| Instruções | entram no batch do fato, depois das do módulo de baixo, guardadas pela mesma marca | batch próprio, com marca própria |
| Auditoria | o evento do fato; as alterações da reação entram em `aud_alteracoes` do mesmo evento | evento próprio, no canal `REACAO`, sem conta, com `causa_execucao_id` apontando a execução do fato |
| Chave de repetição | a do fato | UUID calculado da execução do fato e do nome da reação: repetir a reação devolve o resultado registrado, como na tabela acima |
| Falha | recusa o fato inteiro, com o motivo da reação | o fato continua valendo; a falha vira evento FALHA, e o que não foi feito fica para o reprocessamento do módulo que reage |
| Na proposta | efeito da conclusão de uma tarefa no módulo que a pediu ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 3); reapontamento na incorporação de pessoa (DP-26) | encaminhamento da colação ao processo de diploma (seção 8, DP-19) |

Três limites:

1. **Uma reação no mesmo batch não pode recusar o fato por acidente.** Cada instrução dela leva a própria condição (`INSERT … WHERE NOT EXISTS`, `UPDATE … WHERE`) para não violar restrição quando não se aplica. A recusa deliberada, como o conflito de unicidade na incorporação de pessoa, é conferida antes, por leitura, para a tela dizer qual é o conflito; a restrição do esquema continua como última barreira.
2. **Uma reação depois do batch tem caminho de reprocessamento.** O módulo que reage tem uma operação que faz o mesmo trabalho sob demanda (no encaminhamento, `DIP.ENCAMINHAMENTO.EXECUTAR`), e o contrato diz qual é. A reação roda na mesma requisição, depois de confirmado o batch do fato, e a resposta do fato não depende dela; se ela roda antes ou depois de a resposta sair (por exemplo, com `ctx.waitUntil`) é decidido e medido no pacote P2.
3. **Uma reação não publica fato novo.** Uma cadeia de reações seria um fluxo escondido no código, o que a seção 5 do mandato pede para não criar. Se um caso real precisar de uma sequência, ela é desenhada como operação do módulo de cima.

## 4. Inserção guardada: unicidade entre tabelas

Quando o invariante envolve duas tabelas, o índice único não alcança. Exemplo: um pedido de colação ativo por conta e colação (COL-R04). O estado está em `sol_solicitacoes` e a colação em `col_pedidos`. A instrução 1 da unidade de trabalho leva a condição:

```sql
INSERT INTO sis_execucoes_em_curso (execucao_id, operacao_codigo, iniciada_em)
  SELECT $exec, 'COL.PEDIDO.ENVIAR', $agora
  WHERE NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec)
    AND NOT EXISTS (
      SELECT 1 FROM sol_solicitacoes AS s
        JOIN col_pedidos AS c ON c.solicitacao_id = s.id
        JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
       WHERE s.identidade_id = $conta AND c.colacao_periodo_id = $colacao AND e.classe = 'ABERTA');
```

É segura contra concorrência porque o D1 executa um batch de cada vez no mesmo banco: dois envios simultâneos da mesma conta são serializados, e o segundo encontra o primeiro. Se já existe pedido ativo, o Worker transforma o envio em correção (COL-R04), como o legado.

## 5. Número de protocolo sem RETURNING

A documentação do D1 não declara `RETURNING`. O número é gerado dentro do batch, lendo o contador incrementado:

```sql
INSERT INTO sol_sequencias_protocolo (tipo_codigo, periodo_chave, ultimo_numero)
  VALUES ('COL', $colacao, 0) ON CONFLICT (tipo_codigo, periodo_chave) DO NOTHING;
UPDATE sol_sequencias_protocolo SET ultimo_numero = ultimo_numero + 1
 WHERE tipo_codigo = 'COL' AND periodo_chave = $colacao;
INSERT INTO sol_solicitacoes (id, tipo_codigo, protocolo, chave_envio, …)
  SELECT $id, 'COL', t.prefixo_protocolo || '-' || s.periodo_chave || '-' || substr('00000' || s.ultimo_numero, -5),
         $chave_envio, …
    FROM sol_sequencias_protocolo AS s JOIN sol_tipos AS t ON t.codigo = s.tipo_codigo
   WHERE s.tipo_codigo = 'COL' AND s.periodo_chave = $colacao;
```

Depois do batch, o Worker lê o protocolo pelo `id` que ele mesmo gerou. A ferramenta confere (C3a) que dois recebimentos geram `PCG-20271-00001` e `PCG-20271-00002`, e (C3b) que reenviar com a mesma chave de envio é recusado sem consumir número, porque a unicidade de `chave_envio` desfaz o batch inteiro. No uso real, a repetição nem chega a esse ponto: a instrução de marca vê a execução anterior e o Worker devolve o protocolo já emitido (SOL-R03). Número nunca é reaproveitado. Só a colação tem prefixo hoje (`PCG`); os demais tipos dependem de DP-05.

## 6. Concorrência e consistência de leitura

- **Entre batches:** o D1 serializa as consultas de um banco. Dois batches nunca se intercalam.
- **Entre a leitura na tela e a gravação:** concorrência otimista (princípio P8). A tela recebe a `versao`; a gravação exige a mesma versão na pré-condição; versão diferente vira CONFLITO, e a tela mostra o que mudou. É o padrão "Registro ID + Versão" do legado, agora sem a janela entre conferir e gravar que existia no Sheets.
- **Réplicas de leitura:** a replicação de leitura do D1 está em Beta e só funciona com a Sessions API; sem ela, tudo vai ao primário. Proposta: não ligar réplicas no início. Se forem ligadas, operações que leem para decidir uma escrita usam sessão `first-primary`, e a página guarda o `bookmark` da última escrita para ler o próprio resultado.
- **Leitura da própria escrita:** como a unidade de trabalho já devolve o estado novo e não há réplica, o problema não aparece no desenho inicial.
- **Trava global do legado (ScriptLock):** deixa de ser necessária. O que ela protegia (duas pessoas gravando a mesma planilha) passa a ser protegido pela serialização do D1 e pela versão.

## 7. Auditoria

### 7.1 O que é registrado

| Pergunta do mandato (seção 8.2) | Coluna |
|---|---|
| Quem | `ator_identidade_id` (conta), `ator_pessoa_id` (pessoa no momento), `perfil_codigo` |
| Quando | `ocorrido_em` (instante do servidor), `seq` (ordem) |
| Qual operação | `operacao_codigo` (catálogo `ace_operacoes`) |
| Qual registro | `entidade_tabela`, `entidade_id` (referência polimórfica, [MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.9) |
| Antes e depois | `aud_alteracoes`, uma linha por campo |
| Resultado | `resultado` (SUCESSO, RECUSADO, CONFLITO, NEGADO, FALHA) e `motivo_codigo` |
| Origem | `canal` (API, ADAPTADOR, ROTINA_AGENDADA, MIGRACAO, MANUTENCAO), `sessao_id` |

São auditadas: toda operação de alteração, toda recusa de acesso (`ACE.ACESSO.NEGAR`), toda leitura de operação com `le_dado_restrito = 1` (abrir pedido, abrir ficha de pessoa, abrir documento) e toda intervenção direta no banco (canal MANUTENCAO, [GOVERNANCA.md](GOVERNANCA.md), seção 6).

### 7.2 Separação exigida

| Registro | Onde | Retenção |
|---|---|---|
| Auditoria administrativa | `aud_eventos`, `aud_alteracoes` | A VALIDAR INSTITUCIONALMENTE (DP-11); nada é apagado automaticamente (AUD-R07) |
| Linha do tempo de negócio | `sol_eventos` | a do pedido |
| Registro de navegação (telas, ajuda, aparência) | `aud_navegacao`, sem selo | prazo próprio, só se DP-10 o mantiver |
| Diagnóstico técnico (pilhas de erro, tempos) | logs do Worker, fora do banco | o do serviço de logs |
| Informação sensível | em nenhum dos registros acima | — |

Valor de campo N3 nunca é copiado para `aud_alteracoes`; nome, Nº USP e e-mail do aluno também não (`valor_omitido = 1`), como no legado (AUD-R04). Textos de observação são gravados antes e depois por decisão de 22/10/2026 para Habilitações (AUD-R05); estender aos outros módulos é a decisão DP-21.

### 7.3 Selo encadeado e âncora

O legado sela cada evento com `seq` e um hash SHA-256 encadeado. A proposta mantém a ideia, mas fora do caminho da operação, para não alongar o batch:

1. Uma rotina agendada (`AUD.SELO.GERAR`) sela em ordem os eventos ainda sem selo: `hash = SHA-256(formato canônico do evento + hash_alteracoes + hash_anterior)`, com `hash_anterior` de 64 zeros no primeiro. O resumo das alterações é calculado antes de qualquer expurgo, para que o expurgo não quebre a corrente. O formato canônico é versionado (`aud-selo/1`).
2. Outra rotina (`AUD.ANCORA.CRIAR`) copia periodicamente o hash mais recente para fora do banco, por uma tarefa do adaptador (`aud_ancoras`). Uma restauração do banco ou uma edição direta que reescreva eventos fica visível ao conferir a corrente contra as âncoras (`AUD.SELO.CONFERIR`).
3. Adotar o selo e a âncora é a decisão DP-09. Sem eles, a auditoria continua só acrescentada, mas a proteção contra quem tem acesso direto ao banco cai para a dos gatilhos.

### 7.4 O que muda em relação ao legado

| Legado (planilha de auditoria por sistema) | Plataforma |
|---|---|
| Abas `EVENTOS_<ANO>`, `ALTERACOES_<ANO>` | `aud_eventos`, `aud_alteracoes` (sem divisão por ano) |
| Alteração recusada se a auditoria não abre antes; o evento final pode falhar depois | evento e alteração no mesmo batch: ou os dois, ou nenhum (AUD-R01, P7) |
| `SESSOES` | `ace_sessoes` |
| `RESUMO_DIARIO`, `PENDENCIAS` | consultas (`sol_vw_pendencias`), não dados guardados |
| `DICIONARIO` de eventos `OBJETO.ACAO` | `ace_operacoes`, com prefixo do módulo; código nunca reaproveitado (AUD-R08) |

## 8. Encaminhamento da colação ao processo de diploma

No legado, o encaminhador do Gerenciador de Diplomas 4.1.0 lê a planilha de pedidos, confere uma lista de pré-condições e grava a aba Diplomas, registrando cada tentativa em ENCAMINHAMENTOS. Vários motivos de bloqueio existem só porque as planilhas não têm chave: `SEM_CADASTRO_CENTRAL`, `NUSP_REPETIDO_CENTRAL`, `REGISTRO_REPETIDO`, `REGISTRO_DIVERGENTE`, `DUPLICIDADE_DIPLOMAS`, `CABECALHO_AUSENTE`.

Na plataforma, o pedido aponta para a pessoa por chave, a unicidade de pessoa e colação é índice, e não há cabeçalho. O encaminhamento de uma versão elegível (COL-R09) é um batch que compõe instruções de três donos, cada uma gerada pelo repositório do seu módulo (princípio P4):

| Instrução | Dono |
|---|---|
| marca e evento de auditoria | `sis`, `aud` |
| cria o processo ou aplica a correção às colunas permitidas (`dip_processos`, `dip_habilitacoes`) | `dip` |
| liga os documentos à pasta da pessoa (`dip_processo_documentos`) e cria a tarefa de mover os arquivos no Drive | `dip`, `int` |
| muda o estado do pedido para ENCAMINHADO e grava a linha do tempo | `col` (pelo serviço de `sol`) |
| registra o resultado em `dip_encaminhamentos` | `dip` |

Se a equipe já começou a conferência (a etapa DADOS_PESSOAIS tem linha, DIP-R02) ou o aluno apontou divergência, a correção é retida (COL-R14): o batch grava o registro do encaminhamento e o evento CORRECAO_RETIDA na linha do tempo do pedido, que é o que o aluno vê em "Meus pedidos". Na maior parte dos casos a correção nem é aceita: a primeira gravação da etapa marca `col_pedidos.conferencia_iniciada_em` no mesmo batch, pelo repositório de `col` (regra R5, marca no módulo de baixo), e `COL.PEDIDO.CORRIGIR` é recusada daí em diante (COL-R02). A retenção cobre a correção aceita antes da marca e encaminhada depois, a mesma segunda barreira do legado.

Quando o encaminhamento roda é a decisão DP-19. No legado, ele roda quando um administrador abre a página (D15). A recomendação é uma reação de `dip` depois do batch do fato que torna a versão elegível (envio com identificação confirmada, correção, confirmação da identificação), pela operação de sistema `DIP.ENCAMINHAMENTO.AUTOMATICO`; a operação do administrador continua, para reprocessar o que a reação não fez. A reação não entra no batch do fato para que o pedido do aluno e a decisão da equipe de Pessoas nunca sejam recusados por causa do encaminhamento (seção 3.1).

## 9. Idempotência por operação

| Operação | Chave de idempotência | Repetição |
|---|---|---|
| Envio de pedido do aluno (`*.PEDIDO.ENVIAR`) | `sol_solicitacoes.chave_envio` (da página) e `execucao_id` | devolve o mesmo pedido; outra conta com a mesma chave é recusada (SOL-R03) |
| Correção do pedido de colação | `execucao_id` | não cria segunda versão |
| Alteração pela equipe | `execucao_id` + `versao` lida | devolve o resultado registrado; versão superada é CONFLITO |
| Tarefa no Google | `int_tarefas.id` + forma declarada em `int_tipos_tarefa.idempotencia` | o adaptador não refaz o efeito ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 4) |
| E-mail | estado `ENVIO_INCERTO` | nunca reenviado sozinho; só a equipe decide (INT-R05) |
| Recibo | reenvio no máximo a cada 2 minutos | INT-R04 |
| Importação do Júpiter, envio da grade | assinatura SHA-256 da prévia conferida | aplicar a mesma prévia duas vezes não muda nada; prévia diferente é recusada (EC-R10, GH-R06) |
| Lote de migração | `mig_lotes.fonte_sha256` + linhagem | ensaio repetido gera o mesmo resultado; execução repetida é recusada ([ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md)) |

## 10. Limites do D1 e do Worker, e paginação

Limites das páginas oficiais do D1 e dos Workers, conferidas em 12/11/2026: D1 ([Limits](https://developers.cloudflare.com/d1/platform/limits/), [Pricing](https://developers.cloudflare.com/d1/platform/pricing/), [Worker API](https://developers.cloudflare.com/d1/worker-api/d1-database/), [Import/export](https://developers.cloudflare.com/d1/best-practices/import-export-data/), [Data location](https://developers.cloudflare.com/d1/configuration/data-location/), [Read replication](https://developers.cloudflare.com/d1/best-practices/read-replication/), [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)) e Workers ([Limits](https://developers.cloudflare.com/workers/platform/limits/)). Valores mudam: conferir de novo no pacote P1.

| Limite | Free | Paid | Consequência no desenho |
|---|---|---|---|
| Tamanho do banco | 500 MB | 10 GB | medição no pacote P1 ([MODELO_LOGICO.md](MODELO_LOGICO.md), seção 7); DP-16 |
| Consultas por invocação do Worker | 50 | 1.000 | um batch conta como uma; a unidade de trabalho usa uma ou duas |
| Parâmetros por consulta | 100 | 100 | inserção em lote dividida em instruções |
| Tamanho de linha ou texto | 2 MB | 2 MB | arquivo nunca no banco; texto livre até 4.000 caracteres (SOL-R09) |
| Tamanho de instrução SQL | 100 KB | 100 KB | cada instrução fica bem abaixo; a importação do Júpiter é um batch de muitas instruções pequenas |
| Colunas por tabela | 100 | 100 | conferido pela ferramenta; a maior tabela tem menos de 40 |
| Duração de consulta (vale para o batch) | 30 s | 30 s | a importação do Júpiter e o envio da grade são um batch só, que grava só o que mudou, como a ativação única do legado (EC-R10, GH-R06); o caso de tamanho máximo é medido no pacote P1 (RI-17); a migração vai em lotes |
| Padrão de LIKE ou GLOB | 50 bytes | 50 bytes | conferido pela ferramenta |
| Linhas lidas por dia | 5 milhões | por uso | acima do limite as consultas falham até 00:00 UTC; índices obrigatórios |
| Linhas escritas por dia | 100 mil | por uso | cada índice soma uma linha escrita; índices parciais |
| Time Travel | 7 dias | 30 dias | seção 11 |
| Local dos dados | jurisdição `eu`, `fedramp` ou `us`, só na criação; sem América do Sul | — | DP-17 |
| Tempo de CPU por requisição do Worker | 10 ms | 30 s por padrão, até 5 min | o tempo esperando o D1 não conta; a importação no tamanho máximo, o envio da grade, um lote da migração e o selo são medidos no pacote P1 (RI-17, DP-16); passar do limite dá o erro 1102 |
| Memória do Worker | 128 MB | 128 MB | o arquivo do Júpiter e os PDFs são lidos no navegador; o Worker recebe só os dados extraídos |
| `waitUntil` depois da resposta | 30 s | 30 s | prazo de uma reação depois do batch que rode depois da resposta (seção 3.1, item 2) |

**Paginação:** sempre por chave, nunca por `OFFSET` (que lê e descarta as linhas puladas, e cada uma conta como lida): `WHERE (recebido_em, id) > (?, ?) ORDER BY recebido_em, id LIMIT ?`. As listas da equipe têm limite de página fixado na API.

## 11. Cópia de segurança e recuperação

| Mecanismo | O que cobre | Limite |
|---|---|---|
| Time Travel do D1 | volta o banco a qualquer minuto dos últimos 7 (Free) ou 30 dias (Paid) | é destrutivo: sobrescreve o banco e cancela consultas em andamento; devolve um bookmark para desfazer a restauração |
| Exportação SQL (`wrangler d1 export`) | cópia completa, fora do Time Travel | bloqueia o banco enquanto roda; não funciona com tabela virtual (por isso não há FTS5) |
| Cópia lógica fora da Cloudflare | cópia que não depende da conta da Cloudflare | destino e mecanismo são a decisão DP-25 |
| Âncoras da auditoria | detectam restauração ou edição direta | não restauram nada |

Proposta para validar: cópia diária fora da Cloudflare, no Drive institucional, gerada pelo Worker em páginas e entregue ao adaptador (sem token da Cloudflare guardado no Google); perda máxima aceitável de 24 horas para desastre de conta e de minutos para erro lógico dentro do prazo do Time Travel; ensaio de restauração em banco de homologação a cada trimestre, com `PRAGMA integrity_check`, `PRAGMA foreign_key_check` e conferência do selo. Os prazos de recuperação são propostas, não compromisso: dependem de DP-16 e DP-25.

## 12. O que o SQLite local não prova

| Pergunta | Onde se responde |
|---|---|
| O batch do D1 desfaz tudo quando uma instrução falha | portão G-D1-01 (pacote P1) |
| Uma migration que falha no meio deixa o banco como estava; `defer_foreign_keys` vale dentro dela | portão G-D1-02 (pacote P1) |
| O D1 aceita índice parcial, coluna gerada, visão, gatilho, `ON CONFLICT`, `typeof`, `json_valid` | ensaio do pacote P1 ([MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.12) |
| Latência de um batch real e quantas linhas lidas cada consulta frequente custa | medição do pacote P1, com `meta.rows_read` |
| Tamanho real em 10 anos com o DDL proposto | medição do pacote P1 |
| Comportamento da exportação, do Time Travel e da restauração | ensaio do pacote P1 em banco descartável |
