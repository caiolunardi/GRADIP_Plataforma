# Roteiro da semana de observação

**Pendente. Nenhum dia real foi observado.** A semana só começa em janela autorizada pelo responsável, depois do merge e da publicação. Os números de teste não substituem esta medição.

## Antes de ligar

- [ ] PR integrado e publicado com a chave desligada, com a migration 0081 aplicada.
- [ ] Portal conferido sem mudança: menu igual e um pedido de cada serviço aberto normalmente.
- [ ] Combinado quem faz cada papel abaixo e em que horário o responsável confere.

## Ligar

No painel da Cloudflare, abrir o Worker da equipe (`gradip-servidores-beta`), **Settings**, **Variables and Secrets**, adicionar uma variável do tipo **Text** com nome `CHAMADOS_1A` e valor `observacao`, e publicar com **Deploy** ([documentação](https://developers.cloudflare.com/workers/configuration/environment-variables/)). Não pôr no Worker do aluno. Não usar o tipo JSON, porque o `publicar.ps1` para nesse caso.

Depois, sair e entrar no portal. **Cargos** e **Serviços e destinos** aparecem em Configurações para o mestre.

## Configurar no primeiro dia

1. **Setor de cada serviço:** confirmar os que vieram preenchidos e definir o da etapa da Contabilidade.
2. **Chefias:** uma pessoa em exercício em cada setor que recebe pedido, exceto quando todos os serviços do setor usam “Qualquer pessoa do setor”.
3. **Distribuição:** só mudar onde já existe uma pessoa certa. O resto fica em "A chefia distribui".

## Quem faz o quê

| Papel | O que faz na semana |
|---|---|
| Mestre | Liga e desliga a chave, preenche os cargos, lê a aba Observação uma vez por dia |
| Chefia da Graduação | Trabalha normalmente e confere Serviços e destinos do próprio setor |
| Quem substitui a chefia | Trabalha pelo menos um dia com a substituição em vigor |
| Servidores da Graduação | Trabalham normalmente nos sete formulários, em colação e em diplomas |
| Contabilidade | Confirma pagamentos do BUSP normalmente |
| Contas de setor | Entram como hoje, para o uso aparecer na contagem |

Se um papel não agir na semana, o relatório diz "não medido". Não completar com simulação.

## Leitura diária

Em **Cargos**, aba **Observação**, período **Hoje**.

1. Anotar os cinco totais. Eles somam o período inteiro, mesmo quando a lista ainda está em parte.
2. Ler a frase logo abaixo dos totais. Ela diz em que ponto está a leitura:

   | A tela diz | O que quer dizer | O que fazer |
   |---|---|---|
   | **Lista parcial** | Ainda há partes para carregar | Usar **Mostrar mais** até o fim |
   | **Lista desatualizada** | Entrou registro novo durante a leitura, e a lista não bate com os totais | Usar **Atualizar a lista** e carregar de novo até o fim |
   | **Lista completa** | A lista foi lida até o fim e bate com os totais, em linhas e em ocorrências | Pode anotar o resultado do dia |

3. Anotar cada linha que não seja "Continuaria igual". Elas vêm sempre primeiro, começando por "Passaria a ser recusado".
4. **Só registrar o resultado do dia quando a tela disser "Lista completa".** Se já tinha anotado e a tela passou a "Lista desatualizada", os totais e as linhas precisam ser anotados de novo. Uma recusa só, no meio de milhares de atendimentos iguais, é o caso que mais interessa.

A lista vem em partes de 100 linhas, na mesma ordem toda vez. "Lista completa" vale para o momento da leitura: o que for atendido depois só aparece ao atualizar. Por isso a leitura do dia rende mais no fim do expediente. Se o aviso voltar várias vezes, o portal está em uso naquele instante: esperar alguns minutos e atualizar. Uma mensagem de falha não é um dia vazio: tentar de novo antes de anotar zero.

| O que aparece | O que é | O que fazer |
|---|---|---|
| O serviço está sem setor | Configuração que falta | Aba Setor de cada serviço |
| O setor está sem chefia em exercício | Configuração que falta | Aba Chefias, ou marcar "Qualquer pessoa do setor" no serviço |
| O pedido ainda não tem responsável | Esperado até a 1B, enquanto a chefia distribui | Nada, ou configurar um destino |
| O pedido iria para outra pessoa | Destino diferente do uso real | Trocar o destino, se quem atendeu é quem deve atender |
| O pedido fica com o setor, e a pessoa não tem vínculo nele | Pessoa de fora atendendo | Cadastrar o vínculo em Comunidade IPUSP, se ela atende pelo setor |
| A permissão é só de consulta | Permissão diferente do uso real | Rever em Comunidade IPUSP |
| Foi usada a conta do setor | Prática que a 1B recusará | Combinar o uso da conta pessoal |
| Só a chefia ou só a administração fará isto | Esperado pela arquitetura | Avaliar um cargo, se a pessoa precisa mesmo fazer |
| A lista mostraria só a própria fila | Esperado | Nada |
| A chefia não tem permissão neste serviço | A 1B **abriria** esse acesso | Decidir antes da 1B |
| **O pedido não foi encontrado na hora de medir** | **Possível defeito** | Avisar quem desenvolve, com o dia, a operação e o horário |
| **A operação não foi classificada** | **Defeito** | Avisar quem desenvolve |

**Recusa inesperada** é a linha "Passaria a ser recusado" que continua depois de corrigir a configuração e que o responsável considera trabalho legítimo. As outras são configuração a completar ou regra já decidida.

A coluna `ultima_execucao_id` liga a linha ao evento restrito da auditoria. É por ela que se chega ao caso sem pôr dado de pedido na contagem. A tela mostra o horário da última vez.

Consulta opcional no console do D1, só com contagens:

```sql
SELECT dia, servico_codigo, operacao_codigo, decisao, motivo, papel, resposta_atual, quantidade
FROM ate_observacoes WHERE dia >= date('now','-7 days') ORDER BY dia, decisao, quantidade DESC;
```

**Contagem que falhou.** O registro do Worker traz uma linha `OBSERVACAO_NAO_REGISTRADA`, com a operação e a classe do erro (`LIMITE` ou `BANCO`). A resposta à pessoa não muda. O dia com essas linhas tem contagem incompleta e isso vai no relatório.

## Quando interromper

Desligar a chave na hora se acontecer qualquer um destes:

1. Alguém deixou de fazer algo que fazia antes, em pedido ou permissão, sem ser a trava entre Graduação e Contabilidade.
2. Alguém passou a ver ou fazer algo que não via.
3. Um pedido, um destinatário de e-mail ou uma lista mudou por causa da configuração nova.
4. `OBSERVACAO_NAO_REGISTRADA` em mais de 1% das operações do dia, ou o portal visivelmente mais lento.
5. Nome, e-mail, número USP ou texto de pedido aparecendo na contagem.

Configuração que falta não interrompe. Defeito de medição (as duas linhas em negrito) interrompe a contagem da semana até ser entendido, e não precisa desligar se o trabalho segue normal.

## Desligar

Apagar a variável `CHAMADOS_1A` no mesmo lugar e publicar com **Deploy**. As telas somem, as operações novas param e o portal volta ao comportamento anterior. Cargos, destinos e contagens continuam guardados. Conferir o menu e um pedido de cada serviço.

## Encerrar a semana

- [ ] Sete dias corridos com a chave ligada, incluindo cinco dias úteis de atendimento.
- [ ] Todos os papéis da tabela agiram, ou estão escritos como não medidos.
- [ ] Nenhuma recusa inesperada aberta e nenhuma linha de defeito sem explicação.
- [ ] Todo setor que recebe pedido tem chefia em exercício ou usa “Qualquer pessoa do setor” em todos os serviços. Registrar a exceção e conferir as permissões pessoais do apoio financeiro no BUSP.
- [ ] Volume real anotado ao lado da hipótese D-27 (8 pessoas e até 300 pedidos).

Só com isso marcado a 1B pode ser pedida. O relatório leva contagens e decisões, sem dado de pedido.
