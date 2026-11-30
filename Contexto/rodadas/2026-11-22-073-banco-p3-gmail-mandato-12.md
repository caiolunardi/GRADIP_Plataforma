# Rodada 073 — Banco, P3: login de contas Gmail admitidas (mandato 12)

**Data local:** 22/11/2026 (America/Sao_Paulo). **Branch:** `claude/p3-acesso-adaptador`, PR [#22](https://github.com/caiolunardi/GRADIP_Plataforma/pull/22) em rascunho, sem merge, para `claude/p2-migrations-nucleo`. **Partida:** `2a904de` (código do preparo da homologação). **Pedido:** o [mandato 12](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d46b7710c8cca957740afb0143e3850f8197cd58/docs/auditorias/banco-p3-20261118/MANDATO_12_GMAIL.md), com a D-047 e a D-048 da [rodada 072](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d46b7710c8cca957740afb0143e3850f8197cd58/Contexto/rodadas/2026-11-18-072-banco-p3-login-gmail-autorizado.md), na branch `audit/chatgpt-p0-banco-claude-20261115` em `d46b771`.

**Natureza.** Mudança de requisito (D-048, decisão do responsável), implementada e validada no local, sem conta. Nenhum D1 remoto, conta da Cloudflare, conta Google, gatilho, envio real ou CI foi usado. Dados fictícios, Google simulado. As escolhas técnicas são implementação e recomendação do autor (DECISOES.md, registro do mandato 12), para a reauditoria.

## Versões

| | SHA |
|---|---|
| Partida | `2a904de5e6c2fe79e2bd1e6343dda56e241f8c39` |
| Código, migration 0046 e testes (testado, árvore limpa) | `803dc8b0e3cc8ba654b46f162f34fa9ba6a03d14` |
| Documentação e evidências | o commit seguinte, só `docs/` e `Contexto/` |

## Resultado

| Item | Resposta |
|---|---|
| Token e entrada | A conferência do token (assinatura, emissor, público, validade, e-mail verificado) ficou separada da política de entrada: Workspace com `hd` permitido, ou `@gmail.com` sem `hd` com `CONTAS_GMAIL=ADMITIDAS` e admissão. Configuração ambígua recusa todo login. Nenhum `hd` é inventado. |
| Admissão | Migration `0046` (`ace_admissoes`), DDL anotado em `46_ace.sql`. A equipe admite o e-mail (`ACE.ADMISSAO.CONCEDER`); o primeiro login válido cria a conta MANUAL com a pessoa ou a unidade da admissão e grava nela a conta no mesmo batch, o que fixa o sujeito. `ACE.ADMISSAO.REVOGAR` bloqueia a conta já usada e encerra as sessões. |
| Contatos | O Gmail nunca vincula por `pes_emails`. Toda operação de PERFIL exige vínculo MANUAL (`VINCULO_NAO_CONFIRMADO`): a conta Workspace vinculada sozinha pelo e-mail não usa os perfis da pessoa. No `2a904de`, essa conta concedia `ace.ADMINISTRADOR` (prova 6b). |
| Estados | desconhecido (não entra), pendente (admissão sem conta), admitido e vinculado (MANUAL), bloqueado. `CONTA_INSTITUCIONAL` quer dizer conta admitida por uma das rotas; o código do catálogo ficou. |
| Migrations | As 13 aplicadas não mudaram (byte a byte iguais às do `2a904de`). A 0046 só acrescenta; sobre um P3 povoado, nenhuma linha existente muda. |
| Configuração | Os cinco segredos bastam; `CONTAS_GMAIL` está em `vars`. Adaptador inalterado e separado do login. D-046 preservada. |
| Homologação | Roteiro com a seção 0 (o que muda em relação ao preparo do `2a904de`, OAuth Externo e modo Teste), passo 2 só com a 0046, passo 5 com a admissão inicial gerada fora do Git (`p3_admissao_inicial.mjs`), H-04a a H-04h e H-48 a H-50, receitas `p3_gmail.json` e `p3_gmail_recusas.json`. |

Os 12 testes novos (`p3_gmail`, `p3_gmail_0046`) falham no `2a904de` pelos motivos esperados e passam em `803dc8b`. O roteiro local completo rodou em `803dc8b` com saída 0: 171 de 171 testes em 17 arquivos, 134 casos, migrations 77 de 77, catálogos 5 de 5 (D1 vazio e expansão 13 → 0046 no ambiente de homologação local, 165 objetos). Detalhe na seção 0 de `docs/banco/ensaios/P3.md`; saídas em `docs/banco/ensaios/p3-local/saidas/` e `saidas/regressao_2a904de/`.

**Preservado:** P2 aceito e as 13 migrations aplicadas; D-040, D-042, D-045, D-046; DP-02, DP-21, DP-26; cookie, origem, prazo absoluto, portais; C12, C13, ACE-R09; adaptador institucional.

## Pendências

- Reauditoria independente do mandato 12, antes de qualquer novo comando remoto.
- Depois dela e da autorização (D-040), o responsável aplica só a 0046, publica o Worker, faz a admissão inicial e executa H-01 a H-50 e E-1 a E-7. Não publicar `2a904de` para testar Gmail.
- Último uso 5 min, bilhete 10 min e transferência 120 s seguem como propostas.
