# H-46 e E-4 — Formatos e tamanhos em uma bateria

**Encerrado na rodada 103 (24/11/2026): H-46/E-4 aprovados por navegador, D1 e Drive. Nao executar novamente este preparo ou seus envios. [Fecho](FECHO_H46_E4.json). Instrucoes abaixo preservadas como referencia historica.**

**Atualizacao rodada 102:** sete casos reais e envio desligado informados OK. Falha da leitura composta corrigida: D1 admite no maximo cinco termos em UNION; agora sete SELECTs separados, pelo mesmo comando. Para esta retomada, manter ENVIO_DIRETO ausente, atualizar apenas formatos_p3.mjs, conferir_formatos_gmail_p3.mjs e formatos_gmail_p3.ps1, executar SOMENTE -Conferir e depois Drive. Nao repetir preparo, login, uploads ou abrir o envio. O JSON do navegador ja esta registrado.

Rodada 101, 24/11/2026. Produto fixo `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`; homologacao. Preparo e operacoes locais/Google/Cloudflare pelo responsavel conforme D-040. Nenhuma alteracao no produto ou implantacao.

## Casos no mesmo login

| Caso | Bytes | Esperado |
|---|---:|---|
| PNG sintetico, imagem 2x2 | 79 | NO_DRIVE |
| JPEG sintetico, imagem 2x2 | 633 | NO_DRIVE |
| HTML com nome PDF | 93 | Guarda original da pagina recusa; bypass controlado confirma FORMATO_NAO_ACEITO no Web App, sem transferencia/arquivo |
| PDF 1 MiB | 1.048.576 | NO_DRIVE |
| PDF 5 MiB | 5.242.880 | NO_DRIVE |
| PDF 9,9 MiB, arredondado para baixo | 10.380.902 | NO_DRIVE |
| PDF 10,1 MiB, arredondado para cima | 10.590.618 | Guarda original da pagina recusa; bypass controlado ao doPost confirma ARQUIVO_GRANDE_DEMAIS, sem emissao de bilhete |

MiB = 1.048.576 bytes, conforme limite original de 10 * 1024 * 1024. PDFs validos com padding dentro do stream, xref e tamanho coerentes; imagens completas, nao so assinaturas. Manifesto publico fixa tamanhos/hash. Arquivos pessoais nao sao solicitados. Criacao esperada: cinco arquivos novos na pasta RECEBIDOS de homologacao. A pasta vazia H-31 nao e alterada; o PDF positivo anterior e preservado.

O teste da guarda da pagina executa `formato`/`lerArquivo` originais de docs/banco/homologacao/envio_ensaio.html, em contexto com arquivo sintetico em memoria, sem publicar uma pagina nova. HTML/excesso sao depois enviados por bypass explicito para testar tambem o servidor. O excesso usa bilhete ficticio somente para passar a forma do corpo; deve ser recusado antes de trava/Worker, sem criar bilhete.

## 1. Preparar e executar a bateria

Copiar do commit fixo para o preparo privado os seguintes arquivos: fixtures_formatos_p3.js, guarda_pagina_original_p3.js, formatos_p3.mjs, preparar_formatos_gmail_p3.mjs, formatos_gmail_console_p3.js, formatos_gmail_p3.ps1, conferir_formatos_gmail_p3.mjs, ConferirFormatosGmailP3.js, conferir_preflight.mjs e FONTES_ADMISSAO.json.

Executar formatos_gmail_p3.ps1 sem -Conferir. O preparo exige fecho H-54 OK, planos antigos correspondentes e alvo de homologacao. Cria uma unica vez envio-gmail-formatos-plano.json fora de Git, com IDs distintos e manifesto. Preserva o plano se ja existir; nao le nem grava tokens/bilhetes. Le apenas o ID publico GOOGLE_CLIENTES do pacote local existente. Nenhuma chamada remota no preparo.

O codigo do navegador vai para a area de transferencia. No Apps Script institucional, definir ENVIO_DIRETO = ABERTO e salvar. No perfil isolado apenas com o Gmail de teste sem acesso institucional, abrir portal do aluno e colar no Console. Marcar a confirmacao e fazer login uma vez; sete casos sequenciais, bilhete novo para cada caso emitido imediatamente antes do respectivo envio. Sessao encerrada ao terminar, inclusive em falha.

Nao fechar a guia enquanto executa. Cada POST do Web App tem timeout de 180 s e tempo medido; falha de transporte ou resposta inesperada interrompe o lote, sem retry automatico. Nao repetir a bateria para tentar corrigir: preservar plano/resultado. Uma reemissao com a mesma execucao retorna REPETICAO e o roteiro para, sem gerar novos documentos. Token/bilhete ficam apenas em memoria e nao vao ao log/resumo.

Ao terminar, sempre REMOVER ENVIO_DIRETO nas propriedades e salvar. Clicar Conferir envio desligado e Copiar resultado. O JSON precisa mostrar sete casos OK, login/saida OK e fechamento OK para prosseguir; se houver interrupcao/divergencia, enviar o resultado sem repetir envios.

## 2. Conferencia final conjunta, sem baixar arquivos novos

Executar o mesmo formatos_gmail_p3.ps1 com -Conferir, ENVIO_DIRETO ausente. Runner verifica conta institucional, D1/UUID, revisao/fontes, catalogo e 14 migrations/FK; depois sete SELECTs de fecho separados, um por caso, reunidos automaticamente no mesmo resumo. Apenas SELECT e PRAGMA foreign_key_check; nao le segredos, nao envia arquivos nem acessa Google.

D1 esperado: cinco documentos NO_DRIVE com hash/tamanho/plano/titular e ponteiro registrados, uma transferencia/uso/conclusao cada, no prazo; HTML sem transferencia e sem Drive (AGUARDANDO_TRANSFERENCIA antes do cron ou FALHA_TRANSFERENCIA depois); nenhum documento/bilhete para excesso; nenhum perfil atribuido e nenhuma sessao ativa. Divergencia interrompe e nao copia o proximo codigo.

Com D1 OK, o roteiro copia a leitura Drive. No mesmo Apps Script institucional de homologacao, criar arquivo Script ConferirFormatosGmailP3, colar, salvar e executar diagnosticarFormatosGmailP3 pelo editor. Nao implantar. Leitura confere raiz com seis arquivos (cinco novos mais positivo antigo), unicidade marca/nome, bytes, assinatura e hash de cada positivo, ausencia por marca/nome dos dois recusados e positivo antigo intacto. Nao modifica nada.

Enviar na mesma mensagem os tres JSONs: navegador apos desligamento, D1 e Apps Script. Dados pessoais/IDs/URL privada omitidos dos resumos. Fecho H-46/E-4 depende dessas provas reais; controles locais nao aprovam homologacao real.

## Execucao agrupada adotada

Preferencia do responsavel: agrupar varios casos compativeis por rodada, uma preparacao, um login quando possivel e conferencia consolidada. Reutilizar provas encerradas, consultar dados existentes para fechar lacunas e observar prazos longos em paralelo. Preservar cobertura critica de identidade/permissoes, integridade e recuperacao; nao suprimir criterios nem declarar aprovado o que nao foi demonstrado.

Depois desta bateria, preparar H-42/H-43 juntos; demais lotes seguem a matriz unica, aproveitando a mesma organizacao. H-51 a H-56 nao sao repetidos neste roteiro.

## Validacao local

API, Nucleo e Codigo originais com SQLite real em memoria/Google simulado: sete casos, cinco arquivos, guarda original da pagina, excesso recusado pelo doPost antes de trava/Worker, fecho sem escritas e adulteracoes dos campos detectadas. Controles do navegador, preparo, runner e Drive separados em relatorios. PNG/JPEG decodificados com Pillow; PDFs de 1/5/9,9 MiB abertos com PyMuPDF, uma pagina e texto conferidos. PowerShell inspecionado, nao executado no Linux. Nenhuma operacao remota pelo auditor.
