# Demonstração funcional — Congregação, 30/11/2026

Uma rodada de apresentação: aluna fictícia envia trancamento total; equipe fictícia consulta, abre e conclui; a aluna vê a situação atualizada. Usa o frontend e o núcleo Worker/D1 do PR #37. O acesso é **simulado e identificado na tela**, sob uma senha exclusiva da apresentação. Não é homologação do Google OAuth nem efetivação de matrícula no Júpiter.

## Isolamento e classificação

N2-C2 para esta demonstração com pessoas fictícias. Reutiliza os controles e as provas N3-C2 do incremento de produto, sem reexecutar a campanha P3. O verificador fictício existe apenas neste entrypoint de laboratório, não é importado pelo produto. Não há alteração em `src/`, `worker/banco/`, migrations históricas ou configs de implantação institucional.

Alvos **novos e fixos**: D1 `gradip-demo-congregacao-20261130`; Workers `gradip-demo-aluno-20261130` e `gradip-demo-equipe-20261130`. Não têm acionadores, integração Workspace, envio de e-mail nem rotas do adaptador. As mensagens do recibo ficam apenas na outbox isolada. O marcador exclusivo do banco é obrigatório antes de abrir o serviço. O acesso encerra automaticamente em **02/12/2026 às 00h BRT**.

Os dois portais usam a API no próprio host: os cookies de aluno/equipe não se sobrescrevem. Não é necessário trocar de perfil Chrome ou usar Console para apresentar.

## Operador: Grok, no PC já autorizado

1. Ler este documento e usar o SHA exato informado no encaminhamento do PR. Conferir o código e o diff do laboratório. Não fazer merge para publicar a demonstração.
2. Localizar a prova P2 existente no PC do trabalho e o perfil `gradip-institucional`. Não solicitar novo login se a sessão já funciona. A prova só identifica a conta; o banco de homologação não recebe comandos de escrita.
3. Extrair `PrepararDemonstracao.ps1` do SHA conferido e executar com `-Revisao <SHA>`. O script cria worktree separado e ferramentas privadas; não troca a branch do clone de trabalho. Alternativamente, em checkout já separado com as dependências, executar:

```powershell
node laboratorio/trt-demo/publicar.mjs --executar --ferramentas <pasta-das-ferramentas> --prova-p2 <caminho-da-prova.json> --saida <pasta-privada-desta-operacao>
```

Sem `--executar`, o comando só imprime o plano e não chama o Wrangler. A publicação confere a conta, cria exclusivamente o D1 novo, aplica as 15 migrations, carrega as duas pessoas fictícias, publica dois Workers e faz um envio/conclusão HTTP real nesses alvos. Guarda credenciais, URLs e estado de retomada fora do Git. Não apaga pedidos, não restaura banco e não altera o B5.

4. A publicação só termina em `OK` depois de confirmar o acesso reservado, portais corretos, recebimento, conclusão, 15 migrations, FK zero e sessões do smoke encerradas. Em interrupção, preservar a pasta e diagnosticar o primeiro erro; nunca trocar o alvo por homologação para contornar falha. Banco já existente sem prova privada desta operação é recusado.
5. Abrir as **duas URLs retornadas pelo comando**, entrar com o usuário `apresentacao` e a senha de `ACESSO_PRIVADO.txt`, depois clicar na persona fictícia de cada portal. Fazer um ensaio visual e conferir em 1280×720. Deixar a fila **pendente vazia**: os pedidos dos ensaios devem ser concluídos, preservados na trilha. Nunca usar DELETE para limpar.
6. Entregar a Caio os dois links, a instrução de acesso em canal privado, o resumo sanitizado e o resultado do ensaio. Não enviar a senha, configs, logs privados ou `segredos-privados.json` para o Git. Não publicar dados de alunos, telas de login institucional ou capturas de Execuções reais.

O escopo operacional de criação/publicação desses recursos demonstrativos está autorizado pelo pedido da apresentação de 30/11. Executar as etapas já autorizadas sem novas perguntas de permissão. Se faltar material, localizar nos preparos existentes primeiro e reunir somente a lacuna indispensável numa mensagem. Não gerar código adicional extenso, alterar o produto, rodar lotes de auditoria ou aguardar o B5 para publicar este ambiente separado.

## Plano B e verificações locais

```sh
node laboratorio/trt-demo/construir.mjs
node --test --test-concurrency=1 laboratorio/trt-demo/operador.test.mjs laboratorio/trt-demo/teste.mjs
node laboratorio/trt-demo/iniciar-local.mjs
```

Requer Node 22+, Vite e Wrangler; o teste de navegador também requer Playwright/Chromium. `GRADIP_UI_FERRAMENTAS`, `WRANGLER_FERRAMENTAS` e `GRADIP_PLAYWRIGHT_FERRAMENTAS` permitem reutilizar instalações separadas; `PLAYWRIGHT_CHROMIUM_EXECUTABLE` seleciona Chromium já instalado. Todos os comandos locais usam loopback e D1 temporário, sem conta Cloudflare. O estado local dura enquanto o processo estiver aberto; encerrar remove só a cópia temporária. Banco migrado e assets devem ser preparados e ensaiados **antes** de ficar sem internet.

Guardar a gravação de reserva no computador da apresentação. Ela reproduz a jornada real do laboratório; é identificada como gravação, não execução ao vivo. Não depender de instalar Node, Docker ou fazer login Google no projetor.

Para reproduzir a gravação quando necessário: `node laboratorio/trt-demo/gravar.mjs <pasta-de-videos>`. Requer também o FFmpeg do Playwright já instalado. O arquivo é gerado fora do produto e não deve ser incluído no Git.

## Fala sugerida durante o piloto

“Este é um piloto funcional com dados fictícios. O aluno faz o pedido e recebe uma confirmação. A equipe vê a mesma solicitação, acompanha o atendimento e registra a conclusão. O portal está sendo preparado para uso institucional; esta demonstração não altera matrícula nem envia mensagens reais.”

Encerrar o laboratório depois da apresentação; se for preciso continuar o piloto, definir o ambiente e a ativação institucional separadamente. Não levar este entrypoint ou suas credenciais fictícias para o Worker do banco.
