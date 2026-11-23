param(
  [string] $Repositorio = 'D:\Projetos\GRADIP_Plataforma',
  [string] $ProvaP2 = (Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao'),
  [string] $Trabalho = (Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao'),
  [string] $Ferramentas = '',
  [string] $Subdominio = 'gradip-usp',
  [string] $Codigo = ''
)

# Preparacao LOCAL. Nao consulta contas, nao aplica migrations e nao publica.
# Codigo fixa o HEAD auditado do PR #22. Os arquivos privados ficam fora do Git.
$ErrorActionPreference = 'Stop'
$sha = '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4'
$versao = '4.162.0'
$gitCmd = Get-Command git -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
$nodeCmd = Get-Command node -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
$git = if ($gitCmd) { $gitCmd.Source } else { Join-Path $env:ProgramFiles 'Git\cmd\git.exe' }
$node = if ($nodeCmd) { $nodeCmd.Source } else { Join-Path $env:ProgramFiles 'nodejs\node.exe' }
if (-not (Test-Path -LiteralPath $git -PathType Leaf) -or -not (Test-Path -LiteralPath $node -PathType Leaf)) {
  throw 'Git e Node precisam estar instalados neste computador.'
}

if (-not (Test-Path -LiteralPath (Join-Path $ProvaP2 'prova.json') -PathType Leaf)) {
  throw 'Nao encontrei a prova.json do P2. Use o PC do P2 ou informe -ProvaP2 com a pasta original. Nao cole esse arquivo no chat.'
}
if ($Subdominio -notmatch '^(?!-)[a-z0-9-]{1,63}(?<!-)$') {
  throw 'Subdominio workers.dev invalido.'
}

if (-not $Ferramentas) {
  $candidatas = @(
    (Join-Path $ProvaP2 'ferramentas'),
    (Join-Path $env:LOCALAPPDATA 'GRADIP\P1-e330bd6\ensaio\ferramentas'),
    (Join-Path $Trabalho 'ferramentas')
  )
  foreach ($pasta in $candidatas) {
    $manifesto = Join-Path $pasta 'node_modules\wrangler\package.json'
    if ((Test-Path -LiteralPath $manifesto -PathType Leaf) -and
        (Get-Content -LiteralPath $manifesto -Raw -Encoding UTF8 | ConvertFrom-Json).version -eq $versao) {
      $Ferramentas = $pasta
      break
    }
  }
}
$manifesto = if ($Ferramentas) { Join-Path $Ferramentas 'node_modules\wrangler\package.json' }
if (-not $manifesto -or -not (Test-Path -LiteralPath $manifesto -PathType Leaf) -or
    (Get-Content -LiteralPath $manifesto -Raw -Encoding UTF8 | ConvertFrom-Json).version -ne $versao) {
  throw 'Falta o Wrangler 4.162.0. Instale em uma pasta de ferramentas fora do Git e informe -Ferramentas.'
}
$wrangler = Join-Path $Ferramentas 'node_modules\wrangler\bin\wrangler.js'
if (-not (Test-Path -LiteralPath $wrangler -PathType Leaf)) { throw 'Instalacao incompleta do Wrangler.' }

if ($Codigo) {
  # Facilita repetir a preparacao a partir de um checkout integral auditado.
  $head = & $git -C $Codigo rev-parse HEAD
  if ($LASTEXITCODE -ne 0 -or $head -ne $sha) { throw 'O checkout informado nao esta no SHA auditado.' }
  $estado = & $git -C $Codigo status --porcelain
  if ($LASTEXITCODE -ne 0 -or $estado) { throw 'O checkout informado precisa estar limpo.' }
} else {
  $origem = & $git -C $Repositorio remote get-url origin
  if ($LASTEXITCODE -ne 0 -or $origem -notmatch '^(https://github\.com/|git@github\.com:)caiolunardi/GRADIP_Plataforma(?:\.git)?$') {
    throw 'O repositorio informado precisa ter origin em caiolunardi/GRADIP_Plataforma.'
  }
  & $git -C $Repositorio fetch origin refs/pull/22/head
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao buscar o PR #22.' }
}

$Trabalho = [IO.Path]::GetFullPath($Trabalho)
New-Item -ItemType Directory -Path $Trabalho -Force | Out-Null
$pasta = Join-Path $Trabalho ('preparo-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $pasta | Out-Null
if (-not $Codigo) {
  $zip = Join-Path $pasta 'codigo.zip'
  $Codigo = Join-Path $pasta 'codigo'
  & $git -C $Repositorio archive --format=zip "--output=$zip" $sha
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao exportar o SHA auditado.' }
  Expand-Archive -LiteralPath $zip -DestinationPath $Codigo -ErrorAction Stop
}
$Codigo = (Resolve-Path -LiteralPath $Codigo).Path
$ProvaP2 = (Resolve-Path -LiteralPath $ProvaP2).Path
$wrangler = (Resolve-Path -LiteralPath $wrangler).Path

# Node captura stdout/stderr em arquivos UTF-8 privados: PowerShell 5.1 nao
# reinterpreta JSON nem transforma avisos nativos em erros de redirecionamento.
$programa = @'
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const [codigo, prova, pasta, wrangler, subdominio, sha, gitExecutavel] = process.argv.slice(2);
const env = { ...process.env, CI: '1', DO_NOT_TRACK: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_SEND_ERROR_REPORTS: 'false' };
for (const k of ['CLOUDFLARE_API_TOKEN', 'CF_API_TOKEN', 'CLOUDFLARE_API_KEY', 'CF_API_KEY', 'CLOUDFLARE_EMAIL', 'CF_EMAIL', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_AUTH_PROFILE']) delete env[k];
const cfg = path.join(pasta, 'wrangler.homologacao.jsonc');
const run = (nome, args) => {
  const r = spawnSync(process.execPath, args, { cwd: pasta, env, encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024 });
  fs.writeFileSync(path.join(pasta, nome + '.stdout.txt'), r.stdout || '', { mode: 0o600 });
  fs.writeFileSync(path.join(pasta, nome + '.stderr.txt'), r.stderr || '', { mode: 0o600 });
  if (r.status !== 0) throw new Error(nome + ' falhou. Confira os arquivos privados na pasta do preparo; nao os publique integralmente.');
  return r.stdout;
};
try {
  // Recusa pasta privada dentro de QUALQUER repositorio Git, inclusive o
  // repositorio de onde se exportou o codigo. Considera links de diretorio.
  const real = fs.realpathSync(pasta);
  const git = spawnSync(gitExecutavel, ['-C', real, 'rev-parse', '--is-inside-work-tree'], { encoding: 'utf8' });
  if (git.error) throw new Error('Git indisponivel para conferir a pasta privada.');
  if (git.status === 0 && git.stdout.trim() === 'true') throw new Error('Use uma pasta de trabalho fora de repositorios Git.');
  const gerado = JSON.parse(run('01-configuracao', [path.join(codigo, 'docs/banco/homologacao/p3_configuracao.mjs'), '--prova', prova, '--saida', cfg, '--subdominio', subdominio]));
  run('02-empacotamento', [wrangler, 'deploy', '--env', 'homologacao', '--config', cfg, '--dry-run', '--outdir', path.join(pasta, 'bundle')]);
  const consulta = run('03-consulta-preflight', [path.join(codigo, 'docs/banco/homologacao/p3_preflight.mjs'), '--consulta']);
  if (!consulta.trim().startsWith('SELECT ')) throw new Error('Consulta do preflight fora do formato esperado.');
  fs.writeFileSync(path.join(pasta, 'preflight.sql'), consulta, { mode: 0o600 });
  const resumo = { preparo_p3: 'OK', revisao: sha, wrangler: '4.162.0', banco: 'gradip-homologacao', worker_url: gerado.WORKER_URL, empacotamento: 'OK', consulta_preflight: 'PRONTA_NAO_EXECUTADA', operacoes_remotas: 0, pasta };
  fs.writeFileSync(path.join(pasta, 'preparo.json'), JSON.stringify(resumo, null, 2) + '\n', { mode: 0o600 });
  console.log(JSON.stringify(resumo));
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
'@
$programa | & $node - $Codigo $ProvaP2 $pasta $wrangler $Subdominio $sha $git
if ($LASTEXITCODE -ne 0) { throw 'O preparo local do P3 ficou pendente. Nenhuma operacao remota foi solicitada pelo roteiro.' }

