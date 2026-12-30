# L1 — Bilhete vencido H-54 e preflight H-56

Produto fixo `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. Homologacao. H-51/H-52/H-53/H-55 ja encerrados. A [matriz unica](MATRIZ_P3_REMOTA.md) mantem o escopo completo em 54 H, 7 E e 7 lotes; este e um bloco do lote L1.

## Executar

1. Copiar de commit fixo `prazo_gmail_console_p3.js` e `preparar_prazo_gmail_p3.ps1` para o preparo privado. Executar o PowerShell. Ele exige fechos positivos/recusas anteriores, mesma admissao e configuracao local do bilhete ausente ou 10 minutos; nao altera parametro algum. Preserva um plano separado `envio-gmail-prazo-plano.json` e copia o JavaScript privado pronto.
2. No Apps Script institucional de homologacao, adicionar ENVIO_DIRETO = ABERTO e salvar. No portal dos alunos do perfil contendo somente o Gmail de teste sem acesso institucional, colar o codigo no Console, confirmar isolamento e autenticar com essa conta.
3. O painel emite um unico bilhete para um PDF sintetico, guarda o segredo apenas em memoria e encerra a sessao. Faz tambem um pedido application/json com JSON vazio, sem cookie/bilhete/arquivo. E esperado um bloqueio de preflight/CORS; TypeError sozinho nao prova a causa. Marcar a segunda caixa apenas se Console/Network mostrar a recusa explicita de OPTIONS/preflight por CORS para essa prova. Avisos COOP/window.postMessage do login Google nao sao essa evidencia. Se houver resposta HTTP ou timeout, registrar o resultado sem marcar aprovado.
4. Manter a guia aberta e ENVIO_DIRETO ABERTO durante a espera real de **11 minutos depois da emissao**. O cronometro usa performance.now monotono e nao depende de ajuste do relogio do PC. So depois habilita **Testar bilhete vencido**. Clicar nesse botao; esperado HTTP 200, ok false, BILHETE_VENCIDO, sem documento ou arquivo novo.
5. Depois do teste, inclusive se houver erro, remover ENVIO_DIRETO no Apps Script e salvar. Clicar **Conferir envio desligado**: primeiro vazio, depois corpo completo, ambos devem ouvir ENVIO_DESLIGADO. Copiar o JSON final e enviar.

Se precisar interromper a espera, remover ENVIO_DIRETO e conferir o fechamento; o resultado registra ENCERRADO_SEM_TESTAR_PRAZO e nao conta H-54 como aprovado. Nao atualizar ou fechar a guia durante o ensaio: o bilhete nao e persistido nem devolvido novamente em REPETICAO. Se a guia se perder, preservar os planos e informar a interrupcao, sem apagar o plano para criar outro documento.

O PowerShell nao executa chamadas remotas. O JavaScript pronto contem e-mail/IDs/URL locais e fica fora do Git. Credencial Google e bilhete nunca sao mostrados, impressos ou salvos. Nenhuma autorizacao administrativa e concedida; nenhum arquivo pessoal e solicitado. O envio valido positivo nao e repetido.

## Alcance do resultado

Mesmo com BILHETE_VENCIDO, H-54 completo depende da conferencia D1/Drive e da rotina diaria posterior: antes dela, documento AGUARDANDO_TRANSFERENCIA e esperado; depois, FALHA_TRANSFERENCIA. Nao alterar datas do banco remoto nem adiantar o prazo para passar o teste. O agendamento original diario sera observado; nao se publica uma rota de manutencao para isso.

Um bilhete nunca apresentado antes do vencimento nao abriu transferencia e deve ficar com zero tentativas. A divergencia TRANSFERENCIA_NAO_CONCLUIDA e do caso em que houve apresentacao/transferencia sem conclusao (H-43); este H-54 sozinho nao encerra esse cenario distinto. Essa diferenciacao foi conferida no codigo e no ensaio local originais.

O resultado h56_preflight CONFIRMADO_PELO_RESPONSAVEL combina a falha TypeError do fetch com declaracao explicita sobre o preflight. Sem essa observacao, fica PENDENTE; nao inferir CORS automaticamente de uma falha generica de rede.

## Validacao

15/15 controles DOM/GSI/HTTP/tempo simulados: botao nao envia antes de 11 min, chamada unica, repeticao sem segredo, data invalida, erros de login/rede, CORS sem confirmacao, timeout, resposta HTTP inesperada, cancelamento e fechamento prematuro. Fonte remota espera tempo real; nenhum timeout de ferramenta aguarda 11 min.

API/Nucleo/rotina originais com SQLite real em memoria, Google/Drive simulados: fixture local envelhecida, BILHETE_VENCIDO sem Drive/transferencia, zero tentativas; AGUARDANDO_TRANSFERENCIA antes da rotina e FALHA_TRANSFERENCIA depois, nenhuma divergencia de transferencia nunca iniciada, FK zero. As datas foram alteradas somente nessa fixture local; nenhum banco remoto operado pelo auditor. PowerShell inspecionado, nao executado no Linux.
