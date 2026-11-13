# N — Provas técnicas, métodos, logs e impedimentos

## Proveniência

| Objeto | Valor |
|---|---|
| Código-base | `caiolunardi/GRADIP_Plataforma@4ed21cf52095328140bd15440bcf4f613a2c1de6` |
| Norma | `caiolunardi/Context@1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c` |
| Design system | `caiolunardi/Sistemas_IPUSP_GoogleScript` de referência, documentos canônicos lidos na revisão padrão acessível |
| Leitura Git | API GitHub privada, árvore recursiva `truncated=false` |
| Ambiente de execução dos testes | Isolate de JavaScript V8 em `functions.exec`, usando conteúdos retornados da API GitHub, sem DOM, navegador, rede ou dados reais |
| Transformação de módulos | Substituição superficial de `import {...} from` por objeto de módulos pré-carregado e `export` removido, preservando corpos de funções; não é Vite/transpilação completa |
| Escopo de arquivos JS executados | catalog, routes, grade-2027 snapshot, grade-preview, grade-workflow-preview, auditoria-preview, icons/legacy-icons, pages/render (9 módulos) |
| Teste local de build | `NAO_EXECUTADO` (não havia checkout integral disponível) |
| Portais | `https://gradip-plataforma-beta.gradip-usp.workers.dev/` e `https://gradip-servidores-beta.gradip-usp.workers.dev/`, não acessíveis no browser/sandbox da sessão |
| Imagens e captura | nenhuma obtida por este auditor; não inventar |
| Axe / Playwright / Lighthouse | `NAO_EXECUTADO` |
| WCAG 2.2 AA | `NAO_CERTIFICADO` |

## Testes de execução de função realizados

Os resultados abaixo são de **funções isoladas, não cliques humanos, não DOM e não build**.

| Teste | Entrada/método | Resultado observado | Situação |
|---|---|---|---|
| T-01 | catalog.modulos IDs únicos e menu de audiência | 20 entradas; 7 alunos; 12 servidores | PASS |
| T-02 | resolveRoute('#/servidor/pessoas','aluno') | fallback painel-solicitacoes | PASS |
| T-03 | resolveRoute('#/%ZZ','servidor') | fallback painel-servidores sem exception | PASS |
| T-04 | renderPage para 20 IDs com state mínimo por tipo | 20 strings HTML não vazias | PASS |
| T-05 | renderPage para cinco formulários | asteriscos existem, nenhum atributo required gerado | PASS — confirma lacuna |
| T-06 | renderPage diplomas com tab | 4 role=tab, 0 aria-controls, 0 roving tabindex | PASS — confirma lacuna |
| T-07 | Grade default 2027/1 ref/semestre=1 | 8 registros filtrados; bandeira não oficial | PASS |
| T-08 | Grade semestre=todos, calcularMapaCalor | 52 registros, 50 células, máximo 9 | PASS |
| T-09 | audit state busca='XYZ-no-such-event' | 0 eventos e mensagem nenhum evento | PASS |
| T-10 | workflow.submit-teacher com vagas=-1 | rejeitado, sem refresh/mutação esperada | PASS |
| T-11 | workflow.save-draft com valores válidos fictícios | estado rascunho em memória e mensagem “sem gravação” | PASS |
| T-12 | nome fake `<img src=x onerror=alert(1)>` em People | escapado como entidade, sem tag `<img` crua | PASS |
| T-13 | ID alterado no fixture, renderizar lista estática docente | TypeError por ID inexistente na lista fixa de 3 disciplinas; **pré-condição inválida do teste** | INVALIDO_NAO_CONTAR_COMO_FALHA_PRODUTO |
| T-13-R | ID artificial `DEMO"><img src=x onerror=alert(1)>` na secretaria, renderizado em string | presença literal de tag crua `<img ...>` dentro de `<strong>` | REPRODUZIDO — sink de texto não escapado, sem prova XSS live |
| T-14 | renderModal({kind:'person',id:'P-9999'}) | pessoa Ana Exemplo, ID errado | PASS — confirma fallback incorreto |
| T-15 | audit.search value artificial com aspas/tag | atributo `value` escapado | PASS |

**Resumo fiel:** série inicial 14 PASS / 1 teste inválido; a investigação dirigida substituiu T13 por T13-R e mostrou o sink. Nunca afirmar “15/15 testes de browser”.

## Reprodutor versionado

`probe.mjs` nesta pasta permite rodar provas por import ESM **no checkout local**; NÃO foi executado no ambiente de GitHub, porque não foi feito checkout local completo. O reprodutor automatiza verificações puras de renderização/estado, não substitui suíte Playwright. Em checkout, executar:

```bash
node docs/auditorias/frontend-chatgpt/probe.mjs
```

A reprodução do payload exige **somente manipulação de fixture em memória** e não exige publicar Worker, mexer em banco nem criar arquivo fora do diretório de auditoria.

## Checklist de limitações intransponíveis nesta sessão

| Prova necessária | Estado | Motivo | Consequência |
|---|---|---|---|
| Build aluno/servidor com npm | NAO_EXECUTADO | sem checkout integral e npm lock na sessão | bundle, compatibilidade e warnings desconhecidos |
| Visual 320/360/390/480/768/1024/1440 | NAO_EXECUTADO | sem navegador carregando beta | reflow, clipping, overflow desconhecidos |
| Zoom 200/400 | NAO_EXECUTADO | mesma restrição | não declarar WCAG reflow |
| Temas e modo sistema via interface | NAO_EXECUTADO | CSS computado não medido | contraste não calculado |
| Leitor de tela/Tab/focus trap | NAO_EXECUTADO | sem engine de acesso à UI | comportamento humano não homologado |
| Axe-core/Lighthouse | NAO_EXECUTADO | sem DOM carregado | sem scores e sem diagnósticos automáticos |
| CWV real p75 | INEXISTENTE | sem RUM ou amostra de usuários | LCP/INP/CLS não informados |
| Teste de dados longos/IME | NAO_EXECUTADO | sem DOM/browser | hipótese GUX-004/012 precisa prova |
| XSS explorável em beta | NAO_VERIFICAVEL | sem fonte hostil/backend/browser | só sink de string sintético confirmado |

## Verificação de integridade documental

Só foi autorizado criar arquivo `docs/auditorias/frontend-chatgpt/` na branch `chatgpt/auditoria-frontend-ux`. Conferir diff do draft PR: zero modificações em `src/`, `public/`, package/wrangler/Contexto e nenhum artefato de código produtivo. O próprio PR será a prova de escopo e SHA.
