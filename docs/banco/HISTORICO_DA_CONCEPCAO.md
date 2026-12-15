# Histórico da concepção do banco: proposta, auditoria e encerramento

15/12/2026. Este documento junta, num só lugar da `main`, o caminho completo da concepção do banco da GRADIP: as três propostas, o confronto, as auditorias independentes de cada pacote (P0 a P3), as decisões do responsável e o estado em que a concepção fica encerrada.

Até esta data, a `main` tinha só o lado do autor (esta pasta, as rodadas do Claude e as decisões até a D-042). Os pareceres, as decisões D-043 a D-048, as rodadas do auditor e da homologação remota, o confronto e as propostas concorrentes estavam em PRs abertos. Eles foram trazidos para a `main` sem alteração de conteúdo, salvo as omissões e os links corrigidos da seção 6.

## 1. Linha do tempo

| Período | Pacote | O que aconteceu | Decisões |
|---|---|---|---|
| 12–15/11/2026 | Propostas | Três arquiteturas independentes: Claude (esta pasta, PR #13), Grok (PR #1) e ChatGPT (PR #11). | D-013, D-015, D-016, D-019 |
| 15/11/2026 | P0, auditoria | A revisão independente (PR #15) não aprovou a primeira versão: B-01 (concessão fora do predicado da escrita) e B-02. Os mandatos 01 e 02 corrigiram os dois; a reauditoria aprovou. | — |
| 15–16/11/2026 | P0, confronto | Mandato 03: as três propostas comparadas com os mesmos casos (PR #18). Recomendação da base do Claude `fb9d607`, com revisão independente favorável. | D-039 (base escolhida), D-040 (quem prepara, testa e aplica migrations) |
| 16/11/2026 | P0, encerramento | Mandato 04 (CL-4) aplicado; P0 aprovada na rodada 033. | — |
| 16–17/11/2026 | P1 | Ensaio local (PR #19) e prova remota num D1 descartável (PR #20), com auditoria de cada mandato (05 a 07) e matriz remota validada. | D-041 (aceite do P1) |
| 17/11/2026 | P2 | Migrations do núcleo (PR #21), auditoria, correções da rodada 048, reauditoria, criação do D1 de homologação, aplicação e medição da DP-16. | D-042, D-043, D-044 (aceite técnico do P2) |
| 17–22/11/2026 | P3, local | Acesso, sessão e adaptador (PR #22), mandatos 09 a 13, cada um auditado e reauditado; aceite técnico local. | D-045 (entrada do P3), D-046 (prazos de sessão), D-047 (projeto do login), D-048 (contas Gmail) |
| 18–27/11/2026 | P3, homologação remota | Preflight, migrations e 0046 na homologação, login real, adaptador, ciclos de pasta, envio por Gmail, recusas, lotes de critérios H/E, laboratório Docker e drivers externos (PRs #23 a #36 e #32). | registros operacionais (ver seção 3) |
| 30/11/2026 | Consolidação | O PR #54 levou à `main` toda a linha de código do banco (#13 → #53). | — |
| 07/12/2026 | Encerramento | Parecer final de segurança e banco: sem bloqueante; 9 critérios da P3 encerrados, 16 com condição ou data. | decisões de 07/12 na rodada 176/177 |

## 2. Onde está cada parte

### Concepção (lado do autor)

- Arquitetura, princípios, regras, modelos, ADRs, DDL e dicionário: esta pasta, a partir do [README](README.md) e do [PARECER_RODADA_1.md](PARECER_RODADA_1.md).
- Ensaios dos pacotes: [ensaios/](ensaios/) (P1, P1 remoto, P2, P3 e roteiro de homologação da P3).
- Rodadas do autor: `Contexto/rodadas/`, números 026–028, 032, 034, 036, 038, 045–049, 056, 058, 060, 073 e 075.

### Propostas concorrentes e confronto

| Pasta | Origem | Conteúdo |
|---|---|---|
| [`docs/banco-grok/`](../banco-grok/) | PR #1 | proposta independente do Grok |
| [`docs/banco-chatgpt/`](../banco-chatgpt/) | PR #11 | terceira proposta (ChatGPT) e confronto adversarial |
| [`docs/banco-comparativo/`](../banco-comparativo/) | PR #18 | confronto das três propostas com os mesmos casos, evidências e recomendação; rodada 029 |

### Auditoria independente

| Pasta | Pacote |
|---|---|
| [`banco-claude-p0-20261115/`](../auditorias/banco-claude-p0-20261115/) | P0: parecer, reauditorias, reexecução do B-02 e revisão independente do confronto |
| [`banco-p3-20261117/`](../auditorias/banco-p3-20261117/) | P3 local: mandatos 10 e 11, provas adversariais, aceite técnico local |
| [`banco-p3-20261118/`](../auditorias/banco-p3-20261118/) | P3: preparo da homologação, preflight, aplicação, início do Google, mandato 12 |
| [`banco-p3-20261122/`](../auditorias/banco-p3-20261122/) | P3: parecer do mandato 12, mandato 13, diagnóstico do relógio (C13g) |
| [`banco-p3-20261123/`](../auditorias/banco-p3-20261123/) | P3 remota: roteiros PowerShell, evidências e matriz da homologação |
| [`grokbot-p3-docker-20261124/`](../auditorias/grokbot-p3-docker-20261124/) | laboratório Docker offline do executor externo |
| [`banco-p3-continuidade-20261125/`](../auditorias/banco-p3-continuidade-20261125/) | revisões dos fechos, saldos integrais, B4, B5, LA e t49u |
| [`banco-p3-b4-homologacao-20261126/`](../auditorias/banco-p3-b4-homologacao-20261126/) | pacote sanitizado do B4 e proposta de fecho do H-31 (PR #32) |
| [`banco-p3-la-homologacao-20261126/`](../auditorias/banco-p3-la-homologacao-20261126/) | pacote sanitizado do lote LA |
| [`seguranca-banco-20261207/`](../auditorias/seguranca-banco-20261207/) | parecer final, saldo dos critérios da P3 e preparo do repositório público |

Os laboratórios do executor externo ficavam em `laboratorio/p3-docker/` e `laboratorio/p3-externo/` e estão agora em [historico/laboratorio-p3-docker/](historico/laboratorio-p3-docker/) e [historico/laboratorio-p3-externo/](historico/laboratorio-p3-externo/). Eles foram escritos para o código de 27/11/2026 e 7 dos 14 testes deles falham com o código atual, por isso saíram de `laboratorio/`, onde a verificação automática roda todo `*.test.mjs`. Os documentos de auditoria ainda citam os caminhos antigos no texto; só os links foram ajustados.

## 3. Decisões e registros

- Decisões do responsável D-039 a D-048: [Contexto/DECISOES.md](../../Contexto/DECISOES.md). As D-043 a D-048 estavam só na branch de auditoria e foram copiadas sem mudança de texto.
- Os registros técnicos e operacionais da homologação (rodadas 074 a 128) foram escritos pelo auditor no `ATUAL.md`, no `DECISOES.md` e no `PENDENCIAS.md` da branch de auditoria. Eles estão preservados como retrato em [historico/contexto-auditoria-p3/](historico/contexto-auditoria-p3/), no estado de 27/11/2026, e não substituem os arquivos vigentes do `Contexto/`.
- Rodadas do auditor e da homologação: `Contexto/rodadas/`, números 029–031, 033, 035, 037, 039–044, 050–055, 057, 059, 061–072, 074 e 076–128, além das quatro rodadas sem número de 15/11/2026 (retomada e mandatos 01 a 03 da P0).

## 4. Estado em que a concepção fica encerrada

- **Concepção e P0 a P2:** encerrados e aceitos pelo responsável (D-039, D-041, D-044).
- **P3:** aceite técnico local e homologação remota feitos. No saldo de 07/12/2026, 9 dos 25 critérios estão encerrados e 16 seguem com condição ou data. Eles não bloqueiam o modo atual de produção ([CRITERIOS_P3.md](../auditorias/seguranca-banco-20261207/CRITERIOS_P3.md)):
  - antes de mandar e-mail real aos alunos (março de 2027): H-32, H-41, E-1, E-2 e E-5;
  - antes de ligar `ROTINAS_INTEGRACAO=1`: H-35, H-36, H-37, H-40, H-45 e E-3;
  - conferências de leitura em produção e itens com data: H-01, H-38, H-39, H-03 e E-7.
- **Código:** na `main` desde o PR #54 (30/11/2026). As evoluções seguintes (migrations 0047 em diante) são do portal, não da concepção.

O que continua valendo para mudar o esquema: [GOVERNANCA.md](GOVERNANCA.md), [MIGRACOES.md](MIGRACOES.md) e a D-040.

## 5. Os PRs que guardavam este material

Com este documento na `main`, os PRs #1, #11, #15, #18, #23 a #26, #28 a #36 e #32 passam a ser só registro: o conteúdo de documentação deles está aqui. Fechá-los é decisão do responsável ([PRS_FORA_DA_LINHA_PRINCIPAL.md](../auditorias/PRS_FORA_DA_LINHA_PRINCIPAL.md)).

## 6. O que foi omitido na cópia

Seguindo o que a `main` já fez em 07/12/2026 ([REPO_PUBLICO.md](../auditorias/seguranca-banco-20261207/REPO_PUBLICO.md)):

- o ID da conta Cloudflare institucional e o subdomínio `workers.dev` da conta pessoal do responsável, no retrato do `Contexto` da auditoria, trocados por marcadores;
- o nome de empresa e de projetos pessoais do responsável em dois arquivos (`FECHO_H43_PROPOSTO.md` e `laboratorio/p3-docker/MANDATO_GROKBOT.md`).

Na varredura de dados sensíveis (`scripts/verificar-dados.mjs`), os e-mails inventados das provas da P3 entraram na lista de permitidos de `scripts/dados-publicos.json`, junto com um rótulo que só tem a forma de um ID do Google e a lista de caminhos `r1-fontes.tsv` da proposta do ChatGPT; o `database_id` inventado de dois roteiros locais passou para a forma `00000000-…`, que a varredura reconhece como fictícia.

Além disso, 13 links da `MATRIZ_P3_REMOTA.md` que já estavam quebrados na origem (subiam três pastas para arquivos da mesma pasta) foram corrigidos. Um link quebrado na origem, numa cópia de evidência do confronto (`docs/banco-comparativo/evidencias/ensaio/claude/dominios-oficios-README.md`), ficou como estava.

Os originais continuam no histórico do Git e nas cabeças dos PRs.
