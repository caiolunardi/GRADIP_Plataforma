# Rodada 174 — auditoria das entregas de 02 a 07/12 e integração

07/12/2026, Brasília. Feita pelo Claude a pedido do responsável, depois das rodadas do GPT (B7, B10) e dos agentes do Cursor (B8, B9, setores, #83), que não registraram rodada própria aqui.

Base: topo do #83 (`cursor/auditoria-login-pessoas-cfc5`), com a B9 rebaseada (`cursor/b9-sobre-b8-c13d`, sem PR) e o #82 (setores) integrados por merge. Branch `claude/integracao-auditoria-20261207`.

Corrigido nesta rodada:

- `-AtualizarPortais` reconhece as migrations 0065 a 0069; serviços BUSP, MIX_INC e MIX_EXC ficam fora do retrato de preservação e o retrato compara só as colunas que já existiam antes da aplicação (testes em `laboratorio/pessoas-reais/retrato-preservado.test.mjs`).
- Operações `MIX.*` e `INS.SETORES.*` nas listas do worker do portal publicado (`tests/banco/piloto_mix.test.mjs`).
- Contagens do catálogo (38 módulos) e teste de setores ajustado à regra do #83.
- CSV de formandos neutraliza também tabulação e retorno no início da célula.
- Teste de corrida da guarda do portal refeito com Disciplinas, porque o #83 tornou a escrita de Pessoas exclusiva do mestre.
- Login das caixas de setor no portal real: o #83 mandava todo `@usp.br` para a rota CADASTRO, que só admitia pessoa (`worker/banco/unidade.mjs`, teste `laboratorio/pessoas-reais/login-setor.test.mjs`).
- Selo de situação da B9 sem estourar 320 px no celular.

Decisões do responsável em 07/12/2026, aplicadas nesta branch:

- A-10, herança das permissões: as regras do setor são a predefinição das permissões pessoais. Uma regra pessoal vale só para a funcionalidade em que foi gravada (inclusive 0, que nega); as demais seguem o setor. Assim ele concede ou retira uma permissão avulsa (por exemplo, Pessoas só para leitura por uns dias) sem refazer as outras. Só o mestre grava as regras. `worker/banco/portal-politica.mjs`, teste A7 em `tests/banco/auditoria_acesso.test.mjs`.
- A-5, Colação: só quem está no cadastro, para impedir pedidos de contas de outras unidades. E-mail fora do cadastro recebe `ALUNO_NAO_CADASTRADO`, como nos outros formulários. Pessoa cadastrada sem vínculo de aluno ativo continua entrando só para a Colação, pelo Workspace USP. Worker, `docs/formularios/COLACAO_DIPLOMAS.md`, `tests/colacao/acesso.test.mjs`, auditoria da B7 e jornada de navegador (agora com a aluna cadastrada apontando divergência).
- A-17: intercambistas entram no portal real com cadastro e vínculo ALUNO, feitos por ele à mão quando chegam.
- Dados do servidor (#74) e logs em `docs/correcoes` ficam enquanto o repositório for privado; saem antes de abrir para auditoria externa.

Merges autorizados por ele: #73, #76, #80 (que levou o #77), #83 e esta branch (#85); integrar os PRs de documentação #71, #75 e #81.

Nenhuma publicação, migration remota, clasp ou dado real. Parecer: https://claude.ai/artifact/QtHNUHh8ULC8kqodxAZRc1
