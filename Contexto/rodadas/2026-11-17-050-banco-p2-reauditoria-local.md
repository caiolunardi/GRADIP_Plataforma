# Rodada 050 — Reauditoria independente do P2 local

**Parecer favorável ao aceite do P2 local.** Os quatro bloqueantes e a falha do conferidor apontados na rodada 048 foram resolvidos. Reauditei o [PR #21](https://github.com/caiolunardi/GRADIP_Plataforma/pull/21) no SHA `f0af3233a302e9132b16ca34ab0998e0d3ba85ba`. A comparação com `196d911cdb67aab03978c3f72d3f8bf36253eec0` confirma que o commit seguinte atualizou registros e saídas de teste. [Rodada 048](2026-11-17-048-banco-p2-auditoria-mandato-08.md) · [Rodada 049](https://github.com/caiolunardi/GRADIP_Plataforma/blob/f0af3233a302e9132b16ca34ab0998e0d3ba85ba/Contexto/rodadas/2026-11-17-049-banco-p2-correcoes-rodada-048.md)

## Reexecução independente

Reconstituí o checkout limpo com os 477 arquivos da árvore Git `7e16947b121a4505eabe1a04f40847dfa89a6955` e confirmei o SHA final. Rodei `docs/banco/ensaios/p2-local/reproduzir.sh` em áreas temporárias vazias com Node 22.23.4, npm 11.9.0 e a instalação de referência do Wrangler 4.162.0, com Miniflare 5.20261113.0-beta e workerd 1.20261113.1. As execuções usaram D1 local e dados fictícios. [Roteiro](https://github.com/caiolunardi/GRADIP_Plataforma/blob/f0af3233a302e9132b16ca34ab0998e0d3ba85ba/docs/banco/ensaios/p2-local/reproduzir.sh)

| Verificação | Resultado |
|---|---|
| DDL, dicionário e diagramas | Todos conferidos. |
| Aplicação pelo Wrangler em D1 vazio | Oito migrations, oito registros em cada tabela de controle e nenhuma pendência na segunda aplicação. |
| Pasta e catálogo local | 47/47 e 5/5. Catálogo com 152 objetos e `foreign_key_check` bem-sucedido, com zero violações. |
| Configuração de homologação em modo local | Aplicação das oito migrations e carga fictícia bem-sucedidas. Conferência 5/5. |
| Suíte completa | 86/86 e código de saída 0. Foram 39 testes de unidade de trabalho, 30 de regras, 8 de migrations e 9 de arquitetura. |

## Achados encerrados

| Achado da rodada 048 | Evidência reexecutada |
|---|---|
| SOL-R03 — titularidade da chave de envio | Repetição da mesma conta preservada. Outra conta recebe `CHAVE_EM_USO`, com auditoria e sem dados do pedido. Em corrida, há um pedido e uma recusa. |
| ACE-R09 — conformidade do catálogo | Divergência no catálogo resulta em `NEGADO`, com zero novos pedidos. Os testes cobrem alteração de classe e natureza entre a preparação e a decisão do batch. |
| Seleção da atribuição | Uma candidata futura ou fora do escopo deixa a vigente elegível. Revogação após a preparação recusa a operação dentro do batch. |
| SOL-R08 — rejeição da identificação | A divergência pendente com pessoa provável e sem nome informado passou a `REJEITADA`, com encerramento, auditoria e motivo visível ao titular. A suíte verifica que outro pedido pode ser aberto e que um pedido pendente ainda exige nome ou pessoa provável. |
| R-05 — evidência de chaves estrangeiras | Um envelope malsucedido reprovou o R-05 com saída 1. Os sete controles negativos de FK da suíte reprovaram, inclusive o de violação presente. |

Repeti os cinco controles independentes da rodada 048 no SHA novo. Como controle contra `86f897c`, as cinco regressões de regras e unidade de trabalho falharam nas asserções esperadas. A regressão do R-05 foi exercitada pelo CLI no código anterior, com a cópia de teste adaptada apenas para dispensar o helper novo `lerEnvelope`. A falha antiga reapareceu: saída 0 para a consulta malsucedida. [Testes de unidade](https://github.com/caiolunardi/GRADIP_Plataforma/blob/f0af3233a302e9132b16ca34ab0998e0d3ba85ba/tests/banco/unidade.test.mjs) · [Testes de regras](https://github.com/caiolunardi/GRADIP_Plataforma/blob/f0af3233a302e9132b16ca34ab0998e0d3ba85ba/tests/banco/regras.test.mjs) · [Testes do conferidor](https://github.com/caiolunardi/GRADIP_Plataforma/blob/f0af3233a302e9132b16ca34ab0998e0d3ba85ba/tests/banco/migracoes.test.mjs)

A correção SOL-R08 limita a exigência de nome ou pessoa provável à identificação pendente. O DDL de referência, a migration `0008` regenerada, seu checksum e o catálogo do D1 novo conferiram. A primeira aplicação em homologação, quando autorizada, deve usar a `0008` desta revisão. [Migration 0008](https://github.com/caiolunardi/GRADIP_Plataforma/blob/f0af3233a302e9132b16ca34ab0998e0d3ba85ba/migrations/0008_sol_nucleo_solicitacoes.sql)

## Próximo passo

A CI `banco` do SHA final consta como falha com zero etapas registradas. A rodada 049 atribui o impedimento à cobrança do GitHub Actions, e o job segue pendente de reexecução. [Job banco](https://github.com/caiolunardi/GRADIP_Plataforma/actions/runs/44114352348/job/134148198188) · [Registro do autor](https://github.com/caiolunardi/GRADIP_Plataforma/blob/f0af3233a302e9132b16ca34ab0998e0d3ba85ba/Contexto/rodadas/2026-11-17-049-banco-p2-correcoes-rodada-048.md)

Pela D-040, o responsável decide o aceite local e a autorização operacional para criar o D1 de homologação, aplicar `0001` a `0008` e carregar os dados fictícios. Na homologação, conferir o esquema e os dois registros de migrations no catálogo remoto e executar as medições de consumo previstas na DP-16.
