# Parecer Grok — Auditoria independente da P5 de Frontend e UX (LUX)

**Revisor:** Grok Bot (agente executor de auditoria), a pedido do responsável.
**Corte de referência:** 14/11/2026, horário de São Paulo (UTC-3). As consultas ao GitHub foram feitas entre 11h05 e 11h18 (UTC-3) e repetidas antes da entrega.
**Objeto:** [Context #2](https://github.com/caiolunardi/Context/pull/2) (proposta central `lunaris-dev/v1/proposals/p5-lux-20261113/`) e [GRADIP Plataforma #10](https://github.com/caiolunardi/GRADIP_Plataforma/pull/10) (dossiê `docs/frontend-p5/` e continuidade em `Contexto/`).
**Natureza:** parecer editorial e técnico de revisão independente (gate P5-G08). Não equivale a conformidade WCAG, autorização de merge, deploy, ratificação normativa ou adoção em outro produto.

| Alvo | Base auditada | Head auditado | Situação na consulta |
|---|---|---|---|
| Context #2 | `1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c` (= `main` atual) | `f47a6c372808fb2e41d14458f6cb364b7a699a9e` (= head pinado no mandato) | draft, aberto, 0 reviews, 0 comentários |
| GRADIP #10 | `c337c65addbc0295c8cc09d0a6617023f114c6c7` (= `main` atual) | `d7c3b130698ce6349de1aa737918c4ea36dc6241` (= head pinado no mandato) | draft, aberto, 0 reviews, 0 comentários |

Nenhum dos dois PRs avançou durante o trabalho. Todos os vereditos deste parecer valem **apenas** para esses dois cortes.

## 0. Declarações obrigatórias

### 0.1 Participação prévia e efeito sobre a independência

| Ato | Participação do Grok Bot | Efeito sobre este parecer |
|---|---|---|
| Auditoria de origem P0, [GRADIP PR #3](https://github.com/caiolunardi/GRADIP_Plataforma/pull/3) (`5594648`, 44 achados GUX-001..044, 594 verificações heterogêneas) | **Autor** | Parte das 36 linhas CFUX deriva de achados meus. Há risco de viés de confirmação. Por isso revalidei minhas medições e dei a mesma atenção às evidências contrárias (§3.2 e P5-GRK-029). |
| PR #1 (frente de banco de dados) | **Autor** | Fora do escopo da P5; sem efeito material. |
| [Context PR #3](https://github.com/caiolunardi/Context/pull/3) (rascunho de ideia futura de norma de segurança transversal, registrado em 14/11/2026, não aprovado) | **Autor** | **Conflito potencial em C01.** Recomendo encaminhar parte de C01 a uma trilha de segurança transversal, e esse é o tema do meu próprio rascunho. Uso o PR #3 só como referência de fronteira, sem pedir sua adoção. O responsável deve pesar essa recomendação sabendo disso (§7.1). |
| Autoria da P5 (Context #2 e GRADIP #10) | **Nenhuma participação direta** | Os 9 commits da P5 (13/11/2026, 23h24–23h47 UTC-3) foram feitos com a identidade Git do responsável (endereço noreply). É a mesma identidade configurada no ambiente deste revisor, então a autoria Git **não discrimina** quem executou. No ambiente do revisor não há branch local, reflog nem commit da P5. O único clone que contém a branch P5 foi criado em 14/11, às 09h06, depois dos commits, e só a tem como referência remota. Conclusão: sem participação direta (INSPECIONADO + INFERÊNCIA). Pela `ENGINEERING_BASELINE`, autoria Git não é autenticação. |

**Valor para o G08:** a independência exigida é em relação à autoria da P5, e ela está preservada. O valor do parecer fica **reduzido** nos pontos que dependem do julgamento de medições minhas da P0 e na disposição de C01. Nesses pontos recomendo que o responsável trate minhas conclusões como uma opinião técnica entre outras.

### 0.2 Nota de governança sobre o estado da LUX

O mandato trata a LUX 1.0 como ratificada pela `LUNARIS-DEC-003`, e o registro formal confirma isso: [DEC-003](https://github.com/caiolunardi/Context/blob/1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c/lunaris-dev/decisoes/LUNARIS-DEC-003-norma-frontend-ux.md) e `release.json` com metodologia 1.0.0 `RATIFIED`/`CONTROLLED_NON_GENERAL` (DEC-002). Em 13/11/2026, porém, o responsável disse em conversa que a LUX não estava pronta e seguia em desenvolvimento ("o lux nao ta pronto ainda.. ta em desenvolvimento"). **Registro essa posição como manifestação do responsável, sem efeito formal.** Este parecer audita tendo a DEC-003 como autoridade normativa. Cabe ao responsável conciliar a fala com o registro, por exemplo com uma decisão versionada sobre o estágio da LUX.

### 0.3 Rótulos de evidência

Uso os rótulos do mandato (§3.5): `INSPECIONADO NO DIFF/CÓDIGO`, `LOG OU ARTEFATO LIDO`, `EXECUTADO PELO REVISOR`, `RELATO/ACEITE DO RESPONSÁVEL`, `INFERÊNCIA`, `REFERÊNCIA EXTERNA`. Para resultados, uso `PASS`, `FAIL`, `NAO_EXECUTADO`, `NAO_APLICAVEL_JUSTIFICADO` e `PENDENTE_REVISAO`. Nenhuma execução foi simulada. Onde digo "executado", houve comando real, com ambiente e resultado registrados no Anexo B.

## 1. Resumo executivo

### 1.1 Vereditos (§9.2 do mandato)

| Objeto | Veredito | Condição |
|---|---|---|
| **Context #2** (`f47a6c3`) | **APROVADO_COM_RESSALVAS** | O conjunto tem base suficiente e a orientação central é correta e, em geral, prudente. Mas 10 correções objetivas **precedem o aceite editorial** (§9.1): critérios de teste que aprovam implementações defeituosas ou reprovam implementações corretas, imprecisão APG, exemplo positivo questionável, ambiguidade de permissão, redação cumulativa impositiva, condição de piloto contraditória, links não pinados e crases malformadas. |
| **GRADIP #10** (`d7c3b13`) | **APROVADO_COM_RESSALVAS** | O dossiê é coerente e honesto sobre limites, mas a matriz A/B/C **não preserva o grau original da P0** (sem estado nem severidade, e com um estado inexistente "CONFORME"). Ela também superestima a cobertura de prova (rebaixo 6 linhas) e muda três vínculos LUX sem justificar. Antes do aceite editorial, cinco achados precisam ser corrigidos: 008, 009, 010, 012 e 013. O G09 também precisa ficar coerente com o P5-GRK-028. |
| **Conjunto** | **APROVADO_COM_RESSALVAS** | Nenhuma orientação crítica ou insegura que justifique `REPROVADO`. Os bloqueadores são de redação e rastreabilidade, com correção barata e verificável. |
| **RC-01–12 como receitas informativas** | **Aceitáveis após ajustes.** MANTER: RC-05, RC-09. AJUSTAR: RC-01, 02, 03, 04, 06, 07, 08, 10, 12. RESTRINGIR ESCOPO: RC-11. | Bloqueiam o aceite os ajustes de RC-03, RC-04, RC-06, RC-07 (Exemplo B), RC-08 e RC-12. |
| **Matriz por risco R1–R4** | **APROVADA_COM_RESSALVAS** | Reescrever R4 ("teste transacional/carga real" condicional ao risco e ao ambiente seguro), suavizar "obrigatórios" e marcar a prévia GRADIP com dados reais como caso limítrofe R2/R3. |
| **C01** | **RESTRINGIR**: manter como receita informativa e candidata **sob condições**. Retirar "CANDIDATA FORTE". | A evidência é um único HEAD da raiz de 2 hosts, filtrado. A compatibilidade por provedor ainda não foi inventariada. Um PR normativo só depois de inventário em ≥2 arquiteturas reais, preferencialmente por uma trilha de segurança transversal (com o conflito declarado em §0.1). |
| **C02** | **MANTER ADIADA** | Reescrever o gatilho deixando explícito se as condições são cumulativas ou alternativas (proposta em §7.2). |
| **Piloto/dispensa** | **Dispensa motivada para o aceite editorial** | As checagens sintéticas deste parecer (Anexo B) servem de evidência informativa dos modelos RC-01/RC-07. Um piloto real num segundo consumidor é necessário antes de alegar portabilidade ou propor emenda. |

Nenhum desses vereditos autoriza merge, deploy, ratificação, alteração da LUX ou adoção em outro produto.

### 1.2 Os cinco achados mais importantes

1. **P5-GRK-001 (média, bloqueia).** O critério positivo da RC-03, "Tab wrap", **contradiz a própria recomendação** de preferir `<dialog>` nativo. Executei no Chromium 158: num `<dialog>` modal nativo, o Tab sai para a interface do navegador e volta, sem nunca alcançar o fundo. O invariante verificável é "o foco nunca alcança conteúdo inerte", não "o Tab circula".
2. **P5-GRK-003 e 002 (média, bloqueiam).** Os Exemplos B e C **aprovam implementações defeituosas**. O Exemplo B passa com a última coluna cortada e falha em RTL. O Exemplo C passa num diálogo sem contenção de foco e sem fundo inerte (Shift+Tab chega ao fundo). Ambos foram executados em fixtures inertes.
3. **P5-GRK-004 (média, bloqueia o texto e cria ação latente no produto).** A RC-06 apresenta como exemplo positivo o `toast.js`, que troca `role`/`aria-live` junto com o texto. Além disso, `#toast` fica dentro de `#app`, que se torna `inert` com modal aberto. Executei e confirmei que uma região viva dentro de um contêiner `inert` **sai da árvore de acessibilidade**. Nem a RC-03 nem a RC-06 alertam para isso.
4. **P5-GRK-009/008 (média, bloqueiam o GRADIP #10).** A matriz A/B/C apaga o estado e a severidade da P0 e cita um estado "CONFORME" que não existe. Também declara "P1/P4 cobertos em testes dirigidos" para CFUX-003 e "P4 testa scroll programático" para CFUX-032, quando o navegador só verifica `data-page-kind` (S02) e o foco (S07): título, h1, foco de rota e comportamento `instant` são provados apenas por mock Node.
5. **P5-GRK-018 (média, não bloqueia as receitas).** C01 como "CANDIDATA FORTE" não se sustenta com a prova disponível. A proposta não registra limitações dos provedores: `_headers` de assets estáticos do Workers não se aplica a respostas geradas pelo Worker, o HtmlOutput do Apps Script controla só `X-Frame-Options`, e HSTS é inócuo em `.dev` (TLD com HSTS preload).

### 1.3 Contagens reais

| Item | Cobertura |
|---|---|
| Receitas | **12/12** fichas (§4) |
| CFUX | **36/36** linhas reconstruídas da P0 (§5.1) |
| Cláusulas LUX | **60/60** no confronto inverso (§5.3) |
| Autorrevisão ADV | **15/15** classificados: 10 confirmados, 5 parciais, 0 contestados, 0 pendentes (§6.7) |
| Gates | **12/12** avaliados (§6.6) |
| Achados | **30**: 0 crítico, 0 alto, 16 médios, 14 baixos. **13 bloqueiam o aceite editorial.** |
| Checagens executadas | 11 (Anexo B): proveniência Git/diff/check; metadados de CI; CI-equivalente do Context em base e head; 86/86 testes Node GRADIP; integridade documental; mapeamento 44/17; CHK01–CHK05 sintéticos |
| Checagens não executadas | Suíte Playwright P4 (286), builds Vite, leitor de tela, zoom real, HTTP contra Workers, piloto em segundo produto |

### 1.4 Causa da falha de CI do Context

**Estabelecida: problema de faturamento/conta, não regressão.** A anotação dos jobs [132303572392](https://github.com/caiolunardi/Context/actions/runs/43547959153/job/132303572392) (PR) e [131893833010](https://github.com/caiolunardi/Context/actions/runs/43427918969/job/131893833010) (base) diz: "The job was not started because recent account payments have failed or your spending limit needs to be increased". Os jobs têm 0 passos e runner vazio, e os logs retornam 404. Reproduzi localmente os 4 scripts do workflow: o resultado é **102/103 tanto na base quanto no head**. A única falha é preexistente e idêntica nos dois cortes (inconsistência STATUS/índice de rodada `LUNARIS-ROD-20261113-023` em `test-library-memory`). O GRADIP **não tem workflow**, então "check ausente" lá significa ausência de CI, não falha.

### 1.5 Decisões possíveis com a prova disponível

- Aceitar editorialmente os dois PRs como **biblioteca informativa de propostas** depois de aplicar os 13 bloqueadores. Isso é decisão do responsável e não altera a LUX.
- Registrar a dispensa motivada de piloto para esse aceite editorial.
- Manter C02 adiada. Rebaixar C01 para "sob condições".
- **Não** é possível, com a prova atual: alegar portabilidade, emendar a LUX, declarar conformidade WCAG ou declarar CFUX "resolvidos" além do que §5.1 indica.

## 2. Inventário de fontes e método

### 2.1 Proveniência dos PRs (consulta de 14/11/2026, 11h05–11h18 UTC-3, via API GitHub autenticada e clones descartáveis)

| Campo | Context #2 | GRADIP #10 |
|---|---|---|
| Branch | `proposal/p5-lux-receitas-20261113` | `feat/p5-maturacao-lux-20261113` |
| Estado | draft, aberto | draft, aberto |
| Base / `main` atual / merge-base | `1bf1b6b…` (iguais) | `c337c65…` (iguais) |
| Head | `f47a6c3…` | `d7c3b13…` |
| Commits | 5: `3d2032d`, `bb8f653`, `1216664`, `659a960`, `f47a6c3` (13/11, 23h24–23h41 UTC-3) | 4: `47efd55`, `43defe7`, `ba96235`, `d7c3b13` (13/11, 23h35–23h47 UTC-3) |
| Diff | 9 arquivos, +609/−0, todos novos em `lunaris-dev/v1/proposals/p5-lux-20261113/` | 12 arquivos, +378/−0: 7 novos em `docs/frontend-p5/`, 4 arquivos de `Contexto/` só com acréscimos, mais a rodada 026 nova |
| `git diff --check` | limpo | espaço final em `docs/frontend-p5/MATRIZ_ABC_CFUX.md:50` (minha varredura também achou `Contexto/DECISOES.md:56`, linha acrescentada) |
| mergeable_state | `unstable` (check com falha) | `clean` |
| Reviews / comentários | 0 / 0 | 0 / 0 |
| Checks | `context-portability` com `failure` por faturamento (§1.4). Suítes de apps (cursor, supabase, vercel, cloudflare, claude) ficaram `queued` sem check run. | Sem workflow em base e head e 0 runs de Actions. Suítes de apps ficaram `queued` sem check run. |
| Proteção de branch | API: `protected=false`. O endpoint de proteção devolve 403 (o plano não permite em repositório privado). **Não presumo check obrigatório.** | idem |

**Integridade de escopo (INSPECIONADO NO DIFF):** nenhum arquivo fora dos diretórios declarados. `FRONTEND_UX_STANDARD.md`, `release.json`, checker e workflow do Context, assim como `src/`, `tests/`, `package.json` e `wrangler*.jsonc` do GRADIP, estão **intocados** (o diff só acrescenta). O código de runtime é idêntico em `d5465e3` (testado), `c337c65` (base) e `d7c3b13` (head), porque os diffs `d5465e3…c337c65` e `c337c65…d7c3b13` só tocam `docs/` e `Contexto/`. A natureza editorial alegada pelos PRs se confirma.

**Convenção de diretório:** o diretório `lunaris-dev/v1/proposals/` é **novo** e não é convenção prevista na v1. Isso não contradiz nada, mas é uma escolha estrutural que o aceite editorial deve ratificar ou realocar.

### 2.2 Fontes lidas (todas por SHA)

| Grupo | Revisão | Arquivos |
|---|---|---|
| Norma e método | Context `1bf1b6b` | `FRONTEND_UX_STANDARD.md` (60 IDs extraídos), DEC-003, DEC-002, `OPERATIONS.md`, `ENGINEERING_BASELINE.md`, `PROVENANCE.md`, `LIFECYCLE.md`, `release.json`, workflow `lunaris-dev-validation.yml`, `verify-portable-context.mjs` |
| P5 central | Context `f47a6c3` | os 9 documentos |
| P5 aplicada | GRADIP `d7c3b13` | os 7 documentos do dossiê; diffs de `ATUAL`, `DECISOES`, `HANDOFF`, `PENDENCIAS`; rodada 026 |
| P0 | GRADIP `61a0515` (head #4) | os 7 documentos do mandato |
| Auditorias de origem | Grok `5594648`; ChatGPT `cbd7711` | Grok: ACHADOS, B, D, G, I, J, K, N; evidências 04, 09, 10. ChatGPT: matriz e achados, para o mapeamento 17/17 |
| P1–P3.5 | `2e07e47`, `302219f`, `3db990a`, `d318be4` | VALIDACAO, GATES/MATRIZ/RASTREABILIDADE, ADR_V3, CATÁLOGO, GATES_QA |
| P4 | `d5465e3`; `31d0917`; `32edc2e`; `c337c65` | `tests/p4/*`, `tests/frontend/*`, `playwright.p4.config.mjs`, `scripts/p4-report.mjs`, `package.json`, `src/ui/*`, `src/design/a11y-p4.css`, `index.html`, `wrangler*.jsonc`; VALIDACAO, MATRIZ_DE_HOMOLOGACAO, REGISTRO_DE_ACHADOS, CHECKLIST, RISCO; rodadas 023–025 |
| Fronteira visual | Sistemas IPUSP `a08959c` | `UX_DESIGN_SYSTEM.md`, `UX_COMPONENT_RECIPES.md` (15 receitas), `THEME_IMPLEMENTATION.md` |
| Referências externas (consultadas em 14/11/2026) | — | WCAG 2.2 (1.4.10 e sua exceção bidimensional, 2.4.11, 4.1.3); APG Tabs (Home/End "Optional"; ativação automática sem latência; `aria-orientation`) e Dialog Modal; MDN `<dialog>`; documentação de `_headers` do Cloudflare Workers (não se aplica a respostas do código do Worker); restrições do HTML Service e referência HtmlOutput do Apps Script (sandbox em iframe; apenas `setXFrameOptionsMode`); OWASP XSS Prevention; MDN CSP/HSTS |

**Material indisponível:** o log primário P4 `Texto colado(20261114-014728).txt` fica com o responsável e não está versionado. Usei a transcrição da rodada 023 como `RELATO/ACEITE DO RESPONSÁVEL`. Os artefatos locais de `reports/p4` também não estão versionados. Nenhuma conclusão essencial depende só deles.

### 2.3 Método

1. Fixar a proveniência (§2.1) e refazer o check documental de forma independente (script no Anexo B, `integridade.py`).
2. Extrair os 60 IDs LUX com força e conferir cada âncora das RC e da matriz.
3. Ler o código e os testes P4 para medir o que cada asserção verifica de fato.
4. Reexecutar o que resolve disputas: testes Node, CI-equivalente do Context e fixtures sintéticas em Chromium (Anexo B).
5. Formar minha avaliação **antes** de ler ADV-01–15 e só então confrontá-la (§6.7).
6. Aplicar custo e risco a cada exigência (§6.1 e §8).

**Separação de prova:** o que observei (INSPECIONADO/EXECUTADO) aparece distinto do que o executor original relata (VALIDACAO, rodadas) e do que o responsável relata (log P4, aceite manual, autorização do snapshot).

## 3. Confronto histórico P0–P4/P3.5

### 3.1 Linha do tempo e alcance de cada rodada

| Etapa | Revisão | O que a fonte sustenta | Rótulo | Limite (o que **não** sustenta) |
|---|---|---|---|---|
| **P0** diagnóstico | produto `4ed21cf`; parecer `61a0515` | 36 CFUX consolidados a partir de 44 achados Grok e 17 ChatGPT. Conferi as 44/44 e as 17/17 atribuições na `MATRIZ_CRUZADA_CFUX` (GUX-xxx em espaços distintos, duplicidades legítimas) e as 60 cláusulas mapeadas em `MATRIZ_LUX_P0`. | INSPECIONADO | É diagnóstico em draft (PR #4), não aceite. As 594 "verificações" Grok somam medidas heterogêneas (326+35+76+14+22+11+5+4+27+66+8) e **não** são 594 critérios. |
| **P1** fundação, PR #5 | `2e07e47` | `esc`/`safeHtml`, ciclo de rota, `renderSafely`, contratos. VALIDACAO: 12/12 Node, 3 builds Vite (v7.3.8, 25 módulos) no PowerShell do responsável, instalação com `npm install --package-lock=false`. | RELATO + INSPECIONADO | Blocos históricos "não executado" anteriores ao log. Não aprova browser, AT nem pipeline. |
| **P2** componentes, PR #6 | `302219f` | Dialog, Tabs/ToggleGroup, Fields, TableScroll, Toast, EmptyState, DirtyGuard. 24/24 verificações novas em V8 isolado; 36 casos Node cumulativos declarados. | RELATO + INSPECIONADO | Ensaio isolado ≠ suíte completa. Build/deploy dos portais é relato de contexto. |
| **P3** páginas, PR #7 | `3db990a` | 20 entradas de catálogo renderizadas em V8 isolado, 15/15 funções exercitadas, 16 testes P3, expectativa cumulativa de 52. | RELATO + INSPECIONADO | 20 entradas de catálogo ≠ as 19 rotas de público fixo da matriz P4 (laboratório `inicio` e showroom ficam fora). |
| **P3.5** design V3, PR #8 | `d318be4` | 16 verificações novas em V8 isolado, aceite visual, 68 casos esperados. | RELATO | O relato PowerShell posterior não traz SHA nem quantidade na mesma fonte. |
| **P4** código testado | `d5465e3` | 86/86 Node, 3 builds, F06 1/1, F01–F06 6/6, suíte completa 286/286 em 6,4 min (Chromium local, Windows), relatório 286. | RELATO (rodada 023) | Log primário não versionado. Chromium único. axe só no estado inicial. |
| **P4** remediações | — | 213/280 (67 FAIL; 280 = 266+13+1) → 258/285 (27 FAIL: **todas** de contraste no tema claro, nos 4 módulos de workflow, 6+7+7+7) → 286/286. Diferencial 637→320 CSS px na Auditoria (revisões `8da8656`/`4452c63`), conforme log do responsável. | RELATO + INSPECIONADO | **Os denominadores mudam** (280→285→286 com a inclusão de F01–F06 e do benchmark). As três rodadas não medem o mesmo conjunto. |
| **P4** aceite/Git | merge `32edc2e` (13/11, 23h08 UTC-3); fechamento `c337c65` | Rodadas manuais 1 e 2 aceitas em bloco, com relato qualitativo de zoom. Snapshot 2027/1 com autorização declarada pelo responsável (rodada 024), sem comprovante externo anexado. | RELATO/ACEITE | Sem prova individual de NVDA/Firefox, VoiceOver/Safari, teclado físico ou zoom por critério. Merge ≠ deploy: nenhum Worker recebeu a P4 por esse ato. |
| **P5** | `f47a6c3` / `d7c3b13` | Opinião editorial: 12 RC, 36 linhas, matriz por risco, C01/C02. | INSPECIONADO | Não reexecuta a P4 e não prova portabilidade. |

### 3.2 Revalidação das minhas próprias medições P0 (peso igual à evidência contrária)

| Medição Grok P0 | Texto da minha auditoria | Artefato primário | Conclusão |
|---|---|---|---|
| Duração máxima de evento | "64 ms" em 7 lugares (ACHADOS, B-MAPA, CHECKPOINTS, D-MATRIZ, I-DESEMPENHO, K, N) | `04-interacoes-dom.json`: `maxDuracaoEvento` = **72** (`interacoes[11]`, CPU 4×, "Semestre todos"). A própria tabela de I-DESEMPENHO mostra 72. | **Errata confirmada contra mim.** O valor correto é 72 ms, medido em laboratório com CPU throttling. Não é INP p75 de campo. |
| Perdas de foco | G-JORNADAS: "16 perdas" | `10-jornadas`: 23 entradas, soma de `perdasDeFoco` = **28** | **Errata confirmada contra mim** (a narrativa subestimou). A errata da P0 já registrava isso. |
| Cabeçalhos HTTP | J-SEGURANCA (`curl -sI`) | `09-cabecalhos-http-beta.txt` (502 bytes): **HEAD da raiz** de 2 hosts `workers.dev`, 13/11/2026, 10h35 (UTC-3). HTTP/2 200, `content-type text/html`, `cf-cache-status HIT`, `cache-control public, max-age=0, must-revalidate`, `server cloudflare`. | Prova **estreita**: uma rota, um método, um instante, resposta servida do cache da CDN. O arquivo foi **filtrado** (N declara a remoção de cookies, `cf-ray`, `report-to`, `nel`) e **a regra de filtro não está documentada inline**, o que limita minha própria evidência. Sustenta só "o conjunto observado não incluía CSP/XFO/nosniff/Referrer-Policy naquela resposta". Não sustenta "todas as rotas", "GET/navegador" nem "risco explorável". |

A P5 **não cita** 64 nem 72 ms. Por isso a errata não contamina as receitas, mas reduz o peso da P0 como base de C01 (§7.1).

### 3.3 O que a P4 testa de fato (INSPECIONADO NO CÓDIGO `d5465e3`)

| Teste | Asserção real | Não verifica |
|---|---|---|
| `matrix.spec` (266) | 19 rotas × 7 larguras × 2 temas (claro/escuro), altura 900. Skip link Tab/Enter, `data-page-kind`, h1 único, chip visível, rótulo PRÉVIA, overflow ≤ 2 px, axe `withTags[wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa]` **no estado inicial**, `pageerror`. | Resultados `incomplete` do axe (ignorados), estados dinâmicos/interações, tema "Sistema" (que o produto oferece em `render.js`), conteúdo do chip, zoom. |
| F04 | Auditoria 320/claro e 480/escuro: excesso ≤ 2 px, `window.scrollTo` maxX ≤ 2, depois `scrollLeft = scrollWidth` **programático** (L37–L121). Diagnóstico só quando excesso > 2. | Rolagem por teclado, foco no wrapper, último dado sem corte, RTL. |
| S02 | Só `data-page-kind` após navegação SPA (L14–L21). | `document.title`, h1, destino de foco (cobertos apenas por mock Node de `applyRouteLifecycle`). |
| S03 | Um Tab dentro do modal, Escape, retorno do foco (L23–L32). | Volta do Tab ao início, Shift+Tab, fundo inerte (o mock Node cobre as flags de `inert`). |
| S04 | End/Home (L34–L41). | Setas, associação painel–aba no navegador. |
| S06 | Remover a última linha foca "Adicionar". | Alvo desabilitado (sem fallback em `interaction-recovery.js` L11–L12, que retorna `true` mesmo sem focar). |
| S07 | Foco no H2 sob `reduce`. | `scrollY`/comportamento `instant` (só mock Node). |
| S09 | Duas abas da **mesma origem**. | — (alcance correto). |
| P01 | 52/500/5000 divs num contêiner `display:none` (L17). Só exige números finitos (L43–L44). | Layout/pintura, limiar, Grade real, INP/LCP. |
| `p4-report.mjs` | SHA = `git rev-parse HEAD` **no momento do relatório** (L31). Horário = geração (L42). Lê qualquer `results.json` existente (L5). | Checkout sujo, exit code da suíte. Uma execução seletiva sobrescreve o JSON. |

**Reexecução (EXECUTADO PELO REVISOR):** `node --test tests/frontend/*.test.mjs` num `git archive` de `d5465e3`, Linux, Node v24.22.1, sem `npm install`: **86/86 PASS, 0 skip**. A composição é 12 (P1) + 24 (P2) + 16 (P3) + 16 (P3.5) + 12 (p4-contracts) + 6 (p4-a11y-regressions), coerente com as cumulativas declaradas de 36/52/68/86. Limite: Node 24 em vez da versão do responsável; não reexecutei a suíte Playwright (desnecessária para as disputas e renderizaria o snapshot institucional).

**Dependências:** não há lockfile em nenhuma revisão (P4-005 continua aberto). `package.json` tem `vite ^7.1.0` e `wrangler ^4.40.0` em faixa, e `@playwright/test 1.65.0` e `@axe-core/playwright 4.14.0` exatos. Não há `_headers`. `wrangler.jsonc` tem assets com `not_found_handling` SPA e nenhum cabeçalho.

## 4. Matriz RC-01–RC-12

### 4.1 Linhas de decisão

| RC | Linhas | Âncoras LUX: centrais / complementares / frágeis / ausentes | Prova P1–P4 real | Contraexemplo deste parecer | Consequência | Momento |
|---|---|---|---|---|---|---|
| [RC-01](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L15-L29) | L15–29 | **080** / 010, 014 / 082, 083 (periféricas a encoding) / — | Node (strings) P1; nenhum teste DOM por sink | CHK01: `esc` correto em texto e atributo entre aspas. Atributo sem aspas, nome de atributo e `javascript:` passam incólumes, como documentado. Composição aninhada escapa em dobro. | **AJUSTAR** (P5-GRK-021, 020) | Recomendado antes do aceite; não bloqueia |
| [RC-02](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L33-L47) | L33–47 | **032, 041** / 042, 052, 102 / — / 044 (modos) | Node mock de rota/foco; S06, S07 (foco) | S02 não verifica h1/título; fallback de alvo desabilitado ausente no exemplo | **AJUSTAR** (P5-GRK-007) | Depois do aceite |
| [RC-03](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L51-L65) | L51–65 | **031, 032** / 020, 030 / 053 (só confirmações destrutivas) / — | Node mock de inert/trap; S03, S13, F02 | CHK03: "Tab wrap" falha com `<dialog>` nativo correto; Exemplo C aprova diálogo sem trap | **AJUSTAR** (P5-GRK-001, 002, 004) | **Bloqueia** |
| [RC-04](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L69-L79) | L69–79 | **031, 042** / 020, 032 / — / 044 | Node P2 (vínculo 1:1, roving, teclas); S04 Home/End | Texto exige Home/End (opcional no APG) e Enter/Espaço (só na ativação manual); omite orientação vertical | **AJUSTAR** (P5-GRK-006) | **Bloqueia** |
| [RC-05](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L83-L93) | L83–93 | **050, 051, 052, 054** / 055 (condicional, preservada) / — / 010 e 081 (autoridade do servidor) | Node P2; S05, S12 | — (resiste) | **MANTER** (acrescentar a âncora 010 é opcional) | — |
| [RC-06](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L97-L107) | L97–107 | **022, 051** / 054, 031 / 036 (método) / 030 (WCAG 4.1.3) | Node do toast; CSS offscreen | CHK04: região viva dentro de `inert` some da árvore AX; o exemplo troca papel junto com o texto | **AJUSTAR** (P5-GRK-004) | **Bloqueia** |
| [RC-07](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L111-L121) | L111–121 | **035, 063** / 031, 033 / — / 091 (nomes contextuais), 061 (larguras, RECOMENDADO) | F04 programático; axe `scrollable-region-focusable` | CHK02: Exemplo B passa com corte e falha em RTL; CHK05: `contain` muda o bloco contêiner de `fixed` | **AJUSTAR** (receita mantida; Exemplo B corrigido; P5-GRK-003, 024) | **Bloqueia** (Exemplo B) |
| [RC-08](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L125-L135) | L125–135 | **093, 004** / 022, 090 / — / **081**, 072 (carregamento) | Node P2/P3; S08, S11 | "not-found" e "permission" distintos versus não revelar existência | **AJUSTAR** (P5-GRK-005) | **Bloqueia** |
| [RC-09](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L139-L149) | L139–149 | **103, 113** / 073, 110 / 014 / 104 | Nenhuma de release; lockfile ausente | "dois builds" versus 3/3 builds; vínculo com CFUX-035 fraco | **MANTER** com ajuste menor (P5-GRK-014, 011) | Depois |
| [RC-10](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L153-L163) | L153–163 | **021, 033** / 002, 020 / 014, 060 / 022, 111 | Matriz axe (estado inicial), F05/F06 | Origem CFUX-027 (classe A); tema "Sistema" não testado | **AJUSTAR** (P5-GRK-011, 025) | Depois |
| [RC-11](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L167-L177) | L167–177 | **054, 110, 082** / 090 / 113 / 062 | Node P2/P3 (chip, prévia); matriz (chip visível) | Exigir que o usuário identifique a "autorização" é excesso | **RESTRINGIR ESCOPO** (P5-GRK-016) | Depois |
| [RC-12](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L181-L191) | L181–191 | **103, 104, 036, 113** / 006, 100–102, 110–112 / 105 (REC/COND) / 061 | Matriz P4; relatórios | "aprovar cada release", "precisa de pelo menos", "provas independentes" com efeito cumulativo | **AJUSTAR** (P5-GRK-015, 026) | **Bloqueia** (redação) |

Todas as âncoras citadas existem na LUX (60/60 IDs válidos). Não há LUX-008 nem outro ID inexistente. Os intervalos (100–105, 110–114, 050–055) correspondem a IDs presentes.

### 4.2 Fichas

#### RC-01 — Renderização segura e encoding contextual
- **Problema e aplicabilidade.** Qualquer produto que componha HTML por string com dados externos (Vite/JS puro, GAS `HtmlService` com templates, SSR). Em React/JSX ou com `textContent`, o risco se concentra em sinks especiais (`dangerouslySetInnerHTML`, `href`, `style`, atributos de evento).
- **Confronto normativo.** LUX-080 [OBRIGATÓRIO] é a âncora central e está bem atendida pelo invariante (L19), que cobre inclusive "nome de atributo" e "URL não validada". LUX-010 e 014 são complementares. LUX-082/083 (minimização e erros sem segredos) são periféricas ao encoding. Vínculo com RC-P0-01 e CFUX-012 confirmado.
- **Invariante e transferência.** `escape.js` ([P4](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d5465e350c7f3c1bef5c09d43f0f4dedb6e7c779/src/ui/escape.js)) escapa `& < > " '`. CHK01 (EXECUTADO) confirma o contexto de texto e o de atributo entre aspas duplas ou simples. Atributo **sem aspas** permite injetar atributo, `href` mantém `javascript:` e um valor em posição de **nome** de atributo é aceito. Tudo isso já está fora da garantia declarada (L27), e a receita está correta ao delimitá-la. Acoplado ao GRADIP: `safeHtml` escapa toda interpolação, inclusive outro `safeHtml`, o que dá **escape duplo** (CHK01 `composicaoAninhada`). O comentário do código manda compor marcação confiável fora das interpolações, mas a receita **não delimita** essa composição, e isso empurra o consumidor a concatenar strings cruas (risco de bypass). Alternativas válidas: templates com autoescape contextual (lit-html, JSX), `HtmlService` com `<?= ?>` (que escapa) e `appendUntrusted` no GAS, e Trusted Types onde houver suporte. Precondições ausentes: um tipo marcado ("trusted fragment") ou uma lista de sinks com lint, e `CSS.escape` para seletores montados com dados (CHK01: seletor com aspas gera `SyntaxError`; `CSS.escape` resolve).
- **Prova positiva e negativa.** Positiva: um marcador inerte (por exemplo `<b data-m="MARCADOR">`) aparece literalmente como texto e o DOM resultante tem 0 elementos com aquele atributo. Negativa: um valor com aspas não cria atributo; um esquema `javascript:` em destino de link é **rejeitado por allowlist** (não basta ser escapado). A P1 traz testes de string ("ID hostil"), que não falham se um sink deixar de usar `esc`. Falharia de fato um teste DOM **no ponto de uso**, renderizando a página com fixture marcada.
- **Consequência.** **AJUSTAR** (recomendado antes do aceite, não bloqueia). Redação mínima a acrescentar no item 4: *"Composição de marcação confiável usa um tipo/branding explícito (ex.: `trustedHtml()` revisado) ou template com autoescape; proibir concatenação crua de strings em sinks HTML; testes de DOM no ponto de uso com marcador inerte; seletores com dados usam `CSS.escape`."* Encerramento: o texto contém essas quatro frases e o Exemplo A usa marcador inerte (P5-GRK-020).

#### RC-02 — Ciclo SPA, estado e foco
- **Problema e aplicabilidade.** SPAs com roteador cliente e repaints parciais. Em aplicação multipágina, o navegador já trata título e foco na navegação, e a receita se reduz a remoção de itens e troca de etapa.
- **Confronto normativo.** LUX-032 e 041 centrais; 042, 052 e 102 complementares. LUX-044 [CONDICIONAL] cabe nos modos da Grade (três visões) e está ausente. Vínculo com CFUX-001/003 e P4-001..003 confirmado.
- **Invariante e transferência.** `focusAfterRemovingRow` escolhe próximo, depois anterior, depois o botão de inserção. Se o alvo escolhido estiver **desabilitado**, não foca e **retorna `true`** ([L11–L12](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d5465e350c7f3c1bef5c09d43f0f4dedb6e7c779/src/ui/interaction-recovery.js#L11-L12)), contrariando o item 2 da própria receita ("verificar que existe e não está desabilitado"). `focusFormSection` usa `instant` sob `reduce`. Item 1, "atualizar título... **a cada repaint**": excessivo. O certo é a cada **mudança efetiva** de rota ou visão. Repaint de dados não deve reaplicar título nem h1, sob pena de ruído (o item 3 já protege o foco).
- **Prova.** Positiva: após navegação SPA, `document.title` e h1 mudam e o foco vai para o h1 ou landmark (navegador). Negativa: um repaint de dados preserva `document.activeElement`; alvo desabilitado cai num fallback conectado. Evidência real: mock Node (título/foco) e S02, que só checa `data-page-kind`. A positiva "trocar rota altera h1" (L47) **não** é verificada no navegador.
- **Consequência.** **AJUSTAR** (depois do aceite). Trocar "a cada repaint" por "a cada mudança efetiva de rota/visão". Acrescentar "se o destino estiver desabilitado/inerte, aplicar o próximo fallback até um destino focável conectado". Ação de produto: fallback em `focusAfterRemovingRow` e asserções de título/h1/foco em S02.

#### RC-03 — Diálogo modal
- **Problema e aplicabilidade.** Qualquer modal. Nativo (`showModal`) é a opção recomendada; customizado só com APG.
- **Confronto normativo.** LUX-031 e 032 centrais, 020 e 030 complementares. LUX-053 [CONDICIONAL] só se aplica a confirmações destrutivas e não a todo modal: manter, deixando a condição explícita. Vínculo com CFUX-002 confirmado.
- **Invariante e transferência.** O invariante (L55, "Tab e Shift+Tab **sem saída indevida**") está correto. A **prova positiva "Tab wrap" (L65)** e a matriz ("abertura, Tab wrap", `MATRIZ_TESTES` §3) **contradizem** o item 1 ("preferir `<dialog>` nativo"). CHK03 (EXECUTADO, Chromium 158): num `<dialog>` modal nativo, a sequência de Tab é `d1→d2→(UI do navegador)→d1`, Shift+Tab é análogo, e o fundo **nunca** é alcançado. Isso é conforme ao HTML e aceito pelo APG. Exigir "wrap" reprovaria a implementação recomendada ou induziria traps que bloqueiam a UI do navegador. `dialog.js` do GRADIP restaura o foco só se o invocador estiver conectado e não inerte ([L53](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d5465e350c7f3c1bef5c09d43f0f4dedb6e7c779/src/ui/dialog.js#L53)) e **não tem fallback** quando o invocador some. Por outro lado, aplica `inert` em todos os filhos de `#app` exceto o overlay ([L67–L69](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d5465e350c7f3c1bef5c09d43f0f4dedb6e7c779/src/ui/dialog.js#L67-L69)), o que inclui `#toast` (P5-GRK-004).
- **Prova.** Positiva: com o modal aberto, nenhuma sequência de Tab/Shift+Tab leva o foco a um elemento fora do diálogo **dentro do documento**; Escape fecha; o foco volta ao invocador ou, se ele foi removido, a um fallback declarado. Negativa: um diálogo com `role=dialog` sem `inert`/trap tem de **falhar**. CHK03 mostra que o Exemplo C não falha (P5-GRK-002).
- **Consequência.** **AJUSTAR, bloqueia.** Substituir "Tab wrap" por: *"Tab/Shift+Tab nunca alcançam conteúdo fora do diálogo no documento (no `<dialog>` nativo o foco pode passar pela UI do navegador); fundo inerte para teclado e AT; regiões vivas que precisem anunciar durante o modal ficam fora do contêiner inerte."* Encerramento: RECEITAS L65 e a linha RC-03 da matriz atualizadas; Exemplo C ampliado.

#### RC-04 — Tabs e alternadores
- **Problema e aplicabilidade.** Conjuntos de painéis (tabs), alternadores de visão/filtro (ToggleGroup com `aria-pressed`), navegação (links com `aria-current`) e escolha exclusiva (radio group).
- **Confronto normativo.** LUX-031 e 042 centrais, 020 e 032 complementares, 044 ausente (modos alternativos). Vínculo com CFUX-004/024 confirmado.
- **Invariante e transferência.** `tabs.js` implementa setas Esquerda/Direita, Home/End, IDs com escopo e painel com `tabindex=0`. Texto da receita (L75): "setas, Home/End e Enter/Espaço **segundo APG**". Pelo APG (REFERÊNCIA EXTERNA, consultada em 14/11/2026), Home/End são **opcionais**; Enter/Espaço só se aplicam na **ativação manual**; a ativação automática é recomendada quando não há latência perceptível (a receita acerta aqui); `aria-orientation=vertical` usa as setas Cima/Baixo, ponto omitido; abas desabilitadas, se suportadas, continuam focáveis. A receita converte opções em exigência e omite a orientação vertical. Não transfere Escape para `details` (correto, CFUX-024).
- **Prova.** Positiva: setas na orientação declarada movem foco e seleção (automática) ou só foco (manual); `aria-controls` resolve para um painel existente. Negativa: duas abas com `tabindex=0`, `aria-controls` órfão. S04 só verifica End/Home, e as setas aparecem só no Node.
- **Consequência.** **AJUSTAR, bloqueia** (precisão normativa). Texto: *"setas conforme `aria-orientation`; Home/End recomendados (opcionais no APG); em ativação manual, Enter/Espaço ativam; em automática, foco = seleção."*

#### RC-05 — Campos e feedback
- **Problema e aplicabilidade.** Formulários de qualquer produto. Idempotência e servidor só quando há backend (`quando existir`, L89, preserva o caráter CONDICIONAL de LUX-055).
- **Confronto normativo.** LUX-050, 051, 052 e 054 bem atendidas. `CONFIRMADO` está alinhado a LUX-054 ("nunca afirmar gravação antes do backend confirmar"). LUX-010 e 081 (autoridade do servidor) poderiam ser citadas como complementares.
- **Invariante e transferência.** O exemplo P2 é uma **interface demonstrativa** com aviso de não persistência (correto, L91). O foco no primeiro inválido "sem roubar foco depois de correções irrelevantes" equilibra bem. O rascunho "segundo privacidade" está alinhado a LUX-052/082, sem excesso.
- **Prova.** S05 (erros associados e foco no primeiro inválido), S12 (dirty guard) e Node P2. A negativa "erro só em toast" é verificável.
- **Consequência.** **MANTER.** O argumento resistiu. Acrescentar a âncora complementar LUX-010 é opcional.

#### RC-06 — Toast e região viva
- **Problema e aplicabilidade.** Mensagens de status não essenciais (WCAG 4.1.3). Erros essenciais exigem associação persistente (L101, correto).
- **Confronto normativo.** LUX-022 e 051 centrais. LUX-036 é método. Falta LUX-030 (WCAG 2.2 AA → 4.1.3) como âncora substantiva. CFUX-008 era `PROVÁVEL` na P0, e a receita preserva isso como "hipótese a comprovar por AT" (L99, correto).
- **Invariante e transferência.** `toast.js` ([L9–L11](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d5465e350c7f3c1bef5c09d43f0f4dedb6e7c779/src/ui/toast.js#L9-L11)) define `textContent` e **depois**, na mesma chamada, troca `role` e `aria-live`. Mudar papel e urgência junto com o texto é um padrão conhecido por anúncios inconsistentes entre leitores de tela (INFERÊNCIA apoiada no APG Alert e em Understanding 4.1.3; não há AT executado). A região fica sempre montada e vai para fora da tela quando vazia (`data-empty`), o que corrigiu a causa P0 (`hidden` variável). **Novo risco:** `#toast` é filho de `#app`, e `dialog.js` torna `inert` todos os filhos de `#app` exceto o overlay. CHK04 (EXECUTADO, árvore AX via CDP): a região `role=status` **desaparece** da árvore de acessibilidade quando o contêiner fica `inert`. O teste Node P4 chega a afirmar `toast.inert===true` durante o modal. Hoje nenhum toast dispara com modal aberto (só ações de fechar), então o risco é **latente**, mas transferido como "exemplo positivo" ele se propaga.
- **Prova.** Separar três níveis: (1) DOM: o texto muda numa região com papel estável já presente; (2) árvore AX: a região não está ignorada (CDP `Accessibility.getFullAXTree` ou snapshot equivalente); (3) anúncio ouvido: leitor de tela + navegador + SO, registrado no Exemplo D. A P4 cobre só (1) via Node.
- **Consequência.** **AJUSTAR, bloqueia.** No L105, trocar "escolhe `role=status/alert`" por *"exemplo a validar: mantém a região montada; papel deve ser fixado antes da mensagem (regiões distintas para status e alerta), e a região deve ficar fora de contêineres que se tornam `inert`"*. Acrescentar ao invariante: *"anúncios durante modal usam região fora do fundo inerte ou dentro do diálogo"*. Ação de produto (A): mover `#toast` para fora de `#app` ou para o overlay e usar duas regiões fixas.

#### RC-07 — Tabela, reflow e leitura bidimensional
- **Problema e aplicabilidade.** Tabelas largas em 320 CSS px. WCAG 1.4.10 **excetua** conteúdo que exige layout bidimensional (tabelas de dados), e a receita não cita essa exceção, embora a pressuponha ao permitir rolagem local.
- **Confronto normativo.** LUX-035 e 063 centrais, 031 e 033 complementares, 091 ausente (embora o texto peça "nomes contextualizados"). LUX-061 [RECOMENDADO] é a origem das larguras: o "Gate: Playwright em 320/360/480" deve manter força de recomendação.
- **Invariante e transferência.** O diagnóstico diferencial 637→320 está bem documentado (L119). O alerta sobre `contain:layout paint` (L117) está correto e foi **confirmado** por CHK05: um descendente `position:fixed` passa a ser posicionado relativo ao wrapper (topo em 210 px em vez de 10 px), deslocando ou recortando tooltips e popovers. `minmax(0,1fr)` e a verificação de todos os ancestrais são orientações boas e transferíveis.
- **Prova (Exemplo B).** CHK02 (EXECUTADO): **B3**, o Exemplo B **passa** com a última coluna cortada (`max-width` + `overflow:hidden`); **B4**, em `dir=rtl` o Exemplo B **falha** (`scrollLeft` ≤ 0 no modelo do Chromium), um falso negativo; **B2**, sem `tabindex` o Exemplo B passa e, no Chromium 158, o scroller recebe foco por padrão (*keyboard-focusable scrollers*), enquanto o axe acusa `scrollable-region-focusable`. Logo, a operabilidade por teclado **depende do navegador** e o wrapper focável e nomeado continua necessário para portabilidade. Em B1, quando focado, as setas rolam 200 px: a prova de teclado é viável e barata. A tolerância de 2 px é razoável contra arredondamento subpixel e deve ser declarada como tal. F04 tem os mesmos limites (só `scrollLeft` programático).
- **Consequência.** **AJUSTAR** a receita (citar a exceção bidimensional de 1.4.10, 2.4.11 para cabeçalhos fixos, LUX-091 e LUX-061 como RECOMENDADO) e **corrigir o Exemplo B, bloqueia** (P5-GRK-003). Teste mínimo: (a) foco no wrapper por Tab e `toBeFocused`; (b) setas alteram `scrollLeft` em módulo (`Math.abs`, compatível com RTL); (c) `scrollWidth ≤ clientWidth` em cada célula da última coluna (sem corte), ou visibilidade do último dado após rolar; (d) zoom real ou `deviceScaleFactor` declarado como limite.

#### RC-08 — Vazio, erro e permissão
- **Problema e aplicabilidade.** Listas, buscas e fichas em qualquer produto. Em produto com autenticação real, a distinção de permissão vira questão de segurança.
- **Confronto normativo.** LUX-093 e 004 centrais. **LUX-081** [OBRIGATÓRIO] ("ocultar UI não é controle de autorização") está ausente, embora a negativa (L135) trate de usuário não autorizado. LUX-072 (feedback de carregamento) está ausente, e "carregando" é estado legítimo da mesma família. Os vínculos adicionais da matriz são sustentados por prova própria: CFUX-019 (Node: catálogo ausente gera estado vazio sem exceção) e CFUX-035 (Node: erro de render não expõe stack).
- **Invariante e transferência.** `empty-state.js` tem 4 estados (no-results, no-data, error com `role=alert`, permission). `not-found` é fluxo separado, como a receita reconhece (L133). **Tensão:** o invariante exige que `not-found` e `permission` sejam distinguíveis, mas a receita também diz que permissão "não revela existência". Para um recurso protegido, mostrar "sem permissão" a quem pede um ID inexistente, e "não encontrado" no caso contrário, **é** um oráculo de enumeração.
- **Prova.** Positiva: para recurso cuja existência é confidencial, usuário sem autorização recebe a **mesma** apresentação para inexistente e proibido; a autorização é decidida no servidor. Negativa: título real exibido a não autorizado; diferença observável entre 403 e 404 quando a existência é sensível.
- **Consequência.** **AJUSTAR, bloqueia.** Acrescentar: *"Quando a existência do recurso for confidencial, `not-found` e `permission` apresentam-se de forma indistinguível ao usuário não autorizado; a decisão é do servidor (LUX-081). Estado `loading` é distinto e honesto (LUX-072)."*

#### RC-09 — Build e evidência de release
- **Problema e aplicabilidade.** Produtos com build e publicação, com proporcionalidade (GAS sem build: manifesto de versão/implantação do Apps Script; site estático: hash do artefato).
- **Confronto normativo.** LUX-103 e 113 centrais, 073 e 110 complementares. LUX-014 (refatoração) é frágil. LUX-104 ausente. Os vínculos com CFUX-018 e 014 (verificação HTTP pós-publicação) são legítimos; com CFUX-035 (erro de render) é fraco; com 017/033 (matriz) pertence à RC-12 e a LUX-071.
- **Invariante e transferência.** Correto e proporcional ("quando stack e governança permitirem", "`npm ci` quando houver lockfile genuíno", "smoke do artefato realmente servido", rollback). A ausência de lockfile está confirmada no corte (nenhum arquivo em base e head; o responsável instala com `--package-lock=false`). **Reconciliação:** o GRADIP tem **dois portais publicáveis** (aluno e servidor) em **dois Workers**, e a P4 registra **três builds** (os dois portais mais o laboratório). L147 diz "dois builds Vite", o que diverge de "3/3 builds" em outros documentos (P5-GRK-014).
- **Prova.** Positiva: o hash/versão do artefato servido coincide com o build do SHA aprovado. Negativa: `main` avança e o Worker continua na versão anterior. Hoje não existe prova de release P4 (correto: nenhum deploy afirmado).
- **Consequência.** **MANTER**, com ajuste menor: "dois portais/Workers e três builds (incluindo laboratório)"; retirar a origem CFUX-035 ou justificá-la.

#### RC-10 — CSS, tokens e exceções
- **Problema e aplicabilidade.** Produtos com temas e sobrescritas. A identidade visual é local (LUX-021, correto).
- **Confronto normativo.** LUX-021 e 033 centrais, 002 e 020 complementares, 014 e 060 frágeis. Faltam LUX-022 (estados: foco, desabilitado) e **LUX-111** (exceção com aprovador e prazo) para glow/gradiente. A origem "CFUX-027" contradiz a matriz, que classifica 027 só como **A**. A matriz liga 009/023/026/036 à RC-10, mas a RC-10 só declara 027/036 (P5-GRK-011).
- **Invariante e transferência.** `a11y-p4.css` é uma folha global carregada por último, com seletores de alta especificidade. Corrige bem os casos, mas **acrescenta uma camada** à dívida de cascata do CFUX-036. Citá-la como exemplo de "localizar override" é exato quanto ao escopo dos seletores e incompleto quanto à dívida. F05 contra a matriz (27 falhas) é uma lição forte e bem usada. O produto oferece o tema "Sistema" (`render.js`), mas a matriz testa só claro/escuro: o caminho `prefers-color-scheme` + listener **não** é coberto.
- **Prova.** Contraste por combinação declarada (axe + estilo computado em estados de foco e desabilitado, que o axe no estado inicial não cobre); tema "Sistema" com `emulateMedia({colorScheme})`.
- **Consequência.** **AJUSTAR** (depois): corrigir a origem, acrescentar 022/111 e incluir "preferência do sistema, quando oferecida".

#### RC-11 — Origem de dados em prévias
- **Problema e aplicabilidade.** Prévias, protótipos públicos e snapshots não oficiais.
- **Confronto normativo.** LUX-054, 110 e 082 centrais, 090 complementar, 113 frágil, 062 ausente (rótulo no mobile).
- **Invariante e transferência.** Separar procedência/atualidade, caráter oficial e estado de gravação é correto. "Usuário identifica... **autorização**" é **excesso**: o usuário precisa saber o que é relevante para a tarefa (fonte, data, não oficial, sem gravação). O registro da autorização de exposição é **governança** (decisão versionada, prova sanitizada) e não precisa aparecer na UI. A autorização do snapshot 2027/1 consta como **declaração do responsável** (rodada 024), sem comprovante institucional anexado, e a receita limita corretamente seu alcance ao GRADIP (L175). Li o snapshot só até tipo de fonte e situação, sem reproduzir dados.
- **Prova.** Node P3 (chip coerente com rota e período) e matriz (chip visível em 7 larguras, sem verificar conteúdo).
- **Consequência.** **RESTRINGIR ESCOPO** (depois): *"usuário identifica tipo, atualidade, caráter oficial e ausência/presença de gravação; a autorização de exposição é registrada na governança do produto, com prova sanitizada e minimização (LUX-082)."*

#### RC-12 — Prova proporcional
- **Problema e aplicabilidade.** Todo relato de qualidade.
- **Confronto normativo.** LUX-103, 104, 036 e 113 centrais. 105 [RECOMENDADO/CONDICIONAL] deve manter força mista ("quando viável").
- **Invariante e transferência.** "Provas independentes: componente → página → jornada → **revisão humana → release**" mistura evidência de execução com atos de revisão, aceite e publicação, que a LUX-113 manda **separar**, não encadear como prova. "Aprovar **cada release** por autorização separada" (L191) **não deriva** de nenhuma cláusula LUX. É política local, desproporcional para baixo risco (R1). "Repetir matriz após correção material" deveria ser "rerun dos consumidores afetados ou de uma amostra justificada". Contas: 286 = 266 (matriz) + 13 (jornadas) + 6 (regressões) + 1 (benchmark). São **cenários**, não critérios WCAG nem "verificações axe" (cada cenário de matriz roda dezenas de regras).
- **Consequência.** **AJUSTAR, bloqueia** (redação). Trocar o L191 por *"Gate: aplicar a [matriz por risco] e registrar o ato de publicação segundo a política do produto (LUX-113)"*. No L185, trocar "provas independentes" por "provas de camadas distintas, com revisão, aceite e publicação registrados como atos separados".

## 5. Matriz CFUX-001–036 e confronto inverso LUX

### 5.1 Matriz reconstruída a partir da P0

Fontes: P0 em [`MATRIZ_CRUZADA_CFUX.md@61a0515`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/61a0515ebbc598162d479c26ee0dd2843f18af64/docs/pareceres/frontend-ux-p0/MATRIZ_CRUZADA_CFUX.md#L9-L44) (L9–L44) e P5 em [`MATRIZ_ABC_CFUX.md@d7c3b13`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d7c3b130698ce6349de1aa737918c4ea36dc6241/docs/frontend-p5/MATRIZ_ABC_CFUX.md#L7-L42) (L7–L42). Provas posteriores em `d5465e3` (testes Node `tests/frontend/*`, que reexecutei: 86/86, e Playwright `tests/p4/*`, que inspecionei sem executar: 286/286 por relato). "Classe P5 → revisada" mostra a classe declarada e a minha. **A** = produto/decisão local, **B** = receita sob norma existente, **C** = candidata.

| CFUX | Diagnóstico P0 | Sev. / estado P0 | Classe P5 → revisada | LUX P0 → P5 (minha avaliação) | RC | Prova posterior (caso) | Status posterior | Alcance e ação |
|---|---|---|---|---|---|---|---|---|
| 001 | Foco pós-render sem destino | ALTA / CONFIRMADO | A+B → A+B | 032/022 = | RC-02 | Node P1/P4 (recuperação); S06 | COBERTURA_PARCIAL | Abas/Grade sem asserção de foco no navegador; fallback de alvo desabilitado ausente |
| 002 | Modal sem contenção/inércia | ALTA / CONFIRMADO | A+B → A+B | 031/032 = | RC-03 | Node P2 (trap/inert mock); S03 (1 Tab + Esc); S13 (axe); F02 | COBERTURA_PARCIAL | Sem Shift+Tab/inert no navegador; sem fallback de invocador; `#toast` inerte (latente) |
| 003 | SPA sem título/foco | ALTA / CONFIRMADO | A+B → A+B | 032/041 = | RC-02 | Node mock `applyRouteLifecycle`; S02 só `data-page-kind` | COBERTURA_PARCIAL | P5 diz "cobertos em testes dirigidos": **superestimado** (P5-GRK-008) |
| 004 | Semântica Tabs/Toggle | ALTA / CONFIRMADO | A+B → A+B | 031/042 = | RC-04 | Node P2 (1:1, roving, teclas); S04 End/Home | CORRECAO_COM_PROVA_LOCAL | Setas só no Node |
| 005 | Obrigatoriedade/instruções | ALTA / CONFIRMADO | A+B → A+B | 050/051/054 = | RC-05 | Node P2; S05 | CORRECAO_COM_PROVA_LOCAL | Prévia sintética |
| 006 | Feedback docente transitório | MÉDIA / CONFIRMADO_PARCIAL | A+B → A+B | 051/055 = | RC-05/06 | Node P2 (erro associado e foco) | COBERTURA_PARCIAL | Idempotência N/A sem backend (LUX-055 condicional) |
| 007 | Edição suja | MÉDIA / CONFIRMADO | A+B → A+B | 052 = | RC-05 | Node dirty guard; S12 | CORRECAO_COM_PROVA_LOCAL | — |
| 008 | Toast em AT | MÉDIA / PROVÁVEL | A+B → A+B | 022/032 → 022/036 (**substituição não justificada**; proponho 022/030 [4.1.3]/032) | RC-06 | Node do toast; CSS offscreen | COBERTURA_PARCIAL | AT NAO_EXECUTADO; `inert` durante modal (P5-GRK-004) |
| 009 | Contraste | ALTA / CONFIRMADO_AMOSTRA | A+B → A+B | 033 = | RC-10/12 | Matriz axe (estado inicial, claro/escuro); F06; 27→0 | CORRECAO_COM_PROVA_LOCAL | Foco/hover/desabilitado e tema "Sistema" fora do axe inicial |
| 010 | Nome acessível ≠ rótulo | ALTA / CONFIRMADO_AMOSTRA | A+B → A+B | 031/091 = | RC-12 + produto | F01; regra axe `label-content-name-mismatch` na matriz | CORRECAO_COM_PROVA_LOCAL | Amostral |
| 011 | Rolagem sem teclado | ALTA / CONFIRMADO_AMOSTRA | A+B → A+B | 032/063 = | RC-07 | Axe `scrollable-region-focusable`; Node P2/P3.5; F04 programático | COBERTURA_PARCIAL | Operação por teclado não exercitada (CHK02) |
| 012 | HTML/atributos sem escape | ALTA_COM_GATE / CONFIRMADO_SINK_CONDICIONAL | A+B → A+B | 080 = | RC-01 | Node P1 (strings "ID hostil") | COBERTURA_PARCIAL | Sem teste DOM por sink; composição confiável não delimitada |
| 013 | Primitivas duplicadas | MÉDIA / CONFIRMADO | A+B → A+B | 011/020/023/100 = | RC-04/12 | Contratos P1/P2; um único `esc` no `src` (conferido) | CORRECAO_COM_PROVA_LOCAL | Vínculo com RC-04/12 é **indireto**: a causa é a ficha de componente (LUX-020/023) |
| 014 | Headers HTTP | MÉDIA / FOTO_HTTP_DATADA | A+B+C01 → A+B (C01 rebaixada) | 080/083 = (proponho 080 indireta; 110/113 como prova de release) | C01 + RC-09 | Nenhuma nova medição; sem `_headers` | PENDENTE/SEM_PROVA_NOVA | Ver §7.1 |
| 015 | Docentes no beta público | ALTA_GOVERNANÇA / CONFIRMADO_FONTE_PUBLICAÇÃO_DATADA | A+B → A(+B) | 082/110 = | RC-11 | Rodada 024: autorização **declarada** | RECLASSIFICADO/DECISAO_LOCAL | Sem comprovante institucional externo; não se transfere |
| 016 | Selo de fonte desatualizado | MÉDIA / CONFIRMADO | A+B → A+B | 054/110 = | RC-11 | Node P3 (chip por rota/período); matriz (chip visível) | CORRECAO_COM_PROVA_LOCAL | Conteúdo do chip não verificado na matriz |
| 017 | Bundles/código sem uso | BAIXA / CONFIRMADO_SEM_IMPACTO_MEDIDO | A+B → A | 071 = | RC-09/12 (**indireto**) | Nenhuma | PENDENTE/SEM_PROVA_NOVA | Otimização condicionada a orçamento (LUX-071) |
| 018 | Lockfile/versão publicada | MÉDIA / CONFIRMADO_LOCAL_PUBLICAÇÃO_DATADA | A+B → A+B | 103/104 → 014/103 (**104 removida sem justificativa; 014 frágil**; proponho 103/104/113) | RC-09 | P4-005 aberto; 0 lockfile em `d7c3b13` | PENDENTE/SEM_PROVA_NOVA | Não declarar build determinístico |
| 019 | IDs fixos no catálogo | MÉDIA / CONDICIONAL_A_CATALOGO_ALTERADO | A+B → A+B | 010/011 = | RC-08 + local | Node (catálogo ausente → vazio sem exceção) | CORRECAO_COM_PROVA_LOCAL | Cenário condicional |
| 020 | Filtro no-op/linhas inventadas | MÉDIA / CONFIRMADO | A+B → A+B | 004/093 = | RC-08 | Node P2/P3; S08 | CORRECAO_COM_PROVA_LOCAL | — |
| 021 | Pessoa inexistente mostra outra | MÉDIA / CONFIRMADO_FUNÇÃO | A+B → A+B | 004/093 = | RC-08 | Node P2 (ID ausente) | CORRECAO_COM_PROVA_LOCAL | Só Node |
| 022 | Rotas inválidas/histórico | BAIXA / UX_CONDICIONAL | A+B → A+B | 041/044 = | RC-02 (**indireto**) | Node P3 (fallback de URL inválida) | COBERTURA_PARCIAL | Back/Forward não testado; filtros na URL: decisão local |
| 023 | Tema entre abas | BAIXA / CONFIRMADO_AMOSTRA | A+B → A+B | 021/022 = | RC-10 | S09 (mesma origem) | CORRECAO_COM_PROVA_LOCAL | — |
| 024 | Alternador/details | BAIXA / PARCIAL_UMA_PREFERENCIA_UX | A+B → A+B | 042/044 = | RC-04 | Node P2 (nome do alternador, `aria-pressed`) | COBERTURA_PARCIAL | Details sem Esc (correto não impor) |
| 025 | Navegação móvel | MÉDIA / CONFIRMADO_AMOSTRA_UX | A+B → A | 040/041/060 = | RC-12 (**indireto**) | Aceite UX agrupado; overflow na matriz | PENDENTE/SEM_PROVA_NOVA | Sem teste com usuários; não há receita que trate a causa |
| 026 | Ícones/favicon | BAIXA / CONFIRMADO_COSMETICO | A+B → A | 021/090 = | RC-10 (**indireto**) | Node P3 (ícones/favicon) | CORRECAO_COM_PROVA_LOCAL | Identidade local |
| 027 | Glow/gradiente decorativo | BAIXA / RECLASSIFICADO_NÃO_WCAG | A → A | 021/111 = | — (RC-10 cita como origem: P5-GRK-011) | Decisão de design | RECLASSIFICADO/DECISAO_LOCAL | Registrar exceção segundo LUX-111 |
| 028 | Títulos redundantes | BAIXA / CONFIRMADO_NÃO_FALHA_WCAG_AUTOMÁTICA | A+B → A | 090/101 = | RC-02 (**indireto**) | Node P3 (títulos sem duplicação) | CORRECAO_COM_PROVA_LOCAL | — |
| 029 | Grade: truncamento/zoom | BAIXA / RECLASSIFICADO_PENDENTE | A+B → A+B | 035/063 = | RC-07/12 | Aceite visual agrupado de zoom; Node (escolha de visão) | COBERTURA_PARCIAL | Texto longo e zoom real sem caso próprio |
| 030 | Etapas e linhas repetíveis | BAIXA / CONFIRMADO_PARCIAL | A+B → A+B | 031/041/052 = | RC-02/05 | Node P4-contracts; S06/S07 | CORRECAO_COM_PROVA_LOCAL | Anúncio de etapa sem AT |
| 031 | Auditoria: tabela/detalhar | MÉDIA / CONFIRMADO_AMOSTRA | A+B → A+B | 031/091 = | RC-07 (**parcial**) | Node P2 (regiões tabulares, ação de linha); axe; F04 | COBERTURA_PARCIAL | Foco após "Detalhar" não testado |
| 032 | Reduced motion no scroll JS | BAIXA / CONFIRMADO_BROWSER | A+B → A+B | 003/032 = | RC-02 | Node mock (`instant`); S07 só foco | COBERTURA_PARCIAL | P5 diz "P4 testa scroll programático": **só mock** (P5-GRK-008) |
| 033 | Repaint/três visões | BAIXA / CONFIRMADO_SEM_DEGRADAÇÃO | A+B → A | 070/071 = | RC-09/12 (**indireto**) | P01 (`display:none`, sem limiar) | PENDENTE/SEM_PROVA_NOVA | Sem defeito demonstrado; não otimizar sem medição |
| 034 | Ato simulado sem confirmação | FUTURO / RECLASSIFICADO_NÃO_DEFEITO_PREVIA | A → A | 053/054 = | Gate futuro | — | NAO_APLICAVEL_A_PREVIA | Reabrir com backend real |
| 035 | Erro de render sem recuperação | MÉDIA / CONFIRMADO_SOB_FALHA_INDUZIDA | A+B → A+B | 004/093 = | RC-08 (RC-09 **fraco**) | Node P1 (`renderSafely`, sem stack) | CORRECAO_COM_PROVA_LOCAL | Só Node |
| 036 | Cascata CSS | MÉDIA / CONFIRMADO_DÉBITO_NÃO_REGRESSÃO | A+B → A+B | 021 → 021/014 (**acréscimo aceitável**: refatoração de cascata exige LUX-014) | RC-10 | Nenhuma; `a11y-p4.css` acrescentou uma camada | PENDENTE/SEM_PROVA_NOVA | Dívida, não regressão |

**Totais (minha avaliação):** CORRECAO_COM_PROVA_LOCAL **15** (004, 005, 007, 009, 010, 013, 016, 019, 020, 021, 023, 026, 028, 030, 035); COBERTURA_PARCIAL **12** (001, 002, 003, 006, 008, 011, 012, 022, 024, 029, 031, 032); PENDENTE/SEM_PROVA_NOVA **6** (014, 017, 018, 025, 033, 036); RECLASSIFICADO/DECISAO_LOCAL **2** (015, 027); NAO_APLICAVEL_A_PREVIA **1** (034). Soma = **36**. Correção com prova local **não** significa conformidade: o alcance está na última coluna.

**Diferenças em relação à triagem P5** ([L48–L49](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d7c3b130698ce6349de1aa737918c4ea36dc6241/docs/frontend-p5/MATRIZ_ABC_CFUX.md#L48-L49)): a P5 lista 20 grupos como "A com prova localizada" (001–005, 007, 009–011, 013, 016, 020–021, 023, 026, 028, 030–032, 035). Pela asserção que o teste realmente faz, **rebaixo seis** a COBERTURA_PARCIAL: 001, 002, 003, 011, 031 e 032. **Promovo um**, o 019, que a P5 deixa em "condicional/aberta" mas tem teste Node dirigido (alcance Node). As outras linhas da triagem se sustentam.

**Estado/severidade P0:** a matriz P5 **não tem coluna** de estado nem de severidade e cita "CONFORME" como estado P0 (L3). Esse estado **não existe** no vocabulário da P0 (conferido nas 36 linhas). Isso viola §5 do mandato ("preservar o grau original em campo próprio"): P5-GRK-009.

**Mapeamento 44/17 (INSPECIONADO):** as 44 atribuições Grok (GUX-001..044) e as 17 ChatGPT aparecem cada uma em exatamente um grupo, ou em mais de um onde a P0 declara duplicidade legítima. Não encontrei órfãos. Os espaços GUX das duas auditorias são distintos, como a P0 adverte.

### 5.2 Vínculos LUX alterados entre P0 e P5

| CFUX | P0 | P5 | Juízo |
|---|---|---|---|
| 008 | 022/032 | 022/036 | **Substituição não justificada.** 036 é método (teste manual e AT). O problema substantivo é WCAG 4.1.3 (via LUX-030) e os estados (022). Proposta: 022/030/032, com 036 como método. |
| 018 | 103/104 | 014/103 | **Remoção de 104 sem justificativa**, e 014 (refatoração) é frágil para lockfile e manifesto. Proposta: 103/104/113. |
| 036 | 021 | 021/014 | **Acréscimo aceitável:** refatorar cascata exige contratos e reversão (014). Registrar a justificativa. |

### 5.3 Confronto inverso LUX → P5 (60 cláusulas)

Legenda: **D** = ligação direta (âncora de RC); **I** = indireta (só via CFUX/matriz ou texto sem âncora); **—** = sem ligação. Força conforme a LUX em `1bf1b6b`.

| Seção | ID [força] | Lig. | RC / CFUX | Pertinência e impacto |
|---|---|---|---|---|
| 1 Fundamentos | 001 [OBR] | I | contrato comum (tarefa e perfil) | Adequada |
| | 002 [OBR] | D | RC-10 | Frágil para CSS; adequada como consistência |
| | 003 [OBR] | I | CFUX-032 | Adequada |
| | 004 [OBR] | D | RC-08, 035 | Central |
| | 005 [REC] | — | — | Alheia ao material |
| | 006 [OBR] | D | RC-12 | Adequada |
| 2 Engenharia | 010 [OBR] | D | RC-01; CFUX-019 | Pode reforçar RC-05/08 (autoridade do servidor) |
| | 011 [OBR] | I | CFUX-013, 019; FICHA; C02 | Adequada |
| | 012 [OBR] | I | FRONTEIRAS | Adequada |
| | 013 [OBR] | I | contrato comum ("Portabilidade") | Respeitada (nenhum framework imposto) |
| | 014 [OBR] | D | RC-01, 09, 10; CFUX-018/036 | Frágil em RC-09/018 |
| 3 Design system | 020 [OBR] | D | RC-03, 04, 10; FICHA | Adequada |
| | 021 [OBR] | D | RC-10; 023, 026, 027, 036 | Central |
| | 022 [OBR] | D | RC-06, 08 | Falta em RC-10 (estados de foco e desabilitado) |
| | 023 [OBR] | I | CFUX-013; FICHA §1 | Adequada |
| 4 Acessibilidade | 030 [OBR] | D | RC-03 | Falta como âncora substantiva em RC-06 (4.1.3) |
| | 031 [OBR] | D | RC-03, 04, 06, 07 | Central |
| | 032 [OBR] | D | RC-02, 03, 04 | Central |
| | 033 [OBR] | D | RC-07, 10 | Central |
| | 034 [OBR; ~44 px recomendado] | I | FICHA §3 (alvos de toque); regra axe `target-size` no tag wcag22aa da matriz | **Sem receita**. A cobertura pela norma e pelo axe basta; não é lacuna |
| | 035 [OBR] | D | RC-07; 029 | Central |
| | 036 [OBR] | D | RC-06, 12 | Método; frágil como âncora substantiva |
| 5 Navegação | 040 [OBR] | I | CFUX-025 | Nenhuma RC trata a causa (navegação móvel), o que é aceitável como ação de produto |
| | 041 [OBR] | D | RC-02 | Central |
| | 042 [OBR] | D | RC-02, 04 | Central |
| | 043 [REC] | I | CFUX-024 | Adequada |
| | 044 [COND] | I | CFUX-022, 024 | Deveria ser âncora de RC-02/04 (modos da Grade); baixa |
| 6 Formulários | 050–052 [OBR] | D | RC-05 | Central |
| | 053 [COND] | D | RC-03, 05 | Manter condicional (só destrutivo/irreversível) |
| | 054 [OBR] | D | RC-05, 06, 11 | Central |
| | 055 [COND] | D | RC-05 | Condição preservada ("quando existir") |
| 7 Responsividade | 060 [OBR] | D | RC-10 | Frágil em RC-10; adequada em RC-07 |
| | 061 [REC] | I | MATRIZ_TESTES (320–1440) | **Risco de virar obrigação**: citar como RECOMENDADO |
| | 062 [OBR] | I | RC-11 ("mobile/modal"); CFUX-025 | Deveria ser âncora em RC-07/11 |
| | 063 [COND] | D | RC-07 | Central |
| 8 Desempenho | 070 [REC] | I | RC-12 (não usar benchmark como CWV) | Adequada |
| | 071 [OBR] | I | CFUX-017, 033 | Adequada |
| | 072 [OBR] | — | — | **Ausente em RC-08** (estado de carregamento): P5-GRK-005 |
| | 073 [OBR] | D | RC-09 | Adequada |
| 9 Segurança | 080 [OBR] | D | RC-01 | Central |
| | 081 [OBR] | — | — | **Ausente em RC-08/05**, embora o texto trate de autorização: P5-GRK-005 |
| | 082 [OBR] | D | RC-01, 11 | Central em RC-11 |
| | 083 [OBR] | D | RC-01 | Periférica a encoding; central em RC-08/035 (erro sem detalhe), onde falta |
| 10 Conteúdo | 090 [OBR] | D | RC-08, 11 | Adequada |
| | 091 [OBR] | I | CFUX-010, 031; texto de RC-07 | Deveria ser âncora de RC-07 |
| | 092 [COND] | — | — | Alheia ao material |
| | 093 [OBR] | D | RC-08 | Central |
| 11 Testes | 100–104 [OBR] | D | RC-12 (104 também falta em RC-09) | Central |
| | 105 [REC/COND] | D | RC-12; R4 | Força mista preservada em parte; em R4, manter "quando viável" |
| 12 Governança | 110 [OBR] | D | RC-09, 11, 12 | Central |
| | 111 [OBR] | D | RC-12 | Falta em RC-10 (exceção de glow) |
| | 112 [OBR] | D | RC-12 | Adequada |
| | 113 [OBR] | D | RC-09, 11, 12 | Central; RC-12 a encadeia como prova (P5-GRK-015) |
| | 114 [OBR] | D | RC-12 | Adequada; sustenta "adoção local" |

**Resumo:** **41** cláusulas com ligação direta, **15** indiretas (001, 003, 011, 012, 013, 023, 034, 040, 043, 044, 061, 062, 070, 071, 091) e **4** sem ligação (005, 072, 081, 092), somando 60. Das quatro sem ligação, 005 e 092 não têm relação com o material de origem. Já 072 e 081 são **lacunas de âncora** com impacto material na RC-08. Nenhuma cláusula sem receita própria pede receita nova, porque cada uma já está coberta pela norma ou é ação de produto. As faixas agrupadas (050–052, 100–104) foram conferidas uma a uma.

## 6. Matriz de risco e auditoria das provas

### 6.1 R1–R4 aplicados a cinco situações (exemplos conceituais)

A acumulação "R1 +", "R2 +", "R3 +" ([MATRIZ_TESTES §1](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/MATRIZ_TESTES_POR_RISCO.md#L7-L14)) é coerente como piso. O problema está em itens de R4 sem condição e na palavra "obrigatórios" (§6.1.1).

| Situação | Risco | Prova mínima suficiente | Evidência equivalente aceitável | Gatilho para ampliar |
|---|---|---|---|---|
| 1. Widget local interativo (ex.: seletor de período sintético num protótipo) | R1 | Contrato e estados em Node/DOM; uma viewport estreita e uma larga; teclado (Tab, Enter/Espaço, Escape se houver); axe no estado aberto | Revisão por pares do contrato, com checklist de teclado | Passa a ser reutilizado por ≥2 telas (LUX-100) ou recebe dado externo (RC-01) |
| 2. Beta público estático (ex.: prévia com dados fictícios) | R2 | R1 + matriz por **representatividade** (rotas por arquétipo, não todas × todas), axe em estados abertos relevantes, foco e reflow em 320, proveniência do build | Amostra justificada por arquétipo e tema; smoke do artefato servido | Correção de token ou componente compartilhado: rerun **dos consumidores afetados** |
| 3. Serviço interno com dados reais | R3 | R2 + autorização no servidor (LUX-081), negativos de permissão, persistência e idempotência quando houver escrita, leitor de tela **nas tarefas críticas**, revisão de privacidade (LUX-082) | AT em um par leitor+navegador declarado, com limite registrado | Dados sensíveis, volume relevante ou incidente |
| 4. Jornada crítica/irreversível (ex.: ato administrativo) | R4 | R3 + revisão adversarial, ensaio de recuperação/rollback, confirmação/desfazer (LUX-053), usuários representativos **quando viável** (LUX-105) | Ensaio transacional em homologação **com dados sintéticos**; carga só se houver expectativa de concorrência | Exigência legal, volume, histórico de falha |
| 5. Limítrofe: UI simples com dados reais publicados (o próprio GRADIP prévia, com snapshot real autorizado) | **R2 com controles R3 de governança e privacidade** | R2 + decisão de exposição versionada, minimização (LUX-082), aviso de não oficial em todas as superfícies, verificação de que dados reais não vão para URL/log | Registro sanitizado de autorização | Ampliação de público, novos campos pessoais ou fim da autorização |

O caso 5 mostra que a classificação depende da **exposição dos dados**, não da complexidade da UI. A própria P5 diz isso ("Serviços beta públicos com dados reais podem exigir R3/R4", L14), mas usa a "GRADIP prévia" como exemplo puro de R2 (L10) sem a ressalva: P5-GRK-017.

#### 6.1.1 Força das expressões

| Expressão | Onde | Requisito LUX de origem | Força editorial proposta |
|---|---|---|---|
| "Qualificadores **obrigatórios** ao relatar" | MATRIZ_TESTES L25 | LUX-103/006 (relato com resultado e limitação) | "Qualificadores **recomendados**; equivalentes aceitos se distinguirem executado/não executado/inaplicável" |
| "teste transacional/carga real" | R4, L12 | Nenhum direto; LUX-104 (por risco) | "teste transacional em ambiente seguro e carga **quando houver expectativa de concorrência/volume**" |
| "Cada RC **precisa de pelo menos**" (7 itens) | RECEITAS L197 | LUX-114 (adoção local) | "Ao adotar uma RC, o produto registra..." e itens (4) e (7) "quando aplicável" |
| "aprovar **cada release** por autorização separada" | RECEITAS L191 | Nenhum; LUX-113 só separa os atos | Remeter à política de publicação do produto |
| "Repetir matriz após correção material" | RECEITAS L187 | LUX-104 | "Rerun dos consumidores afetados ou de uma amostra justificada" |
| "Critério de aprovação **antes** de observar o resultado" | MATRIZ_TESTES L57 | LUX-006 | **Manter.** É boa prática anti-viés e de baixo custo |
| "Gate" (em cada RC) | RECEITAS | — | Esclarecer que é "gate sugerido ao produto", não gate da Lunaris |

**Efeito cumulativo:** lidas em conjunto (L197 "precisa", RC-12 "cada release", matriz "obrigatórios", FICHA de versão única com 6 seções), as receitas criam obrigações de fato, contrariando a frase da própria P5 de que "não cria uma nova obrigação" (L197). P5-GRK-015.

### 6.2 Exemplos A–E (EXEMPLOS_DE_PROVAS)

| Exemplo | O que cobre de fato | Lacuna | Teste mínimo proposto |
|---|---|---|---|
| **A** (RC-01) | Encoding de **string** com uma função placeholder (L10–L11, corretamente marcada "Substituir"). | Usa um payload clássico de manipulador de evento em vez de marcador inerte, contra o próprio alerta da matriz (§3, "sintéticos"). Prova só a função, não o sink (o texto L20 reconhece). | Renderizar no DOM, no ponto de uso, um valor com marcador inerte (`<b data-m="MARCADOR-INERTE">`). Esperar `textContent` igual ao literal e `querySelector('[data-m]') === null`. Valor com aspas em atributo entre aspas não cria atributo novo. Destino com esquema fora da allowlist é rejeitado. |
| **B** (RC-07) | Excesso do documento ≤ 2 px e existência de rolagem local. | CHK02: passa com corte (B3), falha em RTL (B4), não prova teclado (B2). | §4.2 RC-07, itens (a)–(d). |
| **C** (RC-03) | Escape e retorno do foco. | CHK03: passa num diálogo sem trap nem inert. É fragmento sem imports (`test` não importado). L62 lista os complementos só em prosa. | Acrescentar: Shift+Tab no primeiro focável não sai do diálogo; `document.activeElement` nunca fora do diálogo **no documento** após N Tabs; fundo com `inert`/`closest('[inert]')`; invocador removido leva o foco ao fallback; `import { test, expect } from "@playwright/test"`. |
| **D** (AT) | Roteiro com ação e evidência; exige navegador, leitor/versão, SO, SHA e passos, e marca `NAO_EXECUTADO`. | Não separa **ação** de **percepção** (o que foi ouvido). | Acrescentar a coluna "o que foi anunciado (literal)" e "revisor". |
| **E** (C01) | `curl.exe -I` com a ressalva correta de que "HEAD isolado não prova". | HEAD ≠ GET; uma rota ≠ todas; cache da CDN; presença do cabeçalho ≠ aplicação pelo navegador ≠ compatibilidade da jornada. É PowerShell-específico. | GET em rotas representativas (raiz, rota SPA profunda, asset, 404) e verificação no navegador (console sem violação; `securitypolicyviolation` = 0 nas jornadas legítimas) **em homologação autorizada**. |

### 6.3 Ficha de componente aplicada

| Caso | Campos aplicáveis | Excesso da versão única | Proposta |
|---|---|---|---|
| Botão simples | Nome acessível/rótulo (031/091), estados (022), foco visível (032), alvo (034), desabilitado | §2 API, §4 desempenho, §6 compatibilidade/depreciação | **Ficha mínima** (≤10 linhas): objetivo, semântica nativa, estados, teclado, alvo, prova |
| Diálogo compartilhado | Todos os de §1, §3 e §5; §4 (dados no corpo); §6 se houver consumidores múltiplos | — | Ficha mínima + **extensão de interação complexa** (foco, inert, AT) |
| Biblioteca distribuída | Todos, incluindo §6 (versão, depreciação, consumidores) | — | Ficha mínima + extensão de **distribuição** (é onde C02 se materializaria) |

Requisitos sempre preservados: LUX-020 (documentar objetivo, estados, semântica, interação, critério), LUX-023 (inventário antes de criar) e LUX-100 (contrato testado se amplamente reutilizado). A frase "Preencher somente campos aplicáveis; justificar `N/A`" já atenua o problema. Mesmo assim, uma ficha mínima explícita evita burocracia (P5-GRK-030, baixa).

### 6.4 Fronteira com o design system

As 15 receitas do GRADIP UI (`UX_COMPONENT_RECIPES.md@a08959c`, seções 1–15) são **visuais e de produto**: tokens `--gradip-*`, duas marcas, tema com "Sistema", chave de armazenamento, CSS. As 12 RC são **técnicas e transversais**. Há sobreposição legítima em modal, tabela, botões/ação destrutiva, alertas e tema. O mapa de [FRONTEIRAS](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/FRONTEIRAS_DESIGN_SYSTEM.md) separa bem o que não copiar (cores, classes, `localStorage["gradip-theme"]`, nomes de Workers). Divergências encontradas: (a) a lista "15 receitas específicas" enumera **14** itens, porque botões e ação destrutiva estão fundidos (P5-GRK-023); (b) o tema "Sistema", previsto em `THEME_IMPLEMENTATION` e implementado no GRADIP, não é coberto pela RC-10 nem pela matriz P4 (P5-GRK-025). O Design System V3 (P3.5) é tratado corretamente como identidade local. **Não há transferência indevida de identidade.** O argumento resistiu.

### 6.5 Piloto ou dispensa e o cruzamento das decisões

**Contradição de condição (P5-GRK-028):** [DP-P5-01](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/DECISOES_E_ADOCAO.md#L9) recomenda aceitar as receitas "após revisão editorial **e piloto neutro**" (piloto como condição). O G09 diz "PENDENTE/**DISPENSÁVEL** POR DECISÃO", DP-P5-D admite dispensa, e o checklist do mesmo arquivo diz "Piloto **opcional**". O leitor não sabe se o piloto precede o aceite editorial.

**Recomendação:**
- **Aceite editorial (biblioteca informativa):** dispensa motivada, registrada pelo responsável. Racional: as receitas não criam obrigação, cada produto adota com prova própria e as checagens sintéticas deste parecer (CHK01 e CHK02, Anexo B) já exercitaram os modelos de prova de RC-01 e RC-07 em fixtures neutras. Elas revelaram defeitos **dos modelos**, não das receitas. Limite: **a portabilidade continua hipótese**.
- **Alegação de portabilidade ou emenda normativa:** piloto real exigido. Menor piloto informativo: um repositório sintético descartável, sem dados reais, com (1) RC-01: uma página que renderiza fixture marcada em texto, atributo e destino de link, com teste DOM no ponto de uso; (2) RC-07: tabela de 8 colunas em 320 CSS px, com teste de foco, setas, ausência de corte e RTL. Ambiente: Node LTS e Chromium identificados, mais um segundo motor (Firefox ou WebKit) para o caso B2. Resultado esperado: positivos PASS e negativos (corte, RTL, atributo sem aspas) **detectados**. Limite de transferência: prova o modelo de teste, não um produto.

| GRADIP (conteúdo) | Context (conteúdo) | Relação | Ambiguidade | Dono / quando |
|---|---|---|---|---|
| DP-P5-A: aceitar RC-01–12 como biblioteca informativa "após revisão editorial" | DP-P5-01: idem "após revisão editorial **e piloto neutro**" | Mesma decisão, condição diferente | **Sim**: o piloto é condição só no Context | Responsável pela metodologia, antes do G11 |
| DP-P5-B: C01 "candidata forte", sim como proposta | DP-P5-02: candidata forte condicionada a inventário de 2 arquiteturas | Mesma decisão; o Context é mais restritivo | Leve | Responsável, antes de qualquer PR normativo |
| DP-P5-C: C02 não agora | DP-P5-03: idem | Equivalentes | Gatilho ambíguo (§7.2) | Responsável; reabrir por gatilho |
| DP-P5-D: exigir segundo produto? Piloto sintético ou dispensa registrada | DP-P5-04: quais produtos adotarão (opt-in por repositório) | **Decisões diferentes**: D trata de piloto/dispensa editorial; 04 trata de contrato de adoção local | Numeração paralela sugere equivalência que não existe | D: responsável pela metodologia, antes do G11. 04: cada responsável de produto, na adoção |

### 6.6 Gates P5-G01–G12

| Gate | Documentado (fonte) | O que minha revisão demonstrou | Exige correção | Depende do responsável |
|---|---|---|---|---|
| G01 proveniência | DOCUMENTADO ([GATES](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d7c3b130698ce6349de1aa737918c4ea36dc6241/docs/frontend-p5/GATES_E_DECISOES.md#L9)) | SHAs corretos em README/FONTES/rodada, mas P0 e Context citados **por branch** | Pinar (P5-GRK-012) | — |
| G02 matriz | DOCUMENTADO 36/36 | 36/36 presentes; grau P0 ausente; 6 superestimações; 3 vínculos mudados | P5-GRK-008/009/010 | — |
| G03 receitas | DOCUMENTADO 12/12 | 12/12 com os campos; 6 ajustes bloqueantes | P5-GRK-001..006, 015 | — |
| G04 normativa | DOCUMENTADO, NÃO RATIFICADO | Escopo informativo confirmado (LUX intocada); C01 "forte" sem base | P5-GRK-018/019 (não bloqueiam o editorial) | Decisão C01/C02 |
| G05 proporção | DOCUMENTADO | Coerente, com efeito cumulativo | P5-GRK-015/017 | — |
| G06 autocrítica | DOCUMENTADO | 15/15 conferidos: 10 confirmados, 5 parciais (§6.7) | — | — |
| G07 integridade | "PASS NO CHECK ESTÁTICO DOCUMENTAL" | Refeito: 0 links relativos quebrados e 0 cercas abertas (**confirmo**). **8 crases malformadas**, 2 linhas com espaço final, linha inicial vazia e 9 links não pinados **não detectados**. CI do Context: falha por faturamento (sem regressão; CI-equivalente 102/103 igual em base e head). GRADIP: sem CI. | Corrigir e registrar o estado de CI (P5-GRK-013/027) | — |
| G08 revisão independente | PENDENTE | **Este parecer** cobre `f47a6c3` e `d7c3b13`. Independência quanto à autoria P5 preservada, com conflito declarado em C01 (§0.1). | Recheck incremental se os heads mudarem | Aceitar ou rejeitar o parecer |
| G09 piloto | PENDENTE/DISPENSÁVEL | Condição contraditória (§6.5) | P5-GRK-028 | Registrar a dispensa motivada ou exigir piloto |
| G10 decisão humana | PENDENTE | — | — | Decisão versionada no Context |
| G11 integração editorial | NÃO AUTORIZADO | Links para branch transitória quebram se a branch for apagada após o merge, perdendo acesso e autoridade | Pinar antes do merge | Merge de cada PR, depois de G08 e G10 |
| G12 alteração normativa | NÃO AUTORIZADO | Nada a alterar agora | — | PR normativo separado, se houver |

**Ordem válida dos atos:** correções bloqueantes → recheck G07 e G08 (incremental) → G09 (dispensa ou piloto) → G10 (decisão) → G11 (merge Context e GRADIP separados; os links do GRADIP devem apontar para o SHA final do Context) → G12 (apenas se C01/C02 avançarem). **Conflito de ordem:** os links do GRADIP para a branch Context precisam ser repinados **depois** do merge do Context, ou para o SHA do head aprovado. Recomendo pinar no head aprovado antes de ambos os merges.

### 6.7 Confronto com ADV-01–15 (lido depois da avaliação própria)

| ADV | Classificação | Fundamento | Achado vinculado |
|---|---|---|---|
| 01 Renomear LUX como regra nova | **Parcial** | As RC são B e estão ligadas à LUX, mas L197, L191 e "obrigatórios" criam obrigação de fato | 015 |
| 02 `esc` para URL/CSS/JS | **Confirmado** | RC-01 L23/L27 delimitam; CHK01 confirma os limites; falta delimitar a composição confiável | 021 |
| 03 `aria-modal` e fundo inerte | **Parcial** | Exige inércia real (L58), mas a positiva "Tab wrap" contradiz o nativo, o Exemplo C não falha sem trap e o risco de toast inerte não é tratado | 001, 002, 004 |
| 04 Roving basta para Tabs | **Parcial** | Exige vínculo 1:1 (L75), mas superestima o APG | 006 |
| 05 Toast para erro de campo | **Confirmado** | L101 "nunca depende só do toast" | — |
| 06 `contain` universal | **Confirmado** | L117 "não é padrão universal"; CHK05 confirma o efeito em `fixed` | (003 no Exemplo B) |
| 07 286 = WCAG | **Confirmado** | RC-12 L191 e FONTES L18 | — |
| 08 Benchmark 5000 | **Confirmado** | Marcado como sintético; faltam `display:none` e a ausência de limiar | 026 |
| 09 F05 verde encerra tudo | **Confirmado** | Lição das 27 falhas bem usada (os denominadores mudam: §3.1) | 014 |
| 10 CFUX-015 autoriza tudo | **Confirmado** | RC-11 L175 restringe ao GRADIP | (016 é excesso diferente) |
| 11 `main` = Worker atualizado | **Confirmado** | RC-09 L143/L149 | — |
| 12 SemVer universal | **Parcial** | Adiada, mas o gatilho é ambíguo (cumulativo ou alternativo) | 019 |
| 13 CSP sem quebra | **Parcial** | Pede inventário, mas omite limites de provedor (`_headers`, GAS, `.dev`) e mantém "forte" | 018 |
| 14 P5 altera a norma | **Confirmado** | Diff só em `proposals/`; LUX e `release.json` intocados (INSPECIONADO) | — |
| 15 Portabilidade | **Confirmado** (pendente, não aprovado) | Correto; a condição do piloto é contraditória | 028 |

Achados materialmente diferentes, não antecipados pelos ADV: 004 (toast inerte), 005 (oráculo de enumeração), 008/009 (grau e cobertura da matriz), 012 (links), 013 (crases), 017 (GRADIP limítrofe), 024 (2.4.11 e exceção 1.4.10), 026 (proveniência do relatório P4), 027 (CI), 028 (piloto).

## 7. C01, C02 e lacunas remanescentes

### 7.1 C01: entrega HTTP segura (`LUX-NOVA-C01` na P0 → `C01` na P5 → placeholder `LUX-C01`)

**Aviso de conflito (§0.1):** sou autor do rascunho Context #3 (ideia de segurança transversal). Uso esse rascunho só como referência de fronteira.

1. **Evidência do produto.** O único artefato é `09-cabecalhos-http-beta.txt` (Grok P0): **HEAD** da **raiz** de dois hosts de beta, em 13/11/2026 às 10h35 (UTC-3), com resposta `HTTP/2 200`, `cf-cache-status: HIT`, `cache-control: public, max-age=0, must-revalidate`, filtrada sem regra inline. Permite inferir apenas: "naquela resposta de cache, para aquela rota e aquele método, o conjunto observado não continha CSP, `X-Frame-Options`/`frame-ancestors`, `X-Content-Type-Options` nem `Referrer-Policy`". Não cobre GET, rotas SPA profundas, assets, 404, redirects nem a revisão P4, que não foi publicada. Também não prova exploração. Hoje o produto não tem `_headers`, e `wrangler.jsonc` não define cabeçalhos (INSPECIONADO). A ausência de política escrita é fato; o risco concreto depende de vetores (RC-01) e de framing indevido, que não foram demonstrados.
2. **Lacuna normativa.** LUX-080 a 083 tratam de renderização, autorização, minimização e erros, não de **cabeçalhos de entrega**. LUX-110/113 cobrem prova de release. Há, portanto, uma **lacuna de redação** quanto a "documentar a política de entrega HTTP quando o produto controla respostas". Os **objetivos** (limitar injeção, impedir framing indevido, impedir MIME sniffing, transporte seguro, referenciador) são **transversais**: valem para backend, APIs e GAS, não só para frontend. Por isso a forma mais coerente é uma trilha de segurança transversal, com a LUX remetendo a ela, em vez de uma cláusula frontend duplicável. Uma **receita informativa** (como provar a política por arquitetura) cabe já na P5.
3. **Compatibilidade (análise documental, REFERÊNCIA EXTERNA consultada em 14/11/2026):**

| Arquitetura | Controle efetivo de cabeçalhos | Limitação relevante |
|---|---|---|
| Workers com **static assets** (caso GRADIP) | `_headers` no diretório de assets | **Não se aplica** a respostas geradas pelo código do Worker nem quando `run_worker_first` está ativo; limite de 100 regras. Respostas do Worker exigem cabeçalhos no código. |
| Worker/SSR/API | Código da resposta | Cada rota e erro precisa da política; atenção a respostas de erro e redirects. |
| Apps Script `HtmlService` | **Só** `setXFrameOptionsMode` (DEFAULT/ALLOWALL) | Sem controle de CSP pelo autor; o conteúdo roda em iframe sandbox de domínio do Google. Uma cláusula "aplicar CSP" seria **inaplicável** e geraria exceções em massa. |
| Embedding legítimo (Google Sites/iframe) | `frame-ancestors` no **incorporado** | `frame-ancestors 'none'` quebra o embed desejado. Distinguir quem pode incorporar a página (`frame-ancestors`) do que a página incorpora (`frame-src`/`child-src`). |
| HSTS | Do dono do domínio | Em `workers.dev` (TLD `.dev`, com HSTS preload) o cabeçalho é **inócuo**. Em domínio institucional, `includeSubDomains` pode afetar subdomínios de terceiros. Decisão do dono do domínio. |
| Relatórios CSP | `report-to`/endpoint | Os relatórios contêm URLs e trechos e exigem política de **privacidade e retenção**. |

4. **Prova e condições.** Diferenciar: (a) **presença** do cabeçalho (GET em rotas representativas); (b) **aplicação** pelo navegador (evento `securitypolicyviolation`, console); (c) **modo relatório** (`Content-Security-Policy-Report-Only` não bloqueia); (d) **compatibilidade** das jornadas legítimas (0 violações nas jornadas, embed funcionando onde previsto). Inventário mínimo por arquitetura: origens de script, estilo (o GRADIP tem **8 atributos `style=` inline** em `index.html`, o que exige `style-src-attr` ou refatoração), imagens, fontes e conexões; embeds de entrada e saída; redirects de autenticação. Aceitação por resposta: positivo = jornada funciona com a política aplicada; negativo = **fixture local inerte** com recurso de origem não permitida é bloqueado (verificável pelo evento, sem payload perigoso); exceção revisável com prazo (LUX-111); reversão = remover ou rebaixar para Report-Only.
5. **Disposição: RESTRINGIR.** Manter como **receita informativa de prova HTTP** e **candidata sob condições**, retirando "CANDIDATA FORTE" ([CANDIDATAS L17](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/CANDIDATAS_NORMATIVAS.md#L17)). A própria P5 exige "prova interproduto", que não existe. Um PR normativo separado se justificaria com: inventário executado em **≥2 arquiteturas reais** (por exemplo Workers assets + GAS), sem quebra de jornada, mais uma decisão sobre se o lugar é a trilha transversal. **Menor redação condicional** (se a decisão for pela LUX): *"LUX-C01 [CONDICIONAL — quando o produto controla os cabeçalhos das respostas]: documentar a política de entrega HTTP aplicável à arquitetura (injeção, framing, MIME, referenciador, transporte), com exceções registradas (LUX-111) e prova por resposta e jornada no ambiente autorizado; onde o provedor não oferece controle, registrar a limitação e a compensação."* Isso é exigência de proteção, não configuração específica.

### 7.2 C02: compatibilidade de bibliotecas distribuídas

- **Cobertura vigente:** LUX-011 (API e dependências explícitas), 012 (reuso sem acoplamento), 014 (contratos e reversão em refatoração), 020 (documentação do componente), 023 (inventário) e 100 (contrato testado). Juntas cobrem a maior parte do que C02 pede para **mesmo repositório** e **duas compilações do mesmo produto** (o caso GRADIP). Cópias em sistemas GAS são duplicação (LUX-023), não biblioteca. Só a **biblioteca com API pública, versões e ciclo de release independentes, consumida por terceiros** fica sem regra específica de depreciação e migração.
- **Gatilho ambíguo** ([CANDIDATAS L33](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/CANDIDATAS_NORMATIVAS.md#L33)): "biblioteca distribuída com pelo menos dois consumidores independentes, relatos de breaking changes **ou** custo de migração comprovado". A vírgula seguida de "ou" permite ler (i) [lib com ≥2 consumidores] E [breaking OU custo], ou (ii) qualquer um dos três. A tabela da L44 e DP-P5-03 ("biblioteca independente + múltiplos consumidores") sugerem (i).
- **A P0 prova necessidade?** Não. C02 é **prospectiva**, sem CFUX de origem (a P5 reconhece isso: MATRIZ_ABC L44).
- **Disposição: MANTER ADIADA**, com gatilho reescrito: *"Reabrir quando existir biblioteca com versão e release independentes **e** ≥2 consumidores independentes **e** pelo menos um caso documentado de quebra ou de custo de migração."* A orientação informativa mínima, via FICHA §6, cobre: consumidores inventariados, contrato público, versão/compatibilidade (SemVer **é um** modelo válido para APIs públicas, não obrigação), depreciação com prazo, teste de regressão por consumidor, guia de migração e reversão.

### 7.3 Lacunas adicionais (§7.4 do mandato)

| Possível lacuna | Resolve pela LUX? | Resolução proposta | Sobrevive como cláusula? |
|---|---|---|---|
| Zoom real 200/400% e texto longo | LUX-035 e 061 | Exemplo B e RC-07 com zoom ou `deviceScaleFactor` declarado; caso de texto longo (RC-07/029) | Não |
| Cabeçalhos/rodapés fixos encobrindo o foco (WCAG 2.4.11) | LUX-030/032 | Acrescentar em RC-07 e RC-02: "o foco não fica encoberto por elementos fixos (`scroll-padding`)" | Não |
| Exceção bidimensional de 1.4.10 | LUX-035 ("estratégia explícita para tabelas") | Citar a exceção em RC-07 | Não |
| Ações essenciais fora da amostra padrão | LUX-104/101 | RC-12: amostragem por arquétipo, com justificativa | Não |
| Simulação vs operação | LUX-054/110 | Coberta (RC-05/11) | Não (resistiu) |
| Autorização e privacidade em prévias públicas | LUX-082/110 | RC-11 restringida (§4.2) | Não |
| Atualidade da prova de release | LUX-103/113 | RC-09 cobre | Não (resistiu) |
| Exceções com prazo e responsável | LUX-111 | Ancorar em RC-10 (glow) e no registro de CFUX-027 | Não |
| Estado de carregamento | LUX-072 | RC-08 | Não |
| Tema "Sistema" | LUX-021/022 | RC-10 | Não |

**Conclusão:** nenhuma lacuna adicional sobrevive às regras existentes. Todas se resolvem por âncora, receita ou teste melhor. Só C01 tem um núcleo que a LUX não redige, e mesmo ele é melhor tratado de forma transversal.

## 8. Registro acionável de achados

Severidade conforme LUX-112: **crítica** = segurança ou função essencial; **alta** = acessibilidade essencial ou jornada crítica; **média** = impacto material em UX, qualidade ou decisão; **baixa** = localizada. Quando o achado é sobre um conselho, a severidade mede o impacto que o conselho teria se fosse seguido. Bloqueio: **B** = precede o aceite editorial; **R** = recomendado antes do aceite; **D** = depois; **P** = ação de produto. Confiança: alta, média ou baixa.

| ID | Tipo · severidade · bloqueio · confiança | Alegação e prova | Contradição ou impacto | Alcance | Ajuste mínimo | Como verificar o fechamento | Estado |
|---|---|---|---|---|---|---|---|
| **P5-GRK-001** | Contradição/orientação incorreta · **média** · **B** · alta | [RECEITAS L65](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L65) "Prova positiva: Tab wrap" e MATRIZ_TESTES §3 "Tab wrap"; L58 "Preferir `<dialog>` nativo". CHK03 (Chromium 158): o nativo não circula, passa pela UI do navegador e nunca alcança o fundo. | Reprova a implementação recomendada ou induz traps que bloqueiam a UI do navegador. | RC-03; LUX-031/032; CFUX-002; toda arquitetura | Texto em §4.2 RC-03 | Grep sem "Tab wrap" como critério; o novo critério passa num `<dialog>` nativo e falha num diálogo sem inert (fixture CHK03) | Confirmado |
| **P5-GRK-002** | Erro de prova · **média** · **B** · alta | [EXEMPLOS L48–L62](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/EXEMPLOS_DE_PROVAS.md#L48-L62): só Escape e retorno; sem imports. CHK03: um diálogo sem trap nem inert passa; Shift+Tab chega ao fundo. | Falsa garantia num requisito essencial de teclado; o fragmento não roda como está. | RC-03; Exemplo C | Asserções de §6.2 (C) e rótulo "fragmento" | Exemplo C ampliado **falha** na fixture ingênua e **passa** na nativa | Confirmado |
| **P5-GRK-003** | Erro de prova · **média** · **B** · alta | [EXEMPLOS L22–L46](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/EXEMPLOS_DE_PROVAS.md#L22-L46); F04 ([a11y-fix L37–L121](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d5465e350c7f3c1bef5c09d43f0f4dedb6e7c779/tests/p4/a11y-fix.spec.mjs#L37-L121)). CHK02: passa com a última coluna cortada; falha em RTL; não prova teclado. | Falso positivo de acesso ao conteúdo (LUX-035) e falso negativo em RTL. | RC-07; LUX-035/063; CFUX-011/031 | Itens (a)–(d) em §4.2 RC-07 | Novo Exemplo B: B3 FAIL, B4 PASS, B1 PASS na fixture | Confirmado |
| **P5-GRK-004** | Orientação insegura para AT · **média** · **B** (texto) + **P** · alta (DOM/AX), média (anúncio) | [RECEITAS L105](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L105) cita `toast.js` como positivo; [toast.js L9–L11](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d5465e350c7f3c1bef5c09d43f0f4dedb6e7c779/src/ui/toast.js#L9-L11) troca papel junto com o texto; [dialog.js L67–L69](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d5465e350c7f3c1bef5c09d43f0f4dedb6e7c779/src/ui/dialog.js#L67-L69) torna `#app` e seus filhos (incluindo `#toast`) inertes. CHK04: a região some da árvore AX. | Status emitido com modal aberto não é percebido por AT (WCAG 4.1.3). Hoje é latente. | RC-03/06; LUX-022/030; CFUX-008 | Texto em §4.2 RC-06; produto: `#toast` fora de `#app` e regiões com papel fixo | RC-06 sem "positivo"; teste de produto com toast disparado durante modal e AX não ignorado | Confirmado (risco latente) |
| **P5-GRK-005** | Ambiguidade de segurança · **média** · **B** · média | [RECEITAS L129–L135](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L129-L135): estados `not-found` e `permission` distintos, mais "não revelar existência"; sem LUX-081/072. | Oráculo de enumeração quando a existência é confidencial; a autorização pode parecer assunto de UI. | RC-08; LUX-081/093/072; produtos com autenticação | Texto em §4.2 RC-08 | RC-08 com a frase de indistinguibilidade e as âncoras 081/072 | Confirmado (texto) |
| **P5-GRK-006** | Imprecisão normativa · **média** · **B** · alta | [RECEITAS L75](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L75): "Home/End e Enter/Espaço segundo APG". APG: Home/End opcionais; Enter/Espaço só na ativação manual; orientação vertical omitida. | Transforma opção em exigência e omite um caso real. | RC-04; LUX-031; CFUX-004 | Texto em §4.2 RC-04 | Redação confere com o APG (consulta datada) | Confirmado |
| **P5-GRK-007** | Excesso + lacuna de exemplo · **baixa** · **D** + **P** · alta | [RECEITAS L40–L47](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L40-L47) "a cada repaint"; [interaction-recovery L11–L12](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d5465e350c7f3c1bef5c09d43f0f4dedb6e7c779/src/ui/interaction-recovery.js#L11-L12) sem fallback e retornando `true`; S02 não verifica h1. | Ruído de título; perda de foco com alvo desabilitado; prova positiva não executada. | RC-02; LUX-032/041; CFUX-001/003 | Texto em §4.2 RC-02; produto: fallback e asserções em S02 | Texto atualizado; teste S02 com `title`/h1/foco | Confirmado |
| **P5-GRK-008** | Erro de rastreabilidade/prova · **média** · **B** · alta | [MATRIZ_ABC L8–L9, L17, L37–L38, L48](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d7c3b130698ce6349de1aa737918c4ea36dc6241/docs/frontend-p5/MATRIZ_ABC_CFUX.md#L8-L48): "P1/P4 cobertos em testes dirigidos" (003), "P4 testa scroll programático" (032), "jornadas P4 automatizadas" (002), "P4-F04" (011). Testes reais: §3.3. | O leitor conclui que há correção provada no navegador onde só há mock Node ou asserção parcial. | G02; CFUX-001/002/003/011/031/032 | Rebaixar a COBERTURA_PARCIAL com nota "Node mock / asserção X" | Colunas atualizadas conforme §5.1 | Confirmado |
| **P5-GRK-009** | Erro de rastreabilidade · **média** · **B** · alta | [MATRIZ_ABC L3](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d7c3b130698ce6349de1aa737918c4ea36dc6241/docs/frontend-p5/MATRIZ_ABC_CFUX.md#L3) cita o estado "CONFORME", inexistente na P0; a tabela não tem colunas de estado nem de severidade P0. | Perde o grau original exigido pelo mandato e pela P0. | G02; 36 CFUX | Acrescentar as colunas "Estado P0" e "Sev. P0"; trocar "CONFORME" por exemplos reais | 36 linhas com estado/severidade iguais a `61a0515` L9–L44 | Confirmado |
| **P5-GRK-010** | Erro de rastreabilidade · **baixa** · **B** (com 009) · alta | Vínculos alterados: 008 (032→036), 018 (103/104→014/103), 036 (+014), sem justificativa. | Âncora metodológica no lugar da substantiva; remoção de LUX-104. | CFUX-008/018/036 | §5.2 | Nota de justificativa por linha ou reversão | Confirmado |
| **P5-GRK-011** | Rastreabilidade bidirecional · **baixa** · **R** · alta | RC-10 cita origem CFUX-027 (classe A); a matriz liga 009/023/026/036 à RC-10 sem reciprocidade; RC-09 cita 035; a matriz liga 017/033 à RC-09; RC-07 sem 091; RC-10 sem 111/022. | Navegação RC↔CFUX inconsistente; exceção de design sem registro LUX-111. | RC-07/09/10; CFUX-009/017/023/026/027/033/035/036 | Alinhar "origem" das RC com a matriz; acrescentar âncoras | Para cada RC, conjunto de origens = conjunto de CFUX que a apontam | Confirmado |
| **P5-GRK-012** | Defeito de escopo editorial (proveniência) · **média** · **B** · alta | Links para branch transitória: [Context README L32](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/README.md#L32) (2× para a branch P0), FONTES L11 (P0 por branch, sem SHA), [GRADIP README L8–L9](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d7c3b130698ce6349de1aa737918c4ea36dc6241/docs/frontend-p5/README.md#L8-L9) (3× para a branch Context), MATRIZ_ABC L3, ROTEIRO L12; também `blob/main` em Contexto DECISOES L52 e HANDOFF L175. | OPERATIONS (L50: referência pinada) violada; acesso e autoridade se perdem se a branch for apagada após o merge (G11). | G01/G11; ambos os PRs | Trocar por `/blob/<sha>/`: P0 `61a0515`; Context: head aprovado | 0 links `/blob/<branch>/` para branch transitória (script do Anexo B) | Confirmado |
| **P5-GRK-013** | Integridade editorial · **baixa** · **B** · alta | 8 crases malformadas: Context [DECISOES_E_ADOCAO L24, L25, L32](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/DECISOES_E_ADOCAO.md#L24-L32); GRADIP CONFRONTO L22, L39; ROTEIRO L34; VALIDACAO L18; Contexto DECISOES L170. Espaço final: MATRIZ_ABC L50, Contexto DECISOES L56. Rodada 026 começa com linha vazia. O G07 não detectou. | Renderização quebrada; o G07 diz "PASS" com cobertura incompleta. | G07; ambos | Corrigir; acrescentar ao método de G07 a busca por crases desbalanceadas | Script `integridade.py`: 0 malformadas, 0 linhas ímpares, `git diff --check` limpo | Confirmado |
| **P5-GRK-014** | Erro de contagem · **baixa** · **R** · alta | [CONFRONTO L11](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d7c3b130698ce6349de1aa737918c4ea36dc6241/docs/frontend-p5/CONFRONTO_DE_PROVAS.md#L11): "86/86 Node + 266 + 13 + 6 + 1 = 286/286" (o 86 não compõe o 286); RC-09 L147 "dois builds" vs 3/3 builds; as rodadas 213/280, 258/285, 286/286 têm denominadores diferentes e isso não é dito. | Leitura aritmética errada e comparação de taxas entre conjuntos distintos. | RC-09/12; CONFRONTO | "86/86 Node; 286/286 Playwright = 266+13+6+1"; "dois portais, três builds"; nota de denominador | Texto corrigido | Confirmado |
| **P5-GRK-015** | Excesso/efeito cumulativo · **média** · **B** · alta | RECEITAS L185, L191, L197; MATRIZ_TESTES L12, L25. | Obrigação de fato para baixo risco; contradiz "não cria nova obrigação". | RC-12; matriz; FICHA; LUX-104/113/114 | §6.1.1 e §4.2 RC-12 | Nenhum "precisa/obrigatório/cada release" sem cláusula LUX citada | Confirmado |
| **P5-GRK-016** | Excesso · **baixa** · **D** · média | [RECEITAS L171](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md#L171) "usuário identifica... autorização". | Detalhe de governança imposto à UI. | RC-11; LUX-054/082 | §4.2 RC-11 | Invariante sem "autorização" na UI; registro na governança | Confirmado |
| **P5-GRK-017** | Classificação de risco · **média** · **R** · média | MATRIZ_TESTES L10 usa a "GRADIP prévia" como R2, enquanto L14 admite R3/R4 para beta com dados reais; o GRADIP publica snapshot real autorizado. | Subdimensiona os controles de privacidade e governança do exemplo canônico. | Matriz R1–R4; RC-11; CFUX-015 | Marcar como caso limítrofe (§6.1, situação 5) | Linha R2 com a ressalva | Confirmado |
| **P5-GRK-018** | Extrapolação · **média** · **R** (não bloqueia receitas; **bloqueia PR normativo**) · alta | [CANDIDATAS L17](https://github.com/caiolunardi/Context/blob/f47a6c372808fb2e41d14458f6cb364b7a699a9e/lunaris-dev/v1/proposals/p5-lux-20261113/CANDIDATAS_NORMATIVAS.md#L17) "CANDIDATA FORTE"; evidência = 1 HEAD filtrado; compatibilidade sem `_headers`/GAS/`.dev`. | Prioridade normativa sem base; risco de quebra em GAS e embeds. | C01; CFUX-014; LUX-080/110/113 | §7.1, disposição | Inventário em ≥2 arquiteturas registrado antes de qualquer PR normativo | Confirmado |
| **P5-GRK-019** | Ambiguidade · **baixa** · **R** · alta | CANDIDATAS L33: gatilho com "ou". | Reabertura indevida ou bloqueada. | C02 | §7.2 | Gatilho com conectivos explícitos | Confirmado |
| **P5-GRK-020** | Prova não inerte · **baixa** · **R** · alta | EXEMPLOS L13: payload clássico de evento; prova só de string. | Contraria o alerta da própria P5; não prova o sink. | RC-01; Exemplo A | §6.2 (A) | Exemplo A com marcador inerte e verificação DOM | Confirmado |
| **P5-GRK-021** | Lacuna de orientação de segurança · **média** · **R** · alta | RC-01 sem delimitar a composição confiável; CHK01: escape duplo em aninhamento; seletor CSS. | Empurra para concatenação crua (bypass) em outros produtos. | RC-01; LUX-080; CFUX-012 | §4.2 RC-01 | Quatro frases presentes; exemplo de tipo marcado | Confirmado |
| **P5-GRK-022** | Fonte canônica duplicada · **baixa** · **R** · alta | Bloco P5 idêntico em Contexto ATUAL e HANDOFF; PENDENCIAS marca G07 [x]. | Viola "uma fonte canônica" (OPERATIONS); risco de divergência. | GRADIP Contexto | Manter em ATUAL e referenciar no HANDOFF; G07 [x] só após o recheck | Um único bloco canônico | Confirmado |
| **P5-GRK-023** | Contagem · **baixa** · **D** · alta | FRONTEIRAS: "15 receitas" enumeradas em 14 itens. | Imprecisão menor. | Fronteira IPUSP | Separar "botões" e "ação destrutiva" | 15 itens | Confirmado |
| **P5-GRK-024** | Lacuna de receita · **média** · **R** · média | RC-07 sem a exceção bidimensional de 1.4.10, sem 2.4.11 (foco encoberto por fixos), sem zoom real e sem texto longo. | Testes podem ignorar perda de conteúdo ou de foco em zoom e com elementos fixos. | RC-07/02; LUX-035/032; CFUX-029 | §7.3 | Frases presentes; caso de teste de zoom e texto longo | Confirmado |
| **P5-GRK-025** | Lacuna de cobertura · **baixa** · **D** + **P** · média | `render.js` oferece "Sistema"; a matriz testa só claro/escuro. | O caminho `prefers-color-scheme` + listener não é testado. | RC-10; CFUX-023 | RC-10: "preferência do sistema quando oferecida"; produto: caso com `emulateMedia` | Caso Playwright "Sistema" | Hipótese de risco (cobertura confirmada ausente) |
| **P5-GRK-026** | Limite de prova não declarado · **média** · **R** + **P** · alta | [p4-report L5, L31, L42](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d5465e350c7f3c1bef5c09d43f0f4dedb6e7c779/scripts/p4-report.mjs#L5-L42): SHA no momento do relatório, sem checagem de checkout sujo, sem exit code, JSON sobrescrevível; [P01 L17, L43–L44](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d5465e350c7f3c1bef5c09d43f0f4dedb6e7c779/tests/p4/performance.spec.mjs#L17-L44): `display:none` e sem limiar; sem lockfile. | "286/286 em d5465e3" depende de disciplina manual; o benchmark não mede layout. | RC-09/12; CFUX-018/033 | RC-12: exigir `git status --porcelain` vazio, exit code e hash do JSON; produto: idem, mais lockfile | Relatório com os três campos | Confirmado |
| **P5-GRK-027** | Proveniência de CI · **baixa** · **R** · alta | Context: jobs não iniciados por faturamento (anotação explícita); CI-equivalente 102/103 igual em base e head (falha preexistente ROD-023). GRADIP: sem workflow. Os documentos P5 não registram o estado de CI. | Risco de ler a falha como regressão, ou a ausência como aprovação. | G07; ambos | Registrar o estado de CI e a causa em VALIDACAO/rodada; corrigir o índice ROD-023 em PR próprio | Nota presente; CI verde após regularização da conta | Confirmado |
| **P5-GRK-028** | Contradição de condição · **média** · **B** · alta | DP-P5-01 "após revisão editorial **e piloto neutro**" vs G09 "dispensável" e checklist "piloto opcional". | Gate indeterminado. | G09/G10; DP-P5-01/A/D | Uma frase única (§6.5) | DP-P5-01 e G09 coerentes | Confirmado |
| **P5-GRK-029** | Errata da fonte P0 (autoria Grok) · **baixa** · **D** · alta | "64 ms" (7 lugares) vs 72 no JSON; "16 perdas" vs 28; filtro HTTP sem regra inline. | Não contamina a P5 (que não cita esses números), mas reduz o peso da P0 em C01. | P0 Grok; C01 | Registrar a errata na auditoria Grok em ato próprio, se o responsável quiser | Errata publicada | Confirmado contra o próprio revisor |
| **P5-GRK-030** | Burocracia · **baixa** · **D** · média | FICHA_COMPONENTE em versão única de 6 seções. | Custo desproporcional para componentes simples. | FICHA; LUX-020/023/100 | Ficha mínima + extensões (§6.3) | Ficha mínima com ≤10 campos | Confirmado |

**Agrupamento por causa:** (i) **critérios de prova que não falham quando deveriam:** 002, 003, 020, e em parte 001; (ii) **superestimação de alcance:** 008, 014, 018, 026; (iii) **perda de rastreabilidade:** 009, 010, 011, 012; (iv) **força editorial excessiva:** 015, 016, 030; (v) **orientação de AT e segurança incompleta:** 004, 005, 021, 024.

**Temas investigados sem achado (o argumento resistiu):** RC-05 inteira; o alerta de `contain` (RC-07 L117, confirmado por CHK05); RC-09 no núcleo; fronteira com o design system (§6.4); escopo editorial dos diffs (LUX, `release.json`, código e testes intocados); 0 links relativos quebrados; 0 cercas abertas; 60/60 IDs LUX válidos; 36/36 CFUX presentes; mapeamento 44/17; separação "merge ≠ deploy"; RC-11 limitando a autorização ao GRADIP.

## 9. Plano mínimo de correção e parecer final

### 9.1 Bloqueadores do aceite editorial (em ordem de dependência)

| # | Achado | PR | Correção | Condição de rechecagem |
|---|---|---|---|---|
| 1 | 012 | ambos | Pinar todos os links de branch transitória (P0 → `61a0515`; Context → head aprovado) | `integridade.py`: 0 links `/blob/<branch>/` para branch transitória |
| 2 | 013 | ambos | Corrigir as 8 crases e os espaços finais; incluir no G07 a busca por crase desbalanceada | `integridade.py` sem ocorrências; `git diff --check` limpo |
| 3 | 009, 010 | GRADIP | Colunas de estado e severidade P0; remover "CONFORME"; justificar ou reverter 008/018/036 | 36 linhas iguais a `61a0515` L9–L44; nota em cada vínculo alterado |
| 4 | 008 | GRADIP | Rebaixar 001/002/003/011/031/032 a cobertura parcial com o motivo | Coluna "limite" cita a asserção real (§3.3) |
| 5 | 001, 002 | Context | RC-03 com "foco nunca alcança conteúdo fora do diálogo no documento"; Exemplo C ampliado e com imports | Exemplo C falha na fixture ingênua e passa no `<dialog>` nativo (Anexo B) |
| 6 | 003 | Context | Exemplo B com foco, setas, ausência de corte e `Math.abs` (RTL) | B3 FAIL, B4 e B1 PASS na fixture |
| 7 | 004 | Context | RC-06 sem "exemplo positivo"; invariante de região viva fora de contêiner inerte | Texto presente |
| 8 | 005 | Context | RC-08 com indistinguibilidade, LUX-081 e LUX-072 | Texto e âncoras presentes |
| 9 | 006 | Context | RC-04 alinhada ao APG (opcionais, ativação, orientação) | Redação confere com o APG |
| 10 | 015 | Context | Suavizar L185/L191/L197 e a matriz (L12/L25) | Nenhuma expressão impositiva sem cláusula citada |
| 11 | 028 | Context (+ GRADIP G09) | Decidir uma redação única: piloto **ou** dispensa motivada para o aceite editorial | DP-P5-01, G09 e checklist coerentes |

Depois das correções: **revisão incremental (G08)** do novo diff. Basta conferir os 13 itens; não é preciso refazer o parecer.

### 9.2 Melhorias recomendadas antes do aceite (não bloqueiam)
011, 014, 017, 018 (rebaixar C01), 019, 020, 021, 022, 024, 026, 027.

### 9.3 Melhorias posteriores
007, 016, 023, 025, 029, 030.

### 9.4 Ações locais de produto (GRADIP, cada uma em mandato próprio)
- `#toast` fora de `#app`, ou dentro do overlay quando o modal estiver aberto, com regiões de papel fixo (004).
- Fallback para alvo desabilitado em `focusAfterRemovingRow` e para invocador removido em `dialog.js` (007, 002).
- Asserções de título, h1 e foco em S02; Shift+Tab e inert em S03; setas em S04; `scrollY` em S07 (008).
- F04 com teclado e ausência de corte (003); caso de tema "Sistema" (025).
- Lockfile versionado e `npm ci`; `p4-report` com checagem de checkout sujo, exit code e hash do JSON (026).
- Corrigir a inconsistência ROD-023 do Context em PR próprio, e regularizar o faturamento antes de esperar CI verde (027).

### 9.5 Decisões humanas ainda abertas
1. Aceitar ou rejeitar este parecer como evidência do G08, sabendo da participação prévia declarada em §0.1.
2. Piloto ou dispensa motivada para o aceite editorial (G09).
3. Disposição de C01: receita + candidata sob condições? Trilha transversal ou LUX? (Recomendação com conflito declarado.)
4. Gatilho de C02.
5. Conciliar a posição "LUX em desenvolvimento" com a DEC-003 (§0.2).
6. Ratificar ou realocar o diretório `lunaris-dev/v1/proposals/`.
7. Integrar cada PR (G11) e, eventualmente, abrir PR normativo (G12).

### 9.6 Grau de cobertura e limitações localizadas

| Limitação | Conclusões afetadas |
|---|---|
| Suíte Playwright P4 não reexecutada (resultado 286/286 é relato do responsável) | §3.1 e §5.1 usam a asserção **inspecionada**, não o resultado reexecutado |
| Nenhum leitor de tela executado | RC-06 e 004: o nível "anúncio ouvido" fica NAO_EXECUTADO; o nível AX foi EXECUTADO (CHK04) |
| Node v24 (o workflow usa 22; o responsável usou outra versão) | CI-equivalente e 86/86: diferença declarada; resultado idêntico entre base e head |
| CHK01–05 só em Chromium 158 | B2 (scroller focável) é comportamento específico do Chromium; outros motores podem divergir, o que reforça o wrapper focável |
| Sem HTTP contra os Workers (fora de escopo) | C01 avaliada só com o artefato histórico e a documentação |
| Log primário P4 e artefatos `reports/p4` indisponíveis | Contagens P4 como RELATO |
| Proteção de branch não legível (403) | Não presumo check obrigatório |

**Cobertura: 12/12 RC, 36/36 CFUX, 60/60 LUX, 15/15 ADV, 12/12 gates, P0–P4/P3.5 rastreados, C01 e C02 julgadas.** Não há escopo crítico ilegível, portanto **não se aplica `COBERTURA_INSUFICIENTE`**.

### 9.7 Veredito final

- **Context #2 @ `f47a6c3`: APROVADO_COM_RESSALVAS.** Antes do aceite editorial, cumprir os itens 1, 2 e 5–11 da tabela 9.1, que correspondem a 10 achados: 001–006, 012, 013, 015 e 028.
- **GRADIP #10 @ `d7c3b13`: APROVADO_COM_RESSALVAS.** Antes do aceite editorial, cumprir os itens 1–4 da tabela 9.1 (achados 008, 009, 010, 012 e 013) e alinhar o G09 com o P5-GRK-028 (item 11).
- **Conjunto: APROVADO_COM_RESSALVAS.**
- RC-01–12 como receitas informativas: aceitáveis após os ajustes de §4.1. Matriz por risco: aprovada com ressalvas. C01: restringir. C02: manter adiada. Piloto: dispensa motivada para o aceite editorial; piloto real antes de alegar portabilidade ou emendar a norma.

Nenhum destes vereditos equivale a conformidade WCAG, autorização de merge, deploy, ratificação ou adoção em outro produto.

### 9.8 Conferência antes de entregar (§9.3 do mandato)

- [x] Ambos os PRs foram examinados nos SHAs declarados (`f47a6c3`, `d7c3b13`), reconsultados às 11h18 (UTC-3), sem avanço.
- [x] As 12 receitas (§4), os 36 CFUX (§5.1), as 60 cláusulas LUX (§5.3), as etapas P0–P4/P3.5 (§3), C01/C02 (§7) e os 15 ADV (§6.7) estão rastreáveis.
- [x] Cada conclusão que importa tem fonte (permalink ou caso), força da prova (rótulo) e condição de aplicabilidade.
- [x] Os gates G01–G12 (§6.6), a falha de CI do Context (§1.4) e a cobertura de CI do GRADIP (§2.1) foram avaliados separadamente.
- [x] Contradições, riscos, exigências impositivas e lacunas foram avaliados com evidência a favor e contra ("resistiu" em §8 e §7.3).
- [x] Há correções acionáveis com limiar de aceite (§8, §9.1) e as decisões reservadas ao responsável estão registradas (§9.5).
- [x] Cada limitação de acesso, versão, ambiente, execução ou portabilidade está localizada nas conclusões que afeta (§9.6).

## Anexos

- **Anexo A — Integridade documental** (`anexos/integridade.py`, `anexos/integridade.json`): o script que refaz o G07 e sua saída.
- **Anexo B — Checagens executadas pelo revisor** (`anexos/ANEXO_B_CHECAGENS.md`, `anexos/run-checks.mjs`, `anexos/resultado-checks.json`): ambiente, comando, resultado e limite de cada checagem.
