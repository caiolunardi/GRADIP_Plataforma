# Roadmap do portal GRADIP

Atualizado em 29/11/2026. O estado das implementações e publicações continua em [Contexto/ATUAL.md](../../Contexto/ATUAL.md); as tarefas abertas ficam em [PENDENCIAS.md](../../Contexto/PENDENCIAS.md). Este documento registra a evolução pretendida, sem fixar datas de entrega ou apresentar planejamento como funcionalidade disponível.

## Migração funcional — cronograma de 30/11/2026

O plano detalhado está em [CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md](CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md), com a [matriz de regras e fontes](MATRIZ_REGRAS_MIGRACAO.md). Diretriz do responsável: **cada formulário entra junto com seu gerenciador funcional**, incluindo atendimento e acompanhamento, em vez de publicar apenas recepção de pedidos.

Ordem: fechar TRT → Habilitações → catálogo mínimo/Pessoas → Exclusão → Parcial → Regras Curriculares/simulador → Colação/Diplomas/Pessoas → BUSP e Intercâmbio conforme levantamento → Estrutura/Grade completas. Existem gerenciadores fora do repositório e serviços externos sem fonte; essas lacunas são explícitas e não travam os pares com regra conhecida. A estimativa é por rodada completa, revisável depois dos primeiros pares; não é data garantida. O pedido atual é de planejamento, sem nova implementação ou publicação.

## Frentes de evolução

| Frente | Próxima evolução |
|---|---|
| Pessoas e dados | Importação real concluída e informada pelo responsável. Conferência de campos ausentes e escolhas de contatos/pastas preparada; conferir a publicação e completar as fichas conforme necessário. |
| Serviços acadêmicos | Meus pedidos e resumo de atendimento preparados para TRT. Expandir gradualmente os formulários conectados e os fluxos entre Graduação, departamentos e docentes. |
| Experiência de uso | Desenvolver notificações baseadas nos eventos reais dos atendimentos e solicitações. |
| Apoio aos servidores no navegador | Criar uma extensão Chrome que faça a ponte entre as telas do Júpiter e o GRADIP. Visão detalhada abaixo. |
| Outros setores | Incorporar progressivamente serviços como aproveitamento de estudos e trâmites financeiros, com acessos definidos pela administração. |

## Extensão Chrome — ponte Júpiter ↔ GRADIP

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
