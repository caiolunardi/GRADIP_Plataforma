# Rodada 185 — histórico da concepção do banco levado à main (15/12/2026)

Pergunta do responsável em 15/12/2026: se o repositório documenta todo o processo de concepção, auditoria e finalização do banco. A conferência mostrou que a `main` tinha só o lado do autor. O responsável escolheu, num cartão, abrir um PR só de documentação com o essencial.

## O que entrou

- Pastas de auditoria da P0 e da P3 (`docs/auditorias/banco-claude-p0-20261115`, `banco-p3-*`, `grokbot-p3-docker-20261124`), da branch de cabeça da pilha de auditoria (`audit/p3-t49u-complementos-20261127`) e do PR #32.
- Propostas concorrentes e confronto: `docs/banco-grok` (#1), `docs/banco-chatgpt` (#11), `docs/banco-comparativo` (#18).
- Laboratórios do executor externo, em `docs/banco/historico/laboratorio-p3-docker` e `laboratorio-p3-externo` (fora de `laboratorio/`, porque 7 dos 14 testes deles são do código de 27/11 e falham hoje).
- 89 rodadas do auditor e da homologação (029 a 128, as que faltavam).
- Decisões D-043 a D-048 em `Contexto/DECISOES.md`, sem mudança de texto.
- Retrato do `ATUAL`, `DECISOES`, `PENDENCIAS` e `MANDATOS` da branch de auditoria em `docs/banco/historico/contexto-auditoria-p3/`, com os links ajustados ao novo lugar.
- Documento de encerramento: [`docs/banco/HISTORICO_DA_CONCEPCAO.md`](../../docs/banco/HISTORICO_DA_CONCEPCAO.md).

## Omissões

ID da conta Cloudflare e subdomínio da conta pessoal no retrato do Contexto (como no commit `6babcfb`), e nome de empresa e projetos pessoais do responsável em dois arquivos.

## Verificação

- `node scripts/verificar-dados.mjs`: nenhum achado, depois de registrar os e-mails inventados das provas em `scripts/dados-publicos.json`.
- Links relativos de todos os `.md` novos conferidos; resta 1 quebrado já na origem (cópia de evidência do confronto).
- Nenhum código do portal mudou, então as suítes de aplicação não foram repetidas.

## O que não mudou

Nenhum código do portal, migration, Worker ou Apps Script. Os PRs de origem continuam abertos; fechá-los é decisão do responsável.
