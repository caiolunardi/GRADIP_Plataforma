# H-54 — Fecho somente de leitura, antes e depois da rotina diaria

Produto fixo `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. Homologacao. Na rodada 099, o responsavel apresentou a recusa real BILHETE_VENCIDO depois da espera e o fechamento ENVIO_DESLIGADO com corpo completo. As imagens do Console/Network confirmaram o preflight sem Access-Control-Allow-Origin; H-56 foi encerrado com as provas anteriores do envio desligado. A caixa nao marcada explica o PENDENTE original do painel, que nao foi adulterado.

## Executar agora

1. Copiar de commit fixo `conferir_preflight.mjs`, `FONTES_ADMISSAO.json`, `consulta_prazo_gmail_p3.mjs`, `conferir_prazo_gmail_p3.mjs`, `conferir_prazo_gmail_p3.ps1` e `ConferirPrazoGmailP3.js` para o preparo privado existente.
2. Executar o PowerShell. ENVIO_DIRETO permanece ausente. Nenhuma emissao, envio, espera de 11 minutos, mudanca de data, disparo de rotina ou gravacao remota e repetido.
3. O D1 pode devolver **AGUARDANDO_ROTINA_DIARIA**: recusa/zero transferencias estao conferidos, mas o documento ainda aguarda o cron diario. Isso e esperado antes da limpeza. O outro estado valido e **OK**, depois da mudanca auditada para FALHA_TRANSFERENCIA. Qualquer inconsistencia retorna DIVERGENTE ou interrompe.
4. Com qualquer desses dois estados validos, o PowerShell copia o codigo privado de leitura do Drive. No mesmo Apps Script institucional de homologacao, criar arquivo **Script** `ConferirPrazoGmailP3`, colar, salvar e executar **diagnosticarPrazoGmailP3** pelo editor. Nao fazer nova implantacao. Enviar os dois JSONs.

## O que o D1 verifica

Guardas ja usadas: conta/perfil institucional, banco/UUID, fontes fixas, 14 migrations, catalogo/checksums/FK, planos privados estaveis. Consulta retorna somente estados/contagens.

Documento/titular/nome/tipo/formato e PDF declarado de 709 bytes/hash esperado; nenhum ID Drive ou data de transferencia. Um bilhete vencido, zero tentativas, usado_em/concluido_em/transferencia_id/transferencia_ate NULL. Uma emissao, um uso recusado BILHETE_VENCIDO, zero usos bem-sucedidos e zero conclusoes. Sessao de teste encerrada e nenhum perfil atribuido.

Antes da rotina: AGUARDANDO_TRANSFERENCIA, zero mudancas para falha e nenhuma execucao bem-sucedida de DOC.BILHETES.ENCERRAR depois desse vencimento. Depois: FALHA_TRANSFERENCIA, uma mudanca de estado ligada ao evento ROTINA_AGENDADA/DOC.BILHETES.ENCERRAR/SUCESSO. Um cron que registra sucesso depois do vencimento sem mudar o documento e divergencia, nao espera normal. Falhas auditadas da rotina tambem sao sinalizadas.

O envio desligado nao deve produzir outra apresentacao do bilhete: o total permanece em uma recusa. O pedido application/json bloqueado pelo preflight tambem nao apresenta bilhete. O hash do bilhete, UUIDs, email, cookie e IDs Drive nao sao retornados.

## O que o Drive verifica

ENVIO_DIRETO ausente e alvo correto; unico arquivo nao excluido em RECEBIDOS (subpastas ignoradas), exatamente o PDF positivo; zero arquivos por marca/nome do documento de prazo. Confere novamente marca/nome/tamanho e hash dos bytes do positivo. Somente lista/leitura, sem doPost, Worker ou gravacao.

## Acompanhar a limpeza depois

O cron diario original faz a limpeza; nao sera adiantado para passar o teste. Quando houver execucao posterior, repetir apenas a leitura D1 com o mesmo roteiro e `-SomenteD1`:

```powershell
node --no-warnings (Join-Path $preparo 'conferir_prazo_gmail_p3.mjs') $preparo (Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao')
```

A linha acima tambem e uma opcao direta equivalente para ler so D1. Nenhum envio ou funcao Google e repetido. O fecho Drive pode ser aproveitado se nenhuma nova alteracao justificar repeti-lo. H-54 permanece parcial ate as provas de estado/ausencia de arquivo e rotina concordarem; H-43, de transferencia iniciada e abandonada, continua separado.

## Validacao

22/22 controles do runner com Wrangler simulado/SQLite real em memoria, incluindo estados antes/depois do cron e sucesso da rotina sem efeito detectado como divergente. Consulta contra API/Nucleo/rotina originais com 17 campos comuns adulterados recusados e SELECT sem alteracoes. Fixture foi envelhecida somente localmente; nenhum banco remoto teve datas alteradas.

26/26 controles do Drive com Google simulado e hash real do PDF conhecido. PowerShell inspecionado, nao executado no Linux. Nenhuma operacao remota pelo auditor.
