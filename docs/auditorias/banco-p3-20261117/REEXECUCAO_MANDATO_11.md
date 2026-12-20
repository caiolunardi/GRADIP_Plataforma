# Reexecu��o independente do mandato 11 do P3

17/11/2026, S�o Paulo.

## Fonte e vers�es

PR #22, HEAD `2a904de5e6c2fe79e2bd1e6343dda56e241f8c39`, �rvore `a74b5244109d85e8241226f14d1b4e0d188c7385`. Checkout reconstitu�do pelo conector GitHub, a partir do checkout anterior conferido, com 42 arquivos de delta validados como blobs Git. A �rvore integral de 567 arquivos e o objeto do commit original conferem. Git status limpo antes e depois da execu��o. C�digo do autor em `fdcc057`; diferen�a apenas de documenta��o e evid�ncias at� o HEAD. Nenhuma migration foi alterada desde o SHA anterior `1e9b1ff`.

A execu��o do auditor � Windows/Node 24.18.0/npm 11.16.0. Wrangler 4.162.0, Miniflare 5.20261113.0-beta e workerd 1.20261113.1 coincidem com a refer�ncia. Foi reutilizada a instala��o externa fixada do Wrangler, sem alterar depend�ncias do projeto. A execu��o Linux/Node 22 do autor � evid�ncia separada.

```json
{"node":"v24.18.0","npm":"11.16.0","wrangler":"4.162.0","miniflare":"5.20261113.0-beta","workerd":"1.20261113.1","commit":"2a904de5e6c2fe79e2bd1e6343dda56e241f8c39","arvore_limpa":true,"plataforma":"win32-x64","roteiro":"transcricao Node/Windows do reproduzir.sh, fora do checkout"}
```

## Roteiro completo

No Windows foi reutilizada a transcri��o Node [reexecutar-windows.mjs](reexecutar-windows.mjs), j� publicada na auditoria anterior e copiada fora do checkout. Ela executa os mesmos passos do roteiro Bash: DDL/dicion�rio/campos/migrations, D1 local vazio, reaplica��o, FK/cat�logo, P2 povoado e expans�o, todos os testes e matriz. A lista de arquivos de teste � descoberta na pasta e incluiu os 15 arquivos desta entrega. O Bash original n�o foi executado nesta m�quina.

```powershell
node .\reexecutar-windows.mjs $ferramentas mandato11 $checkoutP3
```

Os caminhos s�o par�metros locais; `$ferramentas` cont�m wrangler@4.162.0, e `$checkoutP3` aponta o HEAD auditado. A execu��o registrada usou o r�tulo `nativo` numa pasta externa pr�pria desta rodada. O programa exige pasta de trabalho vazia e escreve as sa�das ao lado do roteiro. Vari�veis CLOUDFLARE_* s�o removidas do filho, telemetria desabilitada e todos os comandos D1 usam --local.

**Sa�da observada: 0; 159 de 159 testes; 100 casos; nenhum pulado.** Confer�ncias da pasta de migrations 72/72; cat�logo 5/5 no D1 local vazio e 5/5 na expans�o de P2 povoado. Nas duas configura��es, segunda aplica��o sem pend�ncia e FK conferida. S�o 13 arquivos de migration (0001-0008 e 0041-0045), n�o 72 migrations.

```json
{"resumo":{"testes":159,"passam":159,"falham":0,"casos_registrados":100}}
{"migracoes":{"itens":72,"ok":72,"falhos":[]},"catalogo_vazio":{"itens":5,"ok":5,"falhos":[]},"catalogo_p2_povoado":{"itens":5,"ok":5,"falhos":[]}}
```

| Arquivo TAP | Testes | Passam | Falham | Pulados |
|---|---:|---:|---:|---:|
| arquitetura.tap | 11 | 11 | 0 | 0 |
| migracoes.tap | 9 | 9 | 0 | 0 |
| p3_adaptador.tap | 5 | 5 | 0 | 0 |
| p3_auditoria.tap | 9 | 9 | 0 | 0 |
| p3_autorizacao.tap | 7 | 7 | 0 | 0 |
| p3_correcoes_adaptador.tap | 7 | 7 | 0 | 0 |
| p3_correcoes_bilhete.tap | 7 | 7 | 0 | 0 |
| p3_correcoes_reconciliacao.tap | 1 | 1 | 0 | 0 |
| p3_ensaio_homologacao.tap | 4 | 4 | 0 | 0 |
| p3_fila.tap | 8 | 8 | 0 | 0 |
| p3_login.tap | 11 | 11 | 0 | 0 |
| p3_residuos.tap | 9 | 9 | 0 | 0 |
| p3_transicao_0042.tap | 2 | 2 | 0 | 0 |
| regras.tap | 30 | 30 | 0 | 0 |
| unidade.tap | 39 | 39 | 0 | 0 |

## Provas adicionais e controle anterior

```powershell
node .\provas_aceite_m11.mjs $checkoutP3 corrigido
node .\provas_aceite_m11.mjs $checkoutAnterior controle-anterior
```

O programa independente usa o n�cleo e a fachada reais com os servi�os Google simulados da respectiva revis�o. Exercita documento parcial, vazio e completo/repetido; a CLI real de preflight --resultado recebe as entradas inv�lidas e os quatro estados leg�timos. Nenhum D1 remoto ou Google real � necess�rio.

`$checkoutP3`: 18/18 casos, sa�da 0. `$checkoutAnterior` em `1e9b1ff`: 5 controles passam e 13 casos divergem do contrato corrigido, sa�da 1. Nos casos de documento incompleto, o anterior retorna SUCESSO; em entradas inv�lidas do preflight, h� libera��o indevida ou sa�da/forma diferente da contratada. O n�mero 13 inclui diferen�as de formato/c�digo de erro; n�o se apresenta como 13 vulnerabilidades distintas.

```json
{"corrigido":{"casos":18,"passam":18,"falham":0,"rotulo":"corrigido","somente_local":true},"controle_anterior":{"casos":18,"passam":5,"falham":13,"rotulo":"controle-anterior","somente_local":true}}
```

## Evid�ncias e limites

Os 15 TAPs completos est�o em [SUITE_MANDATO_11.txt](SUITE_MANDATO_11.txt), com caminhos locais rotulados e cores removidas. O [RESUMO_MANDATO_11.json](RESUMO_MANDATO_11.json) cont�m as contagens e vers�es. As observa��es adicionais est�o em [provas_corrigido.jsonl](provas_corrigido.jsonl) e [provas_controle-anterior.jsonl](provas_controle-anterior.jsonl). Dura��es, datas e caminhos variam entre ambientes.

Esta reexecu��o homologa tecnicamente a parte local examinada, com dados fict�cios. N�o comprova o token real do Apps Script, dom�nios/cookies/CORS no navegador, efeitos reais no Google, cotas, custos/CPU de produ��o ou recupera��o remota. Esses itens seguem o roteiro de homologa��o. N�o houve merge, deploy, D1 remoto, gatilho, e-mail ou arquivo real. A branch do autor n�o foi alterada.

## Integridade dos arquivos publicados

| Arquivo | SHA-256 |
|---|---|
| `ACEITE_TECNICO_P3_LOCAL.md` | `54bee23d3051f283ad9840e6f3ae5fea11729ce39e82a2a02421f567bc69a5e0` |
| `provas_aceite_m11.mjs` | `71c6aebc8634345ddf4798680204274f416b7a672ed9a38f0cbb8adcf4218ffd` |
| `provas_corrigido.jsonl` | `8e7c9f116ad1fc10a8bc28e786b1c5a494afdc69616f8452cc6a3b07d2549470` |
| `provas_controle-anterior.jsonl` | `bbad72844ec962baa285c10ae260f16bf0794d76dfb69d84ffb5b852dfb39219` |
| `SUITE_MANDATO_11.txt` | `cd8b72c0f7d5489f09e3a2433cefa84f2cc0f74ac878a3ef30dc288e6d5fc139` |
| `RESUMO_MANDATO_11.json` | `f6ac0eb4250e626b7e9b8c6bd390449a5abe397adc3117514294d29f4161e3ef` |
