# GRADIP — Parecer Consolidado de Engenharia Frontend e UX

**Rodada:** GRADIP-P0-CONSOLIDACAO-UX-20261113 · **estado:** EM REVISÃO HUMANA · **produto analisado:** `4ed21cf52095328140bd15440bcf4f613a2c1de6` · **norma:** `Context@1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c`.

## 1. Veredito executivo

**A arquitetura atual é apropriada para a dimensão do protótipo e contém fundamentos que devem ser preservados, mas não está pronta, como está, para operar uma plataforma institucional com muitos módulos e dados reais.** Não há evidência de que a ausência de React, Vue, Svelte ou TypeScript seja a causa dos problemas. O conjunto de defeitos está concentrado na orquestração de foco, contratos de componentes, semântica de controles, escape HTML por contexto, tratamento de exceções e governança de estados e publicação. A escolha recomendada é **A com disciplina de B**: preservar Vite + JavaScript + CSS, criar componentes/contratos testados e redistribuir responsabilidades de forma incremental, acionando tipagem mais rigorosa ou biblioteca leve somente quando os testes/escala demonstrarem necessidade. A fronteira A/B é de amplitude, não de plataforma.

O front **não está homologado para WCAG 2.2 AA**: o Grok registrou falhas de contraste, nomes acessíveis, foco e controle de diálogos em um navegador Chromium local; a auditoria ChatGPT confirmou, por código e funções isoladas, várias causas comuns. Nem todos os cenários e tecnologias assistivas foram testados. Os relatórios originais estão nos PRs #2 e #3, com IDs não globais. Esta rodada estabelece IDs próprios CFUX.

## 2. O que foi efetivamente confirmado

1. **Baseline e proveniência:** main = `4ed21cf52095328140bd15440bcf4f613a2c1de6`; ambos PRs abertos em rascunho, não integrados; GitHub de cada auditoria contém somente documentação no próprio namespace. Norma LUX 60 IDs ratificados e design system GRADIP consultados sem alteração.
2. **Arquitetura de boa qualidade relativa:** catálogo central de 20 entradas, duas audiências de apresentação e dois builds, roteamento por hash com fallback, temas claros/escuros/sistema, SVGs corretos, escapers em várias famílias, módulos especializados reutilizando o shell. Eventos delegados: dados arquivados registram mesma contagem antes/depois de 20 navegações. `<details><summary>` e skip link são boas escolhas.
3. **Problemas estruturais com prova:** o controlador `src/main.js:32–35` substitui integralmente conteúdo em `innerHTML` e vários handlers não restauram foco. `navigate` (linhas 56–64) não atualiza título por rota nem foca destino. O modal não torna fundo inerte/Tab cíclico. A tabbar `role=tab` não implementa APG. Alguns IDs/métricas entram em strings HTML sem escape; no beta são fixtures locais, não houve demonstração de exploração remota.
4. **Evidência dinâmica adicional relevante do Grok:** axe em 326 combinações de páginas/estados (7 nomes de regra agregados em 6 famílias), 35 ensaios de foco/teclado, 38 zoom, 19 espaçamento e 19 alvos. Havia violações `color-contrast`, `label-content-name-mismatch`, `scrollable-region-focusable`, entre outras. A equipe P0 leu os arquivos JSON brutos, mas não repetiu Playwright/Lighthouse.
5. **Jornadas:** as 22 sequências da seção 9 do mandato têm evidências de 66 passos em 23 execuções (variante mobile extra). Concluída significa **roteiro de demonstração executado**, não ausência de problemas nem operação de backend.
6. **Performance medida:** os 14 Lighthouse arquivados indicam LCP laboratório móvel 1,1–1,2 s e desktop 0,3 s, CLS 0; todos em preview local, com limitação de rede simulada e sem usuários reais. O registro bruto de interação mostra **máximo de 72 ms** no evento selecionando todos os semestres com CPU 4×, contrariando o texto de 64 ms; duração de evento não é INP. Portanto não há razão para trocar stack com base em performance presente.
7. **Fronteira documental sobre dados da Grade:** `grade-2027-1-snapshot.js` contém dados acadêmicos oriundos da planilha fornecida, inclusive nomes de docentes; `Contexto/DECISOES.md` determina beta sem dados reais e `docs/GRADE_HORARIA_PREVIA.md` solicita autorização de divulgação antes da produção. O Grok relata 42 nomes distintos no bundle publicado consultado em 13/11. Isso é uma **divergência de governança** a resolver humanamente, sem pressupor ilegalidade, sigilo ou permissão automática.

## 3. Convergência e divergência das auditorias

| Eixo | ChatGPT #2 | Grok #3 | Juízo consolidado |
|---|---|---|---|
| Foco/roteamento | fonte e hipótese de perda | DOM e teclado registram BODY/título fixo | CONFIRMADO; prioridade alta e transversal |
| Modal | ausência de trap em código | Tab sai do modal, scroll do fundo e landmarks | CONFIRMADO; componente único |
| Abas | 4 role=tab sem painel | APG incompleto, click sem setas | CONFIRMADO; severidade alta para uso assistivo |
| Formulários | required ausente, erro somente toast | navegador vê required/aria-invalid faltando e envio vazio | CONFIRMADO como contrato de prévia; não cobrar validação autoritativa adiada |
| HTML | sink ID da secretaria com fixture | U03/U05 mostram 13 ocorrências em strings de 5 telas | CONFIRMADO como contrato inseguro latente; XSS remoto NÃO DEMONSTRADO |
| Componentes | 35 padrões lógicos | 27 unidades em granularidade distinta | inventários compatíveis; não somar como 62 componentes independentes |
| Desempenho | não medido | 14 lab + 22 eventos + tamanho bundle | ausência de problema de desempenho demonstrado; sem CWV de campo |
| Responsividade | não medida | 7 larguras × 2 temas, zoom 200/400 | resultado positivo na amostra; não prova todas as situações/reflow do futuro backend |
| Segurança HTTP e dados reais | não abordados com ensaio HTTP | HEAD dos betas e contagem de docentes | risco atual de governança/entrega; prova publicada é datada |
| Arquitetura A vs B | favorece B incremental | favorece A com tipagem/contratos de B | substancialmente concordam: preservar stack, consolidar API/foco/estado, sem big-bang |
| Norma LUX | maior ênfase em receitas | propõe novas normas também para achados de produto | primeiro criar receitas; só novas normas realmente ausentes e aprovadas em P5 |

**Sobre autoria/independência:** apesar de serem dois executores, esta P0 não escolhe por fornecedor. O ChatGPT teve uma prova de ID inválida em sua primeira tentativa (T-13) e registrou o erro; Grok U03a demonstrou a mesma fragilidade como hipótese de catálogo futuro. A reprodução específica em Secretaria, T13-R, sustenta sink de escape, não execução XSS. Ambas mantêm rastreabilidade.

## 4. Onde as 44 classificações originais precisam de cautela

**Correções de interpretação**, detalhadas em [VERIFICACAO_EVIDENCIAS.md](VERIFICACAO_EVIDENCIAS.md) e na matriz CFUX:

- **Grok GUX-010:** razão 1,33:1 de ponto decorativo acompanhando texto; não é automaticamente violação WCAG de contraste não textual. Solicitar mudança estética é possível, mas a conclusão normativa foi excessiva.
- **Grok GUX-040:** devolução/marcação no fluxo **explicitamente simuladas** não são decisões administrativas reais irreversíveis. Confirmação/desfazer deverão ser requisitos proporcionais quando as operações forem reais (LUX-053), não blocker atual.
- **Grok GUX-042:** `<details>` nativo não é necessariamente um popup que tenha de fechar por Escape/clique externo. Condição de UX específica a definir; não chamar falha WCAG sem requisito correspondente.
- **Grok GUX-043:** preferência inicial `Semana` em desktop e `Agenda` em mobile é observada; mudar viewport não obriga sobrescrever opção do usuário. Atualização automática só com regra de UX explicitamente escolhida.
- **Grok GUX-031:** o truncamento sob 1.4.12 precisa ser avaliado com a alternativa de revelar o texto. W3C admite elipse quando conteúdo integral permanece acessível no foco/ativação; a ficha da disciplina exibe informação detalhada. Não declarar violação sem verificar o caminho completo.
- **Grok GUX-017:** selo global desatualizado e oculto em mobile, mas a Grade exibe alerta local correto. Isso é inconsistência real, não prova de desaparecimento total da indicação de origem dos dados.
- **Grok GUX-019/037:** sem lockfile há resolução não determinística de dependências; não afirmar que todo build é diferente. Defasagem do Worker aluno é **fotografia datada**, não defeito atual provado agora.
- **Grok GUX-041/021:** falha de render/ID acontece sob perturbação artificial de fixtures. Demonstra robustez insuficiente para dados externos, não defeito em jornada normal do beta.
- **Grok GUX-028/044:** gradientes/glow contrariam receita de identidade GRADIP, mas se foram deliberadamente autorizados precisam ser registrados como variação; 42 seletores redefinidos e 22 `!important` são débitos de governança, não prova de falha visual.
- **ChatGPT GUX-013:** a hipótese de excesso de bundle foi respondida por medição; o resultado atual (~102,6 kB JS minificado, ~32,7 kB gzip) **não** autoriza code splitting imediato.
- **Grok 594:** total é somatório heterogêneo de execuções, passos e verificações, incluindo variantes correlacionadas. Não interpretar como 594 testes independentes de acessibilidade ou de requisitos LUX.
- **Contagem axe:** o arquivo `01-axe-resumo.json` lista 7 IDs de regra, enquanto relatório usa “6 regras” ao agrupar as duas regras de duplicação de landmark. Evitar ambiguidade: registrar 7 IDs / 6 famílias.
- **Erro numérico desempenho:** `04-interacoes-dom.json` contém 72 ms máximo; texto de 64 ms é errata. Isso **não** mede INP, que inclui atraso de entrada, processamento e apresentação do próximo frame.
- **Foco em jornadas:** G do Grok afirma 16 perdas após ativação; a soma literal de `perdasDeFoco` no JSON de 23 execuções é 28 (inclui passos iniciais e variações). A cifra 16 não pode ser obtida diretamente dessa soma sem filtrar categoria/etapa. Para decisão, usar reprodução individual (K05, K07, K17, JS-07 etc.), não soma agregada como prova.

## 5. Risco de adoção institucional e consequências

- **Bloqueadores antes de integração de dados reais:** escape contextual, validação de inputs e dados de fonte, autorização server-side, política de acesso e de exposição pública do snapshot, erro de render/estados, segurança HTTP/CSP compatível e CI/instalação determinística. São gates de integração futura, não implementação nesta P0.
- **Prioridade da UX agora:** foco estável pós-render e pós-rota; modal acessível; Tabs/ToggleGroup com teclado; campos e mensagens/estado vazio; contraste e nome acessível de botões; região rolável acessível; navegação mobile.
- **Não bloquear por estética/performance sem evidência:** pixel polish, ícone fallback, favicon, renderização de três modos, preferência de autoalternância da grade e reorganização CSS total devem vir somente depois de corrigir defeitos de uso que atingem múltiplas páginas.
- **Qualidade positiva a preservar:** design system e marcas, duas audiências no shell, estado em memória coerente com protótipo, mensagens sem falsa gravação, agenda alternativa, não depender de browser runtime externo ou framework desnecessário.

## 6. Arquitetura preferida e limites

Ver [ARQUITETURA_ALVO.md](ARQUITETURA_ALVO.md). **A com B condicional**: 
1. contratos de acessibilidade/estado/segurança como requisitos antes de mudar código;
2. primitivas compartilhadas e testes de contrato, sem exigir React;
3. limites entre `router`, `shell`, `ui-state`, `features/`, `design-system`, `services` com API inexistente tratada como interface futura;
4. nenhuma dependência nova sem avaliação/ADR; JSDoc/checagem estática é opção de baixo custo;
5. promoção de build identificável por SHA e verificação automatizada proporcional;
6. refatorar apenas depois de comparar baseline com testes.

**Critério para C/framework:** somente custo ou falha demonstrada persistente após A/B, como estado complexo em muitos módulos, regressão excessiva de DOM, orçamentos de INP em campo descumpridos ou manutenção incontornável. Não reescrever pela estética ou prestígio tecnológico.

## 7. Parecer e decisão esperada

**Proposição técnica P0:** APTO PARA PLANEJAR P1 COM RESSALVAS; NÃO APTO PARA SER DECLARADO UX/WCAG HOMOLOGADO OU PARA CONECTAR DADOS INSTITUCIONAIS SEM NOVOS CONTROLES. Esta é recomendação técnica, **não aprovação**.

A P0 fica documentalmente entregue com rastreabilidade das 44+17 entradas e matriz de 60 requisitos; aguarda revisão e aceite humano. A P1, se autorizada, deve iniciar pela fundação/teste/contratos e não por migração de framework. O padrão visual específico continua GRADIP; a norma LUX continua universal e imutável nesta rodada.

## 8. Referências verificadas

- [Norma Lunaris DEV LUX](https://github.com/caiolunardi/Context/blob/1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c/lunaris-dev/v1/FRONTEND_UX_STANDARD.md); `METHOD`, `ENGINEERING_BASELINE`, `PROVENANCE`, `LIFECYCLE`.
- [Auditoria Grok + anexos](https://github.com/caiolunardi/GRADIP_Plataforma/tree/559464804937d230a216550b96b17c50a5a942ea/docs/auditorias/frontend-grok); [auditoria ChatGPT](https://github.com/caiolunardi/GRADIP_Plataforma/tree/cbd77113bb57a91a3d90f3999b7371bdc7281021/docs/auditorias/frontend-chatgpt).
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/); [W3C 1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing); [APG modal](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/); [APG tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/); [web.dev INP](https://web.dev/articles/inp); [OWASP XSS Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet/).
