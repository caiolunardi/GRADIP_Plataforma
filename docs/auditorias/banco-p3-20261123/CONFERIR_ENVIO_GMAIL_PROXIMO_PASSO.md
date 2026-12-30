# Conferencia do documento enviado por Gmail — H-51/H-52

Produto fixo: `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. Somente homologacao.

## Evidencia recebida

Responsavel informou envio positivo de PDF sintetico de 709 bytes, SHA-256 `068ba101abc11eb168bead895b5b6d93b8766dc389281f2485b5c79dbc814118`, login manual do Gmail de teste validado pelo Worker, bilhete/arquivo/repeticao HTTP 200, primeira resposta com documento correto e segunda `ja_concluido: true`. Cookie/logout funcionaram e sessao foi encerrada. O isolamento do perfil e a ausencia de acesso institucional sao declaracoes do responsavel.

A primeira conferencia do fechamento respondeu PEDIDO_INVALIDO e nao foi aceita. O JSON final, depois da orientacao para remover a propriedade e salvar, respondeu ENVIO_DESLIGADO HTTP 200, com fechamento_envio_p3 OK. A causa da primeira conferencia nao foi investigada. Nao foi repetido o envio para obter o fechamento.

Ainda falta a conferencia independente do estado gravado e do arquivo no Drive; este registro nao encerra H-51/H-52 ou P3 integral.

## Executar

1. Copiar de um commit fixo da branch de auditoria `conferir_preflight.mjs`, `FONTES_ADMISSAO.json`, `consulta_envio_gmail_p3.mjs`, `conferir_envio_gmail_p3.mjs` e `conferir_envio_gmail_p3.ps1` para o preparo privado utilizado nas rodadas anteriores.
2. Executar o PowerShell de conferencia. Manter ENVIO_DIRETO ausente. O roteiro le os dois planos privados existentes; nao cria pessoa, documento ou bilhete, nao repete envio, nao acessa o Google e nao le segredos-worker.json.
3. Enviar somente o JSON final. Logs completos permanecem no preparo privado.
4. Com a conta institucional, abrir a pasta RECEBIDOS da homologacao. Confirmar um unico PDF com o nome mostrado no resultado do ensaio e abri-lo para conferir a pagina ficticia. Nao compartilhar pasta/arquivo com o Gmail de teste nem mover ou apagar os efeitos do ensaio.

## O que a leitura confere

Conta institucional/perfil gradip-institucional, D1/UUID conforme prova P2, 14 migrations, catalogo/checksums/FK; fontes locais fixadas por hashes Git, aceitando somente normalizacao de CRLF para LF. Os planos e o alvo precisam permanecer identicos durante a conferencia.

A consulta retorna so estados e contagens: documento unico e correspondente ao plano/titular/nome/formato; hash/tamanho sinteticos; transferencia concluida com ID Drive registrado e referencia temporaria limpa; um bilhete concluido no prazo com uma tentativa; uma emissao pela pessoa de teste; duas apresentacoes pelo adaptador (uma abriu transferencia e outra viu o bilhete concluido); uma conclusao com hash conferido; uma mudanca para NO_DRIVE; admissao consumida ativa, zero perfis e nenhuma sessao vigente da conta de teste.

Nao e comprovacao de todos os tipos de idempotencia ou cenario de falha. A consulta nao retorna e-mail, nome de pessoa, UUID, ID Drive, hash do segredo do bilhete, cookie ou conteudo do arquivo. IDs do plano sao interpolados somente depois de validacao estrita como UUIDs. O hash publico do PDF sintetico e constante no codigo.

Somente whoami, d1 list/info e d1 execute com consultas SELECT/PRAGMA foreign_key_check. Nenhum apply, export, time-travel, deploy, secret ou arquivo SQL de escrita. Copias LF das migrations e logs sao gravados apenas localmente para comparar o catalogo remoto com o produto fixo.

Conferencia D1 OK ainda deixa Drive_visual pendente ate o responsavel confirmar o unico arquivo e a pagina ficticia. O hash armazenado e o evento de conclusao sao confrontados com a leitura do Drive feita pelo adaptador no envio original; este roteiro nao faz nova leitura dos bytes no Drive. H-53 a H-56, revogacao posterior da admissao, demais H/E e P3 integral continuam pendentes.

## Validacao

20/20 controles do runner com Wrangler simulado: sucesso, CRLF, fontes/planos/alvo/catalogo/FK divergentes, arquivo ausente, injecao de UUID, mudanca de plano, formato de resposta/HTTP e segredos locais ilegiveis. Toda chamada observada pertence a lista de leitura; zero alteracoes na fixture SQLite.

Consulta executada contra o estado produzido pela API/Nucleo originais com SQLite real em memoria e Google/Drive simulados: OK; os 18 campos numericos adulterados individualmente foram recusados; SQL nao alterou total_changes. PowerShell inspecionado, nao executado no Linux. Nenhuma chamada remota pelo auditor.
