# Rodada 051 — Aceite do P2 local e criação do D1 de homologação

O responsável aceitou o P2 local em 17/11/2026, decidiu executar a validação localmente e autorizou a criação do D1 vazio de homologação na conta institucional. [D-042](../DECISOES.md#d-042--aceite-local-do-p2-validação-local-e-criação-do-d1-de-homologação-17112026) · [Rodada 050](2026-11-17-050-banco-p2-reauditoria-local.md)

## Validação local do banco

O commit `5f1f7a9f976d67331912d0404d49b922accea28c` retirou o workflow `banco` do PR #21 e atualizou a governança do banco. As mudanças do banco seguem com execução de `docs/banco/ensaios/p2-local/reproduzir.sh` em D1 local, registro do SHA e dos resultados no PR ou no parecer, revisão independente e aceite do responsável. A comparação com `f0af323` confirmou que o commit de preparação tem a retirada do workflow, documentação e roteiro de criação. A revisão das oito migrations continua identificada pelo SHA auditado `f0af323`. [Alteração no PR #21](https://github.com/caiolunardi/GRADIP_Plataforma/commit/5f1f7a9f976d67331912d0404d49b922accea28c)

## Criar o D1 no PowerShell

O responsável executa o Wrangler autenticado com acesso à conta institucional, conforme D-040. O alvo é `gradip-homologacao`, o nome da configuração do P2. O comando abaixo busca o roteiro no commit conferido e usa o Account ID guardado na prova local do P1. Em outra máquina, sem a prova, o PowerShell pede o ID institucional no próprio terminal. Ajuste `$repo` se a cópia do repositório estiver em outra pasta. [Roteiro](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5f1f7a9f976d67331912d0404d49b922accea28c/docs/banco/homologacao/criar_d1.mjs) · [Comandos D1 do Wrangler](https://developers.cloudflare.com/d1/wrangler-commands/)

```powershell
& {
  $ErrorActionPreference = 'Stop'
  $repo = 'D:\Projetos\GRADIP_Plataforma'
  $p1 = Join-Path $env:LOCALAPPDATA 'GRADIP\P1-e330bd6\ensaio'
  $trabalho = Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao'
  $arquivoP1 = Join-Path $p1 'prova.json'
  $conta = if (Test-Path -LiteralPath $arquivoP1) {
    (Get-Content -LiteralPath $arquivoP1 -Raw -Encoding UTF8 | ConvertFrom-Json).conta_esperada
  }
  if (-not $conta) { $conta = (Read-Host 'Account ID institucional do GRADIP').Trim() }
  if ($conta -notmatch '^[0-9a-f]{32}$') { throw 'Account ID institucional invalido.' }

  git -C $repo fetch origin refs/pull/21/head
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao buscar o PR #21.' }
  $codigo = git -C $repo show '5f1f7a9f976d67331912d0404d49b922accea28c:docs/banco/homologacao/criar_d1.mjs'
  if ($LASTEXITCODE -ne 0 -or -not $codigo) { throw 'Falha ao ler o roteiro conferido.' }
  New-Item -ItemType Directory -Path $trabalho -Force | Out-Null
  $roteiro = Join-Path $trabalho 'criar_d1.mjs'
  [IO.File]::WriteAllLines($roteiro, [string[]]$codigo)

  $ferramentas = Join-Path $p1 'ferramentas'
  $manifesto = Join-Path $ferramentas 'node_modules\wrangler\package.json'
  if (-not (Test-Path -LiteralPath $manifesto) -or
      (Get-Content -LiteralPath $manifesto -Raw | ConvertFrom-Json).version -ne '4.162.0') {
    $ferramentas = Join-Path $trabalho 'ferramentas'
    npm.cmd install --prefix $ferramentas --no-save --no-audit --no-fund wrangler@4.162.0
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao instalar o Wrangler 4.162.0.' }
  }

  $contaAnterior = $env:GRADIP_P2_CONTA_ESPERADA
  try {
    $env:GRADIP_P2_CONTA_ESPERADA = $conta
    node $roteiro $ferramentas $trabalho
    if ($LASTEXITCODE -ne 0) { throw 'A criacao ou confirmacao do D1 ficou pendente.' }
  } finally {
    $env:GRADIP_P2_CONTA_ESPERADA = $contaAnterior
  }
}
```

A saída compartilhável é a última linha JSON. O estado `criado` significa que o Wrangler criou e confirmou o D1. O estado `ja_existia` indica que o nome já estava listado na conta e foi conferido pelo UUID e por `d1 info`. O UUID e a conta ficam na prova local em `%LOCALAPPDATA%\GRADIP\P2-homologacao\prova.json`.

Exercitei o roteiro com respostas simuladas em sete casos. Passaram a primeira criação, a conferência de banco existente e as paradas para conta divergente, UUID divergente, listagem inválida, falha de criação e retorno de outro banco pelo `d1 info`. A confirmação operacional está ao final desta rodada.

O próximo passo após a confirmação do alvo é a autorização operacional para aplicar `0001` a `0008` e carregar os dados fictícios.

## Retomar com o perfil institucional do Wrangler

Na primeira tentativa do responsável, o Git entregou o roteiro e o `whoami --json` do Wrangler não listou a conta institucional esperada. O roteiro parou antes da listagem ou criação de D1. A criação ficou pendente nessa tentativa.

No PC do ensaio, execute o bloco abaixo em qualquer pasta do PowerShell. Abra o link emitido no perfil do navegador com acesso à Cloudflare institucional e selecione a conta GRADIP se o login oferecer essa escolha. Depois da autenticação, o mesmo bloco retoma a criação. O perfil OAuth `gradip-institucional` fica disponível no Wrangler para as próximas operações. As variáveis de autenticação da sessão do PowerShell são restauradas ao final. Confirmei no Wrangler 4.162.0 a opção `auth create --browser=false` e a leitura de `CLOUDFLARE_AUTH_PROFILE` por `whoami --json`.

```powershell
& {
  $ErrorActionPreference = 'Stop'
  $p1 = Join-Path $env:LOCALAPPDATA 'GRADIP\P1-e330bd6\ensaio'
  $trabalho = Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao'
  $roteiro = Join-Path $trabalho 'criar_d1.mjs'
  if (-not (Test-Path -LiteralPath $roteiro -PathType Leaf)) {
    throw 'Rode no PC em que voce baixou o roteiro do P2.'
  }

  $conta = (Get-Content -LiteralPath (Join-Path $p1 'prova.json') -Raw -Encoding UTF8 |
    ConvertFrom-Json).conta_esperada
  if ($conta -notmatch '^[0-9a-f]{32}$') { throw 'Account ID institucional invalido.' }

  $ferramentas = Join-Path $p1 'ferramentas'
  $manifesto = Join-Path $ferramentas 'node_modules\wrangler\package.json'
  if (-not (Test-Path -LiteralPath $manifesto) -or
      (Get-Content -LiteralPath $manifesto -Raw | ConvertFrom-Json).version -ne '4.162.0') {
    $ferramentas = Join-Path $trabalho 'ferramentas'
  }
  $wrangler = Join-Path $ferramentas 'node_modules\wrangler\bin\wrangler.js'

  $variaveis = @(
    'CLOUDFLARE_API_TOKEN', 'CF_API_TOKEN', 'CLOUDFLARE_API_KEY', 'CF_API_KEY',
    'CLOUDFLARE_EMAIL', 'CF_EMAIL', 'CLOUDFLARE_AUTH_PROFILE', 'GRADIP_P2_CONTA_ESPERADA'
  )
  $anteriores = @{}
  foreach ($nome in $variaveis) {
    $anteriores[$nome] = [Environment]::GetEnvironmentVariable($nome, 'Process')
  }
  try {
    foreach ($nome in $variaveis) {
      [Environment]::SetEnvironmentVariable($nome, $null, 'Process')
    }
    node $wrangler --cwd $trabalho auth create gradip-institucional --browser=false
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao autenticar o perfil do GRADIP no Wrangler.' }

    $env:CLOUDFLARE_AUTH_PROFILE = 'gradip-institucional'
    $env:GRADIP_P2_CONTA_ESPERADA = $conta
    node $roteiro $ferramentas $trabalho
    if ($LASTEXITCODE -ne 0) { throw 'A criacao ou confirmacao do D1 ficou pendente.' }
  } finally {
    foreach ($nome in $variaveis) {
      [Environment]::SetEnvironmentVariable($nome, $anteriores[$nome], 'Process')
    }
  }
}
```

Compartilhe somente a última linha JSON do roteiro. O link de login e a prova local ficam com o operador.

## D1 de homologação confirmado

Em 17/11/2026, o responsável concluiu a execução de `criar_d1.mjs` no PowerShell com o Wrangler 4.162.0 e o perfil `gradip-institucional`. O roteiro confirmou a conta institucional e criou o D1 vazio. A evidência é a última linha do terminal compartilhada pelo responsável.

```json
{"banco":"gradip-homologacao","estado":"criado","conta_confirmada":true,"tabelas":0}
```

A prova com o UUID do D1 e a conta fica em `%LOCALAPPDATA%\GRADIP\P2-homologacao\prova.json`, no PC do responsável. A criação autorizada pela D-042 está concluída.

A próxima operação de homologação é aplicar as oito migrations auditadas em `f0af323` e carregar `docs/banco/homologacao/dados_ficticios.sql` no mesmo D1, com a autorização operacional correspondente. A leitura do esquema confere o catálogo, os dois registros das migrations, os checksums e as chaves estrangeiras. [Procedimento do P2](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5f1f7a9f976d67331912d0404d49b922accea28c/docs/banco/ensaios/P2.md#8-o-que-fica-para-a-homologação)
