param(
 [Parameter(Mandatory=$true)][string] $EmailTeste,
 [string] $Preparo=(Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c')
)
$ErrorActionPreference='Stop'
$EmailTeste=$EmailTeste.Trim().ToLowerInvariant()
if($EmailTeste -cnotmatch '^[^\s@]{1,64}@gmail\.com$'){throw 'Informe outro Gmail proprio para o ensaio.'}
$diretorio=Get-Item -LiteralPath $Preparo
while($null -ne $diretorio){
 if(Test-Path -LiteralPath (Join-Path $diretorio.FullName '.git')){throw 'O preparo privado deve ficar fora do repositorio.'}
 $diretorio=$diretorio.Parent
}
$admin=Get-Content -LiteralPath (Join-Path $Preparo 'admissao-inicial-plano.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if($EmailTeste -eq [string]$admin.email){throw 'O Gmail de teste deve ser diferente do administrador.'}
$admissao=Get-Content -LiteralPath (Join-Path $Preparo 'admissao-inicial-ok.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if($admissao.admissao_inicial_p3 -ne 'OK' -or $admissao.revisao -ne '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4' -or $admissao.banco -ne 'gradip-homologacao'){throw 'Admissao administrativa local nao conferida.'}
$arquivo=Join-Path $Preparo 'envio-gmail-plano.json'
if(Test-Path -LiteralPath $arquivo -PathType Leaf){
 $plano=Get-Content -LiteralPath $arquivo -Raw -Encoding UTF8 | ConvertFrom-Json
 if([string]$plano.email -cne $EmailTeste){throw 'O plano existente pertence a outro Gmail. Preserve o arquivo para diagnostico.'}
 Write-Host 'Retomando os mesmos IDs da pessoa e admissao de teste.'
}else{
 $plano=[PSCustomObject]@{email=$EmailTeste;pessoa=[guid]::NewGuid().ToString();admissao=[guid]::NewGuid().ToString();exec_pessoa=[guid]::NewGuid().ToString();exec_admissao=[guid]::NewGuid().ToString()}
 $stream=[IO.File]::Open($arquivo,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
 try{$bytes=[Text.Encoding]::UTF8.GetBytes((ConvertTo-Json -InputObject $plano -Compress));$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}
}
foreach($campo in @('pessoa','admissao','exec_pessoa','exec_admissao')){
 if([string]$plano.$campo -cnotmatch '^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$'){throw 'UUID do plano privado invalido.'}
}
$segredos=Get-Content -LiteralPath (Join-Path $Preparo 'segredos-worker.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$cliente=[string]$segredos.GOOGLE_CLIENTES
if($cliente -cnotmatch '^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$'){throw 'ID publico do cliente Web invalido.'}
$modelo=Get-Content -LiteralPath (Join-Path $Preparo 'admitir_gmail_envio_console_p3.js') -Raw -Encoding UTF8
foreach($marcador in @('__CLIENTE_JSON__','__PLANO_JSON__')){if([regex]::Matches($modelo,$marcador).Count -ne 1){throw 'Modelo divergente.'}}
$codigo=$modelo.Replace('__CLIENTE_JSON__',(ConvertTo-Json -InputObject $cliente -Compress)).Replace('__PLANO_JSON__',(ConvertTo-Json -InputObject $plano -Compress))
[IO.File]::WriteAllText((Join-Path $Preparo 'admissao-envio-console-pronto.js'),$codigo,[Text.UTF8Encoding]::new($false))
Set-Clipboard -Value $codigo
$segredos=$null
Start-Process 'https://gradip-servidores-beta.gradip-usp.workers.dev/'
Write-Host 'Codigo copiado. No portal: Ctrl+Shift+J, Ctrl+V, Enter.'
Write-Host 'No botao Google use seu GMAIL ADMINISTRADOR; a outra conta sera admitida pela API.'
Write-Host 'Copie somente o JSON do painel. Mantenha ENVIO_DIRETO ausente nesta etapa.'
