# Autenticação e permissões

> **Estado: PROPOSTO (rodada 1, 12/11/2026; seções 1, 3, 3.1, 5 e 8 revistas em 15/11/2026 pelo mandato 01 da P0, achado B-01).** A autenticação não é implementada nesta rodada (mandato, seção 10). Este documento descreve o modelo que o banco prevê para o contrato já decidido pelo responsável (decisão D-013 do repositório: login Google, validação no backend, lista de acesso no D1) e as tabelas do módulo `ace` ([04_ace.sql](ddl/proposta/04_ace.sql)). Entregável 15 do mandato.

## 1. Contrato

| Item do mandato (seção 10) | Como o modelo atende | Regra |
|---|---|---|
| 1. Login com Google | a página obtém o token de identidade do Google; não existe senha da plataforma | ACE-R08 |
| 2. Validação da identidade no backend | o Worker confere o token e abre a sessão; a página nunca diz quem é | ACE-R01 |
| 3. Consulta a usuários e e-mails autorizados no D1 | `ace_identidades` liga a conta à pessoa; `pes_emails` diz de quem é cada endereço; `ace_atribuicoes` é a lista de acesso | ACE-R03, ACE-R07 |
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

1. **Token conferido no Worker.** Assinatura pelas chaves públicas do Google, emissor, público igual ao cliente OAuth da plataforma, validade, `email_verified` e domínio hospedado (`hd`) igual a um dos domínios institucionais configurados. Conta fora do domínio é recusada (ACE-R02) e gera evento `ACE.ACESSO.NEGAR`.
2. **A conta é o sujeito, não o e-mail.** `ace_identidades` é única por `(provedor, sujeito)`. Se a pessoa trocar de e-mail, a conta continua a mesma; o e-mail do último login fica em `email_login`.
3. **Vinculação à pessoa** (ACE-R07). Automática só quando o e-mail verificado é exatamente um endereço de `pes_emails` (que é único por definição, DP-23). Senão a identidade fica PENDENTE, e a equipe vincula pela tela (`ACE.IDENTIDADE.VINCULAR`). Conta de setor é vinculada a uma unidade, não a uma pessoa (DP-02).
4. **Sessão.** Token aleatório no cookie (HttpOnly, Secure, SameSite), e só o SHA-256 dele em `ace_sessoes.token_hash` (classe N4: o segredo nunca entra no banco). Expiração absoluta em `expira_em`; `ultimo_uso_em` é gravado no máximo a cada poucos minutos, para não gastar escrita a cada requisição. Os prazos (por exemplo, menor para a equipe do que para o aluno) ficam a decidir no pacote P3.
5. **Sair.** `ACE.SESSAO.ENCERRAR` encerra a sessão; expiração, revogação e bloqueio também encerram, com o motivo registrado.

Os dois portais (aluno e servidores) são publicados em endereços separados (D-012, D-014); cada um tem o seu cookie, e o mesmo modelo de sessão serve aos dois.

## 3. Autorizar cada operação

Toda chamada da API declara a sua operação. Antes de tudo, o Worker confere que o módulo da operação está habilitado no ambiente ([ARQUITETURA.md](ARQUITETURA.md), seção 7) e que a operação está ativa no catálogo. Depois decide pela coluna `ace_operacoes.exige`:

| `exige` | Quantas operações | Quem passa | Exemplo |
|---|---|---|---|
| PUBLICO | 2 | qualquer um, sem sessão; só leitura ou acesso | `GH.GRADE.CONSULTAR` (grade pública), `ACE.SESSAO.INICIAR` |
| CONTA_INSTITUCIONAL | 16 | qualquer sessão válida, inclusive de conta ainda sem pessoa vinculada; a operação só alcança os dados da própria conta ou pessoa | `COL.PEDIDO.ENVIAR`, `SOL.PROPRIAS.CONSULTAR`, `PES.PROPRIO.CONSULTAR` |
| PERFIL | 100 | pessoa com atribuição vigente cujo perfil inclui a operação | `TRT.PEDIDO.CONCLUIR`, `PES.PESSOA.BUSCAR` |
| SISTEMA | 8 | só rotinas agendadas do Worker e o adaptador autenticado | `INT.TAREFA.RESERVAR`, `AUD.SELO.GERAR` |

Contagens da proposta conferidas em 15/11/2026: 126 operações (125 ativas) em 17 módulos, 30 perfis, 131 permissões de perfil.

A checagem prévia de PERFIL é uma consulta, coberta pelo índice `ace_atribuicoes_vigente_pessoa`. Ela responde logo e acha a atribuição que a escrita vai usar, mas não autoriza a escrita: numa operação de alteração, as mesmas condições são conferidas de novo dentro do batch que grava (seção 3.1).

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

A checagem prévia acontece antes do batch e pode ficar velha: entre ela e o batch, outra requisição pode revogar a atribuição, encerrar a sessão ou bloquear a conta. Por isso, numa operação de alteração, a marca da unidade de trabalho só entra se a autorização vale **no estado da transação que grava** ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3). Sem a marca, nada do batch é gravado. A checagem prévia continua útil para responder logo, sem gastar escrita, e para achar a atribuição, mas nunca admite uma escrita.

**O que a guarda confere, por classe de operação.**

| `exige` | Na transação que grava | Recurso e titularidade |
|---|---|---|
| PERFIL | conta não bloqueada; atribuição da pessoa (ou unidade) dona da conta, não revogada e vigente em `$agora`; perfil ativo que inclui a operação; operação ativa; sessão da conta aberta e não expirada | o escopo do contrato do módulo, quando a operação tem (seção 4); na grade, `gh_escopos_edicao` para a SECRETARIA, e qualquer aba para o ADMINISTRADOR (GH-R07) |
| CONTA_INSTITUCIONAL | conta não bloqueada; operação ativa; sessão da conta aberta e não expirada | criação: o registro nasce com `identidade_id = $conta`; alteração do próprio registro: o registro é da conta (`sol_solicitacoes.identidade_id = $conta`), como na correção da colação |
| SISTEMA, adaptador | cliente ativo (`int_clientes.ativo = 1`) e com o tipo da tarefa em `int_cliente_tipos`; operação ativa | só a tarefa reservada por ele, na versão da reserva e antes de `reservada_ate` ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 3) |
| SISTEMA, rotina agendada ou reação | operação ativa; na reação, a execução que a provocou existe (`causa_execucao_id`) | a pré-condição da própria rotina |
| PUBLICO | não escreve: o catálogo só admite leitura ou acesso nessa classe (CHECK em `ace_operacoes`) | — |

Ficam como pendência de negócio, sem mudar a guarda: o que a conta de setor pode fazer (DP-02; se aprovada como recomendado, ela só recebe perfil de leitura, e toda escrita dela falha em `perfil_com_operacao`) e os prazos de sessão da equipe e do aluno (pacote P3, seção 2).

**Quando cada condição é avaliada.**

| Condição | Tipo | Como é avaliada |
|---|---|---|
| revogação (`revogada_em`), bloqueio (`bloqueada_em`), sessão encerrada (`encerrada_em`), perfil e operação ativos, escopo | situação | pela existência do registro no estado da transação: uma revogação confirmada antes do batch recusa a escrita, qualquer que seja o horário gravado nela |
| início e fim da atribuição (`inicio_em`, `fim_em`), expiração da sessão (`expira_em`) | instante | comparados com `$agora` |

**Relógio.** `$agora` é lido uma vez por requisição, do relógio do Worker, e o mesmo valor vai para as datas que o batch grava (`ocorrido_em`, `estado_alterado_em`), para que a data comparada e a data gravada sejam a mesma. Uma diferença de relógio entre instâncias do Worker só desloca o início e o fim planejados por essa diferença; nunca faz valer de novo uma revogação ou um bloqueio, que são situação, não instante. O cenário C12c grava a revogação com horário 5 segundos depois do `$agora` da escrita, e a escrita é recusada do mesmo jeito.

**Ordem entre a revogação e a escrita.** O D1 executa um batch de cada vez no mesmo banco ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 6). Se o batch da revogação foi confirmado antes do batch da escrita, a guarda lê a atribuição revogada e recusa. Se a escrita veio antes, ela era legítima naquele momento, e `aud_eventos.seq` mostra a ordem. O que conta é a confirmação do batch da revogação, não a tela de quem revogou. O portão G-D1-01 confere no D1 que a guarda e a classificação leem o estado do próprio batch. Réplicas de leitura, se um dia forem ligadas, só afetam a checagem prévia, porque toda escrita vai ao primário.

**Fronteira entre o Worker e o banco.**

| Conferido no Worker, antes de qualquer consulta | Conferido no banco, dentro do batch da escrita |
|---|---|
| token do Google (só na entrada); cookie e o resumo do token; origem da requisição e cabeçalho próprio contra requisição forjada (seção 8); módulo habilitado no ambiente ([ARQUITETURA.md](ARQUITETURA.md), seção 7); formato da chave de repetição; no adaptador, o token de identidade da conta de execução ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 2) | sessão, conta, atribuição, perfil, operação, escopo e titularidade; no adaptador, cliente, tipo de tarefa e reserva |

**Limite.** Uma conta desativada no Google continua com a sessão da plataforma até `expira_em`, porque o Worker só confere o Google na entrada. O caminho imediato é `ACE.IDENTIDADE.BLOQUEAR`, que a guarda respeita na próxima escrita (C12h); o prazo da sessão da equipe é decisão do pacote P3.

**Cenários.** A ferramenta confere com dados fictícios, no SQLite local: o controle positivo (C12a); a revogação confirmada pela operação, depois da checagem prévia, com o pedido ainda na versão esperada (C12b); o caso controlado só com a atribuição revogada (C12c) e o mesmo caso no molde da versão auditada, que concluía o pedido (C12d); a repetição depois da revogação, que não devolve o resultado registrado (C12e); vigência (C12f), sessão encerrada ou expirada (C12g), conta bloqueada (C12h), perfil sem a operação (C12i) e atribuição de outra pessoa (C12l); escopo da grade (C12j); tarefa e mensagem que não nascem numa escrita recusada (C12k); e o envio do aluno com a sessão encerrada (C3c).

## 4. Permissão por recurso

Algumas operações dependem de qual registro está em jogo, não só do perfil. O padrão é sempre o mesmo: o perfil dá a operação, e o módulo confere o recurso no servidor, dentro da mesma consulta ou batch que lê ou grava.

| Caso | Onde | Como |
|---|---|---|
| Aluno vê e corrige só o que é seu | operações CONTA_INSTITUCIONAL | filtro pela conta da sessão (`sol_solicitacoes` guarda a identidade que enviou) e, quando houver, pela pessoa vinculada |
| Secretaria preenche só as suas abas da grade | `gh_escopos_edicao` (perfil SECRETARIA) | a gravação de `gh_linhas` exige escopo da atribuição para o grupo da linha (GH-R07) |
| Parecerista emite só o parecer designado a ele | simulação `apr_pareceres` ([EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 4) | o parecer só é aceito se o parecerista é a pessoa da sessão |
| Conta de setor | `ace_atribuicoes.unidade_id` | se DP-02 for aprovada como recomendado, a conta de setor só recebe perfil de leitura, e operação de alteração vinda dela é recusada |

## 5. Revogação e bloqueio

- `ACE.ATRIBUICAO.REVOGAR` grava `revogada_em`, quem revogou e o motivo, e encerra as sessões da pessoa no mesmo batch (ACE-R06). A atribuição revogada não é apagada: é a prova de quem podia fazer o quê em cada data.
- `fim_em` permite atribuição com prazo (um estagiário, uma comissão); vencida, deixa de valer sem nenhuma operação.
- `ACE.IDENTIDADE.BLOQUEAR` bloqueia a conta na plataforma (não no Google) e encerra as sessões.
- **Efeito nas escritas** (ACE-R09). A guarda de cada escrita lê a atribuição, a conta e a sessão no estado da transação. Depois de confirmada a revogação, nenhuma escrita com aquela atribuição passa, mesmo com a sessão aberta e a versão esperada (C12b, C12c), e a repetição de uma execução anterior não devolve o resultado registrado (C12e). Atribuição vencida, sessão encerrada ou expirada, conta bloqueada e perfil sem a operação têm o mesmo efeito (C12f a C12i).
- Um perfil vigente por pessoa e módulo (índice único parcial, ACE-R04). Trocar de perfil é revogar um e conceder outro; o cenário C5c mostra que a atribuição antiga continua registrada.

## 6. Contas sem pessoa e contas de setor

- **Conta ainda sem pessoa** (identidade PENDENTE) pode usar as operações CONTA_INSTITUCIONAL. É o que permite ao aluno sem cadastro confirmado protocolar no prazo (SOL-R02): o pedido entra com identificação pendente e guarda a identidade que o enviou.
- **Conta de setor** é uma conta institucional de um setor, não de uma pessoa (linhas TIPO = SETOR da planilha SERVIDORES do legado). O modelo a vincula a `ins_unidades`. O que ela pode fazer é DP-02.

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

- Cliente OAuth do tipo interno no Workspace institucional (sugestão do parecer de 11/11/2026), com o domínio das contas de aluno e de servidor: a reivindicação `hd` precisa ser conferida para cada tipo de conta real.
- Biblioteca de validação de token no Worker e cache das chaves públicas do Google.
- Proteção contra requisição forjada entre sites: cookie SameSite, conferência da origem e cabeçalho próprio nas chamadas da API.
- Prazos de sessão e o custo de escrita de `ultimo_uso_em`. O prazo da sessão da equipe é o que limita uma conta desativada no Google e ainda não bloqueada na plataforma (seção 3.1).
- O cenário C12 repetido contra a homologação, com sessões e atribuições de teste.
- Cloudflare Access como camada adicional opcional só para o portal da equipe (sugestão do parecer de 11/11/2026), sem substituir a autorização por operação.
