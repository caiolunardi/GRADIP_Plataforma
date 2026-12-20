param(
 [string] $Preparo=(Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c')
)
$ErrorActionPreference='Stop'
$url=(Read-Host 'Cole a URL do Web App de HOMOLOGACAO terminada em /exec').Trim()
if($url -cnotmatch '^https://script\.google\.com/(?:macros/s|a/macros/[a-z0-9.-]+/s)/[A-Za-z0-9_-]{20,}/exec$') {
 throw 'Use a URL de implantacao do Google terminada em /exec, sem parametros.'
}
$modelo=Get-Content -LiteralPath (Join-Path $Preparo 'webapp_desligado_console_p3.js') -Raw -Encoding UTF8
if([regex]::Matches($modelo,'__WEBAPP_JSON__').Count -ne 1){throw 'Modelo divergente.'}
$codigo=$modelo.Replace('__WEBAPP_JSON__',(ConvertTo-Json -InputObject $url -Compress))
[IO.File]::WriteAllText((Join-Path $Preparo 'webapp-desligado-console-pronto.js'),$codigo,[Text.UTF8Encoding]::new($false))
Set-Clipboard -Value $codigo
Start-Process 'https://gradip-servidores-beta.gradip-usp.workers.dev/'
Write-Host 'Codigo copiado. No portal: Ctrl+Shift+J, Ctrl+V e Enter.'
Write-Host 'Clique em Testar acesso; depois Copiar resultado e envie apenas o JSON.'
