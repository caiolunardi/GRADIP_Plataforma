# Compatível com Windows PowerShell 5.1. Somente laboratório local.
[CmdletBinding()]
param(
  [string]$Repositorio = 'D:\Projetos\GRADIP_Plataforma',
  [string]$PastaPrivada = (Join-Path $env:LOCALAPPDATA 'GRADIP\P3-docker')
)
$ErrorActionPreference = 'Stop'
$produto = '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4'
$lab = $PSScriptRoot
$rodada = 'rodada-' + [DateTime]::UtcNow.ToString('yyyyMMddTHHmmssZ') + '-' + [guid]::NewGuid().ToString('N').Substring(0,8)
$run = Join-Path $PastaPrivada $rodada
$fonte = Join-Path $run 'produto'
$saidas = Join-Path $run 'saidas'
$projeto = 'gradip-p3-lab-' + [guid]::NewGuid().ToString('N').Substring(0,8)
$compose = Join-Path $lab 'compose.yaml'
$envFonteAnterior = $env:GRADIP_LAB_SOURCE
$envSaidasAnterior = $env:GRADIP_LAB_REPORTS
$envImagemAnterior = $env:GRADIP_LAB_IMAGE
$imagem = $projeto + ':1'
$hostProva = [ordered]@{ schema=1; projeto=$projeto; produto=$produto; laboratorio=$null; docker_local=$false; imagem_id=$null; base_digest=$null; build_exit=$null; execucao_exit=$null; rede='none'; portas_publicadas=0; credenciais_montadas=$false; producao_tocada=$false; resultado='INTERROMPIDO' }
try {
  foreach ($cmd in @('git','docker')) { if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { throw "Ferramenta ausente: $cmd" } }
  if (-not (Test-Path -LiteralPath $Repositorio -PathType Container)) { throw 'Repositorio local nao encontrado.' }
  $labHead = & git -C $lab rev-parse HEAD
  if ($LASTEXITCODE -ne 0) { throw 'O laboratorio precisa estar em checkout Git.' }
  $hostProva.laboratorio = ($labHead | Select-Object -First 1).Trim()
  $sujo = & git -C $lab status --porcelain --untracked-files=no -- ':(top)laboratorio/p3-docker'
  if ($LASTEXITCODE -ne 0 -or $sujo) { throw 'Laboratorio alterado sem commit; registrar as correcoes em branch propria antes de rodar.' }
  & docker info --format '{{.OSType}}' | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Docker Desktop indisponivel. O Grokbot deve iniciar o Docker e repetir este comando.' }
  $tipo = & docker info --format '{{.OSType}}'
  if ($LASTEXITCODE -ne 0 -or (($tipo -join '').Trim() -ne 'linux')) { throw 'Use o motor de containers Linux do Docker Desktop.' }
  & docker compose version | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Docker Compose v2 indisponivel.' }
  $contexto = & docker context inspect --format '{{.Endpoints.docker.Host}}'
  if ($LASTEXITCODE -ne 0) { throw 'Contexto Docker nao conferido.' }
  $endpoint = ($contexto -join '').Trim()
  if ($env:DOCKER_HOST) { $endpoint = $env:DOCKER_HOST }
  if (-not ($endpoint.StartsWith('npipe:') -or $endpoint.StartsWith('unix:'))) { throw 'Este roteiro exige o Docker local; contexto remoto nao autorizado.' }
  $hostProva.docker_local = $true
  New-Item -ItemType Directory -Path $saidas -Force | Out-Null
  Write-Host 'Criando clone privado e descartavel da revisao original; seu checkout fica preservado...'
  & git -c core.autocrlf=false clone --no-checkout --no-hardlinks -- $Repositorio $fonte
  if ($LASTEXITCODE -ne 0) { throw 'Falha no clone privado.' }
  & git -C $fonte config core.autocrlf false
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao fixar LF.' }
  & git -C $fonte config core.eol lf
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao fixar fim de linha LF.' }
  & git -C $fonte -c core.hooksPath=NUL checkout --detach $produto
  if ($LASTEXITCODE -ne 0) { throw 'Produto original ausente no clone. O Grokbot deve buscar a branch de auditoria no repositorio e repetir em nova rodada.' }
  $env:GRADIP_LAB_SOURCE = $fonte
  $env:GRADIP_LAB_REPORTS = $saidas
  $env:GRADIP_LAB_IMAGE = $imagem
  Write-Host 'Construindo a imagem; dependencias baixam apenas nesta fase...'
  & docker compose -p $projeto -f $compose build --pull ensaio
  $hostProva.build_exit = $LASTEXITCODE
  if ($LASTEXITCODE -ne 0) { throw 'Build interrompido. Corrigir o ambiente/harness e preservar esta rodada.' }
  $imageId = & docker image inspect $imagem --format '{{.Id}}'
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao identificar a imagem.' }
  $hostProva.imagem_id = ($imageId -join '').Trim()
  $base = & docker image inspect 'mcr.microsoft.com/playwright:v1.57.0-noble' --format '{{json .RepoDigests}}'
  if ($LASTEXITCODE -eq 0) { $hostProva.base_digest = ($base -join '').Trim() }
  & docker compose -p $projeto -f $compose config --format json | Set-Content -LiteralPath (Join-Path $run 'compose-resolvido.privado.json') -Encoding UTF8
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao conferir o Compose resolvido.' }
  $cfg = Get-Content -LiteralPath (Join-Path $run 'compose-resolvido.privado.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($cfg.services.ensaio.network_mode -ne 'none' -or $cfg.services.ensaio.ports -or $cfg.services.ensaio.privileged) { throw 'Isolamento do Compose divergente.' }
  if (@($cfg.services.ensaio.volumes).Count -ne 2) { throw 'Montagens inesperadas no Compose.' }
  foreach ($v in $cfg.services.ensaio.volumes) {
    if ($v.target -notin @('/input/product','/reports')) { throw 'Montagem nao autorizada.' }
    if ($v.target -eq '/input/product' -and -not $v.read_only) { throw 'Produto precisa estar somente leitura.' }
  }
  Write-Host 'Executando todas as baterias locais; sem rede e sem credenciais...'
  & docker compose -p $projeto -f $compose run --rm --no-deps ensaio
  $hostProva.execucao_exit = $LASTEXITCODE
  if ($LASTEXITCODE -ne 0) { throw 'Laboratorio falhou; o Grokbot deve analisar os logs privados e enviar summary.json, sem repetir provas remotas.' }
  $summary = Get-Content -LiteralPath (Join-Path $saidas 'summary.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($summary.laboratorio_p3 -ne 'PASS' -or -not $summary.docker_validado_nesta_execucao) { throw 'Resultado incompleto ou fora do Docker.' }
  $hostProva.resultado = 'PASS_LOCAL'
  Write-Host 'Laboratorio local concluido. P3 remota continua conforme a matriz; nada foi implantado.'
}
catch {
  Write-Host ('Interrompido: ' + $_.Exception.Message)
  $hostProva.resultado = 'INTERROMPIDO'
}
finally {
  # Sem docker system prune, sem apagar volumes/imagens de outros projetos.
  # --rm remove apenas o container desta execução. Resultados ficam privados.
  if (Test-Path -LiteralPath $saidas) {
    $hostProva | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $saidas 'host.json') -Encoding UTF8
  }
  $env:GRADIP_LAB_SOURCE = $envFonteAnterior
  $env:GRADIP_LAB_REPORTS = $envSaidasAnterior
  $env:GRADIP_LAB_IMAGE = $envImagemAnterior
}
$hostProva | ConvertTo-Json -Depth 8 -Compress
Write-Host ('Saidas privadas: ' + $saidas)
if ($hostProva.resultado -ne 'PASS_LOCAL') { throw 'Rodada interrompida. O Grokbot deve resolver ou relatar o bloqueio, sem pedir que o responsavel depure comandos.' }
