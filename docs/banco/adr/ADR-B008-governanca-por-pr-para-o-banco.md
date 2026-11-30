# ADR-B008 — Mudanças do banco entram por PR com revisão independente

| Campo | Conteúdo |
|---|---|
| Data e estado | 12/11/2026; APROVADO (16/11/2026, pelo responsável, decisão D-039 do repositório). O essencial já tinha sido adotado pela decisão D-015 do repositório em 13/11/2026 (seção 8) |

## 1. Contexto

A decisão D-002 do repositório da plataforma (11/11/2026) permitia alterações direto na main, sem PR obrigatório nem CI. Isso serviu ao protótipo visual, que não guarda dados. No repositório legado, a main é protegida desde 20/10/2026: branch própria, PR, CI, revisão independente e merge só com ok do responsável. Um erro de migration pode corromper dado real e só se desfaz restaurando o banco inteiro (RI-09). Há um mantenedor só (RI-12).

## 2. Problema

Que fluxo uma mudança do banco segue para ter uma segunda leitura e um registro, sem tornar o resto do repositório lento.

## 3. Alternativas avaliadas

| Alternativa | Avaliação |
|---|---|
| Manter a D-002 para tudo | rápido, mas a migration pode chegar à homologação sem que ninguém além do autor a leia |
| PR obrigatório para todo o repositório | protege o banco, mas pesa no protótipo visual sem ganho proporcional |
| PR com revisão independente e ok do responsável só para `docs/banco/` e `migrations/`; o resto segue a D-002 | escolhida |

## 4. Decisão

Emendar a D-002: toda mudança em `docs/banco/` ou em `migrations/` entra por branch própria e PR, com a saída da ferramenta e a análise de impacto, revisão independente (outra sessão ou outro agente) registrada no PR e ok explícito do responsável antes do merge. O merge não aplica nada em banco nenhum: aplicar na homologação e na produção são autorizações separadas ([GOVERNANCA.md](../GOVERNANCA.md), seção 2).

## 5. Justificativa

- É o fluxo que o responsável já usa no legado para o que guarda dado.
- A segunda leitura pega o que a ferramenta não pega (anotação correta na forma e errada no conteúdo, regra mal interpretada).
- O registro do PR guarda a análise de impacto para quem vier depois.

## 6. Consequências

- Cerca de um dia a mais por mudança do banco (estimativa da ficha DP-01).
- Esta própria rodada foi entregue por PR. Quando ela começou, valia a D-002, e o PR foi escolhido porque o mandato exige auditoria independente antes da implementação; desde 13/11/2026, a D-015 o exige.
- A conferência automatizada das migrations no PR começa no pacote P2 do banco (decisão D-039 do repositório, 16/11/2026, que fecha a DP-01); até lá, a ferramenta roda localmente e a saída vai no PR ([GOVERNANCA.md](../GOVERNANCA.md), seções 5 e 8).

## 7. Riscos

- **Parecer de IA tomado como aprovação.** Ele não é: a trava humana é o ok do responsável no PR.
- **Mantenedor único (RI-12).** A aprovação depende de uma pessoa; um segundo responsável, quando a instituição permitir, reduz o risco.

## 8. Data e estado de aprovação

Proposto em 12/11/2026, na rodada 1 da arquitetura de dados. Em 13/11/2026 o responsável confirmou a decisão D-015 do repositório: banco, migrations, autenticação, autorização, APIs, integrações e dados reais exigem branch e PR, auditoria e aceite humano antes de integrar, e acesso técnico não autoriza operação remota. Isso é a seção 4 sem os detalhes. Faltava aprovar, no pacote P0, o que a D-015 não diz: a saída da ferramenta e a análise de impacto no PR e a revisão por outra sessão ou outro agente. Aprovado em 16/11/2026 pelo responsável, que aceitou a recomendação do confronto das três propostas depois da revisão independente (decisão D-039 do repositório). A mesma decisão fecha a DP-01: adota o fluxo da seção 2 da [GOVERNANCA.md](../GOVERNANCA.md) e a conferência automatizada das migrations no PR a partir do pacote P2.

## 9. Critérios para revisão

- Um segundo responsável passar a existir, o que permitiria exigir aprovação de outra pessoa no GitHub.
- A integração contínua passar a rodar a ferramenta no PR, o que pode reduzir o que a revisão humana precisa olhar.
