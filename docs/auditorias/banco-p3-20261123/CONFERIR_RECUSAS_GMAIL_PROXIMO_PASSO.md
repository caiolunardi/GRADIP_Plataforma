# Fecho de H-53/H-55 e parte desligada H-56 — somente leitura

Produto fixo `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. Homologacao. H-51/H-52 continuam encerrados.

## Evidencia recebida

Responsavel informou H-53 e H-55 OK: bilhete desconhecido recusado com BILHETE_INEXISTENTE e sem documento; PDF de mesmo tamanho com ultimo byte alterado recusado com CONTEUDO_DIVERGENTE e documento correspondente; login manual e logout HTTP 200, sessao encerrada. Apos remover ENVIO_DIRETO, pedido vazio e corpo completo receberam ENVIO_DESLIGADO HTTP 200. Isolamento do perfil declarado pelo responsavel.

Respostas reais aprovadas nesse alcance. Falta conferir a trilha/estado no D1 e a ausencia de arquivo novo no Drive para encerrar esses subcasos. H-56 application/json/preflight nao foi exercitado.

## Execucao conjunta

1. Copiar de um commit fixo `conferir_preflight.mjs`, `FONTES_ADMISSAO.json`, `consulta_recusas_gmail_p3.mjs`, `conferir_recusas_gmail_p3.mjs`, `conferir_recusas_gmail_p3.ps1` e `ConferirRecusasGmailP3.js` para o preparo privado usado nas rodadas anteriores.
2. Executar o PowerShell de conferencia. Manter ENVIO_DIRETO ausente. Ele faz so leituras no D1, guarda resumo privado e o imprime. Se o D1 nao confirmar OK, para antes de preparar o codigo do Drive.
3. Com D1 OK, o PowerShell preenche os dois UUIDs privados (positivo e recusa) no codigo de leitura do Drive e o copia. Nao le segredos-worker.json nem faz chamada ao Google.
4. No mesmo Apps Script institucional de homologacao, criar um arquivo **Script** `ConferirRecusasGmailP3`, colar, salvar e executar **diagnosticarRecusasGmailP3** pelo editor. Nao implantar e nao alterar Codigo/Nucleo. Enviar os JSONs do D1 e do Registro de execucao do Apps Script.

Nenhum envio, nova emissao, carga, gravacao no banco, criacao/alteracao de arquivo ou compartilhamento sao executados por este roteiro. O JavaScript gerado fica privado fora do Git. Nao publicar seus UUIDs nem os planos.

## D1

Mesmas guardas de conta institucional, D1/UUID, 14 migrations, catalogo/checksums/FK, fontes fixas e planos inalterados. Retorna estados e contagens, sem e-mail, UUID, ID Drive, segredo ou hash de bilhete.

O documento H-55 deve corresponder ao titular/plano e ao PDF declarado, estar em FALHA_TRANSFERENCIA, sem ID Drive nem data de transferencia. Um bilhete, uma tentativa concluida no prazo, uma emissao, um uso que abriu transferencia, nenhuma apresentacao apos conclusao, uma conclusao com hash divergente e uma mudanca para falha. Nenhuma sessao ativa ou perfil administrativo da conta de teste.

Para H-53, a recusa sem entidade e localizada na janela entre o login da sessao que emitiu H-55 e essa emissao (por sequencia de auditoria). Espera uma recusa BILHETE_INEXISTENTE no canal ADAPTADOR. Essa e uma correlacao temporal delimitada pela sessao/emissao, nao pelo segredo ou hash do bilhete desconhecido; concorrencia ou retomada com outra recusa pode gerar divergencia a interpretar preservando a trilha.

O total de usos do bilhete de H-55 deve continuar em 1, sem uso adicional depois de sua conclusao. Com a resposta real ENVIO_DESLIGADO para o corpo completo, isso sustenta que o pedido de fechamento nao chegou ao uso do bilhete no Worker. Nao substitui o subcaso application/json/preflight do H-56.

## Drive

A funcao exige AMBIENTE/CLIENTE/WORKER_URL de homologacao e ENVIO_DIRETO ausente. Lista somente arquivos nao excluidos em PASTA_RECEBIDOS_ID (subpastas ignoradas). Deve continuar existindo apenas um arquivo: o PDF positivo. Procura tambem a marca e o nome do documento recusado, ambos com zero resultados, e detecta paginacao como divergencia.

Confere marca/nome/ID/tamanho do unico PDF positivo e calcula novamente SHA-256 dos bytes para garantir que permaneceu intacto. Cinco listas com limite de dois resultados e uma leitura do arquivo sintetico conhecido; nenhuma escrita, token, Worker ou doPost. Saida sem identificadores privados.

## Validacao e pendencias

20/20 controles locais do runner com Wrangler simulado e SQLite real em memoria. Consulta executada contra estado gerado pela API/Nucleo/Codigo originais, com Google/Drive simulados; fecho OK, 20 campos numericos adulterados recusados e SELECT sem alteracoes.

26/26 controles locais da funcao Drive: alvo/propriedade ausente, UUIDs, arquivo a mais/a menos, marca/nome de recusa, paginacao, metadados e hash do positivo. Drive simulado e SHA-256 real sobre o PDF sintetico conhecido. PowerShell inspecionado, nao executado no Linux. Nenhuma operacao remota pelo auditor.

Proximos apos retorno: fechar H-53/H-55 e parte desligada H-56 se as provas concordarem; H-54 (vencimento e rotina posterior), application/json/preflight, revogacao posterior da admissao, demais H/E e P3 integral permanecem pendentes.
