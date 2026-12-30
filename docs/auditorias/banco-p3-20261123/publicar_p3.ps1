param(
  [string] $Preparo = (Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'),
  [string] $ProvaP2 = (Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao')
)
$ErrorActionPreference = 'Stop'
foreach ($arquivo in @('preparo.json', 'publicar_p3.mjs', 'conferir_preflight.mjs')) {
  if (-not (Test-Path -LiteralPath (Join-Path $Preparo $arquivo) -PathType Leaf)) {
    throw "Arquivo necessario ausente no preparo: $arquivo"
  }
}
if (-not (Test-Path -LiteralPath (Join-Path $ProvaP2 'prova.json') -PathType Leaf)) {
  throw 'Use o PC com a prova original do P2.'
}
$nomes = @('GRADIP_P3_GOOGLE', 'GRADIP_P3_ADAPTADOR', 'GRADIP_P3_DOMINIOS')
$anteriores = @{}
foreach ($nome in $nomes) { $anteriores[$nome] = [Environment]::GetEnvironmentVariable($nome, 'Process') }
try {
  if (-not (Test-Path -LiteralPath (Join-Path $Preparo 'segredos-worker.json') -PathType Leaf)) {
    Write-Host 'Cole apenas os IDs de cliente, nunca um token ou chave secreta OAuth.'
    $env:GRADIP_P3_GOOGLE = (Read-Host 'ID do cliente Web do login (Google Cloud pessoal)').Trim()
    $env:GRADIP_P3_ADAPTADOR = (Read-Host 'Valor aud do diagnostico do Apps Script institucional').Trim()
    $dominios = (Read-Host 'Dominios Workspace permitidos, separados por virgula [usp.br]').Trim()
    if (-not $dominios) { $dominios = 'usp.br' }
    $env:GRADIP_P3_DOMINIOS = $dominios
  }
  Write-Host 'Alvo: gradip-banco-homologacao; perfil: gradip-institucional; D1: gradip-homologacao.'
  Write-Host 'Esta execucao publica o Worker com cinco segredos e os dois gatilhos agendados do P3.'
  Write-Host 'A chave de integridade e gerada no PC e preservada no pacote privado.'
  node --no-warnings (Join-Path $Preparo 'publicar_p3.mjs') $Preparo $ProvaP2
  if ($LASTEXITCODE -ne 0) { throw 'A publicacao ou sua conferencia ficou pendente. Preserve o pacote privado e envie somente a mensagem resumida.' }
} finally {
  foreach ($nome in $nomes) { [Environment]::SetEnvironmentVariable($nome, $anteriores[$nome], 'Process') }
}
