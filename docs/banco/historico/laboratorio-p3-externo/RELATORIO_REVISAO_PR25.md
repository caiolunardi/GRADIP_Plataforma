# GRADIP P3 — Relatório para revisão independente (PR #25)

**Contexto:** revisão de qualidade de uma bateria de testes do nosso próprio produto (GRADIP Plataforma), em ambiente de homologação. Este pacote contém apenas código de teste e dados fictícios. Nada foi executado contra serviços reais e o produto não foi alterado.

## Referências
- Produto testado (imutável): `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`
- Laboratório Docker: `535e29284056149b04b55ff8c56e961285f8477f` (Fase A aprovada no alcance local, PR #24, head `b48f4b7`)
- PR #25: https://github.com/caiolunardi/GRADIP_Plataforma/pull/25
- Branch `audit/grokbot-p3-drivers-20261124-a1`, commit final `0193d06`; base = branch do PR #24
- Diff restrito a `laboratorio/p3-externo/` (25 arquivos)

## O que foi entregue
Executores de teste para três lotes do plano de homologação:

| Lote | Tema | Critérios cobertos pelo executor | Só roteiro escrito | Testes locais |
|---|---|---|---|---|
| B1 | Tempo e sessões | H-11, H-13 | — | 5/5 |
| B4 | Fila e integrações | H-31 (4 tipos), H-33, H-34, H-44, H-47 | H-30, H-32, H-41 | 4/4 |
| B5 | Auditoria e reconciliação | H-35, H-36, H-40, H-45, E-3 (opcional) | H-38 | 6/6 |
| — | Validações de configuração e alvo | — | — | 8/8 |

**Total: 23/23**, em duas rodadas:
- ambiente Linux: cerca de 35 s;
- contêiner do laboratório sem rede e com sistema de arquivos somente leitura (imagem `gradip-p3-lab-a9358885:1`, Node 24.11.1): cerca de 69 s, saída 0.

A primeira tentativa no contêiner falhou antes de rodar qualquer teste, por permissão da pasta temporária. A correção está no commit `bcea96b`, e o registro da falha está em `RESULTADOS.md`.

## Características de projeto
- O modo padrão só gera o plano. Execução real exige a opção explícita `--executar`.
- A configuração fica em arquivo externo ao repositório. Só um exemplo fictício é versionado.
- Antes de agir, o executor confere o ambiente-alvo pelo identificador único, nunca pelo nome.
- Antes de qualquer escrita, faz ponto de restauração e cópia de segurança.
- Os dados de teste são auditados e a limpeza é confirmada ao final.
- O fluxo pode ser retomado a partir do estado salvo.
- Cada caso declara o método de prova: API hospedada ou consulta direta ao banco.

## Achado no produto (não corrigido; proposto para revisão)
**GRA-2-A1:** `worker/banco/modulos/int.mjs:90` rejeita o campo `retorno` acima de 4000 caracteres. Uma página de reconciliação com 38 ou mais diferenças (código mais longo; ~41 com códigos mistos) nunca conclui: a tarefa esgota as tentativas e a mesma página volta a ser processada todos os dias. Há teste que reproduz o caso. Correção sugerida a avaliar: paginar ou resumir o retorno, ou ampliar o limite com teto definido.

## Limites
- Nenhum critério H/E foi fechado. Executor testado não é o mesmo que critério executado.
- Não houve contato com Cloudflare, Google, Apps Script, rotinas agendadas, caixas de e-mail ou portais hospedados.
- O adaptador do banco remoto foi validado apenas contra uma ferramenta simulada.

## Pendências para a execução real
1. Material de preparação da homologação, que está em outro computador ainda a localizar.
2. Projeto Apps Script de homologação identificado por prova documental.
3. Lista de caixas de teste autorizadas (mínimo 3) e identidade de teste sem perfis.
4. Pastas de teste no Drive com 101 ou mais arquivos (H-45). Arquivos de E-3 são opcionais.
5. Conta de equipe para H-33 e acesso de edição à planilha G-7.
6. Autorização específica do responsável para cada lote.

## Pedido ao revisor
- Avaliar se a cobertura por lote corresponde aos critérios da matriz P3.
- Avaliar a robustez das validações de alvo e de limpeza.
- Avaliar a severidade e a correção proposta para GRA-2-A1.

---

## Correções da revisão externa (25/11/2026)

A revisão externa apontou três problemas. Os três foram corrigidos neste PR, com testes negativos
em `testes/correcoes.test.mjs` (11 testes novos) e asserções novas de veredito e exit code nos
testes de B1, B4 e B5. O produto continua inalterado e nenhuma execução remota foi feita.

### 1. Consulta e plano não podem chegar a uma escrita (garantia estrutural)
- `nucleo/sql.mjs` → `exigirSomenteLeitura(sql)`. Aceita exatamente uma instrução `SELECT`/`WITH`/`VALUES`, ou PRAGMA de leitura de uma lista fechada. Recusa qualquer palavra mutante fora de literais (`INSERT`, `UPDATE`, `DELETE`, `REPLACE INTO`, `CREATE`, `DROP`, `ALTER`, `ATTACH`, `PRAGMA x=`, `VACUUM`, `BEGIN`, entre outras), inclusive `WITH … INSERT`, e recusa mais de uma instrução.
- `consultar()` dos adaptadores local e remoto passa sempre por essa checagem, antes de chegar ao D1 ou ao wrangler.
- `somenteLeitura(d1)`: visão congelada só com `consultar`/`agora`. `aplicar()` sempre recusa (`ESCRITA_EM_MODO_CONSULTA`); `marcador`/`exportar` não existem.
- O fluxo em `--apenas-conferir` só enxerga essa visão. No CLI, `--apenas-conferir` **não emite** autorização de escrita e não lê o catálogo de escrita. O plano não cria adaptador.
- O adaptador local só escreve se for criado com `{ escrita: true }`. O remoto de LEITURA tem `aplicar()` que recusa, e o de ESCRITA verifica a autorização em cada `aplicar()` (ponto de escrita).
- O CLI não cria nem a pasta de saídas antes das guardas (achado durante a correção).

### 2. Autorização não clonável, de uso único e amarrada ao alvo conferido
- `autorizar()` emite a autorização só depois das conferências: produto/fontes, prova privada, ferramentas, preflight e, para ESCRITA, catálogo lido por um adaptador de leitura **do mesmo alvo** (`CATALOGO_LIDO_DE_OUTRO_ALVO`).
- A autorização é ligada ao `alvo_digest`, um SHA-256 de: conta, nome e UUID do D1, perfil, Worker, revisão, árvore e número de fontes do produto, hash da prova P2 e da allowlist, caixas, lote e nível.
- A validade fica num `WeakMap` do módulo, por identidade do objeto. `{...a}`, `Object.assign`, `Object.create(a)`, `structuredClone(a)` e reconstrução por JSON dão `AUTORIZACAO_INVALIDA_OU_COPIADA`. `JSON.stringify(a)` recusa (`AUTORIZACAO_NAO_SERIALIZAVEL`). Não há selo `Symbol` copiável.
- Uso único: o adaptador consome a autorização (`AUTORIZACAO_JA_USADA`). Ela vive só no processo; um processo filho não a reconhece (testado).
- Usada com outro lote ou com outro alvo: `AUTORIZACAO_DE_OUTRO_LOTE` / `ALVO_DIFERENTE_DA_AUTORIZACAO`.
- Alvo alterado depois da conferência: `reconferirAlvo()` (antes da carga) e `exigirVigente()` (em cada `aplicar`/`consultar` remoto) recalculam o digest. Se divergir, **revogam** a autorização (`ALVO_MUDOU_APOS_CONFERENCIA`, depois `AUTORIZACAO_REVOGADA`) e nada chega ao wrangler.
- A config é congelada em profundidade (mutação dá `TypeError`).

### 3. Falha de caso propaga para o resultado geral e para o exit code
- `veredito()` acrescenta `resultado_geral`, `motivos_fail`, `casos_executados` e `nao_executados` a todo resultado.
- PASS só se: conferência concluída, sem erro original nem de limpeza, limpeza confirmada ou não necessária, todo critério do lote com caso, e todo caso executado em `LOCAL_OK`/`PROPOSTA_DE_FECHO`.
- Dão FAIL: FALHA, ERRO, DIVERGENTE, PENDENTE, `PARCIAL_…`, status desconhecido, caso malformado ou ausente, nenhum caso executado, passo externo pendente ou erro de limpeza. Roteiros `NAO_EXECUTADO_*` ficam listados e não contam como PASS.
- `codigoDeSaida()`: 0 só para PLANO ou PASS; 1 recusa; 2 FAIL; 3 parado em passo externo. O CLI usa essa função (antes, um caso `LOCAL_FALHA` saía com 0).
- A limpeza continua no `finally`. Testado: erro na conferência deixa a limpeza **CONFIRMADA** e o resultado FAIL/exit 2, e o arquivo de resultado registra FAIL. Falha da própria limpeza preserva o erro original, registra `erro_limpeza` e dá FAIL.

### Achado GRA-2-A1
Proposta separada, com causa, impacto, opções e patch como texto: [`PROPOSTA_GRA-2-A1.md`](PROPOSTA_GRA-2-A1.md). O produto não foi alterado.

### Portabilidade
Ao rodar a suíte nativamente no Windows, apareceram três `import()` de caminho absoluto nos testes, que o Windows não aceita sem `file://`. Foram corrigidos para `pathToFileURL`/`doProduto`. Só testes; o código dos drivers já usava `pathToFileURL`.

Contagens e máquinas: ver [`RESULTADOS.md`](RESULTADOS.md).
