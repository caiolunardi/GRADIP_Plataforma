# J — Segurança do frontend

Escopo: renderização, armazenamento local, dados no bundle, cabeçalhos HTTP dos betas (leitura pública), dependências. Fora do escopo/proibido: alterar Cloudflare, Workers, Apps Script, banco; usar dados reais; criar credenciais. Nenhum teste intrusivo foi feito contra os betas — apenas `curl -sI` e download do bundle público para contagem.

| # | Verificação | Método | Resultado | Achado |
|---|---|---|---|---|
| S1 | Sinks `innerHTML`/`insertAdjacentHTML` | Leitura de código | 3 sinks centrais (initShell, paintPage, openModal) recebem HTML concatenado | — (arquitetura) |
| S2 | Escape de entradas digitadas pelo usuário | U04 com payload `<img src=x onerror>` | ✅ 0 ocorrências no markup gerado | — |
| S3 | Escape de dados de fontes (ids, nomes, períodos, títulos) | U03, U05 com dados sintéticos em memória | ❌ 13 ocorrências de `<img onerror>` no markup gerado, em 5 telas | GUX-013 |
| S4 | Auditoria e Grade | U06, U07 | ✅ escapados | — |
| S5 | Coerência das funções de escape | U01, U08 | ✅ cada cópia correta; ❌ 4 cópias e contratos divergentes | GUX-014 |
| S6 | Conteúdo HTML vindo de rota/hash | K20, U02 | ✅ rota não é refletida no DOM; hostis canonicalizam | GUX-023 (UX) |
| S7 | localStorage | Leitura + inspeção | ✅ apenas `gradip-theme` e `gradip-beta-nav-mode` (preferências, sem dados pessoais) | — |
| S8 | Segredos, tokens, URLs de API no bundle | varredura por padrões (key/secret/token/bearer/senha/URLs) | ✅ nenhum (ocorrências de "secret" = "Secretaria") | — |
| S9 | Dados pessoais no bundle | contagem contra o snapshot (sem extrair) | ⚠️ 42/42 nomes de docentes presentes no beta do aluno | GUX-016 |
| S10 | Cabeçalhos HTTP | `curl -sI` (evidencias/09-cabecalhos-http-beta.txt) | ❌ sem CSP, frame-ancestors/X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy. HSTS: domínio `.dev` já está na lista de pré-carga HSTS dos navegadores | GUX-015 |
| S11 | Script inline (pré-requisito de CSP estrita) | index.html | ✅ só módulo externo; tema aplicado por JS empacotado | — |
| S12 | Autorização | Leitura | Segmentação por perfil é visual (adequado ao protótipo); requisito futuro de autorização no servidor | GUX-018 |
| S13 | Dependências | package.json | Só devDependencies (vite, wrangler); sem lockfile → versões não fixadas, `npm audit` não reproduzível | GUX-019 |
| S14 | Erros expostos | console em 326 execuções | ✅ 0 erros do app; nenhum detalhe interno exposto | — |

## Conclusão

Não há vulnerabilidade explorável hoje, porque o protótipo não recebe dados externos. O risco está no **contrato**: ao conectar o backend, GUX-013 passa a ser XSS armazenado em potencial. Recomenda-se que a primitiva de renderização com escape por padrão (K, onda 1) seja **pré-requisito** de qualquer integração com API, e que cabeçalhos de segurança acompanhem a primeira publicação com dados reais.
