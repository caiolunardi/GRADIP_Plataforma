# P5 — Reconciliação dos 36 grupos CFUX da P0 com a LUX vigente

**Origem:** [matriz cruzada P0, branch diagnóstica](https://github.com/caiolunardi/GRADIP_Plataforma/blob/chatgpt/p0-parecer-consolidado-frontend-ux-20261113/docs/pareceres/frontend-ux-p0/MATRIZ_CRUZADA_CFUX.md). **Importante:** estados P0 (CONFORME/CONFIRMADO/PROVÁVEL etc.) são observações naquela baseline, não estados atuais do produto. A P4 passou na matriz descrita; não há auditoria nova de **cada** CFUX em produto real. `A` = assunto do produto; `B` = receita útil sob norma existente; `C` = candidata a nova cláusula, não ratificada. Um grupo pode ocupar A+B sem se tornar lacuna normativa.

| CFUX | Diagnóstico original resumido | Classe P5 | LUX existente | Receita/caminho | Limite ou evidência corrente |
|---|---|---|---|---|---|
| 001 | Foco perdido após render | A+B | 032/022 | RC-02 | Contratos P1/P4; sem AT individual |
| 002 | Modal sem fundo inerte e trap | A+B | 031/032 | RC-03 | P2 e jornadas P4 automatizadas |
| 003 | SPA sem título/foco | A+B | 032/041 | RC-02 | P1/P4 cobertos em testes dirigidos |
| 004 | Semântica Tabs/Toggle | A+B | 031/042 | RC-04 | P2 testou semântica e teclado |
| 005 | Obrigatoriedade e instruções | A+B | 050/051/054 | RC-05 | Prévia sintética; não valida regra real |
| 006 | Feedback docente transitório | A+B | 051/055 | RC-05/06 | Operação real fora do escopo |
| 007 | Edição suja sem confirmação | A+B | 052 | RC-05 | P2/13 jornadas sintéticas |
| 008 | Live region/toast AT | A+B | 022/036 | RC-06 | P0 `PROVÁVEL`; NVDA não comprovado |
| 009 | Contrastes | A+B | 033 | RC-10/12 | P4 axe corrigiu casos da matriz |
| 010 | Nome acessível do botão | A+B | 031/091 | RC-12 + contrato de botões do produto | P4-F01 nome de card, não universal |
| 011 | Rolagem de tabela por teclado | A+B | 032/063 | RC-07 | P4-F04 scroll da Auditoria |
| 012 | HTML/atributos não escapados | A+B | 080 | RC-01 | Sinks condicionalmente hostis; sem exploração externa comprovada |
| 013 | Primitivos duplicados sem contrato | A+B | 011/020/023/100 | RC-04/12 | P1/P2 criaram contratos específicos |
| 014 | Headers HTTP de segurança | A+B+C01 | 080/083 (parcial) | C01 + RC-09 | Cabeçalhos de entrega HTTP exigem avaliação própria; **não alterados pela P5** |
| 015 | Snapshot docente em beta público | A+B | 082/110 | RC-11 | Responsável autorizou no GRADIP; autorização não se transfere |
| 016 | Selo de fonte desatualizado | A+B | 054/110 | RC-11 | Contratos P2/P3; conferir por rota |
| 017 | Bundle compartilhado/sem uso | A+B | 071 | RC-09/12 | Sem degradação medida; otimização condicionada |
| 018 | Lockfile/versão publicada | A+B | 014/103 | RC-09 | P4 registrou lockfile ausente; não declarar resolvido |
| 019 | IDs fixos no catálogo docente | A+B | 010/011 | RC-08 + validação local de catálogo | Teste de ausência; cenário condicional |
| 020 | Filtro/no-op/linhas inventadas | A+B | 004/093 | RC-08 | P2/P3 testes sintéticos |
| 021 | Pessoa inexistente mostra outra | A+B | 004/093 | RC-08 | P2 valida ID ausente |
| 022 | URLs inválidas e histórico | A+B | 041/044 | RC-02 | Decisão de filtros persistidos continua local |
| 023 | Tema entre duas abas | A+B | 021/022 | RC-10 | Teste P4-S09; contrato de preferência produto |
| 024 | Sidebar/abas e details nativo | A+B | 042/044 | RC-04 | Sem impor Escape de `details` nativo |
| 025 | Navegação móvel descoberta | A+B | 040/041/060 | RC-12 | Aceite UX agrupado; sem teste com usuários registrado |
| 026 | Ícones fallback/favicon | A+B | 021/090 | RC-10 | Regra de identidade do produto |
| 027 | Glow/gradiente decorativos | A | 021/111 | Exceção design | Reclassificado como não falha WCAG por si só |
| 028 | Títulos redundantes | A+B | 090/101 | RC-02 | P3 aborda duplicações, não nova norma |
| 029 | Visões Grade/zoom/texto | A+B | 035/063 | RC-07/12 | Aceite visual agrupado do zoom; texto longo requer caso próprio |
| 030 | Barra de etapas e linha repetível | A+B | 031/041/052 | RC-02/05 | P4 focal/section testes positivos/negativos |
| 031 | Auditoria contexto de tabela | A+B | 031/091 | RC-07 | P4 validou a rolagem; dados são sintéticos |
| 032 | Reduced motion ignorado em scroll | A+B | 003/032 | RC-02 | P4 testa scroll programático |
| 033 | Repaint total e custo Grade | A+B | 070/071 | RC-09/12 | Benchmark é DOM sintético, sem prova de lentidão real |
| 034 | Ato administrativo simulado | A | 053/054 | Gate futuro do produto | Não é defeito atual da prévia sem backend |
| 035 | Erro de render sem recuperação | A+B | 004/093 | RC-08/09 | P1/P2 defesa e regressões sem revelar stack |
| 036 | Cascata CSS e especificidade | A+B | 021/014 | RC-10 | Dívida estrutural, não regressão provada |

**Cobertura:** 36/36 grupos CFUX mapeados; **C explícita apenas em CFUX-014 → C01**. A segunda candidata C02 é prospectiva e não deriva de um achado de biblioteca distribuída comprovado; tratá-la como **B/decisão futura**, não fabricar um trigésimo sétimo CFUX.

## Triagem resumida

- **A com prova localizada de correção ou aceite P1–P4:** 001–005, 007, 009–011, 013, 016, 020–021, 023, 026, 028, 030–032, 035 (profundidade varia por requisito).
- **A com prova condicional/aberta:** 006, 008, 012, 014, 017–019, 022, 024–025, 029, 033, 036; evitar passar de `P0 confirmado` para `resolvido agora` sem reteste específico.
- **A reclassificados como decisão/futuro:** 027 (decoração) e 034 (ato real não implementado). 
- **B orientações transversais:** RC-01–RC-12 documentadas na proposta Context P5; não exigem novo número LUX.
- **C lacuna potencial:** C01 cabeçalhos de segurança para interfaces HTTP, ainda não ratificada; C02 de compatibilidade não tem gatilho interproduto comprovado.

## Regra de uso

O diagnóstico P0 nasceu de baseline antiga e de evidências heterogêneas. A P5 **não atribui “PASS” retroativo** aos CFUX por ter 286 testes verdes no GRADIP. Aceite de novos produtos depende de prova própria e status operacional local.
