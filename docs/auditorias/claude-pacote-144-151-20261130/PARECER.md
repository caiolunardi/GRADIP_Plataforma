# Auditoria independente — pacote das rodadas 144 a 151

**Data:** 30/11/2026. **Auditor:** Claude, só leitura (sem commit, PR, deploy ou acesso remoto).
**Escopo:** diff `b2ed53e` (ponta do PR #44) → `057eb8a` (revisão publicada informada), 118 arquivos. Rodadas: 144 (login no menu e e-mail alternativo), 145 (seções do aluno), 146 (conferência de Pessoas), 147 (Meus pedidos e resumo de atendimento), 148 (fila e histórico do TT), 149 (fundo do botão Google), 151 (formulários e períodos, migration 0050).

## Resultado

**Aprovado, com uma correção pedida antes do B1 (A1).** A2 foi decidida pelo responsável em 30/11/2026: manter como está. O backend respeita o modelo de autorização existente. As consultas novas ficam dentro do escopo de setor e de titularidade, a migration 0050 não concede acesso e as gravações do calendário são agregadas, versionadas e auditadas.

## Testes executados no container

| Suíte | Resultado |
| --- | --- |
| `npm run test:frontend` | 122/122 |
| `npm run test:banco` | 229/229 (a prova do `p3_gmail_0046` passou porque o clone tinha histórico suficiente) |
| `laboratorio/pessoas-reais/login-alternativo` + `atualizar-portal` | 8/8 |
| Teste ad hoc da auditoria (A1, descartado depois) | confirmou o defeito |

Não executados: as jornadas Playwright de navegador e qualquer conferência remota no D1 (D-040).

## Achados

### A1 — Trocar só o e-mail USP bloqueia o login pelo e-mail alternativo (média, confirmado)

`worker/banco/modulos/ace.mjs`, `acessosAposTrocaEmail()`, usada por `PES.FICHA.SALVAR`.

A condição `alterado` é `(USP antigo IS NOT $email) OR (email_login = alternativo antigo AND alternativo mudou)`. Quando só o USP muda, a primeira parte vale para **todas** as identidades da pessoa com `email_login <> $email`, inclusive a do alternativo, que não mudou.

**Reprodução:** a mesma fixture de `login-alternativo.test.mjs`. O docente entra com `docente.fixture@gmail.com`; o mestre corrige só o `email_usp` para `docente.corrigido@usp.br` e mantém o alternativo. Resultado: a identidade do Gmail fica com `bloqueada_em` preenchido ("E-mail de acesso alterado pela administração."), e um novo login com ela recebe 401.

**Efeito:** basta corrigir o e-mail USP de alguém para tirar dessa pessoa o acesso pelo e-mail alternativo, e o bloqueio continua até a administração desfazê-lo. A rodada 144 só descreve o bloqueio quando o próprio alternativo muda.

**Correção sugerida:** bloquear e encerrar as sessões apenas das identidades cujo `email_login` não é nenhum dos contatos novos, e só quando algum contato mudou:

```sql
email_login IS NOT $email AND email_login IS NOT $alt
AND ((USP antigo) IS NOT $email OR (alternativo antigo) IS NOT $alt)
```

Acrescentar ao `login-alternativo.test.mjs` o caso "troca só o USP → a identidade do alternativo continua ativa; a do USP antigo é bloqueada".

### A2 — De onde vêm os e-mails alternativos que dão login (decidido: manter)

**Decisão do responsável (30/11/2026, 13h18):** os e-mails da base são confiáveis. O aluno informa os contatos na matrícula, e qualquer alteração é pedida por e-mail à Graduação; um endereço errado é responsabilidade de quem o informou. Todo aluno regular tem e-mail USP válido. O alternativo serve para conveniência, por exemplo no navegador do celular com a conta pessoal já conectada. Opção (b) adotada; nenhuma mudança de código.

Com `LOGIN_EMAIL_ALTERNATIVO=1`, quem controla um endereço registrado como alternativo atual recebe uma identidade AUTOMATICA ligada à pessoa. Essa identidade já tem as operações `CONTA_INSTITUCIONAL` da pessoa. Hoje isso significa ver nome, Nº USP e ingresso no formulário do TT. Quando o ensaio do mestre cair no B1, significará **pedir trancamento em nome dela**.

O ponto positivo: operações de equipe (`PERFIL`) exigem vínculo MANUAL (`VINCULO_CONFIRMADO`). Um servidor que entra pelo Gmail não lê nem altera dados até a confirmação, e a suíte cobre isso.

**O risco está na origem dos endereços.** Se os alternativos importados vieram de campos digitados pelos alunos nos formulários antigos, um erro de digitação entrega a conta a um terceiro. Os documentos do legado mostram que os formulários não conferiam o e-mail digitado (Intercambistas F1, por exemplo). **Antes de abrir o TT aos alunos**, decidir uma destas opções:
- (a) usar como login só os alternativos confirmados pela equipe ou pelo próprio aluno;
- (b) manter o login automático e aceitar o risco, sabendo de onde vieram os endereços;
- (c) para alunos, exigir que o primeiro login pelo alternativo seja confirmado a partir da conta USP.

### A3 — A janela passada ou vigente pode ser editada mesmo com pedidos (baixa)

`INS.SERVICO.SALVAR` só impede **remover** uma janela que já começou ou que tem pedidos. Já **alterar** abertura e encerramento de uma janela com pedidos é permitido. Assim, um pedido pode ficar ligado a uma janela que não contém mais a data em que ele chegou. A alteração fica auditada, então não há perda de dados. Para o TT contínuo isso não aparece; vai importar nos serviços sazonais (Exclusão, Parcial, Colação). Sugestão: com pedidos, permitir só prorrogar o encerramento.

### A4 — Custo da conferência de Pessoas (baixa, observação)

`consultaConferenciaPessoas()` recalcula as oito marcações de toda a base, com subconsultas correlacionadas, a cada busca ou digitação. Com 624 pessoas não é problema. Acompanhar as linhas lidas no D1 quando a base crescer, por exemplo com alunos históricos.

### A5 — Registro desatualizado (nit)

`Contexto/PENDENCIAS.md` ainda mostra como não publicadas as rodadas 144–148, mas a publicação da `057eb8a` é acumulada e já as inclui. Marcar como feito, com referência ao JSON da publicação.

## Observações para o B1 (não são defeitos)

- Meus pedidos filtra por **identidade**, não por pessoa (documentado). Um aluno que pediu pela conta USP e depois entra pelo Gmail não vê o pedido. Decidir isso no B1, porque com A2 os dois caminhos vão coexistir.
- O resumo de atendimento conta todos os TT, inclusive os do ensaio. Na liberação, filtrar ou marcar os de ensaio.
- O catálogo público expõe só estado e datas (sem identidade nem contagem). Correto.

## Conferido sem achado

Escopo de setor (`noSetor`) aplicado antes das contagens da conferência; `CONTA_CONFIRMAR` restrita ao mestre por precondição e ocultada no resultado; titularidade do acompanhamento (`identidade_id = $conta` e `pedidoProprio`); fila do TT com `LIKE` escapado e período em Brasília; `guardaPortal` levando INS ao menu `formularios`; migration 0050 apenas com perfil e operações, sem atribuição; validação do calendário (sobreposição, horário ambíguo no horário de verão, versão por janela e serviço restrito ao módulo `trt`); revalidação da rota CADASTRO no batch (sujeito divergente, mesmo e-mail com outro sujeito, contato alterado entre preparo e gravação).

## Situação depois da rodada 153

A1 corrigido e coberto por teste de regressão; a regra de pedidos por pessoa, pedida pelo responsável a partir das observações do B1, também foi implementada. Ver [rodada 153](../../../Contexto/rodadas/2026-11-30-153-correcoes-auditoria-login-meus-pedidos.md).
