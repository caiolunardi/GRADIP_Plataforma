# Portal do aluno: Pedidos, Informações acadêmicas e Atendimento online

Organização em vigor desde a rodada 226 (24/12/2026). Substitui as [cinco seções](ALUNO_POR_SECOES.md) da rodada 145.

## Menu

| Entrada | Endereço | O que tem |
| --- | --- | --- |
| Pedidos (página inicial) | `#/aluno/pedidos` | O que a pessoa já pediu e o caminho até cada formulário |
| Informações acadêmicas: Grade horária | `#/aluno/grade-aluno` | Sem mudança |
| Informações acadêmicas: Contagem de créditos | `#/aluno/contagem-creditos` | Sem mudança |
| Atendimento online | `#/aluno/atendimento-online` | WhatsApp, balcão e e-mail |

O celular tem as mesmas entradas. Um formulário aberto mantém Pedidos aceso no menu, e o "Voltar aos pedidos" leva para lá.

`painel-solicitacoes`, `meus-pedidos`, `formacao-conclusao`, `beneficios-servicos` e `intercambistas` continuam valendo e abrem Pedidos. Esses endereços estão nos botões dos formulários, em e-mails já enviados e nos favoritos de quem usa. Os endereços dos formulários não mudaram.

## Meus pedidos

Pede login. Duas listas, com o total de cada uma:

- **Em andamento:** estado de classe `ABERTA` no banco.
- **Concluídos:** classe `ENCERRADA`. Inclui os atendidos, os indeferidos e os cancelados. A 2ª via do BUSP também entra aqui depois do aviso de retirada, porque não há mais passo no sistema.

Aparecem os sete tipos de pedido, inclusive os dos intercambistas, que antes ficavam fora. O pedido aberto toma o lugar da lista e traz o comprovante, a decisão de cada disciplina, o andamento e os anexos. Quem ainda não entrou vê o convite para entrar, sem mensagem de erro.

O aviso de novidade fica na aba Concluídos até ela ser aberta.

## Novo pedido

É pública. Cada tipo aparece em um de dois grupos, conforme o período cadastrado em Formulários e períodos:

- **Disponíveis agora:** abre o formulário. Mostra até quando recebe ou "Recebe pedidos o ano todo".
- **Fora do período:** aparece e não abre. Mostra "Disponível de dd/mm/aaaa a dd/mm/aaaa"; sem período cadastrado, "Período ainda não divulgado".

A hora só aparece quando a janela não começa à meia-noite ou não termina no fim do dia. Os intercambistas têm grupo próprio, com inclusão e exclusão em português e inglês. Se a consulta dos períodos falha, nenhum formulário abre e aparece "Tentar novamente". O serviço no servidor continua sendo quem aceita ou recusa o envio.

No fim da página: "Não achou o que precisa? Fale com o atendimento." O tipo "Outros" fica para o [sistema de chamados](../chamados/README.md) e não aparece.

Para acrescentar um tipo de pedido, inclua-o em `tiposDePedido` (`src/modules/aluno-pedidos.js`) e em `NATIVOS` (`src/modules/catalogo-formularios.js`). Um teste recusa a lista que não bate.

## Atendimento online

Texto da página do painel antigo, com o balcão e o e-mail ao lado. WhatsApp das 9h às 17h; balcão das 14h às 18h. O aviso de "dentro" ou "fora do horário" usa a hora de São Paulo e não conhece feriados.

O QR code e o botão abrem o mesmo endereço. Se o número ou a mensagem mudar em `src/modules/atendimento.js`, gere outro QR code, leia-o e atualize o teste, que guarda o desenho e o endereço já conferidos.
