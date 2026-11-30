# Rodada 148 — fila e histórico do Trancamento Total

O responsável autorizou com “mmanda bala” melhorar o gerenciador, acumulando o incremento com as rodadas anteriores para uma publicação/conferência no PC autenticado. Interface N2-C2; autorização/dados restritos N3-C2. A auditoria do Claude continua prevista após a conferência funcional.

## Entrega

Busca automática por nome, número USP e referência no D1, debounce de 300 ms e proteção contra respostas antigas. Período de recebimento por dias completos de Brasília, combinado com pendentes/concluídos; datas inválidas são recusadas na tela e no servidor. Total e páginas de 50 usam os mesmos filtros.

Detalhe com histórico persistido de recebimento, conclusão e reabertura, incluindo data e responsável registrado. O nome mostrado é o atual do cadastro. Até 100 eventos recentes, com indicação do total quando truncado, sem notas ou payloads internos. O histórico público do aluno permanece separado e sem responsável/justificativa.

Abrir/voltar preserva os filtros e a página. Concluir/reabrir relê a fila e o histórico; a última página vazia retorna à última válida. Busca e datas ficam só na memória da tela; a URL conserva apenas a situação, pelo contrato anterior. A consulta é parametrizada, com metacaracteres literais e sem pesquisa em texto aberto na trilha de auditoria.

Reutiliza `TRT.PEDIDOS.LISTAR`, `ABRIR`, `CONCLUIR` e `REABRIR`. Sem migration, operação, perfil ou concessão nova. Preservados Pessoas reais, matriz, identidade mestre e ensaio exclusivo do mestre. Nenhuma operação remota de Cloudflare, D1 ou Google; P3/B5 preservados.

## Verificação

- Banco completo: **218/218**, com quatro cenários novos de fila/histórico.
- Frontend e operador: **122/122** (116 frontend e seis do operador).
- Jornada Chromium/workerd/D1 local: **PASS**, incluindo resposta fora de ordem, foco, filtros, histórico, última página e saída.
- **52 recortes axe** no percurso (quatro novos e 48 herdados), 320/1280 px, claro/escuro: zero violações e sem overflow horizontal da página.
- Quatro builds dos portais e reservas públicas. Sem login Google real, deploy, e-mail ou alteração remota.

Resultados e hashes em [validacao-fila-trancamento](../../docs/portal/validacao-fila-trancamento/RESUMO.json). Cenários novos: busca/datas de Brasília; datas/parâmetros inválidos; paginação acima de 50; histórico com responsável, limite e sessão revogada. Frontend cobre calendário, escape, leitura sem ação de escrita e ausência de resultado antigo durante busca/falha.

A jornada Chromium inclui busca fora de ordem, foco/cursor, período inválido sem consulta, filtros ao voltar, histórico após atendimento, última página esvaziada, descarte após saída e nova entrada pelo acesso comum da equipe. Os recortes claro/escuro, 320/1280 px, usam axe e conferência de overflow.

Durante a preparação, a primeira expressão de normalização excedeu a profundidade máxima do D1 e foi simplificada para os acentos do português no nome informado. A primeira jornada ampliada esperava o botão particular do TRT depois da saída; a equipe corretamente retorna ao acesso comum do portal. O seletor foi corrigido no teste. O teste antigo de recusa da listagem passou a enviar o payload válido da operação, pois campos estranhos agora são recusados antes da autorização. As tentativas locais não tiveram efeitos remotos.

## Conferência do responsável

Publicar a nova revisão acumulada com um único `-AtualizarPortais`, preservando o preparo privado e sem repetir a importação/migrations. Conferir login, portal por seções, Pessoas, acompanhamento e fila/histórico no ensaio do mestre. Depois, revisão independente do Claude. Ver [contrato do gerenciador](../../docs/formularios/GERENCIADOR_TRANCAMENTO.md).
