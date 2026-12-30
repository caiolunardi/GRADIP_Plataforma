# Reexecução independente do P3

17/11/2026, São Paulo. Código auditado e reexecutado em `61707c90f80066e8ff658eb9d600057336ba9508`. O SHA de teste do autor é `86db1aac208c6b5c8de6622c49c94ae05b49fa45`; o commit seguinte acrescenta evidências e documentação.

## Origem e isolamento

O checkout foi reconstituído do repositório privado pelo conector GitHub, a partir de uma cópia local do P2 e das alterações do PR #22. Os blobs e modos foram confrontados com a árvore recursiva do GitHub: 530 arquivos, nenhuma divergência restante. O objeto do commit foi reconstituído e seu SHA conferiu exatamente. A árvore Git é `b058cbb6b10672db809d0a87d2beefbc487fd679`. A suíte final registrou o HEAD correto e árvore limpa.

Uma primeira execução sobre os mesmos conteúdos, antes de restaurar o bit executável do roteiro e o objeto do commit original, também passou 128/128. O registro abaixo usa a reexecução posterior com o HEAD original e a árvore integral conferida. Não se apresenta um commit sintético como SHA do autor.

Só bancos D1 locais novos e dados fictícios. Google simulado, com chaves RSA locais nos testes de identidade. O roteiro remove variáveis `CLOUDFLARE_*` e desliga telemetria. A instalação externa já disponível do Wrangler 4.162.0 foi reutilizada por `WRANGLER_FERRAMENTAS`; não se reivindica instalação nova do npm nesta auditoria. Nenhum banco remoto, deploy, envio Google real ou CI.

## Comando completo

Variáveis de caminho abaixo são rótulos locais. O Node 22.23.4 estava primeiro no PATH.

```bash
WRANGLER_FERRAMENTAS="$ferramentas" \
  bash "$repo/docs/banco/ensaios/p3-local/reproduzir.sh" \
  "$trabalho_novo" "$saidas_novas"
```

Código de saída observado: **0**.

```json
{"node":"v22.23.4","npm":"11.9.0","wrangler":"4.162.0","miniflare":"5.20261113.0-beta","workerd":"1.20261113.1","commit":"61707c90f80066e8ff658eb9d600057336ba9508","arvore_limpa":true,"plataforma":"linux-x64"}
{"resumo":{"testes":128,"passam":128,"falham":0,"casos_registrados":46}}
{"resumo":{"itens":67,"ok":67,"falhos":[]}}
{"resumo":{"itens":5,"ok":5,"falhos":[]}}
```

Aplicadas 12 migrations (0001–0008 e 0041–0044) em estado local novo. A segunda aplicação retornou `No migrations to apply`. A aplicação no ambiente `homologacao` também foi **local**. As oito migrations P2 coincidem com a revisão aceita `f0af323`.

| Arquivo TAP | Testes | Passam | Falham | Pulados |
|---|---:|---:|---:|---:|
| arquitetura.tap | 11 | 11 | 0 | 0 |
| migracoes.tap | 8 | 8 | 0 | 0 |
| p3_adaptador.tap | 5 | 5 | 0 | 0 |
| p3_auditoria.tap | 9 | 9 | 0 | 0 |
| p3_autorizacao.tap | 7 | 7 | 0 | 0 |
| p3_fila.tap | 8 | 8 | 0 | 0 |
| p3_login.tap | 11 | 11 | 0 | 0 |
| regras.tap | 30 | 30 | 0 | 0 |
| unidade.tap | 39 | 39 | 0 | 0 |

## Provas adicionais

```bash
WRANGLER_FERRAMENTAS="$ferramentas" \
GRADIP_MODELO="$trabalho_novo/estado" \
  node --no-warnings provas_adversariais.mjs "$repo"
```

Código de saída observado: **0**. O programa confirma os comportamentos defeituosos do SHA auditado, portanto esse 0 não é aprovação do P3. A saída completa, curta e fictícia está em [provas_adversariais.jsonl](provas_adversariais.jsonl). B-01 e B-04 executam núcleo e fachada reais com serviços Google substituídos; B-02 e B-03 também exercem a API/rotina e o D1 local. NB-01 é simulação de representação de bytes, sem execução no Google. NB-02 usa SQLite em memória sobre os arquivos SQL entregues.

## Integridade dos registros desta execução

Os hashes abaixo identificam os arquivos brutos gerados localmente, antes de qualquer normalização de caminhos. Datas, durações e caminhos variam entre execuções; esses hashes não são critérios de igualdade entre ambientes. Os resumos e contagens foram lidos dos registros, e os logs brutos permanecem na pasta de trabalho desta auditoria. O programa e suas observações adicionais acompanham o parecer no Git.

| Arquivo local | SHA-256 |
|---|---|
| `apply_1.txt` | `7206d2612af1bcb8fda1122e7b7c62f9628cf96eb6e17c6bd12eef4a7ced17c5` |
| `apply_2.txt` | `06ff2abf0fb9d072563161bc4ee9da926f16819bf449ab7fcae7f740bf6a9a39` |
| `arquitetura.tap` | `779328900b053ab0bf27111766ca861107e7f5d6ace6375e82bdbea5f5b2e10c` |
| `campos_conferir.txt` | `208b5a051ff0a4992f1c90caf7d1a64faed4a74c8225fe6e39e78e7cc0d676a8` |
| `casos.jsonl` | `e6cf87ab30f5ddc6082250ad38e6db82483be8d3112c2a4d734fd3a5876b914d` |
| `catalogo_local.jsonl` | `fe472263c9cce8c4ac9464a461c59fc213128e47059fbfbe56b218ab6fe12baf` |
| `ddl_conferir.txt` | `5e9a50845eda177c3844030f75502c722bc071a27f9131fc02dd460b43942216` |
| `dicionario_conferir.txt` | `9e62e7c07d7e71c4364e961d4663b3a3bac148d2f1b3dc188ef3d54d7c01a7de` |
| `fk.json` | `fc456e0f54e14096015866a2238d62e3a3bfa6ea1bfbf1ead743a657b3e9a2c3` |
| `homologacao_apply.txt` | `1d7a857509fe104545f98ae7b7265022a1929d32df547d9956bb90e17f7fd36b` |
| `homologacao_dados_ficticios.txt` | `206ddce56070ef04bf908d95bb6d10b0cd38501f6a9ff30d41faf004167f9b1c` |
| `matriz.jsonl` | `540607f04ed8b9a2445001aa77bff30481f460cc10107039d0ef28c8f6534a76` |
| `migracoes.tap` | `daa954ae1ffe771b11b2681213f1c2739f5483481fab6cec4a6fb91236d87ec5` |
| `migracoes_conferir.jsonl` | `52ba06ae4a7b902ac796b1a9489a4d3b38c901184ab6b05dd3eb312504b1b048` |
| `p3_adaptador.tap` | `df87d92148b2c579d88a8c205140812ee2e84540e3d15fe0812b2eb2783b09d3` |
| `p3_auditoria.tap` | `7f1e868ae8be4033efa682ccd157cdd30bd5ec28f83cebe48107ad17d4eecbe1` |
| `p3_autorizacao.tap` | `d1c858467d6bfe873b0537e4916f3d2a67677cf98f58329cfc67ee1067e5a9c4` |
| `p3_fila.tap` | `3de7adf0452ffb2b12f515ecd0e86d2efb14837359bb7b43385d78d19699fee9` |
| `p3_login.tap` | `8c095b3d40f6f92acd274359186af3b6919d68d0ce76db57eb0465bb99acb782` |
| `regras.tap` | `f6a9c7a7ff999487001fe8fd0104509f228b54179a9c71ea110d440cdbcb1895` |
| `retrato.json` | `c0c34ccdfd14115e3cb4b57253d04a4fef530ad15da29f3d15eb94574e78b168` |
| `unidade.tap` | `9abf0e86222634af2d9b0209a9423eb380d55189126b6c774861014eb943beac` |
| `versoes.json` | `e93012732e4631af91efe263bbda985e919a895ff02686e4d8e112b94bc53fac` |
| `provas_adversariais.mjs` | `4d160529df3461e75fa0292f80b01e49b3ee542b6a068fa001525f570ddc7569` |
| `provas_adversariais.jsonl` | `b0044f60e6a87c9928bf29d31bce9a6372a49facd2eebad6d3895a4d98bb908c` |
