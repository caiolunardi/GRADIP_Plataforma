# Adaptador de produção: envio de e-mails do portal

Um único projeto Apps Script envia todos os e-mails do portal (TT, HAB e os
próximos formulários). Ele roda na conta institucional que é a remetente,
busca a fila do Worker real a cada minuto e conclui cada envio. É o mesmo
código de `adaptador/apps-script` (Codigo.js e Nucleo.js), com outro
manifesto: identidade, chamada externa, Gmail e Drive, sem Docs nem
Planilhas. Desde 01/12/2026 o mesmo projeto também grava os anexos dos
alunos na pasta de cada aluno no Drive do GRADIP (seção 5), pelo Web App
do envio direto; o Worker real só abre esse caminho quando o operador
configura o Web App e a pasta dos alunos.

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
   - `NOME_REMETENTE` (opcional): o nome que o aluno vê como remetente,
     por exemplo "Serviço de Graduação - IPUSP".
2. Executar `diagnosticoIdentidade` uma vez. O Google pede a autorização
   (identidade, chamadas externas e Gmail). O log mostra `aud`: esse é o
   valor de `ADAPTADOR_AUDIENCIAS`.

## 3. Ligar o Worker real (operador, D-040)

1. Criar `envios-privado.json` na pasta privada do operador, com o `aud`, a
   conta remetente e o endereço de resposta dos avisos
   ([laboratorio/pessoas-reais/README.md](../../laboratorio/pessoas-reais/README.md),
   rodada 155).
2. Publicar a revisão com `ImportarPessoas.ps1 -AtualizarPortais`. O
   operador põe `ADAPTADOR_AUDIENCIAS` e `RESPONDER_PARA_GRADUACAO` no Worker
   da equipe e grava a conta remetente em `int_clientes` (equivale a
   `INT.CLIENTE.SALVAR`). Sem a conta, o Worker recusa toda reserva.
3. Antes de ligar o gatilho, conferir o que já está na fila:

```
SELECT t.tipo_codigo, t.estado, count(*) AS n
FROM int_tarefas AS t GROUP BY 1, 2 ORDER BY 1, 2;
```

Tudo o que estiver `PENDENTE` será enviado quando o adaptador começar.

## 4. Primeiro envio e virada

1. Com `AMBIENTE = homologacao`, o adaptador só envia para os endereços de
   `DESTINOS_PERMITIDOS`; qualquer outro destino falha sem envio
   (`DESTINO_NAO_PERMITIDO`). O ensaio do TT não manda e-mail; por isso o
   `envios-privado.json` aceita `teste_para`, que põe na fila uma mensagem
   de teste. Executar `cicloDoAdaptador` à mão: a mensagem deve chegar.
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

## 5. Anexos dos alunos (envio direto para a pasta do aluno)

O arquivo vai da página do aluno direto a este projeto (Web App), com um
bilhete de uso único emitido pelo portal; o Worker nunca recebe o arquivo
(DOC-R05). O adaptador grava na pasta do aluno dentro da pasta dos alunos
do Drive do GRADIP (DOC-R07, DOC-R10): a pasta já registrada; senão a do
legado com o Nº USP no nome; senão uma nova, "Nome completo Nº USP". Duas
pastas com o mesmo Nº USP recusam o envio até a equipe escolher na ficha.

1. Atualizar o código e o manifesto (clasp push pela seção 1, ou colando
   Codigo.js, Nucleo.js e appsscript.json no editor; para ver o manifesto
   no editor: Configurações do projeto > Mostrar o arquivo de manifesto).
2. Executar `diagnosticoIdentidade` uma vez: o Google pede de novo a
   autorização, agora com o Drive.
3. Propriedade do script `ENVIO_DIRETO = ABERTO`. Sem ela, todo envio ouve
   `ENVIO_DESLIGADO` antes de chegar ao Worker.
4. Implantar > Nova implantação > Tipo: App da Web. Executar como: eu
   (a conta do GRADIP). Quem pode acessar: Qualquer pessoa. Copiar o
   endereço que termina em `/exec`.
5. Conferir que o Web App responde sem login (a autorização é o bilhete):

   ```
   curl -sL -H "content-type: text/plain" -d "{}" "<endereço /exec>"
   ```

   Esperado: `{"ok":false,"erro":"PEDIDO_INVALIDO"}`. Se vier uma página de
   login do Google, o Workspace não deixa o app ser acessado sem login e o
   envio direto não funciona assim: parar e avisar. Não use `-X POST`: ele
   obriga o curl a repetir o POST no redirecionamento do Google, que só
   aceita GET, e a resposta vira "Página não encontrada". No Windows, use
   `curl.exe`.
6. No `envios-privado.json` do operador, acrescentar `envio_direto_url`
   (o endereço /exec) e `pasta_alunos_drive_id` (o ID da pasta dos alunos,
   o trecho depois de `/folders/` no endereço da pasta). Os dois vêm juntos.
7. Publicar com `ImportarPessoas.ps1 -AtualizarPortais`: aplica a 0059,
   registra a pasta dos alunos, liga `ENVIO_DIRETO` no Worker da equipe e
   o endereço do Web App no Worker do aluno. O resumo mostra
   `"anexos":"ABERTOS"`.
8. Teste: entrar no portal do aluno, Meus pedidos > Meus documentos, e
   enviar um PDF fictício. O arquivo deve aparecer na sua pasta (achada pelo
   Nº USP ou criada) dentro da pasta dos alunos. A plataforma nunca apaga
   pasta nem arquivo (DOC-R04): se não quiser manter o teste, apague no Drive.

Para fechar o envio direto sem publicar nada: `ENVIO_DIRETO` diferente de
`ABERTO` no projeto (o portal continua de pé; o envio é recusado).
