# Checkpoints e continuidade — PR #11

| Marco | SHA / prova | Estado |
| --- | --- | --- |
| Base original da plataforma | c337c65addbc0295c8cc09d0a6617023f114c6c7 | main conferida na abertura |
| Primeiro congelamento do documento independente | 42e13928dabb95753999acbbc06393f73235ab19 | Antes de consultar concorrentes, registra síntese |
| Checkpoint de confronto anterior | 2a4b4c1cfa8e97fae8358b29c6c99b4337479a09 | Referências/estado anteriores a R0, sem SQL integral no Git |
| R0 — recuperação integral | 2ce38c9fe7b6c6ebcb89f7d1a0696af842fb952b | 36 artefatos verificados no GitHub, 28 entradas históricas e SHA agregado reproduzidos |
| R1 — rastreabilidade | da3be8f0e8ca56f805c8d222b69256bb562d5c6d | Módulos, âncoras e fichas versionados; fórmulas, contradições e escritores ausentes marcados |
| R2–R9 — DDL, provas sintéticas e plano | ad6645487f953a358ac4bfc48d59d4434c643b5c | Candidato 006–008, sonda D1 real, fixture migratória, sem execução da suíte completa |
| R10/R11 — parecer com execução parcial | c6f7547d4458afc69257ee33fe2599e300f83d0a | Comparativo por SHA e registro da interrupção do Windows após a sonda |
| R5/R6/R7/R11 — retomada em Linux | Commit que atualiza este arquivo e [evidências](revisao/TESTES_E_EVIDENCIAS.md) | SQLite 21/21, D1 local 22/22 com Worker, staging sintético validado e rascunho #11 atualizado |

O [checkpoint resumido original](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2a4b4c1cfa8e97fae8358b29c6c99b4337479a09/docs/banco-chatgpt/CHECKPOINTS.md) e a [versão literal do ZIP](historico/pacote-2026-11-14/CHECKPOINTS.md) continuam verificáveis. A cópia integral não estabelece que tudo já existia na primeira árvore Git. [Integridade R0](RECUPERACAO_R0.md) e [manifesto da rodada](MANIFESTO_ARTEFATOS.md).

## Continuidade

Os testes de arquitetura foram retomados em Linux a partir dos blobs do HEAD c6f7547d. O primeiro D1 recusou o diagnóstico SQLite `PRAGMA integrity_check`. A suíte passou após usar `quick_check` no D1 e acrescentar reconciliação das linhas e da FK no rebuild. As duas saídas constam no Git. A próxima auditoria pode avaliar o candidato e suas lacunas pelo SHA do PR. Gerenciadores ausentes, equivalência acadêmica e decisões de identidade, custódia e jurisdição seguem no [parecer](PARECER_REVISAO.md).
