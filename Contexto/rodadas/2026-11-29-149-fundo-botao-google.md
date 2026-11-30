# Rodada 149 — fundo do botão Google

Pedido do responsável: retirar a faixa branca externa mostrada na captura do formulário de TRT. Ajuste visual compartilhado dos dois portais, incluindo menu da conta e pontos de login, sobre a revisão 34d13c64 do PR #49.

Somente CSS do componente: esquema claro e fundo transparente no host/iframe. Tema `filled_black`/`outline`, formato, marca, dispatcher, popup, callback e autenticação permanecem no código existente. Sem JavaScript de login, backend, migration ou carga de dados alterados. Nenhum recorte da área de clique/foco e nenhum estilo em outros iframes do portal.

Verificação proporcional: 122/122 testes existentes de frontend/operador e quatro builds. Reprodução local com dois servidores de origens distintas e iframe nativo, documento incorporado com esquema claro e botão em pílula. Em 320 e 1280 px no escuro, o pixel externo era branco antes e passou à cor do painel (16,30,40) com a correção; no claro, manteve (245,246,247). Oito capturas antes/depois, quatro combinações, sem overflow. O ensaio não usa o SDK/conta Google real. Resultados em [RESUMO.json](../../docs/portal/validacao-login-fundo/RESUMO.json).

Publicação pendente com a nova revisão fixada do mesmo PR #49 e `-AtualizarPortais`, reutilizando o preparo privado. O responsável recebeu o comando anterior e enviou a captura; o JSON final do operador ainda não foi recebido. Preservar Pessoas reais, matriz de acessos, ensaio do mestre e demais incrementos acumulados. Sem operação remota de Cloudflare, D1 ou Google pelo executor. Conferir o botão real após atualização e Ctrl+F5. Auditoria do Claude permanece após a conferência funcional.
