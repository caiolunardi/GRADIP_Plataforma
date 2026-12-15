# Rodada 101 — H-46/E-4 agrupados e preparados

Data: 24/11/2026. Produto fixo 5c8376cb7e91fdb9c7008b9771c09eafba9c30a4. Homologacao/D-040. Responsavel pediu reduzir fragmentacao, agrupar testes e autorizou a proxima bateria.

## Mudanca de execucao

Preparar varios casos compativeis no mesmo roteiro, com um login quando possivel, efeitos sinteticos e conferencia consolidada D1/Drive. Reutilizar provas encerradas e consultas a registros existentes. Esperas/observacoes longas em paralelo. Critérios originais continuam rastreados; agrupar nao e aprovar pendencias nem trocar Google real por simulacao.

## Bateria entregue

Sete casos em sequencia: PNG 79 bytes; JPEG 633; HTML com nome PDF 93; PDFs de 1/5/9,9 MiB (1.048.576/5.242.880/10.380.902 bytes); excesso 10,1 MiB (10.590.618). Cinco arquivos novos esperados em RECEBIDOS; positivo anterior preservado.

Guarda da pagina executa formato/lerArquivo originais de envio_ensaio.html (blob 47bbdb330a1decb67d1da9e3b72429f4fef68703), com arquivo sintetico em memoria. Bypass controlado de HTML/excesso permite testar tambem o Web App; excesso recusado no doPost antes de trava/Worker e sem emitir bilhete.

Plano privado persistido, IDs novos distintos dos positivos/recusas/prazo anteriores, manifesto deterministico. Nao grava token/bilhete; logs/resumos sem email, URL privada ou IDs. Sem retry automatico: erro de transporte/resposta interrompe e preserva plano. Reemissao REPETICAO interrompe sem criar outro documento.

Um preparo copia codigo do navegador. Apos casos, remover ENVIO_DIRETO e conferir desligado; executar o mesmo PowerShell com -Conferir para D1 somente leitura e copia do codigo de leitura Drive. Executar diagnosticarFormatosGmailP3 pelo editor institucional sem nova implantacao. Enviar tres JSONs juntos: navegador final, D1 e Drive. [Roteiro](../../docs/auditorias/banco-p3-20261123/FORMATOS_GMAIL_PROXIMO_PASSO.md).

## Validacao

- Navegador DOM/GSI/HTTP simulados: 17/17, incluindo bateria completa, login unico, paradas, logout e nao exposicao de credenciais.
- Preparo local: 9/9, plano estavel, alvo/conta/IDs e ausencia de chave privada no codigo.
- Runner: 20/20, alvo/fontes/14 migrations/FK, dados adulterados e recusa de escrita; SQLite real/CLI simulado.
- Drive: 17/17, leitura de todos os positivos, negativos ausentes, duplicidades/configuracoes/conteudo e positivo anterior.
- API/Nucleo/Codigo originais com SQLite real/Google simulado: sete casos; cinco arquivos; guarda original da pagina e recusa doPost acima do limite sem trava/Worker. 140 adulteracoes de campos detectadas; SELECT sem alteracoes; FK zero.
- Imagens abertas pelo Pillow; PDFs pelo PyMuPDF com uma pagina e texto conferido. PowerShell inspecionado, nao executado no Linux.

63 controles locais aprovados, alem do ensaio integrado. Esses resultados nao encerram H-46/E-4 reais. Matriz conserva 6 H encerrados, 6 parciais, 42 pendentes; E inalterados. H-51 a H-56 nao sao repetidos.

Nenhuma operacao remota pelo auditor, deploy/merge, alteracao no produto/migrations, mudanca de parametros ou aceite integral P3. Proximo: execucao agrupada pelo responsavel e tres JSONs; depois H-42/H-43 em bateria propria.
