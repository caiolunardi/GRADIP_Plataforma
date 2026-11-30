# Integridade, concorrência, idempotência e auditoria

> **Estado: PROPOSTO (rodada 1, 12/11/2026; seções 1, 3, 4, 5 e 12 revistas em 15/11/2026 pelo mandato 01 da P0, achado B-01, e de novo, com a seção 7.1, pelo mandato 02 da P0: vigência no instante da decisão, pelo relógio do banco; seções 3 e 7.2 revistas em 16/11/2026 pelo mandato 04 da P0, com as decisões DN-2, DN-3 e DN-5 da D-039 e o escopo de AUD-R04).** Os padrões abaixo foram conferidos num SQLite temporário em memória pela ferramenta ([ferramentas/README.md](ferramentas/README.md)), com dados fictícios. O SQLite local não é o D1: o que só o D1 responde está na seção 12 e nos portões do pacote P1 ([PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md)).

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
| Escrita só com a autorização valendo no estado da transação que grava e no instante da decisão, lido do relógio do banco: sessão, conta, atribuição, perfil, operação e escopo | guarda da unidade de trabalho (seção 3) | ACE-R09 | C12, C13, C3c |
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

Consequência para o desenho: **toda alteração é um único `batch()`**, montado de uma vez pelo Worker, em que cada instrução só age se a pré-condição da operação vale. Não há leitura no meio que decida a instrução seguinte; a decisão é escrita em SQL (`WHERE EXISTS`, `INSERT … SELECT … WHERE`, `UPDATE … WHERE`). A atomicidade do batch é o **portão G-D1-01**: no pacote P1, um batch em que a segunda instrução viola uma restrição tem de terminar sem nenhum efeito da primeira, no D1 local e num D1 remoto descartável. Se o portão falhar, a seção 3 precisa ser refeita antes de qualquer migration.

## 3. Unidade de trabalho

Toda operação de alteração segue este molde. O exemplo é a conclusão de um pedido de trancamento total (`TRT.PEDIDO.CONCLUIR`), a mesma que a ferramenta executa nos cenários C1, C12 e C13. A instrução 1 grava a marca com o instante da decisão, lido do relógio do banco. A instrução 2, a guarda, só admite a marca se três coisas valem nesse instante, no estado do banco dentro da transação que grava: **A**, a autorização (ACE-R09); **B**, a pré-condição de negócio; **C**, a execução ser nova. As instruções de escrita só agem com a marca admitida.

```sql
-- Abreviações deste exemplo; no batch, cada uma vai por extenso
-- (constantes INSTANTE e MARCA do ddl.mjs):
--   INSTANTE = (SELECT iniciada_em FROM sis_execucoes_em_curso WHERE execucao_id = $exec)
--   MARCA    = EXISTS (SELECT 1 FROM sis_execucoes_em_curso
--                       WHERE execucao_id = $exec AND admitida = 1)

-- 1. Marca, com o instante da decisão lido do relógio do banco. É a única
--    leitura de hora do batch: as instruções seguintes leem o valor gravado aqui.
INSERT INTO sis_execucoes_em_curso (execucao_id, operacao_codigo, iniciada_em)
  VALUES ($exec, 'TRT.PEDIDO.CONCLUIR', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

-- 2. Guarda: admite a marca só se A, B e C valem no estado da transação,
--    no instante da decisão.
UPDATE sis_execucoes_em_curso SET admitida = 1
 WHERE execucao_id = $exec
   -- A. Autorização: conta, atribuição, perfil, operação e sessão
   --    (AUTENTICACAO_E_PERMISSOES.md, seção 3.1).
   AND EXISTS (SELECT 1 FROM ace_identidades WHERE id = $conta AND bloqueada_em IS NULL)
   AND EXISTS (SELECT 1 FROM ace_atribuicoes AS a JOIN ace_identidades AS i ON i.id = $conta
                WHERE a.id = $atribuicao AND (a.pessoa_id = i.pessoa_id OR a.unidade_id = i.unidade_id))
   AND EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $atribuicao AND revogada_em IS NULL)
   AND EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $atribuicao
                AND inicio_em <= INSTANTE AND (fim_em IS NULL OR INSTANTE < fim_em))
   AND EXISTS (SELECT 1 FROM ace_atribuicoes AS a
                 JOIN ace_perfis AS p ON p.modulo_codigo = a.modulo_codigo AND p.codigo = a.perfil_codigo AND p.ativo = 1
                 JOIN ace_perfil_operacoes AS po ON po.modulo_codigo = a.modulo_codigo AND po.perfil_codigo = a.perfil_codigo
                 JOIN ace_operacoes AS o ON o.codigo = po.operacao_codigo AND o.ativa = 1
                WHERE a.id = $atribuicao AND po.operacao_codigo = 'TRT.PEDIDO.CONCLUIR')
   AND EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND identidade_id = $conta
                AND encerrada_em IS NULL AND INSTANTE < expira_em)
   -- B. Pré-condição de negócio: versão lida e estado esperado.
   AND EXISTS (SELECT 1 FROM sol_solicitacoes
                WHERE id = $id AND tipo_codigo = 'TRT' AND versao = $versao AND estado_codigo = 'PENDENTE')
   -- C. Execução nova.
   AND NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec);

-- 3. Classificação: a admissão, o instante, cada condição de A e B, com o
--    mesmo instante e no mesmo estado, e o evento anterior desta chave, se
--    houver. Não decide nenhuma instrução do batch.
SELECT m.admitida, m.iniciada_em AS instante,
       <condição de A> AS conta_ativa, …, <condição de A> AS sessao_aberta, <B> AS precondicao,
       e.operacao_codigo AS anterior_operacao, e.resultado AS anterior_resultado,
       e.ator_identidade_id AS anterior_conta, json_extract(e.detalhe_json, '$.operacao') AS anterior_pedida
  FROM sis_execucoes_em_curso AS m LEFT JOIN aud_eventos AS e ON e.execucao_id = m.execucao_id
 WHERE m.execucao_id = $exec;

-- 4. Auditoria, 5. alteração, 6. linha do tempo, 7. antes e depois (e as
--    tarefas, quando a operação cria alguma): cada instrução só age com a
--    marca admitida e grava o instante da decisão.
INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id,
                         ator_pessoa_id, perfil_codigo, sessao_id, canal, entidade_tabela, entidade_id)
  SELECT $exec, INSTANTE, 'TRT.PEDIDO.CONCLUIR', 'SUCESSO', $conta,
         (SELECT pessoa_id FROM ace_identidades WHERE id = $conta),
         (SELECT perfil_codigo FROM ace_atribuicoes WHERE id = $atribuicao),
         $sessao, 'API', 'sol_solicitacoes', $id
  WHERE MARCA;

UPDATE sol_solicitacoes
   SET estado_codigo = 'CONCLUIDO', estado_alterado_em = INSTANTE, encerrado_em = INSTANTE, versao = versao + 1
 WHERE id = $id AND MARCA;

INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, estado_anterior_codigo,
                         estado_novo_codigo, versao_solicitacao, ator_pessoa_id, execucao_id, visivel_titular)
  SELECT $id, 'TRT', 'ESTADO_ALTERADO', INSTANTE, 'PENDENTE', 'CONCLUIDO', $versao + 1,
         (SELECT pessoa_id FROM ace_identidades WHERE id = $conta), $exec, 1
  WHERE MARCA;

INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_anterior, valor_novo)
  SELECT seq, 'sol_solicitacoes', $id, 'estado_codigo', 'ALTERACAO', 'PENDENTE', 'CONCLUIDO'
    FROM aud_eventos
   WHERE execucao_id = $exec AND MARCA;

-- 8. Retira a marca, admitida ou não. Fora de um batch, a tabela fica vazia.
DELETE FROM sis_execucoes_em_curso WHERE execucao_id = $exec;
```

A ferramenta monta a guarda (instrução 2) e a classificação (instrução 3) da mesma lista de condições e com o mesmo instante (função `unidadeDeTrabalho` do [ddl.mjs](ferramentas/ddl.mjs)), para que nunca divirjam. A classificação é uma leitura dentro do batch, mas nenhuma instrução depende dela (seção 2): todas dependem só da marca admitida. Ela existe para o Worker saber, depois do batch, se a guarda admitiu e, se não admitiu, por quê, no mesmo estado e no mesmo instante que a guarda usou. A marca entra sempre, e não só quando a guarda vale, para que o instante exista antes da guarda e chegue à classificação também numa recusa.

**Relógio da decisão.** O instante da decisão vem do relógio do banco, lido uma única vez, pela instrução 1, e fica gravado em `sis_execucoes_em_curso.iniciada_em` até o fim do batch.

| Aspecto | Regra |
|---|---|
| Origem | `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`, o relógio de quem executa o banco: no SQLite local, o do sistema operacional; no D1, o do ambiente da Cloudflare que executa o banco, conferido no portão G-D1-01 (seção 12) |
| Formato e precisão | UTC, com milissegundos (`%f`), no mesmo formato de todas as colunas `_em` (CHECK `GLOB`, [MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.4); com o formato fixo, comparar o texto é comparar os instantes |
| Leitura | uma vez por batch, na instrução 1. A guarda, a classificação, as datas gravadas e o evento de uma recusa leem o valor da marca, e não o relógio; por isso usam o mesmo instante mesmo que o relógio avance durante o batch. No SQLite, `'now'` tem o mesmo valor em toda uma instrução (documentação das funções de data). O C13g roda com o relógio real: o instante fica entre as horas lidas antes e depois do batch e é o mesmo nas datas gravadas |
| Comparações | início da atribuição inclusivo (`inicio_em <= instante`); fim da atribuição exclusivo (`instante < fim_em`); expiração da sessão exclusiva (`instante < expira_em`). No instante exato do fim ou da expiração, a guarda já recusa (C13c) |
| Situações | revogação, bloqueio e sessão encerrada valem pela situação (`revogada_em IS NULL`, `bloqueada_em IS NULL`, `encerrada_em IS NULL`), não pelo horário gravado nelas (C12c) |
| Hora do Worker | `$agora`, lida uma vez por requisição, só na checagem prévia e na recusa decidida por ela (abaixo); não entra no batch de alteração (C13e) |

**De onde vem cada parâmetro.**

| Parâmetro | Origem |
|---|---|
| `$sessao` | a sessão achada pelo resumo do token do cookie, que o Worker confere ([AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md), seção 2) |
| `$conta` | `ace_sessoes.identidade_id` dessa sessão; nunca vem da página |
| `$atribuicao` | a atribuição que a checagem prévia achou para a conta e a operação |
| `$exec` | a chave de repetição (ver abaixo) |
| `$id`, `$versao` | o registro e a versão que a tela leu |

O instante da decisão não é parâmetro: a instrução 1 o lê do relógio do banco. A pessoa (`ator_pessoa_id`) e o perfil (`perfil_codigo`) gravados também não são: o batch os lê da conta e da atribuição. A conta conferida pelo servidor é a origem da ligação entre o ator e a atribuição.

Depois do batch, o Worker lê a linha da classificação (instrução 3), que traz a admissão (`admitida`) e o instante da decisão (`instante`). As linhas valem nesta ordem:

| Admitida | Classificação | Situação | Resposta |
|---|---|---|---|
| 1 | — | executou agora | SUCESSO, com o estado novo |
| 0 | alguma condição de A é falsa | sem autorização no instante da decisão | NEGADO, com o motivo da primeira condição falsa (tabela seguinte); num segundo batch, o evento `ACE.ACESSO.NEGAR`, com o instante da decisão; nada do registro é devolvido, nem o resultado de uma execução anterior com a mesma chave |
| 0 | A vale; existe evento com esta chave, da mesma conta e da mesma operação (ou a recusa dela) | repetição (por exemplo, a rede caiu e a página reenviou) | o resultado já registrado; nada é reaplicado |
| 0 | A vale; existe evento com esta chave, de outra conta ou operação | chave reaproveitada indevidamente | recusa sem revelar nada do outro evento |
| 0 | A vale; não existe evento; B é falsa | a pré-condição falhou (versão superada, estado mudou) | CONFLITO, gravado num segundo batch como evento com o mesmo `execucao_id`, resultado `CONFLITO` e o instante da decisão; uma repetição recebe a mesma resposta |

Se a guarda não admitiu e a classificação não mostra a causa, as duas divergiram, o que só um defeito explica: o Worker responde FALHA e não grava nada.

**Registro da recusa e do conflito (D-039, DN-2 e DN-3).** O segundo batch das linhas NEGADO e CONFLITO deixa uma janela: uma queda entre os dois batches perde o registro da tentativa, nunca o negócio. A decisão D-039 do repositório (16/11/2026) manda ensaiar no pacote P1 o registro dos dois casos dentro do próprio batch, numa instrução condicionada à marca não admitida. Se o segundo batch continuar necessário, o relatório do P1 documenta a janela de perda da trilha e a evidência da prova ([PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md), seção 4).

A autorização vem antes da repetição de propósito: quem perdeu a permissão não recebe nem o resultado já registrado da própria execução anterior (cenário C12e).

**Motivo da recusa.** A ordem das condições escolhe o motivo. A causa vem antes da sessão, porque revogar e bloquear também encerram as sessões (ACE-R06). Na classe PERFIL, as condições são as da tabela menos `operacao_ativa` e `titular`; na classe CONTA_INSTITUCIONAL, que não tem atribuição nem perfil, são `conta_ativa`, `operacao_ativa`, `titular` (só quando a operação altera um registro da própria conta) e `sessao_aberta`.

| Condição | Motivo (`motivo_codigo`) | O que confere |
|---|---|---|
| `conta_ativa` | CONTA_BLOQUEADA | a conta não está bloqueada na plataforma |
| `operacao_conforme` | OPERACAO_DIVERGENTE_DO_CATALOGO | a operação está em `ace_operacoes` no módulo, na natureza e na classe de autorização (`exige`) que o código usa; a divergência surgida depois da preparação também recusa no batch (ACE-R09, ADR-B009; rodada 048) |
| `atribuicao_da_conta` | ATRIBUICAO_DE_OUTRA_CONTA | a atribuição é da pessoa (ou da unidade) dona da conta; só falha por erro do Worker |
| `atribuicao_nao_revogada` | ATRIBUICAO_REVOGADA | a atribuição não foi revogada |
| `atribuicao_vigente` | ATRIBUICAO_FORA_DA_VIGENCIA | `inicio_em` ≤ instante da decisão e, se houver `fim_em`, instante da decisão < `fim_em` |
| `perfil_com_operacao` | PERFIL_SEM_OPERACAO | o perfil está ativo e inclui a operação, e a operação está ativa |
| `escopo` | FORA_DO_ESCOPO | o recurso está no escopo da atribuição, quando o contrato do módulo tem escopo (na grade, GH-R07) |
| `operacao_ativa` | OPERACAO_INATIVA | a operação está ativa (na classe PERFIL, isso já está em `perfil_com_operacao`) |
| `titular` | FORA_DO_ESCOPO | o registro alterado é da conta, como na correção da colação (`sol_solicitacoes.identidade_id = $conta`) |
| `sessao_aberta` | SESSAO_INVALIDA | a sessão é da conta, não foi encerrada e o instante da decisão é anterior a `expira_em` |

O evento de recusa leva o motivo e, no detalhe, a operação pedida, a chave pedida e as condições falsas, sem dado pessoal além do ator (AUD-R01). O `ocorrido_em` dele é o instante da decisão que a classificação devolveu, o mesmo que a guarda usou (C13a a C13c). Se a chave pedida ainda não tem evento, a recusa fica nela, e uma repetição recebe a mesma recusa. Se já tem (repetição depois da revogação), a recusa vai numa chave nova, que aponta a pedida.

**Por que a autorização entra na guarda (achado B-01).** Na versão auditada (commit `0bfa1b9`), a marca só lia a pré-condição de negócio, e a permissão era conferida pelo Worker antes de montar o batch. Uma revogação confirmada entre essa conferência e o batch não impedia a escrita: o pedido ainda pendente, na versão esperada, era concluído (achado B-01 da auditoria independente do pacote P0, PR #15). Desde a entrega `a5e58d5` (mandato 01 da P0), a autorização faz parte da pergunta da guarda, respondida no estado da transação que grava. A ferramenta reproduz o defeito com o molde antigo (C12d) e mostra o molde novo recusando no mesmo estado (C12c), com o controle positivo ao lado (C12a). Os casos de revogação confirmada pela operação, repetição, vigência, sessão, bloqueio, perfil, outra conta, escopo e tarefas são C12b e C12e a C12l; o do aluno, C3c.

**Por que o instante vem do banco (resíduo do B-01).** Na entrega `a5e58d5`, a guarda já lia a autorização no estado da transação, mas comparava `fim_em` e `expira_em` com `$agora`, a hora que o Worker capturou antes do batch, e os cenários de vigência e de sessão (C12f, C12g) começavam já vencidos. Uma atribuição ou uma sessão que vencesse entre a checagem prévia e a escrita não impedia a escrita; é o resíduo apontado pela reauditoria da P0, que a ferramenta reproduz com o molde daquela entrega (C13h). Agora a vigência e a sessão são comparadas com o instante da decisão, lido do relógio do banco dentro do batch que grava, e o mesmo instante decide, classifica e é registrado. Cenários: C13a (a atribuição vence entre a checagem prévia e a decisão), C13b (a sessão expira entre as duas, também no envio do aluno), C13c (no instante exato do fim e da expiração, a guarda recusa), C13d (controle positivo no limite, que conclui uma vez), C13e (os cinco caminhos de escrita da ferramenta leem a hora só na instrução 1), C13f (a marca sai no fim de todo batch e também no rollback), C13g (relógio real do SQLite) e C13h (o controle).

**Por que a marca existe.** A primeira versão desta proposta usava o próprio evento de auditoria como marca: a instrução 1 gravava o evento só se a pré-condição valia, e as seguintes agiam se o evento com aquele `execucao_id` existia. O cenário C1c da ferramenta mostrou o defeito: numa repetição com o mesmo `execucao_id`, a instrução 1 não grava nada, mas as seguintes encontram o evento da primeira execução e reaplicam a alteração; o pedido chegou à versão 3, com a linha do tempo duplicada. A marca separa a pergunta "esta execução já aconteceu?" das outras ("quem pede está autorizado agora?" e "a pré-condição vale?"); tudo é respondido uma vez, pela guarda, e a marca só existe durante o batch. A ferramenta confere os quatro casos (C1a a C1d) e que nenhuma marca sobra.

**De onde vem o `execucao_id`.** É um UUID por ação da pessoa. Quando a ação pode ser repetida pela rede (enviar pedido, concluir, salvar), a página sorteia a chave e a reenvia igual na repetição; o Worker confere o formato e o dono (tabela acima). Nas rotinas do sistema, o Worker gera a chave.

**Checagem prévia e recusa antes do batch.** O Worker continua conferindo a permissão antes de montar o batch, com as mesmas condições e com a hora dele, `$agora` ([AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md), seção 3). Essa checagem prévia serve para responder logo, sem gastar escrita, e para achar a atribuição; ela não autoriza a escrita, que só a guarda admite. Se um prazo vence entre as duas, a checagem passa e a guarda recusa (C13a, C13b); se os relógios divergem, a checagem pode recusar antes, mas nunca admitir no lugar da guarda. Recusa por validação (RECUSADO) ou pela checagem prévia (NEGADO) não chega ao batch de alteração: o Worker grava só o evento de auditoria, num batch próprio, com o motivo (`motivo_codigo`) e com a hora em que decidiu, a dele. A recusa dentro do batch é registrada do mesmo jeito, com o instante da decisão da guarda. Nos dois casos, a hora registrada é a que decidiu; a ordem entre os eventos é a de `seq` (seção 7.1). O que o Worker confere e o que o banco confere, e quando cada condição vale, está na seção 3.1 do [AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md).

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

Quando o invariante envolve duas tabelas, o índice único não alcança. Exemplo: um pedido de colação ativo por conta e colação (COL-R04). O estado está em `sol_solicitacoes` e a colação em `col_pedidos`. A guarda (instrução 2) da unidade de trabalho leva, além da autorização da classe CONTA_INSTITUCIONAL ([AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md), seção 3.1), a condição de pedido ativo; a marca já entrou, com o instante da decisão, na instrução 1 (`INSTANTE` é a abreviação da seção 3):

```sql
UPDATE sis_execucoes_em_curso SET admitida = 1
 WHERE execucao_id = $exec
   AND EXISTS (SELECT 1 FROM ace_identidades WHERE id = $conta AND bloqueada_em IS NULL)
   AND EXISTS (SELECT 1 FROM ace_operacoes WHERE codigo = 'COL.PEDIDO.ENVIAR' AND ativa = 1)
   AND EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND identidade_id = $conta
                AND encerrada_em IS NULL AND INSTANTE < expira_em)
   AND NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec)
   AND NOT EXISTS (
     SELECT 1 FROM sol_solicitacoes AS s
       JOIN col_pedidos AS c ON c.solicitacao_id = s.id
       JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
      WHERE s.identidade_id = $conta AND c.colacao_periodo_id = $colacao AND e.classe = 'ABERTA');
```

É segura contra concorrência porque o D1 executa um batch de cada vez no mesmo banco: dois envios simultâneos da mesma conta são serializados, e o segundo encontra o primeiro. Se já existe pedido ativo, o Worker transforma o envio em correção (COL-R04), como o legado.

## 5. Número de protocolo sem RETURNING

A documentação do D1 não declara `RETURNING`. O número é gerado dentro do batch, depois da guarda, lendo o contador incrementado; como todas as instruções de escrita da unidade de trabalho, cada uma depende da marca admitida:

```sql
INSERT INTO sol_sequencias_protocolo (tipo_codigo, periodo_chave, ultimo_numero)
  SELECT 'COL', $colacao, 0
   WHERE EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec AND admitida = 1)
  ON CONFLICT (tipo_codigo, periodo_chave) DO NOTHING;
UPDATE sol_sequencias_protocolo SET ultimo_numero = ultimo_numero + 1
 WHERE tipo_codigo = 'COL' AND periodo_chave = $colacao
   AND EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec AND admitida = 1);
INSERT INTO sol_solicitacoes (id, tipo_codigo, protocolo, chave_envio, …)
  SELECT $id, 'COL', t.prefixo_protocolo || '-' || s.periodo_chave || '-' || substr('00000' || s.ultimo_numero, -5),
         $chave_envio, …
    FROM sol_sequencias_protocolo AS s JOIN sol_tipos AS t ON t.codigo = s.tipo_codigo
   WHERE s.tipo_codigo = 'COL' AND s.periodo_chave = $colacao
     AND EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec AND admitida = 1);
```

Depois do batch, o Worker lê o protocolo pelo `id` que ele mesmo gerou. A ferramenta confere (C3a) que dois recebimentos geram `PCG-20271-00001` e `PCG-20271-00002`; (C3b) que reenviar com a mesma chave de envio é recusado sem consumir número, porque a unicidade de `chave_envio` desfaz o batch inteiro, inclusive a marca que a guarda já tinha admitido; (C3c) que um envio com a sessão do aluno já encerrada é recusado dentro do batch, sem pedido e sem número consumido; e (C13b) que o mesmo vale quando a sessão expira entre a checagem prévia e a decisão. No uso real, a repetição nem chega a esse ponto: a guarda vê a execução anterior e o Worker devolve o protocolo já emitido (SOL-R03). Número nunca é reaproveitado. Só a colação tem prefixo hoje (`PCG`); os demais tipos dependem de DP-05.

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
| Quando | `ocorrido_em` (nas operações da unidade de trabalho, o instante da decisão, do relógio do banco; nas recusas antes do batch, a hora do Worker que decidiu, seção 3), `seq` (ordem) |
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
| Registro de navegação (telas, ajuda, aparência, ocorrência e contagem de buscas) | `aud_navegacao`, sem selo | 30 dias contados de `recebido_em`, a chegada ao servidor (DP-10, D-045); expurgo próprio, `AUD.NAVEGACAO.EXPURGAR` (migration 0043) |
| Diagnóstico técnico (pilhas de erro, tempos) | logs do Worker, fora do banco | o do serviço de logs |
| Informação sensível | em nenhum dos registros acima | — |

**DP-21 (D-045).** `aud_alteracoes` guarda sempre a identificação técnica do registro e do ator, o horário, o campo e a operação. Antes e depois só são gravados para campo estruturado habilitado; os demais ficam com `valor_omitido = 1` e os valores NULL. A política de cada coluna é gerada do DDL anotado (`ddl.mjs campos`, arquivo `worker/banco/campos.mjs`, conferido pelo `ddl.mjs conferir`):

| Política | Colunas | Antes e depois |
|---|---|---|
| `COPIA` | N0 e N1 estruturadas (estado, códigos, datas, ids técnicos, versão) | gravados |
| `OMITE_IDENTIFICACAO` | nome, Nº USP e e-mail do aluno ou da pessoa, o sujeito e o e-mail do login, os destinatários e a conta de execução do adaptador | omitidos |
| `OMITE_N2` | dado pessoal N2 | omitidos até a DP-11 fixar lista e prazo |
| `OMITE_N3`, `OMITE_N4` | dado sensível e segredo | omitidos |
| `OMITE_TEXTO_LIVRE` | observação, motivo, justificativa, descrição, texto, assunto, corpo | só a marca da alteração, inclusive nas observações de Habilitações (substitui a decisão de 22/10/2026, AUD-R05) |

A unidade de trabalho recusa ao montar a alteração de coluna sem política e grava NULL no antes e no depois de toda coluna que não é `COPIA`, mesmo quando a instrução do módulo passa o valor. Os termos de busca nunca são gravados (DP-10): a busca registra a forma do termo (número USP, e-mail ou nome), a quantidade de resultados e o limite.

**DP-10 (D-045), como o P3 implementou.** `POST /api/navegacao` aceita até 50 eventos por chamada, só com módulo, código, tela, instante da página e detalhe com chaves fechadas (`resultados`, `largura`, `aparencia`); o resto (termo, URL, parâmetros, token, e-mail) é descartado e contado na resposta. A sessão e a conta vêm do cookie e são conferidas na mesma instrução. A abertura da ficha (`PES.PESSOA.ABRIR`) e a busca (`PES.PESSOA.BUSCAR`) são operações de leitura com evento em `aud_eventos`, na trilha administrativa, com o id técnico da pessoa e sem termo. O expurgo, na rotina diária, apaga a navegação com `recebido_em` de mais de 30 dias (no instante exato dos 30 dias, a linha ainda fica) e grava só a quantidade apagada no evento.

### 7.3 Selo encadeado e âncora

O legado sela cada evento com `seq` e um hash SHA-256 encadeado. A proposta mantém a ideia, mas fora do caminho da operação, para não alongar o batch:

1. Uma rotina agendada (`AUD.SELO.GERAR`) sela em ordem os eventos ainda sem selo: `hash = SHA-256(formato canônico do evento + hash_alteracoes + hash_anterior)`, com `hash_anterior` de 64 zeros no primeiro. O resumo das alterações é calculado antes de qualquer expurgo, para que o expurgo não quebre a corrente. O formato canônico é versionado (`aud-selo/1`).
2. Outra rotina (`AUD.ANCORA.CRIAR`) copia periodicamente o hash mais recente para fora do banco, por uma tarefa do adaptador (`aud_ancoras`). Uma restauração do banco ou uma edição direta que reescreva eventos fica visível ao conferir a corrente contra as âncoras (`AUD.SELO.CONFERIR`).
3. Adotar o selo e a âncora é a decisão DP-09, aprovada na D-045: selo SHA-256 encadeado em ordem de evento, formato versionado, e exportação diária da última sequência selada e do hash para planilha institucional de edição restrita, fora do D1.

**Como o P3 implementou.** A rotina de 5 em 5 minutos sela até 20 lotes de eventos sem selo, em ordem de `seq`; duas rodadas ao mesmo tempo gravam uma corrente só (a outra é CONFLITO `SELO_CONCORRENTE`). A corrente é refeita fora do Worker no teste, pelo mesmo formato `aud-selo/1`, e confere. A rotina diária cria a âncora do último evento selado e a tarefa `AUD.ANCORA.EXPORTAR`; repetir no mesmo `seq` não cria outra âncora nem outra linha na planilha, e uma linha com outro hash no mesmo `seq` é `ANCORA_DIVERGENTE` no adaptador, sem sobrescrever. `AUD.SELO.CONFERIR` acusa o evento alterado depois do selo (o teste derruba o gatilho de só acréscimo para simular o acesso direto) e devolve `INALCANCADA` para a âncora que um banco restaurado de antes já não alcança, conferindo as anteriores. A restauração real pelo Time Travel e a planilha de teste ficam para o roteiro de homologação (H-35 a H-37).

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
| A guarda e a classificação leem o estado do próprio batch; o `UPDATE` da guarda informa 0 ou 1 linha e o `SELECT` da classificação devolve a linha | portão G-D1-01 (pacote P1), com os cenários C1, C12 e C13 |
| De onde vem o `'now'` do D1, com que resolução, se ele tem o mesmo valor em toda uma instrução e se pode recuar entre batches; quanto a hora do Worker difere da do banco | portão G-D1-01 (pacote P1), com C13g e uma medição no D1 local e num D1 remoto descartável |
| Uma migration que falha no meio deixa o banco como estava; `defer_foreign_keys` vale dentro dela | portão G-D1-02 (pacote P1) |
| O D1 aceita índice parcial, coluna gerada, visão, gatilho, `ON CONFLICT`, `typeof`, `json_valid` | ensaio do pacote P1 ([MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.12) |
| Latência de um batch real e quantas linhas lidas cada consulta frequente custa | medição do pacote P1, com `meta.rows_read` |
| Tamanho real em 10 anos com o DDL proposto | medição do pacote P1 |
| Comportamento da exportação, do Time Travel e da restauração | ensaio do pacote P1 em banco descartável |
