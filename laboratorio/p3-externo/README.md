# Drivers P3 externos (B1, B4, B5, LA)

> **Rodada124, 26/11/2026:** LA preparado para H-12, H-23, H-24 e H-04e.
> Os testes desta preparação usam D1 local e dados fictícios. Nenhum fecho remoto
> novo. B1 e B4 já têm provas anteriores, revistas nos PRs #30/#31; B5 continua
> separado. O saldo integral permanece em 31 itens não condicionais abertos.
> Instruções atuais em [LA](lotes/LA.md) e no
> [encaminhamento](../../docs/auditorias/banco-p3-continuidade-20261125/MANDATO_LA_GROKBOT_20261126.md).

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
| `lotes/b1.mjs`, `lotes/b4.mjs`, `lotes/b5.mjs`, `lotes/la.mjs` | Fixture, execução, consultas de fecho e limpeza de cada lote. |
| `testes/*.test.mjs` | Testes locais (D1 Miniflare, relógio virtual, Google falso). |
| `testes/correcoes.test.mjs` | Testes negativos das correções da revisão (consulta, autorização, veredito/exit, limpeza com falha). |
| `testes/Rodar-Testes.ps1` | Executa os testes no contêiner do laboratório com `--network none`, produto/lab somente leitura. |

Documentação por lote: [`lotes/B1.md`](lotes/B1.md), [`lotes/B4.md`](lotes/B4.md), [`lotes/B5.md`](lotes/B5.md), [`lotes/LA.md`](lotes/LA.md).

## Garantias comuns (todas testadas com recusa)

- **Plano por padrão**: sem `--executar` não há wrangler, D1 nem HTTP.
- **Config fora do Git** (inclusive o exemplo, quando dentro do repositório): `CONFIG_DENTRO_DE_REPOSITORIO_GIT`.
- **Alvo por prova, não por nome**: conta, nome **e UUID** do D1 conferidos contra a prova privada; o nome `gradip-homologacao` sozinho nunca basta.
- **Perfil wrangler** nomeado e diferente de `default`; o driver não cria credenciais nem altera o perfil. A configuração temporária do comando é exclusiva e aponta apenas para o alvo conferido.
- **Produto e fontes**: checkout Git limpo na revisão exata, conferido pelo `conferirFonte` do laboratório.
- **Escrita** só depois de bookmark (time travel) + export de backup na pasta privada, e de reconferir prova e catálogo imediatamente antes.
- **Fixture auditada** (`AUD.MANUTENCAO.REGISTRAR` + `aud_alteracoes`) e **limpeza auditada** sem `DELETE` de dados de terceiros; erro original e erro de limpeza são registrados separadamente.
- **Perfis externos preservados**: B1 exige identidade de teste sem perfil. LA cria pessoas, contas e atribuições próprias; não usa nem altera a identidade configurada para B1. Seu fecho compara digests de perfis, bloqueios/vínculos de contas e admissões externas.
- **Retomável**: o estado vem do D1 (VAZIO / CARREGADA / ENCERRADA); plano divergente na retomada é recusado; plano encerrado exige pasta nova.
- **Consulta nunca escreve (estrutural)**: `consultar()` dos adaptadores local e remoto só aceita uma instrução `SELECT`/`WITH`/`VALUES` (ou PRAGMA de leitura listado) sem palavra mutante fora de literais (`exigirSomenteLeitura`). O modo `--apenas-conferir` não emite autorização de escrita e entrega ao fluxo só `somenteLeitura(d1)`: sem `marcador`/`exportar`, e com `aplicar()` que sempre recusa. O plano não cria adaptador nenhum. O adaptador local só escreve se for criado com `{ escrita: true }`.
- **Autorização não clonável e amarrada ao alvo**: `autorizar()` emite o objeto só depois de todas as conferências (produto/fontes, prova privada, ferramentas, preflight e, para escrita, catálogo lido do **mesmo** alvo). A validade fica num `WeakMap` do módulo e é ligada ao **digest do alvo conferido**: conta, nome e UUID do D1, perfil, Worker, revisão/árvore/fontes do produto, hash da prova P2 e da allowlist, lote e nível. Cópia (`{...a}`, `Object.create`, `structuredClone`, JSON) não vale, e `JSON.stringify` recusa. Cada autorização cria um único adaptador (uso único), vive só no processo e é revogada se a reconferência (`reconferirAlvo`, antes da carga) ou o ponto de escrita (`exigirVigente` em cada `aplicar`/`consultar` remoto) encontrar digest diferente. A config é congelada em profundidade.
- **Veredito e exit code**: cada execução sai com `resultado_geral` `PASS` ou `FAIL` e `motivos_fail`. Só é PASS se a conferência foi concluída, não houve erro original nem de limpeza, a limpeza foi confirmada ou não era necessária, todo critério do lote tem caso e todo caso executado está em `LOCAL_OK`/`PROPOSTA_DE_FECHO`. Qualquer FALHA, ERRO, DIVERGENTE, PENDENTE, `PARCIAL_…`, status desconhecido, caso ausente ou passo externo pendente dá FAIL. Roteiros (`NAO_EXECUTADO_*`) ficam em `nao_executados` e não contam como PASS. Exit: **0** só para PLANO ou PASS, **1** recusa de guarda, **2** FAIL, **3** parado em passo externo (também FAIL). A limpeza continua no `finally` e roda mesmo com falha.
- **Método de prova declarado** em cada caso do plano; o status local máximo é `LOCAL_OK`, o remoto máximo é `PROPOSTA_DE_FECHO` (B1) ou `PARCIAL_D1_CONFERIDO_AGUARDA_EVIDENCIA_EXTERNA` (B4/B5; este último dá `resultado_geral` FAIL até a evidência externa). Fecho de critério continua sendo decisão do responsável com a evidência externa.

## Testes locais

```
# no box/Linux
GRADIP_PRODUTO=<copia do produto> GRADIP_PRODUTO_GIT=<clone git limpo 5c8376c> \
WRANGLER_FERRAMENTAS=<npm ci do laboratorio> node --test --test-concurrency=1 testes/*.test.mjs
# no Windows, em contêiner sem rede
.\testes\Rodar-Testes.ps1 -Laboratorio <clone lab> -Produto <clone 5c8376c> -Saida <pasta privada>
```

Resultados registrados em [`RESULTADOS.md`](RESULTADOS.md). Correções da revisão do PR #25:
[`RELATORIO_REVISAO_PR25.md`](RELATORIO_REVISAO_PR25.md). Proposta para o achado GRA-2-A1:
[`PROPOSTA_GRA-2-A1.md`](PROPOSTA_GRA-2-A1.md).

## Limites da prova local (histórico B1/B4/B5 e preparação LA)

- Um PASS local não fecha critério H/E de homologação: esta preparação LA não operou Cloudflare, Google, Apps Script, cron real, caixas reais nem portal hospedado.
- A suíte local usa `spawnSync` falso para testar o `d1Remoto`; as execuções reais anteriores de B1/B4 ficam nas provas dos PRs #28/#29/#32, separadas deste resultado.
- Google falso não reproduz quotas, permissões, latência nem comportamento real de Drive/Gmail.
- Implementar um driver não é executar um teste (regra do mandato).

## Achado no produto original (produto de referência preservado)

O candidato GRA-2-A1 do PR #27 foi publicado em homologação em rodada anterior.
Os testes abaixo continuam usando o original 5c8376c: a reprodução do defeito
nessa versão é intencional. LA não publica nem modifica o candidato.

**GRA-2-A1**: `worker/banco/modulos/int.mjs:90` rejeita `retorno` com JSON > 4000 caracteres
(422 `CAMPO_INVALIDO`); a coluna `resultado_json` também limita a 4000. Uma página de
conferência da reconciliação com ≥ 38 diferenças (código mais longo, `ARQUIVO_FORA_DO_LUGAR`;
~41 com códigos mistos, como no teste deste harness: 40 → 3976 caracteres; 41 → 4075)
nunca conclui: a tarefa fica `EM_EXECUCAO`, esgota tentativas (`TENTATIVAS_ESGOTADAS`)
e a reconciliação repete a mesma página (`repetida`) todo dia. Reproduzido por
`testes/b5.test.mjs` ("ACHADO GRA-2-A1"). Por isso o B5 usa arquivos reais para H-45
em vez de itens sintéticos ausentes. Causa, impacto, opções e patch sugerido (texto, produto
inalterado): [`PROPOSTA_GRA-2-A1.md`](PROPOSTA_GRA-2-A1.md).
