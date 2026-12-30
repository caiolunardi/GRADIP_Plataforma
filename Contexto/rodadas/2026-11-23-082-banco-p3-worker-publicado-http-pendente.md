# Rodada 082 — Worker publicado; conferência HTTP pendente

**Data:** 23/11/2026, America/Sao_Paulo. **Branch:** `audit/chatgpt-p0-banco-claude-20261115`, PR #15.

O responsável executou o roteiro `c163243`, informou localmente os dois IDs e aceitou `usp.br` na lista institucional. Os IDs não são copiados ao Git. O console passou pela conferência de conta/D1/14 migrations, dry-run e upload e terminou com **WORKER_PUBLICADO_CONFERENCIA_HTTP_PENDENTE**.

Pela ordem do invólucro publicado, essa mensagem só ocorre depois do upload com saída 0, gravação do resumo local com `worker_publicado: true` e confirmação da lista posterior com os cinco nomes de segredo. Portanto, o Worker foi publicado; a pendência é uma ou mais das três provas HTTP. Isso não comprova login Google funcional, admissão inicial, integração de fila ou execução real dos gatilhos.

## Providência

Não repetir o deploy nem gerar outra chave para diagnosticar. Preparado `diagnosticar_http_p3.mjs`: lê apenas o resumo/provas HTTP locais e faz dois OPTIONS e um POST com credencial fictícia malformada ao endpoint público fixado. Mostra status, erro codificado, CORS, tipo de conteúdo e host de eventual redirecionamento, sem corpos brutos, token, cookies, IDs ou arquivo de segredos.

**6/6 controles locais** passaram, usando a API real local e respostas simuladas para configuração inválida, origem recusada, redirecionamento, HTML e falha de rede. Sem chamada real à Cloudflare/Google pelo auditor, sem redeploy e sem alteração no produto.

Próximo: responsável executar o diagnóstico e enviar o JSON resumido, para localizar a divergência antes de qualquer correção. A causa ainda não foi identificada; não atribuir a implantação, permissões, CORS ou propagação sem as respostas.

D1 permanece com 14 migrations e catálogo 5/5 conferido no roteiro, chave no pacote privado e cinco nomes de segredo listados. Admissão inicial, login real e H/E continuam pendentes para aceite integral do P3. D-040/D-042 e demais decisões preservadas.

[Diagnóstico](../../docs/auditorias/banco-p3-20261123/DIAGNOSTICO_HTTP.md) · [Controles](../../docs/auditorias/banco-p3-20261123/diagnostico_http_controles.jsonl).
