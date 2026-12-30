# Rodada 057 — Auditoria independente do P3, mandato 09

Em 17/11/2026, São Paulo, foi auditado o PR #22, HEAD `61707c90f80066e8ff658eb9d600057336ba9508`, branch `claude/p3-acesso-adaptador`, base P2 `0179512bea7de832b0888031e8e1f505182f625a`. O SHA declarado pelo autor como testado é `86db1aac208c6b5c8de6622c49c94ae05b49fa45`; a diferença para o HEAD contém documentação e evidências.

**Veredito:** P3 local precisa de correções antes do aceite e da homologação. A reexecução independente passou 128/128 testes e 46 casos, com migrations 67/67 e catálogo 5/5. A revisão adicional reproduziu quatro falhas que a suíte não cobria.

| ID desta auditoria | Resultado observado |
|---|---|
| P3-B-01 | Depois de falhar entre a cópia e o preenchimento de Google Docs, a retomada retorna SUCESSO com zero campos preenchidos. |
| P3-B-02 | Falha no Drive depois de consumir o bilhete deixa o documento aguardando; repetição retorna BILHETE_USADO, sem recuperação no fluxo entregue. |
| P3-B-03 | Com 101 documentos, duas rotinas diárias geram a mesma página de 100 e deixam o mais antigo fora. |
| P3-B-04 | Papel CCO é convertido em Para pela fachada do Gmail, com retorno SUCESSO. Envio apenas simulado. |

As provas executam o código entregue, com D1 local e Google simulado. Nenhum serviço Google, D1 remoto, Worker institucional, banco de produção ou dado real foi usado. Não houve merge ou alteração na branch do Claude.

Ressalvas: P3-NB-01 sobre bytes com sinal e fidelidade do simulador, P3-NB-02 sobre reserva antiga impedindo a 0042 e P3-NB-03 sobre endpoint/cliente ainda ausentes no roteiro remoto. A primeira não foi comprovada no runtime Google; a segunda depende do estado do banco anterior. Detalhes, fontes, limites e critérios de aceite constam no parecer.

**Decisões preservadas:** P2 aceito (D-044), DP-02/09/10/21 aprovadas pelo responsável na chefia do Serviço de Graduação (D-045), validação local sem CI (D-042), operações remotas pelo responsável (D-040). As quatro propostas de prazo do Claude continuam aguardando decisão; o auditor recomenda 8 h equipe, 12 h aluno, registro a cada 5 min e bilhete de 10 min com a recuperação corrigida. HMAC do adaptador não é exigido nesta correção; confirmar identidade/token real na homologação.

**Próximo trabalho:** mandato 10 para o Claude, correções locais no PR #22 e reauditoria. Não começar os passos remotos do P3 a partir desta entrega sem sanar os achados que os afetam.

Arquivos da revisão na branch independente do auditor:

- [Parecer e critérios](../../docs/auditorias/banco-p3-20261117/PARECER.md)
- [Reexecução independente](../../docs/auditorias/banco-p3-20261117/REEXECUCAO.md)
- [Provas reproduzíveis](../../docs/auditorias/banco-p3-20261117/provas_adversariais.mjs)
- [Observações obtidas](../../docs/auditorias/banco-p3-20261117/provas_adversariais.jsonl)
- [Mandato 10](../../docs/auditorias/banco-p3-20261117/MANDATO_10.md)
