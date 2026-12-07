# Rodada 171 — paridade com o legado como premissa de implementação

Data: 04/12/2026 (Brasília). Base remota: `2a45207260bb8505e9c34f309b3ac31fadbe2526`. Continuação documental do PR #73.

## Orientação do responsável

Enquanto publicava a correção do gerenciador COL, o responsável reiterou a premissa de seguir contratos, regras de negócio e funcionalidades estabelecidos no repositório `Sistemas_IPUSP_GoogleScript`. Apontou a chegada do pedido até o servidor como parte da jornada que precisa funcionar. Informou que iria conferir a publicação; não foi recebido resultado dessa conferência nesta rodada.

Também mencionou a intenção de trazer futuramente o conteúdo antigo para o repositório novo como acervo histórico, sem executá-lo como parte da plataforma. Nenhuma transferência, desativação ou migração de dados foi iniciada.

## Registro realizado

- Criado `AGENTS.md` na raiz com entrada de contexto e premissa obrigatória para implementadores/revisores.
- Criado `docs/portal/PREMISSA_DE_PARIDADE_COM_LEGADO.md`: fontes por revisão, regras e responsabilidades, tabela de correspondência, evidências e jornada completa.
- Reforçadas as entradas do README, contexto, matriz de regras e cronograma. Decisões já aprovadas permanecem válidas; não se exige copiar bugs ou particularidades técnicas antigas.
- Intenção de acervo futuro separada de aplicação funcional e de migração de dados.

Fonte antiga conferida: branch principal em `01f944dd429880365e681a8cfb2c3746f5243930`, README e `docs/arquitetura/GUIA_DE_MIGRACAO_TECNOLOGICA.md`. O guia já distingue regra administrativa e tecnologia, prevê rastrear fonte/teste e ressalva defeitos históricos. A matriz existente continua sendo inventário inicial, não prova retroativa de todos os serviços.

## Verificação e limites

Somente Markdown alterado. Conferidos caminhos/links locais, diferença documental e `git diff --check`. Não se repetiram suítes de aplicação porque não houve alteração de código, configuração, dependência, migration ou integração. A revisão funcional `2a45207` continua sendo a entregue para deploy; este registro não exige republicação. PR permanece aberto, sem merge ou operação remota pelo agente.

[Premissa](../../docs/portal/PREMISSA_DE_PARIDADE_COM_LEGADO.md) · [Instruções para agentes](../../AGENTS.md).
