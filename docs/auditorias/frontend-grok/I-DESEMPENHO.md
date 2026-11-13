# I — Desempenho

**Tudo abaixo é medição de LABORATÓRIO** (LUX-073): servidor local `vite preview` do SHA `4ed21cf`, sem latência de rede real, máquina da auditoria. **Dados de campo (CrUX/RUM, p75): NAO_EXECUTADO** — o produto não coleta métricas de campo e os betas não têm tráfego suficiente/instrumentação; as metas LUX-070 só podem ser declaradas atendidas em campo.

## 1. Lighthouse 13.6.0 (Chrome 156 headless, throttling simulado; perfil móvel padrão e preset desktop)

| Fator | Rota | Desempenho | Acessib. | Boas práticas | FCP | LCP | TBT | CLS | Bytes transferidos |
|---|---|---|---|---|---|---|---|---|---|
| mobile | /aluno/painel-solicitacoes | 100 | 100 | 96 | 1.1 s | 1.1 s | 30 ms | 0 | 59992 |
| mobile | /aluno/grade-aluno | 100 | 100 | 96 | 1.1 s | 1.1 s | 40 ms | 0 | 59992 |
| mobile | /aluno/abertura-form | 100 | 100 | 96 | 1.1 s | 1.1 s | 20 ms | 0 | 59992 |
| mobile | /servidor/painel-servidores | 100 | 100 | 96 | 1.1 s | 1.1 s | 20 ms | 0 | 59992 |
| mobile | /servidor/auditoria | 100 | 100 | 96 | 1.2 s | 1.2 s | 70 ms | 0 | 59992 |
| mobile | /servidor/grade | 100 | 100 | 96 | 1.2 s | 1.2 s | 60 ms | 0 | 59992 |
| mobile | /servidor/fluxo-grade-revisao | 99 | 96 | 96 | 1.2 s | 1.2 s | 100 ms | 0 | 59992 |
| desktop | /aluno/painel-solicitacoes | 100 | 100 | 96 | 0.3 s | 0.3 s | 0 ms | 0 | 59992 |
| desktop | /aluno/grade-aluno | 100 | 100 | 96 | 0.3 s | 0.3 s | 0 ms | 0 | 59992 |
| desktop | /aluno/abertura-form | 100 | 100 | 96 | 0.3 s | 0.3 s | 0 ms | 0 | 59992 |
| desktop | /servidor/painel-servidores | 100 | 100 | 96 | 0.3 s | 0.3 s | 0 ms | 0 | 59992 |
| desktop | /servidor/auditoria | 100 | 96 | 96 | 0.3 s | 0.3 s | 0 ms | 0 | 59992 |
| desktop | /servidor/grade | 100 | 100 | 96 | 0.3 s | 0.3 s | 0 ms | 0 | 59992 |
| desktop | /servidor/fluxo-grade-revisao | 100 | 96 | 96 | 0.3 s | 0.3 s | 0 ms | 0 | 59992 |

- Boas práticas 96 em todas: único item reprovado é `errors-in-console`, causado pelo 404 de `/favicon.ico` (GUX-035).
- A pontuação de acessibilidade do Lighthouse (96–100) **não** indica conformidade: o Lighthouse não pesa `label-content-name-mismatch` e roda um subconjunto do axe; o axe completo encontrou 6 regras violadas (H).
- Metas LUX-070 em laboratório: LCP ≤ 2,5 s ✅ (1,1–1,2 s móvel simulado); CLS ≤ 0,1 ✅ (0); TBT ≤ 100 ms como indicador de responsividade ✅.

## 2. Proxy de INP — Event Timing por interação (script 04-interacoes-dom.cjs)

Duração máxima de evento (`PerformanceObserver` tipo `event`, limiar 16 ms) por interação; CPU sem redução (1440 px) e com redução 4× via CDP (390 px). Valores de 16 ms = abaixo do limiar de registro.

| CPU | Rota | Interação | Duração máx. (ms) | Nós adicionados+removidos | Nós no documento depois |
|---|---|---|---|---|---|
| 1× | #/servidor/grade | Semestre 'todos' | 24 | 8 | 1251 |
| 1× | #/servidor/grade | Dia sexta | 16 | 8 | 587 |
| 1× | #/servidor/grade | Visão mapa de calor | 24 | 8 | 587 |
| 1× | #/servidor/grade | Célula do mapa | 16 | 8 | 605 |
| 1× | #/servidor/gerenciador-trancamento | Aba 2 | 16 | 12 | 274 |
| 1× | #/servidor/gerenciador-trancamento | Aba 3 | 16 | 12 | 257 |
| 1× | #/servidor/auditoria | Origem 2 | 16 | 8 | 472 |
| 1× | #/servidor/auditoria | Detalhar 1º | 16 | 8 | 472 |
| 1× | #/servidor/fluxo-grade | Ação 1ª do fluxo | 16 | 8 | 451 |
| 1× | #/aluno/exclusao-form | Adicionar linha | 16 | 1 | 226 |
| 1× | #/aluno/exclusao-form | Ajuda (modal) | 16 | 1 | 246 |
| 4× | #/servidor/grade | Semestre 'todos' | 72 | 8 | 1251 |
| 4× | #/servidor/grade | Dia sexta | 32 | 8 | 587 |
| 4× | #/servidor/grade | Visão mapa de calor | 40 | 8 | 587 |
| 4× | #/servidor/grade | Célula do mapa | 32 | 8 | 605 |
| 4× | #/servidor/gerenciador-trancamento | Aba 2 | 16 | 12 | 274 |
| 4× | #/servidor/gerenciador-trancamento | Aba 3 | 16 | 12 | 257 |
| 4× | #/servidor/auditoria | Origem 2 | 32 | 8 | 472 |
| 4× | #/servidor/auditoria | Detalhar 1º | 24 | 8 | 472 |
| 4× | #/servidor/fluxo-grade | Ação 1ª do fluxo | 40 | 8 | 451 |
| 4× | #/aluno/exclusao-form | Adicionar linha | 16 | 1 | 226 |
| 4× | #/aluno/exclusao-form | Ajuda (modal) | 16 | 1 | 246 |

- Pior caso: 64 ms (seleção "Todos" os semestres na grade com CPU 4×) — muito abaixo de 200 ms. INP de campo: NAO_EXECUTADO.
- "Nós adicionados+removidos" conta filhos diretos substituídos em `.content-body` (o `innerHTML` troca subárvores inteiras): confirma reconstrução integral a cada interação, que é a causa de GUX-001, não um problema de desempenho medido.

## 3. Tamanho do DOM (estado inicial)

| Rota | Nós totais | Nós no conteúdo | Profundidade máx. |
|---|---|---|---|
| #/servidor/grade | 635 | 401 | 17 |
| #/servidor/gerenciador-trancamento | 274 | 40 | 13 |
| #/servidor/auditoria | 535 | 301 | 16 |
| #/servidor/fluxo-grade | 451 | 217 | 16 |
| #/aluno/exclusao-form | 222 | 93 | 14 |

A grade chega a 1.251 nós com todos os semestres (três visões simultâneas — GUX-030); referência do Lighthouse para alerta: ~800 nós no body, limite crítico ~1.400.

## 4. Bundle e rede

| Build | JS (bytes) | JS gzip -9 | CSS (bytes, mesmo hash nos 3) | CSS gzip -9 | Módulos |
|---|---|---|---|---|---|
| aluno (`index-D28kZLPu.js`) | 102.587 | 32.654 | 66.643 | 12.554 | 20 |
| servidores (`index-DqFstOeB.js`) | 102.596 | 32.655 | 66.643 | 12.554 | 20 |
| laboratório (`index-CrEp0G2M.js`) | 102.668 | 32.688 | 66.643 | 12.554 | 20 |

(gzip medido com `gzip -9c | wc -c`; o relatório do Vite mostra 32,89 kB/12,66 kB com seu próprio nível de compressão.)

- Requisições na carga (servidores): documento, 1 CSS, 1 JS, 4 SVG (logos USP/IPUSP nas variantes clara e escura — as duas são baixadas e uma fica oculta). Nenhum terceiro, nenhuma fonte web, nenhuma API.
- Logos IPUSP com dimensão intrínseca 6000×5868 em SVG de ~11 kB: sem impacto mensurável.
- Sem divisão de código: o portal do aluno carrega módulos de servidores (GUX-018). Ganho potencial pequeno no porte atual; relevante quando os módulos crescerem.
- `unused-css-rules` (Lighthouse): ~10 kB economizáveis só na rota inicial do aluno.

## 5. Conclusão de desempenho

O desempenho **não** justifica reescrita (LUX-071: medir antes de reescrever). Os riscos futuros são o crescimento da grade com dados reais (re-render integral de três visões) e a ausência de divisão de código; ambos devem ser reavaliados com medição de campo quando houver backend.
