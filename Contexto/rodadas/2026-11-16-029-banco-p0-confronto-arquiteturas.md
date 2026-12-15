# Rodada 029 — Banco, P0, mandato 03: confronto das três propostas e recomendação de arquitetura-base

**Data local:** 16/11/2026, 00h40 (America/Sao_Paulo). **Branch:** `claude/p0-confronto-arquiteturas-banco`, criada da `main` `c337c65`. **PR:** [#18](https://github.com/caiolunardi/GRADIP_Plataforma/pull/18), rascunho, **sem merge**. **Mandato:** [Mandato 03 da P0 do banco](https://github.com/caiolunardi/GRADIP_Plataforma/blob/fccd0947e20f24cb74d21c4d759c37a83429436d/Contexto/rodadas/2026-11-15-banco-p0-mandato-03-comparativo.md).

**Natureza.** Entrega da análise. A aprovação da arquitetura-base cabe ao responsável, depois da revisão independente do parecer. Parecer de IA não é aprovação humana.

**Conflito de interesse.** O Claude, autor desta rodada, escreveu o PR #13, uma das três propostas. Os mesmos casos, critérios e nível de prova foram aplicados às três; as falhas do PR #13 estão na seção 4 do parecer.

## Versões

| Item | SHA |
|---|---|
| Claude, PR #13 | `fb9d6077b6e125e7a6c6544e8e51586762b07a1e` |
| Grok, PR #1 | `1e6297bf4290071979ab0407c38d3e238af6b0c3` |
| GPT, PR #11 | `c0b6e15a73be93c2c6cd3917c0bea8ad70a1f374` |
| Legado | `a08959c557bce551907e75f1db3e1183c5647064` |
| `main` | `c337c65addbc0295c8cc09d0a6617023f114c6c7`, sem mudança durante a rodada |
| Análise | `2f41213e9a2b01984642a56aa416bc740272ff79`, com `docs/banco-comparativo/` |
| Entrega | o commit que traz este registro, que só muda `Contexto/`. O SHA dele está na descrição do PR #18, porque um commit não pode conter o próprio SHA. |

Os três heads foram conferidos por `git ls-remote` em 16/11/2026 e continuam os congelados pelo mandato.

## O que foi feito

- **Casos comuns** nas três propostas, com o mesmo estado inicial, a mesma ação e o mesmo resultado esperado, e controle positivo para cada recusa: autorização e vigência na escrita (CC-A0 a CC-A5), atomicidade e auditoria (CC-B1, CC-B2), idempotência e concorrência (CC-C1 a CC-C3), evolução de tabela referenciada e carga com dados existentes (CC-D1).
- **Extensão por módulo** com um módulo sintético de Ofícios, processo interno sem aluno solicitante, ligado a pessoa, unidade, documento e fila (CC-E1).
- **Fidelidade ao legado** em doze regras do Trancamento Total, com citação de arquivo e linha em `a08959c`.
- **D1 local** (Miniflare 4.20260730.0): a unidade de trabalho do Claude e a mesma operação nas três.
- **Suítes dos autores** reexecutadas como cada um as publica.
- **Reprodução.** Um roteiro único (`docs/banco-comparativo/evidencias/reproduzir.sh`) refaz tudo do zero. Rodada final em 16/11/2026, 03:10 UTC: 35 comandos, todos com código 0, exceto o esperado (`ofi-claude-dic-antes.out`, código 1). Dados fictícios, SQLite em memória e D1 local.

## Resultado

| | Claude | Grok | GPT |
|---|---|---|---|
| Casos comuns | 13 de 14 (CC-C2) | 12 de 14 (CC-A2, CC-A3) | 12 de 14 (CC-A3, CC-D1-carga) |
| Bloqueantes | nenhum | CC-A2 (vigência pela hora do Worker) e CC-A3 (sessão não conferida) | CC-A3 (sem sessão no banco) |
| Ofícios | 5 de 5, nenhum objeto existente alterado | 5 de 5, nenhum objeto alterado | 5 de 6, visão de autorização do núcleo recriada |
| Fidelidade (12 regras) | 4 fiéis, 6 previstas, 2 deliberadas | 4 fiéis, 4 divergentes, 1 prevista, 1 lacuna, 2 deliberadas | 7 fiéis, 2 divergentes, 1 lacuna, 2 deliberadas |
| D1 local | 7/7; 198 instruções com comentário depois do `;` recusadas pelo `prepare()` | 12/12 do autor | 22/22 do autor |

## Recomendação (não é aprovação)

Base: a proposta do Claude em `fb9d607`, com as correções CL-1 a CL-4 (impressão digital do conteúdo na idempotência; comentários do DDL; CHECK de UUID, N-02; `EXC-R07` e `AUD-R04`, N-01 e C3) e os elementos I-1 a I-4 do GPT (impressão digital, validação do envio do TT, checksum das migrations, reserva com desfecho incerto), mais I-5 do Grok, opcional (proteções estruturais geradas). Trancamento Total recomendado como primeiro módulo de escrita do P4; a ordem é do responsável.

## Decisões pedidas ao responsável

DN-0 (base), DP-01 (detalhes), estados dos ADR-B001 a B010, ordem do P4, DN-1 (sessão na escrita ou só na entrada), DN-2 (registro da recusa no mesmo batch), DN-3 (registro do CONFLITO), DN-4 (proteções geradas) e DN-5 (DP-10 e DP-21 diante de `AUD-R04`). Detalhe e consequências em `docs/banco-comparativo/PARECER.md`, seção 7.

## Provas pendentes

D1 remoto nas três; relógio e atomicidade do batch remoto (G-D1-01); reconstrução dentro de uma migration (G-D1-02); o DDL como migration pelo Wrangler; registro das migrations com checksum; custo diante do plano e do limite de CPU; recuperação. Hipóteses e critérios em `docs/banco-comparativo/D1_E_MANUTENCAO.md`, seção 8.

## Limites

- Nenhum SQL em banco remoto, nenhum D1 criado, nenhuma migration, Worker, API, autenticação ou Apps Script alterado; nenhuma planilha real lida.
- Os PRs #1, #11 e #13 e o legado só foram lidos. As correções CL-1 a CL-4 entram no PR #13 numa rodada própria, se o responsável aceitar a base.
- `Contexto/ATUAL.md` recebe uma seção no topo, como nos PRs #13 e #15: o merge de mais de um deles pode pedir resolução de conflito nesse arquivo.

## Próxima ação

Revisão independente do parecer do PR #18. Depois dela, o responsável decide a arquitetura-base e as decisões da seção 7 do parecer. O P1 só começa com esse aceite.
