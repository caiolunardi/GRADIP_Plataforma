param(
  [string] $Preparo = (Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'),
  [string] $ProvaP2 = (Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao')
)
$ErrorActionPreference = 'Stop'
foreach ($arquivo in @('preparo.json', 'admitir_p3.mjs', 'FONTES_ADMISSAO.json', 'conferir_preflight.mjs')) {
  if (-not (Test-Path -LiteralPath (Join-Path $Preparo $arquivo) -PathType Leaf)) { throw "Arquivo necessario ausente: $arquivo" }
}
$nomes = @('GRADIP_P3_EMAIL', 'GRADIP_P3_NOME')
$anteriores = @{}
foreach ($nome in $nomes) { $anteriores[$nome] = [Environment]::GetEnvironmentVariable($nome, 'Process') }
try {
  $plano = Join-Path $Preparo 'admissao-inicial-plano.json'
  if (Test-Path -LiteralPath $plano -PathType Leaf) {
    $dados = Get-Content -LiteralPath $plano -Raw -Encoding UTF8 | ConvertFrom-Json
    $env:GRADIP_P3_EMAIL = $dados.email
    $env:GRADIP_P3_NOME = $dados.nome
    Write-Host 'Retomando o mesmo plano privado, sem gerar outro cadastro.'
  } else {
    $env:GRADIP_P3_EMAIL = (Read-Host 'Seu Gmail para administrador da homologacao (somente @gmail.com)').Trim().ToLowerInvariant()
    $env:GRADIP_P3_NOME = (Read-Host 'Seu nome completo').Trim()
  }
  Write-Host 'Alvo: gradip-homologacao; perfil: gradip-institucional.'
  Write-Host 'Este passo salva backup e marcador e admite seu Gmail com tres perfis administrativos.'
  node --no-warnings (Join-Path $Preparo 'admitir_p3.mjs') $Preparo $ProvaP2
  if ($LASTEXITCODE -ne 0) { throw 'Admissao interrompida. Preserve o pacote e envie somente a mensagem resumida.' }
} finally {
  foreach ($nome in $nomes) { [Environment]::SetEnvironmentVariable($nome, $anteriores[$nome], 'Process') }
}
