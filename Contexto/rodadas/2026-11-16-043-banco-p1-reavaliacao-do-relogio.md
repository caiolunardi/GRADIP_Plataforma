# Rodada 043 — Reavaliação do relógio e do C9 no P1 remoto

Em 16/11/2026, o responsável extraiu as divergências de `04a-cenarios.jsonl`. A rodada bruta aprovou 51 de 51 cenários no SQLite, 45 de 51 com `meta.changes` no D1 e 50 de 51 com `changes()` no D1. Com a contagem usada pelo portão, a única divergência foi C13g. Os controles de guarda das famílias C1, C12 e C13 com relógio controlado concordaram com o SQLite.

## Causa dos dois itens

- **C9.** A regra agregada exigia C9 como a divergência única, reproduzindo a mensagem encontrada no D1 local. No D1 remoto C9 concordou com o SQLite. O controle específico já confirmou a recusa da reconstrução, a preservação do esquema, zero violações de chave estrangeira e a ausência da tabela intermediária. O resultado depende desses efeitos.
- **C13g.** A suíte geral usa o relógio do executor para delimitar o intervalo de uma operação que lê a hora do D1. A prova dedicada em `04c-relogio.jsonl` registrou sucesso, UTC com milissegundos, datas iguais ao instante da decisão e zero marcas sobrando. Na amostra remota, o instante do D1 ficou 4,200 s depois do fim da janela medida no Node local e o indicador da janela do executor deu falso. A diferença entre relógios segue como medição.

## Correção e testes

O commit `6828248735233c107dff93ba45d333bcc582b018` verifica a paridade dos casos comuns com `changes()`, o C9 pelo efeito da recusa e o C13g remoto pela prova dedicada. A matriz conserva o resultado bruto de `04a` e exige as linhas de todos os casos. Na prova dedicada, confere a resposta, o formato, as datas, as marcas e a origem remota quando aplicável. Para execuções novas, o ensaio do relógio lê a hora do D1 antes e depois da unidade de trabalho no próprio lote. A janela do executor também é registrada. [Commit](https://github.com/caiolunardi/GRADIP_Plataforma/commit/6828248735233c107dff93ba45d333bcc582b018)

A matriz nova deu 55 de 55 com a evidência local arquivada e com a nova prova de relógio. O C13g com os limites do próprio D1 passou em Worker local e em proxy local. Passaram os 32 controles existentes. Os testes direcionados reproduziram o padrão remoto informado e conferiram a reprovação de alteração indevida no C9, falha na guarda C13a, datas diferentes, marca remanescente, horário fora dos limites D1, prova local em modo remoto e ausência do caso original.

## Próximo passo

Reprocessar a matriz na máquina responsável com as saídas reais salvas. O comando atualiza o checkout do ensaio e lê os registros. O resumo original de 51 de 53 e as evidências da primeira execução permanecem como referência da Rodada 042. O resultado reavaliado e a limpeza aguardam confirmação.

```powershell
$baseP1 = Join-Path $env:LOCALAPPDATA 'GRADIP\P1-e330bd6'
$codigo = Join-Path $baseP1 'codigo'
$saidas = Join-Path $baseP1 'ensaio\saidas'

git -C $codigo fetch origin refs/heads/audit/p1-retomada-binding-20261116
if ($LASTEXITCODE -ne 0) { throw 'Falha ao buscar a correcao.' }
git -C $codigo switch --detach 6828248735233c107dff93ba45d333bcc582b018
if ($LASTEXITCODE -ne 0) { throw 'Falha ao abrir a matriz corrigida.' }

node (Join-Path $codigo 'docs\banco\ensaios\p1-remoto\matriz_remota.mjs') $saidas |
  Select-Object -Last 1
```

[Primeiro resultado remoto](2026-11-16-042-banco-p1-resultado-remoto.md)
