# Autenticação e permissões

> **Estado: PROPOSTO (rodada 1, 12/11/2026; seções 1, 3, 3.1, 5 e 8 revistas em 15/11/2026 pelo mandato 01 da P0, achado B-01, e de novo pelo mandato 02 da P0: vigência e sessão no instante da decisão, pelo relógio do banco; seções 2, 3.1, 4, 6 e 8 atualizadas em 17/11/2026 pelo mandato 09, com a D-045 e a implementação local do P3; seções 1, 2, 2.1, 3, 3.1, 5 e 6 e a nova 2.2 em 22/11/2026 pelo mandato 12, com a D-048: contas Gmail admitidas).** O login, a sessão e a autorização por operação estão implementados e testados no D1 local (pacote P3, [ensaios/P3.md](ensaios/P3.md)); a homologação com identidade Google de teste segue o [roteiro](ensaios/P3_HOMOLOGACAO.md). Este documento descreve o modelo que o banco prevê para o contrato já decidido pelo responsável (decisão D-013 do repositório: login Google, validação no backend, lista de acesso no D1) e as tabelas do módulo `ace` ([04_ace.sql](ddl/proposta/04_ace.sql)). Entregável 15 do mandato.

## 1. Contrato

| Item do mandato (seção 10) | Como o modelo atende | Regra |
|---|---|---|
| 1. Login com Google | a página obtém o token de identidade do Google; não existe senha da plataforma | ACE-R08 |
| 2. Validação da identidade no backend | o Worker confere o token e abre a sessão; a página nunca diz quem é | ACE-R01 |
| 3. Consulta a usuários e e-mails autorizados no D1 | `ace_identidades` liga a conta à pessoa; `pes_emails` diz de quem é cada endereço; `ace_admissoes` diz que conta Gmail a equipe admitiu (D-048, seção 2.2); `ace_atribuicoes` é a lista de acesso | ACE-R03, ACE-R07 |
| 4. Perfis e permissões | `ace_perfis` por módulo e `ace_perfil_operacoes` | ACE-R03 |
| 5. Autorização por módulo, recurso e operação | toda chamada é uma operação de `ace_operacoes`; o recurso é conferido pelo módulo (seção 4) | ACE-R05 |
| 6. Revogação administrativa | `ACE.ATRIBUICAO.REVOGAR` e `ACE.IDENTIDADE.BLOQUEAR` encerram as sessões no mesmo batch; toda escrita confere a autorização de novo, dentro do próprio batch (seção 3.1) | ACE-R06, ACE-R09 |

Proibido pelo mandato e pela proposta: sistema próprio de senhas, e esconder menu como mecanismo de segurança. O menu escondido é conveniência; quem decide é o Worker em cada operação.

## 2. Entrar

```mermaid
sequenceDiagram
  participant N as Navegador
  participant W as Worker
  participant D as D1
  N->>N: login Google (token de identidade)
  N->>W: ACE.SESSAO.INICIAR (token)
  W->>W: confere assinatura, emissor, público, validade, e-mail verificado e domínio
  W->>D: busca ace_identidades por (provedor, sujeito)
  alt conta nova
    W->>D: cria identidade; vincula à pessoa se o e-mail verificado é de exatamente uma pessoa
  end
  W->>D: cria ace_sessoes com o SHA-256 do token da sessão
  W-->>N: cookie HttpOnly com o token aleatório
```

1. **Token conferido no Worker.** Assinatura pelas chaves públicas do Google, emissor, público igual ao cliente OAuth da plataforma, validade e `email_verified`. Depois, e separada da conferência, a política de entrada (mandato 12): domínio hospedado (`hd`) igual a um dos domínios institucionais configurados (rota Workspace) ou, sem `hd`, conta `@gmail.com` admitida pela equipe (rota Gmail, D-048, seção 2.2). As demais são recusadas (ACE-R02).
2. **A conta é o sujeito, não o e-mail.** `ace_identidades` é única por `(provedor, sujeito)`. Se a pessoa trocar de e-mail, a conta continua a mesma; o e-mail do último login fica em `email_login`.
3. **Vinculação à pessoa** (ACE-R07). Automática só quando o e-mail verificado é exatamente um endereço de `pes_emails` (que é único por definição, DP-23). Senão a identidade fica PENDENTE, e a equipe vincula pela tela (`ACE.IDENTIDADE.VINCULAR`). Conta de setor é vinculada a uma unidade, não a uma pessoa (DP-02).
4. **Sessão.** Token aleatório no cookie (HttpOnly, Secure, SameSite), e só o SHA-256 dele em `ace_sessoes.token_hash` (classe N4: o segredo nunca entra no banco). Expiração absoluta em `expira_em`; `ultimo_uso_em` é gravado no máximo a cada poucos minutos, para não gastar escrita a cada requisição. Os prazos (por exemplo, menor para a equipe do que para o aluno) ficam a decidir no pacote P3.
5. **Sair.** `ACE.SESSAO.ENCERRAR` encerra a sessão; expiração, revogação e bloqueio também encerram, com o motivo registrado.

Os dois portais (aluno e servidores) são publicados em endereços separados (D-012, D-014); cada um tem o seu cookie, e o mesmo modelo de sessão serve aos dois, nas duas rotas de entrada.

### 2.1 Como o P3 implementou (17/11/2026)

| Item | Implementação | Onde |
|---|---|---|
| Conferência do token | RS256 pela WebCrypto do Worker, sem biblioteca; chaves públicas do Google em cache pelo `max-age` e buscadas de novo, no máximo uma vez por minuto, quando chega um `kid` desconhecido. Ordem: forma, assinatura, emissor, público (`GOOGLE_CLIENTES`), validade (margem de 60 s) e `email_verified` (`verificar`) | `worker/banco/google.mjs` |
| Política de entrada (mandato 12) | separada da conferência (`politicaDeEntrada`, `rotaDeEntrada`): com `hd`, ele tem de estar em `DOMINIOS_PERMITIDOS` e o e-mail terminar no mesmo domínio (rota WORKSPACE); sem `hd`, só `@gmail.com`, e só com `CONTAS_GMAIL=ADMITIDAS` (rota GMAIL); o resto é `DOMINIO_NAO_PERMITIDO`. Configuração ambígua (valor desconhecido em `CONTAS_GMAIL`, `gmail.com` em `DOMINIOS_PERMITIDOS`) recusa todo login com `CONFIGURACAO_INVALIDA` | `worker/banco/google.mjs`, `api.mjs` |
| Recusa da entrada | token assinado pelo Google e recusado (outro cliente, outro emissor, vencido, e-mail não verificado, outro domínio) vira uma linha em `ace_entradas_recusadas` (migration 0041), só com o motivo, o portal e o domínio; token forjado, malformado ou de chave desconhecida não chega ao banco. Conta existente e bloqueada é NEGADA com evento `ACE.ACESSO.NEGAR`. Gmail sem admissão e sem conta é NEGADO com `CONTA_NAO_ADMITIDA`, sem conta, sessão nem evento (não há ator), e fica em `ace_entradas_recusadas` como `DOMINIO_NAO_PERMITIDO` com o domínio vazio, porque a 0041 só aceita aqueles cinco motivos e não pode mudar. **Leitura (mandato 13, P3-M12-N-02):** `DOMINIO_NAO_PERMITIDO` não é uma contagem de erros de domínio. Com `dominio_hospedado` preenchido, é conta Workspace de domínio fora da lista (ou e-mail que não é do próprio `hd`); com `dominio_hospedado` NULL, junta três causas que o banco não separa: Gmail sem admissão (`CONTA_NAO_ADMITIDA` na resposta), Gmail com a rota fechada (`CONTAS_GMAIL` ausente ou `RECUSADAS`) e conta Google sem `hd` de outro provedor de e-mail. Nenhuma linha guarda o e-mail. Separar as causas exigiria uma migration nova que recriasse a tabela com o CHECK ampliado e copiasse as linhas como estão (as antigas não podem ser reclassificadas); não é proposta neste mandato | `api.mjs`, `modulos/ace.mjs` |
| Identidade | `(provedor, sujeito)`; o e-mail do login é atualizado a cada entrada | `ACE.SESSAO.INICIAR` |
| Vinculação (ACE-R07) | Workspace: AUTOMATICA quando o e-mail verificado é de exatamente uma pessoa; senão PENDENTE, e o login seguinte tenta de novo. Gmail: nunca pelo e-mail; MANUAL desde o primeiro acesso, à pessoa ou à unidade da admissão. MANUAL pela equipe (`ACE.IDENTIDADE.VINCULAR`), à pessoa ou à unidade (conta de setor). Só a conta MANUAL usa operações de PERFIL (seção 3) | `modulos/ace.mjs` |
| Cookie | `__Host-gradip_sessao`, `Path=/`, `HttpOnly`, `Secure`, `SameSite=Strict`, `Max-Age` igual ao prazo; token de 32 bytes aleatórios em base64url; o banco guarda o SHA-256 | `worker/banco/sessao.mjs` |
| Requisição forjada | origem em `ORIGENS` (que também diz o portal), cabeçalho `X-Gradip-Requisicao: 1` e corpo `application/json`; CORS só para as origens configuradas | `sessao.mjs` |
| Extensão GRADIP Bridge | origem com identificador fixo, aceita só no portal da equipe da base real e só nas rotas de leitura de `shared/bridge.mjs`; login, saída e qualquer outra operação são recusados | `laboratorio/trt-demo/worker.mjs` |
| Portal | `ace_sessoes.portal` (0041); a sessão apresentada no outro portal é recusada (`PORTAL_DIVERGENTE`) | `api.mjs` |
| Prazos | por ambiente: `SESSAO_EQUIPE_MINUTOS`, `SESSAO_ALUNO_MINUTOS`, `SESSAO_ULTIMO_USO_MINUTOS`, de 5 a 1440. Equipe 480 min e aluno 720 min, absolutos, sem prolongar a sessão (D-046); o último uso a cada 5 min continua proposta. Valem igual para as duas rotas | `wrangler.banco.jsonc` |
| Encerramento | saída (`SAIDA`), revogação e bloqueio (`REVOGACAO`, no mesmo batch) e a rotina de 5 em 5 minutos (`ACE.SESSOES.EXPIRAR`, motivo `EXPIRACAO`); a guarda já recusa a sessão vencida pelo instante, antes da rotina | `modulos/ace.mjs`, `rotinas.mjs` |

O Cloudflare Access para o portal da equipe continua opcional e não foi implementado.

### 2.2 Contas Gmail admitidas (mandato 12, D-048)

A D-048 (decisão do responsável) permite contas Gmail pessoais nos portais, desde que admitidas pelo GRADIP. O resto desta seção é a implementação proposta pelo autor (mandato 12), para auditoria.

- **Admissão antes da conta.** A equipe só conhece o e-mail. `ACE.ADMISSAO.CONCEDER` (PERFIL, Gestor de acessos) grava em `ace_admissoes` (migration 0046) o e-mail `@gmail.com`, em minúsculas e como o Google o devolve (pontos e `+` não são normalizados), e a pessoa ou a unidade a que a conta vai ficar vinculada. Uma admissão vigente por e-mail; não se admite e-mail que já tem conta (`CONTA_JA_EXISTE`): para ela, vale o ciclo da conta.
- **Primeiro acesso fixa o sujeito.** No primeiro login válido sem `hd` com aquele e-mail, o batch do `ACE.SESSAO.INICIAR` confere de novo a admissão (livre e não revogada, no estado da transação), cria a conta já vinculada (MANUAL) à pessoa ou à unidade da admissão, grava nela o id da conta (`identidade_id`, `consumida_em`) e abre a sessão. Se a admissão foi revogada ou usada entre a checagem prévia e o batch, nada é gravado (`CONTA_NAO_ADMITIDA`).
- **Depois, vale o sujeito.** A conta é `(GOOGLE, sub)`. Outro sujeito com o mesmo e-mail não usa a admissão já usada; o mesmo sujeito com outro e-mail continua na mesma conta, e uma admissão livre do outro e-mail não muda o vínculo dela. O e-mail em `pes_emails` nunca vincula uma conta Gmail, e incluir um Gmail nos contatos de uma pessoa privilegiada não faz entrar ninguém.
- **Revogação.** `ACE.ADMISSAO.REVOGAR` grava a revogação com o motivo; se a conta já entrou, bloqueia a conta e encerra as sessões no mesmo batch (motivo `BLOQUEIO`), e a escrita seguinte dela é negada na guarda. Readmitir uma conta que já entrou é desbloqueá-la (`ACE.IDENTIDADE.BLOQUEAR` com `bloquear: false`). Uma admissão revogada não volta.
- **Incorporação de cadastro (DP-26).** A admissão ainda não usada passa para o cadastro que fica, como os outros vínculos.
- **Nada vem do projeto OAuth.** O Worker não sabe quem é dono do cliente OAuth, nem lê os usuários de teste do Google: o projeto em modo Externo e Teste só decide quem consegue obter um token, e o token sozinho não abre o portal. Quem não tem admissão nem conta Workspace permitida é recusado.

**Estados de uma conta Gmail.**

| Estado | Onde se vê | Entra? | O que pode |
|---|---|---|---|
| desconhecido | nenhuma admissão vigente para o e-mail e nenhuma conta do sujeito | não (`CONTA_NAO_ADMITIDA`, sem conta) | nada |
| pendente | `ace_admissoes` vigente com `identidade_id` NULL | sim, no primeiro login, que muda o estado | — |
| admitido e vinculado | conta com `vinculacao = 'MANUAL'`, apontada por `ace_admissoes.identidade_id` | sim | as operações da própria conta (CONTA_INSTITUCIONAL) e as de PERFIL atribuídas à pessoa; conta de setor só lê (DP-02) |
| bloqueado | `ace_identidades.bloqueada_em` (bloqueio ou admissão revogada) | não (`CONTA_BLOQUEADA`, com evento) | nada; a sessão aberta é encerrada |

Os estados da conta Workspace continuam os da seção 2.1: PENDENTE, AUTOMATICA (pelo e-mail institucional), MANUAL (pela equipe) e bloqueada.

## 3. Autorizar cada operação

Toda chamada da API declara a sua operação. Antes de tudo, o Worker confere que o módulo da operação está habilitado no ambiente ([ARQUITETURA.md](ARQUITETURA.md), seção 7) e que a operação está ativa no catálogo. Depois decide pela coluna `ace_operacoes.exige`:

| `exige` | Quantas operações | Quem passa | Exemplo |
|---|---|---|---|
| PUBLICO | 2 | qualquer um, sem sessão; só leitura ou acesso | `GH.GRADE.CONSULTAR` (grade pública), `ACE.SESSAO.INICIAR` |
| CONTA_INSTITUCIONAL | 16 | qualquer sessão válida de conta admitida por uma das rotas (Workspace permitido ou Gmail admitido, seção 2.2), inclusive de conta ainda sem pessoa vinculada; a operação só alcança os dados da própria conta ou pessoa. O nome do código ficou (não se renomeia catálogo por terminologia): "institucional" quer dizer admitida pela instituição, não do domínio dela | `COL.PEDIDO.ENVIAR`, `SOL.PROPRIAS.CONSULTAR`, `PES.PROPRIO.CONSULTAR` |
| PERFIL | 100 | conta com vínculo confirmado pela equipe (MANUAL) e pessoa com atribuição vigente cujo perfil inclui a operação | `TRT.PEDIDO.CONCLUIR`, `PES.PESSOA.BUSCAR` |
| SISTEMA | 8 | só rotinas agendadas do Worker e o adaptador autenticado | `INT.TAREFA.RESERVAR`, `AUD.SELO.GERAR` |

Contagens da proposta conferidas em 15/11/2026: 126 operações (125 ativas) em 17 módulos, 30 perfis, 131 permissões de perfil. A 0046 acrescenta duas operações de PERFIL (`ACE.ADMISSAO.CONCEDER`, `ACE.ADMISSAO.REVOGAR`) ao Gestor de acessos.

**Vínculo confirmado (mandato 12, recomendação do autor).** Toda operação de PERFIL exige, na checagem prévia e na guarda, conta com `vinculacao = 'MANUAL'` (`VINCULO_NAO_CONFIRMADO`). A conta vinculada sozinha pelo e-mail (AUTOMATICA, ACE-R07) continua com as operações da própria conta, mas não usa as atribuições da pessoa até a equipe confirmar o vínculo. Assim, incluir um e-mail nos contatos de uma pessoa (`PES.EMAIL.SALVAR`, outro perfil) não dá a ninguém os perfis dela. As contas atuais da homologação já são MANUAL.

A checagem prévia de PERFIL é uma consulta, coberta pelo índice `ace_atribuicoes_vigente_pessoa`. Ela responde logo e acha a atribuição que a escrita vai usar, mas não autoriza a escrita: numa operação de alteração, as mesmas condições são conferidas de novo dentro do batch que grava (seção 3.1). Na consulta abaixo, `:agora` é a hora do Worker, lida uma vez por requisição; a guarda da escrita compara as mesmas datas com o instante da decisão, lido do relógio do banco.

```sql
SELECT 1
FROM ace_atribuicoes a
JOIN ace_perfis p ON p.modulo_codigo = a.modulo_codigo AND p.codigo = a.perfil_codigo AND p.ativo = 1
JOIN ace_perfil_operacoes po ON po.modulo_codigo = a.modulo_codigo AND po.perfil_codigo = a.perfil_codigo
JOIN ace_operacoes o ON o.codigo = po.operacao_codigo AND o.ativa = 1
WHERE a.pessoa_id = :pessoa
  AND po.operacao_codigo = :operacao
  AND a.revogada_em IS NULL
  AND a.inicio_em <= :agora
  AND (a.fim_em IS NULL OR a.fim_em > :agora)
LIMIT 1;
```

- **Perfil de um módulo pode incluir operação de outro**, quando a tela de um módulo executa operação de outro. Na proposta há três casos: o administrador de Pessoas decide a fila de identificação de `sol`; os perfis de Diplomas abrem os pedidos de colação; o administrador da Estrutura Curricular envia a estrutura para a grade.
- **Recusa é auditada.** Sessão inválida, conta sem atribuição ou perfil sem a operação geram `ACE.ACESSO.NEGAR` com a operação pedida, sem dado pessoal além do ator (AUD-R01, INTEGRIDADE, seção 7.1). A recusa dentro do batch da escrita gera o mesmo evento, com o motivo da condição falsa (seção 3.1).
- **Leitura de dado de outra pessoa é auditada.** Operação com `le_dado_restrito = 1` (21 na proposta) sempre grava evento, mesmo sendo leitura.
- **Sem cache longo.** O legado guarda as permissões em cache por 60 segundos. Na plataforma, a consulta acima custa poucas linhas lidas; a recomendação é não usar cache no começo e medir no pacote P3. Um cache, se um dia existir, só pode servir à checagem prévia: a escrita confere a autorização no estado da transação (seção 3.1), e por isso nenhum cache faz uma revogação confirmada ser ignorada numa escrita.

### 3.1 Autorização dentro da escrita (ACE-R09)

A checagem prévia acontece antes do batch e pode ficar velha: entre ela e o batch, outra requisição pode revogar a atribuição, encerrar a sessão ou bloquear a conta. Por isso, numa operação de alteração, a guarda da unidade de trabalho só admite a marca se a autorização vale **no estado da transação que grava e no instante da decisão**, lido do relógio do banco no próprio batch ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3). Sem a marca admitida, nada do batch é gravado. A checagem prévia continua útil para responder logo, sem gastar escrita, e para achar a atribuição, mas nunca admite uma escrita.

**O que a guarda confere, por classe de operação.**

| `exige` | Na transação que grava | Recurso e titularidade |
|---|---|---|
| PERFIL | conta não bloqueada; vínculo da conta confirmado (MANUAL); atribuição da pessoa (ou unidade) dona da conta, não revogada e vigente no instante da decisão; perfil ativo que inclui a operação; operação ativa; sessão da conta aberta e não expirada no instante da decisão | o escopo do contrato do módulo, quando a operação tem (seção 4); na grade, `gh_escopos_edicao` para a SECRETARIA, e qualquer aba para o ADMINISTRADOR (GH-R07) |
| CONTA_INSTITUCIONAL | conta não bloqueada; operação ativa; sessão da conta aberta e não expirada no instante da decisão | criação: o registro nasce com `identidade_id = $conta`; alteração do próprio registro: o registro é da conta (`sol_solicitacoes.identidade_id = $conta`), como na correção da colação |
| SISTEMA, adaptador | cliente ativo (`int_clientes.ativo = 1`) e com o tipo da tarefa em `int_cliente_tipos`; operação ativa | só a tarefa reservada por ele, na versão da reserva, com o instante da decisão antes de `reservada_ate` ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 3) |
| SISTEMA, rotina agendada ou reação | operação ativa; na reação, a execução que a provocou existe (`causa_execucao_id`) | a pré-condição da própria rotina |
| PUBLICO | não escreve: o catálogo só admite leitura ou acesso nessa classe (CHECK em `ace_operacoes`) | — |

**Conta de setor (DP-02, D-045).** Toda operação de escrita das classes PERFIL e CONTA_INSTITUCIONAL tem na guarda a condição `conta_pessoal`: a conta vinculada a uma unidade (`ace_identidades.unidade_id`) é recusada com `CONTA_DE_SETOR`, mesmo com atribuição de escrita dada por engano, e a recusa fica em `aud_eventos`. A condição é conferida também no batch, e vale se a conta virar de setor depois da checagem prévia. A leitura dela fica no escopo da unidade (seção 4). Os prazos de sessão são parâmetros do ambiente (seção 2.1).

**Quando cada condição é avaliada.**

| Condição | Tipo | Como é avaliada |
|---|---|---|
| revogação (`revogada_em`), bloqueio (`bloqueada_em`), sessão encerrada (`encerrada_em`), perfil e operação ativos, escopo | situação | pela existência do registro no estado da transação: uma revogação confirmada antes do batch recusa a escrita, qualquer que seja o horário gravado nela |
| início e fim da atribuição (`inicio_em`, `fim_em`), expiração da sessão (`expira_em`) e, no adaptador, fim da reserva (`reservada_ate`) | instante | comparados com o instante da decisão: início inclusivo (`inicio_em <= instante`); fim e expiração exclusivos (`instante < fim_em`, `instante < expira_em`, `instante < reservada_ate`). No instante exato do fim ou da expiração, já não vale |

**Relógio.** O instante da decisão é lido do relógio do banco uma única vez, pela primeira instrução do batch da escrita, em UTC e com milissegundos (`strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`), e fica na marca até o fim do batch. A guarda, a classificação, as datas que o batch grava (`ocorrido_em`, `estado_alterado_em`) e o evento de uma recusa usam esse mesmo valor: a data comparada, a data que classifica e a data gravada são uma só. A origem e a precisão estão na seção 3 do [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md); como o D1 fornece esse relógio é pergunta do portão G-D1-01. A hora do Worker (`$agora`) só serve à checagem prévia e à recusa decidida por ela. Os prazos (`inicio_em`, `fim_em`, `expira_em`) são instantes absolutos gravados por outras operações: uma diferença entre o relógio de quem gravou o prazo e o do banco só desloca o prazo por essa diferença; uma diferença entre o Worker e o banco pode fazer a checagem prévia recusar antes, mas nunca admite uma escrita, que só a guarda admite. Nenhuma diferença faz valer de novo uma revogação ou um bloqueio, que são situação, não instante: o cenário C12c grava a revogação com horário 5 segundos depois do instante da decisão, e a escrita é recusada do mesmo jeito.

**Ordem entre a revogação e a escrita.** O D1 executa um batch de cada vez no mesmo banco ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 6). Se o batch da revogação foi confirmado antes do batch da escrita, a guarda lê a atribuição revogada e recusa. Se a escrita veio antes, ela era legítima naquele momento, e `aud_eventos.seq` mostra a ordem. Com um prazo, vale o mesmo raciocínio no tempo: se o prazo vence antes do instante da decisão, a guarda recusa, mesmo que a checagem prévia tenha passado (C13a, C13b). O que conta é a confirmação do batch da revogação, não a tela de quem revogou. O portão G-D1-01 confere no D1 que a guarda e a classificação leem o estado do próprio batch. Réplicas de leitura, se um dia forem ligadas, só afetam a checagem prévia, porque toda escrita vai ao primário.

**Fronteira entre o Worker e o banco.**

| Conferido no Worker, antes de qualquer consulta | Conferido no banco, dentro do batch da escrita |
|---|---|
| token do Google (só na entrada); cookie e o resumo do token; origem da requisição e cabeçalho próprio contra requisição forjada (seção 8); módulo habilitado no ambiente ([ARQUITETURA.md](ARQUITETURA.md), seção 7); formato da chave de repetição; no adaptador, o token de identidade da conta de execução ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 2) | sessão, conta, atribuição, perfil, operação, escopo e titularidade, com a vigência e a expiração no instante da decisão, do relógio do banco; no adaptador, cliente, tipo de tarefa e reserva |

**Limite.** Uma conta desativada no Google continua com a sessão da plataforma até `expira_em`, porque o Worker só confere o Google na entrada. O caminho imediato é `ACE.IDENTIDADE.BLOQUEAR`, que a guarda respeita na próxima escrita (C12h); o prazo da sessão da equipe é decisão do pacote P3.

**Cenários.** A ferramenta confere com dados fictícios, no SQLite local: o controle positivo (C12a); a revogação confirmada pela operação, depois da checagem prévia, com o pedido ainda na versão esperada (C12b); o caso controlado só com a atribuição revogada (C12c) e o mesmo caso no molde da versão auditada, que concluía o pedido (C12d); a repetição depois da revogação, que não devolve o resultado registrado (C12e); vigência (C12f), sessão encerrada ou expirada (C12g), conta bloqueada (C12h), perfil sem a operação (C12i) e atribuição de outra pessoa (C12l); escopo da grade (C12j); tarefa e mensagem que não nascem numa escrita recusada (C12k); e o envio do aluno com a sessão encerrada (C3c). Com relógio controlado, no instante da decisão (C13): a atribuição vigente na checagem prévia e vencida antes da decisão (C13a, ATRIBUICAO_FORA_DA_VIGENCIA); a sessão que expira entre as duas, também no envio do aluno (C13b, SESSAO_INVALIDA); o instante exato do fim e da expiração, que já recusa (C13c); o controle positivo no limite, com início inclusivo, que conclui uma vez (C13d); a hora lida só na primeira instrução nos cinco caminhos de escrita da ferramenta (C13e); a limpeza da marca no fim do batch e no rollback (C13f); o relógio real do SQLite (C13g); e o molde da entrega `a5e58d5`, que concluía o pedido no caso do C13a (C13h). O caminho do adaptador (SISTEMA) não é executado pela ferramenta; o ensaio dele é do pacote P3.

## 4. Permissão por recurso

Algumas operações dependem de qual registro está em jogo, não só do perfil. O padrão é sempre o mesmo: o perfil dá a operação, e o módulo confere o recurso no servidor, dentro da mesma consulta ou batch que lê ou grava.

| Caso | Onde | Como |
|---|---|---|
| Aluno vê e corrige só o que é seu | operações CONTA_INSTITUCIONAL | filtro pela conta da sessão (`sol_solicitacoes` guarda a identidade que enviou) e, quando houver, pela pessoa vinculada |
| Secretaria preenche só as suas abas da grade | `gh_escopos_edicao` (perfil SECRETARIA) | a gravação de `gh_linhas` exige escopo da atribuição para o grupo da linha (GH-R07) |
| Parecerista emite só o parecer designado a ele | simulação `apr_pareceres` ([EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 4) | o parecer só é aceito se o parecerista é a pessoa da sessão |
| Conta de setor | `ace_atribuicoes.unidade_id` | DP-02 (D-045): perfil `LEITOR` no escopo da unidade; `PES.PESSOA.BUSCAR` e `PES.PESSOA.ABRIR` só alcançam pessoas com vínculo ativo na unidade da atribuição (`FORA_DO_ESCOPO`) e devolvem só os vínculos ativos, sem os setores anteriores (PES-R10); escrita recusada com `CONTA_DE_SETOR` |

## 5. Revogação e bloqueio

- `ACE.ATRIBUICAO.REVOGAR` grava `revogada_em`, quem revogou e o motivo, e encerra as sessões da pessoa no mesmo batch (ACE-R06). A atribuição revogada não é apagada: é a prova de quem podia fazer o quê em cada data.
- `fim_em` permite atribuição com prazo (um estagiário, uma comissão); vencida, deixa de valer sem nenhuma operação.
- `ACE.IDENTIDADE.BLOQUEAR` bloqueia a conta na plataforma (não no Google) e encerra as sessões.
- `ACE.ADMISSAO.REVOGAR` (mandato 12) revoga a admissão de um Gmail; se a conta já entrou, bloqueia a conta e encerra as sessões no mesmo batch, com a trilha da revogação e do bloqueio. Revogada entre a preparação e a escrita de outra operação daquela conta, a escrita é negada na guarda (`CONTA_BLOQUEADA`).
- **Efeito nas escritas** (ACE-R09). A guarda de cada escrita lê a atribuição, a conta e a sessão no estado da transação. Depois de confirmada a revogação, nenhuma escrita com aquela atribuição passa, mesmo com a sessão aberta e a versão esperada (C12b, C12c), e a repetição de uma execução anterior não devolve o resultado registrado (C12e). Atribuição vencida, sessão encerrada ou expirada, conta bloqueada e perfil sem a operação têm o mesmo efeito (C12f a C12i), inclusive quando o prazo vence entre a checagem prévia e a escrita (C13a a C13c).
- Um perfil vigente por pessoa e módulo (índice único parcial, ACE-R04). Trocar de perfil é revogar um e conceder outro; o cenário C5c mostra que a atribuição antiga continua registrada.

## 6. Contas sem pessoa e contas de setor

- **Conta ainda sem pessoa** (identidade PENDENTE) pode usar as operações CONTA_INSTITUCIONAL. É o que permite ao aluno sem cadastro confirmado protocolar no prazo (SOL-R02): o pedido entra com identificação pendente e guarda a identidade que o enviou.
- **Conta de setor** é uma conta institucional de um setor, não de uma pessoa (linhas TIPO = SETOR da planilha SERVIDORES do legado). O modelo a vincula a `ins_unidades`. Pela DP-02 (D-045), ela só lê, no escopo da unidade, e alterações exigem conta pessoal (seção 3.1). Uma conta Gmail admitida para uma unidade é conta de setor do mesmo jeito: só lê.

## 7. Migração das listas de acesso do legado

As listas de acesso do legado são abas da planilha PERMISSOES_DE_ACESSO (e a aba PAINEL_SERVIDORES), com Nº USP, nome, e-mail, observação e perfil LEITOR ou ADMINISTRADOR. A migração:

| Aba do legado | Módulos de destino |
|---|---|
| PESSOAS_IPUSP | `pes` |
| GERENCIADOR_HABILITACOES | `hab` |
| EMISSAO_DIPLOMAS | `dip` (que inclui a leitura dos pedidos de colação) |
| ESTRUTURA_CURRICULAR | `ec`, com o mesmo perfil, e `gh.LEITOR` para os dois perfis, porque no legado a mesma lista abre a auditoria da grade a leitores e administradores (GH-R14); o envio da grade vem da permissão de `ec.ADMINISTRADOR` sobre `GH.ENVIO.*` |
| PAINEL_SERVIDORES | `ins` (janelas dos serviços), `sol` (pendências) e `rc` (a tela de regras curriculares fica no Painel dos servidores), com o mesmo perfil |
| aba Acesso da planilha das secretarias (fora de PERMISSOES_DE_ACESSO) | `gh.SECRETARIA`, com as abas de cada e-mail em `gh_escopos_edicao`; `gh.ADMINISTRADOR` equivale ao dono da planilha, não tem lista no legado e é atribuído pelo responsável |
| demais abas de cards do Painel (trancamentos, exclusão, BUSP, intercambistas) | o módulo correspondente, quando ele entrar; BUSP e intercambistas não têm módulo (L-01) |

Regras da migração: cada linha vira atribuição de uma pessoa encontrada pelo e-mail em `pes_emails`, com `concedida_por_pessoa_id` NULL (só a migração pode deixar NULL) e linhagem em `mig_origens`; e-mail repetido na mesma aba fica com o menor perfil, como no legado (ACE-R04), e vira divergência para confirmação; coringa, grupo, valor que não é e-mail ou perfil inválido não dão acesso (ACE-R03) e viram divergência; e-mail que não pertence a nenhuma pessoa vira divergência, nunca pessoa criada pela migração da lista de acesso. A coluna Observação vira `ace_atribuicoes.observacao` (saudação da equipe).

## 8. O que o pacote P3 precisa ensaiar

No D1 local, com o Google fictício (chaves RSA geradas no teste), o P3 cobriu os itens abaixo, menos os que dependem da conta real ([ensaios/P3.md](ensaios/P3.md)). O que falta está no [roteiro de homologação](ensaios/P3_HOMOLOGACAO.md), seções 3 e 4: o `hd` real de cada tipo de conta, o cliente OAuth interno, o custo de `ultimo_uso_em` no D1 remoto e o C12 e o C13 com identidade Google de teste.


- Cliente OAuth do tipo interno no Workspace institucional (sugestão do parecer de 11/11/2026), com o domínio das contas de aluno e de servidor: a reivindicação `hd` precisa ser conferida para cada tipo de conta real.
- Biblioteca de validação de token no Worker e cache das chaves públicas do Google.
- Proteção contra requisição forjada entre sites: cookie SameSite, conferência da origem e cabeçalho próprio nas chamadas da API.
- Prazos de sessão e o custo de escrita de `ultimo_uso_em`. O prazo da sessão da equipe é o que limita uma conta desativada no Google e ainda não bloqueada na plataforma (seção 3.1).
- Os cenários C12 e C13 repetidos contra a homologação, com sessões e atribuições de teste; no C13, o prazo vence entre a checagem prévia e a decisão, e a recusa tem o instante da decisão. A conclusão do adaptador com a reserva vencida no instante da decisão.
- Cloudflare Access como camada adicional opcional só para o portal da equipe (sugestão do parecer de 11/11/2026), sem substituir a autorização por operação.
