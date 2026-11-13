# Auditoria cruzada das provas, métodos e erratas

Esta P0 **não reexecutou** Playwright/axe/Lighthouse; examinou resultados brutos versionados e confrontou trechos concretos do código da baseline com relatórios. Chamar um JSON de prova não significa ter presenciado a execução original; sua proveniência permanece com o Grok.

## 1. Metodologia por hierarquia de prova

| Nível | Fonte | Uso permitido | Limite |
|---|---|---|---|
| E1 | código SHA congelado, trecho/linha, semântica determinista | confirmar existência/ausência de implementação, interpolação, API, strings | não demonstra render computado/acessibilidade de uso |
| E2 | evidência de execução estruturada versionada (DOM/Playwright/axe) | sustentar comportamento observado pelo executor e comparar casos | não foi reexecutado nesta P0; depende de harness e ambiente |
| E3 | captura/relatório Lighthouse | confirmar aparência/indicador e métricas de laboratório da amostra | screenshot não é teste interativo; score não é conformidade |
| E4 | inferência sobre integração futura/impacto humano | riscos arquiteturais e critérios de aceitação | NÃO declarar defeito atual/exploração |
| E5 | decisão humana e política | autoriza ou não divulgar dados/mudar norma | não inferir aprovação de um comentário ou da existência de arquivo |

## 2. Inventário de evidências e conferência

| Arquivo Grok | Estrutura conferida | Resultado rastreável |
|---|---|---|
| `01-axe-resumo.json` | `execucoesRotas=266`, `execucoesEstados=60`, `regras` | sete IDs: label-content-name-mismatch, color-contrast, empty-table-header, scrollable-region-focusable, landmark-unique, landmark-no-duplicate-banner, landmark-no-duplicate-contentinfo |
| `01-axe-responsivo.json` | `rotas` (266), `estados` (60) | matrices em 7 larguras e 2 temas; 0 overflow no resumo |
| `02-teclado-foco-estado.json` | 35 `testes`; resultados 3 OK, 19 FALHA, 13 OBS | K05 foco BODY ao ativar aba; K07 Tab sai do modal; K17 foco BODY após detalhar; quatro resultados K02 reconsiderados pelo próprio executor |
| `03-zoom-espacamento-alvos.json` | 38 zoom + 19 espaçamento + 19 alvos; 16 capturas listadas nesse registro | sem pageOverflow no zoom; text-spacing detecta truncamentos em 2 rotas de Grade |
| `04-lighthouse.json` | 14 resultados, 7 rotas em mobile/desktop | mobile LCP 1,1–1,2s; desktop 0,3s; CLS 0; pontuações 96–100 em acessibilidade |
| `04-interacoes-dom.json` | 22 interações + 5 rotas; CPU normal e 4× | máxima `maxDuracaoEvento=72` ms; **I e K citam 64 ms**, portanto divergência documental |
| `05-unidade-contratos.json` | 11 casos U01-U10 + U03a | 5 OK, 3 OBS, 3 FALHA; U03/U05 somam 13 ocorrências de payload sem escape no HTML gerado, U03a testa ID futuro inválido |
| `06-verificacoes-pontuais.json` | chip, títulos, ícones, movimento e cores | chip desatualiza ao navegar/ref; lista de 4 ícones iguais; scrollY animado sob reduce; cores computadas |
| `07-laboratorio-inicio.json` | 4 variações | nenhum erro axe declarado nessas amostras |
| `08-jornadas.json` | 6 jornadas complementares | 27 passos declarados no resumo do Grok |
| `09-cabecalhos-http-beta.txt` | HTTP/2 200 HEAD dos dois Workers às 10h35 BRT | campos HTTP registrados não incluem CSP, nosniff, Referrer-Policy, Permissions-Policy nem X-Frame-Options |
| `10-jornadas-secao9.json` | 23 entradas (JA-01m extra), 66 passos | fonte de 22 jornadas literais; somatório literal campo `perdasDeFoco` = 28, que não equivale a 28 perdas após click (inclui passos iniciais/variante) |
| `11-arquitetura-secao5.json` | 18 arquivos, 7 CSS, listeners, viewport, erro induzido, portais | listeners 6/15 antes/depois; 42 seletores CSS em múltiplos arquivos; no caso artificial de erro a URL mudou enquanto h1 ficou antigo |
| `capturas/*.jpg` | 19 arquivos na árvore atual (16 originais + 3 do modo abas) | existência confirmada; **não foi feita inspeção visual independente de pixels nesta P0** |
| `scripts/*` | 01–11, lib e gerador `achados.py` | scripts versionados; proveniência testável por checkout em laboratório; sem reexecução aqui |

## 3. Números que merecem interpretação correta

1. **594 verificações =** 326 + 35 + 76 + 14 + 22 + 11 + 5 + 4 + 27 + 66 + 8. A maior parcela é a repetição de axe em rotas/estados/tema/largura; jornadas e teclado parcialmente exercitam as mesmas rotas. Não é medida de cobertura 594/594 de critérios.
2. **Sete IDs de regra axe, seis famílias agrupadas:** o resumo Grok usa o termo “6 regras” e une `landmark-no-duplicate-banner` e `landmark-no-duplicate-contentinfo` numa família; JSON lista IDs separados. Manter as duas quantidades com denominação precisa.
3. **Performance:** a linha CPU 4× “Semestre 'todos'” mostra `maxDuracaoEvento=72` ms. Texto narrativo “máximo 64” diverge. Não fazer média com scores Lighthouse; evento máximo não é INP. INP de campo p75 não existe nesta amostra.
4. **Jornadas:** G usa “16 perdas após ativação” (6 aluno/10 servidor), mas o campo `perdasDeFoco` agregado soma 28 porque não reflete necessariamente a mesma definição operacional. A conclusão estrutural permanece válida, pois K05/K17/JS-07 e o controlador dão reproduções concretas. Recalcular com critério formal antes de publicar indicador.
5. **Axe “incomplete” ≠ violação confirmada:** `aria-prohibited-attr` no progresso (138 nós) foi classificado como incompleto em report, exigindo inspeção manual da semântica efetiva antes de alegar falha WCAG.
6. **Contraste:** axe reporta 53 execuções atingidas / 567 nós, não 567 defeitos distintos. O par branco/#3b82f6 em texto pequeno da célula de calor resulta ~3,68:1, abaixo de 4,5:1; gradiente precisa verificar ponto de leitura local, não somente extremos.
7. **Tamanho de bundle:** Grok mediu JS ~102,6 kB bruto/~32,7 kB gzip, CSS ~66,6 kB bruto/~12,6 kB gzip por build. Cada portal ainda inclui módulos do outro perfil; no porte atual não foi demonstrado custo de UX relevante.
8. **Dados reais no beta:** snapshot 2027/1 de 52 disciplinas com docentes da planilha; evidência de contagem em bundle publicada pelo Grok em data específica. Esta P0 não rebaixará a questão de governança a “mero dado acadêmico” nem alegará infração legal sem análise institucional. Não reproduzir nomes nos documentos consolidados.
9. **Testes do ChatGPT:** 20 páginas renderizadas em JS isolado, 14 testes iniciais PASS, 1 entrada inválida do harness, reprodução dirigida T13-R para sink em Secretaria. 0 browser, 0 Lighthouse/axe, 0 zoom, 0 leitor. A confirmação por código continua valiosa; preferir evidência de DOM real quando compatível com SHA.

## 4. Falsos positivos, exageros e achados de natureza diferente

| Origem | Prova que existe | Ajuste no parecer P0 |
|---|---|---|
| Grok GUX-010 | ponto decorativo com 1,33:1 e texto de estado ao lado | não obrigar 3:1 se o ponto não transmite informação essencial; ação cosmética opcional |
| Grok GUX-031 | duas telas com truncamento sob espaçamento ampliado | a WCAG 1.4.12 aceita elipse com acesso ao texto completo; a modal pode servir como alternativa, confirmar teclado e informação. Pendente antes de classificar falha |
| Grok GUX-040 | ações simuladas aplicam estado em memória | exigência de confirmação/desfazer de ação real fica para autorização de operação; pode melhorar legibilidade do beta sem caráter de defeito crítico |
| Grok GUX-042 | details persistem abertos após Escape/clique fora | details nativo não é modal nem exige Escape como contrato universal; decidir UX desejada de modo Abas |
| Grok GUX-043 | inicial em Semana desktop, permanece Semana se viewport encolhe | respeitar escolha deliberada do usuário é válido; não exigir autoalternância sem contrato |
| Grok GUX-028 | glow/gradiente em CSS enquanto DS recomenda sobriedade | divergência do produto, não lacuna da norma; solicitar exceção/decisão visual antes de impor mudança |
| Grok GUX-017 | selo global inerte e escondido no mobile | falha de consistência comprovada, mas alerta local da Grade permanece visível; “informação essencial totalmente ocultada” seria excessivo |
| Grok GUX-037 | build publicado do aluno diferente da baseline às 10h35 | ocorrência histórica, sujeita a novo deploy manual; não alegar estado remoto atual sem rechecagem |
| Grok GUX-021/041 | exceção sob catálogo artificial / JS interceptado | caracteriza falha de robustez latente, não defeito de navegação com fixtures atualmente válidas |
| Grok GUX-018/030/038 | code splitting e DOM triplo com perf boa | eficiência potencial, não bloqueador de UX medido |
| ChatGPT GUX-013 | risco de bundle sem build feito | medição Grok resolve parcialmente; risco de escalabilidade futuro, não débito imediato |
| ChatGPT GUX-004/012 | foco/performance previstos por código | foco confirmado em browser; degradação temporal NÃO confirmada |
| ChatGPT GUX-011 | ID artificial gera `<img>` cru em HTML string | confirma sink sob estado sintético; sem vetor externo/execução de script demonstrada |

## 5. Critérios complementares para replicação independente

1. Fazer checkout só em ambiente descartável, SHA congelado; `npm ci` somente após lockfile em etapa autorizada ou `npm install --package-lock=false` para reproduzir o método do Grok sem escrever no projeto.
2. Executar scripts `01`, `02`, `03`, `05`, `10` e `11` de `docs/auditorias/frontend-grok/scripts/` sem depender de API real; guardar JSON com data, navegador, hashes e status.
3. Refazer números de foco distinguindo **load initial BODY** de **focus-loss after an activated control**; reportar separadamente.
4. Medir contraste com cor computada + fonte em ambas variantes e considerar exceções de texto grande/decoração.
5. Comparar status dos Workers por hash de asset a SHA/build e política de divulgação de docentes, com autorização humana de leitura pública apenas.
6. Testar NVDA/Firefox e VoiceOver/Safari se houver ambiente; antes disso GUX-008 continua PROVÁVEL.
7. Para grade ampliada, testar 52/500/5000 registros fictícios e medir input-to-next-paint real, em vez de usar apenas duração de event handler.
8. Testar recuperação de erros mediante fixture synthetic invalid, nunca publicar bundle modificado ou envolver alunos reais.

**Limites desta P0:** leitura e interpretação da prova de terceiros + revisão estática; não foram inventados testes adicionais nem homologação. A robustez do parecer repousa na consistência documental e na rastreabilidade para reexecução por laboratório humano.
