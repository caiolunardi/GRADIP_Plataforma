# t49u E-7: coleta PASSIVA por wrangler tail, filtrada por filtro_tail_e7.mjs
# (so cpu/wall/rota/status/cron; nunca headers, cookies, IP, corpo ou logs livres).
# Nao altera Worker, D1, fila, B5 ou relogio. Para sozinha em -Ate (hora local BRT).
# Uso (diaria 28/11): .\coleta_e7_tail.ps1 -Saida <pasta privada> -Ate '2026-11-28 06:24' [-Desde '2026-11-28 06:08']
param([Parameter(Mandatory)][string]$Saida, [Parameter(Mandatory)][datetime]$Ate, [datetime]$Desde = (Get-Date), [string]$Nome = 'e7-tail')
$ErrorActionPreference = 'Stop'
$P = Join-Path $env:LOCALAPPDATA 'GRADIP\P3-externo'
$c = Get-Content (Join-Path $P 'config-b5.json') -Raw | ConvertFrom-Json
if ($c.alvo.perfil_wrangler -ne 'gradip-institucional' -or $c.alvo.d1_nome -ne 'gradip-homologacao') { throw 'ALVO_DIVERGENTE' }
$cfgW = Join-Path $P 'preparo-espelho-20261125\wrangler.homologacao.jsonc'
$wbin = Join-Path $c.ferramentas_wrangler 'node_modules\wrangler\bin\wrangler.js'
$flt = Join-Path $PSScriptRoot 'filtro_tail_e7.mjs'
New-Item -ItemType Directory -Force $Saida | Out-Null
$out = Join-Path $Saida ("$Nome-" + (Get-Date $Desde -Format 'yyyyMMdd-HHmm') + '.jsonl')
$env:CLOUDFLARE_ACCOUNT_ID = $c.alvo.conta_cloudflare; $env:CLOUDFLARE_AUTH_PROFILE = 'gradip-institucional'; $env:CI = '1'; $env:WRANGLER_SEND_METRICS = 'false'; $env:WRANGLER_SEND_ERROR_REPORTS = 'false'; $env:WRANGLER_LOG_PATH = Join-Path $Saida 'wrangler-tail.log'
while ((Get-Date) -lt $Desde) { Start-Sleep 20 }
$cmd = "node `"$wbin`" tail --env homologacao --config `"$cfgW`" --format json | node `"$flt`" `"$out`""
$p = Start-Process cmd.exe -ArgumentList '/c', $cmd -WorkingDirectory $Saida -WindowStyle Hidden -PassThru -RedirectStandardError (Join-Path $Saida "$Nome.stderr.txt")
Write-Host "tail iniciado $(Get-Date -Format 'HH:mm:ss') ate $(Get-Date $Ate -Format 'HH:mm')"
while ((Get-Date) -lt $Ate -and -not $p.HasExited) { Start-Sleep 15 }
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'wrangler.js" tail' -or $_.CommandLine -match 'filtro_tail_e7' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
Write-Host "tail encerrado $(Get-Date -Format 'HH:mm:ss'); linhas=" (Get-Content $out -ErrorAction SilentlyContinue | Measure-Object).Count
(Get-FileHash $out -ErrorAction SilentlyContinue).Hash
