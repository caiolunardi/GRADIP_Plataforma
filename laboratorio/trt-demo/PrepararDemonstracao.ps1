param(
 [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revisao,
 [string]$Repositorio='D:\Projetos\GRADIP_Plataforma',
 [string]$ProvaP2=(Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao\prova.json'),
 [string]$ConfigGoogle=(Join-Path $env:LOCALAPPDATA 'GRADIP\Congregacao-20261130\operacao-google-privada\config-google-privada.json'),
 [string]$Chromium=$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE,
 [string]$ContaEsperada,
 [string]$EmailTeste,
 [string]$NomeTeste,
 [string]$ClienteGoogle,
 [string]$Perfil='default',
 [switch]$GuiarLogin
)
$ErrorActionPreference='Stop'
$raizDemo=Join-Path $env:LOCALAPPDATA 'GRADIP\Congregacao-20261130'
$codigo=Join-Path $raizDemo ('codigo-'+$Revisao.Substring(0,12))
$ferramentas=Join-Path $raizDemo 'ferramentas'
$operacao=Join-Path $raizDemo 'operacao-google-privada'
if(-not(Test-Path -LiteralPath $ProvaP2)){$ProvaP2=Join-Path $operacao 'prova-conta-piloto-privada.json'}
if(-not $ContaEsperada -and (Test-Path -LiteralPath $ProvaP2)){$ContaEsperada=(Get-Content -LiteralPath $ProvaP2 -Raw -Encoding UTF8 | ConvertFrom-Json).conta_esperada}
if($ContaEsperada -notmatch '^[0-9a-fA-F]{32}$'){throw 'Informe -ContaEsperada com a conta Cloudflare conferida.'}
if($Perfil -notmatch '^[a-zA-Z0-9_-]+$'){throw 'Perfil invalido.'}
$versaoNode=(& node -p 'process.versions.node')
if($LASTEXITCODE -ne 0 -or [int]($versaoNode.Split('.')[0]) -lt 22){throw 'Use Node 22 ou superior.'}
& git -C $Repositorio fetch origin refs/heads/feat/sidebar-conta-portais-20261128
if($LASTEXITCODE -ne 0){throw 'Falha ao buscar o piloto.'}
New-Item -ItemType Directory -Path $raizDemo -Force | Out-Null
if(-not(Test-Path -LiteralPath $codigo)){
 & git -C $Repositorio worktree add --detach $codigo $Revisao
 if($LASTEXITCODE -ne 0){throw 'Falha ao criar checkout separado.'}
}
$atual=(& git -C $codigo rev-parse HEAD).Trim()
if($atual -ne $Revisao){throw 'Revisao divergente.'}
$alteracoes=(& git -C $codigo status --porcelain)
if($LASTEXITCODE -ne 0 -or $alteracoes){throw 'Checkout tem alteracoes locais; preserve e confira.'}
New-Item -ItemType Directory -Path $ferramentas -Force | Out-Null
& npm install --prefix $ferramentas --no-audit --no-fund --save-exact vite@7.1.0 wrangler@4.162.0 playwright@1.62.1
if($LASTEXITCODE -ne 0){throw 'Falha ao instalar ferramentas privadas.'}
if(-not $Chromium){
 $locais=@($env:ProgramFiles,$env:LOCALAPPDATA)
 $pf86=[Environment]::GetEnvironmentVariable('ProgramFiles(x86)')
 if($pf86){$locais+=$pf86}
 foreach($base in $locais){
  if($base){
   $candidato=Join-Path $base 'Google\Chrome\Application\chrome.exe'
   if(Test-Path -LiteralPath $candidato){$Chromium=$candidato;break}
  }
 }
}
if(-not $Chromium -or -not(Test-Path -LiteralPath $Chromium)){throw 'Indique -Chromium com um Chrome/Chromium existente antes de publicar.'}
$testeDist=Join-Path $operacao 'teste-local-assets'
$nomes=@('WRANGLER_FERRAMENTAS','GRADIP_UI_FERRAMENTAS','GRADIP_PLAYWRIGHT_FERRAMENTAS','GRADIP_DEMO_DIST','VITE_GOOGLE_CLIENT_ID','PLAYWRIGHT_CHROMIUM_EXECUTABLE')
$anteriores=@{}
foreach($nome in $nomes){$anteriores[$nome]=[Environment]::GetEnvironmentVariable($nome,'Process')}
Push-Location $codigo
try {
 $env:WRANGLER_FERRAMENTAS=$ferramentas
 $env:GRADIP_UI_FERRAMENTAS=$ferramentas
 $env:GRADIP_PLAYWRIGHT_FERRAMENTAS=$ferramentas
 $env:GRADIP_DEMO_DIST=$testeDist
 $env:VITE_GOOGLE_CLIENT_ID='cliente-ficticio-local.apps.googleusercontent.com'
 $env:PLAYWRIGHT_CHROMIUM_EXECUTABLE=$Chromium
 & node laboratorio/trt-demo/construir.mjs $testeDist
 if($LASTEXITCODE -ne 0){throw 'Build local falhou; nao publicar.'}
 & node --test --test-concurrency=1 laboratorio/trt-demo/operador.test.mjs laboratorio/trt-demo/teste.mjs tests/banco/p4_trt.test.mjs tests/banco/pessoas_gerenciador.test.mjs tests/frontend/trancamento-total.test.mjs tests/frontend/pessoas.test.mjs tests/pessoas/browser.test.mjs tests/banco/conta_portal.test.mjs tests/frontend/account-sidebar.test.mjs tests/navigation/browser.test.mjs
 if($LASTEXITCODE -ne 0){throw 'Gate local falhou; nao publicar. Preserve o resultado.'}

 # Dois dry-runs: verificam o bundle/bindings sem publicar nem abrir sessao.
 foreach($portal in @('ALUNO','EQUIPE')){
  $portalPasta=$portal.ToLower()
  $dryDir=Join-Path $testeDist ('dryrun-'+$portalPasta)
  New-Item -ItemType Directory -Path $dryDir -Force | Out-Null
  $configDry=@{
   name='gradip-piloto-verificacao-local'
   main=(Join-Path $codigo 'laboratorio/trt-demo/worker.mjs')
   compatibility_date='2026-11-28'
   assets=@{directory=(Join-Path $testeDist $portalPasta);binding='ASSETS';not_found_handling='single-page-application';run_worker_first=$true}
   d1_databases=@(@{binding='BANCO';database_name='gradip-piloto-local';database_id='00000000-0000-4000-8000-00000009ffff'})
   vars=@{AMBIENTE='GRADIP-CONGREGACAO-20261130-ISOLADO';DEMO_PORTAL=$portal;PESSOAS_ATIVO='1';GOOGLE_CLIENTES=$env:VITE_GOOGLE_CLIENT_ID;DOMINIOS_PERMITIDOS='usp.br';PILOTO_CONTAS='conta.apenas.fixture@usp.br';IMPRESSAO_CHAVE=('x'*64)}
  }
  $dryCfg=Join-Path $dryDir 'wrangler.json'
  [IO.File]::WriteAllText($dryCfg,($configDry | ConvertTo-Json -Depth 8),(New-Object Text.UTF8Encoding($false)))
  & node (Join-Path $ferramentas 'node_modules/wrangler/bin/wrangler.js') deploy --dry-run --config $dryCfg --outdir (Join-Path $dryDir 'bundle')
  if($LASTEXITCODE -ne 0){throw 'Dry-run local falhou; nao publicar.'}
 }
 # Preparo remoto so de leitura; nao depende das pastas do PC do trabalho.
 $preparoArgs=@('laboratorio/trt-demo/preparar-conta.mjs','--saida',$operacao,'--ferramentas',$ferramentas,'--conta',$ContaEsperada,'--perfil',$Perfil,'--prova-p2',$ProvaP2,'--config-google',$ConfigGoogle)
 if($EmailTeste){$preparoArgs+=@('--email',$EmailTeste)}
 if($NomeTeste){$preparoArgs+=@('--nome',$NomeTeste)}
 if($ClienteGoogle){$preparoArgs+=@('--cliente',$ClienteGoogle)}
 $resumoPreparo=& node @preparoArgs
 $statusPreparo=$LASTEXITCODE
 Write-Host ($resumoPreparo -join [Environment]::NewLine)
 if($statusPreparo -eq 3){
  $clienteInformado=Read-Host 'ID do cliente Google WEB existente (termina em .apps.googleusercontent.com; nao e senha)'
  $preparoArgs+=@('--cliente',$clienteInformado.Trim())
  & node @preparoArgs
  $statusPreparo=$LASTEXITCODE
 }
 if($statusPreparo -ne 0){throw 'Preparo da conta interrompido; envie somente o JSON.'}
 # O publicador recebe o cliente REAL por parametro; nao usa o cliente ficticio do gate.
 & node laboratorio/trt-demo/publicar.mjs --executar --saida $operacao --ferramentas $ferramentas --prova-p2 $ProvaP2 --config-google $ConfigGoogle --perfil $Perfil
 if($LASTEXITCODE -ne 0){throw 'Publicacao interrompida; preserve o estado privado.'}
 Write-Host 'Portais atualizados: navegacao lateral e conta no cabecalho. Abra com sua conta mestre.'
 Start-Process 'https://gradip-servidores-beta.gradip-usp.workers.dev/#/servidor/pessoas'
 if($GuiarLogin){
  Start-Process 'https://gradip-plataforma-beta.gradip-usp.workers.dev/#/aluno/trancamento-total'
  [void](Read-Host 'Entre com a conta de teste. Quando o formulario mostrar seus dados, volte aqui e pressione Enter')
  & node laboratorio/trt-demo/conferir-google.mjs --confirmar-vinculo --executar --saida $operacao --ferramentas $ferramentas --prova-p2 $ProvaP2 --config-google $ConfigGoogle --perfil $Perfil
  if($LASTEXITCODE -ne 0){throw 'Confirmacao interrompida. Preserve o preparo e envie somente o JSON.'}
  Start-Process 'https://gradip-servidores-beta.gradip-usp.workers.dev/#/servidor/gerenciador-trancamento'
  Write-Host 'Entre com a mesma conta no gerenciador. Envie um pedido no aluno e atenda no gerenciador.'
 }
} finally {
 Pop-Location
 foreach($nome in $nomes){[Environment]::SetEnvironmentVariable($nome,$anteriores[$nome],'Process')}
}
