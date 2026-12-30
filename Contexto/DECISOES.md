# Decisões — GRADIP Plataforma

## D-001 — Repositório independente e privado (11/11/2026)
Evitar misturar este laboratório com aplicativos Apps Script de produção.

## D-002 — Fluxo leve na main (11/11/2026)
Sem PR, CI, suíte obrigatória ou gates pesados. Apenas registros de contexto úteis. Sem dados reais, credenciais ou gravações institucionais neste beta.

## D-003 — Interface antes do banco (11/11/2026)
Primeiro validar identidade visual e UX; depois planejar núcleo relacional beta com dados fictícios.

## D-004 — Apps Script pode permanecer auxiliar (11/11/2026)
E-mail, documentos, emissão e auditorias dependentes do Workspace são candidatos a tarefas assíncronas no Google. O navegador da Cloudflare não chama `google.script.run` diretamente.

## D-005 — Google Sites como portal candidato (11/11/2026)
Não supor que iframe com login funciona. Link externo é alternativa. Nenhum Google Sites criado nesta rodada.

## D-006 — Stack visual provisória (11/11/2026)
Vite + JavaScript e CSS puros, sem framework ou CI. Reavaliar TypeScript/React quando a complexidade funcional justificar.

## D-007 — Centralizar a casca visual (11/11/2026)
Tema, logos, menus, cabeçalhos, ajuda e componentes comuns são carregados uma vez e reutilizados em todas as telas. Não copiar HTML independente por módulo.

## D-008 — Reutilizar fontes do design system legado (11/11/2026)
Preferência de tema e tokens originais de `shared/GradipTema.html`, SVGs de `assets/`, e conceitos da diretriz UX. Permitir adaptar layout, mas preservar geometria das marcas e semântica dos estados.

## D-009 — Prévia abrangente, sem equivalência funcional (11/11/2026)
Adaptar visualmente entradas principais dos formulários e gerenciadores, com dados fictícios; não portar algoritmos, validadores, scripts de servidor ou rotinas de Drive nesta rodada.

## D-010 — Separação de alunos e servidores (11/11/2026)
Manter dois painéis, com menus distintos para cada público. Compartilhar exclusivamente infraestrutura visual e componentes. A seleção do beta não confere permissão: o futuro Worker deverá validar papel e operação no servidor.

## D-011 — Fidelidade ao design system GAS (11/11/2026)
A plataforma centralizada deve parecer uma evolução dos aplicativos Apps Script, e não um produto visual desconectado. Priorizar as marcas originais IPUSP/USP, cores e tokens `#00509D`, navegação com superfícies claras/escuras, tipografia sóbria e Lucide do repositório original. Usar uma única camada de CSS de adaptação e biblioteca central de ícones, sem voltar a duplicar assets por formulário.

## D-012 — Dois portais publicados separadamente (12/11/2026)
Fornecer URLs públicas distintas para Aluno e Servidores sem replicar repositórios ou CSS. Usar dois Workers de assets estáticos e builds Vite independentes por modo, com o laboratório existente preservado. Uma única `main`, ações `deploy:aluno` e `deploy:servidores`. O modo de exibição não é autorização: login Google, identificação de vínculo e permissões por recurso/ação no backend são pré-requisitos para operações com dados institucionais.

## D-013 — Autenticação futura: Google + lista de acesso no D1 (12/11/2026)
Decisão do responsável: não implementar autenticação na etapa atual de protótipo sem operações reais. Quando o Portal dos Servidores passar a oferecer funcionalidades com dados institucionais, usar login Google (OAuth/OIDC), com validação da identidade no backend e consulta a cadastros de e-mails autorizados no banco D1. Permissões devem ser verificadas pelo backend por perfil/recurso/operação, não apenas pela apresentação do menu. Sem senhas próprias. A plataforma deve prever revogação de acesso e conferência de identidade validada, sem confiar em um e-mail recebido do navegador. Esta decisão não autoriza dados reais no beta público e não altera sistemas produtivos.

## D-014 — Reaproveitar URL existente para alunos (12/11/2026)
**Substitui parcialmente D-012** quanto à quantidade e aos nomes dos Workers publicados: não criar terceiro Worker. Usar `gradip-plataforma-beta` (URL já publicada e testada) como Portal do Aluno, com build `--mode aluno`, e criar somente `gradip-servidores-beta` para o Portal dos Servidores, com build `--mode servidores`. Configuração canônica do aluno em `wrangler.jsonc`; do servidor em `wrangler.servidores.jsonc`. Manter único repositório/código e menu de público fixo em cada publicação. A autenticação continua diferida conforme D-013.

## D-015 — Estratégia Git por risco (13/11/2026)
**Confirmada pelo responsável:** prévias visuais e frontend estático seguem com commits diretos na `main`, verificações proporcionais e deploy manual. Banco, migrations, autenticação, autorização, APIs, integrações e dados reais exigem branch/PR, auditoria e aceite humano antes de integrar. Acesso técnico não é autorização para operação remota.

## D-016 — D1 Free como referência de arquitetura, não homologação (13/11/2026)
**Manifestação do responsável ao Claude:** concluir proposta em D1 Free e registrar comparativo Supabase/PostgreSQL. Risco Workers Free 10 ms CPU, cotas e transações a **medir no P1**. Livre/gratuito versus pago permanece **DP-16**, sem contratação, criação de banco ou migração autorizadas. Revisão independente P0 obrigatória antes de infraestrutura.

## D-017 — Adoção metodológica da Norma Frontend/UX (13/11/2026)
**Ratificação expressa** da norma [LUX no Lunaris DEV](https://github.com/caiolunardi/Context/blob/main/lunaris-dev/v1/FRONTEND_UX_STANDARD.md), DEC-003. Ordem deliberada: regras de construção e contratos → auditoria de componentes reutilizáveis → auditoria das páginas → auditoria das jornadas. Sem implantação obrigatória de framework, sem reescrita imediata nem certificação retroativa do frontend GRADIP.

## D-018 — Autorização humana para P1 Frontend/UX (13/11/2026)

Após a entrega do parecer consolidado P0 (PR #4, em rascunho), o responsável afirmou: “Podemos prosseguir para P1”. Escopo aprovado: **fundação da arquitetura frontend** com Vite/JS/CSS preservados, contratos de componentes, renderização segura, foco, estado, navegação, tratamentos de UI, testes e governança. Usar branch/PR próprios, preservar os dois portais e não iniciar P2/P3, backend, banco, migrar framework ou alterar a norma ratificada sem nova decisão. **Permissão para trabalhar não é autorização para merge/deploy.** 

## D-019 — Manutenção dos dados docentes da prévia durante P1 (13/11/2026)

O responsável informou que os dados de docentes presentes na Grade 2027/1 já são públicos na internet e não considera necessária a remoção, aprovando continuidade de P1 sem alterações nesse conteúdo. O repositório privado do GitHub e os endereços públicos dos Workers são superfícies distintas. **Nenhum arquivo de snapshot da Grade foi alterado nesta P1.** A natureza não oficial do cenário de 2027/1 continua explicitada no frontend e na documentação.

## D-020 — Merge P1 e autorização de deploy dos dois portais beta (13/11/2026)

O responsável autorizou expressamente o merge da P1 e o deploy dos sites. O PR #5 foi integrado à `main`, commit de merge `eb9b2e375a3bcb2a1f26c2e20aa9224b49995cad`, confirmado pelo GitHub (`merged=true`). **Deploy ainda não executado** pelo agente, que não dispõe de acesso à conta Cloudflare. Publicação deverá ocorrer pela máquina autenticada com Wrangler nos dois Workers existentes: `gradip-plataforma-beta` (Aluno) e `gradip-servidores-beta` (Servidores). O responsável deve conferir ambos os URLs e compartilhar as saídas para registrar estado final. Não autoriza banco, API, migração de tecnologia ou P2 automaticamente.

## D-021 — Publicação confirmada da P1 e autorização de implementar P2 (13/11/2026)

Depois do merge do PR #5 o responsável executou os comandos de deploy e apresentou logs PowerShell de sucesso. Versões Cloudflare informadas: gradip-plataforma-beta 3945cf72-4a1f-4ae7-bd97-1144044096f4 (Aluno), gradip-servidores-beta 3c1188a5-8af6-48b7-8ddb-ea9c411dcd50 (Servidores).

Na mensagem seguinte, o responsável autorizou “podemos ir para P2”, permitindo implementar e revisar os componentes UX de acordo com P0/LUX. A P2 é limitada a frontend, teste e documentação, em branch/PR próprios. **Não autoriza automaticamente merge ou publicação de P2**, arquitetura de banco, migrações, reforma da metodologia Context ou mudança do snapshot acadêmico.

## D-022 — Merge P2 aprovado e deploy dos Workers autorizado (13/11/2026)

O responsável informou que seus testes da P2 estavam “tudo perfeito” e **autorizou merge e deploy**. PR #6 foi efetivamente integrado à `main` com SHA `80018b64e2d86b6b44f14e40468ddbe25b426da7`, confirmação GitHub `merged=true`. **A publicação dos Workers ainda não ocorreu nesta sessão**, pois a conta Cloudflare está acessível somente pela estação autenticada com Wrangler, não por ferramenta conectada nesta conversa. Registrar os dois deploys separadamente após execução humana. Essa autorização não abrange P3, schema de banco, autenticação nem Apps Script.

## D-024 — Mandato de adequação das páginas P3 (13/11/2026)

O responsável autorizou prosseguir para a P3 após a P2 ter sido publicada nos dois Workers. P3 é uma revisão de hierarquia/conteúdo, buscas em datasets demonstrativos e responsividade, em branch/PR separados, sem reescrever arquitetura ou dados acadêmicos. A P3 não deve alterar algoritmos, banco, Cloudflare, Apps Scripts, norma universal do Context, nem fazer merge/deploy sem nova aprovação. A identidade visual atual (glow/gradientes da Grade/Auditoria) permanece intacta até decisão específica, e nenhuma otimização de bundles/repaint será feita sem benchmark.

## D-025 — Implementação proposta do Design System V3 na P3.5 (13/11/2026)

**Origem da autoridade:** responsável autorizou P3.5 após relatar a P3 testada em localhost nos dois portais, exigindo reforma visual caprichada. Este é o mandato para implementar proposta e colher prova/aceite, não para merge/deploy.

**Direção:** GRADIP V3 "Clareza Institucional" como **design system local**, preservando logos USP/IPUSP, `--gradip-*`, temas Sistema/Claro/Escuro e contratos JS de P1–P3. Quatro folhas V3 aditivas e um atributo opt-in no shell, com arquétipos por tarefa e laboratório isolado para revisão humana; sem nova dependência.

**Trade-off:** evita uma reescrita simultânea da cascata histórica; oferece rollback visual simples, mas não encerra a dívida de CSS sem screenshot e prova. Efeitos decorativos mais fortes são reduzidos na proposta V3 nos módulos administrativos; categorias semânticas da Grade permanecem.

**Governança:** PR P3.5 deve iniciar sobre a branch P3 (#7), ainda não mergeada. P3 → P3.5 exige ordem explícita e autorizações de integração/publicação. Sem edição do método LUX no Context, de backend ou do banco. Ver `docs/frontend-p35/ADR_V3.md` e `GATES_QA_E_ROLLBACK.md`.

## D-026 — Consolidação aprovada da P3 e P3.5 na main, sem deploy (13/11/2026)

O responsável aprovou expressamente a consolidação após relatar êxito visual e responsivo do GRADIP V3 em localhost. A integração ocorreu em ordem: PR #7 P3 → `main@ffa92d26eaf142c3833f9412894afd082ab16942` e depois PR #8 P3.5 (retargeteado para a main) → `main@c2637c7028b90c4244a99cf9a4c7d866de4c6347`, ambos confirmados pelo GitHub como `merged=true`.

O mandato autoriza **merge**, não deploy. O V3 está **versionado na main mas não foi publicado**. O aceite estético do responsável não substitui a execução de `npm test` (68 declarados), três builds, avaliação P4, captura de versões Cloudflare e smoke pós-deploy. A P2 continua última versão pública documentada. Preservar histórico dos dois PRs, contratos de P1/P2, algoritmos da Grade e independência do projeto do banco.

## D-027 — Subdomínio GRADIP institucional obrigatório (13/11/2026)

O responsável determinou expressamente a permanência de **`gradip-usp.workers.dev`** como subdomínio institucional dos dois Workers GRADIP. `conta-pessoal-omitida.workers.dev` não é aceitável como URL institucional da plataforma, embora os deploys V3 nessa conta tenham sido tecnicamente bem-sucedidos.

A correção é **operacional de conta Cloudflare**, não rollback de código P3/P3.5 nem renomeação de Worker. Os JSONC não incluem `account_id`; confirmar a conta correta no Wrangler e dashboard, publicar os dois builds nela, preservar os endereços anteriores e registrar novos Version IDs. Proibir alteração global do subdomínio de outra conta ou exclusão de Workers sem autorização explícita. A possível limpeza da conta de destino incorreto é etapa posterior, separada.

## D-028 — GRADIP V3 entregue nos dois Workers institucionais (13/11/2026)

Decisão D-027 atendida operacionalmente após o responsável trocar a autenticação Wrangler para `gradip@usp.br` e selecionar explicitamente `CLOUDFLARE_ACCOUNT_ID=<id da conta omitido>` no PowerShell. V3 Aluno `4d07ceee-f550-4865-8e2c-a1a1dc64e7cf` e Servidores `3223561d-b114-43ac-bf82-78ccd931852c`, ambos em `*.gradip-usp.workers.dev` segundo logs Wrangler 4.162.0. O Aluno teve duas publicações sucessivas; a segunda é vigente. Variável de sessão removida ao final.

Esta decisão encerra **o problema de seleção da conta e endereço de deploy**, mas não certifica smoke público ou WCAG. A existência de Workers duplicados na conta Lunaris será tratada depois, mediante autorização. Proteger futuros deploys contra troca de conta permanece melhoria recomendada.

## D-029 — P4 separa infraestrutura de provas de homologação efetiva (13/11/2026)

**Mandato humano:** “Pode prosseguir para P4”, após V3 validada visualmente nos dois portais de domínio institucional.

**Estratégia:** branch/PR P4 com correções de regressão concretas e harness Playwright + axe para 19 rotas × 7 viewports × 2 temas, com jornadas/benchmark sintético em localhost. Versionar ferramentas de teste como devDependencies fixas, nunca dependência de runtime. Não criar GitHub Actions neste momento devido à gestão de cota; não introduzir CI/merge/deploy automático.

**Fronteiras e aceite:** os 12 testes isolados V8 não bastam para dar PASS no browser. A P4 só poderá ser declarada homologada após execução no checkout real, triagem de violações WCAG 2.2 A/AA detectáveis, roteiro manual e aceite humano, com limitações registradas. Sem mudança acadêmica, backend/DB, snapshot 2027/1, domínio `gradip-usp.workers.dev` ou norma LUX. CFUX-015 requer decisão de divulgação institucional independente. Não antecipar P5.

## D-030 — P4: corrigir causas raiz sem suprimir axe ou refazer V3 (13/11/2026)

Após executar **280 testes Playwright**, responsável compartilhou logs comprovando **213 PASS / 67 FAIL**, além de **80/80 Node, 3/3 Vite, 13/13 smoke PASS**. As falhas concentram-se em quatro padrões, relacionados à Grade, Auditoria e workflow colaborativo, classificados como acessibilidade/reflow, sem erro de backend.

**Decisão de engenharia:** tratar causas raiz em CSS de correção escopada pós-V3 e markup sem nome acessível que contradiz texto visível, preservar paleta/tokens/algoritmos/dados originais. **Proibido desativar regras axe, marcar violações como exceção ou alterar o teste para forçar PASS.** Adicionar regressão específica `@fix` e 5 contratos Node. Novos totais esperados 85 Node e 285 browser. Sem merge, release ou Cloudflare até reteste e aceite humano. A prova parcial automatizada não encerra zoom 200/400, leitores de tela nem CFUX-015.

## D-031 — P4: corrigir largura intrínseca do grid, não esconder overflow (13/11/2026)

O reteste no Chromium comprovou **85/85 Node** e **4/5 regressões direcionadas**, com falha persistente da Auditoria: 317px de overflow global a 320px/light. Decisão: preservar a tabela `min-width:670px` para leitura bidimensional; alterar `grid-template-columns:1fr` do layout de coluna única para `minmax(0,1fr)` no escopo da Auditoria/tema V3, garantindo que a rolagem continue **dentro de `.aud-table-wrap`**. Nunca resolver por `overflow:hidden` no documento, corte de coluna ou supressão do teste axe. Ampliar F04 para dois estados de viewport/tema e incluir anexo de diagnóstico quando falhar. Alteração CSS estritamente local, sem Worker, backend, dados ou regra acadêmica. Ainda depende de reteste humano e não autoriza merge.

## D-032 — P4 F04: exigir diagnóstico de DOM antes de nova alteração CSS (13/11/2026)

O usuário executou `npm test` na revisão `4452c63`: 85/85 PASS, e `npm run test:p4:fix`: **F01/F02/F03/F05 PASS, F04 FAIL**, com 317px de overflow no viewport de 320px/light. A substituição de `1fr` por `minmax(0,1fr)` **não alterou o resultado**, portanto a hipótese CSS anterior não ficou comprovada. **Decisão:** não acrescentar outra correção por inferência; obter primeiro o anexo JSON gerado pelo próprio F04 (`auditoria-overflow-320-light*.json`) e fundamentar o seletor responsável em medições reais de DOM. Manter as demais remediações e o V3 intactos; não mergear/deployar.

## D-033 — P4-F04: isolar a tabela como região de layout/pintura após evidência diferencial (13/11/2026)

A prova diferencial do Chromium confirmou que ocultar `.aud-table-wrap` ou a `.aud-table` reduz `html.scrollWidth` de 637px para 320px; ocultar o menu horizontal ou outros componentes tem efeito zero. Portanto, a origem do excesso é a contribuição da tabela ao scrollWidth global, mesmo com wrapper de `overflow-x:auto`. **Decisão:** adicionar `contain:layout paint` ao próprio wrapper V3, preservando a leitura horizontal interna e sem usar `overflow-x:hidden` no documento. Estender F04 para testar também `window.scrollX` e manter assertivas de largura do documento, scroll interno e axe. O resultado do navegador após a alteração ainda é pendente, portanto não homologar a P4 nem fazer merge/deploy.

## D-034 — F04 corrigido e aprovado no Chromium; P4 global permanece aberta (13/11/2026)

A prova diferencial localizara o excesso de `html.scrollWidth` na tabela da Auditoria, não na barra de navegação. Após aplicar `contain:layout paint` somente em `.aud-table-wrap` preservando `overflow-x:auto`, responsável atualizou para `6ed253e` e executou `npm test` (**85/85 PASS**) e o Playwright F04 (**1/1 PASS** para verificações de 320px/light e 480px/dark, scroll global/local e axe). **Decisão:** aceitar a remediação F04 no escopo testado, sem antecipar aceite P4 ou publicação. Rodar 5 fixes, três builds e 285 testes completos e relatório; manter revisão assistiva manual e governança institucional independentes. Nenhum merge/deploy autorizado.

## D-035 — P4: correção restrita a texto de tipos e chips no fluxo colaborativo (13/11/2026)

O responsável executou a bateria completa `test:p4:all` na revisão `6ed253e`, com 285 cenários: **258 PASS, 27 FAIL**; os demais gates `npm test` 85/85, builds 3/3 e `test:p4:fix` 5/5 passaram. Os 27 FAIL são todos `color-contrast` do axe, exclusivamente em **tema claro** das quatro telas do fluxo (`wf-type` em Obrigatória/Eletiva/Livre e `wf-chip-info`). A solução anterior cobria apenas `wf-mini-lesson` e não tratava essas classes.

**Decisão:** corrigir o primeiro plano dessas classes com seletores opt-in do Design System V3 e somente tema claro, sem modificar tokens globais, lógica acadêmica, backgrounds, bordas ou suprimir regras axe. Adicionar contrato P4-RN06 e regressão P4-F06 que executa oito cenários nas quatro telas a 360/1440px. Elevar gate automatizado esperado de **85/285 para 86/286**, mantendo matrizes de 266 combinações. Testes de browser ainda não executados sobre a nova alteração. PR draft sem merge/deploy e gates manuais preservados.

## D-036 — P4: gate automático aprovado 286/286, aceite manual separado (14/11/2026)

O responsável executou os comandos de verificação na branch PR #9 `d5465e3`: **86/86 Node**, **3/3 builds Vite (45 módulos cada)**, **F06 1/1**, **6/6 regressões `@fix`**, **286/286 Chromium/axe** e gerou resumo local `reports/p4/RESUMO.md` com 0 pendências. A matriz completa incluiu 266 combinações das 19 rotas em sete larguras e dois temas, mais 13 jornadas, seis verificações corretivas e um benchmark sintético. O contraste do fluxo light, overflow da Auditoria e nomes acessíveis da Grade estão aprovados na prova automatizada.

**Decisão:** classificar a P4 como **AUTOMATIZADA APROVADA / INTEGRAL CONDICIONADA**, sem confundir axe sem falhas com certificação WCAG. Manter obrigatórios zoom real 200/400, leitura por tecnologia assistiva, navegação por teclado físico, QA visual e governança CFUX-015. PR #9 continua draft; não integrar ou publicar na Cloudflare institucional antes do aceite explícito. Não alterar os sistemas Apps Script de produção nem backend acadêmico. Preservar histórico no repositório e registrar relatório real, com SHA, sem versionar artefatos que possam conter informações acadêmicas.

## D-037 — Aceites manuais P4, snapshot 2027/1 e autorização de merge do PR #9 (13/11/2026)

O responsável aprovou expressamente as Rodadas 1 e 2 de QA manual, destacou zoom/reflow sem estouros, declarou autorizado o snapshot 2027/1 e solicitou textualmente “pode intetgtrar PR #9 à main”. Registra-se aceite humano agrupado (sem invenção de execução individual de NVDA/VoiceOver ou aparelhos específicos), autorização declarada do snapshot em CFUX-015 (sem comprovante institucional externo) e **autorização inequívoca para merge do PR #9 à `main`**.

**Decisão:** P4 aprovada como entrega técnica do frontend demonstrativo, com ressalva documental para protocolos assistivos não individualizados. Integrar via PR com histórico preservado, após checar diff/mergeabilidade. **Não há autorização de deploy Cloudflare ou alteração acadêmica/DB.** A integração do repositório não altera os Workers institucionais existentes; publicar exigirá decisão separada. Resultados automatizados 86/86 Node, 286/286 Chromium/axe, 3/3 builds pertencem ao SHA de código `d5465e3`.

## D-038 — PR #9 integrado à main; P4 técnica encerrada, sem deploy (13/11/2026 23h08 BRT)

Após autorização expressa do responsável, PR #9 foi marcado pronto para revisão e integrado por **merge commit** `32edc2eac8bf694c66e8229514f9e2ee7d3dadc7`, confirmado como HEAD da `main`. GitHub relata `merged=true`, `state=closed`; comparação posterior da branch de P4 com `main` não encontrou diferenças de arquivos. Preservaram-se commits/decisões originais da P4. Este registro é apenas documental.

**Decisão:** considerar a **P4 técnica finalizada e integrada**. Manter explícitas as limitações de rastreabilidade do QA manual e da autorização externa do snapshot. **Não executar deploy Cloudflare**, Worker, banco, login ou operação acadêmica sob esta autorização; publicação requer decisão e plano de reversão próprios. P5 só inicia em rodada específica.

## D-039 — Base do banco escolhida na P0 (16/11/2026)

Após a revisão independente, o responsável declarou “aceito a recomendação do claude, bora continuar”. **A base escolhida é a proposta Claude do [PR #13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13), em `fb9d6077b6e125e7a6c6544e8e51586762b07a1e`**, com CL-1 a CL-4 e I-1 a I-4 nos pacotes indicados. A arquitetura modular e os princípios da proposta passam a orientar a implementação. [Recomendação da seção 7](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/PARECER.md#7-decisões-para-fechar-o-p0) · [Revisão independente](https://github.com/caiolunardi/GRADIP_Plataforma/blob/4097d233d1852800fbdc9ee9a31911afa2085392/docs/auditorias/banco-claude-p0-20261115/REVISAO_INDEPENDENTE_CONFRONTO.md)

Para encaminhar o trabalho, a recomendação aceita é aplicada assim.

| Item | Encaminhamento |
|---|---|
| DN-1 | Atribuição e sessão válidas no instante de decisão do banco, dentro da unidade de trabalho. |
| DP-01 | Adotar o fluxo da seção 2 de `GOVERNANCA.md` e a conferência automatizada de migrations no PR a partir do P2 do banco. |
| ADRs | B001, B002, B005, B008, B009 e B010 aprovados. B003 aprovado com CL-3 e B006 com I-4 como condições de implementação. B004 e B007 ficam propostos até as provas correspondentes do P1. |
| DN-2 e DN-3 | Ensaiar no P1 o registro de recusa e conflito de versão dentro do batch. Se for preciso registrar em segundo batch, documentar a janela de perda da trilha e a evidência da prova. |
| DN-4 | I-5 continua opcional. Avaliar o custo da reconstrução antes de adotar proteções geradas e limitar eventual adoção às proteções estruturais. |
| DN-5 | Decidir DP-10 e DP-21 antes do P3, com a instituição. |
| Ordem do P4 do banco | Trancamento Total como primeiro piloto de escrita. Grade pública antes ou junto. |

**Estado da P0.** O autor aplica CL-4 e registra as decisões na documentação do PR #13. O revisor confere o diff e a ferramenta no SHA final. A P1 local vem em seguida. O plano reserva o D1 remoto, as medições e a recuperação para os ensaios apropriados da P1, com autorização expressa para a parte remota. [Rodada 031 e Mandato 04](rodadas/2026-11-16-031-banco-p0-aceite-e-mandato-04.md)

## D-040 — Execução das migrations D1 (16/11/2026)

O responsável confirmou a divisão de trabalho para as migrations do GRADIP.

- **Claude** prepara e versiona os arquivos SQL no Git.
- **ChatGPT** audita as migrations, testa a aplicação em D1 local com dados fictícios e entrega o comando exato para o banco e o ambiente aprovados.
- **Responsável** executa o comando do Wrangler no PowerShell, autenticado na conta institucional. O registro da aplicação vincula o resultado ao ambiente e ao commit das migrations.

A execução segue o plano do banco e a D-015. [Aceite da arquitetura e Mandato 04](rodadas/2026-11-16-031-banco-p0-aceite-e-mandato-04.md)

## D-041 — Aceite do P1 do banco e preparação local do P2 (17/11/2026)

O responsável declarou “Aprovo essas decisões e autorizo a preparação local do P2”. O P1 foi aceito para iniciar o P2 local, após 55 de 55 verificações remotas e confirmação da exclusão do banco descartável. [Evidências](rodadas/2026-11-17-045-banco-p1-encerramento-ensaio-remoto.md)

| Decisão | Encaminhamento aprovado |
|---|---|
| ADR-B004 e DN-2/DN-3 | Batch único por alteração, com autorização e pré-condição verificadas no estado da transação e no instante capturado pelo D1. Gravar alteração e auditoria juntas. Registrar recusa e conflito de versão no mesmo batch, com o mesmo instante. |
| ADR-B007 e CL-2 | DDL anotado como fonte e corpo SQL das migrations na forma A, comprovada pela rota real do Wrangler. O P2 acrescenta registro e checksum ao final de cada migration e confere o esquema gerado contra o DDL. Tratar os comentários nas instruções isoladas preparadas pelo binding. |
| DP-16 | Usar Workers Free na homologação com dados fictícios e Workers Paid como referência de capacidade para produção. Decidir contratação na preparação da produção, com as medições da homologação e aval institucional. |
| RI-17 e ajuste do plano | Medir CPU das operações pesadas em homologação conforme cada rotina estiver implementada e antes de habilitá-la para uso real. Se a rotina ficar sem folga no plano escolhido, dividir em etapas retomáveis e medir novamente. |
| DP-07 | Código de habilitação com quatro dígitos do Júpiter. Preservar zeros à esquerda e registrar equivalências dos formatos do legado na etapa de migração correspondente. |
| DP-22 | Um vínculo ativo por pessoa e por tipo, com histórico preservado. |
| DP-23 | Cada endereço pertence a uma pessoa. A troca conserva o endereço anterior como secundário e registra o anterior na decisão. Endereço repetido no legado vira divergência para tratamento humano. |
| DP-26 | Reapontar referências de estado atual para a pessoa que fica, no mesmo batch, por reação declarada pelos módulos. Preservar o histórico no cadastro incorporado e recusar a unidade inteira se houver conflito de unicidade. |

O mandato 08 autoriza preparar e validar localmente as migrations `0001` a `0008`, a unidade de trabalho e as verificações do P2, em branch própria com PR em rascunho. A aplicação em D1 de homologação segue a autorização operacional e a divisão de trabalho da D-040. [Rodada 046 e mandato 08](rodadas/2026-11-17-046-banco-p1-aceite-e-mandato-08.md)

## D-042 — Aceite local do P2, validação local e criação do D1 de homologação (17/11/2026)

O responsável aceitou o P2 local do banco no PR #21, com as migrations auditadas em `f0af3233a302e9132b16ca34ab0998e0d3ba85ba`. A reauditoria reproduziu a aplicação das oito migrations, a reaplicação sem pendências, 86 testes, 47 verificações da pasta e cinco do catálogo. [Rodada 050](https://github.com/caiolunardi/GRADIP_Plataforma/blob/f5b17407a20b85f312b28dfeb92ce71bfb60de33/Contexto/rodadas/2026-11-17-050-banco-p2-reauditoria-local.md)

O responsável decidiu trabalhar sem GitHub Actions. Na DP-01, a validação do PR passa a ser a execução local dos verificadores e dos testes, com SHA e resultados registrados no PR ou no parecer de revisão. O [roteiro do P2](https://github.com/caiolunardi/GRADIP_Plataforma/blob/f0af3233a302e9132b16ca34ab0998e0d3ba85ba/docs/banco/ensaios/p2-local/reproduzir.sh) reproduz a conferência e os testes em D1 local. A revisão independente e o aceite do responsável seguem a governança da D-015.

A autorização operacional desta rodada cobre a criação do D1 vazio `gradip-homologacao` na conta institucional da Cloudflare, para a futura homologação com dados fictícios. Pela D-040, o responsável executa o comando do Wrangler no PowerShell. A aplicação das migrations e a carga fictícia serão tratadas após conferir o banco criado.

## D-043 — Aplicação do P2 em homologação (17/11/2026)

O responsável respondeu “AUTORIZO COM LOUVOR” à aplicação das oito migrations auditadas em `f0af323` e à carga de `dados_ficticios.sql` no D1 `gradip-homologacao`, confirmado na D-042. A operação inclui a verificação do catálogo, dos registros e checksums das migrations e das chaves estrangeiras. O responsável executa o roteiro no PowerShell com a conta institucional, conforme D-040. [Rodada 052](rodadas/2026-11-17-052-banco-p2-migrations-homologacao.md)

## D-044 — Aceite técnico do P2 do banco (17/11/2026)

O responsável autorizou fechar o aceite após as evidências das rodadas 050, 052 e 053. Fica aceito o núcleo do P2 no PR #21 em `0179512bea7de832b0888031e8e1f505182f625a`, com as migrations `0001` a `0008` auditadas em `f0af3233a302e9132b16ca34ab0998e0d3ba85ba`. O aceite cobre a camada de dados, a unidade de trabalho, o esquema e a carga fictícia em homologação e a medição remota por operação para a DP-16.

Os ensaios com identidade real seguem para o P3 conforme o plano. A medição de CPU e a contratação para produção seguem a D-041. A rodada registra as propostas da DP-02 e DP-09 para aprovação do responsável e da DP-10 e DP-21 para validação com a instituição, conforme D-039. [Rodada 054](rodadas/2026-11-17-054-banco-aceite-p2-e-decisoes-p3.md)

## D-045 — Aprovação das decisões de entrada do P3 do banco (17/11/2026)

Caio Lunardi, responsável pelo projeto e chefe do Serviço de Graduação, aprovou a DP-02, a DP-09, a DP-10 e a DP-21 conforme as propostas da rodada 054. O aval institucional da DP-10 e da DP-21 foi dado por ele nessa função, conforme D-039.

| Decisão | Regra aprovada |
|---|---|
| DP-02 — Contas de setor | Perfil `LEITOR` limitado às operações concedidas no escopo da unidade. Alterações feitas por usuários exigem conta pessoal. O Worker recusa a escrita de uma identidade de setor mesmo se houver atribuição de escrita por engano. |
| DP-09 — Selo e âncora | Selo SHA-256 encadeado, em ordem de evento, no formato versionado do projeto. Exportação diária da última sequência selada e do hash para planilha institucional com edição restrita, fora do D1. |
| DP-10 — Navegação e buscas | Eventos de navegação selecionados por **30 dias**, com módulo, código e sessão interna. A busca registra ocorrência e quantidade de resultados. Termos, parâmetros da URL e tokens ficam omitidos nos eventos e logs. A abertura da ficha integra a trilha administrativa. |
| DP-21 — Valores na trilha de alterações | Manter a identificação técnica do registro e do ator, o horário, o campo e a operação. Em identificação do aluno, dados N3 e texto livre, marcar `valor_omitido = 1`. Gravar antes e depois de campos estruturados habilitados. A cópia de valores pessoais N2 depende de lista de campos e prazo definidos na DP-11. |

Estão atendidas as decisões de entrada do P3. A rodada 055 contém o mandato 09 para a implementação local em branch própria sobre o P2 aceito em `0179512`. [Rodada 055](rodadas/2026-11-17-055-banco-decisoes-p3-mandato-09.md)

## D-046 — Prazos das sessões do P3 aprovados (18/11/2026)

O responsável declarou: “Concordo com suas recomendações de tempo de sessões para diferentes tipos de usuarios”. Ficam aprovados os prazos propostos e recomendados no parecer técnico local do P3:

| Público | Prazo aprovado | Regra |
|---|---|---|
| Equipe / servidores | **480 minutos (8 horas)** | Prazo absoluto a partir da criação da sessão. |
| Alunos | **720 minutos (12 horas)** | Prazo absoluto a partir da criação da sessão. |

O registro de uso não prolonga esses prazos. A aprovação mantém as verificações de sessão e autorização no instante da decisão do banco. Os valores já constam como parâmetros no código auditado do PR #22 em `2a904de5e6c2fe79e2bd1e6343dda56e241f8c39`; esta rodada registra a decisão, sem alterar código, banco ou publicação.

A declaração aprova os tempos de sessão por público. A atualização de último uso a cada 5 minutos, o bilhete de 10 minutos e a transferência de 120 segundos continuam como propostas próprias, ainda sem aprovação registrada. A homologação real segue a D-040 e o roteiro do P3. [Rodada 062](rodadas/2026-11-18-062-banco-p3-prazos-sessao-aprovados.md)

## D-047 — Projeto pessoal para o cliente de login da homologação (18/11/2026)

O responsável declarou: “como isso é só pra login, vou criar da minha conta pessoal mesmo”. A instrução autoriza usar um projeto Google Cloud sob sua conta pessoal **para o cliente OAuth do login no ambiente de homologação**, após a falta de permissão de criação na raiz institucional observada na rodada 069.

No projeto sem organização, o público OAuth do login será **Externo**, inicialmente em **Teste**, com apenas os escopos básicos de identidade `openid`, `email` e `profile` (ou equivalentes `userinfo.email`/`userinfo.profile`). O dono do projeto OAuth não define quem tem autorização no portal. O Worker continua verificando assinatura, emissor, público, expiração, e-mail verificado e o domínio hospedado `hd`, além das permissões do GRADIP. Não há autorização para acrescentar `gmail.com` aos domínios permitidos.

A lista de usuários de teste não será tratada como barreira de acesso: o Google documenta exceção para Sign in with Google/escopos básicos, que pode dispensar essa lista. O cenário H-04 passa a exigir a recusa da conta externa no Worker (`DOMINIO_NAO_PERMITIDO`), em vez de pressupor a recusa prévia por um cliente Interno.

A decisão não transfere D1, Drive, Gmail, planilha de âncoras ou execução do adaptador à conta pessoal. O adaptador permanece institucional, com seu público próprio em `ADAPTADOR_AUDIENCIAS`, diferente de `GOOGLE_CLIENTES`. O projeto padrão automático do Apps Script institucional será avaliado como alternativa operacional para o ensaio do adaptador, com confirmação real por `diagnosticoIdentidade`; não está declarado homologado.

Nenhum projeto/cliente foi confirmado como criado nesta declaração. Não houve configuração de segredo, alteração de código ou publicação. A titularidade definitiva de produção não foi decidida por esta rodada. D-040, D-042 e D-046 permanecem válidas. [Rodada 070](rodadas/2026-11-18-070-banco-p3-login-projeto-pessoal.md)

## D-048 — Contas Gmail como usuários do portal (18/11/2026)

O responsável confirmou que a própria conta e as contas das pessoas que usarão o portal são `@gmail.com`. Isso confirma o público OAuth **Externo** e amplia o requisito do login para **Gmails autorizados pelo GRADIP**, além da rota Workspace permitida. A D-047 autorizou a propriedade pessoal do cliente de homologação; esta decisão trata das contas dos usuários e substitui a expectativa de recusa de todo Gmail no H-04.

O requisito não concede acesso administrativo a qualquer Gmail nem ao dono do projeto OAuth. Vínculos, perfis, escopos e DP-02 continuam obrigatórios. A recomendação técnica do auditor, encaminhada ao Claude no mandato 12, é uma admissão explícita, revogável e auditável, usando o sujeito Google estável e sem transformar simples e-mails de contato em credenciais autorizadas. O mecanismo concreto será implementado e reauditado; ainda não está em funcionamento.

O código do PR #22 em `2a904de` exige `hd` no login e não satisfaz o novo requisito. Configurar Externo ou acrescentar `gmail.com` à lista atual de domínios não basta. H-04 deverá separar Gmail admitido, Gmail não admitido e Workspace não permitido. A lista de usuários de teste do Google não será usada como barreira de acesso aos escopos básicos.

As 13 migrations já aplicadas em homologação são imutáveis; eventual evolução deve usar 0046. Conta de execução do adaptador, arquivos, e-mails de serviço, âncoras e D1 permanecem institucionais. D-040, D-042, D-045 e D-046 preservadas. Esta rodada prepara a mudança local para o Claude; não declara código alterado, segredo configurado, Worker publicado ou Gmail homologado.

[Rodada 072](rodadas/2026-11-18-072-banco-p3-login-gmail-autorizado.md) · [Mandato 12](../docs/auditorias/banco-p3-20261118/MANDATO_12_GMAIL.md)

## Registro do mandato 12: escolhas de implementação do autor para a D-048 (22/11/2026)

**Não é decisão do responsável.** As decisões D-043 a D-048 estão acima (vieram da branch de auditoria `audit/chatgpt-p0-banco-claude-20261115` em 15/12/2026); a D-048 é a do responsável: contas `@gmail.com` admitidas pelo GRADIP, além da rota Workspace permitida. O que segue é a forma como o Claude a implementou no PR #22 (mandato 12, [rodada 073](rodadas/2026-11-22-073-banco-p3-gmail-mandato-12.md)), como recomendação do autor, para a reauditoria independente. Nada aqui aprova prazo, configuração remota, publicação ou titularidade.

| Escolha | Recomendação do autor | Por quê |
|---|---|---|
| Estrutura da admissão | tabela nova `ace_admissoes` (migration 0046), em vez de pré-criar a conta | a conta é `(provedor, sujeito)` e o sujeito só se conhece no primeiro login; a admissão guarda o e-mail e o vínculo e recebe a conta no mesmo batch |
| Política de entrada | `CONTAS_GMAIL` em `vars` (`ADMITIDAS` ou `RECUSADAS`, ausente = recusadas); `gmail.com` nunca em `DOMINIOS_PERMITIDOS` | política, não segredo; a rota do Gmail fica fechada onde não há contas Gmail, e a configuração ambígua recusa |
| Vínculo para perfil | operação de PERFIL só com conta MANUAL (`VINCULO_NAO_CONFIRMADO`) | a inclusão de um e-mail nos contatos de uma pessoa não dá a ninguém os perfis dela; a AUTOMATICA mantém as operações da própria conta |
| Revogação | `ACE.ADMISSAO.REVOGAR` bloqueia a conta que já entrou e encerra as sessões, pelo bloqueio existente | reaproveita a guarda de `conta_ativa`; readmitir é desbloquear |
| Registro da recusa | Gmail sem admissão: NEGADO `CONTA_NAO_ADMITIDA`, sem evento, e linha em `ace_entradas_recusadas` com `DOMINIO_NAO_PERMITIDO` e o domínio vazio | a 0041 só aceita cinco motivos e não pode mudar; não há conta para citar em `aud_eventos` |
| Nome `CONTA_INSTITUCIONAL` | mantido no catálogo, com o sentido de conta admitida pela instituição por uma das rotas | não se renomeia código aplicado só por terminologia |
| Admissão inicial | manutenção direta gerada fora do Git (`p3_admissao_inicial.mjs`), com `admitida_por` NULL só nesse caso | a primeira conta com `ace.ADMINISTRADOR` não tem quem a admita pela API |
| Normalização do e-mail | nenhuma (pontos e `+` contam) | o mandato pede decisão e teste próprios para qualquer equivalência |

## Registro do mandato 13: escolhas de implementação do autor (22/11/2026)

**Não é decisão do responsável.** O mandato 13 (branch de auditoria, [`MANDATO_13.md` em `ceaa6f3`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/ceaa6f387696d2bc5bc5ba75c3ca5d6ee7105f49/docs/auditorias/banco-p3-20261122/MANDATO_13.md), depois da reauditoria da rodada 074) pediu o envio direto compatível com Gmail (P3-M12-B-01), a correção do C13g (N-01), o roteiro Google unificado (N-03) e a resposta à N-02. O que segue é como o Claude o fez no PR #22 ([rodada 075](rodadas/2026-11-22-075-banco-p3-envio-gmail-mandato-13.md)), como recomendação do autor, para a reauditoria. Nada aqui aprova publicação, política do Workspace, titularidade nem os prazos propostos; nada foi provado no Google.

| Escolha | Recomendação do autor | Por quê |
|---|---|---|
| Acesso do Web App | `ANYONE_ANONYMOUS` ("Qualquer pessoa"), executando como a conta de execução | `DOMAIN` exclui o Gmail; `ANYONE` exige o cookie do Google, que o `fetch` entre sites só leva com credenciais, e o Google responde com `Access-Control-Allow-Origin: *`, incompatível com credenciais |
| Autorização do envio | só o bilhete, conferido pelo Worker; o acesso ao Google não autoriza nada | o bilhete tem 32 bytes aleatórios, vai uma vez à sessão que o emitiu, e o banco guarda só o hash |
| Trabalho nas recusas | conferência barata antes da trava, do Worker e do Drive (`Nucleo.conferirEnvio`); formato e tamanho decodificado sob a trava, ainda sem Worker | o endpoint fica alcançável por qualquer pessoa: cada pedido malformado custa só a leitura do corpo |
| Interruptor | propriedade `ENVIO_DIRETO` = `ABERTO`; ausente, `ENVIO_DESLIGADO` | o responsável abre o envio só durante o ensaio, sem reimplantar |
| Se a política do Workspace impedir | parar, registrar e levar à DP-08 (a), R2 com expiração curta, com a DP-17 | não presumir permissão de administrador; a opção (a) já era a alternativa da DP-08 |
| Projetos do Google | login no projeto pessoal G-1 (D-047), só escopos básicos; adaptador no projeto automático do Apps Script institucional, a provar pelo `diagnosticoIdentidade`, ou num projeto padrão institucional se houver permissão; nunca o G-1 | a D-047 já separou a titularidade; o `aud` do adaptador continua diferente de `GOOGLE_CLIENTES` |
| C13g | o instante do banco conferido entre leituras do próprio relógio do SQLite; controle determinístico com o relógio do JavaScript ±5 s | elimina a comparação entre dois relógios sem afrouxar a asserção nem pôr a hora do Worker na guarda |
| N-02 | sem migration; documentar que `DOMINIO_NAO_PERMITIDO` com domínio NULL junta três causas | a 0041 é imutável; recriar a tabela não reclassificaria as linhas antigas |


## Encaminhamento do responsável — 28/11/2026: formulário de trancamento total

Após a decisão de continuar o desenvolvimento isolado enquanto a homologação P3 segue, o responsável declarou: “certo, bora tornar o formulario de trancamento total utilizavel”. Implementar a jornada sobre o banco já existente, preservando a D-039 e o fluxo de revisão da D-015. Interface N2-C2; sessão, dados restritos e transação N3-C2. Reutilizar os mecanismos de acesso e auditoria aprovados; não iniciar outra campanha geral.

O escopo foi concretizado em código, migration candidata, testes e roteiro de ativação. Não altera a decisão de preservar o runtime do B5 nem concede merge, deploy, envio adicional de e-mail ou operação no D1 compartilhado nesta rodada. Os 25 critérios abertos conservam seus estados. Referência: [rodada 131](rodadas/2026-11-28-131-p4-trancamento-total-piloto.md).


## Encaminhamento do responsável — 29/11/2026: base real e permissões por menu

O responsável declarou que o banco beta atual passa a ser a base efetiva, autorizou apagar dados fictícios e importar as planilhas reais de alunos, docentes e servidores. Autorizou também configurar, na ficha de cada pessoa e setor, quais seções/menus podem ser consultados ou alterados. Esta autorização substitui a limitação de dados fictícios do piloto, mantendo o alvo exato e os preparos privados. Não autoriza operar o D1 da campanha P3/B5.

Preservar identidade mestre, fazer backup antes da carga e deixar campos ausentes/conflitos para escolha explícita. Contas importadas começam sem permissões. A apresentação usa somente a identificação do administrador em TRT marcado como ensaio, sem inventar matrícula/ingresso ou enviar mensagem. A publicação seguirá pelo PC autenticado, em comando fixado no código desta rodada. Ver [rodada 141](rodadas/2026-11-29-141-pessoas-reais-acessos.md).


## Encaminhamento do responsável — 29/11/2026: conferência cadastral e revisão posterior

Após a importação real, o responsável concordou em começar pela visão de pendências de Pessoas e em alinhar os documentos ao estado efetivo. Primeiro bloco: contatos, ingresso, cargo/setor, escolhas preservadas da importação e contas funcionais aguardando confirmação. E-mail alternativo e referência Drive ausentes são informações opcionais; nenhuma correção ou concessão é automática. O acesso aos dados e às contagens usa as permissões existentes.

A publicação fica para o PC já autenticado do responsável, reunindo o novo login, as seções do aluno e este incremento. O responsável pediu a auditoria do Claude depois de conferir o funcionamento. As autochecagens do executor ficam registradas para a revisão posterior. Nenhum novo deploy, importação ou operação Google foi solicitado nesta rodada. “Meus pedidos” e o resumo de atendimento permanecem na sequência proposta, sem serem declarados implementados por esta autorização ao primeiro bloco. Ver [rodada 146](rodadas/2026-11-29-146-conferencia-cadastro-pessoas.md).


## Encaminhamento do responsável — 29/11/2026: acompanhamento e resumo de atendimento

Após o primeiro bloco de Pessoas, o responsável autorizou com “manda bala” reunir Meus pedidos no aluno e o resumo de atendimento dos servidores. Começar pelo trancamento total; preservar o ensaio exclusivo da identidade mestre original e a base real de Pessoas. O aluno consulta os envios da própria conta; a equipe consulta o serviço conforme os acessos existentes, sem concessão implícita por ter cadastro ou cargo.

Reutilizar estados, eventos e consultas do núcleo, sem novas tabelas/perfis/operações. Não ativar outros formulários, e-mails ou rotinas por inferência. O pacote fica acumulado para um deploy/conferência no PC autenticado. A auditoria do Claude permanece após a conferência funcional solicitada. Ver [rodada 147](rodadas/2026-11-29-147-meus-pedidos-resumo-atendimento.md).


## Encaminhamento do responsável — 29/11/2026: fila e histórico de TRT

Com “mmanda bala”, o responsável autorizou o bloco recomendado de busca automática por nome/USP/referência, período de recebimento e histórico de recebimento/conclusão/reabertura com data e responsável. Conservar filtros e página ao abrir/voltar e atualizar a fila após atendimento, sem uma página final vazia. Reutilizar eventos e operações existentes; manter Pessoas reais, matriz e ensaio exclusivo da identidade mestre original. Sem ativar outros serviços ou notificações.

Acumular com login/e-mail alternativo, seções do aluno, conferência de Pessoas e acompanhamento para um deploy/conferência no PC autenticado. Sem operação remota nesta rodada; Claude depois da conferência funcional. Ver [rodada 148](rodadas/2026-11-29-148-fila-trancamento-busca-historico.md).


## Encaminhamento do responsável — 29/11/2026: controle de formulários

Após o plano 150, o responsável autorizou a implementação do bloco 1 com “pode prosseguir com a implementação”. Reutilizar o núcleo institucional e a matriz; configurar primeiro o TRT, sem liberar o ensaio a alunos nem alterar PERIODOS dos Apps Scripts. Esforço proporcional: interface/projeção N2-C2 e gravação/delegação/preservação N3-C2.

A desativação é explícita e preserva dados. O cancelamento de programação futura sem pedidos é uma exceção restrita à proibição geral de exclusão de registros de negócio: somente ins_janelas, com guarda de futuro/ausência de referência e exclusão auditada em batch. Não autoriza apagar pedido, documento, período ou histórico da auditoria. A verificação arquitetural enumera esta única exceção e o ensaio D1 prova a guarda e os valores auditados.

Instalação usa -AtualizarFormularios, com backup adicional, somente migration 0050 e dois portais. Preservar o modo -AtualizarPortais sem escrita e os cadastros reais existentes. Sem operação remota nesta rodada; publicação/conferência no PC autenticado e Claude depois. Ver [rodada 151](rodadas/2026-11-29-151-formularios-periodos.md).


## Encaminhamento do responsável — 30/11/2026: migração por pares completos

O responsável pediu a leitura das regras do repositório Apps Script e um cronograma para tornar todos os formulários e gerenciadores funcionais. Requisito explícito: **ao implementar cada formulário, seu respectivo gerenciador deve ficar funcional também**. Receber pedido sem oferecer atendimento completo à equipe não conclui a entrega.

Planejar migração gradual por serviço com cadastro/identidade, período, comprovante, fila, decisões, acompanhamento, comunicação/documentos pertinentes e histórico. Reaproveitar a arquitetura de dados existente e separar fonte disponível de lacuna; não inventar regras dos gerenciadores fora do Git. O pedido atual é de planejamento, não de iniciar implementação, publicar, remover o ensaio do mestre, migrar dados ou ativar e-mails. Ver [cronograma](../docs/portal/CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md) e [rodada 152](rodadas/2026-11-30-152-plano-migracao-pares.md).


## Encaminhamento do responsável — 02/12/2026: correções prioritárias da auditoria

Após priorizar S-01 e SEG-007 e adiar os refinamentos para depois da implementação dos formulários, o responsável pediu que o ChatGPT implementasse as correções enquanto o Claude está sem cota, com possibilidade de auditoria pelo Grok. Escopo concretizado: CC do TRT limitado aos contatos atuais da mesma pessoa e busca completa/paginada da pasta legada; testes locais, branch/PR próprios. A limitação do CC refina a TRT-R09: declarar outro contato no pedido não o transforma em destinatário automático nem altera o cadastro. Preservar login alternativo (A2), Gmail e Web App anônimo com bilhete. Sem merge, deploy, dados reais ou outra campanha de auditoria nesta rodada.


## Encaminhamento do responsável — 03/12/2026: B7 completa, com reaproveitamento do parser

Após confirmar a publicação das correções prioritárias, o responsável autorizou a implementação de Colação/Diplomas de ponta a ponta, incluindo parser e leitura de anexos, em quantas rodadas internas fossem necessárias: “nao precisa fazer numa rodada só, pode fazer em quantas achar necessario, mas quero bem feito de ponta a ponta”. A implementação reaproveita o motor e o parser deterministas do Apps Script, com adaptações de persistência e autorização, preservando a conferência humana e as regras curriculares do B6.

A autorização abrange formulário e gerenciador juntos, identificação humana, anexos, etapas, documentos e avisos, em branch/PR com testes locais. Preserva as decisões de login alternativo e de não substituir valor ausente por zero; não inventa regra acadêmica, signatário ou configuração real. DP-19: o encaminhamento ocorre após confirmar o fato, sem desfazer protocolo ou identificação se falhar. A conta do GRADIP usa o Drive institucional já configurado; conectar Drive de cada secretaria fica para B11, conforme solicitado.

Esta candidata não autoriza merge, deploy, e-mail real nem operação no banco compartilhado; segue a revisão independente/aceite da D-015. A configuração e a homologação Google são posteriores. [Rodada 165](rodadas/2026-12-03-165-b7-colacao-diplomas.md).

## Diretriz permanente do responsável — 03/12/2026: formulário completo inclui configurações e operação no app

O responsável determinou: “em toda implementacao de formulario, ela tem que funcionar de ponta a ponta no app, desde as funcionalidades ate as configurações”. Aplica-se a todos os formulários, gerenciadores e seus fechamentos, reforçando a entrega por pares completos de 30/11.

Configurações funcionais próprias do serviço fazem parte da entrega: habilitação, calendário, referência acadêmica, regras, modelos, destinos e opções pertinentes precisam funcionar no app, com autorização, validação e persistência. O circuito inclui envio do aluno, anexos, atendimento da equipe, decisões, documentos/comunicações aplicáveis, acompanhamento e histórico. Não considerar concluído um formulário cuja configuração necessária ou atendimento ainda não funcione.

A prova de ponta a ponta deve começar no estado inicial, sem configurações do serviço, e percorrer a configuração pela interface antes do envio e atendimento. É permitido preparar infraestrutura e identidades fictícias; ativar o serviço, cadastrar a referência ou preencher configurações diretamente por SQL não comprova essas etapas e não pode ser a única evidência do circuito completo. Testes de domínio continuam úteis, mas não substituem a jornada integrada.

Cada entrega registra a revisão testada, as etapas executadas, o resultado e as pendências. Configuração ou homologação externa pendente mantém a entrega explicitamente parcial; não anunciar prontidão integral apenas com suítes locais aprovadas. A diretriz não altera as autorizações de merge, publicação ou envio real já estabelecidas na D-015. [Critério operacional e prova mínima](../docs/portal/CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md#2-unidade-de-entrega-obrigatória).


## Colação — paridade com o formulário anterior (03/12/2026)

O responsável determinou no pedido enviado por PDF que a configuração COL tenha somente início, fim e semestre acadêmico da colação. O prazo pode atravessar semestres e anos; não dividir a tela em duas programações semestrais. O ano de conclusão do aluno deriva do semestre configurado e não é perguntado no formulário.

O aluno marca as habilitações em **Curso concluído**, responde Sim/Não sobre permanecer matriculado e escolhe quais habilitações continuarão abertas. Uma habilitação concluída não pode estar também entre as pendentes; o comportamento vale na interface e no servidor. A solicitação preserva a conferência humana, os demais dados e anexos e os recursos já existentes. Prazo e semestre são salvos juntos pela equipe no app. Não foi autorizada liberação geral, migração de dados antigos ou alteração das decisões anteriores de identidade, contato e Drive.


## Colação — documentos do aluno e históricos da equipe (03/12/2026)

O responsável corrigiu expressamente a implementação: o aluno **não anexa históricos escolares no formulário**; os históricos são de responsabilidade da equipe. O formulário deve manter os campos do Apps Script anterior. Aluno envia RG/CIN e certidão; equipe anexa, substitui e analisa os históricos pelo gerenciador. Aplicar a separação na interface e no servidor, preservando documentos e versões já registrados. O e-mail de acesso permanece em leitura e a descrição da divergência cadastral do legado deve chegar à equipe. [Mapa dos campos](../docs/correcoes/b7-campos-aluno-20261203/CAMPOS_LEGADO.md).


## Aplicação da diretriz de ponta a ponta — gerenciador COL (04/12/2026)

No PDF “Tem outro bug no formulário”, o responsável reiterou que a entrega deve funcionar tanto para aluno quanto para servidor. A correção da rodada 170 inclui entrada pelos avisos e pelo menu, filtros, pedidos pendentes e transição ao processo. A conferência humana é oferecida no detalhe de Diplomas, reutilizando as operações e a autorização de Pessoas. Isto muda o acesso pela interface, sem modificar quem pode confirmar uma identidade. Pedidos já registrados não precisam ser reenviados. [Rodada 170](rodadas/2026-12-04-170-b7-gerenciador.md).


## Premissa permanente — contratos e funcionalidades do legado (04/12/2026)

O responsável reiterou que as novas implementações devem seguir os contratos, as regras de negócio e as funcionalidades já estabelecidas em `caiolunardi/Sistemas_IPUSP_GoogleScript`. A continuidade inclui os dois lados do atendimento e a ligação entre eles: configuração, formulário, pedido, avisos/selos/rotas, filtros, gerenciador, saídas e acompanhamento. A falha do percurso do pedido de Colação até a equipe foi apresentada como exemplo do que uma entrega de ponta a ponta precisa cobrir.

Cada pacote deve identificar a fonte antiga utilizada e a correspondência regra/funcionalidade → implementação → evidência. Preservar as decisões posteriores já autorizadas na plataforma; não reabrir login alternativo, contatos, identidade ou responsabilidade pelos históricos da Colação. A adaptação tecnológica não autoriza mudar silenciosamente o processo, mas também não exige reproduzir defeitos antigos. Dúvidas sem decisão ficam identificadas no item afetado.

O responsável considera trazer futuramente o conteúdo do repositório antigo para o novo **como acervo histórico, sem função executável na plataforma**. Esta rodada registra a intenção; não inicia transferência, arquivamento/desativação dos sistemas antigos ou migração de dados.

[Premissa e critério de verificação](../docs/portal/PREMISSA_DE_PARIDADE_COM_LEGADO.md) · [Instruções para agentes](../AGENTS.md) · [Rodada 171](rodadas/2026-12-04-171-premissa-paridade-legado.md).


## Ordem dos próximos pacotes e adiamento do B11 (04/12/2026)

O responsável definiu a sequência **B10 → B8 → B9** e pediu deixar B11 para depois de B8/B9. Precisa elaborar o funcionamento da área das secretarias e suas permissões; confirmou também uma área própria dos docentes para preencher informações da grade. Enviará uma especificação dedicada para o fluxo especial da grade horária.

B10 mantém Estrutura Curricular e dados de preparação da grade, sem antecipar as áreas, permissões, preenchimento ou etapas do B11. O protótipo visual anterior não é aprovação dessas escolhas. Drive por setor permanece requisito do B11. BUSP/Intercâmbio seguem a premissa de preservar regras e funcionalidades conhecidas, completando as fontes faltantes antes de implementá-las.

Esta decisão altera a ordem e o limite dos pacotes; não implementa o novo fluxo, não modifica Diplomas nem inicia publicação. [Rodada 172](rodadas/2026-12-04-172-ordem-b10-b8-b9.md).

## Gerenciador de setores e acesso por menu (08/12/2026)

O responsável pediu criar, editar e excluir setores com nome, sigla, localização, telefone e e-mail, para vincular as pessoas antes de testar o "ver como" das secretarias. Pessoas e Setores aparecem de saída só para ele, com liberdade de dar acesso a outros: Setores entra na matriz do portal (1 consulta, 2 altera), concedida só pelo mestre. Excluir apaga só o setor sem uso; com uso, desativar (encerrada_em), preservando o histórico. Ver [rodada 179](rodadas/2026-12-08-179-gerenciador-setores.md).

## Verificação automática e validação local (08/12/2026)

O responsável fixou como régua mínima de rigor técnico o repositório antigo (`Sistemas_IPUSP_GoogleScript`) "daí pra cima" e aprovou a fase 1 para igualá-la: CI completa no GitHub Actions (inclusive navegador), com a cota renovada e orçamento de US$ 0 que bloqueia excedente. Isso substitui a orientação anterior de não criar Actions por causa da cota (P4, 13/11). Aprovou também a combinação de dois selos por PR: validação local num contêiner limpo, no método Lunaris DEV (commit exato, relatório anexado ao PR), e a CI na nuvem como selo final. A proteção da `main` depende de GitHub Pro ou de repositório público e segue pendente de decisão dele. Detalhes em [`docs/governanca/CI.md`](../docs/governanca/CI.md); [rodada 181](rodadas/2026-12-08-181-ci-e-validacao-local.md).

## Menu dos servidores e permissão por subsistema (10/12/2026)

O responsável definiu o menu da equipe em quatro seções (Atendimento e solicitações, Financeiro, Planejamento acadêmico, Configurações), sem o prefixo "Gerenc.", com "Colação e diplomas", o Catálogo de disciplinas absorvido pela Estrutura curricular, a entrada pela Central de notificações com direcionamento pelo acesso de cada um, e a Grade horária em quatro cards (Docentes e Departamento com "ver como", Serviço de Graduação com todo o trabalho da Graduação, Alunos com a grade final). Decidiu também que a permissão é por subsistema (ex.: "Grade horária · Docentes", Leitor ou Editor), não por seção: a seção aparece se a pessoa tiver algum subsistema dela e só os permitidos aparecem dentro. Ver [rodada 184](rodadas/2026-12-10-184-menu-servidores.md).

## Contagem de créditos e grade horária abertas, sem login (23/12/2026)

O responsável decidiu que a contagem de créditos do portal do aluno fica pública: a pessoa escolhe o currículo numa lista com os que estão cadastrados e ativos, digita créditos e horas e vê o resultado (RC-R13). A versão com login, que puxa os dados do histórico do aluno, espera o acesso ao Replicado. A grade horária também terá versão pública, só para ver, como no legado (GH-R08). Ver [rodada 216](rodadas/2026-12-23-216-contagem-publica.md).

No mesmo dia, sobre quando a grade nova aparece para os alunos (DP-29), escolheu **só depois de publicar**: a Graduação publica, os alunos veem aquela versão até a próxima publicação e nunca o rascunho (GH-R15). Ver [rodada 217](rodadas/2026-12-23-217-grade-publicada.md).

Na mesma data, depois de testar, decidiu que Psicólogo e Bacharelado são contados num formulário só e a Licenciatura em outro, com os mínimos exigidos só no resultado (RC-R14). Ver [rodada 219](rodadas/2026-12-23-219-contagem-enxuta.md).

## Grade 2027/1 oficial e edição durante o semestre (24/12/2026)

O responsável declarou oficial a grade 2027/1 que está no sistema, vinda da planilha preenchida pelos departamentos, e pediu um mecanismo para abrir, fechar ou alterar turma no meio do semestre (GH-R16, GH-R17). A publicação continua manual, como decidido na DP-29. Ver [rodada 224](rodadas/2026-12-24-224-grade-edicao-semestre.md).

## Formulários em produção com o site novo (24/12/2026)

O responsável antecipou a estreia do portal do aluno para janeiro de 2027, junto com o site novo da Graduação, e mandou tirar os formulários do ensaio. O aluno recebe e-mail tanto quando o pedido é atendido quanto quando não é. No formulário de Habilitação, os prazos máximos seguem o Júpiter: 15 semestres para Psicólogo e Licenciatura, 12 para o Bacharelado. As regras curriculares cadastradas são alteradas só por ele. No portal conectado não fica nenhum texto de teste, e formulário sem período cadastrado aparece indisponível; os períodos do ano são programados por ele. Ver [rodada 225](rodadas/2026-12-24-225-formularios-em-producao.md).

## Entrada única do aluno (24/12/2026)

O responsável pediu que o aluno comece por um lugar só e escolheu o nome "Pedidos". O menu fica com Pedidos, Informações acadêmicas (Grade horária e Contagem de créditos) e Atendimento online. Formulário fora do período aparece, com as datas, e não abre. "Outros" não aparece em janeiro: no lugar, a página leva ao atendimento, e o sistema de chamados com fila e prazo vem depois. Cancelamento de matrícula e encerramento de habilitação continuam por e-mail até lá. WhatsApp em horário comercial; balcão das 14h às 18h. Os formulários em si não foram mexidos, por orientação dele. O endereço do portal, com "beta", fica como está até a migração de servidor. Ver [rodada 226](rodadas/2026-12-24-226-pedidos-entrada-unica.md).

## Frente do sistema de chamados (24/12/2026)

O responsável mandou abrir no repositório a seção do sistema de chamados e documentar o que dá para aproveitar do Chamados da USPdev. As regras virão num mandato, em preparação; até lá, a frente é só documentação. Ver [docs/chamados](../docs/chamados/README.md) e a [rodada 227](rodadas/2026-12-24-227-chamados-documentacao.md).

## Sistema de chamados — decisões de 25/12/2026 e revisão de 27/12/2026

O responsável aceitou opção A do CHAMADOS-REV-02, seis recomendações e duas ressalvas: noreply não pode bloquear a Frente A nem comprometer envio, identificação e resposta; limites protegem a infraestrutura sem recusar pedido legítimo. Registradas D-58 e N-01 a N-07, com as mudanças da revisão. Núcleo único cha_*; CPF fora do e-mail BUSP na Frente B; segregação Financeiro/Graduação; processo de diploma inicialmente com autor; calendário único do mestre; rota de envio atual preservada, noreply em Frente C própria (alias apenas autorizado); resumo diário opcional e desligado na etapa 2. A chefia configura distribuição e cargos, históricos/diplomas só são atribuídos com controle, prazo por assunto e complementos não têm teto artificial. Ver [arquitetura §19](../docs/chamados/rev-02/CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md) e [matriz](../docs/chamados/rev-02/CHAMADOS-REV-02_MATRIZ_CORRECOES.md).

Em 27/12, o Dot emitiu [parecer](../docs/chamados/rev-02/PARECER_DOT.md) favorável com ressalvas de leitura. Não é a ratificação final nem autorização de implementar, publicar ou migrar. Cada etapa exige aceite e seu gate. O contrato de envio atual prevalece até validar a rota alternativa, inclusive se a etapa 2 estiver ativa. Dados da equipe, estimativas de volume, regras institucionais e contratação ficam nos marcos do cronograma.

## Chamados — ratificação da etapa 0 e autorização da Frente A (27/12/2026)

Após a integração do PR #152, o responsável ratificou a arquitetura com as ressalvas do Dot e autorizou exclusivamente a implementação da Frente A em branch e PR próprios. A entrega termina no candidato com evidências e SHA. Merge, publicação, operação remota de Apps Script e envio real permanecem vedados nesta rodada. Aguardar aceite antes de avançar. [Rodada 229](rodadas/2026-12-27-229-frente-a-adaptador.md).

## Chamados — correções do parecer CHAMADOS-AUD-A01 (27/12/2026)

O responsável autorizou corrigir AUD-A01-01 e AUD-A01-04 no PR #153 e registrar o parecer. O pacote REV-02 permanece íntegro. O alerta da 1B e a medição de concorrência em homologação mantêm seus marcos. O aceite final do PR e as autorizações de homologação, integração e publicação permanecem pendentes. [Rodada 230](rodadas/2026-12-27-230-frente-a-correcoes.md).

## Chamados — aceite da Frente A e autorização da etapa 1A (27/12/2026)

O responsável aceitou a Frente A e integrou o PR #153, sem publicar. No mesmo dia autorizou exclusivamente a etapa 1A (mandato CHAMADOS-IMP-1A01): cargos, configuração e alcance em observação, com a chave desligada por padrão, até o PR em rascunho com as evidências. Uma validação operacional futura será controlada em produção, em janela própria, sem infraestrutura de homologação. Merge, publicação, migration remota, chave real, Frentes B e C e etapa 1B continuam sem autorização.

Sobre a trava entre Graduação e Contabilidade, o responsável decidiu que **o mestre pode chefiar um setor**. O acesso amplo do mestre não conta como menu exclusivo. Ele só é recusado se tiver regra pessoal ou de setor para o Painel Financeiro, ou um cargo, do outro lado. Ver [rodada 231](rodadas/2026-12-28-231-chamados-1a-cargos-observacao.md).

## Chamados — parecer, etapa financeira do BUSP e regras da 1A (28/12/2026)

Decisões do responsável, às 14h06 e às 14h09 de Brasília, depois de ver as telas da 1A:

1. **O parecer vai para a equipe, e só a equipe responde ao solicitante.** Sai a opção de o parecerista responder direto ao aluno. Substitui, na arquitetura REV-02, a PAR-R06, a PAR-R07 e as telas `SOL-6.2`, `PAR-2.1`, `PAR-2.2` e a autorização para responder da `MES-3.2`. O pacote REV-02 fica como foi ratificado, e esta decisão prevalece.
2. **A etapa financeira da 2ª via do BUSP é de qualquer pessoa cadastrada no serviço de apoio financeiro, chefe ou não.** Ela ganha o destino "Qualquer pessoa do setor" (DIS-R11). Setor em que todos os serviços usam esse destino não precisa de chefia.
3. Só o responsável define chefias. Ele ocupará a chefia do GRADIP, e todos os pedidos do GRADIP começam em "A chefia distribui".
4. **Prazo:** 10 dias úteis para aluno regular. Colação e diplomas têm prazo próprio. Pessoa externa poderá ter prazo **maior**, a desenhar quando os externos entrarem: hoje o prazo é por tipo de pedido, e não por quem pede.
5. **Afastamento:** quem cobre recebe só os pedidos novos. Quem sai deixa os antigos em ordem.
6. **Substituição da chefia:** confirmada como está, inclusive o bloqueio em um serviço suspender a substituição inteira naquele setor.

Ver [rodada 233](rodadas/2026-12-28-233-chamados-1a-decisoes-do-responsavel.md).

## Chamados — correção da cobertura e do painel da 1A (28/12/2026)

Mandato CHAMADOS-COR-1A02, às 16h22 de Brasília. O responsável autorizou corrigir AUD-1A02-01 e AUD-1A02-02 no próprio PR #154, até o rascunho com as evidências, e deixou encerrado que:

1. O bloqueio pessoal em um serviço suspende a substituição inteira no setor e não é retirado automaticamente.
2. Substituta impedida não cobre afastamento novo. O afastamento já registrado permanece, e a tela precisa permitir regularizá-lo sem desfazê-lo.
3. A herança de permissões do Painel BUSP fica para PR próprio.

Merge, publicação, migration remota, chave real, semana de observação, Apps Script, outras frentes e etapa 1B continuam sem autorização. Ver [rodada 234](rodadas/2026-12-28-234-chamados-1a-cobertura-e-painel.md).

## Chamados — cobertura entre nomeações e troca em curso na 1A (28/12/2026)

Mandato CHAMADOS-COR-1A03, às 22h31 de Brasília. O responsável autorizou corrigir os dois pontos no próprio PR #154, até o rascunho com as evidências, e definiu que:

1. Nenhum período de chefia fica sem substituição válida por causa de um afastamento novo ou ampliado, inclusive na renovação da mesma pessoa no mesmo setor. Atravessar nomeações não é proibido, e a tela não cria várias substituições sozinha.
2. A troca de uma substituição já começada vale no instante da gravação. Uma data futura é recusada, sem antecipar a escolha em silêncio.
3. AUD-1A02-02, o painel de observação, está encerrado.

Continuam sem autorização: aprovação, merge, publicação, migration remota, chave real, semana de observação, Apps Script, outras frentes e etapa 1B. Ver [rodada 235](rodadas/2026-12-28-235-chamados-1a-nomeacoes-e-troca-em-curso.md).

## Chamados — a substituição vale como foi confirmada, na 1A (29/12/2026)

Mandato CHAMADOS-COR-1A04, à 1h56 de Brasília. A prioridade é a segurança. O responsável autorizou corrigir AUD-1A04-01, as variações confirmadas no mesmo fluxo e a pendência das janelas de edição, no próprio PR #154, até o rascunho com as evidências, e definiu que:

1. A pessoa só recebe os poderes de substituta na nomeação e no período que o responsável confirmou.
2. Se a cobertura mudou e a confirmação deixou de corresponder ao que seria salvo, a gravação inteira é recusada e a tela pede nova confirmação.
3. O pedido da substituição criada com o afastamento pode ganhar os campos necessários para isso. Uma tela antiga, sem eles, é recusada.

Continuam sem autorização: aprovação, merge, publicação, migration remota, chave real, semana de observação, Apps Script, outras frentes e etapa 1B. Ver [rodada 236](rodadas/2026-12-29-236-chamados-1a-confirmacao-da-substituicao.md).

## Chamados · Avaliação e histórico de pessoas (29/12/2026)

O [PR #155](https://github.com/caiolunardi/GRADIP_Plataforma/pull/155) incorporou a [CHAMADOS-ARQ-02](../docs/chamados/avaliacao/CHAMADOS-ARQ-02_AVALIACAO_E_REGISTROS.md) e o [cronograma vigente](../docs/chamados/CRONOGRAMA.md). A numeração abaixo é a dos chamados. Cada etapa exige autorização própria.

| Decisão | Regra ratificada |
| --- | --- |
| D-59 | Avaliação de 1 a 5 estrelas com comentário opcional. Sem questionário. Guardar só o fato |
| D-60 | A etapa 7 (rotina e relatórios) sai do cronograma. Os relatórios ficam para o Hermes, em mandato próprio |
| D-61 | Os chamados são finalizados para guardar dados que possam ser pesquisados e sustentar um raciocínio, e não para implementar o Hermes |
| D-62 | Setores de origem e destino no movimento (1B), desfecho por ciclo, área aguardada e avaliação (etapa 2), conforme §§3.1 a 3.4 |
| D-63 | Chefia em exercício e mestre consultam as avaliações do próprio setor por responsável na conclusão. Cada servidor vê só o próprio resumo, sem comentário ou pedido. O solicitante vê a própria resposta. Sem ranking (§6) |
| D-64 | Lista simples das avaliações para a chefia, com planilha, na etapa 2 (seção 7) |
| D-65 | Corrigir a perda do setor antigo na ficha do servidor, em PR próprio (seção 8) |
| D-66 | A etapa 4 passa a fazer parte da entrega definitiva, porque é ela que leva a avaliação aos formulários |
| D-67 | Pedido cancelado não fica de fora: conta na estatística e também pode ser avaliado. Ajuda a encontrar gargalos administrativos |
| D-68 | As regras `SAT-R01` a `SAT-R15` da seção 4 e o texto da seção 5 |
| D-69 | Os três acréscimos das seções 3.5 a 3.7: resposta pronta usada, lista de entradas que pode crescer e endereço próprio de cada assunto |

### PES-R10 · Frente D publicada pelo PR #156

Mudar o setor ou o cargo de servidor ou docente na ficha encerra o vínculo naquele dia e abre outro, com início no mesmo dia (data de São Paulo). O anterior não é apagado. Completar campo vazio, ou corrigir no mesmo dia o que foi registrado no dia, não abre período; a correção do setor fica na trilha com antes e depois, e a do cargo só com a marca, porque é texto livre (DP-21). Acesso e alcance leem só o vínculo ativo, e os períodos encerrados só são devolvidos a quem alcança todos os setores. [Regra e rastreabilidade](../docs/banco/REGRAS_DE_NEGOCIO.md) · [rodada 240](rodadas/2026-12-29-240-historico-de-setor.md).

A mudança não recupera períodos perdidos. A distinção entre correção e duas mudanças reais no mesmo dia continua em aberto. A proteção do histórico da ressalva 08 foi aplicada no #156.

## Chamados · Frente B, avisos do BUSP ao Apoio Financeiro (29/12/2026)

Às 23h35 de Brasília, o responsável autorizou implementar a Frente B em rascunho:

1. O CPF sai dos e-mails ao Serviço Técnico de Apoio Financeiro e fica só no painel. **Substitui a confirmação de 05/12/2026**, que mantinha o CPF no aviso.
2. O link do painel continua no aviso e passa a ir também no cancelamento.
3. O aviso sai também para aluno sem e-mail da USP, com a resposta para `gradip@usp.br` (AVI-R14).

Integração e publicação continuam com o responsável. Ver [rodada 242](rodadas/2026-12-29-242-frente-b-aviso-busp.md).

## Chamados · Etapa 1B em rascunho e "Ver como" (29/12/2026)

1. **23h32 de Brasília.** O "Ver como" entra na 1B: só o mestre, só leitura, com o que a pessoa escolhida vê.
2. **23h39.** Autorizado programar a 1B em PR próprio e em rascunho. Nada publicado nem ligado antes da semana de observação da 1A.
3. **23h54.** Cinco partes em sequência, cada uma feita e testada antes da próxima, num PR só. No fim, relatório completo e auditoria independente da etapa inteira.

Ver [rodada 243](rodadas/2026-12-30-243-chamados-1b.md).

## Chamados · Ritmo das próximas etapas e integração por agente (30/12/2026)

Horários de Brasília.

1. **9h58.** O responsável autorizou o agente a fazer o merge do que estiver verde e apto: CI verde sobre a main atual e sem conflito.
2. **10h27.** Um comando de publicação só, no fim, seguido do relatório final para a auditoria.
3. **11h06 e 11h09.** Uma etapa por vez, cada uma no próprio PR. Com a CI verde, o agente faz o merge e começa a próxima. A ordem é 1B, 2, 2B, 3 e 4.
4. **A auditoria independente é uma só, no fim**, comparando o que foi feito com a arquitetura. Para estas etapas, substitui a exigência de parecer antes de cada merge ([CONTRIBUTING](../CONTRIBUTING.md)).
5. As etapas 5 e 6, de externos, ficam fora por ora. Dependem de plano pago da Cloudflare, da cota de e-mails medida e de quem confira identidade.

Cada etapa entra desligada. Publicar, ligar chave, ler dado real e atualizar o Apps Script continuam só com o responsável.
