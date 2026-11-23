# H-53 e H-55 — Recusas de bilhete e conteudo

Produto fixo `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. Somente homologacao. H-51/H-52 estao encerrados pelas provas reais de navegador, D1 e leitura direta do Drive (rodada 096); a errata documental do contador H-52 permanece registrada.

## Resultado esperado

- H-53: bilhete desconhecido, 32 bytes aleatorios gerados no navegador, com o PDF sintetico valido: Web App HTTP 200, ok false e BILHETE_INEXISTENTE, sem documento retornado e sem arquivo novo.
- H-55: bilhete novo emitido para o PDF conhecido, seguido do mesmo PDF com somente o ultimo byte alterado (tamanho e assinatura preservados): HTTP 200, ok false, CONTEUDO_DIVERGENTE e documento correspondente. O D1 deve registrar FALHA_TRANSFERENCIA e o Drive nao deve receber arquivo.

Sao recusas intencionais. O segundo caso cria um registro auditavel de documento/bilhete pela API; esse registro termina em falha, sem gravar arquivo. Nao apagar os efeitos dos ensaios nem reutilizar o documento positivo.

## Executar

1. Copiar `recusas_gmail_console_p3.js` e `preparar_recusas_gmail_p3.ps1` de um commit fixo da branch de auditoria para o preparo privado existente. Executar o PowerShell. Ele exige o fecho D1 positivo e a mesma admissao, cria/preserva um plano separado `envio-gmail-recusas-plano.json` e copia o JavaScript privado pronto.
2. Usar o mesmo perfil de navegador com somente o Gmail de teste admitido e sem acesso ao Drive/Apps Script institucional. Abrir nele o portal dos alunos: `https://gradip-plataforma-beta.gradip-usp.workers.dev/`.
3. No perfil institucional, adicionar `ENVIO_DIRETO` = `ABERTO` nas propriedades do mesmo Apps Script de homologacao e salvar.
4. No portal do perfil de teste, Ctrl+Shift+J, Ctrl+V, Enter. Confirmar o isolamento e autenticar com o Gmail de teste. O painel verifica abertura, login, H-53, emite um bilhete novo para H-55, envia o conteudo alterado e encerra a sessao. Nenhum perfil administrativo e concedido e nenhum documento pessoal e solicitado.
5. Ao terminar, inclusive em caso de erro, remover ENVIO_DIRETO no Apps Script e salvar. Clicar em **Conferir envio desligado** no painel.
6. O painel faz primeiro um pedido vazio. So depois de receber ENVIO_DESLIGADO envia um corpo completo com o bilhete de H-55 e o PDF original; esse segundo pedido tambem deve ouvir ENVIO_DESLIGADO. O bilhete fica somente em memoria ate essa prova e e descartado depois do fechamento ou ao fechar o painel.
7. Copiar o JSON final e enviar ao auditor. Preservar todos os planos privados. A conferência D1/ausencia de novo arquivo no Drive vem depois do resultado.

O PowerShell so prepara arquivos e clipboard, nao faz chamadas remotas e nao abre o envio. Recupera a mesma URL /exec local do ensaio anterior e usa somente o ID publico do cliente Web na configuracao privada. O JavaScript pronto contem o e-mail/IDs do plano e a URL: nao publicar. Credencial Google e bilhetes nunca sao impressos ou persistidos.

Se o bilhete de H-55 ja tiver sido emitido em tentativa anterior, a API retorna REPETICAO sem entregar de novo o segredo, e o painel interrompe antes de enviar o arquivo. Nao remover o plano para contornar a interrupcao. H-53 pode ser novamente recusado numa retomada; preservar a trilha para interpretar o numero de eventos.

Uma falha no login ou na biblioteca Google ainda permite conferir o fechamento com pedido vazio. Um clique prematuro em conferir, antes de remover a propriedade, manda somente o vazio e nao apresenta o bilhete. Resultados das recusas, logout e fechamento sao campos separados.

## Alcance e pendencias

O corpo completo com envio desligado prepara parte do H-56; sera necessario conferir no D1 que nao houve novo DOC.BILHETE.USAR. E um corpo bem formado com bilhete emitido e ja concluido em falha no H-55: nao se trata de novo envio bem-sucedido. O subcaso de content-type application/json/preflight CORS do H-56 nao e executado por este painel. H-54 (vencimento e rotina posterior), revogacao da admissao, demais H/E e P3 integral continuam pendentes.

## Validacao

22/22 controles DOM/GSI/HTTP simulados: recusas corretas, aceite indevido, erro/destino divergentes, isolacao/conta/login, repeticao de emissao sem segredo, rede/HTML, logout, fechamento vazio antes do completo, falha Google e omissao de dados privados.

API, Nucleo.js e Codigo.js originais com SQLite real em memoria e Google/Drive simulados: desconhecido recusado sem documento; conteudo divergente termina em FALHA_TRANSFERENCIA com bilhete concluido, uma tentativa e zero criacoes no Drive; doPost desligado recusa corpo completo antes da trava, token e Worker; logout e FK zero. PowerShell inspecionado, nao executado no Linux. Nenhuma operacao remota pelo auditor.

Reproduzir primeiro `testes_envio_gmail_console.mjs` para gerar o PDF temporario; executar `testes_recusas_gmail_console.mjs` e `teste_recusas_gmail_api_local.mjs <raiz-do-produto> /tmp/gradip-envio-ficticio.pdf` com Node.
