# Rodada 174 — auditoria das entregas de 02 a 07/12 e integração

07/12/2026, Brasília. Feita pelo Claude a pedido do responsável, depois das rodadas do GPT (B7, B10) e dos agentes do Cursor (B8, B9, setores, #83), que não registraram rodada própria aqui.

Base: topo do #83 (`cursor/auditoria-login-pessoas-cfc5`), com a B9 rebaseada (`cursor/b9-sobre-b8-c13d`, sem PR) e o #82 (setores) integrados por merge. Branch `claude/integracao-auditoria-20261207`.

Corrigido nesta rodada:

- `-AtualizarPortais` reconhece as migrations 0065 a 0069; serviços BUSP, MIX_INC e MIX_EXC ficam fora do retrato de preservação e o retrato compara só as colunas que já existiam antes da aplicação (testes em `laboratorio/pessoas-reais/retrato-preservado.test.mjs`).
- Operações `MIX.*` e `INS.SETORES.*` nas listas do worker do portal publicado (`tests/banco/piloto_mix.test.mjs`).
- Contagens do catálogo (38 módulos) e teste de setores ajustado à regra do #83.
- CSV de formandos neutraliza também tabulação e retorno no início da célula.
- Teste de corrida da guarda do portal refeito com Disciplinas, porque o #83 tornou a escrita de Pessoas exclusiva do mestre.

Aberto, para decisão do responsável: herança das permissões do portal (regra pessoal substitui a do setor por inteiro, `TODO-CAIO` em `worker/banco/portal-politica.mjs`, enquanto a tela oferece "Herdar do setor" por funcionalidade); destino da exceção sem cadastro da Colação, que o #83 desligou no banco mas que continua no worker, em `docs/formularios/COLACAO_DIPLOMAS.md` e na jornada de navegador da B7 (vermelha desde o #83).

Nenhuma publicação, migration remota, clasp ou dado real. Parecer: https://claude.ai/artifact/QtHNUHh8ULC8kqodxAZRc1
