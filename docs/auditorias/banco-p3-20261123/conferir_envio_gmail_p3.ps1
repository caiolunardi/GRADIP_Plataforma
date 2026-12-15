param(
 [string] $Preparo=(Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'),
 [string] $ProvaP2=(Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao')
)
$ErrorActionPreference='Stop'
Write-Host 'Conferencia SOMENTE DE LEITURA no D1 gradip-homologacao.'
Write-Host 'Mantenha ENVIO_DIRETO ausente. Este comando nao repete o envio nem acessa o Google.'
node --no-warnings (Join-Path $Preparo 'conferir_envio_gmail_p3.mjs') $Preparo $ProvaP2
if($LASTEXITCODE -ne 0){throw 'Conferencia interrompida. Preserve o preparo privado e envie somente o resumo.'}
