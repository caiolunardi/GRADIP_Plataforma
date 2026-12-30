# Rodada 052 — Aplicação do P2 em homologação

Em 17/11/2026, o responsável autorizou aplicar as migrations `0001` a `0008` e carregar os dados fictícios no D1 `gradip-homologacao`. A execução cabe ao responsável no PowerShell, conforme D-040. A criação e a confirmação da conta estão na rodada 051. [D-043](../DECISOES.md#d-043--aplicação-do-p2-em-homologação-17112026) · [Rodada 051](2026-11-17-051-banco-p2-aceite-criacao-homologacao.md#d1-de-homologação-confirmado)

## Roteiro conferido

O commit `e2fae44` do PR #21 acrescenta `aplicar_p2.mjs`. O pacote de operação conserva as oito migrations de `f0af323` e o arquivo `dados_ficticios.sql`. O roteiro usa o Wrangler 4.162.0 com o perfil `gradip-institucional`. Ele valida a conta e o UUID contra a prova local, confere o histórico existente, aplica os arquivos pendentes e valida o catálogo com o verificador do P2. Antes do SQL da carga, grava um bookmark do Time Travel, conforme a seção 6 de `GOVERNANCA.md`. A carga registra o evento de manutenção e quatro alterações. Uma leitura final verifica as contagens e as chaves estrangeiras. [Roteiro](https://github.com/caiolunardi/GRADIP_Plataforma/blob/b6f0b88a421a5689a1e224a51276cdb1472a092c/docs/banco/homologacao/aplicar_p2.mjs)

Reproduzi a execução com Node 22.23.4 e Wrangler 4.162.0, usando D1 local para as operações de esquema e carga, com respostas fictícias para conta, listagem e Time Travel. O ensaio inicial confirmou oito migrations, 47 verificações de pasta, cinco do catálogo, duas pessoas fictícias e zero violações de chave estrangeira. A segunda execução reconheceu a carga existente e só leu. Os controles cobriram conta e UUID divergentes, retomada após duas migrations aplicadas, bookmark inválido e interrupção durante a carga.

## Retomada no Windows em `b6f0b88`

A primeira tentativa do responsável, com o pacote `e2fae44`, parou em “A conferência da pasta de migrations do P2 falhou”. Isso ocorreu na validação local dos arquivos, antes das chamadas ao D1.

Reproduzi a parada com `git -c core.autocrlf=true archive --format=zip`: o export do DDL veio com CRLF e as migrations vieram com LF. O SQLite preservou as quebras no `sqlite_master`, e só a comparação M-08 reprovou. Em `b6f0b88`, o verificador executa o recorte do DDL com quebras LF na comparação e o roteiro informa o nome da checagem se houver falha. O commit altera dois arquivos JavaScript. O pacote usa os mesmos SQLs auditados em `f0af323`. [Correção](https://github.com/caiolunardi/GRADIP_Plataforma/compare/e2fae44aacf119f6b3ffa4f2a556b41d1a2fd271...b6f0b88a421a5689a1e224a51276cdb1472a092c)

O ZIP com CRLF no DDL passou de 46/47 para 47/47. Os controles de alteração real no DDL (M-08) e de CRLF em um arquivo de migration (M-07) foram rejeitados. A execução com D1 local completou oito migrations, cinco conferências do catálogo, carga de duas pessoas fictícias e zero violações de FK. A reexecução reconheceu a carga existente. O ensaio local completo do P2 passou em 86/86 testes.

## Executar no PowerShell

Cole o bloco no computador em que o D1 foi criado. Se o clone estiver em outra pasta, ajuste `$repo`. O pacote é extraído de um commit fixo para uma pasta temporária. As evidências da aplicação ficam em `%LOCALAPPDATA%\GRADIP\P2-homologacao\execucoes`.

```powershell
& {
  $ErrorActionPreference = 'Stop'
  $repo = 'D:\Projetos\GRADIP_Plataforma'
  $trabalho = Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao'
  $pacote = Join-Path $env:TEMP ('gradip-p2-' + [guid]::NewGuid().ToString('N'))
  $zip = Join-Path $pacote 'p2.zip'
  $codigo = Join-Path $pacote 'codigo'

  git -C $repo fetch origin refs/pull/21/head
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao buscar o PR #21.' }
  New-Item -ItemType Directory -Path $pacote | Out-Null
  try {
    $arquivos = @(
      'migrations', 'docs/banco/ddl/proposta', 'docs/banco/homologacao',
      'docs/banco/ferramentas/migracoes.mjs', 'docs/banco/ensaios/p1-local/sql.mjs'
    )
    git -C $repo archive --format=zip "--output=$zip" 'b6f0b88a421a5689a1e224a51276cdb1472a092c' @arquivos
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao extrair a revisao do P2.' }
    Expand-Archive -LiteralPath $zip -DestinationPath $codigo
    node --no-warnings (Join-Path $codigo 'docs\banco\homologacao\aplicar_p2.mjs') $trabalho
    if ($LASTEXITCODE -ne 0) { throw 'A aplicacao do P2 ficou pendente. Veja a mensagem acima.' }
  } finally {
    Remove-Item -LiteralPath $pacote -Recurse -Force
  }
}
```

## Resultado em homologação

Em 17/11/2026, o responsável executou o roteiro do PR #21 em `b6f0b88` no PowerShell, conforme a D-043. O terminal exibiu a aplicação das migrations pendentes e a carga dos dados fictícios. Esta foi a linha final compartilhada pelo responsável.

```json
{"banco":"gradip-homologacao","revisao":"f0af323","migrations":8,"catalogo":"5/5","carga":"aplicada","pessoas_ficticias":2,"violacoes_fk":0}
```

A revisão `f0af323` identifica os SQLs auditados. As cinco conferências validaram a igualdade do esquema, a ordem em `d1_migrations`, a concordância com `sis_migracoes_registro`, os checksums e as chaves estrangeiras. A leitura após a carga confirmou duas pessoas fictícias e nenhuma violação de chave estrangeira. O resumo, a conferência do catálogo e o bookmark anterior à carga foram gravados pelo roteiro na pasta local de evidências.

A aplicação e a conferência remota previstas na D-043 estão concluídas. Ficam pendentes as medições de linhas lidas e gravadas por operação para a DP-16. Os testes em homologação que exigem identidade real estão previstos no P3. [Ensaio P2](https://github.com/caiolunardi/GRADIP_Plataforma/blob/b6f0b88a421a5689a1e224a51276cdb1472a092c/docs/banco/ensaios/P2.md#8-o-que-fica-para-a-homologação)
