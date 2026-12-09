# Verificação automática (CI) e verificação local

## O que roda

Um só script, [`scripts/verificar.mjs`](../../scripts/verificar.mjs), faz tudo; a CI ([`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)) apenas o chama por etapas.

| Etapa | O que confere | Job da CI |
| --- | --- | --- |
| `dados` | Varredura de dados sensíveis nos arquivos versionados ([`verificar-dados.mjs`](../../scripts/verificar-dados.mjs)) | Dados sensíveis |
| `frontend` | `tests/frontend/` | Suítes |
| `banco` | `tests/banco/` (D1 local pelo Wrangler, sem conta) | Suítes |
| `servicos` | Demais pastas de `tests/` sem navegador (estrutura, colação, auditoria B7…) | Suítes |
| `laboratorio` | Operadores de `laboratorio/` sem navegador (importações, históricos, publicação) | Suítes |
| `navegador` | Todo `*browser*.test.mjs` e a demonstração do TT, com os portais compilados uma vez | Navegador |
| `p4` | Playwright do P4 (`playwright.p4.config.mjs`) | P4 |

Arquivo de teste novo entra sozinho na etapa certa, pela pasta e pelo nome. Se algum ficar sem etapa, o script para com erro.

O job **CI concluída** só passa se os quatro jobs da CI (Dados sensíveis, Suítes, Navegador e P4) passaram; é ele que a proteção da `main` deve exigir.

Ficam de fora, de propósito, os testes de reprodução guardados em `docs/auditorias/**/testes/`: eles registram o comportamento de antes das correções e não são invertidos.

## No computador

```bash
npm ci
npm run verificar            # tudo, igual à CI
npm run verificar:rapido     # sem navegador
npm run verificar:dados      # só a varredura
node scripts/verificar.mjs --etapa banco --etapa servicos
node scripts/verificar.mjs --listar
```

## Validação local antes do push (método Lunaris DEV)

Decisão do responsável em 08/12/2026: cada PR leva **dois selos**. Primeiro, a validação local num contêiner limpo, com o relatório anexado ao PR; depois, a CI na nuvem como selo final. A validação local segue a norma VL 1.0 do Lunaris DEV: testa o **commit exato** (não o que estiver solto no checkout), em ambiente fixado, e deixa um recibo conferível.

```bash
npm run validar:local                          # valida o HEAD
node scripts/validar-local.mjs --ref <sha>     # outro commit
node scripts/validar-local.mjs --conferir <pasta> --sha <sha>
```

Requer Git, Node 22 e Docker ativo (Docker Desktop no Windows). O que faz:

1. exporta o commit com `git archive` e confere cada arquivo contra o blob do Git (arquivo a mais, a menos ou com bytes diferentes bloqueia);
2. constrói a imagem de [`scripts/validacao/Dockerfile`](../../scripts/validacao/Dockerfile): a imagem oficial do Playwright 1.65.0 (Ubuntu 24.04, como a CI, com o Chromium) e o Node 22, ambas fixadas por digest;
3. roda `npm ci` (a única etapa com rede);
4. roda cada etapa do `verificar.mjs` num contêiner **sem rede** e sem capacidades extras, com tempo-limite por etapa;
5. grava `summary.json`, `REPORT.md`, `logs/` e `manifest.sha256` numa pasta nova (padrão: a pasta temporária do sistema).

Uma etapa só passa com código 0, resumo do executor presente e nenhuma falha, cancelamento ou teste pulado. Saída: 0 PASS, 1 FAIL, 2 BLOCKED. O `--conferir` recalcula hashes, contagens e status a partir dos logs e recusa pacote incompleto ou alterado.

Em rede com inspeção TLS (proxy que troca certificados), aponte `GRADIP_VALIDACAO_CA` para o arquivo PEM da autoridade certificadora: ele entra só como montagem somente leitura no `npm ci`, e o relatório registra que foi usado.

Cole o `REPORT.md` na seção **Validação** do PR. O relatório prova a integridade do pacote, não a autoria da execução, e o contêiner não é idêntico ao runner ubuntu-24.04 da CI. Por isso a CI continua sendo o selo final.

## Varredura de dados sensíveis

Acusa credenciais, arquivos locais de segredo versionados, e-mails fora da lista, IDs do Google, subdomínios `workers.dev` novos, `account_id` e `database_id` reais, CPF e planilhas ou PDFs fora de `dados-ficticios/`. Valor público ou fictício novo entra em [`scripts/dados-publicos.json`](../../scripts/dados-publicos.json), no grupo certo e coberto pelo motivo do grupo. Endereço real de pessoa nunca entra.

## Minutos do Actions

O repositório é privado: cada execução consome a cota mensal da conta (2.000 minutos no plano gratuito, renovada no dia 1; com orçamento de US$ 0, o excedente é bloqueado, não cobrado). Para poupar:

- num PR, um push novo cancela a rodada anterior; na `main`, nunca;
- rode `npm run verificar` antes do push, em vez de usar a CI para descobrir falhas;
- o Dependabot abre no máximo duas atualizações agrupadas por mês;
- não reexecute uma rodada vermelha sem entender a falha. Teste intermitente se investiga.

O custo de uma rodada completa está registrado na rodada que criou a CI ([`Contexto/rodadas/`](../../Contexto/rodadas/)).

## Proteção da main

Em repositório privado no plano gratuito, o GitHub não oferece regras de proteção (a API responde "Upgrade to GitHub Pro or make this repository public"). Até que haja GitHub Pro ou o repositório fique público, a CI roda e avisa, mas não bloqueia o merge: a disciplina de só integrar PR com a CI verde é do responsável e dos agentes. Quando a proteção estiver disponível, a configuração de referência é a do repositório antigo: merge só por PR, check **CI concluída** obrigatório, sem force-push nem exclusão da `main`.

## Actions fixadas por SHA

Toda Action é fixada pelo SHA completo do commit, com a versão em comentário. O Dependabot propõe as trocas por PR. `GITHUB_TOKEN` só tem leitura (`permissions: contents: read`) e o checkout não guarda credenciais.
