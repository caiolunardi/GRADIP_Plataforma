# Conferencia final do arquivo no Drive — H-51/H-52

O responsavel apresentou conferencia D1 OK (rodada 095), com documento/titular/hash/tamanho e eventos corretos. A imagem de RECEBIDOS mostra o PDF correspondente de 709 bytes, sem duplicata visivel. A imagem nao mostra a marca interna `gradipDocumento` exigida no H-51 nem os bytes do arquivo. Esta leitura final confere ambos diretamente, sem abrir o envio.

## Preparo no PC

Copiar `ConferirArquivoGmailP3.js` e `preparar_conferencia_drive_gmail_p3.ps1` de um commit fixo da branch de auditoria para o preparo privado ja usado. Executar o PowerShell. Ele exige o fecho D1 OK salvo no preparo, le somente o UUID do documento do plano privado, preenche a funcao e copia o codigo pronto. Nao faz chamada remota e nao le os segredos do Worker.

O codigo gerado e salvo como `ConferirArquivoGmailP3-pronto.js` fora do Git. Contem o UUID do documento de teste; nao publicar esse arquivo. O resultado da funcao omite UUIDs, ID Drive, pasta, nome operacional e qualquer dado pessoal.

## Executar no Apps Script

Com a conta institucional que executa o adaptador, no **mesmo projeto de homologacao**:

1. No editor, criar um novo arquivo **Script** chamado `ConferirArquivoGmailP3`.
2. Substituir o conteudo inicial pelo codigo copiado pelo PowerShell e salvar.
3. Selecionar a funcao **diagnosticarArquivoGmailP3** e executar pelo editor.
4. Enviar somente o JSON do Registro de execucao.

Manter ENVIO_DIRETO ausente. Nao fazer nova implantacao. A funcao e independente e nao substitui Codigo.js/Nucleo.js nem chama doPost, Worker, bilhetes ou fila. O projeto ja usa o servico avancado Drive v3 e DriveApp; nao sao pedidos novos servicos para esta leitura.

## O que confere

Guardas de AMBIENTE homologacao, CLIENTE ADAPTADOR_WORKSPACE e WORKER_URL do banco de homologacao, exigindo ausencia da propriedade ENVIO_DIRETO. A pasta e lida de PASTA_RECEBIDOS_ID do proprio projeto.

Duas listas Drive.Files.list, com no maximo dois resultados e deteccao de paginacao: uma pela marca `gradipDocumento` do documento privado; outra pelo nome exato. Deve haver um unico arquivo em ambas, com o mesmo ID e os metadados esperados. Depois le os bytes desse arquivo pelo DriveApp e calcula SHA-256 real com Utilities.computeDigest. Assinatura PDF, 709 bytes e hash devem corresponder ao PDF sintetico conhecido. Esse hash identifica integralmente a pagina ficticia validada localmente; nenhum documento pessoal e usado.

Somente propriedades de leitura, listagem, getFileById/getBlob/getBytes e computeDigest. Nenhuma gravacao, envio, compartilhamento, copia, alteracao, lixeira ou nova transferencia. Excecoes do Google sao resumidas sem copiar mensagens potencialmente privadas.

## Limites

H-51/H-52 completos aguardam este resultado. O contador de tentativas do D1 ficou em 1 porque houve uma unica transferencia aberta; as duas apresentacoes sao contadas nos eventos. A divergencia com a redacao do roteiro original esta documentada em [OBS_H52_CONTADOR_TRANSFERENCIAS.md](OBS_H52_CONTADOR_TRANSFERENCIAS.md).

H-53 a H-56, revogacao posterior da admissao, demais H/E e P3 integral continuam pendentes. Nao apagar os efeitos dos ensaios.

Validacao local: 18/18 controles da funcao com Drive/PropertiesService simulados e calculo SHA-256 real sobre o PDF sintetico conhecido. Detecta alvo/propriedade aberta/UUID/pasta invalidos, marca ou nome ausente/duplicado, paginacao, metadados, hash divergente e excecao privada. PowerShell inspecionado, nao executado no Linux. Nenhuma operacao remota pelo auditor.
