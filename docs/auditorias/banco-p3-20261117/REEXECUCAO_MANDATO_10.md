# Reexecu��o independente do mandato 10

17/11/2026, S�o Paulo.

Objeto: PR #22 em `1e9b1ff7ef40e99f4f2a37baa774204f301f8af2`. �rvore Git `7160d93c647ddf7d6acf8e0d68d515bd95c99f94`; 562 blobs conferidos e checkout limpo. O commit de c�digo do autor � `28ba8ca9b5a6eb30a7d1711d4623d96a72be3489`, com diferen�a apenas documental para o HEAD.

## Resultado observado

**149 testes, 148 passam, 1 falha; 70 casos; sa�da 1 do roteiro completo.** Todos os 21 testes novos do mandato 10 passam. A falha � a fixture I-3 (`InvalidEscapeCharacter` ao interpolar caminho Windows em JSONC), detalhada no parecer. Migrations 72/72, cat�logo do D1 local vazio 5/5 e cat�logo da expans�o de P2 povoado 5/5. Segunda aplica��o sem migrations pendentes; verifica��es FK aprovadas pelos cat�logos.

O controle externo que muda somente a serializa��o da fixture I-3 passa 1/1. O resultado bruto do HEAD continua 148/149; n�o foi substitu�do pelo controle, nem atribu�do 149/149 a esta execu��o. O resultado Linux 149/149 do autor est� documentado no PR e n�o � a contagem desta m�quina.

```json
{"node":"v24.18.0","npm":"11.16.0","wrangler":"4.162.0","miniflare":"5.20261113.0-beta","workerd":"1.20261113.1","commit":"1e9b1ff7ef40e99f4f2a37baa774204f301f8af2","arvore_limpa":true,"plataforma":"win32-x64","roteiro":"transcricao Node/Windows do reproduzir.sh, fora do checkout"}
{"resumo":{"testes":149,"passam":148,"falham":1,"casos_registrados":70}}
{"migrations":{"itens":72,"ok":72,"falhos":[]},"catalogo_vazio":{"itens":5,"ok":5,"falhos":[]},"catalogo_p2_povoado":{"itens":5,"ok":5,"falhos":[]}}
```

| TAP | Testes | Passam | Falham | Pulados |
|---|---:|---:|---:|---:|
| arquitetura.tap | 11 | 11 | 0 | 0 |
| migracoes.tap | 8 | 7 | 1 | 0 |
| p3_adaptador.tap | 5 | 5 | 0 | 0 |
| p3_auditoria.tap | 9 | 9 | 0 | 0 |
| p3_autorizacao.tap | 7 | 7 | 0 | 0 |
| p3_correcoes_adaptador.tap | 7 | 7 | 0 | 0 |
| p3_correcoes_bilhete.tap | 7 | 7 | 0 | 0 |
| p3_correcoes_reconciliacao.tap | 1 | 1 | 0 | 0 |
| p3_ensaio_homologacao.tap | 4 | 4 | 0 | 0 |
| p3_fila.tap | 8 | 8 | 0 | 0 |
| p3_login.tap | 11 | 11 | 0 | 0 |
| p3_transicao_0042.tap | 2 | 2 | 0 | 0 |
| regras.tap | 30 | 30 | 0 | 0 |
| unidade.tap | 39 | 39 | 0 | 0 |

## M�todo e comandos

O ambiente � Windows com Node 24.18.0 e npm 11.16.0, diferente do Node 22.23.4/npm 10.9.9 declarado pelo autor. Wrangler, Miniflare e workerd foram mantidos nas vers�es da refer�ncia. A instala��o do Wrangler ficou fora do checkout; as migrations/DDL/testes do PR n�o foram alterados.

Foi usada a transcri��o [reexecutar-windows.mjs](reexecutar-windows.mjs) dos passos de `p3-local/reproduzir.sh`: confer�ncias, banco vazio, reaplica��o, FK/cat�logo, P2 povoado e expans�o, 14 testes e matriz. O Bash original n�o foi executado. A transcri��o usa JSON.stringify para os caminhos da configura��o tempor�ria do P2; n�o altera o teste I-3 original que apresentou a falha. Os argumentos opcionais permitem apontar o checkout no Windows.

```powershell
node .\reexecutar-windows.mjs $ferramentas auditoria $checkoutP3
```

`$ferramentas` cont�m wrangler@4.162.0; `$checkoutP3` aponta o HEAD auditado. O programa grava `trabalho-auditoria` e `saidas-auditoria` ao lado dele e exige trabalho vazio. A execu��o registrada usou o r�tulo `nativo`. Vari�veis CLOUDFLARE_* s�o retiradas do filho; flags de telemetria ficam desabilitadas; comandos D1 t�m --local. Nenhuma API Google real � chamada.

Uma tentativa anterior no executor restrito foi interrompida por aus�ncia de progresso e n�o serve para estas contagens. A execu��o nativa terminou todos os 149 testes, e seus processos auxiliares foram conferidos no encerramento.

## Provas direcionadas

```powershell
node .\provas_residuos.mjs $checkoutP3
node .\controle_i3_windows.mjs $ferramentas $checkoutP3 $estadoMigrado
```

O primeiro comando saiu 0 por **reproduzir defeitos**, com documento parcial/vazio indevidamente PRONTO, tr�s entradas inv�lidas de preflight aceitas e controles positivos de documento completo e reserva vigente. Usa os servi�os Google simulados do pr�prio PR e o n�cleo/fachada reais, sem D1 remoto. Seu resultado est� em [provas_residuos.jsonl](provas_residuos.jsonl).

O segundo gera uma c�pia externa do teste I-3, corrige s� a serializa��o do caminho e roda apenas esse caso. Saiu 0, um teste, um passa; sa�da em [controle_i3_windows.tap](controle_i3_windows.tap). N�o altera o checkout nem aprova o conjunto do P3. `$estadoMigrado` � o estado D1 local j� criado pelo roteiro completo.

## Evid�ncias e limites

Os 14 TAPs completos est�o reunidos em [SUITE_MANDATO_10.txt](SUITE_MANDATO_10.txt), com caminhos locais substitu�dos por r�tulos e cores de terminal removidas. Nenhum dado institucional, segredo, token ou Google real foi usado. Datas, dura��es e caminhos variam entre ambientes. As regress�es no c�digo antigo 61707c9 publicadas pelo autor foram inspecionadas; n�o se declara nova execu��o independente delas nesta rodada.

O comportamento real de Google Docs/Drive/Gmail, o ID token do Apps Script, CORS do envio direto, cotas e tempos reais continuam como provas de homologa��o. N�o houve merge, deploy, D1 remoto, cria��o de gatilho, envio real ou altera��o na branch do autor.

## Integridade dos arquivos publicados

| Arquivo | SHA-256 |
|---|---|
| `REAUDITORIA_MANDATO_10.md` | `ba54bfb9c7d63ee2c979fe304f5884ef071ecbd4d1b78525046ac47ab5dd3487` |
| `MANDATO_11.md` | `9609b5b168dcb4f76629a69a2e582f9037d88fc2b61925d7586f5620e34c9bc0` |
| `provas_residuos.mjs` | `3c584b32bc1a5db3ccfd75223717e8a5f2deb16a29e42bdbe61bb734a79cffdf` |
| `provas_residuos.jsonl` | `6e78aa08a95f802534ad508975499c7fb6423d5426c5d8f13be7d3c0d6a4e9df` |
| `controle_i3_windows.mjs` | `834dae9ea0fd350889a2a779db88f88804757d040b426ace94aae6cb06882fe6` |
| `controle_i3_windows.tap` | `3d25eadf64224d2a73b4bef5493a11b66522d4e5aa6d7f1b39198d8745f7e793` |
| `reexecutar-windows.mjs` | `0dfdd791ab542b9ac234c084831d3da34f07d2c0730283be590cfaac03ae6508` |
| `SUITE_MANDATO_10.txt` | `aa25bad3e00e77b385c93cbf852642ad7916fb3fb2c97e07058e6a35a59b8e36` |
