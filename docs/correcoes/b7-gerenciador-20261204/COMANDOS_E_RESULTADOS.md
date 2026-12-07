# Comandos e resultados — gerenciador B7

04/12/2026, Brasília. Base remota `d5f3d475c41e5f219b1bb30da8b579d4a3fa266d`; árvore `9f4d5c3d9a9a68ef584a13909cc1fe5c1b046e72`. [Relatório](RELATORIO.md).

Os testes usam D1 local com cópias de um modelo migrado (`GRADIP_MODELO`), identidades fictícias e serviços Google simulados. Os caminhos de máquina nas saídas foram substituídos por marcadores. Nenhum comando desta rodada publicou recurso externo.

| Comando a partir da raiz | Resultado | Evidência |
|---|---|---|
| `node --test --test-concurrency=1 tests/frontend/diplomas-entrada.test.mjs tests/banco/p4_col_gerenciador.test.mjs` na base com apenas os novos testes copiados | Saída 1, 1/10; nove falhas esperadas | [antes.log](evidencias/antes.log) |
| O mesmo comando no código corrigido | Saída 0, 10/10 | [direcionado.log](evidencias/direcionado.log) |
| `npm run test:banco` | Saída 0, 371/371 | [banco.log](evidencias/banco.log) |
| `npm run test:b7` | Saída 0, 103/103 | [b7.log](evidencias/b7.log) |
| `npm run test:frontend` | Saída 0, 186/186 | [frontend.log](evidencias/frontend.log) |
| `npm run test:b7:auditoria` | Saída 0, 14/14, arquivos originais preservados | [auditoria-original.log](evidencias/auditoria-original.log) |
| `npm run test:b7:e2e` com Chromium local | Saída 0, 2/2 | [chromium.log](evidencias/chromium.log) |
| `node --test laboratorio/trt-demo/operador.test.mjs laboratorio/pessoas-reais/atualizar-portal.test.mjs laboratorio/pessoas-reais/login-alternativo.test.mjs laboratorio/pessoas-reais/trt-liberacao.test.mjs` | Saída 0, 28/28 | [operador.log](evidencias/operador.log) |
| `node docs/banco/ferramentas/migracoes.mjs conferir` | Saída 0, 162/162, 31 migrations | [migrations.log](evidencias/migrations.log) |
| `node --no-warnings docs/banco/ferramentas/ddl.mjs conferir` | Saída 0, 51 cenários e 15 planos | [ddl.log](evidencias/ddl.log) |
| `node --no-warnings docs/banco/ferramentas/ddl.mjs campos --conferir` | Saída 0, 893 colunas | [campos.log](evidencias/campos.log) |
| `node --input-type=module --check` para cada arquivo JS/MJS/CJS/GS versionado ou novo, sem executar conteúdo | Saída 0, 329/329 | [sintaxe.log](evidencias/sintaxe.log) |
| `npm run build:aluno` | Saída 0 | [build-aluno.log](evidencias/build-aluno.log) |
| `npm run build:servidores` | Saída 0 | [build-equipe.log](evidencias/build-equipe.log) |
| `git diff --check` e comparação de arquivos protegidos contra a base | Sem erro; originais independentes, migrations, DDL, adaptador e dependências sem diferença | [integridade.json](evidencias/integridade.json) |

As contagens das suítes se sobrepõem. Antes e depois usam os mesmos dois testes novos; o teste de filtros inválidos já passava na base. O teste de 52 pedidos demonstra a repetição do primeiro ID no código anterior e verifica todos os IDs/conteúdos nas duas páginas após a correção.

## Limites da prova

Chromium usa portais compilados, wrapper, sessão e D1 reais locais, PDF.js real e PDFs sintéticos. Conta Google, Drive, Docs e Gmail são fixtures; todas as rotas externas são bloqueadas, salvo as respostas simuladas. Não houve homologação com PDF do Júpiter real, alteração de publicação, sessão institucional, e-mail real ou banco remoto.

[Fontes e hashes](evidencias/fontes-sha256.json) · [Hashes do pacote](SHA256SUMS).
