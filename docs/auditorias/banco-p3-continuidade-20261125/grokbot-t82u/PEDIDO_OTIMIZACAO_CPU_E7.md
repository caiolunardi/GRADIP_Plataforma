# Pedido a GPT/Claude: otimizar a CPU do Worker do banco (E-7)

Origem: decisão do responsável em 27/11/2026 (t88u): "combinado, bora fazer os dois".
1. **Otimizar primeiro.** Este pedido trata só disso.
2. **Antes da produção, contratar Workers Paid (US$ 5/mês) na conta Cloudflare institucional do GRADIP.** Quem faz é o Caio. Este pedido não compra nem muda plano.

Este documento é especificação. Não altera o produto. Os pontos quentes abaixo vêm de leitura de código, sem medição por função.

## Objetivo
- **Homologação, no plano Free:** ficar com CPU **≤ 10 ms por invocação** (HTTP e cron) nos caminhos medidos, de preferência com folga (meta sugerida: p95 ≤ 8 ms).
- **Produção, no plano Paid:** manter a mesma eficiência, como margem. Não é para depender do limite maior.
- Preservar todo o comportamento: selo aud-selo/1 byte a byte, trilha, impressão HMAC, guardas, mensagens e códigos.

## Evidência
Coleta t49u de 27/11, runtime 37d47335, candidato 06949b7. Fontes: `E7_TAIL_LOGIN_20261127.jsonl` e `E7_RECONTAGEM_20261127.json`. 12 de 64 amostras passaram de 10 ms, todas com outcome `ok`.

| Rota / rotina | Amostras > 10 ms (CPU ms; parede ms) | Grupo inteiro: CPU mín / mediana / máx |
|---|---|---|
| Cron 5 min com AUD.SELO.GERAR | 7 amostras: 12, 16, 17, 19, 19, 20, 24 (parede até 2297) | n=10: 9 / 16,5 / 24 |
| POST /api/sessao 200 (login) | 1 amostra: 12 | n=8: 4 / 8,5 / 12 |
| POST /api/operacoes/* 200 | 2 amostras: 16 e 13* | n=7: 5 / 7 / 16 |
| POST /api/operacoes/* 403 | 1 amostra: 12 | n=2: 6 / 9 / 12 |
| DELETE /api/sessao (sair) | 1 amostra: 14 | n=4: 4 / 4,5 / 14 |

\* Os valores por amostra estão no JSONL: filtrar `cpu_ms > 10`.

Para comparar: o cron **sem** tarefa fica em 2 / 4 / 7 ms. O caminho do selo acrescenta cerca de 7 a 17 ms. Parede − CPU não é custo isolado de Google ou D1.

## Pontos quentes suspeitos (leitura do código de 06949b7, sem medição)
1. **Cron do selo:** `worker/banco/rotinas.mjs`, funções `selar()` e `rotinaFrequente()`; `worker/banco/modulos/aud.mjs`, `loteParaSelar()`, `alteracoesPorEvento()`, `hashDoSelo()` e a operação `AUD.SELO.GERAR`.
   - `selar()` chama `loteParaSelar()` de novo depois de cada lote. Mesmo quando já selou tudo, isso gasta mais um `SELECT` de contagem e um `SELECT` do último selo por invocação.
   - Por evento são 2 `sha256` (alterações e evento) e `JSON.stringify` da forma canônica. Na gravação, há um `INSERT ... SELECT ... WHERE MARCA` por selo dentro do batch genérico.
   - O caminho genérico `servico.alterar()` (`worker/banco/servico.mjs`: `preparar()`, `executar()`; `unidade.mjs`: `unidadeDeTrabalho()`, `decidir()`) monta o batch com evento, guarda e precondições, e depois decodifica o resultado de todas as instruções. Isso para uma rotina interna de sistema.
   - O próprio selo gera um evento AUD.SELO.GERAR, que é selado na rodada seguinte.
   - Ideias do responsável: **lotes menores por invocação** (hoje `LOTE_SELO = 50` e `RODADAS_DE_SELO = 20`) e **não recalcular o que não mudou**. Por exemplo, sair cedo com uma única consulta combinada quando não há pendência real, ou reaproveitar o `ultimo` já lido. Qualquer mudança precisa manter a corrente e a forma canônica idênticas.
2. **Inicialização por requisição:** `worker/banco/index.mjs` chama `criarApi({ env })` a cada fetch, e `api.mjs` chama `criarServico()`, que chama `catalogo.mjs`: `montarCatalogo()` (Map de todas as operações). O cron também chama `criarServico()`. Candidato a cache por isolate, já que env e catálogo são imutáveis.
3. **Impressão HMAC:** `worker/banco/impressao.mjs`, `impressao()`, faz `crypto.subtle.importKey` da `IMPRESSAO_CHAVE` **a cada operação**. Candidato a cache da CryptoKey por isolate. `canonico()` é recursivo sobre os dados.
4. **Login:** `api.mjs` (rota de sessão), `google.mjs`, `criarVerificador()`: a JWKS já fica em cache por isolate (`verificadorPadrao`) e o `verify` RS256 é custo inerente. Vem depois `ACE.SESSAO.INICIAR` (`modulos/ace.mjs`), com um batch grande de `INSERT ... SELECT` e `alteracao()` (muitas instruções, todas decodificadas), mais o `sha256` do token (`sessao.mjs`).
5. **Operações e sair:** `servico.preparar()` faz a checagem prévia (`previaSql`) por atribuição candidata, num loop, mais impressão, batch e releitura (`def.resultado`). O sair passa pelo mesmo caminho (`ACE.SESSAO.ENCERRAR`).
6. **Hipótese a verificar:** parte dos picos isolados (sair 14 ms contra mediana 4,5; login 12) pode ser variação de isolate novo ou cache frio. Medir antes de atribuir.

## Restrições
- Branch e PR próprios, **sem merge e sem deploy**. Nenhuma operação remota no Google ou no D1. Confirmar primeiro a revisão base e **preservar as alterações do candidato GRA-2-A1** (06949b7).
- **Não mudar o runtime da campanha B5** (37d47335 continua publicado até decisão separada). Nada de `limits.cpu_ms` nem mudança de plano.
- Testes locais e Docker proporcionais, incluindo a suíte existente. O selo precisa dar os **mesmos hashes** (comparar a corrente recalculada antes e depois sobre uma fixture), e a trilha e os códigos de resposta precisam ficar iguais.
- **Medição reproduzível antes e depois:** um script local que rode cada caminho (cron com e sem selo pendente, login com verificador fictício, operação 200 e 403, sair) N vezes (por exemplo 200) sobre o D1 local (Miniflare/workerd ou SQLite do laboratório), medindo CPU de processo (`process.cpuUsage` ou equivalente) por invocação. Reportar mediana e p95 por caminho, antes e depois, no mesmo ambiente, com o comando para repetir. Medição local é indicativa: não substitui o tail remoto.
- Junto com o resultado, entregar um **plano de smoke posterior em homologação**: publicação separada, depois de autorizada e fora da janela do B5; coleta passiva com `coleta_e7_tail.ps1` (versão com patch PID) e `filtro_tail_e7.mjs`, cobrindo login, operações, sair, cron de 5 min com selo e a diária das 06:15; critério ≤ 10 ms por invocação; plano de reversão para a versão anterior.
- Não incluir dados reais, IDs, e-mails nem segredos. GRA-AUD-01 e GRA-COTA-01 podem ir na mesma branch de correção, desde que em commits separados.
