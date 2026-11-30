# Rodada 058 — Banco, P3: correções da auditoria do mandato 09 (mandato 10)

**Data local:** 17/11/2026 (America/Sao_Paulo). **Branch:** `claude/p3-acesso-adaptador`, PR [#22](https://github.com/caiolunardi/GRADIP_Plataforma/pull/22) em rascunho, sem merge, para `claude/p2-migrations-nucleo`. **Partida:** `61707c9` (HEAD auditado). **Pedido:** o [mandato 10](https://github.com/caiolunardi/GRADIP_Plataforma/blob/bd45ee1d41639d74de7f487d8e1697e40dbc225e/docs/auditorias/banco-p3-20261117/MANDATO_10.md) e o parecer da [rodada 057](https://github.com/caiolunardi/GRADIP_Plataforma/blob/bd45ee1d41639d74de7f487d8e1697e40dbc225e/Contexto/rodadas/2026-11-17-057-banco-p3-auditoria-mandato-09.md), na branch `audit/chatgpt-p0-banco-claude-20261115` em `bd45ee1`.

**Natureza.** Correção e validação local, sem conta. Nenhum D1 remoto, conta da Cloudflare, conta Google, gatilho, envio real ou CI foi usado. Os dados são fictícios, o relógio é controlado e o Google é simulado.

## Versões

| | SHA |
|---|---|
| Partida (auditado) | `61707c90f80066e8ff658eb9d600057336ba9508` |
| Código, testes e ferramentas (testado, árvore limpa) | `28ba8ca9b5a6eb30a7d1711d4623d96a72be3489` |
| Documentação e evidências | o commit seguinte, só `docs/` e `Contexto/` |

## Resultado

| Achado | Resposta |
|---|---|
| P3-B-01 | Documento gerado em duas fases (COPIA, PRONTO); só conferido sem marcadores conta como pronto; a retomada completa a mesma cópia. |
| P3-B-02 | Migration 0045: transferência curta e exclusiva por apresentação do bilhete, até 5, dentro do prazo; conclusão só com a transferência ativa; arquivo achado por `gradipDocumento`; vencido vai a FALHA_TRANSFERENCIA (`DOC.BILHETES.ENCERRAR`) e à divergência `TRANSFERENCIA_NAO_CONCLUIDA`. |
| P3-B-03 | Rodízio persistido em `payload.cobertura`, ordem estável, até 100 por dia, avanço só depois da página concluída. |
| P3-B-04 | PARA, CC e CCO até `GmailApp.createDraft`; lista de teste para os três; `SEM_DESTINATARIO_PARA` e `PAPEL_NAO_SUPORTADO`. |
| P3-NB-01 | Bytes normalizados e assinatura PNG inteira; o runtime Google fica para a homologação (H-46). |
| P3-NB-02 | Preflight da 0042 (OK, JA_APLICADA, PARADA, TRATAR) e tratamento das reservas vencidas, com trilha, sem apagar tentativa nem reenviar e-mail. |
| P3-NB-03 | Configuração gerada fora do Git com o alvo da prova e o `WORKER_URL`; cliente de ensaio com receitas; página de login; `aud` real pelo `diagnosticoIdentidade`; públicos iguais recusados. |

As regressões novas falham em `61707c9` e passam em `28ba8ca`. O roteiro local completo rodou em `28ba8ca` (D1 vazio e expansão de um P2 povoado no ambiente de homologação local); os números estão em `docs/banco/ensaios/P3.md`, seções 0 e 1, e as saídas em `docs/banco/ensaios/p3-local/saidas/`. O detalhe de cada resposta, os comandos e os limites do simulador estão na seção 0 do `P3.md`; o roteiro de homologação ganhou os passos 2.0 e 2.1, o preflight e os cenários H-41 a H-46.

**Preservado:** P2 aceito (D-044) e migrations 0001 a 0044 sem mudança; DP-02, DP-09, DP-10 e DP-21 (D-045); C12 e C13, conta de setor, reserva por tentativa, selo e âncora (a suíte inteira passa).

## Pendências

- Reauditoria das correções no PR #22.
- O responsável prepara o Google de teste e os segredos e, com a autorização da D-040, roda o preflight, aplica 0041 a 0045 na homologação e executa H-01 a H-46 e E-1 a E-7.
- Decidir os prazos propostos: sessão da equipe 480 min, do aluno 720 min, último uso 5 min, bilhete 10 min e transferência do bilhete 120 s. Nada disso foi decidido nesta rodada.
- O aceite do P3 é do responsável.
