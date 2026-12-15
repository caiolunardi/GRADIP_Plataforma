# Rodada 081 — Recursos informados prontos; publicação isolada do Worker preparada

**Data:** 23/11/2026, America/Sao_Paulo. **Branch:** `audit/chatgpt-p0-banco-claude-20261115`, PR #15. **Produto:** PR #22 em `5c8376c`.

O responsável informou "tudo pronto" e enviou imagem das seis propriedades do Apps Script: AMBIENTE, CLIENTE, WORKER_URL, PASTA_RECEBIDOS_ID, PLANILHA_ANCORAS_ID e DESTINOS_PERMITIDOS. Os IDs e o e-mail não são transcritos. A URL aparece truncada no campo; o salvamento não é comprovado pela tela em edição e foi lembrado ao responsável. Os recursos foram informados preparados, sem inspeção remota de conteúdo/acessos pelo auditor.

## Trabalho concluído localmente

Preparado roteiro de publicação exclusiva de **gradip-banco-homologacao**, com os cinco segredos no mesmo deploy (`--secrets-file`, Wrangler 4.162.0). Entrada de IDs no PowerShell local, chave de integridade aleatória de 32 bytes preservada no pacote privado e origens fixadas. Fontes fixadas por 53 hashes, conta/D1 reconfirmados e catálogo das 14 migrations conferido antes da publicação.

**22/22 controles passaram**, com SQLite real em memória, transporte de Cloudflare simulado, API real local para CORS/recusa e um dry-run real do Wrangler com segredos fictícios. Valores dos segredos não aparecem no stdout/stderr do dry-run. O teste CRLF inicialmente apontou diferença de catálogo; o roteiro passou a usar cópias SQL LF, sem alterar o produto, e toda a suíte foi repetida com sucesso. O código do PR #22 e suas migrations não mudaram.

O programa reconhece o erro específico de Worker ausente do Wrangler, recusa erros de rede, protege a chave em repetição/retomada e registra publicação concluída mesmo se a conferência posterior falhar. A execução PowerShell 5.1 completa não foi realizada nesta máquina Linux.

## Próximo passo

Responsável executar [PUBLICAR_WORKER.md](../../docs/auditorias/banco-p3-20261123/PUBLICAR_WORKER.md). A ação remota publica o Worker com cinco segredos e os dois gatilhos agendados do P3; não executa SQL de alteração, admissão inicial nem implantação do Apps Script. Essa execução permanece pendente até o retorno do responsável.

D1 remoto segue com 14 migrations e catálogo 5/5 (rodada 078); cliente Web criado (079), diagnóstico manual do adaptador OK (080). Login real, admissão inicial, integração do adaptador e H/E continuam pendentes. Tempos separados ainda propostos não são declarados definitivamente aprovados. D-040/D-042 e demais decisões preservadas; nenhuma Cloudflare/Google remota, merge ou CI pelo auditor.

[Validação](../../docs/auditorias/banco-p3-20261123/VALIDACAO_PUBLICACAO.json) · [Roteiro](../../docs/auditorias/banco-p3-20261123/PUBLICAR_WORKER.md).

