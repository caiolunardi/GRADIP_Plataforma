# GRA-2-A1: correção candidata do limite de retorno da conferência

Data: 25/11/2026 (America/Sao_Paulo). Situação: **candidata para revisão**. Sem merge, sem deploy, sem publicação na homologação.

## Cabeçalho da auditoria

- **Quem autoriza e finalidade:** o responsável pelo projeto GRADIP (mandato de continuidade de 25/11/2026, seção 7, e encaminhamento `docs/auditorias/banco-p3-continuidade-20261125/ENCAMINHAMENTO_GROKBOT.md` em `8ba8438`, seção 5). Finalidade defensiva: corrigir a falta de detecção da reconciliação do nosso próprio sistema.
- **Repositório e revisão:** `caiolunardi/GRADIP_Plataforma`. Base: produto `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4` (ponta de `claude/p3-acesso-adaptador`, a mesma revisão usada no laboratório e nos ensaios P3). `main` não contém o banco (`worker/banco`), por isso não serve de base.
- **Ambiente:** Linux do Grokbot, Node 24.22.1, Wrangler 4.162.0 (a versão do laboratório P3), D1 local do Wrangler (`getPlatformProxy`). Sem conta Cloudflare, sem rede para os testes.
- **Recursos e fixtures:** só fixtures fictícias do próprio teste (UUIDs `00000000-0000-4000-8000-…`, domínio `.invalid`, Drive simulado).
- **Efeitos externos:** nenhum. Nada foi executado na homologação, na produção ou no Google.

## Defeito (produto original)

`worker/banco/modulos/int.mjs:90` recusa qualquer `retorno` com mais de 4000 caracteres (422 `CAMPO_INVALIDO`). A conferência devolve uma diferença por item divergente de uma página de até 100 itens. Medido: com o código mais longo (`ARQUIVO_FORA_DO_LUGAR`) a recusa começa em **38** diferenças (37 = 3918 caracteres); com códigos misturados, por volta de 41. A página nunca conclui, a reconciliação repete o mesmo trecho todo dia e nenhuma das divergências daquela página é registrada.

Além disso, `int_tarefas.resultado_json` tem `CHECK (length(resultado_json) <= 4000)` (`migrations/0005_int_fila_de_tarefas.sql:85`), e a conclusão gravava o retorno inteiro ali.

## Desenho

Só `worker/banco/modulos/int.mjs` muda. Sem migration, sem mudança no adaptador nem no contrato HTTP.

1. **Antes do batch (forma, sem banco):** até 4000 continua como antes. Acima de 4000, só passa a forma exata da conferência: chaves `diferencas` e `conferidos`; `conferidos` inteiro ≥ 1; de 1 a `conferidos` diferenças; cada uma com exatamente `codigo`, `tabela`, `id`, com o código compatível com a tabela; sem item repetido; total ≤ 20000 (o mesmo limite de `payload_json`, de onde vêm os itens). Fora disso: 422 `CAMPO_INVALIDO`, como antes.
2. **No batch (decisão, contra o D1):** pré-condição nova `retorno_no_limite_do_tipo` (motivo `RETORNO_ACIMA_DO_LIMITE`, 409). Retorno acima de 4000 só vale se a tarefa gravada for `DRIVE.CONFERENCIA.EXECUTAR` do módulo `int`, `EM_EXECUCAO` com a reserva pedida, do cliente que chama e ainda vigente, o cliente tiver o tipo, o resultado for `SUCESSO`, `conferidos` for igual ao número de itens da página em `payload_json` e **cada diferença for um item dessa página** (mesma tabela e id), sem repetição. A aparência do JSON não basta: a forma da conferência mandada para uma tarefa de e-mail é recusada.
3. **Persistência:** todas as diferenças continuam lidas de `$retorno` e viram `int_divergencias` no mesmo batch que conclui a tarefa e aplica a reação do módulo `doc` (atômico). `resultado_json` recebe o retorno inteiro até 4000; acima, só na conferência, o resumo `{"conferidos","diferencas_total","diferencas_em":"int_divergencias","resumido":1}` (~90 caracteres). Para outro tipo acima de 4000 (não alcançável depois da pré-condição), o retorno inteiro bateria no CHECK e o batch seria desfeito.
4. **Sem duplicação:** o `INSERT` das divergências passa a ler as diferenças com `DISTINCT`. Sem isso, um mesmo item repetido no retorno (caminho até 4000) gerava duas divergências, porque o `INSERT … SELECT` não enxerga as linhas que ele mesmo grava. A regra já existente de não repetir divergência `ABERTA` continua.

### Consumidores conferidos

- `int_divergencias` (`int.mjs`) e a reação de `doc` (`doc.mjs:258-261`, `INDISPONIVEL`) leem `$retorno`, não `resultado_json`: recebem a lista inteira.
- `resultado_json` não tem outro leitor no Worker, no adaptador ou no front; é `COPIA` em `campos.mjs:278`, mas a conclusão não o audita por `alteracao()` (só `estado`). O resumo não muda auditoria nem retenção.
- O evento de auditoria guarda só `resultado` e `efeito` (`detalheSucesso`); a impressão é o HMAC dos dados, sem tamanho fixo.
- Corpo HTTP: `LIMITE_CORPO` = 64 KiB (`api.mjs:25`); 20000 de retorno cabe com folga. O retorno real de 100 diferenças com o código mais longo tem 10533 caracteres.
- D1: o retorno vai como parâmetro ligado (não entra no texto da instrução); fica bem abaixo do limite de tamanho de valor do D1.

### Por que sem migration

Ampliar o CHECK exigiria reconstruir `int_tarefas` (tabela de fila) no SQLite. O resumo cabe no limite atual e a lista completa já tem lugar próprio (`int_divergencias`).

## Testes (`tests/banco/p3_gra2a1_retorno_conferencia.test.mjs`, 6 novos)

1. 41 diferenças pelo adaptador real (`Nucleo.ciclo`) com Drive simulado: conclui, 41 divergências exatas, resumo ≤ 4000, `INDISPONIVEL` para ausentes/lixeira, `REPETICAO` na mesma execução, `RESERVA_DIVERGENTE` em outra, rotina repetida sem efeito, página seguinte avança a partir do item 100.
2. 100 diferenças com o código mais longo (10533 caracteres): 100 divergências na ordem; o ciclo 2 reconfere a mesma página e não duplica.
3. Fronteira: a maior página que cabe em 4000 continua gravando o retorno inteiro (comportamento original); item repetido num retorno pequeno vira uma divergência.
4. Recusas: acima de 20000, chave extra, código desconhecido, código incompatível com a tabela, campo extra, item repetido, mais diferenças que conferidos e outra forma acima de 4000 (422); item fora da página, item de outra tabela, `conferidos` diferente da página e falha com retorno grande (409). Nada gravado; a reserva continua válida e a conclusão correta passa depois.
5. Outros tipos: a forma da conferência numa tarefa de e-mail é 409 pelo tipo gravado; outro retorno acima de 4000 é 422; o CHECK da coluna recusa 4001.
6. Atomicidade: um gatilho de teste aborta a 77ª divergência; nada parcial fica (tarefa, divergências, documentos); sem o gatilho, a mesma reserva conclui com as 100.

Controle negativo: os 6 testes, rodados contra o `int.mjs` original, falham (6/6). No teste 5 a falha no original é de motivo (422 em vez de 409), e no 3 é a duplicação.

## Resultados (PASS local, não Docker)

- `npm run test:banco`: **184/184** (178 originais + 6 novos), sem skip.
- `npm run test:frontend`: **86/86**.
- Docker sem rede: **não executado** nesta rodada.

## Limites e próximos passos

- Não publicado na homologação; a publicação depende de revisão do diff e de um encaminhamento próprio.
- Enquanto o produto original estiver publicado, H-40 e H-45 do B5 não podem fechar com páginas de 38 ou mais diferenças, e E-3, se executado em massa, sofre o mesmo efeito. Ver o relatório do PR.
