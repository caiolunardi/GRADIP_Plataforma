# Rodada 242. Frente B: avisos do BUSP ao Apoio Financeiro (29/12/2026)

Correção pequena, em PR próprio e em rascunho. Só o Worker muda. Sem migration, sem Apps Script, sem publicação, sem envio real e com dados fictícios.

## Pedido

O responsável autorizou a Frente B às 23h35 de Brasília, durante o recesso. O link do painel continua no e-mail e o CPF fica só no painel. A regra é a AVI-R14 da [arquitetura dos chamados](../../docs/chamados/rev-02/CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md) (N-02, AUD-05 e SEG-R03).

## O defeito

1. Os avisos de pedido novo e de cancelamento da 2ª via por perda ou extravio levavam o CPF do aluno.
2. O aviso de pedido novo usava sempre o e-mail do aluno como endereço de resposta. O adaptador recusa resposta fora de `usp.br`. Com aluno de Gmail, o e-mail ao Apoio Financeiro falhava em definitivo e o pedido só aparecia no painel.
3. O aviso de cancelamento não trazia o link do painel.

## O que mudou

Em `worker/banco/modulos/busp.mjs`, nas operações `BUSP.PEDIDO.ENVIAR` e `BUSP.ALUNO.CANCELAR`:

| Ponto | Antes | Agora |
| --- | --- | --- |
| CPF | Nos dois avisos | Em nenhum. Continua na ficha do pedido, no Painel BUSP |
| Link do painel | Só no pedido novo | Nos dois |
| Protocolo | Só no cancelamento | Nos dois |
| Resposta, aluno com e-mail da USP | Aluno no pedido novo, nenhum no cancelamento | Aluno nos dois |
| Resposta, aluno com outro e-mail | O pedido novo não saía | `gradip@usp.br` nos dois, e ambos saem |

No pedido novo de aluno sem e-mail da USP, o texto avisa que a resposta vai para a Graduação e pede que se escreva para o endereço do aluno. Sem isso, alguém poderia responder ao aviso com o QR Code e ele não chegaria ao aluno.

## Relação com o legado e com decisões anteriores

O contrato da 2ª via mandava o CPF no e-mail, e o responsável confirmou isso em 05/12/2026, antes de as pessoas do Apoio Financeiro terem acesso ao painel, o que aconteceu hoje. A decisão de hoje substitui aquela confirmação. BUSP-R03 e BUSP-R05 foram revistas em [REGRAS_DE_NEGOCIO.md](../../docs/banco/REGRAS_DE_NEGOCIO.md). Destinatário, assunto, momento do envio e recibos do aluno não mudam.

## Provas

| Verificação | Resultado |
| --- | --- |
| `AT-07`, cinco endereços (USP, subdomínio da USP, Gmail e dois domínios parecidos), pedido e cancelamento, com a mensagem passando pelo adaptador real em modo de produção e Google simulado | 5 de 5 |
| Os mesmos cinco casos sobre o código da `main` `6fb05ca` | 5 de 5 falham, o que confirma o defeito |
| Suíte da 2ª via, observação da 1A, telas do BUSP e as duas jornadas de produção do BUSP | Passam |

CI do SHA final na descrição do PR. Os testes não provam a entrega real pelo Gmail.

## Registro da 1A

A rodada 241 foi escrita antes de a chave ser ligada. Depois dela, o responsável:

- ligou `CHAMADOS_1A=observacao` às 23h06 no Worker da equipe e conferiu que as telas apareceram;
- pôs a etapa financeira do BUSP no setor de Apoio Financeiro, com "Qualquer pessoa do setor", e corrigiu a sigla do setor no cadastro. Nenhum código depende da sigla;
- cadastrou as pessoas do Apoio Financeiro com permissão pessoal no Painel BUSP;
- deixou em exercício as chefias do Serviço de Graduação e do Apoio Financeiro.

A equipe da Graduação ainda precisa ser cadastrada e entrar uma vez. Os sete dias só contam a partir do primeiro atendimento de verdade.

## Limites e próximos passos

- Mensagens já enviadas continuam com o CPF nas caixas de e-mail e em `int_mensagens`. Esta correção vale para os pedidos novos.
- O link abre a lista do painel, e não o pedido. O protocolo no aviso ajuda a encontrá-lo.
- Depois do merge, publicar com `publicar.ps1`, que conserva a chave da 1A. O Apps Script não precisa ser atualizado.
- Para voltar atrás, basta publicar a versão anterior do Worker. Nada muda no banco.
