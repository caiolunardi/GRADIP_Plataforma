# Rodada 053 — Medição de linhas do P2 para a DP-16

O responsável solicitou avançar após a aplicação e conferência do P2 no D1 institucional. Esta rodada prepara a medição das operações da camada de dados. [Resultado do P2](2026-11-17-052-banco-p2-migrations-homologacao.md#resultado-em-homologação)

## Método

O roteiro usa o perfil `gradip-institucional` e valida a conta e a prova do `gradip-homologacao`. Ele cria um D1 temporário com nome `gradip-dp16-...` na mesma conta e aplica os oito SQLs auditados em `f0af323`. O Wrangler abre a sessão de proxy do P1 para medir pelo binding D1 remoto. Ao terminar, o roteiro encerra a sessão e confirma a exclusão do banco criado para o ensaio. [Roteiro](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0179512bea7de832b0888031e8e1f505182f625a/docs/banco/homologacao/medir_dp16.mjs)

A carga da rodada 052 e registros fictícios de acesso, solicitações e vínculos formam o cenário. A identidade fictícia roda dentro do processo Node do ensaio. As solicitações usam a definição de catálogo do TRT no DDL anotado e exercitam as operações do núcleo. São 16 cenários de alteração e três consultas. O roteiro soma `meta.rows_read` e `meta.rows_written` da preparação da alteração, do lote e da leitura de resultado. Guarda os subtotais do lote e das consultas feitas fora dele. A carga e as verificações do ensaio ficam fora desses totais. [Cenários](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0179512bea7de832b0888031e8e1f505182f625a/docs/banco/homologacao/cenario_dp16.mjs) · [Métricas do D1](https://developers.cloudflare.com/d1/platform/pricing/)

O resultado é uma referência por operação com dados fictícios. A estimativa diária depende do volume de cada operação. A CPU das rotinas pesadas continua sendo medida conforme a implementação, pela D-041.

## Validação local

O ensaio local com o Wrangler 4.162.0 passou pelas cinco conferências de catálogo e pelos 19 cenários. Repetição, conflito de versão, recibo recente e acesso revogado produziram as respostas esperadas. As três consultas retornaram zero linhas gravadas. A conferência final encontrou zero marcas e violações de chave estrangeira.

Os controles com a API simulada verificaram a recusa de conta divergente antes da criação e a exclusão do D1 temporário após falha nas migrations ou no proxy. O fluxo completo com binding D1 local confirmou a exclusão e preservou os demais bancos da listagem simulada.

## Executar no PowerShell

Cole o bloco no PC em que o D1 de homologação foi aplicado. Ele cria o D1 temporário e a sessão de proxy na conta institucional, executa a medição e confirma a exclusão do D1 ao final.

```powershell
& {
  $ErrorActionPreference = 'Stop'
  $repo = 'D:\Projetos\GRADIP_Plataforma'
  $trabalho = Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao'
  $pasta = Join-Path $env:TEMP ('gradip-dp16-' + [guid]::NewGuid().ToString('N'))
  $zip = Join-Path $pasta 'dp16.zip'
  $codigo = Join-Path $pasta 'codigo'

  git -C $repo fetch origin refs/pull/21/head
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao buscar o PR #21.' }
  New-Item -ItemType Directory -Path $pasta | Out-Null
  try {
    $arquivos = @(
      'migrations', 'worker/banco', 'docs/banco/ddl/proposta', 'docs/banco/homologacao',
      'docs/banco/ferramentas/migracoes.mjs', 'docs/banco/ensaios/p1-local/sql.mjs',
      'docs/banco/ensaios/p1-remoto/proxy.mjs'
    )
    git -C $repo archive --format=zip "--output=$zip" '0179512bea7de832b0888031e8e1f505182f625a' @arquivos
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao extrair o roteiro da DP-16.' }
    Expand-Archive -LiteralPath $zip -DestinationPath $codigo
    node --no-warnings (Join-Path $codigo 'docs\banco\homologacao\medir_dp16.mjs') $trabalho
    if ($LASTEXITCODE -ne 0) { throw 'A medicao da DP-16 ficou pendente. Veja a mensagem acima.' }
  } finally {
    Remove-Item -LiteralPath $pasta -Recurse -Force
  }
}
```

O resumo JSON da última linha traz as contagens por cenário e `temporario_excluido: true`. As evidências detalhadas ficam em `%LOCALAPPDATA%\GRADIP\P2-homologacao\execucoes\dp16-*`.

## Resultado remoto

Em 17/11/2026, o responsável executou o roteiro `0179512` no PowerShell com a revisão `f0af323` das migrations. A saída compartilhada confirmou o catálogo em 5/5, 19 cenários medidos e `temporario_excluido: true`. As 19 linhas do resumo remoto coincidiram com as do ensaio local, incluindo as respostas e os contadores.

| Operação | Cenário | Resposta | Linhas lidas | Linhas gravadas |
|---|---|---|---:|---:|
| `PES.PESSOA.SALVAR` | criar | SUCESSO | 97 | 19 |
| `PES.PESSOA.SALVAR` | repetir | REPETICAO | 88 | 3 |
| `PES.PESSOA.SALVAR` | versão anterior | CONFLITO | 104 | 11 |
| `PES.EMAIL.SALVAR` | trocar principal | SUCESSO | 112 | 23 |
| `PES.VINCULO.SALVAR` | criar | SUCESSO | 100 | 20 |
| `PES.VINCULO.ENCERRAR` | encerrar | SUCESSO | 96 | 16 |
| `INS.HABILITACAO.SALVAR` | criar | SUCESSO | 98 | 18 |
| `DOC.ARQUIVO.RECEBER` | receber PDF | SUCESSO | 57 | 24 |
| `SOL.RECIBO.REENVIAR` | reenviar | SUCESSO | 62 | 29 |
| `SOL.RECIBO.REENVIAR` | recibo recente | CONFLITO | 63 | 11 |
| `SOL.IDENTIFICACAO.DECIDIR` | vincular | SUCESSO | 113 | 28 |
| `PES.PESSOA.INCORPORAR` | incorporar com vínculos | SUCESSO | 165 | 49 |
| `ACE.ATRIBUICAO.CONCEDER` | conceder | SUCESSO | 102 | 20 |
| `ACE.IDENTIDADE.BLOQUEAR` | bloquear | SUCESSO | 107 | 17 |
| `ACE.ATRIBUICAO.REVOGAR` | revogar e encerrar sessão | SUCESSO | 111 | 18 |
| `PES.PESSOA.SALVAR` | após revogação | NEGADO | 9 | 8 |
| `PES.PESSOA.ABRIR` | consulta do núcleo | OK | 1 | 0 |
| `SOL.PROPRIAS.CONSULTAR` | consulta do núcleo | OK | 8 | 0 |
| `AUD.EVENTOS.CONSULTAR` | consulta do núcleo | OK | 3 | 0 |

A soma dos cenários foi de 1.496 linhas lidas e 314 gravadas. A incorporação de pessoa com vínculos teve o maior consumo, com 165 lidas e 49 gravadas. Esses números cobrem a preparação, o lote e as consultas de resultado das operações medidas. O custo de criar, migrar e abastecer o banco de ensaio fica fora da soma.

Está concluída a medição por operação do núcleo para a DP-16 no P2. A estimativa diária usa os volumes por operação. A contratação para produção e as medições de CPU das rotinas pesadas seguem a D-041. Os testes em homologação com identidade real estão previstos no P3. [D-041](../DECISOES.md#d-041--aceite-do-p1-do-banco-e-preparação-local-do-p2-17112026)
