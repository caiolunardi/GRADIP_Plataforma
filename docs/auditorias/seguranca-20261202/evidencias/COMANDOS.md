# Execuções locais da auditoria

Base: `d40dfe4a17aefa8da3ea748d3662c379bb5ed397`. Node v24.22.3, Python 3.12.16 e Wrangler de ferramentas 4.162.0.

Os comandos abaixo foram executados na raiz da cópia congelada. `WRANGLER_FERRAMENTAS` apontava para `/workspace/scratch/09cb13c7441c/teste-base/trabalho/ferramentas`, com dependências já disponíveis. O `node_modules` local era um link para esse ambiente; ele não integra a entrega nem o produto. Não foi feita instalação limpa das dependências.

## Interface

```sh
node --test tests/frontend/*.test.mjs
```

Saída em `frontend.log`: 171 testes, zero falhas.

## Modelo migrado e banco

Para a execução completa, foi criado um modelo D1 local compartilhado com `modeloMigrado()` de `tests/banco/apoio/d1_local.mjs`, e seu caminho foi passado em `GRADIP_MODELO`. O modelo permanece em temporários de teste, fora do repositório. Isso evita repetir a migração base para cada processo e não cria conexão remota.

```sh
node --input-type=module - <<'JS'
import {modeloMigrado} from './tests/banco/apoio/d1_local.mjs';
console.log(modeloMigrado());
JS
# Exportar GRADIP_MODELO com o caminho local retornado, se desejar reutilizar.
node --test --test-concurrency=3 tests/banco/*.test.mjs
```

Saída válida em `banco-completo.log`: 280 testes, zero falhas. O arquivo `.exit` registra zero. `banco.log` é a tentativa anterior interrompida antes do resumo final; não é contada no resultado.

## Operador e portal real

```sh
node --test --test-concurrency=2 \
  laboratorio/pessoas-reais/trt-liberacao.test.mjs \
  laboratorio/pessoas-reais/login-alternativo.test.mjs \
  laboratorio/pessoas-reais/atualizar-portal.test.mjs \
  laboratorio/pessoas-reais/operacao.test.mjs \
  laboratorio/pessoas-reais/historico-trt.test.mjs \
  laboratorio/pessoas-reais/historico-hab.test.mjs \
  laboratorio/pessoas-reais/regras.test.mjs \
  laboratorio/pessoas-reais/disciplinas.test.mjs \
  laboratorio/pessoas-reais/disciplinas-completas.test.mjs
```

Saída em `operador-e-portal-real.log`: 38 testes, zero falhas. Trata-se das simulações locais desses arquivos, sem executar deploy ou importação real. Não é a afirmação de que todo arquivo `*.test.mjs` de laboratório foi executado.

## Provas novas

```sh
node --test docs/auditorias/seguranca-20261202/testes/fronteiras.test.mjs
```

Saída final em `adversarial-fronteiras.log`: 13 testes, zero falhas. `REPRODUZ` passa quando confirma o defeito da base; `CONTROLE` passa quando uma barreira resiste. `tentativa01-fixture.log` registra erros anteriores nos fixtures desta auditoria, explicados no parecer, sem modificação do produto.

## Esquema

```sh
node docs/banco/ferramentas/migracoes.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
```

Saídas em `migracoes.log` (147 verificações) e `ddl.log` (tudo conferido), ambas com saída zero. Não foram usados comandos Wrangler remotos.

## Integridade e varredura

A cópia foi comparada blob a blob com a árvore recursiva do GitHub do commit fixado. O SHA-1 de cada blob foi calculado como `SHA1("blob " + tamanho_em_bytes + NUL + conteúdo)`: 899 comparações e zero divergências.

A varredura do snapshot procurou os marcadores PEM de chave privada, formatos de token GitHub, o prefixo reconhecível de OAuth Google e JWTs literais. Não encontrou esses padrões. A contagem de arquivos com endereços usa apenas sintaxe; valores foram omitidos do inventário. Isso não é varredura do histórico completo nem certificação de ausência de todos os formatos possíveis.

Os hashes SHA-256 dos arquivos desta entrega estão em `SHA256SUMS`; podem ser conferidos a partir da raiz com `sha256sum -c docs/auditorias/seguranca-20261202/evidencias/SHA256SUMS`.
