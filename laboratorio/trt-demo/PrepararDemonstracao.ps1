param(
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revisao,
  [string]$Repositorio='D:\Projetos\GRADIP_Plataforma',
  [string]$ProvaP2=(Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao\prova.json')
)
$ErrorActionPreference='Stop'
$raizDemo=Join-Path $env:LOCALAPPDATA 'GRADIP\Congregacao-20261130'
$codigo=Join-Path $raizDemo ('codigo-'+$Revisao.Substring(0,12))
$ferramentas=Join-Path $raizDemo 'ferramentas'
$operacao=Join-Path $raizDemo 'operacao-beta-privada'
if(-not(Test-Path -LiteralPath $ProvaP2)){throw 'Prova institucional P2 nao encontrada. Localize a prova existente; nao recrie a homologacao.'}
$versaoNode=(& node -p 'process.versions.node')
if($LASTEXITCODE -ne 0 -or [int]($versaoNode.Split('.')[0]) -lt 22){throw 'Use o Node 22 ou superior existente neste PC.'}
& git -C $Repositorio fetch origin refs/heads/feat/demo-congregacao-20261130
if($LASTEXITCODE -ne 0){throw 'Falha ao buscar a demonstracao.'}
New-Item -ItemType Directory -Path $raizDemo -Force | Out-Null
if(-not(Test-Path -LiteralPath $codigo)){
  & git -C $Repositorio worktree add --detach $codigo $Revisao
  if($LASTEXITCODE -ne 0){throw 'Falha ao criar checkout isolado.'}
}
$atual=(& git -C $codigo rev-parse HEAD).Trim()
if($atual -ne $Revisao){throw 'Revisao do checkout diverge da revisao solicitada.'}
$alteracoes=(& git -C $codigo status --porcelain)
if($LASTEXITCODE -ne 0 -or $alteracoes){throw 'O checkout isolado tem alteracoes locais. Preserve e confira antes da publicacao.'}
New-Item -ItemType Directory -Path $ferramentas -Force | Out-Null
& npm install --prefix $ferramentas --no-audit --no-fund --save-exact vite@7.1.0 wrangler@4.162.0
if($LASTEXITCODE -ne 0){throw 'Dependencias da demonstracao nao foram instaladas.'}
& node (Join-Path $codigo 'laboratorio\trt-demo\publicar.mjs') --executar --saida $operacao --ferramentas $ferramentas --prova-p2 $ProvaP2
if($LASTEXITCODE -ne 0){throw 'Publicacao interrompida. Preserve a pasta privada e envie somente o resumo sanitizado.'}
Write-Host 'Acesso preparado em ACESSO_PRIVADO.txt na pasta privada da operacao. Nao publique esse arquivo no Git.'
