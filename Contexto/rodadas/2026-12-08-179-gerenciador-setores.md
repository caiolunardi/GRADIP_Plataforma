# Rodada 179 — gerenciador de setores

08/12/2026, Brasília. Feita pelo Claude a pedido do responsável: "Quero um gerenciador de setores. Para eu poder criar, editar e excluir setores existentes. Quero cadastrar nome do setor, sigla, localização, telefone e e-mail do setor. […] A princípio o gerenciador de pessoas e setores aparece só pra mim, mas quero ter a liberdade de dar permissão para outros acessarem também." Objetivo dele: deixar os setores prontos para vincular as pessoas e depois testar o "ver como" das secretarias na grade.

Base: `main` em `982a6aa`. Branch `claude/gerenciador-setores-20261208`.

## Entregas

- **Campos novos:** localização e telefone opcionais em `ins_unidades` (migration aditiva 0076), gravados com trilha em `aud_alteracoes`. Nome, sigla, tipo, e-mail do setor (caixa em `ins_contatos_setor`) e ativo continuam como na rodada 174.
- **Excluir:** nova operação `INS.SETORES.EXCLUIR`. Só sai a unidade que nada usa (vínculo de pessoa, mesmo encerrado; conta de setor; atribuição ou escopo; admissão; regras de acesso; curso; disciplina; ajuste; turma, ministrante, entrega ou aval da grade). A caixa institucional do próprio setor sai junto. Com uso, a resposta é `SETOR_EM_USO` e o caminho continua sendo desativar. A 0076 troca o gatilho `ins_unidades_sem_exclusao` (que recusava apagar qualquer unidade) por `ins_unidades_exclusao_sem_uso`, que recusa com o mesmo critério também fora do Worker. A trilha guarda os valores apagados.
- **Acesso:** o menu **Setores** entrou na matriz do portal (seção Configurações, módulo `ins`). Nível 1 consulta; nível 2 cria, edita, desativa e exclui. De saída só o administrador mestre tem o menu (ninguém mais tem regra para ele). O mestre libera a uma pessoa ou a um setor em Pessoas → Configurar acessos → Configurações → Setores. As três operações exigem o mestre ou o menu Setores; no portal real, a guarda do menu exige o nível 2 para alterar. Pessoas já era um menu liberável e não mudou (a edição de cadastro continua só do mestre, decisão de 06/12).
- **Tela:** Setores mostra a tabela com sigla, nome, tipo, localização, telefone, e-mail, número de pessoas com vínculo ativo e situação; Excluir só aparece no setor sem uso. Quem tem só consulta vê a tabela sem formulário nem botões. A antiga caixa "Gerenciar setores e departamentos" da lista de Pessoas virou "Acessos dos setores e departamentos": mantém o "Configurar acessos" de cada setor e aponta para o menu Setores para cadastrar e editar (eram dois cadastros diferentes do mesmo setor).
- Lista do worker do portal e `MIGRATIONS_ADITIVAS` do `-AtualizarPortais` com a operação e a migration novas; dicionário de dados e `campos.mjs` regerados.

## Verificação (local, dados fictícios)

- Telas 232/232; banco 433/433 (inclui setores 4/4: trilha dos campos novos, exclusão sem uso, `SETOR_EM_USO`, versão superada, e o portal real com o menu Setores em 0, 1 e 2 concedido pelo `ACE.PORTAL.CONFIGURAR`); arquitetura 11/11 com a nova exceção de exclusão registrada.
- Chromium: jornada de Setores (cadastrar com localização e telefone, editar, excluir setor sem uso, vincular pessoa, Excluir some do setor em uso) 1/1; formulários e central 2/2.
- `migracoes.mjs conferir` 227/227; `ddl.mjs conferir`, `dicionario --conferir` e `campos --conferir` sem problema.
- Falham igual na `main`, sem relação com esta rodada: a jornada de Pessoas da demonstração (410, a demonstração venceu em 02/12) e a jornada do portal real na contagem de serviços do aluno em Formação e conclusão (2 em vez de 3).

Nenhuma publicação, migration remota ou dado real. Na publicação, o `-AtualizarPortais` aplica a 0076 com cópia de segurança; o adaptador não muda.
