# Estado atual — GRADIP Plataforma

## Chamados · Etapa 1B pronta e desligada, 30/12/2026 · [rodada 243](rodadas/2026-12-30-243-chamados-1b.md)

**Filas por pessoa, painel da chefia e recusa por alcance estão prontos, no [PR #159](https://github.com/caiolunardi/GRADIP_Plataforma/pull/159).** Migration 0082, só cria. Desligado em duas camadas: a chave `CHAMADOS_1B` e a virada na tela Cargos. Nada publicado nem ligado. A auditoria independente é uma só, depois da etapa 4 ([decisão de 30/12](DECISOES.md)). Ligar depende da semana de observação da 1A e do responsável. A seguir, etapa 2. Entrada: [etapa 1B](../docs/chamados/etapa-1b/README.md).

## Chamados · Frente B e chave da 1A ligada, 29/12/2026 · [rodada 242](rodadas/2026-12-29-242-frente-b-aviso-busp.md)

**Frente B integrada em 30/12 ([PR #158](https://github.com/caiolunardi/GRADIP_Plataforma/pull/158)). Publicação com o responsável.** O CPF sai dos avisos do BUSP ao Apoio Financeiro, os dois levam o link do painel e o aviso passa a sair também quando o aluno usa Gmail. Só Worker, sem migration e sem Apps Script.

**`CHAMADOS_1A` foi ligada em observação pelo responsável às 23h06**, depois do fechamento da rodada 241. A etapa financeira do BUSP está no setor de Apoio Financeiro com "Qualquer pessoa do setor", as pessoas do setor têm permissão pessoal no Painel BUSP e as chefias dos dois setores estão em exercício. Nenhum dia foi contado: é recesso, e a semana de observação começa quando houver atendimento de verdade.

## Chamados · Fechamento da 1A em 29/12/2026, antes de ligar a chave · [rodada 241](rodadas/2026-12-29-241-fechamento-1a.md)

**1A integrada e publicada com a chave desligada.** A revisão da rodada 239 de nomeação terminou com CHAMADOS-AUD-1A06 APTO em `8e75f2d`. AUD-1A05-01 e 02 encerrados. O responsável integrou o [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154) em `6fb05ca` e informou publicação às 22h49 com `publicar.ps1`, resultado OK e apenas a migration 0081. [CI da main](https://github.com/caiolunardi/GRADIP_Plataforma/actions/runs/52657104080) · aprovada nos cinco jobs.

A publicação inclui o Worker da Frente A (#153), sem atualizar o Apps Script, e a Frente D (#156, PES-R10). As duas rodadas 239 são a de [avaliação](rodadas/2026-12-29-239-chamados-avaliacao-arquitetura.md) e a de [nomeação](rodadas/2026-12-29-239-chamados-1a-nomeacao.md). Os registros abaixo são históricos.

**Próximo passo operacional** · Aguardar autorização para a semana de observação. Nenhum dia medido. A [proposta da 1B](../docs/chamados/PROPOSTA_MANDATO_1B.md) aguarda avaliação. A implementação não foi autorizada.

## Chamados · [rodada 239](rodadas/2026-12-29-239-chamados-1a-nomeacao.md) (29/12/2026)

Correções de AUD-1A05-01 e 02 no PR #154 em rascunho. A nomeação indicada determina a autoridade registrada e a data seleciona a chefia programada. Conferir CI, validação em contêiner e revisão do novo SHA antes do aceite. Nada publicado. A memória da rodada 238 permanece separada e está vinculada à rodada 239.

## Chamados — mestre em substituição, rodada 237 (29/12/2026)

Em **Serviços e destinos**, o mestre mantém os comandos de substituição mesmo quando substitui a chefia. A substituta comum continua sem poder delegar. Correção de tela no [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154), em rascunho. Conferir a validação do commit final no PR e aguardar revisão e aceite. Nada publicado. [Registro da rodada](rodadas/2026-12-29-237-chamados-1a-mestre-em-substituicao.md).

## Chamados — a substituição vale como foi confirmada, rodada 236 (29/12/2026)

A quarta revisão independente da 1A apontou AUD-1A04-01 no `d0381ef`: se outra pessoa mudasse a cobertura com a janela do afastamento aberta, a substituta podia receber a chefia em dias que ninguém confirmou. Corrigido no mesmo [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154), em rascunho. O pedido leva a nomeação e as datas mostradas, o banco confere na gravação e recusa tudo se mudaram, e a tela pede nova confirmação. Também foi resolvida a pendência do campo de início travado. Sem migration e sem mudança no adaptador. **Nada publicado; chave desligada.** [Registro da rodada](rodadas/2026-12-29-236-chamados-1a-confirmacao-da-substituicao.md).

## Chamados — duas nomeações seguidas e troca em curso, rodada 235 (28/12/2026)

A terceira revisão independente da 1A encerrou o achado do painel e apontou dois pontos no `cf4d59a`, corrigidos no mesmo [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154), em rascunho. Um afastamento que atravessa duas nomeações da mesma pessoa agora exige substituição que valha em cada uma, e a tela diz qual período falta. A troca de uma substituição já em curso vale no instante da gravação, sem intervalo. Sem migration e sem mudança no adaptador. **Nada publicado; chave desligada.** A revisão pediu as correções da rodada 236, acima. [Registro da rodada](rodadas/2026-12-28-235-chamados-1a-nomeacoes-e-troca-em-curso.md).

## Chamados — cobertura do afastamento e painel de observação, rodada 234 (28/12/2026)

A segunda revisão independente da 1A apontou dois achados no `8fe1f6b`, corrigidos no mesmo [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154), em rascunho. Quando a substituta da chefia perde o efeito, **Trocar pessoa** coloca outra numa gravação só e preserva o afastamento. Levar um afastamento para datas novas passa a exigir substituição que valha. O painel de observação deixa de chamar de completa uma lista que não bate com os totais. Sem migration e sem mudança no adaptador. **Nada publicado; chave desligada.** A revisão pediu as correções da rodada 235, acima. [Registro da rodada](rodadas/2026-12-28-234-chamados-1a-cobertura-e-painel.md).

## Chamados — decisões do responsável na etapa 1A, rodada 233 (28/12/2026)

Depois de ver as telas, o responsável tirou a resposta direta do parecerista ao aluno e abriu a etapa financeira da 2ª via do BUSP a qualquer pessoa do setor, sem depender de chefia. As duas mudanças estão no mesmo [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154), em rascunho, para a revisão independente ver uma versão só. A migration 0081, ainda não publicada, mudou. Adaptador sem mudança. **Nada publicado; chave desligada.** A revisão pediu as correções da rodada 234, acima. [Registro da rodada](rodadas/2026-12-28-233-chamados-1a-decisoes-do-responsavel.md).

## Chamados — correções da etapa 1A, rodada 232 (28/12/2026)

A revisão independente da 1A apontou quatro achados no `6917c32`. Os quatro foram corrigidos no [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154): vigência da substituição ao adiar a chefia, bloqueio pessoal dado depois da indicação, repetição de gravação e totais da observação. Sem migration e sem mudança no adaptador. **Nada publicado; chave desligada.** A revisão seguinte foi feita sobre a rodada 233, acima. [Registro da rodada](rodadas/2026-12-28-232-chamados-1a-correcoes.md).

## Chamados — etapa 1A, rodada 231 (28/12/2026)

Implementada a [etapa 1A](../docs/chamados/etapa-1a/README.md): telas **Cargos** e **Serviços e destinos** no portal da equipe, 13 operações do módulo `ate`, migration 0081 só de acréscimo, inventário das 202 operações e a regra de alcance em observação. Tudo atrás da chave `CHAMADOS_1A`, desligada por padrão. Com ela desligada, o portal segue igual. **Candidata para revisão, em PR de rascunho; nada publicado.** Adaptador sem mudança. A revisão independente pediu as correções da rodada 232, acima. Falta o aceite do responsável e, em janela autorizada, a [semana de observação](../docs/chamados/etapa-1a/OBSERVACAO.md). Não iniciar 1B, Frentes B ou C. [Registro da rodada](rodadas/2026-12-28-231-chamados-1a-cargos-observacao.md).

## Chamados — Frente A, rodadas 229 e 230 (27/12/2026)

[PR #153](https://github.com/caiolunardi/GRADIP_Plataforma/pull/153) aceito e **integrado** à `main` em 27/12/2026, às 22h43 de Brasília (`6f1fe83`). **Integrar não é publicar:** não há publicação dessa versão registrada, e o Apps Script não foi atualizado. A publicação segue a ordem Worker e depois Apps Script, com autorização própria e homologação no Workspace. O [parecer do Claude](../docs/chamados/frente-a/CHAMADOS-AUD-A01_PARECER.md) cobre `05ddf36`, e a [rodada 230](rodadas/2026-12-27-230-frente-a-correcoes.md) reúne as correções e as pendências.

### Histórico da entrega ao revisor, rodada 229

Caio ratificou a arquitetura do PR #152 e autorizou somente CHAMADOS-IMP-A01. O candidato acrescenta a conferência das marcas pelo Worker da equipe, o controle de espaço antes de reservar, o tratamento do envio incerto e a separação das travas de ciclo e arquivo. Preserva remetente, destinatários, Reply-To, escopos, permissões e formulários. Sem migration. Nenhuma publicação, alteração remota do Apps Script ou mensagem real.

Consultar a [rodada 229](rodadas/2026-12-27-229-frente-a-adaptador.md), o [mandato](../docs/chamados/rev-02/MANDATO_GPT_FRENTE_A.md) e o [parecer Dot](../docs/chamados/rev-02/PARECER_DOT.md). Na data daquela entrega, permaneciam a revisão independente do delta, as verificações de integração, a homologação Workspace autorizada e o aceite. O [cronograma](../docs/chamados/rev-02/CHAMADOS-AUD-01_CRONOGRAMA_DEFINITIVO.md) continua valendo.

## Pedidos do aluno numa página só — rodada 226 (24/12/2026)

O portal do aluno passa a ter três entradas: Pedidos, Informações acadêmicas (grade e contagem) e Atendimento online. Pedidos reúne o que a pessoa já pediu, em andamento e concluído, e o caminho até os sete formulários, com o período de cada um. Os formulários não mudam. O Atendimento online ganha a página completa do painel antigo, com QR code. Sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-24-226-pedidos-entrada-unica.md).

## Formulários do aluno em produção — rodada 225 (24/12/2026)

A próxima publicação tira os oito formulários do ensaio. Saem os avisos de beta e de teste, a Exclusão ganha texto sem ambiguidade, a Habilitação segue os prazos do Júpiter, e BUSP e Colação passam a avisar o aluno também quando o pedido não é atendido. Um teste percorre cada formulário do envio ao e-mail do resultado. Sem migration; código do adaptador sem mudança, mas ele precisa sair de homologação antes. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-24-225-formularios-em-producao.md).

## Grade horária em tela cheia — rodada 201 (21/12/2026)

A grade dos alunos ocupa a janela inteira, com uma barra fina no topo e "← Voltar ao portal" (Esc também volta). Os cards em degradê ficaram maiores, brilham na própria cor com o mouse em cima e rolam com o rolinho quando o texto não cabe. O último semestre fica guardado no navegador. Os dados seguem os da prévia da planilha 2027/1. Sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-21-201-grade-tela-cheia.md).

## Etapa 4 da UX, moldura compacta — rodada 200 (17/12/2026)

O cabeçalho, o título da página, o menu lateral, o rodapé e a janela da conta ficaram mais enxutos, a partir de 791 px. Cada tela fica cerca de 130 px mais curta no computador. É só CSS. O celular fica para depois. Sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-17-200-ux-moldura-compacta.md).

## Etapa 3 da UX: demais telas dos servidores — rodada 199 (17/12/2026)

Comunidade IPUSP, Formulários e períodos, Setores, Estrutura curricular, Regras curriculares e Auditoria no padrão dos gerenciadores: filtros numa linha com o rótulo ao lado, listas em cards clicáveis com a faixa à esquerda, caixa de seleção ao lado na Estrutura. Setores passam a cadastrar e editar em janela sobreposta. Grade horária fora, a pedido. Sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-17-199-ux-etapa3-demais-telas.md).

## Efeito de passar o mouse do legado — rodada 198 (16/12/2026)

Menu lateral dos dois portais e todos os cards clicáveis (pedidos dos gerenciadores, Central, Colação, Meus pedidos, cards de módulo e "Para fazer"): ao passar o mouse, o item sobe 3 px, ganha fundo e borda de destaque, brilho azul e o texto na cor do brilho, com os mesmos valores do Painel legado. Sem animação para movimento reduzido. Só CSS; sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-16-198-hover-brilho.md).

## Selo do avatar igual à fila da Central — rodada 197 (16/12/2026)

A fila da Central passa a trazer todo pedido que espera a equipe (Colação, Intercambistas, emissão do BUSP e Contabilidade entram). O selo do avatar, o menu e o "Para fazer" contam só esses pedidos, iguais ao "Todos". As demais tarefas seguem listadas sem somar. `MIX.PEDIDOS.LISTAR` (resumo) devolve `pedidos_pendentes`. Sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-16-197-central-selo-igual-fila.md).

## Etapa 2 da UX: todos os formulários do aluno compactos — rodada 196 (16/12/2026)

O padrão do piloto do TT, aprovado em 16/12, foi levado a Habilitação, Exclusão, Parcial, Colação, Add & Drop, BUSP e Meus pedidos, este agora em cards clicáveis. Muda só a apresentação. Sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-16-196-formularios-compactos.md).

## Etapa 2 da UX, piloto: formulário do TT compacto — rodada 195 (16/12/2026)

O formulário do Trancamento total do aluno fica numa moldura só, com seções separadas por linha, dados em rótulo e valor e o envio logo depois da confirmação. Textos, campos e regras não mudam. A altura vai de 1.778 para 1.390 px no computador. Sem migration; adaptador sem mudança. **Prints aprovados em 16/12 (18h03); nada publicado.** [Registro da rodada](rodadas/2026-12-16-195-formulario-tt-compacto.md).

## Janela separada como ícone discreto — rodada 194 (16/12/2026)

O botão "Abrir em janela separada" da ficha virou um ícone discreto ao lado do ×, e Intercambistas e BUSP também ganharam a janela separada. Também foi corrigida a abertura do pedido do BUSP pelo endereço. Sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-16-194-janela-separada-icone.md).

## Central como entrada única e cards clicáveis — rodada 193 (16/12/2026)

Fecha a etapa 1 da revisão de UX. O Painel dos Servidores leva à Central; a Central mostra a linha de pendentes por serviço e a fila em cards clicáveis, e o pedido abre na própria Central, na janela do gerenciador (TT, HAB, EXC, TRP, BUSP). Identificação a conferir segue para o gerenciador. A lista da Colação também vira cards, com a caixa de seleção ao lado. Sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-16-193-central-entrada-unica.md).

## Colação e diplomas mais enxuta — rodada 192 (16/12/2026)

Etapa 1 da revisão de UX. A ficha continua página própria (decisão do responsável, 16/12), mais compacta: filtros numa linha com rótulo ao lado, tabela e operação em lote em menos espaço, etapas em trilha, campos em grade e botões na largura do texto. Só apresentação; regras e operações iguais. Sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-16-192-colacao-padrao-compacto.md).

## 2ª via do BUSP e Painel BUSP no padrão compacto — rodada 191 (16/12/2026)

Etapa 1 da revisão de UX, depois dos Intercambistas (rodada 190). Filas em cartões, "Lista" e "Situação" em seletores com o rótulo ao lado, pedido e configuração na janela sobreposta. No gerenciador, **Emitido no Júpiter** ou **Cancelar solicitação** (com motivo), aviso ao aluno e um **Salvar**; aviso de retirada à parte. No Painel BUSP, recibo e recolhimento na janela. `BUSP.PEDIDOS.LISTAR` devolve o e-mail. Regras iguais. Sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-16-191-busp-padrao-compacto.md).

## Matrícula dos Intercambistas no padrão compacto — rodada 190 (16/12/2026)

Etapa 1 da revisão de UX, depois de Exclusão e Parcial (rodada 189). A fila vira cartões, com "Fila / Queue" num seletor de rótulo ao lado. O pedido abre na janela sobreposta, sem Protocolo na ficha. Cada disciplina pendente tem Incluir/Não incluir (ou Excluir/Não excluir), com motivo, e há **Avisar o aluno por e-mail** (marcada por padrão) e um **Salvar**. `MIX.DECISOES.SALVAR` aceita `avisar` opcional; sem ele, o e-mail sai como antes. Regras iguais. Sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-16-190-mix-padrao-compacto.md).

## Exclusão de disciplinas e Trancamento parcial no padrão compacto — rodada 189 (16/12/2026)

Etapa 1 da revisão de UX, depois do TT (rodada 188). A fila vira cartões, e o pedido abre na janela sobreposta, sem Referência, Origem ou Histórico. O bloco Atendimento lista as disciplinas: cada pendente tem **Excluir**/**Trancar** ou **Indeferir** (com motivo). Há também **Avisar o aluno por e-mail**, disponível quando todas ficam decididas, e um **Salvar**. Notas e E-mails ficam em abas. `EXC.ITEM.DECIDIR` e `TRP.ITEM.DECIDIR` aceitam várias disciplinas num batch, com o aviso do resultado opcional, e a forma antiga continua valendo. Regras iguais. Sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-16-189-exc-trp-padrao-compacto.md).

## Gerenciador do Trancamento total no padrão compacto — rodada 188 (16/12/2026)

Etapa 1 da revisão de UX: o responsável aprovou o modelo da HAB e pediu o mesmo em todos os gerenciadores. O TT vem primeiro. A fila vira cartões, e o pedido abre na janela sobreposta, sem Referência nem Histórico. O fechamento é **Deferir**/**Indeferir**, **Avisar o aluno por e-mail** (opcional) e **Salvar**, e E-mails fica numa aba. `TRT.PEDIDO.CONCLUIR` e `TRT.PEDIDO.INDEFERIR` aceitam `avisar`, e o e-mail vai no mesmo batch da decisão, com a cópia ao contato. As peças comuns foram para `src/ui/gerenciador-compacto.js`, e a HAB passou a usá-las. Sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-16-188-trt-padrao-compacto.md).

## Fechamento do pedido e fila em cartões no Gerenciador de Habilitações — rodada 187 (16/12/2026)

Pedido do responsável depois de publicar a rodada 186. A ficha perde Referência, Origem e a aba Histórico. O fechamento segue o modelo do legado: **Deferir** ou **Indeferir** (com motivo), **Avisar o aluno por e-mail** (marcado, pode ser desmarcado) e um **Salvar**. No servidor, `HAB.PEDIDO.CONCLUIR` e `HAB.PEDIDO.INDEFERIR` aceitam `avisar`, e o e-mail vai no mesmo batch da decisão. A fila vira cartões clicáveis com nome, nº USP, programa, data e e-mail. Sem migration; adaptador sem mudança. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-16-187-hab-fechamento.md).

## Padrão compacto no Gerenciador de Habilitações — rodada 186 (16/12/2026)

Revisão de UX pedida pelo responsável em 15/12/2026 (portal disperso, muita rolagem, caixa dentro de caixa; referência: o gerenciador "enxuto" do Apps Script). Etapa 0 com piloto na HAB: o pedido abre num modal arrastável pela barra de título, com "Abrir em janela separada" (só a ficha, para o segundo monitor); dados em "rótulo: valor" em duas colunas; Histórico, Notas, E-mails ao aluno e Indeferir em abas; filtros numa linha e ajuda recolhida. Lista da HAB de 2.512 para 1.629 px a 1440 px. Componente reutilizável em `src/ui/ficha-modal.js` e estilos em `src/design/compacto.css`. Só apresentação: sem migration, adaptador sem mudança. Prints aprovados por ele em 16/12. Decidido para a etapa 1: o Painel dos Servidores sai e a Central de notificações vira a única entrada, com o modal do pedido na própria Central. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-16-186-ux-compacta-hab.md).

## Menu dos servidores reorganizado e permissão por subsistema — rodada 184 (10/12/2026)

A pedido do responsável, o menu lateral do portal da equipe ficou com quatro seções: **Atendimento e solicitações** (Trancamento total, Trancamento parcial, Exclusão de disciplinas, Matrícula de intercambistas, Habilitações, Colação e diplomas, 2ª via do BUSP), **Financeiro** (Painel BUSP), **Planejamento acadêmico** (Estrutura curricular, Regras curriculares, Grade horária) e **Configurações** (Comunidade IPUSP, Formulários e períodos, Setores, Auditoria). Saíram o Painel e auditoria do menu (a página segue pelo endereço), Formação e conclusão, Grade colaborativa, o item Contabilidade e o Catálogo de disciplinas (fundido na Estrutura). A entrada é a Central de notificações; quem só tem uma função vai direto a ela. Grade horária abre quatro cards (Docentes, Departamento, Serviço de Graduação, Alunos), cada um com permissão própria. **Permissão por subsistema:** o acesso deixa de ter teto por seção; a seção aparece quando a pessoa tem algum subsistema nela. A migration 0078 reescreve as regras gravadas para o mesmo acesso efetivo de antes e o operador confere conta por conta (`acessos-0078.json`). **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-10-184-menu-servidores.md).

## Modalidade em lote na Estrutura e grade em preparação — rodada 183 (09/12/2026)

A grade 2027/1 não liberava porque as turmas estavam sem modalidade: a grade só copiava a modalidade da Estrutura ao criar o semestre. Agora a Estrutura tem filtro, coluna e marcação em lote de teórica/prática, e a grade em preparação segue a Estrutura nas turmas que a Graduação não marcou; a liberação grava o valor. Sem migration. Detalhes em `rodadas/2026-12-09-183-modalidade-em-lote.md`.

## Permissões por área e correção do cadastro com permissão — rodada 182 (09/12/2026)

**Defeito corrigido:** cadastrar pessoa nova marcando qualquer permissão falhava com "Não foi possível concluir" (servidor: `CAMPO_INVALIDO`). A caixinha da permissão era lida como campo da ficha (`perm`) e ia junto para `PES.FICHA.SALVAR`, que recusa campo desconhecido. Reproduzido no laboratório com o caso real (secretária, vínculo de servidor, setor, "Secretaria de departamento"). Agora a ficha envia só os campos aceitos, as permissões concedidas aparecem na hora em "Acessos ao portal" (antes a tela mostrava a matriz lida antes da concessão), uma falha nas permissões depois da inclusão diz o que fazer, e os códigos que o cliente não traduzia ganharam mensagem (o genérico passa a mostrar o código).

**Áreas de permissão:** as permissões da ficha viram pílulas em grade, agrupadas em áreas, com resumo "X de 21" e "Marcar todas" por área. O mestre cria, renomeia, reordena e exclui áreas em "Gerenciar áreas" (migration aditiva 0077, quatro áreas iniciais). As áreas só organizam a tela: não concedem nem retiram acesso. A tela "Acessos ao portal" das fichas existentes continua agrupada pelas seções do portal.

## CI completa e validação local — rodada 181 (08/12/2026)

`npm run verificar` roda a suíte inteira em 7 etapas, a CI do GitHub chama o mesmo script, e `npm run validar:local` valida o commit exato num contêiner sem rede, com recibo para anexar ao PR (método Lunaris DEV). Varredura de dados sensíveis sem achados. **Achado:** 6 testes de navegador já falhavam na `main` (data de encerramento da demonstração em 02/12 e 2 mudanças de produto não refletidas nos testes); correção em PR próprio. Proteção da `main` depende de GitHub Pro ou de repositório público. **Candidata para revisão; nada publicado.** [Registro da rodada](rodadas/2026-12-08-181-ci-e-validacao-local.md).

## Históricos da Exclusão e do Trancamento parcial — rodada 180 (08/12/2026)

Importadores `-HistoricoExc` e `-HistoricoTrp` do operador, no molde do TT e da HAB: plano na pasta privada, depois backup, carga por pedidos inteiros e conferência. Concluído do legado vira EXCLUIDA ou TRANCADA em todas as disciplinas do pedido (o legado não tem resultado por disciplina); na Exclusão, sem data de conclusão, vale a do pedido. Sem migration, sem e-mail, adaptador sem mudança. **Candidata para revisão; nada importado.** [Registro da rodada](rodadas/2026-12-08-180-historicos-exc-trp.md).

## Gerenciador de setores — rodada 179 (08/12/2026)

A pedido do responsável, o menu Setores passou a criar, editar, desativar e excluir setores com nome, sigla, tipo, localização, telefone e e-mail. Excluir só vale para setor sem uso nenhum; o que já tem vínculo, conta, acesso, disciplina ou grade continua sendo desativado. Setores virou menu da matriz do portal (1 consulta, 2 altera): de saída só o mestre o vê e ele libera a outros em Pessoas → Configurar acessos. Migration 0076 aditiva. **Candidata para revisão; não publicada.** [Registro da rodada](rodadas/2026-12-08-179-gerenciador-setores.md).

## Reforços da auditoria — rodada 178 (07/12/2026)

A pedido do responsável, os informativos viraram correção: o Worker confere a forma do id do Drive devolvido pelo adaptador (I-2); a migration 0072 trava contra alteração e exclusão as versões e documentos da Colação, os registros de Diplomas, as revisões de regras e o livro da Estrutura (I-1); e a rotina agendada do portal da equipe passou a fazer um lote pequeno por execução, porque a do #91 estouraria o limite de CPU do plano Free com a fila acumulada (E-7). **Candidata para revisão; não publicada.** A publicação aplica a 0072. [Reforços](../docs/auditorias/seguranca-banco-20261207/REFORCOS_20261207.md) · [Registro da rodada](rodadas/2026-12-07-178-reforcos-auditoria.md).

## Auditoria de segurança e do banco: parecer final — rodada 177 (07/12/2026)

O banco e o portal podem continuar em produção no modo atual (formulários em ensaio, rotinas de integração desligadas, só contas do cadastro), sem achado bloqueante. Nova passada em 0061–0071 e no código de B7 a B11 sem achado médio; dos 25 critérios da P3, 9 foram encerrados por decisão do responsável e os 16 restantes têm condição e data. Nenhuma credencial no histórico; o subdomínio pessoal e o ID da conta Cloudflare saíram do Contexto. A abertura do código ao público ficou adiada pelo responsável. Falta a publicação do #91 e #92 por ele. [Parecer](../docs/auditorias/seguranca-banco-20261207/PARECER.md) · [Registro da rodada](rodadas/2026-12-07-177-auditoria-seguranca-banco-final.md).

## Correções da auditoria de segurança de 02/12 — rodada 176 (07/12/2026)

Cabeçalhos de segurança (CSP, anti-frame, nosniff) em todas as respostas do portal; erro do banco sem texto do motor; `nbf` conferido; nome de arquivo e ids do Drive filtrados; Reply-To e número de destinatários limitados no adaptador; rotinas agendadas no portal da equipe; trilha sem texto livre e sem evento por bilhete inventado. Pelas decisões de 07/12: ano de ingresso do cadastro em TRT, HAB e EXC e botão “Sair de todos os lugares”; prazos de sessão mantidos e sem HMAC. **Mesclada (#91 e #92); falta publicar.** [Mapa das correções](../docs/auditorias/seguranca-20261202/CORRECOES_20261207.md) · [Registro da rodada](rodadas/2026-12-07-176-correcoes-seguranca.md).

## B11 — grade horária das teóricas, candidata — rodada 175 (07/12/2026)

A pedido do responsável, implementado o recorte das teóricas conforme o guia decidido em 06–07/12: a Graduação cria o semestre a partir da Estrutura Curricular (obrigatórias com 70 vagas e o horário do mesmo semestre do ano anterior), marca a modalidade, define os horários das obrigatórias e libera com prazo; os docentes se declaram ministrantes e preenchem a ficha das optativas (oferta, encontros, vagas por público ou a marcação “conforme oferecimento anterior”); a secretaria confere, registra ministrantes e encaminha com tudo completo; as 470 seguem por aval de cada departamento representado. Autorização por menu, pessoa e turma/departamento conferida no batch. Migration 0070 aditiva.

**Candidata para revisão; não publicada.** Banco 9/9, regras e telas 8/8, jornada no Chromium 1/1. Escolhas técnicas a confirmar e o que fica fora em [IMPLEMENTACAO_TEORICAS.md](../docs/grade-horaria/IMPLEMENTACAO_TEORICAS.md) · [Registro da rodada](rodadas/2026-12-07-175-b11-grade-teoricas.md).

## Auditoria e integração das entregas de 02 a 07/12 — rodada 174 (07/12/2026)

B7, B10, B8, B9, setores e o #83 foram auditados juntos. A branch `claude/integracao-auditoria-20261207` junta B9 e setores ao topo do #83 e corrige os defeitos que impediam publicar (migrations 0065–0069 no `-AtualizarPortais`, operações da B9 no worker do portal, login das caixas de setor no portal real, contagens). Aplica também as decisões do responsável de 07/12: o setor é a predefinição das permissões pessoais, com regra pessoal por funcionalidade concedida só pelo mestre; a Colação só aceita quem está no cadastro. Falta o `-AtualizarPortais` dele para 0061–0069. [Registro da rodada](rodadas/2026-12-07-174-auditoria-integracao.md).

## B10 — Estrutura Curricular candidata — rodada 173 (iniciada em 04/12/2026)

Implementada a Estrutura Curricular no portal da equipe: configuração de ano/semestre, leitura CSV/PDF/OCR, prévia e confirmação assinadas, revisão humana inteira, currículos, livro de importações, ficha/ajustes, catálogo efetivo, lista por unidade, exclusão/restauração, troca de código/identidade, seleção e prévia dos seis grupos da grade. As fontes do legado foram fixadas em `01f944dd429880365e681a8cfb2c3746f5243930`; quatorze comparações observáveis com as funções originais deram resultados idênticos, com adaptadores de plataforma explicitados.

A migration candidata 0064 expande o banco; nenhuma migration publicada ou Apps Script foi alterado. A jornada local começa sem referência configurada, usa a tela para salvar/importar/editar/preparar e confirma persistência após recarregar. Também interrompe uma resposta após a gravação, exige a mesma execução e bloqueia fuga de rota enquanto a confirmação está incerta. Os testes identificaram e corrigiram o vínculo dos temporizadores do aviso e o bloqueio da interação durante a retomada.

**Candidata para revisão; não publicada nem homologada com relatório real.** O PR próprio depende da branch B7/PR #73 ainda aberta, sem merge automático. A migração das planilhas/ajustes operacionais antigos não foi executada. [Contrato, matriz e resultados](../docs/estrutura/README.md) · [Registro da rodada](rodadas/2026-12-04-173-b10-estrutura-curricular.md).

Permanece a ordem **B10 → B8 → B9**. Áreas/permissões de secretarias e docentes, Drive por setor e o novo fluxo de preenchimento/publicação da grade continuam reservados ao **B11**, aguardando a especificação do responsável.


## Próximos pacotes: B10 → B8 → B9 — rodada 172 (04/12/2026)

O responsável decidiu avançar com B10, B8 e B9 nessa ordem enquanto testa Diplomas. B11 fica para depois de B8/B9 e do prompt que ele preparará para a grade: áreas próprias de secretarias e docentes, permissões e fluxo especial. B10 prepara a Estrutura Curricular e os dados necessários à grade sem antecipar essas escolhas.

Ordem registrada nas instruções para agentes, cronograma, roadmap e decisões. Atualização apenas documental; nenhum código/ambiente foi alterado, nem foi iniciada a implementação de B10 nesta rodada. A revisão funcional entregue para o teste de Diplomas continua `2a45207`.

[Registro da rodada](rodadas/2026-12-04-172-ordem-b10-b8-b9.md).

## Premissa permanente de paridade com o legado — rodada 171 (04/12/2026)

O responsável reafirmou que toda implementação nova segue os contratos, regras de negócio e funcionalidades do repositório Apps Script, respeitando as mudanças já autorizadas. Registrados [AGENTS.md](../AGENTS.md) na raiz e a [premissa de paridade](../docs/portal/PREMISSA_DE_PARIDADE_COM_LEGADO.md), ligados à entrada de contexto, README, matriz e cronograma. Cada entrega identifica fontes e a correspondência regra/funcionalidade → implementação → evidência. O circuito inclui a chegada do pedido ao lugar correto na equipe, e não apenas o envio pelo aluno.

A possível transferência das fontes antigas para este repositório fica registrada como **acervo histórico futuro**, sem execução no novo app. Nenhuma transferência ou alteração funcional foi feita nesta rodada. O responsável informou estar publicando e iria conferir o caminho da Colação; isso não comprova ainda o resultado do deploy ou da conferência. A revisão funcional entregue continua sendo `2a45207260bb8505e9c34f309b3ac31fadbe2526`. Este incremento é documental e não exige repetir sua publicação.

[Registro da rodada](rodadas/2026-12-04-171-premissa-paridade-legado.md).

## B7 — entrada correta no gerenciador — rodada 170 (04/12/2026)

O responsável mostrou no PDF que o pedido chegava à notificação, mas o clique abria a Comunidade, o selo não aparecia em Diplomas e o filtro da colação mostrava zero processos. Corrigidos destino/selos das notificações COL e a entrada do gerenciador: pedidos ainda sem processo aparecem junto aos filtros, com acesso ao detalhe e à conferência de identificação no próprio Diplomas. A decisão reutiliza a fila e as permissões de Pessoas; não confirma cadastro automaticamente nem amplia autorização.

Também corrigida a consulta que repetia o primeiro pedido nas várias linhas/páginas e a contagem da fila filtrada por pedido. A tela B7 sinaliza e bloqueia interação enquanto uma ação termina, evitando perder cliques. Validação: banco 371/371, B7 103/103, interface 186/186, auditoria original 14/14, operador/login 28/28, Chromium 2/2, migrations 162/162 e sintaxe 329/329. Os dez testes novos dão 1/10 na base anterior e 10/10 depois. Jornadas agora percorrem notificação, selo, filtros, detalhe e decisão, inclusive conta mestre em ensaio. [Relatório e evidências](../docs/correcoes/b7-gerenciador-20261204/RELATORIO.md).

Sem migration, Apps Script, dependência ou recurso externo alterado. PR #73 segue aberto; publicação dos Workers e conferência pelo responsável continuam pendentes. A aprovação independente de `7c19378` não aprova automaticamente este head posterior.

## B7 — campos do aluno e históricos exclusivos da equipe — rodada 169 (03/12/2026)

O responsável identificou que a página do aluno ainda oferecia os três históricos escolares, contrariando o formulário antigo. Corrigida a separação: aluno envia/reutiliza/retoma apenas RG/CIN e certidão; equipe continua anexando, substituindo e analisando os históricos em Diplomas. A recusa também vale no servidor e em novo bilhete de envio, preservando arquivos e versões anteriores. Histórico já associado ao pedido por código antigo permanece no processo após correção de dados pessoais.

Conferência dos campos do legado também restaurou o e-mail de acesso em leitura e a descrição de divergência cadastral, versionada no armazenamento de textos restritos já existente e visível à equipe. Sem migration, DDL, Apps Script ou dependência nova. Fonte de verdade dos campos em [CAMPOS_LEGADO.md](../docs/correcoes/b7-campos-aluno-20261203/CAMPOS_LEGADO.md); validação e limites no [relatório](../docs/correcoes/b7-campos-aluno-20261203/RELATORIO.md). PR #73 continua em avaliação, sem merge ou deploy pelo agente.

## B7 — recebimento e formulário nos moldes do legado — rodada 168 (03/12/2026)

Atendendo ao pedido do responsável enviado por PDF: COL passa a ter um único prazo (abertura/encerramento) e semestre acadêmico, salvos juntos em Formulários e períodos. Datas podem atravessar o ano; o servidor deriva o ano das habilitações concluídas da referência atual. O aluno marca cursos concluídos, responde Sim/Não e escolhe pendências sem sobrepor a mesma habilitação. Diplomas conserva modelos, cerimônia e signatário e aponta para o editor único. Calendários, pedidos e versões anteriores são preservados.

A jornada completa no Chromium começa sem calendário nem referência e configura pela tela antes de percorrer pedido, anexos, identificação, quatro etapas, parser, emissão e acompanhamento; outra jornada cobre resposta perdida, recarga, escolhas, desativação/reabertura e ensaio restrito. Validação local: banco 357/357, B7 89/89, interface 180/180, auditoria original 14/14, operador/login 28/28, Chromium 2/2, migrations 162/162, DDL 51 cenários e 15 planos; sintaxe 326/326. As suites se sobrepõem. Serviços Google simulados; sem homologação institucional real.

Sem migration, DDL, Apps Script, dependência ou acionador alterado. O mapa gerado de campos de auditoria foi atualizado a partir do DDL já existente. PR #73 continua aberto; o parecer independente de `7c19378` não aprova automaticamente este acréscimo. [Relatório e evidências](../docs/correcoes/b7-formulario-legado-20261203/RELATORIO.md), [contrato](../docs/formularios/COLACAO_DIPLOMAS.md) e [rodada 168](rodadas/2026-12-03-168-b7-formulario-legado.md). Próximo passo: publicar o head fixado para avaliação e repetir a configuração/ensaio no app. Nenhuma publicação ou integração à main executada pelo agente.

## Diretriz permanente — entrega completa de cada formulário (03/12/2026)

O responsável reforçou que toda implementação deve funcionar de ponta a ponta no app, desde as configurações até as funcionalidades. O critério vale para todos os formulários e seus gerenciadores: configurar pela interface, enviar, atender, integrar documentos/comunicações pertinentes e acompanhar o resultado. A prova integrada deve começar sem configuração do serviço; SQL de ativação ou referência não substitui essa etapa. Pendências de configuração/homologação mantêm o estado parcial. Registrado em [DECISOES.md](DECISOES.md), no ponto de entrada [README.md](README.md) e no [circuito obrigatório](../docs/portal/CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md#2-unidade-de-entrega-obrigatória).

## B7 — calendário de Colação recusado na homologação — rodada 167 (03/12/2026)

O Grok revalidou `7c19378` como APTO para integração, sem novo achado, em [47f470a](https://github.com/caiolunardi/GRADIP_Plataforma/blob/47f470a06801d991e23290d4e6fdbfb8faa05c4c/docs/auditorias/b7-pr73-revalidacao-20261203/PARECER.md). O responsável publicou essa revisão para ver e aceitar antes do merge: dois portais, três migrations aplicadas (31 no total), banco/cadastros/permissões preservados, sem repetir importação e FK zero. Informou também atualização do Apps Script; a captura mostra código novo e ciclo concluído sem tarefas. O agente não conferiu a versão implantada do Web App nem homologou recursos Google reais. [Registro informado](../docs/correcoes/b7-calendario-20261203/PUBLICACAO_INFORMADA.md).

Na primeira configuração pela tela, foi reproduzido `FORMULARIO_NAO_CONFIGURAVEL`: a consulta incluía Colação, mas a guarda de `INS.SERVICO.SALVAR` ainda aceitava só TRT/HAB/EXC/TRP. Corrigido o código para consulta, catálogo e gravação usarem a mesma lista do catálogo compartilhado. Sem mudança de conta/perfil, modo de ensaio, migration, Apps Script ou dependência. Novos testes cobrem configuração inicial sem SQL de ativação, referência, envio do mestre, recusa das demais contas e preservação das guardas. [Correção e evidências](../docs/correcoes/b7-calendario-20261203/RELATORIO.md).

O parecer de aptidão anterior continua vinculado a `7c19378`; a correção posterior não tem aprovação independente registrada. Próximo passo operacional: publicar a revisão corrigida e repetir a configuração pela interface; homologação institucional e aceite final permanecem pendentes. PR #73 continua aberto, sem merge e sem deploy executado pelo agente.

## B7 — correções da auditoria do PR #73 — rodada 166 (03/12/2026)

Sobre o head auditado `fa74994d038ccd99829295c61c6f7e47b54b1893`: corrigidos B7-AUD-004 (escrita pela pessoa confirmada; remetente só acompanha), 005 (divergência retida sem reescrever a ficha), 002 (resultado de retenção explícito na API e nos portais), 001 (leitura exige resumo e tamanho válidos) e 003 (documentação aponta para 0061/0062). Nenhuma migration foi criada ou alterada nesta correção. A autorização é revalidada no batch; a conferência iniciada continua preservada.

Os 14 testes originais do Grok foram copiados integralmente da auditoria `5d819f0`, com hashes de proveniência: os mesmos quatro casos que falham em `fa74994` passam depois das correções. Regressões adicionais cobrem a decisão entre preparação/escrita, a conferência entre commit/reação, retorno explícito de retenção, idempotência e a jornada no Chromium. Resultados e limites no [relatório](../docs/correcoes/b7-pr73-20261203/RELATORIO.md) e na [rodada 166](rodadas/2026-12-03-166-b7-correcoes-auditoria.md).

O parecer independente de aptidão com ressalvas vale para `fa74994`, não constitui aprovação deste novo head. Próximo passo: rechecagem das correções e aceite do PR; depois homologação institucional real antes de abrir a Colação. **Sem merge, deploy, D1 remoto, e-mail real ou mudança de acionadores nesta rodada.**

## B7 — Colação, Diplomas, identificação e parser — rodada 165 (03/12/2026)

Candidata em `feat/b7-colacao-diplomas-20261203`, sobre `main` `4a566b511ac8517d7b2ee39e1e206ab2ab45a93c`. Implementados os dois portais: pedido/versionamento/anexos, fila humana em Pessoas, encaminhamento após o fato com recuperação (DP-19), quatro etapas, parser e motor acadêmico adaptados do legado, conferência humana, certificado/ofício em PDF, avisos, lista e lote. Migrations candidatas 0061–0063; as 28 anteriores permanecem intactas.

A análise usa os conjuntos ativos do B6, sem desempate de currículo e sem transformar ausência em zero. Drive do GRADIP é o já configurado; Drive por secretaria segue B11. Login alternativo continua válido. Ensaio fica marcado por registro e não se torna processo real depois da liberação.

Validação local e evidências no [relatório](../docs/formularios/validacao-b7/RELATORIO.md); [contrato](../docs/formularios/COLACAO_DIPLOMAS.md) e [rodada 165](rodadas/2026-12-03-165-b7-colacao-diplomas.md). A jornada Chromium usa PDF.js real e serviços Google simulados. **Sem merge, deploy, D1 remoto, e-mail real ou alteração de acionadores.** Próximo passo: revisão independente do PR; depois, configuração e homologação dos recursos institucionais pelo operador antes de abrir o recebimento.

## Correções S-01 e SEG-007 — rodada 164 (02/12/2026)

Implementadas em `8adacc5`, aprovadas pela revisão independente do Grok (`903b2bb`) e integradas pelo PR #72 no merge `3c69a1457884d148e95d64a21d4b6a9701726e34`. O responsável executou a publicação fixada desse merge: dois portais OK, banco/mestre preservados, 28 migrations conferidas, zero migrations aplicadas, zero violações FK e sem repetir a importação. Também confirmou a atualização da versão implantada do Web App Apps Script. Publicação registrada como informada pelo operador, sem nova consulta remota do agente ou homologação geral de produção.

S-01 restringe o CC do TRT aos contatos atuais da mesma pessoa, inclusive na remessa da fila anterior; SEG-007 percorre a busca de pasta legada e recusa resultado incompleto/ambíguo. Login alternativo e Gmail preservados, sem migration nova deste pacote. Os demais achados ficam para a consolidação final; o próximo bloco de formulários segue B7, sem implementação iniciada nesta rodada. [Rodada 164](rodadas/2026-12-02-164-correcoes-envios-pastas.md), [parecer do Grok](https://github.com/caiolunardi/GRADIP_Plataforma/blob/903b2bb/docs/auditorias/revisao-pr72-20261202/PARECER.md) e [publicação informada](../docs/correcoes/seguranca-envios-pastas-20261202/PUBLICACAO_INFORMADA.md).

## Anexos dos formulários — rodada 163 (02/12/2026)

O anexo só entra pelo campo do formulário (DOC-R11): o envio do pedido grava cada anexo com o nome "Rótulo do campo - Nome completo - protocolo.ext" e a ligação ao pedido; a página pede o bilhete de cada anexo (`DOC.ANEXO.LIBERAR`, migration 0060) e manda o arquivo ao adaptador. "Meus documentos" ficou só leitura; o envio avulso saiu do portal real. A equipe vê os anexos na ficha com "Visualizar" (desde 08/12/2026, o arquivo vem pelo bilhete de leitura e abre numa janela do portal com "Baixar"; a prévia do Drive e o "Abrir no Drive" saíram). Os componentes ficam prontos e entram no primeiro formulário com anexo (B7). Detalhes em [rodadas/2026-12-02-163-anexos-dos-formularios.md](rodadas/2026-12-02-163-anexos-dos-formularios.md).

## Anexos na pasta do aluno (conexão com o Drive) — rodada 162 (01/12/2026)

Antes do B7, a pedido do responsável: o anexo do aluno vai da página direto ao adaptador do GRADIP (bilhete de uso único, DP-08 c) e é gravado na pasta do aluno dentro da pasta dos alunos do Drive do GRADIP: a registrada, a do legado com o Nº USP no nome ou uma nova "Nome completo Nº USP" (DOC-R10). Migration 0059 (pasta dos alunos, tipo DOCUMENTO_ALUNO, ligação anexo-pedido, `DOC.DOCUMENTOS.CONSULTAR`). "Meus documentos" na página Meus pedidos. O portal real só abre o envio com o Web App e a pasta dos alunos configurados pelo operador. Detalhes em [rodadas/2026-12-01-162-anexos-pasta-do-aluno.md](rodadas/2026-12-01-162-anexos-pasta-do-aluno.md).

## B6 — Regras curriculares e contagem de créditos — rodada 161 (01/12/2026)

Gerenciador das regras curriculares para a equipe (conjuntos por habilitação e currículo, com rascunho, ativação, correção com motivo e histórico, nova versão e cópia para outro currículo) e contagem de créditos do aluno, calculada no navegador, sem envio. Migration 0058 (aditiva, pelo `-AtualizarPortais`). A planilha REGRAS_CURRICULARES entra pelo operador `-Regras <xlsx> -Plano`, sem sobrescrever conjunto existente. As mesmas regras servirão ao B7 (colação e diplomas). Detalhes na [rodada 161](rodadas/2026-12-01-161-b6-regras-curriculares.md). Sem publicação, D1 remoto, e-mail ou merge nesta rodada.

## B5 — Trancamento parcial no portal — rodada 160 (01/12/2026)

Formulário do aluno (textos do formulário anterior, com as datas da janela) e gerenciador da equipe do Trancamento parcial, com **decisão por disciplina** (trancada ou indeferida com motivo), na ordem de preferência do aluno; o pedido conclui na última decisão e o aviso traz o resultado de cada uma. Migration 0057 (aditiva, pelo `-AtualizarPortais`); serviço fechado até a janela ser programada; ensaio do mestre até `TRP_LIBERADO=1`. Detalhes na [rodada 160](rodadas/2026-12-01-160-b5-trancamento-parcial.md). Sem publicação, D1 remoto, e-mail ou merge nesta rodada.

## B4 — Exclusão de disciplinas no portal — rodada 159 (01/12/2026)

Formulário do aluno e gerenciador da equipe da Exclusão de disciplinas, com **decisão por disciplina** (excluída, ou indeferida com motivo ao aluno); o pedido conclui quando a última disciplina é decidida e o aviso ao aluno traz o resultado de cada uma. Migration 0056 (aditiva, pelo `-AtualizarPortais`); serviço fechado até a janela ser programada; ensaio do mestre até `EXC_LIBERADO=1`. Nome da disciplina pelo catálogo do B3. Textos aprovados pelo responsável. Detalhes na [rodada 159](rodadas/2026-12-01-159-b4-exclusao-disciplinas.md). Sem publicação, D1 remoto, e-mail ou merge nesta rodada.

## B3 — Disciplinas completas no catálogo — rodada 158 (01/12/2026)

Migration 0055 (aditiva, pelo `-AtualizarPortais`): cargas de estágio, práticas, extensão e ATPA, modalidade, semestre, grade, observações e ativação no Júpiter em `ec_disciplinas`, mais currículos, oferta por habilitação e requisitos, com Psicologia (47012) e as três habilitações como referência. O operador `-Disciplinas` passa a ler o .xlsx inteiro (abas DISCIPLINAS, OFERTA_HABILITACAO e HISTORICO); o ensaio com a planilha real deu 217 disciplinas, 399 ofertas, 236 requisitos e 0 divergências. A ficha mostra os dados da planilha e a oferta com requisitos. Detalhes na [rodada 158](rodadas/2026-12-01-158-b3-disciplinas-completas.md). Sem publicação, carga remota ou merge nesta rodada.

## B3 — Catálogo de disciplinas e complemento de Pessoas — rodada 157 (01/12/2026)

Catálogo mínimo de disciplinas no portal dos servidores (Planejamento acadêmico → Catálogo de disciplinas): lista com busca e filtros, ficha com histórico, cadastro manual e troca de código que preserva o antigo. Migrations 0053 (catálogo) e 0054 (exportação de Pessoas), aditivas, pelo `-AtualizarPortais`. A planilha DISCIPLINAS entra pelo operador (`-Disciplinas <csv> -Plano`); o ensaio local com a planilha real deu 217 novas e 0 divergências. Pessoas ganhou filtro por ano/semestre de ingresso e exportação CSV/PDF. Os formulários consultam o catálogo pela `EC.CATALOGO.CONSULTAR` (B4/B5). Detalhes na [rodada 157](rodadas/2026-12-01-157-b3-catalogo-disciplinas.md). Sem publicação, migração remota ou merge nesta rodada.

## B2 — Abertura de Habilitações no portal — rodada 156 (01/12/2026)

Formulário do aluno e gerenciador da equipe da Abertura de Habilitações, no molde do TT: migration 0052 (aditiva, pelo `-AtualizarPortais`), pendência por programa, concluir e avisar separados (vale a data da última conclusão), indeferir com motivo, notas internas, relatórios por programa, Meus pedidos e centrais de notificação. Histórico pela planilha com `-HistoricoHab` (aba de respostas) e `-HistoricoHab -AbaHistorica` (2021–2022, só consulta). Na base real, ensaio do mestre até `HAB_LIBERADO=1`. Sem publicação, D1 remoto, e-mail ou merge nesta rodada. Ver [rodada 156](rodadas/2026-12-01-156-b2-abertura-habilitacoes.md).

## Consolidação da pilha no main — rodada 154 (30/11/2026)

B0 escolhido pelo responsável. A branch `consolidacao/main-20261130` leva ao `main` toda a linha principal (#13 … #53: 81 commits, sem conflito) e corrige a prova 9 do `p3_gmail_0046`, que deixa de depender do histórico do git. Os 25 PRs fora da linha têm destino proposto em [PRS_FORA_DA_LINHA_PRINCIPAL.md](../docs/auditorias/PRS_FORA_DA_LINHA_PRINCIPAL.md). Nenhum PR foi fechado. Merge e fechamentos dependem do responsável. Em seguida, B1 (Trancamento Total completo) direto a partir do `main`. Ver [rodada 154](rodadas/2026-11-30-154-consolidacao-main.md).

## Auditoria do pacote 144–151 e correções — rodada 153 (30/11/2026)

A cota semanal do Codex acabou; o Claude assumiu. Auditoria independente do pacote publicado `057eb8a` (rodadas 144–151): **aprovado** ([parecer](../docs/auditorias/claude-pacote-144-151-20261130/PARECER.md)). Correções pedidas pelo responsável na rodada 153: (A1) trocar só o e-mail USP não bloqueia mais o login pelo alternativo; (Meus pedidos) os pedidos são da pessoa, e qualquer login dela vê os mesmos. Decisão do responsável sobre A2: os e-mails da base são confiáveis e o login pelo alternativo segue automático. Sem migration; aguarda revisão do PR, publicação com `-AtualizarPortais` e conferência pelo responsável. Ver [rodada 153](rodadas/2026-11-30-153-correcoes-auditoria-login-meus-pedidos.md).

## Plano de migração dos formulários e gerenciadores — rodada 152 (30/11/2026)

O responsável pediu leitura do repositório Apps Script e cronograma para tornar todos os formulários e gerenciadores funcionais, com **entrega conjunta do par**. Plano e matriz em [CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md](../docs/portal/CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md) e [MATRIZ_REGRAS_MIGRACAO.md](../docs/portal/MATRIZ_REGRAS_MIGRACAO.md). Fontes: legado main 01f944dd; portal 9a614428 (produto publicado informado 057eb8a3).

Sequência: revisão/fecho TRT → Habilitações → catálogo mínimo e complemento de Pessoas → Exclusão → Parcial → Regras/simulador → Colação/Diplomas e fila de identificação → BUSP/Intercâmbio conforme levantamento → Estrutura/Grade completas → consolidação. Primeiras entregas não esperam migrar o catálogo curricular completo nem todos os outros sistemas. Gerenciadores EXC/TRP e as duas pontas BUSP/Intercâmbio não têm fonte completa no legado: levantar estados/processos antes de fechar esses pares; não inventar requisitos ou apresentá-los como migrados.

Estimativa inicial 22–36 rodadas completas, condicionada às fontes/integrações/revisão e recalibrada após TRT/HAB. Não equivale a dias ou tempo de IA garantido. Próxima implementação recomendada: B0+B1, para encerrar a condição de ensaio do TRT quando o par estiver pronto. Só documentação nesta rodada; sem código de produto, migration, alteração do calendário/contas, dados reais, Google/Cloudflare, deploy ou merge. Ver [rodada 152](rodadas/2026-11-30-152-plano-migracao-pares.md).


## Publicação informada e uso confirmado — 29/11/2026

O responsável executou a revisão funcional `057eb8a3aaf2f5122e21fb83621b585e3522f55d` no PC autenticado e enviou o [JSON final do operador](../docs/portal/FORMULARIOS_E_PERIODOS_PUBLICACAO_INFORMADA_20261129.json). Resultado informado: dois portais publicados, uma migration aplicada (total 18), FK zero, banco e identidade mestre preservados, sem repetir a importação, enviar e-mail ou operar o Drive. Backup preservado privadamente.

Também informou “As configurações tao rolando” e enviou captura da tela Formulários e períodos, com TRT no regime Contínuo e Recebimento habilitado. Registrar como publicação e funcionamento **informados pelo responsável**; a captura comprova a tela em uso, sem constituir nova leitura independente do D1 ou comprovação isolada de todos os limites do calendário. O ensaio exclusivo da administração continua explícito na tela.

O próximo encaminhamento é a auditoria independente do Claude sobre o pacote acumulado. Os demais formulários continuam no bloco seguinte. Este registro só altera documentação e não exige novo deploy.

## Formulários e períodos — rodada 151 (29/11/2026)

O responsável autorizou o primeiro bloco do plano 150. Implementados menu Configurações → Formulários e períodos, calendário contínuo/sazonal por ano/semestre, habilitação explícita, prévia e histórico, consulta/edição pela matriz e projeção pública mínima do catálogo. TRT continua ensaio exclusivo da identidade mestre original; os Apps Scripts em produção permanecem com PERIODOS. Colação, Exclusão e modalidades de Intercâmbio ficam para a migração de cada formulário.

Gravação agregada com versões, relógio do banco e auditoria; falha no segundo semestre desfaz o conjunto. Troca de regime/desativação preserva calendário/pedidos; cancelamento só de janela futura sem pedidos, explicitamente auditado. Migration 0050 acrescenta apenas perfil gerenciado INS e dois mapeamentos, sem conceder direitos. Modo novo -AtualizarFormularios faz backup adicional, aplica só 0050 e publica os dois portais sem reimportar Pessoas. Modo -AtualizarPortais continua sem escrita no D1 e exige 18 migrations corretas antes do deploy.

Validação local registrada na [rodada 151](rodadas/2026-11-29-151-formularios-periodos.md). Código e roteiro preparados para o PC autenticado; sem publicação, consulta/escrita remota em D1/Cloudflare/Google, e-mail ou merge nesta rodada. Próximo passo: atualização única e conferência funcional; Claude após a conferência. Ver [operação e contrato](../docs/portal/FORMULARIOS_E_PERIODOS.md).


## Plano de formulários e períodos — rodada 150 (29/11/2026)

O responsável confirmou a correção do botão Google (149) e pediu leitura do repositório dos Apps Scripts para planejar a migração do controle de abertura. Plano preparado em [PLANO_FORMULARIOS_E_PERIODOS.md](../docs/portal/PLANO_FORMULARIOS_E_PERIODOS.md), comparando o painel antigo na revisão 01f944dd com a plataforma 7291bbd7. Somente documentação; nenhuma API, tela, migration, dado ou publicação alterada nesta rodada.

Proposta: Configurações → Formulários e períodos, regime contínuo/sazonal, calendário por ano/semestre, desativação explícita, matriz de acesso e gravação agregada auditada. Reutilizar ins_servicos/ins_janelas/ins_periodos_letivos e a guarda de prazo existente, acrescentando integração de API/catálogo/permissões e metadados necessários. Primeiro bloco funcional com TRT, mantendo o ensaio do mestre; Colação, Exclusão e modalidades de intercâmbio preservam editores/regras próprios ao migrarem. D1 não altera um Apps Script que ainda lê PERIODOS. Operador precisa tratar a nova migration sem repetir a carga real nem romper o modo de atualização sem escrita. Implementação aguarda encaminhamento do responsável.


## Fundo do botão Google — rodada 149 (29/11/2026)

Após receber o comando de publicação da rodada 148, o responsável enviou uma captura do formulário com uma faixa branca em volta do botão Google e pediu sua remoção. Correção somente em `src/design/google-login.css`: esquema claro e fundo transparente no contêiner/iframe, mantendo tema escuro/claro, formato e autenticação oficiais já existentes. Componente compartilhado dos dois portais e menu da conta; sem alteração de JavaScript de login ou backend.

Conferência local do canvas entre origens reproduziu a faixa branca no escuro e a transparência após a correção, em 320/1280 px; claro preservado. Frontend/operador 122/122 e quatro builds aprovados. Sem novo ensaio de banco, migração, importação ou operação remota. A correção fica na continuação do PR #49, aguardando atualização e conferência visual do SDK real pelo responsável. A captura não substitui o JSON final do operador. Ver [rodada 149](rodadas/2026-11-29-149-fundo-botao-google.md).


## Fila e histórico do Trancamento Total — rodada 148 (29/11/2026)

O responsável autorizou mais um bloco conjunto: busca automática por nome, número USP e referência, período de recebimento em Brasília e histórico com responsável. Filtros e totais são consultados no D1, com páginas de 50; buscas antigas não substituem a atual. Abrir/voltar conserva filtros e página. Concluir/reabrir atualiza fila e detalhe; página final vazia volta à última válida. Histórico usa eventos existentes, com data e nome atual da pessoa registrada como ator, até 100 e total indicado quando houver mais. O acompanhamento do aluno continua sem responsáveis ou justificativa.

Reutiliza operações e guardas de TRT. Sem migration, perfil, concessão ou importação nova. Pessoas reais, permissões, identidade mestre e ensaio exclusivo do mestre preservados. Somente a situação vai na URL; pesquisa/datas ficam na memória da tela. Nenhuma operação remota em Cloudflare, D1 ou Google. O pacote inclui os incrementos anteriores para um único `-AtualizarPortais` no PC autenticado; publicação/conferência continuam pendentes e a auditoria do Claude vem depois. Ver [contrato](../docs/formularios/GERENCIADOR_TRANCAMENTO.md), [rodada](rodadas/2026-11-29-148-fila-trancamento-busca-historico.md) e [validação local](../docs/portal/validacao-fila-trancamento/RESUMO.json).


## Meus pedidos e resumo de atendimento — rodada 147 (29/11/2026)

O responsável autorizou o próximo bloco conjunto: acompanhamento no aluno e resumo da equipe, inicialmente para TRT. Novo item **Meus pedidos** na sidebar, com lista de envios da própria conta, filtro, páginas de 20, detalhes, histórico público e impressão do comprovante. O botão do comprovante após enviar abre essa página. As cinco seções do aluno, Grade e Ajuda permanecem preservadas; catálogo com 28 rotas (15 aluno, 12 equipe e uma entrada de laboratório).

Na página inicial da equipe, **Atendimento** consulta totais de pendentes/concluídos somente se a conta tem acesso confirmado ao gerenciador. Cartões abrem a fila no filtro correspondente, preservado na recarga. Não há contagens inventadas para serviços em preparação. Concluir/reabrir continua no gerenciador com as permissões e a versão existentes.

Reutiliza operações de leitura de TRT, com revalidação de titularidade/escopo no batch. Os pedidos continuam vinculados à identidade Google que os enviou; outro endereço da mesma pessoa não junta históricos nesta etapa. Justificativa, notas livres e dados internos não integram o acompanhamento do aluno. Sessão/troca de conta invalidam respostas atrasadas. Aluno ativo cadastrado pode consultar vazio; envio e formulário de TRT continuam no ensaio exclusivo da identidade mestre original. Sem migration, operação, perfil ou concessão nova.

A revisão inclui login/e-mail alternativo, seções do aluno e conferência de Pessoas. Publicação/conferência serão feitas de uma vez pelo responsável no PC autenticado, usando `-AtualizarPortais` da nova revisão fixada. Não repetir a importação real nem usar o antigo demonstrador. Nenhuma operação remota em Cloudflare, D1 ou Google pelo executor; P3/B5 preservados. Auditoria do Claude solicitada após a conferência funcional. Ver [contrato](../docs/portal/ACOMPANHAMENTO.md) e [rodada 147](rodadas/2026-11-29-147-meus-pedidos-resumo-atendimento.md).


## Conferência de Pessoas e documentação vigente — 29/11/2026

Rodada 146: o responsável concordou em começar pela conferência do cadastro importado e pediu a auditoria do Claude depois do funcionamento. Novo botão **Conferir cadastros** em Pessoas: contagens por busca/vínculo/escopo, grupos de contato USP, ingresso, cargo/setor e escolhas de e-mail/pasta, além de contas funcionais a confirmar somente para o mestre. Alternativo e pasta ausentes são informações complementares, fora do total de pendências. Filtros não corrigem dados automaticamente; a ficha existente continua responsável pelas escolhas e gravações.

Busca automática e proteção contra resposta antiga preservadas. Ao voltar da ficha, mantém o filtro e atualiza as contagens. Leitores podem consultar dentro de seu escopo, sem salvar ou confirmar contas. Reutiliza PES.PESSOAS.LISTAR e suas guardas; sem operação, migration ou concessão nova. README e guias de Pessoas/Conta/TRT foram alinhados à importação concluída; estados antigos ficam identificados como históricos.

Esta revisão herda o login/e-mail alternativo da 144 e as seções do aluno da 145, ainda sem publicação. O responsável fará um único `-AtualizarPortais` e uma conferência no PC autenticado; não repetir a importação nem trocar o alvo. Nenhuma operação remota pelo executor. “Meus pedidos” e o resumo de atendimento são próximos blocos, ainda não implementados. Ver [contrato](../docs/pessoas/CONFERENCIA.md) e [rodada 146](rodadas/2026-11-29-146-conferencia-cadastro-pessoas.md).


## Portal do aluno por seções — pacote combinado (29/11/2026)

Rodada 145: o responsável está no ROG Ally e informou que não publicou a rodada 144. Autorizou antecipar o segundo pedido e realizar depois um único deploy/conferência do login e da reformulação. Esta instrução substitui a espera pela aprovação visual descrita abaixo; nenhuma publicação remota ocorreu.

O aluno passa a navegar por Matrícula e disciplinas, Formação e conclusão, Benefícios e serviços, Intercambistas / Exchange Students e Atendimento online. Os formulários ficam no quadro central, com busca local em todas as seções. Limpar a busca volta à seção escolhida; links antigos continuam válidos e o menu marca a seção do formulário. Grade mantém o atalho direto e Ajuda permanece como estava.

BUSP, intercâmbio e contagem de créditos foram acrescentados como prévias informativas, sem envio ou cálculo. Atendimento online é uma página de apresentação, sem abrir WhatsApp. O trancamento total continua sendo o único formulário conectado, nos limites do ensaio vigente. Cadastro, permissões e backend da rodada 144 são herdados integralmente.

Publicação preparada pelo mesmo `-AtualizarPortais` e pela nova revisão fixada, que reúne os dois pedidos; não executar uma nova importação. Ver [rodada 145](rodadas/2026-11-29-145-portal-aluno-secoes.md) e [organização](../docs/portal/ALUNO_POR_SECOES.md).

## Login Google no menu e e-mail alternativo (29/11/2026)

Rodada 144: primeiro pedido dos dois PDFs, com a inclusão do e-mail alternativo autorizada explicitamente no chat. O menu da conta contém o botão oficial Google, com popup e retorno para a tela atual. Os pontos de login dos dois portais compartilham botão arredondado, tema claro/escuro e espaçamento. Dispatcher por botão impede misturar o retorno do menu com o do formulário; uma leitura de sessão ausente não remonta o botão durante o login.

A base real passa a aceitar o e-mail USP e o contato alternativo atual, quando Gmail ou Workspace validado pelo Google. A identidade aponta para a mesma pessoa e nasce AUTOMATICA; confirmação da equipe e matriz de acessos continuam obrigatórias. Nenhum perfil ou privilégio mestre é concedido pelo login. Trocar/retirar o alternativo revoga seu acesso; contato histórico é recusado. A guarda revalida o cadastro no batch. O opt-in é exclusivo de `PORTAL_REAL=1` + `LOGIN_EMAIL_ALTERNATIVO=1`; P3 conserva sua política de admissão.

Publicação preparada para os dois Workers pelo operador existente `-AtualizarPortais`, sem reaplicar importação ou migrations. Sem operações remotas pelo GPT. A organização do aluno por seções, segundo pedido, fica pendente da conferência visual deste login. O responsável confirmou as etiquetas da rodada 143 funcionando. Ver [rodada 144](rodadas/2026-11-29-144-login-google-menu-alternativo.md) e [contrato e operação](../docs/portal/LOGIN_GOOGLE_E_EMAIL_ALTERNATIVO.md).

## Etiquetas de vínculo compartilhadas (29/11/2026)

Rodada 143: Aluno azul, Servidor amarelo/âmbar e Docente verde, usando os tokens originais do tema GAS. Componente único para Pessoas, ficha, conta/Minha identificação, prévias e campos de identificação de TRT/Grade. Vínculos simultâneos permanecem visíveis; a cor não deriva do portal nem concede acesso. Temas claro e escuro e 320/1280 px conferidos no Chromium, com contraste/acessibilidade sem violações nos recortes testados. Frontend 103/103, operador 6/6, jornada real local aprovada e quatro builds reais concluídos.

Publicação preparada para os dois portais com `ImportarPessoas.ps1 -AtualizarPortais`: sem nova importação, aplicação de migrations ou SQL de escrita. Reutiliza a custódia privada e verifica as versões publicadas. O responsável confirmou esta publicação funcionando no chat, antes de enviar os pedidos da rodada 144. O responsável já confirmou a busca da rodada 142 funcionando; esse relato não é uma nova conferência remota independente. Ver [rodada 143](rodadas/2026-11-29-143-etiquetas-vinculos.md) e [padrão visual](../docs/portal/ETIQUETAS_VINCULOS.md).

## Busca automática em Pessoas (29/11/2026)

Rodada 142: busca após 300 ms de pausa na digitação, vínculo aplicado imediatamente e retorno à primeira página ao mudar filtros. Atualização só dos resultados, com foco/cursor preservados e recusa de respostas antigas. Preparada publicação somente no portal EQUIPE com `ImportarPessoas.ps1 -AtualizarPortal`, sem nova importação ou migrations. Frontend 99/99, operador 5/5 e jornada Chromium/D1 local aprovados. O responsável confirmou no chat que a busca está funcionando e responsiva; não foi fornecido um novo JSON do operador. A conversão real da rodada 141 permanece concluída. Ver [rodada 142](rodadas/2026-11-29-142-busca-digitacao-pessoas.md).

## Pessoas reais e acessos por pessoa/setor (29/11/2026)

**Conversão e publicação concluídas no PC do responsável.** O operador da revisão `8d4623c` retornou OK em 29/11/2026: 624 pessoas, 625 vínculos, 7 setores, 5 caixas institucionais e 168 referências de pastas; 17 migrations, zero violações de FK, mestre preservado e dois portais publicados. Backup mantido privadamente; nenhum e-mail enviado ou operação no Drive. Este registro usa o JSON final fornecido pelo responsável, sem nova conferência remota independente. Ver [resultado da operação](../docs/pessoas/real/OPERACAO_INFORMADA_20261129.json).

O D1 atual já é a base real de Pessoas: não recriar personas nem reaplicar a carga fictícia antiga. Regra individual substitui a herdada do setor; ausência nega; conta compartilhada consulta; mestre tem acesso integral protegido. Os demais usuários começam sem permissão e dependem da liberação administrativa. Conflitos de pasta/e-mail ficam para escolha na ficha.

A apresentação de TRT continua como ensaio exclusivo do mestre, com identificação real, sem vínculo ALUNO inventado, e-mail ou ato acadêmico. Os demais fluxos continuam prévias/preparação. As 16 migrations anteriores foram preservadas e a 0049 expandiu o esquema. Ver [rodada 141](rodadas/2026-11-29-141-pessoas-reais-acessos.md) e [operação](../laboratorio/pessoas-reais/README.md). PR #42 aberto, sem merge; P3/B5 preservados.

## Sidebar e conta nos dois portais (28/11/2026)

Ajuste solicitado após o responsável publicar e aprovar o menu: conta movida para a última posição, depois do logotipo USP, em ambos os portais. Ordem do HTML e da apresentação móvel alinhadas; conteúdo e permissões do menu preservados. Atualização no mesmo PR #40.

Rodada 139, autorizada pelo responsável: removido o modo global de abas nos portais Aluno e Servidores, preservando as etapas internas de Diplomas e demais fluxos. Menu móvel vertical com o controle de diálogo existente. Conta no cabeçalho com identificação/acessos somente para consulta, aparência e saída; eliminada a duplicação de identidade/saída nos módulos. Notificações ficam para etapa própria.

Consulta nova da própria sessão, protegida pelas verificações de origem/cabeçalho/portal e cookie do núcleo. Não aceita alvo indicado pelo navegador e não altera permissões. Saída limpa Pessoas e TRT, incluindo rascunho e consultas pendentes. Nenhuma migration nova, importação ou operação remota nesta rodada. O responsável mostrou Pessoas funcionando e aprovou o resultado anterior; o próximo bootstrap atualiza os mesmos dois links beta a partir desse cadastro.

Ver [contrato](../docs/portal/CONTA_E_NAVEGACAO.md), [rodada 139](rodadas/2026-11-28-139-sidebar-conta-portais.md) e [autochecagens](../docs/portal/validacao/RESUMO.json). Branch própria empilhada sobre o PR #39, sem merge. Publicação pelo PC autenticado; saldo remoto P3 inalterado.

## Pessoas — cadastro funcional e acessos individuais (28/11/2026)

Rodada 138, solicitada pelo responsável: gerenciador conectado ao D1, com pesquisa/filtro/paginação, ficha editável, contatos atuais, ingresso, vínculos simultâneos, cargo/setor e referência da pasta Drive. Administração mestre configurada a partir da conta nominal já validada pelo Google e da prova privada; sem regra de e-mail na interface. Aluno sem vínculo funcional é recusado no login da equipe. Perfis por módulo e setor são conferidos no servidor. Grade, aproveitamento e financeiro recebem configuração; seus fluxos não foram implementados neste pacote.

Migration nova 0048: as 15 anteriores permanecem byte a byte. O operador exporta o D1 beta antes da expansão, preserva as versões e reaproveita a identidade/pedidos existentes. Pessoas continua ativo na equipe após o prazo do TRT. Nenhuma importação de planilha real e nenhuma operação remota pelo GPT. Conta e segredos fora do Git. A publicação ocorrerá pelo bootstrap no PC já autenticado, na branch própria empilhada sobre #38; sem merge.

Validação automatizada local com D1/workerd e Chromium, incluindo campos/duplicidades, concorrência, rollback, escopo, negações, troca de conta e resposta perdida. O detalhe e os números finais estão em [validação](../docs/pessoas/validacao/RESUMO.json). Ver [rodada 138](rodadas/2026-11-28-138-gerenciador-pessoas.md) e [operação vigente](../laboratorio/trt-demo/README.md). O saldo remoto P3 não muda por estes testes.

## Trancamento total — pedido em destaque (28/11/2026)

Rodada 137: o responsável confirmou o funcionamento do formulário autenticado e pediu uma apresentação mais clara do requerimento. A tela passa a destacar trancamento total, abrangência e semestre vigente. A identificação pré-carregada fica em resumo; campos de correção ficam recolhidos, abrindo automaticamente quando faltam dados ou há erros. Justificativa, confirmação e botão citam explicitamente o trancamento.

**Verificação:** 29/29 testes locais, incluindo as duas jornadas Chromium, perda de resposta/idempotência, troca de conta e acessibilidade sem violações nos oito recortes de aluno/equipe, 320/1280 px e claro/escuro. Quatro builds Vite aprovados e revisão visual desktop/mobile. Nenhuma mudança no backend, cadastro, declaração aceita ou regras do requerimento. A revisão de interface ainda precisa ser publicada no PC já autenticado; os registros do piloto devem ser reaproveitados. Ver [rodada 137](rodadas/2026-11-28-137-clareza-formulario-trancamento.md).

## Piloto — publicação pelo responsável com login padrão (28/11/2026)

**Rodada 136, encaminhamento vigente.** O responsável já está autenticado no Wrangler como a conta institucional, no PC de casa. A indicação anterior de `--profile` em `login` e `whoami` estava errada. O pacote foi corrigido para usar `default` por ambiente, conferir conta/UUID e preparar a configuração privada neste PC sem depender das pastas do trabalho. Não é necessário Grok para operar o piloto.

Gate atual **28/28 PASS**, incluindo Chromium/D1 local e recusas de conta/perfil/preparo. O bootstrap faz o gate, quatro builds e dois dry-runs antes da publicação e pode guiar o primeiro login Google/confirmar o vínculo nominal de teste. Cliente Web é reaproveitado por metadados públicos; se oculto, pede o ID público existente, sem ler segredos.

O deploy genérico informado pelo responsável republicou os assets antigos do aluno; o próximo deploy deve usar o bootstrap fixado, que preserva essa versão e atualiza os dois portais. Publicação deste pacote e ensaio real ainda pendentes. Ver [rodada 136](rodadas/2026-11-28-136-publicacao-login-padrao.md) e [roteiro operacional](../laboratorio/trt-demo/README.md).

## Congregação — Google real e cadastro acadêmico de teste (28/11/2026)

**Encaminhamento vigente, substitui o acesso por código/personas descrito abaixo.** O responsável confirmou sua conta institucional de teste e a mesma conta para os dois portais. A home permanece pública; o formulário de trancamento total pede Google e carrega nome, número USP fictício, e-mail e ingresso do cadastro no D1 exclusivo do piloto. Outros formulários permanecem prévias.

A identidade não é semeada: o primeiro login Google validado pelo núcleo cria o sujeito verdadeiro e vínculo AUTOMATICA. O operador confirma explicitamente essa única identidade de teste antes do uso do gerenciador. Não há elevação automática de perfil na rota de login. A preparação fica registrada na tabela técnica do piloto, sem fabricar evento de auditoria do produto.

PR #38 permanece empilhado sobre #37, sem merge. Alvos: os dois Workers beta existentes e `gradip-demo-congregacao-20261130`; nenhuma alteração no banco/Worker do B5. Janela termina em 02/12 às 00h BRT, com prévias públicas preservadas. Classificação N3-C2 localizada em acesso/vínculo/escrita e N2-C2 na interface.

**Gate local concluído na rodada 135:** 24/24 testes passaram, incluindo Chromium e D1 local real com JWKS fictício; quatro builds, dois dry-runs e 14 conferências Node de sintaxe também passaram. Foi corrigida apenas uma espera do teste de navegador. A conferência Windows e o ensaio Google real ainda cabem ao operador. O link ao vivo foi inspecionado sem login e ainda exibia a prévia antiga com “Simular envio”; não é evidência de bypass de autenticação. O bootstrap mantém seu gate antes da publicação. Ver [rodada 135](rodadas/2026-11-28-135-gate-google-e-versao-publicada.md).

Próximo passo: executar o [encaminhamento único do Grok](../laboratorio/trt-demo/README.md), verificar a jornada e sair dos dois portais. Depois ensaiar no outro computador que será usado na Congregação. Conta/config/IDs privados fora do Git. Ver [rodada 134](rodadas/2026-11-28-134-google-real-piloto.md).

## Congregação — usar os dois URLs beta existentes (28/11/2026)

O responsável determinou operar o formulário e o gerenciador ao vivo nos links já publicados: `gradip-plataforma-beta.gradip-usp.workers.dev` e `gradip-servidores-beta.gradip-usp.workers.dev`, com dados fictícios e indicação BETA. O portal será o encerramento da apresentação, depois dos Apps Scripts. O encaminhamento de criação de novos URLs da rodada 132 está substituído.

Publicador do PR #38 retargetado somente aos dois Workers beta, com preservação das versões anteriores, D1 fictício separado, código do piloto e smoke completo. Demais módulos continuam prévias públicas. Após 02/12 às 00h BRT, os URLs continuam acessíveis no build visual de reserva. Nenhuma mudança no B5 ou em dados institucionais. Ver [rodada 133](rodadas/2026-11-28-133-piloto-nos-links-beta.md) e [operação do Grok](../laboratorio/trt-demo/README.md). Publicação e smoke remotos ainda aguardam o PC autorizado; não declarar os links atualizados antes da conferência.

## Congregação de 30/11 — demonstração isolada (28/11/2026)

O responsável precisa apresentar, em 15 minutos e em outro computador, o formulário de trancamento total e o gerenciador funcionando juntos. Preparado laboratório exclusivo sobre o PR #37: duas personas fictícias, frontend e núcleo de pedidos reais, D1 separado, dois hosts para cookies independentes, acesso demonstrativo identificado e protegido por senha, sem efeito no Google ou no B5. Recursos novos com nomes fixos; expiração em 02/12 às 00h BRT. Perfil N2-C2 deste demonstrador, reutilizando os controles do produto.

[Operação para o Grok](../laboratorio/trt-demo/README.md) e [roteiro dos 15 minutos](../apresentação/ROTEIRO_30NOV_PILOTO.md). Publicador e smoke preparados; publicação remota e ensaio no computador de apresentação ainda dependem da execução no PC autorizado. Não declarar URLs online antes de confirmar o resultado. Não incorporar o verificador fictício ao produto. O saldo P3 permanece inalterado.

## P4 do banco — piloto de trancamento total conectado (28/11/2026)

A pedido do responsável, a jornada de trancamento total foi implementada em branch própria sobre o produto do PR #27 (`68e120ea`), sem integrar os PRs anteriores ou publicar. Perfil localizado: N2-C2 na interface; N3-C2 na sessão, justificativa restrita e escrita. A D-039 já escolhia este piloto; o responsável agora autorizou sua implementação. Não reabrir a P4 visual anterior.

Entrega: login Google pelo núcleo existente, dados do aluno, confirmação de pedido pendente, envio atômico/idempotente, comprovante e consulta própria; consulta/conclusão/reabertura pela equipe com autorização/versão/auditoria. Migration nova 0047, gerada; as 14 anteriores permanecem byte a byte. TRT continua desligado por padrão no Worker e o build requer configuração explícita.

Verificação local: banco 192/192; frontend 92/92; pacote agrupado TRT 15/15; Chromium com Worker/D1 locais, oito combinações tela/largura/tema sem violação axe detectada ou overflow; três builds Vite. Google e dados fictícios, nenhum e-mail enviado. São autochecagens locais, não prova Google remota ou parecer independente.

Próximo: revisão independente do PR e, depois do fecho B5, smoke agrupado/ativação em homologação no alvo autorizado. Preservar runtime B5, teto de e-mails e o saldo oficial de 25 critérios abertos do parecer de 28/11 (20 H + 5 E); nenhum foi encerrado por este incremento. Sem merge, migration remota ou deploy nesta rodada.

[Guia funcional e ativação](../docs/formularios/TRANCAMENTO_TOTAL.md) · [Rodada 131](rodadas/2026-11-28-131-p4-trancamento-total-piloto.md) · [Validação](../docs/formularios/trancamento-total-validacao/RESUMO.json).

## Histórico anterior ao piloto de formulário

## Banco P3, mandato 13: envio direto para Gmail, C13g e roteiro Google (22/11/2026, São Paulo)

**Entrega:** o mesmo PR rascunho [#22](https://github.com/caiolunardi/GRADIP_Plataforma/pull/22), **sem merge**. A reauditoria do mandato 12 ([rodada 074](https://github.com/caiolunardi/GRADIP_Plataforma/blob/ceaa6f387696d2bc5bc5ba75c3ca5d6ee7105f49/Contexto/rodadas/2026-11-22-074-banco-p3-reauditoria-mandato-12.md), branch de auditoria) aprovou o núcleo Gmail e a 0046 e deixou o envio direto preso ao domínio. O código `d60b798`, testado com a árvore limpa (178 de 178, verificador geral com saída 0), trata os quatro pontos:
- **Envio por Gmail (P3-M12-B-01):** Web App em "Qualquer pessoa", executando como a conta de execução; o bilhete continua sendo a única autorização, e o `doPost` recusa o que não é um envio antes da trava, do Worker e do Drive. Página e receitas do ensaio real (H-51 a H-56). Nada foi provado no Google.
- **C13g (N-01):** conferido pelo próprio relógio do banco; controle com o relógio do JavaScript ±5 s.
- **Roteiro Google (N-03):** login pessoal separado do adaptador institucional. **N-02:** leitura do motivo documentada, sem migration.

Nenhuma migration nova. As escolhas são recomendação do autor (DECISOES.md, registro do mandato 13); o registro está na [rodada 075](rodadas/2026-11-22-075-banco-p3-envio-gmail-mandato-13.md), e o detalhe, na seção 0 de `docs/banco/ensaios/P3.md`.

**Próximo:** reauditoria independente. Depois, com a D-040, o responsável aplica só a 0046 e segue o roteiro (`P3_HOMOLOGACAO.md`, seções 0, 0.1 e 1.1). Se a política do Workspace não deixar implantar para "Qualquer pessoa", registrar e levar à DP-08 (a).

## Banco P3, mandato 12: contas Gmail admitidas (22/11/2026, São Paulo)

**Entrega:** o mesmo PR rascunho [#22](https://github.com/caiolunardi/GRADIP_Plataforma/pull/22), **sem merge**. A D-048 do responsável (contas `@gmail.com` admitidas pelo GRADIP, além do Workspace permitido) está implementada em `803dc8b`, que o roteiro local testou com a árvore limpa (171 de 171):
- **Entrada:** conferência do token separada da política; rota Gmail só com `CONTAS_GMAIL=ADMITIDAS` e admissão em `ace_admissoes` (migration nova `0046`, as 13 aplicadas sem mudança).
- **Admissão:** pelo e-mail, antes da conta; o primeiro login fixa o sujeito; a revogação bloqueia a conta e encerra as sessões.
- **Perfil:** só com vínculo MANUAL; um e-mail de contato não dá a ninguém os perfis de uma pessoa.

As escolhas técnicas são recomendação do autor, para a reauditoria. O registro está na [rodada 073](rodadas/2026-11-22-073-banco-p3-gmail-mandato-12.md), e o detalhe, na seção 0 de `docs/banco/ensaios/P3.md`.

**Próximo:** reauditoria independente. Depois, com a D-040, o responsável aplica só a 0046 e segue o roteiro (`P3_HOMOLOGACAO.md`, seção 0). Não publicar `2a904de` para testar Gmail.

## Banco P3, mandato 11: resíduos da reauditoria do mandato 10 (17/11/2026, São Paulo)

**Entrega:** o mesmo PR rascunho [#22](https://github.com/caiolunardi/GRADIP_Plataforma/pull/22), **sem merge**. A [rodada 059](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0ef2484ebb3c4db0498ddbb314630c4bbf90466e/Contexto/rodadas/2026-11-17-059-banco-p3-reauditoria-mandato-10.md) encerrou P3-B-02 a B-04, NB-01 e NB-03 e deixou dois resíduos e uma ressalva, corrigidos em `fdcc057`, que o roteiro local testou com a árvore limpa:
- **P3-B-01:** o documento só fica PRONTO sem nenhum marcador do corpo do modelo pendente; um marcador sem valor dá `CAMPOS_AUSENTES` e a cópia fica COPIA.
- **P3-NB-02:** o preflight da 0042 só libera com uma leitura válida e coerente; as outras dão `RECUSADO`, saída 2.
- **P3-NB-04:** a fixture I-3 serializa o caminho em JSON.

Nenhuma migration mudou. O registro está na [rodada 060](rodadas/2026-11-17-060-banco-p3-residuos-mandato-11.md), e o detalhe, na seção 0 de `docs/banco/ensaios/P3.md`.

**Próximo:** reauditoria final. Os passos remotos do P3 continuam com o responsável (D-040), começando pelo preflight. Os prazos propostos seguem sem decisão.

## Banco P3, mandato 10: correções da auditoria do mandato 09 (17/11/2026, São Paulo)

**Entrega:** o mesmo PR rascunho [#22](https://github.com/caiolunardi/GRADIP_Plataforma/pull/22), **sem merge**. As correções dos achados P3-B-01 a P3-B-04 e as respostas a P3-NB-01 a P3-NB-03 da [rodada 057](https://github.com/caiolunardi/GRADIP_Plataforma/blob/bd45ee1d41639d74de7f487d8e1697e40dbc225e/Contexto/rodadas/2026-11-17-057-banco-p3-auditoria-mandato-09.md) estão em `28ba8ca`, que o roteiro local testou com a árvore limpa. Entram a migration `0045` (transferência do bilhete), o preflight da 0042 com o tratamento das reservas antigas e a preparação executável da homologação (configuração com alvo e endereço, cliente de ensaio, página de login). O registro está na [rodada 058](rodadas/2026-11-17-058-banco-p3-correcoes-mandato-10.md), e o detalhe, na seção 0 de `docs/banco/ensaios/P3.md`.

**Próximo:** reauditoria. Os passos remotos do P3 continuam com o responsável (D-040), começando pelo preflight. Os prazos propostos seguem sem decisão.

## Banco P3, mandato 09: acesso, adaptador e auditoria validados no D1 local (17/11/2026, São Paulo)

**Entrega:** PR rascunho [#22](https://github.com/caiolunardi/GRADIP_Plataforma/pull/22), **sem merge**, da branch `claude/p3-acesso-adaptador` para `claude/p2-migrations-nucleo`, a partir de `0179512`. Traz as migrations `0041` a `0044`, o login Google e a sessão por cookie, a autorização no servidor com a DP-02, a fila com a reserva da I-4, o adaptador Apps Script de teste em `adaptador/apps-script/`, as rotinas do selo, da âncora, da reconciliação e do expurgo, e a DP-10 e a DP-21. O relatório está em `docs/banco/ensaios/P3.md`, e o roteiro de homologação, em `docs/banco/ensaios/P3_HOMOLOGACAO.md`. O registro está na [rodada 056](rodadas/2026-11-17-056-banco-p3-local-mandato-09.md).

**Resultado:** sem conta e sem nada na Cloudflare ou no Google, o roteiro local rodou com saída 0 em `86db1aa`: 128 de 128 testes (86 do P2 e 42 do P3), 46 casos na matriz, a pasta 67 de 67 e o catálogo 5 de 5. O HMAC não foi adotado, e o token de identidade do Apps Script atende ao contrato na suíte local.

**Próximo:** revisão independente. Depois, o responsável prepara o Google de teste e os segredos e, com a autorização da D-040, aplica 0041 a 0044 na homologação e roda os cenários H-01 a H-40.

## Banco — P2 local aceito e criação do D1 autorizada (17/11/2026)

O responsável aceitou o P2 local do PR #21 a partir da reauditoria em `f0af323`. A validação passa a ser executada localmente, com registro de SHA e resultados no PR ou parecer. [D-042](DECISOES.md#d-042--aceite-local-do-p2-validação-local-e-criação-do-d1-de-homologação-17112026) · [Rodada 050](https://github.com/caiolunardi/GRADIP_Plataforma/blob/f5b17407a20b85f312b28dfeb92ce71bfb60de33/Contexto/rodadas/2026-11-17-050-banco-p2-reauditoria-local.md)

O responsável autorizou criar o banco vazio `gradip-homologacao` na conta institucional. A execução é pelo Wrangler no PowerShell, conforme D-040. [Roteiro de criação](../docs/banco/homologacao/criar_d1.mjs)

## Banco P2: correções da auditoria da rodada 048 (17/11/2026, São Paulo)

**Entrega:** o mesmo PR [#21](https://github.com/caiolunardi/GRADIP_Plataforma/pull/21), em rascunho e **sem merge**. As correções estão em `196d911`, que foi testado num clone limpo. O registro está na [rodada 049](rodadas/2026-11-17-049-banco-p2-correcoes-rodada-048.md), e o detalhe, na seção 10 de `docs/banco/ensaios/P2.md`. O pedido é a [rodada 048](rodadas/2026-11-17-048-banco-p2-auditoria-mandato-08.md).

**Resultado:** a correção foi feita sem conta, e nada rodou na Cloudflare. Ela cobre:
- SOL-R03: outra conta com a mesma chave recebe a recusa `CHAVE_EM_USO`.
- ACE-R09: a classe da operação no catálogo é conferida no batch.
- A atribuição válida é escolhida entre as candidatas e revalidada no batch.
- SOL-R08: a rejeição da pendência com pessoa provável passou a ser aceita. Isso mudou o CHECK no DDL 08 e na migration `0008`.
- R-05: o conferidor exige o envelope de sucesso.

As seis regressões novas falham no código auditado e passam no corrigido. O roteiro completo, num clone limpo, deu 86 de 86.

A reauditoria foi concluída na rodada 050. [Parecer](https://github.com/caiolunardi/GRADIP_Plataforma/blob/f5b17407a20b85f312b28dfeb92ce71bfb60de33/Contexto/rodadas/2026-11-17-050-banco-p2-reauditoria-local.md)

## Banco P2, mandato 08: migrations do núcleo e unidade de trabalho validadas no D1 local (17/11/2026, São Paulo)

**Entrega:** PR rascunho, **sem merge**, da branch `claude/p2-migrations-nucleo` para `audit/p1-retomada-binding-20261116`, a partir de `6828248`. Traz `migrations/0001` a `0008`, a ferramenta `docs/banco/ferramentas/migracoes.mjs`, a camada de dados em `worker/banco/`, os testes em `tests/banco/`, a CI `.github/workflows/banco.yml`, o modo de leitura do esquema e os dados fictícios de homologação em `docs/banco/homologacao/`, e o relatório `docs/banco/ensaios/P2.md`, com as saídas em `p2-local/saidas/`. O registro está na [rodada 047](rodadas/2026-11-17-047-banco-p2-local-mandato-08.md). O mandato é o da [rodada 046](rodadas/2026-11-17-046-banco-p1-aceite-e-mandato-08.md), com a [D-041](DECISOES.md).

**Resultado:** tudo foi feito sem conta, e nada rodou na Cloudflare. As oito migrations aplicam limpas num D1 local vazio, e a segunda aplicação não tem pendência. O catálogo, os dois registros, os checksums e as chaves estrangeiras conferem (5 de 5, e 47 de 47 na pasta). Os 80 testes passam no D1 local: as regras P2 do núcleo, C1 a C13 sobre o tipo fictício, os controles negativos e a arquitetura. ADR-B004 e ADR-B007 estão APROVADOS pela D-041. A DP-25 continua aberta, e a DP-16 foi ajustada pela D-041.

**Próximo:** auditoria independente da entrega (ChatGPT, D-040). Depois, a autorização do responsável para criar o D1 de homologação, aplicar as migrations e carregar os dados fictícios, e as medições na homologação.


## Banco P1, mandato 07: roteiro remoto corrigido e controles provados no local (16/11/2026, 14h26, São Paulo)

**Entrega:** o mesmo PR [#20](https://github.com/caiolunardi/GRADIP_Plataforma/pull/20), ensaio em rascunho e **sem merge**, na branch `claude/p1-prova-remota`, a partir de `2655abb`. As correções estão em `0341563` e `10d3ab7`; o SHA testado é `10d3ab73b8de68b1a2bff601bfe51409863ab704`. O relatório é a seção 17 de `docs/banco/ensaios/P1_REMOTO.md`, e as evidências estão em `p1-remoto/saidas-teste-local/` e em `p1-remoto/saidas-controle-remoto/`. O registro está na [rodada 038](rodadas/2026-11-16-038-banco-p1-mandato-07-roteiro-remoto-corrigido.md), e o SHA final, na descrição do PR. O mandato é o da rodada 037, na branch `audit/chatgpt-p0-banco-claude-20261115` (`285def6`).

**Resultado:** a correção foi feita sem conta e nada rodou na Cloudflare. A conta, o nome e o UUID passam a ser comparados na saída original do Wrangler, e só o que é gravado sai sem os identificadores. O alvo é reconfirmado antes de escrever, restaurar e excluir, também na retomada. A restauração só roda com a mudança de controle confirmada antes. A limpeza exige a exclusão confirmada e uma nova listagem válida. A matriz agora falha com saída vazia ou registro ausente. Os controles com respostas fictícias do Wrangler deram 32 de 32. O ensaio local deu 41 de 41, com controle 10 de 10, e o roteiro rodou as dez etapas com a matriz em 55 de 55.

**Próximo:** auditoria independente da correção. Depois, o registro do G0 e a autorização própria. Aí o responsável roda o modo remoto (D-040).



## Banco P1, mandato 06: roteiro da prova remota preparado e testado no local (16/11/2026, 13h26, São Paulo)

**Entrega:** PR [#20](https://github.com/caiolunardi/GRADIP_Plataforma/pull/20), ensaio em rascunho e **sem merge**, da branch `claude/p1-prova-remota` para a do PR #19 (`claude/p1-ensaio-local-d1`), a partir de `e50aa5b`. Traz o relatório `docs/banco/ensaios/P1_REMOTO.md`, o roteiro PowerShell, as etapas e a matriz em `docs/banco/ensaios/p1-remoto/`, e as correções em `p1-local/` (`4c57bf3687e950a7d57b3826194468a9051241b3`). O registro está na [rodada 036](rodadas/2026-11-16-036-banco-p1-prova-remota-mandato-06.md), e o SHA final, na descrição do PR. O mandato é o da rodada 035, na branch `audit/chatgpt-p0-banco-claude-20261115` (`5186231`).

**Resultado:** preparação sem conta, nada rodou na Cloudflare. As três correções da auditoria estão feitas: o código de saída da matriz, os avisos separados do erro de SQL com o log bruto, e o C9 pelo efeito em cada motor. O controle de falha da matriz deu 10 de 10, e o ensaio local refeito deu 41 de 41. O roteiro `prova_remota.ps1` rodou inteiro no modo local, com 48 de 48 itens na matriz. O G0 não está registrado, e o modo remoto para na parada 0. Os recursos remotos são o D1 descartável, a sessão remota do Wrangler e, opcional, um Worker temporário para a CPU e o H-P1-08. Dois achados vão para o responsável. A exportação do D1 só recarrega num D1 vazio depois de reordenada, quando houve reconstrução de tabela (DP-25). A projeção de volume com os volumes do segundo parecer fica acima do critério (756 MB em 10 anos), o que é preliminar e depende da calibração no remoto.

**Próximo:** auditoria independente do roteiro. Depois, o registro do G0 e a autorização própria. Aí o responsável roda o modo remoto (D-040), e os resultados entram em outra rodada.



## Banco P1 local, mandato 05: o esquema aplicado como migrations no D1 local (16/11/2026, 09h21, São Paulo)

**Entrega:** PR [#19](https://github.com/caiolunardi/GRADIP_Plataforma/pull/19), ensaio em rascunho e **sem merge**, da branch `claude/p1-ensaio-local-d1` para a do PR #13 (`claude/arquitetura-banco-rodada-1`), a partir de `743a406`: relatório em `docs/banco/ensaios/P1.md`, roteiro reproduzível e saídas em `docs/banco/ensaios/p1-local/` (`f98b04c`) e registro na [rodada 034](rodadas/2026-11-16-034-banco-p1-local-mandato-05.md); o SHA final está na descrição do PR. O mandato é o da [rodada 033](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0dcb73b734449c534a3a195c23ab50b3b198005f/Contexto/rodadas/2026-11-16-033-banco-p0-encerramento-e-mandato-05.md), no PR #15.

**Resultado:** com o Wrangler 4.162.0 só em modo local, sem conta e com dados fictícios, os portões locais do P1 passaram: matriz de 41 itens, todos com o critério atendido. Os 18 arquivos da proposta entram como estão por `wrangler d1 migrations apply --local`, com os 198 comentários depois do `;`, e o banco fica igual ao da ferramenta; C1 a C13 dão o mesmo resultado do SQLite, menos a mensagem do C9, que tem o mesmo efeito; o batch desfaz tudo e o relógio do banco, medido de dentro de um Worker local, serve ao instante da decisão; a migration que falha não deixa nada, e a reconstrução do C8d preserva as referências; o registro das migrations e o checksum de ensaio conferem; NEGADO e CONFLITO podem ser registrados no próprio batch.

**ADRs e CL-2:** ADR-B004 e ADR-B007 continuam PROPOSTOS até a parte remota. A CL-2 não é necessária na rota local; a recomendação é reposicionar no gerador do P2 mesmo assim, e a decisão é do responsável.

**Próximo:** reexecução independente do roteiro no SHA final. A parte remota (D1 descartável, medições e recuperação) só começa com a autorização específica do responsável, que roda o Wrangler (D-040).



## Banco P0, mandato 04: CL-4 aplicada e decisões da P0 registradas no PR #13 (16/11/2026, 01h40, São Paulo)

**Entrega:** PR [#13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13), rascunho e **sem merge**, a partir de `fb9d607`: documentação em `72a9797` e registro na [rodada 032](rodadas/2026-11-16-032-banco-p0-cl4-e-decisoes.md); o SHA final está na descrição do PR. A base foi aceita pelo responsável na [D-039](https://github.com/caiolunardi/GRADIP_Plataforma/blob/45263ac171efa0c523a98908f713f8d2ca216365/Contexto/DECISOES.md#d-039--base-do-banco-escolhida-na-p0-16112026) (PR #15), depois da revisão independente do confronto do PR #18.

**Classificação (CL-4):** `EXC-R07` passa à confiança Indiciária: a ausência de limite foi observada no formulário de exclusão em `a08959c`, e a confirmação com o Serviço de Graduação fica para o P4 de Exclusão. `AUD-R04` passa à confiança Parcial: a equivalência ao legado vale só para os campos estruturados de identificação em `aud_alteracoes`; navegação e termos de busca (DP-10) e texto livre (DP-21) são diferenças deliberadas, decididas antes do P3, com a instituição.

**Decisões registradas (D-039):** princípios adotados; DP-01 fechada (fluxo da seção 2 da governança e conferência automatizada das migrations no PR a partir do P2); B001, B002, B005, B008, B009 e B010 aprovados, B003 com a CL-3 e B006 com a I-4, B004 e B007 propostos até as provas do P1; ACE-R09 decidida (DN-1); DN-2 a DN-5; Trancamento Total como primeiro piloto de escrita, com a Grade pública antes ou junto; marcos das correções e incorporações nos pacotes P1 a P4. Os papéis da D-040 entraram na governança.

**Resultados:** `ddl.mjs conferir` e `ddl.mjs dicionario --conferir` com código 0 e 0 (51 verificações, 15 planos), com saída igual à de `fb9d607`. Esquema e dados semeados iguais: o DDL mudou só em duas anotações.

**Pendências do P1:** sem conta, a rota real das migrations com a CL-2 e o ensaio da recusa e do conflito no batch; depois, com autorização específica, o D1 descartável, as medições e a recuperação. **Próximo:** conferência independente do SHA final.



## P4 — CONCLUÍDA E INTEGRADA À MAIN (13/11/2026 23h08, São Paulo)

**Estado real confirmado no GitHub:** PR [#9](https://github.com/caiolunardi/GRADIP_Plataforma/pull/9) foi integrado com método **merge** e histórico preservado. Commit Git `32edc2eac8bf694c66e8229514f9e2ee7d3dadc7` (14/11/2026 02:08:12 UTC), após autorização explícita do responsável. A branch `main` recebeu integralmente o PR e seu histórico; o diff do código P4 contra `main` está zerado. Este fechamento posterior é **apenas documental**, sem alterar o código/testes auditados.

**Gates:** 86/86 Node, 286/286 Playwright/axe e 3/3 builds passaram no código `d5465e3`. Rodadas manuais 1 (visual/UX) e 2 (acessibilidade/interação) **aceitas em bloco** pelo responsável, com destaque para zoom impecável; não inventar evidências isoladas de NVDA/VoiceOver. M10/CFUX-015: snapshot 2027/1 autorizado conforme declaração do responsável, sem documento institucional externo anexado. M11/merge: **CONCLUÍDO**. A avaliação técnica P4 está **APROVADA E INTEGRADA**, com ressalvas de rastreabilidade da prova manual.

**Não confundir integração Git e produção:** **nenhum deploy P4 foi realizado**, nenhum Worker ou conta Cloudflare institucional alterado nesta etapa. Publicação/rollback exigem autorização separada. Próxima fase de desenvolvimento é P5 em planejamento próprio; backend/BD e operações acadêmicas reais não foram homologados nesta entrega. Histórico operacional: `Contexto/rodadas/2026-11-13-025-integracao-p4-main.md`. As seções abaixo referem-se às etapas anteriores e podem conter status históricos “PENDENTE”.



## Decisão final P4 — aceites manuais e autorização de merge (13/11/2026, São Paulo)

**Declarações do responsável no chat:** “aprovo rodada 1 e 2 com louvor.. o que mais me impressionou foi o zoom, nenhum pixel estourou, parece imagem vetoria, ficou foda. sobre rodada 3, snapshot autorizado”; em seguida “pode intetgtrar PR #9 à main”. As Rodadas 1 (visual/usabilidade) e 2 (acessibilidade/interação) foram **aceitas expressamente em bloco**. A qualidade do zoom/reflow foi destacada sem estouro visual; não foram fornecidos logs individuais de NVDA/VoiceOver/teclado/toque/espaçamento, portanto não afirmar execução detalhada nem certificação WCAG. **CFUX-015:** snapshot 2027/1 autorizado **conforme declaração do responsável**; nenhuma comprovação institucional externa anexada (registrar se vier a ser exigida em publicação). **M11:** autorização **explícita para merge do PR #9 na main**, não para deploy.

**Status:** homologação técnica da P4 **APROVADA PELO RESPONSÁVEL, COM RESSALVA DE GRANULARIDADE DAS EVIDÊNCIAS MANUAIS**; gate automático 86/86 Node, 286/286 Playwright/axe, 3/3 builds no SHA de código `d5465e3`. Documentação posterior sem mudança de código. **Merge PR #9 autorizado e em execução, publicação Cloudflare NÃO AUTORIZADA**. Os dois Workers V3 institucionais devem permanecer intocados; merge e deploy são gates separados. O histórico deve indicar o SHA de merge após a integração.



## P4 — Gate automatizado APROVADO: 86/86 Node, 286/286 Playwright (14/11/2026, São Paulo)

**Última evidência real do responsável (PowerShell, checkout de código `d5465e3`):** `git fetch` e `git merge --ff-only` avançaram `6ed253e→d5465e3`; `npm test` **86/86 PASS, 0 FAIL**; `P4-F06` específico **1/1 PASS**, cobrindo internamente 4 rotas de fluxo × 360/1440px/light; builds Vite `aluno`, `servidores`, `laboratorio` **3/3 PASS, 45 módulos cada**; `npm run test:p4:fix` **6/6 PASS**; `npm run test:p4:all` **286/286 PASS (6,4 minutos)**; `npm run test:p4:report` gerou `reports/p4/RESUMO.md` **286 casos, 286 PASS, 0 pendentes**.

**Cobertura declarada:** matriz **266/266** (19 rotas × 7 larguras × 2 temas, Playwright + axe WCAG A/AA, foco/skip link, ausência de overflow global, erros JS); jornadas sintéticas **13/13**; regressões direcionadas **6/6**; benchmark DOM artificial **1/1**. **P4-007/008/009/010/011: regressões automatizadas resolvidas nas condições efetivamente testadas.** Não é certificação WCAG, nem prova da infraestrutura acadêmica real ou desempenho de Grade com milhares de disciplinas.

**Status de governança:** homologação **automatizada APROVADA**; homologação **integral de UX ainda CONDICIONADA** a testes manuais de zoom real 200%/400%, teclado físico, leitores de tela (NVDA/Firefox; VoiceOver/Safari se disponível), espaçamento de texto, toque e revisão humana dos portais, além de decisão CFUX-015 sobre divulgação do snapshot 2027/1. Não publicar nem mergear sem autorização humana explícita; PR #9 permanece draft e Cloudflare institucional mantém a V3 anterior. O relatório Playwright e anexos são locais e ignorados pelo Git; o log foi transcrito nesta rodada sem screenshots nem dados acadêmicos.

**Próximo documento operacional:** `docs/frontend-p4/CHECKLIST_MANUAL_PRE_RELEASE.md`. Evidência formal: `Contexto/rodadas/2026-11-14-023-gate-automatizado-p4-aprovado.md`. Os blocos antigos neste repositório registram estágios intermediários e não substituem este estado vigente.



## P4 — terceira matriz real: 258/285 PASS, 27 contrastes pendentes no fluxo (13/11/2026, São Paulo)

**Evidência humana, PowerShell na revisão de código `6ed253e`** (a atualização posterior `6559fe0` é apenas documental): `npm test` **85/85 PASS**; `npm run test:p4:fix` **5/5 PASS**; builds Vite Aluno, Servidores e Laboratório **3/3 PASS**, **45 módulos** cada; `npm run test:p4:all` **285 executados, 258 PASS, 27 FAIL**; `test:p4:report` gerou `reports/p4/RESUMO.md` local com os mesmos totais. As falhas não eram nos testes de roteamento, foco, Grade pública, reflow da Auditoria ou tema escuro.

**Achado P4-011 confirmado:** somente `color-contrast` (axe, impacto `serious`) nos **quatro módulos do fluxo colaborativo**, exclusivamente no tema claro: `fluxo-grade` **6/7** viewports (360–1440px; 320px passou), `fluxo-grade-docente` **7/7**, `fluxo-grade-revisao` **7/7**, `fluxo-grade-consolidacao` **7/7**. Elementos apontados: `.wf-type.wf-obrigatoria/.wf-eletiva/.wf-livre` e `.wf-chip.wf-chip-info`. A correção de rótulos `.wf-mini-lesson` da rodada anterior não abrange essas classes; por isso o F05 de 320px passou, mas a matriz ampla falhou.

**Correção candidata já na branch do PR #9, NÃO TESTADA EM CHROMIUM:** `src/design/a11y-p4.css` acrescenta estilos escopados apenas ao tema claro e ao Design System V3 para esses quatro rótulos, com texto `#095f3a/#185799/#8e276b/#184f87`, preservando fundo, bordas, tokens de marca, funções e dark. Acrescentado Node `P4-RN06` e browser `P4-F06` (oito verificações axe nas quatro rotas em 360/1440px). **RN01–RN06: 6/6 PASS apenas em V8 isolado com mocks**, não equivale a `npm test` real. Reporter ajustado para **86 casos Node esperados** e **286 casos Chromium esperados** (266 matriz + 13 jornadas + 1 benchmark sintético + 6 regressões).

**Gate imediato:** atualizar branch; `npm test` (86), três builds, `npx playwright test -c playwright.p4.config.mjs --grep P4-F06 --reporter=list` (1 teste, 8 combinações axe) e `npm run test:p4:fix` (6). Só se verde, `npm run test:p4:all` (286) e `npm run test:p4:report`; sem suprimir axe. **P4 ainda NÃO HOMOLOGADA. PR #9 draft, nenhum merge/deploy; dois Workers V3 institucionais inalterados.** Continuam independentes testes manuais (zoom 200/400, teclado, NVDA/VoiceOver) e governança CFUX-015.



## STATUS MAIS RECENTE — F04 PASS no Chromium institucionalmente isolado (13/11/2026)

**Prova enviada pelo responsável, executada localmente em `feat/p4-homologacao-ux-a11y-20261113@6ed253e`:** `git fetch` + `git merge --ff-only` avançaram corretamente para `6ed253e`; `npm test` terminou **85/85 PASS, 0 FAIL**; `npx playwright test -c playwright.p4.config.mjs --grep P4-F04 --reporter=list` terminou **1/1 PASS** em Chromium. O F04 percorre internamente **320px/light** e **480px/dark**, medindo largura global, rolagem real de `window.scrollX`, scroll interno da tabela e axe WCAG A/AA. A correção `contain:layout paint` em `.aud-table-wrap` foi confirmada por essa prova direcionada. Não há novo build nem bateria completa nesta evidência.

**Situação da P4:** o bloqueio F04 está resolvido **no cenário dirigido**, porém **não homologar ainda a P4 completa**. Próximos gates: `npm run test:p4:fix` (5/5), três builds Vite, `npm run test:p4:all` (285 casos esperados: 266 matriz/axe + 13 jornadas + 1 benchmark sintético + 5 fixes) e `npm run test:p4:report` (gerar `reports/p4/RESUMO.md` após a execução final). Falhas eventuais exigem triagem, não supressão. Depois, revisão manual de zoom 200/400, teclado e NVDA/VoiceOver quando disponíveis, e governança CFUX-015. PR #9 permanece **draft**, **sem merge/deploy**. Workers V3 da conta institucional não foram alterados.



## P4/F04 — evidência de isolamento diferencia tabela de navegação (13/11/2026 local, 14/11 UTC)

**Novo log Playwright do responsável na revisão `8da8656`:** 320px/light, `html.scrollWidth=637`, `documentElement.clientWidth=320`, `body.scrollWidth=320`. O isolamento seletivo mostrou **redução de 317 px (637→320)** ao ocultar `.content-body`, `.aud-screen`, `.aud-table-wrap` ou `.aud-table`; **redução zero** ao ocultar `.sidebar-nav`, `.nav-section`, `.sidebar`, `.topbar`, `.aud-side`, `#toast`, `.skip-link` ou `.footer`. Portanto, **a tabela/contêiner é a origem causal medida do scrollWidth global**, enquanto os itens do menu encontrados pelo simples `right>viewport` eram falsos candidatos (rolagem própria de menu).

**Correção candidata em branch P4, sem prova Chromium pós-alteração:** `src/design/a11y-p4.css` adiciona `contain:layout paint` **somente** a `.aud-table-wrap` com `overflow-x:auto` preservado; destina-se a impedir que conteúdo interno de largura 670px contribua ao scroll do documento, sem ocultar overflow global nem cortar a tabela. `P4-F04` também mede `window.scrollX` após tentar rolar horizontalmente, restaura a posição, mantém asserções de `scrollWidth`, rolagem interna e axe, e registra diagnóstico em erro. `RN03` reforçado para exigir containment local. **Candidato técnico sujeito a 85 Node / F04 / 5 fixes / 285 browser reais; não afirmar PASS antes de execução.**

**Reteste mínimo:** atualizar branch, `npm test`, `npx playwright test -c playwright.p4.config.mjs --grep P4-F04 --reporter=list`; se verde, `npm run test:p4:fix`, três builds, `npm run test:p4:all` + `npm run test:p4:report`. PR #9 continua draft e Cloudflare V3 institucional intocada.


## F04 — inspeção real do DOM e teste de isolamento (13/11/2026, horário local de São Paulo; anexo 14/11 01:03 UTC)

**Novo log do responsável:** no viewport **320px/light**, `html.scrollWidth=637`, `html.clientWidth=320`, `body.scrollWidth=320`; excesso global **317px**. Porém `.app-shell` e `.app-main` medem 320px, `.content-body` e `.aud-screen` medem 288px, `.aud-columns` e `.aud-main` têm track computado de 288px. A `.aud-table-wrap` mede 250px, tem `scrollWidth=670` e `overflow-x:auto`; a tabela (670px) está dentro dessa região rolável. **Isto refuta a tabela/grid como fonte comprovada do problema global.**

A listagem de elementos por `getBoundingClientRect().right` destacou `DETAILS.nav-section` com `right=1118` e outros componentes da sidebar horizontal. **A posição offscreen de descendentes de uma lista rolável pode ser normal**; não demonstra sozinha que esse componente aumentou `html.scrollWidth`. Não confundir “offender por retângulo” com “causa de overflow do documento”.

**Instrumentação incremental no F04 (branch PR #9, sem alterar CSS):** `tests/p4/a11y-fix.spec.mjs` mede o `root.scrollWidth` após ocultar temporariamente, um a um, `.sidebar-nav`, `.nav-section`, `.sidebar`, `.topbar`, `.content-body`, `.aud-screen`, `.aud-table-wrap`, `.aud-table`, `.aud-side`, `.skip-link`, `#toast` e `.footer`; restaura `style.cssText` em `finally`. O terminal inclui `isolation.probes[].reduction` e `rootWidthWithout` no `P4-F04 DIAGNOSTICO DOM` se o excesso persistir. Aguardando resultado real. Retestar apenas F04, sem merge/deploy ou matriz completa.


## Instrumentação F04 — diagnóstico diretamente no PowerShell (13/11/2026)

O responsável executou o comando de busca `Get-ChildItem .\\reports\\p4\\artifacts -Recurse -File -Filter '*auditoria-overflow-320-light*.json'` e recebeu **nenhuma linha**: o caminho/padrão não localizou o anexo de `testInfo.attach`. Isso **não é evidência de inexistência de overflow**. O último teste F04 no Chromium continuou com **317px** de overflow (viewport 320px/light), enquanto RN 85/85 e F01/F02/F03/F05 passaram.

Para eliminar dependência da estrutura interna dos anexos Playwright, o próprio `tests/p4/a11y-fix.spec.mjs` foi instrumentado para imprimir em `console.error` um JSON `P4-F04 DIAGNOSTICO DOM` se `excess>2`, contendo `html/body/app-shell/app-main/content/content-body/aud-screen/aud-columns/aud-main/aud-panel/aud-table-wrap/aud-table/aud-side/topbar/sidebar` com largura e CSS computado, além dos ofensores DOM. O anexo também permanece. **Nenhum CSS adicional foi alterado; o diagnóstico precisa rodar no Windows.**

Próximo comando após `git fetch origin` e `git merge --ff-only origin/feat/p4-homologacao-ux-a11y-20261113`: `npx playwright test -c playwright.p4.config.mjs --grep P4-F04 --reporter=list`. Copiar o bloco `P4-F04 DIAGNOSTICO DOM` do terminal. P4/PR #9 permanecem sem merge/deploy; não executar 285 antes de correção fundamentada.


## P4 — Reteste 4452c63 mantém F04 pendente (13/11/2026)

**Log PowerShell comprovado:** branch atualizada `1d12d2a → 4452c63`; `npm test` **85 PASS / 0 FAIL**; `npm run test:p4:fix` **4 PASS / 1 FAIL**. Passaram F01 (Grade agenda/dark), F02 (Grade semana/modal/light), F03 (Calor/dark) e F05 (Fluxo colaborativo/light). **F04 (Auditoria 320px/light) continua com overflow global de 317 CSS px** (limite 2px). A alteração em `.aud-columns` com `minmax(0,1fr)` e `.aud-side` não resolveu o caso; **hipótese de causa anterior não confirmada**, não repetir tentativa sem diagnóstico. F04 agora gera anexo Playwright `auditoria-overflow-320-light*.json` com os elementos que ultrapassam a viewport, em `reports/p4/artifacts/` no PC do responsável. Esse arquivo **ainda não foi enviado/analisado**.

**Próxima ação sem deploy:** pedir somente o JSON do último teste, com `Get-ChildItem .\reports\p4\artifacts -Recurse -File -Filter '*auditoria-overflow-320-light*.json' | Sort-Object LastWriteTime -Descending | Select-Object -First 1 | ForEach-Object { Get-Content -LiteralPath $_.FullName -Raw -Encoding UTF8 }`. Analisar `right,width,classes,scrollWidth,clientWidth` dos elementos excedentes, seus ancestrais e tamanho do contêiner; então propor a correção mínima. **Não executar os 285 testes completos enquanto F04 não passar.** Produção Cloudflare V3 permanece intacta; PR #9 continua draft.


## P4 — Segundo reteste: 85/85 Node, 4/5 fix; Auditoria ainda com overflow (13/11/2026)

**Evidência do PowerShell enviada pelo responsável:** `git merge --ff-only origin/feat/p4-homologacao-ux-a11y-20261113` avançou de `fb3db34` para `1d12d2a` após falha transitória do `git pull` por conexão `github.com:443`. `npm install --package-lock=false` terminou; `npm test` confirmou **85/85 PASS**. O `npm run test:p4:fix` executou 5 testes Playwright: **4 PASS (F01 Agenda/dark, F02 Semana/modal, F03 Calor/dark, F05 Fluxo/light), 1 FAIL (F04 Auditoria 320px/light)**. Medição F04: `Math.max(documentWidth,bodyWidth)-viewportWidth = 317px`, limite permitido 2px. Logo, **P4 continua não homologada**, ainda que as outras quatro correções tenham evidência no Chromium. Os três builds executados antes da atualização pertencem ao checkout anterior; devem ser refeitos na revisão corretiva.

**Correção incremental, ainda pendente de Chromium real:** novo CSS escopado `@media(max-width:1150px)` força `.aud-columns {grid-template-columns:minmax(0,1fr)}` em vez de `1fr` legado, eliminando o mínimo intrínseco que pode preservar a largura da tabela de 670px. Em 650px, `.aud-side` também usa `minmax(0,1fr)`. Preserva as duas colunas desktop, scroll interno `.aud-table-wrap`, sem `overflow-x:hidden` no body. `P4-F04` agora verifica 320px/light e 480px/dark e anexa diagnóstico dos elementos que ultrapassam a viewport caso falhe. Regressão Node RN03 expandida: **5/5 V8 isolado com mocks**; não é prova Node nem browser desta revisão.

**Gates atualizados:** `npm test` (85 previstos), 3 builds, `npm run test:p4:fix` (5 previstos); somente após sucesso, `npm run test:p4:all` (285), `npm run test:p4:report`. Nada mergeado ou publicado; Cloudflare mantém versões V3 anteriores no domínio institucional.


## P4 — Evidência PowerShell e remediação de 67 falhas Playwright/axe (13/11/2026)

**Relato de execução (log completo enviado pelo responsável, não execução do agente):** `npm test` 80/80 PASS; builds Vite Aluno/Servidores/Laboratório 3/3 PASS (44 módulos cada); `test:p4:smoke` 13/13 PASS; `test:p4:all` **280 executados, 213 PASS, 67 FAIL**; `test:p4:report` gerou `reports/p4/RESUMO.md` local com os mesmos totais. Chrome for Testing/Playwright instalado. Não houve deploy da P4.

**Quatro categorias técnicas, 67 testes afetados:** Grade Aluno/Servidor 28 `label-content-name-mismatch` (14 também têm `color-contrast` no dark); Auditoria 8 overflow global 320–480px e 3 contraste `aud-deny` light; Fluxo de Grade 4 telas × 7 larguras = 28 contraste `wf-mini-lesson` no light. Não são 67 bugs autônomos. **P4 não homologada**.

**Correções já na branch do PR #9, aguardando Chromium real:** `src/modules/grade-preview.js` remove `aria-label` de botões de aula que suprimia texto visível do nome acessível (mantém código/horário/natureza/unidade); `src/design/a11y-p4.css` importada após V3 aplica cores pontuais de contraste por tema e grid de Auditoria com minmax(0,1fr)/scroll apenas interno. Sem alteração de grade acadêmica, status, snapshot, backend, domínio ou paleta institucional global.

**Novos gates declarados:** **85 Node** (80 originais +5 contratos de a11y); **285 Chromium/axe** (266 matriz, 13 jornadas, 1 benchmark, 5 `@fix`), sem resultado de browser após as correções. Os 5 contratos novos foram executados em V8 isolado com mocks e passaram 5/5; não equivalem a `npm test` nem Playwright reais. Reporter agora exige **todos 285 passarem**, inclusive 5 provas novas. Roteiro `docs/frontend-p4/ROTEIRO_POWERSHELL.md`: atualizar a branch, npm test + 3 builds, `npm run test:p4:fix`, depois `npm run test:p4:all` e `npm run test:p4:report`.

**Produção permanece V3:** Aluno `4d07ceee-f550-4865-8e2c-a1a1dc64e7cf`, Servidores `3223561d-b114-43ac-bf82-78ccd931852c`, `*.gradip-usp.workers.dev`. PR #9 continua draft; nada mergeado/publicado. CFUX-015 (divulgação 2027/1) e QA manual zoom/AT permanecem abertas.


## PR #9 — P4 para homologação, aberto em rascunho (13/11/2026)

- **PR:** https://github.com/caiolunardi/GRADIP_Plataforma/pull/9, `feat/p4-homologacao-ux-a11y-20261113` → `main`. Status: draft/open, **não mergeado e não publicado**.
- **Baseline preservada:** `main@64ebe48558df3863e79a09dc87bac2cfc708ca95`, dois Workers V3 institucionais inalterados.
- **Teste de teclado ampliado:** a matriz de 266 combinações inclui agora Tab para o skip-link, visibilidade do foco e Enter levando o foco ao conteúdo principal, antes do axe em cada cenário.
- **Escopo:** 24 arquivos, alterações apenas em JS de apresentação, infraestrutura de teste, devDependencies, documentação e Contexto; sem alteração de dados, algoritmos de Grade, Workers, CSS V3 ou backend.
- **Gates:** Node 80, builds 3/3 e browser 280 são resultados esperados a executar no PC. V8 12/12 contratos passou isoladamente. P4 ainda não homologada.


## P4 EM ANDAMENTO — homologação de UX e acessibilidade, não publicada (13/11/2026)

- **Mandato:** após aprovação visual da P3.5 e publicação dos dois portais institucionais, responsável autorizou iniciar P4. O foco é medição/homologação e correções de regressão comprováveis, **não** novo redesign.
- **Branch:** `feat/p4-homologacao-ux-a11y-20261113` derivada de `main@64ebe48558df3863e79a09dc87bac2cfc708ca95`. Não integrar ou publicar automaticamente.
- **Fonte:** backlog da P0, onda F4, disponível na branch histórica `chatgpt/p0-parecer-consolidado-frontend-ux-20261113` (não integra a main); LUX ratificada em `Context/lunaris-dev/v1/FRONTEND_UX_STANDARD.md`.
- **Remediações de código P4:** `data-page-kind` sincronizado a cada navegação SPA na mesma audiência, recuperação do foco ao remover linhas repetíveis, foco no H2 ao navegar entre seções de formulário com respeito a `prefers-reduced-motion`.
- **Harness P4:** `playwright.p4.config.mjs` + `tests/p4/` com **19 rotas × 7 larguras × 2 temas = 266 scans Playwright/axe**, **13 jornadas sintéticas** e **1 microbenchmark de DOM fictício**, total **280 testes navegador declarados**. `tests/frontend/p4-contracts.test.mjs` adiciona **12 testes Node**, esperado `npm test` **80 casos**.
- **Prova nesta sessão:** 12/12 contratos P4 executados em V8 isolado com mocks; sintaxe e script gerador de relatório verificados isoladamente. **Nenhum npm test/Vite/Playwright/axe/AT executado em browser real nesta rodada**. Sem homologação WCAG ou aceite P4.
- **Documentação:** `docs/frontend-p4/README.md`, `ROTEIRO_POWERSHELL.md`, `MATRIZ_DE_HOMOLOGACAO.md`, `REGISTRO_DE_ACHADOS.md`, `VALIDACAO.md`, `RISCO_DADOS_E_PUBLICACAO.md`.
- **Próximo gate:** executar checkout P4 com `npm install --package-lock=false`, `npx playwright install chromium`, `npm test` (80), 3 builds Vite, `npm run test:p4:smoke`, `npm run test:p4:all` (280) e `npm run test:p4:report`; corrigir achados reais antes de aceitar PR. QA manual: zoom 200/400, NVDA/Firefox, VoiceOver/Safari quando disponível.
- **Produção Cloudflare continua V3 sem atualização P4:** Aluno `4d07ceee-f550-4865-8e2c-a1a1dc64e7cf`; Servidores `3223561d-b114-43ac-bf82-78ccd931852c`, domínio `gradip-usp.workers.dev`. Preservar contrato de conta institucional.
- **Risco permanente:** CFUX-015 — dados docentes do snapshot 2027/1 no beta público dependem de avaliação/decisão institucional de divulgação. Não incorporar novos dados reais, não versionar relatórios/screenshot que possam expor PII.


## Smoke visual pós-deploy — portais institucionais em desktop (13/11/2026)

**Evidência:** responsável enviou duas capturas de tela do navegador (uma do Portal do Aluno e outra do Portal dos Servidores), com URLs `gradip-plataforma-beta.gradip-usp.workers.dev` e `gradip-servidores-beta.gradip-usp.workers.dev`.

**Avaliação visual — PASS limitado às telas iniciais:**
- Aluno: `#/aluno/painel-solicitacoes`, modo Sistema visualmente escuro, sidebar, logos USP/IPUSP, banner de página com acento azul, métricas com topo azul e cartões de formulário V3; texto "Dados fictícios" visível.
- Servidores: `#/servidor/painel-servidores`, modo Sistema visualmente escuro, sidebar em categorias `details`, banner de página V3, busca de sistemas com contador "7 de 7 resultados demonstrativos", cards de gerenciadores e marcas institucionais.
- Conferência de source em `main@a02f4ee` confirma seletores de V3 (`data-design-system="v3"`, borda lateral do `page-heading`, `metric:before`, `module-tile`, `nav-section[open]`) que correspondem às telas observadas.
- As capturas comprovam que **as duas páginas iniciais são visualmente compatíveis com a P3.5 e respondem nos endereços institucionais**, não provam por si só o Version ID; os IDs vêm dos logs Wrangler registrados anteriormente.
- **Ainda não comprovado:** navegação para outras páginas, mobile/320–790px, teclado/foco, zoom, claro manual, modal, formulários e a homologação P4. Não marcar smoke funcional ou responsivo completo como concluído.


## ✅ GRADIP V3 publicada na conta institucional — 13/11/2026

**Estado vigente; substitui as anotações anteriores de incidente de subdomínio.** O responsável compartilhou `wrangler whoami` com OAuth da conta **`gradip@usp.br`** (Account ID `<id da conta omitido>`) e o log de `git pull --ff-only` da `main@bfdc59a59197f85bd5bb02be79c0dc5f6b308ef0`. Definiu na sessão `$env:CLOUDFLARE_ACCOUNT_ID` para a conta institucional, publicou os dois Workers com Wrangler 4.162.0 e removeu a variável ao final.

| Portal | URL institucional **confirmada no output Wrangler** | Current Version ID **vigente pelo log** | Evidência |
|---|---|---|---|
| Aluno | https://gradip-plataforma-beta.gradip-usp.workers.dev/ | `4d07ceee-f550-4865-8e2c-a1a1dc64e7cf` | Vite 7.3.8, 42 módulos, build em 229 ms, deploy bem-sucedido; substitui o primeiro deploy institucional `d9b029c0-34f6-4108-b7fa-bef75fb299e0` |
| Servidores | https://gradip-servidores-beta.gradip-usp.workers.dev/ | `3223561d-b114-43ac-bf82-78ccd931852c` | Vite 7.3.8, 42 módulos, build em 235 ms, deploy bem-sucedido |

- **Incidente de destino:** resolvido para o objetivo da publicação institucional. Os hosts errados `*.conta-pessoal-omitida.workers.dev` não são os endereços oficiais. Trabalhadores duplicados nessa outra conta podem continuar existindo; eventual exclusão requer análise e autorização separadas.
- **Conferência de código:** builds publicados a partir de `main@bfdc59a`; os commits documentais desta atualização não mudam assets ou código frontend. Arquivos Wrangler não possuem `account_id` fixado.
- **Resultado de testes:** o responsável havia informado que todos os testes no PowerShell passaram; não há transcript com contagem de 68. Os builds Aluno e Servidores estão agora comprovados em log.
- **Ainda aberto:** smoke HTTP/navegador dos dois endereços institucionais, acessibilidade P4 (zoom, teclado, axe/AT), build do laboratório se necessário e proteção preventiva para não repetir confusão de conta. **Não afirmar homologação final do produto só pelo deploy.**


## DECISÃO DE DESTINO INSTITUCIONAL — URGENTE (13/11/2026)

O responsável **rejeitou expressamente** a publicação de referência em `*.conta-pessoal-omitida.workers.dev` e determinou que os dois portais GRADIP continuem nos endereços `*.gradip-usp.workers.dev`, já usados na P2. Os deploys V3 feitos na conta/subdomínio Lunaris foram tecnicamente concluídos, mas **NÃO constituem cumprimento da publicação institucional solicitada**.

**Endereços autorizados como destino pretendido:**
- Aluno: https://gradip-plataforma-beta.gradip-usp.workers.dev/
- Servidores: https://gradip-servidores-beta.gradip-usp.workers.dev/

**Endereços rejeitados como URL institucional:**
- https://gradip-plataforma-beta.conta-pessoal-omitida.workers.dev/
- https://gradip-servidores-beta.conta-pessoal-omitida.workers.dev/

**Remediação sem risco:** não reverter PR #7/#8, não mudar nome do Worker, não modificar subdomínio Workers da conta inteira e não apagar Workers sem confirmar. Identificar por `npx wrangler whoami` a(s) conta(s) e o ID da conta que possui `gradip-usp.workers.dev`. Selecionar a conta correta via `CLOUDFLARE_ACCOUNT_ID` no PowerShell **somente depois de conferir o vínculo do ID com o subdomínio no dashboard Cloudflare**. Reexecutar `npm run deploy:aluno` e `npm run deploy:servidores` na conta correta, obter dois novos IDs de versão e validar os endereços institucionais. Depois, decidir explicitamente sobre limpeza dos Workers duplicados na conta Lunaris, sem pressa de apagar.

**Causa mais provável:** Wrangler sem `account_id` nos dois JSONC usou a conta Cloudflare selecionada/autenticada no computador. A identidade exata da conta de destino ainda não foi comprovada por `whoami` nem pelo dashboard. Não fixar um ID arbitrário no Git. O destino público atual na conta antiga e sua versão exigem verificação do navegador.


## V3 — Builds e deploy Cloudflare confirmados pelo PowerShell (13/11/2026)

O responsável executou `git switch main` + `git pull --ff-only origin main` em `D:\Projetos\GRADIP_Plataforma`, atualizando de `00451b0` para `main@f1637511d75cf4eccf3f1f2291aaed4f8e587cd4`. Compartilhou logs completos de `npm run deploy:aluno` e `npm run deploy:servidores`, com **ambos os builds Vite concluídos e os dois deploys Wrangler 4.162.0 finalizados sem erros**.

| Destino da publicação (segundo log Wrangler) | Build Vite 7.3.8 | Worker | Version ID |
|---|---|---|---|
| https://gradip-plataforma-beta.conta-pessoal-omitida.workers.dev/ | modo aluno, 42 módulos, 223ms, CSS 96.07 kB/16.88 kB gzip, JS 119.34 kB/38.04 kB gzip | `gradip-plataforma-beta` | `b9b10bec-b933-4c56-ae14-b29840c7956a` |
| https://gradip-servidores-beta.conta-pessoal-omitida.workers.dev/ | modo servidores, 42 módulos, 224ms, CSS 96.07 kB/16.88 kB gzip, JS 119.35 kB/38.04 kB gzip | `gradip-servidores-beta` | `16bc5cd8-98c6-4cd8-84b8-8903e9056476` |

**ALERTA DE DESTINO — não encerrar como substituição confirmada dos sites anteriores:** as URLs publicadas mudaram de `*.gradip-usp.workers.dev` (P2, 13/11) para `*.conta-pessoal-omitida.workers.dev` (V3). Os arquivos `wrangler.jsonc` e `wrangler.servidores.jsonc` fixam nomes de Workers e diretórios, mas **não fixam `account_id`**. A mudança pode refletir outra conta Cloudflare autenticada (ou alteração do subdomínio da conta). Não foi confirmado se os endereços antigos mudaram, continuam P2 ou redirecionam; consulta direta a URLs via ferramenta web falhou por indisponibilidade da captura, não por HTTP. **É obrigatório verificar `npx wrangler whoami`, identificar a conta pretendida e inspecionar manualmente URLs novas e anteriores.** Não mudar configurações/account_id nem publicar novamente antes da confirmação da conta correta.

- O log não mostra erros no upload/deploy de 8 assets por Worker, e confirma os dois novos Version IDs acima.
- O laboratório (`npm run build:laboratorio`) não está documentado nesse log. Os 68 testes Node passaram **segundo relato humano anterior**, sem log de contagem anexo.
- **Faltam:** smoke das duas URLs V3, verificação da conta de destino/host, P4 (teclado, reflow, axe/AT). Não alegar conclusão de QA ou que V3 substituiu P2 no domínio antigo.


## Atualização de validação declarada — 13/11/2026

- **Relato direto do responsável:** “todos os testes passaram no PowerShell”, após instruções para executar a suíte `npm test` na `main` consolidada P3/P3.5. Registrar **PASS informado pelo usuário**; o número de casos executados (68 esperados), SHA exato do checkout e saída formal do Node **não foram anexados**.
- **Builds Vite:** o relato menciona testes, não confirma separadamente o resultado de `build:aluno`, `build:servidores` e `build:laboratorio`. Não marcar os três builds como executados sem evidência.
- **Aceite visual:** o usuário já havia informado satisfação com P3.5 e responsividade nos dois portais locais. A homologação P4 (axe, teclado, leitor de tela, zoom) segue aberta.
- **Publicação:** **não realizada** nesta interação; versões Cloudflare comprovadas continuam sendo P2 até a nova saída Wrangler.
- **Próximo passo operacional:** conferir builds do checkout `main` atualizado, verificar os portais localmente (ou reutilizar validação sobre o mesmo commit quando comprovada), publicar ambos os Workers com comandos aprovados e guardar `Current Version ID` de cada um.


## Situação consolidada — P3 e P3.5 integradas à main (13/11/2026)

**Prevalece sobre os registros históricos abaixo.** O responsável aprovou visualmente a P3.5, relatou suavidade/responsividade em testes locais e pediu expressamente: “bora consolidar”. As etapas foram integradas **na ordem P3 → P3.5**, sem publicar novo Worker.

- **P3:** PR #7 merged=true, merge commit `ffa92d26eaf142c3833f9412894afd082ab16942`, 13/11/2026.
- **P3.5 / Design System V3 “Clareza Institucional”:** PR #8 retargeteado da branch P3 para a main após o PR #7; merged=true, merge commit `c2637c7028b90c4244a99cf9a4c7d866de4c6347`.
- **Fonte de verdade:** agora `main` contém P3 + P3.5; PR #7 e #8 estão fechados por merge, não são mais drafts. O pacote visual inclui tokens, shell, componentes e arquétipos da V3, laboratório em `design-lab.html` e testes versionados.
- **Evidências:** comparação GitHub sem conflitos, 20/20 rotas recompostas em ensaio isolado; 16/16 contratos V3 no V8 isolado; relato humano positivo de uso em localhost. **Ainda SEM LOG dos 68 testes em Node, dos três builds Vite após merge, de axe/Playwright ou de testes assistivos. Não declarar homologação automática ou certificação WCAG.**
- **Cloudflare:** nenhum deploy efetuado nesta consolidação. Últimas versões comprovadas são **P2**: Portal do Aluno `ea77deca-cba5-4e72-b7aa-c1ed70f2d5df`; Portal dos Servidores `0ff61684-8eeb-4c52-892b-791c5050db59`, informadas por log Wrangler anterior.
- **Próximo gate de release:** checkout `main`; executar `npm test` (68 declarados), `npm run build:aluno`, `npm run build:servidores`, `npm run build:laboratorio`; validar os dois portais e o laboratório em navegador. Publicar cada Worker somente após conferência/anuência operacional. Não tocar dados acadêmicos, backend, normas Context/LUX ou Apps Script.
- **Notas de proveniência:** a autorização foi de **consolidação no GitHub**, não de deploy ou de encerramento do gate P4; o usuário não enviou resultados de Node/Vite no presente turno.


## PR #8 — Design System V3 aberto em draft (13/11/2026)

- **PR de revisão:** https://github.com/caiolunardi/GRADIP_Plataforma/pull/8.
- **Base:** branch da P3 (PR #7), não a main. Head original do PR #8 `a406afeb8b9ad0a9f257ba998087eebb3a31e028`; a branch pode receber commits exclusivamente documentais de continuidade.
- **Diff observado:** 21 arquivos e 11 commits à frente da P3, zero atrás. Sem alterações em schema, Workers, algoritmo curricular, pacote npm, autenticação ou fonte da paleta. Draft, não mergeado, sem deploy.
- **Decisão pendente:** aprovação estética do responsável após showroom e teste dos portais; só depois integrar P3 → revisar/retargetear PR #8 → autorizar merge/deploy V3.


## Estado VIGENTE nesta branch — P3.5 Design System V3 (13/11/2026)

- **Mandato humano:** após testar a P3 em localhost nos dois portais, responsável autorizou iniciar P3.5 com exigência de reformulação visual cuidadosa. Essa autorização permite implementação em branch, **não implica merge ou deploy**.
- **Base empilhada:** `feat/p35-design-system-v3-20261113` nasce de `feat/p3-paginas-ux-20261113@3db990ae061c244032a3f0c9192cbda94b470bef`; P3 está no PR #7 (draft) e **não está na main**. V3 deve ser revisada contra P3 antes de eventual retarget para main após integração autorizada da P3.
- **Identidade V3.0.0-rc1:** "Clareza Institucional", mantidos logos USP/IPUSP e tokens legados. Folhas: `src/design/v3-{tokens,shell,components,pages}.css`; opt-in `data-design-system="v3"` e `data-page-kind` em `renderShell`; imports no final de `main.js`. V3 muda apresentação, **não** regras acadêmicas, APIs, banco, Cloudflare, Apps Script ou método LUX.
- **Laboratório local:** `design-lab.html` (abrir `http://localhost:5173/design-lab.html` no Vite), com Sistema/Claro/Escuro, gestão, form, tabela e Grade fictícios, sem requisições ou dados reais.
- **Documentos:** `docs/frontend-p35/README.md`, `DIRECAO_VISUAL.md`, `TOKENS_E_CONTRASTE.md`, `CATALOGO_E_CONTRATOS.md`, `ARQUETIPOS_ROTAS.md`, `GATES_QA_E_ROLLBACK.md`, `LABORATORIO.md` e `ADR_V3.md`.
- **Evidência limitada nesta sessão:** 16/16 contratos V3 em V8 isolado com mocks, 20/20 rotas recompostas em V8 isolado, 4 folhas CSS com chaves/comentários/strings equilibrados, sem bibliotecas externas. Pares centrais dos tokens de tema calculados acima de 4,5:1. **Não executados:** npm test real (68 esperados), builds 3/3 Vite, browser/axe/zoom/tecnologia assistiva, screenshots.
- **Publicação vigente:** P2 continua a última atualização comprovada por Wrangler do responsável, Aluno versão `ea77deca-cba5-4e72-b7aa-c1ed70f2d5df`; Servidores `0ff61684-8eeb-4c52-892b-791c5050db59`. O usuário relatou P3 em localhost, **não deploy P3**.
- **Próximos gates:** PR P3.5 em draft → Node 68 testes/3 builds → laboratório e dois portais em Claro/Escuro/Sistema, 320–1440, zoom 200/400, teclado e leitor de tela/axe quando possível → aprovação humana da identidade V3. Merge/deploy de P3 e P3.5 exigem autorizações específicas.

> As seções históricas abaixo documentam cortes anteriores e não substituem este estado vigente.


## PR #7 P3 aberto em rascunho — 13/11/2026

- **Pull request:** https://github.com/caiolunardi/GRADIP_Plataforma/pull/7, branch `feat/p3-paginas-ux-20261113` → `main`.
- **Estado:** draft, não mergeado, não publicado, 23 arquivos de frontend, testes e documentação. Base imutável da rodada: `main@a60c0b0dbbc8ee9a0f5bb22e2d7063c101c20ee8`.
- **Aceite local pendente:** Node `npm test` (52 testes declarados), três builds Vite, roteiro de navegador/zoom e aceite humano. P2 Cloudflare segue inalterada pela P3.


## P3 — Revisão seletiva de páginas (13/11/2026)

- **Pedido do responsável:** autorização de iniciar P3 após publicação P2; não foi autorização expressa de merge/deploy P3.
- **Base:** `main@a60c0b0dbbc8ee9a0f5bb22e2d7063c101c20ee8` (P2 integrada/publicada segundo saída Wrangler), branch `feat/p3-paginas-ux-20261113`.
- **Implementado na branch:** filtros com busca por escopo em Pessoas, Gerenciadores, Estrutura e Painel dos Servidores; contagem/vazio de pesquisa da Secretaria; títulos internos contextuais em Grade/Auditoria/Fluxo; correção do modo visual da Grade em resize sem atropelar escolha do usuário; leitura integral de código/departamento na Agenda; ícones específicos e favicon; fallback de URL inválida com mensagem; chip de origem sincronizado à referência visível.
- **Sem mudança:** dados/snapshot 2027/1, regras acadêmicas, backend, banco, OAuth, autenticação, contratos de Workers, GAS, metodologia LUX e design system global.
- **Auditoria de código:** 20/20 rotas recompostas sem exceção em executor V8 isolado; 15/15 casos de função da nova suíte P3 executados isoladamente; arquivo favicon/CSS conferido separadamente. 16 novos testes Node declarados, total `npm test` esperado 52 (P1=12, P2=24, P3=16). **Não executar/afirmar build Node/Vite, axe ou WCAG sem logs reais.**
- **Documentação:** `docs/frontend-p3/README.md`, `MATRIZ_ROTAS.md`, `RASTREABILIDADE.md`, `VALIDACAO.md`, `ROTEIRO_NAVEGADOR.md`.
- **Pendente:** PR rascunho P3, testes locais 52/52 e builds 3/3, teclado/zoom/mobile; review e aprovação de merge. Sem novo deploy. P2 segue disponível nos URLs Cloudflare e versões registradas anteriormente.
- **Decisões deferidas:** CFUX-027 (estilo glow/gradientes), CFUX-017/033 (otimização sem benchmark), segurança de headers, acessibilidade formal P4.


## P2 publicada nos dois Workers — confirmação Wrangler de 13/11/2026

O responsável compartilhou a saída do Windows PowerShell 5.1, após atualizar seu checkout em `D:\Projetos\GRADIP_Plataforma` para `main@2a290e59066e50762836663ae1c67fee4c5385e0`. **A evidência é o log informado pelo responsável, não consulta autenticada à Cloudflare pelo agente.**

| Portal | Comandos executados pelo responsável | Build Vite 7.3.8 | Worker / confirmação | Current Version ID |
|---|---|---|---|---|
| Aluno | `npm run build:aluno`; `npx wrangler deploy --config wrangler.jsonc` | PASS, 34 módulos, JS 115,29 kB, CSS 68,21 kB | `gradip-plataforma-beta`, “Deployed” | `ea77deca-cba5-4e72-b7aa-c1ed70f2d5df` |
| Servidores | `npm run build:servidores`; `npx wrangler deploy --config wrangler.servidores.jsonc` | PASS, 34 módulos, JS 115,30 kB, CSS 68,21 kB | `gradip-servidores-beta`, “Deployed” | `0ff61684-8eeb-4c52-892b-791c5050db59` |

- URLs: https://gradip-plataforma-beta.gradip-usp.workers.dev/ e https://gradip-servidores-beta.gradip-usp.workers.dev/.
- **Situação:** P2 integrada e publicada segundo logs, sem falha de build ou Wrangler. `build:laboratorio`, `npm test` (36 declarados), axe/Playwright, teste de tecnologia assistiva e smoke dos URLs pós-deploy não estão comprovados pelos logs desta mensagem.
- **Fluxo de continuidade:** o assistente altera/commita via GitHub, não escreve no disco dos computadores do usuário. Cada estação de trabalho tem clone Git independente; `git pull` sincroniza mudanças remotas, `git push` envia commits locais. Para publicar de casa, a estação precisa de clone, Node/npm, acesso GitHub privado e Wrangler autenticado na mesma conta Cloudflare. Nunca versionar token/segredo.
- **Próxima frente:** P3 (auditoria de páginas) ainda depende de autorização/mandato separado; banco Claude/Grok continua independente.



## Fechamento técnico do PR #6 — P2 integrada, deploy pendente de execução (13/11/2026)

- **Autorização:** responsável afirmou “tudo perfeito, pode fazer merge e deploy” em 13/11/2026. Essa confirmação é relato humano sobre a verificação local; não há log de execução `npm test`/Vite P2 anexado nesta conversa.
- **Merge concluído e confirmado pelo GitHub:** PR #6 integrado à `main`, commit `80018b64e2d86b6b44f14e40468ddbe25b426da7`; 23 arquivos exclusivos de frontend, testes e contexto. P2 implementada em código na main.
- **Cloudflare:** o deploy foi autorizado **mas NÃO executado diretamente pelo agente** (nenhuma integração Cloudflare/Wrangler autenticada disponível). Os dois Workers estão na última versão P1 comprovada: `gradip-plataforma-beta` (Aluno, `3945cf72-4a1f-4ae7-bd97-1144044096f4`) e `gradip-servidores-beta` (Servidores, `3c1188a5-8af6-48b7-8ddb-ea9c411dcd50`), até evidência de novos deploys.
- **Comandos autorizados para a máquina do responsável:** `git switch main`, `git pull --ff-only origin main`, `npm run deploy:aluno`, `npm run deploy:servidores`; guardar IDs Cloudflare de ambas as versões para encerramento do release.
- **Gate residual:** teste browser e usuário reportados positivos; resultados formais de Node/Vite P2, axe/Playwright/WCAG e testes com tecnologia assistiva não foram fornecidos e não devem ser dados como certificados. Não misturar P2 com a frente independente do banco ou com P3.


## Corte P1 publicado / P2 em branch — 13/11/2026

- **P1 integrada:** PR #5 mergeado; baseline main desta P2 fde99e4b96e0e72405c27901908c7c8f98f19011.
- **Deploy P1 realizado pelo responsável no PowerShell** em 13/11/2026: Aluno Worker gradip-plataforma-beta versão **3945cf72-4a1f-4ae7-bd97-1144044096f4** e Servidores gradip-servidores-beta versão **3c1188a5-8af6-48b7-8ddb-ea9c411dcd50**, ambos com upload/Deployed confirmados pelo Wrangler 4.161.0. São provas trazidas pelo responsável, não verificadas por conexão Cloudflare do agente.
- **Autorização P2:** após confirmar “foi, podemos ir para P2”, o responsável autorizou implementar os componentes UX. Branch isolada: feat/p2-componentes-ux-20261113. Não é autorização para merge/deploy P2.
- **Implementado P2:** Dialog, Tabs, ToggleGroup, Fields/erros, TableScroll, Toast, EmptyState, DirtyGuard, resiliência de pessoa/docente, nome acessível Menu/Abas e fonte 2027/1; estilos restritos em components-p2.css. Sem alterações de backend, banco, Apps Scripts, Grade/snapshot ou norma LUX.
- **Evidência P2:** 24/24 provas de funções em V8 isolado, 20/20 rotas renderizadas e sintaxe de controlador conferida. Testes Node reais, builds Vite e navegador/axe **ainda pendentes** nesta branch; não afirmar homologação WCAG.
- **Documentação:** docs/frontend-p2/{README,MATRIZ_CFUX,VALIDACAO,ROTEIRO}.md, 24 testes Node novos em tests/frontend/components-p2.test.mjs.
- **Próxima etapa:** PR P2 em rascunho, sem merge/deploy, para Node 36 testes, builds 3/3, testes em navegador/teclado/axe, revisão e aceite humano. O backend Claude/Grok permanece independente.


## Integração P1 à main — 13/11/2026

- **Autorização expressa:** responsável autorizou merge e deploy dos portais beta nesta conversa.
- **PR #5 integrado:** `https://github.com/caiolunardi/GRADIP_Plataforma/pull/5`; merge commit `eb9b2e375a3bcb2a1f26c2e20aa9224b49995cad`, GitHub confirmou `merged=true`; `main` foi verificada nesse SHA após a operação.
- **Evidência pré-merge:** `npm test` 12/12; três builds Vite 3/3; responsável relatou ambos os portais locais funcionando sem bugs observados. Playwright/axe formal, auditoria WCAG e CI continuam pendentes.
- **Deploy:** autorizado, **não executado pelo agente**: não há integração de publicação na conta Cloudflare disponível nesta conversa. Os Workers permanecem separados: `gradip-plataforma-beta` (Aluno) e `gradip-servidores-beta` (Servidores). Executar `git switch main; git pull --ff-only origin main; npm run deploy:aluno; npm run deploy:servidores` em checkout local autenticado por Wrangler; recolher saída real de cada deploy e realizar smoke público.
- **Não confundir:** merge de GitHub não publica automaticamente Workers. Nenhuma mudança de backend/D1/OAuth; P2 requer autorização separada.


## Validação manual P1 — ambos os portais, 13/11/2026

- O responsável relatou que o **Portal dos Servidores** executou sem problemas (“rodou perfeito”) e que o **Portal do Aluno** também funcionou sem bugs (“perfeito, sem bugs”), após orientações para iniciá-los localmente via Vite.
- Complementa logs locais anteriores: Node **12/12 PASS** e três builds Vite **3/3 PASS**. Não se presume teste acessível completo nem cobertura formal de todos os roteiros.
- Revisão de diff: PR #5 limpo para merge em GitHub, branch 8 commits à frente de `main`, sem divergência na base, 25 arquivos restritos a frontend/testes/documentação/contexto; nenhum CSS, snapshot, Worker, infraestrutura ou Apps Script alterado.
- **Recomendação:** P1 pronta para decisão humana sobre merge **com ressalvas** de automação browser/axe, teclado formal, zoom e build determinístico. PR #5 permanece rascunho e sem deploy. Nenhuma autorização de merge/deploy ou P2 foi inferida desta aprovação manual.


## P1 — Resultado dos testes locais compartilhados em 13/11/2026

- Na pasta `D:\\Projetos\\GRADIP_Plataforma`, o responsável fez `fetch`, `switch` e `pull --ff-only` da branch P1. O checkout foi informado como atualizado.
- `npm test`: **12/12 PASS**; `build:aluno`, `build:servidores` e `build:laboratorio`: **3/3 PASS**, Vite 7.3.8, 25 módulos transformados por build.
- `npm install --package-lock=false`: sucesso; 0 vulnerabilidades reportadas; avisos `allow-scripts` para esbuild/workerd, sem falha de compilação.
- **Proveniência:** log transcrito pelo responsável no chat, não execução direta do agente. Ver `docs/frontend-p1/VALIDACAO.md`.
- **P1 continua não homologada para merge**: testes em Chromium/Playwright/axe, acessibilidade de teclado, regressão visual e verificação dos dois portais ainda não evidenciados. PR #5 rascunho, nenhum merge/deploy.


## Corte complementar P1 — Engenharia Frontend/UX (13/11/2026)

- **Autorização humana:** prosseguir com P1 após auditorias independentes e parecer consolidado. **P1 não autoriza P2, merge ou deploy.**
- **P0:** relatórios ChatGPT PR #2, Grok PR #3 e parecer consolidado PR #4, todos rascunho e sem merge. Baseline da `main`: `4ed21cf52095328140bd15440bcf4f613a2c1de6` (conferida antes da implementação).
- **P1 em branch exclusiva:** `feat/p1-fundacao-frontend-ux-20261113` a partir da main; código/contratos/testes/docs em `docs/frontend-p1/`; PR em rascunho sujeito a revisão. Módulos de foco, ciclo de rotas, estado efêmero, escape central, guard de render e feedback.
- **Provas na sessão:** sintaxe por JS isolado, 20/20 entradas renderizadas por função, ensaios sintéticos de escape; **Node `npm test`, Vite build, Playwright/axe e navegador real ainda NÃO EXECUTADOS** nesta branch. Sem alegação WCAG/homologação.
- **Evolução de stack:** Vite/JavaScript/CSS preservados; nenhum framework, backend, D1, autenticação ou dependência runtime adicionado; CSS, logos, snapshot acadêmico e Worker não alterados.
- **Dados 2027/1:** o responsável informou que os nomes de docentes consultados são publicamente disponíveis e optou por manter o snapshot; esta P1 não altera os dados. Repositório GitHub privado não implica acesso restrito aos Workers beta públicos.
- **Próximo gate:** executar os testes Node e os três builds, validar foco no navegador, conferir diff e revisar PR antes de qualquer merge. Dialog/Tabs/Field/contraste ficam para P2 autorizada separadamente.


**Corte vigente:** 2026-11-13, America/Sao_Paulo · **Fase:** dois portais beta visuais publicados; backend e banco inexistentes; duas arquiteturas D1 em revisão paralela. Os registros de V1.6 e deploy abaixo são históricos e podem estar superados por eventos posteriores.


## Ponto de entrada obrigatório — corte 13/11/2026

**Retomada sem chat:** [HANDOFF_2026-11-13.md](HANDOFF_2026-11-13.md) → [MANDATOS_BANCO_CLAUDE_GROK.md](MANDATOS_BANCO_CLAUDE_GROK.md) → decisões/pendências → Git atual.

- Usuário conferiu no navegador o deploy da sidebar de **cinco categorias recolhíveis** do Portal dos Servidores; os dois portais seguem **beta visual com dados fictícios** e sem funcionalidade institucional. Os trechos históricos abaixo que dizem "servidor a publicar" não são o estado atual.
- **Banco não aprovado:** Claude em `claude/arquitetura-banco-rodada-1` (SHA visto `4b9227bc`), Grok em `grok/arquitetura-banco-independente` (SHA visto `6cc7ba7c`), nenhum PR aberto ao consultar em 13/11. O Claude teve limite de contexto; Grok avançou até checkpoint próprio e verificações locais, mas **ambos aguardam entregas finais/pareceres para auditoria**. Nenhuma migration autorizada.
- **Atualização de 15/11/2026 (banco):** a rodada 1 do Claude foi concluída no PR [#13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13), rascunho e sem merge, com o veredito do autor APTA COM RESSALVAS (pronta para a auditoria do P0, não para implementação). Ver [MANDATOS](MANDATOS_BANCO_CLAUDE_GROK.md), seção B, e a [rodada 026](rodadas/2026-11-15-026-arquitetura-banco-rodada-1.md).
- **Atualização de 15/11/2026, 14h15 (banco, P0):** a auditoria independente do PR [#15](https://github.com/caiolunardi/GRADIP_Plataforma/pull/15) não aprovou a P0 sobre `0bfa1b9` e apontou o bloqueante B-01: a concessão de acesso não entrava no predicado da escrita. O mandato 01 da P0 corrigiu o B-01 no mesmo PR #13, ainda rascunho e sem merge (`892b2b2` e `ee9f299`): a marca da unidade de trabalho só entra se a autorização vale no estado da transação que grava (ACE-R09, proposta; ADR-B004 revisto, continua PROPOSTO). Nos cenários C12a a C12l e C3c, com dados fictícios no SQLite local, a conclusão de um pedido ainda na versão esperada é recusada depois de confirmada a revogação, sem nenhum efeito de negócio, e o molde auditado concluía o mesmo pedido (C12d). Ferramenta com código 0 e 0 (43 verificações, 15 planos). **A P0 continua sem aceite:** faltam a nova revisão independente, com a reexecução B-02, e a decisão do responsável. Ver a [rodada 027](rodadas/2026-11-15-027-banco-p0-b01-corrigido.md).
- **Atualização de 15/11/2026, 16h38 (banco, P0, mandato 02):** a reauditoria do PR [#15](https://github.com/caiolunardi/GRADIP_Plataforma/pull/15) encerrou o B-02 e apontou um resíduo do B-01: em `a5e58d5`, o fim da atribuição e a expiração da sessão eram comparados com a hora que o Worker capturava antes do batch. A correção está no PR #13, ainda rascunho e sem merge (`17d3b7d`, sobre a base `a5e58d5`): o instante da decisão é lido do relógio do banco pela primeira instrução do batch, em UTC e com milissegundos, e a guarda, a classificação, as datas gravadas e a recusa usam esse mesmo instante (início inclusivo; fim e expiração exclusivos). Com relógio controlado e dados fictícios no SQLite local, a atribuição que vence e a sessão que expira entre a checagem prévia e a decisão dão NEGADO (ATRIBUICAO_FORA_DA_VIGENCIA; SESSAO_INVALIDA), sem nenhum efeito de negócio; no instante exato, a guarda recusa; o controle positivo conclui uma vez; e o molde de `a5e58d5` concluía o mesmo pedido (C13a a C13h). Ferramenta com código 0 e 0 (51 verificações, 15 planos). **A P0 continua sem aceite:** faltam a nova revisão independente sobre o SHA de entrega e a decisão do responsável; o D1 continua no P1. Ver a [rodada 028](rodadas/2026-11-15-028-banco-p0-vigencia-relogio.md).
- **Atualização de 16/11/2026, 01h40 (banco, P0, mandato 04):** o responsável aceitou a base Claude `fb9d607` (D-039), e o PR #13, ainda rascunho e sem merge, recebeu a correção CL-4 e o registro das decisões da P0. Ver a seção no topo deste arquivo e a [rodada 032](rodadas/2026-11-16-032-banco-p0-cl4-e-decisoes.md).
- **Atualização de 16/11/2026, 09h21 (banco, P1 local, mandato 05):** o PR de ensaio [#19](https://github.com/caiolunardi/GRADIP_Plataforma/pull/19), rascunho e sem merge, traz a prova local do P1 no D1 via Wrangler, com dados fictícios e sem conta: os portões locais passaram (41 de 41 itens da matriz). Ver a seção no topo deste arquivo e a [rodada 034](rodadas/2026-11-16-034-banco-p1-local-mandato-05.md).
- Decisão de referência: **Cloudflare D1 Free** como alvo provisório da rodada, comparação Supabase/PostgreSQL, 10 ms de CPU e leituras/escritas como riscos para medição no P1; Free/Paid continua **DP-16** pendente. Não colocar D1 em produção.
- **Norma Frontend/UX ratificada:** `Context/lunaris-dev/v1/FRONTEND_UX_STANDARD.md` por DEC-003 em 13/11, commit `1bf1b6b9`. Nova linha de trabalho: receitas de construção → auditoria dos **componentes** → das **páginas** → das **jornadas**, sem reescrita automática e sem afirmar conformidade.
- Estratégia Git: visual e demonstrativo direto na main com verificação proporcional; banco, segurança, API, dados reais e migrations somente branch/PR/auditoria/aceite humano. Deploy sempre manual e separado da gravação no GitHub.
- **30/11/2026:** apresentação na Congregação IPUSP (15 min), separar Apps Scripts funcionais da **prévia** GRADIP; `apresentação/README.md`.

### Próximos passos priorizados

1. Derivar **regras de construção** frontend da norma LUX; ainda não auditar nem refatorar os componentes.
2. Aguardar a entrega final **em GitHub** dos relatórios de Claude e Grok; depois reauditar desde as evidências sem confundir testes próprios com independentes.
3. Atualizar o estado após cada retorno de agente, PR, teste ou deploy: registrar SHA e as diferenças em relação a este corte.

---
## Histórico de entregas na main (por data; consultar seção vigente acima)

- 14 telas principais adaptadas visualmente dos frontends Apps Script (ver `docs/INVENTARIO_FRONTENDS.md`).
- Shell único: sidebar ou abas, cabeçalho institucional, rodapé, temas Sistema/Claro/Escuro, ajuda geral.
- Tokens do design system original GRADIP reaproveitados diretamente.
- Marcas IPUSP/USP em SVG copiadas do repositório institucional de códigos.
- Cinco formulários de alunos com etapas e campos ilustrativos.
- Telas administrativas demonstrativas com tabelas, abas, modais, pesquisa e grade semanal fictícia.
- Navegação SPA por hash e feedback visual para ações não conectadas.
- Apenas dados fictícios em memória; sem autenticação, banco, API, Drive ou Apps Script.
- Fluxo de trabalho leve: alterações direto na main, sem workflows de CI.

## Verificação feita nesta rodada

- Sintaxe JavaScript checada para os cinco arquivos fonte principais.
- Renderização por função das 14 telas e shell: nenhuma exceção no teste de lógica.
- **Não** foi executado `npm run build` nem teste em navegador automatizado; pedir ao responsável que execute localmente e reporte problemas.
- Nenhuma publicação Cloudflare/Google Sites e nenhuma alteração no repositório legado.

## Próxima ação

Rodar localmente (`npm install && npm run dev`) e experimentar os 14 módulos, sidebar/abas, pesquisa, modais, formulários, tema claro/escuro e responsividade. Registrar preferências visuais e diferenças em relação aos sistemas atuais; fazer V1.3 com refinamento de fidelidade. Banco D1 permanece futuro.

## V1.3 — divisão de públicos (11/11/2026)
- Painel do Aluno e Painel dos Servidores separados, como no legado.
- Entrada: `#/inicio`, escolha visual **Aluno** ou **Servidor**.
- Menu aluno: solicitações e cinco formulários; menu servidor: pessoas, gerenciadores, diplomas, estrutura e grade.
- Links de outro público redirecionam para a página inicial do próprio público (somente UX).
- Link `Trocar visualização beta` permite explorar ambos em ambiente fictício.
- **Não é autenticação nem autorização.** Futuro backend deve controlar acesso de verdade.
- Sem deploy e sem alterações nos Apps Scripts.

## V1.4 — fidelidade visual ao Apps Script (11/11/2026)
- Feedback: usuário solicitou aproximar paleta, logos, ícones e componentes da identidade já presente nos apps GAS.
- Nova camada única `src/design/legacy-look.css`, carregada uma vez após `styles.css`, sem duplicação por módulo.
- Sidebar redesenhada com superfícies e tokens institucionais do design system (sem gradiente azul); navegação ativa semelhante às abas/menus dos aplicativos originais.
- Cabeçalho com marca IPUSP oficial (azul/branca conforme tema), título do painel e logotipo USP (preto/branco conforme tema); corrigida proporção de exibição do SVG quadrado IPUSP.
- 31 formas vetoriais Lucide reaproveitadas diretamente das coleções de ícones do repositório de Apps Script, com licença registrada; fallback local para demais ícones.
- Abas com indicador azul inferior, tabelas e cards alinhados à paleta e aos tokens do GRADIP.
- Os dois painéis continuam separados. Nenhum banco, autenticação ou integração.
- Validar visualmente em modo claro/escuro e desktop/celular; não afirmar paridade visual perfeita nesta etapa.

## Primeiro deploy de homologação — 12/11/2026

- A versão visual V1.4 foi compilada localmente no computador do trabalho em `D:\Projetos\GRADIP_Plataforma`: `npm run build` concluído, Vite 7.3.8, 11 módulos transformados.
- Wrangler 4.160.1 autenticado na conta institucional `gradip@usp.br`, devidamente verificada com `npx wrangler whoami`.
- Subdomínio da conta Cloudflare registrado como `gradip-usp.workers.dev`.
- Primeiro deploy do Worker de assets estáticos `gradip-plataforma-beta` concluído com sucesso.
- URL de homologação: https://gradip-plataforma-beta.gradip-usp.workers.dev
- Version ID informado no terminal: `35f5cc84-33c9-481b-a42e-cb31e64dda8f`.
- Foram enviados sete arquivos novos/modificados. A Cloudflare informou leitura de oito arquivos no diretório de assets; diferença é normal com arquivo já existente/sem alteração.
- **Ainda não há confirmação de navegação real pelo navegador externo**, acessibilidade, UX mobile ou Google Sites. Não há D1, OAuth ou dados reais.
- O projeto permanece no GitHub pessoal privado, mas a publicação usa a conta Cloudflare institucional.

## V1.5 — dois endereços para públicos distintos (12/11/2026)

O responsável solicitou dois sites separados para divulgação dos serviços, mantendo código centralizado.
- Um único repositório `GRADIP_Plataforma`, com design system compartilhado.
- Três builds/Workers: laboratório `gradip-plataforma-beta` preservado; Aluno `gradip-alunos-beta`; Servidores `gradip-servidores-beta`.
- Vite utiliza modos `aluno` e `servidores` para fixar o perfil em cada bundle, sem seleção de público ou botão para alternar.
- Configurações Cloudflare independentes `wrangler.aluno.jsonc` e `wrangler.servidores.jsonc`; `npm run deploy:aluno` e `npm run deploy:servidores` executam build correto antes do deploy.
- Menus/rotas de outro público são redirecionados à página inicial do portal fixo; isso **não** configura barreira de segurança.
- Conta de deploy prevista `gradip@usp.br`, subdomínio `gradip-usp.workers.dev`. Nenhum Worker novo publicado por este commit.
- Nenhum dado real, autenticação, API, D1 ou alteração nos Apps Scripts.

## Diretriz de autenticação postergada — 12/11/2026
- O responsável definiu que a implementação do login fica **para quando houver funcionalidades reais a proteger**, não para a demonstração estática.
- Plano futuro: login Google, identidade verificada no backend, e-mails autorizados no D1 e checagem de permissões do servidor.
- No momento continuam só prévias com dados fictícios, sem leitura nem escrita em produção.

## V1.6 — destinação definitiva dos endereços (12/11/2026)

**Decisão posterior que substitui a distribuição de Workers da V1.5:**
- **Portal do Aluno**: reaproveitar `gradip-plataforma-beta` no endereço já ativado `https://gradip-plataforma-beta.gradip-usp.workers.dev`. O novo deploy trocará a tela inicial de escolha pela apresentação exclusiva dos alunos.
- **Portal dos Servidores**: criar `gradip-servidores-beta` no endereço esperado `https://gradip-servidores-beta.gradip-usp.workers.dev`; endereço só estará disponível depois do deploy bem-sucedido.
- Não criar `gradip-alunos-beta`. O arquivo redundante `wrangler.aluno.jsonc` foi excluído.
- `wrangler.jsonc` tornou-se configuração canônica do Portal do Aluno, com `assets.directory="./dist/aluno"`. `npm run build` usa `--mode aluno` e `npm run deploy:aluno` faz build e `wrangler deploy`.
- O Portal dos Servidores usa `wrangler.servidores.jsonc`, build `dist/servidores` e `npm run deploy:servidores`.
- Local: `npm run dev` abre Aluno; `dev:servidores` abre Servidores; `dev:laboratorio` conserva o seletor só como ferramenta de desenvolvimento.
- O site existente ainda serve a versão anterior até o responsável executar `npm run deploy:aluno` no trabalho. **Nenhum deploy foi executado neste commit.**
- Tudo continua demonstrativo, com dados fictícios, sem autenticação e sem backend.


## Confirmação de publicação — dois portais (12/11/2026)
Saída do PowerShell fornecida pelo responsável:
- `git pull origin main` atualizado até `f331760` (V1.6).
- Portal dos Servidores: `npm run deploy:servidores` executou Vite `--mode servidores` e publicou com sucesso o Worker `gradip-servidores-beta` em https://gradip-servidores-beta.gradip-usp.workers.dev. Version ID: `69751aab-1cd1-4f28-91be-9da8c0fdf614`.
- Portal do Aluno: `npm run deploy:aluno` executou Vite `--mode aluno` e atualizou o Worker existente `gradip-plataforma-beta` em https://gradip-plataforma-beta.gradip-usp.workers.dev. Version ID: `fe07b3e5-d79f-44b2-9149-31c5bbcaf9a5`.
- **Ambos os deploys confirmados pelos logs do Wrangler 4.160.1.** Ainda falta inspeção funcional manual dos dois links em navegador; não confundir publicação com homologação final.
- Só foram publicados arquivos demonstrativos, sem operações reais, banco ou dados institucionais.

## V1.7 — Prévia web da Grade Horária (12/11/2026)

- Consulta demonstrativa agora disponível nas rotas `#/aluno/grade-aluno` e `#/servidor/grade`.
- Visualização semanal, modo Agenda, seleção do cenário (fictício), semestre ideal, natureza, dia e modal de detalhes.
- Fonte: regras e campos conferidos em `Codigo.gs` e `GradeGrid.html` do aplicativo legado, com documentação em `docs/GRADE_HORARIA_PREVIA.md`.
- Apenas dados sintéticos; sem consultar a planilha, sem D1, sem edição, sem PDF e sem envio de dados.
- CSS e lógica isolados em `src/design/grade-preview.css` e `src/modules/grade-preview.js`.
- O estudo da arquitetura do banco pelo Claude não foi modificado.
- Deploy no Cloudflare depende de execução manual dos comandos existentes no computador do trabalho.

## V1.8 — Abas por semestre ideal e mapa de calor (12/11/2026)
- Realizado estudo do panorama da auditoria da Estrutura Curricular: `sistemas/estrutura-curricular/src/PainelAuditoria.html`, `mapaSemana` (v1.11.3).
- Alterada a navegação do **semestre ideal** para botões de aba, com opção Todos, mantendo seletor de semestre de referência.
- Adicionado modo `calor` com matriz dia × hora, contagem de disciplinas simultâneas, escala azul relativa ao pico, detalhe clicável e minigráfico de disciplinas por dia.
- Concentração **não significa conflito confirmado**; os indicadores de preenchimento e de edição não foram simulados.
- Implementação inteiramente demonstrativa, com dados sintéticos e sem backend. Publicação Cloudflare manual pendente.
- Documento de contrato e limites: `docs/GRADE_HORARIA_PREVIA.md`.

## V1.9 — Grade 2027/1 baseada na planilha e modal temático (12/11/2026)

- Fonte recebida do responsável: XLSX `Grade Horária - 1º semestre de 2027 (1).xlsx`. Leitura de campos acadêmicos de PSA, PSC, PSE, PST, Outras Unidades e Interdepartamentais, ignorando integralmente `Outros Cursos` e as abas auxiliares.
- Snapshot estático em `src/modules/grade-2027-1-snapshot.js`: **52 disciplinas (29 obrigatórias, 9 eletivas, 14 livres)** com oferta SIM e horário válido, sem dados internos e sem integração em tempo real.
- Fonte de docentes exclusivamente H; sala exclusivamente S. Campos ausentes não são preenchidos com controles auxiliares. Nenhuma observação administrativa foi levada ao frontend.
- `src/modules/grade-preview.js` usa o snapshot no cenário 2027/1; cenário 2026/2 permanece fictício. Semana, Agenda, Mapa de calor e abas continuam.
- Card e modal têm identidade própria por natureza, efeitos hover/active, faixa/hero, dados acadêmicos e suporte a redução de movimentos via `src/design/grade-preview.css`.
- Ajuda e selo do cabeçalho esclarecem que 2027/1 é prévia derivada do arquivo, **não oficial**; outros formulários continuam inteiramente fictícios.
- Apenas teaser frontend, sujeito a auditoria posterior pelo Claude. Sem backend, D1, APIs, Apps Script ou deploy Cloudflare nesta rodada. O estudo do banco está em execução separadamente e não foi alterado.

## V2.0 — Protótipo do fluxo colaborativo da Grade Horária (12/11/2026)
- Criadas quatro rotas exclusivas do **Portal dos Servidores**: `fluxo-grade`, `fluxo-grade-docente`, `fluxo-grade-revisao` e `fluxo-grade-consolidacao`.
- Painel da secretaria, ficha do docente, conferência e panorama consolidado; incluem visão semanal ilustrativa, estados fictícios e mapa de concentração.
- Todos os dados e estados são sintetizados em memória. Ações de salvar/enviar/devolver/conferir/prontidão para Júpiter são **simuladas** e não deixam rastros externos.
- Documentação específica `docs/FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md`; estilos isolados. Sem modificação dos Apps Scripts, do Portal do Aluno, do banco ou do trabalho arquitetural do Claude.
- Publicação ainda depende do comando `npm run deploy:servidores` no computador de trabalho; não confundir commit com site atualizado.


## Central de Auditoria — Etapa 1 · 12/11/2026
- Lido o legado de auditoria de Grade Horária e o núcleo compartilhado para Painel de Servidores e Habilitações.
- Implementada prévia centralizada `#/servidor/auditoria` com 14 exemplos fictícios de ações dos alunos/gerenciadores, filtros, detalhe, antes/depois não sensível e panorama por módulo.
- Exclusivo da navegação visual do Portal dos Servidores, sem segurança real, API, autenticação, banco, hash verdadeiro ou captura de atividade. Nenhum deploy nem alteração de Apps Script.
- Contratos funcionais deverão ser revisados com o DDL do Claude antes da implementação real. Documentação: `docs/AUDITORIA_GRADIP_PREVIA.md`.


## Navegação por categorias — Portal dos Servidores (13/11/2026)
- Cinco categorias recolhíveis substituem a lista extensa de links da sidebar; a seção da rota atual abre automaticamente.
- Adaptação da navegação categorizada no Painel de Solicitações GAS, preservando links internos de cada seção.
- Todos os 12 links e os modos Menu e Abas continuam; portal dos alunos e Apps Scripts não foram alterados.
- Código publicado na main, sem deploy ou backend. Ver docs/NAVEGACAO_SERVIDORES_CATEGORIAS.md e rodada 013.

