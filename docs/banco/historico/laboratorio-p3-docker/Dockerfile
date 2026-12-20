# Navegador e dependência JS usam a MESMA versão. Registrar o digest da
# imagem construída no manifesto do host; não instalar ferramentas no runtime.
FROM mcr.microsoft.com/playwright:v1.57.0-noble
USER root
RUN apt-get update && apt-get install -y --no-install-recommends git openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/gradip-lab
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund \
    && node -e "require('node:sqlite');for(const p of ['wrangler','miniflare','esbuild','playwright']) console.log(p,require(p+'/package.json').version)" \
    && mkdir -p /work /reports && chown pwuser:pwuser /work /reports
COPY dependencias.mjs contrato.mjs executar.mjs integracao.mjs worker-laboratorio.mjs fontes.json cobertura.json ./
COPY testes ./testes
USER pwuser
ENV HOME=/work/home CI=1 DO_NOT_TRACK=1 WRANGLER_SEND_METRICS=false WRANGLER_SEND_ERROR_REPORTS=false
ENTRYPOINT ["node", "--no-warnings", "/opt/gradip-lab/executar.mjs"]
