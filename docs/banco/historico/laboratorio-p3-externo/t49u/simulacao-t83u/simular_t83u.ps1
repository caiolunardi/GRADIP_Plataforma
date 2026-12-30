# Simulacao local t83u do coleta_e7_tail.ps1 (patch PID). Sem rede, sem wrangler real.
param([Parameter(Mandatory)][string]$Lab)
$ErrorActionPreference = 'Stop'
$fakeLA = Join-Path $Lab 'localappdata'; $P = Join-Path $fakeLA 'GRADIP\P3-externo'
$ferr = Join-Path $Lab 'ferramentas'; $wdir = Join-Path $ferr 'node_modules\wrangler\bin'
New-Item -ItemType Directory -Force $P, $wdir, (Join-Path $P 'preparo-espelho-20261125') | Out-Null
Copy-Item (Join-Path $Lab 'fake-wrangler.js') (Join-Path $wdir 'wrangler.js') -Force
'{}' | Set-Content (Join-Path $P 'preparo-espelho-20261125\wrangler.homologacao.jsonc')
@{ ferramentas_wrangler = $ferr; alvo = @{ perfil_wrangler = 'gradip-institucional'; d1_nome = 'gradip-homologacao'; conta_cloudflare = 'conta-ficticia' } } | ConvertTo-Json | Set-Content (Join-Path $P 'config-b5.json')
# Arvore B (alheia): mesma assinatura de linha de comando que o filtro antigo por nome mataria.
$outB = Join-Path $Lab 'arvoreB.jsonl'; $wjs = Join-Path $wdir 'wrangler.js'; $flt = Join-Path $Lab 'filtro_tail_e7.mjs'
$B = Start-Process cmd.exe -ArgumentList '/c', "node `"$wjs`" tail --simulacao-B | node `"$flt`" `"$outB`"" -WindowStyle Hidden -PassThru
Start-Sleep 3
function Arvore($raiz) { $all = Get-CimInstance Win32_Process; $ids = @($raiz); $i = 0; while ($i -lt $ids.Count) { $ids += @($all | ? { $_.ParentProcessId -eq $ids[$i] } | % ProcessId); $i++ }; $ids }
$idsB = Arvore $B.Id
$antigo = @(Get-CimInstance Win32_Process | ? { $_.CommandLine -match 'wrangler.js" tail' -or $_.CommandLine -match 'filtro_tail_e7' } | % ProcessId)
$bNoFiltroAntigo = @($idsB | ? { $antigo -contains $_ }).Count
# Arvore A: o proprio coletor corrigido, com LOCALAPPDATA ficticio (so neste processo filho).
$saidaA = Join-Path $Lab 'saidaA'
$job = Start-Job -ScriptBlock { param($la, $s, $c) $env:LOCALAPPDATA = $la; & powershell -NoProfile -ExecutionPolicy Bypass -File $c -Saida $s -Ate ((Get-Date).AddSeconds(25).ToString('s')) -Nome 'simA' 2>&1 } -ArgumentList $fakeLA, $saidaA, (Join-Path $Lab 'coleta_e7_tail.ps1')
Start-Sleep 10
$durante = @(Get-CimInstance Win32_Process | ? { $_.CommandLine -match [regex]::Escape($saidaA) -or ($_.CommandLine -match 'wrangler.js" tail' -and $_.CommandLine -notmatch 'simulacao-B') } | % ProcessId)
$saidaJob = Receive-Job $job -Wait -AutoRemoveJob
Start-Sleep 2
$vivosB = @($idsB | ? { Get-Process -Id $_ -ErrorAction SilentlyContinue }).Count
$restA = @(Get-CimInstance Win32_Process | ? { $_.CommandLine -match 'wrangler.js" tail' -and $_.CommandLine -notmatch 'simulacao-B' } | % ProcessId)
$r = [ordered]@{
  powershell = $PSVersionTable.PSVersion.ToString()
  arvoreB_processos = $idsB.Count; arvoreB_capturada_pelo_filtro_antigo_por_nome = $bNoFiltroAntigo
  arvoreA_processos_durante = $durante.Count
  coletor_saida = ($saidaJob | Out-String).Trim()
  arvoreB_vivos_apos_coletor = $vivosB; arvoreA_remanescentes = $restA.Count
}
$r.resultado = if ($vivosB -eq $idsB.Count -and $restA.Count -eq 0 -and $durante.Count -gt 0) { 'OK' } else { 'DIVERGENTE' }
# Limpeza da arvore B (ficticia, criada por esta simulacao), por PID de arvore.
& "$env:SystemRoot\System32\taskkill.exe" /PID $B.Id /T /F | Out-Null
$r.arvoreB_limpa = -not (@($idsB | ? { Get-Process -Id $_ -ErrorAction SilentlyContinue }).Count)
$r | ConvertTo-Json
