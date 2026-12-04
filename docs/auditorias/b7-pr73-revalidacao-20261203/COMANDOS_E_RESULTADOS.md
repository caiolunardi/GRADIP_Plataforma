# Comandos e resultados — revalidação B7

Node 24.22.3, npm 11.19.1, Wrangler 4.170.0 e Chromium 158 já instalados na rodada anterior. O lockfile não mudou entre `fa74994` e `7c19378`; não repeti `npm ci`. Modelo D1 local já migrado, o mesmo das 31 migrations, que são idênticas nos dois commits. Nenhum comando publicou ou usou serviço remoto.

## SHA

| Momento | Head do PR |
|---|---|
| Início | `7c1937814ca04d735343c44b31436ca397d415d1` |
| Encerramento | o mesmo |

Árvore `c44eb53675db4d28f0af1437a0f2c5e46f5b8660`. Pai `fa74994d038ccd99829295c61c6f7e47b54b1893`.

Os blobs dos seis arquivos originais de `tests/auditoria-b7/` coincidem com o manifesto e com o commit `5d819f0`. Só foi acrescentado `PROVENIENCIA.json`. As asserções não foram editadas.

## Antes, código `fa74994` com os testes originais

| Comando | Saída | Contagem |
|---|---|---|
| `node --test --test-concurrency=1 tests/auditoria-b7/*.test.mjs` | 1 | 14 testes, 10 aprovações, 4 falhas |

As quatro falhas são exatamente os casos de retenção sem aviso, divergência que reescreve a ficha, conta remetente que ainda altera a ficha, e leitura sem resumo.

## Depois, código `7c19378`

| Comando | Saída | Observado | Declarado |
|---|---|---|---|
| `npm run test:b7:auditoria` | 0 | 14/14 | 14/14 |
| `npm run test:b7` | 0 | 78/78 | 78/78 |
| `npm run test:frontend` | 0 | 173/173 | 173/173 |
| `node --test --test-concurrency=1 tests/banco/*.test.mjs` | 0 | 346/346 | 346/346 |
| `node --test tests/banco/p4_dip_emissao.test.mjs` | 0 | 12/12, dentro dos 346 | 12/12 |
| Operador, portal, login alternativo e liberação | 0 | 28/28 | 28/28 |
| Recorte de regressão nomeado no log do executor, mais os dois testes de interface e os cinco de anexo de formulário | 0 | todos passaram | 24/24 no recorte deles |
| `npm run test:b7:e2e` | 0 | 1/1 | 1/1 |
| `migracoes.mjs conferir` | 0 | 162/162 | 162/162 |
| `ddl.mjs conferir` | 0 | 51 cenários e 15 planos | igual |
| `ddl.mjs dicionario --conferir` | 0 | dicionário e 8 diagramas | igual |
| `npm run build:aluno` e `build:servidores` | 0 | concluídos, com aviso de bloco acima de 500 kB | saída 0 |
| `node --check` no inventário de 319 arquivos | 0 | 319, tratando os dois fontes legados como módulo para vencer a extensão | 319 |

Teste adicional: `node --test tests/revalidacao-b7/titularidade-extra.test.mjs` saiu 0, 1/1.

Os diretórios `migrations` dos dois commits são iguais. Hashes dos arquivos centrais alterados batem com `FONTES_TESTADAS.json`. `SHA256SUMS` das evidências do executor conferiu.

Não somei 346, 78, 14 e 24. Os recortes se sobrepõem.
