# Comandos e ambiente local

Base de produto `d40dfe4a17aefa8da3ea748d3662c379bb5ed397`. Node v24.22.3; Wrangler 4.162.0; Vite 7.1.0. Dependências já instaladas foram reutilizadas; não houve instalação limpa nem acesso a conta Cloudflare/Google.

O ambiente do executor usou `WRANGLER_FERRAMENTAS=/workspace/scratch/09cb13c7441c/teste-base/trabalho/ferramentas`. A variável opcional `GRADIP_MODELO` apontava para um temporário gerado pelo próprio apoio de teste:

```sh
node --input-type=module - <<'JS'
import {modeloMigrado} from './tests/banco/apoio/d1_local.mjs';
console.log(modeloMigrado());
JS
```

Depois de recriar o modelo local, definir GRADIP_MODELO com o caminho devolvido ou rodar sem a otimização. Não reutilizar um caminho removido quando o ambiente reinicia.

Bateria inicial, ainda com o código de produto original e o simulador com paginação:

```sh
node --test --test-concurrency=2 tests/banco/p4_trt_destinatarios.test.mjs tests/banco/p4_doc_anexos.test.mjs
```

`antes.log`: 21 testes; 9 passaram e 12 falharam pelas barreiras ausentes. A bateria tinha 8 testes novos de destinatários e 6 de paginação, além de 7 regressões de anexos. Posteriormente foram acrescentados mais dois controles de paginação, um de preservação de outros módulos e o teste da entrada do portal.

Bateria direcionada depois da correção:

```sh
node --test --test-concurrency=2 tests/banco/p4_trt_destinatarios.test.mjs tests/banco/p4_doc_anexos.test.mjs tests/banco/p4_trt.test.mjs tests/banco/trt_acompanhamento.test.mjs tests/banco/p4_portal_entrada.test.mjs
```

`depois-direcionado.log`: 44/44 na execução anterior aos três controles adicionais; a suíte completa final inclui esses controles.

Verificações finais:

```sh
node --test --test-concurrency=3 tests/banco/*.test.mjs
node --test tests/frontend/*.test.mjs
node --test --test-concurrency=2 laboratorio/pessoas-reais/trt-liberacao.test.mjs laboratorio/pessoas-reais/login-alternativo.test.mjs laboratorio/pessoas-reais/atualizar-portal.test.mjs laboratorio/pessoas-reais/operacao.test.mjs
node docs/banco/ferramentas/migracoes.mjs conferir
node --check adaptador/apps-script/Codigo.js
node --check adaptador/apps-script/Nucleo.js
git diff --check
```

Builds executados com o Vite já disponível no outro diretório de ferramentas, sem instalar pacotes:

```sh
node /workspace/scratch/09cb13c7441c/trt-tools/node_modules/vite/bin/vite.js build --mode aluno --outDir dist/aluno
node /workspace/scratch/09cb13c7441c/trt-tools/node_modules/vite/bin/vite.js build --mode servidores --outDir dist/servidores
```

Em uma instalação normal do projeto, os equivalentes são `npm run build:aluno` e `npm run build:servidores`. Não são comandos de deploy. `dist/` e o link local de dependências não integram o commit.

As saídas finais estão nos arquivos com o nome do grupo. Tentativas anteriores foram preservadas separadamente: modelo D1 ausente, fixture incompleto, expectativa antiga do operador e execução completa interrompida. Somente resultados com resumo final são contados.

Os logs foram normalizados removendo espaços no fim de linha; endereços externos de fixtures foram suprimidos quando presentes. Contagens, resultados e mensagens de erro foram preservados.
