# Como contribuir — GRADIP Plataforma

Vale para pessoas e agentes de IA. As instruções dos agentes estão em [`AGENTS.md`](AGENTS.md); o estado e as decisões, em [`Contexto/`](Contexto/README.md).

## Regra que vale para tudo

**Nada de dado real.** Nenhum nome, nº USP, e-mail ou pedido de pessoa real, nenhum ID de planilha, pasta ou projeto, nenhum subdomínio `workers.dev`, `account_id` ou `database_id` reais, nenhuma credencial. Isso vale para código, testes, prints, issues, comentários e mensagens de commit. Use domínios fictícios (`exemplo.invalid`, `unidade.example`). A varredura `npm run verificar:dados` acusa o que escapar; valores públicos ou fictícios novos entram, com motivo, em [`scripts/dados-publicos.json`](scripts/dados-publicos.json).

Falha de segurança ou dado exposto: siga o [`SECURITY.md`](SECURITY.md).

## Fluxo de uma mudança

1. Crie um ramo a partir da `main` atual (`claude/<tema>`, `codex/<tema>`, `<seu-nome>/<tema>`).
2. Para mudança de serviço, leia antes a [premissa de paridade com o legado](docs/portal/PREMISSA_DE_PARIDADE_COM_LEGADO.md).
3. Enquanto trabalha, use `npm run verificar` (tudo que a CI faz) ou `npm run verificar:rapido` (sem navegador).
4. Com o commit pronto, rode **`npm run validar:local`**: a suíte inteira num contêiner limpo, no commit exato, com relatório ([como funciona](docs/governanca/CI.md#validação-local-antes-do-push-método-lunaris-dev)).
5. Abra um pull request preenchendo o [modelo](.github/pull_request_template.md), com a classe de risco, o que precisa ser publicado e o `REPORT.md` da validação local.
6. A CI roda sozinha, como selo final. Um PR com ✗ não é integrado. O merge é decidido pelo responsável (merge commit, sem squash), e o ramo é apagado depois.

Banco, migrations, autenticação, autorização, APIs, integrações e dados reais exigem branch, PR, auditoria e aceite humano antes de integrar ([`Contexto/DECISOES.md`](Contexto/DECISOES.md)). Um agente de IA não aprova o próprio PR, não faz merge nem publica sem a ordem do responsável para aquela ação.

## Publicação

Um merge não muda o portal em uso. A publicação é feita pelo responsável, no computador autenticado, com o `ImportarPessoas.ps1 -AtualizarPortais` ([`laboratorio/pessoas-reais/README.md`](laboratorio/pessoas-reais/README.md)). Mudanças no adaptador Apps Script são coladas por ele no editor do projeto.

## Requisitos

Node.js 22 e `npm ci`. Os testes de navegador usam o Chromium do Playwright (`npx playwright install chromium`, ou `PLAYWRIGHT_CHROMIUM_EXECUTABLE` apontando para um já instalado). Nenhum teste acessa a Cloudflare, o Google ou dados reais: o D1 é local e os serviços Google são simulados.
