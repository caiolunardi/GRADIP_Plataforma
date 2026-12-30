# Pasta encerrada; transporte do Web App com envio desligado

23/11/2026. Responsavel confirmou a pasta dentro de RECEBIDOS e vazia, com duas imagens. Com a carga, ciclo real e fecho D1 anteriores, fica **encerrado o subcaso H-31 DRIVE.PASTA.CRIAR**. Nao encerra os demais tipos do H-31 ou o P3 integral.

## Por que este ensaio vem agora

A reauditoria do mandato 13 identifica como incerteza real a implantacao publica do Web App e o transporte para usuarios somente Gmail (H-51). O manifesto auditado de 5c8376c tem executeAs USER_DEPLOYING e access ANYONE_ANONYMOUS. O fluxo exige que o Google permita chegar ao doPost sem cookie institucional; a autorizacao do envio fica no bilhete validado pelo Worker. Este primeiro ensaio verifica somente acesso/retorno com o **envio desligado**.

## Implantacao pelo responsavel

No mesmo projeto Apps Script institucional de homologacao, com a conta executora:

1. Conferir que ENVIO_DIRETO esta ausente ou diferente de ABERTO. Para esta etapa, manter a propriedade ausente.
2. Implantar > Nova implantacao > Aplicativo da Web. Descricao sugerida: GRADIP - Envio - HOMOLOGACAO.
3. Executar como: Eu (a conta institucional executora). Quem tem acesso: **Qualquer pessoa**, a modalidade anonima. A opcao que exige uma conta Google nao satisfaz esse fluxo.
4. Se a modalidade anonima nao estiver disponivel, registrar as opcoes e parar esta implantacao; nao relaxar politica Workspace ou trocar para a conta pessoal. Esse resultado pode exigir a alternativa DP-08(a), ainda nao implementada.
5. Implantar e copiar a URL terminada em /exec. Ela sera informada no PowerShell e ficara no arquivo local do preparo, fora do Git. Nao usar a URL de desenvolvimento /dev.

A implantacao torna o endpoint doPost acessivel publicamente conforme o desenho auditado; o interruptor continua desligado. Nenhum gatilho e criado neste passo. O auditor nao opera o Google nem publica o Apps Script pelo responsavel.

Referencia primaria consultada em 23/11/2026: [implantacao e identidade de execucao de Web Apps](https://developers.google.com/apps-script/guides/web), alem do manifesto e do roteiro P3_HOMOLOGACAO de 5c8376c. A documentacao nao prova o CORS ou a politica Workspace deste projeto; isso continua a ser medido.

## Teste no navegador

O comando do chat baixa preparar_webapp_desligado_p3.ps1 e webapp_desligado_console_p3.js para o preparo. Pede a URL /exec, confere host/protocolo/caminho, gera o codigo local, copia-o e abre o portal dos servidores. O responsavel cola no Console e clica em Testar acesso. O teste nao pede login Google.

Um unico fetch POST, credentials omit, content-type text/plain;charset=utf-8, corpo JSON vazio {}. Sem bilhete, token, cookie, e-mail ou arquivo. O doPost original deve recusar com **ENVIO_DESLIGADO** antes de trava, Worker ou Drive; mesmo com o interruptor aberto por engano, {} nao passa na validacao de chaves/bilhete. Nenhuma habilitacao do envio e feita pelo script de teste.

OK exige HTTP 200, JSON legivel e ok false/erro ENVIO_DESLIGADO. O resumo registra redirecionamento e somente host final conhecido do Google, nunca URL completa/ID da implantacao ou user_content_key. HTML, rede/CORS, timeout ou resposta divergente ficam pendentes para diagnostico. O POST e o teste; abrir a URL diretamente faria GET, e o adaptador nao implementa doGet.

## Alcance e validacao

10/10 controles DOM/HTTP simulados: retorno esperado, acesso Workspace recusado, HTML/login, interruptor aberto, rede/CORS, timeout, origem errada, URL /dev, host errado e erro privado omitido. Clique repetido nao duplica o POST. PowerShell 5.1 apenas inspecionado no Linux. Sem teste remoto do auditor; implantacao/Google reais pendentes.

Um resultado OK aqui comprova transporte anonimo legivel com envio desligado. Nao exercita getIdentityToken dentro de doPost, bilhete, recebimento de arquivo, hash, Drive ou repeticao. Esses ficam no ensaio positivo H-51 e H-52 a H-56. Depois, demais H/E e aceite integral do P3; parametros separados propostos continuam pendentes.
