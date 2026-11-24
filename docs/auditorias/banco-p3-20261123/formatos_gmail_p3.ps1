param(
 [string] $Preparo=(Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'),
 [string] $ProvaP2=(Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao'),
 [switch] $Conferir
)
$ErrorActionPreference='Stop'
if($Conferir){
 Write-Host 'D1 SOMENTE LEITURA. Mantenha ENVIO_DIRETO ausente.'
 node --no-warnings (Join-Path $Preparo 'conferir_formatos_gmail_p3.mjs') $Preparo $ProvaP2
 if($LASTEXITCODE -ne 0){throw 'Conferencia interrompida. Preserve o preparo e envie o resumo.'}
 $fecho=Get-Content -LiteralPath (Join-Path $Preparo 'conferencia-formatos-gmail.json') -Raw -Encoding UTF8 | ConvertFrom-Json
 if($fecho.conferencia_formatos_gmail_p3 -ne 'OK' -or $fecho.somente_leitura -ne $true -or $fecho.banco -ne 'gradip-homologacao' -or $fecho.revisao -ne '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4'){throw 'Fecho divergente. Envie o JSON; nao repita os envios.'}
 Set-Clipboard -Value (Get-Content -LiteralPath (Join-Path $Preparo 'ConferirFormatosGmailP3-pronto.js') -Raw -Encoding UTF8)
 Write-Host 'Leitura Drive copiada: no Apps Script institucional de HOMOLOGACAO crie arquivo Script ConferirFormatosGmailP3, cole, salve e execute diagnosticarFormatosGmailP3 pelo editor, sem implantar.'
 Write-Host 'Envie os JSONs do D1 e Apps Script. Se o resultado do navegador ja foi enviado, nao precisa repetir. ENVIO_DIRETO permanece ausente.'
 return
}
node --no-warnings (Join-Path $Preparo 'preparar_formatos_gmail_p3.mjs') $Preparo
if($LASTEXITCODE -ne 0){throw 'Preparo interrompido. Preserve os arquivos e envie somente o resumo.'}
Set-Clipboard -Value (Get-Content -LiteralPath (Join-Path $Preparo 'formatos-gmail-console-pronto.js') -Raw -Encoding UTF8)
Write-Host 'Codigo da bateria copiado. No Apps Script institucional de HOMOLOGACAO: ENVIO_DIRETO = ABERTO; salve.'
Write-Host 'No perfil isolado apenas com o Gmail de teste: abra https://gradip-plataforma-beta.gradip-usp.workers.dev/ e cole no Console (Ctrl+Shift+J, Ctrl+V, Enter).'
Write-Host 'Marque a confirmacao e entre com o Gmail de teste. Aguarde os 7 casos; nao feche a guia.'
Write-Host 'Ao terminar, inclusive em falha: REMOVA ENVIO_DIRETO e salve. No painel, Conferir envio desligado e Copiar resultado.'
Write-Host 'Se todos passaram, execute este mesmo roteiro com -Conferir para a leitura conjunta D1/Drive. Se houve interrupcao, envie o JSON sem repetir a bateria.'
