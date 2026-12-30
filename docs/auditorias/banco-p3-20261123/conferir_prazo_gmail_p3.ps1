param(
 [string] $Preparo=(Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'),
 [string] $ProvaP2=(Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao'),
 [switch] $SomenteD1
)
$ErrorActionPreference='Stop'
Write-Host 'Conferencia SOMENTE DE LEITURA no D1 gradip-homologacao.'
Write-Host 'Mantenha ENVIO_DIRETO ausente. Nenhum envio sera repetido.'
node --no-warnings (Join-Path $Preparo 'conferir_prazo_gmail_p3.mjs') $Preparo $ProvaP2
if($LASTEXITCODE -ne 0){throw 'Conferencia D1 interrompida. Preserve o preparo e envie somente o resumo.'}
$fecho=Get-Content -LiteralPath (Join-Path $Preparo 'conferencia-prazo-gmail.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if((@('OK','AGUARDANDO_ROTINA_DIARIA') -notcontains ([string]$fecho.conferencia_prazo_gmail_p3)) -or $fecho.banco -ne 'gradip-homologacao' -or $fecho.revisao -ne '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4' -or $fecho.somente_leitura -ne $true){throw 'Conferencia D1 divergente. Envie o JSON antes de prosseguir para o Drive.'}
if($SomenteD1){return}
$positivo=Get-Content -LiteralPath (Join-Path $Preparo 'envio-gmail-positivo-plano.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$recusa=Get-Content -LiteralPath (Join-Path $Preparo 'envio-gmail-prazo-plano.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if([string]$positivo.email -cne [string]$recusa.email -or [string]$positivo.pessoa -cne [string]$recusa.pessoa -or [string]$positivo.documento -ceq [string]$recusa.documento){throw 'Planos positivo e de recusa divergentes. Preserve os arquivos.'}
foreach($plano in @($positivo,$recusa)){if([string]$plano.documento -cnotmatch '^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$'){throw 'UUID do plano privado invalido.'}}
$modelo=Get-Content -LiteralPath (Join-Path $Preparo 'ConferirPrazoGmailP3.js') -Raw -Encoding UTF8
foreach($m in @('__POSITIVO_JSON__','__RECUSA_JSON__')){if([regex]::Matches($modelo,$m).Count -ne 1){throw 'Modelo divergente.'}}
$codigo=$modelo.Replace('__POSITIVO_JSON__',(ConvertTo-Json -InputObject ([string]$positivo.documento) -Compress)).Replace('__RECUSA_JSON__',(ConvertTo-Json -InputObject ([string]$recusa.documento) -Compress))
[IO.File]::WriteAllText((Join-Path $Preparo 'ConferirPrazoGmailP3-pronto.js'),$codigo,[Text.UTF8Encoding]::new($false))
Set-Clipboard -Value $codigo
Write-Host 'D1 lido (a rotina diaria pode estar pendente). Codigo de leitura do Drive copiado; ENVIO_DIRETO deve permanecer ausente.'
Write-Host 'No mesmo Apps Script de HOMOLOGACAO, com a conta institucional:'
Write-Host 'crie um arquivo Script ConferirPrazoGmailP3, cole, salve e execute diagnosticarPrazoGmailP3 pelo editor.'
Write-Host 'Nao faca nova implantacao. Envie os JSONs do D1 e do Apps Script.'
