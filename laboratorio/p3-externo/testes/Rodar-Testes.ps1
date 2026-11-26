# Testes locais dos drivers B1/B4/B5 no conteiner do laboratorio, SEM REDE.
# Nao monta %LOCALAPPDATA%, perfil de navegador, credenciais nem o socket do
# Docker. Produto e laboratorio entram somente leitura; /work e /tmp sao tmpfs.
#   .\Rodar-Testes.ps1 -Laboratorio <clone do lab> -Produto <clone limpo 5c8376c> -Saida <pasta privada fora do Git>
param(
  [Parameter(Mandatory)] [string] $Laboratorio,
  [Parameter(Mandatory)] [string] $Produto,
  [Parameter(Mandatory)] [string] $Saida,
  [string] $Imagem = 'gradip-p3-lab-a9358885:1'
)
$ErrorActionPreference = 'Stop'
$Laboratorio = (Resolve-Path $Laboratorio).Path
$Produto = (Resolve-Path $Produto).Path
New-Item -ItemType Directory -Force -Path $Saida | Out-Null
$Saida = (Resolve-Path $Saida).Path
if ((git -C $Produto rev-parse HEAD) -ne '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4') { throw 'PRODUTO_DIVERGENTE' }
if (git -C $Produto status --porcelain --untracked-files=no) { throw 'PRODUTO_SUJO' }
$script = @'
set -eu
cp -a /produto-git /work/produto
cd /lab/laboratorio/p3-externo
node --version
node --test --test-concurrency=1 --test-reporter=spec --test-reporter-destination=stdout --test-reporter=junit --test-reporter-destination=/saida/junit.xml testes/*.test.mjs
'@
# CRLF do checkout Windows quebrava `set -eu` dentro do /bin/sh (`Illegal option -`).
$script = ($script -replace "`r`n", "`n") -replace "`r", "`n"
$ErrorActionPreference = 'Continue'
docker run --rm --network none --read-only `
  --tmpfs /work:rw,exec,size=1g,mode=1777 --tmpfs /tmp:rw,exec,size=1g,mode=1777 `
  -v "${Laboratorio}:/lab:ro" -v "${Produto}:/produto-git:ro" -v "${Saida}:/saida:rw" `
  -e GRADIP_PRODUTO=/work/produto -e GRADIP_PRODUTO_GIT=/produto-git -e WRANGLER_FERRAMENTAS=/opt/gradip-lab `
  -e HOME=/tmp -e CI=1 -e DO_NOT_TRACK=1 -e WRANGLER_SEND_METRICS=false `
  -e GIT_CONFIG_COUNT=1 -e GIT_CONFIG_KEY_0=safe.directory -e GIT_CONFIG_VALUE_0='*' `
  --entrypoint /bin/sh $Imagem -c "$script" 2>&1 | ForEach-Object { "$_" } | Out-File -Encoding utf8 (Join-Path $Saida 'testes.log')
$codigo = $LASTEXITCODE
Get-Content (Join-Path $Saida 'testes.log') | Select-String -Pattern '^(\u2714|\u2716|\u2139)' | ForEach-Object { $_.Line }
"exit_code=$codigo"
exit $codigo
