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

O responsável determinou expressamente a permanência de **`gradip-usp.workers.dev`** como subdomínio institucional dos dois Workers GRADIP. `lunarisgestaodetrafego.workers.dev` não é aceitável como URL institucional da plataforma, embora os deploys V3 nessa conta tenham sido tecnicamente bem-sucedidos.

A correção é **operacional de conta Cloudflare**, não rollback de código P3/P3.5 nem renomeação de Worker. Os JSONC não incluem `account_id`; confirmar a conta correta no Wrangler e dashboard, publicar os dois builds nela, preservar os endereços anteriores e registrar novos Version IDs. Proibir alteração global do subdomínio de outra conta ou exclusão de Workers sem autorização explícita. A possível limpeza da conta de destino incorreto é etapa posterior, separada.

## D-028 — GRADIP V3 entregue nos dois Workers institucionais (13/11/2026)

Decisão D-027 atendida operacionalmente após o responsável trocar a autenticação Wrangler para `gradip@usp.br` e selecionar explicitamente `CLOUDFLARE_ACCOUNT_ID=80fa192357019bda58d1f7812ca2d8d9` no PowerShell. V3 Aluno `4d07ceee-f550-4865-8e2c-a1a1dc64e7cf` e Servidores `3223561d-b114-43ac-bf82-78ccd931852c`, ambos em `*.gradip-usp.workers.dev` segundo logs Wrangler 4.162.0. O Aluno teve duas publicações sucessivas; a segunda é vigente. Variável de sessão removida ao final.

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

## Registro técnico — Reauditoria do mandato 12 e próximo ajuste (22/11/2026)

**Não é nova decisão do responsável.** A D-048 foi implementada pelo Claude no PR #22 em `5a21edc` (código `803dc8b`, rodada 073). O auditor emitiu parecer favorável ao núcleo local Gmail e à 0046, com 171/171 testes consolidados e seis provas adicionais. O verificador geral DDL no Windows ainda sai com 1 por C13g, reproduzido também na base; não se declara roteiro integral 0.

A implementação admite previamente o Gmail e seu destino; o primeiro acesso fixa o sujeito em uma conta MANUAL. Operação de PERFIL exige confirmação MANUAL; revogação de admissão usada bloqueia a conta e encerra sessões. O desbloqueio explícito readmite a identidade existente sem reviver a sessão antiga. São escolhas técnicas examinadas, não mudança dos prazos aprovados nem autorização de publicação.

O P3 integral permanece sem aceite. O envio direto está configurado como DOMAIN e conflita com um usuário apenas Gmail. O mandato 13 prepara uma integração compatível, corrige a comparação de relógios e unifica a orientação dos projetos Google, antes da reauditoria e de nova publicação. O motivo persistido genérico da recusa Gmail fica registrado como ressalva não bloqueante.

As 13 migrations remotas permanecem imutáveis. A 0046 está aprovada tecnicamente no recorte local, mas ainda pendente no remoto. D-040, D-042, D-045, D-046 e D-048 continuam válidas. [Rodada 074](rodadas/2026-11-22-074-banco-p3-reauditoria-mandato-12.md) · [Parecer](../docs/auditorias/banco-p3-20261122/PARECER_MANDATO_12.md)


## Registro técnico — Mandato 13 aprovado localmente; homologação em continuidade (23/11/2026)

**Não é nova decisão do responsável.** O PR #22 em `5c8376c` (código `d60b798`, rodada 075) recebeu parecer técnico favorável no escopo local: roteiro original com saída 0, 178/178 testes, 140 registros, migrations 77/77, catálogos 5/5 e seis provas adicionais. O relógio é conferido pelo próprio banco, inclusive com JavaScript ±5 s; a pendência local C13g da rodada 074 foi encerrada.

A implantação pública proposta para o envio recebe somente bilhete/base64; a guarda do Worker continua autorizando o efeito. Interruptor `ENVIO_DIRETO` e validações da fachada foram examinados. O transporte Google, a política Workspace e o token efetivo precisam de H-51 a H-56. Login pessoal e adaptador institucional continuam em projetos e públicos distintos (D-047/D-048). O motivo persistido genérico da recusa Gmail permanece como limitação documentada, sem reclassificação histórica.

As 13 migrations do D1 remoto permanecem iguais às de `2a904de`; a 0046 também não mudou desde o mandato 12 e continua pendente de execução remota pelo responsável. O pacote antigo não deve ser publicado para Gmail. O preparo local foi atualizado para `5c8376c`; não houve aplicação remota, publicação ou merge nesta rodada.

D-040, D-042, D-045, D-046, D-047 e D-048 preservadas. A aprovação das sessões de 8/12 h não aprova automaticamente último uso 5 min, bilhete 10 min ou transferência 120 s. P3 integral segue sem aceite, antes do P4. [Rodada 076](rodadas/2026-11-23-076-banco-p3-reauditoria-mandato-13.md) · [Parecer](../docs/auditorias/banco-p3-20261123/REAUDITORIA_MANDATO_13.md)



## Registro operacional — Preparo 5c8376c confirmado e roteiro 0046 pronto (23/11/2026)

**Sem nova decisão institucional ou de arquitetura.** O responsável confirmou o preparo local da revisão aprovada do mandato 13: `preparo_p3: OK`, Wrangler 4.162.0, bundle OK, consulta pronta e zero operações remotas. O resumo recebido foi registrado com a raiz da pasta privada substituída por `<LOCALAPPDATA>`.

O auditor preparou os invólucros da aplicação exclusiva da 0046, conforme D-040, e validou 26 controles de aplicação, 17 de preflight e um ensaio Wrangler real exclusivamente local 13 → 14 → 14. O último histórico remoto informado permanece em 13; aplicar 0046 e enviar o resumo é a próxima ação do responsável. Nenhum banco remoto, Worker ou Google foi operado pelo auditor. Código e migrations do PR #22 intactos.

A política de sessões e os parâmetros ainda propostos não mudaram. P3 integral continua sem aceite até a homologação real. [Rodada 077](rodadas/2026-11-23-077-banco-p3-preparo-confirmado-0046-preparada.md) · [Roteiro](../docs/auditorias/banco-p3-20261123/APLICAR_0046.md)



## Registro operacional — 0046 aplicada; schema de homologação com 14 migrations (23/11/2026)

**Sem nova decisão de arquitetura.** O responsável executou o roteiro da rodada 077: aplicação OK, histórico 13 → 14, uma migration aplicada, conferência 77/77, catálogo 5/5, FK zero, backup/marcador salvos e segunda aplicação sem pendências. O auditor registrou o resumo enviado no chat, sem acesso remoto ou às saídas privadas. O Worker não foi publicado por esse comando.

O responsável informou uso de esforço alto no GPT-6.1 Sol como preferência de trabalho. A recomendação é manter alto na rotina e reservar máximo a problemas complexos; a preferência não altera critérios de teste/auditoria ou autorizações D-040.

O próximo passo é o cliente OAuth do login, depois configuração/recursos/admissão/publicação e ensaios reais do P3. D-040/D-042/D-045/D-046/D-047/D-048 e os parâmetros separados ainda propostos permanecem válidos. [Rodada 078](rodadas/2026-11-23-078-banco-p3-0046-homologacao-aplicada.md)


## Registro operacional — Cliente OAuth Web confirmado por imagem (23/11/2026)

O responsável confirmou a criação do cliente **Aplicativo da Web** no projeto pessoal de homologação, com as duas origens dos portais previstas. O ID do cliente e seu segredo não são copiados para o Git. A evidência não comprova login funcional nem configuração do Worker.

Não é nova decisão de arquitetura: D-047/D-048 preservadas. Próximo passo é preparar o Apps Script e o diagnóstico da conta institucional, com público distinto do cliente do login. O D1 permanece atualizado com 14 migrations (rodada 078); P3 integral ainda em homologação. [Rodada 079](rodadas/2026-11-23-079-banco-p3-cliente-oauth-web-confirmado.md)


## Registro operacional — HTTP aprovado e admissao inicial preparada (23/11/2026)

Nao e nova decisao de arquitetura. Na retomada, o responsavel enviou o diagnostico HTTP OK 3/3 e autorizou prosseguir com o proximo passo. Encerrada a pendencia HTTP da rodada 082; causa original nao comprovada. Preparado roteiro da admissao inicial pelo gerador de 5c8376c, com backup/bookmark, verificacoes, auditoria e retomada. A aplicacao continua a cargo do responsavel (D-040) e ainda nao foi executada. Login real, adaptador e H/E pendentes; P3 integral sem aceite. Nenhuma autorizacao inferida para merge, producao ou rotacao de chave. [Rodada 083](rodadas/2026-11-23-083-banco-p3-http-ok-admissao-preparada.md).


## Registro operacional — Admissao inicial aplicada e login preparado (23/11/2026)

Responsavel executou 7966b2f: admissao OK/APLICADA, tres perfis ace/int/pes, auditoria registrada, catalogo 5/5, 14 migrations e FK zero. Nao e nova decisao de arquitetura/permissao. Preparado ensaio temporario de login no DOM do portal autorizado, sem deploy e sem transportar o token ao chat/arquivo. Login real/cookie, cliente/ciclo do adaptador e H/E continuam pendentes para aceite integral do P3. [Rodada 084](rodadas/2026-11-23-084-banco-p3-admissao-ok-login-preparado.md).


## Registro operacional — Primeiro login real aprovado (23/11/2026)

Resultado do responsavel: login_p3 OK, EQUIPE, MANUAL, cookie funcionou e saida 200 encerrou a sessao. Nao e nova decisao de arquitetura ou acesso geral; comprova esse fluxo real, nao todas as permissoes/integrações. Preparado cadastro institucional ADAPTADOR_WORKSPACE via INT.CLIENTE.SALVAR, com plano privado persistido e Gmail administrador como ator; cadastro ainda pendente. P3 integral sem aceite. [Rodada 085](rodadas/2026-11-23-085-banco-p3-login-real-ok-cliente-adaptador-preparado.md).


## Registro operacional — Cliente do adaptador configurado (23/11/2026)

Responsavel enviou INT.CLIENTE.SALVAR HTTP 200/SUCESSO: ADAPTADOR_WORKSPACE ativo/configurado, login EQUIPE/MANUAL e saida concluida. Nao e nova decisao de arquitetura. Preparado diagnostico manual em arquivo separado do Apps Script, com ate uma tarefa de homologacao e HTTP/codigos explicitos (P3-OBS-01). Ciclo/Google reais e H/E continuam pendentes; nenhum gatilho autorizado por inferencia, nenhum aceite integral do P3. [Rodada 086](rodadas/2026-11-23-086-banco-p3-cliente-adaptador-ok-ciclo-preparado.md).


## Registro operacional — Conexao do Apps Script confirmada; fixture H-31 preparada (23/11/2026)

Responsavel enviou CONEXAO_OK_FILA_VAZIA, HTTP 200/SUCESSO e zero tarefas: token/transporte passaram; guarda da conta, efeito e conclusao nao exercitados. Preparada carga sintetica H-31 de pasta, com manutencao auditada, backup/bookmark e retomada; responsavel executa conforme D-040. Nao e operacao de negocio nem nova API/migration. Carga/Google reais e H/E pendentes; sem inferir gatilho ou aceite integral do P3. [Rodada 087](rodadas/2026-11-23-087-banco-p3-conexao-ok-fila-vazia-fixture-preparada.md).


## Registro operacional — Primeiro ciclo real de pasta passou (23/11/2026)

Responsavel enviou carga sintetica OK e CICLO_OK_COM_TAREFA: DRIVE.PASTA.CRIAR, reserva/conclusao HTTP 200/SUCESSO. Nao e nova decisao de arquitetura. Preparada leitura de fecho D1; visual da pasta ainda pendente. O resultado cobre esse subcaso, nao todos os H/E nem aceite integral do P3. Sem inferir gatilho, producao ou merge. [Rodada 088](rodadas/2026-11-23-088-banco-p3-ciclo-pasta-ok-fecho-preparado.md).


## Registro operacional — Fecho D1 da tarefa de pasta aprovado (23/11/2026)

Responsavel executou a98cb6b somente de leitura e enviou conferencia_tarefa_p3 OK: CONCLUIDA/NO_DRIVE, uma tentativa com sucesso, nenhuma aberta, reserva encerrada, ID Drive correspondente, conclusao e um evento na trilha, catalogo 5/5, 14 migrations, FK zero. Evidencia recebida, sem reexecucao remota do auditor. Confirmacao visual da pasta ainda pendente; nao e aceite integral do H-31/P3 nem nova decisao de arquitetura. [Rodada 089](rodadas/2026-11-23-089-banco-p3-fecho-pasta-d1-ok-visual-pendente.md).


## Registro operacional — Subcaso H-31 de pasta encerrado (23/11/2026)

Responsavel confirmou visualmente pasta nos recebidos e vazia, com duas imagens. Com ciclo e fecho D1 anteriores, encerrado DRIVE.PASTA.CRIAR do H-31; nao e aceite dos demais tipos ou do P3 integral. Preparado transporte do Web App com envio desligado conforme desenho do mandato 13, sem implantacao pelo auditor. A verificacao/implantacao institucional e o teste reais sao do responsavel; sem inferir mudanca de politica Workspace, conta pessoal, gatilho, merge ou producao. [Rodada 090](rodadas/2026-11-23-090-banco-p3-pasta-encerrada-webapp-desligado-preparado.md).


## Registro operacional — Transporte anonimo do Web App aprovado (23/11/2026)

Responsavel enviou webapp_desligado_p3 OK: HTTP 200, JSON ENVIO_DESLIGADO, sem credenciais/arquivo e com redirecionamento a script.googleusercontent.com. Comprova esse transporte real, nao bilhete/token no doPost/Drive. Nao e nova decisao de arquitetura ou aceite integral do P3. Preparo H-51 completo requer conta Gmail de teste sem acesso institucional conforme roteiro auditado; disponibilidade perguntada ao responsavel. [Rodada 091](rodadas/2026-11-23-091-banco-p3-webapp-desligado-ok-preparo-h51.md).


## Registro operacional — Rodada 092 (23/11/2026)

Outro Gmail proprio de teste informado pelo responsavel, com endereco omitido do Git. Preparada admissao pela receita original H-51: pessoa ficticia + ACE.ADMISSAO.CONCEDER via administrador, sem atribuicoes administrativas ao teste. Validacao local 15/15 e API original/SQLite real com Google simulado. Admissao real pendente. Manter ENVIO_DIRETO ausente ate o ensaio positivo; usar perfil com somente o Gmail de teste, sem acesso institucional. Nao altera decisoes arquiteturais nem comprova H-51 positivo. [Rodada 092](rodadas/2026-11-23-092-banco-p3-admissao-gmail-envio-preparada.md).


## Registro operacional — Rodada 093 (23/11/2026)

Responsavel confirmou admissao real do Gmail de teste pela API: pessoa/admissao SUCESSO HTTP 200, zero perfis concedidos, admissao ativa versao 1 e logout administrativo confirmado. Emails e IDs omitidos do Git. Preparado ensaio H-51 e reapresentacao H-52 com PDF sintetico em perfil de Gmail isolado, sem acesso institucional; abertura/fechamento de ENVIO_DIRETO pelo responsavel. Validacao local 19/19 e API/Nucleo originais/SQLite real com Google/Drive simulados. Envio real e conferencia D1/Drive pendentes. Nao altera decisoes arquiteturais nem aceita P3 integral. [Rodada 093](rodadas/2026-11-23-093-banco-p3-admissao-gmail-ok-envio-preparado.md).


## Registro operacional — Rodada 094 (23/11/2026)

Envio Gmail informado OK: PDF sintetico, bilhete/envio/repeticao HTTP 200, documento correspondente, ja_concluido na reapresentacao e logout confirmado. Fechamento inicial nao aceito (PEDIDO_INVALIDO); JSON final confirmou ENVIO_DESLIGADO. Perfil isolado/ausencia de acesso institucional declarados pelo responsavel. Preparada conferencia D1 somente de leitura (20/20 controles locais; consulta validada em API/Nucleo originais com SQLite real/Google simulado). D1 real e visual do unico PDF pendentes; nao encerra H-51/H-52 ou P3 integral. ENVIO_DIRETO deve permanecer ausente. [Rodada 094](rodadas/2026-11-23-094-banco-p3-envio-gmail-ok-conferencia-preparada.md).


## Registro operacional — Rodada 095 (23/11/2026)

Responsavel confirmou D1 do envio Gmail OK e enviou imagem do PDF de 709 bytes em RECEBIDOS. Falta leitura direta da marca gradipDocumento/unicidade/bytes; funcao manual somente de leitura preparada, 18/18 controles com Google simulado e SHA-256 real. ENVIO_DIRETO continua ausente. Errata documental H-52 nao bloqueante: contador de tentativas mede transferencias abertas (1), enquanto as duas apresentacoes constam nos eventos; codigo original/migrations nao alterados. H-51/H-52 completos e P3 integral ainda nao encerrados. [Rodada 095](rodadas/2026-11-23-095-banco-p3-d1-envio-ok-marca-drive-preparada.md).


## Registro operacional — Rodada 096 (23/11/2026)

Leitura direta do Drive informada OK: marca gradipDocumento, unicidade por marca/nome, 709 bytes, assinatura e hash conferidos, ENVIO_DIRETO ausente. Encerrados H-51 e H-52, este com errata documental nao bloqueante do contador (duas apresentacoes, uma transferencia). Preparadas recusas H-53/H-55 e fechamento com corpo completo; 22/22 controles locais e API/Nucleo/Codigo originais com SQLite real/Google simulado. Execucao negativa real e conferencia D1/Drive pendentes. Nao altera arquitetura nem aceita P3 integral. [Rodada 096](rodadas/2026-11-23-096-banco-p3-h51-h52-encerrados-recusas-preparadas.md).


## Registro operacional — Rodada 097 (23/11/2026)

Responsavel confirmou H-53/H-55 com respostas esperadas, login/logout e ENVIO_DESLIGADO tanto no vazio quanto no corpo completo. Preparado fecho D1/Drive somente de leitura, 20/20 controles runner e 26/26 Drive; consulta validada em API/Nucleo/Codigo originais com SQLite real/Google simulado. H-53 e correlacionado por janela entre login da sessao e emissao H-55, sem usar segredo do bilhete desconhecido. Provas reais de D1/Drive pendentes; nao encerra ainda esses subcasos ou P3 integral. [Rodada 097](rodadas/2026-11-23-097-banco-p3-recusas-ok-fecho-d1-drive-preparado.md).


## Registro operacional — Rodada 098 (23/11/2026)

D1 e Drive das recusas recebidos OK: encerrados H-53/H-55 e parte desligada H-56 no alcance do corpo completo com bilhete concluido. Consolidada matriz unica com os 54 H e 7 E originais em 7 lotes: 4 H encerrados, 7 parciais, 43 pendentes; E-6 condicional nao acionado. Preparado H-54 com 11 min reais e preflight H-56 observado explicitamente; 15/15 controles locais e API/Nucleo/rotina em SQLite real/Google simulado. Nao alterar datas remotas ou antecipar rotina para declarar fecho. Nenhuma mudanca arquitetural/parametro, operacao remota ou aceite integral do P3. [Rodada 098](rodadas/2026-11-23-098-banco-p3-recusas-encerradas-matriz-prazo-preparado.md).


## Registro operacional — Rodada 099 (23/11/2026)

H-54 BILHETE_VENCIDO apos 11 min e fechamento ENVIO_DESLIGADO completo recebidos. Imagens comprovam preflight sem Access-Control-Allow-Origin: H-56 encerrado com provas anteriores. JSON original PENDENTE preservado; avaliacao visual separada. H-54 parcial ate D1/Drive e cron. Matriz: 5 H encerrados, 7 parciais, 42 pendentes; E inalterados. Fecho somente de leitura preparado: 22/22 runner, 26/26 Drive, consulta na API/Nucleo/rotina originais em SQLite real/Google simulado. Nao repetir espera/envio/preflight nem adiantar rotina/datas remotas. Sem mudanca arquitetural, operacao remota ou aceite P3. [Rodada 099](rodadas/2026-11-23-099-banco-p3-prazo-recusado-h56-encerrado-fecho-preparado.md).


## Registro operacional — Rodada 100 (24/11/2026)

Responsavel apresentou D1 e Drive do prazo OK: recusa BILHETE_VENCIDO, transferencia nunca iniciada/tentativas zero, FALHA_TRANSFERENCIA com uma mudanca auditada pela rotina diaria, sem arquivo do prazo e PDF positivo preservado. ENVIO_DIRETO ausente. H-54 encerrado; H-51 a H-56 completos, H-52 com errata documental nao bloqueante. Campos PENDENTE originais preservados, com fecho agregado posterior. Matriz: 6 H encerrados, 6 parciais, 42 pendentes; E inalterados. H-43 de transferencia iniciada sem conclusao continua separado. Saldo L1: H-42/H-43, H-46 e E-4. Somente consolidacao documental; sem mudanca arquitetural, operacao remota, repeticao de teste, antecipacao de rotina ou aceite integral P3. [Rodada 100](rodadas/2026-11-24-100-banco-p3-h54-encerrado-d1-drive-rotina-ok.md).


## Registro operacional — Rodada 101 (24/11/2026)

Responsavel pediu menos fragmentacao e testes agrupados, e autorizou proxima bateria. Adotado preparo/login reaproveitado quando possivel, casos compativeis em sequencia e fecho consolidado, reutilizando provas e prazos em paralelo. Preparados H-46/E-4 juntos: sete casos de formatos/tamanhos, cinco arquivos ficticios novos esperados, guarda original da pagina e bypass controlado para provas do servidor. Plano privado persistido, sem retry/reemissao automatica, logout e envio desligado antes de D1/Drive. 63/63 controles locais e API/Nucleo/Codigo originais em SQLite real/Google simulado; real pendente, matriz sem novas aprovacoes. Nao altera arquitetura, produto, parametros ou criterios de aceite; nenhuma operacao remota pelo auditor. [Rodada 101](rodadas/2026-11-24-101-banco-p3-formatos-tamanhos-agrupados-preparados.md).


## Registro operacional — Rodada 102 (24/11/2026)

Responsavel informou navegador 7/7 e fechamento ENVIO_DESLIGADO OK. Fecho D1 falhou WRANGLER_FALHOU_FECHO. Erro do roteiro: sete SELECTs com UNION ALL excedem limite D1 cinco termos; teste SQLite anterior nao impunha esse limite. Corrigido para sete SELECTs individuais no mesmo comando e classificacao segura do erro. Reproducao local do limite, 23/23 controles runner e integrado originais/140 adulteracoes OK. Stderr privado original nao solicitado/recebido. Retomar somente -Conferir com envio ausente, sem reemitir/reenviar/login, depois Drive. H-46/E-4 ainda parciais; navegador registrado. Sem mudanca arquitetural, criterios relaxados, produto/deploy/merge ou operacao remota pelo auditor. [Rodada 102](rodadas/2026-11-24-102-banco-p3-formatos-reais-ok-fecho-d1-corrigido.md).


## Registro operacional — Rodada 103 (24/11/2026)

Responsavel apresentou fecho D1 e Drive OK. Com navegador anterior, H-46/E-4 encerrados: cinco arquivos validos com hash/bytes/assinaturas e uma transferencia/conclusao cada; HTML sem transferencia/arquivo, excesso sem documento/bilhete/arquivo, positivo anterior preservado e envio desligado. Estado HTML AGUARDANDO_TRANSFERENCIA esperado antes da limpeza, sem criar nova exigencia de prazo para esses casos. Sete SELECTs separados executaram remotamente pelo responsavel; erro de roteiro da rodada 101 superado. Matriz: 7 H encerrados, 5 parciais, 42 pendentes; E-4 encerrado, cinco E pendentes, E-6 condicional. Proximo H-42/H-43 juntos, sem repetir aprovados. Somente consolidacao documental, sem mudanca arquitetural/produto, operacao remota pelo auditor ou aceite integral P3. [Rodada 103](rodadas/2026-11-24-103-banco-p3-h46-e4-encerrados-d1-drive-ok.md).


## Registro operacional — Rodada 104 (24/11/2026)

Proximo bloco autorizado: H-42/H-43 juntos. Preparado ensaio de falha deterministica no editor, Nucleo/fachada/Worker originais e duas fixtures auditadas (backup/bookmark), um PNG novo. Reutiliza provas anteriores de login/emissao/Web App; nao prova gesto literal de fechar aba. Capacidades sinteticas privadas de dez minutos, SQL/D1 apenas hash; nao captura bilhete de usuario nem credencial OAuth. Reserva real 120 s e vencimento real; ENVIO_DIRETO ausente, sem deploy/gatilhos/parametros. H-43 observa cron diario em paralelo. 42 controles e integrado originais/SQLite real aprovados localmente; reais pendentes e matriz sem novas aprovacoes. Nao altera arquitetura/produto/migrations nem autoriza merge/producao. [Rodada 104](rodadas/2026-11-24-104-banco-p3-h42-h43-agrupados-preparados.md).


## Registro operacional — Rodada 105 (24/11/2026)

Responsavel apresentou imagens das duas execucoes e JSONs D1/Drive. H-42 encerrado: exclusao na reserva real 120 s, retomada no mesmo arquivo/zero nova criacao, repeticao, duas tentativas/quatro usos/uma conclusao e hash/unicidade Google. H-43 passou abertura abandonada, recusa vencida e ausencia de arquivo; aguarda somente rotina diaria para FALHA_TRANSFERENCIA auditada e divergencia. ENVIO_DIRETO ausente. Matriz: 8 H encerrados, 5 parciais, 41 pendentes; L1 so H-43 parcial, E-4 encerrado. Seguir L2 em paralelo, sem repetir aprovados ou antecipar cron. Consolidacao documental sem alteracao arquitetural/produto/parametros, operacao remota pelo auditor ou aceite integral P3. [Rodada 105](rodadas/2026-11-24-105-banco-p3-h42-encerrado-h43-aguarda-rotina.md).


## Registro operacional — rodada 106 (24/11/2026)

Autorizado avancar L2 em paralelo a espera H-43. Agrupar H-04d/H-20/H-21 num unico roteiro com dois perfis Chrome e somente pes.LEITOR temporario do Gmail de teste. API original concede/revoga; D1 somente leitura confirma base, eventos, sessoes e retirada. Admissao preservada; ENVIO_DIRETO ausente. 8/8 controles locais nao substituem provas remotas. Sem nova decisao de produto, alteracao de criterios ou aceite. D-040 preservada. [Rodada 106](rodadas/2026-11-24-106-banco-p3-permissoes-agrupadas-preparadas.md).


## Registro operacional — rodada107 (24/11/2026)

L2 interrompido na leitura com perfil depois de administrador conceder/revogar/sair. Retomada apenas se D1 confirmar que a recusa ocorreu fora da janela da atribuicao e nao houver perfil/sessao ativa de teste. Planos anteriores preservados; novos UUIDs em subpasta privada, selecao automatica nos modos do wrapper raiz. Etapas numeradas, confirmacao antes de revogacao e retirada de emergencia preservada. 10/10 controles locais; nenhum aceite remoto ou mudanca de produto/criterios. D-040 preservada. [Rodada107](rodadas/2026-11-24-107-banco-p3-permissoes-retomada-por-ordem-preparada.md).


## Registro operacional — rodada108 (24/11/2026)

Hipotese de ordem anterior nao confirmada pelo preflight107. Ler cronologia e referencias execucao_pedida antes de repetir; limitacao do lookup original reproduzida localmente, causa remota aberta. Modo --diagnosticar exclusivamente SELECT no plano/base raiz, sem IDs/e-mails/credenciais e sem liberar tentativa. 12/12 controles locais; sem mudanca de produto/criterios/aceite. D040 preservada. [Rodada108](rodadas/2026-11-24-108-banco-p3-permissoes-diagnostico-eventos-preparado.md).


## Registro operacional — rodada109 (24/11/2026)

H04d/H20/H21 encerrados pelo diagnostico real e provas ja existentes. Sequencia inicial correta: leituraSUCESSO83 precede revogar85. Novo login87 e recusas referenciadas88–90 cumprem H21; consulta antiga nao reconhecia a referencia. Retirada hipotese de ordem prematura, assumida limitacao do auxiliar; nenhuma nova tentativa necessaria. Retornos originais preservados e criterios do produto intactos. Nao inferir replayH10/C12. Apenas consolidacao documental, sem operacao remota ou teste novo do auditor. [Rodada109](rodadas/2026-11-24-109-banco-p3-h04d-h20-h21-encerrados.md).


## Registro operacional — rodada110 (24/11/2026)

Responsavel autorizou agrupar H07/H08/H09. Um Gmail de teste em duas guias do MESMO perfil Chrome, sem perfis/admin. H08 no Node para ler403 sem interferencia do CORS; H07 token real alterado em um byte, checkpoint D1 antes do login valido, token original apenas em memoria; H09 cookie EQUIPE no ALUNO sem extrai-lo. Fecho combina dois JSONs do navegador e D1/H08.10/10 controles locais, RSA real/verificador/API originais/SQLite isolado; remotos pelo responsavel conforme D040. Criterios/produto/aceite inalterados. [Rodada110](rodadas/2026-11-24-110-banco-p3-h07-h08-h09-agrupados-preparados.md).


## Registro operacional — rodada111 (24/11/2026)

Responsavel pediu testes em comando unico, evitando PowerShell/contas/Console alternados. H07/H08 encerrados pelas provas reais existentes. Preparado H09/H10 em protocolo HTTP remoto com sessao sintetica curta/auditada,backup/marcador e limpeza, sem mudar produto/perfis/admissao. Provas anteriores Google/browser reutilizadas; sessao sintetica nao e novo OAuth ou nova prova de SameSite/HttpOnly. Guardas originais e criterios de H09/replay H10 preservados; remoto ainda pelo responsavel(D040).15/15 controles locais,nenhuma operacao remota do auditor. [Rodada111](rodadas/2026-11-24-111-banco-p3-h07-h08-encerrados-http-unico-preparado.md).


## Registro operacional — rodada112 (24/11/2026)

Export interrompido por indicio de confirmacao interativa. Conferida versao4.162.0 e corrigidas flags especificas: export --skip-confirmation; execute --file --yes, somente no fluxo previamente guardado. Backup obrigatorio,alvo,pessoa ficticia e ausencia de perfis mantidos.16/16 controles locais; diagnostico seguro em falhas. Sem nova autorizacao de alvo/produto,criterio,aceite ou operacao remota do auditor. [Rodada112](rodadas/2026-11-24-112-banco-p3-export-sem-prompt-corrigido.md).


## Registro operacional — rodada113 (24/11/2026)

Responsavel apresentou teste_http_unico_p3 OK no produto 5c8376c: controle EQUIPE202, cookie EQUIPE na origem ALUNO403/PORTAL_DIVERGENTE, saida200/SUCESSO com cookie apagado e replay do cookie antigo403/NEGADO/SESSAO_INVALIDA. D1 confirma carga auditada, sessao correta/encerrada, uma saida API, recusa posterior com evento, zero sessoes ativas/perfis de teste e perfis preservados. Backup/marcador salvos privadamente, catalogo5/5,14 migrations e FK zero.

H09/H10 encerrados no alcance dos criterios originais: protocolo HTTP remoto com sessao sintetica auditada, combinado com provas reais anteriores Google/browser. Nenhum novo login OAuth ou nova prova de SameSite/HttpOnly e alegado. H07/H08 reutilizados; nao repetir este ensaio. Nao e nova decisao arquitetural/permissao nem aceite integral P3. Sem operacao remota do auditor. [Rodada113](rodadas/2026-11-24-113-banco-p3-h09-h10-encerrados.md).


## Registro operacional — rodada114 (24/11/2026)

Preparada conferencia conjunta H04b/H04c, somente leitura do D1 gradip-homologacao pelo responsavel(D040), a partir do plano privado envio-gmail-plano.json ja existente. Um comando PowerShell atualiza tres auxiliares e executa um unico Node; sem navegador/Console, selecao de conta, nova concessao ou novo login. Identidade NULL na concessao e uma reconstrucao historica, explicitamente identificada no JSON: concessao anterior a criacao da identidade e ao consumo, nenhuma inclusao de identidade_id na trilha da concessao e uma unica vinculacao posterior no primeiro login, combinadas com as guardas do codigo original fixado. O estado atual consumido nao e apresentado como retrato anterior. A alteracao original registra anterior NULL por padrao; essa linha sozinha nao prova valor anterior. A conclusao depende tambem da ordem e das guardas ADMISSAO_LIVRE/sem_conta_do_email do produto original, cujo hash e reconfirmado. Nao recriar admissao nem repetir login para preencher historia ausente. Sem nova decisao arquitetural ou relaxamento do criterio. H04b/H04c aguardam leitura real. [Rodada114](rodadas/2026-11-24-114-banco-p3-h04b-h04c-leitura-agrupada-preparada.md).


## Registro operacional — rodada115 (24/11/2026)

Responsavel enviou conferencia_admissao_vinculo_p3 OK, somente leitura do D1 gradip-homologacao no produto fixado5c8376c. Pessoa/concessao API/destino conferem; email omitido na concessao e zero exposicao nos valores/detalhes da trilha examinada. Ordem concessao antes do primeiro login, uma unica vinculacao de identidade_id no evento do primeiro login, identidade criada MANUAL, pessoa correspondente, dominio_hospedado NULL e admissao consumida uma unica vez. Zero perfis vigentes/sessoes ativas no teste, catalogo5/5,14 migrations e FK zero.

H04b e H04c encerrados pelo conjunto das provas reais anteriores e leitura atual. Preservada a qualificacao RECONSTRUIDA_PELA_TRILHA_E_GUARDA_ORIGINAL: identidade NULL na concessao e inferida da cronologia/trilha em conjunto com ADMISSAO_LIVRE/sem_conta_do_email do codigo original fixado. Nao e leitura do valor antigo em snapshot. A linha de alteracao com anterior NULL, preenchido por padrao pelo produto, nao e usada sozinha como prova. Resultado original preservado sem retirar essa limitacao. Sem nova decisao arquitetural ou aceite integral P3. Sem nova operacao remota do auditor. [Rodada115](rodadas/2026-11-24-115-banco-p3-h04b-h04c-encerrados.md).


## Registro operacional — rodada116 (24/11/2026)

Responsavel autorizou gerar um bloco para H22/H25/H26, mantendo a simplificacao operacional. Preparado um unico comando PowerShell/Node contra gradip-homologacao, perfil gradip-institucional, produto original fixado5c8376cb7e91fdb9c7008b9771c09eafba9c30a4. Sem novo navegador/Console/Google e sem publicacao de Worker. Alcance preciso: preparar a operacao no servico original e executar no D1 remoto as instrucoes originais de unidadeDeTrabalho, na mesma ordem e sem mudanca de guardas, com parametros literalizados de forma segura. O transporte das escritas e o import de arquivo do Wrangler (--file --yes --json); nao e uma chamada ao binding DB.batch de um Worker publicado. O arquivo contem a unidade inteira; classificacao SELECT nao e devolvida pelo import, por isso o fecho consulta os eventos/estado realmente persistidos. Nao fabricar resposta HTTP ou usar retorno simulado do batch como prova: servico.executar/decidir nao sao alegados como executados remotamente. As recusas originais usam canal API por serem geradas pelo nucleo de sessao; os eventos de manutencao registram explicitamente que a origem do ensaio e Node/D1 sintetico. Nao comprova gesto literal de pagina aberta, identidade Google nova ou rota HTTP nova; provas anteriores dessas camadas sao reutilizadas sem ampliacao. As linhas H continuam pendentes ate resultado remoto e avaliacao desse alcance, sem alterar o texto esperado original. Sem nova decisao arquitetural ou aceite remoto. H22/H25/H26 permanecem PENDENTES. Matriz17 H encerrados(um com errata),2 parciais,35 pendentes; E4 encerrado,cinco E pendentes,E6 condicional. H43 aguarda rotina diaria em paralelo. P3 integral/P4 pendentes. Nenhuma operacao remota pelo auditor,merge/deploy,migration ou mudanca de produto/criterios/parametros. [Rodada116](rodadas/2026-11-24-116-banco-p3-h22-h25-h26-agrupados-preparados.md).


## Registro operacional — rodada118 (24/11/2026)

Responsavel confirmou continuidade dos testes completos e pediu enxugar/agrupar o que for possivel. Mantido o escopo P3 integral e o gate antes de conectar P4; nao adotado o recorte de piloto sugerido na rodada117. Nao eliminar criterio nem transformar preparo local em aprovacao remota. Retomada automatica restrita ao estado informado na rodada117: resultado anterior DIVERGENTE com etapas vazias, carga reconhecida e quatro pessoas/identidades/sessoes/perfis de propriedade exata, todos encerrados/retirados/bloqueados; nenhum alvo/alteracao/marca/checkpoint, e nenhum evento de prova reservado ou referencia execucao_pedida. Confere no D1 antes de qualquer nova carga. Preserva plano+resultado+leituras+classificacao local dos stdout carga/limpeza em pasta privada, gera nova tentativa com novos UUIDs e liga por hash ao plano anterior; faz outro backup/bookmark antes da carga. Nao reativa as identidades antigas e nao reutiliza evento de manutencao/limpeza. Uma nova tentativa por execucao do comando; qualquer prova/negocio anterior impede a retomada. Resultado OK apenas reconferido sem repetir. Sem estado limpo, faz so limpeza dirigida e interrompe. Alcance mantido da rodada116: servico original prepara em Node,unidades SQL originais executadas por import Wrangler no D1 remoto; nao e nova prova HTTP/OAuth/browser nem DB.batch dentro do Worker publicado. Backup e quatro identidades sinteticas sem credencial utilizavel,sem alterar perfis reais. H26 guarda minuto real no D1. SQLs temporarios removidos; planos/backup/logs privados preservados. ENVIO_DIRETO ausente,sem Google/Apps Script/deploy. Sem mudanca de criterios/arquitetura/aceite. [Rodada118](rodadas/2026-11-24-118-banco-p3-vigencia-retomada-e-lotes-enxutos.md).


## Registro operacional — rodada119 (24/11/2026)

H22: NEGADO ATRIBUICAO_FORA_DA_VIGENCIA na checagem original,recusa previa registrada. H25: preparacao original aprovada,checkpoint anterior,revogacao original pela segunda identidade entre checkpoint e recusa,e NEGADO ATRIBUICAO_REVOGADA dentro da unidade SQL original no D1. H26: preparacao/checkpoint antes de fim_em,espera real de um minuto conferida no relogio D1 e NEGADO ATRIBUICAO_FORA_DA_VIGENCIA pela unidade original,com decisao posterior ao fim. Tres casos com zero alvos criados,zero alteracoes de negocio e zero marcas pendentes. Encerrados H22/H25/H26 no alcance da guarda de permissao e decisao transacional exigidas pelos criterios originais,com falha deterministica automatizada. Preservada a metodologia declarada: servico original prepara em Node,unidades SQL originais executadas no D1 remoto por import Wrangler; a pagina aberta e representada pelo plano original ja preparado. Nao e novo gesto de navegador,login OAuth,chamada HTTP ou DB.batch dentro do Worker publicado. As provas reais anteriores de login/cookie/HTTP continuam separadas; nenhuma extensao indevida delas nem alteracao de produto/criterio. Limpeza auditada e confirmada pelo D1: perfis sinteticos ativos0,sessoes abertas0,identidades sinteticas ativas0. Perfis externos preservados:8 registros externos/3 ativos na comparacao da mesma tentativa; registros da tentativa anterior limpa ficaram no historico e nao sao novos privilegios. Nenhum perfil real foi concedido/revogado nesta rodada. Historico anterior e planos privados preservados; nao repetir este bloco. Sem nova decisao arquitetural ou aceite integral P3. [Rodada119](rodadas/2026-11-24-119-banco-p3-h22-h25-h26-encerrados.md).

## Registro operacional — rodada120 (24/11/2026)

Responsável autorizou automação em Docker e execução pelo Grokbot. Laboratório isolado e mandato em `laboratorio/p3-docker`; produto fixado5c8376c, sem mudança arquitetural ou de critérios. Validado diretamente:178/178 originais,140 casos,17/17 integrações e7/7 controles. Build/run Docker não executados pelo preparador; Grokbot deve demonstrá-los. Preservados20 H fechados e39 itens não condicionais abertos. Redução de trabalho humano é meta mensurável, não equivalência entre simulação e homologação real. Nenhum deploy/merge/D1/Google operado nesta preparação. [Rodada120](rodadas/2026-11-24-120-banco-p3-laboratorio-docker-grokbot.md).

## Registro operacional — rodada121 (25/11/2026)

Revisão independente PR25/27/28/29: H11/H13/H43 encerrados com métodos e limites expressos. H11 usa sessão curta sintética sem mudar480 global; H13 combina amostragem e linhas físicas agregadas do banco inteiro; H43 combina rotina D1 atual e Drive histórico. Reexecução do revisor: drivers40/40, candidato184/184 banco e86/86 frontend (6 novos incluídos). Candidato PR27 aprovado tecnicamente no escopo local; Docker do patch, publicação e homologação continuam separados, sem autorização de merge/deploy por este parecer. Matriz reconciliada:31 H+5 E=36 abertos não condicionais; os10 B4/B5 são um recorte. Não há decisão de reduzir o escopo integral ou dispensar critérios por PASS local. Autorização anterior de configuração, pasta/101 arquivos, lotes e dois e-mails de teste mantida, sem pedidos repetidos. Sem operação remota do revisor. [Parecer](../docs/auditorias/banco-p3-continuidade-20261125/REVISAO_PR27_PR28_PR29.md).

## Registro operacional — rodada122 (26/11/2026)

Relatório pós-t26u do executor revisto:fechos H33/H34/H44/H47; H31 parcial5/7. Preservadas decisões relatadas t31u/t33u:sem terceiro envio,sem alargamento do alvo para H30,sem inserção dirigida de tarefa H41; H30/H32/H41 não executados. B4 encerrado operacionalmente no D1 com FAIL do driver preservado. Sessão de ensaio e leitura t3 ainda a conferir; limpeza D1 não apaga Drive nem encerra login. GRA publicado em homologação por autorização t26u relatada; não há autorização nova de deploy/merge/restore neste parecer. Saldo integral32 abertos. Fonte original privada não publicada; síntese em [revisão](../docs/auditorias/banco-p3-continuidade-20261125/REVISAO_POS_T26U_20261126.md). Nenhuma operação D1/Google pelo revisor.

## Registro operacional — rodada123 (26/11/2026)

PR32 revisado em `ae2a82ef8c1df9f64d94ef4ca9ae749895625544`:H31 encerrado7/7 por prova composta,sem repetir pasta histórica; S1 aceito somente em páginas pequenas2/8/8.11 hashes/tamanhos e3 blobs históricos conferidos. t3 resolvida sem efeitos. Expiração da sessão administrativa ainda aguarda prova; previsão não é encerramento. Preservados FAIL do driver,limites de dois envios e restrições H30/H32/H41. Saldo31 não condicionais abertos; B5/S2–S4 pendentes. Sem nova decisão de arquitetura,autorização de merge/deploy ou operação D1/Google pelo revisor. [Parecer](../docs/auditorias/banco-p3-continuidade-20261125/REVISAO_PR32_FECHO_H31_20261126.md).


## Registro operacional — rodada124 (26/11/2026)

Responsável aceitou avançar no preparo independente do B5. LA agrupado para H12/H23/H24/H04e: identidades e sessões sintéticas próprias, sem uso das contas reais, com gates do PR25, backup/jornal/limpeza dirigida. 53/53 testes Linux nativo; gate Docker/Windows e execução remota ainda são etapas do Grokbot. H12 exige complemento real de login e conserva PARCIAL/FAIL no host. Não há fecho novo nem alteração dos critérios; saldo31 preservado. Organizados aliases de contas e medições, sem criar conta/OAuth/gatilho, sem novo e-mail, merge/deploy/restauração ou operação remota do preparador. [Relatório](../docs/auditorias/banco-p3-continuidade-20261125/LA_PREPARO_20261126.md) · [Encaminhamento](../docs/auditorias/banco-p3-continuidade-20261125/MANDATO_LA_GROKBOT_20261126.md).


## Registro operacional — rodada125 (26/11/2026)

PR34 `69298a2` revisto:15 arquivos,13 hashes/tamanhos corretos,53 casos únicos iguais nos JUnit Windows/Docker. Correção CRLF do runner aceita; base_digest nulo preservado; nenhuma mudança de produto/LA. Encerrados H23/H24/H04e por prova API/D1 sintética com equivalência explícita. H12 parcial até login Google real correlacionado ao próprio bloqueio; H04f/H48/H49 pendentes. FAIL/exit2 LA preservado; limpeza confirmada e digest externo igual antes/depois/carga/limpeza. Saldo28 não condicionais:23 H(22 pendentes+1 parcial)+5 E. B5/S2–S4 e prova de expiração da sessão ainda pendentes. Errata não bloqueante da base main corrigida no parecer pela base efetiva PR33. Restrições/teto2 envios mantidos; sem nova autorização de deploy/merge/restore ou operação D1/Google pelo revisor. [Parecer](../docs/auditorias/banco-p3-continuidade-20261125/REVISAO_PR34_FECHO_LA_20261126.md).


## Registro operacional — rodada126 (26/11/2026)

Prova complementar PR32 em38b3aa8 aceita para a sessão EQUIPE com cookie perdido: encerradaEXPIRACAO às20:20:03.375,eventoseq171 ROTINA_AGENDADA no mesmo instante,expiradas1; leitura após20:32,três hashes conferidos. Correlação por instante/contagem explicitada,sem vínculo direto por entidade_id. Nenhuma intervenção para forçar o encerramento relatada. Pendência operacional encerrada; saldo28 preservado,sem novo fecho H/E. Relatório31 é corte histórico anterior ao PR35. H12/B5/S2–S4 e restrições anteriores mantidos. Sem operação remota,novo teste,merge/deploy pelo revisor. [Revisão](../docs/auditorias/banco-p3-continuidade-20261125/REVISAO_EXPIRACAO_SESSAO_20261126.md).


## Registro operacional — rodada127 (27/11/2026)

B5 dia1 relatado: carga antes da diária,um ciclo manual,primeira página100 com86/105 H45,dois sinais E3 e4/4 âncoras totais exportadas. H36 retida; checkpoint FAIL/exit3 esperado; sem limpeza final/fecho. Relato anexo conferido por coerência,sem D1/Google ou acesso aos artefatos privados pelo revisor. Mesma fixture para28/29,sem simular dias ou repetir carga; fecho e restaurações depois. Saldo28 preservado;31 do anexo é desatualizado. Nenhuma mudança de critério,produto,autorização ou operação remota do revisor. [Checkpoint](../docs/auditorias/banco-p3-continuidade-20261125/B5_DIA1_REVISAO_20261127.md).


## Registro operacional — rodada128 (27/11/2026)

Revisão documental do relatório t49u: H02/H50/H06 encerrados nos comportamentos relatados, sem leitura independente de D1/Google ou dos originais privados; H01/H39/E2 parciais,E7 parcial. Saldo25 não condicionais(20H+5E),cinco no B5. Critérios e produto preservados; nenhuma equivalência sintética nova. SameSite completo, contagem64/65, diária/plano CPU, painel Apps Script e quatro expirações reais permanecem complementos. Cookie exposto com saída relatada exige correlação privada exata, sem coletar/reenviar valor. Não tratar pendências operacionais como limpeza já confirmada. Cadastro pessoal MANUAL mantido conforme aceite do responsável relatado pelo executor. B5 mesma fixture,S2–S4 posteriores,H12 parcial,teto2/2 mantidos; sem nova autorização de merge/deploy/plano pago ou operação remota pelo revisor. [Revisão](../docs/auditorias/banco-p3-continuidade-20261125/REVISAO_T49U_20261127.md).


## Registro operacional — rodada129 (27/11/2026)

PR36 conferido em992f1a19:13blobs,JSONL/hash/64amostras/estatísticas corretos; versão37d47335 coerente,Worker eD1 distintos. Sem novo fecho,saldo25. E2 não depende de esgotar cota: dois formatos documentados de exceção falham na classificação local(GRA-COTA-01),com controle rate correto. GRA-AUD-01 confirmado na trilha. Reparos de produto separados,sem publicação durante B5. Coletor tem parada global por nome(LAB-T82-01); patch por PID candidato requer verificaçãoWindows. Painel E2 de39execuções relatado,extrato posterior ainda pendente; quatro expirações/cookie/plano/diária/H01 pendentes. Nenhuma nova decisão arquitetural,contratação,merge/deploy ou operação D1/Google do revisor. [Revisão](../docs/auditorias/banco-p3-continuidade-20261125/REVISAO_PR36_T82U_20261127.md).


## Registro operacional — rodada130 (27/11/2026)

Relatório final do responsável registra WorkersFree (t84u) e decisão t88u:otimizar primeiro,contratarPaid antes da produção na conta institucional,pelo próprio responsável. Decisão relatada,sem nova leitura obrigatória ou contratação. E7 permanece parcial e requer prova técnica posterior. PR36 d46fea32 conferido; coletorPID aceito no alcance da simulaçãoWindows,sem fechoH/E;saldo25. Preparado mandato local para GRA-AUD-01/GRA-COTA-01/CPU,sem deploy/merge e sem mudar B5. Comparativo de CPU identifica runtime/processo; mesmos selos somente sobre mesmojournal,caches isolados. Cookie indisponível não será recolhido:contenção do universo8 pode ser registrada se delimitado/encerrado,sem alegar correlação individual exata. Pendências e restrições anteriores mantidas. [Revisão](../docs/auditorias/banco-p3-continuidade-20261125/REVISAO_PR36_T83_T88_20261127.md).
