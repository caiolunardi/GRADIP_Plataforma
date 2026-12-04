# Contexto — GRADIP Plataforma

Ponto de entrada para qualquer novo chat ou agente que vá continuar o laboratório.

Leia, nesta ordem:
1. [HANDOFF_2026-11-13.md](HANDOFF_2026-11-13.md) — retomada completa, produto, portais, UX, agentes e próximos passos;
2. [ATUAL.md](ATUAL.md) — corte vigente, confrontado com Git e ambiente;
3. [DECISOES.md](DECISOES.md) — decisões humanas e limites;
4. [PENDENCIAS.md](PENDENCIAS.md) — prioridades ainda abertas;
5. [MANDATOS_BANCO_CLAUDE_GROK.md](MANDATOS_BANCO_CLAUDE_GROK.md) — mandatos, referências das duas branches e condições para auditoria;
6. [Roadmap do portal](../docs/portal/ROADMAP.md) — evolução futura, incluindo a extensão Chrome de apoio aos servidores no Júpiter;
7. [rodadas/](rodadas/) — história datada por marco.

**Política vigente por risco (D-015):** frontend demonstrativo/estático pode ser entregue direto na main com verificações proporcionais; banco, autenticação, autorização, integrações, APIs e dados reais requerem branch/PR, auditoria independente e aceite. A nova Norma Frontend/UX foi ratificada no Lunaris DEV (D-017). Handoff local é autossuficiente; norma universal não substitui contexto específico deste produto.

Não confundir este laboratório com os apps atuais em produção. Nenhum dado institucional real ou token deve ser usado no beta visual.

## Planejamento futuro — Laravel/USPdev

Após concluir e validar o portal atual, consultar o [roadmap Laravel/USPdev](../docs/portal/ROADMAP_LARAVEL_USPDEV.md) e o [levantamento de fontes](../docs/portal/USPDEV_LEVANTAMENTO_2026-12-04.md). A frente possui etapas L00–L11 próprias e não substitui o cronograma B vigente. Registro desta documentação: [04/12/2026](rodadas/2026-12-04-planejamento-laravel-uspdev.md). Revalidar o estado do código, das implantações e dos pacotes antes de executar.
