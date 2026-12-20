param(
 [string] $Preparo=(Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'),
 [string] $ProvaP2=(Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao'),
 [switch] $Continuar,
 [switch] $Conferir
)
$ErrorActionPreference='Stop'
if($Continuar -and $Conferir){throw 'Escolha um modo.'}
if($Conferir){
 node --no-warnings (Join-Path $Preparo 'conferir_autenticacao_p3.mjs') $Preparo $ProvaP2 --conferir
 if($LASTEXITCODE -ne 0){throw 'Conferencia divergente ou interrompida; envie somente o JSON.'}
 Write-Host 'Envie este JSON e os dois finais do navegador: EQUIPE e ALUNO. Nenhuma etapa Apps Script.'
 return
}
if($Continuar){
 node --no-warnings (Join-Path $Preparo 'conferir_autenticacao_p3.mjs') $Preparo $ProvaP2 --continuar
 if($LASTEXITCODE -ne 0){throw 'Checkpoint divergente; nao continue o login e envie somente o JSON.'}
 Set-Clipboard -Value (Get-Content (Join-Path $Preparo 'autenticacao-continuar-pronto.js') -Raw -Encoding UTF8)
 Write-Host '2. Codigo de continuacao copiado. Cole no Console da MESMA GUIA EQUIPE onde H07 passou. Nao recarregue essa guia.'
 Write-Host 'Depois do login valido e controle do cookie, clique 3. Copiar teste do ALUNO no painel.'
 Write-Host '4. Abra o portal ALUNO em OUTRA GUIA do MESMO perfil Chrome e cole no Console. Nao faca login Google no ALUNO.'
 Write-Host 'Quando H09 mostrar 403/PORTAL_DIVERGENTE, copie seu JSON. Volte a EQUIPE, marque a confirmacao e clique 5. Encerrar sessao e concluir. Copie esse JSON tambem.'
 return
}
node --no-warnings (Join-Path $Preparo 'preparar_autenticacao_p3.mjs') $Preparo
if($LASTEXITCODE -ne 0){throw 'Preparo interrompido; preserve o plano e envie somente o resumo.'}
node --no-warnings (Join-Path $Preparo 'conferir_autenticacao_p3.mjs') $Preparo $ProvaP2 --inicial
if($LASTEXITCODE -ne 0){throw 'Preflight/H08 divergente; envie somente o JSON antes de abrir painel.'}
Set-Clipboard -Value (Get-Content (Join-Path $Preparo 'autenticacao-equipe-pronto.js') -Raw -Encoding UTF8)
Write-Host '1. H08 conferido; painel EQUIPE copiado. Use o perfil Chrome isolado do Gmail de TESTE, sem administrador. ENVIO_DIRETO permanece ausente.'
Write-Host 'Abra https://gradip-servidores-beta.gradip-usp.workers.dev/ nesse perfil; cole no Console e entre pelo Google com o Gmail de teste.'
Write-Host 'A primeira requisicao deve dar 401/ASSINATURA_INVALIDA. Mantenha a guia aberta, sem F5; o token original fica apenas na memoria.'
Write-Host 'Quando H07 passar, execute este mesmo roteiro com -Continuar e cole o codigo copiado de volta na MESMA GUIA EQUIPE.'
