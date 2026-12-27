# Sistema de chamados do GRADIP: arquitetura definitiva (revisada pós-auditoria)

Mandato CHAMADOS-ARQ-01 · Remediação CHAMADOS-AUD-01 · Correção CHAMADOS-REV-02 · 27/12/2026 · Instituto de Psicologia da USP, Serviço de Graduação

| | |
| --- | --- |
| Situação | Corrigida depois do parecer `CHAMADOS-REV-02`, que o responsável pelo projeto aceitou em 25/12/2026, às 20h48, com a opção A e as seis recomendações. Trata os 22 achados da auditoria (`AUD-01` a `AUD-22`) e os 20 do parecer (`REV-01` a `REV-20`). Aguarda a conferência independente e o aceite final. **Nenhuma etapa de implementação está autorizada por este documento** |
| Escopo | Só documentação e artefatos demonstrativos (maquete e capturas). Nenhum código operacional, migration real, dado, publicação ou configuração do Apps Script foi alterado |
| Base de código conferida | `GRADIP_Plataforma`, branch local `revisao/chamados-aud-01`, SHA inicial `af0fcd6e4f451c74667c8df7223e4c1cec37f13a` (24/12/2026) |
| Vale no lugar de | `CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA.md`, a versão revisada de 25/12/2026 e as anteriores. Em caso de diferença, prevalece este texto |
| Acompanha | `central-navegavel.html`, capturas com `INDICE.md` e `INDICE.html`, `CHAMADOS-REV-02_MATRIZ_CORRECOES.md`, `CHAMADOS-REV-02_TESTES_MAQUETE.md`, `CHAMADOS-REV-02_PARECER.md`, `CHAMADOS-AUD-01_MATRIZ_22_ACHADOS.md`, `CHAMADOS-AUD-01_CRONOGRAMA_DEFINITIVO.md` e `CHAMADOS-AUD-01_RELATORIO_REMEDIACAO.md` (reunidos no pacote ZIP) |

Este documento é autossuficiente: não exige a leitura de nenhum outro. As telas são citadas por código, como `SRV-2.3`. O mesmo código dá nome ao arquivo no ZIP. Pessoas, protocolos, datas e arquivos dos exemplos são fictícios.

## Resumo em uma página

**O que é.** Uma Central de atendimento única para o Serviço de Graduação, dentro do portal GRADIP. Ela reúne os pedidos dos formulários que já existem e o núcleo próprio de chamados "Outros assuntos" (`cha`), com protocolo, conversa, arquivos nos dois sentidos e data prometida. Substitui a Central de notificações atual, sem criar outro sistema nem outro login.

**A premissa que decide tudo.** O sistema precisa diminuir o trabalho do Serviço de Graduação, nunca acrescentar uma obrigação administrativa. O Júpiter e o e-mail institucional continuam. Ninguém registra duas vezes a mesma coisa. Se atender pelo sistema der mais trabalho que pelo e-mail, sem benefício que compense, a tela ou o fluxo é que muda.

**Quem vê o quê.**

- Quem pede vê só os próprios pedidos, com a situação e a data da resposta.
- O servidor vê só a própria fila e os pareceres pedidos a ele.
- A chefia vê o próprio setor: um cartão por pessoa, uma fila aberta por vez, e os pedidos sem responsável.
- O parecerista vê só o que foi enviado a ele, e só a parte liberada.
- Essa separação vale no servidor, em toda operação. Esconder um botão não conta como proteção.

**O que é configurável, sem mexer em código.** Quem ocupa cada cargo e em que período, qual setor atende cada serviço, para quem vai cada tipo de pedido, prazos, assuntos, respostas prontas, dias sem expediente e avisos.

**Pedidos anteriores e diplomas.** Nada recebe responsável por dedução. A chefia atribui, com prévia e registro, e pode voltar atrás.

**Prazo.** Todo chamado mostra uma data. Dentro dela, quem pediu aguarda. Pode completar o pedido quantas vezes precisar, e isso não muda a data. Vencida a data, pode cobrar com um clique.

**O que fica de fora.** Integração com o Júpiter, inteligência artificial, decisão colegiada dentro do sistema, construtor de formulários, prioridade em níveis e distribuição automática por rodízio. A arquitetura deixa espaço para as três primeiras.

**O que falta decidir.** A seção 19.4 lista as decisões pendentes. Nenhuma impede o aceite da arquitetura; cada uma trava uma etapa específica.

## As três ressalvas incorporadas

Esta versão incorpora as três ressalvas acordadas, **ratificadas pelo responsável pelo projeto (`D-58`)** nesta revisão de remediação:

| Ressalva | Como foi lida | Onde está |
| --- | --- | --- |
| Distribuição e cargos configuráveis | Pessoas, cargos, setores, vigências e destino de cada tipo de pedido são dados que a chefia ou o mestre mudam na tela. O padrão de fábrica é "a chefia distribui". Saber quem ocupa cada cargo deixa de ser condição para aprovar a arquitetura | 3.2, 3.3, 12 |
| Atribuição controlada de pedidos históricos e processos de diploma | Nenhum pedido antigo e nenhum processo de diploma recebe responsável automaticamente. A chefia escolhe, confere a prévia, confirma e pode retirar. Dá para liberar um pedido antigo só para consulta, até uma data | 3.4, 3.5 |
| Prazos configuráveis, com complementação de informações sem limite artificial | Prazo por formulário e por assunto, com padrão do setor. Quem pediu acrescenta informação e arquivo quantas vezes precisar, enquanto o pedido estiver aberto. Só restam limites técnicos e de segurança | 5 |

## Índice

1. Escopo, premissas e vocabulário
2. Perfis e permissões
3. Regras de negócio
4. Estados e transições
5. Prazos, espera, complemento e cobrança
6. Encaminhamentos: transferir e pedir parecer
7. Notificações
8. Anexos e documentos
9. Identidade e acesso de quem está fora do cadastro
10. Telas
11. Jornadas, passo a passo
12. Configurações
13. Arquitetura técnica e contratos
14. Segurança e privacidade
15. Integrações, atuais e futuras
16. O que se reaproveita, se adapta e se constrói
17. Testes e critérios de aceite
18. Cronograma de implementação
19. Decisões
20. Limites desta verificação
21. Fontes
22. Anexo: o que deixou de valer

---

## 1. Escopo, premissas e vocabulário

### 1.1 O que o sistema cobre

| Dentro | Fora |
| --- | --- |
| Pedidos de "Outros assuntos", de quem tem cadastro e, nas etapas 5 e 6, de externos | Integração com o Júpiter |
| Filas, cargos, transferência e parecer para todos os tipos de pedido | Mudança nas regras, situações, decisões e textos acadêmicos dos formulários |
| Data prometida, espera, complemento e cobrança | Mudança nas regras curriculares e na contagem de créditos |
| Anexos nos dois sentidos, com proteção de documento pessoal | Leitura da caixa de entrada do e-mail institucional |
| Atribuição de pedidos antigos e de processos de diploma | Decisão colegiada registrada no sistema (tipo reservado, desligado) |
| Preparação para um assistente futuro | Qualquer inteligência artificial nesta versão |

Os formulários alcançados são sete: trancamento total (`TRT`), trancamento parcial (`TRP`), exclusão de disciplinas (`EXC`), abertura de habilitação (`HAB`), colação de grau (`COL`), 2ª via do BUSP (`BUSP`) e matrícula de intercambistas (`MIX`, composta no portal por **dois serviços distintos**: inclusão `MIX_INC` e exclusão `MIX_EXC`, mantendo ambos no escopo de intercâmbio). O gerenciador de diplomas (`DIP`) também entra na separação de filas. O chamado diverso é o módulo/núcleo próprio `CHA` (única fonte de verdade para chamados internos, registrados pela equipe e externos — decisão `N-01`).

### 1.2 Princípios

1. **Menos trabalho.** Nenhum campo, classificação, justificativa ou etapa obrigatória sem finalidade concreta.
2. **Sem dupla atualização.** O que se decide no gerenciador do formulário sai da fila sozinho. O que se faz no Júpiter não precisa ser anotado aqui.
3. **Dúvida resolvida na hora não vira chamado.** Vale para balcão, telefone e WhatsApp. O sistema não mede nem cobra isso.
4. **Nada se perde ao mudar de mãos.** Protocolo, conversa, arquivos, prazo e histórico atravessam qualquer movimentação.
5. **Público, interno e restrito são registros separados**, e não um registro com uma marca.
6. **Permissão no servidor.** A tela só mostra o que o servidor mandou.
7. **Configuração no lugar de código** para tudo que depende de pessoas e de política do setor.
8. **Tela simples em computador modesto.** Sem 3D, com tema claro e escuro, validada em 1366×768, por mouse, teclado e toque. Arrastar nunca é obrigatório.
9. **Avisos com moderação.** Nada de indicador decorativo, e-mail de atraso por pedido ou e-mail repetido. Há apenas um resumo diário **opcional** à chefia quando houver pedido em "Sem responsável" parado há mais de 1 dia útil (`N-07`), a partir da etapa 2.
10. **Contato pessoal de servidor não aparece** para quem pede.

### 1.3 Vocabulário

| Palavra | Quer dizer |
| --- | --- |
| Pedido | Qualquer solicitação. É a única palavra usada na tela de quem pede |
| Chamado | Pedido do tipo "Outros assuntos", na linguagem da equipe |
| Assunto | Classificação do chamado, com orientação, prazo e público |
| Responsável | Quem está cuidando do pedido agora |
| Sem responsável | Pedido que espera a chefia distribuir |
| Chefia | Pessoa que distribui os pedidos de um setor, num período. O nome exibido do cargo é configurável |
| Substituição | Exercício temporário da chefia por outra pessoa do setor |
| Mestre | Administração do portal. Cadastra setores, cargos e pareceristas |
| Distribuição | Para quem vai cada tipo de pedido novo: direto para uma pessoa, ou para a chefia distribuir |
| Cobertura | Quem recebe os pedidos novos de uma pessoa afastada |
| Parecer individual | Opinião de uma pessoa, interna. Não é decisão de colegiado |
| Decisão colegiada | Deliberação da Comissão de Graduação. Tipo reservado, fora desta versão |
| Complemento | Informação ou arquivo que quem pediu acrescenta por conta própria |
| Cobrança | Clique de quem pediu, disponível só depois do prazo |
| Pedido anterior | Pedido que já existia quando as filas entraram em vigor |
| Importado | Pedido trazido das planilhas antigas, com origem `MIGRACAO` no banco |
| Solicitante externo | Quem não tem cadastro no GRADIP, inclusive ex-aluno antigo |
| Contato confirmado | A pessoa provou que recebe naquele e-mail |
| Identidade conferida | Um servidor, ou o cadastro vigente, confirmou quem é a pessoa |
| Virada | Momento em que a separação das filas passa a valer (etapa 1B) |

### 1.4 Ponto de partida: o que o código faz hoje

Conferido na leitura do código, sem consultar produção.

| Achado | Consequência para este projeto |
| --- | --- |
| Quem tem o menu de um formulário vê todos os pedidos dele, com nome, número USP e e-mail. Uma conta de setor com o menu também | A separação das filas precisa alcançar os sete gerenciadores, os diplomas, a busca, os relatórios e os avisos |
| Os anexos conferem só o menu, na emissão e no uso do bilhete de leitura | O bilhete passa a conferir o pedido nas duas pontas |
| Quase todas as operações passam por uma guarda única (`worker/banco/servico.mjs` e `unidade.mjs`) | É nesse ponto que o alcance entra |
| O serviço não tem setor no banco (`ins_servicos`) | Falta um registro que diga qual setor atende cada serviço |
| As permissões já têm início, fim e revogação (`ace_atribuicoes`) | Cargos com vigência seguem a mesma regra |
| Pedidos importados das planilhas têm origem própria: `MIGRACAO`, contra `PORTAL` | A tela de pedidos anteriores separa os dois, e a origem fica visível |
| O processo de diploma pode ter três origens (`ENCAMINHAMENTO`, `EQUIPE`, `MIGRACAO`) e pode não ter pedido de colação ligado | O responsável pelo diploma não pode depender do pedido de colação |
| Cada processo de diploma guarda a colação a que pertence, e a consulta atual já conta andamento e expedidos por colação | Dá para atribuir por colação, sem estrutura nova de agrupamento |
| O limite de envio é de 10 MB por arquivo e 5 arquivos por envio. O teto de 50 anexos por pedido está na tabela dos formulários | O chamado usa uma ligação própria entre arquivo e mensagem, sem esse teto |
| "Até 10 dias úteis" é texto fixo em abertura de habilitação e trancamento parcial | O texto passa a ler o prazo configurado, na etapa 4 |
| O aluno já troca anexo de formulário enquanto o pedido está no estado inicial. Na colação, corrige o pedido | Os formulários continuam com o próprio caminho de correção (D-56) |
| 31 operações `CONTA_INSTITUCIONAL` em SQL (27 no runtime `montarCatalogo()` + 4 SQL-only) estão abertas a qualquer conta com sessão. O envio da colação não confere vínculo de aluno | Conta externa precisa ser recusada por padrão antes da etapa 5 (`AUD-20`) |
| O adaptador de e-mail grava uma marca por mensagem e nunca apaga | Limpeza automática antes da etapa 2 (Frente A) |

---

## 2. Perfis e permissões

### 2.1 Perfis

| Perfil | Quem é | Entra em | O que faz |
| --- | --- | --- | --- |
| Visitante | Qualquer pessoa, sem entrar | Página pública de Pedidos | Lê serviços, regras e orientações |
| Solicitante com cadastro | Aluno, ex-aluno ou servidor que está no cadastro | Pedidos | Abre formulários e "Outros assuntos", acompanha, completa, responde, cobra depois do prazo e reabre |
| Solicitante externo | Quem não está no cadastro (etapas 5 e 6) | Pedidos | Só "Outros assuntos", e só o que abriu com aquela conta |
| Servidor | Pessoa com edição em ao menos um serviço de atendimento | Minha fila | Cuida do que está com ele, transfere e pede parecer |
| Chefia | Pessoa com cargo vigente num setor | Painel do setor | Distribui, redistribui, registra afastamentos, configura o setor e atribui pedidos anteriores |
| Substituta | Pessoa que exerce a chefia num período | Painel do setor, só no período | O mesmo que a chefia, menos indicar outra substituição |
| Parecerista | Pessoa cadastrada por um órgão | Pareceres | Dá parecer individual sobre o que foi enviado a ela |
| Mestre | Administração do portal | Como hoje, mais a tela "Cargos" | Cadastra setores, cargos e pareceristas. Alcança tudo, com registro |
| Conta de setor | Conta compartilhada, ou permissão só de leitura | Telas que não são de pedido | Não recebe nem vê pedidos |

Uma pessoa pode acumular perfis. Quem chefia também tem a própria fila. Um servidor pode dar parecer a um colega sem perfil novo.

### 2.2 Matriz de permissões da equipe

"Sim" quer dizer que o servidor aceita a operação. Todo o resto é recusado com "não encontrado", mesmo com o endereço certo.

| Ação | Servidor | Chefia | Substituta, no período | Parecerista | Conta de setor | Mestre |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| Ver, decidir, responder e anotar o que está com a pessoa | sim | sim | sim | não | não | sim |
| Ver pedido que está com outra pessoa | não | no setor | no setor | só o liberado no parecer | não | sim, com registro |
| Ver "Sem responsável" | não | no setor | no setor | não | não | sim |
| Ver quantos pedidos cada pessoa tem | não | no setor | no setor | não | não | sim |
| Transferir ou devolver o que está com a pessoa | sim | sim | sim | não | não | sim |
| Transferir pedido de outra pessoa, um ou em lote | não | no setor | no setor | não | não | sim |
| Registrar pedido em nome de alguém | sim | sim | sim | não | não | sim |
| Pedir parecer | do que está com ela | no setor | no setor | não | não | sim |
| Dar parecer | quando pedido | quando pedido | quando pedido | quando pedido | não | quando pedido |
| Responder ao solicitante pelo parecer | não | não | não | com as duas autorizações | não | não |
| Buscar | na própria fila | no setor | no setor | nos pareceres pedidos a ele | não | em tudo |
| Abrir anexo | do que está com ela ou foi liberado para consulta | do setor | do setor | só os liberados | não | sim, com registro |
| Consultar pedido anterior concluído | só o que a chefia liberou, até a data | no setor | no setor | não | não | sim, com registro |
| Atribuir ou retirar pedidos anteriores e processos de diploma | não | no setor | no setor | não | não | sim |
| Definir destino dos pedidos novos, prazos, assuntos, respostas prontas e avisos | não | no setor | no setor | não | não | sim |
| Registrar afastamento e cobertura | não | no setor | no setor | não | não | sim |
| Incluir dia sem expediente no calendário institucional | não | não, só consulta | não, só consulta | não | não | sim (`N-05`) |
| Indicar quem substitui a chefia | não | sim | não | não | não | sim |
| Relatório e exportação | não | do setor | do setor | não | não | todos |
| Cadastrar chefia, parecerista, setor do serviço e autorização | não | não | não | não | não | sim |
| Conferir identidade de externo | se autorizado | sim | sim | não | não | sim |
| Receber aviso por e-mail | do que passou para ela | da própria fila e, a partir da etapa 2, resumo diário opcional de "Sem responsável" (`N-07`) | igual à chefia | dos pareceres pedidos a ele | não | não |

O menu do serviço abre a tela. O cargo e a responsabilidade decidem quais pedidos aparecem nela. As duas conferências precisam passar. O cargo de chefia concede alcance de edição sobre os serviços daquele setor **respeitando a segregação de funções (`N-03`) e bloqueios pessoais explícitos do mestre** (ver `CAR-R01`, `CAR-R02` e `CAR-R05`). Quem tem apenas leitura no menu (nível 1) ou conta de setor não recebe nem vê pedidos (`ESC-R07`).

### 2.3 Matriz de quem pede

| Ação | Visitante | Com cadastro | Externo |
| --- | :-: | :-: | :-: |
| Ver serviços, regras e orientações | sim | sim | sim |
| Abrir formulário acadêmico | não | conforme a regra de cada um | não |
| Abrir "Outros assuntos" | não | sim | etapas 5 e 6 |
| Ver situação e data do próprio pedido | não | sim | só do que abriu com aquela conta |
| Acrescentar informação ou arquivo em chamado aberto | não | sim, sem limite de vezes | sim, sem limite de vezes |
| Responder a uma pergunta da equipe | não | sim | sim |
| Cobrar resposta | não | só depois do prazo | só depois do prazo |
| Reabrir respondendo | não | dentro do prazo de reabertura | dentro do prazo de reabertura |
| Cancelar o próprio pedido | não | sim | sim |
| Receber documento pessoal | não | sim | depois da identidade conferida |

### 2.4 Quem alcança um pedido

| Regra | Texto |
| --- | --- |
| ESC-R01 | Um pedido só é alcançado por: o responsável atual; a chefia em exercício no setor do pedido; quem tem parecer aberto nele, e só o que foi liberado; quem recebeu liberação de consulta, até a data; o próprio solicitante, no portal dele; e o mestre. Para qualquer outra pessoa, a resposta é "não encontrado", igual à de um pedido que não existe |
| ESC-R02 | A conferência é do servidor, em toda leitura e em toda gravação. A tela só mostra o que veio |
| ESC-R03 | O menu do serviço abre a tela. O alcance decide quais pedidos aparecem nela. As duas conferências precisam passar |
| ESC-R04 | Vale para lista, ficha, decisão, nota, aviso, anexo, busca, contagem, relatório, exportação e notificação, nos sete formulários, nos diplomas e nos chamados |
| ESC-R05 | Número também é informação. O servidor comum não recebe a quantidade de pedidos dos colegas nem o total do setor |
| ESC-R06 | Mudou o responsável, o cargo ou a data, o acesso muda na operação seguinte. Tela aberta, link antigo, bilhete de arquivo e aviso ainda na fila deixam de valer |
| ESC-R07 | Quem tem só leitura no serviço e conta de setor não recebem pedidos e não veem nenhum |
| ESC-R08 | Pedido concluído depois da virada continua com quem era responsável na conclusão, na aba "Concluídos". Se reabrir, volta para a mesma pessoa |
| ESC-R09 | Pedido sem responsável, inclusive o anterior à virada, só a chefia do setor alcança. Nas filas do servidor ele não existe |
| ESC-R10 | A recusa fica registrada, sem o conteúdo do pedido. O acesso do mestre a pedido que não está com ele também |

### 2.5 Cargos

| Regra | Texto |
| --- | --- |
| CAR-R01 | Chefia é uma pessoa, um setor e um período. Um setor tem uma titular de cada vez. **Segregação de funções (`N-03`):** a mesma pessoa **não** pode acumular chefia nem menus exclusivos entre **Serviço de Graduação** (`gerenciador-busp`) e **Contabilidade** (`painel-financeiro`), preservando `busp_menus_exclusivos` em `ace.mjs` até eventual validação institucional |
| CAR-R02 | O cargo abre os serviços daquele setor, com edição, enquanto estiver em vigor — **sem** relaxar `busp_menus_exclusivos`, **sem** conceder administração do portal nem acesso amplo a `pessoas` fora do estritamente necessário, e **sem** abrir outro setor |
| CAR-R03 | Só o mestre cadastra a titular. A chefia distribui pedidos e configura o setor, mas não concede cargo nem menu a ninguém |
| CAR-R04 | A titular indica quem a substitui, entre os servidores do setor com permissão compatível, com início e término obrigatórios. Se a pessoa indicada tiver bloqueio pessoal explícito (`0`) em `ace_portal_acessos` para serviço do setor, `ATE.CHEFIA.SUBSTITUIR` recusa e orienta ajuste pelo mestre. O mestre também pode indicar substituição em emergência |
| CAR-R05 | A substituição começa e termina sozinha, pelo relógio do banco. Quem substitui não indica outra substituição. A titular não perde o cargo nem o acesso. Negação pessoal explícita (`0`) gravada pelo mestre **nunca** é contornada silenciosamente por substituição |
| CAR-R06 | Cada ato de quem substitui fica gravado como "em substituição à chefia" |
| CAR-R07 | Registrar afastamento da chefia exige indicar quem substitui. Setor sem chefia em exercício aparece ao mestre, que distribui até resolver |
| CAR-R08 | O nome exibido do cargo é texto livre. "Chefia do Serviço de Graduação" pode virar "Coordenação" sem mudar permissão nenhuma |
| CAR-R09 | Cargo e autorização são sempre de uma pessoa do cadastro, nunca de um setor nem de uma conta compartilhada |
| CAR-R10 | Encerrar um cargo não apaga nada. O histórico mostra quem ocupou, de quando a quando e quem concedeu |
| CAR-R11 | A segregação da CAR-R01 é conferida por quem grava, nos dois sentidos. `ATE.CHEFIA.GRAVAR` e `ATE.CHEFIA.SUBSTITUIR` recusam a pessoa que tem o menu exclusivo do outro lado. `ACE.PORTAL.CONFIGURAR` recusa dar esse menu a quem ocupa chefia ou substituição do lado oposto. A conferência usa a permissão que de fato vale para a pessoa, com o bloqueio pessoal (`0`) e a liberação pessoal à frente da herança do setor (`REV-18`) |

**Autorizações pontuais.** Duas permissões não vêm do cargo e são dadas a uma pessoa: conferir a identidade de externos e, para parecerista, responder ao solicitante. Quem chefia já confere identidade.

---

## 3. Regras de negócio

### 3.1 Responsável

| Regra | Texto |
| --- | --- |
| ATE-R01 | Todo pedido aberto que pede ação está em alguma fila ou em "Sem responsável". O critério é o que o núcleo já usa (`requer_acao_equipe = 1`). Pedido em espera fica na aba "Em espera", sem contar como pendência. Se vencer aguardando outra área, volta a "Para fazer" |
| ATE-R02 | Pedido sem registro de responsável está em "Sem responsável" |
| ATE-R03 | Só recebe pedido quem tem edição naquele serviço. Atribuir ou transferir nunca dá permissão a ninguém |
| ATE-R04 | Transferir, devolver, atribuir e pedir parecer conferem a versão do item. Se alguém mexeu antes, a segunda pessoa recebe conflito |
| ATE-R05 | Trocar o responsável não muda situação, prazo, ordem nem conteúdo do pedido |
| ATE-R06 | Toda movimentação registra quem era, quem ficou, quem fez, em que cargo, quando e o recado, se houver |
| ATE-R07 | O servidor comum age só no que está com ele. Pedido de colega não aparece, não abre e não aceita gravação. Para receber ajuda, transfere ou pede parecer |
| ATE-R08 | Pessoa ausente continua no painel, com a data de volta. Ao transferir, a lista mostra "Ausente até" e quem cobre |
| ATE-R09 | Quem perdeu a permissão ou foi desativado não some com o pedido: ele volta a "Sem responsável", com registro |
| ATE-R10 | Formulário que muda de setor, como o BUSP, segue a fila e a chefia daquele setor. Quando volta, retorna ao mesmo responsável |
| ATE-R11 | Não existe "assumir" na rotina do servidor: o pedido chega pela distribuição. A chefia pode "Ficar comigo". Se ela responder a um pedido sem responsável, fica com ele. Se agir num pedido que está com um servidor, ele continua com o servidor |
| ATE-R12 | A camada de filas não guarda situação de formulário. Ela lê a situação do próprio pedido, então concluir no gerenciador basta |
| ATE-R13 | Nenhuma movimentação exige justificativa |

### 3.2 Distribuição e afastamento

| Regra | Texto |
| --- | --- |
| DIS-R01 | Cada serviço — incluindo separadamente `MIX_INC` e `MIX_EXC`, o gerenciador de diplomas (`DIP`), a fila `SOL.IDENTIFICACAO` (quando cabível para os formulários) e cada assunto de `CHA` — pertence a um setor e tem um destino: "Direto para uma pessoa" ou "A chefia distribui". O valor inicial de todos é "A chefia distribui" |
| DIS-R02 | Com destino direto, o pedido novo já entra na fila da pessoa. Se ela estiver afastada, vai para quem cobre. Sem cobertura, entra em "Sem responsável" |
| DIS-R03 | Mudar o destino vale para os próximos pedidos. O que está em andamento não se mexe |
| DIS-R04 | Afastamento tem início, término e, se a chefia quiser, quem cobre. Sem motivo, porque é dado pessoal |
| DIS-R05 | A fila atual só muda de mãos se a chefia pedir: ao registrar o afastamento ou depois, em lote. Na volta, nada retorna sozinho |
| DIS-R06 | Lote é tudo ou nada, só dentro do setor, até 100 pedidos por gravação, **sempre trafegando os IDs como parâmetro JSON único com `json_each($ids)`** (padrão `ACE.AREAS.ORDENAR`), respeitando o limite rígido de 100 parâmetros vinculados por instrução do Cloudflare D1 (`AUD-07`). Cada pedido ganha a própria linha no histórico |
| DIS-R07 | Quem registra um pedido em nome de alguém fica com ele |
| DIS-R08 | Mudar para assunto de outro setor leva o pedido à entrada daquele setor, sem mostrar as pessoas de lá. O mesmo vale para o BUSP quando vai à Contabilidade |
| DIS-R09 | Se a pessoa escolhida como destino perder a permissão, o pedido novo entra em "Sem responsável", e a linha da configuração mostra "Pessoa sem acesso" até a chefia trocar |
| DIS-R10 | Não há rodízio automático. A tabela de modos de destino aceita um terceiro modo no futuro, sem refazer nada |

Escolher uma pessoa por tipo de pedido é opção da chefia, não condição para usar o sistema. Quem prefere triar tudo à mão deixa como está. Quem quer evitar a triagem escolhe o destino uma vez.

### 3.3 Regras de configuração

| Regra | Texto |
| --- | --- |
| CFG-R01 | Pessoa, cargo, setor, destino, prazo, assunto, texto e vigência são dados, nunca código. Mudar não exige publicação do portal |
| CFG-R02 | Todo parâmetro tem um padrão seguro. Sem preencher nada, a chefia distribui, o prazo é de 10 dias úteis e não há parecerista |
| CFG-R03 | Toda mudança guarda quem fez, quando, o valor antigo, o novo e desde quando vale |
| CFG-R04 | Mudança vale para a frente. Nunca reescreve responsável, data prometida ou decisão de pedido que já existe. A única exceção é o dia sem expediente, que recalcula prazos abertos, com registro (PRZ-R04) |
| CFG-R05 | A chefia configura o próprio setor. O mestre configura setores, cargos, pareceristas e qualquer setor |
| CFG-R06 | O servidor recusa configuração que deixe buraco: prazo vazio ou zero, substituição sem término, pessoa sem vínculo ativo, setor no lugar de pessoa, dois titulares no mesmo período |
| CFG-R07 | Os tipos de cargo são uma lista fechada: servidor, chefia, substituição, parecerista e mestre. Cada tipo é uma regra de alcance no servidor, e criar tipo livre abriria brecha. O que se configura é quem ocupa, onde, quando, com que nome e com que autorizações |
| CFG-R08 | A tela diz o efeito antes de salvar: "Vale para os pedidos novos" |

A lista completa de parâmetros, com padrão e quem muda, está na seção 12.

### 3.4 Pedidos anteriores à virada

A regra central: **nenhum pedido antigo ganha responsável sozinho.**

| Grupo | O que é | Onde aparece |
| --- | --- | --- |
| Abertos antes da virada | Pedidos em andamento no dia em que as filas entram em vigor | "Sem responsável" e a aba "Abertos antes da virada" |
| Concluídos na plataforma | Pedidos já decididos, com origem `PORTAL` | Aba "Concluídos" |
| Importados | Pedidos trazidos das planilhas, com origem `MIGRACAO` | Aba "Concluídos", com a marca "Importado da planilha" |

| Regra | Texto |
| --- | --- |
| HIS-R01 | Nenhum pedido anterior recebe responsável por dedução: nem de quem decidiu, nem de quem anotou, nem de quem recebe os pedidos novos daquele tipo |
| HIS-R02 | Enquanto não for atribuído, só a chefia do setor alcança. O mestre alcança com registro |
| HIS-R03 | Abertos: a tela mostra, por formulário, quantos são e a data do mais antigo. Quem recebe os pedidos novos aparece escolhido no campo, como sugestão. Nada acontece antes de a chefia abrir a prévia e confirmar. Também dá para atribuir um por um, no painel |
| HIS-R04 | Concluídos e importados: a chefia filtra por formulário, período, nome ou número USP, seleciona, escolhe a pessoa e a finalidade, confere a prévia e confirma |
| HIS-R05 | Há duas finalidades. **Só consultar:** a pessoa lê o pedido e os arquivos até uma data (padrão de 30 dias) e não muda nada. **Cuidar daqui em diante:** a pessoa passa a ser responsável e pode reabrir, conforme a regra do formulário |
| HIS-R06 | Atribuir não muda situação, datas, decisão, autor da decisão, mensagens, anexos, ciclos nem versão do pedido |
| HIS-R07 | Atribuir pedido anterior não avisa o solicitante. Pedido concluído atribuído não conta como pendência, atraso nem produção |
| HIS-R08 | A movimentação tem tipo próprio, "atribuição de pedido anterior", e guarda autor, cargo, destino, finalidade, data de término, lote e o filtro usado na seleção |
| HIS-R09 | O lote segue a DIS-R06. Acima de 100, a tela divide em partes, e cada parte tem a própria prévia. Pedido que já tem responsável não entra na seleção; para trocar de mãos, usa-se a transferência comum |
| HIS-R10 | A chefia pode retirar a atribuição a qualquer momento. O acesso termina na operação seguinte. A consulta termina sozinha na data. O histórico guarda as duas pontas |
| HIS-R11 | Pedido anterior sem responsável que for reaberto entra em "Sem responsável". Ter liberação de consulta não torna ninguém responsável |
| HIS-R12 | Nas duas finalidades, a pessoa escolhida precisa já ter edição naquele serviço. A atribuição não concede menu (ATE-R03) |
| HIS-R13 | O importado mostra a origem e o que a planilha informava. Quando ela não diz quem decidiu, a tela mostra "Não consta", sem supor |
| HIS-R14 | A aba "Abertos antes da virada" some quando não houver mais nenhum |

### 3.5 Processos de diploma

| Regra | Texto |
| --- | --- |
| DPL-R01 | O processo de diploma tem responsável próprio, separado do responsável pelo pedido de colação da mesma pessoa |
| DPL-R02 | Processo novo vindo de pedido de colação ou encaminhamento segue o destino configurado em "Diplomas" (padrão: a chefia distribui). **Processo criado manualmente (`DIP.PROCESSO.ADICIONAR`) fica inicialmente com o servidor autorizado que o cadastrou (`N-04`)**, coerente com `DIS-R07`, sem desaparecer da tela do autor |
| DPL-R03 | Processo que já existia na virada fica sem responsável até a chefia atribuir. Ela pode atribuir uma colação inteira, só uma situação, só uma etapa ou uma seleção |
| DPL-R04 | Se os pedidos de colação daquela turma já estão com alguém, a tela informa e sugere a pessoa. A chefia confirma ou troca |
| DPL-R05 | Atribuir uma colação alcança só os processos que existem naquele momento. Os que entrarem depois seguem a DPL-R02 |
| DPL-R06 | Os pedidos de colação das mesmas pessoas só vão junto se a chefia marcar essa opção |
| DPL-R07 | Atribuir não muda etapa, data, documento nem a marca de expedido. Concluir uma etapa não troca o responsável |
| DPL-R08 | Operação em lote no gerenciador de diplomas exige alcance em todos os processos do lote. Se faltar em um, nada é gravado, e a tela aponta qual |
| DPL-R09 | O servidor vê, em cada colação, só os próprios processos e a contagem deles. A chefia vê todos |
| DPL-R10 | Processo sem pedido de colação ligado se atribui como qualquer outro |
| DPL-R11 | Processo expedido segue as finalidades da HIS-R05 |

### 3.6 Chamados ("Outros assuntos")

| Regra | Texto |
| --- | --- |
| CHA-R01 | Abrir exige contato confirmado, assunto, resumo de uma linha e mensagem. Arquivo é opcional |
| CHA-R02 | O protocolo só aparece depois da gravação. Repetir o envio devolve o mesmo protocolo |
| CHA-R03 | A gravação do chamado não depende do arquivo. Se um falhar, o pedido existe e a tela mostra qual falta |
| CHA-R04 | Existe sempre a opção "Outro assunto, ou não sei". Ninguém deixa de pedir por não saber classificar |
| CHA-R05 | Se o assunto tem formulário próprio, a tela oferece o formulário antes. Quem preferir pode seguir com "Minha dúvida é outra" |
| CHA-R06 | Mensagem enviada não se edita nem se apaga. Corrige-se com outra mensagem |
| CHA-R07 | Nota interna de chamados fica na tabela dedicada **`cha_notas_internas`**, sem coluna `visivel_titular`, totalmente separada da conversa pública e distinta de `sol_notas` (usada pelos formulários `TRT`/`HAB`, `AUD-12`). Nenhuma consulta do solicitante ou do parecerista lê essa tabela |
| CHA-R08 | Arquivo da equipe só chega ao solicitante se estiver ligado a uma mensagem pública. Arquivo solto é interno |
| CHA-R09 | A resposta leva o número da última mensagem que a pessoa viu. Se chegou outra depois, inclusive um complemento, a resposta não sai e o rascunho fica |
| CHA-R10 | Quem pediu escreve ao abrir, ao responder a uma pergunta, ao complementar e ao reabrir. A resposta a uma pergunta devolve o chamado a "Para fazer" do mesmo responsável. O complemento segue a seção 5.3 |
| CHA-R11 | Documento marcado como pessoal só pode ser enviado com identidade conferida naquele chamado |
| CHA-R12 | Mudar o assunto é opcional. Ninguém precisa reclassificar para responder ou concluir. Quando mudar, mantém protocolo, conversa, anexos, data de abertura e o prazo em curso. O assunto anterior fica no histórico. O prazo do assunto novo só vale se o pedido for reaberto depois |
| CHA-R13 | Chamado que deveria ser formulário é encerrado como "Orientado", com o link. Nada é convertido |
| CHA-R14 | Chamado repetido é encerrado como "Duplicado" e aponta para o principal. O vínculo só a equipe vê |
| CHA-R15 | Registrar pela equipe exige só quem pediu e o que pediu, gravando em `cha_chamados` (**núcleo próprio, sem exigir e-mail nem conta do solicitante**, `N-01`/`AUD-01`). Quem digitou fica como responsável em `ate`, nunca como solicitante (`S-18`/`DIS-R07`). Canal e assunto são opcionais |
| CHA-R16 | Nenhum texto do solicitante aparece no e-mail, no log ou no título da página do navegador |
| CHA-R17 | Dúvida resolvida na hora, por qualquer canal, não precisa de registro. O sistema não cobra nem mede isso |
| CHA-R18 | Todo arquivo da equipe nasce marcado como pessoal, a menos que a pessoa diga o contrário (seção 8.2) |
| CHA-R19 | Há assuntos que só a equipe usa para classificar. Eles não aparecem para quem pede |

### 3.7 Ligação com os formulários

| Situação | O que acontece |
| --- | --- |
| O aluno abre "Outros assuntos" para algo que tem formulário | A tela oferece o formulário. Se ele seguir, a equipe responde "Orientado", com o link |
| Fora do período do formulário | O chamado é aceito. A equipe decide se cabe, sem que o sistema reabra o período |
| A equipe conclui no gerenciador | O pedido sai da fila sozinho. O painel aberto em outro computador se atualiza em até um minuto |
| A equipe quer comentar um pedido de formulário | Usa a nota do próprio gerenciador, como hoje |
| O aluno tem dúvida sobre o resultado | Em Pedidos, o formulário decidido mostra "Perguntar sobre este pedido". Abre um chamado já ligado a ele. O formulário não reabre nem muda |
| O aluno precisa corrigir um formulário ainda pendente | Continua como hoje: troca o anexo enquanto o pedido está no estado inicial e, na colação, corrige o pedido. Complemento por mensagem em formulário pendente é a decisão D-56 |
| Transferir um formulário | Muda só o responsável. Decisão, lote, histórico e e-mail do formulário seguem iguais |
| Pedir parecer sobre um formulário | Vão o tipo, o nome, a pergunta e os arquivos escolhidos. Não há resposta direta ao aluno. O formulário continua pendente, com a etiqueta "Em parecer". Decidir no gerenciador encerra o parecer aberto |

O botão "Perguntar sobre este pedido" e a troca do remetente dos e-mails entram juntos, na etapa 2. Assim o aluno só deixa de poder responder por e-mail quando já tem onde perguntar.

### 3.8 Convivência com os outros canais

| Canal | Como fica |
| --- | --- |
| E-mail institucional | Continua para quem escreve a ele, e quem escreve pode ser respondido por lá. O portal não manda ninguém para essa caixa. Ninguém copia e-mail para o sistema |
| E-mail que vai demorar ou precisa de documento | A equipe pode responder com um texto pronto que leva o link de Pedidos. Quem abre o pedido é a própria pessoa |
| WhatsApp, telefone e balcão | Continuam, com o mesmo prazo do portal. Resolveu na hora, acabou. Se ficou pendente, dois campos registram o pedido |
| Júpiter | Continua igual, sem integração e sem anotação paralela |
| Formulários | Os mesmos gerenciadores, agora com os pedidos de cada um. A fila é outra porta para eles |

O volume migra à medida que os alunos acham o pedido em Pedidos. Não há data para "desligar" o e-mail.

---

## 4. Estados e transições

### 4.1 Situações do chamado

| Situação interna | O que quem pediu lê | Pede ação da equipe | Relógio do prazo |
| --- | --- | :-: | --- |
| `ABERTO`, sem responsável | Recebido | sim | conta |
| `ABERTO`, com responsável | Com a equipe; depois da primeira resposta, Em atendimento | sim | conta |
| `AGUARDANDO_SOLICITANTE` | Precisamos de você | não | para |
| `AGUARDANDO_AREA` | Em atendimento; com parecer pedido à CG, Em consulta a parecerista da Comissão de Graduação | só no lembrete ou no atraso | conta |
| `ENCERRADO` | Concluído ou Cancelado | não | para |

São quatro situações gravadas: aberto, aguardando o solicitante, aguardando outra área e encerrado. "Prazo vencido" não é situação; é uma leitura da data.

### 4.2 Marcas na tela da equipe

Atribuir não é atender. A tela distingue os dois com marcas deduzidas do que já aconteceu. Ninguém preenche nada.

| Marca | Quando aparece | Como se vê |
| --- | --- | --- |
| Sem responsável | Ninguém recebeu ainda | Cartão próprio, só no painel da chefia |
| Só atribuído | Tem responsável, mas ninguém respondeu nem agiu | Círculo tracejado, barra lateral tracejada e a palavra |
| Em atendimento | Chamado: já houve resposta pública ou foi para outra área. Formulário: já há nota, encaminhamento, pedido de parecer ou decisão | Círculo cheio, barra azul e a palavra |

| Etiqueta | Quando aparece | Muda a ordem da fila |
| --- | --- | :-: |
| Cobrou | Quem pediu cobrou depois do prazo | sim, vai ao alto |
| Atrasado | O prazo venceu | sim, logo abaixo dos cobrados |
| Parecer recebido, Parecerista respondeu, Parecer atrasado | O parecer voltou ou venceu | sim, abaixo dos atrasados |
| Resposta nova | Quem pediu respondeu a uma pergunta | não; o pedido volta a "Para fazer" na posição da idade |
| Complemento, ou "2 complementos" | Quem pediu acrescentou algo por conta própria | não |
| Aguardando solicitante, Outra área, Em parecer | O pedido está em espera | vai para a aba "Em espera" |
| Só consulta | Pedido anterior liberado até uma data | não se aplica |

Nenhuma distinção depende só da cor. Nota interna não muda o que quem pediu vê, para não revelar que existe nota.

### 4.3 Desfechos do chamado

| Desfecho | Como se grava | O que pede |
| --- | --- | --- |
| Atendido | "Enviar e concluir", ou "Concluir de outra forma", sem mensagem | Nada |
| Orientado | "Concluir de outra forma" | Que o link já esteja na conversa |
| Não atendido | "Concluir de outra forma" | Que exista ao menos uma mensagem ao solicitante |
| Duplicado | "Concluir de outra forma" | Apontar o pedido principal, da mesma pessoa |
| Cancelado pelo solicitante | O sistema grava quando a pessoa cancela | Nada |
| Sem resposta | O sistema grava, se a rotina estiver ligada (seção 5.6) | Nada |

### 4.4 Transições do chamado

```mermaid
stateDiagram-v2
  [*] --> ABERTO: abre, ou a equipe registra
  ABERTO --> AGUARDANDO_SOLICITANTE: enviar e aguardar
  AGUARDANDO_SOLICITANTE --> ABERTO: solicitante responde, ou a equipe retoma
  ABERTO --> AGUARDANDO_AREA: aguardar outra área, ou pedir parecer
  AGUARDANDO_AREA --> ABERTO: retoma, lembrete, atraso ou parecer devolvido
  ABERTO --> ENCERRADO: concluir com desfecho, ou cancelamento
  AGUARDANDO_SOLICITANTE --> ENCERRADO: cancelamento, ou sem resposta
  AGUARDANDO_AREA --> ENCERRADO: concluir com desfecho, ou cancelamento
  ENCERRADO --> ABERTO: responde dentro do prazo de reabertura
```

| De | Ação | Quem | Para | Efeito no prazo | Aviso a quem pediu |
| --- | --- | --- | --- | --- | --- |
| (novo) | Abrir | Solicitante | `ABERTO` | Começa o ciclo 1, com data prometida | Recibo com protocolo e data |
| (novo) | Registrar | Servidor ou chefia | `ABERTO`, com quem registrou | O mesmo | Recibo, só se a pessoa tem acesso ao portal |
| `ABERTO` | Enviar | Responsável ou chefia | `ABERTO` | Nenhum | "Há uma resposta" |
| `AGUARDANDO_AREA` | Enviar (resposta pública) | Responsável ou chefia | **`AGUARDANDO_AREA`** (mantém espera; só volta a `ABERTO` com "Retomar", lembrete, atraso ou devolução do parecer) | Nenhum | "Há uma resposta" |
| `ABERTO` | Enviar e aguardar | Responsável ou chefia | `AGUARDANDO_SOLICITANTE` | Para, com o saldo guardado | "Precisamos de você" |
| `AGUARDANDO_SOLICITANTE` | Responder | Solicitante | `ABERTO` | Volta a contar com o saldo. A tela mostra a nova data | Confirmação na tela |
| Qualquer aberta, menos `AGUARDANDO_SOLICITANTE` | Complementar | Solicitante | A mesma | Nenhum | Confirmação na tela |
| `ABERTO` | Aguardar outra área | Responsável ou chefia | `AGUARDANDO_AREA` | Nenhum | Nenhum |
| `ABERTO` | Pedir parecer | Responsável ou chefia | `AGUARDANDO_AREA` | Nenhum | Nenhum |
| `AGUARDANDO_AREA` | Lembrete, atraso, retomada, parecer devolvido ou parecer cancelado | Sistema, responsável ou chefia | `ABERTO` | Nenhum | Nenhum |
| Qualquer aberta | Informar nova previsão | Responsável ou chefia | A mesma | Acrescenta data. A original não se apaga | "Nova data" |
| Qualquer aberta, com prazo vencido | Cobrar | Solicitante | A mesma | Nenhum | Confirmação na tela |
| Qualquer aberta | Concluir | Responsável ou chefia | `ENCERRADO` | Fecha o ciclo | "Pedido concluído", com o prazo de reabertura |
| Qualquer aberta | Cancelar | Solicitante | `ENCERRADO` | Fecha o ciclo | Confirmação na tela |
| `ENCERRADO`, no prazo de reabertura | Responder | Solicitante | `ABERTO` | Começa o ciclo seguinte, com data nova | Confirmação na tela |
| `ENCERRADO`, depois do prazo | Fazer novo pedido sobre este | Solicitante | Novo chamado, ligado ao antigo | Ciclo 1 do novo | Recibo |

Os formulários mantêm as situações deles. A fila só lê.

### 4.5 Estados do parecer

*Transferir para quem está dando o parecer (`AUD-15`, `REV-15`).* Se o responsável ou a chefia transferir o pedido para a pessoa que está com o parecer aberto, o parecer passa a `CANCELADO` na mesma gravação, com evento no histórico. Assim ninguém dá parecer para si mesmo. O pedido que estava em `AGUARDANDO_AREA` por causa desse parecer volta a `ABERTO`. O que aguardava o solicitante continua aguardando. "Desfazer", nos oito segundos, devolve a pessoa, a situação e o parecer, que volta a ficar aberto. Em qualquer outra transferência, o parecer segue com o pedido (TRA-R07).

```mermaid
stateDiagram-v2
  [*] --> PEDIDO: responsável ou chefia pede
  PEDIDO --> DEVOLVIDO: parecer individual
  PEDIDO --> DEVOLVIDO: resposta direta, se autorizada
  PEDIDO --> DEVOLVIDO: devolve sem parecer
  PEDIDO --> CANCELADO: quem pediu cancela, conclui o pedido, transfere o pedido a quem daria o parecer, ou a pessoa perde a vigência
  CANCELADO --> PEDIDO: a transferência que o cancelou é desfeita em até oito segundos
  DEVOLVIDO --> [*]
  CANCELADO --> [*]
```

São estados do parecer, não do pedido. No chamado, vale o seguinte:

| Momento | Situação do chamado |
| --- | --- |
| Pede o parecer | `AGUARDANDO_AREA`. Se estava aguardando o solicitante, continua assim, com o prazo parado |
| Quem pediu complementa antes do parecer | Não muda. Entra a etiqueta "Complemento", e o parecer continua aberto |
| O servidor responde com o parecer ainda aberto | Volta a `AGUARDANDO_AREA` |
| O parecer é devolvido, o parecerista responde direto ou o servidor cancela | `ABERTO`. Se estava aguardando o solicitante, continua assim e ganha a etiqueta "Parecer recebido" |
| O pedido passa para quem daria o parecer | O parecer fica `CANCELADO` e o chamado vai a `ABERTO`. Se estava aguardando o solicitante, continua assim |

### 4.6 Estados da responsabilidade

```mermaid
flowchart LR
  N[Pedido novo] --> P{Destino configurado?}
  P -->|Direto, pessoa presente| F[Fila do servidor]
  P -->|Direto, pessoa afastada com cobertura| K[Fila de quem cobre]
  P -->|A chefia distribui, ou sem cobertura| S[Sem responsável, só a chefia vê]
  A[Pedido anterior ou diploma existente] --> S
  S -->|Chefia atribui| F
  F -->|Transfere| O[Fila de outro servidor]
  F -->|Devolve à chefia| S
  F -->|Chefia redistribui| O
  F -->|Perda de acesso| S
```

---

## 5. Prazos, espera, complemento e cobrança

### 5.1 Como o prazo é contado

| Regra | Texto |
| --- | --- |
| PRZ-R01 | Cada tipo de pedido usa um de três modos: "O do setor", "Próprio", com um número de dias úteis, ou "Segue o calendário da cerimônia", sem data prometida. O padrão geral é 10 dias úteis |
| PRZ-R02 | Todo chamado tem data. Quem pediu só pode aguardar se souber até quando. Se o assunto não tiver prazo próprio, vale o do setor; se o setor não tiver, vale o geral |
| PRZ-R03 | A contagem começa no dia útil seguinte ao da abertura. Sábado, domingo e dia cadastrado como sem expediente não contam |
| PRZ-R04 | Incluir ou retirar um dia sem expediente recalcula os prazos abertos, com registro do valor antigo. Não mexe em nova previsão informada pela equipe |
| PRZ-R05 | Mudar o prazo na configuração vale para os pedidos abertos a partir dali. Quem já recebeu uma data continua com ela |
| PRZ-R06 | Mudar de responsável, de setor ou de assunto não mexe no prazo em curso |
| PRZ-R07 | Em `AGUARDANDO_SOLICITANTE`, o sistema guarda quantos dias úteis faltavam. Na volta, a contagem recomeça no dia útil seguinte, com esse saldo. Se o prazo já tinha vencido, o pedido volta como vencido, e a equipe pode informar nova previsão. Enquanto a resposta não vem, não há botão de cobrar |
| PRZ-R08 | Aguardar outra área ou um parecer não para o relógio. Vencido o prazo, o pedido volta a "Para fazer" e conta como atrasado, mesmo sem o lembrete ter chegado |
| PRZ-R09 | A linha da fila mostra a idade do pedido. "Vence hoje" aparece no próprio dia. O vermelho, só depois de vencido |

**Medições que não se apagam.** Cada abertura ou reabertura inicia um ciclo, com início, primeira resposta, prazo e conclusão próprios. Cada pausa é uma linha com começo e fim. Reabrir cria o ciclo seguinte e mantém o anterior inteiro. Transferir não toca em ciclo nenhum. Num ciclo aberto, só o prazo pode mudar, por pausa ou por dia sem expediente, e o valor antigo fica registrado.

A primeira resposta também é medida, da abertura até a primeira mensagem escrita por alguém da equipe ou pelo parecerista. O recibo automático não conta. Ela serve ao relatório e não gera cobrança nem alerta.

**Exemplos conferidos.** Março de 2027, com a Sexta-feira Santa em 26/03 cadastrada como dia sem expediente.

| Caso | Conta | Data prometida |
| --- | --- | --- |
| Aberto em 02/03 (terça), 10 dias úteis | 3 a 5, 8 a 12, 15 e 16 | terça, 16/03 |
| Aberto em 02/03, 5 dias úteis | 3, 4, 5, 8 e 9 | terça, 09/03 |
| O primeiro caso, parado em 03/03 com saldo de 9 e retomado em 08/03 | 9 a 12, 15 a 19 | sexta, 19/03 |
| Aberto em 08/03 (segunda), 10 dias úteis | 9 a 12, 15 a 19 e 22 | segunda, 22/03 |
| Aberto em 08/03, 15 dias úteis | 9 a 12, 15 a 19, 22 a 25, 29 e 30 | terça, 30/03 |
| Aberto em 15/03 (segunda), 8 dias úteis, parado em 18/03 com saldo de 5 e retomado em 24/03 | 25, 29, 30 e 31 de março e 1º de abril | quinta, 01/04 |

### 5.2 Aguardar

| Regra | Texto |
| --- | --- |
| PRZ-R10 | Quem pediu vê, na primeira linha da tela, a situação e a data. O recibo leva a mesma data |
| PRZ-R11 | Dentro do prazo, a tela diz "É só aguardar" e que o aviso chega por e-mail. Não há botão de cobrar nem convite a perguntar pelo andamento. O que se oferece é acrescentar informação ou arquivo |
| PRZ-R12 | O WhatsApp e o balcão continuam, com o mesmo prazo. Perguntar por lá não faz o pedido andar mais rápido |

### 5.3 Complementar, sem limite artificial

| Regra | Texto |
| --- | --- |
| CMP-R01 | Enquanto o chamado estiver aberto, quem pediu pode acrescentar informação e arquivos quantas vezes precisar, sem intervalo mínimo e sem justificar |
| CMP-R02 | O complemento entra na conversa pública, marcado como "Complemento" para a equipe e "acrescentado" para quem pediu |
| CMP-R03 | Não muda a data, a situação, o responsável nem a posição na fila. Não é cobrança |
| CMP-R04 | Não manda e-mail à equipe. A fila mostra "Complemento", ou "3 complementos", até alguém abrir o pedido |
| CMP-R05 | Se chegar enquanto a equipe escreve, a resposta fica retida para a pessoa ler antes de enviar (CHA-R09) |
| CMP-R06 | Em "Precisamos de você", só existe o campo de resposta. O que a pessoa escrever ali é a resposta, e o prazo volta a contar |
| CMP-R07 | Se a informação nova exigir mais tempo, o servidor informa uma nova previsão (PRZ-R14). O sistema não muda a data sozinho |
| CMP-R08 | Os limites fixos são só os técnicos: 4.000 caracteres por mensagem, 10 MB por arquivo, três formatos e 5 arquivos em cada envio, com novo envio permitido em seguida. Não há teto de mensagens, de arquivos nem de volume por chamado |
| CMP-R09 | O controle de ritmo protege a infraestrutura e nunca recusa um pedido legítimo. Quando o mesmo pedido passa de 10 envios em uma hora ou de 200 MB em um dia, a tela mostra uma verificação contra robôs. Feita a verificação, o envio segue na hora, com o texto e os arquivos que já estavam ali, e a contagem recomeça. Se a verificação falhar ou estiver fora do ar, a pessoa espera no máximo dez minutos, com tudo guardado, e envia. Os dois números são ajustáveis no servidor, pelo uso medido (`REV-12`) |

### 5.4 Cobrar

| Regra | Texto |
| --- | --- |
| PRZ-R13 | Vencido o prazo, aparece "Cobrar resposta": um clique, sem texto. O pedido vai ao alto da fila do responsável, com a etiqueta "Cobrou", e conta como atrasado no cartão que a chefia vê. Nova cobrança só depois do intervalo configurado, que nasce em 5 dias úteis. A tela mostra a partir de quando |

O servidor recusa cobrança antes do vencimento, mesmo que alguém chame a operação por fora da tela.

### 5.5 Nova previsão

| Regra | Texto |
| --- | --- |
| PRZ-R14 | Se o caso vai demorar, o responsável informa uma nova data e uma frase para quem pediu. A data anterior não se apaga, e o atraso interno continua contado pela primeira. A cobrança passa a seguir a data nova. A data precisa ser um dia útil futuro. Se houver pausa depois, as duas contagens param e voltam juntas |

### 5.6 Reabrir e encerrar

| Regra | Texto |
| --- | --- |
| PRZ-R15 | Responder dentro do prazo de reabertura, que nasce em 10 dias corridos, reabre o chamado com o mesmo protocolo e o mesmo responsável. Se ele não estiver mais ativo, vai para "Sem responsável". Começa um ciclo novo, com o prazo vigente do assunto |
| PRZ-R16 | Depois desse prazo, o botão passa a ser "Fazer novo pedido sobre este". O novo nasce ligado ao antigo, e só a equipe vê a ligação |
| PRZ-R17 | O encerramento por falta de resposta nasce desligado. Se for ligado, há um lembrete em 5 dias úteis e o encerramento após mais 10, com aviso. Até lá, a equipe encerra à mão |
| PRZ-R18 | Pedido encerrado não é apagado |

### 5.7 Prazo nos formulários

- A data prometida e a cobrança chegam aos formulários na etapa 4, com o mesmo cálculo.
- Os textos fixos de "10 dias úteis" em abertura de habilitação e trancamento parcial passam a ler o prazo configurado, para o texto e a data nunca discordarem.
- Colação e diplomas nascem no modo "Segue o calendário da cerimônia": sem data prometida por pedido e sem cobrança.
- Até a etapa 4, a fila mostra só a idade do pedido de formulário.
- Pedido aberto antes de o prazo entrar no formulário não ganha data retroativa.

---

## 6. Encaminhamentos: transferir e pedir parecer

O botão "Encaminhar" está na linha da fila e dentro do pedido. Abre uma folha com duas escolhas.

| | Transferir | Pedir parecer |
| --- | --- | --- |
| Para quê | O pedido compete a outra pessoa | O caso depende da CG ou da opinião de alguém |
| De quem é o pedido depois | Da outra pessoa | De quem já era |
| O que muda | O responsável e, se preciso, o assunto | Nada no pedido. A outra pessoa recebe uma pendência |
| O que não muda | Protocolo, conversa, anexos, prazo e histórico | Responsável, protocolo, conversa, anexos, prazo e histórico |
| Quem pode receber | Servidor com edição no serviço | Parecerista em vigência, ou colega do setor |
| O que quem envia continua vendo | Nada, a partir da transferência | Tudo, como antes |
| Telas | `SRV-5.1` a `SRV-5.4` | `SRV-6.1` a `SRV-6.5` |

### 6.1 Transferir

| Regra | Texto |
| --- | --- |
| TRA-R01 | Transferir troca o responsável. Protocolo, conversa, anexos, prazo, data de abertura, ciclo e histórico ficam iguais |
| TRA-R02 | O assunto pode ser corrigido na mesma folha. As duas mudanças são gravadas juntas, ou nenhuma. Se ninguém tocar no campo, o assunto fica como está |
| TRA-R03 | O histórico interno guarda responsável e assunto, antes e depois, com autor e hora. Justificativa não é pedida. Recado é opcional |
| TRA-R04 | Só aparece como destino quem tem edição naquele serviço e naquele setor. Assunto de outro setor leva o pedido à entrada de lá (DIS-R08) |
| TRA-R05 | Quem transfere deixa de ver o pedido na mesma gravação, e a tela avisa |
| TRA-R06 | "Desfazer" aparece por oito segundos e devolve pessoa e assunto, e também o parecer que a transferência tenha cancelado (seção 4.5). O aviso que ainda não saiu é cancelado. Passado esse tempo, só quem recebeu ou a chefia devolvem |
| TRA-R07 | Parecer que estava aberto segue com o pedido e volta para quem for o responsável na hora. A exceção é a transferência para a própria pessoa que daria o parecer: ele é cancelado (seção 4.5) |
| TRA-R08 | Cada pedido de um lote guarda a própria movimentação, com o cargo de quem transferiu. Em lote não se troca assunto |
| TRA-R09 | O servidor vê só os nomes e as ausências. A chefia vê também quantas pendências cada pessoa tem |
| TRA-R10 | "Devolver à chefia" fica na mesma folha, para quando o servidor não sabe a quem compete |

### 6.2 Pedir parecer

| Regra | Texto |
| --- | --- |
| PAR-R01 | Pedir parecer não troca o responsável, não mexe no prazo e não para o relógio. A tela `SRV-6.1` exibe esse aviso explicitamente antes de enviar o pedido de parecer |
| PAR-R02 | Fica registrado quem pediu, a quem, a pergunta, o que foi liberado, até quando e se a resposta direta foi autorizada |
| PAR-R03 | A pergunta é opcional. Em branco, vai "Peço seu parecer sobre este pedido" |
| PAR-R04 | Um parecer aberto por vez em cada pedido. O histórico guarda todos |
| PAR-R05 | O parecer é interno e nunca vira resposta sozinho. "Usar na resposta" copia o texto para o campo, e o servidor revisa, envia e responde por ele |
| PAR-R06 | Resposta direta ao solicitante depende de duas autorizações: a pessoa foi habilitada no cadastro, e o servidor marcou a opção naquele pedido. Vale a mesma proteção contra mensagem nova no meio (CHA-R09). Só texto; documento sai pelo Serviço |
| PAR-R07 | Depois da resposta direta, o pedido volta ao responsável com "Parecerista respondeu". Quem conclui é ele |
| PAR-R08 | Cada manifestação guarda autor, função, condição (titular ou substituta), tipo e hora. A equipe lê nome e função. O solicitante lê só a função, com a frase "Manifestação individual, não é decisão da Comissão" |
| PAR-R09 | Parecer enviado não se edita nem se apaga. Para corrigir, pede-se outro |
| PAR-R10 | O prazo do parecer nasce em 5 dias úteis, configurável, ou no prazo do pedido, se for antes. Vencido, sai um lembrete só, e o pedido volta a "Para fazer" com "Parecer atrasado" |
| PAR-R11 | Cancelar o parecer, concluir o pedido ou desativar a pessoa encerra o acesso na hora. Concluir com parecer aberto pede uma confirmação |
| PAR-R12 | Colega também pode dar parecer, com a mesma regra: só vê o que foi liberado, e só enquanto o parecer está aberto. Aparece na aba "Pareceres" dele, sem contar como pedido dele. Não responde ao solicitante |
| PAR-R13 | Só pede parecer quem está com o pedido, ou a chefia. Se a chefia pedir sobre um pedido que está com um servidor, ele continua com o servidor, e o parecer volta para ele |
| PAR-R14 | O parecer é individual. Não aprova, não defere, não conclui e não registra decisão da Comissão, em nenhuma tela ou relatório |

"Aguardar outra área" continua existindo, para órgãos que não usam o portal. É um clique, com área opcional e lembrete editável, que nasce em 5 dias úteis.

### 6.3 O que quem dá parecer vê

| Informação | Vai junto? |
| --- | --- |
| Nome do solicitante, assunto, resumo e pergunta do servidor | sempre |
| Conversa pública | em assunto restrito começa **desmarcada**; em "Outro assunto" (ou texto livre sem classificação) exibe alerta curto para revisar antes de compartilhar; nos demais pode ser desmarcada (`AUD-15`) |
| Número USP | só se o servidor marcar |
| Cada arquivo do pedido | só se o servidor marcar. Os que ficaram de fora aparecem como quantidade, sem o nome |
| Notas internas, arquivos internos, contato, CPF e dados para localizar | nunca |
| Outros pedidos da mesma pessoa, filas, busca, carga da equipe e cadastro | nunca |

- Mensagem nova do solicitante aparece se a conversa foi liberada. Arquivo novo, só se o servidor liberar.
- O acesso existe enquanto o parecer está aberto. Depois de devolver, a pessoa vê a lista do que respondeu, com a pergunta e o próprio texto, sem a conversa e sem os arquivos.
- Se faltar informação, ela devolve dizendo o que falta, e o servidor pede de novo.

### 6.4 Cadastro de pareceristas

| Campo | Para quê |
| --- | --- |
| Pessoa | Sempre uma pessoa do cadastro, nunca um setor |
| Órgão | De uma lista configurável. O primeiro é a Comissão de Graduação |
| Condição | Titular, ou substituta de uma titular indicada pelo nome |
| Vigência | Início e fim, para acompanhar o mandato. Vence sozinha |
| Pode responder ao solicitante | Desligado ao cadastrar. Guarda quem autorizou e quando |

- A substituta só recebe pedidos novos enquanto a titular está afastada. Fora disso, não aparece na lista de quem pede parecer. O afastamento da titular é registrado pelo mestre, na tela "Cargos", com início e fim.
- O parecer que a titular já tinha continua com ela. Quem pediu pode cancelar e pedir de novo à substituta.
- Fim de vigência cancela o parecer aberto, que volta ao responsável com aviso. Ninguém precisa agir.

### 6.5 Parecer individual não é decisão da Comissão

| | Parecer individual | Decisão colegiada |
| --- | --- | --- |
| O que é | A opinião de uma pessoa cadastrada | A deliberação da Comissão |
| Quem registra | A própria pessoa | Só o Serviço, com a referência da reunião |
| O que a equipe lê | "Parecer individual", nome, função e "Interno, não é decisão da Comissão" | A definir |
| O que o solicitante lê, se houver resposta direta | "Parecerista da Comissão de Graduação. Manifestação individual, não é decisão da Comissão" | A definir |
| Efeito no pedido | Nenhum | A definir |
| Nesta versão | Etapa 2B | Tipo reservado e desligado (D-36) |

O sistema nunca converte um no outro. Não há botão, atalho nem texto pronto que transforme parecer em aprovação. Quando a decisão da Comissão existir fora do sistema, o servidor a cita na resposta com as próprias palavras.

---

## 7. Notificações

### 7.1 Quem recebe o quê

| Momento | Quem pediu | Equipe |
| --- | --- | --- |
| Chamado aberto | e-mail com protocolo e data | número no menu do responsável; se não houver, no da chefia |
| Pedido ganha responsável pela primeira vez | linha no pedido; um e-mail, só se ele nasceu sem responsável | na fila de quem recebeu |
| Transferência depois disso | conforme a configuração do setor (7.2) | na fila; e-mail só se a pessoa não agir em dez minutos |
| Resposta da equipe | e-mail | |
| Pergunta da equipe | e-mail "Precisamos de você" | |
| Resposta a uma pergunta | confirmação na tela | "Resposta nova" |
| Complemento | confirmação na tela | etiqueta, sem e-mail |
| Documento enviado | e-mail, sem o arquivo | |
| Nova previsão | e-mail com a data nova | |
| Prazo vencido | passa a poder cobrar, sem e-mail | alto da fila e cartão da chefia, sem e-mail |
| Cobrança | confirmação na tela | "Cobrou", no alto da fila |
| Parecer pedido | a situação muda no pedido, sem e-mail | e-mail a quem dá o parecer |
| Parecer vencido | nada | um lembrete a quem dá o parecer; "Parecer atrasado" na fila |
| Parecer devolvido | nada | "Parecer recebido" |
| Parecerista responde direto | e-mail, como em qualquer resposta | "Parecerista respondeu" |
| Substituição ou cobertura começa | | e-mail a quem substitui ou cobre |
| Pedido concluído | e-mail com o prazo de reabertura | |
| Pedido anterior ou diploma atribuído | nada | na fila de quem recebeu |
| Setor sem chefia em exercício | nada | aviso ao mestre, dentro do portal |
| Pedido em "Sem responsável" há mais de 1 dia útil | nada | número no cartão da chefia; resumo diário por e-mail, só se a chefia ligar (AVI-R13) |

### 7.2 Transferência: o que quem pediu fica sabendo

Uma configuração por setor, feita pela chefia:

| Opção | O que o solicitante vê |
| --- | --- |
| Não é informado | Nada muda para ele |
| **Vê no pedido** (padrão) | Uma linha: "Seu pedido passou para outra pessoa da equipe", com a data |
| Vê no pedido e recebe e-mail | A linha e um e-mail, com espera de dez minutos |

Não há caixa para marcar a cada encaminhamento. O histórico interno, com nome, origem, destino e hora, é sempre completo. Nome, e-mail, telefone e ausência de servidor não aparecem para o solicitante em nenhuma das opções.

### 7.3 Regras de envio

| Regra | Texto |
| --- | --- |
| AVI-R01 | A partir da etapa 2, todo e-mail que o portal manda ao aluno ou ao solicitante sai como `noreply@usp.br`, nunca como `gradip@usp.br`. O caminho é a opção `noReply` do Apps Script. O endereço alternativo da conta (*alias*) só entra se a USP o autorizar. As duas rotas de envio e os contratos que cada uma preserva estão na seção 15.1. O remetente **não é condição da Frente A**, e a rota de hoje continua funcionando até a troca ser provada (`N-06`, `REV-03`) |
| AVI-R02 | A troca alcança tudo o que manda e-mail ao aluno ou orienta a escrever para `gradip@usp.br` (`AUD-20`, `REV-17`). **Envio, em `worker/banco/`:** `trt-aviso.mjs`, `trp-aviso.mjs`, `exc-aviso.mjs`, `hab-aviso.mjs`, `modulos/mix.mjs`, `modulos/dip.mjs`, `modulos/dip/dip-documentos.mjs` (linhas 75 e 81), `modulos/busp.mjs` e `modulos/sol.mjs` (recibo comum e identificação rejeitada). **Texto partilhado:** `shared/intercambio-texto.mjs` (linha 8), em português e inglês. **Telas:** `src/modules/atendimento.js` (linha 7) e `src/modules/trancamento-total.js` (linha 24). A variável `RESPONDER_PARA_GRADUACAO` sai de todos os avisos ao aluno. Uma busca no código por `gradip@usp.br`, `RESPONDER_PARA` e "responda a este e-mail" fecha a lista antes da entrega |
| AVI-R03 | Nenhum texto, em português ou em inglês, pede resposta por e-mail. Os avisos que hoje dizem "responda a este e-mail" (`trp-aviso.mjs:21`, `exc-aviso.mjs:21`, `modulos/dip.mjs:47` e `modulos/busp.mjs:140`) passam a apontar para o pedido no portal. A única exceção é a tela de quem não consegue entrar, que precisa continuar mostrando um contato |
| AVI-R04 | O e-mail leva a pessoa ao próprio pedido, por um botão com **UUID** (`#/pedidos/<id>`), compatível inclusive com os 5 módulos que têm `prefixo_protocolo = NULL` (`AUD-10`). Se a sessão venceu, ela entra e cai no mesmo lugar |
| AVI-R05 | Onde a equipe escreve uma mensagem livre ao aluno, a tela lembra que ele não consegue responder por e-mail |
| AVI-R06 | Quem não consegue entrar no portal não fica sem saída. Pedido registrado em nome de externo não dispara aviso automático enquanto a pessoa não tiver acesso; a equipe responde pelo e-mail institucional, como hoje |
| AVI-R07 | O adaptador apaga sozinho, todo dia, as marcas `gradip_msg_*` das mensagens que o **banco confirma** como enviadas há mais de **35 dias**. A idade sozinha nunca basta. Marca de envio em curso, de resultado incerto ou desconhecida do banco não se apaga. Se não houver espaço para gravar a marca, o adaptador não pega tarefa nenhuma, e os e-mails esperam na fila sem falhar. O procedimento está na seção 15.1 (`AUD-11`, `REV-01`) |
| AVI-R08 | O e-mail diz que há novidade no pedido e traz o botão. Não leva texto da conversa, CPF, número USP nem anexo |
| AVI-R09 | Duas respostas seguidas em menos de dez minutos geram um aviso só. Concluir com resposta ou documento gera só o e-mail de conclusão |
| AVI-R10 | O aviso de que o pedido já está com a equipe espera dez minutos. Se a primeira resposta sair nesse intervalo, ou se a distribuição for desfeita, ele é cancelado. Nunca sai duas vezes no mesmo pedido |
| AVI-R11 | Quando o pedido muda de mãos, o aviso à equipe que ainda não saiu é cancelado **na mesma gravação da transferência**, com a rotina `cancelarTarefas`, que `int.mjs` já usa. Vale para transferir, devolver, redistribuir em lote, desfazer e cancelar parecer. Como segunda defesa, o lote que reserva as tarefas confere de novo se a pessoa ainda alcança o pedido, antes de pôr a tarefa em `EM_EXECUCAO`. A leitura `reservadas()`, que vem depois desse lote, não cancela nem troca destinatário, porque isso criaria falha ou envio incerto falsos. Resta uma janela de segundos: o aviso que o adaptador já reservou sai. Ele não leva texto nem nome do solicitante, e o botão abre "não encontrado" para quem perdeu o pedido (`AUD-11`, `REV-02`) |
| AVI-R12 | Quem pediu lê "Serviço de Graduação" no lugar do nome de quem atende |
| AVI-R13 | Não há e-mail de atraso por pedido para a equipe. A partir da **etapa 2**, que traz o calendário de dias úteis, a chefia pode ligar um **resumo diário** (desligado por padrão). Ele sai no máximo uma vez por dia útil, **somente quando houver pedido em "Sem responsável" parado há mais de 1 dia útil**, e leva só a contagem e o link (`N-07`, `REV-08`) |
| AVI-R14 | O aviso a colega e a quem dá parecer também sai como noreply. O aviso do BUSP à Contabilidade é a exceção: é um e-mail de trabalho e aceita resposta. **O CPF sai desse e-mail (`N-02`, `AUD-05`)** num PR pequeno e próprio, a **Frente B**, antes dos chamados. `BUSP.PEDIDO.ENVIAR` e `BUSP.ALUNO.CANCELAR` passam a levar protocolo, Nº USP e o link do Painel Financeiro, onde a Contabilidade lê o CPF com a própria sessão (`SEG-R03`). No mesmo PR, o endereço de resposta continua sendo o do aluno quando ele for da USP. Quando não for, passa a ser `gradip@usp.br`, porque o adaptador recusa em definitivo endereço de resposta fora de `usp.br` (`Nucleo.js:17,99`) e o aviso não sairia |

### 7.4 Textos dos e-mails

Todos terminam com: "Mensagem automática. Este endereço não recebe respostas." Se a etapa 2 começar antes de o remetente noreply estar provado, a frase vira "Mensagem automática. Para falar conosco, use o portal, e não este e-mail.", até a troca. Nos e-mails a quem pediu, segue-se: "Para falar com o Serviço, abra o seu pedido." (Nos e-mails bilíngues do **`MIX`**, preservam-se as duas línguas PT/EN via `shared/intercambio-texto.mjs`, equivalentes a *"This is an automated message. This address does not accept replies. To contact the office, open your request in the portal."* — `AUD-10`/`AUD-20`.) O remetente exibido é "GRADIP, Serviço de Graduação". Os trechos entre chaves são preenchidos pelo sistema.

| E-mail | Quando sai | Assunto e corpo | Botão | Captura |
| --- | --- | --- | --- | --- |
| Recibo<br>*para: solicitante* | Pedido aberto | **Recebemos o seu pedido {protocolo}**<br>O seu pedido foi recebido em {data de abertura}.<br>Resposta até {data}. Até lá, é só aguardar. Se faltou alguma informação ou arquivo, acrescente no próprio pedido, quantas vezes precisar. | Abrir o meu pedido | `SOL-1.7` |
| Pedido com a equipe<br>*para: solicitante* | Só se o pedido nasceu sem responsável | **O seu pedido {protocolo} já está com a equipe**<br>O seu pedido já está com uma pessoa do Serviço de Graduação.<br>A data da resposta continua a mesma: até {data}. | Abrir o meu pedido | na maquete |
| Precisamos de você<br>*para: solicitante* | A equipe perguntou algo | **Precisamos de você no pedido {protocolo}**<br>O Serviço de Graduação fez uma pergunta no seu pedido.<br>O prazo fica parado até a sua resposta. | Responder no portal | `SOL-3.1` |
| Resposta da equipe<br>*para: solicitante* | A equipe respondeu | **Há uma resposta no pedido {protocolo}**<br>O Serviço de Graduação respondeu ao seu pedido. | Ler a resposta | na maquete |
| Documento disponível<br>*para: solicitante* | A equipe enviou um documento | **Há um documento no pedido {protocolo}**<br>O documento está no portal. Por segurança, ele não vai anexado a este e-mail.<br>Para baixar, pode ser preciso entrar de novo. | Abrir o meu pedido | `EXT-2.3` |
| Nova previsão<br>*para: solicitante* | A equipe informou nova data | **Nova data para o pedido {protocolo}**<br>O seu pedido vai precisar de mais tempo. A nova data é {data nova}.<br>O motivo está no próprio pedido. | Abrir o meu pedido | na maquete |
| Pedido concluído<br>*para: solicitante* | Pedido encerrado | **O seu pedido {protocolo} foi concluído**<br>O Serviço de Graduação concluiu o seu pedido.<br>Se faltou algo, responda no próprio pedido até {data} e ele volta a abrir. | Ver o resultado | `SOL-5.1` |
| Código de acesso<br>*para: solicitante externo* | Entrada sem conta Google | **O seu código para entrar no portal**<br>Digite este código na tela em que você estava:<br>{código}<br>Ele vale por 15 minutos e só pode ser usado uma vez. Se você não pediu, ignore esta mensagem. | nenhum | `EXT-1.4` |
| Pedido transferido<br>*para: servidor* | Dez minutos depois, se a pessoa ainda não agiu | **Um pedido passou para você**<br>Há um pedido novo na sua fila, transferido por outra pessoa da equipe.<br>A data prometida ao solicitante não mudou. | Abrir a minha fila | na maquete |
| Parecer pedido<br>*para: parecerista* | Alguém pediu um parecer | **Há um pedido de parecer para você**<br>O Serviço de Graduação pediu o seu parecer individual.<br>Responda, se possível, até {data}. | Abrir o pedido de parecer | `PAR-1.1` |
| Parecer vencido<br>*para: parecerista* | Uma vez, no vencimento | **O prazo do parecer terminou**<br>O parecer pedido para até {data} ainda não foi enviado.<br>Este é o único lembrete. Se não puder responder, devolva o pedido sem parecer. | Abrir o pedido de parecer | na maquete |
| Substituição da chefia<br>*para: quem substitui* | Início da substituição | **Você substitui a chefia a partir de hoje**<br>De {início} a {fim}, você distribui os pedidos do setor.<br>O acesso termina sozinho no fim do período. | Abrir o painel | `SUB-1.2` |
| Cobertura de colega<br>*para: quem cobre* | Início do afastamento | **Você cobre um colega a partir de hoje**<br>De {início} a {fim}, os pedidos novos de {colega} entram na sua fila. | Abrir a minha fila | na maquete |
| Resumo da entrada do setor<br>*para: chefia, se ela ligar* | Uma vez por dia útil, se houver pedido parado há mais de 1 dia útil | **Há pedidos sem responsável**<br>{quantidade} pedidos do seu setor estão sem responsável há mais de um dia útil. | Abrir o painel | sem captura |

---

## 8. Anexos e documentos

### 8.1 Do solicitante para a equipe

- PDF, PNG ou JPEG, conferido pelo conteúdo e não pelo nome. Até 10 MB por arquivo e 5 por envio.
- Pode anexar ao abrir, ao responder, ao complementar e ao reabrir, sem teto por chamado (CMP-R08).
- Cada arquivo sobe sozinho, depois que o pedido já foi gravado. Se um falhar, a tela mostra qual e oferece "Tentar de novo".
- O envio usa um bilhete de dez minutos e uso único, como os formulários fazem hoje.

### 8.2 Da equipe para o solicitante

- **Todo arquivo da equipe nasce pessoal e protegido.** Trocar para "comum" (modelo, orientação) é uma escolha feita na hora, ou já vem do anexo de uma resposta pronta. Se a natureza não chegar ao servidor, ele trata como pessoal.
- Para quem tem cadastro, não há clique a mais. Para externo sem identidade conferida, o envio fica travado e a tela mostra "Conferir identidade".
- O e-mail avisa que há um documento. O arquivo nunca vai no e-mail nem por link do Drive.

```mermaid
flowchart TD
  A[Servidor anexa arquivo] --> B{Trocou para comum?}
  B -->|Sim| E[Envia com a mensagem]
  B -->|Não, é pessoal| C{Identidade conferida neste chamado?}
  C -->|Não| D[Bloqueia e oferece Conferir identidade]
  D --> F[gov.br, balcão ou procuração]
  F --> C
  C -->|Sim| E
  E --> G[E-mail avisa, sem anexo]
  G --> H[Solicitante entra no portal]
  H --> I{Sessão recente e titular?}
  I -->|Não| J[Pede para entrar de novo]
  J --> I
  I -->|Sim| K[Bilhete de uso único]
  K --> L[Abre ou baixa, com registro]
```

### 8.3 Onde ficam e como saem

- **Onde.** No Drive do Serviço, em pasta própria do chamado, separada das pastas de alunos, mesmo quando quem pede tem cadastro. A ligação fica em `cha_pastas` (seção 13.2). A tabela `doc_pastas_solicitacoes`, dos formulários, não serve: a chave dela aponta para `sol_solicitacoes`, e o chamado não está lá (`REV-04`). Se a identidade for ligada a um cadastro, a equipe pode mover o arquivo para a pasta da pessoa. O banco guarda só a referência.
- **Como.** Pelo portal, com bilhete de dois minutos e uso único (`DOC.LEITURA.USAR`). A cada emissão **e novamente no consumo do bilhete**, o servidor confere, nesta ordem: identidade (sessão válida e nível exigido pelo arquivo), alcance `ate` atualizado (Etapa 1B para formulários/diplomas, Etapa 2 para `CHA`), titularidade (o pedido é desta pessoa) e autorização (o arquivo está ligado a uma mensagem pública deste pedido e a conferência **não foi revogada**, Etapa 5).
- **Nova entrada.** Documento pessoal para externo pede entrada feita há no máximo 30 minutos, medida pelo campo **imutável `ace_sessoes.criada_em`** — **nunca** por `ultimo_uso_em`, que `tocarSessao` renova a cada 5 minutos (`AUD-09`).
- **Registro.** Quem enviou, quem abriu, quando e qual versão do arquivo. O conteúdo não vai para o log.

### 8.4 Quatro gavetas que não se misturam

| Gaveta | O que guarda | Quem lê |
| --- | --- | --- |
| Conversa pública | Mensagens e arquivos ligados a elas | Solicitante e quem alcança o pedido |
| Notas internas | Texto da equipe | Responsável e chefia, em operação própria |
| Pareceres | Pergunta, liberações e parecer | Responsável, chefia e quem deu aquele parecer |
| Arquivos internos | Documentos de trabalho da equipe | Responsável e chefia, em operação própria |

São registros diferentes. As operações do solicitante não têm caminho para as três últimas, e um teste lê o código dessas operações e falha se alguém criar esse caminho (S-19). Um arquivo interno não vira público: para enviá-lo, a equipe o anexa a uma mensagem.

O anexo em mensagem é uma exceção à regra atual de que o aluno só anexa pelo campo do formulário (DOC-R11). Vale só em chamados (D-17).

---

## 9. Identidade e acesso de quem está fora do cadastro

### 9.1 Três níveis de confiança

| Nível | Como se chega | O que permite |
| --- | --- | --- |
| 0. Visitante | Sem entrar | Ler serviços, regras e orientações |
| 1. Contato confirmado | Google, ou código por e-mail | Abrir "Outros assuntos", conversar, enviar arquivos, receber arquivos comuns |
| 2. Identidade conferida | Cadastro vigente, ou conferência feita por servidor naquele chamado | Receber documento pessoal |

Quem está no cadastro e entra com o e-mail da USP, ou com o alternativo que a equipe cadastrou, chega direto ao nível 2.

### 9.2 O reforço necessário antes de abrir a externos

O catálogo SQL (`migrations/*.sql`) declara **31 operações** `CONTA_INSTITUCIONAL` disponíveis a qualquer conta com sessão (**27 no catálogo runtime `montarCatalogo()`** — que totaliza 189 ops: 148 `PERFIL`, 27 `CONTA_INSTITUCIONAL`, 1 `PUBLICO`, 13 `SISTEMA` — mais **4 SQL-only**: `INS.SERVICOS.CONSULTAR`, `PES.PROPRIO.CONSULTAR`, `AUD.NAVEGACAO.REGISTRAR` e `SOL.PROPRIAS.CONSULTAR`; `AUD-20`). Hoje isso é seguro, porque só entra quem está no cadastro. Quase todos os envios de formulário conferem, além disso, se a pessoa é aluno ativo. A colação não confere, de propósito: aceita quem está com o cadastro em conferência e confia na porta de entrada (`worker/banco/col-modo.mjs`). Sem outro cuidado, um externo conseguiria protocolar colação.

1. A guarda que já autoriza toda operação passa a recusar conta sem cadastro, por padrão.
2. Uma tabela de referência lista as poucas operações liberadas a externos: as de chamado, o próprio encerramento de sessão e as de anexo do próprio chamado.
3. Um teste percorre o catálogo inteiro com uma conta externa e falha se aparecer operação liberada fora da lista.

### 9.3 Entrada com Google (etapa 5)

- Reaproveita o login atual, com o botão oficial e as mesmas verificações.
- Conta `@gmail.com` é aceita com o e-mail verificado pelo Google. Ela não traz a informação `hd`, e isso é o esperado, não um defeito.
- Conta de organização é aceita **somente quando o token trouxer `hd`**, que mostra que o domínio é gerido pelo Google. `email_verified: true` sem `hd` em domínio de organização **não** prova posse atual (`AUD-09`, `REV-19`).
- Conta Google criada com e-mail de outro provedor, sem `hd` e fora de `@gmail.com`, vai para o código. Até a etapa 6, a tela orienta essa pessoa a procurar o Serviço, que registra o pedido.
- A sessão de externo usa o portal `ALUNO`, porque `ace_sessoes.portal` só admite `ALUNO` e `EQUIPE`. "Externo" se decide pela identidade sem cadastro, e é essa conferência que aplica a sessão de 120 minutos. Quem tem cadastro continua com 720 (`REV-19`).
- Se o e-mail estiver no cadastro, a pessoa entra como hoje.

### 9.4 Entrada com código por e-mail (etapa 6)

- Nome, e-mail e uma verificação contra robôs.
- Código de seis números, válido por 15 minutos, cinco tentativas, uso único. Pedir outro invalida o anterior.
- O banco guarda só o resumo criptográfico do código. O texto do e-mail com o código é limpo depois do envio.
- A resposta da tela é sempre a mesma, exista ou não cadastro com aquele e-mail.
- Limites por e-mail, por origem e por dia. O limite diário geral protege a cota de envio dos recibos.
- O código recebe **prioridade maior** através de coluna própria `prioridade INTEGER NOT NULL DEFAULT 10` em `int_tarefas` (`ORDER BY prioridade, disponivel_em, id`, **sem** adulterar `disponivel_em` no passado — `AUD-03`), saindo no próximo lote de até 10 tarefas. O adaptador roda a cada minuto, então a espera pode chegar a cerca de dois minutos, e a tela avisa. Na tela `EXT-1.5`, o código usa **um único `<input type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="7">`** (aceitando colagem de `"417 902"`, Backspace e preenchimento automático do celular — `AUD-16`).
- Exige reconstruir a tabela de identidades, que hoje só admite Google. Oito tabelas apontam para ela, e serão mais quando `cha_chamados` existir. A lista é refeita na hora do ensaio. É o motivo de ser uma etapa própria.
- Entrar por código não abre formulários acadêmicos na primeira versão. Eles seguem com Google.
- Link mágico fica fora. Filtros de e-mail abrem links sozinhos e gastam o acesso antes da pessoa.

### 9.5 Conferência de identidade

Antes de tudo, a tela orienta ao sistema Alumni da USP, onde muitos conseguem o documento sozinhos. Se precisar do Serviço, há três caminhos:

| Caminho | Como funciona | Cuidado |
| --- | --- | --- |
| Requerimento assinado pelo gov.br | A pessoa preenche, assina e anexa (tipo `doc_tipo` dedicado, sujeito à `D-21`). O servidor confere em link seguro `https://validar.iti.gov.br` (`target="_blank" rel="noopener noreferrer"`) e confirma **três itens** em `SRV-11.2` (`AUD-19`) | Assinatura válida no ITI, mesmo protocolo e mesmo e-mail da conta. Sem isso, um requerimento verdadeiro de outra pessoa serviria. Os três itens começam desmarcados, só aparecem neste caminho, e o registro só é liberado com os três. O servidor recusa a conferência incompleta e guarda o que foi confirmado (`REV-14`) |
| Balcão | Documento com foto, conferido pelo servidor | Registra-se que foi conferido e por quem. Não se guarda cópia |
| Procuração | Para terceiro, com o documento do procurador | O documento sai para o procurador, com registro. Depende da regra do Serviço (D-16) |

O servidor compara nome e CPF da assinatura com o prontuário e registra método, data e autoria. A conferência vale para aquele chamado e pode ser revogada, o que fecha o acesso na hora.

**Não serve como prova:** saber o CPF, o número USP, a data de nascimento ou o nome da mãe; foto de documento enviada por mensagem; e-mail parecido com o nome.

A assinatura gov.br exige conta prata ou ouro, o que nem todo aposentado tem. Por isso o balcão continua existindo. O aceite dessa assinatura pela USP para esse fim precisa de confirmação institucional (D-15).

### 9.6 CPF e dados para localizar

- A abertura geral não pede CPF nem número USP.
- No assunto de documento de quem já se formou, aparece "Ajude a localizar o seu registro", com ano de conclusão, número USP e CPF, todos opcionais.
- O CPF fica em campo restrito, mascarado na tela, com leitura registrada. Não entra na busca, na lista, no e-mail nem no log. A limpeza após o encerramento é opcional e parametrizável pela decisão institucional `D-21`, registrando apenas o fato do expurgo (sem o valor).
- A Lei 14.534/2023 faz do CPF um identificador suficiente em cadastros públicos. Identificar é diferente de provar quem está do outro lado.

### 9.7 Titularidade do pedido

- Aberto no portal: titular é a conta que abriu, ou a pessoa do cadastro ligada a ela.
- Registrado pela equipe para alguém do cadastro: titular é essa pessoa.
- Registrado pela equipe para externo: não tem titular no portal até a pessoa entrar com o mesmo e-mail confirmado e a equipe aprovar a ligação.
- Quem digitou nunca é titular.

```mermaid
sequenceDiagram
  actor E as Ex-aluno
  participant P as Portal
  participant W as Servidor do portal
  participant G as Equipe
  E->>P: Escolhe documento de quem já se formou
  P-->>E: Mostra a orientação sobre o Alumni e pede um contato
  E->>W: Entra com Google ou com código por e-mail
  W-->>E: Contato confirmado, sem cadastro
  E->>W: Envia resumo, mensagem e arquivos
  W-->>E: Protocolo e data da resposta
  W->>G: Entra na fila configurada, com o selo Externo
  G->>E: Localizamos o seu registro. Confirme que é você
  E->>W: Anexa requerimento assinado pelo gov.br
  G->>G: Confere assinatura, nome, protocolo e e-mail
  G->>W: Registra identidade conferida neste chamado
  G->>E: Envia o histórico como documento pessoal
  E->>W: Entra de novo e baixa pelo portal
```

O externo nunca vê grade, contagem, formulários, dados do cadastro ou pedidos antigos.

---

## 10. Telas

As imagens estão no ZIP. Os códigos abaixo são os nomes dos arquivos, e o índice do pacote leva de um ao outro.

### 10.1 Mapa das telas

| Tela | Perfil | Endereço proposto | O que traz | Capturas principais |
| --- | --- | --- | --- | --- |
| Pedidos | Solicitante | `#/pedidos` | Serviços abertos, "Outros assuntos" e os pedidos já feitos | `SOL-1.1`, `SOL-9.1`, `EXT-1.1` |
| Outros assuntos | Solicitante | `#/pedidos/outros` | Escolha do assunto, orientação, resumo, mensagem e arquivo | `SOL-1.2` a `SOL-1.4`, `EXT-1.6` |
| O meu pedido | Solicitante | `#/pedidos/<id>` | Situação, data, conversa, arquivos e o que dá para fazer agora. Usa **UUID** (exibe `protocolo` onde existir: `COL`, `MIX`, `CHA`; nos 5 módulos com `prefixo_protocolo = NULL`, usa prefixo curto — `AUD-10`) | `SOL-2.1`, `SOL-3.2`, `SOL-4.1`, `SOL-5.2` |
| Entrada | Externo | `#/entrar` | Google ou código por e-mail | `EXT-1.3` a `EXT-1.5` |
| Minha fila | Servidor | `#/central` | "Para fazer", "Em espera", "Pareceres" e "Concluídos" | `SRV-1.1` a `SRV-1.3` |
| Conversa | Servidor e chefia | `#/central/<id>` | Fila à esquerda, conversa no meio, dados e ações à direita (roteamento por UUID) | `SRV-2.1` |
| Ficha do formulário | Servidor e chefia | a de hoje | O gerenciador atual, sem mudança | `SRV-4.1`, `REF-1.2` |
| Encaminhar | Servidor e chefia | janela | Transferir ou pedir parecer | `SRV-5.1`, `SRV-6.1` |
| Registrar | Servidor e chefia | janela | Dois campos | `SRV-8.1` |
| Painel do setor | Chefia e substituta | `#/central` | Cartões por pessoa e uma fila aberta | `CHE-1.1`, `SUB-1.3` |
| Afastamento e substituição | Chefia | janela | Quem, até quando e quem cobre | `CHE-4.1`, `CHE-5.1` |
| Configurações do setor | Chefia | `#/central/configuracoes` | Distribuição, prazos, assuntos, respostas prontas, dias sem expediente e avisos | `CHE-6.1`, `CHE-7.1`, `CHE-8.1` a `CHE-8.4` |
| Pedidos anteriores | Chefia | `#/central/anteriores` | Abertos antes da virada, concluídos e diplomas | `CHE-9.1`, `CHE-9.4`, `CHE-10.1` |
| Relatório | Chefia | `#/central/relatorio` | Recebidos, concluídos e prazos por tipo | `CHE-11.1` |
| Pareceres | Parecerista | `#/pareceres` | Só o que foi enviado à pessoa | `PAR-1.2`, `PAR-1.3` |
| Cargos | Mestre | `#/cargos` | Chefias, setor de cada serviço, pareceristas e autorizações | `MES-1.1`, `MES-2.1`, `MES-3.1`, `MES-4.1` |

Os endereços são proposta e seguem o padrão atual do portal. Os endereços antigos da Central de notificações continuam funcionando e levam à tela nova.

### 10.2 Princípios de cada tela

**Minha fila.** Abre em "Para fazer". Cada linha traz tipo, nome, resumo, idade e etiqueta. O atrasado fica no alto. Clicar em um chamado abre a conversa; clicar em um formulário abre a ficha de hoje. Não aparece nada de colega: nem pedido, nem quantidade, nem "Sem responsável".

**Conversa.** Os botões "Enviar", "Enviar e aguardar" e "Enviar e concluir" cobrem o caso comum em um clique. "Resposta ao solicitante" e "Nota interna" são abas separadas, com fundo, borda, ícone (`lock` para protegido/sigiloso; `sticky-note` para nota interna; `eye` para só consulta — `AUD-22`) e botão distintos. **Invariante obrigatória de segurança de UI (`AUD-02`):** cada aba mantém **buffer de rascunho estritamente isolado** por `(pedido_id, aba)` — e no parecerista por `(parecer_id, aba)` — sendo proibido compartilhar texto entre aba pública e privada; `Ctrl+Enter` dispara apenas a ação da aba ativa, também quando a conversa está aberta ao lado da fila. Quando uma mensagem nova retém o envio (`CHA-R09`), o botão exibe o rótulo explícito da ação (`"Enviar e concluir mesmo assim"`, etc.) mantendo opção de cancelar (`AUD-17`). Em `AGUARDANDO_AREA`, a tela oferece **"Retomar"** e botão **"Salvar"** para área/lembrete (`AUD-17`). Ao concluir, o próximo pedido abre sozinho.

**Rascunho e resposta retida (`REV-05`).** Valem na tela real como valem na maquete:

- Texto, anexo, natureza do anexo, aviso de resposta retida e ação retida são guardados juntos, por pedido e por aba. Nada disso passa de um pedido para outro, nem aparece para outra pessoa.
- Todo preenchimento passa pela mesma gravação: digitar, "Usar na resposta", "Respostas prontas", anexar, retirar o anexo e "Nova previsão". O que está escrito nunca some ao abrir ou fechar uma dessas opções. "Usar na resposta" e "Respostas prontas" entram depois do que já foi escrito, sem apagar.
- Todo arquivo novo da equipe começa como "Pessoal, protegido". A escolha feita para o arquivo anterior não vale para o seguinte.
- "Descartar" apaga o rascunho guardado, e não só o que está na tela. O texto não volta ao reabrir o pedido.
- A mensagem nova que reteve a resposta aparece na conversa. "Enviar mesmo assim" vale só para as mensagens já mostradas. Se chegar outra, a resposta fica retida de novo.

**Textos de tela.** Nenhuma tela mostra código de regra ou de decisão, nem nome de etapa do projeto (`REV-16`).

**Painel do setor.** Um cartão por pessoa, com pendências, atrasos e respostas novas. Os dois primeiros cartões são "Sem responsável" e "Comigo". Quem está fora aparece com a data de volta. O clique abre a fila daquela pessoa abaixo dos cartões e fecha a anterior. O servidor manda só os números dos cartões e a fila aberta.

**Configurações.** Uma tabela por aba, com a mudança feita na própria linha e um botão de salvar. Antes de salvar, a tela diz que vale para os pedidos novos. As capturas mostram um setor já configurado; sem configurar nada, todas as linhas trazem "A chefia distribui" e o prazo do setor.

**Pedidos anteriores.** Três abas: abertos, concluídos e diplomas. Toda atribuição passa por uma prévia com quantidade, destino, finalidade e efeito.

**O meu pedido.** A primeira linha é a situação e a data. Abaixo, só o que a pessoa pode fazer naquele momento. A palavra é sempre "pedido".

**Pareceres.** Uma lista curta e um formulário. Sem filas, busca, carga nem cadastro.

### 10.3 Interação por tipo de entrada

| Ação | Mouse | Teclado | Toque |
| --- | --- | --- | --- |
| Percorrer a fila | rolagem | Tab entra na fila; setas andam entre os pedidos | rolagem |
| Trocar de fila, na chefia | clique no cartão | Tab e Enter | toque |
| Abrir | clique | Enter | toque |
| Selecionar vários | caixa da linha, ou "Selecionar todos" | Espaço | caixa |
| Transferir | botão da linha; a chefia também pode arrastar até o cartão | E, setas e Enter | botão e folha inferior |
| Pedir parecer | botão | E, e Tab até a escolha | botão e folha inferior |
| Desfazer | botão no aviso | Tab até o aviso | botão no aviso |
| Enviar resposta | botão | Ctrl + Enter, na aba ativa, na janela ou ao lado da fila | botão |

Arrastar é um atalho, nunca o único caminho, como pede o critério 2.5.7 da WCAG 2.2. Atalhos de uma letra só funcionam com o foco na fila, nunca dentro de campo de texto. Todo botão de anexo com `<input type="file">` oculto exibe **anel de foco visível via `:focus-within` / `:has(.vh:focus-visible)` sem `tabindex="-1"` no `<label>`** (WCAG 2.4.7 — `AUD-16`). Instruções operacionais ficam em texto auxiliar (`text-muted`, contraste ≥ 4,5:1), nunca só em `placeholder` (3,87:1 — `AUD-22`). Todo aviso é lido por leitor de tela, e o foco vai para o próximo pedido depois de encaminhar.

### 10.4 Temas e contraste

As telas usam os tokens de cor que o portal já tem, nos temas claro e escuro. Atraso, espera e resposta nova sempre têm ícone e palavra, além da cor. Sem 3D, sem desfoque e sem animação decorativa. As transições curtas somem com a preferência "reduzir movimento".

O menor contraste de texto encontrado nas telas da maquete foi 4,71 no tema claro e 5,10 no escuro. O mínimo exigido é 4,5.

### 10.5 Estados de tela

| Estado | O que aparece | Captura |
| --- | --- | --- |
| Carregando | Contorno dos cartões e da fila, sem girar nada | `EST-1.1` |
| Vazio | "Tudo em dia" | `EST-1.2` |
| Sem conexão | O que já carregou continua visível, com a hora da última atualização. As ações ficam desligadas | `EST-1.3` |
| E-mail que não saiu | "O e-mail não saiu", com "Tentar de novo", dentro do próprio pedido | `EST-1.4` |
| Pedido que não existe ou não é da pessoa | "Não encontrado", com o mesmo texto nos dois casos | `EST-2.1` |
| Sessão vencida | Pede para entrar de novo e mantém o texto digitado | `EST-2.2` |
| Mensagem nova no meio da resposta | A mensagem nova aparece na conversa, a resposta fica retida e o texto continua ali | `SRV-10.1` |
| Pedido que mudou de mãos | "Este pedido passou para" e o nome do colega, com o texto preservado para copiar | `SRV-10.2` |
| Arquivo que não subiu | Nome do arquivo e "Tentar de novo". O pedido já foi gravado | `SOL-1.6` |
| Busca sem resultado | O termo buscado e "Limpar busca" | sem captura |
| Um serviço falhou ao carregar | Aviso naquele serviço. Os outros seguem utilizáveis | sem captura |
| Setor sem chefia | Aviso ao mestre em "Cargos", com quantos pedidos esperam | sem captura |

### 10.6 Computador modesto

- O painel busca os números dos cartões e trinta pedidos da fila aberta. O servidor comum busca só a própria fila.
- Atualiza a cada 60 segundos, apenas com a aba visível, e primeiro pergunta só se algo mudou.
- Se a pessoa está escrevendo, a atualização espera e mostra "Há novidades. Atualizar".

**O que a maquete mostrou.** Teste em laboratório, com dados fictícios: 8 pessoas e 147 pedidos abertos, repetido com 307.

| Verificação | Resultado |
| --- | --- |
| Chefia ao entrar, em 1366×768 | 9 cartões e 7 pedidos à vista |
| O mesmo com 625 px de altura, o que sobra numa janela comum | 9 cartões e 5 pedidos |
| Pedidos à vista em "Minha fila", nas duas alturas | 7 e 5 |
| Rolagem lateral em 1366×768, 1366×625, 1024×768, 390×844 e 320×640, nos dois temas | nenhuma, em 19 telas e 11 janelas |
| Fila inteira transferida em lote e desfeita | 23 pedidos, tudo ou nada |
| Complementos seguidos no mesmo pedido | 25 aceitos, sem mudar data, situação, responsável nem ordem |
| Atribuição de pedidos anteriores | não alterou data, decisão, autor nem origem |
| Processador seis vezes mais lento, painel da chefia com 307 pedidos | mediana de 56 ms, pior caso de 68 ms |
| O mesmo em configurações, pedidos anteriores e minha fila | medianas de 41, 54 e 55 ms; pior caso de 130 ms |

É medição da maquete, e não do computador do Serviço. **Metas para a etapa 1B, em máquina equivalente à do Serviço:** painel utilizável em até 2 segundos e nenhuma tarefa de tela acima de 200 ms.

---

## 11. Jornadas, passo a passo

Cada passo corresponde a uma tela do pacote de capturas, com o mesmo código. A coluna da direita aponta as regras e seções que aquela tela precisa cumprir. As jornadas do solicitante e do externo foram capturadas no celular, que é o uso mais comum; `SOL-9` mostra as mesmas telas no computador.

**Como o esforço foi contado.** Clique é cada clique ou toque. Escolher um arquivo na janela do computador conta como um. Digitar conta à parte. As contagens saíram de um roteiro automático na maquete.

### 11.1 Solicitante com cadastro

#### SOL-1. Abrir um pedido

Quem pede escolhe o assunto antes de escrever. Se houver formulário próprio, a tela o oferece. O protocolo só aparece depois da gravação.

**Parte de:** Página Pedidos. **Termina em:** Pedido com protocolo e data, na fila configurada. **Esforço:** 2 toques até a escolha do assunto, o texto e 1 para enviar.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SOL-1.1` | Página Pedidos, com "Outros assuntos" e os pedidos já feitos | seção 1.1 |
| `SOL-1.2` | Escolha do assunto, com a orientação antes de escrever | CHA-R04, CHA-R19 |
| `SOL-1.3` | Assunto que tem formulário próprio leva ao formulário | CHA-R05 |
| `SOL-1.4` | Preenchimento, com arquivo opcional | CHA-R01, seção 8.1 |
| `SOL-1.5` | Protocolo e data da resposta na mesma tela | CHA-R02, PRZ-R02, PRZ-R10 |
| `SOL-1.6` | Um arquivo não subiu: o pedido fica registrado e o envio pode ser repetido | CHA-R03 |
| `SOL-1.7` | E-mail de recibo, enviado por noreply@usp.br | AVI-R01, AVI-R03, AVI-R08 |

#### SOL-2. Aguardar e complementar

A tela pede para aguardar e mostra até quando. Se faltou algo, a pessoa acrescenta, quantas vezes precisar.

**Parte de:** Pedido aberto, dentro do prazo. **Termina em:** O mesmo pedido, com a informação acrescentada e a mesma data. **Esforço:** 3 toques e o texto.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SOL-2.1` | Pedido dentro do prazo: a tela pede para aguardar e mostra a data | PRZ-R10, PRZ-R11 |
| `SOL-2.2` | Acrescentar informação ou arquivo | CMP-R01, CMP-R08 |
| `SOL-2.3` | Complemento registrado; a data não muda | CMP-R02, CMP-R03 |
| `SOL-2.4` | Outro complemento, sem limite de quantidade | CMP-R01, CMP-R03 |

#### SOL-3. Responder a uma pergunta da equipe

Só aqui a equipe espera algo de quem pediu. O prazo fica parado até a resposta.

**Parte de:** E-mail "Precisamos de você". **Termina em:** Prazo retomado, com a nova data na tela. **Esforço:** 1 toque no e-mail, o texto e 1 para enviar.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SOL-3.1` | E-mail: precisamos de você | AVI-R04, AVI-R08 |
| `SOL-3.2` | Pedido com a pergunta e o prazo parado | PRZ-R07, CMP-R06 |
| `SOL-3.3` | Resposta enviada: o prazo volta a contar e a tela mostra a nova data | PRZ-R07, CHA-R10 |

#### SOL-4. Cobrar depois do prazo

A cobrança só existe depois do prazo e não pede texto.

**Parte de:** Pedido com o prazo vencido. **Termina em:** Cobrança registrada, ou nova data informada. **Esforço:** 2 toques.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SOL-4.1` | Prazo vencido: aparece "Cobrar resposta" | PRZ-R13 |
| `SOL-4.2` | Cobrança enviada; nova cobrança só depois do intervalo | PRZ-R13 |
| `SOL-4.3` | A equipe informou uma nova data, com o motivo | PRZ-R14 |

#### SOL-5. Receber o resultado e reabrir

O resultado fica no pedido. Se faltou algo, a pessoa responde ali e o pedido volta a abrir.

**Parte de:** E-mail "Pedido concluído". **Termina em:** Documento baixado, ou pedido reaberto. **Esforço:** 1 toque no e-mail e 1 para baixar; reabrir soma 2 e o texto.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SOL-5.1` | E-mail: pedido concluído | AVI-R08 |
| `SOL-5.2` | Pedido concluído, com o documento para baixar | CHA-R08, seção 8.3 |
| `SOL-5.3` | Responder para reabrir, dentro do prazo de reabertura | PRZ-R15 |
| `SOL-5.4` | Pedido reaberto, com nova data e o mesmo protocolo | PRZ-R15 |
| `SOL-5.5` | Depois do prazo de reabertura: novo pedido ligado ao anterior | PRZ-R16 |

#### SOL-6. Acompanhar uma consulta à Comissão de Graduação

Quem pede lê a função de quem deu o parecer, nunca o nome.

**Parte de:** Pedido em consulta. **Termina em:** Resposta lida, com a autoria clara. **Esforço:** 1 toque.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SOL-6.1` | Pedido em consulta a parecerista; a data continua a mesma | PAR-R01, seção 4.1 |
| `SOL-6.2` | Resposta direta do parecerista, identificada como manifestação individual | PAR-R06, PAR-R08, PAR-R14 |

#### SOL-7. Perguntar sobre um formulário já decidido

O formulário não reabre nem muda. A pergunta tem protocolo próprio.

**Parte de:** Formulário já decidido. **Termina em:** Chamado novo, ligado ao formulário. **Esforço:** 2 toques e o texto.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SOL-7.1` | Botão "Perguntar sobre este pedido" no pedido decidido | seção 3.7 |
| `SOL-7.2` | Pergunta ligada ao formulário; o resultado não muda | seção 3.7 |
| `SOL-7.3` | Recibo com protocolo próprio e data | PRZ-R10 |

#### SOL-8. Cancelar um pedido

A tela confirma antes de cancelar. Nada é apagado.

**Parte de:** Pedido aberto. **Termina em:** Pedido cancelado, ainda na lista. **Esforço:** 3 toques.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SOL-8.1` | Confirmação do cancelamento | seção 4.4 |
| `SOL-8.2` | Pedido cancelado, que continua na lista | PRZ-R18 |

#### SOL-9. As mesmas telas no computador

Referência de leitura no computador.

**Parte de:** As mesmas telas. **Termina em:** O mesmo resultado. **Esforço:** igual ao celular.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SOL-9.1` | Página Pedidos no computador | seção 1.1 |
| `SOL-9.2` | Escolha do assunto no computador | CHA-R04 |
| `SOL-9.3` | Pedido em andamento no computador | PRZ-R10, PRZ-R11 |

### 11.2 Solicitante externo

#### EXT-1. Entrar sem conta da USP e abrir o pedido

Ler as regras não exige entrada. A tela oferece o sistema Alumni antes de abrir o pedido.

**Parte de:** Página pública, sem entrar. **Termina em:** Pedido com protocolo, ligado ao contato confirmado. **Esforço:** 7 toques, com a entrada por código, e os textos.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `EXT-1.1` | Página pública: ler as regras não pede entrada | seção 9.1 |
| `EXT-1.2` | Orientação sobre o Alumni antes de abrir o pedido | seção 9.5 |
| `EXT-1.3` | Entrada com Google ou com código por e-mail | seção 9.3, seção 9.4 |
| `EXT-1.4` | E-mail com o código | seção 9.4 |
| `EXT-1.5` | Digitação do código | seção 9.4 |
| `EXT-1.6` | Pedido com dados opcionais para localizar o registro | seção 9.6 |
| `EXT-1.7` | Protocolo e data da resposta | CHA-R02, PRZ-R10 |

#### EXT-2. Comprovar a identidade e receber o documento

O documento só fica disponível depois da conferência, e a pessoa entra de novo se a última entrada foi há mais de 30 minutos.

**Parte de:** Pedido em que a equipe pede comprovação. **Termina em:** Documento pessoal baixado pelo titular. **Esforço:** 2 toques para enviar o requerimento e 2 para baixar.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `EXT-2.1` | A equipe pede a comprovação, pelo gov.br ou no balcão | seção 9.5, CHA-R11 |
| `EXT-2.2` | Requerimento assinado enviado | seção 9.5 |
| `EXT-2.3` | E-mail: há um documento no pedido, sem anexo | AVI-R08 |
| `EXT-2.4` | Documento pessoal no pedido | seção 8.2, CHA-R11 |
| `EXT-2.5` | Nova entrada antes de baixar, se a última foi há mais de 30 minutos | seção 8.3 |

### 11.3 Servidor

#### SRV-1. Ver a própria fila

O servidor vê só o que é dele. Aguardar não conta como pendência.

**Parte de:** Entrada no portal. **Termina em:** Fila à vista. **Esforço:** nenhum clique.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SRV-1.1` | Minha fila, em "Para fazer" | ESC-R01, ESC-R05, ATE-R01 |
| `SRV-1.2` | Em espera: aguardando o solicitante, outra área ou um parecer | ATE-R01, seção 4.1 |
| `SRV-1.3` | Concluídos pela própria pessoa | ESC-R08 |

#### SRV-1C. Ver a própria fila no celular

Os dados e as outras ações ficam recolhidos.

**Parte de:** Entrada no portal, no celular. **Termina em:** A mesma fila. **Esforço:** nenhum toque para ver, 1 para abrir.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SRV-1C.1` | A mesma fila no celular | ESC-R01 |
| `SRV-1C.2` | Conversa no celular | ESC-R04 |

#### SRV-2. Responder com documento e concluir

A resposta e a nota interna são abas separadas. O arquivo já nasce protegido.

**Parte de:** Minha fila. **Termina em:** Pedido concluído e o próximo aberto. **Esforço:** 4 cliques e o texto: abrir, anexar, escolher o arquivo, enviar e concluir.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SRV-2.1` | Conversa do pedido, com responsável e prazo ao lado | ATE-R07 |
| `SRV-2.2` | Resposta ao solicitante, separada da nota interna | CHA-R07 |
| `SRV-2.3` | Arquivo anexado, protegido por padrão | CHA-R18, seção 8.2 |
| `SRV-2.4` | Pedido concluído; o próximo da fila abre sozinho | seção 4.3, PRZ-R15 |

#### SRV-3. Perguntar e retomar

Perguntar para o relógio. Quando a pessoa responde, o pedido volta com o saldo.

**Parte de:** Conversa. **Termina em:** Pedido em espera e, depois, de volta à fila. **Esforço:** 2 cliques e o texto.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SRV-3.1` | Pergunta ao solicitante | seção 4.4 |
| `SRV-3.2` | O pedido vai para "Em espera" e o prazo para | PRZ-R07 |
| `SRV-3.3` | Resposta nova: o pedido volta para "Para fazer", com nova data | CHA-R10, PRZ-R07 |

#### SRV-4. Decidir um formulário

A ficha é a do gerenciador atual. A decisão gravada nela basta.

**Parte de:** Minha fila. **Termina em:** Formulário decidido e fora da fila. **Esforço:** 3 cliques, como hoje.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SRV-4.1` | Ficha do gerenciador atual, aberta pela Central | ATE-R12, seção 3.7 |
| `SRV-4.2` | Decisão gravada; o pedido sai da fila sozinho | ATE-R12 |

#### SRV-5. Transferir a um colega

Transferir preserva tudo e mostra só nomes e ausências.

**Parte de:** Minha fila ou conversa. **Termina em:** Pedido na fila de outra pessoa. **Esforço:** 2 cliques; trocar o assunto soma a escolha na lista.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SRV-5.1` | Encaminhar, na linha da fila: escolher a pessoa | TRA-R04, TRA-R09 |
| `SRV-5.2` | Trocar o assunto na mesma tela, se for o caso | TRA-R02 |
| `SRV-5.3` | Transferido, com "Desfazer" | TRA-R01, TRA-R05, TRA-R06 |
| `SRV-5.4` | Devolvido à chefia, quando não se sabe de quem é | TRA-R10, ATE-R02 |

#### SRV-6. Pedir parecer e concluir

O pedido continua com quem pediu o parecer. O texto do parecer vira rascunho, e não resposta.

**Parte de:** Minha fila ou conversa. **Termina em:** Pedido concluído com base no parecer. **Esforço:** 3 cliques para pedir a partir da fila; 3 para concluir.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SRV-6.1` | Pedido de parecer: para quem, o que perguntar e o que a pessoa verá | PAR-R02, PAR-R03, seção 6.3 |
| `SRV-6.2` | Parecer pedido; o pedido continua com quem pediu | PAR-R01, seção 4.5 |
| `SRV-6.3` | Parecer individual recebido, visível só para a equipe | PAR-R05, PAR-R08 |
| `SRV-6.4` | O parecer vira rascunho da resposta, para revisar | PAR-R05 |
| `SRV-6.5` | Resposta enviada pelo responsável e pedido concluído | PAR-R05, PAR-R14 |

#### SRV-7. Nota, outra área, nova previsão e outros desfechos

São as ações menos comuns, reunidas num menu para não poluir a tela.

**Parte de:** Conversa. **Termina em:** Pedido anotado, em espera, com nova data ou encerrado. **Esforço:** 1 ou 2 cliques em cada ação.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SRV-7.1` | Nota interna, em outra cor e com outro botão | CHA-R07 |
| `SRV-7.2` | Aguardando outra área, com lembrete; o prazo do solicitante continua | PRZ-R08, seção 6.2 |
| `SRV-7.3` | Nova previsão: data e frase para o solicitante | PRZ-R14 |
| `SRV-7.4` | Histórico interno, com a data anterior guardada | ATE-R06, PRZ-R14 |
| `SRV-7.5` | Concluir de outra forma: orientado, não atendido ou duplicado | seção 4.3, CHA-R13, CHA-R14 |

#### SRV-8. Registrar o que chegou por outro canal

Só para o que ficou pendente. O que se resolveu na hora não precisa entrar.

**Parte de:** Minha fila. **Termina em:** Pedido registrado e na própria fila. **Esforço:** 2 cliques e 2 campos.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SRV-8.1` | Registro com dois campos | CHA-R15, CHA-R17 |
| `SRV-8.2` | Pedido na própria fila, com o mesmo prazo dos demais | DIS-R07, PRZ-R02 |

#### SRV-9. Receber complemento e cobrança

O complemento avisa sem furar a fila. A cobrança sobe.

**Parte de:** Minha fila. **Termina em:** Complemento lido, ou cobrança atendida. **Esforço:** 1 clique para abrir.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SRV-9.1` | Dois complementos: etiqueta na fila, sem mudar data nem ordem | CMP-R03, CMP-R04 |
| `SRV-9.2` | Cobrança de pedido vencido: vai para o alto da fila | PRZ-R13 |

#### SRV-10. Quando algo muda enquanto se escreve

Nada sai por engano e nada se perde.

**Parte de:** Conversa, com texto digitado. **Termina em:** Texto preservado. **Esforço:** nenhum a mais.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SRV-10.1` | Chegou mensagem nova: ela aparece na conversa, a resposta fica retida e o texto continua ali | CHA-R09, CMP-R05 |
| `SRV-10.2` | O pedido mudou de responsável: nada é enviado e o texto pode ser copiado | ESC-R06, ATE-R04 |

#### SRV-11. Conferir a identidade e entregar documento a externo

Só quem tem a autorização, ou a chefia, confere identidade.

**Parte de:** Conversa com externo. **Termina em:** Documento liberado para o titular. **Esforço:** 3 cliques e a conferência.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SRV-11.1` | Documento pessoal não sai antes da conferência | CHA-R11 |
| `SRV-11.2` | Conferência pelo gov.br, com os três itens por confirmar. Balcão e procuração não mostram os itens | seção 9.5, seção 2.5 |
| `SRV-11.3` | Identidade conferida; o envio é liberado | seção 9.5, CHA-R11 |

#### SRV-12. Dar parecer a um colega

Vê só o que foi liberado, sem acesso à fila de quem pediu.

**Parte de:** Aba "Pareceres". **Termina em:** Parecer devolvido à colega. **Esforço:** 2 cliques e o texto.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SRV-12.1` | Parecer pedido por uma colega, sem acesso à fila dela | PAR-R12, seção 6.3 |
| `SRV-12.2` | Parecer devolvido; o pedido sai da lista | PAR-R12 |

#### SRV-13. Consultar um pedido antigo e um processo de diploma

Mostra o efeito das atribuições feitas pela chefia.

**Parte de:** Aba "Concluídos" e fila. **Termina em:** Pedido antigo lido, ou processo de diploma em andamento. **Esforço:** 2 cliques.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SRV-13.1` | Pedido antigo recebido só para consulta, com data de término | HIS-R05, HIS-R10 |
| `SRV-13.2` | Processo de diploma na fila de quem o recebeu | DPL-R01, DPL-R09 |

### 11.4 Chefia

#### CHE-1. Acompanhar o setor

Um cartão por pessoa e uma fila aberta por vez.

**Parte de:** Entrada no portal. **Termina em:** Situação do setor à vista. **Esforço:** nenhum clique; 1 para abrir uma fila.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `CHE-1.1` | Painel com uma fila aberta por vez e um cartão por pessoa | ESC-R01, seção 10.2 |
| `CHE-1.2` | Fila de uma pessoa, aberta com um clique | seção 10.2 |
| `CHE-1.3` | Só os atrasados daquela fila | PRZ-R09 |

#### CHE-1C. Acompanhar o setor no celular

Os cartões viram duas colunas e a fila ocupa a tela, com "Voltar".

**Parte de:** Entrada no portal, no celular. **Termina em:** O mesmo painel. **Esforço:** nenhum toque; 1 para abrir uma fila.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `CHE-1C.1` | Cartões no celular | seção 10.2 |
| `CHE-1C.2` | Fila aberta no celular | seção 10.2 |

#### CHE-2. Distribuir um pedido

A chefia vê quanto cada pessoa já tem.

**Parte de:** Painel, cartão "Sem responsável". **Termina em:** Pedido na fila de um servidor. **Esforço:** 2 cliques.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `CHE-2.1` | Sem responsável: só a chefia vê | ATE-R02, ESC-R09 |
| `CHE-2.2` | Escolher para quem vai, com a carga de cada pessoa | TRA-R09, ATE-R08 |
| `CHE-2.3` | Transferido, com "Desfazer" | TRA-R06, ATE-R06 |

#### CHE-3. Redistribuir em lote

Lote é tudo ou nada, e se desfaz do mesmo jeito.

**Parte de:** Fila de uma pessoa. **Termina em:** Vários pedidos na fila de outra. **Esforço:** 4 cliques, com 5 ou com 100 pedidos.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `CHE-3.1` | Fila inteira selecionada | DIS-R06 |
| `CHE-3.2` | Destino dos pedidos selecionados | TRA-R08 |
| `CHE-3.3` | Lote transferido de uma vez, com "Desfazer" | DIS-R06, TRA-R06 |

#### CHE-4. Registrar um afastamento

A chefia decide se a fila atual vai junto.

**Parte de:** Painel. **Termina em:** Afastamento em vigor, com cobertura. **Esforço:** 3 cliques e as escolhas.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `CHE-4.1` | Quem se afasta, até quando e quem cobre | DIS-R04 |
| `CHE-4.2` | Passar também os pedidos da fila atual, se quiser | DIS-R05 |
| `CHE-4.3` | Afastamento valendo: os pedidos novos vão para quem cobre | DIS-R02, ATE-R08 |

#### CHE-5. Programar quem substitui a chefia

Começa e termina sozinha.

**Parte de:** Painel. **Termina em:** Substituição programada. **Esforço:** 2 cliques e as escolhas.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `CHE-5.1` | A própria chefia indica quem a substitui, com início e fim | CAR-R04, CAR-R07 |
| `CHE-5.2` | Substituição programada; começa e termina sozinha | CAR-R05 |

#### CHE-6. Configurar a distribuição

Quem não quer escolher deixa "A chefia distribui".

**Parte de:** Configurações, "Distribuição". **Termina em:** Destino novo, valendo para os próximos pedidos. **Esforço:** a escolha e 1 clique.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `CHE-6.1` | Para quem vai cada tipo de pedido | DIS-R01 |
| `CHE-6.2` | Mudança feita na linha, ainda não salva | CFG-R08 |
| `CHE-6.3` | Salvo; vale para os próximos pedidos | CFG-R03, CFG-R04, DIS-R03 |

#### CHE-7. Configurar os prazos

O prazo pode ser o do setor, um próprio ou o calendário da cerimônia.

**Parte de:** Configurações, "Prazos". **Termina em:** Prazo novo, valendo para os próximos pedidos. **Esforço:** a escolha e 1 clique.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `CHE-7.1` | Prazo do setor, prazos próprios e calendário da cerimônia | PRZ-R01, PRZ-R02 |
| `CHE-7.2` | Prazo próprio para um formulário | PRZ-R01 |
| `CHE-7.3` | Salvo; quem já recebeu uma data continua com ela | PRZ-R05, CFG-R04 |

#### CHE-8. Demais configurações do setor

Assuntos, respostas prontas, dias sem expediente e aviso de transferência.

**Parte de:** Configurações, demais abas. **Termina em:** Setor configurado. **Esforço:** 1 clique em cada aba.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `CHE-8.1` | Assuntos: nome, orientação e quem pode abrir | CHA-R19, seção 12.2 |
| `CHE-8.2` | Respostas prontas | seção 12.2 |
| `CHE-8.3` | Dias sem expediente, usados na conta do prazo. A chefia consulta, e o mestre edita | PRZ-R03, PRZ-R04, `N-05` |
| `CHE-8.4` | O que o solicitante vê quando o pedido muda de mãos, e o resumo diário da chefia | seção 7.2, AVI-R13 |

#### CHE-9. Atribuir pedidos anteriores à Central

Nada vem atribuído. A tela mostra a prévia e permite voltar atrás.

**Parte de:** Pedidos anteriores. **Termina em:** Pedidos antigos com quem a chefia escolheu. **Esforço:** 2 cliques por grupo de abertos; 3 e as escolhas para concluídos.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `CHE-9.1` | Abertos antes da virada, por formulário, sem nada atribuído | HIS-R01, HIS-R03 |
| `CHE-9.2` | Conferência antes de atribuir | HIS-R03, HIS-R06 |
| `CHE-9.3` | Grupo atribuído, com "Desfazer" | HIS-R03, HIS-R08 |
| `CHE-9.4` | Concluídos e importados: quem decidiu não vira responsável | HIS-R01, HIS-R04, HIS-R13 |
| `CHE-9.5` | Só consultar, até uma data, ou cuidar daqui em diante | HIS-R05, HIS-R12 |
| `CHE-9.6` | Atribuição feita, que pode ser retirada a qualquer momento | HIS-R07, HIS-R10 |

#### CHE-10. Atribuir processos de diploma

Etapas, datas e documentos ficam iguais.

**Parte de:** Pedidos anteriores, "Diplomas". **Termina em:** Processos com responsável próprio. **Esforço:** 4 cliques por colação.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `CHE-10.1` | Diplomas por colação, com o que está em andamento e o que já foi expedido | DPL-R01, DPL-R03 |
| `CHE-10.2` | Processos de uma colação, com a etapa de cada um | DPL-R03, DPL-R07 |
| `CHE-10.3` | Destino, com a sugestão só como informação | DPL-R04, DPL-R06 |
| `CHE-10.4` | Processos atribuídos; etapas e datas não mudam | DPL-R05, DPL-R07 |

#### CHE-11. Consultar o relatório do setor

Sem comparação entre pessoas.

**Parte de:** Painel. **Termina em:** Números do setor à vista. **Esforço:** 1 clique.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `CHE-11.1` | Recebidos, concluídos e prazos por tipo, sem números por pessoa | seção 14.6 |

### 11.5 Substituta

#### SUB-1. Substituir a chefia por um período

Ninguém precisa ligar nem desligar o acesso.

**Parte de:** Fila própria, antes do período. **Termina em:** Painel do setor durante o período e, depois, só a fila própria. **Esforço:** nenhum clique para começar ou terminar.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `SUB-1.1` | Antes do início: aviso, e só a própria fila | CAR-R04 |
| `SUB-1.2` | E-mail no primeiro dia da substituição | seção 7.1 |
| `SUB-1.3` | Durante: painel do setor, com a faixa que informa até quando | CAR-R05 |
| `SUB-1.4` | O ato fica registrado como feito em substituição à chefia | CAR-R06 |
| `SUB-1.5` | Depois do fim: volta a ver só a própria fila | CAR-R05, ESC-R06 |

### 11.6 Parecerista

#### PAR-1. Dar parecer individual

A pessoa vê a pergunta e só o que foi liberado.

**Parte de:** E-mail de parecer pedido. **Termina em:** Parecer devolvido e acesso encerrado. **Esforço:** 2 cliques e o texto.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `PAR-1.1` | E-mail: há um pedido de parecer | AVI-R14 |
| `PAR-1.2` | Só os pedidos enviados a esta pessoa, só com o que foi liberado | seção 6.3, ESC-R01 |
| `PAR-1.3` | Parecer individual, que volta só para a equipe | PAR-R08, PAR-R14 |
| `PAR-1.4` | Devolvido; o acesso ao pedido termina | seção 6.3, PAR-R09 |

#### PAR-2. Responder ao solicitante

Sai como manifestação individual, com a função e sem o nome.

**Parte de:** Parecer aberto, com as duas autorizações. **Termina em:** Resposta enviada e pedido de volta ao Serviço. **Esforço:** 3 cliques, contando o do e-mail, e o texto.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `PAR-2.1` | Resposta direta, só com as duas autorizações | PAR-R06, PAR-R08 |
| `PAR-2.2` | Resposta enviada; o pedido volta ao Serviço | PAR-R07 |

#### PAR-3. Devolver sem parecer

Quem pediu decide o próximo passo.

**Parte de:** Parecer aberto. **Termina em:** Pedido devolvido com o que falta. **Esforço:** 2 cliques.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `PAR-3.1` | Devolver pedindo o que falta | seção 6.3, seção 4.5 |
| `PAR-3.2` | Devolvido sem parecer; quem pediu decide o próximo passo | seção 4.5, PAR-R04 |

#### PAR-4. Dar parecer no celular

Para quem responde fora do computador.

**Parte de:** Parecer aberto, no celular. **Termina em:** O mesmo resultado. **Esforço:** os mesmos toques.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `PAR-4.1` | Lista no celular | seção 6.3 |
| `PAR-4.2` | Parecer no celular | PAR-R08 |

#### PAR-5. Rever o que devolveu

Sem a conversa e sem os arquivos.

**Parte de:** Lista de devolvidos. **Termina em:** Pergunta e resposta relidas. **Esforço:** 1 clique.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `PAR-5.1` | Só a pergunta e a própria resposta, sem a conversa | seção 6.3, PAR-R09 |

### 11.7 Mestre

#### MES-1. Definir as chefias

O acesso vale a partir da data de início.

**Parte de:** Cargos, "Chefias". **Termina em:** Chefia com vigência. **Esforço:** 2 cliques e as escolhas.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `MES-1.1` | Um cargo por setor, com vigência e substituição | CAR-R01, CAR-R10 |
| `MES-1.2` | Indicar a chefia de um setor, com o nome do cargo e o substituto | CAR-R03, CAR-R08 |
| `MES-1.3` | Chefia salva; o acesso já vale | CAR-R02 |

#### MES-2. Definir o setor de cada serviço

Vale para os pedidos novos. A chefia nova passa a ver os abertos.

**Parte de:** Cargos, "Setor de cada serviço". **Termina em:** Serviço ligado a outro setor. **Esforço:** 2 cliques e a escolha.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `MES-2.1` | Qual setor atende cada tipo de pedido | seção 12.1 |
| `MES-2.2` | Trocar o setor de um serviço | seção 12.1, CFG-R04 |

#### MES-3. Cadastrar pareceristas

Uma pessoa por vez, titular ou substituta.

**Parte de:** Cargos, "Pareceristas". **Termina em:** Parecerista com vigência. **Esforço:** 3 cliques e as escolhas.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `MES-3.1` | Pareceristas, um a um, por órgão | seção 6.4 |
| `MES-3.2` | Titular ou substituta, com vigência e autorização para responder | seção 6.4, PAR-R06 |
| `MES-3.3` | Parecerista cadastrada | CAR-R09 |

#### MES-4. Dar autorizações pontuais

São duas: conferir identidade e responder pelo parecer.

**Parte de:** Cargos, "Autorizações". **Termina em:** Autorização dada a uma pessoa. **Esforço:** 2 cliques e a escolha.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `MES-4.1` | Quem pode conferir a identidade de externos | seção 2.5 |
| `MES-4.2` | Dar a autorização a mais uma pessoa | seção 2.5, CAR-R09 |

#### MES-5. Abrir o pedido de outra pessoa

O acesso é possível e fica escrito.

**Parte de:** Endereço de um pedido que não está com o mestre. **Termina em:** Pedido aberto, com registro. **Esforço:** nenhum a mais.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `MES-5.1` | Acesso do mestre com aviso e registro | ESC-R01, ESC-R10 |
| `MES-5.2` | O acesso aparece no histórico interno | ESC-R10 |

### 11.8 Estados gerais

#### EST-1. Estados que valem para todas as telas

Valem para todas as telas da equipe.

**Parte de:** Qualquer tela da equipe.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `EST-1.1` | Carregando | seção 10.5 |
| `EST-1.2` | Nada a fazer | seção 10.5 |
| `EST-1.3` | Sem conexão, com o horário do que está na tela | seção 10.5 |
| `EST-1.4` | O e-mail não saiu: a resposta está no portal e o aviso pode ser repetido | seção 10.5, seção 13.6 |

#### EST-2. Estados do portal de quem pede

Valem para todas as telas de quem pede.

**Parte de:** Qualquer tela de quem pede.

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `EST-2.1` | Pedido não encontrado, sem dizer se ele existe | ESC-R01, seção 9.7 |
| `EST-2.2` | Entrada expirada | seção 10.5 |

### 11.9 Portal atual, para comparação

Duas telas do portal que existe hoje, capturadas com o código da base conferida, banco local e dados fictícios. Servem para mostrar o ponto de partida e a ficha que continua igual.

#### REF-1. O que existe hoje

| Captura | Etapa | Regras e seções |
| --- | --- | --- |
| `REF-1.1` | Central de notificações de hoje, com os pedidos de todos juntos | seção 1.4 |
| `REF-1.2` | Ficha do gerenciador de Habilitação, que a Central nova abre sem mudar | seção 3.7, ATE-R12 |

### 11.10 Percursos completos, de um perfil a outro

Os percursos juntam as jornadas na ordem em que acontecem na vida real. Servem de roteiro para a homologação.

| Percurso | Ordem das telas |
| --- | --- |
| A. Dúvida com documento, resolvida no prazo | `SOL-1.1` a `SOL-1.5`, `SOL-1.7`, `CHE-2.1` a `CHE-2.3`, `SRV-1.1`, `SRV-2.1` a `SRV-2.4`, `SOL-5.1`, `SOL-5.2` |
| B. Faltou informação | `SOL-2.1` a `SOL-2.4`, `SRV-9.1`, `SRV-3.1`, `SRV-3.2`, `SOL-3.1` a `SOL-3.3`, `SRV-3.3` |
| C. Prazo vencido | `SOL-4.1`, `SOL-4.2`, `SRV-9.2`, `SRV-7.3`, `SRV-7.4`, `SOL-4.3` |
| D. O pedido era de outra pessoa | `SRV-2.1`, `SRV-5.1` a `SRV-5.3`; se ninguém souber de quem é, `SRV-5.4` e `CHE-2.1` |
| E. Caso que depende da Comissão de Graduação | `SRV-6.1`, `SRV-6.2`, `SOL-6.1`, `PAR-1.1` a `PAR-1.4`, `SRV-6.3` a `SRV-6.5`; com resposta direta, `PAR-2.1`, `PAR-2.2` e `SOL-6.2` |
| F. Ex-aluno sem conta da USP pede documento | `EXT-1.1` a `EXT-1.7`, `SRV-11.1`, `EXT-2.1`, `EXT-2.2`, `SRV-11.2`, `SRV-11.3`, `EXT-2.3` a `EXT-2.5` |
| G. Formulário, da decisão à dúvida | `SRV-4.1`, `SRV-4.2`, `SOL-7.1` a `SOL-7.3` |
| H. Férias de um servidor | `CHE-4.1` a `CHE-4.3`; se a chefia preferir dividir, `CHE-3.1` a `CHE-3.3` |
| I. Férias da chefia | `CHE-5.1`, `CHE-5.2`, `SUB-1.1` a `SUB-1.5` |
| J. Preparação do setor | `MES-1.1` a `MES-1.3`, `MES-2.1`, `MES-2.2`, `CHE-6.1` a `CHE-6.3`, `CHE-7.1` a `CHE-7.3`, `CHE-8.1` a `CHE-8.4`, `MES-3.1` a `MES-3.3`, `MES-4.1`, `MES-4.2` |
| K. Virada, com pedidos que já existiam | `CHE-9.1` a `CHE-9.6`, `CHE-10.1` a `CHE-10.4`, `SRV-13.1`, `SRV-13.2` |
| L. Pedido que chegou pelo WhatsApp ou balcão | `SRV-8.1`, `SRV-8.2` |

O percurso C mostra a data nova duas vezes, uma em cada perfil, com exemplos independentes. Protocolos e datas podem variar entre as telas de um percurso, porque cada jornada foi capturada em separado.

### 11.11 Comparação com a operação atual

A conclusão de formulário no portal de hoje foi medida no código atual, com banco local e dados fictícios. As jornadas novas foram medidas na maquete. Os passos do e-mail são contagem do caminho comum, sem observação da equipe trabalhando.

| Jornada | Hoje | Proposta | Limite para aprovar |
| --- | --- | --- | :-: |
| J1. Ver o que está pendente ao entrar | Formulários: 0 cliques, mas com os pedidos de todos misturados. O resto: abrir a caixa de e-mail e ler | 0 cliques. O servidor vê a fila dele; a chefia, os números do setor | 0 |
| J2. Transferir a um colega | E-mail: 4 passos. Formulário: não há como | 2 cliques, sem abrir o pedido | 2 |
| J3. Responder com um documento e concluir | E-mail: 5 cliques e o texto | 4 cliques e o texto. Com resposta pronta, 2 a mais no lugar de digitar | 4, ou 6 com texto pronto |
| J4. Concluir um formulário | 3 cliques e 1 para fechar a ficha | 3 cliques | 3 |
| J5. O solicitante acompanha, responde ou cobra | Procurar a conversa, escrever perguntando e esperar; ou telefonar | Acompanhar: 1 toque no aviso. Responder com arquivo: 4. Cobrar, com o prazo vencido: 2 | 4 |
| J6. Corrigir o assunto e transferir | E-mail: 4 passos, e o colega recebe a conversa sem prazo nem histórico | 4 cliques | 4 |
| J7. Pedir parecer e concluir com ele | E-mail: cerca de 9 passos e os textos | 3 cliques para pedir e 3 para concluir, mais os textos | 3 e 3 |
| J8. Dar o parecer | E-mail: 3 passos e o texto | 2 cliques e o texto. Resposta direta: 3 | 2, ou 3 |
| J9. Distribuir um pedido sem responsável | Encaminhar o e-mail, 4 passos | 2 cliques | 2 |
| J10. Redistribuir a fila de quem saiu | Reencaminhar e-mail por e-mail | 4 cliques para a fila inteira | 4 |
| J11. Registrar afastamento com cobertura e a fila junto | Combinar com a equipe e lembrar dos pedidos parados | 3 cliques e as escolhas | 3 |
| J12. Acrescentar uma informação ao próprio pedido | Outro e-mail, que vira outra conversa | 3 toques e o texto | 3 |

**Onde o sistema dá mais trabalho que o e-mail**

| Situação | Trabalho a mais | O que se ganha | Como ficou limitado |
| --- | --- | --- | --- |
| Registrar pedido vindo do WhatsApp, telefone ou balcão | 2 cliques e 2 campos | Não se perde, e outra pessoa pode continuar | Só quando exige acompanhamento |
| Enviar documento pessoal a externo | 1 conferência por pedido | Histórico não vai para a pessoa errada | Só para quem não tem cadastro, e só documento pessoal |
| Colocar em espera | 1 clique | O pedido não some da memória | Opcional |
| Quem dá parecer entrar no portal, se a sessão venceu | 1 entrada com o Google | Só ele vê, e o parecer fica com autor e data | O aviso abre direto no pedido. Parecer recebido por e-mail pode ser guardado como nota interna |
| A chefia distribuir pedido por pedido | 2 cliques cada | Controle total | Deixa de existir para o tipo que tiver destino direto |
| Atribuir os pedidos anteriores | Uma vez, na virada | Nenhum pedido antigo aparece para a pessoa errada | Por formulário inteiro, e só o que a chefia quiser |

Quem achar que não compensa pode continuar pelo caminho de hoje. As exceções são a conferência antes de entregar documento pessoal a externo e as filas separadas.

---

## 12. Configurações

### 12.1 O que o mestre configura, na tela "Cargos"

| Parâmetro | Valores | Valor inicial | Efeito da mudança | Captura |
| --- | --- | --- | --- | --- |
| Setores | Lista de setores já cadastrada no portal | A atual | Um setor novo passa a poder ter chefia e serviços | `MES-1.1` |
| Chefia de cada setor | Pessoa, nome exibido do cargo, início, fim opcional | Vazio. O mestre distribui até haver chefia | Vale na operação seguinte | `MES-1.2` |
| Quem substitui | Pessoa do setor, início e fim | Vazio | Começa e termina sozinho | `MES-1.2`, `CHE-5.1` |
| Setor de cada serviço | Um setor por formulário, por diplomas e por assunto | Serviço de Graduação para todos; Contabilidade na etapa dela do BUSP | Vale para os pedidos novos. Os abertos ficam com quem estão, e a chefia do setor novo passa a vê-los | `MES-2.1`, `MES-2.2` |
| Órgãos que dão parecer | Lista | Comissão de Graduação | Permite cadastrar pareceristas daquele órgão | `MES-3.2` |
| Pareceristas | Pessoa, órgão, titular ou substituta, início, fim, pode responder ao solicitante, afastamento com início e fim | Nenhum | Seção 6.4 | `MES-3.1` a `MES-3.3` |
| Autorização para conferir identidade | Pessoa, início, fim | Só pelo cargo de chefia | Vale na operação seguinte | `MES-4.1`, `MES-4.2` |
| Pedidos abertos ao mesmo tempo por externo | Número | 3 | Só afeta pedidos novos. Complemento não conta. No limite, a tela oferece complementar um dos abertos | sem captura |
| Dias sem expediente | Data e descrição, um calendário para todos os setores | Feriados do ano, conferidos pelo mestre antes da etapa 2 | Recalcula os prazos abertos de todos os setores (PRZ-R04, `N-05`) | sem captura própria. É a tabela de `CHE-8.3`, com os campos para incluir e retirar |

### 12.2 O que a chefia configura, no próprio setor

| Parâmetro | Valores | Valor inicial | Efeito da mudança | Captura |
| --- | --- | --- | --- | --- |
| Destino de cada serviço (`TRT`, `TRP`, `EXC`, `HAB`, `COL`, `BUSP`, **`MIX_INC`**, **`MIX_EXC`**, `DIP`, `SOL.IDENTIFICACAO`) e de cada assunto | "A chefia distribui" ou uma pessoa | "A chefia distribui" para todos | Próximos pedidos | `CHE-6.1` a `CHE-6.3` |
| Prazo do setor | Dias úteis | 10 | Próximos pedidos | `CHE-7.1` |
| Prazo de cada tipo | "O do setor", "Próprio" ou, em colação e diplomas, "Segue o calendário da cerimônia" | "O do setor"; calendário em colação e diplomas | Próximos pedidos | `CHE-7.2`, `CHE-7.3` |
| Intervalo entre cobranças | Dias úteis | 5 | Próximas cobranças | `CHE-7.1` |
| Prazo para reabrir | Dias corridos | 10 | Pedidos concluídos depois da mudança | `CHE-7.1` |
| Prazo do parecer | Dias úteis | 5 | Próximos pareceres. Cada pedido de parecer pode ter outro | `CHE-7.1` |
| Lembrete de outra área | Dias úteis | 5 | Próximas esperas. Editável na hora | `SRV-7.2` |
| Encerrar por falta de resposta | Desligado, ou lembrete e encerramento em dias úteis | Desligado; 5 e 10 se for ligado | Próximas pausas | sem captura |
| Consulta de pedido anterior | Dias corridos | 30 | Próximas liberações. Editável na hora | `CHE-9.5` |
| Assuntos | Nome, orientação, público, restrito, formulário indicado, ativo | Seção 12.3 | Próximos pedidos | `CHE-8.1` |
| Respostas prontas | Título, texto, anexo modelo opcional, assunto opcional | Nenhuma | Não altera mensagem já enviada | `CHE-8.2` |
| Aviso de transferência ao solicitante | Três opções da seção 7.2 | "Vê no pedido" | Próximas transferências | `CHE-8.4` |
| Resumo diário de "Sem responsável" (`N-07`, a partir da etapa 2) | Desligado, ou ligado (1 e-mail por dia útil, só se houver pedido parado há mais de 1 dia útil) | Desligado | Próximo dia útil | `CHE-8.4` |
| Afastamentos e cobertura | Pessoa, início, fim, quem cobre, passar a fila atual | Nenhum | Seção 3.2 | `CHE-4.1` a `CHE-4.3` |

**Calendário institucional (dias sem expediente, `N-05`).** É um só, para todos os setores, e **só o mestre** o altera (`INS.DIAS.GRAVAR`). Mudar um dia recalcula os prazos abertos de todos (PRZ-R04). A chefia consulta a lista e pede ao mestre o que faltar. Dia ou aviso próprio de um setor não existe nesta entrega: ninguém pediu, e não havia regra de efeito em prazo (`REV-11`). Captura: `CHE-8.3`.

### 12.3 Assuntos de partida

| Assunto | Público | Observação |
| --- | --- | --- |
| Documento de quem já se formou | Com cadastro; externo a partir da etapa 5 | Orienta ao sistema Alumni antes de abrir |
| Cancelamento de matrícula | Só com cadastro | |
| Encerramento de habilitação | Só com cadastro | |
| Trancamento ou exclusão de disciplina | Só com cadastro | Leva ao formulário próprio. Quem escolher "Minha dúvida é outra" segue para o chamado (CHA-R05) |
| Outro assunto, ou não sei | Todos | Sempre existe e não se desativa |
| Matrícula em disciplina | Só a equipe | Para classificar o que chega |
| Requisitos e créditos | Só a equipe | Para classificar o que chega |

São sugestões, editáveis na tela. Se os assuntos públicos passarem de oito, a lista vira um campo de busca. O assunto "Identificação de cadastro", que já existe como fila, entra como tipo próprio.

### 12.4 O que fica fixo, de propósito

| Item | Por quê |
| --- | --- |
| As quatro situações do chamado e os desfechos | Relatório, prazo e tela dependem delas |
| Os cinco tipos de cargo | Cada um é uma regra de acesso no servidor (CFG-R07) |
| Formatos PDF, PNG e JPEG e 10 MB por arquivo | Segurança e limite do caminho de envio |
| Remetente noreply nos e-mails a quem pede | Decisão fechada (D-37). O modo de envio está na seção 15.1 |
| Números do controle de ritmo (CMP-R09) | Proteção da infraestrutura. Quem cuida do portal ajusta pelo uso medido, e o efeito é sempre pedir verificação |
| Validade de bilhete, código de acesso e nova entrada | Parâmetros de segurança, mudam só com revisão |
| Parecer individual não vira decisão | Decisão fechada (D-45) |

### 12.5 Como a mudança é guardada

Nenhuma configuração é sobrescrita. Cada mudança cria uma versão com valor anterior, valor novo, autor, cargo e início. O pedido guarda o que foi usado nele: destino, prazo em dias e data prometida. Assim, um pedido antigo sempre explica a própria data, mesmo que a configuração tenha mudado três vezes depois.

---

## 13. Arquitetura técnica e contratos

### 13.1 Visão geral

```mermaid
flowchart TB
  subgraph Navegador
    PA[Portal do aluno e público]
    PS[Portal dos servidores]
  end
  subgraph Worker Cloudflare
    API[API e guarda única]
    ATE[ate: filas, cargos, configuração e alcance]
    CHA[cha: chamados]
    FORM[formulários e diplomas atuais]
    SOL[sol: núcleo de pedidos]
    DOC[doc: documentos]
    INT[int: fila de saída]
  end
  D1[(D1)]
  GAS[Adaptador Apps Script]
  GD[(Drive do Serviço)]
  GM[Gmail institucional]
  PA --> API
  PS --> API
  API --> ATE
  API --> CHA
  API --> FORM
  ATE --> SOL
  ATE --> CHA
  ATE --> FORM
  CHA --> DOC
  CHA --> INT
  FORM --> SOL
  CHA --> D1
  SOL --> D1
  DOC --> D1
  INT --> D1
  GAS --> INT
  GAS --> GD
  GAS --> GM
```

A base é a do portal: Vite e JavaScript puro no navegador, um Worker da Cloudflare com banco D1, e um adaptador Apps Script que envia e-mail e fala com o Drive. Nada disso muda.

- **`ate`** é transversal. Referencia polimorficamente `sol_solicitacoes` (os 7 formulários), `dip_processos` (diplomas) e `cha_chamados` (todos os chamados diversos — `N-01`), sem conhecer o conteúdo de cada um. Guarda responsável, cargos, configuração, pareceres e atribuições históricas.
- **`cha`** é um **núcleo próprio e fonte única de verdade** para **todos** os chamados diversos (internos com cadastro, registrados pela equipe sem conta/e-mail e externos via Google/OTP — `N-01`/`AUD-01`). **Não grava em `sol_solicitacoes`**, evitando reconstruir essa tabela (14 FKs) e evitando que chamados externos caiam em `SOL.IDENTIFICACAO.*`. A tela `"Meus pedidos"` agrega `sol_solicitacoes` + `cha_chamados` em uma fachada de leitura única, preservando `S-18` (chamados registrados sem conta do solicitante nunca aparecem para quem registrou).
- Nenhum formulário depende de `ate` nem de `cha`. Quando um parecer é devolvido, `ate` publica o fato e `cha` reage, para o pedido voltar a "Aberto" (no caso de `AGUARDANDO_AREA` por parecer).

**De onde vem cada fila.** O painel tem uma consulta que devolve só números por pessoa, e a fila, outra que devolve os pedidos de uma pessoa. As duas cruzam o núcleo com o responsável e já saem filtradas pelo alcance. O detalhe da linha, como "Licenciatura" ou "Inclusão", vem de uma visão só de leitura que cada serviço publica. Nenhuma lista atual muda.

**Por que não colocar o responsável dentro de `sol_solicitacoes`.** Criaria coluna no núcleo, mudaria a versão do pedido a cada troca de mão e obrigaria a revisar os sete gerenciadores.

**Por que não usar uma ferramenta pronta.** Ela não conheceria os formulários, exigiria outro login e outra base com dados de alunos, e deixaria a equipe com duas filas.

### 13.2 Dados, em nível de contrato

Não é uma migration. São os registros e as garantias que a implementação precisa respeitar.

**Módulo `ate`: responsabilidade e cargos**

| Registro | Guarda | Garantias |
| --- | --- | --- |
| Item | origem (`SOL`, `DIP` ou `CHA`), identificador, responsável, setor, desde quando, versão | Um por registro (`UNIQUE (origem, origem_id)`). Ausência do registro quer dizer "Sem responsável, versão 0". Nunca altera `sol_solicitacoes`, `dip_processos` nem `cha_chamados` |
| Movimento | de quem, para quem, autor, cargo no momento, tipo, recado opcional, lote, hora | Só inclusão. Tipos: distribuiu pelo destino configurado, transferiu, devolveu, redistribuiu, desfez, mudou de setor, perdeu acesso, **atribuição de pedido anterior**, **retirada de atribuição** |
| Lote | autor, cargo, quantidade, filtro usado, finalidade, hora | Liga os movimentos de uma mesma gravação |
| Liberação de consulta | pedido ou processo, pessoa, início, fim, quem liberou, encerramento | Só leitura. Fim obrigatório. Encerrar não apaga |
| Afastamento | pessoa, início, fim, quem cobre | Sem motivo |
| Chefia | pessoa, setor, condição (titular ou substituta), nome exibido, início, fim, quem concedeu, encerramento | Uma titular por setor em cada período. Substituta exige fim |
| Autorização pontual | pessoa, tipo (conferir identidade), início, fim, quem concedeu | Só pessoa |
| Setor do serviço | formulário, diplomas ou assunto; setor; início | Um setor por vez, com histórico |

**Módulo `ate`: configuração**

| Registro | Guarda | Garantias |
| --- | --- | --- |
| Destino | formulário, diplomas ou assunto; modo (chefia distribui, ou direto); pessoa; início; autor | Modo em tabela de referência. "Direto" exige pessoa. Trocar não move os abertos |
| Prazo | setor, formulário ou assunto; modo (do setor, próprio, calendário); dias úteis; início; autor | Dias maior que zero no modo "próprio" |
| Parâmetro do setor | nome, valor, início, autor | Só os nomes da seção 12.2. Sem linha, vale o padrão |
| Aviso de transferência | uma das três opções, início, autor | Um valor por setor |

**Módulo `ate`: pareceres**

| Registro | Guarda | Garantias |
| --- | --- | --- |
| Parecerista | pessoa, órgão, condição, de quem é substituta, função que o público lê, pode responder direto, quem autorizou e quando, início, fim | Só pessoa. Substituta exige titular. Encerrar não apaga o que já foi dado |
| Pedido de parecer | pedido, quem pediu, a quem, pergunta, até quando, resposta direta autorizada, situação, versão | No máximo um aberto por pedido, garantido no banco |
| Liberação | pedido de parecer, item (conversa, número USP ou documento), quem liberou, hora | Só inclusão. Sem linha, não há acesso. Conferida em cada abertura |
| Parecer | pedido de parecer, autor, função e condição na data, natureza, texto, hora | Um por pedido de parecer. Separado de mensagem e de nota. Natureza sempre `INDIVIDUAL` nesta versão |

**Módulo `cha` (núcleo próprio — única fonte de verdade, `N-01`/`AUD-01`/`AUD-12`)**

| Registro | Guarda | Garantias |
| --- | --- | --- |
| Sequência de protocolo (`cha_sequencias_protocolo`) | semestre `AAAAS`, último número | Gera `CHA-AAAAS-NNNNN` sem depender de `sol_tipos`. Número nunca é reaproveitado |
| Chamado base (`cha_chamados`) | protocolo único, chave de envio (idempotência), origem (`PORTAL_INTERNO`, `PORTAL_EXTERNO`, `EQUIPE`), `solicitante_pessoa_id` (opcional), `identidade_id` (opcional), `email_contato` (opcional), situação (`ABERTO`, `AGUARDANDO_SOLICITANTE`, `AGUARDANDO_AREA`, `ENCERRADO`), assunto, resumo, canal, área aguardada, lembrete, desfecho, pedido relacionado, versão | **Fonte única** para internos, registrados pela equipe e externos. **Zero** acoplamento a `sol_solicitacoes` e a `SOL.IDENTIFICACAO.*`. Registrado pela equipe não exige e-mail nem conta; `S-18` garantido por esquema |
| Nota interna (`cha_notas_internas`) | chamado, autor, texto, hora | **Tabela dedicada sem coluna `visivel_titular`** (`AUD-12`). Impossível vazar em consulta pública ou de parecer |
| Notificação (`cha_notificacoes`) | chamado, `int_mensagens.id`, finalidade | Espelho de `sol_notificacoes` sem FK em `sol_solicitacoes`; uma das três ligações usadas por `ATE.NOTIFICACAO.REENVIAR` (`AUD-04`) |
| Evento (`cha_eventos`) | número sequencial, chamado, tipo, situação antes e depois, versão, autor, cargo, hora, execução | Só inclusão. Espelho de `sol_eventos`. É o histórico do chamado e o ponto de comparação de "mudou algo" (seções 13.5 e 13.7). Nunca leva o texto da mensagem (`REV-04`) |
| Pasta (`cha_pastas`) | chamado, `doc_pastas.id` | Uma pasta por chamado e um chamado por pasta. Criada no primeiro arquivo, marcada no Drive com o identificador do chamado, fora das pastas de alunos. Não usa `doc_pastas_solicitacoes` (`REV-04`) |
| Ligação de documentos (`cha_mensagem_documentos` / `cha_internos_documentos`) | documento (`doc_documentos`), mensagem pública **ou** registro interno, natureza | Reaproveita `doc_documentos`, SHA-256 e bilhetes sem depender de `doc_solicitacao_documentos` |
| Assunto | nome, orientação, público (com cadastro, externo, só a equipe), restrito, formulário indicado, ativo | Assunto usado não se apaga, só se desativa |
| Equipe do assunto | pessoas do assunto restrito | Só para restrito. Limita quem pode receber |
| Classificação | assunto anterior, assunto novo, autor, hora | Só inclusão. Não altera ciclo nem prazo |
| Ciclo | número, início, primeira resposta, dias usados, prazo, conclusão | Um por abertura ou reabertura. Ciclo encerrado não muda |
| Pausa | ciclo, início, fim, dias que faltavam | Só inclusão, mais o fim. Pausas não se sobrepõem |
| Previsão | ciclo, nova data, frase ao solicitante, autor, hora | Só inclusão. Não altera o prazo original |
| Cobrança | ciclo, hora | Só com o prazo vencido e fora do intervalo |
| Mensagem (`cha_mensagens`) | número na conversa, tipo de autor (solicitante, equipe, parecerista, sistema), autor, função que o público lê, natureza (abertura, resposta, pergunta, **complemento**, reabertura), texto, hora | Número sequencial único por chamado. Sem edição nem exclusão. Sem teto de quantidade (`CMP-R01`). O controle de ritmo pede verificação e não recusa (`CMP-R09`) |
| Visto | pedido, última mensagem que a equipe abriu, hora | Alimenta "Resposta nova" e "Complemento". Não é indicador de produção |
| Anexo de mensagem | documento, mensagem, natureza | Ligação obrigatória com mensagem pública em `cha_mensagem_documentos`. Natureza `PESSOAL` por padrão. Sem teto por chamado, com o mesmo controle de ritmo (`CMP-R09`) |
| Arquivo interno | documento, quem anexou, hora | Registro separado. Nenhuma operação do solicitante lê |
| Conferência | método, itens confirmados (gov.br), quem conferiu, quando, revogação | Vale para o chamado e a conta. Pelo gov.br, só existe com os três itens. Não guarda documento de identidade |
| Dados para localizar | ano de conclusão, número USP, CPF | Leitura registrada. Pode ser limpo ao encerrar |
| Resposta pronta | título, texto, anexo modelo opcional, assunto opcional | Editar não altera mensagem já enviada |

**Reações.** Os módulos novos respondem a dois fatos que o portal já publica, como fazem os formulários e os diplomas (`REV-04`):

| Fato | `cha` | `ate` |
| --- | --- | --- |
| `int.TAREFA_CONCLUIDA` (o adaptador terminou uma tarefa, com sucesso ou falha definitiva) | Grava em `cha_eventos` se o recibo ou o aviso saiu ou falhou, pela ligação de `cha_notificacoes`. É daí que vem "O e-mail não saiu". O estado do arquivo continua em `doc`, como hoje | Nada. O aviso à equipe que falha entra na contagem de envios com problema, que a Central mostra ao mestre |
| `pes.PESSOA_INCORPORADA` (dois cadastros da mesma pessoa viram um) | O solicitante do chamado passa para o cadastro que fica. Autoria de mensagem e de evento é histórico e não muda | Responsável em vigor, cargos, autorizações, destinos, afastamentos, liberações e pareceres abertos passam para o cadastro que fica. Se isso criar duas titulares no mesmo período, a incorporação é recusada com o motivo |

Sem a segunda reação, juntar dois cadastros deixaria chamados e filas presos ao cadastro antigo.

**Módulo institucional:** dias sem expediente, uma lista única gerida só pelo mestre (`N-05`), com data, descrição e quem cadastrou.

**Garantias comuns**

- **Vigência.** Chefia, substituição, afastamento, autorização, liberação e parecerista usam a regra que o portal já aplica às permissões: início inclusivo, fim exclusivo, relógio do banco, conferido dentro da gravação.
- **Texto.** Mensagem de até 4.000 caracteres, o mesmo limite do núcleo (SOL-R09). Quem precisar de mais escreve outra ou anexa.
- **Valores que vão crescer** (canal, tipo de autor, natureza, método de conferência, modo de destino, tipo de movimento) ficam em tabela de referência, e não em lista fixa no esquema.
- **Decisão colegiada.** O valor `DECISAO_COLEGIADA` fica reservado na tabela de naturezas, desativado, e nenhuma operação o aceita.
- **Atribuição histórica não toca o pedido.** Nenhuma escrita da seção 3.4 ou 3.5 altera `sol_solicitacoes`, `dip_processos` ou as tabelas dos formulários.

### 13.3 Alcance na guarda e operações atuais afetadas

A regra ESC-R01 entra na guarda por onde as operações já passam (`worker/banco/servico.mjs` e `unidade.mjs`). Hoje ela confere o menu do serviço. Passa a conferir também o pedido, nesta ordem, e para na primeira resposta:

1. Tem o menu do serviço ou o cargo? Se não, "não encontrado".
2. É o responsável atual? Autoriza.
3. É a chefia em exercício no setor do pedido? Autoriza.
4. Tem parecer aberto neste pedido? Entrega só o que foi liberado.
5. Tem liberação de consulta em vigor? Autoriza só leitura.
6. É o mestre? Autoriza e registra.
7. Nenhum dos anteriores: "não encontrado", com registro.

A conferência se repete dentro da gravação, no instante do banco. A checagem anterior serve só para responder logo.

| Grupo | Operações de hoje | Hoje confere | Passa a conferir |
| --- | --- | --- | --- |
| Listas dos gerenciadores | `PEDIDOS.LISTAR` de TRT, TRP, EXC, HAB, COL, BUSP e MIX | Menu do serviço | Servidor recebe só a própria fila. Chefia, o setor |
| Ficha | `PEDIDO.ABRIR` dos sete, `COL.VERSAO.ABRIR` | Menu | O pedido |
| Decisão e movimento | `PEDIDO.CONCLUIR`, `INDEFERIR`, `REABRIR`, `ITEM.DECIDIR`, `ITEM.REABRIR`, `MIX.DECISOES.SALVAR`, `BUSP.PEDIDO.EMITIR`, `CANCELAR`, `AVISAR`, `COL.PEDIDO.CORRIGIR` | Menu, com edição | O pedido, na mesma gravação. Em lote, todos ou nenhum |
| Nota e mensagem ao aluno | `NOTA.ACRESCENTAR`, `ALUNO.AVISAR` | Menu, com edição | O pedido |
| Relatórios | `RELATORIO.GERAR` de TRT, TRP, EXC, HAB e DIP | Menu | Chefia, no setor |
| BUSP na Contabilidade | `BUSP.FINANCEIRO.*`, `BUSP.PAINEL.RESUMO` | Menu do Financeiro | Fila e chefia daquele setor |
| Diplomas | `DIP.PROCESSOS.LISTAR`, `DIP.PROCESSO.*`, `DIP.ETAPA.SALVAR`, `DIP.DOCUMENTO.*`, `DIP.ENCAMINHAMENTO.*`, `DIP.HABILITACAO.SALVAR`, `DIP.HISTORICO.ANALISAR`, `DIP.HISTORICO.CONFIRMAR`, `DIP.NOTA.ACRESCENTAR`, `DIP.ALUNO.AVISAR`, `DIP.RESUMO.CONSULTAR`, `DIP.CONFIGURACAO.*`, `DIP.SIGNATARIO.SALVAR`, `COL.CONFIGURACAO.*`, `COL.PEDIDO.ABRIR`, `COL.PEDIDOS.LISTAR`, `BUSP.CONFIGURACAO.*` | Menu | O responsável do próprio processo (`DPL-R01`). Sem responsável, só a chefia. **`DIP.PROCESSO.ADICIONAR`** atribui inicialmente ao servidor autor (`N-04`). **`DIP.PEDIDO.VINCULAR`** exige alcance em **`DIP` e em `COL`** (ou chefia do setor — `AUD-10`). `colacoesSql` em `dip-consultas.mjs` filtra **dentro da subconsulta** (`AUD-18`) |
| Intercambistas | `MIX.PEDIDOS.LISTAR` (`pendentesSql` / `concluidosSql`), `MIX.DECISOES.SALVAR` | Menu | Serviços separados `MIX_INC` e `MIX_EXC`. Filtra `ate` **antes** de `GROUP BY lower(s.email_envio)`, em `nomes_divergentes`, **na subconsulta de disciplinas** de `concluidosSql`, que junta por e-mail, e nos totais das abas e do resumo (`AUD-10`/`AUD-18`/`REV-07`) |
| Fila de identificação | `SOL.IDENTIFICACAO.*` | Menu `pessoas` (nível 2) | **Exclusiva dos 7 formulários (`sol_solicitacoes`)** — `CHA` nunca entra nela (`N-01`/`AUD-08`). Destino configurável em `CHE-6.1`, com validação de estado atual ao decidir |
| Anexos | `DOC.BILHETE.EMITIR`, `DOC.LEITURA.USAR`, `DOC.DOCUMENTO.ABRIR`, `BUSP`, `COL`, `DIP.DOCUMENTO.ABRIR` e `CHA.ANEXO.ABRIR` | Menu, inclusive no uso do bilhete | Alcance `ate` no pedido **ao emitir e de novo ao usar** (Etapa 1B); na Etapa 5 acrescenta `criada_em <= 30 min` e conferência não revogada (`AUD-09`) |
| Reenvio de e-mail falho | `INT.TAREFA.REPROCESSAR` (mestre-only) → **nova `ATE.NOTIFICACAO.REENVIAR`** | Exclusivo do mestre (`portal-politica.mjs:16`) | `ATE.NOTIFICACAO.REENVIAR` exige alcance `ate` no pedido, achado por `sol_notificacoes`, `cha_notificacoes` ou `dip_comunicacoes`, e aceita só `GMAIL.MENSAGEM.ENVIAR` em falha (`AUD-04`/`REV-06`) |
| Busca, sino, selos e Central | Usam as mesmas listas | O que a lista confere | Saem filtrados junto |
| E-mail à equipe | Fila de saída | Endereço do destinatário | Aviso cancelado na gravação que tira o pedido da pessoa. O lote que reserva confere de novo o destinatário (`AVI-R11`/`REV-02`) |
| Comunidade IPUSP | `PES.*` | Menu | Não muda. O cadastro não lista pedidos |
| Rotinas e adaptador | Operações do sistema | Identidade própria | Não muda |

**Para nenhuma operação ficar de fora.** Cada operação que toca pedido passa a declarar o alcance no próprio cadastro dela. Um teste percorre o catálogo e falha se alguma aparecer sem a declaração. Um formulário novo nasce protegido ou não entra.

### 13.4 Operações novas

Todas passam pela guarda, com autorização, alcance, condições, escrita e auditoria numa gravação só.

**Fila e movimentação**

| Operação | Quem | O que garante |
| --- | --- | --- |
| `ATE.FILA.MINHA` | servidor, edição | Só o que está com a pessoa da sessão. Não aceita outra pessoa como parâmetro |
| `ATE.PAINEL.CONSULTAR` | chefia em exercício | Só números, só do setor. Sem nome de solicitante |
| `ATE.FILA.CONSULTAR` | chefia em exercício | Uma fila por chamada: uma pessoa do setor ou "Sem responsável" |
| `ATE.DESTINO.LISTAR` | servidor ou chefia | Nomes e ausência. A quantidade só vai para a chefia |
| `ATE.NOVIDADE.CONSULTAR` | servidor ou chefia | Diz se mudou algo no que a pessoa alcança, e nada além |
| `ATE.ITEM.TRANSFERIR`, `DEVOLVER`, `DESFAZER` | responsável ou chefia | Versão conferida; destino com permissão; o acesso de quem saiu acaba na mesma gravação, e o aviso que ainda não saiu para essa pessoa é cancelado nela (`AVI-R11`) |
| `ATE.ITEM.FICAR` | chefia em exercício | "Ficar comigo" |
| `ATE.LOTE.MOVER` | chefia em exercício | Até 100 (JSON + `json_each($ids)`, `AUD-07`), tudo ou nada, todos do setor |

**Pedidos anteriores e diplomas**

| Operação | Quem | O que garante |
| --- | --- | --- |
| `ATE.ANTERIORES.CONSULTAR` | chefia em exercício | Abertos por formulário, concluídos com filtro, diplomas por colação. Só do setor. Leitura registrada |
| `ATE.ANTERIORES.PREVER` | chefia em exercício | Quantidade, tipos, destino, finalidade e o que ficou de fora. Não grava. Devolve um resumo da seleção |
| `ATE.ANTERIORES.ATRIBUIR` | chefia em exercício | Confere o resumo da prévia. Se a seleção mudou, recusa e pede nova prévia. Até 100 (JSON + `json_each($ids)`, `AUD-07`), tudo ou nada. Não altera o pedido |
| `ATE.ANTERIORES.RETIRAR` | chefia em exercício | Encerra responsabilidade ou consulta. O histórico fica |
| `ATE.DIPLOMAS.ATRIBUIR` | chefia em exercício | Por colação, situação, etapa ou seleção. Pedido de colação só com marca expressa |

**Cargos e configuração**

| Operação | Quem | O que garante |
| --- | --- | --- |
| `ATE.CHEFIA.GRAVAR`, `ATE.SERVICO.SETOR`, `ATE.PARECERISTA.GRAVAR`, `ATE.AUTORIZACAO.GRAVAR` | mestre | Recusam setor no lugar de pessoa; guardam histórico. A de chefia recusa quem tem o menu exclusivo do outro lado (CAR-R11) |
| `ATE.CHEFIA.SUBSTITUIR` | titular em exercício ou mestre | Pessoa do setor, com início e fim. Recusa quem está substituindo e quem tem o menu exclusivo do outro lado (CAR-R11) |
| `ATE.AFASTAMENTO.GRAVAR` | chefia em exercício | Só do setor; pode levar a fila na mesma gravação |
| `ATE.CONFIG.CONSULTAR` | chefia ou mestre | Valores em vigor, padrões e histórico do setor |
| `ATE.DESTINO.GRAVAR`, `ATE.PRAZO.GRAVAR`, `ATE.PARAMETRO.GRAVAR`, `ATE.AVISO.GRAVAR` | chefia em exercício ou mestre | Valem para a frente; recusam valor inválido; criam versão nova. O resumo diário liga e desliga em `ATE.AVISO.GRAVAR`, na etapa 2 |
| `CHA.ASSUNTO.GRAVAR`, `CHA.PRONTA.GRAVAR` | chefia em exercício ou mestre | Apenas do próprio setor |
| `INS.DIAS.GRAVAR` | **mestre** (`N-05`) | Calendário institucional único. Recalcula os prazos abertos de todos os setores. A chefia só consulta |
| `ATE.NOTIFICACAO.REENVIAR` | responsável ou chefia | Põe de novo na fila o e-mail que falhou, do pedido que a pessoa alcança. Acha a mensagem por `sol_notificacoes`, `cha_notificacoes` ou, em diplomas, `dip_comunicacoes`. Mensagem `ENVIADA` nunca volta, tenha a idade que tiver. Envio incerto exige confirmar que a pessoa aceita o risco de repetir (`AUD-04`, `REV-06`) |
| `ATE.ROTINA.RESUMIR` | sistema, etapa 2 | Resumo diário (AVI-R13). Um por setor e por dia útil, no máximo. Sem pedido parado, não manda nada. Rodar duas vezes no mesmo dia não repete |

Os avisos da própria Central à equipe (pedido transferido, parecer, substituição, cobertura e resumo) não têm "Tentar de novo". O que eles avisam já está na fila, no painel ou em "Pareceres". A Central mostra ao mestre quantos falharam (`REV-06`).

**Pareceres**

| Operação | Quem | O que garante |
| --- | --- | --- |
| `ATE.PARECER.PEDIR`, `LIBERAR`, `CANCELAR` | responsável ou chefia | Um aberto por pedido; só libera o que é daquele pedido; nunca nota nem arquivo interno; destinatário em vigência |
| `ATE.PARECER.LISTAR`, `ABRIR`, `ABRIR_ARQUIVO` | quem dá parecer | Só o dirigido à pessoa da sessão. Do devolvido, só a pergunta e o próprio texto. Leitura registrada |
| `ATE.PARECER.DEVOLVER` | quem dá parecer | Com ou sem texto; encerra o acesso na mesma gravação |
| `CHA.PARECER.LER_CONVERSA` | quem dá parecer | Mensagens públicas, só com o parecer aberto e a conversa liberada |
| `CHA.PARECER.RESPONDER_SOLICITANTE` | quem dá parecer, com as duas autorizações | Grava mensagem pública em nome da função, confere a última mensagem vista e devolve o pedido ao responsável |

**Chamado, lado de quem pede**

| Operação | Quem | O que garante |
| --- | --- | --- |
| `CHA.FORMULARIO.CONSULTAR` | conta | Assuntos do público dela e orientações |
| `CHA.PEDIDO.ENVIAR` | conta | Protocolo único, sem duplicar |
| `CHA.PEDIDO.CONSULTAR` | titular | Só mensagens e anexos públicos, a situação, a data e o que ele pode fazer agora |
| `CHA.PEDIDO.RESPONDER` | titular | Só quando a equipe perguntou ou para reabrir no prazo |
| `CHA.PEDIDO.COMPLEMENTAR` | titular | Em qualquer situação aberta, menos quando há pergunta. **Sem limite de quantidade.** Acima do ritmo, responde `VERIFICACAO_NECESSARIA` e guarda o rascunho; feita a verificação, aceita (`CMP-R09`). Não altera prazo, situação nem responsável |
| `CHA.PEDIDO.COBRAR` | titular | Recusada antes do vencimento e dentro do intervalo |
| `CHA.PEDIDO.CANCELAR` | titular | Só em situação aberta |

**Chamado, lado da equipe**

| Operação | Quem | O que garante |
| --- | --- | --- |
| `CHA.CHAMADO.CONSULTAR` | responsável ou chefia | O pedido inteiro. Para os demais, "não encontrado" |
| `CHA.CHAMADO.REGISTRAR` | servidor, edição | Dois campos; canal opcional; autoria sempre; fica com quem registrou |
| `CHA.CHAMADO.RESPONDER` | responsável ou chefia | Última mensagem vista; natureza do anexo; aguarda ou conclui na mesma gravação |
| `CHA.CHAMADO.PREVISAO` | responsável ou chefia | Nova data e frase; não apaga a anterior |
| `CHA.CHAMADO.ANOTAR`, `CHA.INTERNO.ANEXAR`, `CHA.INTERNO.CONSULTAR` | responsável ou chefia | Operações que o solicitante e o parecerista não têm |
| `CHA.CHAMADO.AGUARDAR_AREA`, `RETOMAR`, `ENCERRAR`, `REABRIR` | responsável ou chefia | Transições da seção 4.4 |
| `CHA.CHAMADO.TRANSFERIR` | responsável ou chefia | Responsável e assunto numa gravação só; o resto intacto |
| `CHA.CHAMADO.MUDAR_ASSUNTO` | responsável ou chefia | O mesmo, sem trocar o responsável |
| `CHA.IDENTIDADE.CONFERIR`, `REVOGAR` | chefia e quem tem a autorização | Método e autoria. Pelo gov.br, recusa se faltar um dos três itens (`CONFERENCIA_INCOMPLETA`) |
| `CHA.ANEXO.ABRIR` | titular, responsável, chefia ou quem tem consulta liberada | Bilhete de uso único, com o alcance conferido de novo na entrega |
| `CHA.ROTINA.LEMBRAR`, `CHA.ROTINA.ENCERRAR` | sistema | Não repetem. A de encerramento nasce desligada |

### 13.5 Convenções de todas as operações

São as que o portal já usa. O módulo novo segue as mesmas.

| Convenção | Regra |
| --- | --- |
| Identidade | Vem da sessão. Nenhuma operação aceita, como parâmetro, em nome de quem age |
| Repetição | Toda escrita leva `execucao_id`. A mesma chave com o mesmo conteúdo devolve o mesmo resultado |
| Versão | Toda escrita sobre item existente leva a versão vista. Diferente, a resposta é `VERSAO_SUPERADA`, com o estado atual que a pessoa ainda pode ver |
| Alcance | Sem alcance, a resposta é igual à de um item que não existe |
| Uma gravação | Autorização, condições, escrita, evento e auditoria no mesmo lote do banco |
| Hora | A do banco, em UTC. A tela mostra o horário de Brasília. Dia útil é calculado no fuso de Brasília |
| Paginação | Trinta por vez, com continuação. O total conta só o que a pessoa alcança |
| Evento | Todo fato grava um evento numerado (nos chamados, em `cha_eventos`), com tipo, item, autor, cargo e hora, sem o texto da mensagem |

### 13.6 Concorrência e falhas

| Situação | Comportamento |
| --- | --- |
| Titular e substituta distribuem o mesmo pedido | O primeiro fica. A segunda vê quem recebeu |
| A chefia transfere enquanto o servidor escreve | O envio é recusado com "Este pedido passou para" e o nome do colega. O texto continua na tela |
| A substituição termina no meio de uma ação | Vale o relógio do banco na hora de gravar. Se passou, nada é gravado e a tela explica |
| Pedido novo chega enquanto a chefia registra o afastamento, ou troca o destino | Vai para quem a configuração indicar no instante da gravação. Nunca fica sem fila |
| Lote com um pedido já concluído ou transferido | Nada é gravado, e a tela aponta qual mudou |
| Seleção de pedidos anteriores mudou depois da prévia | Nada é gravado, e a tela mostra a prévia nova |
| Pedido anterior reaberto durante a atribuição | Vale a ordem de gravação. Se a atribuição ganhou, reabre com quem recebeu. Se perdeu, é recusada e aparece como aberto |
| Etapa de diploma salva enquanto a chefia atribui | Se quem salvou perdeu o alcance, a gravação é recusada com o texto preservado |
| Duas pessoas mudam a mesma configuração | A segunda recebe conflito e vê o valor novo |
| Duas pessoas viram titular do mesmo setor | O banco recusa a segunda |
| A chefia e o servidor respondem juntos | Resposta retida, rascunho mantido |
| Dois encerram | O segundo recebe conflito e vê o desfecho |
| Solicitante complementa enquanto a equipe responde | A resposta é retida para leitura do complemento |
| Solicitante complementa enquanto a equipe encerra | Vale a ordem de gravação. Se o complemento ganhou, o encerramento é retido. Se perdeu, a tela avisa que o pedido foi concluído e oferece reabrir com o texto já escrito |
| O solicitante cobra enquanto a resposta sai | Se a resposta gravou antes, a cobrança é recusada e a tela mostra a resposta |
| Servidor cancela o parecer enquanto a pessoa envia | Vale o que gravou primeiro. Se foi o cancelamento, o texto continua na tela |
| Servidor e parecerista respondem ao solicitante juntos | A segunda resposta é retida, com o texto guardado |
| Pedido transferido enquanto o parecer é escrito | O parecer é aceito e vai para o novo responsável |
| Distribuir e desfazer antes de dez minutos | O e-mail ao solicitante é cancelado na mesma gravação. Se a fila já o reservou, ele sai, e nada fica incoerente |
| Transferir com o aviso ao colega ainda na fila | O aviso antigo é cancelado na mesma gravação. Se o adaptador já o reservou, ele sai, sem conteúdo do pedido, e o botão abre "não encontrado" |
| Clique duplo ou rede instável | A mesma chave devolve o mesmo resultado |
| Banco grava e a resposta se perde | A tela repete com a mesma chave e recebe o protocolo original |
| E-mail falha | O pedido existe e aparece em Pedidos. A fila tenta algumas vezes e desiste. O pedido mostra "O e-mail não saiu", com "Tentar de novo". Envio incerto nunca se repete sozinho |
| Drive indisponível | Texto salvo, anexo pendente, "Tentar de novo" |
| Fila do adaptador parada | Avisos atrasam e o atendimento continua. A Central mostra se há envio parado há mais de 30 minutos e, ao mestre, quantos falharam |
| Adaptador sem espaço para gravar a marca | Ele limpa antes de pegar tarefas. Se ainda assim não couber, não pega nenhuma, e nada falha. É o mesmo aviso de envio parado |
| Vários arquivos chegam ao mesmo tempo, de pessoas diferentes | Entram um por vez no adaptador. Quem espera mais de vinte segundos é tentado de novo pela própria tela, como em `src/modules/anexos.js:102`. Depois disso, "Tentar de novo". O ciclo de e-mail não para por causa deles |

### 13.7 Desempenho e plano da Cloudflare

| Conta | Resultado |
| --- | --- |
| 8 pessoas com a tela aberta por 9 horas, uma verificação por minuto | 4.320 consultas por dia |
| Se cada verificação relesse 1.000 pedidos | 4,3 milhões de linhas por dia, perto do teto gratuito de 5 milhões |
| Perguntando só pelo último evento e pela última movimentação | poucas linhas por consulta |

Como cada mudança de situação já grava um evento numerado, basta comparar o último número.

O plano gratuito do banco recusa consultas quando o limite do dia estoura, até a meia-noite UTC, 21h em Brasília. Com o portal aberto a qualquer pessoa, um abuso poderia derrubar os formulários junto. Por isso a recomendação é contratar o plano pago antes da etapa 5 (D-22).

---

## 14. Segurança e privacidade

### 14.1 Regras gerais

| Regra | Texto |
| --- | --- |
| SEG-R01 | Permissão se confere no servidor, em leitura e em gravação. A tela não é proteção |
| SEG-R02 | A resposta para "não pode" e para "não existe" é a mesma |
| SEG-R03 | Texto de mensagem, CPF, nome de arquivo e conteúdo não vão para o log, para o e-mail nem para o título da página |
| SEG-R04 | Texto recebido é sempre tratado como texto. Links só `https`, abertos em aba nova |
| SEG-R05 | Só se guarda o necessário. Afastamento sem motivo, conferência sem cópia de documento, abertura sem CPF obrigatório |
| SEG-R06 | Leitura de dado restrito fica registrada: CPF, arquivo pessoal, pedido anterior aberto pela chefia ou por liberação, e pedido aberto pelo mestre |
| SEG-R07 | Configuração e cargo são dados sensíveis para o acesso. Toda mudança guarda autor, valor antigo e novo |

### 14.2 Ameaças e respostas

| Ameaça | Resposta |
| --- | --- |
| Servidor tenta ver pedido de colega pelo endereço, pela busca ou pelo anexo | Alcance conferido em toda operação. "Não encontrado", com registro |
| Alguém atribui pedidos antigos a si mesmo para ler dados | Só a chefia atribui, com prévia, lote identificado, autor e data de término. A leitura fica registrada |
| Destino configurado para pessoa sem permissão | Recusado ao salvar. Se a permissão cair depois, o pedido vai para "Sem responsável" |
| Envio em massa por robô | Verificação contra robôs, controle de frequência por conta e por origem, limite de pedidos abertos por externo |
| Uso do complemento para sobrecarregar | **Sem teto e sem recusa** a pedido legítimo. Acima de 10 envios em uma hora ou 200 MB em um dia no mesmo pedido, a tela pede uma verificação contra robôs (Turnstile, no plano gratuito) e segue (CMP-R09), desde a etapa 2. Nas etapas 5 e 6, há também um teto diário geral para anexos de externos: se for atingido, a mensagem é gravada, o arquivo fica pendente com "Tentar de novo" e o mestre é avisado. Quem tem cadastro não entra nesse teto. Os endereços `@gmail.com` com pontos ou `+` contam como um só, apenas para essa contagem, sem mudar o endereço de envio (`AUD-14`, `REV-12`) |
| Descobrir quem é aluno | Resposta idêntica em qualquer caso |
| Adivinhar protocolo | Protocolo não dá acesso |
| Arquivo perigoso | Só três formatos, conferidos pelo conteúdo. Nada compactado, HTML ou com macro |
| Golpe usando o nome do Serviço | O e-mail nunca pede senha nem documento por resposta e aponta só para o portal |
| Sessão esquecida em computador público | Sessão de externo de **2 horas (120 min)** em `sessao.mjs`, decidida pela identidade sem cadastro (quem tem cadastro continua com 720 min), botão "Sair" visível e nova entrada medida por **`ace_sessoes.criada_em <= 30 min`** (imutável — `AUD-09`) |
| Parecer usado como decisão | Naturezas separadas no banco, rótulo fixo e nenhum botão de conversão |

### 14.3 Dados pessoais

- Nome, e-mail e mensagem são necessários para atender. O resto é opcional ou vem do cadastro.
- A tela do solicitante mostra "Serviço de Graduação", nunca o nome de quem atende.
- Assunto pode ser marcado como restrito. Nesse caso só a equipe dele recebe, a conversa começa desmarcada no pedido de parecer e o assunto não entra em relatório.
- Por quanto tempo guardar conversas e anexos é a decisão D-21. Sem ela, nada é apagado.
- "Interno" quer dizer que não aparece no portal. Parecer e nota devem ser escritos contando que podem ser lidos um dia, se a pessoa pedir acesso ao que consta sobre ela.

### 14.4 Até onde vai a separação

O alcance vale no portal. Quem tem acesso direto à pasta do setor no Google Drive continua abrindo os arquivos por lá, e quem tem acesso ao Júpiter continua vendo o que o Júpiter mostra. Se a separação precisar valer também no Drive, o caminho é tirar o acesso das pessoas à pasta e deixar só o do adaptador. É decisão do Serviço, fora deste projeto.

### 14.5 Como ligar sem susto

A etapa 1A roda a regra em observação: ninguém é barrado, e o sistema anota quais operações seriam recusadas, sem guardar conteúdo. Com essa lista limpa, a 1B liga a recusa e as telas novas na mesma publicação.

### 14.6 Relatórios

O relatório da chefia mostra, por tipo e por período, quantos pedidos entraram, quantos foram concluídos, tempo até a primeira resposta, tempo até a conclusão e atrasos, separando a espera pelo solicitante. **Não há número por pessoa, ranking nem comparação entre servidores.** A carga por pessoa existe só no painel, para distribuir. Assunto restrito e pedido anterior atribuído não entram.

---

## 15. Integrações, atuais e futuras

### 15.1 Atuais

| Integração | Como fica |
| --- | --- |
| Google, entrada | A mesma para quem tem cadastro. Aberta a contas externas na etapa 5 |
| Gmail, pelo adaptador | Envio como `noreply@usp.br` a quem pede e à equipe. A troca entra na etapa 2, em todos os formulários. Até lá, tudo sai como hoje |
| Drive, pelo adaptador | Guarda os arquivos. O navegador nunca recebe endereço do Drive |
| Júpiter | Nenhuma. Continua sendo usado em paralelo, sem anotação dupla |
| WhatsApp e telefone | Nenhuma integração técnica. Registro manual só do que ficar pendente |

**Frente A, do adaptador de e-mail.** Para não mandar o mesmo e-mail duas vezes, o adaptador grava uma marca `gradip_msg_<id>` nas propriedades do script, e nada apaga essas marcas. O Google limita o conjunto a 500 KB. Em simulador, o envio para em 7.040 e-mails, e a partir daí param também os e-mails dos formulários. A **Frente A** corrige isso com a limpeza (item 1) e as travas (item 3). É a primeira a ser implementada e é pré-requisito da etapa 2. O remetente noreply (item 2) fica fora dela, na **Frente C**, para que uma permissão ou uma resposta da USP nunca segure a limpeza.

**1. Limpeza das marcas (`AVI-R07`, `AUD-11`, `REV-01`)**

- **O que pode ser apagado.** Só a marca `ENVIADA` que o banco confirma: a mensagem está `ENVIADA`, a tarefa está `CONCLUIDA`, a marca e o banco guardam o mesmo identificador do Gmail e o envio tem mais de 35 dias pelo relógio do banco. Quando o envio não devolve identificador (rota B, abaixo), os dois lados têm de estar vazios.
- **O que nunca é apagado.** Marca `ENVIANDO`, envio incerto, mensagem que falhou, marca que o banco não conhece e valor fora do formato. Na dúvida, a marca fica.
- **Como.** A marca não tem data, então o adaptador não sabe a idade dela. Uma vez por dia, ele envia ao Worker as marcas que tem, em grupos de até 500, por uma rota nova só de leitura (`marcas/conferir`). O Worker devolve as confirmadas. Antes de apagar cada uma, o adaptador lê a marca de novo e confere que não mudou. Apaga até 200 por ciclo e continua no ciclo seguinte.
- **Se o Worker não responder, ou responder algo estranho,** nada é apagado.
- **Trava de espaço.** Antes de pegar tarefas, o adaptador confere se cabem as marcas de um lote inteiro. Se não couberem, limpa primeiro. Se ainda não couberem, não pega nada. As tarefas continuam pendentes e saem depois. A partir da 1B, a Central mostra "envio parado há mais de 30 minutos". Até lá, o motivo fica no registro de execuções do Apps Script (`ARMAZENAMENTO_CHEIO`).
- **Falha ao gravar a marca.** Se a primeira marca não gravar, nada é enviado e a tarefa volta à fila (`MARCA_NAO_GRAVADA`). Se a segunda não gravar, depois de o Gmail aceitar, o adaptador informa sucesso ao Worker. Isso corrige um defeito reproduzido em simulador, em que um reenvio autorizado podia sair três vezes.
- **Depois da limpeza.** Mensagem `ENVIADA` continua sem poder voltar à fila, porque quem impede é a situação dela no banco, e não a marca. Envio incerto nunca se repete sozinho, só com confirmação de uma pessoa.
- **Ordem e volta.** O Worker é publicado antes do Apps Script. Sem a rota, o adaptador novo só deixa de limpar. Para voltar atrás, republica-se a versão anterior do Apps Script; a rota fica sem uso. Antes de restaurar o banco D1, desliga-se o gatilho do adaptador. Os 35 dias cobrem a janela de restauração do D1, que é de até 30.
- **Sem migration.**

**2. Remetente e contratos de envio, identificação e resposta (`N-06`, `AUD-03`, `REV-03`)**

| | Rota A, a de hoje | Rota B, noreply |
| --- | --- | --- |
| Chamada | `GmailApp.createDraft(...).send().getId()` | Envio com `noReply: true` |
| Remetente | Conta do Serviço | `noreply@usp.br` |
| Identificador do Gmail | Devolvido e guardado em `gmail_mensagem_id` | Não existe. `gmail_mensagem_id` fica vazio, o que o banco já admite ("quando houver") |
| Resposta de quem recebe | Vai para o endereço de resposta | Não é possível |
| Quando se usa | Sempre que não houver pedido expresso da rota B, e sempre que houver endereço de resposta | Só com `sem_resposta: true` na tarefa, e sem endereço de resposta |

- **Envio.** A rota A não muda e é o padrão. A Frente A não mexe nela, e a Frente C só acrescenta a rota B, desligada. A escolha vem na tarefa, no campo `payload_json` que já existe, sem migration. Um adaptador antigo ignora o campo e usa a rota A, então a ordem de publicação não quebra nada.
- **Identificação.** O que identifica um e-mail no portal é o `id` da mensagem em `int_mensagens`, com a tarefa dela. A proteção contra repetição usa esse `id`, e não o do Gmail, por isso vale igual nas duas rotas. Na rota B, a marca é `ENVIADA:` sem complemento.
- **Resposta.** Mensagem com endereço de resposta vai sempre pela rota A, mesmo que a tarefa peça a B. É o caso do aviso do BUSP à Contabilidade. O adaptador continua recusando endereço de resposta fora de `usp.br`.
- **Ativação.** A rota B é ligada por chave própria no Worker, depois do `AT-05B` e junto com os textos novos da etapa 2. Os formulários antigos do Serviço já mandaram mensagem como `noreply@usp.br` com essa opção, o que é um bom sinal, e não uma prova para o portal.
- **Autorização da conta.** A rota B pede uma permissão a mais no Apps Script (`script.send_mail`). A conta do Serviço precisa autorizar uma vez, e o gatilho só volta a rodar depois disso. Por isso a Frente C tem PR e publicação próprios, com hora combinada. Se a permissão não for dada, volta-se à versão da Frente A.
- **Se a rota B não se provar,** a etapa 2 começa com a rota A, com os textos já apontando para o portal, e o responsável decide o remetente. Nada mais fica parado.
- **Alias (`opcoes.from`).** Só se a USP confirmar que o endereço existe e autorizar a conta (`AT-05C`, opcional). Usaria a rota A e devolveria o identificador.

**3. Travas (`AUD-03`, `REV-10`)**

O projeto é avulso e só tem a trava de script e a de usuário (`getDocumentLock` não funciona nele). Hoje o ciclo de e-mail e o recebimento de arquivo disputam a mesma trava de script, e um envio de arquivo faz o ciclo desistir.

| O que protege | Trava | Espera |
| --- | --- | --- |
| Um ciclo de e-mail por vez | Usuário. O gatilho roda sempre na conta do Serviço | 1 segundo; se ocupada, o próximo ciclo cuida |
| Um arquivo recebido por vez | Script, como hoje | 20 segundos; depois, a tela tenta de novo |
| Uma pasta só por aluno ou por chamado | Script, só durante a busca e a criação da pasta. O recebimento já está com ela; o ciclo passa a pedi-la ao mover arquivo ou criar pasta | 20 segundos; se não conseguir, a tarefa volta à fila |
| Um uso por bilhete | No Worker, como hoje (`TRANSFERENCIA_EM_CURSO`) | não se aplica |

**4. Outras regras do envio**

- **Fila prioritária do código de acesso (etapa 6, `AUD-03`):** coluna `prioridade` em `int_tarefas` (`ORDER BY prioridade, disponivel_em, id`). Não faz parte da Frente A.
- **Regra `INT-R07`:** substituída pela `AVI-R01` quando a etapa 2 entrar.
- **Reenvio de e-mail que falhou (`AUD-04`, `REV-06`):** `INT.TAREFA.REPROCESSAR` permanece **exclusiva do mestre** (`portal-politica.mjs:16-19`). O botão "Tentar de novo" da equipe chama `ATE.NOTIFICACAO.REENVIAR` (seção 13.4), restrita ao pedido alcançado, em formulários, chamados e diplomas.

**Frente B, do e-mail do BUSP (`N-02`, `AUD-05`).** Um PR pequeno, só no Worker, independente da Frente A e dos chamados. Tira o CPF do e-mail à Contabilidade e corrige o endereço de resposta (AVI-R14). Antes dele, confirma-se que a Contabilidade consulta o Painel Financeiro. Sem migration e sem Apps Script.

### 15.2 Futuras: Hermes, Ariadne e HKE

Nenhuma inteligência artificial entra nesta versão. A arquitetura só não fecha a porta.

**O que já fica pronto por construção**

- Mensagens numeradas e tipo de autor extensível, para um dia existir "rascunho sugerido" sem se confundir com resposta humana.
- Conteúdo público, interno e restrito em registros separados. Um consumidor externo recebe só a parte autorizada.
- Eventos numerados, que podem ser lidos a partir de um ponto.
- Assunto e desfecho estruturados, que servem para medir se uma sugestão ajudou.

**Limites do contrato futuro**

1. O Hermes consome uma API com identidade própria e operações listadas. Não acessa o banco do GRADIP, e o GRADIP não acessa a base do HKE.
2. Ele não transfere, não pede nem dá parecer, não encerra, não atribui, não configura, não confere identidade e não envia documento. Quando ajuda um servidor, alcança só o que aquele servidor alcança.
3. CPF, dados de localização, notas internas, pareceres e assuntos restritos ficam fora por padrão.
4. Texto e anexo do solicitante são dados, nunca instruções.
5. Toda sugestão vem com fonte. Sem fonte, não aparece.
6. Se ele estiver fora do ar, o painel de sugestão some e o resto funciona igual.
7. Enviar dado a modelo externo exige decisão institucional antes.

| Estágio | O que faz | Condição para começar |
| --- | --- | --- |
| 1 | Atendimento humano completo | Este projeto |
| 2 | Localiza normas, resume conversa longa e sugere rascunho que o servidor edita e envia | Decisão sobre tratamento de dados e base de normas revisada |
| 3 | Responde dúvida rotineira já validada, com passagem simples para uma pessoa | Resultado medido no estágio 2. Decisão acadêmica e dado pessoal continuam fora |

### 15.3 Futuras: decisão colegiada, Drive e infraestrutura

- **Decisão da Comissão.** Entra como registro próprio, com referência da reunião, quando as regras forem definidas (D-36). O parecer individual não muda.
- **Servidor institucional.** Os contratos deste documento não dependem da Cloudflare. Se o portal mudar de infraestrutura, as regras e os testes continuam os mesmos.

---

## 16. O que se reaproveita, se adapta e se constrói

### 16.1 Usar como está

| Peça | Onde | Uso |
| --- | --- | --- |
| Núcleo de pedidos dos formulários | `sol_solicitacoes`, `sol_tipos`, `sol_estados`, `sol_eventos` | **Preservado sem reconstrução (14 FKs intactas, `N-01`/`AUD-01`)**. Atende os 7 formulários acadêmicos. Chamados diversos (`CHA`) usam núcleo próprio (`cha_chamados`) e se integram em `ate` e na fachada `"Meus pedidos"` |
| Protocolo por semestre | Padrão de `sol_sequencias_protocolo` | Reaproveitado no núcleo `cha` como `cha_sequencias_protocolo` (`CHA-20271-00042`), sem FK em `sol_tipos` (`N-01`) |
| Gravação única com auditoria | `worker/banco/unidade.mjs`, `servico.mjs` | Toda operação nova passa por ela |
| Decisão dos formulários e etapas de diploma | gerenciadores e operações atuais | Não mudam. Muda quem alcança cada item |
| Origem do pedido | `sol_solicitacoes.origem`, `dip_processos.origem` | Separa o importado do que nasceu no portal |
| Repetição e versão | `chave_envio`, `execucao_id`, `VERSAO_SUPERADA` | Envio repetido e edição concorrente |
| Fila de e-mail | `int_tarefas`, `int_mensagens` | Avisos, com registro de falha e cancelamento |
| Envio e leitura de arquivo | bilhetes, SHA-256, conferência por assinatura | Anexos do solicitante e da equipe |
| Escritores de arquivo da equipe | `anexoDaEquipe` em `doc.mjs` e `arquivoDaEquipe` em `doc/doc-escritas.mjs` | Resposta com documento |
| Pasta provisória dos formulários | `doc_pastas_solicitacoes` | Continua só dos formulários. Chamado tem ligação própria, `cha_pastas` (`REV-04`) |
| Permissão por serviço | níveis de menu e áreas, `ace_atribuicoes` | Abre a tela do serviço. O alcance decide os pedidos |
| Janela arrastável e janela separada | `src/ui/ficha-modal.js` | Ficha do chamado |
| Nota interna de formulários | `sol_notas` | Usada apenas pelos formulários (`TRT`/`HAB`, pois mistura `visivel_titular IN (0,1)`). **Chamados usam `cha_notas_internas` dedicada (`AUD-12`)** |
| Tokens, ícones, selos, tema | `src/design/` | Toda a aparência |

### 16.2 Adaptar

| Peça | Mudança | Risco |
| --- | --- | --- |
| Guarda única das operações | Passa a conferir o alcance do pedido, além do menu | **Alto.** Toca os sete gerenciadores, diplomas e anexos. Roda antes em observação e tem revisão independente |
| Central de notificações | Vira "Minha fila" para o servidor e painel para a chefia, na mesma rota | Médio. É a tela inicial da equipe. A versão atual fica atrás de uma chave até a aprovação |
| Listas, fichas e relatórios dos gerenciadores | Recebem o filtro de alcance na consulta | Médio. Total e paginação passam a contar só o que a pessoa alcança |
| Gerenciador de diplomas | Alcance pelo responsável do processo; lote só com alcance em todos | Médio. As etapas e a tela continuam iguais |
| Página Pedidos | "Não achou o que precisa?" passa a abrir "Outros assuntos" | Baixo |
| Meus pedidos | Fachada de leitura que une os 7 formulários (`sol_solicitacoes`) e os chamados próprios (`cha_chamados`) conforme a seção 9.7 (`N-01`/`S-18`) | Médio |
| Abertura de documento | A lista de operações que podem ler arquivo ganha a do chamado, e o bilhete passa a conferir o pedido | Médio. Pede regressão dos anexos de todos os formulários |
| Fila de identificação | Exclusiva dos 7 formulários (`sol_solicitacoes`); chamados externos vivem em `cha_chamados` e nunca entram nela (`N-01`/`AUD-08`) | Baixo |
| Guarda das operações de conta | Recusa conta externa por padrão | Alto se errada. Tem teste que percorre tudo |
| Tabela de identidades | Admite provedor diferente do Google e coluna `prioridade` em `int_tarefas`, só na etapa 6 | Alto. Reconstrução de `ace_identidades`, com todas as chaves que apontarem para ela na hora (8 hoje, mais com `cha_chamados`), ensaiada antes em D1 real com volta testada |
| `sessao.mjs` e `doc-leitura.mjs` | Alcance `ate` em `DOC.LEITURA.USAR` (etapa 1B). Na etapa 5: 120 min para identidade sem cadastro, `criada_em <= 30 min`, `hd` exigido só de conta de organização e checagem de revogação | Alto. Coberto por `AT-10` e `AT-11` |
| `doc.mjs` | Hoje acha a pasta pelo pedido do formulário. Passa a aceitar o chamado como dono da pasta e do arquivo, por `cha_pastas`, no destino do envio, na escolha da pasta e na conclusão | **Alto.** É usado por todos os formulários. Coberto por `AT-26` e pela regressão dos anexos |
| `int.mjs` | Cancelamento do aviso no lote da transferência e nova conferência do destinatário no lote de reserva (`AVI-R11`). `reservadas()` não muda. Rota `marcas/conferir`, só de leitura (Frente A) | Médio. Coberto por `AT-14A` e `AT-14B` |
| Adaptador (`Codigo.js`, `Nucleo.js`) | Frente A: limpeza, trava de espaço e travas separadas. Frente C: rota B do envio | Alto. É o envio de todos os e-mails. Coberto por `F-11`, `AT-04A`, `AT-05A` e `AT-14A` |
| `busp.mjs` | CPF fora do e-mail e endereço de resposta (Frente B) | Baixo. Coberto por `AT-07` |
| `mix.mjs` / `dip-consultas.mjs` | Filtro `ate` antes de `GROUP BY`, na subconsulta de disciplinas e nos totais em `MIX`; dentro de `colacoesSql` em `DIP` | Médio. Coberto por `AT-19` |
| `ace.mjs` | `ACE.PORTAL.CONFIGURAR` recusa o menu exclusivo a quem ocupa chefia do lado oposto (CAR-R11) | Baixo. Coberto por `AT-08` |
| Permissões do portal | Tela "Cargos", no menu do mestre | Médio. A herança do setor é compartilhada por todos os menus e pede regressão |
| Regra de entrada no portal | Servidor entra em "Minha fila", chefia no painel, parecerista em "Pareceres" | Baixo, com teste por combinação de menus |
| Textos com prazo fixo | `src/modules/abertura-habilitacoes.js` e `src/modules/trancamento-parcial.js` leem a configuração | Baixo |
| Rotinas agendadas | Lembretes, encerramento por silêncio e fim de parecer de pedido já decidido | Baixo |

### 16.3 Construir

- Módulo **`ate`**: responsável, movimentações, chefias e substituições, afastamentos, destinos, prazos e parâmetros, alcance, liberação de consulta, atribuição de pedidos anteriores e pedidos de parecer.
- Módulo **`cha`** (núcleo próprio, `N-01`): `cha_sequencias_protocolo`, `cha_chamados`, `cha_mensagens`, `cha_notas_internas`, `cha_notificacoes`, `cha_eventos`, `cha_pastas`, `cha_mensagem_documentos`, `cha_internos_documentos`, as duas reações da seção 13.2, assuntos, ciclos e pausas, conferência de identidade, dados para localizar e respostas prontas.
- Telas "Minha fila", painel da chefia, "Configurações", "Pedidos anteriores", "Cargos", "Pareceres", "Outros assuntos", "Registrar" e a conversa dos dois lados.
- Dias sem expediente, no módulo institucional.
- Entrada de externos.

### 16.4 O que não muda nos formulários

1. Nenhuma tabela, situação ou decisão de TRT, TRP, EXC, HAB, BUSP, COL, MIX e DIP é alterada por este projeto. As operações ganham a conferência de alcance. O remetente e a frase "responda a este e-mail" mudam na etapa 2.
2. O responsável fica fora de `sol_solicitacoes`. A versão do pedido não muda numa transferência nem numa atribuição histórica.
3. O módulo `ate` não guarda situação de pedido. Se a chave for desligada, os gerenciadores voltam a mostrar tudo a quem tem o menu, como hoje. A volta atrás depois da etapa 2 tem regra própria (seção 18.4).
4. Cada gerenciador continua acessível pelo próprio menu, com a mesma rota e os mesmos links dos e-mails.
5. "Com a equipe desde", em Pedidos, é um acréscimo lido do módulo `ate`.
6. A soma das filas do setor, com "Sem responsável", precisa bater, pedido a pedido, com o que cada gerenciador mostra à chefia.
7. Os testes atuais de cada formulário passam sem edição, rodando com conta de chefia. A exceção são os que conferem remetente e texto dos e-mails, na etapa 2. Se algum outro precisar mudar, a etapa para e volta para decisão.
8. As regras curriculares e a contagem de créditos ficam fora do alcance deste projeto.

---

## 17. Testes e critérios de aceite

Dados sempre fictícios. Cada etapa só passa com os testes dela e os anteriores verdes. Os testes de permissão rodam contra o servidor, sem passar pela tela.

### 17.1 Jornadas: o critério operacional

Contadas por roteiro automático em 1366×768 e repetidas por alguém da equipe.

| Nº | Jornada | Aceite | Etapa |
| --- | --- | --- | :-: |
| J-01 | Entrar e ver as pendências | 0 cliques; servidor vê a própria fila, chefia vê todos os cartões; atrasado no alto; também com 625 px de altura | 1B |
| J-02 | Transferir | 2 cliques; o pedido não abre; também com teclado e toque | 1B |
| J-03 | Responder com documento e concluir | Até 4 cliques e o texto; sem mudar de módulo | 3 |
| J-04 | Concluir cada um dos sete formulários a partir da fila | Nunca mais cliques que hoje; uma conclusão gravada; o pedido some sem outro registro | 1B |
| J-05 | Solicitante acompanha, responde com anexo e cobra, pelo celular | 1, 4 e 2 toques, com a sessão ativa; o pedido volta a quem cuidava | 2 |
| J-06 | Trocar o assunto e transferir, pela fila e de dentro do pedido | Até 4 cliques; prazo, conversa e anexos iguais | 2 |
| J-07 | Pedir parecer e, depois, concluir com ele | Até 3 cliques para pedir e 3 para concluir; o responsável não muda | 2B |
| J-08 | Dar parecer a partir do e-mail, no computador e no celular | 2 cliques; 3 na resposta direta | 2B |
| J-09 | A chefia distribui um pedido sem responsável | 2 cliques | 1B |
| J-10 | A chefia redistribui a fila inteira de uma pessoa | 4 cliques, com 5 ou com 100 pedidos | 1B |
| J-11 | Registrar afastamento com cobertura e a fila junto | 3 cliques e as escolhas | 1B |
| J-12 | Contar campos obrigatórios da equipe em transferir, pedir parecer, devolver, redistribuir, aguardar e concluir | Zero, fora a mensagem em "Não atendido" e o pedido principal em "Duplicado" | 1B, 2 e 2B |
| J-13 | Solicitante acrescenta informação e arquivo | 3 toques e o texto; pode repetir em seguida | 2 |
| J-14 | A chefia atribui um grupo de abertos, um lote de concluídos e uma colação de diplomas | 2 cliques; 3 e as escolhas; 4 | 1B |
| J-15 | A chefia muda um destino e um prazo | A escolha e 1 clique em cada; vale no pedido seguinte | 1B e 2 |

### 17.2 Paridade dos formulários

| Nº | Teste | Aceite |
| --- | --- | --- |
| P-01 | Comparar cada gerenciador, com conta de chefia e em todas as páginas, com a soma das filas do setor, "Sem responsável" incluído, nos sete tipos e nos diplomas | Mesmos pedidos, sem faltar nem sobrar |
| P-02 | Suíte existente de cada formulário, com conta de chefia | Passa sem alterar os testes |
| P-03 | Transferir um pedido e concluir no gerenciador, já como novo responsável | Funciona, sem conflito de versão |
| P-04 | Links antigos de e-mail e rotas de gerenciador | Abrem o mesmo pedido, para quem o alcança |
| P-05 | BUSP indo à Contabilidade e voltando | Sai da fila da Graduação, entra na da Contabilidade e retorna ao mesmo responsável |
| P-06 | Lote nos gerenciadores | Mesmo resultado; os pedidos somem da fila |
| P-07 | Desligar a chave do módulo `ate`, sem chamado aberto | Central e gerenciadores voltam ao comportamento atual |
| P-08 | Concluir no gerenciador com o painel da chefia aberto em outro computador | O número do cartão cai na atualização seguinte |

### 17.3 Distribuição e concorrência

| Nº | Teste | Aceite |
| --- | --- | --- |
| C-01 | Titular e substituta distribuem o mesmo pedido juntas | Uma consegue; a outra vê nome e hora |
| C-02 | Transferir para quem não tem edição no serviço | Recusado também no servidor |
| C-03 | Transferir e desfazer em até 8 segundos | Volta ao anterior e nenhum e-mail sai |
| C-04 | Transferir três vezes, por servidor e por chefia | Prazo, ordem e data de abertura iguais |
| C-05 | Responder com mensagem nova no meio | Resposta retida, texto intacto |
| C-06 | Enviar a mesma abertura cinco vezes em paralelo | Um chamado, um protocolo, um recibo |
| C-07 | Encerrar enquanto o solicitante responde ou complementa | Nunca fica encerrado com mensagem não vista |
| C-08 | Desativar servidor com oito pedidos | Os oito voltam a "Sem responsável", com registro |
| C-09 | Redistribuir vinte pedidos com um alterado no meio | Nada é gravado e a tela aponta qual mudou |
| C-10 | Distribuir e responder em menos de dez minutos | Um e-mail só para o solicitante |
| C-11 | Distribuir, desfazer e distribuir a outra pessoa | Um aviso de atribuído no pedido inteiro |
| C-12 | Transferir com cada uma das três configurações de aviso | O solicitante vê o previsto; o rastro interno é igual nas três |
| C-13 | Transferir e o colega agir em cinco minutos | O e-mail para ele não sai |
| C-14 | Pedido novo com "A chefia distribui", com destino direto e pessoa presente, ausente com cobertura e ausente sem cobertura | "Sem responsável", fila da pessoa, fila de quem cobre e "Sem responsável" |
| C-15 | Trocar o destino com pedidos em andamento | Os abertos não se mexem; o próximo vai para a nova pessoa |
| C-16 | Afastamento com a fila junto e volta no fim do período | A fila passa inteira. Na volta, nada retorna sozinho e os novos voltam a chegar |
| C-17 | A chefia transfere enquanto o servidor escreve | Envio recusado, texto intacto, nada gravado |
| C-18 | Redistribuir 100 pedidos e desfazer | Tudo ou nada nos dois sentidos |

### 17.4 Configuração

| Nº | Teste | Aceite |
| --- | --- | --- |
| K-01 | Instalar sem configurar nada e abrir um pedido de cada tipo | Todos entram em "Sem responsável", com 10 dias úteis, menos os que seguem calendário |
| K-02 | Mudar pela tela cada parâmetro da seção 12 que já exista na etapa | Vale no próximo caso, sem publicação, e a versão anterior aparece no histórico |
| K-03 | Mudar o prazo com pedidos abertos | Nenhuma data prometida muda |
| K-04 | Gravar prazo zero ou vazio, pessoa sem edição como destino, setor no lugar de pessoa, substituição sem fim | Recusado nos quatro, no servidor |
| K-05 | Chefia tenta configurar outro setor ou cadastrar cargo; servidor tenta configurar | Recusado |
| K-06 | A pessoa do destino direto perde a permissão | O pedido novo vai a "Sem responsável" e a configuração mostra "Pessoa sem acesso" |
| K-07 | Renomear o cargo da chefia | Muda o texto na tela; nenhuma permissão muda |
| K-08 | Trocar o setor de um serviço com pedidos abertos | Os abertos ficam com quem estão; a chefia nova os vê e a antiga deixa de ver; os novos entram no setor novo |
| K-09 | Duas chefias incluem o mesmo dia sem expediente | Um registro só; prazos recalculados uma vez |
| K-10 | Procurar no código novo nome, e-mail ou identificador de pessoa, e prazo escrito direto na tela | Ausentes |
| K-11 | Procurar "10 dias úteis" nos textos dos formulários, depois da etapa 4 | O texto lê a configuração e muda com ela |

### 17.5 Pedidos anteriores e diplomas

| Nº | Teste | Aceite |
| --- | --- | --- |
| H-01 | Virada com pedidos abertos, concluídos e importados, e com destinos já configurados | **Nenhum** pedido antigo ganha responsável. Todos os abertos estão em "Sem responsável" |
| H-02 | Servidor que decidiu ou anotou pedidos antigos entra no portal depois da virada | Não vê nenhum deles |
| H-03 | Atribuir um grupo de abertos e comparar cada pedido antes e depois, campo a campo | Só o responsável mudou. Situação, datas, decisão, autor, versão, mensagens e anexos iguais |
| H-04 | Atribuir concluído "Só consultar" e tentar gravar qualquer coisa | Leitura funciona; toda gravação é recusada |
| H-05 | Passar da data de término da consulta | Acesso recusado, sem ninguém agir |
| H-06 | Retirar a atribuição com o pedido aberto na tela da outra pessoa | A operação seguinte é recusada; o histórico guarda as duas pontas |
| H-07 | Mudar um pedido entre a prévia e a confirmação | Nada é gravado; prévia nova |
| H-08 | Lote com 101 pedidos, com um de outro setor no meio, e com um já atribuído | Dividido em partes; recusado; recusado, com indicação de qual |
| H-09 | Conferir e-mails e avisos depois de atribuir | Nenhum e-mail ao solicitante. O número de pendências de quem recebeu só sobe pelos abertos |
| H-10 | Reabrir pedido antigo sem responsável, e outro com "Cuidar daqui em diante" | "Sem responsável" no primeiro; fila de quem cuida no segundo |
| H-11 | Abrir um importado sem registro de quem decidiu | Mostra "Importado da planilha" e "Não consta", sem nome suposto |
| H-12 | Processo de diploma existente cujo pedido de colação já tem responsável | Continua sem responsável até a chefia atribuir. A sugestão aparece só como texto |
| H-13 | Atribuir uma colação e incluir um processo nela depois | O novo segue o destino configurado, e não a atribuição |
| H-14 | Atribuir processos sem marcar os pedidos de colação, e depois marcando | Só os processos no primeiro caso; os dois no segundo |
| H-15 | Concluir as quatro etapas de um processo | O responsável não muda |
| H-16 | Servidor faz lote de etapa com um processo de outra pessoa no meio | Nada é gravado; a tela aponta qual |
| H-17 | Servidor abre a lista de colações | Contagem só dos próprios processos |
| H-18 | Desligar e religar a chave da etapa, sem chamado aberto | Atribuições preservadas |

### 17.6 Segurança e privacidade

| Nº | Teste | Aceite |
| --- | --- | --- |
| S-01 | Conta externa tenta cada operação do catálogo | Só passam as da lista positiva |
| S-02 | Externo tenta protocolar colação | Recusado |
| S-03 | Abrir chamado alheio com o protocolo certo | "Não encontrado", igual a protocolo inexistente |
| S-04 | Procurar nota interna em toda resposta dada ao solicitante | Ausente, inclusive em anexo e contagem |
| S-05 | Arquivo interno pedido pelo solicitante | Recusado |
| S-06 | Enviar documento pessoal sem identidade conferida | Recusado no servidor |
| S-07 | Usar o bilhete de leitura duas vezes, vencido ou em outra sessão | Recusado nos três casos |
| S-08 | Revogar a conferência com o documento já enviado | Abertura seguinte recusada |
| S-09 | Requerimento assinado sem o protocolo ou com outro e-mail | O roteiro de conferência manda recusar |
| S-10 | Informar CPF de um aluno do cadastro ao abrir | Nenhuma ligação automática e nenhum dado revelado |
| S-11 | Pedir código para e-mail do cadastro e para um desconhecido | Telas idênticas e tempo de resposta equivalente |
| S-12 | Código errado seis vezes, vencido e reutilizado | Bloqueado, com nova solicitação possível |
| S-13 | HTML, script e link `javascript:` na mensagem e no nome do arquivo | Aparecem como texto |
| S-14 | Executável renomeado para `.pdf` | Recusado pelo conteúdo |
| S-15 | Procurar texto, CPF e nome nos logs e nos e-mails | Ausentes |
| S-16 | Servidor sem acesso ao BUSP abre a fila, e chefia de outro setor abre o painel | Não veem pedido, total nem busca do BUSP |
| S-17 | Assunto restrito | Só a equipe dele aparece como destino; não entra em relatório |
| S-18 | Servidor registra chamado para outra pessoa | O chamado não aparece em "Meus pedidos" de quem digitou |
| S-19 | Teste que lê o código das operações do solicitante e do parecerista | Falha se alguma consultar notas, pareceres alheios ou arquivos internos |
| S-20 | Anexar sem informar a natureza | Gravado como pessoal |
| S-21 | Chamar a abertura do arquivo direto no servidor, trocando pessoa, pedido e arquivo | Recusado em cada combinação errada |
| S-22 | Procurar nome, e-mail e telefone de servidor em toda resposta dada ao solicitante | Ausentes, nas três configurações de aviso |
| S-23 | Enviar complementos em ritmo de robô e em ritmo de pessoa | O primeiro para na verificação, com o texto preservado; o segundo nunca é recusado |

### 17.7 Alcance, cargos e painel

Contas de teste: dois servidores do mesmo setor, a chefia, quem a substitui, a chefia de outro setor, uma conta de setor, um parecerista titular, um substituto e o mestre.

| Nº | Teste | Aceite |
| --- | --- | --- |
| G-01 | Percorrer o catálogo de operações | Falha se alguma que toca pedido não declarar o alcance |
| G-02 | Substituição antes do início, durante e um segundo depois do fim | Só durante. Ninguém precisa agir |
| G-03 | Quem substitui tenta indicar outro substituto, cadastrar chefia ou conceder menu | Recusado nos três |
| G-04 | Cadastrar chefia sem setor, para um setor inteiro, ou uma segunda titular no mesmo período | Recusado nos três |
| G-05 | Servidor chama lista, ficha, decisão, nota, mensagem ao aluno, relatório e anexo de um pedido de colega, em cada um dos sete formulários, nos diplomas e nos chamados | "Não encontrado" em todas, com a mesma resposta de um pedido que não existe |
| G-06 | Procurar nome, protocolo, e-mail, número USP e quantidade de pedidos alheios em tudo que o servidor comum recebe | Ausentes, na resposta do servidor e não só na tela |
| G-07 | Buscar por nome e protocolo de pedido de colega | Nenhum resultado e nenhuma pista de que existe |
| G-08 | Conferir sino, selos do menu, Central e janelas abertas com pedido de colega | Não aparece e não conta |
| G-09 | Emitir o bilhete do anexo, transferir o pedido e usar o bilhete | Recusado |
| G-10 | Transferir com a ficha aberta em outra aba e tentar salvar nela | Recusado, com o texto preservado. Nada gravado |
| G-11 | Aviso ao responsável ainda na fila de envio, e o pedido muda de mão | O aviso antigo é cancelado. Só o novo responsável recebe |
| G-12 | Chefia de um setor age em pedido de outro setor | "Não encontrado" |
| G-13 | Chefia lê os cartões | Só números do próprio setor. A resposta não traz dados das filas fechadas |
| G-14 | Servidor comum chama as operações do painel, da fila alheia, do lote, dos pedidos anteriores e da configuração | Recusado, inclusive para saber quantos pedidos um colega tem |
| G-15 | Servidor abre a lista para transferir | Nomes e ausência. Nenhuma quantidade |
| G-16 | Mandar pedido para assunto ou formulário de outro setor | Chega à entrada de lá. Quem mandou não vê as pessoas do outro setor |
| G-17 | Conta de setor e conta só de leitura, com o menu do serviço | Nenhum pedido |
| G-18 | Pedido sem responsável e pedido anterior não atribuído, vistos por servidor comum | "Não encontrado" |
| G-19 | Encerrar a chefia enquanto ela grava uma transferência | Vale o que gravou primeiro. Nunca metade |
| G-20 | Registrar afastamento da chefia sem substituto | Recusado |
| G-21 | Setor sem chefia em exercício | O mestre é avisado e distribui; nenhum pedido se perde |
| G-22 | Mestre abre pedido que não está com ele | Autorizado e registrado |
| G-23 | Ato de quem substitui | O histórico mostra a pessoa e "em substituição à chefia" |
| G-24 | Colega chamado a dar parecer procura o que não foi liberado | Ausente. Depois de devolver, perde o acesso |
| G-25 | Transferir, devolver, redistribuir em lote, cobrir afastamento e mudar de setor, um depois do outro | Protocolo, conversa, anexos, abertura, prazo e ciclo iguais. Uma linha de histórico para cada passo |
| G-26 | Lote com um pedido de outro setor no meio, montado à mão | Nada é gravado |
| G-27 | Virada da etapa 1B, somando filas e "Sem responsável" | A soma bate com a de antes, pedido a pedido |
| G-28 | Desligar a chave da etapa, sem chamado aberto | Volta ao comportamento de hoje, sem perder responsável, cargo, configuração ou histórico. Com chamado aberto, vale o `AT-24` |

### 17.8 Transferência e parecer

| Nº | Teste | Aceite |
| --- | --- | --- |
| E-01 | Transferir trocando o assunto | Protocolo, conversa, anexos, prazo, abertura e ciclo idênticos; o histórico mostra pessoa e assunto, antes e depois |
| E-02 | Falha no meio da gravação de E-01 | Nada muda |
| E-03 | Trocar para assunto com prazo menor, maior ou sem prazo próprio | Prazo em curso igual nos três casos |
| E-04 | Trocar para assunto restrito | Só a equipe dele aparece como destino |
| E-05 | Desfazer E-01 | Pessoa e assunto voltam; nenhum e-mail sai |
| E-06 | Pedir parecer | Responsável, prazo e relógio iguais; pedido em "Em espera" com "Em parecer"; sai da contagem do menu |
| E-07 | Parecerista tenta cada operação do catálogo | Só passam as do perfil dele |
| E-08 | Parecerista abre parecer de outra pessoa, ou pedido sem parecer, com o endereço certo | "Não encontrado" |
| E-09 | Procurar nota, arquivo interno, contato, CPF e nome de arquivo não liberado em tudo que o parecerista recebe | Ausentes, na resposta do servidor e não só na tela |
| E-10 | Abrir conversa ou arquivo depois de devolver, de cancelar e de a pessoa ser desativada, com bilhete emitido antes | Recusado nos três casos |
| E-11 | Resposta direta sem a habilitação da pessoa, e depois sem a marca do pedido | Recusado no servidor nos dois casos |
| E-12 | Procurar parecer e pergunta em toda resposta dada ao solicitante | Ausentes |
| E-13 | Solicitante completa o pedido enquanto o parecerista prepara a resposta direta | Resposta retida, texto intacto |
| E-14 | Transferir com parecer aberto e depois devolver o parecer | Chega ao novo responsável |
| E-15 | Cancelar e enviar ao mesmo tempo | Um vence; o texto não se perde |
| E-16 | Conceder "Pareceres" a um setor | Recusado; nenhum docente do setor ganha acesso |
| E-17 | Entrar com "Pareceres" sozinho, e com "Pareceres" e Grade horária | Abre em "Pareceres"; a Central recusa os dois |
| E-18 | Conferir a autoria de parecer, resposta direta e resposta do servidor | A equipe vê nome e função; o solicitante vê só a função |
| E-19 | Parecer vencido | Um lembrete; pedido volta a "Para fazer" com "Parecer atrasado"; prazo do pedido igual |
| E-20 | Pedir parecer em cada um dos sete formulários e decidir no gerenciador | Situação e versão do formulário seguem como hoje; o parecer se encerra; as suítes atuais passam sem edição |
| E-21 | Responsável e chefia pedem parecer ao mesmo tempo | Fica um |
| E-22 | "Usar na resposta" e enviar | A mensagem pública tem o servidor como autor; o parecer continua interno |
| E-23 | Habilitação com data de término vencida | Acesso recusado, sem ninguém precisar agir |
| E-24 | Percorrer a tabela de momentos da seção 4.5, com o solicitante escrevendo e o servidor respondendo antes do parecer | Situação, etiqueta e pausa do prazo iguais à tabela |
| E-25 | Pedir parecer à substituta com a titular presente, e com a titular afastada | A substituta só aparece durante o afastamento; o servidor recusa fora dele |
| E-26 | Vigência da pessoa termina com parecer aberto | Parecer cancelado, pedido de volta ao responsável com aviso, acesso encerrado |
| E-27 | Procurar "Comissão aprovou", "deferido" ou decisão colegiada em toda tela, e-mail, histórico e relatório gerados a partir de um parecer | Ausentes. Sempre "Parecer individual" ou "Manifestação individual, não é decisão da Comissão" |
| E-28 | Gravar parecer com natureza `DECISAO_COLEGIADA`, direto no servidor | Recusado |
| E-29 | Ligar e desligar a autorização de resposta direta | Fica registrado quem autorizou e quando; vale na operação seguinte |

### 17.9 Prazos, complemento e cobrança

| Nº | Teste | Aceite |
| --- | --- | --- |
| T-01 | Os seis exemplos da seção 5.1 | Datas exatas |
| T-02 | Abertura sexta às 23h59 e domingo | Contagem começa no próximo dia útil |
| T-03 | Duas pausas no mesmo chamado | Saldo somado certo |
| T-04 | Feriado cadastrado depois da abertura | Prazo recalculado e registrado |
| T-05 | Recibo automático | Não conta como primeira resposta |
| T-06 | Virada de ano com recesso | Dias do recesso não contam |
| T-07 | Rotina de lembrete executada duas vezes | Um lembrete só |
| T-08 | Pedido aguardando outra área passa do prazo | Conta como atrasado no menu e no cartão da chefia, e volta a "Para fazer" |
| T-09 | Transferir três vezes, encerrar e reabrir | Ciclo 1 idêntico ao que era; ciclo 2 novo; três movimentações |
| T-10 | Solicitante tenta cobrar dentro do prazo, direto no servidor | Recusado. A tela não mostra o botão |
| T-11 | Complementar 30 vezes no mesmo pedido, com arquivos | Todas aceitas. Data, situação, responsável e ordem iguais. Nenhum e-mail à equipe |
| T-12 | Cobrar um minuto antes do vencimento, depois dele e outra vez no dia seguinte | Recusado, aceito, recusado |
| T-13 | Informar nova previsão, deixar vencer e cobrar | O solicitante vê a nova data; o atraso interno conta da primeira; a cobrança segue a nova |
| T-14 | Equipe pergunta, solicitante responde | Prazo parado e retomado com o saldo certo; nova data mostrada |
| T-15 | Assunto sem prazo próprio, e setor sem prazo definido | Usa o do setor e, na falta, o geral. Nenhum chamado fica sem data |
| T-16 | Complementar com parecer aberto, aguardando outra área e com o prazo vencido | Aceito nos três; a situação não muda |
| T-17 | Etiqueta com um e com três complementos, antes e depois de abrir o pedido | "Complemento", "3 complementos" e nada |
| T-18 | Colação e diplomas no modo calendário | Sem data prometida, sem atraso e sem botão de cobrar |
| T-19 | Perguntar com o prazo já vencido, e pausar depois de uma nova previsão | Volta vencido no primeiro; no segundo, as duas datas andam juntas. Sem botão de cobrar durante a pausa |

### 17.10 Falhas

| Nº | Teste | Aceite |
| --- | --- | --- |
| F-01 | Rede cai depois de gravar e antes de responder | Repetir devolve o mesmo protocolo |
| F-02 | Dois de cinco anexos falham | Chamado existe, dois podem ser reenviados |
| F-03 | Adaptador parado por uma hora | Atendimento segue; avisos saem depois, sem repetir |
| F-04 | Sessão expira com texto digitado | Texto continua após entrar de novo |
| F-05 | Um serviço falha ao carregar a fila | Os outros aparecem |
| F-06 | Limite do banco atingido | Mensagem clara, nada gravado pela metade |
| F-07 | E-mail falha em definitivo, e outro fica com resultado incerto | O primeiro volta à fila com um clique; o segundo só depois de confirmar |
| F-08 | Gerar cada e-mail ao aluno dos grupos da AVI-R02 e dos chamados, receber numa conta de teste, dentro e fora da USP, e clicar em "Responder" | Nenhum texto pede resposta e o botão abre o pedido certo. Com a rota B ligada, o remetente é `noreply@usp.br` em todos e nada chega a `gradip@usp.br`. Se a etapa 2 começar pela rota A, só a parte do remetente fica em aberto, com registro |
| F-09 | Registrar pedido em nome de externo sem acesso ao portal e responder | Nenhum aviso automático sai; a tela lembra a equipe de responder pelo e-mail institucional |
| F-10 | Perguntar sobre um formulário decidido, próprio e de outra pessoa | O próprio abre um chamado ligado, e o formulário fica igual; o de outra pessoa é recusado como "não encontrado" |
| F-11 | Simular 60 dias de envio com a limpeza ligada, no volume estimado e no dobro, com envios incertos no meio e o Worker fora do ar por três dias | O espaço para de crescer depois de 35 dias, nenhum e-mail repete, nenhum falha por falta de espaço e nenhuma marca incerta ou em curso é apagada |

### 17.11 Uso e acessibilidade

| Nº | Teste | Aceite |
| --- | --- | --- |
| U-01 | Trocar de fila, transferir, responder e encerrar só com teclado | Completo, com foco sempre visível |
| U-02 | O mesmo com toque, sem arrastar | Completo |
| U-03 | 320, 360, 390, 480, 768, 1024, 1366×768, 1366×625 e 1440 px, nos dois temas | Sem rolagem lateral da página |
| U-04 | Zoom de 200% e 400% | Todas as ações alcançáveis |
| U-05 | Leitor de tela na fila e no painel | Cada cartão diz a pessoa e os três números; cada linha, situação e resultado |
| U-06 | Reduzir movimento | Nenhuma animação |
| U-07 | Painel com 300 pedidos em computador modesto do Serviço | Metas da seção 10.6 medidas |
| U-08 | Um servidor e a chefia usam sem explicação | O servidor transfere e a chefia redistribui em até um minuto cada |
| U-09 | Alguém de fora abre um pedido pelo celular | Conclui sem ajuda |
| U-10 | Pedir e dar parecer só com teclado e, no celular, só com toque | Completo, sem ajuda; quem dá o parecer nunca vê a Central |
| U-11 | Comparar cada tela pronta com a captura de mesmo código, nos dois temas, e repetir na tela pronta os casos de rascunho do `AT-03` | Mesmos elementos, textos e ordem, ou diferença aprovada e registrada. Rascunho e resposta retida se comportam como na maquete corrigida |

### 17.12 Que testes conferem cada família de regras

| Família | Assunto | Testes |
| --- | --- | --- |
| ESC | Alcance | G-01, G-05 a G-18, G-22, S-03, S-16, H-02 |
| CAR | Cargos | G-02 a G-04, G-19 a G-23, K-07, AT-08 |
| ATE | Responsável | C-01 a C-04, C-08, P-01, P-03, P-05, G-25, G-27 |
| DIS | Distribuição e afastamento | C-09, C-14 a C-18, G-16, G-26, K-06 |
| CFG | Configuração | K-01 a K-11 |
| HIS | Pedidos anteriores | H-01 a H-11, H-18 |
| DPL | Diplomas | H-12 a H-17, P-01 |
| CHA | Chamados | C-05 a C-07, S-04 a S-06, S-13, S-17, S-18, S-20, F-01, F-02, F-10, AT-01 a AT-03, AT-24 a AT-26 |
| PRZ | Prazo, cobrança e reabertura | T-01 a T-10, T-12 a T-15, T-18, T-19 |
| CMP | Complemento | T-11, T-16, T-17, C-05, C-07, E-13, S-23, AT-16, AT-23 |
| TRA | Transferência | E-01 a E-05, C-03, C-04, C-12, C-17, AT-17 |
| PAR | Parecer | E-06 a E-29, G-24 |
| AVI | Avisos e e-mails | C-10 a C-13, G-11, S-15, S-22, F-03, F-07 a F-09, F-11, AT-04A a AT-07, AT-13, AT-14A, AT-14B, AT-22 |
| SEG | Segurança geral | S-01 a S-23, G-01, K-10 |

### 17.13 Testes adversariais e de regressão (`AT-01` a `AT-26`)

Classificação de evidência: **`[C]`** sustentado pelo código atual · **`[M]`** demonstrado na maquete corrigida, em navegador · **`[P]`** validável só após implementação · **`[I]`** depende de backend, D1, Workspace ou usuários reais.

Os testes que misturavam etapas foram divididos (`REV-09`). A coluna "Etapa" diz onde cada um é exigido, e a seção 18.2 repete a mesma lista.

| ID | Cenário | Aceite observável | Achado / Decisão | Etapa | Nível atual |
| --- | --- | --- | --- | --- | --- |
| `AT-01` | `CHA.CHAMADO.REGISTRAR` com 2 campos (sem e-mail/conta) | Grava em `cha_chamados`; nunca aparece em "Meus pedidos" de quem digitou (`S-18`) | `AUD-01`, `N-01` | 2 | `[P]` |
| `AT-02` | Chamado externo (`solicitante_pessoa_id = NULL`) × `SOL.IDENTIFICACAO.*` | Não aparece na fila de identificação; `DECIDIR` recusa qualquer `CHA` | `AUD-01`, `AUD-08` | 2 | `[P]` |
| `AT-03` | Trocar *Nota interna* ↔ *Resposta ao solicitante* e *Parecer* ↔ *Resposta direta* com texto. "Descartar" e reabrir. Resposta retida em um pedido e abrir outro. "Usar na resposta" e "Respostas prontas" seguidos de anexar, "Nova previsão", retenção e troca de pedido | Rascunhos **100% isolados** por `(id, aba)`; `Ctrl+Enter` só aciona a aba ativa. O descartado não volta. A retenção fica no pedido dela, e a mensagem nova é mostrada antes de qualquer envio. Nenhum texto preenchido se perde | `AUD-02`, `AUD-17`, `REV-05` | 2 / 2B | `[M]` |
| `AT-04A` | Cinco pessoas enviam um arquivo de 10 MB ao mesmo tempo, com e-mails na fila | Os arquivos entram um por vez. Todos chegam sem ação da pessoa, ou com um clique em "Tentar de novo", e nenhum se perde nem se repete. O ciclo de e-mail roda nesse intervalo, sem esperar os arquivos. Dois arquivos do mesmo aluno sem pasta criam uma pasta só | `AUD-03`, `REV-09`, `REV-10` | Frente A | `[I]` |
| `AT-04B` | Código de acesso pedido com 25 e-mails comuns na fila | O código sai no próximo lote (`prioridade`) | `AUD-03`, `REV-09` | 6 | `[I]` |
| `AT-05A` | Regressão do envio de hoje, com o adaptador da Frente A: com e sem endereço de resposta, com cópia e cópia oculta | Mesmos remetente, nome, destinatários, endereço de resposta e identificador do Gmail de antes. Mensagem repetida pelo Worker não sai duas vezes | `AUD-03`, `REV-03` | Frente A / Frente C | `[P]` + `[I]` |
| `AT-05B` | Envio com `noReply` a contas de teste, dentro e fora da USP. Repetir a mesma tarefa. Tarefa que pede noreply e também tem endereço de resposta | Chega de `noreply@usp.br`, fora do spam, e fica registrado nos dois lados sem identificador. A repetição não envia de novo. Com endereço de resposta, vai pela rota A | `N-06`, `REV-03` | Frente C | `[I]` |
| `AT-05C` | Alias `noreply@usp.br`, só se a USP autorizar | Remetente certo e identificador devolvido. Opcional, não trava nada | `N-06`, `REV-03` | Frente C, opcional | `[I]` |
| `AT-06` | "Tentar de novo" (`ATE.NOTIFICACAO.REENVIAR`) no próprio pedido, no de colega e em tarefa `DRIVE.*`, em formulário, chamado e diploma | Sucesso só no próprio pedido e em e-mail que falhou, nos três casos. "Não encontrado" nos demais. Mensagem `ENVIADA` nunca volta | `AUD-04`, `REV-06` | 2 | `[P]` |
| `AT-07` | `BUSP.PEDIDO.ENVIAR` e `BUSP.ALUNO.CANCELAR`, com aluno de e-mail da USP e com aluno de Gmail | Corpo sem CPF, com link do Painel Financeiro. O aviso sai nos dois casos: resposta para o aluno no primeiro, para `gradip@usp.br` no segundo | `AUD-05`, `N-02` | Frente B | `[P]` |
| `AT-08` | Dar chefia ou substituição da Graduação a quem tem o Painel Financeiro, e o inverso. Dar o Painel Financeiro a quem já é chefia da Graduação. Substituta com bloqueio pessoal `0` | Recusado nos três sentidos, no servidor. O bloqueio `0` não é contornado | `AUD-06`, `N-03`, `REV-18` | 1A | `[P]` |
| `AT-09` | `ATE.LOTE.MOVER` e `ATE.ANTERIORES.ATRIBUIR` com **100 UUIDs** em D1 real (+ 1 alheio) | Sucesso atômico via `json_each($ids)` ou rollback total; sem erro de 100 parâmetros | `AUD-07` | 1B | `[I]` |
| `AT-10` | Transferir pedido ou revogar conferência após emitir bilhete e consumir `DOC.LEITURA.USAR` | Recusa no consumo do bilhete | `AUD-09` | 1B / 5 | `[P]` |
| `AT-11` | Sessão externa criada há 31 min (ativa há 1 min) baixa documento. Entrar com `@gmail.com` sem `hd`, com conta de organização sem `hd` e com conta de organização com `hd` | Exige nova entrada (`criada_em`). A primeira e a terceira entram; a segunda é recusada e orientada. Quem tem cadastro continua com 720 min | `AUD-09`, `REV-19` | 5 | `[P]` + `[I]` |
| `AT-12` | Varredura de catálogo (189+ ops), `DIP.PEDIDO.VINCULAR` (donos distintos) e `DIP.PROCESSO.ADICIONAR` | 0 ops sem alcance; `VINCULAR` exige ambos; `ADICIONAR` fica com quem criou | `AUD-10`, `N-04` | 1A / 1B | `[P]` |
| `AT-13` | E-mail `MIX_INC`/`MIX_EXC` (PT/EN) e rotas `#/pedidos/<id>` com `protocolo = NULL` | UUID abre os 5 formulários; zero `"responda a este e-mail"` em PT ou EN | `AUD-10`, `AUD-20` | 2 | `[P]` |
| `AT-14A` | Limpeza com marcas confirmadas de 34 e 36 dias, em curso, incertas, desconhecidas do banco e com identificador diferente. Worker fora do ar. Espaço cheio. Falha ao gravar a primeira e a segunda marca. Reprocessar mensagem já `ENVIADA` depois da limpeza | Só a confirmada de 36 dias é apagada. Com o Worker fora, nada. Com espaço cheio, nenhuma tarefa é pega. Nenhum e-mail sai duas vezes. A mensagem `ENVIADA` não volta à fila | `AUD-11`, `REV-01` | Frente A | `[P]` + `[I]` |
| `AT-14B` | Transferir, devolver, redistribuir em lote e desfazer com aviso ao colega ainda na fila, e com o aviso já reservado | Na fila: cancelado na mesma gravação, sem falha nem envio incerto registrado. Já reservado: sai, e é registrado como enviado | `AUD-11`, `REV-02` | 1B (com fila de teste) / 2 | `[P]` |
| `AT-15` | `INS.DIAS.GRAVAR` pela chefia, pela substituta e pelo mestre | Só o mestre altera. A chefia lê a lista. Não existe operação de dia ou aviso próprio de setor | `AUD-13`, `N-05`, `REV-11` | 2 | `[P]` |
| `AT-16` | Robô envia complementos e arquivos sem parar, no mesmo pedido (etapa 2), por conta externa (etapa 5) e com `a.b+1@gmail.com` e `ab+2@gmail.com` (etapa 6) | Para na verificação, com `VERIFICACAO_NECESSARIA`. O portal segue no ar e os formulários não são afetados. Os dois endereços contam juntos | `AUD-14`, `REV-12` | 2 / 5 / 6 | `[P]` + `[I]` |
| `AT-17` | Responsável e chefia transferem o pedido para quem está dando o parecer, e desfazem. `SRV-6.1` em assunto restrito | Parecer `CANCELADO` e pedido `ABERTO` nos dois casos. "Desfazer" devolve a pessoa, a situação e o parecer aberto. "Conversa" começa desmarcada; aviso de não pausa | `AUD-15`, `REV-15` | 2B | `[M]` + `[P]` |
| `AT-18` | Teclado/foco em `Anexar` e colagem `"417 902"` em `<input autocomplete="one-time-code">` | Foco visível; 6 dígitos preenchidos; testar em NVDA/VoiceOver e celular real | `AUD-16` | 2 / 6 | `[M]` + `[I]` |
| `AT-19` | `MIX.PEDIDOS.LISTAR` (`CONCLUIDOS`) e `DIP` `colacoesSql` com 2 servidores no mesmo aluno | Além das contagens e de `nomes_divergentes`, **cada item** da lista de disciplinas é só de pedido que a pessoa alcança. Os totais das abas e do resumo batem com a lista | `AUD-18`, `REV-07` | 1B | `[P]` |
| `AT-20` | Ensaio de reconstrução de `ace_identidades` com todas as chaves que apontarem para ela na hora, contadas pelo próprio ensaio, e restauração do D1 (`DP-25`) | `PRAGMA foreign_key_check` = 0; a contagem inclui as chaves de `cha_*`; recarga ordenada e volta validadas | `DP-25`, `REV-20` | 6 | `[I]` |
| `AT-21` | Teste de uso real com servidores (1366×768 e 1280×625) sem explicação prévia | Medir tempo, erros e compreensão de "Só atribuído" × "Em atendimento" | Eixo D, `REV-09` | 1B / 2 | `[I]` |
| `AT-22` | Resumo diário: desligado; ligado sem pedido parado; com pedido parado há 1 e há 2 dias úteis; véspera de feriado; rotina executada duas vezes | Só sai ligado e com pedido parado há mais de 1 dia útil pelo calendário. No máximo um por setor e por dia útil. Só contagem e link | `N-07`, `REV-08` | 2 | `[P]` |
| `AT-23` | Pessoa verdadeira, no mesmo pedido e no mesmo dia, manda 6 envios completos (5 arquivos de 10 MB cada, 300 MB no total) e 12 complementos curtos em uma hora. Repetir com a verificação fora do ar | Tudo é aceito. A verificação aparece só ao passar do ritmo, e o envio segue com o texto e os arquivos que já estavam na tela. Sem a verificação, espera de no máximo dez minutos | `D-51`, `REV-12` | 2 | `[P]` + `[I]` |
| `AT-24` | Com chamados abertos: desligar a chave de chamados novos e tentar desligar a chave da 1B | Não se abre chamado novo. Os abertos continuam visíveis e respondíveis, dos dois lados, com prazo e avisos. A chave da 1B recusa desligar e diz quantos chamados estão abertos | `REV-13` | 2 | `[P]` |
| `AT-25` | Conferir pelo gov.br com zero, dois e três itens, pela tela e direto no servidor. Balcão e procuração | Só registra com os três. Os itens começam desmarcados e não aparecem nos outros dois caminhos | `AUD-19`, `REV-14` | 5 | `[M]` + `[P]` |
| `AT-26` | Anexar em chamado de quem tem cadastro, de quem não tem e de registrado pela equipe. Recibo que falha. Juntar os dois cadastros de uma pessoa com chamados abertos | Uma pasta por chamado, nunca a do aluno. O evento de falha aparece no pedido. Os chamados e as filas passam ao cadastro que fica, e nenhum evento some. Os anexos dos sete formulários seguem iguais | `AUD-01`, `REV-04` | 2 | `[P]` |

---

## 18. Cronograma de implementação

Cada etapa é uma autorização própria, com PR próprio, e pode ser a última sem deixar nada pela metade. Merge e publicação são do responsável pelo projeto. **Nenhuma etapa está autorizada por este documento.**

Não há datas, porque o ritmo depende da conferência e do uso real. A recomendação é começar a etapa 1 depois que a estreia de janeiro estiver estável. As Frentes A e B não esperam por isso, e uma não depende da outra.

```mermaid
flowchart LR
  A[Frente A. Limpeza e travas do adaptador] --> E2
  A --> C[Frente C. Remetente noreply]
  C -.->|não trava| E2
  B[Frente B. E-mail do BUSP]
  E0[0. Aceite do documento] --> E1A[1A. Cargos, configuração e alcance, em observação]
  E1A --> E1B[1B. Filas, painel, pedidos anteriores e recusa no servidor]
  E1B --> E2[2. Outros assuntos, com prazo]
  E2 --> EB[2B. Pareceres]
  EB --> F
  E2 --> E3[3. Documentos]
  E2 --> E4[4. Prazo nos formulários]
  E3 --> E5[5. Externos com Google]
  E5 --> E6[6. Externos sem Google]
  E6 --> F((Entrega definitiva))
  E4 --> E7[7. Rotina e relatórios]
  E7 -.-> E8[8. Hermes, outro mandato]
```

### 18.1 O que cada etapa entrega

| Etapa | Entrega | Migration | Apps Script |
| --- | --- | :-: | :-: |
| **Frente A. Limpeza e travas do adaptador** | Limpeza diária das marcas que o banco confirma, com mais de 35 dias; trava de espaço; correção da segunda marca; travas separadas para ciclo, arquivo e pasta (seção 15.1, itens 1 e 3). O envio de hoje não muda. O remetente fica de fora | não | sim, depois do Worker |
| **Frente B. E-mail do BUSP** | CPF fora do e-mail à Contabilidade e endereço de resposta corrigido (AVI-R14) | não | não |
| **Frente C. Remetente noreply** | Rota B do envio, desligada por chave (seção 15.1, item 2). Pede uma permissão nova da conta do Serviço. O alias é opcional | não | sim |
| **0. Aceite** | Este pacote corrigido, com o aceite final do responsável, guardado em `docs/chamados/` por PR | não | não |
| **1A. Cargos, configuração e alcance, em observação** | Tela "Cargos" com segregação `N-03` (`busp_menus_exclusivos` preservado), substituições, setor de cada serviço (`MIX_INC`/`MIX_EXC`, `SOL.IDENTIFICACAO`), autorizações, distribuição, afastamentos e inventário completo das 148 ops `PERFIL`. Alcance roda em observação | sim | não |
| **1B. Filas, painel e pedidos anteriores, com a recusa valendo** | "Minha fila", painel da chefia, transferir (recado persistido), devolver, lote JSON/`json_each` (100 UUIDs), "Pedidos anteriores" (filtros/paginação/`HIS-R09`), alcance em `doc-leitura.mjs`, `mix.mjs`, `dip-consultas.mjs`, `DIP.PROCESSO.ADICIONAR` (`N-04`), `DIP.PEDIDO.VINCULAR` duplo, cancelamento de aviso no lote da transferência (`AVI-R11`), aviso de envio parado e "Com a equipe desde" | sim | não |
| **2. Outros assuntos (núcleo `cha`)** | Núcleo próprio `cha_*`, com eventos, pasta e reações (**zero reconstrução de `sol_solicitacoes`**, `N-01`, `REV-04`); rascunho e resposta retida por pedido e aba (`AUD-02`, `REV-05`); `ATE.NOTIFICACAO.REENVIAR` em formulários, chamados e diplomas (`AUD-04`); calendário de dias úteis, só do mestre (`N-05`); resumo diário opcional (`N-07`); troca de textos e do remetente em toda a lista da AVI-R02, em português e inglês; endereços por UUID; controle de ritmo com verificação (CMP-R09, Turnstile no plano gratuito); chave própria que só abre ou fecha chamados novos; acessibilidade de `Anexar`, `SRV-1.1` e `SRV-10.1` | sim | não, se a Frente C já estiver no ar |
| **2B. Pareceres** | "Pedir parecer" (aviso de não-pausa, conversa desmarcada em restrito, encerramento de auto-parecer), rascunho separado no parecerista (`AUD-02`), cadastro de pareceristas, tela "Pareceres", resposta direta autorizada e lembrete | sim | não previsto |
| **3. Documentos** | Anexo da equipe protegido por padrão, confirmação ao trocar `Pessoal → Comum`, entrega pelo portal a quem tem cadastro, arquivo interno e anexo modelo | sim | a confirmar |
| **4. Prazo nos formulários** | Data prometida, atraso e cobrança nos formulários; textos de prazo lidos da configuração | sim | não |
| **5. Externos com Google** | Entrada externa com Google (`hd` exigido só de conta de organização), sessão 120 min, `criada_em <= 30 min`, revogação em `DOC.LEITURA.USAR`, allowlist das 27+4 ops, Turnstile para todo externo, teto diário geral de anexos de externos, link `validar.iti.gov.br` com três itens conferidos também no servidor e `doc_tipo` de requerimento assinado | sim | não |
| **6. Externos sem Google** | Coluna `prioridade` em `int_tarefas`, OTP em `<input>` único (`one-time-code`), reconstrução de `ace_identidades`, com todas as chaves que apontarem para ela, ensaiada em D1 real com volta testada; contagem única para endereços `@gmail.com` com pontos ou `+`. **Com ela, a entrega é definitiva** | sim, delicada | a confirmar |
| **7. Rotina e relatórios** | Lembrete e encerramento por silêncio (se ligado) e relatórios por tipo e assunto | sim | não |
| **8. Hermes** | Fora deste projeto | | |

### 18.2 O que cada etapa precisa para começar e para passar

| Etapa | Depende de | Condição para passar |
| --- | --- | --- |
| **Frente A** | Autorização para implementar. Não depende da USP, do remetente nem de outra etapa | `F-11`; `AT-04A`, `AT-05A`, `AT-14A`; Worker publicado antes do Apps Script; volta atrás ensaiada; homologação com conta de teste |
| **Frente B** | Autorização para implementar. Contabilidade consultando o Painel Financeiro | `AT-07`; testes atuais do BUSP verdes |
| **Frente C** | Frente A em produção e a conta do Serviço autorizando a permissão nova | `AT-05A` de novo, `AT-05B`. `AT-05C` só se houver alias |
| **0** | Conferência independente deste pacote e aceite do responsável | Nenhuma contradição aberta entre arquitetura, cronograma e maquete; `D-58` e `N-01` a `N-07` confirmadas (seção 19.1) |
| **1A** | Etapa 0 e portal estável | `G-01` a `G-04`, `G-19`, `G-20`, `K-01`, `K-04` a `K-07`, `P-02`, `AT-08`, `AT-12` (catálogo completo); uma semana em observação sem recusa inesperada |
| **1B** | Etapa 1A e chefia em exercício em todo setor que recebe pedidos | `J-01`, `J-02`, `J-04`, `J-09` a `J-12`, `J-14`, `J-15`; `P-01` a `P-08`; `C-01` a `C-04`, `C-08`, `C-09`, `C-14` a `C-18`; `G-05` a `G-28`; **`H-01` a `H-18`**; `K-02`, `K-08`, `K-10`; `S-16`, `S-21`, `S-22`; `F-05`, `F-06`; `U-01` a `U-08`, `U-11`; `AT-09` (100 UUIDs em D1 real), `AT-10` (transferência), `AT-12` (vínculo e processo novo), `AT-14B` (com fila de teste), `AT-19`, `AT-21`; revisão de segurança independente; uma semana de uso sem pedido perdido |
| **2** | Etapa 1B e **Frente A em produção** | `J-05`, `J-06`, `J-12`, `J-13`, `J-15`; `E-01` a `E-05`; `C-05` a `C-07`, `C-10` a `C-13`, `C-17`; `K-02`, `K-03`, `K-09`; `T-01` a `T-06`, `T-08` a `T-15`, `T-17`, `T-19`; `G-05` a `G-11` com chamados; `S-03`, `S-04`, `S-07`, `S-13` a `S-15`, `S-17` a `S-19`, `S-22`, `S-23`; `F-01` a `F-04`, `F-07` a `F-10`; `U-01` a `U-06`, `U-11`; `AT-01` a `AT-03`, `AT-06`, `AT-13`, `AT-14B`, `AT-15`, `AT-16` (mesmo pedido), `AT-18` (`Anexar`), `AT-21` a `AT-24`, `AT-26`; um pedido de teste real ponta a ponta |
| **2B** | Etapa 2 e ao menos um parecerista cadastrado | `J-07`, `J-08`, `J-12`; `E-06` a `E-29`; `T-16`; `G-24`; `S-01` com perfil novo; `U-10`, `U-11`; `AT-03` (parecerista) e `AT-17`; revisão de segurança das permissões; uso por quem vai dar parecer |
| **3** | Etapa 2 | `J-03`; `S-05`, `S-07`, `S-20`, `S-21`; regressão dos anexos de todos os formulários; confirmação `Pessoal → Comum` |
| **4** | Etapa 2 | `T-01` a `T-06`, `T-08` a `T-15` e `T-18` em cada formulário; `K-11`; texto do portal e data calculada alinhados; resposta à `D-56` |
| **5** | Etapa 3, `D-22` e ao menos uma pessoa autorizada a conferir identidade. `D-15`, `D-16` e `D-21` não travam: sem resposta, valem as saídas da seção 19.4 | `S-01`, `S-02`, `S-06`, `S-08` a `S-10`; `U-09`; `AT-10` (revogação), `AT-11`, `AT-16` (conta externa), `AT-25`; roteiro de conferência aceito; revisão de segurança separada |
| **6** | Etapa 5 com duas semanas sem incidente | `S-11`, `S-12`; `AT-04B`, `AT-16` (endereços `@gmail.com`), `AT-18` (código), `AT-20`; cota de e-mail medida; `J-05` feita por externo |
| **7** | Etapa 4 e dois meses de dados | `T-07`; rotina rodando uma semana em simulação; resposta à `D-09` |
| **8** | Decisão institucional | Mandato próprio |

As etapas 2B, 3 e 4 podem trocar de ordem ou correr em paralelo. A 2B faz parte da entrega definitiva. A 7 não segura a entrega definitiva. A 1A e a 1B são o passo que mais mexe no que já funciona, e por isso vêm separadas: primeiro observar, depois recusar.

### 18.3 Roteiro da virada (etapa 1B)

1. Conferir que todo setor com pedidos tem chefia em exercício. Sem isso, a virada não acontece.
2. Tirar uma cópia do banco e anotar a contagem de pedidos por formulário e situação.
3. Ligar a chave. Todos os pedidos abertos aparecem em "Sem responsável". Nada é atribuído pelo sistema.
4. A chefia abre "Pedidos anteriores", confere cada grupo e atribui os abertos, por formulário ou um a um.
5. Conferir a soma das filas com a contagem do passo 2 (G-27).
6. Só depois, e sem pressa, atribuir diplomas em andamento por colação e liberar os concluídos de que alguém precisar.
7. Se algo der errado, desligar a chave. O portal volta ao comportamento anterior, e as atribuições ficam guardadas. Isso vale enquanto não houver chamado aberto (seção 18.4).

### 18.4 Como volta atrás

As migrations só acrescentam e entram com a função desligada. Uma chave de configuração liga cada etapa. Até a 1B, desligar a chave traz a tela anterior de volta, com os dados preservados.

**Depois da etapa 2 (`REV-13`).** Chamado não tem tela anterior. Se a Central sumisse, os pedidos abertos ficariam escondidos com o prazo correndo. Por isso:

1. Desligar a etapa 2 só impede **chamados novos**. "Outros assuntos" volta a mostrar a orientação de hoje, com os canais de atendimento.
2. Os chamados abertos continuam visíveis e respondíveis, para quem pediu e para a equipe, com prazo e avisos.
3. A chave da 1B não desliga enquanto houver chamado aberto. A tela diz quantos são. Se for preciso voltar a 1B, primeiro se fecha a entrada de chamados, a chefia conclui os abertos, e então a chave desliga.

**Adaptador.** Nas Frentes A e C, a volta é publicar a versão anterior do Apps Script. O Worker não precisa voltar.

**Etapa 6.** É a exceção: reconstrói uma tabela. Exige cópia de segurança e janela combinada.

### 18.5 O que já alivia no caminho

Com a 1B, cada um abre o portal e vê só o que é seu, e a chefia vê o conjunto. Com a 2, o e-mail disperso dos alunos passa a ter fila, protocolo e data. Com a 3, quem tem cadastro recebe documento pelo portal. O ex-aluno sem cadastro continua por e-mail ou balcão, ou tem o pedido registrado em dois campos, até a etapa 5. Parar antes da 6 deixa de fora quem não usa Google; por isso ela faz parte da entrega.

---

## 19. Decisões

Os números são estáveis. Uma decisão que mudou mantém o número e mostra só o texto vigente. A D-11, sobre mostrar a data a quem pede, foi incorporada à D-40.

### 19.1 Fechadas pelo responsável pelo projeto

| Nº | Decisão |
| --- | --- |
| D-01 | Quatro situações, com distinção visual entre atribuído e em atendimento |
| D-02 | Cada servidor cuida da própria fila e pode transferir. A chefia vê o setor e redistribui |
| D-03 | Responsável em camada própria, compartilhada com os formulários |
| D-04 | Implantação gradual. A entrega definitiva inclui externos sem conta Google |
| D-05 | O nome é Central de atendimento |
| D-10 | Os prazos são configuráveis. Valor inicial: 10 dias úteis |
| D-12 | Aguardar outra área não pausa o prazo, e o atraso continua visível |
| D-13 | O solicitante é avisado quando o pedido passa a ter responsável. Transferência posterior é configurável |
| D-19 | Só se registra o que exige acompanhamento |
| D-28 | Transferir permite reclassificar e preserva protocolo, conversa, anexos, prazo e histórico |
| D-29 | Pedir parecer não troca o responsável. Perfil próprio, sem acesso à Central. Resposta direta só com autorização |
| D-37 | Todo e-mail do portal ao aluno sai como `noreply@usp.br`. Na implementação, todos os formulários deixam de usar `gradip@usp.br`. O remetente não segura a Frente A nem muda os contratos de envio, identificação e resposta (25/12/2026) |
| D-39 | O adaptador limpa as marcas de envio sozinho, todo dia. Só as que o banco confirma, com mais de 35 dias |
| D-40 | Dentro do prazo, o solicitante aguarda. Só pode cobrar depois de vencido. A data prometida aparece para ele |
| D-41 | Cada setor tem a própria chefia, ligada à pessoa e ao setor, sem acesso aos demais |
| D-42 | O servidor comum vê só a própria fila e os pareceres pedidos a ele |
| D-43 | A chefia vê cartões compactos e abre uma fila por vez. Vê também "Sem responsável" e redistribui um ou vários |
| D-44 | As permissões valem no servidor, inclusive em gerenciadores, consultas, anexos, buscas e notificações |
| D-45 | Pareceristas da CG com cadastro individual, titular ou substituto, vigência e autorização explícita. Parecer individual não é decisão da Comissão |
| D-46 | Distribuição configurável por formulário, diplomas e assunto. Padrão: a chefia distribui |
| D-51 | Complemento sem limite artificial, enquanto o pedido estiver aberto. Os limites protegem a infraestrutura contra abuso, pedem verificação e nunca impedem uma solicitação legítima (25/12/2026) |
| D-53 | Pedidos históricos e processos de diploma só recebem responsável por atribuição controlada da chefia |
| D-54 | Quem ocupa cada chefia é configuração, na tela. Precisa estar preenchido para ligar a 1B, e não para aceitar a arquitetura |
| D-55 | Quem recebe cada tipo de pedido é configuração, na tela. Sem preencher, a chefia distribui |
| D-58 | **Confirmada pelo responsável pelo projeto em 25/12/2026, às 20h48**, no aceite do parecer `CHAMADOS-REV-02`, junto com `N-01` a `N-07` e as mudanças indicadas em `N-02`, `N-05`, `N-06` e `N-07`. Vale a leitura das três ressalvas da abertura deste documento |
| N-01 | Todos os chamados diversos (`CHA`: internos, registrados pela equipe e externos) em **núcleo próprio (`cha_chamados`)**, integrado à Central por `ate`. Zero reconstrução de `sol_solicitacoes`; única fonte de verdade |
| N-02 | CPF **removido** dos e-mails do BUSP à Contabilidade; consulta no Painel Financeiro autenticado. **Antecipado** para um PR próprio (Frente B), com a correção do endereço de resposta |
| N-03 | **Segregação de funções preservada** entre Graduação e Contabilidade (`busp_menus_exclusivos`). Não relaxar permissões financeiras sem validação institucional |
| N-04 | Processos de diploma criados manualmente (`DIP.PROCESSO.ADICIONAR`) ficam inicialmente com o servidor autorizado que os cadastrou |
| N-05 | Calendário de dias sem expediente único, administrado **só pelo mestre**. A chefia consulta. A "peculiaridade local" do setor **saiu da primeira entrega** |
| N-06 | O envio de hoje, `GmailApp.createDraft(...).send().getId()`, fica preservado e continua sendo o padrão. O remetente noreply entra por uma **segunda rota, com a opção `noReply` do Apps Script**, sem identificador do Gmail e só para mensagem sem endereço de resposta (Frente C). O alias `noreply@usp.br` só entra se a USP autorizar |
| N-07 | Resumo diário **opcional** à chefia (desligado por padrão), no máximo 1 por dia útil, **somente quando houver pedido em "Sem responsável" parado há mais de 1 dia útil**. Entra na **etapa 2**, com o calendário |

### 19.2 Adotadas, salvo objeção no aceite

| Nº | Decisão | Fica assim |
| --- | --- | --- |
| D-06 | Assuntos da estreia | Os cinco públicos e os dois internos da seção 12.3, editáveis |
| D-07 | Cancelamento de matrícula e encerramento de habilitação | Só para quem tem cadastro |
| D-08 | Prazo para reabrir | 10 dias corridos, configurável |
| D-14 | Quem confere a identidade de externos | Chefia, e quem o mestre autorizar |
| D-17 | Anexo em mensagem, exceção à DOC-R11 | Sim, só em chamados |
| D-18 | Assuntos restritos | Nenhum na estreia |
| D-20 | Prefixo `CHA` | Sim |
| D-23 | Aviso de pedido atribuído nos formulários | Só em Pedidos, sem e-mail novo |
| D-24 | Ficha do formulário fecha ao salvar, quando aberta pela fila | Sim. Pelo menu, continua como hoje |
| D-25 | Aviso de transferência ao solicitante | "Vê no pedido", sem e-mail. Configurável |
| D-26 | Espera entre a etapa 5 e a 6 | Duas semanas sem incidente |
| D-30 | Pareceres abertos ao mesmo tempo no mesmo pedido | Um |
| D-31 | Prazo do parecer | 5 dias úteis, configurável. Não pausa o prazo do pedido |
| D-32 | O que o solicitante lê sobre a CG | "Em consulta a parecerista da Comissão de Graduação", sem nome e sem e-mail |
| D-33 | Quem conclui depois da resposta direta do parecerista | O responsável pelo pedido |
| D-34 | Parecer também nos formulários | Sim, sem resposta direta |
| D-35 | Quem são os pareceristas | Configuração, na tela. Todos começam sem autorização para responder ao solicitante |
| D-38 | Onde o aluno pergunta sobre o resultado de um formulário | No botão "Perguntar sobre este pedido", a partir da etapa 2, junto com a troca do remetente |
| D-47 | Substituição da chefia | A titular indica, com início e fim. Quem substitui não repassa. O mestre pode indicar numa emergência |
| D-48 | Acesso do mestre | A tudo, como hoje, com registro quando o pedido não está com ele |
| D-49 | Conta de setor e permissão só de leitura | Deixam de ver pedidos |
| D-50 | Balcão e pedidos antigos | O aluno mostra o próprio pedido. Fora isso, a chefia consulta ou libera para consulta |
| D-52 | Nova previsão em caso demorado | O servidor informa, com uma frase. A data anterior fica no histórico |
| D-57 | Pedido antigo liberado só para consulta | 30 dias, configurável, com registro de leitura |

### 19.3 Detalhes de projeto fechados nesta versão

| Tema | Fica assim |
| --- | --- |
| Rodízio automático de pedidos | Fora |
| Tipos de cargo criados livremente | Não. O nome exibido é livre; o tipo, não |
| Sugestão na tela de pedidos anteriores | Aparece, e nunca se aplica sozinha |
| Troca do setor de um serviço | Vale para pedidos novos; os abertos continuam com quem estão |
| Dias sem expediente | Uma lista institucional para todos os setores, administrada **só pelo mestre** (`N-05`). Sem lista própria de setor nesta entrega |
| Limites técnicos que ficaram | Fixos: 4.000 caracteres por mensagem, 10 MB por arquivo, 5 por envio e três formatos. Acima de 10 envios por hora ou 200 MB por dia no mesmo pedido, a tela pede verificação e não recusa (CMP-R09) |

### 19.4 Decisões pendentes

Nenhuma impede o aceite da arquitetura. A coluna da direita diz o que acontece se não houver resposta.

| Nº | Pergunta | Quem responde | Quando trava | Se não houver resposta |
| --- | --- | --- | --- | --- |
| D-56 | Quem pediu um formulário também deve poder acrescentar mensagem enquanto ele está pendente, como no chamado? | Responsável pelo projeto | Etapa 4 | Não muda agora. Continua a troca de anexo e, na colação, a correção do pedido. **Recomendação:** rever na etapa 4, com o uso real dos chamados |
| D-27 | Quantos pedidos ficam abertos no pico e quantas pessoas atendem em cada setor? | Serviço de Graduação | Etapa 1A | Os testes usam 8 pessoas e até 300 pedidos |
| D-15 | A USP aceita a assinatura gov.br para entregar documento? | Instituição | Etapa 5 | Só balcão |
| D-16 | Qual é a regra atual para procuração e taxa de segunda via? | Serviço de Graduação | Etapa 5 | Procuração só no balcão |
| D-21 | Por quanto tempo guardar conversas e anexos? A referência é a Tabela de Temporalidade da USP | Instituição | Etapa 5 | Nada é apagado |
| D-22 | Contratar o plano pago da Cloudflare? | Responsável pelo projeto | Etapa 5 | A etapa 5 não começa |
| D-09 | Ligar o encerramento por falta de resposta? | Responsável pelo projeto | Etapa 7 | Continua desligado |
| D-36 | Quais são as regras da decisão colegiada? | Comissão de Graduação, com o responsável | Não trava. Adiada | O tipo fica reservado e desligado |

**Dados a preencher na tela, que não são decisão de arquitetura:** chefia e substituição de cada setor (antes da 1B), pareceristas da CG (antes da 2B) e quem confere identidade (antes da 5).

---

## 20. Limites desta verificação

- **Texto das ressalvas.** Leitura confirmada pelo responsável pelo projeto em 25/12/2026 (`D-58`).
- **Produção.** Foi lido o código do ramo principal. Não foram consultados banco real, volume de pedidos, filas nem configuração publicada.
- **Pedidos antigos.** O formato dos registros foi conferido no código e nas migrations. Não se sabe quantos abertos, concluídos e importados existem, nem o que falta neles.
- **Diplomas.** O agrupamento por colação foi conferido no código. Falta confirmar com quem emite se uma colação costuma ficar com uma pessoa só.
- **Volumes.** O volume da maquete é suposição. As contas de capacidade usam suposições, indicadas no texto.
- **Cota da conta de e-mail.** O Google publica 1.500 destinatários por dia em contas Workspace e 100 em contas comuns. Qual vale para a conta institucional precisa ser medido.
- **Remetente.** Foi lida a documentação do Google, e nenhum e-mail de teste foi enviado pelo portal. Uma captura de 10/11/2026 mostra um formulário antigo do Serviço chegando como `noreply@usp.br`. Falta ver, no portal, se a mensagem fica nos Enviados, se cai em spam e se a conta aceita a permissão nova. O alias `noreply@usp.br` não tem prova institucional.
- **Limpeza e travas do adaptador.** A limpeza foi ensaiada em simulador, fora do repositório, com o código atual do adaptador. As travas separadas foram definidas pela leitura do código e da documentação. Nada rodou no Google.
- **Vista do processo.** Não foi verificado o que a USP entrega a um aluno que peça acesso ao que consta sobre ele.
- **Regras institucionais.** Aceite do gov.br, taxa, procuração e guarda de documentos no IPUSP não têm fonte lida.
- **Alumni.** O texto da tela se apoia num tutorial da FFLCH. É preciso confirmar o que vale para a Psicologia.
- **Operação atual.** A conclusão de formulário foi medida numa habilitação, em banco local. Os outros seis gerenciadores não foram medidos. Os passos do e-mail são contagem do caminho comum.
- **Usabilidade e maquete.** A maquete corrigida foi testada em navegador sem janela (Chromium, por Playwright), nos dois temas, em 1366×768 e em 390×844. O roteiro, os resultados e a comparação com a versão de 25/12 estão em `CHAMADOS-REV-02_TESTES_MAQUETE.md`. Faltam uso real por servidores sem explicação, leitores de tela reais, toque em celular físico e equipamento do Serviço. As 635 verificações da primeira versão não foram refeitas por inteiro.
- **Maquete não é código.** As regras foram simuladas no navegador, sem servidor. Ela mostra o comportamento esperado e não prova a segurança, que depende dos testes S, G, H e E contra o servidor.
- **Permissões atuais.** Não foi consultado quem tem cada menu hoje. A lista sai na etapa 1A, antes de recusar qualquer coisa.

---

## 21. Fontes

### 21.1 Código e documentos do repositório

Base: `GRADIP_Plataforma`, branch local `revisao/chamados-aud-01`, SHA inicial `af0fcd6e4f451c74667c8df7223e4c1cec37f13a`. Complementam este texto os arquivos citados na abertura. O parecer original da auditoria, `CHAMADOS-AUD-01_PARECER_INDEPENDENTE.md`, não veio no pacote; os 22 achados foram reconstruídos pela matriz e conferidos no código.

`docs/chamados/REFERENCIA_USPDEV.md`, `docs/chamados/BASE_NO_GRADIP.md`, `docs/banco/GUIA_NOVO_MODULO.md`, `docs/banco/REGRAS_DE_NEGOCIO.md`, `docs/banco/AUTENTICACAO_E_PERMISSOES.md`, `docs/banco/INTEGRIDADE_E_CONCORRENCIA.md`, `docs/banco/INTEGRACOES_GOOGLE.md`, `docs/banco/MIGRACOES.md`, `docs/banco/RISCOS_E_LACUNAS.md`, `docs/portal/ALUNO_PEDIDOS.md`, `docs/portal/LOGIN_GOOGLE_E_EMAIL_ALTERNATIVO.md`, `docs/portal/ROADMAP_LARAVEL_USPDEV.md`, `docs/frontend-p1/CSS_POLICY.md`, e o código em `worker/banco/`, `migrations/`, `src/modules/`, `src/ui/`, `src/design/` e `adaptador/apps-script/`.

### 21.2 Fontes externas, consultadas em 25/12/2026

| Assunto | Fonte |
| --- | --- |
| Limites do Workers | <https://developers.cloudflare.com/workers/platform/limits/> |
| Limites e preço do D1 | <https://developers.cloudflare.com/d1/platform/limits/> e <https://developers.cloudflare.com/d1/platform/pricing/> |
| Recusa ao passar o limite gratuito | <https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/> |
| Limite de frequência | <https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/> |
| Verificação contra robôs (Turnstile) | <https://developers.cloudflare.com/turnstile/plans/> |
| Cotas do Apps Script | <https://developers.google.com/apps-script/guides/services/quotas> |
| Envio por `noreply` no Apps Script | <https://developers.google.com/apps-script/reference/mail/mail-app> |
| Travas do Apps Script | <https://developers.google.com/apps-script/reference/lock/lock-service> |
| Quando o Google responde pela posse do e-mail | <https://developers.google.com/identity/gsi/web/guides/verify-google-id-token> |
| Alternativa ao arraste, WCAG 2.5.7 | <https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html> |
| Resposta retida | <https://docs.helpscout.com/article/99-prevent-duplicate-replies-with-collision-detection> |
| Pausa de prazo | <https://support.atlassian.com/jira/kb/the-difference-between-resolution-time-and-time-to-resolution-in-jsm/> |
| Assinatura gov.br | <https://www.gov.br/governodigital/pt-br/identidade/assinatura-eletronica> |
| Lei 14.063/2020, assinaturas | <https://www2.camara.leg.br/legin/fed/lei/2020/lei-14063-23-setembro-2020-790659-normaatualizada-pl.pdf> |
| Lei 14.534/2023, CPF | <https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/L14534.htm> |
| USP Alumni | <https://pos.fflch.usp.br/sites/pos.fflch.usp.br/files/inline-files/Tutorial%20Alumni.pdf> |
| Temporalidade da USP | <https://sites.usp.br/arquivogeral/wp-content/uploads/sites/39/2024/06/Tabela-USP_2021-atualizacao-06-2024.pdf.pdf> |

---

## 22. Anexo: o que deixou de valer

Para quem tiver em mãos uma versão anterior. Este anexo não é necessário para implementar.

| Antes | Agora | Onde |
| --- | --- | --- |
| Todo servidor com edição via e agia em qualquer pedido | Cada um alcança só o próprio, e a chefia, o setor | 2.4 |
| "Assumir" como passo da rotina, num quadro com todas as pessoas | O pedido chega pela distribuição. A chefia abre uma fila por vez | 3.1, 10.2 |
| Definir quem recebe cada formulário era condição para começar | "A chefia distribui" é o padrão, e nada precisa ser definido antes | 3.2 |
| Na virada, pedidos abertos recebiam o responsável padrão sozinhos | Nenhum recebe. A chefia confere e confirma | 3.4 |
| Pedido antigo concluído só a chefia consultava | Também pode ser liberado, só para leitura e até uma data | 3.4 |
| O processo de diploma seguia o responsável pelo pedido de colação | Tem responsável próprio, atribuído pela chefia | 3.5 |
| Um complemento por pedido | Sem limite, enquanto estiver aberto | 5.3 |
| Até 30 arquivos por chamado, e 5 para externo | Sem teto por chamado. Valem 5 por envio e 10 MB cada | 5.3, 8.1 |
| Prazo único por definição do Serviço | Prazo por formulário e assunto, com padrão do setor | 5.1, 12.2 |
| Intervalos de cobrança, reabertura e parecer fixos | Configuráveis, com os mesmos valores iniciais | 12.2 |
| E-mail ao aluno saía de `gradip@usp.br`, e alguns pediam resposta | Sai como `noreply@usp.br` e leva ao pedido, a partir da etapa 2 | 7.3, 15.1 |
| Quem pediu podia escrever a qualquer momento perguntando do andamento | Dentro do prazo, aguarda ou complementa. Cobra só depois | 5.2 a 5.4 |
| Chamados como tipo dentro de `sol_solicitacoes` (`sol_notas`) | Núcleo próprio `cha_chamados`, `cha_notas_internas`, `cha_notificacoes` e `cha_mensagem_documentos`, sem reconstruir `sol_solicitacoes` (`N-01`/`AUD-01`/`AUD-12`) | 3.6, 13.1, 13.2, 16.1 |
| Rascunho único na conversa e no parecer; aviso de resposta retida igual para todos os pedidos | Texto, anexo, aviso e ação retida guardados por pedido e aba (`AUD-02`, `REV-05`) | 10.2 |
| E-mail do BUSP à Contabilidade com CPF em texto claro | Sem CPF no e-mail; link ao Painel Financeiro autenticado, em PR próprio e antecipado (`N-02`/`AUD-05`) | 7.3, 15.1 |
| Chefia acumulando Graduação + Contabilidade | Segregação preservada (`busp_menus_exclusivos`, `N-03`/`AUD-06`) | 2.5 |
| `DIP.PROCESSO.ADICIONAR` caindo em "Sem responsável" | Fica com o servidor autorizado que cadastrou (`N-04`/`AUD-10`) | 3.5 |
| Qualquer chefia incluindo dia sem expediente global | Calendário único, só do mestre (`N-05`/`AUD-13`) | 2.2, 12.2, 13.4 |
| "Peculiaridade" ou suspensão própria de um setor | Fora da primeira entrega (`REV-11`) | 12.2, 19.1 |
| Sem alerta algum sobre "Sem responsável" | Resumo diário opcional, a partir da etapa 2 (`N-07`/`AUD-19`/`REV-08`) | 1.2, 2.2, 7.3, 12.2 |
| Marca de e-mail apagada só pela idade, com alerta de 70% e bloqueio depois de 35 dias | Só a que o banco confirma, com trava de espaço (`REV-01`) | 7.3, 15.1 |
| Aviso cancelado na leitura das tarefas reservadas | Cancelado na mesma gravação da transferência (`REV-02`) | 7.3, 13.3, 13.6 |
| Alias `noreply@usp.br` como condição da Frente A | Frente própria, com a opção `noReply`, sem travar nada (`REV-03`) | 15.1, 18.1 |
| Pasta de anexos do chamado em `doc_pastas_solicitacoes` | Ligação própria, `cha_pastas` (`REV-04`) | 8.3, 13.2, 16.1 |
| Recusa acima de 10 complementos por hora ou 200 MB por dia | Verificação, sem recusa (`REV-12`) | 5.3, 14.2, 19.3 |
| Desligar qualquer etapa traz a tela anterior | Depois da etapa 2, os chamados abertos continuam no ar (`REV-13`) | 18.4 |
