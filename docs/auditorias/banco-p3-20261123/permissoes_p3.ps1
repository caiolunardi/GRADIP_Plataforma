param(
 [string] $Preparo=(Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'),
 [string] $ProvaP2=(Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao'),
 [switch] $Administrador,
 [switch] $Conferir,
 [switch] $Retomar
)
$ErrorActionPreference='Stop'
if(($Administrador -and $Conferir) -or ($Retomar -and ($Administrador -or $Conferir))){throw 'Escolha um modo.'}
$Scripts=$Preparo
if($Retomar){$destino=node --no-warnings (Join-Path $Scripts 'retomar_permissoes_p3.mjs') $Preparo --retomar}
else{$destino=node --no-warnings (Join-Path $Scripts 'retomar_permissoes_p3.mjs') $Preparo --selecionar}
if($LASTEXITCODE -ne 0){Write-Host $destino;throw 'Selecao do preparo interrompida. Preserve os arquivos.'}
$Preparo=[string]$destino
if($Conferir){
 node --no-warnings (Join-Path $Scripts 'conferir_permissoes_p3.mjs') $Preparo $ProvaP2 --conferir
 if($LASTEXITCODE -ne 0){throw 'Conferencia interrompida ou divergente. Envie somente o JSON; nao repita os testes.'}
 Write-Host 'Envie os JSONs dos dois paineis e desta conferencia. Nao ha etapa de Apps Script neste bloco.'
 return
}
if($Administrador){
 node --no-warnings (Join-Path $Scripts 'preparar_permissoes_p3.mjs') $Preparo --administrador
 if($LASTEXITCODE -ne 0){throw 'Preparo interrompido. Envie somente o JSON.'}
 Set-Clipboard -Value (Get-Content -LiteralPath (Join-Path $Preparo 'permissoes-admin-pronto.js') -Raw -Encoding UTF8)
 Write-Host 'Copiado: painel ADMINISTRADOR. No OUTRO perfil Chrome, do administrador, abra https://gradip-servidores-beta.gradip-usp.workers.dev/ e cole no Console.'
 Write-Host 'Entre com o administrador; apos as recusas no perfil TESTE, Conceder leitor. Volte ao TESTE e Testar leitor. Somente apos leitura 200/escrita 403 no TESTE, marque a confirmacao no ADMINISTRADOR e Revogar leitor.'
 Write-Host 'No TESTE: Conferir revogacao; entre NOVAMENTE pelo Google e copie o JSON final. Copie tambem o JSON do administrador.'
 return
}
node --no-warnings (Join-Path $Scripts 'preparar_permissoes_p3.mjs') $Preparo --teste
if($LASTEXITCODE -ne 0){throw 'Preparo interrompido. Preserve o plano e envie somente o JSON.'}
node --no-warnings (Join-Path $Scripts 'conferir_permissoes_p3.mjs') $Preparo $ProvaP2 --inicial
if($LASTEXITCODE -ne 0){throw 'Verificacao inicial interrompida. Envie somente o JSON antes de abrir os paineis.'}
Set-Clipboard -Value (Get-Content -LiteralPath (Join-Path $Preparo 'permissoes-teste-pronto.js') -Raw -Encoding UTF8)
Write-Host 'Copiado: painel TESTE. Mantenha ENVIO_DIRETO ausente. Use DOIS PERFIS CHROME; duas guias no mesmo perfil compartilham a sessao e nao servem.'
Write-Host 'No perfil isolado do Gmail de TESTE, abra https://gradip-plataforma-beta.gradip-usp.workers.dev/ e cole no Console (Ctrl+Shift+J, Ctrl+V, Enter). Entre com o Gmail de teste e mantenha a guia aberta.'
Write-Host 'Apos as duas recusas iniciais, execute este roteiro com -Administrador. Se interromper apos conceder, use Revogar leitor no painel administrador; nao feche esse painel antes da revogacao.'
