# Migração funcional — formulários e gerenciadores

**Data:** 30/11/2026. **Estado:** planejamento solicitado pelo responsável; não é autorização de publicação nem declaração de funcionalidades já entregues.

**Atualização B7 — 03/12/2026:** candidata em `feat/b7-colacao-diplomas-20261203`, sobre `main` `4a566b5`. O head `7c19378` foi revalidado como APTO pelo Grok e publicado para avaliação segundo o log do responsável, antes do aceite/merge. A primeira configuração revelou bloqueio do calendário COL, corrigido em `adad4a2`, com prova da configuração pela interface; aguarda republicação/reteste. A homologação institucional continua pendente. [Contrato](../formularios/COLACAO_DIPLOMAS.md) e [correção/evidências](../correcoes/b7-calendario-20261203/RELATORIO.md). As descrições abaixo conservam a base histórica do planejamento de 30/11.

**Diretriz do responsável, reforçada em 03/12/2026:** toda implementação de formulário deve funcionar de ponta a ponta no app, das configurações às funcionalidades. Formulário, configurações operacionais, gerenciador e integrações pertinentes são uma entrega conjunta. Receber pedidos sem permitir configurar o serviço e concluir o atendimento não encerra a entrega.

**Premissa permanente reafirmada em 04/12/2026:** seguir os contratos, as regras de negócio e as funcionalidades já estabelecidas no legado, com as mudanças previamente autorizadas. Cada entrega registra fontes e correspondência com a implementação/testes; aviso, menu, rota, filtros e atendimento fazem parte da jornada. [Critérios de paridade com o legado](PREMISSA_DE_PARIDADE_COM_LEGADO.md).

**Ordem vigente decidida em 04/12/2026: B10 → B8 → B9.** B11 fica para depois desses pacotes e da especificação que o responsável preparará para a grade, incluindo áreas próprias de secretarias e docentes, permissões e preenchimento. B10 entrega a Estrutura Curricular e sua base de preparação da grade, sem antecipar esse fluxo. Os números B8–B11 continuam sendo identificadores, não ordem de execução.

## 1. Base desta proposta

- **Legado:** `caiolunardi/Sistemas_IPUSP_GoogleScript`, `main` fixado em `01f944dd429880365e681a8cfb2c3746f5243930`.
- **Portal novo:** `caiolunardi/GRADIP_Plataforma`, revisão documental `9a614428a52633b1e2cddfd76ecf8285fca39d17`; o produto publicado informado pelo responsável é `057eb8a3aaf2f5122e21fb83621b585e3522f55d`.
- **Base real:** Pessoas importadas e permissões por pessoa/setor; última publicação informada com 18 migrations, FK zero e importação não repetida. TRT é ensaio exclusivo da identidade mestre original. A tela de períodos está publicada; não tornou outros formulários funcionais.
- **Leitura dirigida:** catálogo/arquitetura, manuais, contratos, fluxos e funções de validação, gravação, atendimento, encaminhamento e análise. Inventário de consulta em [MATRIZ_REGRAS_MIGRACAO.md](MATRIZ_REGRAS_MIGRACAO.md). Não houve acesso às implantações Google nem leitura de dados reais nesta rodada.

O legado mistura descrição de produção, fontes mais novas e contratos históricos. Por exemplo, a Colação 2.x possui código no Git, mas páginas do legado ainda a descrevem como candidata/em PR. Adotar a fonte e a decisão funcional identificadas, sem presumir que todo o `main` esteja implantado. Regras extraídas do código são comportamento observado, não comprovação normativa acadêmica.

A arquitetura de dados nova já contém propostas de `ec`, `rc`, `exc`, `trp`, `hab`, `col`, `dip` e `gh`. **DDL proposto e operação registrada não significam módulo implementado.** Hoje o código de domínio conectado é TRT; o resto precisa de operações, páginas, integrações, autorização e migrations efetivas.

## 2. Unidade de entrega obrigatória

Cada pacote termina com este circuito completo:

1. A equipe configura o serviço pelo app: habilitação, períodos, referência acadêmica, regras, modelos, destinos e opções aplicáveis. As configurações são autorizadas, validadas, persistidas e continuam corretas após recarregar.
2. Aluno autenticado abre o serviço no prazo correto; os dados confiáveis do cadastro são pré-preenchidos sem permitir assumir a identidade de outra pessoa. Calendário, permissão e modo de ensaio são respeitados.
3. O servidor valida, registra uma única solicitação e devolve comprovante persistido. Repetir a mesma intenção confirma o mesmo pedido.
4. O pedido aparece no gerenciador autorizado e no contador da equipe, com campos, anexos e ações suficientes para concluir o atendimento real.
5. A equipe atende com controle de versão, autoria e histórico. Observações internas e comunicações ao aluno são distintas.
6. O aluno acompanha o resultado em Meus pedidos; documentos, recibo e aviso funcionam quando fizerem parte do serviço. Falha de integração não apaga pedido nem decisão; retomada/reenvio seguem as regras do serviço.
7. Histórico/pendências do legado entram com origem e datas preservadas antes da virada daquele serviço. A fonte de escrita ativa fica inequívoca.
8. Formulário, configurações **e** gerenciador são conferidos e publicados como um pacote. Configuração ou integração ainda pendente mantém o estado de entrega parcial.

### Prova mínima para encerrar cada formulário

- Uma jornada integrada começa com o serviço ainda não configurado e percorre sua configuração inicial pela interface, o envio, o atendimento e o acompanhamento. Depois de salvar, recarregar para comprovar persistência.
- Preparação de infraestrutura e identidades fictícias é permitida. SQL de ativação, calendário, referência ou modelos não substitui a etapa correspondente do teste pela interface. Asserções isoladas ou testes de um pedido já configurado não bastam para comprovar o circuito completo.
- Conferir também conta sem permissão, serviço fechado e falha/retomada das integrações pertinentes, preservando versões, dados e histórico.
- Registrar revisão, comandos, resultado das etapas e limitações. Separar testes locais com integrações simuladas da homologação dos recursos reais; pendências dessa homologação permanecem visíveis até a conclusão.
- Cada mandato de implementação e revisão deve incluir expressamente configurações, formulário, gerenciador e integrações do serviço. A quantidade de testes aprovados não substitui a evidência de cada etapa.

O portal organiza os processos. Concluir um atendimento registra a ação do servidor; **não efetiva automaticamente matrícula, exclusão, trancamento ou colação no Júpiter**. A extensão Chrome continua outro projeto do roadmap, com preenchimento assistido e confirmação humana.

## 3. Inventário e situação de partida

| Família/capacidade | Evidência no legado | Situação do portal novo | Entrega necessária |
| --- | --- | --- | --- |
| Trancamento Total | Formulário e gerenciador versionados; conclusão/reabertura e aviso independente. | Recebimento, fila, acompanhamento e calendário publicados **no ensaio do mestre**. Não há paridade de recibos/avisos/relatórios de produção. | Fechar o par e a comunicação, importar o histórico aplicável e fazer a liberação operacional prevista para alunos. |
| Abertura de Habilitações | Formulário e gerenciador, inclusive histórico 2021–2022 e relatórios. | Prévia; domínio `hab` ainda não implementado. | Pedido + gerenciador completo, com Bacharelado/Licenciatura e histórico. |
| Exclusão de Disciplinas | Formulário com regras detalhadas; **gerenciador fora do repositório**. | Prévia; `exc` proposto. | Confirmar atendimento real e entregar formulário + fila por pedido/itens, sem confundir com trancamento. |
| Trancamento Parcial | Formulário detalhado; **gerenciador fora do repositório** e estados posteriores não documentados. | Prévia; `trp` proposto e incompleto de propósito. | Levantar decisões/estados e fechar o atendimento, sem deixar pedidos eternamente pendentes. |
| Colação de Grau + Diplomas | Formulário 2.x, fila de identificação, encaminhador e gerenciador de quatro etapas; versões/implantação precisam ser distinguidas. | Prévias; `col`/`dip`/`rc` ainda não implementados. | Pacote integrado, com cadastro pendente, documentos, análise, quatro etapas, documentos gerados e comunicação. |
| 2ª via do BUSP | Card, chave lógica e leitura de pendência; **formulário e gerenciador sem fonte**. | Prévia, sem domínio próprio implementado. | Levantar o processo; entregar os dois lados, inclusive pagamento/comprovante somente se a regra real exigir. |
| Intercâmbio — inclusão/exclusão | Card agregado, chave e leitura de pendências; **formulários e gerenciadores sem fonte**. | Prévia agregada. | Duas modalidades com prazos e atendimentos próprios; definir público/autenticação antes de implementar. |
| Pessoas | Busca, ficha, exportação e fila de conferência cadastral da Colação. | Base real, ficha, busca, matriz e conferência de dados existentes. | Completar filtros de ingresso/exportações e acrescentar a fila de identificação dos pedidos; esta não é a conferência de campos faltantes já existente. |
| Catálogo/Estrutura Curricular | Base de disciplinas, importações CSV/PDF/OCR, ajustes e preparação de grade. | Prévias; `ec` proposto. | Catálogo mínimo primeiro; ferramentas completas de estrutura em pacote posterior. |
| Regras Curriculares + contagem | Configurador de regras da equipe, simulador do aluno e motor de histórico do Diplomas. | Prévias; `rc` proposto. | Gerenciador de regras + simulação; depois integrar análise de histórico com o mesmo conjunto versionado. |
| Grade horária | Preparação/envio, preenchimento das secretarias, proteção, auditoria, consulta pública e PDF. | Prévia visual; fluxo departamental ampliado também é proposta. | Equipe/secretarias e consulta pública operacionais juntas, preservando escopos por departamento. |

São **sete famílias de pedidos**, com duas modalidades de Intercâmbio, mais as capacidades administrativas/de consulta que as sustentam. Ofícios autônomos, aproveitamento de estudos e trâmites financeiros ampliados são evoluções adicionais: não possuem, neste inventário, um sistema legado completo a simplesmente portar.

## 4. Cronograma por entregas

A ordem privilegia pares utilizáveis cedo, reaproveitamento e fechamento das dependências. **Rodada** significa implementar/corrigir um pacote, validar e obter a conferência funcional pertinente; não equivale a uma mensagem, commit ou dia.

As quantidades abaixo são **estimativas de engenharia iniciais**, não medições do repositório nem promessa de duração de execução de IA. Consideram uma frente principal de implementação e revisão independente do pacote. Revisar as faixas após fechar TRT e Habilitações.

| Ordem | Pacote e entrega conjunta | Dependências | Rodadas estimadas | Condição de saída |
| --- | --- | --- | --- | --- |
| B0 | Revisão do pacote publicado, plano de corte e preparação das integrações comuns. Levantamento dos gerenciadores ausentes começa em paralelo. | Estado atual publicado. | 1 | Correções críticas tratadas, fonte/ambiente identificados e um fluxo de integração comprovado sem repetir toda a campanha P3. |
| B1 | **Trancamento Total + gerenciador completo.** | B0; Pessoas/ACE/SOL existentes. | 1–2 | Solicitar → recibo → fila → concluir/reabrir/avisar → acompanhar, com relatórios e dados legados necessários. Ensaio só sai quando o pacote estiver pronto para liberação. |
| B2 | **Abertura de Habilitações + gerenciador.** | B1 para reutilizar atendimento/comunicação; cadastros institucionais. | 1–2 | Bacharelado/Licenciatura, confirmação de repetido, notas, avisos, relatórios e histórico antigo só para leitura. |
| B3 | **Catálogo de disciplinas mínimo + administração da base e complemento de Pessoas.** | Cadastro de cursos/habilitações. | 1–2 | Importar/conferir código, nome, créditos, situação e códigos antigos; formulários consultam API restrita aos campos necessários. Incluir filtros por ingresso e exportação de Pessoas. Não exige portar todo o OCR curricular. |
| B4 | **Exclusão de Disciplinas + gerenciador.** | B3; retificação por semestre; levantamento do atendimento ausente. | 1–2 após levantamento | Pedidos com 1–6 itens/turmas, ordem de chegada, processamento por item e encerramento coerente; Meus pedidos atualizado. |
| B5 | **Trancamento Parcial + gerenciador.** | B3/B4; estados e resultados reais levantados. | 1–2 após levantamento | Preferência das disciplinas preservada e equipe consegue decidir/registrar resultado e comunicar. Não impor deferimento automático por créditos. |
| B6 | **Regras Curriculares + simulador de créditos do aluno.** | B3; currículos de referência necessários às regras. | 2–3 | Equipe administra os conjuntos e o aluno simula usando somente regras ativas, sem gravar dados da simulação. Base pronta para análise do Diplomas. |
| B7 | **Colação + gerenciador de Colação/Diplomas + fila de identificação em Pessoas.** | B0/B6; documentos/Drive/templates/contatos configurados. | 4–6 | Protocolo mesmo com cadastro pendente, anexos/versionamento, conferência cadastral, encaminhamento, quatro etapas, análise e documentos/avisos funcionais. Não liberar o formulário isolado. |
| B10 | **Estrutura Curricular completa + dados de preparação da grade.** | B3/B6. | 3–5 | CSV/PDF/OCR, prévia confirmada, alterações/ajustes separados, currículos e oferta efetiva; dados de preparação preservados, sem implementar o preenchimento departamental ou as permissões do B11. |
| B8 | **2ª via BUSP + gerenciador.** | Levantamento externo concluído; integrações exigidas pelo processo. | 1–2 depois de dimensionar | Fluxo real completo da solicitação à entrega/encerramento, com comprovantes se aplicáveis. |
| B9 | **Intercâmbio: inclusão e exclusão + gerenciador das modalidades.** | Levantamento, público/autenticação e calendário de cada modalidade. | 2–3 depois de dimensionar | Cada modalidade tem prazo, campos, decisões e acompanhamento próprios; sem mistura de inclusão e exclusão. |
| B11 | **Áreas de secretarias e docentes + fluxo da grade + consulta pública. Adiado.** | Após B8/B9; base B10 e nova especificação do responsável sobre áreas, permissões, preenchimento e etapas; armazenamento por setor. | A redimensionar depois da especificação | Fluxo especial da grade implementado conforme o prompt futuro, com áreas próprias de secretarias/docentes, escopos, administração/consolidação e publicação definidos; Drive por setor e preservação de versões. O protótipo não define essas decisões. |
| B12 | Fechamento da migração e operação. | Pares publicados; pendências de fonte resolvidas. | 1 | Contadores coerentes, fontes antigas identificadas como arquivo/legado, rotinas/recuperação conferidas e saldo explícito do que é evolução nova. |

**Faixa histórica inicial de 30/11, não recalculada para o novo B11:** 22–36 rodadas para o conjunto, sendo 15–25 até os pedidos B1–B9, incluindo as bases compartilhadas. BUSP/Intercâmbio têm faixa provisória: sem regras/código não há estimativa fechada. Pendência de um deles não paralisa os demais. O total deverá ser revisto após a nova especificação do B11.

### Visão de calendário para organizar o trabalho

Se conseguirmos sustentar **3–4 rodadas completas por semana**, sem esperar acesso/insumos/revisão, a faixa corresponde a cerca de **6–12 semanas para o conjunto**. É uma conversão de capacidade hipotética; não uma data contratada. As primeiras entregas são TRT e Habilitações, não o fim desse prazo.

| Marco relativo | Resultado que buscamos |
| --- | --- |
| Primeiras 3–5 rodadas | B0–B2: TRT fora da condição de mero ensaio e Habilitações com atendimento completo. |
| Primeiras 6–11 rodadas | B3–B5 também entregues: catálogo, Exclusão e Parcial, desde que os gerenciadores ausentes tenham sido levantados. |
| Primeiras 12–20 rodadas | Regras/simulador e Colação/Diplomas integrados, sem pendência de infraestrutura documental. |
| Rodadas seguintes | Ordem vigente: B10 → B8 → B9. B11 depois, com a especificação do responsável para as áreas e o fluxo da grade. |

Não esperar uma grande publicação no final. Cada par concluído pode entrar em operação e já economizar trabalho do setor. Se o calendário acadêmico exigir Colação antes de outro serviço, antecipar o **pacote B6+B7 inteiro**, sem separar formulário e atendimento.

## 5. Regras e acabamento por pacote

### B0/B1 — fechar o que já está de pé

O TRT atual não deve ser chamado de produção acadêmica: o wrapper mantém o ensaio do mestre, o envio não emite e-mails e o gerenciador cobre atendimento básico. Completar o aviso independente da conclusão, o recibo ao e-mail da sessão e CC para contato diferente, registro do estado de entrega, relatórios e o que faltar da paridade escolhida. Notas só entram onde houver requisito, separadas do texto público.

A comunicação usa `int`/adaptador e fila existentes. Comprovar que a **instância real atual** consome suas tarefas no ambiente correto; resultados da antiga homologação P3 são evidência de componentes, não prova de conexão automática ao novo banco. Não ativar envios enquanto o TRT ainda for ensaio. Usar uma prova pequena e controlada de recibo/aviso, sem refazer dezenas de testes OAuth.

A confirmação de pedido TRT pendente permanece. O gerenciador registra atendimento humano e nunca afirma ato efetivado no Júpiter somente porque recebeu o requerimento. Na liberação, a elegibilidade de alunos e o tratamento de cadastro incompleto precisam estar explícitos; não remover simplesmente todas as guardas do piloto.

### B2 — Habilitações

Preservar seleção de Bacharelado e/ou Licenciatura, histórico do próprio solicitante, declaração, ano de ingresso e informação sobre trancamento anterior. Novo pedido que coincida com habilitação já pendente exige confirmação no servidor. Concluir e avisar são ações independentes.

Pendentes, concluídos, notas, busca, relatórios e histórico 2021–2022 acompanham a migração; histórico antigo não vira registro editável por acidente. Relatório por habilitação pode somar mais que o total de pedidos, porque um pedido pode conter duas.

Há diferenças históricas entre contador do painel e gerenciador e entre datas de reabertura de HAB/TRT. Registrar o mapeamento aceito; não alterar silenciosamente a regra ao padronizar componentes.

### B3–B5 — disciplinas, Exclusão e Parcial

Completar a paridade do Gerenciador de Pessoas que serve a esses atendimentos: filtro por ano/semestre de ingresso combinado com busca e exportação CSV/PDF do resultado **inteiro**, não apenas da página visível. Reaproveitar a ficha, cores de vínculo e permissões já entregues. Exportação consulta os filtros no servidor conforme o acesso atual, sem transformar uma lista arbitrária enviada pelo navegador em fonte de dados do cadastro. A fila de identificação da Colação entra em B7.

O catálogo mínimo precisa funcionar administrativamente: importação com prévia, origem, aliases e conferência, sem depender de futura extensão Chrome ou do pacote completo de OCR. Código cadastrado usa nome/creditagem da base; código externo pode receber nome declarado, como no legado. Não reescrever retroativamente o conteúdo de pedidos históricos quando um código mudar.

Exclusão: 1–6 disciplinas, turma livre até 20 caracteres, habilitações, ingresso, previsão de conclusão e ciência. Distinguir a janela do formulário das datas de retificação do semestre; o texto do requerimento usa ambas. Pedido concluído pela última disciplina e processamento irreversível são comportamentos documentados; demais decisões do gerenciador ainda precisam de fonte/validação.

Parcial: créditos declarados 1–99, pergunta sobre ficar com menos de 12, conclusão do curso e ordem de preferência de até seis disciplinas. O legado **não conhece a matrícula real**, portanto “menos de 12” é uma resposta do aluno, não uma regra de deferimento automático. Pedidos múltiplos no prazo são permitidos. Os estados/resultados administrativos seguintes não podem ser inventados.

### B6 — regras e simulação

Gerenciar dicionário, requisitos, disciplinas/grupos e conjuntos por curso/habilitação/currículo, com RASCUNHO/ATIVO/INATIVO e revisão auditada de ativo. Conjunto usado por análise não perde sua proveniência ao ser corrigido. Definir seleção sem ambiguidade, inclusive currículos antigos ainda ativos.

No simulador: branco vale zero; obrigatórias são exatas; excedente eletivo compensa livres só quando configurado; conferir cada habilitação por suas regras; grupos ONE_OF/MIN_COUNT/MIN_CREDITS. Operador não suportado não pode produzir um falso cumprimento. Cálculo fica no navegador, sem enviar/gravar as respostas digitadas. Não é deferimento nem histórico oficial.

### B7 — Colação e Diplomas, um único lançamento operacional

Subetapas internas de desenvolvimento, sem liberar só o formulário:

1. Recebimento/versões/documentos e prazo de colação com **semestre de referência explícito**, mesmo atravessando ano.
2. Conferência de identificação acessível pelo pedido em Diplomas, reutilizando a fila restrita e a permissão de edição de Pessoas: vincular/criar/rejeitar com versão e motivo, sem cadastrar a pessoa automaticamente pelo formulário. Notificação, selo do menu e entrada com filtros também fazem parte da jornada.
3. Encaminhamento idempotente e quatro etapas do gerenciador: **Dados Pessoais → Histórico Escolar → Colação → Diploma**, incluindo retornos permitidos.
4. Reuso de documentos da própria pessoa e proveniência por pedido/versão; upload novo não apaga evidência de colação anterior. Pastas de Pessoas já importadas são referências a preservar, não pastas a recriar.
5. Motor de análise, PDF/extração, conjuntos/revisões estáveis, resultados **APTO/NAO_APTO/CONFERIR**, relatórios e revisão humana.
6. Certificado, ofício do processo, lista de formandos, convocação e aviso de diploma; ações em lote com resultado por item e proteção contra repetição.

A falta de cadastro confirmado **não impede protocolar** a Colação no prazo. Isso exige ajustar o caminho de entrada atual: o wrapper da base real hoje exige cadastro/vínculo para admitir aluno. A exceção deve servir apenas ao recebimento/consulta própria de Colação e à conferência, sem conceder acesso à equipe, cadastro definitivo ou documentos de terceiros. Login Google por contato alternativo já autorizado continua preservado; copiar a restrição literal `@usp.br` de todo `.gs` seria regressão.

Protocolo, cadastro confirmado e deferimento acadêmico são estados diferentes. Correção pelo aluno só no prazo, com titularidade e enquanto a conferência não começou; nova versão, sem apagar decisões. Concorrência com início da conferência pode reter a correção para a equipe.

Validar conteúdo real PDF/JPEG/PNG e limites do contrato atual de `doc`; não copiar o limite antigo de 15 MB/MIME declarado do gerente em cima da política de 10 MiB/5 arquivos com SHA-256 já proposta/testada. Falha de transferência fica explícita e recuperável. O protocolo pode permanecer válido, mas o processo não avança fingindo que os documentos já chegaram.

Reaproveitar funções deterministas e casos do motor legado. Adaptar persistência/autorização e tornar versões reproduzíveis; não reescrever o motor acadêmico inteiro por estética de arquitetura. Não alterar regra acadêmica para fazer os testes passarem.

### B8/B9 — serviços sem fonte completa

Reservar o levantamento no B0, sem esperar chegar a este ponto. Só dimensionar definitivamente após conferir campos, situações, responsáveis, regras, comunicação e dados de origem. Taxa de BUSP, comprovação de pagamento e integração financeira são **a confirmar**, nunca requisitos inferidos do nome.

Intercâmbio precisa separar inclusão/exclusão: prazos, listas de disciplinas, decisões e público. Determinar como estudantes sem conta institucional entram e provam identidade. A unicidade atual de serviço por módulo impede simplesmente acrescentar dois serviços iguais no D1; resolver a modelagem explicitamente e testar as modalidades, sem lhes impor uma janela única indevida.

Se a fonte externa não chegar, manter o link/fluxo antigo identificado como legado e o item como bloqueado; não chamar isso de migração concluída nem bloquear HAB/TRT/Colação.

### B10/B11 — Estrutura e Grade

**B10 implementado em candidata local (rodada 173):** configuração, CSV/PDF/OCR, prévia assinada e revisão humana, currículos/livro, ajustes, lista por unidade, catálogo compartilhado, seleção e preparação em seis grupos. A entrega aguarda revisão/aceite e homologação com relatório real; não houve publicação nem migração das planilhas operacionais. [Contrato, matriz de paridade e testes](../estrutura/README.md). O B11 abaixo continua fora desta candidata.

**Atualização de escopo — 04/12/2026:** começar por B10; depois B8 e B9. A definição e implementação de B11 aguardam o prompt do responsável para o novo fluxo da grade. Secretarias e docentes terão áreas próprias, mas permissões, dados de preenchimento, etapas e efeitos das decisões ainda serão especificados. Não tratar o desenho visual anterior como aprovação desse funcionamento, nem antecipar essas escolhas dentro do B10. Os requisitos de legado abaixo continuam como referências a confrontar com a futura especificação.


**Acréscimo solicitado em 02/12/2026:** a futura área das secretarias deve oferecer configuração do Google Drive do próprio setor, com validação de pasta/acesso, responsáveis autorizados e separação por unidade. A raiz já configurada do GRADIP permanece independente. A forma de conexão (pasta compartilhada ao adaptador ou autorização de outra conta) será definida no desenho do pacote; [requisito e proposta inicial no roadmap](ROADMAP.md#google-drive-por-setor--área-das-secretarias).

Estrutura completa: importação CSV preferencial e complemento PDF/OCR conforme o contrato; prévia assinada/conferida, aliases/currículos/habilitações, ajustes manuais separados da origem e disciplinas de outras unidades. Trocar currículo/oferta não pode apagar o que foi ajustado ou preparado sem uma decisão explícita.

Grade: passagem de semestre, preservação do anterior, oferta efetiva, grupos/departamentos e disciplinas de outros cursos; preenchimento de docentes, dia/horário/vagas/sala/observações. A conta vê/edita somente o escopo autorizado. Leitura e gravação conferidas no backend, não só no menu.

Preservar as regras existentes de modalidade prática e conflito de Eletiva/Livre com Obrigatória do mesmo semestre ideal, sem chamar isso de detecção universal de todos os conflitos de sala/docente. Horário de fim deriva da regra de carga vigente. Consulta pública e PDF usam só dados publicáveis da grade; observações internas não vazam.

A autoria direta dos docentes e o fluxo de conferência/ratificação do protótipo novo são ampliação de negócio, não equivalência comprovada com a planilha antiga. Definir responsáveis, estados e efeito da ratificação antes de liberar esses caminhos. A grade básica das secretarias pode ser publicada sem anunciar como entregue uma ratificação ainda não definida.

## 6. Pendências de levantamento, agrupadas para não interromper cada rodada

| Quando resolver | Perguntas/insumos | Efeito enquanto falta |
| --- | --- | --- |
| B0, antes de B4/B5 | Fontes dos dois gerenciadores ou roteiro real: unidade de decisão (pedido/item), resultados possíveis, pendência/devolução/recusa, irreversibilidade/reabertura, mensagem e relatórios. | Bloqueia o desenho final desses atendimentos; B1/B2/B3 continuam. |
| Até B2 | HAB: mapear histórico 2021–2022; decidir regra de data após reabrir e critério de pendência, considerando as decisões já vigentes do D1. | Não importar silêncio como “concluído” nem mudar métricas sem explicar. |
| Antes de B6/B7 | Conjuntos/revisões curriculares, modelos aprovados de documentos, campos/assinantes, tipos de arquivo e pasta de entrada/raiz. | Bloqueia só a configuração e a conferência correspondentes. IDs e arquivos reais ficam privados. |
| Antes de B8 | BUSP: formulário/planilha atuais, motivo/limites, eventual taxa/comprovante, destinatário, resultado e entrega. | Sem paridade nem prazo fechado para esta família. |
| Antes de B9 | Inclusão/exclusão de intercâmbio: público, identidade, prazos, campos, aprovação/efetivação e quem trata. | Não impor regra de aluno regular ao intercambista. |
| Antes de B11 | Uso real das colunas/práticas, mais de uma linha por disciplina, escopos por departamento e regra de publicação da grade. | Testes do novo fluxo dependem disso; não deduzir tudo da aparência da prévia. |

O responsável pode fornecer código sanitizado, descrição do procedimento ou uma conferência guiada; não precisa publicar dados, IDs, cookies ou acesso ao Drive para fechar a regra. Conteúdo normativo, retenção e decisões acadêmicas continuam institucionais. Não inventar base legal nem prazos administrativos a partir de um exemplo de e-mail.

## 7. Arquitetura reaproveitada e critérios de implementação

- Preservar Pessoas reais, mestre, vínculos, pastas e matriz. Sem nova importação geral para instalar um formulário.
- Reutilizar `sol`, `doc`, `int`, `ace`, `aud`, `ins` e o desenho dos domínios existente. Não abrir outra reforma do banco sem necessidade demonstrada.
- Criar migrations **aditivas posteriores à 0050**, conforme o recorte efetivamente publicado. Nomes de “futura migration 0010/0024” nos documentos antigos não provam existência/aplicação nem devem ser copiados sem adaptação do empacotamento.
- Cada domínio novo atualiza: operações/perfis de referência; módulo/contrato; `guardaPortal`; allowlist HTTP do Worker publicado; sidebar/matriz; Meus pedidos/contadores; serviço/calendário; testes e operador. Uma rota de frontend ou operação registrada sozinha não atende.
- A consulta administrativa INS de períodos hoje é **restrita a TRT**. Ampliá-la por serviço integrado e criar editor próprio para Colação e Exclusão/retificação; não remover a restrição para exibir como funcional toda prévia.
- Generalizar os componentes de lista, detalhe, pesquisa e acompanhamento quando o segundo par exigir. Evitar outro framework genérico antes de entregar HAB/EXC.
- A chave de envio/execução, o versionamento e as guardas transacionais são existentes; repetir/gravar em lote nunca vale por novo pedido ou nova mensagem silenciosa.
- Esforço proporcional: apresentação/consultas gerais N2-C2; acesso, identidade, integridade, migração, documentos e análise de apoio acadêmico N3-C2. Ensaios adicionais por risco/alteração, sem reabrir toda a campanha de autenticação a cada formulário.

## 8. Validação e corte de cada serviço

A entrega inclui um percurso do aluno e um da equipe, combinados no mesmo ensaio: enviar, achar, atender e ver o resultado. Automatizar o que for local e determinista; homologação remota curta apenas nas integrações afetadas.

| Camada | Verificação relevante |
| --- | --- |
| Regras | Campos/limites, período, referência acadêmica, item/pedido, mensagens e estados definidos. Casos sintéticos equivalentes aos do legado quando a regra foi preservada. |
| Acesso | Visitante/aluno/servidor/leitor/setor e escopo de departamento; consulta de terceiro negada; revogação entre preparo e gravação. |
| Integridade | Mesma intenção sem duplicação; versão concorrente recusada; falha parcial não vira sucesso; histórico e documentos anteriores preservados. |
| Integrações | Um recibo/aviso real controlado quando afetado; arquivo/hash/retomada e modelo preenchido quando necessário; envio incerto não se repete sozinho. |
| Interface | Jornadas conectadas, teclado, claro/escuro, celular e mensagens claras. Só inspecionar screenshots não comprova o atendimento completo. |
| Migração | Snapshot privado, pendentes + histórico aplicável, IDs de origem/carimbos/decisões/documentos, divergências e conferência de contagens/valores. Importar não dispara e-mails de pedidos antigos. |
| Publicação | Revisão fixada, banco/Workers conferidos, backup/versões e retorno sanitizado do operador. Manter modo comum de atualização sem escrita no D1. |

**Um escritor por serviço durante o corte:** antes, o legado; depois, o portal. Suspender a entrada antiga naquele serviço, migrar/conferir o saldo final, habilitar o novo par e atualizar links. Arquivo antigo continua consultável conforme o acesso pertinente. Não manter planilha e D1 se editando em duas direções.

Como Pessoas já é fonte real do portal e formulários legados ainda podem ler o cadastro antigo, declarar também a política de transição desse cadastro: até a migração de seus consumidores, manter o snapshot/atualização controlada necessário ao legado ou antecipar o corte do consumidor. Não pressupor que editar a ficha no D1 atualiza a planilha antiga.

Reversão operacional não é restaurar todo o D1 sobre solicitações posteriores. Se houver falha, suspender novos envios do serviço, preservar o que entrou, reconciliar pelo protocolo/origem e só então decidir a retomada. A interface anterior pode ser recuperada pelas versões registradas, com compatibilidade de API/schema avaliada.

## 9. Frentes posteriores que não bloqueiam os formulários

- Gerenciador de Ofícios autônomo: o legado só tem uma ideia, sem código; numeração/rascunho de e-mail/modelos precisam de especificação própria. O ofício gerado no processo de diploma faz parte de B7 e não depende desse aplicativo futuro.
- Aproveitamento de estudos, bolsas, 2ª via de diploma e outros pagamentos: novos processos a levantar, com acesso por setor, não “migrações prontas” por já existir um menu.
- Extensão Chrome Júpiter ↔ portal: continua [no roadmap](ROADMAP.md); não é pré-requisito para as importações assistidas e formulários deste plano.
- Central de notificações avançada: os eventos do atendimento são base; pode evoluir depois sem impedir Meus pedidos, recibo e fila de funcionarem no pacote correspondente.

## 10. Próximo pacote recomendado

**B10: completar a Estrutura Curricular e os dados de preparação da grade**, seguindo contratos e fontes do legado, enquanto o responsável testa Colação/Diplomas. Depois, **B8 (BUSP)** e **B9 (Intercâmbio)**, com o levantamento dos processos antes de implementar as regras que ainda não têm fonte completa. **B11 será retomado após B8/B9 e a especificação do responsável** para áreas próprias de secretarias/docentes e o fluxo especial da grade.

Este documento não implementou módulos, mudou calendário, autorizou e-mails ou promoveu o ensaio do mestre. O pedido atual é de leitura e cronograma; a execução segue por pacotes completos, com decisões agrupadas, conferência e revisão proporcionais.
