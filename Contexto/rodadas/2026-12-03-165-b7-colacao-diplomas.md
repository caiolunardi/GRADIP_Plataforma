# Rodada 165 — B7: Colação e Diplomas completos

03/12/2026. Implementação ChatGPT autorizada pelo responsável; branch `feat/b7-colacao-diplomas-20261203`, base `main` `4a566b511ac8517d7b2ee39e1e206ab2ab45a93c`.

O formulário e o gerenciador são entregues juntos: versões, anexos/reuso, identificação humana em Pessoas, encaminhamento idempotente após o fato, quatro etapas, análise e confirmação de histórico, emissão em PDF, comunicação, lista e lote. Protocolo não implica cadastro nem deferimento; falha do encaminhamento preserva o fato, com causa auditada e reprocessamento.

Parser/motor adaptados do Apps Script `01f944dd429880365e681a8cfb2c3746f5243930`, sem reescrever os critérios acadêmicos. PDF.js empacotado sem CDN. Conjuntos ativos do B6 e extração/documento/pessoa/versões ficam registrados na análise; nenhuma escolha automática entre currículos ambíguos. Licenciatura e PDFs sem texto seguem conferência manual.

A pasta provisória é a do protocolo até confirmar a pessoa. Escolher pasta importada na ficha também enfileira os anexos provisórios já identificados. Leitura da equipe exige bilhete de uso único e autorização atual. Sem apagar documento antigo ou repetir importação de Pessoas.

Cerimônia por período acadêmico, modelos e signatário configuráveis, concordância explícita; ensaios persistidos nunca viram documentos/avisos reais por abrir o serviço depois. Migrations novas 0061–0063 e dicionário/diagramas atualizados; propostas antigas 24/25 preservadas no histórico, sem duplicar definições no DDL vigente.

[Contrato completo](../../docs/formularios/COLACAO_DIPLOMAS.md) e [validação, comandos e limites](../../docs/formularios/validacao-b7/RELATORIO.md). Nenhum merge, deploy, acesso ao D1 remoto, envio real de e-mail ou acionador modificado. Próximo passo: revisão independente do PR; configuração e homologação institucionais depois da integração.
