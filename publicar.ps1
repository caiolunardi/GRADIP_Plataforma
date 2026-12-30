# Publica os portais do aluno e da equipe a partir de qualquer computador.
#   powershell -ExecutionPolicy Bypass -File .\publicar.ps1            publica
#   powershell -ExecutionPolicy Bypass -File .\publicar.ps1 -Conferir  so confere, nao muda nada
# Precisa de Git, Node 22 ou superior e login na Cloudflare (pedido na 1a vez).
# Ver docs/portal/PUBLICAR.md.
[CmdletBinding()]
param([switch]$Conferir)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Git nao instalado. Rode: winget install Git.Git' }
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node nao instalado. Rode: winget install OpenJS.NodeJS.LTS' }
$versaoNode = & node --version
if ($versaoNode -notmatch '^v([0-9]+)\.' -or [int]$Matches[1] -lt 22) { throw 'Este comando precisa de Node 22 ou superior.' }

Write-Host 'Atualizando o codigo...'
if (& git status --porcelain --untracked-files=no) { throw 'Ha arquivos alterados neste computador que nao estao no GitHub. Nada foi publicado.' }
& git switch --quiet main
if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel ir para o main.' }
& git pull --quiet --ff-only origin main
if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel atualizar o main.' }
& git log --oneline -1

# Dentro do clone: o nome do usuario do Windows pode ter acento e espaco.
$ferramentas = Join-Path $PSScriptRoot '.publicacao\ferramentas'
New-Item -ItemType Directory -Force -Path $ferramentas | Out-Null
$prontas = $false
$pacoteWrangler = Join-Path $ferramentas 'node_modules\wrangler\package.json'
$pacoteVite = Join-Path $ferramentas 'node_modules\vite\package.json'
if ((Test-Path -LiteralPath $pacoteWrangler) -and (Test-Path -LiteralPath $pacoteVite)) {
  $prontas = ((Get-Content -LiteralPath $pacoteWrangler -Raw | ConvertFrom-Json).version -eq '4.162.0') -and ((Get-Content -LiteralPath $pacoteVite -Raw | ConvertFrom-Json).version -eq '7.1.0')
}
if (-not $prontas) {
  Write-Host 'Instalando as ferramentas de publicacao...'
  & npm.cmd install --prefix $ferramentas --no-audit --no-fund --loglevel error 'wrangler@4.162.0' 'vite@7.1.0'
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao instalar as ferramentas de publicacao.' }
}
& node --no-warnings (Join-Path $PSScriptRoot 'laboratorio\pessoas-reais\bibliotecas.mjs')
if ($LASTEXITCODE -eq 3) {
  Write-Host 'Instalando as bibliotecas dos portais...'
  & npm.cmd ci --omit=dev --no-audit --no-fund --loglevel error
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao instalar as bibliotecas dos portais.' }
}
elseif ($LASTEXITCODE -ne 0) { throw 'Falha ao conferir as bibliotecas dos portais.' }

$argumentos = @('--no-warnings', (Join-Path $PSScriptRoot 'scripts\publicar.mjs'), '--ferramentas', $ferramentas)
if ($Conferir) { $argumentos += '--conferir' }
& node @argumentos
if ($LASTEXITCODE -ne 0) { throw 'A publicacao parou. Copie a ultima linha acima e envie ao Claude.' }
