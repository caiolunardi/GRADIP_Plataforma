[CmdletBinding()]
param([string]$Arquivo, [switch]$Plano, [switch]$AtualizarPortal, [switch]$AtualizarPortais, [switch]$AtualizarFormularios, [string]$HistoricoTrt, [string]$HistoricoHab, [string]$HistoricoExc, [string]$HistoricoTrp, [string]$Disciplinas, [string]$Regras, [switch]$AbaHistorica, [ValidateSet('','Pendente','Concluido')][string]$SemSituacao = '')
$ErrorActionPreference = 'Stop'
$modoAtualizacaoGradip = $AtualizarPortal -or $AtualizarPortais -or $AtualizarFormularios -or [bool]$HistoricoTrt -or [bool]$HistoricoHab -or [bool]$HistoricoExc -or [bool]$HistoricoTrp -or [bool]$Disciplinas -or [bool]$Regras
$raizCodigo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$operacaoGradip = Join-Path $env:LOCALAPPDATA 'GRADIP\Pessoas-reais'
$dadosGradip = Join-Path $operacaoGradip 'dados-20261129'
$ferramentasGradip = Join-Path $operacaoGradip 'ferramentas'
if (-not $modoAtualizacaoGradip) {
if (-not $Arquivo) {
  $downloadsGradip = Join-Path ([Environment]::GetFolderPath('UserProfile')) 'Downloads'
  $candidatoGradip = Get-ChildItem -LiteralPath $downloadsGradip -Filter 'GRADIP-importacao-pessoas-reais*.zip' -File -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if ($candidatoGradip) { $Arquivo = $candidatoGradip.FullName }
}
if (-not $Arquivo) {
  Add-Type -AssemblyName System.Windows.Forms
  $seletorGradip = New-Object System.Windows.Forms.OpenFileDialog
  $seletorGradip.Title = 'Selecione GRADIP-importacao-pessoas-reais.zip'
  $seletorGradip.Filter = 'Pacote privado GRADIP (*.zip)|*.zip'
  if ($seletorGradip.ShowDialog() -ne 'OK') { throw 'Selecione o pacote privado para continuar a importacao.' }
  $Arquivo = $seletorGradip.FileName
}
if (-not (Test-Path -LiteralPath $Arquivo -PathType Leaf)) { throw 'Pacote privado nao localizado.' }
}
# Conferir a versao sem JavaScript inline: o PowerShell 5.1 remove aspas
# internas ao repassar argumentos para executaveis nativos.
$versaoNodeGradip = & node --version
if ($LASTEXITCODE -ne 0 -or $versaoNodeGradip -notmatch '^v[0-9]+\.[0-9]+\.[0-9]+$') {
  throw 'Nao foi possivel consultar a versao do Node.'
}
if ([version]($versaoNodeGradip.Substring(1)) -lt [version]'22.0.0') {
  throw 'Este roteiro precisa de Node 22 ou superior.'
}
New-Item -ItemType Directory -Force -Path $operacaoGradip,$dadosGradip,$ferramentasGradip | Out-Null
if (-not $modoAtualizacaoGradip) {
Expand-Archive -LiteralPath $Arquivo -DestinationPath $dadosGradip -Force
$manifestoGradip = Get-Content -LiteralPath (Join-Path $dadosGradip 'manifesto-privado.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$hashGradip = (Get-FileHash -LiteralPath (Join-Path $dadosGradip 'pessoas-reais-privado.json') -Algorithm SHA256).Hash.ToLowerInvariant()
if ($manifestoGradip.sha256 -ne $hashGradip) { throw 'O pacote privado nao confere com seu manifesto.' }
}
$cliGradip = Join-Path $ferramentasGradip 'node_modules\wrangler\package.json'
$viteGradip = Join-Path $ferramentasGradip 'node_modules\vite\package.json'
if (-not (Test-Path -LiteralPath $cliGradip) -or -not (Test-Path -LiteralPath $viteGradip) -or ((Get-Content -LiteralPath $cliGradip -Raw | ConvertFrom-Json).version -ne '4.162.0') -or ((Get-Content -LiteralPath $viteGradip -Raw | ConvertFrom-Json).version -ne '7.1.0')) {
  Write-Host 'Preparando ferramentas fixadas fora do repositorio...'
  & npm.cmd install --prefix $ferramentasGradip --no-audit --no-fund --loglevel error 'wrangler@4.162.0' 'vite@7.1.0'
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao preparar as ferramentas.' }
}
# Bibliotecas que entram nos portais (OCR e leitor de PDF da Estrutura
# Curricular), nas versoes do package-lock.json do repositorio. So as de
# execucao: vite e wrangler continuam na pasta de ferramentas acima.
& node --no-warnings (Join-Path $PSScriptRoot 'bibliotecas.mjs')
if ($LASTEXITCODE -eq 3) {
  Write-Host 'Instalando as bibliotecas dos portais fixadas no package-lock.json...'
  Push-Location -LiteralPath $raizCodigo
  try { & npm.cmd ci --omit=dev --no-audit --no-fund --loglevel error; $codigoNpmGradip = $LASTEXITCODE }
  finally { Pop-Location }
  if ($codigoNpmGradip -ne 0) { throw 'Falha ao instalar as bibliotecas dos portais.' }
}
elseif ($LASTEXITCODE -ne 0) { throw 'Falha ao conferir as bibliotecas dos portais.' }
$argumentosGradip = @('--no-warnings',(Join-Path $PSScriptRoot 'operacao.mjs'),'--dados',$dadosGradip,'--ferramentas',$ferramentasGradip)
if ($HistoricoTrt) {
  if (-not (Test-Path -LiteralPath $HistoricoTrt -PathType Leaf)) { throw 'CSV do historico nao localizado.' }
  $argumentosGradip += @('--historico-trt',(Resolve-Path -LiteralPath $HistoricoTrt).Path)
}
elseif ($HistoricoHab) {
  if (-not (Test-Path -LiteralPath $HistoricoHab -PathType Leaf)) { throw 'CSV do historico nao localizado.' }
  $argumentosGradip += @('--historico-hab',(Resolve-Path -LiteralPath $HistoricoHab).Path)
  if ($AbaHistorica) { $argumentosGradip += '--aba-2021-2022' }
  if ($SemSituacao -eq 'Pendente') { $argumentosGradip += '--sem-situacao-pendente' }
  elseif ($SemSituacao -eq 'Concluido') { $argumentosGradip += '--sem-situacao-concluido' }
}
elseif ($HistoricoExc) {
  if (-not (Test-Path -LiteralPath $HistoricoExc -PathType Leaf)) { throw 'CSV do historico nao localizado.' }
  $argumentosGradip += @('--historico-exc',(Resolve-Path -LiteralPath $HistoricoExc).Path)
}
elseif ($HistoricoTrp) {
  if (-not (Test-Path -LiteralPath $HistoricoTrp -PathType Leaf)) { throw 'CSV do historico nao localizado.' }
  $argumentosGradip += @('--historico-trp',(Resolve-Path -LiteralPath $HistoricoTrp).Path)
}
elseif ($Disciplinas) {
  if (-not (Test-Path -LiteralPath $Disciplinas -PathType Leaf)) { throw 'Arquivo das disciplinas (.xlsx ou .csv) nao localizado.' }
  $argumentosGradip += @('--disciplinas',(Resolve-Path -LiteralPath $Disciplinas).Path)
}
elseif ($Regras) {
  if (-not (Test-Path -LiteralPath $Regras -PathType Leaf)) { throw 'Arquivo das regras curriculares (.xlsx) nao localizado.' }
  $argumentosGradip += @('--regras',(Resolve-Path -LiteralPath $Regras).Path)
}
elseif ($AtualizarFormularios) { $argumentosGradip += '--atualizar-formularios' }
elseif ($AtualizarPortais) { $argumentosGradip += '--atualizar-portais' }
elseif ($AtualizarPortal) { $argumentosGradip += '--atualizar-portal' }
if (-not $Plano) { $argumentosGradip += '--executar' }
& node @argumentosGradip
if ($LASTEXITCODE -ne 0) { throw 'Operacao interrompida. Preserve o preparo e envie somente o JSON final.' }
