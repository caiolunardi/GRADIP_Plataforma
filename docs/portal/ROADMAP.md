# Roadmap do portal GRADIP

Atualizado em 04/12/2026. O estado das implementações e publicações continua em [Contexto/ATUAL.md](../../Contexto/ATUAL.md); as tarefas abertas ficam em [PENDENCIAS.md](../../Contexto/PENDENCIAS.md). Este documento registra a evolução pretendida, sem fixar datas de entrega ou apresentar planejamento como funcionalidade disponível.

## Laravel e integrações USPdev — frente futura

A pedido do responsável em 04/12/2026, o [roadmap Laravel/USPdev](ROADMAP_LARAVEL_USPDEV.md) prepara uma possível evolução tecnológica **depois de concluir e validar o portal atual**. A [pesquisa completa](USPDEV_LEVANTAMENTO_2026-12-04.md) acompanha o plano. Etapas próprias L00–L11 cobrem contratos/paridade, laboratório, identidade, dados, integrações, serviços completos, grade e operação/corte. A avaliação pode resultar em integração por API, módulo separado ou migração progressiva do backend, preservando a interface. Esta frente não inicia implementação nem altera a ordem dos pacotes funcionais vigente no cronograma.

## Migração funcional — cronograma de 30/11/2026

O plano detalhado está em [CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md](CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md), com a [matriz de regras e fontes](MATRIZ_REGRAS_MIGRACAO.md). Diretriz do responsável: **cada formulário entra junto com seu gerenciador funcional**, incluindo atendimento e acompanhamento, em vez de publicar apenas recepção de pedidos.

**Próximos pacotes, por decisão do responsável em 04/12/2026: B10 (Estrutura Curricular) → B8 (BUSP) → B9 (Intercâmbio). B11 (áreas de secretarias/docentes e fluxo da grade) fica para depois desses pacotes e da nova especificação do responsável.** O histórico anterior segue TRT → Habilitações → catálogo mínimo/Pessoas → Exclusão → Parcial → Regras Curriculares/simulador → Colação/Diplomas. Existem gerenciadores fora do repositório e serviços externos sem fonte; essas lacunas são explícitas e não travam os pares com regra conhecida. A estimativa é por rodada completa, revisável depois dos primeiros pares; não é data garantida. O pedido atual é de planejamento, sem nova implementação ou publicação.

## Frentes de evolução

| Frente | Próxima evolução |
|---|---|
| Pessoas e dados | Importação real concluída e informada pelo responsável. Conferência de campos ausentes e escolhas de contatos/pastas preparada; conferir a publicação e completar as fichas conforme necessário. |
| Serviços acadêmicos | Meus pedidos e resumo de atendimento preparados para TRT. Expandir gradualmente os formulários conectados e os fluxos entre Graduação, departamentos e docentes. |
| Experiência de uso | Desenvolver notificações baseadas nos eventos reais dos atendimentos e solicitações. |
| Apoio aos servidores no navegador | Criar uma extensão Chrome que faça a ponte entre as telas do Júpiter e o GRADIP. Visão detalhada abaixo. |
| Outros setores | Incorporar progressivamente serviços como aproveitamento de estudos e trâmites financeiros, com acessos definidos pela administração. |

## B11 — áreas próprias e fluxo especial da grade

**Adiado por decisão do responsável em 04/12/2026.** Secretarias e docentes terão áreas próprias para preencher as informações da grade. O responsável preparará uma especificação do fluxo especial, incluindo permissões e organização dessas áreas. Até essa definição, o protótipo não representa contrato funcional aprovado; não implementar suas etapas/ratificações por inferência.

B10 permanece independente dessas escolhas: entrega a Estrutura Curricular e os dados de preparação da grade. B8 e B9 seguem depois de B10. A conexão Drive por setor abaixo continua como requisito futuro do B11 e será detalhada junto com a área das secretarias.

## Google Drive por setor — área das secretarias

**Requisito informado pelo responsável em 02/12/2026. Planejado para B11, sem implementação nesta rodada.** Hoje o Drive do GRADIP está configurado no adaptador institucional e no preparo privado do operador; a raiz dos alunos é registrada na base. Não existe uma tela de conexão de armazenamento por secretaria.

Quando as secretarias tiverem sua área, cada setor deve poder configurar o próprio destino de documentos por uma opção de armazenamento/Google Drive. Ponto de entrada proposto: **Área do setor → Configurações → Google Drive**.

- Vincular a pasta ou o Drive compartilhado destinado ao setor e visualizar o destino e a situação do acesso.
- Validar o destino e as permissões necessárias antes de confirmar a configuração.
- Permitir alteração somente ao responsável autorizado pelo setor ou à administração, com autoria e histórico.
- Isolar a configuração por unidade: uma secretaria não configura o destino de outra, e os destinos setoriais não substituem a raiz de alunos do GRADIP.
- Preservar as referências dos arquivos já gravados quando o destino mudar, sem mover/apagar documentos automaticamente.

**Proposta técnica inicial, a validar no desenho de B11:** aproveitar pastas/Drives compartilhados com acesso concedido à conta institucional do adaptador. Se o requisito for executar pela conta Google própria de cada setor, será necessária uma autorização de Drive específica; o login do portal não concede esse acesso por si só. A escolha do mecanismo ainda não está fechada. Referência pública de permissões: https://developers.google.com/workspace/drive/api/guides/manage-sharing .

Critérios previstos: configurar e consultar apenas o próprio setor; recusar pasta inacessível; preservar arquivos/destinos históricos; impedir que alteração setorial afete anexos do GRADIP ou arquivos de outra unidade. O esforço será dimensionado junto com a área das secretarias.

## Extensão Chrome — ponte Júpiter ↔ GRADIP

**Atualização de 22/12/2026:** arquitetura em definição em [`extensao/`](../../extensao/README.md). O primeiro recorte passou a ser o histórico escolar; Pessoas vem depois.

**Status: planejada, por solicitação do responsável em 28/11/2026.** Será uma ferramenta de apoio aos servidores, vinculada ao Portal dos Servidores. Não foi implementada nesta rodada e não faz parte do piloto da apresentação.

O servidor entra normalmente no Júpiter. A extensão atua sobre a tela em que ele está trabalhando, para reduzir cópias, digitação e recadastro entre os dois sistemas. O portal mantém os fluxos, os dados e as permissões próprios do GRADIP.

### Capacidades pretendidas

| Ação | Resultado pretendido |
|---|---|
| **Importar para o portal** na ficha de um aluno no Júpiter | Criar o cadastro no GRADIP com os dados disponíveis na tela: número USP, nome, ingresso e contatos, conforme o mapeamento daquela página. |
| Conferir um cadastro já existente | Identificar a pessoa pelo número USP e apresentar diferenças antes de atualizar, preservando o histórico e evitando duplicidades. |
| Importar informações acadêmicas | Trazer informações selecionadas de disciplinas e estrutura curricular para os módulos correspondentes do portal. |
| Preencher campos no Júpiter | Usar informações preparadas no GRADIP para preencher os campos da tela acadêmica aberta, incluindo os de estrutura curricular. |
| Ampliar as ferramentas de apoio | Acrescentar ações específicas para outros fluxos da Graduação, conforme os serviços forem definidos. |

O mapeamento será feito por tela e por campo. Número USP e códigos acadêmicos conservam zeros à esquerda. Dados que a página não disponibilizar não serão inventados; referências próprias do portal, como a pasta Drive, continuam sendo mantidas no GRADIP.

### Controle humano

**Atualização de 22/12/2026:** a extensão pode acionar comandos que só consultam; a regra abaixo vale para tudo o que grava. [Detalhe](../../extensao/ARQUITETURA.md#7-o-que-a-extensão-pode-fazer-no-júpiter).

**No Júpiter, a extensão preenche; a pessoa confere, decide e clica.** Ela não acionará botões de salvar, enviar, confirmar, deferir, indeferir ou efetivar atos acadêmicos. Também não tomará decisões acadêmicas ou administrativas.

A importação para o GRADIP é uma ação explicitamente iniciada pelo servidor, como o clique em **Importar para o portal**. A tela deve permitir conferir o destino e os dados, especialmente quando já existir cadastro ou houver divergência. O botão de importação da extensão não equivale à confirmação de uma operação no Júpiter.

### Integração com o portal

O login no Júpiter continua na sessão do navegador; suas credenciais e cookies não serão enviados ao GRADIP. A extensão usará a autenticação e as permissões próprias do portal para importar dados. Ter acesso ao Júpiter, ou instalar a extensão, não concede permissão de edição no GRADIP.

As gravações passam pela API autorizada do portal, com atribuição do servidor responsável, origem da importação e tratamento de repetição/conflito. A extensão não acessa diretamente o D1 nem cria perfis de acesso a partir do conteúdo de uma página.

### Sequência proposta para desenvolvimento futuro

1. **Primeiro recorte: Pessoas.** Reconhecer uma ficha de aluno aberta no Júpiter, mapear os campos disponíveis e executar a importação assistida para cadastro novo ou conferência do existente.
2. **Estrutura curricular.** Acrescentar leitura de informações acadêmicas e preenchimento assistido dos campos correspondentes, com confirmação exclusivamente humana no Júpiter.
3. **Outros fluxos.** Expandir as funções conforme os módulos do portal e as necessidades dos servidores evoluírem.

Essa ordem é uma proposta para começar pequeno e validar utilidade. Antes da implementação, levantar as telas reais, os campos e o fluxo com o responsável e calibrar o esforço de engenharia pelo método Lunaris DEV, concentrando a garantia em acesso e integridade das importações. Mudanças nas páginas do Júpiter devem ser detectadas para evitar importar ou preencher campos incorretos.

A inclusão no roadmap autoriza o registro da visão futura. Não inicia desenvolvimento da extensão, acesso ao Júpiter, importação de dados ou publicação de software.
