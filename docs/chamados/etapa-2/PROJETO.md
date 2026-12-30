# Chamados, etapa 2: projeto

Fontes: [CHAMADOS-ARQ-01, revisão 02](../rev-02/CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md), [CHAMADOS-ARQ-02, avaliação](../avaliacao/CHAMADOS-ARQ-02_AVALIACAO_E_REGISTROS.md), [cronograma](../CRONOGRAMA.md) e as decisões do responsável em `Contexto/DECISOES.md`. Onde este projeto escolhe um caminho técnico diferente do contrato da §13.2, a seção "Diferenças" diz qual e por quê.

## 1. O que entra

"Outros assuntos" para quem tem cadastro: abrir, conversar, acrescentar, cobrar, cancelar e reabrir; o registro pela equipe; a conversa da equipe com nota interna, previsão, espera de outra área, mudança de assunto e conclusão; prazo em dias úteis com calendário único; os avisos por e-mail a quem pediu; os avisos de transferência; o reenvio do e-mail que falhou; o resumo diário da chefia; a avaliação por estrelas, com lista e planilha da chefia; e as configurações que isso pede.

Ficam para depois: pareceres (2B); arquivo enviado pela equipe, arquivo interno e anexo modelo (3); prazo e estrelas nos formulários (4); quem não tem cadastro (5 e 6).

## 2. A chave

Não há variável nova na Cloudflare. A chave é uma linha de `cha_entradas`, gravada só pelo mestre na tela Cargos, em três posições:

| Posição | O que muda |
| --- | --- |
| `DESLIGADA` (sem linha) | O portal é o da etapa 1B. Os assuntos ficam inativos em `ate_servicos`, e nenhuma tela mostra chamado |
| `EQUIPE` | A equipe configura assuntos, prazos e respostas prontas, registra e atende. Quem pede não abre |
| `ABERTA` | Quem tem cadastro também abre, e os textos dos e-mails passam a apontar para o portal |

Sair de `DESLIGADA` exige as filas da 1B em vigor. Voltar de `ABERTA` para `EQUIPE` só impede pedido novo; os abertos seguem. Ir para `DESLIGADA` é recusado enquanto houver chamado aberto, e a tela diz quantos. Desligar as filas da 1B também é recusado enquanto os chamados não estiverem desligados. É a trava da §18.4.

## 3. Decisões técnicas

1. **Cada assunto é um serviço.** Um assunto é uma linha de `ate_servicos` com o código `CHA.<NOME>` e uma linha de `cha_assuntos` com a orientação e o público. Setor, destino, prazo, alcance, fila, transferência, lote e afastamento da 1A e da 1B valem para os chamados sem outra regra. O código é criado do nome e não muda depois.
2. **Mudar o assunto é uma movimentação.** O item passa ao serviço do assunto novo, com o responsável e o setor de onde veio, e a troca fica em `cha_classificacoes`. O item antigo não aparece, porque a fila é lida pelo assunto atual. Se o assunto novo é de outro setor, o pedido vai para a entrada de lá (DIS-R08).
3. **Ciclo, pausa, previsão, cobrança e avaliação ficam em `ate`**, pela origem e pelo identificador, e não em `cha`. A etapa 4 usa as mesmas tabelas para os formulários.
4. **O prazo é contado no banco**, na mesma gravação, com a data no calendário de Brasília: a partir do dia seguinte, sem sábado, domingo e dia sem expediente. A pausa guarda o saldo de dias úteis; a volta conta a partir do dia seguinte com esse saldo.
5. **Voltar de "Outra área"** por lembrete ou por prazo vencido é gravado pela rotina de cinco minutos. O pedido posto em espera já vencido fica em espera até o lembrete, e continua contado como atrasado; sem isso, ele voltaria em minutos e a espera não serviria para nada.
6. **Avisos com espera de dez minutos** usam a data de disponibilidade da fila de saída. Uma segunda resposta em menos de dez minutos não cria outro e-mail; concluir cancela o aviso de resposta que ainda não saiu.
7. **O desfecho fica no ciclo.** `cha_chamados` não tem cópia. A visão `ate_vw_conclusoes` ganha os chamados e o número do ciclo, e dá setor e responsável de cada conclusão sem olhar o presente.
8. **Verificação contra robôs** com o Turnstile da Cloudflare, se as duas chaves estiverem configuradas. Sem elas, vale a saída prevista na CMP-R09 para quando a verificação está fora do ar: esperar até dez minutos, com tudo guardado.
9. **Arquivo de quem pede** segue o caminho dos formulários: o registro entra com a mensagem e o arquivo sobe depois, direto ao adaptador. A pasta é do chamado, fora das pastas dos alunos, pelo contrato que o adaptador já tem para pedido sem cadastro confirmado. O Apps Script não muda.

## 4. Ressalvas do cronograma

| Ressalva | Como fica |
| --- | --- |
| 01, oferta e participação | Oferta de uma conclusão é o e-mail "Pedido concluído" enviado daquele ciclo, ou o cancelamento feito pela própria pessoa, ou a avaliação recebida. É uma união por conclusão: conta uma vez, e toda resposta está no denominador |
| 02, convite por ciclo | `cha_notificacoes.ciclo` liga o aviso, a falha e o reenvio à conclusão certa |
| 04, origens distintas | `cha_chamados.origem_codigo` diz quem abriu e por onde; `ate_avaliacoes.origem` diz onde o pedido mora (`CHA`, `SOL`, `DIP`); `entrada_codigo`, por onde a nota chegou |
| 05, sigilo do resumo | O resumo do servidor só muda de cinco em cinco respostas: mostra as primeiras 5, 10, 15. Assim, a diferença entre dois resumos nunca é uma nota só |
| 06, responsável na conclusão | A visão das conclusões usa a ordem da auditoria; reabrir, transferir e mudar o assunto depois não mudam a primeira linha |

## 5. Diferenças em relação à arquitetura

1. Ciclo, pausa, previsão e cobrança ficam no módulo `ate` (a §13.2 os lista em `cha`), pela razão do item 3.
2. A chave é gravada no banco, com três posições, em vez de só ligada e desligada.
3. O pedido posto em espera de outra área já vencido só volta pelo lembrete (item 5).
4. O autor do dia sem expediente é lido da auditoria, e não de uma coluna, para o módulo institucional continuar sem depender do de pessoas.
5. O registro do assunto é `ate_servicos` mais `cha_assuntos` (item 1).
