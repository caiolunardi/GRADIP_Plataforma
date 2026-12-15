# Mandato 03 — Confronto de arquiteturas de dados da GRADIP (P0)

**Destinatário** · Claude  
**Resultado esperado** · Parecer comparativo que recomende qual desenho usar como base, quais ajustes incorporar e o que precisa ser provado antes de implementar.

## 1. Fontes e escopo

Leia a proposta, seu DDL, os testes e os registros de cada versão abaixo. Confira os commits no GitHub e cite o commit efetivamente inspecionado em cada evidência. Use a [reauditoria do PR #15](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a6e369af07920bdac0a0bdb8c8e1c6241f57107e/docs/auditorias/banco-claude-p0-20261115/REAUDITORIA_MANDATO_02.md) como registro da correção do B-01 e da reexecução independente do checker do Claude. Use a [seção 3 do plano P0](https://github.com/caiolunardi/GRADIP_Plataforma/blob/fb9d6077b6e125e7a6c6544e8e51586762b07a1e/docs/banco/PLANO_IMPLEMENTACAO.md#3-pacote-p0-auditoria-independente-e-aprovação) para os critérios de aceite.

| Proposta | PR | Commit congelado | Entrada |
| --- | --- | --- | --- |
| Claude | [#13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13) | `fb9d6077b6e125e7a6c6544e8e51586762b07a1e` | [DDL, plano e checker](https://github.com/caiolunardi/GRADIP_Plataforma/tree/fb9d6077b6e125e7a6c6544e8e51586762b07a1e/docs/banco) |
| Grok | [#1](https://github.com/caiolunardi/GRADIP_Plataforma/pull/1) | `1e6297bf4290071979ab0407c38d3e238af6b0c3` | [Índice, A–N e reprodução](https://github.com/caiolunardi/GRADIP_Plataforma/blob/1e6297bf4290071979ab0407c38d3e238af6b0c3/docs/banco-grok/README.md) |
| GPT | [#11](https://github.com/caiolunardi/GRADIP_Plataforma/pull/11) | `c0b6e15a73be93c2c6cd3917c0bea8ad70a1f374` | [Índice, revisão, testes e evidências](https://github.com/caiolunardi/GRADIP_Plataforma/blob/c0b6e15a73be93c2c6cd3917c0bea8ad70a1f374/docs/banco-chatgpt/README.md) |

Aplique à sua própria proposta os mesmos critérios e o mesmo nível de prova das demais. Registre a sua autoria do PR #13. Os comparativos anteriores já levantaram hipóteses, parte delas sobre `4b9227b` do Claude. Reavalie as que afetem a decisão contra `fb9d607`. A revisão independente deste confronto será feita depois.

Trabalhe em branch própria a partir da `main` e abra um PR em rascunho para o parecer. Use os PRs congelados como fontes de leitura. O escopo é P0, com documentação e ensaios locais descartáveis de dados fictícios. A prova em D1 prevista no plano, o provisionamento e a implantação integram as etapas posteriores.

## 2. Compare com os mesmos casos

Use estados iniciais, ações e resultados esperados equivalentes, adaptando a preparação dos dados a cada esquema. Inclua controle positivo quando uma recusa for determinante. Reexecute os casos que podem mudar a recomendação, reaproveitando o checker ou o serviço sintético existente. Para cada caso, registre a fonte, o SHA, o ambiente, o que foi exercitado e o resultado observado.

| Critério | Caso comum e efeito a conferir |
| --- | --- |
| Autorização e escopo | Atribuição revogada ou vencida e sessão expirada entre checagem e decisão de escrita. Acesso a recurso de outra unidade ou perfil sem permissão. O pedido e a versão são preservados, com zero alterações de negócio, eventos de sucesso e tarefas. Uma operação autorizada só grava uma vez. |
| Atomicidade e auditoria | Falha controlada no lote depois de um passo de negócio. Confira pedido, histórico, trilha de sucesso, tarefa externa e limpeza de estado transitório após o rollback. |
| Idempotência e concorrência | Repetir uma chave de envio, avaliar uma chave reusada com dados divergentes e disputar a mesma versão do registro. Confira protocolo, estado, resultado devolvido e quantidade de eventos ou tarefas. |
| Evolução e migração | Evoluir uma tabela referenciada numa base populada, preservando IDs, relações e histórico. Use uma carga sintética com staging, reconciliação e reaplicação para conferir perda, duplicação e reversibilidade. |
| Extensão por módulo | Acrescentar um módulo sintético de Ofícios, processo interno sem aluno solicitante. Use tabelas próprias e vínculos com pessoa, unidade e documento. Mostre os arquivos e dados de catálogo tocados, os contratos afetados e os testes existentes que continuam passando. |
| Fidelidade ao legado | Usar Trancamento Total como caso comum de escrita, com estados, permissões, histórico e aviso. Cite código ou documentação do legado e o commit consultado. Indique diferenças deliberadas e decisões acadêmicas em aberto. Trate a força da evidência de `EXC-R07` e o escopo de `AUD-R04` na rastreabilidade, conforme N-01 e C3. |

Faça uma matriz com uma linha por caso. Em cada proposta, indique o resultado e a evidência que o sustenta. Diferencie execução própria, resultado publicado pelo autor, inspeção do código e prova pendente. Para a evidência executada, registre versão de runtime, fixture, comando e saída ou referência ao log. Para uma lacuna, indique o que falta para concluir. Classifique como bloqueante uma violação demonstrada que impeça adotar o desenho. [Parecer inicial da P0](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a6e369af07920bdac0a0bdb8c8e1c6241f57107e/docs/auditorias/banco-claude-p0-20261115/PARECER_P0.md)

Inclua as consequências para operação no Workers + D1 e manutenção de longo prazo. Compare dependência de tabelas ou gatilhos centrais, formato do lote, isolamento entre módulos, auditoria, fila do adaptador Apps Script e evolução com dados existentes. Cite o ambiente das provas de D1 que já existem. Use contagens de leitura ou escrita para comparação somente se medirem uma operação equivalente. Liste as hipóteses a verificar nos critérios de P1, especialmente relógio e atomicidade do lote, migrations, custo e recuperação.

## 3. Recomende uma base e entregue o parecer

1. Indique a base recomendada ou o bloqueio concreto à escolha. Justifique nos critérios decisivos, com evidência de cada alternativa. Se recomendar incorporar elementos das demais propostas, descreva a contribuição específica, o contrato afetado, o custo ou risco e o teste que valida a combinação.
2. Mostre como a base atende ao requisito de adicionar apps com tabelas e relações próprias. Proponha a sequência mínima para chegar ao piloto de escrita. Trate Trancamento Total e a ordem do P4 como recomendações até o aceite do responsável.
3. Liste as decisões que precisam do responsável para fechar P0, incluídos DP-01 e o essencial dos ADRs. Vincule cada decisão a uma consequência concreta. Indique as provas e os critérios de aceite da base proposta para o P1.
4. Coloque o parecer, a matriz e as evidências em `docs/banco-comparativo/`, com um índice de leitura. Atualize `Contexto/ATUAL.md` e registre a rodada em `Contexto/rodadas/`. Entregue o link do PR em rascunho, o SHA final, a recomendação, os bloqueantes e as provas ainda pendentes.

A aprovação da arquitetura-base cabe ao responsável após a revisão independente do parecer. O PR desta rodada é a entrega da análise.
