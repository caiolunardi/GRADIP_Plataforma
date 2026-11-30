# Rodada 132 — demonstração funcional para a Congregação

**Prazo:** segunda-feira, 30/11/2026, apresentação de 15 minutos. O responsável usará outro computador e pediu um formulário e o gerenciador de trancamento rodando nos portais. Base: PR #37, `a14958a75a6d6be8fd9f3affe1b893a0f5dd2b07`.

Preparado um laboratório demonstrativo sobre o código do piloto: duas pessoas fictícias, recebimento e consulta do requerimento, comprovante, leitura da equipe, conclusão e consulta da situação pelo aluno. São o frontend e as operações do produto, com acesso fictício identificado e separado. Não se representa login Google como prova nova. O verificador do laboratório não é importado pelo produto.

N2-C2 neste ambiente fictício; controles N3-C2 do produto são reutilizados. Nenhuma modificação em `src/`, `worker/banco/`, migrations ou configs institucionais. A publicação admite apenas dois Workers novos e um D1 novo com nomes fixos. Confere conta contra a prova privada existente, exige marcador no banco, protege o acesso por senha exclusiva e desliga automaticamente em 02/12/2026 às 00h BRT. Rotas do adaptador e demais operações não são expostas. Sem cron, Google, e-mail real ou alteração do B5. Recibos permanecem na outbox isolada.

Verificação local: **5/5 testes** direcionados, incluindo quatro recusas do operador e uma jornada Chromium com D1/workerd real. Cobertos acesso anônimo, origem divergente, banco sem marcador, prazo encerrado, operações fora da demonstração, duas abas com cookies independentes, recebimento, atendimento, consulta da situação e FK zero. Os quatro testes do operador usam Wrangler simulado e não constituem prova remota. Dois builds Vite e compilação `wrangler deploy --dry-run` passaram. A senha e a chave dos ensaios são fictícias. Gravada a jornada local para reserva offline.

Tentativas intermediárias preservadas: correção do tratamento de `/` no servidor local; FFmpeg ausente no cache inicial, resolvido com binário já instalado e cache exclusivo da tarefa; aviso demonstrativo reposicionado para permanecer visível durante a rolagem. Nenhuma falha foi transformada em PASS ou ocultada por skip. Os testes finais passaram após as correções.

[Operação do Grok e publicador](../../laboratorio/trt-demo/README.md) · [Roteiro dos 15 minutos](../../apresentação/ROTEIRO_30NOV_PILOTO.md).

**Pendente:** executar a publicação no PC com perfil institucional, receber os URLs reais e o smoke remoto, e ensaiar o acesso no computador da apresentação. O wrapper, o teste de navegador e o dry-run foram executados aqui; o bootstrap PowerShell ainda precisa da conferência no Windows. Nenhum merge, deploy remoto, nova prova OAuth, entrega de e-mail ou fecho de critério P3 nesta rodada. O estado do produto e o saldo de 25 itens não mudam.
