# Rodada 178 — reforços sobre os informativos da auditoria

07/12/2026, Brasília. Feita pelo Claude a pedido do responsável ("Cara, pode corrigir esses pontos"), depois do parecer da [rodada 177](2026-12-07-177-auditoria-seguranca-banco-final.md).

Base: `main` em `12975e6`, com a branch do PR #93 incorporada por merge (os registros da auditoria). Branch `claude/reforcos-auditoria-1796677650`.

## Entregas

- **I-2:** `INT.TAREFA.CONCLUIR` recusa id do Drive fora da forma `[A-Za-z0-9_-]{10,200}`.
- **I-1:** migration 0072 (aditiva) com gatilhos contra alterar e apagar os registros "só inserção" de Colação, Diplomas, regras e Estrutura; os eventos, notas e decisões dos pedidos só contra alteração, porque a importação de pessoas apaga os pedidos de teste.
- **E-7:** a rotina frequente do portal da equipe encerra as sessões vencidas e sela 10 eventos por execução (antes, até 20 rodadas de 50, o que estouraria os 10 ms do plano Free com a fila acumulada); a diária só sela com as rotinas de integração.
- Dicionário de dados e diagramas regerados (estavam atrás do DDL desde o B11).

Detalhes, medição e consulta da fila: [REFORCOS_20261207.md](../../docs/auditorias/seguranca-banco-20261207/REFORCOS_20261207.md).

## Verificação

Banco 425/425, laboratório 46/46, operador da demonstração e Colação 41/41, segurança, arquitetura, trilha e reforços 42/42 depois da mudança da rotina; `migracoes.mjs conferir` 207/207; `ddl.mjs conferir` sem problema.

Nenhuma publicação, migration remota, clasp ou dado real. Na publicação, o `-AtualizarPortais` aplica a 0072 com cópia de segurança; o adaptador não muda.
