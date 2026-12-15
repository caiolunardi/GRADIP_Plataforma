param(
  [string] $Preparo = (Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c')
)
$ErrorActionPreference = 'Stop'
$admissao = Get-Content -LiteralPath (Join-Path $Preparo 'admissao-inicial-ok.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if ($admissao.admissao_inicial_p3 -ne 'OK' -or $admissao.revisao -ne '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4' -or $admissao.banco -ne 'gradip-homologacao') {
  throw 'Admissao inicial aprovada nao localizada no pacote.'
}
$arquivoPlano = Join-Path $Preparo 'cliente-adaptador-plano.json'
if (Test-Path -LiteralPath $arquivoPlano -PathType Leaf) {
  $plano = Get-Content -LiteralPath $arquivoPlano -Raw -Encoding UTF8 | ConvertFrom-Json
  Write-Host 'Retomando a mesma conta e o mesmo identificador de operacao do plano privado.'
} else {
  $conta = (Read-Host 'Email INSTITUCIONAL da conta que executou diagnosticoIdentidade no Apps Script (nao o Gmail administrador)').Trim().ToLowerInvariant()
  if ($conta -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$' -or $conta.Length -gt 254 -or $conta -match '@(gmail|googlemail)\.com$') {
    throw 'Informe a conta institucional que executa o adaptador.'
  }
  Write-Host ('Conta de execucao a cadastrar: ' + $conta)
  $plano = [PSCustomObject]@{ conta_execucao = $conta; execucao_id = [guid]::NewGuid().ToString() }
  $textoPlano = ConvertTo-Json -InputObject $plano -Compress
  $stream = [IO.File]::Open($arquivoPlano, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
  try {
    $bytes = [Text.Encoding]::UTF8.GetBytes($textoPlano)
    $stream.Write($bytes, 0, $bytes.Length)
  } finally { $stream.Dispose() }
}
if ([string]$plano.execucao_id -cnotmatch '^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$' -or
    [string]$plano.conta_execucao -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$' -or
    [string]$plano.conta_execucao -match '@(gmail|googlemail)\.com$') {
  throw 'Plano privado invalido. Preserve o arquivo para diagnostico.'
}
$segredos = Get-Content -LiteralPath (Join-Path $Preparo 'segredos-worker.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$cliente = [string]$segredos.GOOGLE_CLIENTES
if ($cliente -cnotmatch '^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$') { throw 'ID publico do cliente Web invalido.' }
$modelo = Get-Content -LiteralPath (Join-Path $Preparo 'cliente_adaptador_console_p3.js') -Raw -Encoding UTF8
foreach ($marcador in @('__CLIENTE_JSON__', '__PLANO_JSON__')) {
  if ([regex]::Matches($modelo, $marcador).Count -ne 1) { throw 'Modelo do ensaio divergente.' }
}
$codigo = $modelo.Replace('__CLIENTE_JSON__', (ConvertTo-Json -InputObject $cliente -Compress)).Replace('__PLANO_JSON__', (ConvertTo-Json -InputObject $plano -Compress))
[IO.File]::WriteAllText((Join-Path $Preparo 'cliente-adaptador-console-pronto.js'), $codigo, [Text.UTF8Encoding]::new($false))
Set-Clipboard -Value $codigo
$segredos = $null
Start-Process 'https://gradip-servidores-beta.gradip-usp.workers.dev/'
Write-Host 'Codigo copiado. No portal: Ctrl+Shift+J, Ctrl+V, Enter.'
Write-Host 'No botao Google entre com seu GMAIL ADMINISTRADOR ja admitido.'
Write-Host 'O cadastro sera feito pela API e a sessao sera encerrada no fim.'
Write-Host 'Envie apenas o JSON do painel. Preserve o plano privado para retomar sem duplicar.'
