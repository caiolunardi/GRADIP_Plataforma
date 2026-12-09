# Rodada 181 — CI completa, verificação única e validação local (fase 1)

08/12/2026, Brasília. Feita pelo Claude a pedido do responsável: igualar a régua do repositório antigo (`Sistemas_IPUSP_GoogleScript`) e adotar a validação local do Lunaris DEV. Decisão em [DECISOES](../DECISOES.md#verificação-automática-e-validação-local-08122026).

Base: `main` em `2f6acb7`. Branch `claude/ci-governanca-20261208`.

## Entregas

- `scripts/verificar.mjs` (`npm run verificar`): um comando roda tudo, em 7 etapas (dados, frontend, banco, servicos, laboratorio, navegador, p4). Teste novo entra sozinho pela pasta e pelo nome; arquivo sem etapa para o script.
- `scripts/verificar-dados.mjs` + `scripts/dados-publicos.json`: varredura de dados sensíveis adaptada do repositório antigo (credenciais, segredos locais, e-mails, IDs do Google, `workers.dev` novo, `account_id`/`database_id` reais, CPF, documentos fora de `dados-ficticios/`). Zero achados em 2.259 arquivos; casos negativos conferidos à mão.
- `.github/workflows/ci.yml`: jobs Dados sensíveis, Suítes, Navegador e **CI concluída** (só passa com os três verdes). Actions por SHA, token só leitura, cancelamento de rodada repetida em PR.
- `scripts/validar-local.mjs` + `scripts/validacao/Dockerfile` (`npm run validar:local`): validação no método Lunaris (VL 1.0). Commit exato exportado e conferido blob a blob, imagem do Playwright 1.65.0 com Node 22 (ambas por digest), `npm ci` com rede e etapas sem rede, recibo com `summary.json`, `REPORT.md`, logs e `manifest.sha256`; `--conferir` recalcula tudo.
- Governança: CODEOWNERS, modelo de PR (com validação local, publicação e adaptador), modelos de issue, `SECURITY.md`, `CONTRIBUTING.md`, Dependabot mensal agrupado, [`docs/governanca/CI.md`](../../docs/governanca/CI.md).

## Verificação

Primeira execução da suíte inteira, no container do Claude (`2f6acb7` + estes arquivos): frontend 232/232, banco 433/433 (~10 min), serviços 87/87, laboratório 62/62. Na validação local em contêiner sem rede (commit `0fe5a97`): dados, frontend, banco (853 s), serviços e laboratório PASS.

**Achado:** a etapa navegador falha na `main` desde antes desta rodada, sem que ninguém visse, porque os testes não rodavam juntos:

- data fixa de encerramento da demonstração (`ENCERRA_EM` 02/12/2026 em `laboratorio/trt-demo/worker.mjs`): `teste.mjs`, `tests/navigation`, `tests/pessoas` e `tests/trt` recebem 410 "demonstração encerrada";
- `laboratorio/pessoas-reais/browser.test.mjs` espera 3 cards em "Formação e conclusão" e vê 2 (a Colação some do catálogo); `disciplinas.browser.test.mjs` não acha a célula "PSA9902 Antes: PSA9901". A confirmar se é teste desatualizado ou regressão.
- `tests/setores/browser.test.mjs` só falhou no container do Claude (Chromium de outra versão); passa no contêiner da validação.

As correções vão num PR próprio; nenhum teste foi pulado ou desativado. A P4 depende do Chromium da versão do lock e roda no contêiner e na CI.

Custo estimado da CI por rodada completa: cerca de 30 minutos de runner (banco ~15 min no job de suítes; navegador e P4 no outro job). Com 2.000 min/mês, cerca de 60 rodadas.

## Fora desta rodada

`context.config.json` na raiz e a ficha de risco da FGP entram com o Contexto enxuto (fase 3). Proteção da `main`: depende de GitHub Pro ou de repositório público, decisão do responsável. Sem migration, publicação, D1 remoto ou e-mail. O adaptador não muda.

## Correções da primeira rodada (09/12/2026)

Classificação das falhas da primeira execução completa (local e CI):

- **Testes desatualizados** (ajustados sem mudar o produto): relógio fixo nos testes que usam o laboratório de demonstração (`ENCERRA_EM` de 02/12 devolvia 410); login em um clique, Diplomas sem abas, retorno do TRT por "Matrícula e disciplinas", "Seus pedidos" e conclusão com "Atendimento registrado. Falta avisar o aluno"; P4 com o seletor de tema dentro do menu da conta, chip oculto até 790 px e selo "Catálogo de serviços" no portal do aluno; Colação nasce inativa (0061, `ativo=0`), então "Formação e conclusão" mostra 2 cartões; código de disciplina copiável muda o nome acessível da célula.
- **Defeitos de produto corrigidos com ok do responsável (09/12)**: contraste no tema escuro de "Por onde começar" e "Próximo passo" (4,34:1 e 4,17:1 → cor de link, ≥ 6,9:1); botões de Regras quebram linha em 320 px (1 px de rolagem lateral com as fontes da CI).
- **CI**: P4 em job próprio (a matriz levava a etapa além dos 40 min); `--test-timeout` de 10 min por arquivo de navegador, para um teste travado não consumir a etapa inteira.
