# Rodada 042 — Primeira matriz da prova remota do P1

Em 16/11/2026, a execução na conta institucional concluiu as etapas de binding, controles, medições e recuperação, com `2606eb3` para a retomada. O resultado da matriz foi **51 de 53 itens**, com o aceite do P1 em aberto.

## Evidência remota

- As 18 migrations da forma A entraram no D1 descartável. O binding completou os processos de cenários, recusa no lote e relógio. Ao final da etapa o banco voltou à foto, com o esquema original, integridade confirmada e zero violações de chave estrangeira.
- Os controles carregaram os dados fictícios e aplicaram a 0041. As três variantes de controle da 0042 falharam conforme o desenho do ensaio e preservaram o banco. A reconstrução da seção 6 passou. A 0043, com violação proposital na última instrução, falhou e preservou esquema e dados.
- O lote típico de oito instruções apresentou mediana de 195 ms em 20 execuções nas condições do ensaio.
- A cópia SQL reordenada foi reimportada e conferiu com o ponto de partida. O Time Travel confirmou a mudança de controle, reconfirmou o alvo antes da restauração, voltou ao ponto e removeu a mudança. A cópia exportada ficou íntegra e sem violações de chave estrangeira. Os dois eventos do selo foram conferidos.

## Itens pendentes

- **G-D1-03 / H-P1-04.** A matriz não confirmou a equivalência esperada dos cenários C1 a C13 entre o D1 e o SQLite na contagem por `changes()`. O C9 tem tratamento separado na matriz.
- **G-D1-01.** A matriz não confirmou todos os casos de guarda, classificação e recusa das famílias C1, C12 e C13.

As duas verificações leem `04a-cenarios.jsonl`. O log do console contém o resumo da matriz. A próxima análise usa as linhas filtradas do arquivo de cenários, preservando o D1 e os registros da execução.

```powershell
$arquivo = Join-Path $env:LOCALAPPDATA 'GRADIP\P1-e330bd6\ensaio\saidas\04a-cenarios.jsonl'

Get-Content -LiteralPath $arquivo -Encoding UTF8 |
  ForEach-Object { $_ | ConvertFrom-Json } |
  Where-Object {
    $_.resumo_cenarios -or (
      $_.id -match '^C\d+[a-z]?$' -and (
        $_.sqlite -ne $_.d1_changes -or
        $_.sqlite -ne $_.d1_meta_changes -or
        ($_.id -match '^C(1[a-d]|12|13)' -and $_.d1_changes -ne $true)
      )
    )
  } |
  ForEach-Object { $_ | ConvertTo-Json -Depth 6 -Compress }
```

[Retomada anterior](2026-11-16-041-banco-p1-catalogo-d1-retomada.md)
