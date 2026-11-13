# Matriz LUX consolidada — 60 requisitos

**Norma ratificada:** `caiolunardi/Context@1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c`, `lunaris-dev/v1/FRONTEND_UX_STANDARD.md`; produto `4ed21cf52095328140bd15440bcf4f613a2c1de6`. Os estados expressam evidência e aplicabilidade, **não certificação WCAG**. A coluna “ChatGPT” da auditoria original é classificação de prova estática, não voto de conformidade.

| Requisito | Nível | Verificação Grok | Resultado Grok | Situação da prova ChatGPT | Julgamento P0 | Justificativa e limite |
|---|---|---|---|---|---|---|
| LUX-001 | OBRIGATÓRIO | INSPEÇÃO | INDETERMINADO | PARCIAL_ESTATICO | INDETERMINADO | Sem testes com usuários; menus por tarefa apenas avaliados em fonte. |
| LUX-002 | OBRIGATÓRIO | TESTADO | NÃO CONFORME | PARCIAL_ESTATICO | NÃO CONFORME NA AMOSTRA | Abas e alternadores têm semânticas divergentes; provar comportamento equivalente por contrato. |
| LUX-003 | OBRIGATÓRIO | INSPEÇÃO | NÃO CONFORME | NAO_EXECUTADO | NÃO CONFORME NA AMOSTRA | Axe/teclado revelam falhas de acesso; não basta foco visível. |
| LUX-004 | OBRIGATÓRIO | TESTADO | NÃO CONFORME | PARCIAL_ESTATICO | NÃO CONFORME NA AMOSTRA | Foco, erro silencioso e estado vazio têm evidência concreta. |
| LUX-005 | RECOMENDADO | INSPEÇÃO | PARCIAL | NAO_EXECUTADO | PARCIAL | Carga cognitiva mobile é inferida por viewport, falta pesquisa com usuários. |
| LUX-006 | OBRIGATÓRIO | INSPEÇÃO | PARCIAL | NAO_EXECUTADO | PARCIAL | Mensagens de beta honestas, algumas afirmações de reuso carecem contrato. |
| LUX-010 | OBRIGATÓRIO | INSPEÇÃO | PARCIAL | ACHADO_ESTATICO | PARCIAL | Separações parcialmente existentes; controlador mistura estado/render/eventos. |
| LUX-011 | OBRIGATÓRIO | INSPEÇÃO | NÃO CONFORME | ACHADO_ESTATICO | NÃO CONFORME NA AMOSTRA | Primitivas não têm API formal nem documentação de estados. |
| LUX-012 | OBRIGATÓRIO | INSPEÇÃO | NÃO CONFORME | ACHADO_ESTATICO | NÃO CONFORME NA AMOSTRA | Duplicação real; preservar especializações justificadas. |
| LUX-013 | OBRIGATÓRIO | INSPEÇÃO | CONFORME | PARCIAL_ESTATICO | CONFORME AMOSTRA | Nenhum framework imposto; alternativa C sem ganho líquido demonstrado. |
| LUX-014 | OBRIGATÓRIO | INSPEÇÃO | PARCIAL | CONDICIONAL_OU_GOVERNANCA | PARCIAL | Reversibilidade e regressão ainda não institucionalizadas. |
| LUX-020 | OBRIGATÓRIO | INSPEÇÃO | NÃO CONFORME | ACHADO_ESTATICO | NÃO CONFORME NA AMOSTRA | 0 contratos completos no produto; inventários usam granularidades 27 e 35. |
| LUX-021 | OBRIGATÓRIO | TESTADO | PARCIAL | PARCIAL_ESTATICO | PARCIAL | Tema central fiel; overrides, cores literais e variações visuais exigem governança. |
| LUX-022 | OBRIGATÓRIO | TESTADO | PARCIAL | ACHADO_ESTATICO | PARCIAL | Estados implementados variam; loading server N/A na prévia. |
| LUX-023 | OBRIGATÓRIO | INSPEÇÃO | NÃO CONFORME | ACHADO_ESTATICO | NÃO CONFORME NA AMOSTRA | Inventário hoje é das auditorias, não processo instalado no produto. |
| LUX-030 | OBRIGATÓRIO | TESTADO (automático + teclado) | NÃO CONFORME | ACHADO_ESTATICO | NÃO CONFORME NA AMOSTRA | WCAG AA não homologada; falhas graves na amostra executada. |
| LUX-031 | OBRIGATÓRIO | TESTADO | NÃO CONFORME | ACHADO_ESTATICO | NÃO CONFORME NA AMOSTRA | Semântica tab/modal e nomes acessíveis falhos. |
| LUX-032 | OBRIGATÓRIO | TESTADO | NÃO CONFORME | ACHADO_ESTATICO | NÃO CONFORME NA AMOSTRA | Roteiro keyboard confirma perda de foco em render e modal. |
| LUX-033 | OBRIGATÓRIO | TESTADO | NÃO CONFORME | NAO_EXECUTADO | NÃO CONFORME NA AMOSTRA | Contraste de texto falha em pares reais; ponto decorativo 1,33 não é falha por si. |
| LUX-034 | OBRIGATÓRIO | TESTADO | CONFORME (amostra) | NAO_EXECUTADO | CONFORME AMOSTRA | Alvos WCAG 2.2 24x24 com exceções satisfeitos na amostra Chromium. |
| LUX-035 | OBRIGATÓRIO | TESTADO | PARCIAL | NAO_EXECUTADO | PARCIAL - TEXTO ESPAÇADO PENDENTE | Reflow positivo; confirmar corte sob espaçamento e alternativas no modal. |
| LUX-036 | OBRIGATÓRIO | TESTADO | PARCIAL | NAO_EXECUTADO | PARCIAL - SEM LEITOR DE TELA | Automático/teclado executados, não houve leitores de tela/dispositivos reais. |
| LUX-040 | OBRIGATÓRIO | INSPEÇÃO | PARCIAL | PARCIAL_ESTATICO | PARCIAL | Nomenclatura de aluno/servidor e IA do menu precisam orientação. |
| LUX-041 | OBRIGATÓRIO | TESTADO | NÃO CONFORME | ACHADO_ESTATICO | NÃO CONFORME NA AMOSTRA | Título fixo e item ativo ocultável justificam correção. |
| LUX-042 | OBRIGATÓRIO | TESTADO | NÃO CONFORME | ACHADO_ESTATICO | NÃO CONFORME TABS; DETAILS RECLASSIFICADO | Tabs incompletas; details nativo sem Escape não constitui falha por si. |
| LUX-043 | RECOMENDADO | TESTADO | PARCIAL | PARCIAL_ESTATICO | PARCIAL | Grupos nativos fecham os outros; divulgação progressiva precisa teste de usuário. |
| LUX-044 | CONDICIONAL | TESTADO | PARCIAL | CONDICIONAL_OU_GOVERNANCA | PARCIAL | Modo alternativo existe; estado acessível e comportamento details dependem de contrato. |
| LUX-050 | OBRIGATÓRIO | TESTADO | NÃO CONFORME | ACHADO_ESTATICO | NÃO CONFORME NA AMOSTRA | Asteriscos sem required/explicação nos forms fictícios. |
| LUX-051 | OBRIGATÓRIO | TESTADO | NÃO CONFORME | ACHADO_ESTATICO | NÃO CONFORME NA AMOSTRA | Erros do docente exibidos apenas em toast transitório. |
| LUX-052 | OBRIGATÓRIO | TESTADO | NÃO CONFORME | ACHADO_ESTATICO | NÃO CONFORME NA AMOSTRA | Entrada não submetida perdida ao navegar; evitar storage de PII. |
| LUX-053 | CONDICIONAL | TESTADO (parcial) | PARCIAL | CONDICIONAL_OU_GOVERNANCA | CONDICIONAL - REGRAS REAIS FUTURAS | Limpeza na prévia pode melhorar; confirmação administrativa real depende do backend. |
| LUX-054 | OBRIGATÓRIO | TESTADO | PARCIAL | ACHADO_ESTATICO | PARCIAL | Mensagens afirmam sem gravação, selo de fonte de dados é inconsistente. |
| LUX-055 | CONDICIONAL | TESTADO | NÃO CONFORME (UI) | CONDICIONAL_OU_GOVERNANCA | N/A OPERAÇÃO CRÍTICA; FUTURO | Duplo clique demo não é operação crítica; idempotência é requisito futuro de backend. |
| LUX-060 | OBRIGATÓRIO | TESTADO | CONFORME (amostra) | NAO_EXECUTADO | CONFORME AMOSTRA | 0 overflow em amostras 320–1440/zoom; não homologar todo futuro conteúdo. |
| LUX-061 | RECOMENDADO | TESTADO | PARCIAL | NAO_EXECUTADO | PARCIAL | Sete larguras testadas; orientação real e textos longos não. |
| LUX-062 | OBRIGATÓRIO | TESTADO | NÃO CONFORME | NAO_EXECUTADO | PARCIAL - ALERTA LOCAL EXISTE | Selo global some, mas a grade mantém aviso local de não oficial. |
| LUX-063 | CONDICIONAL | TESTADO | PARCIAL | NAO_EXECUTADO | PARCIAL - ACESSIBILIDADE | Grade tem estratégia de scroll/agenda; tabelas sem teclado em casos axe. |
| LUX-070 | RECOMENDADO | TESTADO (laboratório) | CONFORME em laboratório | ACHADO_ESTATICO | BOM EM LAB - CAMPO PENDENTE | LCP laboratório bom, CLS 0; 72ms é duração de evento, não INP de campo. |
| LUX-071 | OBRIGATÓRIO | TESTADO | PARCIAL | ACHADO_ESTATICO | SEM DEGRADAÇÃO MEDIDA | DOM triplo e imports estáticos sem lentidão medida; não exigir code splitting agora. |
| LUX-072 | OBRIGATÓRIO | N/A | — | PARCIAL_ESTATICO | N/A NA PRÉVIA | Sem rede ou processamento assíncrono, feedback real será exigido quando houver API. |
| LUX-073 | OBRIGATÓRIO | INSPEÇÃO | PARCIAL | NAO_EXECUTADO | PARCIAL | Relatório separa laboratório e campo; instrumentação de produção ainda não existe. |
| LUX-080 | OBRIGATÓRIO | TESTADO | NÃO CONFORME (contrato) | ACHADO_ESTATICO | SINK CONFIRMADO - VETOR EXTERNO NÃO PROVADO | 13 ocorrências sintéticas de HTML cru; sem vetor hostil no beta demonstrado. |
| LUX-081 | OBRIGATÓRIO | N/A | — | CONDICIONAL_OU_GOVERNANCA | FUTURO BACKEND | Filtros visuais não são autorização; validação server será obrigatória com backend. |
| LUX-082 | OBRIGATÓRIO | TESTADO | PARCIAL | ACHADO_ESTATICO | DECISÃO DE GOVERNANÇA PENDENTE | Storage sem PII, mas nomes docentes no snapshot de beta dependem decisão humana. |
| LUX-083 | OBRIGATÓRIO | TESTADO | CONFORME (amostra) | PARCIAL_ESTATICO | CONFORME AMOSTRA | Sem segredos aparentes, header erro futuro deve sanitizar detalhes. |
| LUX-090 | OBRIGATÓRIO | INSPEÇÃO | PARCIAL | PARCIAL_ESTATICO | PARCIAL | Títulos redundantes e microcopy podem ser revistos por público. |
| LUX-091 | OBRIGATÓRIO | TESTADO | NÃO CONFORME | PARCIAL_ESTATICO | NÃO CONFORME NA AMOSTRA | Botões 'Detalhar' duplicados e nomes acessíveis errados. |
| LUX-092 | CONDICIONAL | TESTADO | CONFORME (amostra) | CONDICIONAL_OU_GOVERNANCA | CONFORME AMOSTRA | Ajuda existe, necessidade de uso verificada só por código/DOM. |
| LUX-093 | OBRIGATÓRIO | TESTADO | NÃO CONFORME | ACHADO_ESTATICO | NÃO CONFORME NA AMOSTRA | Falsos vazios e filtro sem resposta, erro de render latente. |
| LUX-100 | OBRIGATÓRIO | INSPEÇÃO | NÃO CONFORME | ACHADO_ESTATICO | NÃO CONFORME NA AMOSTRA | Nenhum teste de componente no repositório original, auditorias fora da main. |
| LUX-101 | OBRIGATÓRIO | TESTADO | — (aplicado) | ACHADO_ESTATICO | PROCEDIMENTO AUDITORIA, NÃO ACEITE | Auditoria de composição ocorreu, não equivale a qualidade do produto aprovada. |
| LUX-102 | OBRIGATÓRIO | TESTADO | — (aplicado) | ACHADO_ESTATICO | JORNADAS DEMO, NÃO HOMOLOGAÇÃO | Jornadas de preview executadas em Chromium; não é homologação funcional. |
| LUX-103 | OBRIGATÓRIO | INSPEÇÃO | PARCIAL | NAO_EXECUTADO | PARCIAL | SHA do relatório existe; SHA de Worker publicado precisa governança. |
| LUX-104 | OBRIGATÓRIO | INSPEÇÃO | NÃO CONFORME | NAO_EXECUTADO | NÃO CONFORME NA AMOSTRA | Testes originais não instalados como CI; matriz de risco futura. |
| LUX-105 | RECOMENDADO/CONDICIONAL | NÃO TESTADO | INDETERMINADO | NAO_EXECUTADO | NÃO EXECUTADO | Não houve usuários representativos, leitores de tela também faltam. |
| LUX-110 | OBRIGATÓRIO | TESTADO | PARCIAL | CONDICIONAL_OU_GOVERNANCA | PARCIAL | Prévia identificada, origem do dado real é confusa em algumas rotas. |
| LUX-111 | OBRIGATÓRIO | INSPEÇÃO | NÃO CONFORME | CONDICIONAL_OU_GOVERNANCA | EXCEÇÃO VISUAL A DECIDIR | Exceção visual para gradientes depende decisão humana, não falha automática. |
| LUX-112 | OBRIGATÓRIO | — | aplicado | PARCIAL_ESTATICO | REQUISITO PROCEDIMENTAL | Severidade é proposta humana; classificação Grok P0 reavaliada. |
| LUX-113 | OBRIGATÓRIO | — | aplicado | CONDICIONAL_OU_GOVERNANCA | REQUISITO PROCEDIMENTAL | Duas auditorias autônomas + parecer não substituem aceite humano. |
| LUX-114 | OBRIGATÓRIO | — | aplicado | CONDICIONAL_OU_GOVERNANCA | REQUISITO PROCEDIMENTAL | Norma ratificada não alterada; propostas para P5. |

## Interpretação e metodologia

- 60/60 IDs lidos na norma e em ambos os relatórios, com teste de integridade de presença.
- A classificação Grok original soma 24 NÃO CONFORME, 21 PARCIAL, 6 CONFORME amostra, 2 INDETERMINADO, 2 N/A e 5 aplicados; a P0 **não herda automaticamente** essas contagens, pois elas misturam requisitos do produto, do método e operações adiada.
- Os fatos com maior suporte de execução são `LUX-031/032/033/050/051/060/063/080` (com ressalvas de escopo). Os requisitos procedimentais `LUX-101/102/112/113/114` não são pontuação de UX. Os de backend `LUX-055/072/081` devem entrar como contratos futuros sem condenar a prévia.
- `LUX-035`: zoom 200/400 sem overflow de página no recorte, mas as reticências sob espaçamento de texto exigem confirmar se dados completos estão na ficha: [W3C SC 1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing) admite texto abreviado com mecanismo de revelar.
- `LUX-070`: proxy de duração de event handler de 72 ms ≠ INP, pois INP inclui atraso anterior e apresentação do próximo frame; sem RUM/CrUX não há p75 de campo. [web.dev INP](https://web.dev/articles/inp).
- `LUX-033`: ponto gráfico decorativo com legenda adjacente não requer automaticamente 3:1; contrastes de texto significativo <4,5:1 são problemas concretos.
- `LUX-062`: o chip global some em mobile, mas o alerta da própria Grade permanece informativo. É correção de consistência, não omissão integral de origem.
- `LUX-080`: confirmação é do ponto de interpolação de string sob fixture sintético, sem alegação de XSS remoto.
- `LUX-110/111/114`: tratamento explícito de protótipo, exceção e decisão humana não é autorização de mudança metodológica.

## Próxima verificação de cobertura (não executada em P0)

A. Repetir axe/Playwright em checkout baseline (Chromium) e em Firefox/Safari quando disponíveis.
B. NVDA/VoiceOver para foco modal, anúncios de status e tabela navegável.
C. Dispositivos reais e orientação/teclas; zoom e espaçamento com conteúdo longo.
D. Teste com usuários representativos, desde que institucionalmente permitido e com cenário sintético.
E. Revalidar contraste computado/gradientes, auditoria de dados reais no beta e SHA de Worker.
F. Somente depois de implementação autorizada, correlacionar CWV de campo e backend funcional.

**Não alterar a norma LUX na P0.**
