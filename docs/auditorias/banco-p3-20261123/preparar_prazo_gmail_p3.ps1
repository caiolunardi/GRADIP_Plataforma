param(
 [string] $Preparo=(Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c')
)
$ErrorActionPreference='Stop'
$diretorio=Get-Item -LiteralPath $Preparo
while($null -ne $diretorio){
 if(Test-Path -LiteralPath (Join-Path $diretorio.FullName '.git')){throw 'O preparo deve ficar fora do repositorio.'}
 $diretorio=$diretorio.Parent
}
$admissao=Get-Content -LiteralPath (Join-Path $Preparo 'envio-gmail-plano.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if([string]$admissao.email -cnotmatch '^[^\s@]{1,64}@gmail\.com$'){throw 'Plano de admissao do Gmail invalido.'}
$fecho=Get-Content -LiteralPath (Join-Path $Preparo 'conferencia-envio-gmail.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if($fecho.conferencia_envio_gmail_p3 -ne 'OK' -or $fecho.banco -ne 'gradip-homologacao' -or $fecho.revisao -ne '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4'){throw 'A conferencia positiva D1 anterior nao esta confirmada.'}
$positivo=Get-Content -LiteralPath (Join-Path $Preparo 'envio-gmail-positivo-plano.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if([string]$positivo.email -cne [string]$admissao.email -or [string]$positivo.pessoa -cne [string]$admissao.pessoa){throw 'Planos positivos e de admissao divergentes.'}
$configTexto=Get-Content -LiteralPath (Join-Path $Preparo 'wrangler.homologacao.jsonc') -Raw -Encoding UTF8
$configLimpo=(($configTexto -split '\r?\n') | Where-Object {$_ -notmatch '^\s*//'}) -join "`n"
$config=ConvertFrom-Json -InputObject $configLimpo
if($config.env.homologacao.name -ne 'gradip-banco-homologacao'){throw 'Configuracao de homologacao divergente.'}
$minutos=$config.env.homologacao.vars.BILHETE_MINUTOS
if($null -ne $minutos -and [string]$minutos -cne '10'){throw 'O ensaio foi preparado para BILHETE_MINUTOS 10. Preserve a configuracao e informe a divergencia sem alterar valores.'}
$fechoRecusas=Get-Content -LiteralPath (Join-Path $Preparo 'conferencia-recusas-gmail.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if($fechoRecusas.conferencia_recusas_gmail_p3 -ne 'OK' -or $fechoRecusas.banco -ne 'gradip-homologacao' -or $fechoRecusas.revisao -ne '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4'){throw 'O fecho D1 das recusas anteriores nao esta confirmado.'}
$recusas=Get-Content -LiteralPath (Join-Path $Preparo 'envio-gmail-recusas-plano.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$arquivo=Join-Path $Preparo 'envio-gmail-prazo-plano.json'
if(Test-Path -LiteralPath $arquivo -PathType Leaf){
 $plano=Get-Content -LiteralPath $arquivo -Raw -Encoding UTF8 | ConvertFrom-Json
 if([string]$plano.email -cne [string]$admissao.email -or [string]$plano.pessoa -cne [string]$admissao.pessoa){throw 'Plano de envio diverge da admissao. Preserve os arquivos.'}
 Write-Host 'Retomando o mesmo documento. Se o bilhete ja foi emitido, nao sera emitido outro nem criado outro documento.'
}else{
 $plano=[PSCustomObject]@{email=[string]$admissao.email;pessoa=[string]$admissao.pessoa;documento=[guid]::NewGuid().ToString();bilhete=[guid]::NewGuid().ToString();execucao=[guid]::NewGuid().ToString()}
 $stream=[IO.File]::Open($arquivo,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
 try{$bytes=[Text.Encoding]::UTF8.GetBytes((ConvertTo-Json -InputObject $plano -Compress));$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}
}
foreach($campo in @('pessoa','documento','bilhete','execucao')){
 if([string]$plano.$campo -cnotmatch '^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$'){throw 'UUID do plano privado invalido.'}
}
foreach($anteriorPlano in @($positivo,$recusas)){
 if([string]$plano.documento -ceq [string]$anteriorPlano.documento -or [string]$plano.bilhete -ceq [string]$anteriorPlano.bilhete -or [string]$plano.execucao -ceq [string]$anteriorPlano.execucao){throw 'O ensaio de prazo deve ter IDs proprios. Preserve os planos.'}
}
$url=$null
$anterior=Join-Path $Preparo 'webapp-desligado-console-pronto.js'
if(Test-Path -LiteralPath $anterior -PathType Leaf){
 $texto=Get-Content -LiteralPath $anterior -Raw -Encoding UTF8
 $match=[regex]::Match($texto,'const WEBAPP=("[^"\r\n]+");')
 if($match.Success){$url=ConvertFrom-Json -InputObject $match.Groups[1].Value}
}
if(-not $url){$url=(Read-Host 'Cole a URL /exec do mesmo Web App de HOMOLOGACAO').Trim()}
if([string]$url -cnotmatch '^https://script\.google\.com/(?:macros/s|a/macros/[a-z0-9.-]+/s)/[A-Za-z0-9_-]{20,}/exec$'){throw 'URL do Web App invalida. Use /exec sem parametros.'}
$segredos=Get-Content -LiteralPath (Join-Path $Preparo 'segredos-worker.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$cliente=[string]$segredos.GOOGLE_CLIENTES
if($cliente -cnotmatch '^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$'){throw 'ID publico do cliente Web invalido.'}
$modelo=Get-Content -LiteralPath (Join-Path $Preparo 'prazo_gmail_console_p3.js') -Raw -Encoding UTF8
foreach($marcador in @('__CLIENTE_JSON__','__WEBAPP_JSON__','__PLANO_JSON__')){if([regex]::Matches($modelo,$marcador).Count -ne 1){throw 'Modelo divergente.'}}
$codigo=$modelo.Replace('__CLIENTE_JSON__',(ConvertTo-Json -InputObject $cliente -Compress)).Replace('__WEBAPP_JSON__',(ConvertTo-Json -InputObject $url -Compress)).Replace('__PLANO_JSON__',(ConvertTo-Json -InputObject $plano -Compress))
[IO.File]::WriteAllText((Join-Path $Preparo 'prazo-gmail-console-pronto.js'),$codigo,[Text.UTF8Encoding]::new($false))
Set-Clipboard -Value $codigo
$segredos=$null
Write-Host 'Codigo copiado. Nenhuma operacao remota foi executada por este preparo.'
Write-Host 'Abra um perfil separado do Chrome com SOMENTE o Gmail de teste, sem acesso institucional.'
Write-Host 'Nesse perfil: https://gradip-plataforma-beta.gradip-usp.workers.dev/'
Write-Host 'No perfil institucional, Apps Script de homologacao: ENVIO_DIRETO = ABERTO; salve.'
Write-Host 'No portal do perfil de teste: Ctrl+Shift+J, Ctrl+V, Enter. Confirme o isolamento e entre com o Gmail de TESTE.'
Write-Host 'Aguarde os 11 minutos no painel com a guia aberta e o envio ABERTO. Confira o erro de preflight/CORS no Console ou Network e marque a confirmacao se observado.'
Write-Host 'Quando habilitar, clique em Testar bilhete vencido. Depois remova ENVIO_DIRETO e salve, inclusive se falhar.'
Write-Host 'Volte ao painel: Conferir envio desligado, depois Copiar resultado. Envie somente o JSON.'
