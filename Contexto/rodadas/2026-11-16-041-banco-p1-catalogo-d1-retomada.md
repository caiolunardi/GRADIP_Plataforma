# Rodada 041 — Catálogo do D1 e retomada do binding

Na retomada remota em `4a699d4`, a leitura da foto inicial passou e registrou 103 tabelas e 388 linhas. O primeiro processo de cenários parou em C8 com `SQLITE_AUTH`, na chamada de `contagens(db)`. O contador listava as tabelas em `sqlite_master` e excluía apenas nomes SQLite. Esse caminho alcança tabelas que o D1 mostra no catálogo e protege de consultas, como `_cf_KV`. O transcript contém a causa SQLite e o ponto da chamada. [Documentação do D1](https://developers.cloudflare.com/d1/best-practices/import-export-data/)

C8 já havia gravado dados sintéticos antes da contagem. A etapa parou antes da volta à foto. O estado atual exige a foto original de antes do binding como ponto de partida.

## Correção verificada

O commit `2606eb39bf0b27ee679fbea595b6b3529a1ae127` usa o mesmo filtro de catálogo nos cenários, no retrato e na conferência de tipos. O binding remonta a biblioteca a partir do `ddl.mjs` do SHA de partida e registra seu hash. Ao encontrar uma foto já salva em modo remoto, o roteiro confirma o alvo, confere se o registro do D1 corresponde às migrations iniciais e restaura a foto original antes dos cenários. Na saída, volta a essa mesma foto. Uma lista de migrations divergente interrompe o processo antes da restauração. [Commit](https://github.com/caiolunardi/GRADIP_Plataforma/commit/2606eb39bf0b27ee679fbea595b6b3529a1ae127)

Reproduzi `SQLITE_AUTH` com a consulta anterior e um autorizador SQLite que recusa leituras de uma tabela reservada de teste. A consulta corrigida contou só as tabelas do aplicativo. Os 51 resultados SQLite dos cenários foram idênticos e as formas A e B e a carga de ensaio reproduziram os mesmos bytes. Três testes com D1 fictício passaram na primeira execução, na retomada com resíduos de uma tentativa anterior e na recusa com uma migration adicional. Também passaram 32 de 32 controles existentes e as dez etapas locais, com 55 de 55 itens e 100 somas de evidência conferidas.

## Execução pelo responsável

O próximo passo é validar `2606eb39bf0b27ee679fbea595b6b3529a1ae127` na conta institucional, com a mesma pasta `ensaio`, a foto original e o D1 descartável. As 18 migrations da forma A já foram aplicadas. A decisão de aceite continua dependente dos resultados remotos, da recuperação e da limpeza.

```powershell
$baseP1 = Join-Path $env:LOCALAPPDATA 'GRADIP\P1-e330bd6'
$codigo = Join-Path $baseP1 'codigo'
$trabalho = Join-Path $baseP1 'ensaio'
$prova = Get-Content -LiteralPath (Join-Path $trabalho 'prova.json') -Raw | ConvertFrom-Json
$env:CLOUDFLARE_ACCOUNT_ID = $prova.conta_esperada

git -C $codigo fetch origin refs/heads/audit/p1-retomada-binding-20261116
if ($LASTEXITCODE -ne 0) { throw 'Falha ao buscar a correcao.' }
git -C $codigo switch --detach 2606eb39bf0b27ee679fbea595b6b3529a1ae127
if ($LASTEXITCODE -ne 0) { throw 'Falha ao abrir o commit corrigido.' }

& (Join-Path $codigo 'docs\banco\ensaios\p1-remoto\prova_remota.ps1') `
  -Modo Remoto -Trabalho $trabalho -ContaEsperada $env:CLOUDFLARE_ACCOUNT_ID `
  -G0 'P1 G0 registrado em canal reservado' -Etapas binding,controles,medicoes,recuperacao
```
