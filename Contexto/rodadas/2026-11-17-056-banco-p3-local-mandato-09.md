# Rodada 056 — Banco, P3 local: acesso, adaptador e auditoria (mandato 09)

**Data local:** 17/11/2026 (America/Sao_Paulo). **Branch:** `claude/p3-acesso-adaptador`, PR [#22](https://github.com/caiolunardi/GRADIP_Plataforma/pull/22) em rascunho, sem merge, para `claude/p2-migrations-nucleo`. **Partida:** `0179512` (HEAD aceito do PR #21). **Pedido:** o mandato 09 da [rodada 055](https://github.com/caiolunardi/GRADIP_Plataforma/blob/audit/chatgpt-p0-banco-claude-20261115/Contexto/rodadas/2026-11-17-055-banco-decisoes-p3-mandato-09.md), com a D-045.

**Natureza.** Implementação e validação local, sem conta. Nenhum D1 remoto, conta da Cloudflare ou conta Google foi usado. Os dados são fictícios, e o Google é simulado nos testes.

## Versões

| | SHA |
|---|---|
| Código e testes | `e0bc5fc` |
| Documentação (testado, árvore limpa) | `86db1aac208c6b5c8de6622c49c94ae05b49fa45` |
| Evidências | o commit seguinte: `docs/banco/ensaios/p3-local/saidas/`, `P3.md` e esta rodada |

## Resultado

- Migrations `0041` a `0044`, do DDL anotado. O P2 aceito não mudou.
- Login Google conferido no Worker, sessão por cookie `__Host-` com só o hash no banco, CSRF por origem, cabeçalho e tipo de conteúdo, prazos por ambiente (propostos: equipe 480 min, aluno 720 min, último uso 5 min).
- Autorização no servidor, com a DP-02 (`CONTA_DE_SETOR`) na guarda de toda escrita. C12 e C13 exercidos pela API com mudança entre a checagem prévia e o batch.
- Fila com a reserva da I-4, os sete tipos pelo adaptador Apps Script de teste, ENVIO_INCERTO só reprocessado com confirmação, reconciliação diária e o ensaio da DP-08 (c) com bilhete e SHA-256.
- `aud-selo/1` na rotina agendada, âncora com `AUD.ANCORA.EXPORTAR`, conferência com `INALCANCADA` no banco restaurado, DP-10 (30 dias da recepção, sem termos) e DP-21 (antes e depois só de campo estruturado habilitado).
- O roteiro local rodou com saída 0: 128 de 128 testes (86 do P2 e 42 do P3), 46 casos na matriz, a pasta 67 de 67 e o catálogo 5 de 5.
- O HMAC não foi adotado: o token de identidade atende ao contrato na suíte local, e o ensaio E-6 da homologação decide.

O detalhe está em `docs/banco/ensaios/P3.md`, e o roteiro de homologação, em `docs/banco/ensaios/P3_HOMOLOGACAO.md`.

## Pendências

- Revisão independente do PR, com a aplicação local e a matriz.
- O responsável prepara o Google de teste e os segredos do Worker (roteiro, seção 1) e, com a autorização da D-040, aplica 0041 a 0044 na homologação e roda os cenários H-01 a H-40 e os ensaios E-1 a E-7.
- Decidir os prazos de sessão e do bilhete propostos.
- Limitações registradas no `P3.md`, seção 6: `noReply` do recibo (E-5), reação RECIBO_FALHOU no e-mail com reserva vencida (P4), medições do P3 (E-7).
