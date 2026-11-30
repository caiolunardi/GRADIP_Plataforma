# Congregação — roteiro de 15 minutos, 30/11/2026

**Mensagem:** automações já ajudam o Serviço de Graduação; o próximo passo é reunir o atendimento de alunos e equipe numa experiência integrada.

| Tempo | Mostrar | Ideia a transmitir |
|---|---|---|
| 0:00–1:30 | Abertura curta | Receber, conferir, registrar e acompanhar demandas fazem parte do mesmo atendimento. |
| 1:30–9:00 | Três exemplos dos Apps Scripts em uso | Para cada um: rotina anterior, automação e benefício. Usar dados fictícios/ocultos e só números medidos. |
| 9:00–9:30 | Home pública do portal do aluno | “Para terminar, mostro um piloto de como essas experiências podem ficar reunidas.” |
| 9:30–11:00 | Abrir Trancamento Total e entrar com Google | Mostrar nome, número USP, e-mail e ingresso já carregados do cadastro. Conferir, justificar e enviar; mostrar protocolo. |
| 11:00–13:00 | Gerenciador, no portal dos servidores | Abrir e concluir o mesmo pedido, usando a mesma conta de teste com permissão de equipe. |
| 13:00–14:30 | Voltar ao aluno | Consultar a situação atualizada. Deixar o portal na tela; outros módulos continuam em prévia. |
| 14:30–15:00 | Margem | Fechamento ou uma pergunta. |

## Preparação, antes da reunião

1. O Grok deve concluir o [encaminhamento Google](../laboratorio/trt-demo/README.md): gate, publicação, primeiro login do aluno, confirmação nominal do vínculo de teste, atendimento e conferência. Esses passos não fazem parte da apresentação.
2. No **computador que será usado na Congregação**, ensaiar os dois links com a conta institucional escolhida: [formulário](https://gradip-plataforma-beta.gradip-usp.workers.dev/#/aluno/trancamento-total) e [gerenciador](https://gradip-servidores-beta.gradip-usp.workers.dev/#/servidor/gerenciador-trancamento). As sessões do PC do trabalho não serão transferidas.
3. Entrar no Google e resolver eventual seleção de conta/consentimento antes de projetar. Deixar a equipe pronta. Para mostrar o botão Google ao vivo, sair **da conta no formulário GRADIP**, mantendo o Google conectado no navegador; verificar esse caminho no ensaio.
4. Conferir o cadastro de teste: nome e e-mail escolhidos pelo responsável, número USP fictício 9900003, ingresso 2024. Não expor dados de outros alunos.
5. Concluir os pedidos de ensaio pendentes pelo gerenciador. Preservar os históricos e começar a apresentação com o formulário pronto para outro pedido.
6. Guardar a gravação de reserva no computador e abri-la antes. A gravação local usa Google simulado: se precisar dela, identificá-la como gravação do piloto, sem tratá-la como prova do login real.

## Falas úteis

Ao abrir o formulário: **“O aluno entra com sua conta Google e o sistema carrega os dados que já estão no cadastro.”**

Ao enviar: **“Este piloto usa cadastro acadêmico de teste; não altera a matrícula nem envia e-mail real.”**

Ao concluir no gerenciador: **“É o mesmo pedido, recebido pela equipe e acompanhado pelo aluno.”**

Não explicar OAuth, Docker, migrations, número de testes ou a confirmação técnica de preparação. Não prometer datas para outros módulos. Se o acesso ao vivo falhar, usar a gravação e seguir a apresentação.

**Estado em 28/11:** implementação Google no PR #38 com gate local 24/24, quatro builds e dois dry-runs aprovados; a conferência Windows, publicação e ensaio Google real ainda dependem do PC autorizado. A autenticação anterior por código foi substituída. Este roteiro não declara homologação institucional concluída.
