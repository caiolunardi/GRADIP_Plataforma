# Autenticação e permissões

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** A autenticação não é implementada nesta rodada (mandato, seção 10). Este documento descreve o modelo que o banco prevê para o contrato já decidido pelo responsável (decisão D-013 do repositório: login Google, validação no backend, lista de acesso no D1) e as tabelas do módulo `ace` ([04_ace.sql](ddl/proposta/04_ace.sql)). Entregável 15 do mandato.

## 1. Contrato

| Item do mandato (seção 10) | Como o modelo atende | Regra |
|---|---|---|
| 1. Login com Google | a página obtém o token de identidade do Google; não existe senha da plataforma | ACE-R08 |
| 2. Validação da identidade no backend | o Worker confere o token e abre a sessão; a página nunca diz quem é | ACE-R01 |
| 3. Consulta a usuários e e-mails autorizados no D1 | `ace_identidades` liga a conta à pessoa; `pes_emails` diz de quem é cada endereço; `ace_atribuicoes` é a lista de acesso | ACE-R03, ACE-R07 |
| 4. Perfis e permissões | `ace_perfis` por módulo e `ace_perfil_operacoes` | ACE-R03 |
| 5. Autorização por módulo, recurso e operação | toda chamada é uma operação de `ace_operacoes`; o recurso é conferido pelo módulo (seção 4) | ACE-R05 |
| 6. Revogação administrativa | `ACE.ATRIBUICAO.REVOGAR` e `ACE.IDENTIDADE.BLOQUEAR` encerram as sessões no mesmo batch | ACE-R06 |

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

A conferência de PERFIL é uma consulta, coberta pelo índice `ace_atribuicoes_vigente_pessoa`:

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
- **Recusa é auditada.** Sessão inválida, conta sem atribuição ou perfil sem a operação geram `ACE.ACESSO.NEGAR` com a operação pedida, sem dado pessoal além do ator (AUD-R01, INTEGRIDADE, seção 7.1).
- **Leitura de dado de outra pessoa é auditada.** Operação com `le_dado_restrito = 1` (21 na proposta) sempre grava evento, mesmo sendo leitura.
- **Sem cache longo.** O legado guarda as permissões em cache por 60 segundos. Na plataforma, a consulta acima custa poucas linhas lidas; a recomendação é não usar cache no começo e medir no pacote P3. Revogação encerra as sessões no mesmo batch, então nenhum cache sobrevive a ela de qualquer forma.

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
- Prazos de sessão e o custo de escrita de `ultimo_uso_em`.
- Cloudflare Access como camada adicional opcional só para o portal da equipe (sugestão do parecer de 11/11/2026), sem substituir a autorização por operação.
