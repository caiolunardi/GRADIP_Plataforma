# Rodada 055 — Decisões de entrada do P3 e mandato 09

Em 17/11/2026, Caio Lunardi, responsável pelo projeto e chefe do Serviço de Graduação, aprovou a DP-02, a DP-09, a DP-10 e a DP-21 nos termos da rodada 054. Ele deu, nessa função, o aval institucional para a DP-10 e a DP-21 previsto na D-039. A aprovação está na D-045. [D-045](../DECISOES.md#d-045--aprovação-das-decisões-de-entrada-do-p3-do-banco-17112026) · [Rodada 054](2026-11-17-054-banco-aceite-p2-e-decisoes-p3.md)

| Decisão | Regra aprovada |
|---|---|
| DP-02 — Contas de setor | Perfil `LEITOR` limitado às operações concedidas no escopo da unidade. Alterações feitas por usuários exigem conta pessoal. O Worker recusa a escrita de uma identidade de setor mesmo se houver atribuição de escrita por engano. |
| DP-09 — Selo e âncora | Selo SHA-256 encadeado, em ordem de evento, no formato versionado do projeto. Exportação diária da última sequência selada e do hash para planilha institucional com edição restrita, fora do D1. |
| DP-10 — Navegação e buscas | Eventos de navegação selecionados por **30 dias**, com módulo, código e sessão interna. A busca registra ocorrência e quantidade de resultados. Termos, parâmetros da URL e tokens ficam omitidos nos eventos e logs. A abertura da ficha integra a trilha administrativa. |
| DP-21 — Valores na trilha de alterações | Manter a identificação técnica do registro e do ator, o horário, o campo e a operação. Em identificação do aluno, dados N3 e texto livre, marcar `valor_omitido = 1`. Gravar antes e depois de campos estruturados habilitados. A cópia de valores pessoais N2 depende de lista de campos e prazo definidos na DP-11. |

O prazo de 30 dias se aplica à navegação. A retenção da trilha administrativa e a lista de valores pessoais N2 que podem ser copiados seguem a DP-11. Até a definição de lista e prazo, a trilha registra a mudança desses campos com omissão do valor. Para o texto livre, a aprovação adota a marca de alteração na trilha da plataforma, inclusive nas observações de Habilitações.

## Mandato 09 para o Claude

Implemente localmente o P3 do banco GRADIP. Entregue um PR em rascunho com código e testes reproduzíveis para autenticação, autorização, adaptador Google de teste e as regras de auditoria aprovadas na D-045.

### Base e escopo

- Parta exatamente de `0179512bea7de832b0888031e8e1f505182f625a`, HEAD aceito do PR #21. Crie uma branch própria para o P3 e abra o PR em rascunho com base em `claude/p2-migrations-nucleo`. O revisor deve conseguir separar as mudanças do P3 do P2 aceito. [Aceite do P2](2026-11-17-054-banco-aceite-p2-e-decisoes-p3.md) · [Base do P3](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0179512bea7de832b0888031e8e1f505182f625a/docs/banco/PLANO_IMPLEMENTACAO.md#6-pacote-p3-acesso-e-adaptador)
- Use D1 local e dados fictícios. O roteiro de homologação deve listar o cliente OAuth interno a configurar no Workspace, o projeto e as pastas do Google de teste e os segredos a provisionar pelo canal de configuração do Worker. As operações remotas seguem o plano do P3 e a divisão da D-040.
- Leia `AUTENTICACAO_E_PERMISSOES.md`, `INTEGRACOES_GOOGLE.md`, `INTEGRIDADE_E_CONCORRENCIA.md` §§ 3 e 7, `GOVERNANCA.md` §§ 2 e 5 e `ADR-B006-google-por-adaptador-e-fila.md`. Reutilize a unidade de trabalho auditada do P2 e os dois registros de migrations. Para mudanças de esquema ou catálogo, use migrations novas e atualize o DDL anotado no mesmo PR.

### Autenticação e autorização

1. Implemente a sessão sobre a identidade Google validada no Worker segundo a D-013. Confira assinatura, emissor, público, validade, e-mail verificado e domínio hospedado permitido. Resolva a identidade por provedor e sujeito. Vincule a pessoa conforme ACE-R07 e conserve o estado pendente quando o cadastro exigir vínculo manual. Use parâmetros de ambiente para os clientes e domínios do Workspace que serão confirmados em homologação. [Contrato de autenticação](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0179512bea7de832b0888031e8e1f505182f625a/docs/banco/AUTENTICACAO_E_PERMISSOES.md)
2. Emita cookie de sessão HttpOnly, Secure e SameSite com token aleatório e persista apenas seu hash. Implemente proteção contra requisições forjadas, encerramento, expiração e revogação. Parametrize os prazos e a atualização de último uso. Entregue os valores propostos para equipe e alunos e exercite expiração com relógio controlado nos testes.
3. Autorize cada operação no servidor por perfil e recurso. A checagem prévia orienta a resposta. A guarda da escrita consulta atribuição, sessão, versão e instante no D1, dentro do batch, conforme ACE-R09. Aplique a regra de conta de setor no servidor. Exercite a regra com atribuição de escrita na massa fictícia e confira a recusa auditada.

### Fila e adaptador Google

4. Implemente reserva e conclusão das tarefas do catálogo `int_tipos_tarefa` no Worker e o adaptador Apps Script. Use o contrato de identidade do adaptador da seção 2 de `INTEGRACOES_GOOGLE.md`. Para o HMAC previsto como alternativa no ADR-B006, registre o resultado do ensaio que justifique a escolha e siga o procedimento de segredos do plano.
5. A reserva da I-4 usa identificador por tentativa e prazo no relógio do banco. A conclusão confere a tentativa ativa e a vigência na escrita. Trate concorrência, repetição e desenlace incerto. Encaminhe e-mail em `ENVIO_INCERTO` à reconciliação, com reprocessamento somente após a decisão prevista no contrato. Teste a idempotência de todos os tipos de tarefa.
6. Prepare a reconciliação diária e o ensaio da opção (c) da DP-08 com arquivo fictício, bilhete de uso único e conferência do SHA-256. Exercite os fluxos com simuladores na suíte local e separe os passos que dependem da conta Google de teste, como recebimento do arquivo, cotas e descoberta de arquivo movido. [Contrato do adaptador](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0179512bea7de832b0888031e8e1f505182f625a/docs/banco/INTEGRACOES_GOOGLE.md)

### Auditoria

7. Execute o selo `aud-selo/1` na rotina agendada. Use a tarefa `AUD.ANCORA.EXPORTAR` para publicar sequência e hash em planilha externa de teste na homologação. A exportação repetida deve corresponder à mesma âncora. Exercite a conferência contra uma âncora que o banco restaurado já não alcança. [Contrato do selo](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0179512bea7de832b0888031e8e1f505182f625a/docs/banco/INTEGRIDADE_E_CONCORRENCIA.md#73-selo-encadeado-e-âncora)
8. Implemente a DP-10 com prazo de 30 dias para `aud_navegacao`. Calcule a expiração pela data de recebimento no servidor. Restrinja os campos do evento ao contrato aprovado. Teste a contagem de resultados, a omissão de termos e tokens e o registro administrativo da abertura de fichas. O expurgo da navegação respeita seu prazo próprio.
9. Aplique a DP-21 em `aud_alteracoes` e nos detalhes associados. Registre antes e depois só dos campos estruturados habilitados. Para os campos omitidos, preserve o evento e `valor_omitido = 1`. Use casos fictícios de nome, Nº USP, e-mail, N3, N2 pessoal e texto livre para verificar a omissão e um caso de campo de estado para verificar a trilha completa.

### Evidências para revisão

- Execute a suíte do P2 no D1 local e entregue o roteiro local do P3 com matriz de resultados. Inclua recusas por cliente ou domínio incorreto, token expirado, perfil e escopo indevidos, sessão bloqueada, encerrada ou expirada e atribuição revogada ou vencida. Teste C12 e C13 com mudança entre checagem prévia e batch. No roteiro de homologação, repita esses cenários com identidade Google de teste.
- Para fila e auditoria, cubra disputa de reservas, conclusão com tentativa errada ou vencida, retomada, idempotência de cada operação externa, divergência da âncora, retenção de navegação e omissão de valores. Use dados sintéticos e um destino de e-mail de teste nas instruções de homologação.
- Registre SHA, versões, comandos, saídas e critérios aprovados e pendentes, conforme a validação local da D-042. Atualize a documentação de acesso, auditoria e integração com a D-045. Entregue o PR em rascunho ao revisor independente com o roteiro de homologação e as dependências operacionais identificadas.
