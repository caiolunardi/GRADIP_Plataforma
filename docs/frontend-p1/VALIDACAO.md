# Evidência técnica e limitações — P1

## Registro pós-merge e deploy separado — 13/11/2026

- PR #5 **integrado com autorização humana**, merge commit `eb9b2e375a3bcb2a1f26c2e20aa9224b49995cad`.
- Os gates de unidade/compilação e avaliação manual registrados abaixo ocorreram **antes do merge**; o merge não modificou os arquivos de código funcional.
- O **deploy foi autorizado**, mas **não executado** nesta sessão, pois a integração Cloudflare/Wrangler com a conta do responsável não está disponível ao agente.
- Próximo passo operacional: `git switch main`, `git pull --ff-only origin main`, `npm run deploy:aluno`, `npm run deploy:servidores`, verificar respostas dos Workers; guardar os logs e SHA ativo. Não declarar publicação concluída sem confirmação.


## Conferência manual dos dois portais — relato do responsável (13/11/2026)

**Fonte:** confirmação direta do responsável nesta conversa, não sessão gravada ou inspeção independente pelo agente.

- **Portal dos Servidores:** após executar `npm run dev:servidores`, o responsável informou “rodou perfeito”.
- **Portal do Aluno:** após orientação para executar `npm run dev:aluno` e conferir navegação, formulários, Grade, tema e modais, informou “perfeito, sem bugs”.
- **Resultado da verificação manual informada:** **nenhum bug observado nos dois portais**; não houve descrição individual de cada caso, sistema operacional/navegador, medidas de contraste, evidências de tecnologia assistiva ou snapshots.
- **Verificações complementares ainda abertas:** Playwright/axe pós-P1, percurso por teclado com script e resultados registrados, inspeção mobile/zoom, comparação visual formal e lockfile de build determinístico. Não afirmar conformidade WCAG 2.2 AA nem homologação integral.

**Status para governança:** os testes Node e três builds estão confirmados pelos logs PowerShell compartilhados; ambos os portais passaram na experiência manual relatada. A branch P1 está **apta a submissão à decisão humana de merge com ressalvas de automação/a11y**, e o PR #5 permanece em rascunho até autorização explícita. Merge/deploy não executados.


## Atualização — Validação local feita pelo responsável em 13/11/2026

**Origem da evidência:** saída do Windows PowerShell 5.1 fornecida pelo responsável nesta conversa, após `git fetch`, checkout de `feat/p1-fundacao-frontend-ux-20261113` e `git pull --ff-only` (“Already up to date”). **Não executado pelo agente.** O log demonstra êxito no ambiente local, sem auditoria de sistema de arquivos ou captura independente de artefatos.

| Comando reportado | Resultado observado |
|---|---|
| `npm install --package-lock=false` | sucesso; 6 pacotes alterados, 47 auditados; 0 vulnerabilidades reportadas; aviso `allow-scripts` para `esbuild@0.28.2` e `workerd@1.20261110.1` |
| `npm test` | **12 testes, 12 pass, 0 fail**, 0 skipped/cancelled, duração ~217 ms |
| `npm run build:aluno` | **PASS**, Vite v7.3.8, 25 módulos, JS 105,30 kB (gzip 33,84 kB), CSS 66,64 kB |
| `npm run build:servidores` | **PASS**, Vite v7.3.8, 25 módulos, JS 105,30 kB (gzip 33,84 kB), CSS 66,64 kB |
| `npm run build:laboratorio` | **PASS**, Vite v7.3.8, 25 módulos, JS 105,29 kB (gzip 33,84 kB), CSS 66,64 kB |

**Gate unitário e de compilação:** atendido conforme log compartilhado. **Gate de UX/browser:** permanece aberto — é necessário validar foco, modal, navegação por hash, filtros, tema, acessibilidade e regressão visual no navegador. Os avisos `allow-scripts` não implicam que os scripts tenham sido executados, nem requerem aprovação indiscriminada. Instalação foi realizada sem lockfile gerado e não é reprodução determinística. Teste real de CWV/INP, WCAG e integração com backend continua inexistente.

As seções históricas abaixo descrevem o estado **anterior** ao envio do log; esta atualização substitui, para `npm test` e builds Vite, a classificação “não executado” daquele corte.


## 1. Fonte e estado

- `main` inicial: `4ed21cf52095328140bd15440bcf4f613a2c1de6` (13/11/2026).
- Branch de implementação: `feat/p1-fundacao-frontend-ux-20261113`, sem merge/deploy.
- Norma: LUX ratificada em `Context@1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c`.
- Dados da Grade 2027/1, componentes visuais e algoritmos acadêmicos não alterados.
- Migração de arquitetura: nenhuma framework, nenhum serviço institucional ou dependência runtime adicionado.

## 2. Testes efetivamente executados na sessão

As verificações abaixo ocorreram em **V8 isolado com módulos ESM recompostos para funções**, usando conteúdo retornado pelo conector GitHub. Isso exercita funções de renderização e escapes reais, mas não é Node `node --test` em checkout completo nem browser.

| ID | Verificação | Resultado |
|---|---|---|
| V8-01 | Sintaxe de `main.js` após substituir `import.meta.env.MODE` apenas para parse em `Function` | PASS |
| V8-02 | Sintaxe dos quatro renderizadores editados em funções | PASS |
| V8-03 | Escape central `& < > ' "` | PASS |
| V8-04 | Factory de estado inicial `sidebar` | PASS |
| V8-05 | Título de rota com público `servidor` | PASS |
| V8-06 | Render guard sob exceção criada e resposta sem detalhes | PASS |
| V8-07 | Renderizar todas as **20 entradas** de `catalog.modulos` com estado demonstrativo | PASS (20/20 retornaram HTML) |
| V8-08 | ID sintético hostil na ficha/lista de Pessoas | PASS (HTML hostil escapado) |
| V8-09 | ID sintético hostil no fluxo da Grade | PASS (HTML hostil escapado) |
| V8-10 | Sintaxe da suíte Node adicionada | PASS |

**Nota importante:** `new Function` remove a sintaxe de imports/exports para execução do corpo e não valida a pipeline Vite. As provas de 20/20 não são navegação por teclado/Playwright nem substituem build. Uma execução anterior do verificador falhou ao encontrar `import.meta` em contexto não módulo; a ferramenta de prova foi ajustada sem modificar o produto. O segundo ensaio de sintaxe passou.

## 3. Ainda NÃO EXECUTADO

| Teste | Razão | Efeito |
|---|---|---|
| `npm test` com import ESM nativo em checkout | arquivos privados só disponíveis pelo conector GitHub; sem checkout montado no executor | 12 casos versionados aguardam execução independente |
| `vite build` aluno, servidores e laboratório | sem dependências instaladas ou repositório montado na sessão | não é legítimo afirmar build aprovado |
| Playwright/axe/Chromium na branch P1 | não há checkout local dessa branch nesta sessão | foco real e semântica pós-implementação ainda precisam de prova |
| Lighthouse/CWV p75 | nenhum ambiente local dessa branch ou RUM | não declarar melhoria de INP/LCP/CLS |
| Teclado humano, leitor de tela, dispositivos, zoom/contraste | não executado nesta P1 | conformidade WCAG 2.2 AA não homologada |
| CI GitHub Actions | não configurado/disparado, evitando dependência de cota | gates serão manuais até aprovação |

## 4. Inspeção adversarial de escopo

A verificação final do PR deverá conferir que apenas os módulos de base, `main.js`, os quatro renderizadores tocados, `package.json` (scripts), testes, `docs/frontend-p1/` e `Contexto/` sofreram alterações. Verificar que `src/modules/grade-2027-1-snapshot.js` e CSS permanecem byte a byte idênticos à main. Qualquer outro arquivo modificado é impedimento que exige explicação ou reversão.

## 5. Veredito restrito da P1

**Fundação implementada em branch com provas isoladas, pronta para revisão técnica; NÃO HOMOLOGADA DINAMICAMENTE.** Aceite humano, Node real, builds e testes de browser continuam necessários antes de merge. As falhas P2 de diálogo, abas, formulários e contraste não foram declaradas corrigidas.
