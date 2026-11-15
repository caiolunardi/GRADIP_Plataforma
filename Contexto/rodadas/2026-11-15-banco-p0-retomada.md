# Banco GRADIP — auditoria P0 e ponto de retomada

**Data** · 15/11/2026  
**Estado** · B-01 e B-02 encerrados na entrega Claude `fb9d607`. A P0 entra no confronto comparativo.

## Fluxo de trabalho

O ChatGPT prepara o mandato com escopo, versão de partida, testes e critérios de aceite. O Claude implementa e entrega PR em rascunho com SHA, resultados e evidências. O ChatGPT audita o commit entregue e reexecuta os testes determinantes. O responsável decide as regras acadêmicas e dá o aceite de integração, conforme a D-015. Mudanças de código ou esquema escritas pelo auditor recebem revisão de outro revisor. [Decisões de governança](https://github.com/caiolunardi/GRADIP_Plataforma/blob/main/Contexto/DECISOES.md)

Por solicitação do responsável, a atualização de `Contexto/` faz parte da entrega de cada etapa do banco. Use `ATUAL.md` para a situação vigente, `DECISOES.md` para decisões aceitas e `rodadas/` para histórico e evidências. Em cada etapa, registre:

- O escopo executado, as decisões com justificativa e os pontos que ainda aguardam aceite.
- O que mudou no esquema, nas migrations, nos contratos ou nas integrações, com links para PR e SHA.
- Os testes que rodaram, o ambiente, os resultados e os links para as evidências do autor e da revisão independente.
- As pendências, seu efeito na etapa seguinte e a próxima ação com responsável e commit de partida.

## Reauditoria da Rodada 028

- **B-01 encerrado.** A hora do banco é capturada na unidade de trabalho e usada pela guarda, pela classificação e pela recusa. Os cenários de vigência, controle positivo e rollback passaram no checker. [Parecer técnico](../../docs/auditorias/banco-claude-p0-20261115/REAUDITORIA_MANDATO_02.md) · [Entrega do Claude](https://github.com/caiolunardi/GRADIP_Plataforma/blob/fb9d6077b6e125e7a6c6544e8e51586762b07a1e/Contexto/rodadas/2026-11-15-028-banco-p0-vigencia-relogio.md)
- **B-02 encerrado em `fb9d607`.** Os dois comandos retornaram `0` no checkout verificado, com 51 verificações e 15 planos com índice. [Logs integrais](../../docs/auditorias/banco-claude-p0-20261115/REEXECUCAO_B02_fb9d607.md)

## Histórico da reauditoria da Rodada 027

- **B-02 concluído para os SHAs auditados.** Os dois comandos passaram em `0bfa1b9` e `a5e58d5`, com 30 e 43 verificações. [Logs integrais](../../docs/auditorias/banco-claude-p0-20261115/REEXECUCAO_B02.md)
- **B-01.** A guarda já recusa a revogação confirmada antes da escrita. O fim da concessão e a expiração da sessão ainda usam a hora capturada antes do batch. A correção da vigência no instante da escrita é o bloqueante residual. [Reauditoria](../../docs/auditorias/banco-claude-p0-20261115/REAUDITORIA_P0.md) · [Entrega Claude](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a5e58d5be18ac70da8ee4932db9111c616e8f7d8/Contexto/rodadas/2026-11-15-027-banco-p0-b01-corrigido.md)

## Histórico do parecer e do mandato original

- A P0 avaliou a proposta Claude no commit `0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9`. O parecer independente está no PR #15, no commit `2cee1c858cc61d8bc0f52f6ab17bae88b6066114`. O veredito desta rodada foi **P0 não aprovado**. [Proposta #13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13) · [Parecer P0](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2cee1c858cc61d8bc0f52f6ab17bae88b6066114/docs/auditorias/banco-claude-p0-20261115/PARECER_P0.md)
- **B-01 · Claude.** Corrigir o contrato de escrita no PR #13 para validar a concessão vigente dentro da transação. Entregar teste sintético que confirme a recusa após revogação e a preservação do estado, do histórico e das tarefas de sucesso.
- **B-02 · ChatGPT.** Reexecutar de forma independente `node --no-warnings docs/banco/ferramentas/ddl.mjs conferir` e `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir`, primeiro em `0bfa1b9` e depois no commit corrigido. Registrar versões, saídas e códigos de retorno. [Evidências da P0](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2cee1c858cc61d8bc0f52f6ab17bae88b6066114/docs/auditorias/banco-claude-p0-20261115/EVIDENCIAS_P0.md)
- Os comparativos anteriores do Grok e do GPT usaram o Claude parcial `4b9227b`. O Grok observou o mesmo problema de revogação no D1 local nessa versão. A condição SQL auditada permaneceu igual no commit final. Para decidir a base, confrontar os três commits de entrega com os mesmos casos, incluindo autorização, rollback, idempotência, evolução do esquema e fidelidade ao legado. [Grok #1](https://github.com/caiolunardi/GRADIP_Plataforma/pull/1) · [GPT #11](https://github.com/caiolunardi/GRADIP_Plataforma/pull/11)

## Próxima ação

Encaminhar o [Mandato 03](./2026-11-15-banco-p0-mandato-03-comparativo.md) ao Claude. Avaliar as três propostas com os mesmos casos de autorização, rollback, idempotência, evolução de esquema, extensão por módulo e fidelidade ao legado. Fixar Claude [#13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13) em `fb9d6077b6e125e7a6c6544e8e51586762b07a1e`, Grok [#1](https://github.com/caiolunardi/GRADIP_Plataforma/pull/1) em `1e6297bf4290071979ab0407c38d3e238af6b0c3` e GPT [#11](https://github.com/caiolunardi/GRADIP_Plataforma/pull/11) em `c0b6e15a73be93c2c6cd3917c0bea8ad70a1f374`. Levar a recomendação de arquitetura ao responsável antes do P1.

O requisito do responsável é permitir novos apps com tabelas e relações próprias. O cronograma P0–P6, o ensaio de extensão com Ofícios e o Trancamento Total como piloto de escrita são referências de planejamento. A escolha do esquema, a ordem dos módulos e as datas continuam em decisão. [Plano de implementação](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9/docs/banco/PLANO_IMPLEMENTACAO.md)
