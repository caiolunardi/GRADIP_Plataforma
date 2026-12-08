# Critérios abertos da P3 do banco, reavaliados em 07/12/2026

Nada aqui é dado real. Base: main `f48d61c` (com o #91).

## De onde vem o saldo

O roteiro de homologação da P3 ([`docs/banco/ensaios/P3_HOMOLOGACAO.md`](../../banco/ensaios/P3_HOMOLOGACAO.md)) tinha 56 cenários H e 7 ensaios E. O saldo oficial ficou em **25 critérios abertos** (20 H + 5 E, mais o E-6 condicional) na rodada 128 de 27/11/2026, registrada no [`SALDO_INTEGRAL_128.json`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/fff2a3ebd31aa9e91241474e73a055cd474abfef/docs/auditorias/banco-p3-continuidade-20261125/SALDO_INTEGRAL_128.json) da branch `audit/p3-t49u-complementos-20261127`. Desde então o portal real foi ao ar por outro caminho (worker do portal com `PORTAL_REAL=1`, rodadas 141 em diante) e nenhum desses critérios foi encerrado formalmente.

O ambiente de homologação da P3 (D1 de homologação, Worker do banco, adaptador de teste) não é o de produção. Este documento separa o que vale para a produção atual, o que foi substituído por decisões posteriores e o que só faz sentido quando uma função for ligada.

## Proposta de encerramento

### 1. Encerrados por prova local, com o mesmo código em produção (4)

| Critério | Por que pode fechar | Prova |
|---|---|---|
| H-04h | Workspace de domínio fora da lista: sem e-mail no cadastro, a conta não abre sessão (`DOMINIO_NAO_PERMITIDO` ou `CONTA_NAO_ADMITIDA`). | `adversarial.test.mjs` da auditoria de 02/12 (primeira asserção do teste 5), `login-alternativo.test.mjs` |
| H-05 | Token de outro cliente OAuth: `CLIENTE_INCORRETO`. A conferência do `aud` é a mesma função em produção. | `tests/banco/p3_login.test.mjs` |
| H-12 | Conta bloqueada: sessões encerradas e novo login `CONTA_BLOQUEADA`. | `tests/banco/p3_login.test.mjs`, `p3_autorizacao.test.mjs` |
| H-30 | Adaptador com outro público: `401 CLIENTE_INCORRETO` **observado em produção** em 30/11/2026 (relato do responsável, aud publicado com um dígito trocado). Outra conta de execução: desde o #91 recebe 403 `CLIENTE_NAO_AUTORIZADO` mesmo com a fila vazia (SEG-005). | relato de 30/11; `seguranca_correcoes_20261207.test.mjs` (SEG-005) |

### 2. Encerrados por substituição em decisões posteriores (5)

No portal real a rota Gmail por admissão (`ace_admissoes`, mandato 12) está desligada: o worker do portal fixa `CONTAS_GMAIL: 'RECUSADAS'` e o operador liga `LOGIN_EMAIL_ALTERNATIVO=1`. Gmail só entra como e-mail alternativo da ficha (decisão A2 de 30/11: alternativos confiáveis). Os critérios do fluxo antigo não se aplicam e têm equivalentes no fluxo novo:

| Critério antigo | Equivalente no portal real | Prova |
|---|---|---|
| H-04a, H-04g (Gmail sem admissão) | Gmail fora do cadastro não abre sessão | `login-alternativo.test.mjs` |
| H-04f, H-48 (revogação da admissão) | trocar ou remover o alternativo revoga o acesso, inclusive com a página aberta (A1 de 30/11) | `login-alternativo.test.mjs` |
| H-49 (Gmail de setor escrevendo por engano) | conta de setor não escreve (`CONTA_DE_SETOR`); caixas de setor entram pela rota de cadastro | `login-setor.test.mjs`, `p3_autorizacao.test.mjs` |

Também mudou de propósito: conta do domínio sem e-mail no cadastro não abre mais sessão "pendente" (o H-02 antigo). Hoje recebe `CONTA_NAO_ADMITIDA` (`worker/banco/unidade.mjs`, `CONTA_ADMITIDA`), pela regra de que só quem está cadastrado entra.

### 3. Conferência rápida do responsável em produção, só leitura (2)

| Critério | Como conferir | Esperado |
|---|---|---|
| H-01 | No navegador, portal da equipe logado: Ferramentas do desenvolvedor > Aplicativo > Cookies. No painel da Cloudflare, D1 do portal > Console: `SELECT count(*) AS sessoes, sum(length(token_hash) = 64 AND token_hash NOT GLOB '*[^0-9a-f]*') AS hashes_ok FROM ace_sessoes;` | cookie `__Host-gradip_sessao` com HttpOnly, Secure e SameSite Strict; `sessoes` igual a `hashes_ok` |
| H-38 | No mesmo Console: `SELECT modulo_codigo, codigo, tela, detalhe_json FROM aud_navegacao ORDER BY id DESC LIMIT 20;` depois de abrir telas e fazer uma busca | só módulo, código, tela e detalhe sem o termo buscado nem dado pessoal |

### 4. Fecham numa data (2)

| Critério | Quando |
|---|---|
| H-39 | Expurgo da navegação: a rotina diária só existe em produção depois do `-AtualizarPortais` com o #91 (SEG-001). Conferir 31 dias depois da publicação que a linha mais antiga de `aud_navegacao` tem menos de 30 dias. |
| H-03 | `hd` real da conta de aluno: no primeiro login de aluno real (março de 2027). Até lá, nenhuma conta de aluno entra. |

### 5. Condição para mandar e-mail a aluno (março de 2027) (5)

Hoje os formulários estão em ensaio e não mandam e-mail. Antes de liberar, com o adaptador de produção em `AMBIENTE=homologacao` e destino de teste:

| Critério | O que medir |
|---|---|
| H-32 | conclusão perdida: o e-mail fica `ENVIO_INCERTO` e não sai de novo; um arquivo só no Drive |
| H-41 | documento gerado interrompido no meio: a repetição completa a mesma cópia (só se a geração de documento for usada) |
| E-1 | intervalo do gatilho (1, 5 ou 10 min) e tempo por ciclo |
| E-2 | cotas do Apps Script com o volume esperado da turma |
| E-5 | `noReply` no recibo |

### 6. Inativos em produção (6)

`ancorar` e `reconciliar` só rodam com `ROTINAS_INTEGRACAO=1`, desligado em produção, e não há planilha de âncoras configurada. Sem âncora externa, a trilha continua encadeada pelos selos diários (`aud_selos`, rotina do #91), mas quem conseguisse escrever direto no D1 poderia refazer a cadeia sem que nada de fora acusasse. Os critérios valem como condição para ligar a função:

H-35, H-36, H-37 (este só com autorização da D-040, Time Travel), H-40, H-45, E-3.

### 7. Ficou relevante agora (1)

| Critério | Por quê |
|---|---|
| E-7 | Tempo de CPU por rotina. Com o #91, o portal da equipe passa a rodar a rotina a cada 5 min e a diária. Depois da publicação, conferir no painel da Cloudflare (Workers > portal da equipe > Logs ou Cron Triggers) se as execuções terminam sem `exceededCpu`. No plano Free o limite é 10 ms por execução. | Medição local de 07/12: a rotina do #91 estouraria o limite com a fila acumulada; corrigida para um lote de 10 selos por execução, o custo de um login ([reforços](REFORCOS_20261207.md)). A conferência no painel continua.

E-6 (HMAC) fica encerrado como não acionado: o responsável decidiu em 07/12 não adotar HMAC.

## Resumo

| Grupo | Critérios | Quantos |
|---|---|---|
| Encerrados por prova local (07/12) | H-04h, H-05, H-12, H-30 | 4 |
| Encerrados por substituição (07/12) | H-04a, H-04f, H-04g, H-48, H-49 | 5 |
| Conferência rápida em produção | H-01, H-38 | 2 |
| Fecham numa data | H-03, H-39 | 2 |
| Condição para e-mail real | H-32, H-41, E-1, E-2, E-5 | 5 |
| Inativos (âncora e reconciliação) | H-35, H-36, H-37, H-40, H-45, E-3 | 6 |
| Relevante agora | E-7 | 1 |
| **Total** | | **25** |

**Decisão do responsável em 07/12/2026 (cartão): os 9 critérios dos grupos 1 e 2 estão encerrados** (H-04h, H-05, H-12, H-30, H-04a, H-04f, H-04g, H-48, H-49). Ficam 16: os grupos 3 e 7 fecham com as conferências descritas (3), os demais na data ou condição de cada grupo.
