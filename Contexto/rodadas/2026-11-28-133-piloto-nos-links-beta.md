# Rodada 133 — piloto nos dois links beta existentes

O responsável corrigiu o destino da apresentação: em 30/11/2026 quer operar o formulário e o gerenciador **nos URLs já publicados**, ao final dos 15 minutos, depois dos Apps Scripts. Autorizou a conexão ao banco com dados fictícios, mantendo esses serviços em BETA. O encaminhamento operacional da rodada 132, commit `d2609bcf`, fica substituído pelo README atualizado do PR #38.

Alvos fixos: `gradip-plataforma-beta.gradip-usp.workers.dev` e `gradip-servidores-beta.gradip-usp.workers.dev`. Não se criam outros endereços de portal. O D1 é exclusivamente fictício, `gradip-demo-congregacao-20261130`; não há escrita em `gradip-homologacao` ou publicação no Worker do banco/B5. O núcleo real do TRT é reutilizado com as duas personas fictícias. Nenhum envio de e-mail, acesso ao Google, cron ou ação no Júpiter.

As prévias dos portais continuam públicas; entrar no piloto pede um código informado antes da apresentação. A liberação usa cookie HttpOnly, Secure e SameSite=Strict, com assinatura ligada à persona e ao prazo. O acesso é demonstrativo e sinalizado como BETA. Não é prova nova de OAuth. O verificador do laboratório não entra no backend institucional.

Antes de qualquer escrita remota, o publicador preserva as versões ativas dos dois portais. Recusa tráfego dividido, conta/UUID divergentes e implantação concorrente. Assets anteriores são preservados por sete dias. Se a execução antiga já criou o D1 fictício, só é reutilizado com a prova privada exata daquela operação. Não se adota um banco existente pelo nome.

O recebimento temporário termina em 02/12 às 00h BRT. Depois, os portais continuam acessíveis com um build visual de reserva, sem chamadas ao banco ou login fictício; não se desliga o site inteiro. Dados e trilha da apresentação ficam preservados. Reversão da versão dos portais é independente do banco e está incluída na recuperação autorizada em caso de falha.

Verificação local: 7/7 testes direcionados (seis recusas/limites do operador com Wrangler simulado e jornada real no Chromium com Worker/D1 local), duas abas no mesmo contexto a 1280×720, recebimento e atendimento, consulta da situação, código do piloto, expiração que preserva o site e build de reserva sem API. Quatro builds Vite (dois conectados e dois de reserva); compilação Wrangler sem publicação. Não equivale a deploy/smoke remoto, revisão independente ou fecho de auditoria P3.

Próximo passo: Grok executa o publicador atualizado no perfil institucional já disponível, confere os dois links existentes e entrega o resumo sanitizado e a instrução privada de acesso. Se houver falha após publicação parcial, conclui o smoke ou reverte somente os portais tocados às versões preservadas. Não pedir outra autorização para o mesmo escopo. Não fazer merge por inferência. Preservar a campanha B5 e seu saldo formal.

[Encaminhamento operacional](../../laboratorio/trt-demo/README.md) · [Roteiro da apresentação](../../apresentação/ROTEIRO_30NOV_PILOTO.md).
