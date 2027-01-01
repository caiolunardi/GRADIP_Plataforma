# Contexto — GRADIP Plataforma

Ponto de entrada para qualquer novo chat ou agente que vá continuar o laboratório.

**Retomada dos chamados em 29/12.** Comece pela [rodada 241](rodadas/2026-12-29-241-fechamento-1a.md) e pelas [pendências](PENDENCIAS.md). 1A publicada, com a chave ligada em observação desde 23h06 ([rodada 242](rodadas/2026-12-29-242-frente-b-aviso-busp.md)). A semana de observação ainda não começou a contar. A 1B está em proposta.

Leia, nesta ordem:
1. [HANDOFF_2026-11-13.md](HANDOFF_2026-11-13.md) — retomada completa, produto, portais, UX, agentes e próximos passos;
2. [ATUAL.md](ATUAL.md) — corte vigente, confrontado com Git e ambiente;
3. [DECISOES.md](DECISOES.md) — decisões humanas e limites;
4. [PENDENCIAS.md](PENDENCIAS.md) — prioridades ainda abertas;
5. [MANDATOS_BANCO_CLAUDE_GROK.md](MANDATOS_BANCO_CLAUDE_GROK.md) — mandatos, referências das duas branches e condições para auditoria;
6. [Roadmap do portal](../docs/portal/ROADMAP.md) — evolução futura, incluindo a extensão Chrome de apoio aos servidores no Júpiter;
7. [Servidor do IPUSP — acesso e retomada da homologação](../docs/infra/SERVIDOR_IPUSP_ACESSO_E_HOMOLOGACAO.md) — comando de login e limites; consultar também o [inventário completo e roteiro para o Claude Code](../docs/infra/INVENTARIO_SERVIDOR_IPUSP.md), com hardware, rede, serviços e continuidade. Acesso preparado, sem implantação;
8. [rodadas/](rodadas/) — história datada por marco.

**Política vigente por risco (D-015):** frontend demonstrativo/estático pode ser entregue direto na main com verificações proporcionais; banco, autenticação, autorização, integrações, APIs e dados reais requerem branch/PR, auditoria independente e aceite. A nova Norma Frontend/UX foi ratificada no Lunaris DEV (D-017). Handoff local é autossuficiente; norma universal não substitui contexto específico deste produto.

Não confundir este laboratório com os apps atuais em produção. Nenhum dado institucional real ou token deve ser usado no beta visual.

**Premissa obrigatória de implementação (04/12/2026):** preservar contratos, regras e funcionalidades do [legado Apps Script](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript), conforme as decisões vigentes do responsável. Consultar a fonte do sistema e registrar a correspondência regra → implementação → evidência, incluindo a jornada do aluno até a equipe. Leia [AGENTS.md](../AGENTS.md) e a [premissa detalhada](../docs/portal/PREMISSA_DE_PARIDADE_COM_LEGADO.md). Transferir as fontes antigas para acervo histórico é intenção futura, não tarefa iniciada.

**Critério obrigatório para formulários:** entregar formulário, gerenciador, funcionalidades e configurações operacionais funcionando de ponta a ponta no app. A jornada de validação começa na primeira configuração pela interface, antes de enviar e atender o pedido; SQL de preparação não substitui essa prova. Configurações ou integrações pendentes impedem declarar a entrega integralmente concluída. Ver a diretriz permanente de 03/12 em [DECISOES.md](DECISOES.md) e o [circuito obrigatório](../docs/portal/CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md#2-unidade-de-entrega-obrigatória).

## Planejamento futuro — Laravel/USPdev

Após concluir e validar o portal atual, consultar o [roadmap Laravel/USPdev](../docs/portal/ROADMAP_LARAVEL_USPDEV.md) e o [levantamento de fontes](../docs/portal/USPDEV_LEVANTAMENTO_2026-12-04.md). A frente possui etapas L00–L11 próprias e não substitui o cronograma B vigente. Registro desta documentação: [04/12/2026](rodadas/2026-12-04-planejamento-laravel-uspdev.md). Revalidar o estado do código, das implantações e dos pacotes antes de executar.
