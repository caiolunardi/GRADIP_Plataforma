# Comandos e resultados — auditoria B7 / PR #73

## Ambiente

| Item | Valor |
|---|---|
| Sistema | Linux |
| Node | 24.22.3, em `~/.nvm/versions/node/v24.22.3` |
| npm | 11.19.1 |
| Wrangler | 4.170.0, do lockfile do head |
| workerd | 1.20261129.1, binário local ELF |
| Playwright | 1.65.0 |
| Chromium | Chrome for Testing 158.0.8127.18, cache local do Playwright |
| PDF.js | 6.5.438 |
| D1 | local, `remoteBindings: false`, telemetria desligada |
| Modelo do head | `/tmp/gradip-modelo-head`, migrations aplicadas com saída 0, descartável |

`npm ci` no head terminou com saída 0. O npm avisou que os scripts de instalação de `esbuild` e `workerd` não estavam na lista de permissão; os binários ELF estavam presentes e as suítes rodaram.

Nada foi publicado. Nenhum comando usou D1 remoto, `wrangler` remoto, clasp, conta Google real ou e-mail real.

## SHA

| Momento | Head do PR no GitHub | Checkout local |
|---|---|---|
| Início | `fa74994d038ccd99829295c61c6f7e47b54b1893` | o mesmo, árvore `a16bb598202b601879ab333be258748100a422aa` |
| Encerramento | verificado de novo ao fechar a auditoria | o mesmo commit de produto; a branch de auditoria só acrescenta parecer e testes |

Base comparada, sem trocar pelo `main` atual: `4a566b511ac8517d7b2ee39e1e206ab2ab45a93c`.

## Head — suíte pedida

Diretório `/agent/repos/GRADIP_Plataforma`. `GRADIP_MODELO=/tmp/gradip-modelo-head` nas suítes que aceitam modelo já migrado. `test:b7` respeita essa variável e não apaga o modelo.

| Comando | Saída | Contagem |
|---|---|---|
| `npm ci` | 0 | dependências do lockfile |
| `npm run test:b7` | 0 | 71 testes, 71 aprovações, 0 falhas, 51521 ms |
| `npx playwright install chromium` | 0 | Chromium 158 local |
| `npm run test:b7:e2e` | 0 | 1 teste, 1 aprovação, 22066 ms. Aviso de bloco acima de 500 kB na compilação dos portais, sem falha |
| `npm run test:frontend` | 0 | 171 / 171, 548 ms |
| `node --test --test-concurrency=1 tests/banco/*.test.mjs` | 0 | 340 / 340, 358912 ms. Execução única, já com os dois casos de retorno |
| `node --test tests/banco/p4_dip_emissao.test.mjs` | 0 | 12 / 12. Subconjunto dos 340, não somar |
| Operador, portal, login alternativo e liberação TRT, no comando pedido | 0 | 28 / 28, 9030 ms |
| `node docs/banco/ferramentas/migracoes.mjs conferir` | 0 | 162 / 162, 31 registros |
| `node docs/banco/ferramentas/ddl.mjs conferir` | 0 | 51 cenários ok, 15 planos com índice, integridade ok |
| `node docs/banco/ferramentas/ddl.mjs dicionario --conferir` | 0 | dicionário e 8 diagramas de acordo com o DDL |
| `npm run build:aluno` | 0 | aviso de bloco acima de 500 kB |
| `npm run build:servidores` | 0 | aviso de bloco acima de 500 kB |

Comando do operador, exatamente:

```sh
node --test laboratorio/trt-demo/operador.test.mjs laboratorio/pessoas-reais/atualizar-portal.test.mjs laboratorio/pessoas-reais/login-alternativo.test.mjs laboratorio/pessoas-reais/trt-liberacao.test.mjs
```

## Head — conferências extras

| Conferência | Resultado |
|---|---|
| `node --check` em 269 arquivos `.js`/`.mjs` de adaptador, shared, src, worker, laboratorio, scripts e tests | saída 0 |
| SHA-256 das 28 migrations anteriores, base contra head | 28 idênticas, 0 alteradas; só entram 0061, 0062 e 0063 |
| Cópias em `tests/colacao/legado/` contra o commit `01f944dd429880365e681a8cfb2c3746f5243930` | os três SHA-256 batem com os arquivos remotos e com `PROVENIENCIA.json` |
| `node --test --test-concurrency=1 tests/auditoria-b7/*.test.mjs` | saída 1; 14 testes, 10 aprovações, 4 falhas de contrato (B7-AUD-001, B7-AUD-002, B7-AUD-004 e B7-AUD-005) |

As 4 falhas da auditoria não são falha de ambiente: o Node, o D1 e a fachada responderam. O teste pede o comportamento corrigido e o código atual não faz isso.

## Base `4a566b5`

Worktree `/tmp/gradip-base`, destacado nesse commit.

`npm ci` saiu 1: o commit não tem `package-lock.json`. É fato do commit, não falha de contrato da B7. O `node_modules` do head foi ligado por link. O Wrangler 4.170.0 está na faixa do `package.json` da base, mas não é um lockfile daquele commit. Modelo próprio `/tmp/gradip-modelo-base`, apply local com saída 0, só com as 28 migrations de então.

`npm run test:b7` não existe na base. Não foi tratado como regressão.

| Comando | Saída | Contagem |
|---|---|---|
| `npm run test:frontend` | 0 | 171 / 171 |
| `node --test --test-concurrency=1 tests/banco/*.test.mjs` | 0 | 298 / 298, 313418 ms |
| Os quatro arquivos de operador/login | 0 | 28 / 28 |
| `node docs/banco/ferramentas/migracoes.mjs conferir` | 0 | 147 / 147, o recorte das 28 migrations |
| `node docs/banco/ferramentas/ddl.mjs conferir` | 0 | 51 cenários e 15 planos. Esse conferidor lê o DDL proposto da base, inclusive as propostas antigas de colação; não significa que o banco migrado da base tenha as tabelas da B7 |
| `node docs/banco/ferramentas/ddl.mjs dicionario --conferir` | 0 | de acordo com o DDL da base |
| `npm run build:aluno` e `npm run build:servidores` | 0 | concluídos |

Uma linha de chave estrangeira do workerd apareceu no log do banco da base, no meio de um caso negativo. O resumo da suíte ficou 298 aprovações e 0 falhas. Não foi contada como falha de contrato.

O head passa de 298 para 340 testes de banco e de 147 para 162 itens de migration. A diferença acompanha os arquivos novos da B7, não uma quebra da suíte anterior.

## Contagens que não se somam

- 340 é a suíte de banco inteira do head, numa execução.
- 12 de emissão estão dentro desses 340.
- 71 da B7 repetem parte do banco e acrescentam parser, acesso e adaptador.
- 14 da auditoria são casos novos, fora da suíte do produto. 10 passaram e 4 documentam achado.
- 171 de interface e 28 de operador não entram na conta do banco.
- 1 de Chromium é uma jornada, não a matriz visual.
