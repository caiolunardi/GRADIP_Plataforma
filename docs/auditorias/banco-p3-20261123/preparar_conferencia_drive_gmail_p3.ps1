param(
 [string] $Preparo=(Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c')
)
$ErrorActionPreference='Stop'
$diretorio=Get-Item -LiteralPath $Preparo
while($null -ne $diretorio){
 if(Test-Path -LiteralPath (Join-Path $diretorio.FullName '.git')){throw 'O preparo deve ficar fora do repositorio.'}
 $diretorio=$diretorio.Parent
}
$plano=Get-Content -LiteralPath (Join-Path $Preparo 'envio-gmail-positivo-plano.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$documento=[string]$plano.documento
if($documento -cnotmatch '^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$'){throw 'UUID do documento invalido. Preserve o plano.'}
$fecho=Get-Content -LiteralPath (Join-Path $Preparo 'conferencia-envio-gmail.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if($fecho.conferencia_envio_gmail_p3 -ne 'OK' -or $fecho.revisao -ne '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4' -or $fecho.banco -ne 'gradip-homologacao' -or $fecho.somente_leitura -ne $true){throw 'A conferencia D1 anterior nao esta confirmada no preparo.'}
$modelo=Get-Content -LiteralPath (Join-Path $Preparo 'ConferirArquivoGmailP3.js') -Raw -Encoding UTF8
if([regex]::Matches($modelo,'__DOCUMENTO_JSON__').Count -ne 1){throw 'Modelo divergente.'}
$codigo=$modelo.Replace('__DOCUMENTO_JSON__',(ConvertTo-Json -InputObject $documento -Compress))
[IO.File]::WriteAllText((Join-Path $Preparo 'ConferirArquivoGmailP3-pronto.js'),$codigo,[Text.UTF8Encoding]::new($false))
Set-Clipboard -Value $codigo
Write-Host 'Codigo de leitura copiado. Mantenha ENVIO_DIRETO ausente.'
Write-Host 'No mesmo Apps Script de HOMOLOGACAO, com a conta institucional:'
Write-Host 'crie um arquivo de script ConferirArquivoGmailP3, cole e salve.'
Write-Host 'Selecione diagnosticarArquivoGmailP3 e execute pelo editor. Nao faca nova implantacao.'
Write-Host 'Envie somente o JSON do registro de execucao.'
