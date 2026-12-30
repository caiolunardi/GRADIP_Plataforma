# Ensaio positivo de envio por Gmail — H-51 e reapresentacao H-52

Produto original fixo: `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. Somente homologacao. Nenhum deploy ou atualizacao do codigo do Apps Script nesta rodada.

## Estado confirmado

Responsavel executou o roteiro da rodada 092: pessoa ficticia e admissao criadas pela API, HTTP 200/SUCESSO em ambas, nenhum perfil administrativo concedido e sessao administrativa encerrada com HTTP 200. Admissao versao 1. O login da conta de teste ainda nao ocorreu no resultado apresentado.

## Sequencia do responsavel

1. Copiar `envio_gmail_console_p3.js` e `preparar_envio_gmail_p3.ps1` de um commit fixo da branch de auditoria para o preparo privado. Executar o PowerShell. Ele le o plano de admissao existente, preserva um unico plano de documento/bilhete/execucao, recupera a mesma URL /exec do ensaio desligado (ou solicita a URL localmente) e copia o codigo pronto. Nenhuma chamada remota e feita pelo PowerShell.
2. Abrir **outro perfil do Chrome com somente o Gmail de teste conectado**, sem acesso ao Drive/Apps Script institucional. Abrir nesse perfil `https://gradip-plataforma-beta.gradip-usp.workers.dev/`. Nao compartilhar pasta, projeto, planilha ou recursos institucionais com essa conta.
3. No perfil institucional, abrir as propriedades do **Apps Script de homologacao**, adicionar `ENVIO_DIRETO` com valor exato `ABERTO` e salvar. Nao alterar a implantacao /exec, o cliente, a conta executora ou as outras propriedades.
4. No portal dos alunos do perfil de teste, abrir Console (Ctrl+Shift+J), colar (Ctrl+V) e executar (Enter). Marcar a declaracao de isolamento/ausencia de acesso e entrar com o **Gmail de teste**, nao com o administrador. A conferência local do e-mail do token apenas evita a conta errada; a autenticacao continua feita pelo Worker.
5. O painel verifica com JSON vazio que o envio foi aberto (`PEDIDO_INVALIDO`), autentica, gera em memoria um PDF ficticio valido de uma pagina, emite um bilhete para um unico documento, envia diretamente ao Web App com `credentials: omit`, repete imediatamente o mesmo bilhete/PDF e encerra a sessao do aluno. A reapresentacao so ocorre se o primeiro envio confirmar o documento correto e sucesso.
6. **Assim que terminar, inclusive em caso de erro**, remover `ENVIO_DIRETO` das propriedades do Apps Script institucional e salvar. No painel do perfil de teste, clicar **Conferir envio desligado**: outro JSON vazio deve retornar `ENVIO_DESLIGADO`. Esse botao nao envia arquivo ou bilhete e pode ser repetido para conferir o fechamento.
7. Clicar **Copiar resultado** e enviar somente o JSON final. Preservar o preparo privado e os planos, especialmente se houver interrupcao. Nao remover o plano para conseguir emitir outro bilhete.

O bilhete e a credencial Google nao sao gravados, mostrados nem impressos. O arquivo gerado e o plano privado contem configuracao e identificadores locais e nao devem ser publicados. Nenhum documento pessoal e solicitado. O nome do PDF sintetico mostrado no resultado permite encontra-lo depois no Drive institucional, com a conta institucional.

## Limites e retomada

O painel nao consegue alterar as propriedades do Apps Script: abertura e fechamento sao feitos pelo responsavel. O fechamento precisa ser confirmado tambem quando login ou envio falhar. Se o navegador for fechado antes, remover a propriedade diretamente pelo perfil institucional.

O preparo preserva os mesmos IDs de documento, bilhete e execucao. Se um bilhete ja tiver sido emitido, a API devolve `REPETICAO` sem revelar novamente o segredo, e o painel para sem mandar arquivo. Apos falha de transporte, o arquivo pode ter sido criado: conferir o estado antes de qualquer novo ensaio. A repeticao automatica apos sucesso usa o bilhete ainda em memoria; nao depende de buscar seu segredo novamente.

O resultado de envio, o logout e o fechamento sao campos separados. `conferencia_d1_drive` permanece `PENDENTE` mesmo com envio positivo: o proximo passo e leitura no D1 para conferir titular, documento, hash/tamanho, bilhete e eventos, mais confirmacao do unico PDF no Drive. A resposta `ja_concluido` e evidencia da reapresentacao, mas ainda nao substitui essa conferencia de ausencia de duplicacao. H-53 a H-56, revogacao posterior da admissao e P3 integral continuam pendentes.

Base: [receita original](../../banco/homologacao/receitas/p3_envio_gmail.json) e [pagina original](../../banco/homologacao/envio_ensaio.html). O painel preserva as operacoes e o transporte originais, gera o PDF sintetico e acrescenta conferencia do fechamento; nao altera o produto.

## Evidencias locais

- 19/19 controles de DOM/GSI/HTTP simulados, incluindo isolamento, conta errada, envio fechado, login negado, bilhete repetido/ausente, documento/host divergentes, HTML, rede, logout e omissao de dados privados.
- API e Nucleo originais com SQLite real em memoria e identidade/Drive simulados: conta admitida sem perfil emite bilhete, arquivo passa a NO_DRIVE, hash confere com leitura do Drive simulado, repeticao retorna ja_concluido com uma unica criacao e uma tentativa, nenhuma violacao de FK e logout de ambas as sessoes.
- PDF gerado: 709 bytes, PDF 1.4, uma pagina A4, sem JavaScript ou criptografia, inspecionado com pdfinfo.
- PowerShell inspecionado para Windows PowerShell 5.1, nao executado no Linux. Google/UrlFetch/CORS/cookie reais nao sao comprovados pelos testes locais.

Reproduzir: executar `node --no-warnings testes_envio_gmail_console.mjs` e depois `node --no-warnings teste_envio_gmail_api_local.mjs <raiz-do-produto> /tmp/gradip-envio-ficticio.pdf`. O primeiro comando gera o PDF temporario para o segundo.
