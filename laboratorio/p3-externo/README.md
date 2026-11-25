# Drivers P3 externos (B1, B4, B5): preparo local

> **Nenhum critério foi fechado por este material.** A execução real está **bloqueada**
> até recuperar os preparos privados (perfil Windows `<PERFIL_TRABALHO>`, pasta
> `<PREPARO_P3_PRIVADO>` e `<PROVA_P2_PRIVADA>`) e reconferir o ambiente.
> Os testes aqui usam somente D1 local (Miniflare) e dados fictícios, sem rede.

Produto de referência: `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4` (não alterado).
Os drivers reaproveitam o núcleo original do produto: `worker/` (API, rotinas
`rotinaFrequente`/`rotinaDiaria`/`reconciliar`), `adaptador/apps-script/Nucleo.js`
(carregado em `vm` com Google falso nos testes), migrações via
`docs/banco/ferramentas/migracoes.mjs` e apoios de teste `tests/banco/apoio/`.
Nada do produto é copiado nem modificado.

## Estrutura

| Caminho | Papel |
|---|---|
| `executar.mjs` | CLI. Padrão = **PLANO** (0 efeitos). `--executar` é explícito. |
| `config.exemplo.json` | Exemplo **fictício** versionado (`ficticio: true`, domínios `.invalid`). Nunca executa. |
| `nucleo/config.mjs` | Lê e valida a config externa (fora de Git, UUID do D1, conta, perfil ≠ default, revisão). |
| `nucleo/guardas.mjs` | Autorização selada: executar → não fictícia → lote autorizado → projeto Apps Script (B4/B5) → produto/fontes → prova privada → ferramentas → preflight → catálogo (escrita). |
| `nucleo/d1.mjs` | `d1Local` (testes) e `d1Remoto` (wrangler com `--env homologacao --config <temp> --profile <perfil>`, sem tokens no ambiente; escrita só com autorização ESCRITA; bookmark e export validados). |
| `nucleo/jornal.mjs` | Pasta de saídas privada (fora de Git), trava por lote, plano imutável com hash, tentativas numeradas. |
| `nucleo/fluxo.mjs` | Fluxo comum: guardas → diagnóstico → bookmark + backup → fixture auditada → execução → conferência → limpeza confirmada (`finally`). |
| `lotes/b1.mjs`, `lotes/b4.mjs`, `lotes/b5.mjs` | Fixture, execução, consultas de fecho e limpeza de cada lote. |
| `testes/*.test.mjs` | Testes locais (D1 Miniflare, relógio virtual, Google falso). |
| `testes/Rodar-Testes.ps1` | Executa os testes no contêiner do laboratório com `--network none`, produto/lab somente leitura. |

Documentação por lote: [`lotes/B1.md`](lotes/B1.md), [`lotes/B4.md`](lotes/B4.md), [`lotes/B5.md`](lotes/B5.md).

## Garantias comuns (todas testadas com recusa)

- **Plano por padrão**: sem `--executar` não há wrangler, D1 nem HTTP.
- **Config fora do Git** (inclusive o exemplo, quando dentro do repositório): `CONFIG_DENTRO_DE_REPOSITORIO_GIT`.
- **Alvo por prova, não por nome**: conta, nome **e UUID** do D1 conferidos contra a prova privada; o nome `gradip-homologacao` sozinho nunca basta.
- **Perfil wrangler** nomeado e diferente de `default`; o driver nunca chama `wrangler login`, nunca cria chave nem config.
- **Produto e fontes**: checkout Git limpo na revisão exata, conferido pelo `conferirFonte` do laboratório.
- **Escrita** só depois de bookmark (time travel) + export de backup na pasta privada, e de reconferir prova e catálogo imediatamente antes.
- **Fixture auditada** (`AUD.MANUTENCAO.REGISTRAR` + `aud_alteracoes`) e **limpeza auditada** sem `DELETE` de dados de terceiros; erro original e erro de limpeza são registrados separadamente.
- **Perfis externos preservados**: identidade de teste tem de estar sem perfil; consultas de fecho conferem que perfis não mudaram.
- **Retomável**: o estado vem do D1 (VAZIO / CARREGADA / ENCERRADA); plano divergente na retomada é recusado; plano encerrado exige pasta nova.
- **Método de prova declarado** em cada caso do plano; o status local máximo é `LOCAL_OK`, o remoto máximo é `PROPOSTA_DE_FECHO` (B1) ou `PARCIAL_D1_CONFERIDO_AGUARDA_EVIDENCIA_EXTERNA` (B4/B5). Fecho de critério continua sendo decisão do responsável com a evidência externa.

## Testes locais

```
# no box/Linux
GRADIP_PRODUTO=<copia do produto> GRADIP_PRODUTO_GIT=<clone git limpo 5c8376c> \
WRANGLER_FERRAMENTAS=<npm ci do laboratorio> node --test --test-concurrency=1 testes/*.test.mjs
# no Windows, em contêiner sem rede
.\testes\Rodar-Testes.ps1 -Laboratorio <clone lab> -Produto <clone 5c8376c> -Saida <pasta privada>
```

Resultados registrados em [`RESULTADOS.md`](RESULTADOS.md).

## O que estes testes NÃO comprovam

- Nenhum critério H/E de homologação: não houve Cloudflare, Google, Apps Script, cron real, caixas reais nem portal hospedado.
- O `d1Remoto` foi testado só com `spawnSync` falso (argumentos, ambiente e validação de saída); **nunca rodou contra wrangler real**.
- Google falso não reproduz quotas, permissões, latência nem comportamento real de Drive/Gmail.
- Implementar um driver não é executar um teste (regra do mandato).

## Achado registrado (não corrigido; produto preservado)

**GRA-2-A1**: `worker/banco/modulos/int.mjs:90` rejeita `retorno` com JSON > 4000 caracteres
(422 `CAMPO_INVALIDO`); a coluna `resultado_json` também limita a 4000. Uma página de
conferência da reconciliação com ≥ 41 diferenças (40 → 3976 caracteres; 41 → 4075)
nunca conclui: a tarefa fica `EM_EXECUCAO`, esgota tentativas (`TENTATIVAS_ESGOTADAS`)
e a reconciliação repete a mesma página (`repetida`) todo dia. Reproduzido por
`testes/b5.test.mjs` ("ACHADO GRA-2-A1"). Por isso o B5 usa arquivos reais para H-45
em vez de itens sintéticos ausentes.
