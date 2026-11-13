# P4 — Governança de dados, segurança e fronteira de release

## Status atual

A V3 P3.5 está publicada em dois endereços institucionais `*.gradip-usp.workers.dev`, com interface de prévia, rotas separadas por público e **sem autenticação/autorizações reais**. Qualquer pessoa com URL pode acessar as telas de demonstração; isso não deve ser entendido como sistema de produção operacional. Os headers e políticas de acesso do Worker permanecem fora do mandato P4.

## Risco institucional P0 CFUX-015 (ainda pendente)

O backlog P0 documentou risco de divulgação de nomes de docentes na Grade 2027/1. A P4 **não** declara que tais nomes foram autorizados, não extrai dados acadêmicos reais para relatório e não copia o snapshot para as fixtures novas. O microbenchmark usa apenas textos gerados "Disciplina fictícia N".

**Antes de promover novos dados ou tratar o beta como serviço acadêmico:** decisão de divulgação por autoridade institucional competente, minimização e possíveis restrições/sanitizações proporcionais ao risco. A presença de um nome em fonte pública não equivale a autorização para republicação em beta.

## Segurança da própria homologação

- Testes executam exclusivamente em `127.0.0.1:5187` e `127.0.0.1:5188`; nenhum teste escreve em banco ou aciona Wrangler.
- A P4 não contém backend, login Google, D1, permissões administrativas, persistência nem envio de solicitações.
- Playwright grava HTML, JSON de falhas, screenshots/traces em `reports/p4/`, **ignorado no Git**. Esses artefatos podem capturar textos do snapshot e **não devem ser enviados publicamente sem inspeção e eventual anonimização**.
- A configuração proíbe reutilização silenciosa de porta ocupada; não encaminhar testes aos Workers oficiais por engano.
- Dev dependencies `@playwright/test@1.65.0` e `@axe-core/playwright@4.14.0` foram escolhidas segundo pacotes npm consultados em 13/11/2026; não são dependências de bundle de produção.
- Não criar GitHub Actions de CI paga ou usar cota restante sem decisão do responsável.
- Sem lockfile real, não prometer instalação totalmente reproduzível; gerar/validar apenas em máquina apta e por PR separado.
- Os Workers duplicados na conta Lunaris continuam tema operacional separado; nenhuma remoção automática.

## Separação de gates

- **Aceite de aparência:** já realizado para a V3.
- **Prova técnica local P4:** a executar com Playwright/axe/Node + matriz manual.
- **Decisão de divulgação:** autoridade institucional, não do agente.
- **Aceite de merge:** após resultado e revisão humana de P4.
- **Deploy:** operação independente e somente na conta `gradip@usp.br` com endereço `gradip-usp.workers.dev`, quando especificamente autorizado.
- **Sistema funcional:** exige backend, autorização por perfil/recurso/ação, homologação transacional, segurança e políticas de dados independentes.
