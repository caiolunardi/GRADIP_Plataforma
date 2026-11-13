# J — Segurança frontend (beta sem dados reais)

**Frente de confiança:** arquivos `catalog.js`, `grade-2027-1-snapshot.js` e fixtures Grade/Auditoria/Workflow são dados incorporados ao build; não foram encontrados `fetch`, login, permissões reais, API nem servidor que receba o formulário. `podeVisualizar` e `MODE` são filtros de navegação e NÃO autorização institucional (LUX-081). Esta auditoria não invocou dados de produção.

## Boas proteções observadas

- Escape textual explícito de `& < > " '` nos renderizadores principais (`render.js:7`, `grade-preview.js:44`, `auditoria-preview.js:2`, `grade-workflow-preview.js:5`) usado para diversos campos (nome, notas, texto/atributo).
- Teste sintético: sobrescrever em memória nome `<img src=x onerror=alert(1)>` e renderizar Pessoas retornou `&lt;img`, não uma tag HTML crua.
- Teste sintético: `auditoria-preview` com busca contendo sequência maliciosa produziu atributo `value` escapado; UI não executada.
- Roteador restringe perfil visual fixo e caminho inválido retorna fallback, testado em funções; **não** substitui autorização.
- Preferências do tema e de layout têm keys distintas em localStorage, valores de tema validados e erros de storage tratados. Nenhum token/acesso institucional observado ali.

## Ponto de atenção de injeção: GUX-011

- Em `grade-workflow-preview.js:71-72`, a coluna `<strong>` injeta `d.id` sem `escapeHtml`. IDs também aparecem concatenados em `data-id` em múltiplas ações da família. O controle de origem hoje é o array `fixtures` local.
- No teste com um identificador **artificial** atribuído a `s.disciplines[0].id = 'DEMO"><img src=x onerror=alert(1)>'`, `renderGradeFlowPreview("fluxo-grade",s)` devolveu fragmento contendo `<strong>DEMO"><img src=x onerror=alert(1)></strong>`. Isto **confirma um sink de interpolação sem escape em string** sob entradas manipuladas, não que dados de atacante atinjam esse ponto no portal beta, nem execução de script (não houve navegador/DOM).
- Priorização: alta **como prevenção antes de integrar dados externos**; estado da exploração remota **NÃO VERIFICÁVEL / NÃO DEMONSTRADA**. Escapar no contexto específico e validar fronteiras de identificador antes de conexão operacional.
- Helpers `button(label,...,extra)` em `render.js:9` e `card(...,body,extra)` na família Workflow confiam em strings HTML de chamadores; exigir API de valores seguros/attrs sem aceitar dados externos diretamente.

## Outras superfícies

| Superfície | Observação de código | Risco e ação futura |
|---|---|---|
| URLs/Hash | `routes.js:5-21` usa decodeURIComponent com fallback; paths permitidos pelo catálogo | bom para navegação, não para autorização. Revalidar URL de recursos e parâmetros quando API existir |
| Arquivo local | `renderField` gera `type=file` na Colação; preview não transmite conteúdo | instrução de não subir documentos reais já existe; em produção exigir validação server e política de armazenamento |
| `localStorage` | somente `gradip-theme` e `gradip-beta-nav-mode` encontrados em controladores | não guardar PII, ID acadêmico, credencial, rascunho sensível ou tokens nesse local sem política |
| Logging | nenhuma instrumentação operacional identificada em `src` inspecionado | planejar logging sanitizado de erro sem expor dados privados |
| Dependências | `package.json` Vite/Wrangler; sem lockfile no SHA | auditoria de SCA/supply-chain e versões resolvidas não executada |
| Serviços externos | nenhum backend no frontend atual | autorização sempre por perfil/recurso/operação no servidor, LUX-081 |
| HTML dinâmico | `innerHTML` 2 pontos e `insertAdjacentHTML` 1 em `main.js` | não intrinsecamente inseguros; segurança depende de origem e escape contextual de todos os valores |
| Workers/config | `wrangler*.jsonc` expõe nomes e diretórios publicamente, sem segredo evidente | nenhuma prova de cabeçalhos CSP/HSTS/SRI no HTTP remoto; não alegar presença ou ausência |

## Prova adversarial e limites

Sem browser não executar `alert`, sem HTTP não comprovar CSP, headers ou server. Testar futuramente injeções sintéticas de texto, atributo, URL e ID em harness DOM e casos negativos. Não experimentar em usuários reais. Segurança de integração deve ser **gate próprio antes de dados institucionais**, independentemente de framework adotado.

## Referência técnica

- OWASP Cross Site Scripting Prevention Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet/
- W3C WCAG 2.2: https://www.w3.org/TR/WCAG22/
