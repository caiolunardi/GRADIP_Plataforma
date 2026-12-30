# Opcional, executado no HOST pelo Grokbot depois do laboratório.
# Somente leitura do D1 de homologação; nenhuma operação Google.
[CmdletBinding()]
param(
  [string]$Preparo = (Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'),
  [string]$ProvaP2 = (Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao'),
  [Parameter(Mandatory=$true)][string]$Saidas
)
$ErrorActionPreference = 'Stop'
$repoLab = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$programa = Join-Path $repoLab 'docs\auditorias\banco-p3-20261123\semear_retomada_p3.mjs'
foreach ($p in @($Preparo,$ProvaP2,$programa,(Join-Path $Preparo 'retomada-plano.json'))) {
  if (-not (Test-Path -LiteralPath $p)) { throw 'Plano ou fonte anterior ausente; registrar pendencia, sem gerar outra carga.' }
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node ausente no host.' }
New-Item -ItemType Directory -Path $Saidas -Force | Out-Null
$log = Join-Path $Saidas 'h43-leitura.privado.log'
if (Test-Path -LiteralPath $log) { throw 'Use uma pasta nova de saidas.' }
$retorno = & node --no-warnings $programa $Preparo $ProvaP2 --conferir 2>&1
$codigo = $LASTEXITCODE
$retorno | Set-Content -LiteralPath $log -Encoding UTF8
$linhas = @($retorno | ForEach-Object { $_.ToString() } | Where-Object { $_.StartsWith('{') -and $_.Contains('conferencia_retomada_p3') })
if ($codigo -ne 0 -or $linhas.Count -ne 1) { throw 'Conferencia H43 interrompida; preservar log privado. Nao refazer a carga.' }
$r = $linhas[0] | ConvertFrom-Json
if (-not $r.somente_leitura -or $r.banco -ne 'gradip-homologacao' -or $r.revisao -ne '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4' -or $r.operacoes_google -ne 0) { throw 'Alcance ou destino divergente.' }
$r | ConvertTo-Json -Depth 15 | Set-Content -LiteralPath (Join-Path $Saidas 'h43.json') -Encoding UTF8
$r | ConvertTo-Json -Depth 15 -Compress
if ($r.H43 -eq 'OK') { Write-Host 'H43 com provas D1 completas: encaminhar junto da prova Drive anterior para revisao.' }
else { Write-Host 'Rotina diaria ainda nao comprovada. Registrar pendencia e seguir as tarefas independentes.' }
