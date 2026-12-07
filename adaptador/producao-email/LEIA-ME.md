# Adaptador de produção: e-mails, anexos e documentos do portal

Um único projeto Apps Script envia todos os e-mails do portal (TT, HAB e os
próximos formulários). Ele roda na conta institucional que é a remetente,
busca a fila do Worker real a cada minuto e conclui cada envio. É o mesmo
código de `adaptador/apps-script` (Codigo.js e Nucleo.js), com outro
manifesto: identidade, chamada externa, Gmail, Drive e Google Docs.
O manifesto não concede acesso a Planilhas. A B7 acrescenta o escopo de
Docs para gerar certificados e ofícios a partir de modelos configurados. Desde 01/12/2026 o mesmo projeto também grava os anexos dos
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
   (identidade, chamadas externas, Gmail, Drive e Docs). O log mostra `aud`: esse é o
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
4. Na primeira instalação: Implantar > Nova implantação > Tipo: App da Web.
   Executar como: eu (a conta do GRADIP). Quem pode acessar: Qualquer pessoa.
   Copiar o endereço que termina em `/exec`. Em uma atualização, usar
   Implantar > Gerenciar implantações > editar a implantação existente >
   Nova versão > Implantar, preservando o mesmo endereço `/exec`.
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
7. Publicar com `ImportarPessoas.ps1 -AtualizarPortais`: aplica as migrations
   pendentes,
   registra a pasta dos alunos, liga `ENVIO_DIRETO` no Worker da equipe e
   o endereço do Web App nos dois Workers (aluno e equipe). O resumo mostra
   `"anexos":"ABERTOS"`.
8. Teste: enviar, pelo portal do aluno, um pedido de formulário com campo
   de anexo (a partir do B7; não há envio avulso, DOC-R11) com um PDF
   fictício. O arquivo deve aparecer na sua pasta (achada pelo Nº USP ou
   criada) dentro da pasta dos alunos, com o nome "Rótulo do campo - Nome
   completo - protocolo.pdf". A plataforma nunca apaga
   pasta nem arquivo (DOC-R04): se não quiser manter o teste, apague no Drive.

Para fechar o envio direto sem publicar nada: `ENVIO_DIRETO` diferente de
`ABERTO` no projeto (o portal continua de pé; o envio é recusado).


## Correção de 02/12/2026 — destinatários e pastas

S-01 é corrigido no Worker: só contato atual da pessoa entra em CC do TRT; a remessa também filtra CC antigos ou desatualizados. A lista de homologação não substitui esse vínculo e não se torna uma restrição global de domínio. A busca de pastas (SEG-007) é corrigida nos dois arquivos do adaptador: percorre as páginas e recusa busca incompleta.

Após revisão independente e integração, os dois componentes precisam ser atualizados pelo operador: Worker e código/versão implantada do Web App. Atualizar só o Apps Script não aplica S-01. A rechecagem acontece ao entregar a tarefa ao adaptador; ela não recolhe mensagem já entregue ao adaptador/Gmail. Conferir tarefas em andamento antes de retomar o consumo na atualização. Não reenviar mensagens para compensar a mudança; o histórico permanece. Esta rodada apenas prepara o código e não executa essa atualização.


## 6. B7 — Colação, leitura privada e geração de PDF

Este roteiro se aplica depois da revisão e integração da B7. O código candidato
não altera o que está publicado. Contrato e validação local em
[COLACAO_DIPLOMAS.md](../../docs/formularios/COLACAO_DIPLOMAS.md) e
[relatório de validação](../../docs/formularios/validacao-b7/RELATORIO.md).

1. Atualizar **os dois arquivos e o manifesto** no projeto existente do GRADIP.
   Executar uma função do projeto pelo editor com a conta de execução para
   conceder o novo escopo de Google Docs. O acionador existente continua o mesmo;
   não criar outro acionador para a B7.
2. Atualizar a **versão da implantação existente** do Web App, preservando sua URL.
   Salvar o código no editor, sem atualizar essa versão, não atualiza o `doPost`
   usado pelos portais. O ciclo do adaptador também precisa usar o código novo.
3. Publicar os Workers pela revisão integrada, com `-AtualizarPortais`: inclui
   0061–0063, preserva o banco e não repete a importação. A URL do envio/leitura
   passa também ao Worker da equipe. Usar o mesmo cliente/audiência/conta de
   execução e a raiz dos alunos já configurados, sem copiar valores para o Git.
4. Na equipe, configurar o período acadêmico explícito em Colação/Diplomas e a
   janela em Formulários e períodos. Configurar os modelos e os dados da cerimônia
   **do período correspondente**, o signatário e a concordância na ficha de Pessoas.
   Conferir os conjuntos curriculares ativos. A data da cerimônia pode cair no
   ano seguinte sem mudar o período do pedido.
5. Homologar com dados e recursos de ensaio autorizados: arquivo com texto,
   conferência humana, emissão de certificado e ofício, acesso ao PDF e destinatário
   institucional esperado. O teste local simula Drive/Gmail e não substitui essa
   conferência dos modelos, permissões, quotas e contas reais.
6. Só abrir o recebimento após essa conferência operacional. Ausente
   `COL_LIBERADO=1`, o portal real mantém ensaio restrito ao mestre. Pedidos criados
   como ensaio continuam assim depois da liberação: não geram documento oficial,
   não enviam aviso e não entram na lista de formandos. Não reutilizar esses
   registros como processo real.

A leitura pela equipe apresenta apenas um bilhete privado de uso único. O Worker
reconfere a sessão, a permissão, a versão e o vínculo do arquivo; o Web App não
aceita um ID de arquivo escolhido pelo navegador. Conteúdo e bilhetes não devem
ser copiados para logs ou documentos de suporte.
