# O — Prova de extensibilidade: salas de estudo (100% fictícia)

**Pergunta de arquitetura:** consegue-se adicionar um módulo com entidades, estados, permissões e auditoria, sem alterar as tabelas existentes de solicitação/grade/diploma?

`sql/003_extension_spacestudy.sql` acrescenta três tabelas `study_room`, `study_room_reservation`, `study_room_reservation_history` e triggers de autorização, janela e conflito. Reutiliza `person`, `org_unit`, `auth_grant`, `security_audit_event`; não cria um novo cadastro de aluno nem um novo login. Um aluno fictício reserva sala do instituto fictício; tentativa de sobrepor períodos é recusada pela regra de overlap. Concessão de capacidade `study_room.book` é checada na escrita, a trilha é preservada.

## Invariantes exigidos

- Reserva só aceita `start_at < end_at`, sala ativa, usuário identificado e permissão do módulo na unidade.
- Duas reservas simultâneas da mesma sala não podem se sobrepor; `start < otherEnd AND end > otherStart` define conflito, enquanto adjacência é permitida.
- Recusa por conflito ou grant inválido não gera reserva parcial ou evento de sucesso.
- Nenhuma tabela do domínio curricular, diploma ou solicitação precisou ser alterada; o schema cresce por nova área.

## Resultado

A suíte SQLite executou os casos reserváveis, conflito e auditoria. Contudo, a arquitetura de produção ainda exige política de acesso a leitura de salas, cancelamento, arbitragem de prioridades, fuso horário, capacidade, identificação do responsável e migração própria. Este módulo é **laboratório de extensão, não funcionalidade solicitada nem implantada**.
