# Roadmap futuro — Laravel e integrações USPdev no GRADIP

**Data:** 04/12/2026.  
**Estado:** PLANEJADO; execução posterior à conclusão e validação do portal atual.  
**Responsável pelo produto:** Caio Lunardi / Serviço de Graduação do IPUSP.  
**Destinatários:** equipes de desenvolvimento, TI do IPUSP e futuros agentes de implementação e revisão.

## 1. Objetivo e decisão registrada

Preparar a evolução do GRADIP para aproveitar Laravel e componentes da comunidade USPdev, preservando a aparência, as regras de negócio, os dados, os acessos e os fluxos já construídos.

O responsável pediu que o levantamento da USPdev fosse incorporado ao repositório como um plano futuro bem definido, para implementação quando o portal estiver funcional e validado. Esta entrega registra o plano; não inicia conversão, instalação, implantação, alteração do servidor ou aquisição de credenciais.

**Direção proposta:** avaliar primeiro as integrações e um piloto isolado; se o ganho for comprovado, migrar o backend progressivamente por serviços completos. Não pressupor uma reescrita integral. Uma integração por API ou um módulo Laravel separado também são resultados válidos da avaliação.

A [pesquisa completa](USPDEV_LEVANTAMENTO_2026-12-04.md) acompanha este plano. Ela registra 22 manifests e leitura dirigida de documentação/código, sem execução dos projetos ou auditoria integral. Projetos comunitários são referências e candidatos de reaproveitamento; não são regras acadêmicas do IPUSP nem garantia de suporte institucional.

## 2. Fontes e como retomar este documento

### 2.1 Fontes internas

Ler o [índice de contexto](../../Contexto/README.md), o estado vigente e as decisões antes de implementar. Referências específicas:

- [Roadmap funcional do portal](ROADMAP.md).
- [Cronograma de formulários e gerenciadores](CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md) e [matriz de regras e fontes](MATRIZ_REGRAS_MIGRACAO.md).
- [Arquitetura de dados](../banco/ARQUITETURA.md), [contratos](../banco/contratos/README.md) e [integrações Google](../banco/INTEGRACOES_GOOGLE.md). Distinguir proposta histórica de implementação e contrato vigente.
- [Código e documentação do legado](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript). Fixar a revisão efetivamente usada no futuro levantamento.
- [Documentação do servidor — PR #74](https://github.com/caiolunardi/GRADIP_Plataforma/pull/74), ainda separado da main na consulta desta rodada. Após sua integração, consultar também `docs/infra/SERVIDOR_IPUSP_ACESSO_E_HOMOLOGACAO.md` e `docs/infra/INVENTARIO_SERVIDOR_IPUSP.md`.

### 2.2 Corte consultado e atividade em paralelo

Main consultada: `4a566b511ac8517d7b2ee39e1e206ab2ab45a93c`. A revisão é uma fotografia documental; não comprova a versão implantada.

O [PR #73](https://github.com/caiolunardi/GRADIP_Plataforma/pull/73), consultado em `672f3a49b7f409614647a52a75a7a51b4fbc79ce`, contém evolução de B7 e do planejamento. Nele, a diretriz de 04/12 registra **B10 → B8 → B9**, com B11 depois desses pacotes e da especificação de áreas de secretarias/docentes e da grade. Esse PR ainda estava aberto. O roadmap Laravel não muda essa ordem nem declara tais pacotes concluídos.

Na retomada, consultar branches, PRs, aceite e implantação atuais. Não partir automaticamente dessa main antiga, nem sobrescrever trabalho paralelo. Registrar uma nova base de migração quando o portal atual estiver fechado.

## 3. Condição de início: o que significa portal pronto

A expressão “100% funcional” será concretizada por uma lista de serviços acordada com o responsável, sem exigir ausência de toda melhoria futura. Para abrir a execução Laravel, reunir:

1. Escopo da versão atual aprovado, com os serviços previstos funcionando de ponta a ponta: configurações pela interface, formulário, gerenciador, acompanhamento e integrações pertinentes.
2. Matriz de acessos validada por pessoa, setor, serviço e ação, incluindo contas externas/alternativas e administração.
3. Regras de negócio e contratos associados à revisão de referência, incluindo correções autorizadas em relação ao legado.
4. Evidências de testes e conferência funcional; achados impeditivos resolvidos e ressalvas registradas.
5. Importações e dados históricos necessários reconciliados; origens, IDs e documentos rastreáveis.
6. Backup e restauração ensaiados da base e das referências/documentos sob nossa custódia, com responsáveis e limites conhecidos.
7. Registro separado do que foi implementado, revisado, integrado ao Git, implantado e homologado.
8. Decisão do responsável de abrir a etapa de laboratório futuro, conforme este plano.

A documentação pode evoluir antes disso. Este plano não deve desviar a frente atual para uma conversão antecipada.

## 4. Invariantes: o que a mudança de tecnologia deve preservar

| Área | Garantia exigida |
| --- | --- |
| Interface | Preservar portais Aluno/Servidores, identidade visual, navegação, temas, links e acessibilidade. Não introduzir React, Blade ou o tema USP como obrigação de redesign. |
| API | Inventariar e preservar operações, entradas, saídas, códigos de recusa e semântica de erro. Qualquer mudança exige transição e revisão dos consumidores. |
| Identidade | Pessoa, conta de login, vínculo e permissão são conceitos distintos. Cadastro, cargo, domínio de e-mail ou vínculo USP não concedem acesso por inferência. |
| Autorização | Conferência no servidor por operação, recurso, pessoa e setor; preservar isolamento entre alunos, departamentos, secretarias e administração. |
| Negócio | Prazos, calendários, decisões por item, reaberturas, versões, relatórios e exceções mantêm o comportamento aprovado. |
| Persistência | Preservar IDs/protocolos, referências, zeros à esquerda, datas, autorias, estados, versões e histórico. Não resetar a base para acomodar um pacote. |
| Concorrência | Repetição de uma intenção não duplica pedido, envio ou documento; edição concorrente é recusada ou conciliada conforme o contrato. |
| Integrações | A decisão persistida não desaparece se Drive, Gmail ou outro serviço falhar. Execuções e tentativas permanecem rastreáveis e recuperáveis. |
| Privacidade | Observação interna, anexo restrito e comunicação ao aluno mantêm seus públicos. Dados institucionais não viram fixtures públicas ou logs de laboratório. |
| Júpiter | Consulta ao Replicado não efetiva atos acadêmicos. Na extensão planejada, a confirmação no Júpiter continua humana. |
| Entrega | Configurações + formulário + gerenciador + integrações + acompanhamento são uma unidade de aceite. |
| Reversibilidade | Cada virada de serviço tem fonte de escrita inequívoca, reconciliação e procedimento de retorno que preserve o que entrou depois dela. |

O PHP/Laravel não torna essas garantias automáticas. A implementação deve demonstrá-las.

## 5. Arquitetura candidata e alternativas

### 5.1 Referência para o piloto

Manter o frontend compartilhado HTML/CSS/JavaScript e estudar Laravel como API e camada de aplicação no servidor institucional. Rotas, validação, políticas de acesso, serviços de domínio, persistência e tarefas assíncronas passam a ser implementados no backend candidato, por etapas.

Organizar inicialmente um único backend por módulos de domínio. Não criar microsserviços por formulário sem necessidade demonstrada. Preservar as fronteiras de Pessoas, Acesso, Solicitações, Documentos, Integrações, Estrutura, Regras Curriculares, Colação, Diplomas e Grade.

O código atual específico de Workers/D1 não se torna executável em PHP por instalação do framework. Será necessário adaptar ou reimplementar operações, SQL, transações e integrações de plataforma, preservando seus contratos e testes de comportamento.

### 5.2 Opções a decidir com evidências

| Opção | Quando faz sentido | Prova necessária |
| --- | --- | --- |
| Portal atual + serviço de integração USP | O principal ganho vem de Senha Única/dados institucionais e não exige trocar o núcleo atual. | Contratos de identidade/dados e piloto integrado, com custo operacional medido. |
| Módulo Laravel separado | Há um domínio novo ou um recorte que pode ser isolado com consumidores e responsabilidades claros. | Autorização coerente, dono de cada dado e convivência sem gravação concorrente divergente. |
| Backend Laravel progressivo | Reuso de componentes e capacidade de manutenção justificam a conversão dos domínios existentes. | Paridade demonstrada, migração de dados validada e operação sustentável. |

O `replicado-ws` é uma referência para a primeira opção: usa FlightPHP e expõe dados por API. Não tratá-lo como aplicação Laravel nem instalá-lo sem revisar autenticação, escopo e operação.

### 5.3 Banco e componentes externos

- Avaliar PostgreSQL como candidato para a base própria do GRADIP, sem fixá-lo antes da prova de compatibilidade. Vários projetos USPdev usam MySQL/MariaDB.
- O D1 atual utiliza semântica SQLite e APIs específicas de Workers. Laravel não acessa D1 como se fosse simplesmente um banco PDO local. Não transformar o D1 remoto em detalhe oculto de uma migração.
- O banco do GRADIP e o PostgreSQL do HKE têm responsabilidades distintas. Mesmo que compartilhem uma instância no futuro, separar bancos/usuários/permissões, backup e critérios de restauração. Não criar consultas diretas às tabelas internas de um pelo outro.
- HKE e Ariadne podem permanecer em suas linguagens e ambientes próprios. A integração futura deve ter API, identidade de serviço e contratos; não é pré-requisito portar Python para PHP.
- Decidir em etapa própria se o frontend continua na Cloudflare ou também muda de hospedagem. Se houver origens distintas, testar cookies, sessão, CORS e CSRF. Se houver domínio comum, testar proxy e roteamento. Não alterar hospedagem e comportamento visual sem registrar o impacto.

## 6. Matriz de reaproveitamento USPdev

Cada item é candidato. “Usar pacote” exige compatibilidade, licença, testes e aderência; “referência” significa estudar a solução e adaptar o necessário.

| Projeto/pacote | Uso proposto | Reaproveitamento inicial | Condição/limite |
| --- | --- | --- | --- |
| [senhaunica-socialite](https://github.com/uspdev/senhaunica-socialite) | Login USP adicional. | Pacote candidato, isolado do cadastro e das políticas locais. | Cadastro de aplicação/callback e credenciais autorizadas; revisar debug, loginas e funções administrativas. |
| [replicado](https://github.com/uspdev/replicado) + [laravel-replicado](https://github.com/uspdev/laravel-replicado) | Consultas acadêmicas autorizadas. | Camada de leitura com mapeamento para contratos GRADIP. | Rede, credenciais, visões e atualização dos dados; driver apropriado. Sem escrita no Júpiter presumida. |
| [forms](https://github.com/uspdev/forms) | Formulários, definições versionadas e validação. | Prova com um formulário fictício e frontend próprio. | Não substituir armazenamento de anexos, regras e contrato de solicitações sem equivalência demonstrada. |
| [workflow](https://github.com/uspdev/workflow) | Estados e transições de atendimento. | Prova com permissões, decisão por item e histórico. | O grafo não substitui transações, autoria, concorrência e regras acadêmicas. |
| [laravel-usp-theme](https://github.com/uspdev/laravel-usp-theme) | Componentes/telas auxiliares institucionais. | Opcional; estudar integração visual. | Preservar o design GRADIP aprovado. Não obrigar troca do frontend. |
| [starter](https://github.com/uspdev/starter) / [starter-ng](https://github.com/uspdev/starter-ng) | Base de laboratório e comparação com Laravel limpo. | Gerar apenas num ambiente separado, quando a execução começar. | Resolver e fixar versões; Compose de desenvolvimento não é implantação de produção pronta. |
| [senhaunica-faker](https://github.com/uspdev/senhaunica-faker) | Autenticação fictícia em testes. | Laboratório sem credenciais institucionais. | Proibir configuração fictícia em produção; comprovar separação dos ambientes. |
| [CCG](https://github.com/uspdev/ccg) | Conferência de integralização curricular. | Comparar algoritmos, entradas e explicação das pendências. | Confrontar com IPUSP, três habilitações, currículos 47012/47013 e regras vigentes; não adotar cálculo por aparência semelhante. |
| [Datagrad](https://github.com/uspdev/datagrad) | Consultas e relatórios de graduação. | Referência para leitura do Replicado e relatórios. | Não substituir regras locais, ajustes e versões da Estrutura. |
| [Equivalência](https://github.com/uspdev/equivalencia) | Requerimento e fluxo de análise. | Referência para aplicação integrada de forms/workflow. | Aproveitamento do IPUSP precisa de regra própria confirmada antes da implementação. |
| [Estágios](https://github.com/uspdev/estagios) | Participação de estudantes, equipe e público externo. | Referência de públicos e trâmite documental. | Adaptar às atribuições e regras do IPUSP; não presumir portabilidade integral entre unidades. |
| [Salas](https://github.com/uspdev/salas) | Reserva, calendário e conflitos. | Referência para horários e aprovações. | Reserva de espaço não equivale ao fluxo colaborativo da grade horária. |
| [Chamados](https://github.com/uspdev/chamados) | Atendimento por setor. | Referência para futura frente de chamados/Hermes. | Não acrescentar escopo ao porte dos serviços atuais por conveniência do pacote. |
| [AI Services](https://github.com/uspdev/ai-services) | Aplicação e gestão de prompts sobre serviços de IA. | Referência para integração futura com Hermes. | Não substituir HKE/Ariadne nem presumir equivalência de capacidades. |
| [replicado-ws](https://github.com/uspdev/replicado-ws) | Ponte de dados por API. | Alternativa à troca do backend atual. | FlightPHP; avaliar autenticação, dados expostos e manutenção antes da adoção. |
| [laravel-tools](https://github.com/uspdev/laravel-tools) e [validators](https://github.com/uspdev/laravel-usp-validators) | Utilidades e validações USP. | Selecionar apenas funções necessárias. | Validadores podem depender do Replicado; backup MySQL/MariaDB do tools não atende PostgreSQL por presunção. |

Registrar a decisão de cada componente como **adotar**, **adaptar**, **usar como referência** ou **descartar**, com justificativa. A preferência é reduzir manutenção total, não maximizar o número de pacotes instalados.

## 7. Roadmap por etapas e condições de saída

Os códigos L00–L11 são próprios desta frente futura. Não renomeiam nem substituem B0–B11 do portal atual. Não há prazo de calendário confiável antes do inventário final e do piloto; dimensionar cada etapa por recorte, validação e revisão.

| Etapa | Entrega verificável | Dependência | Condição de saída |
| --- | --- | --- | --- |
| L00 — Abrir a frente | Aceite da versão atual, escopo e revisão de referência; equipe e responsabilidades. | Seção 3. | Base funcional e implantada identificada; decisão de iniciar o laboratório registrada. |
| L01 — Fixar contratos e paridade | Inventário de operações, estados, dados, consumidores e testes; mapa por domínio. | L00. | Cada comportamento obrigatório tem fonte, cenário de teste e destino candidato. |
| L02 — Validar a fundação | Laboratório isolado, versões, licenças, banco candidato e execução reproduzível. | L01. | Aplicação e dependências resolvidas; um teste real em cada combinação escolhida; restauração de base fictícia comprovada. |
| L03 — Identidade e autorização | Senha Única candidata, convivência Google/externos e políticas locais. | L02. | Login, vinculação controlada, revogação e isolamento passam nos testes; nenhuma concessão automática indevida. |
| L04 — Dados próprios e leitura USP | Conversor em cópia, esquema equivalente, gateway do Replicado e relatório somente de leitura. | L02–L03. | Dados reconciliados, proveniência/atualização visíveis e consulta recusada para públicos indevidos. |
| L05 — Documentos, fila e comunicações | Integrações Google mantidas/adaptadas com contrato de execução e recuperação. | L04. | Repetição, falha e retomada não duplicam documentos nem avisos; anexos e destinatários permanecem corretos. |
| L06 — Primeiro serviço completo | Um pedido representativo com configurações, formulário, gerenciador e acompanhamento. | L03–L05. | Jornada completa pela interface e paridade com a referência; revisão independente do recorte. |
| L07 — Demais serviços e currículo | Portes por domínio, análise curricular e documentos acadêmicos. | L06. | Cada par é aceito; resultados e explicações curriculares conferidos com fontes IPUSP. |
| L08 — Secretarias, docentes e grade | Escopos setoriais, armazenamento, edição e publicação da grade conforme especificação vigente. | L07 e especificação funcional aprovada. | Fluxo inteiro de preparação à consulta pública, com conflitos/concorrência e isolamento provados. |
| L09 — Homologação institucional | Runtime, domínio/HTTPS, recursos reais, carga e recuperação no servidor. | Recorte funcional aceito; coordenação com TI. | Operação mensurável, restart/backup/restore ensaiados e aceite dos fluxos reais do recorte. |
| L10 — Virada gradual | Corte por serviço, reconciliação e retorno ensaiados; comunicação operacional. | L09. | Um único dono da escrita e da fila por serviço; dados/efeitos externos reconciliados; resultado aceito. |
| L11 — Estabilizar e encerrar transição | Monitoramento, documentação, custódia e retirada das dependências substituídas. | L10. | Janela de observação definida cumprida; nenhuma integração/consumidor ativo abandonado. |

### L01 — Inventário que será entregue ao implementador

Para cada operação, registrar: contrato de entrada/saída; recusas; perfis e escopos; regra de negócio; tabelas e IDs afetados; unidade transacional; eventos; tarefas externas; idempotência; consumidores; testes existentes; diferença necessária em Laravel e risco.

Usar testes de comportamento existentes como referência; testes que dependem diretamente do runtime D1/Workers precisarão de equivalentes no novo runtime. Não traduzir apenas a sintaxe do teste e assumir paridade.

Separar o que continua no navegador: a contagem/simulação curricular hoje prevista como local não deve passar a enviar histórico ao servidor só porque surgiu um backend PHP. Qualquer mudança dessa fronteira exige decisão própria.

### L02 — Compatibilidade antes de escolher versões

O levantamento encontrou manifests de Laravel 11, 12 e 13, além de documentação defasada. Na execução futura, reavaliar as versões mantidas naquele momento; não fixar uma versão por este documento.

Entregar uma matriz com: PHP, Laravel, banco/versão, cada pacote USPdev, driver do Replicado, frontend e adaptador. Resolver dependências, fixar lockfiles e registrar as revisões usadas. Verificar consultas/migrations efetivamente no banco escolhido.

Conferir a licença de cada componente selecionado: o estudo encontrou MIT e GPL-2.0-or-later. Não presumir que a licença do Laravel cobre todos os projetos. Registrar as obrigações aplicáveis antes de incorporar/distribuir código.

### L03 — Entrada USP sem perder os acessos existentes

Preservar o acesso atual de contas Google institucionais e alternativas conforme as decisões vigentes. Definir uma política explícita de associação da identidade USP à pessoa já cadastrada, inclusive colisões, múltiplas contas, egresso e público sem Senha Única.

Não unir pessoas nem promover administrador apenas porque o e-mail ou número apresentado parece corresponder. Validar informações confiáveis e permitir tratamento de conflitos pelo responsável autorizado.

Testar separadamente autenticação, sessão e autorização. A integração de Senha Única é login; o acesso ao Drive do setor continua exigindo autorização/configuração própria. Rever funções administrativas fornecidas pelos pacotes antes de habilitá-las.

### L04 — Dados sem substituir decisões locais

Tratar Replicado como fonte de leitura autorizada, com campos permitidos, horário/origem da consulta e regras de atualização. Definir para cada campo se ele é fonte institucional, complemento local ou divergência a conferir.

Uma consulta não sobrescreve silenciosamente contato escolhido, referência Drive, permissão, regra curricular ou decisão de atendimento. Falha ou defasagem do Replicado não pode produzir dado acadêmico inventado nem exposição por fallback.

Migrar dados próprios por ferramentas com modo de plano, reexecução controlada e relatório de conciliação. Comparar contagens por domínio e estado, IDs/protocolos, relações, datas, versões, auditoria e referências de documentos; hashes canônicos podem complementar essa comparação. Contagem total igual não comprova migração correta.

### L05 — Aproveitar a integração Google já validada

A opção inicial é preservar o adaptador Apps Script e sua custódia institucional. Mapear reservas, leases/bilhetes, autenticação, tentativas, conclusão e efeitos de tarefas para Laravel, sem ativar outra fila contra o mesmo conjunto.

A transação do pedido registra o fato, a auditoria e a tarefa; a operação Google ocorre depois. Laravel Jobs, se utilizados, não podem criar uma segunda fila de efeitos sem relação inequívoca com a tarefa de negócio. Provar comportamento em crash após envio, callback repetido, reserva expirada e resultado ambíguo.

Preservar anexos por campo/pedido, pasta histórica, referências Drive e distinção entre observação interna e mensagem ao aluno. Incluir regressões das correções S-01 e SEG-007: destinatários de cópia válidos e resolução completa/não ambígua de pasta legada.

### L06–L08 — Ordem funcional candidata de porte

A ordem abaixo é uma proposta para a migração futura, não uma mudança no cronograma B vigente:

1. Fundação de Pessoas/Acessos, catálogo e configurações necessários ao primeiro fluxo.
2. Primeiro par representativo, candidato: Trancamento Total, por já ter contrato e integração exercitados. Escolher definitivamente na L01 conforme risco e representatividade da versão final.
3. Habilitações, Exclusão e Trancamento Parcial, cada qual com decisões, acompanhamento e comunicações próprios.
4. Estrutura/Regras Curriculares e motor de análise; depois Colação/Diplomas com as dependências necessárias. Se a ordem real de dependências mudar, atualizar o plano antes do porte.
5. BUSP e Intercâmbio com as regras efetivamente concluídas no portal de referência.
6. Grade e áreas de secretarias/docentes, conforme a especificação final aprovada.
7. Novos fluxos de aproveitamento, estágios e chamados somente em frentes próprias; não são requisito para comprovar paridade do que já existe.

No motor curricular, comparar pelo menos: currículos 47012/47013, habilitação/ingresso, obrigatórias/eletivas/livres, equivalências/dispensas e componentes como extensão, práticas e estágio conforme os contratos efetivos. Incluir históricos de borda e demonstrar o motivo de cada pendência. CCG é fonte de comparação, não autoridade para mudar o resultado aprovado.

Na Grade, preservar a autoria de cada etapa, isolamento departamental, edição concorrente, devolução, ratificação, consolidação, publicação e destino Drive setorial conforme forem especificados. Não derivar esse fluxo automaticamente do projeto Salas.

## 8. Servidor institucional e operação

### 8.1 Infraestrutura conhecida, a reconferir

Segundo as informações recebidas de Rodrigo: servidor físico Ubuntu 26.04.1 LTS, Ryzen 3 3200G com quatro núcleos, 30 GiB de RAM e aproximadamente 429 GB livres na ocasião. O usuário GRADIP dispõe de Podman e podman-compose rootless; Listmonk/Caddy existentes permanecem sob administração separada.

São informações declaradas, não reserva exclusiva nem medição de capacidade sob carga. Acesso SSH e Hello World foram informados como bem-sucedidos pelo responsável. Isso não valida Laravel, banco, integração USP, carga, backup ou disponibilidade.

A pasta de saída HKE acima de 70 GB e a estimativa de banco em torno de 100 GB foram relatos de planejamento. Não equivalem a tamanho medido de PostgreSQL nem dimensionamento fechado. Incluir índices, temporários, WAL, backups, retenção e margem de crescimento na avaliação; eventual SSD adicional depende de providência da TI.

### 8.2 Desenho operacional candidato

Preparar serviços para aplicação PHP/web, banco e, quando necessários, executor de tarefas e agendamento. Definir persistência, identidades, recursos e reinicialização de cada um. O desenho concreto depende da prova rootless; Dockerfile/Compose precisam ser exercitados com Podman, não presumidos 100% equivalentes.

- Banco somente em rede interna, sem publicar sua porta externamente.
- Porta web 8080 conforme o acordo de homologação; evitar documentos/dados reais por HTTP aberto. Usar dados fictícios ou um canal protegido autorizado até haver HTTPS adequado.
- Domínio oficial e HTTPS pelo Caddy coordenados com Rodrigo. Não alterar o proxy/serviços compartilhados por inferência.
- Segredos fora do Git e das imagens; operadores e agentes não recebem a chave privada pessoal de Caio.
- Preparar volumes, permissões e restart após logout/reboot, sem presumir sudo ou serviços de sistema disponíveis ao usuário.
- Backup do GRADIP/banco/arquivos sob responsabilidade definida: o backup existente do Listmonk não cobre automaticamente o novo sistema.
- Definir metas de recuperação e perda tolerável, retenção, armazenamento separado do host e prova de restauração, incluindo referências/documentos do Drive conforme a custódia.
- Alinhar firewall, energia/nobreak, continuidade de boot e manutenção do host com a TI antes da produção.
- Medir latência, concorrência, uso de memória/CPU/I/O, filas e crescimento com cargas representativas do GRADIP e dos demais serviços planejados.

Não instalar uma VM para Python por presunção: decidir isolamento e recursos de HKE/Ariadne conforme a arquitetura deles e as capacidades reais do host.

## 9. Validação e critérios de aceite por pacote

Aplicar o método vigente do projeto, calibrando risco: migração, identidade, autorização, escrita e custódia exigem atenção proporcional. A autochecagem do executor não substitui a revisão independente prevista.

| Frente | Evidência mínima |
| --- | --- |
| Contratos | Mesmas entradas válidas/inválidas e mesmos resultados/recusas da referência; diferenças autorizadas explicitadas. |
| Permissões | Pessoa de outro aluno/setor, conta sem permissão, acesso revogado e administração testados por operações reais da API. |
| Jornada | Começar com serviço não configurado; configurar pela interface, recarregar, enviar, atender e acompanhar até o resultado. |
| Calendário | Fechado/aberto, limites de horário, referência acadêmica, ensaio e preservação de pedidos já recebidos. |
| Concorrência | Reenvio, conflito de versão, clique repetido, duas decisões simultâneas e retomada após interrupção. |
| Documentos/comunicação | Campo de anexo, pasta/destino, permissão, falha/retomada, versão e destinatários; nenhuma duplicação por reprocessamento. |
| Dados | Conversão em cópia, relações/IDs/versões/histórico reconciliados, restauração e replay ensaiados. |
| Interface | Rotas diretas, menu/retorno/filtros, celular, zoom, teclado, temas e acessibilidade sem regressão material. |
| Infraestrutura | Build/execução reproduzíveis, reinício, logs sem dados excessivos, alertas e recuperação operacional. |

Identificar revisão, comandos, ambiente, fixtures e limitações em cada entrega. Não reutilizar a contagem de testes de uma revisão como prova de outra. Não criar campanha geral de auditoria a cada alteração documental ou visual; testar o que muda e ampliar quando falhas/risco justificarem.

## 10. Corte, convivência e retorno

Antes de qualquer virada, produzir um runbook específico do serviço com dono da escrita, fronteiras de leitura, versão de schema/API, fila de integração, responsáveis, janela e condições de abortar.

1. Ensaiar em cópia e comparar a referência com Laravel. Comparações paralelas devem ser somente leitura ou com efeitos externos suprimidos; não mandar duas mensagens reais para provar equivalência.
2. Definir o roteamento que escolhe um único backend de escrita por serviço, inclusive para abas antigas e requisições em andamento. Recusar ou encaminhar explicitamente clientes incompatíveis.
3. Definir um watermark, bloquear a escrita antiga no recorte, capturar o delta final e reconciliar. Usuário com tela aberta recebe uma resposta recuperável, sem perder silenciosamente o pedido.
4. Drenar ou transferir as tarefas pendentes com IDs, reservas e resultados preservados. Só um executor é dono de cada tarefa externa; callback tardio tem destino definido.
5. Abrir o serviço no novo backend, observar e conferir pedidos, documentos e comunicações. Registrar o aceite antes de avançar ao próximo.
6. Se houver retorno, suspender novas escritas do recorte, preservar o que entrou e reconciliar o delta/efeitos externos. Só reabrir o backend anterior se ele conseguir representar esses dados e operações.
7. Manter sistemas/contratos antigos enquanto houver consumidor ativo. Retirar depois de evidência de estabilização e decisão registrada.

Não restaurar uma cópia antiga sobre pedidos novos. Não improvisar dupla escrita D1/PostgreSQL: se ela se mostrar necessária, especificar consistência, recuperação e prova em decisão própria antes de ativá-la.

## 11. Decisões abertas e evidência necessária

| ID | Decisão futura | Proposta inicial | Evidência para fechar |
| --- | --- | --- | --- |
| DL-01 | Integração, módulo ou conversão de backend? | Começar com piloto; migração progressiva somente se houver ganho. | Resultado L02–L06 e custo de operação/manutenção. |
| DL-02 | PHP/Laravel e versões USPdev | Escolher combinação mantida e compatível na data de execução. | Matriz resolvida, lockfiles e testes no banco/runtime alvos. |
| DL-03 | Banco GRADIP | Avaliar PostgreSQL frente a compatibilidade/custo; manter separado logicamente do HKE. | SQL/migrations de cada pacote e conversão ensaiados. |
| DL-04 | Local do frontend e sessão | Preservar UI; escolher hospedagem/origem com base operacional. | Provas de sessão, CORS/CSRF/proxy e roteamento por serviço. |
| DL-05 | Senha Única e contas externas | Somar identidade USP com associação controlada. | Credenciais autorizadas e matriz de colisões/revogação testada. |
| DL-06 | Replicado direto ou API | Menor escopo autorizado suficiente, com proveniência. | Acordo com TI sobre rede, visões, disponibilidade e atualização. |
| DL-07 | forms/workflow | Adotar apenas se preservarem os contratos com menos manutenção. | Um fluxo representativo com anexos, decisões e falhas. |
| DL-08 | Integração Google | Preservar inicialmente o adaptador; revisar fronteiras necessárias. | Bilhetes/tarefas/callbacks, idempotência e custódia comprovados. |
| DL-09 | Continuidade e recursos do host | Dimensionar GRADIP e HKE/Ariadne juntos, com responsabilidades separadas. | Carga, disco, backup/restore, energia e manutenção acordados. |
| DL-10 | Primeiro serviço e lote de corte | Trancamento Total é candidato, não decisão irrevogável. | Inventário final, risco e representatividade. |
| DL-11 | Licenças e incorporação | Avaliar cada componente e suas obrigações antes de copiar/integrar. | Registro de licença/revisão e forma de uso/distribuição. |

As propostas não dependem de respostas imediatas. Consolidar escolhas com o responsável quando a evidência existir; não interromper a implementação atual para decidir detalhes prematuros.

## 12. Primeiro mandato quando esta frente começar

O primeiro mandato de execução deve ser **L00–L01**, limitado a levantar a base final e preparar a paridade. Ele deve:

- identificar a revisão implantada e os PRs integrados, sem trocar a base do responsável por inferência;
- ler contexto, decisões, contratos efetivos e os dois documentos desta frente;
- registrar serviços completos, dependências, dados e diferenças de ambiente;
- elaborar matriz de contratos/testes e propostas de piloto/compatibilidade;
- separar dependências institucionais ainda não disponíveis de trabalho possível com dados fictícios;
- entregar documentação em branch/PR, sem instalar no servidor, migrar dados reais ou alterar produção.

Os mandatos seguintes serão definidos pelo resultado desse inventário. Cada um deve indicar escopo, fontes, invariantes, cenários de aceitação, revisão independente e limites operacionais. Isso permite continuidade por Claude Code, Codex ou outra ferramenta sem depender desta conversa.

## 13. Estado das etapas

- [x] Pesquisa USPdev registrada e incorporada ao repositório.
- [x] Roadmap futuro e critérios de preservação/aceite desenhados.
- [ ] L00 — abertura da frente após fechamento do portal atual.
- [ ] L01 — inventário final e contratos.
- [ ] L02–L08 — laboratório, provas e implementação por domínios.
- [ ] L09–L11 — homologação institucional, virada e estabilização.

**Nenhuma etapa L00–L11 foi executada por esta entrega documental.**
