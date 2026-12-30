# O que aproveitar do Chamados da USPdev

Leitura do código e dos manuais de [uspdev/chamados](https://github.com/uspdev/chamados) em 24/12/2026, versão 3.1.0 ([`e047d43`](https://github.com/uspdev/chamados/tree/e047d4318cd8ef4fc4ba2ea2695bfc625195a519), de 16/12/2026). O sistema não foi instalado nem executado. Ele nasceu para informática e manutenção predial e pode atender outros serviços.

**Conclusão: serve de modelo, não de base.** É uma aplicação PHP/Laravel, com MariaDB, senha única e Replicado, e precisa de servidor próprio. O GRADIP roda em Workers e D1. Instalar ao lado criaria um segundo lugar para o aluno pedir coisas, com outro login.

**Licença:** o `composer.json` declara MIT, mas o repositório não tem o arquivo da licença. Estudar o funcionamento não pede nada. Se algum trecho de código for copiado, confirmar a licença antes e manter o crédito.

## Aproveitar

| Ideia | Como funciona lá | Como ficaria aqui |
| --- | --- | --- |
| **Fila por assunto** | Cada fila tem setor, gerentes, atendentes, instruções e estado (em elaboração, em produção, desativada). [`Fila.php`](https://github.com/uspdev/chamados/blob/e047d4318cd8ef4fc4ba2ea2695bfc625195a519/app/Models/Fila.php) | Assuntos do "Outros", cada um com a sua equipe. Um assunto em elaboração não aparece para o aluno |
| **Instruções no topo** | Texto da fila, mostrado antes do formulário | Diz o que ter em mãos e quando o assunto tem formulário próprio, com o link |
| **Campos próprios, sem programar** | A equipe monta os campos (texto, caixa de texto, número, data, lista), diz se são obrigatórios e quais só o atendente vê | O histórico de um formado pede ano de conclusão e documento; outro assunto não precisa disso |
| **Conversa no chamado** | Solicitante e atendente trocam comentários, e as mudanças de situação entram na mesma linha do tempo. [`Comentario.php`](https://github.com/uspdev/chamados/blob/e047d4318cd8ef4fc4ba2ea2695bfc625195a519/app/Models/Comentario.php) | É o que mais falta no GRADIP: hoje o aluno não responde dentro do pedido |
| **Atender e atribuir** | Sem triagem, qualquer atendente clica em "Atender". Com triagem, o gerente distribui | As duas formas, escolhidas por assunto |
| **"Aguardando solicitante"** | Situação à parte, para quando a equipe depende de uma resposta | O chamado sai da fila de pendências da equipe e volta quando o aluno responde |
| **Anotação interna** | Campo que só a equipe da fila vê | Já existe no GRADIP (`sol_notas`) |
| **Reabrir por 10 dias** | Depois de fechado, um comentário reabre o chamado por 10 dias. Passado o prazo, é preciso abrir outro. [`Chamado.php`, linhas 324 a 354](https://github.com/uspdev/chamados/blob/e047d4318cd8ef4fc4ba2ea2695bfc625195a519/app/Models/Chamado.php#L324-L354) | A mesma regra. O número de dias é do mandato |
| **Avisar a equipe certa** | Sem triagem, o chamado novo avisa a fila toda; com triagem, só os gerentes. Cada pessoa pode desligar os avisos de uma fila | Central de notificações para todos e e-mail conforme o assunto |
| **Link direto para o assunto** | Cada fila tem um endereço curto | O site da Graduação aponta direto para o assunto certo |
| **Planilha por fila e ano** | Baixa os chamados com os campos próprios | Relatório para a chefia, sem o texto livre por padrão |

## Adaptar

- **Situações.** Lá cada fila cria as suas, com nome livre. Aqui, um conjunto pequeno e igual para todos os assuntos, para a lista do aluno e a Central continuarem entendendo o que é pendência.
- **Número.** Lá é sequencial por ano, calculado como "maior número mais um". O GRADIP já tem numeração por tipo e semestre, gravada junto com o pedido (`sol_sequencias_protocolo`).
- **Anexos.** Lá aceita DOC, DWG, XML e ZIP e guarda no servidor. Aqui valem PDF, JPEG e PNG, com o arquivo no Drive (DOC-R05).
- **Edição.** Lá o autor pode mudar o texto do chamado e, se a fila permitir, o próprio comentário por algumas horas. Aqui o que foi enviado fica como está, e a correção entra como mensagem nova.

## Não levar

- **Chamado vinculado que abre o outro.** Quem participa de um chamado passa a ver os vinculados a ele. [`ChamadoPolicy.php`, linhas 33 a 50](https://github.com/uspdev/chamados/blob/e047d4318cd8ef4fc4ba2ea2695bfc625195a519/app/Policies/ChamadoPolicy.php#L33-L50). Com dados de alunos, isso mostraria o caso de uma pessoa a outra. Se houver vínculo aqui, só a equipe vê.
- **Observador acrescentado pelo solicitante.** Lá, qualquer participante inclui outra pessoa no chamado. Aqui, só a equipe.
- **Texto do chamado no registro técnico.** Lá, a edição grava o assunto e a descrição antigos no log do servidor. Aqui, texto livre não vai para log nem para a auditoria (AUD-R04).
- **Patrimônio, setores do Replicado e foto.** Não se aplicam.

## O que ele não resolve

- **Prazo.** Não encontramos prazo de resposta, contagem de dias úteis nem aviso de atraso. O único prazo é o da reabertura.
- **Quem é de fora.** A entrada é por senha única ou por usuário local, criado pelo administrador. Um formado antigo não abre chamado sozinho.

Os dois são requisitos do "Outros" e serão desenhados aqui. Ver [BASE_NO_GRADIP.md](BASE_NO_GRADIP.md).
