# Rodada 164 — correções prioritárias de destinatários e pastas

02/12/2026. Implementação ChatGPT, a pedido do responsável. Base `d40dfe4a17aefa8da3ea748d3662c379bb5ed397`; branch `fix/seguranca-envios-pastas-20261202`.

S-01: recibo, aviso e indeferimento do TRT só copiam o contato atual da mesma pessoa. A conferência de geração é SQL no batch. A remessa ao adaptador filtra também CC anteriores ou desatualizados, sem apagar o histórico nem mudar a política dos outros módulos. Campo declarado no pedido e cadastro permanecem distintos. Gmail, login alternativo e destinatário principal são preservados.

SEG-007: busca paginada da pasta legada, com deduplicação por ID e recusa por busca incompleta, token repetido ou limite operacional; página vazia com próximo token não encerra a busca. Sem alterar a pasta já escolhida no cadastro, o nome da pasta ou as regras de anexos.

S-08/S-14: teste local do manifesto/Worker confirma a entrada filtrada e a recusa de bilhete avulso por ela. Não foi consultada a implantação efetiva. Nenhuma correção adicional da API direta foi incluída.

Sem migration, dado real, Google/Cloudflare de produto, merge ou deploy. Revisão independente antes da integração, conforme D-015. Resultados e instruções para o Grok em [RELATORIO.md](../../docs/correcoes/seguranca-envios-pastas-20261202/RELATORIO.md) e [REVISAO_GROK.md](../../docs/correcoes/seguranca-envios-pastas-20261202/REVISAO_GROK.md).

## Fechamento: revisão, integração e publicação informada

O Grok aprovou S-01 e SEG-007 na revisão `903b2bb`. PR #72 integrado pelo merge `3c69a14`, com árvore idêntica à implementação revisada. O responsável enviou JSON de publicação dos dois portais OK (28 migrations conferidas, zero aplicadas, banco/mestre preservados e sem reimportação) e confirmou a nova versão implantada do Web App. O número da versão do Apps Script não foi fornecido. [Registro completo](../../docs/correcoes/seguranca-envios-pastas-20261202/PUBLICACAO_INFORMADA.md).

A publicação foi informada pelo operador, sem nova homologação remota do agente. Os outros achados seguem para consolidação posterior. Este registro é somente documental e não pede nova publicação.
