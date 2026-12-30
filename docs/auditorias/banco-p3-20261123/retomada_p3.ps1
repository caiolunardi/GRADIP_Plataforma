param(
 [string] $Preparo=(Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'),
 [string] $ProvaP2=(Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao'),
 [switch] $Aplicar,
 [switch] $Conferir
)
$ErrorActionPreference='Stop'
if($Aplicar -and $Conferir){throw 'Escolha somente um modo.'}
if($Aplicar -or $Conferir){
 if($Conferir){
  node --no-warnings (Join-Path $Preparo 'semear_retomada_p3.mjs') $Preparo $ProvaP2 --conferir
 }else{
  node --no-warnings (Join-Path $Preparo 'semear_retomada_p3.mjs') $Preparo $ProvaP2
 }
 if($LASTEXITCODE -ne 0){throw 'Operacao interrompida. Preserve o plano e envie somente o JSON; nao reaplique nem gere novos bilhetes.'}
 if($Conferir){
  $r=Get-Content -LiteralPath (Join-Path $Preparo 'conferencia-retomada.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  if($r.H42 -ne 'OK' -or (@('OK','AGUARDANDO_RECUSA_PRAZO','AGUARDANDO_ROTINA_DIARIA') -notcontains ([string]$r.H43)) -or $r.somente_leitura -ne $true){throw 'Fecho divergente; envie o JSON sem repetir o ensaio.'}
  Set-Clipboard -Value (Get-Content -LiteralPath (Join-Path $Preparo 'ConferirRetomadaP3-pronto.js') -Raw -Encoding UTF8)
  Write-Host 'Leitura Drive copiada: crie Script ConferirRetomadaP3 no Apps Script institucional, cole, salve e execute conferirRetomadaDriveP3 pelo editor; nao implante.'
 }else{Write-Host 'Carga aplicada com prazo de 10 minutos. Execute AGORA diagnosticarRetomadaP3 no editor institucional. ENVIO_DIRETO permanece ausente.'}
 return
}
node --no-warnings (Join-Path $Preparo 'preparar_retomada_p3.mjs') $Preparo
if($LASTEXITCODE -ne 0){throw 'Preparo interrompido. Preserve os arquivos e envie somente o JSON.'}
Set-Clipboard -Value (Get-Content -LiteralPath (Join-Path $Preparo 'EnsaioRetomadaP3-pronto.js') -Raw -Encoding UTF8)
Write-Host 'Codigo PRIVADO de ensaio copiado. No Apps Script institucional de HOMOLOGACAO, com ENVIO_DIRETO ausente: crie Script EnsaioRetomadaP3, cole e salve. AINDA NAO EXECUTE.'
Write-Host 'Quando o arquivo estiver SALVO no editor, volte a este PowerShell e pressione Enter. A carga salva backup/marcador e cria os dois documentos/bilhetes sinteticos com auditoria.'
$null=Read-Host 'Pressione Enter somente depois de salvar EnsaioRetomadaP3, sem executar ainda'
node --no-warnings (Join-Path $Preparo 'semear_retomada_p3.mjs') $Preparo $ProvaP2
if($LASTEXITCODE -ne 0){throw 'Carga interrompida. Preserve o preparo e envie somente o JSON; nao gere outro plano.'}
Write-Host 'Agora execute diagnosticarRetomadaP3 no editor institucional e aguarde cerca de dois minutos. Nao implante, nao abra ENVIO_DIRETO e nao crie gatilhos.'
