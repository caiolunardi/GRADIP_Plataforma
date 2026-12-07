# Rodada 166 — correções da auditoria B7 / PR #73

Data: 03/12/2026. Continuidade da implementação completa da B7 autorizada pelo responsável. O responsável trouxe o parecer independente do Grok; as correções permanecem na mesma branch do PR #73, sem integração ou publicação.

O [parecer independente](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5d819f0cfc626393cec78794639e12497873aec9/docs/auditorias/b7-pr73-20261203/PARECER.md) analisou `fa74994` contra `4a566b5`: apto com ressalvas para integração local; sem homologação para abertura com e-mail real. Foram corrigidos os três achados importantes e os dois menores, preservando os testes originais da auditoria.

- B7-AUD-004: identificação pendente permite escrita do remetente; após confirmação, exige a pessoa confirmada. A conta que só enviou conserva o protocolo e perde acesso ao conteúdo atual do formulário e a novos bilhetes. A identidade não é vinculada automaticamente pela decisão do pedido.
- B7-AUD-005: correção divergente após encaminhamento fica retida, com motivo; não substitui dados, habilitações e documentos da ficha. A primeira versão elegível após identificação humana continua encaminhando normalmente.
- B7-AUD-002: a reação DP-19 devolve resultado/motivo da versão, emite o evento próprio e informa a retenção no formulário e acompanhamento. Conferência iniciada entre o commit e a reação preserva o trabalho da equipe.
- B7-AUD-001: Worker e Web App exigem SHA-256 e tamanho válidos; o Web App confere ambos antes de devolver o PDF.
- B7-AUD-003: plano e READMEs dos domínios apontam para as migrations vigentes 0061/0062; propostas antigas permanecem como histórico.

Nenhuma alteração de DDL/migration, política de login alternativo, regra curricular, parser, destino setorial de Drive ou acionador. Bilhetes já emitidos e transferências abertas mantêm o conteúdo fixado no registro. Regras históricas dos outros formulários foram preservadas.

Comandos, resultados, proveniência dos testes e limitações estão no [relatório](../../docs/correcoes/b7-pr73-20261203/RELATORIO.md). A simulação de interleaving usa duas operações reais do serviço local, com pausa controlada entre commit e reação; não demonstra uma corrida HTTP em produção. A jornada do Chromium usa Google/Drive/Docs/Gmail simulados.

Próximo passo: rechecagem independente e aceite do novo head; publicação fixada e homologação institucional dos recursos reais pelo operador antes de abrir aos alunos. Não houve merge, deploy, acesso ao banco remoto, envio real de e-mail nem mudança de acionadores.
