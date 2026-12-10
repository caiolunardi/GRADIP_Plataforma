# Rodada 183 — menu dos servidores reorganizado e permissão por subsistema (10/12/2026)

Pedido do responsável em 10/12/2026 (documento com a proposta da barra lateral), discutido antes da implementação. Decisões dele na mesma conversa:

1. **Catálogo de disciplinas sai.** A Estrutura curricular já lista, busca (inclusive por código anterior e situação), cadastra disciplina e troca o código guardando o anterior.
2. **"Diplomas" passa a se chamar "Colação e diplomas"** e entra em Atendimento e solicitações.
3. **Entrada pela Central de notificações**, com cada pessoa levada ao que pode acessar.
4. **Grade horária com quatro cards** (Docentes, Departamento, Serviço de Graduação, Alunos); o administrador usa o "ver como" dentro de Docentes e de Departamento.
5. Aproveitamento de estudos e Rotinas financeiras (ainda sem tela) ficam em Atendimento e em Financeiro.
6. **Permissão por subsistema, não por seção:** a seção só agrupa e aparece para quem tem pelo menos um subsistema liberado nela.

## Menu novo

| Seção | Itens |
|---|---|
| Atendimento e solicitações | Trancamento total, Trancamento parcial, Exclusão de disciplinas, Matrícula de intercambistas, Habilitações, Colação e diplomas, 2ª via do BUSP |
| Financeiro | Painel BUSP |
| Planejamento acadêmico | Estrutura curricular, Regras curriculares, Grade horária (página com quatro cards) |
| Configurações | Comunidade IPUSP (ex-Pessoas), Formulários e períodos, Setores, Auditoria |

Saem do menu: Painel e auditoria (Servidores e Notificações), Contabilidade (a área só redirecionava ao Painel BUSP), Formação e conclusão, Grade colaborativa e Conferência e ratificação (protótipo sem tela real; a conferência e o aval ficam na tela do departamento desde 07/12/2026). A Central de notificações continua em `#/servidor/central-notificacoes`, aberta pela janelinha da conta.

## Permissões

- `shared/portal-acessos.mjs`: `SECOES_PORTAL` com as quatro seções; `RECURSOS_PORTAL` só com subsistemas (chave `secao:` é recusada em `ACE.PORTAL.CONFIGURAR`). Os ids dos menus não mudaram.
- `worker/banco/portal-politica.mjs`: o nível é só a regra do subsistema (pessoal sobre a do setor; caixa institucional de setor só consulta). As operações do módulo `ec` passam a ser controladas pelo menu da Estrutura (eram pelo do Catálogo).
- Migration `0078_ace_menu_subsistemas.sql` (TRANSFORMACAO_DADOS): leva o limite de cada seção antiga para dentro dos menus, funde o Catálogo na Estrutura (fica o maior nível) e retira as chaves que deixaram de existir; tira Catálogo e Conferência das áreas de permissão.
- `laboratorio/pessoas-reais/acessos-efetivos.mjs` calcula, conta por conta, o nível de cada menu antes (regra de até 09/12) e depois. O `-AtualizarPortais` tira o retrato antes, aplica a 0078 com backup e para com `ACESSOS_EFETIVOS_DIVERGENTES` se qualquer conta mudar, gravando `acessos-0078.json` na pasta de saída. Única mudança prevista: quem tinha o menu da Estrutura num nível maior que o do Catálogo passa a usar a Estrutura nesse nível (antes a tela abria e o serviço recusava).
- Limite conhecido: uma pessoa com vínculo ativo em dois setores, um liberando o menu e o outro a seção, pode ter nível diferente; a conferência acima pega esse caso antes de seguir.

## Verificação

- `tests/banco/menu_subsistemas_0078.test.mjs`: 60 combinações sorteadas de regras pessoais e de setor no esquema da 0077, aplicadas e conferidas conta por conta; casos conhecidos; áreas.
- `tests/frontend/menu-servidores.test.mjs`: seções, rótulos sem "Gerenc.", item ativo da grade, cards por permissão.
- Testes existentes ajustados para o catálogo novo (contagem de rotas, entrada, chaves de seção).
