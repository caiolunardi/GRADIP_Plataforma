# Laravel na comunidade USPdev e possibilidades para GRADIP/Hermes

Documento de apoio ao [roadmap futuro Laravel/USPdev](ROADMAP_LARAVEL_USPDEV.md). Este é o levantamento de 04/12/2026; a implementação deve revalidar as fontes e as versões.

Pesquisa realizada em 04/12/2026 para compreender a tecnologia antes de decidir uma eventual migração.

## Resultado principal

O argumento mais forte para Laravel no contexto pesquisado é o ecossistema compartilhado da USPdev: autenticação institucional, consultas ao Replicado, formulários, fluxos, identidade visual e ferramentas de desenvolvimento. Esses componentes permitem que equipes construam aplicações administrativas com convenções e dependências semelhantes.

Essa é uma interpretação do conjunto de projetos, não uma promessa de manutenção comunitária ou uma determinação institucional de usar Laravel. A comunidade também publica soluções para Django, WordPress e Drupal. Nada foi instalado, executado ou alterado nesta pesquisa.

## Escopo e limites

Foram consultados o [site da comunidade](https://uspdev.github.io/), o [catálogo de projetos](https://uspdev.github.io/projetos/) e o material [Laravel no contexto da USP](https://uspdev.github.io/laravel). O aprofundamento incluiu os manifests Composer de 22 repositórios, documentação de aplicações e pacotes e leitura dirigida de código em dez repositórios. Duas integrações adicionais foram consultadas para comparação: Senha Única genérica em PHP e Django OAuth USP.

O catálogo apresentou um retrato atualizado em 20/11/2026. Ele serve como índice, mas versões e descrições devem ser confrontadas com os arquivos atuais. Não foram auditadas todas as linhas dos projetos, executadas suas suítes ou verificadas as instalações das unidades. As funcionalidades descritas são as documentadas e observadas no código, sem atestado de uso em produção de cada aplicação.

## O que Laravel faz nesses sistemas

Laravel organiza a aplicação do servidor: define endereços e ações, recebe formulários, valida entradas, consulta e grava no banco local, aplica permissões, envia notificações e produz páginas ou respostas JSON. As regras de cada serviço continuam sendo implementadas pela equipe.

Nos projetos examinados aparecem rotas, controllers, models, migrations e telas Blade. Blade é o mecanismo de templates PHP, não React. No Equivalência, por exemplo, as rotas de requerimentos exigem autenticação e permissões específicas; o controller aplica as verificações do fluxo. No Datagrad, controllers consultam classes locais de acesso ao Replicado e montam relatórios. No Chamados, o controller articula filas, pessoas e permissões. Essa organização torna o problema do setor uma aplicação administrativa própria.

Fontes de código: [Equivalência — rotas](https://github.com/uspdev/equivalencia/blob/main/routes/web.php), [controller de aproveitamento](https://github.com/uspdev/equivalencia/blob/main/app/Http/Controllers/AproveitamentoController.php), [Datagrad — controller](https://github.com/uspdev/datagrad/blob/main/app/Http/Controllers/GraduacaoController.php) e [Chamados — controller](https://github.com/uspdev/chamados/blob/master/app/Http/Controllers/ChamadoController.php).

## Aplicações particularmente relevantes

| Projeto | Problema documentado | Relação com o trabalho do IPUSP |
| --- | --- | --- |
| [CCG](https://github.com/uspdev/ccg) | Consulta resumo escolar pela replicação do Júpiter e compara disciplinas/créditos com currículos cadastrados; contempla dispensas, equivalências e relatórios. | Referência direta para conferência de conclusão e regras curriculares. É necessário comparar as regras com as habilitações e os currículos do IPUSP. |
| [Datagrad](https://github.com/uspdev/datagrad) | Relatórios para graduação: currículos, oferta, carga didática, grade horária e evasão. | Consultas e relatórios de apoio à gestão, com dados acadêmicos obtidos do Replicado. |
| [Equivalência](https://github.com/uspdev/equivalencia) | Requerimentos de equivalência/aproveitamento, com formulários e transições de workflow. | Referência para pedidos que passam por análise e decisão de mais de um ator. |
| [Estágios](https://github.com/uspdev/estagios) | A documentação apresenta áreas para empresas, graduação e pareceristas, com vagas, estudantes, termos e pareceres. | Referência de fluxos com público externo e equipe acadêmica. O próprio README indica adaptação para outras unidades em andamento. |
| [Chamados](https://github.com/uspdev/chamados) | Filas por setor, triagem, anexos, observadores, notas internas e e-mails. | Referência para atendimento e para a concepção de serviços do Hermes. |
| [Salas](https://github.com/uspdev/salas) | Reserva de espaços, calendário, aprovações, sobreposição de horários, restrições e notificações. | Referência para reservas; não equivale automaticamente ao fluxo colaborativo específico da grade do GRADIP. |
| [AI Services](https://github.com/uspdev/ai-services) | Interface e respostas para serviços de IA: bibliografia, revisão de ementas e produção de textos; gestão de versões de prompts. | Exemplo de Laravel como camada de aplicação sobre serviços de IA. Não é evidência de que ofereça as funções do HKE ou da Ariadne. |
| [Pessoas](https://github.com/uspdev/pessoas) | Interface de consulta ao Replicado, campos locais e níveis de acesso. | Referência para separar dados institucionais de complementos e permissões locais. |

## Peças compartilhadas e suas condições de uso

### Senha Única

[senhaunica-socialite](https://github.com/uspdev/senhaunica-socialite) integra Laravel à autenticação USP e acrescenta rotas e recursos administrativos configuráveis. Depende de credenciais e cadastro de callback; instalar a biblioteca não concede esses acessos. A documentação diferencia vínculos recebidos da USP e permissões criadas pela aplicação. Para o GRADIP, preservar a matriz por pessoa/setor/serviço e planejar a convivência com os acessos externos existentes.

Fonte complementar: [permissões e funções](https://github.com/uspdev/senhaunica-socialite/blob/master/docs/permissions.md). O config consultado oferece controles para rotas, interface administrativa, debug e loginas; são opções a revisar num piloto, sem importar configurações cegamente.

### Dados do Replicado

[replicado](https://github.com/uspdev/replicado) é uma biblioteca PHP de consultas aos bancos replicados da USP; [laravel-replicado](https://github.com/uspdev/laravel-replicado) integra sua configuração ao framework. O código de graduação contém métodos para alunos, cursos e informações acadêmicas. A instalação exige acesso autorizado ao banco, credenciais, configuração da unidade e driver adequado ao servidor Sybase/MSSQL.

O banco local da aplicação guarda seus pedidos, decisões e complementos; ele é distinto do Replicado. Não foi encontrada nesta leitura uma API de escrita que permita efetivar trancamentos ou outras operações no Júpiter. Consultar dados corporativos não equivale a executar atos acadêmicos. Disponibilidade e atualização das visões precisam ser confirmadas com a TI responsável.

Fonte de código: [Graduacao.php](https://github.com/uspdev/replicado/blob/master/src/Graduacao.php).

### Formulários e fluxos

[forms](https://github.com/uspdev/forms) documenta definições versionadas, validação, respostas e arquivos. Sua [API](https://github.com/uspdev/forms/blob/main/docs/api/api_facade.md) também prevê submissão sem usar o HTML gerado, o que pode facilitar uma interface própria. [workflow](https://github.com/uspdev/workflow) oferece definições de estados e transições e é utilizado pelo Equivalência. São candidatos para estudo: as regras acadêmicas, autorizações, rastreabilidade e garantias transacionais específicas do GRADIP continuam exigindo validação.

### Interface institucional

[laravel-usp-theme](https://github.com/uspdev/laravel-usp-theme) oferece templates, menus, componentes e skins. Seu uso pode acelerar uma nova aplicação com aparência USP, mas não é obrigatório para usar Laravel. Preservar a interface atual do GRADIP com uma API Laravel é uma alternativa; componentes e páginas administrativas dos pacotes precisam de integração visual própria quando utilizados.

### Projeto inicial e testes

[starter](https://github.com/uspdev/starter) é um esqueleto com bibliotecas pré-configuradas. [starter-ng](https://github.com/uspdev/starter-ng) gera um novo Laravel e acrescenta tema, autenticação, ferramentas e stubs de implantação. O script consulta versões durante a criação; é preciso validar o conjunto resolvido e fixar dependências.

O [senhaunica-faker](https://github.com/uspdev/senhaunica-faker) simula o fluxo de autenticação para desenvolvimento. O Replicado também oferece modo fake em métodos suportados. Isso permite preparar um piloto sem depender inicialmente dos dados reais. O Compose do starter-ng inclui serviços de laboratório, como MariaDB, interface administrativa, navegador de testes, captura de e-mails e autenticação fictícia; é referência de desenvolvimento, não um pacote de produção pronto para o IPUSP.

## Como isso pode ser usado no GRADIP/Hermes

Há três estratégias plausíveis, a comparar depois da conclusão e validação do portal atual:

| Estratégia | Aproveitamento | Trabalho a avaliar |
| --- | --- | --- |
| Manter o portal atual e acrescentar uma integração USP | Usar API intermediária ou serviço autorizado para consultas institucionais. | Credenciais, escopo de dados, contrato da API, identidade, falhas e segurança. |
| Criar um módulo Laravel separado | Experimentar um serviço institucional com pacotes USPdev, sem reescrever os demais. | Integração entre aplicações, manutenção, sessão e divisão de responsabilidades. |
| Migrar o backend para Laravel | Reimplementar as operações preservando a interface e os contratos existentes. | Autenticação, permissões, banco, filas, anexos, integrações e equivalência dos testes. |

A primeira alternativa tem uma referência concreta: [replicado-ws](https://github.com/uspdev/replicado-ws) expõe consultas por API com respostas JSON. Seu manifest usa FlightPHP, portanto esse serviço não é uma aplicação Laravel completa. Ele mostra que consumir dados do ecossistema não obriga reescrever todos os consumidores. O código de autenticação e a implantação devem ser avaliados antes de qualquer adoção; credenciais de integração permanecem no servidor.

Laravel pode compor o portal e os processos administrativos enquanto HKE e Ariadne mantêm seus componentes em outras linguagens. Essa é uma possibilidade arquitetural, não integração pronta encontrada nos repositórios. Não há necessidade de converter o HKE ou a Ariadne apenas para aproveitar bibliotecas PHP no portal.

## Caminho recomendado para aprender no contexto da USP

1. Ler o treinamento da comunidade com foco em conceitos: rotas, models, controllers, validação, autorização e migrations. Tratar comandos antigos de laboratório como exemplos históricos.
2. Examinar CCG, Datagrad e Equivalência lado a lado com nossos requisitos para entender quais partes são reaproveitáveis.
3. Quando for decidido iniciar o laboratório, criar um projeto separado, com dependências compatíveis e dados fictícios. O starter-ng é candidato a comparar com Laravel limpo e pacotes selecionados.
4. Demonstrar um fluxo pequeno: pessoa autenticada no simulador, consulta fictícia de aluno e relatório somente de leitura, com permissões explícitas.
5. Com o piloto validado, alinhar com a TI do IPUSP credenciais de Senha Única, callbacks, rede/visões do Replicado, domínio e responsabilidades de manutenção.
6. Decidir a extensão da adoção pelo ganho demonstrado e pelo custo de preservar contratos, e não apenas pela preferência de linguagem.

## Pontos que impedem tratar o catálogo como instalação pronta

- **Versões diferentes:** os manifests examinados abrangem Laravel 11, 12 e 13. O catálogo mostra CCG como Laravel 6, enquanto seu manifest consultado declara `^13.17`. O README do starter também não acompanha integralmente o manifest. Conferir a revisão e o lockfile de cada projeto; não combinar pacotes apenas pela descrição do catálogo.
- **Banco:** vários exemplos usam MySQL/MariaDB. O suporte do Laravel a PostgreSQL não comprova que todos os pacotes, queries ou utilitários de terceiros funcionem nele. O backup/restore descrito no laravel-tools é para MySQL/MariaDB; não resolve por presunção o PostgreSQL do HKE.
- **Segurança e identidade:** revisar opções administrativas, debug, loginas, público admitido e privilégios no servidor. Autenticação USP não substitui autorização de negócio.
- **Licenças:** há declarações MIT e GPL-2.0-or-later nos manifests; não assumir que todos os componentes tenham a licença do Laravel. Conferir as licenças efetivas dos componentes escolhidos na avaliação de adoção.
- **Operação:** runtime PHP, drivers, filas, agendamentos, armazenamento, backup, proxy HTTPS e reinício precisam ser preparados para a infraestrutura do IPUSP. O teste Hello World não valida essas dependências.

## Registro dos manifests consultados

A tabela a seguir registra os requisitos declarados nos arquivos consultados nesta data. Não constitui execução do Composer, teste de compatibilidade ou confirmação da versão instalada em produção.

| Repositório | Laravel declarado | PHP declarado | Fonte consultada |
| --- | --- | --- | --- |
| starter | ^13.0 | ^8.2 | [composer.json](https://github.com/uspdev/starter/blob/main/composer.json) — blob `0568eb90bcb5` |
| starter-ng | Pacote/serviço; sem laravel/framework direto | ^8.2 ou ^8.3 | [composer.json](https://github.com/uspdev/starter-ng/blob/main/composer.json) — blob `e5488b17d8d1` |
| senhaunica-socialite | Pacote/serviço; sem laravel/framework direto | ^7 ou ^8 | [composer.json](https://github.com/uspdev/senhaunica-socialite/blob/master/composer.json) — blob `a23bddaa2640` |
| replicado | Pacote/serviço; sem laravel/framework direto | ^7 ou ^8 | [composer.json](https://github.com/uspdev/replicado/blob/master/composer.json) — blob `3087d00292d9` |
| laravel-replicado | Pacote/serviço; sem laravel/framework direto | Não declarado diretamente | [composer.json](https://github.com/uspdev/laravel-replicado/blob/main/composer.json) — blob `a48715737674` |
| laravel-usp-theme | Pacote/serviço; sem laravel/framework direto | Não declarado diretamente | [composer.json](https://github.com/uspdev/laravel-usp-theme/blob/master/composer.json) — blob `3d9d3829b60d` |
| workflow | Pacote/serviço; sem laravel/framework direto | ^8.2 | [composer.json](https://github.com/uspdev/workflow/blob/master/composer.json) — blob `c89857b18e2f` |
| forms | Pacote/serviço; sem laravel/framework direto | ^8.2 | [composer.json](https://github.com/uspdev/forms/blob/main/composer.json) — blob `aef174376849` |
| datagrad | ^12.0 | ^8.2 | [composer.json](https://github.com/uspdev/datagrad/blob/main/composer.json) — blob `5f53149732af` |
| equivalencia | ^11.0 | ^8.2 | [composer.json](https://github.com/uspdev/equivalencia/blob/main/composer.json) — blob `96dd85dcf0c9` |
| estagios | ^12.0 | ^8.3 | [composer.json](https://github.com/uspdev/estagios/blob/master/composer.json) — blob `de37e1128a44` |
| chamados | ^12.0 | ^8.2 | [composer.json](https://github.com/uspdev/chamados/blob/master/composer.json) — blob `ceeb1d92248d` |
| solicitacoes-documentos | ^12.0 | ^8.2 | [composer.json](https://github.com/uspdev/solicitacoes-documentos/blob/main/composer.json) — blob `a9b77b4ed4aa` |
| defesas | ^12.0 | ^8.3.10 | [composer.json](https://github.com/uspdev/defesas/blob/master/composer.json) — blob `e95d69075cb2` |
| salas | ^12.0 | ^8.2 | [composer.json](https://github.com/uspdev/salas/blob/master/composer.json) — blob `8535ee74d0ef` |
| ai-services | ^13.0 | ^8.3 | [composer.json](https://github.com/uspdev/ai-services/blob/main/composer.json) — blob `e0d875225202` |
| ccg | ^13.17 | ^8.3 | [composer.json](https://github.com/uspdev/ccg/blob/master/composer.json) — blob `c522f617279a` |
| replicado-ws | Pacote/serviço; sem laravel/framework direto | Não declarado diretamente | [composer.json](https://github.com/uspdev/replicado-ws/blob/master/composer.json) — blob `ecb01c814e5f` |
| senhaunica-faker | ^13.7 | ^8.3 | [composer.json](https://github.com/uspdev/senhaunica-faker/blob/master/composer.json) — blob `672e7de6521b` |
| laravel-usp-validators | Pacote/serviço; sem laravel/framework direto | Não declarado diretamente | [composer.json](https://github.com/uspdev/laravel-usp-validators/blob/master/composer.json) — blob `3b1b5f51da3f` |
| laravel-tools | Pacote/serviço; sem laravel/framework direto | ^7.3 ou ^8.0 | [composer.json](https://github.com/uspdev/laravel-tools/blob/main/composer.json) — blob `cc39bec088a1` |
| pessoas | ^11.0 | ^8.4 | [composer.json](https://github.com/uspdev/pessoas/blob/master/composer.json) — blob `266a93645de4` |


