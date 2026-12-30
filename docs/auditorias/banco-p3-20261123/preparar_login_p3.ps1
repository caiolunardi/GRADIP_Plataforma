param(
  [string] $Preparo = (Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c')
)
$ErrorActionPreference = 'Stop'
$admissao = Get-Content -LiteralPath (Join-Path $Preparo 'admissao-inicial-ok.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if ($admissao.admissao_inicial_p3 -ne 'OK' -or $admissao.revisao -ne '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4' -or $admissao.banco -ne 'gradip-homologacao') {
  throw 'Admissao inicial aprovada nao localizada no pacote.'
}
# Usa somente o ID publico do cliente Web; nenhum outro valor entra no JS.
$configuracao = Get-Content -LiteralPath (Join-Path $Preparo 'segredos-worker.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$cliente = [string]$configuracao.GOOGLE_CLIENTES
if ($cliente -cnotmatch '^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$') {
  throw 'ID publico do cliente Web invalido.'
}
$modelo = Get-Content -LiteralPath (Join-Path $Preparo 'login_console_p3.js') -Raw -Encoding UTF8
if ([regex]::Matches($modelo, '__CLIENTE_JSON__').Count -ne 1) {
  throw 'Modelo de login divergente.'
}
$jsonCliente = ConvertTo-Json -InputObject $cliente -Compress
$codigo = $modelo.Replace('__CLIENTE_JSON__', $jsonCliente)
[IO.File]::WriteAllText((Join-Path $Preparo 'login-console-pronto.js'), $codigo, (New-Object Text.UTF8Encoding($false)))
Set-Clipboard -Value $codigo
$configuracao = $null
Start-Process 'https://gradip-servidores-beta.gradip-usp.workers.dev/'
Write-Host 'Codigo do ensaio copiado. No portal aberto: Ctrl+Shift+J, Ctrl+V e Enter.'
Write-Host 'Depois clique no botao Google e use o mesmo Gmail admitido.'
Write-Host 'Ao terminar, clique em Copiar resultado e envie somente o JSON.'
Write-Host 'Nenhum deploy ou SQL foi executado por este preparo.'
