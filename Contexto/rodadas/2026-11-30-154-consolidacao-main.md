# Rodada 154 — B0: consolidar a pilha no main

**Executor:** Claude. **Pedido:** o responsável escolheu consolidar a pilha antes do B1 (decisão de 30/11/2026, depois da auditoria e das correções da rodada 153).

## Situação de partida

- `main` em `c337c65` (PR #9), 47 PRs abertos.
- Linha principal, toda contida na ponta: #13 → #19 → #20 → `audit/p1-retomada-binding-20261116` (branch sem PR) → #21 → #22 → #27 → #37 → #38 … #52 → #53. O `main` é ancestral da ponta, então não há conflito: são 81 commits e 684 arquivos.
- 25 PRs fora da linha: auditorias e propostas de frontend, propostas de banco e a campanha de homologação P3. O destino proposto para cada um está em [PRS_FORA_DA_LINHA_PRINCIPAL.md](../../docs/auditorias/PRS_FORA_DA_LINHA_PRINCIPAL.md).

## O que esta rodada fez

1. **Branch `consolidacao/main-20261130`** a partir da ponta (#53, `a2458f4`), com PR para o `main`. Recomendação: merge commit, para preservar o histórico de cada degrau.
2. **Varredura do que entra no `main`:** nenhuma chave, token, Account ID, ID de planilha ou pasta, nem e-mail real. Os e-mails são todos fictícios (`*.fixture`, `*.ensaio`, `gradip_ficticio*`). As URLs `workers.dev` dos portais beta aparecem em registros de publicação; o repositório é privado.
3. **Teste que dependia do histórico do git:** a prova 9 do `p3_gmail_0046` lia `git show 2a904de` e falhava em clone raso. Agora confere os SHA-256 fixados das 13 migrations daquele commit. Passou num clone de profundidade 1.
4. **Índice dos PRs fora da linha**, com proposta por grupo. Nenhum PR foi fechado.

## Depois do merge (com o responsável)

- Fechar os degraus da linha principal (#13, #19–#22, #27, #37–#53) com comentário apontando o PR de consolidação.
- Decidir os grupos 1 e 2 do índice (fechar como histórico) e deixar o grupo 3 (P3) para quando a homologação P3 for encerrada.
- Daí em diante, cada pacote vira PR direto para o `main`, com no máximo um nível de empilhamento. Sem CI, o critério de merge é rodar as suítes localmente e registrar o resultado no PR.

## Validação

Frontend 122/122; banco 230/230 (agora também em clone raso); laboratório 26/26. Nenhuma operação remota, migration ou publicação.
