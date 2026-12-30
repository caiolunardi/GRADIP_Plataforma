param(
  [string] $Preparo = (Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'),
  [string] $ProvaP2 = (Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao')
)
$ErrorActionPreference = 'Stop'
$anterior = [Environment]::GetEnvironmentVariable('GRADIP_P3_PASTA_PAI', 'Process')
try {
  $arquivoPlano = Join-Path $Preparo 'tarefa-pasta-plano.json'
  if (Test-Path -LiteralPath $arquivoPlano -PathType Leaf) {
    $plano = Get-Content -LiteralPath $arquivoPlano -Raw -Encoding UTF8 | ConvertFrom-Json
    $env:GRADIP_P3_PASTA_PAI = [string]$plano.pai
    Write-Host 'Retomando a mesma tarefa do plano privado, sem criar outra.'
  } else {
    Write-Host 'No Apps Script de homologacao: Configuracoes do projeto > Propriedades do script.'
    $env:GRADIP_P3_PASTA_PAI = (Read-Host 'Cole somente o valor de PASTA_RECEBIDOS_ID da HOMOLOGACAO (nao a URL)').Trim()
  }
  Write-Host 'Alvo: gradip-homologacao; perfil: gradip-institucional.'
  Write-Host 'Salva backup/marcador e carrega uma tarefa sintetica DRIVE.PASTA.CRIAR com auditoria.'
  Write-Host 'O proximo ciclo manual criara uma pasta vazia de teste dentro dessa pasta de recebidos.'
  node --no-warnings (Join-Path $Preparo 'semear_tarefa_pasta.mjs') $Preparo $ProvaP2
  if ($LASTEXITCODE -ne 0) { throw 'Carga interrompida; preserve o plano e envie somente o JSON resumido.' }
} finally {
  [Environment]::SetEnvironmentVariable('GRADIP_P3_PASTA_PAI', $anterior, 'Process')
}
