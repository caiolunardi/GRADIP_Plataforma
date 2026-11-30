# Adaptador de produção: envio de e-mails do portal

Um único projeto Apps Script envia todos os e-mails do portal (TT, HAB e os
próximos formulários). Ele roda na conta institucional que é a remetente,
busca a fila do Worker real a cada minuto e conclui cada envio. É o mesmo
código de `adaptador/apps-script` (Codigo.js e Nucleo.js), com outro
manifesto: só os escopos de identidade, chamada externa e Gmail, sem Drive,
Docs, Planilhas e sem Web App. O envio direto (bilhetes) continua fechado
no Worker real.

O ID do script e o e-mail da conta não entram no Git.

## 1. Enviar o código (clasp)

Na máquina com o clasp logado numa conta que edita o projeto:

```
git fetch origin <branch> && git checkout <branch>
node adaptador/producao-email/montar.mjs <ID_DO_SCRIPT> <pasta fora do repositório>
cd <pasta>
clasp push --force
```

`--force` só confirma a troca do manifesto. Depois do push, o editor mostra
três arquivos: Codigo.js, Nucleo.js e appsscript.json.

## 2. Configurar o projeto (editor do Apps Script, conta remetente)

1. Configurações do projeto > Propriedades do script:
   - `WORKER_URL`: endereço do Worker real da equipe (https://..., sem barra no fim);
   - `CLIENTE`: `ADAPTADOR_WORKSPACE`;
   - `AMBIENTE`: veja o passo 4 (começa em `homologacao`).
   - `DESTINOS_PERMITIDOS`: o seu e-mail, só para o primeiro teste.
2. Executar `diagnosticoIdentidade` uma vez. O Google pede a autorização
   (identidade, chamadas externas e Gmail). O log mostra `aud`: esse é o
   valor de `ADAPTADOR_AUDIENCIAS`.

## 3. Ligar o Worker real (operador, D-040)

1. No Worker da equipe: variável `ADAPTADOR_AUDIENCIAS` = o `aud` do passo 2.
   Ele não pode ser igual a nenhum valor de `GOOGLE_CLIENTES`.
2. No D1 real: `INT.CLIENTE.SALVAR` com `codigo = ADAPTADOR_WORKSPACE`,
   `conta_execucao` = o e-mail da conta remetente e `ativo = true`.
   Sem esse e-mail, o Worker recusa toda reserva (falha fechada).
3. Antes de ligar o gatilho, conferir o que já está na fila:

```
SELECT t.tipo_codigo, t.estado, count(*) AS n
FROM int_tarefas AS t GROUP BY 1, 2 ORDER BY 1, 2;
```

Tudo o que estiver `PENDENTE` será enviado quando o adaptador começar.

## 4. Primeiro envio e virada

1. Com `AMBIENTE = homologacao`, o adaptador só envia para os endereços de
   `DESTINOS_PERMITIDOS`; qualquer outro destino falha sem envio
   (`DESTINO_NAO_PERMITIDO`). Fazer um pedido de ensaio de TT pela conta do
   mestre e executar `cicloDoAdaptador` à mão. O recibo deve chegar, e a
   linha do tempo do pedido mostra "Confirmação enviada por e-mail".
2. Se o Gmail recusar por permissão, o erro diz o escopo que falta: anotar
   e ajustar o manifesto antes de seguir.
3. Virada: `AMBIENTE = producao` (a lista de destinos deixa de valer) e um
   gatilho de tempo para `cicloDoAdaptador`, a cada minuto (Acionadores >
   Adicionar acionador > baseado em tempo > a cada minuto).

## Limites

- O Workspace aceita 1.500 destinatários por dia por conta; cada ciclo
  reserva até o limite do Worker por vez.
- Envio que o Gmail não confirmou fica `ENVIO_INCERTO` e só volta à fila
  quando a equipe autoriza o reenvio (INT-R05); nada é reenviado sozinho.
