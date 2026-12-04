# Planejamento futuro Laravel/USPdev — 04/12/2026

## Pedido do responsável

Incorporar ao repositório o levantamento da comunidade USPdev e um roadmap de implementação Laravel, suficientemente definido para retomada após o portal atual estar funcional e validado. Registrar oportunidades de reaproveitamento para futuros agentes, inclusive Claude Code.

## Entrega

- [Roadmap L00–L11](../../docs/portal/ROADMAP_LARAVEL_USPDEV.md): abertura futura, contratos e paridade, laboratório/compatibilidade, identidade, dados, integrações, serviços completos, currículo, grade, homologação e virada gradual.
- [Levantamento completo](../../docs/portal/USPDEV_LEVANTAMENTO_2026-12-04.md), com 22 manifests e fontes primárias de projetos/pacotes.
- Links no README, índice de contexto e roadmap geral.

## Base e limites

Main consultada: `4a566b511ac8517d7b2ee39e1e206ab2ab45a93c`. PRs #73 (evolução funcional) e #74 (servidor) permaneciam abertos; foram consultados como fontes separadas. A sequência B10 → B8 → B9 e adiamento de B11 consta da documentação candidata do PR #73 e da orientação do responsável, sem alteração por esta rodada.

O plano recomenda provar o ganho antes de definir a extensão da conversão, conservar a UI e entregar cada serviço de ponta a ponta. Decisões de banco, versões e incorporação de pacotes continuam abertas, com evidências necessárias explicitadas. O plano não classifica o portal atual como concluído.

Entrega exclusivamente documental em branch/PR próprios. Sem código funcional, dependências instaladas, migration, dados reais, operações no servidor, deploy ou alteração de prioridades atuais. Nenhum merge implícito. Validação restrita à integridade dos arquivos, links internos e diferença documental; não foi executada uma suíte da aplicação.
