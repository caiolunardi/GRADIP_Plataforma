param(
  [string] $Preparo = (Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'),
  [string] $ProvaP2 = (Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao')
)
$ErrorActionPreference = 'Stop'
$anterior = [Environment]::GetEnvironmentVariable('GRADIP_P3_PASTA_PAI', 'Process')
try {
  $plano = Get-Content -LiteralPath (Join-Path $Preparo 'tarefa-pasta-plano.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  $env:GRADIP_P3_PASTA_PAI = [string]$plano.pai
  Write-Host 'Conferencia SOMENTE DE LEITURA no D1 gradip-homologacao.'
  node --no-warnings (Join-Path $Preparo 'semear_tarefa_pasta.mjs') $Preparo $ProvaP2 --conferir
  if ($LASTEXITCODE -ne 0) { throw 'Conferencia interrompida. Preserve o pacote e envie somente o resumo.' }
} finally {
  [Environment]::SetEnvironmentVariable('GRADIP_P3_PASTA_PAI', $anterior, 'Process')
}
