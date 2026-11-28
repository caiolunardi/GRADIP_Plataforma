# Piloto BETA nos links existentes — Congregação, 30/11/2026

**Este encaminhamento substitui o do commit `d2609bcf`.** O responsável determinou usar os dois links já publicados, com formulário e gerenciador operando sobre dados fictícios. Não criar novos endereços de portal. A publicação temporária nesses dois Workers está autorizada; o conteúdo continua BETA e não altera matrícula no Júpiter.

| Área | Link da apresentação |
|---|---|
| Formulário do aluno | https://gradip-plataforma-beta.gradip-usp.workers.dev/#/aluno/trancamento-total |
| Gerenciador da equipe | https://gradip-servidores-beta.gradip-usp.workers.dev/#/servidor/gerenciador-trancamento |

O aluno fictício envia, recebe comprovante e consulta seus pedidos. A equipe fictícia vê o mesmo registro, abre e conclui. São o frontend e o núcleo Worker/D1 do PR #37, com acesso demonstrativo identificado. O banco dedicado contém somente pessoas e pedidos fictícios. Não é nova prova de login Google nem liberação para solicitações institucionais reais.

## Operação concentrada no Grok

1. Conferir o HEAD atualizado do PR #38 e o SHA indicado pelo GPT. Usar checkout separado; não executar o encaminhamento antigo ou criar os Workers `gradip-demo-*`. Não fazer merge para esta operação.
2. Localizar a prova P2 e o perfil `gradip-institucional` já existentes no PC autorizado. `PrepararDemonstracao.ps1 -Revisao <SHA>` faz o fetch, cria worktree separado, instala Vite/Wrangler em pasta privada e chama o publicador. A alternativa, com ferramentas já disponíveis, é:

```powershell
node laboratorio/trt-demo/publicar.mjs --executar --ferramentas <pasta-das-ferramentas> --prova-p2 <caminho-da-prova.json> --saida <pasta-privada-operacao-beta>
```

Sem `--executar`, imprime o plano e não chama o Wrangler. Conta e alvos são conferidos. O publicador preserva a versão ativa de **cada portal beta antes de qualquer escrita remota**; recusa versão desconhecida ou tráfego dividido. Os backups e o estado de retomada ficam fora do Git, em `operacao-beta-privada`. Uma nova implantação concorrente interrompe a publicação.

3. O único banco aceito é `gradip-demo-congregacao-20261130`, separado de `gradip-homologacao`. As 15 migrations e a carga fictícia são aplicadas nesse alvo. Se a operação antiga já criou esse D1, só é reutilizado quando a prova privada antiga confirma exatamente conta, nome, UUID e finalidade. Não adotar banco só pelo nome; não copiar, apagar ou restaurar dados da homologação.
4. Publicar **somente** `gradip-plataforma-beta` e `gradip-servidores-beta`. O script preserva assets antigos por sete dias e confere os URLs exatos. Não implantar o entrypoint demonstrativo em `gradip-banco-homologacao`. Não alterar B5, adaptador, Google, acionadores, e-mails, plano Cloudflare ou domínio.
5. O publicador faz um pedido fictício completo, abre/conclui com a equipe, confere o D1 e encerra suas sessões. `OK` depende desse resultado, de FK zero e das 15 migrations; não basta os sites carregarem. Em falha depois de publicar um dos portais, diagnosticar e concluir o smoke ou **reverter os portais tocados às versões preservadas**, sem restaurar/apagar o D1. Essa reversão operacional já está incluída no escopo autorizado.
6. Fazer o ensaio visual nos **links da tabela**, em duas abas do mesmo navegador, a 1280×720. O portal continua público; somente o acesso ao piloto pede o **código da demonstração**, guardado em `ACESSO_PRIVADO.txt`. Informar o código uma vez em cada portal antes da apresentação, depois entrar na persona fictícia. Não é necessário Console, login Google ou troca de perfil Chrome. Não projetar o código.
7. Ao terminar o ensaio, concluir os pedidos de teste pelo gerenciador, preservando o histórico. A fila pendente deve estar vazia para Caio fazer um novo envio ao vivo. Entregar os dois links, instrução privada de acesso e `RESUMO_SANITIZADO.json`. Não enviar configs, segredos, backups brutos, senhas ou logs privados para o Git.

Executar o escopo já autorizado sem novas perguntas de permissão. Primeiro recuperar dos preparos existentes o material necessário; reunir apenas lacunas indispensáveis numa mensagem. Não gerar código adicional extenso e não reabrir auditorias P3. Não esperar o B5 para esta alteração dos portais beta: o banco e o Worker dos ensaios permanecem preservados.

## Reversão e fim do período

As operações do piloto encerram automaticamente em **02/12/2026 às 00h BRT**. Os dois URLs continuam acessíveis e passam ao build visual de reserva, sem envio conectado. O encerramento **não retorna 410 para o site inteiro** e não apaga pedidos. O banco fictício fica preservado.

O estado privado identifica a versão anterior de cada Worker. Para restaurar a publicação anterior, usar o Wrangler do mesmo perfil e conta:

```text
wrangler rollback <versao-anterior-do-portal> --name <nome-exato-do-portal> --config <controle-privado.json> --profile gradip-institucional --message "Retorno da apresentacao de 30/11"
```

Aplicar apenas às versões e nomes registrados no backup, conferir o resultado e registrar no relatório. Não adivinhar IDs. Não reverter o Worker do banco ou apagar migrations para desfazer uma apresentação.

## Verificações locais e plano B

```sh
node laboratorio/trt-demo/construir.mjs
node --test --test-concurrency=1 laboratorio/trt-demo/operador.test.mjs laboratorio/trt-demo/teste.mjs
node laboratorio/trt-demo/iniciar-local.mjs
```

Node 22+, Vite e Wrangler. O navegador requer Playwright/Chromium. Variáveis `GRADIP_UI_FERRAMENTAS`, `WRANGLER_FERRAMENTAS`, `GRADIP_PLAYWRIGHT_FERRAMENTAS` e `PLAYWRIGHT_CHROMIUM_EXECUTABLE` reutilizam ferramentas separadas. O local usa só loopback e D1 temporário novo; precisa ser preparado antes de ficar sem internet. O script `gravar.mjs <pasta>` cria o vídeo de reserva com o FFmpeg do Playwright já instalado.

**Calibração:** N2-C2 no piloto fictício; reutiliza o núcleo do produto, sem promover o backend institucional ou encerrar critérios de auditoria. O verificador fictício existe somente neste entrypoint. Não importá-lo pelo produto. Justificativa e permissões seguem os controles já implementados; recibos ficam na outbox fictícia, sem consumidor. Nenhuma chamada sai para o Google.

**Fala sugerida:** “Este é um piloto beta, com dados fictícios. O aluno faz o pedido e recebe uma confirmação; a equipe vê a mesma solicitação e acompanha o atendimento. Estamos preparando esse caminho integrado para os serviços de graduação.”
