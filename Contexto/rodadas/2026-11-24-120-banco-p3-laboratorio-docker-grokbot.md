# Rodada 120 — laboratório Docker P3 e mandato ao Grokbot

Data: 24/11/2026 (São Paulo). Origem: `495dde0feb16ca561baeedb7e611659e736a4e60`; produto: `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`.

## Pedido e resultado

O responsável pediu substituir a operação manual das baterias por Docker, executado pelo Grokbot com acesso ao PC. Preparados `laboratorio/p3-docker/`, entrada Windows única, executor offline, mapa dos61 critérios, plano residual e mandato completo. Branch própria para revisão; não altera produto ou migrations.

## Implementação

- Clone privado com Git autossuficiente, commit/árvore e601 blobs conferidos antes/depois. Produto somente leitura montado; trabalho em tmpfs.
- Dependências npm fixas e lockfile. Imagem Playwright1.57.0 e pacote correspondente. Wrangler4.162.0, Miniflare5.20261113.0-beta, esbuild0.28.2; Node com SQLite nativo.
- Compose sem rede/portas, sem credentials/preparo real, usuário sem privilégios, raiz RO, capabilities removidas. Nomes únicos e sem limpeza global.
- Reprodutor original:178 testes/140 casos/11 etapas, DDL/C1–C13g, duas expansões/catálogos, relógio ±5s e regressões do adaptador com Google simulado.
- Integração adicional em workerd/D1:17 etapas, RS256 original com JWKS fictício, recusas HTTP, admissão/perfis, revogação no batch depois de checkpoint, último uso/expiração por fixture, auditoria e Chromium TLS local entre portais.
- Sete controles contra falso PASS; relatório exige navegador e nenhuma etapa obrigatória omitida. Falhas preservam JSON parcial.
- `Conferir-H43.ps1` opcional para o executor no host: apenas leitura D1 com plano e guardas anteriores, sem repetir envio/Drive.

## Validação real deste preparo

Executados diretamente no Linux do preparador:178/178 originais,140 casos,11 etapas, catálogos5/5,14 migrations/FK0;17/17 integrações incluindo Chromium e7/7 controles. Executor unificado em `--desenvolvimento` concluiu PASS com fontes preservadas.

Chromium143.0.7499.0 fornecido por `@sparticuz/chromium@143.0.4` apenas na validação local, após bloqueio de download do navegador do Playwright. Esse pacote não é dependência do laboratório Docker. A imagem final usa o navegador da versão Playwright fixada e ainda requer execução no PC. Uma tentativa sem navegador produziu FAIL como exigido, com178 testes aprovados e prova parcial preservada.

Não há Docker CLI/daemon neste ambiente. Build/run Docker e execução PowerShell5.1 não realizados. YAML/JSON e fontes JS conferidos; host script revisado estaticamente. Não declarar Docker aprovado antes do relatório do Grokbot. Evidências sanitizadas em `laboratorio/p3-docker/validacao/` e `VALIDACAO_PREPARO.json`.

## Estado e próximo passo

Nenhum H/E foi encerrado por esta preparação. Mantidos20 H encerrados e34 H em aberto,5 E pendentes eE6 condicional. P3 integral/P4 pendentes. O mandato não usa 178 testes locais como54 aprovações remotas e não garante70% antes de medir intervenções humanas.

Entregar ao Grokbot o link imutável do mandato. Ele executa faseA Docker, faseB leitura H43, assume os lotes externos viáveis com guardas e relata por critério. Dependências humanas/temporais e H37 ficam nominais; sem exigir comandos manuais por caso. Relatório/ajustes do harness em branch/PR próprios, sem merge.
