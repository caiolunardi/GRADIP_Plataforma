# t49u: gera console-t49u-PESSOAL.js e console-t49u-ADMIN.js na pasta privada.
# Usa so o ID publico do cliente Web (mesma fonte de preparar_login_p3.ps1).
# Nao executa Wrangler/SQL, nao publica, nao abre navegador, nao usa clipboard.
param(
  [Parameter(Mandatory)] [string] $Preparo,   # pasta privada do preparo (fora do Git)
  [string] $Modelo = '',
  [Parameter(Mandatory)] [string] $Saida
)
$ErrorActionPreference = 'Stop'
if (-not $Modelo) { $Modelo = Join-Path $PSScriptRoot 'console_t49u.js' }
$cfg = Get-Content -LiteralPath (Join-Path $Preparo 'segredos-worker.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$cliente = [string]$cfg.GOOGLE_CLIENTES; $cfg = $null
if ($cliente -cnotmatch '^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$') { throw 'ID publico do cliente Web invalido.' }
$m = Get-Content -LiteralPath $Modelo -Raw -Encoding UTF8
if ([regex]::Matches($m, '__CLIENTE_JSON__').Count -ne 1 -or [regex]::Matches($m, '__MODO_JSON__').Count -ne 1) { throw 'Modelo divergente.' }
foreach ($modo in 'PESSOAL', 'ADMIN') {
  $c = $m.Replace('__CLIENTE_JSON__', (ConvertTo-Json -InputObject $cliente -Compress)).Replace('__MODO_JSON__', (ConvertTo-Json -InputObject $modo -Compress))
  [IO.File]::WriteAllText((Join-Path $Saida "console-t49u-$modo.privado.js"), $c, (New-Object Text.UTF8Encoding($false)))
}
Write-Host "Gerados console-t49u-PESSOAL/ADMIN em $Saida (sem token, sem segredo)."
