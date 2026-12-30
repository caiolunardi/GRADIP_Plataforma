# Confronto das propostas de banco da GRADIP (P0, mandato 03)

**Estado.** Análise para revisão independente. Não aprova a arquitetura-base: a aprovação cabe ao responsável, depois da revisão independente do parecer. Parecer de IA não é aprovação humana.

**Autoria e conflito de interesse.** Esta análise foi feita pelo Claude, autor de uma das três propostas (PR #13). Os mesmos casos, critérios e nível de prova foram aplicados às três, e as falhas da proposta do Claude estão listadas no parecer (seção 4).

**Recomendação em uma frase.** Usar a proposta do Claude em `fb9d607` como base, com quatro correções e cinco elementos das outras duas; os bloqueantes demonstrados são do Grok (vigência e sessão) e do GPT (sessão). Detalhe e ressalvas no [PARECER.md](PARECER.md).

## Versões comparadas

| Proposta | PR | Commit congelado | Pasta do autor |
|---|---|---|---|
| Claude | [#13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13) | `fb9d6077b6e125e7a6c6544e8e51586762b07a1e` | `docs/banco/` |
| Grok | [#1](https://github.com/caiolunardi/GRADIP_Plataforma/pull/1) | `1e6297bf4290071979ab0407c38d3e238af6b0c3` | `docs/banco-grok/` |
| GPT | [#11](https://github.com/caiolunardi/GRADIP_Plataforma/pull/11) | `c0b6e15a73be93c2c6cd3917c0bea8ad70a1f374` | `docs/banco-chatgpt/` |
| Legado | `caiolunardi/Sistemas_IPUSP_GoogleScript` | `a08959c557bce551907e75f1db3e1183c5647064` | só leitura |

## Ordem de leitura

1. [PARECER.md](PARECER.md): recomendação, critérios decisivos, bloqueantes, falhas da proposta do Claude, incorporações, caminho até o piloto de escrita, decisões do P0, provas do P1 e hipóteses anteriores.
2. [MATRIZ.md](MATRIZ.md): uma linha por caso, com o resultado e a classe da evidência nas três propostas.
3. [FIDELIDADE_LEGADO.md](FIDELIDADE_LEGADO.md): as doze regras do Trancamento Total, as diferenças deliberadas, as decisões acadêmicas em aberto e o ajuste de `EXC-R07` e `AUD-R04`.
4. [EXTENSAO_OFICIOS.md](EXTENSAO_OFICIOS.md): o módulo sintético de Ofícios nas três, com os arquivos, o catálogo, os contratos e as suítes.
5. [D1_E_MANUTENCAO.md](D1_E_MANUTENCAO.md): consequências para o Workers + D1 e para a manutenção, com as hipóteses do P1.
6. [EVIDENCIAS.md](EVIDENCIAS.md): ambiente, preparação, comando, dados e saída de cada passo.

## Classes da evidência

| Sigla | Significado |
|---|---|
| RE | Reexecução própria nesta rodada, com o roteiro `evidencias/reproduzir.sh` |
| PA | Publicado pelo autor e não reexecutado aqui |
| IC | Inspeção do código ou do documento, sem execução |
| PP | Prova pendente; a célula diz o que falta |

## Pasta `evidencias/`

| Caminho | Conteúdo |
|---|---|
| `reproduzir.sh` | refaz tudo do zero, na mesma ordem: suítes dos autores, casos comuns, fidelidade, Ofícios e D1 local |
| `roteiros/` | os roteiros dos casos e o bloco de exportações que transforma `ddl.mjs` em biblioteca |
| `ensaio/` | o módulo de Ofícios escrito para o Claude e para o Grok (o do GPT é gerado por `roteiros/ofi_gpt_009.mjs`) |
| `logs/` | a saída da rodada final, com os caminhos locais trocados |
| `SHA256SUMS` | o hash de cada arquivo acima |

## O que esta rodada não fez

- Não executou SQL em banco remoto, não criou D1, não aplicou migration, não mexeu em Worker, API, autenticação nem Apps Script.
- Não leu planilha real. Todos os dados são fictícios, com e-mails em domínios reservados.
- Não alterou os PRs #1, #11 e #13 nem o legado. As correções sugeridas para o PR #13 estão no parecer e entram lá numa rodada própria.
