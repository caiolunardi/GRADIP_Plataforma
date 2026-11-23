# Aplicar somente a migration 0046 na homologação

**Preparado e validado localmente em 23/11/2026.** Código alvo do PR #22: `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. O responsável confirmou o novo preparo local em `preparo-14333259e87147cb933988c1d72c9f2c`: empacotamento OK, consulta pronta, zero operações remotas. [Resumo recebido](PREPARO_RESPONSAVEL_M13_OK.json).

O comando abaixo **consulta a Cloudflare e escreve no D1 de homologação**. Ele aplica somente `0046_ace_admissoes_gmail.sql` se ainda estiver pendente. Usa o perfil Wrangler `gradip-institucional` e a prova privada original do P2 para conferir conta, nome e UUID. Preserva as 13 migrations anteriores, salva backup SQL e marcador de recuperação e confere catálogo/checksums/chaves estrangeiras após a aplicação. Não publica Worker nem cadastra contas Gmail.

## Validação do roteiro

| Prova | Resultado |
|---|---|
| Controles de aplicação com SQLite real em memória e Wrangler simulado | 26/26 |
| Controles de identidade/leitura/preflight com transporte simulado | 17/17 |
| Wrangler 4.162.0 real, exclusivamente local | 13 → 14 → 14; saída 0 |
| Pasta de migrations e catálogo | 77/77; 5/5 |
| Chaves estrangeiras | zero violações |
| Dados fictícios | duas pessoas preservadas |
| Exportação | duas exportações locais salvas; marcador/identidade simulados |
| Operação remota do auditor | nenhuma |

O ensaio local exercitou o invólucro inteiro; o transporte de D1 foi trocado, no teste, por comandos `--local`, cuja presença é exigida. Identidade da conta e marcador de Time Travel são respostas fictícias nesse ensaio, sem alegação de validação real da conta. [Resultados](VALIDACAO_0046.json) · [Controles](controles_0046.jsonl) · [Preflight](controles_preflight_0046.jsonl) · [Ensaio](wrangler_local_0046.txt).

O corpo SQL e as migrations do PR #22 não foram alterados. Os invólucros foram atualizados a partir da rodada 067: revisão fixada, fonte do preflight atualizada, DDL/migration 0046 incluídos, conferência 77/77 e estado inicial limitado ao histórico auditado de 13 ou 14 migrations. Um banco só com P2 ou prefixo incompleto é recusado. A aplicação só avança se a 0042 já estiver registrada e o catálogo das migrations anteriores for coerente. Conta/alvo são reconfirmados depois do backup.

Os controles abrangem conta/UUID divergentes, nome duplicado, configuração do alvo, falha do whoami, conta que muda depois do backup, checksum/catalogo/FK divergentes, resposta vazia ou `success: false`, backup vazio, marcador inválido, fonte 0046 alterada, SQL extra, falso sucesso, resposta perdida após 0046, segunda aplicação inconclusiva e histórico que avança durante o preparo. Nenhum destes controles autoriza prosseguir diante de uma leitura inválida.

## Execução no PC do trabalho

Pode rodar de qualquer pasta do PowerShell 5.1. É necessário o perfil institucional com acesso à conta esperada; o roteiro interrompe se isso não conferir. Os arquivos privados ficam na pasta do preparo.

```powershell
& {
  $ErrorActionPreference = 'Stop'
  $repo = 'D:\Projetos\GRADIP_Plataforma'
  $p2 = Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao'
  $preparo = Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'

  if (-not (Test-Path -LiteralPath (Join-Path $preparo 'preparo.json'))) {
    throw 'A pasta do preparo atualizado nao foi encontrada.'
  }

  git -C $repo fetch origin refs/heads/audit/chatgpt-p0-banco-claude-20261115
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao buscar o roteiro da 0046.' }

  foreach ($nome in @('conferir_preflight.mjs', 'aplicar_p3.mjs')) {
    $texto = git -C $repo show "FETCH_HEAD:docs/auditorias/banco-p3-20261123/$nome"
    if ($LASTEXITCODE -ne 0 -or -not $texto) { throw "Falha ao ler $nome." }
    [IO.File]::WriteAllLines((Join-Path $preparo $nome), [string[]]$texto)
  }

  node --no-warnings (Join-Path $preparo 'aplicar_p3.mjs') $preparo $p2
  if ($LASTEXITCODE -ne 0) { throw 'A aplicacao da 0046 ficou pendente. Preserve as saidas e envie a mensagem resumida.' }
}
```

## Resultado esperado e continuidade

No primeiro uso: `aplicacao_p3: OK`, `migrations_antes: 13`, `migrations_depois: 14`, `migrations_aplicadas: 1`, `conferencia_pasta: 77/77`, `catalogo: 5/5`, `violacoes_fk: 0`, `segunda_aplicacao: SEM_PENDENTES`, backup e marcador salvos. Se 0046 já estiver aplicada corretamente, 14 → 14 com zero migrations novas também é sucesso.

O JSON resumido aparece no console e fica em `resumo.json` na `pasta_saidas` informada. Os backups e logs completos são privados. Compartilhar somente o resumo, sem prova P2, conta, UUID ou segredos.

Se houver interrupção, guardar as saídas. Uma resposta de erro após a escrita pode deixar a 0046 já aplicada; repetir o mesmo roteiro confere o estado 14 antes de concluir, sem reaplicar o SQL. Não assumir que a migração está ausente só porque a execução foi interrompida. Este roteiro não restaura automaticamente o banco.

Depois da aplicação, concluir OAuth/Apps Script, configuração e segredos, admissão inicial e publicação isolada, pelo responsável (D-040), e executar os cenários reais H/E. O aceite integral do P3 continua pendente. [Guia Google](../banco-p3-20261118/GOOGLE_HOMOLOGACAO_INICIO.md) · [Reauditoria local](REAUDITORIA_MANDATO_13.md).


## Reproduzir as verificações locais

Em Linux, com o checkout auditado e uma instalação externa do Wrangler 4.162.0:

```bash
node --no-warnings docs/auditorias/banco-p3-20261123/testes_aplicar_0046.mjs /caminho/checkout-5c8376c
node --no-warnings docs/auditorias/banco-p3-20261123/testes_conferir_preflight_0046.mjs /caminho/checkout-5c8376c
node --no-warnings docs/auditorias/banco-p3-20261123/teste_wrangler_local_0046.mjs /caminho/ferramentas /caminho/checkout-5c8376c
```

O ensaio de CLI usa symlink de estado para a exportação local no Linux. Os testes leem a fonte auditada indicada e criam suas próprias cópias e provas fictícias fora dela. Nenhum destes comandos exige autenticação de conta.
