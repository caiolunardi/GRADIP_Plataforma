# Proposta de correção: GRA-2-A1 (retorno da conferência > 4000 caracteres)

> **Somente proposta.** O produto `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4` **não foi alterado**
> nesta rodada. O patch abaixo é texto para revisão; aplicar exige mandato próprio
> (produto + publicação do Worker de homologação), fora deste PR.

## Causa

1. O adaptador (`adaptador/apps-script/Nucleo.js`, `DRIVE.CONFERENCIA.EXECUTAR`) devolve
   `retorno = { diferencas: [{ codigo, tabela, id }...], conferidos }`, com uma entrada por item
   divergente da página.
2. A página tem até `itens` = 100 (`worker/banco/modulos/int.mjs:296`, `dados.itens ?? 100`).
3. `validarConclusao` (`worker/banco/modulos/int.mjs:90`) recusa qualquer `retorno` cujo
   `JSON.stringify` passe de 4000 caracteres → 422 `CAMPO_INVALIDO` (`campo: 'retorno'`).
4. Mesmo sem a linha 90, `int_tarefas.resultado_json` tem `CHECK (length(resultado_json) <= 4000)`
   (`migrations/0005_int_fila_de_tarefas.sql:85`), e a conclusão grava `$retorno` inteiro ali
   (`int.mjs:178`).

Uma diferença ocupa cerca de 70 a 100 caracteres (`ARQUIVO_FORA_DO_LUGAR` + `doc_documentos` +
UUID). O limite dispara a partir de **38 diferenças** quando todas usam o código mais longo
(`ARQUIVO_FORA_DO_LUGAR`), conforme o PR candidato #27; com códigos mistos fica perto de 41 (medido no
teste deste harness: 40 diferenças → 3976 caracteres, passa; 41 → 4075, recusado).

## Impacto

- Uma página com ≥ 38 diferenças (código mais longo; ~41 com códigos mistos) **nunca conclui**: a tarefa fica `EM_EXECUCAO`, o adaptador
  re-tenta até `TENTATIVAS_ESGOTADAS`, e a reconciliação seguinte repete a mesma página
  (`cobertura.repetida = 1`), todo dia. A reconciliação do Drive para de avançar no ciclo inteiro.
- Nenhuma das divergências daquela página vira `int_divergencias`. O caso em que mais importa
  detectar (pasta movida ou apagada, com dezenas de arquivos) é justamente o que trava.
- Não há perda de dado nem efeito indevido: só falta de detecção e uma tarefa travada.
- Severidade proposta: **média/alta** para H-45/H-40 (cobertura da reconciliação). É silenciosa,
  porque aparece só como `RESERVA_PARADA` ou `TAREFA_EM_FALHA_DEFINITIVA` depois.
- Reprodução: `laboratorio/p3-externo/testes/b5.test.mjs`, teste "ACHADO GRA-2-A1".

## Opções

| # | Opção | Muda | Prós | Contras |
|---|---|---|---|---|
| A | **Limite por tipo + resumo em `resultado_json`** (recomendada) | só Worker (`int.mjs`) | Sem migration, sem mexer no adaptador nem no contrato; cobertura de 100 itens/dia mantida; divergências continuam vindo de `$retorno` | `resultado_json` da conferência passa a guardar só o resumo (contagens), não a lista; a lista fica em `int_divergencias` |
| B | Página menor (`itens` padrão 35) | só Worker (`int.mjs:296`) | Uma linha; pior caso (35 × ~100 + envelope) < 4000 | Ciclo ~3× mais lento (universo/35 dias); não resolve se o formato crescer |
| C | Formato compacto no adaptador (`[codigo_curto, indice]`) | adaptador + Worker (2 consumidores) | 100 diferenças cabem em ~1500 caracteres | Muda contrato; exige republicar o Apps Script e ajustar `int.mjs:188` e `doc.mjs:258-261` |
| D | Ampliar o CHECK da coluna | migration (reconstrução da tabela no SQLite) | Guarda tudo | Migration pesada em tabela de fila; não recomendada |
| E | Adaptador trunca e sinaliza | adaptador + Worker | — | Precisa de lógica para não avançar a página; risco de perder diferenças |

**Recomendação:** A. B serve de mitigação imediata se A não puder entrar logo; é
operacionalmente segura, mas reduz a cobertura diária.

## Patch sugerido (opção A), como texto

```diff
--- a/worker/banco/modulos/int.mjs
+++ b/worker/banco/modulos/int.mjs
@@ validarConclusao
-function validarConclusao(d) {
+// A conferência devolve uma entrada por diferença (até `itens` = 100 por página):
+// o retorno dela pode passar de 4000. Ele não é gravado inteiro (ver resultado_json
+// abaixo); as divergências saem de $retorno. Demais tipos seguem com 4000.
+const RETORNO_MAX = 4000, RETORNO_MAX_CONFERENCIA = 16000, DIFERENCAS_MAX = 200;
+const DIFERENCA_CODIGOS = new Set(['ARQUIVO_AUSENTE', 'ARQUIVO_NA_LIXEIRA', 'ARQUIVO_FORA_DO_LUGAR', 'PASTA_AUSENTE', 'PASTA_NA_LIXEIRA', 'PASTA_FORA_DO_LUGAR']);
+function retornoValido(r) {
+  if (typeof r !== 'object' || Array.isArray(r)) return false;
+  const n = JSON.stringify(r).length;
+  if (n <= RETORNO_MAX) return true;
+  // Só a forma exata da conferência ganha o limite maior.
+  const ks = Object.keys(r);
+  return n <= RETORNO_MAX_CONFERENCIA && ks.every((k) => k === 'diferencas' || k === 'conferidos')
+    && Array.isArray(r.diferencas) && r.diferencas.length <= DIFERENCAS_MAX
+    && r.diferencas.every((x) => x && DIFERENCA_CODIGOS.has(x.codigo) && (x.tabela === 'doc_documentos' || x.tabela === 'doc_pastas') && typeof x.id === 'string' && x.id.length <= 64);
+}
+function validarConclusao(d) {
   if (!RESULTADOS.has(d.resultado)) return { motivo: 'CAMPO_INVALIDO', campo: 'resultado' };
-  if (d.retorno !== undefined && d.retorno !== null && (typeof d.retorno !== 'object' || Array.isArray(d.retorno) || JSON.stringify(d.retorno).length > 4000)) return { motivo: 'CAMPO_INVALIDO', campo: 'retorno' };
+  if (d.retorno !== undefined && d.retorno !== null && !retornoValido(d.retorno)) return { motivo: 'CAMPO_INVALIDO', campo: 'retorno' };
@@ conclusão (UPDATE int_tarefas, ~linha 178)
-        resultado_json = CASE WHEN $efeito = 'CONCLUIDA' THEN $retorno ELSE resultado_json END,
+        resultado_json = CASE WHEN $efeito <> 'CONCLUIDA' THEN resultado_json
+          WHEN tipo_codigo = 'DRIVE.CONFERENCIA.EXECUTAR' AND length($retorno) > 4000
+            THEN json_object('conferidos', json_extract($retorno, '$.conferidos'), 'diferencas_total', json_array_length($retorno, '$.diferencas'), 'resumido', 1)
+          ELSE $retorno END,
```

Notas do patch:
- Nada muda para retornos ≤ 4000. O resumo entra só quando o retorno da conferência passa do limite.
- `RETORNO_EXIGIDO['DRIVE.CONFERENCIA.EXECUTAR'] = ['diferencas']` e as inserções em
  `int_divergencias` (`int.mjs:188`) e em `doc.mjs:258-261` continuam lendo `$retorno`, sem mudança.
- O CHECK da coluna fica intacto (o resumo tem ~80 caracteres), então não há migration.
- Conferir o limite de tamanho de instrução/parâmetro do D1 para 16 000 caracteres de parâmetro
  (dentro do limite documentado de 100 KB por instrução; confirmar na revisão).
- `int_tarefas.resultado_json` é `COPIA` em `worker/banco/campos.mjs:278`: avaliar se o resumo
  atende ao uso desse campo.

## Testes propostos (para quando o produto for alterado)

1. Inverter o teste "ACHADO GRA-2-A1": com 38, 41 e 100 diferenças a página **conclui**, gera 38/41/100
   `int_divergencias` sem duplicar, `resultado_json` ≤ 4000 com `resumido = 1`, e a página seguinte avança.
2. 201 diferenças, código fora da lista, chave extra ou retorno > 16 000 → 422 `CAMPO_INVALIDO`.
3. Outros tipos com retorno > 4000 continuam recusados.
4. Regressão: suíte do produto e B5 (H-45/H-40) inteiras.
