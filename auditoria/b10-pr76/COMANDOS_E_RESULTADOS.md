# Comandos e resultados — auditoria B10

Ambiente: Linux, Node v22.23.5, checkout destacado em `b66f3c2a8079a8254aea3876e75efc03f3171661`. `npm ci` concluiu e instalou 111 pacotes do lockfile. Dados fictícios. D1 local do Wrangler, sem conta remota. O legado foi clonado e destacado em `01f944dd429880365e681a8cfb2c3746f5243930`.

Falha de comando por hash divergente está separada abaixo. Não é falha de ambiente: o checkout do legado é o commit pedido e os arquivos abrem.

## Reexecutados e confirmados

| Comando | Resultado |
| --- | --- |
| `npm run test:b10` | 40 testes, 40 passaram, saída 0 |
| `npm test` | 189 testes, 189 passaram, saída 0 |
| `node scripts/testar-b7.mjs` | 103 testes, 103 passaram, saída 0 |
| `node scripts/testar-b7.mjs --auditoria` | 14 testes, 14 passaram, saída 0 |
| `node docs/banco/ferramentas/migracoes.mjs conferir` | 167 itens, 167 ok, 32 migrations, saída 0 |
| `node --no-warnings docs/banco/ferramentas/ddl.mjs conferir` | 51 cenários ok, 15 planos de consulta usando índice, saída 0 |
| `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir` | dicionário e 8 diagramas de acordo, saída 0 |
| `node --check` em cada `.js`, `.mjs` e `.cjs` fora de `node_modules` e `dist` | 0 erros. A contagem do commit, sem os dois scripts desta auditoria e sem o JavaScript gerado do OCR, é 356. Com os dois scripts desta auditoria, 358. Depois de preparar o OCR local, o diretório ganha mais 14 arquivos JavaScript ignorados pelo Git. A alegação “358 arquivos” não identifica o conjunto; o que se confirma é a ausência de erro de sintaxe nos fontes. |

## Comparação com o legado

```text
node scripts/comparar-legado-b10.mjs /caminho/do/legado-fixado
```

Saída 1. O script para em `Configuracao.gs` porque o SHA-256 do arquivo no commit `01f944dd` não é o de `docs/estrutura/PROVENIENCIA.json`. Os outros 11 caminhos do manifesto também divergem. Não é fim de linha: a contagem de retorno de carro é zero e o conteúdo do blob Git é o mesmo do arquivo de trabalho.

Em seguida, só nesta auditoria, a trava de hash foi desligada num runner temporário que não entrou no repositório. Sobre os mesmos arquivos do commit fixado, as 14 comparações deram resultado idêntico. Isso confirma o comportamento desses cenários. Não confirma o manifesto de hashes nem faz o comando documentado passar.

## Testes próprios

```text
node --test --test-concurrency=1 auditoria/b10-pr76/testes/auditoria-independente.test.mjs
node auditoria/b10-pr76/testes/expansao-0064.mjs
```

Os seis casos do arquivo de teste passaram. Dois deles passam porque o defeito existe: o catálogo troca a carga horária de 47 para 45 ao mudar o crédito, e recusa crédito 100; o curso atendido numa disciplina do IP faz a gravação inteira falhar e não altera a versão. Os outros quatro confirmam comportamento esperado: notação inválida, grupos e observação interna, zero, repetição divergente, validade de seis horas do recibo, ausência de e-mail e de solicitação, e a separação de permissão.

A expansão aplicou as migrations até a 0063 (31 registros), inseriu duas disciplinas fictícias, uma oferta e um código anterior, aplicou a 0064 e aplicou de novo. A disciplina com oferta ficou marcada como origem Júpiter, com observação de grade, seleção e versão 3 preservadas. O cadastro manual permaneceu sem essa marca e com a nota interna. A segunda aplicação não duplicou o registro da 0064. Saída `EXPANSAO_OK`.

## Não reexecutados

Não rodei o banco completo (`tests/banco/*.test.mjs`, alegação 371), a suíte do operador (alegação 36), os builds dos portais nem as jornadas Chromium. Também não houve dois clientes HTTP simultâneos nem arquivo real do Júpiter. A preparação do OCR local foi executada para contar os arquivos gerados; o reconhecimento de uma página no navegador, não.

## Modelo e fonte

SHA-256 de `public/ocr-b10/por.traineddata`: `c4932b937207a9514b7514d518b931a99938c02a28a5a5a553f8599ed58b7deb`.

SHA-256 de `tests/estrutura/fontes/LiberationSerif-Regular.ttf`: `705903ae1382f0150f115d6f10a30f5b2f3d6ade649c474afe6366c39174fb65`.

Lockfile: `tesseract.js` e `tesseract.js-core` 7.0.0, `pdfjs-dist` 6.5.438. Batem com a proveniência. A licença do modelo está em `public/ocr-b10/LICENSE.modelo.txt`.
