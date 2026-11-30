# Rodada 153 — Correções da auditoria do pacote 144–151

**Executor:** Claude (a cota semanal do Codex acabou em 30/11/2026; o responsável pediu para seguir por aqui).

## Pedido e resultado

O responsável escolheu a auditoria independente do pacote 144–151, já prevista no ATUAL e no PENDENCIAS. O parecer está em [docs/auditorias/claude-pacote-144-151-20261130/PARECER.md](../../docs/auditorias/claude-pacote-144-151-20261130/PARECER.md): **aprovado**, com a correção A1 e a decisão A2. Depois de lê-lo, o responsável pediu as duas correções desta rodada.

**Decisão do responsável sobre A2 (30/11/2026):** os e-mails da base são confiáveis. O aluno informa os contatos na matrícula e pede correções por e-mail; um endereço errado é responsabilidade de quem o informou. Todo aluno regular tem e-mail USP válido. O alternativo é conveniência, por exemplo no celular com a conta pessoal já conectada. Login pelo alternativo continua automático, sem mudança de código.

**Diretriz do responsável:** o e-mail USP e o alternativo são duas formas de entrar na **mesma conta da pessoa**. Ela vê tudo o que é dela, qualquer que seja o login.

## Correções

1. **A1 — trocar só o e-mail USP bloqueava o login alternativo.** `acessosAposTrocaEmail()` (ace.mjs) agora bloqueia e encerra as sessões só das identidades cujo `email_login` não é mais nenhum dos contatos atuais (`$email`, `$alt`), e só quando algum contato mudou. Trocar o alternativo continua bloqueando a conta do alternativo antigo; trocar o USP bloqueia a conta do USP antigo e preserva a do alternativo.
2. **Pedidos por pessoa, não por conta de login.** Novo `CONTAS_DA_PESSOA` (pessoas-regras.mjs): todas as identidades da mesma pessoa, mais a própria conta (contas de setor sem pessoa continuam vendo só os próprios pedidos). Aplicado em Meus pedidos (lista, resumo, detalhe e titularidade do `pedido_id`), no histórico do formulário do TT e no aviso de pedido TT pendente. Com isso, um segundo pedido pelo outro login também cai no aviso de pendente.

Fora do escopo: `SOL.RECIBO.REENVIAR` e `propriosDaConta` (sol.mjs, núcleo P3, sem uso no portal real) continuam por conta; alinhar quando o módulo SOL entrar no portal.

## Validação

- Testes novos, ambos falham sem a correção e passam com ela: `tests/banco/trt_acompanhamento.test.mjs` (segunda conta da mesma pessoa vê lista, resumo e detalhe; conta de outra pessoa continua com 0 e 403) e `laboratorio/pessoas-reais/login-alternativo.test.mjs` (salvar sem mudança não bloqueia; corrigir só o USP mantém o alternativo e bloqueia o USP antigo; o USP novo entra).
- Suítes: frontend 122/122; banco 230/230; laboratório (login-alternativo, atualizar-portal, importação, operação, operador TRT) 26/26. Jornadas Playwright não executadas: a mudança é só de backend.
- Sem migration, operação nova, perfil ou concessão. Nenhuma operação remota em Cloudflare, D1 ou Google. Publicação pelo responsável com o `-AtualizarPortais` de sempre, sem reimportar Pessoas.
