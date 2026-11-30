<#
.SYNOPSIS
  Prova remota do pacote P1 do banco da GRADIP Plataforma (docs/banco/ensaios/P1_REMOTO.md).

.DESCRIPTION
  Roda, em ordem, as etapas da prova num D1 DESCARTÁVEL, só com dados fictícios:
    preparar, preflight, criar, migracoes, binding, controles, medicoes, recuperacao
  e, só quando pedidas por -Etapas, limpeza (excluir o banco) e worker (Worker temporário de CPU).
  Cada etapa é um processo Node (etapa.mjs) que chama o Wrangler 4.162.0 por lista de argumentos.
  Antes de aplicar, de abrir a sessão remota, de restaurar e de excluir, o roteiro para e pede que o
  responsável digite o nome do banco e o começo do ID (ou a palavra indicada). Nada roda sem isso.

  -Modo Local testa o roteiro inteiro no D1 local do Wrangler, sem conta (é o que o autor e o
  revisor rodam). -Modo Remoto é para o responsável, depois da auditoria, do G0 e da autorização
  própria da parte remota (D-040).

  Compatível com o Windows PowerShell 5.1 e com o PowerShell 7. Requer Node.js 22.13 ou mais novo,
  git e tar no PATH.

.EXAMPLE
  # Teste do roteiro, sem conta (o -Automatico confirma as paradas sozinho e só vale no modo local):
  .\prova_remota.ps1 -Modo Local -Trabalho C:\ensaio\p1-teste -Instalar -Automatico

.EXAMPLE
  # Prova remota (o responsável, com o Wrangler já autenticado e a conta fixada):
  $env:CLOUDFLARE_ACCOUNT_ID = '<Account ID da conta institucional>'
  .\prova_remota.ps1 -Modo Remoto -Trabalho C:\ensaio\p1-remoto -Instalar -ContaEsperada $env:CLOUDFLARE_ACCOUNT_ID -G0 '<registro do G0>'
  # Depois de copiar as evidências, a limpeza, separada:
  .\prova_remota.ps1 -Modo Remoto -Trabalho C:\ensaio\p1-remoto -ContaEsperada $env:CLOUDFLARE_ACCOUNT_ID -G0 '<registro do G0>' -Etapas limpeza
#>
[CmdletBinding()]
param(
  [ValidateSet('Local', 'Remoto')] [string] $Modo = 'Local',
  [Parameter(Mandatory = $true)] [string] $Trabalho,
  [string] $Saidas,
  [string] $Ferramentas,
  [switch] $Instalar,
  [string] $ContaEsperada,
  [string] $G0,
  [string] $NomeBanco = 'gradip-ensaio-p1-descartavel',
  [string] $IdBanco,
  [string] $Localizacao,
  [ValidateSet('A', 'B')] [string] $Forma = 'A',
  [string[]] $Etapas = @('preparar', 'preflight', 'criar', 'migracoes', 'binding', 'controles', 'medicoes', 'recuperacao'),
  [int] $Repeticoes = 20,
  [int] $LinhasRelogio = 20000,
  [string] $Volumes,
  [switch] $AutorizarWorker,
  [int] $PausaWorker = 0,
  [switch] $Automatico
)
Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'
$WRANGLER_VERSAO = '4.162.0'
$ORDEM = @('preparar', 'preflight', 'criar', 'migracoes', 'binding', 'controles', 'medicoes', 'recuperacao', 'worker', 'limpeza')
$Utf8SemBom = New-Object System.Text.UTF8Encoding $false
# As etapas escrevem UTF-8; sem isto, o Windows PowerShell 5.1 mostra os acentos trocados.
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

function Escrever([string] $texto, [string] $cor = 'Gray') { Write-Host $texto -ForegroundColor $cor }
function Parar([string] $motivo, [int] $codigo = 3) {
  Escrever "PARADA: $motivo" 'Red'
  try { Stop-Transcript | Out-Null } catch { }
  exit $codigo
}
# Parada: mostra o que vai acontecer e exige que se digite exatamente o texto pedido.
function Confirmar([string] $titulo, [string[]] $linhas, [string] $esperado) {
  Escrever ''
  Escrever "==== PARADA: $titulo ====" 'Yellow'
  foreach ($l in $linhas) { Escrever "  $l" 'Yellow' }
  if ($Automatico) { Escrever "  (modo local, -Automatico: confirmado sozinho com '$esperado')" 'DarkGray'; return }
  $resposta = Read-Host "  Para continuar, digite exatamente: $esperado"
  if ($resposta -cne $esperado) { Parar "confirmação não conferiu em '$titulo'; nada foi feito nesta parada" }
}

# ---- Pastas, transcrição e checagens do ambiente ----
if ($Automatico -and $Modo -ne 'Local') { Parar '-Automatico só vale no modo local' 2 }
$Trabalho = [IO.Path]::GetFullPath($Trabalho)
if (-not $Saidas) { $Saidas = Join-Path $Trabalho 'saidas' }
$Saidas = [IO.Path]::GetFullPath($Saidas)
if (-not $Ferramentas) { $Ferramentas = Join-Path $Trabalho 'ferramentas' }
$Ferramentas = [IO.Path]::GetFullPath($Ferramentas)
New-Item -ItemType Directory -Force -Path $Trabalho, $Saidas | Out-Null
$Aqui = $PSScriptRoot
$Repo = (& git -C $Aqui rev-parse --show-toplevel).Trim()
if (-not $Repo) { Parar 'não achei o repositório do roteiro (git rev-parse)' 2 }
$RepoCheio = [IO.Path]::GetFullPath($Repo).TrimEnd('\', '/')
if ($Trabalho -eq $RepoCheio -or $Trabalho.StartsWith($RepoCheio + [IO.Path]::DirectorySeparatorChar) -or $Saidas.StartsWith($RepoCheio + [IO.Path]::DirectorySeparatorChar)) { Parar 'a pasta de trabalho e a de saídas têm de ficar fora do repositório' 2 }
Start-Transcript -Path (Join-Path $Trabalho ("transcricao-{0}.txt" -f (Get-Date -Format 'yyyyMMdd-HHmmss'))) | Out-Null
Escrever "Prova remota do P1 - modo $Modo - etapas: $($Etapas -join ', ')" 'Cyan'
Escrever "Trabalho: $Trabalho"
Escrever "Saídas:   $Saidas"

$nodeVersao = (& node --version).Trim()
if ($nodeVersao -notmatch '^v(\d+)\.(\d+)') { Parar "Node.js não encontrado no PATH" 2 }
if ([int]$Matches[1] -lt 22 -or ([int]$Matches[1] -eq 22 -and [int]$Matches[2] -lt 13)) { Parar "Node.js $nodeVersao; é preciso 22.13 ou mais novo" 2 }
foreach ($cmd in @('git', 'tar')) { if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { Parar "$cmd não está no PATH" 2 } }
# -Etapas a,b pela linha de comando (powershell -File) chega como um texto só: separa nas vírgulas.
$Etapas = @($Etapas | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim() } | Where-Object { $_ })
$desconhecidas = @($Etapas | Where-Object { $ORDEM -notcontains $_ })
if ($desconhecidas.Count -gt 0) { Parar "etapa desconhecida: $($desconhecidas -join ', ')" 2 }
$Etapas = @($ORDEM | Where-Object { $Etapas -contains $_ })
if ($Etapas -contains 'worker' -and -not $AutorizarWorker) { Parar 'a etapa worker publica um Worker temporário: só com -AutorizarWorker (autorização própria)' 2 }

# ---- Parada 0: G0 e autorização da parte remota ----
if ($Modo -eq 'Remoto') {
  if (-not $G0) { Parar 'falta -G0: o registro do G0 (ciência da chefia e regras da conta) exigido pelo PLANO_IMPLEMENTACAO, seção 11, antes do primeiro recurso remoto' 2 }
  if (-not $ContaEsperada) { Parar 'falta -ContaEsperada (o Account ID da conta institucional)' 2 }
  Confirmar 'G0 e autorização da parte remota' @(
    "Registro do G0 informado: $G0",
    'A parte remota do P1 cria um D1 descartável na conta institucional, só com dados fictícios (D-040).',
    "Banco proposto: $NomeBanco. Forma do DDL: $Forma.",
    'Recurso adicional na etapa binding e medicoes: sessão remota do Wrangler (Worker de proxy temporário que ele cria e encerra).'
  ) 'AUTORIZADO'
}

# ---- Ferramentas: o Wrangler na versão testada, fora do repositório ----
$wranglerPkg = Join-Path $Ferramentas 'node_modules\wrangler\package.json'
if (-not (Test-Path $wranglerPkg) -and $Instalar) {
  New-Item -ItemType Directory -Force -Path $Ferramentas | Out-Null
  [IO.File]::WriteAllText((Join-Path $Ferramentas 'package.json'), '{"name":"ensaio-p1-ferramentas","private":true}', $Utf8SemBom)
  Escrever "Instalando wrangler@$WRANGLER_VERSAO em $Ferramentas ..."
  Push-Location $Ferramentas
  try { & npm install --no-save --no-audit --no-fund --loglevel=error "wrangler@$WRANGLER_VERSAO" | Out-Host } finally { Pop-Location }
  if ($LASTEXITCODE -ne 0) { Parar 'npm install falhou' 2 }
}
if (-not (Test-Path $wranglerPkg)) { Parar "wrangler não está em $Ferramentas (use -Instalar ou -Ferramentas)" 2 }
$versaoInstalada = (Get-Content -Raw -Encoding UTF8 -Path $wranglerPkg | ConvertFrom-Json).version
if ($versaoInstalada -ne $WRANGLER_VERSAO) { Parar "wrangler $versaoInstalada em $Ferramentas; esperado $WRANGLER_VERSAO" 2 }

# ---- Arquivo da prova (fora do repositório; o ID do banco e a conta só ficam aqui) ----
$arquivoProva = Join-Path $Trabalho 'prova.json'
$prova = [ordered]@{}
if (Test-Path $arquivoProva) { $lido = Get-Content -Raw -Encoding UTF8 -Path $arquivoProva | ConvertFrom-Json; foreach ($p in $lido.PSObject.Properties) { $prova[$p.Name] = $p.Value } }
$prova['modo'] = $Modo.ToLower(); $prova['trabalho'] = $Trabalho; $prova['saidas'] = $Saidas; $prova['ferramentas'] = $Ferramentas
$prova['repositorio'] = $Repo; $prova['nome'] = $NomeBanco; $prova['forma'] = $Forma; $prova['repeticoes'] = $Repeticoes; $prova['linhas_relogio'] = $LinhasRelogio
if ($ContaEsperada) { $prova['conta_esperada'] = $ContaEsperada }
if ($IdBanco) { $prova['id'] = $IdBanco }
if ($Localizacao) { $prova['localizacao'] = $Localizacao }
if ($Volumes) { $prova['volumes'] = [IO.Path]::GetFullPath($Volumes) }
[IO.File]::WriteAllText($arquivoProva, ($prova | ConvertTo-Json -Depth 5), $Utf8SemBom)
function LerProva { return (Get-Content -Raw -Encoding UTF8 -Path $arquivoProva | ConvertFrom-Json) }
function IdAtual { $p = LerProva; if ($p.PSObject.Properties.Name -contains 'id') { return [string]$p.id } return '' }
function Prefixo([string] $id) { if ($id.Length -ge 8) { return $id.Substring(0, 8) } return $id }

# ---- Etapas ----
$etapaJs = Join-Path $Aqui 'etapa.mjs'
foreach ($e in $Etapas) {
  $id = IdAtual
  switch ($e) {
    'criar' {
      if ($Modo -eq 'Remoto' -and -not $id) {
        $local = 'padrão da Cloudflare'; if ($Localizacao) { $local = $Localizacao }
        Confirmar 'criar o D1 descartável' @("Conta: $ContaEsperada", "Nome: $NomeBanco", "Localização: $local", 'O banco recebe só dados fictícios e é excluído na etapa limpeza.') "CRIAR $NomeBanco"
      }
    }
    'migracoes' {
      $idMostrado = $id; if ($Modo -eq 'Local') { $idMostrado = "$id (fictício, D1 local)" }
      Confirmar 'aplicar as migrations de ensaio' @("Banco: $NomeBanco", "ID: $idMostrado", "Forma do DDL: $Forma (18 arquivos da proposta)") "$NomeBanco $(Prefixo $id)"
    }
    'binding' {
      if ($Modo -eq 'Remoto') { Confirmar 'abrir a sessão remota do Wrangler (recurso adicional)' @('getPlatformProxy com "remote": true no binding: o Wrangler cria um Worker de proxy temporário e o encerra no fim de cada processo.', "Banco: $NomeBanco ($(Prefixo $id)...). Cota prevista desta etapa: cerca de 1,2 milhão de linhas lidas e 35 mil escritas (medido no modo local).") 'SESSAO' }
    }
    'controles' { Confirmar 'carregar dados fictícios e aplicar as migrations de controle (0041 a 0050)' @("Banco: $NomeBanco", "ID: $id") "$NomeBanco $(Prefixo $id)" }
    'recuperacao' {
      $acao = 'selar os eventos de ensaio, exportar e conferir a cópia (o Time Travel não existe no modo local)'
      if ($Modo -eq 'Remoto') { $acao = 'selar, marcar o ponto, fazer uma mudança e RESTAURAR o banco ao ponto pelo Time Travel (destrutivo, no próprio banco)' }
      Confirmar 'recuperação' @("Banco: $NomeBanco", "ID: $id", $acao, 'Antes de restaurar, a etapa confere que a mudança de controle existe e reconfirma a conta, o nome e o UUID; se algo não conferir, ela para sem restaurar.') "RESTAURAR $NomeBanco $(Prefixo $id)"
    }
    'worker' { Confirmar 'publicar o Worker temporário de medição (recurso adicional)' @('Nome aleatório gradip-ensaio-p1-medicao-xxxxxx em workers.dev, ligado só a este D1, com chave aleatória; apagado no fim da etapa.', "Banco: $NomeBanco ($(Prefixo $id)...)") 'WORKER' }
    'limpeza' {
      $o = 'apagar a pasta de estado do D1 local'; if ($Modo -eq 'Remoto') { $o = 'EXCLUIR o D1 descartável (wrangler d1 delete). Copie antes as evidências da pasta de saídas.' }
      Confirmar 'limpeza' @("Banco: $NomeBanco", "ID: $id", $o, 'Antes de excluir, a etapa reconfirma a conta, o nome e o UUID; depois, exige uma nova listagem válida sem o banco.') "EXCLUIR $NomeBanco $id"
    }
  }
  Escrever ''
  Escrever "---- etapa $e ----" 'Cyan'
  $env:ENSAIO_WORKER_PAUSA_S = [string]$PausaWorker
  & node --no-warnings $etapaJs $e $arquivoProva | Out-Host
  $codigo = $LASTEXITCODE
  if ($codigo -eq 3) { Parar "a etapa $e parou (motivo na última linha de $Saidas e acima). Nada mais foi feito." }
  if ($codigo -ne 0) { Parar "a etapa $e falhou com código $codigo" 1 }
  if ($e -eq 'preflight' -and $Modo -eq 'Remoto') {
    Confirmar 'conferir a conta' @("Conta esperada: $ContaEsperada", 'Confira acima a linha "Contas visíveis" do wrangler whoami.') ($ContaEsperada.Substring($ContaEsperada.Length - 6))
  }
  if ($e -eq 'criar') { Escrever "Banco da prova: $NomeBanco ($(IdAtual))" 'Green' }
}

# ---- Matriz de evidências e somas ----
$opcionais = @($Etapas | Where-Object { @('worker', 'limpeza') -contains $_ }) -join ','
$matriz = Join-Path $Saidas 'matriz_remota.jsonl'
$linhasMatriz = & node (Join-Path $Aqui 'matriz_remota.mjs') $Saidas $opcionais
$codigoMatriz = $LASTEXITCODE
[IO.File]::WriteAllText($matriz, (($linhasMatriz -join "`n") + "`n"), $Utf8SemBom)
$somas = foreach ($f in (Get-ChildItem -Path $Saidas -Recurse -File | Where-Object { $_.Name -ne 'SHA256SUMS' } | Sort-Object FullName)) {
  $rel = $f.FullName.Substring($Saidas.Length + 1).Replace('\', '/')
  '{0}  {1}' -f (Get-FileHash -Algorithm SHA256 -Path $f.FullName).Hash.ToLower(), $rel
}
[IO.File]::WriteAllText((Join-Path $Saidas 'SHA256SUMS'), (($somas -join "`n") + "`n"), $Utf8SemBom)
Escrever ''
Escrever ($linhasMatriz | Select-Object -Last 1) 'Cyan'
if ($codigoMatriz -ne 0) { Escrever 'Algum item da matriz falhou (ok = false acima). Copie as saídas mesmo assim.' 'Red' }
Escrever "Copie de volta a pasta $Saidas inteira (sem identificadores: o ID do banco e a conta saem como <id-do-banco> e <conta>)." 'Green'
try { Stop-Transcript | Out-Null } catch { }
exit $codigoMatriz
