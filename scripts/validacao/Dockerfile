# Ambiente limpo da validação local (scripts/validar-local.mjs).
# Base: imagem oficial do Playwright 1.65.0 (mesma versão do package-lock),
# Ubuntu 24.04 como o runner da CI, com Chromium e bibliotecas já instalados.
# Node 22 vem da imagem oficial do Node, como na CI (setup-node 22).
# Ambas fixadas por digest; a construção não usa rede além do download delas.
# Mudança aqui muda a receita: o hash deste arquivo entra no relatório.
FROM node:22-bookworm@sha256:452a97b71465cc1dfb61eddf8e5f3b6f156bab7de21f37d25d8a61eaccc24844 AS node22
FROM mcr.microsoft.com/playwright:v1.65.0-noble@sha256:9beb546099e11f52d62e505537914870e01a67e0e6b00ae41da4775324e73dbe
COPY --from=node22 /usr/local/bin/node /usr/local/bin/node
COPY --from=node22 /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/npm
RUN ln -sf ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
 && ln -sf ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx \
 && node -e "if(!process.version.startsWith('v22.'))process.exit(1)"
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    NPM_CONFIG_UPDATE_NOTIFIER=false \
    NPM_CONFIG_FUND=false \
    NPM_CONFIG_AUDIT=false
