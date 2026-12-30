# Reauditoria independente P0 — Mandato 02

**Data** · 15/11/2026 (São Paulo)  
**Objeto** · PR #13, correção de `a5e58d5be18ac70da8ee4932db9111c616e8f7d8` até `fb9d6077b6e125e7a6c6544e8e51586762b07a1e`. [Mandato 02](https://github.com/caiolunardi/GRADIP_Plataforma/blob/89f8492bc69c6d74d714f5c8bf71b1bfc5ce5c1e/Contexto/rodadas/2026-11-15-banco-p0-mandato-02-vigencia.md) · [Rodada 028](https://github.com/caiolunardi/GRADIP_Plataforma/blob/fb9d6077b6e125e7a6c6544e8e51586762b07a1e/Contexto/rodadas/2026-11-15-028-banco-p0-vigencia-relogio.md)

**Parecer técnico. B-01 e B-02 encerrados para `fb9d607`.** A proposta Claude está apta ao confronto comparativo. A escolha da arquitetura-base é a próxima decisão do projeto.

## B-01 · Revogação e vigência no instante da escrita

A primeira instrução da unidade de trabalho captura o instante no SQLite e cria a marca técnica com `admitida = 0`. Na mesma transação, a guarda só admite a marca se autorização, pré-condição de negócio e execução nova forem válidas. A classificação usa as mesmas condições e o mesmo instante. As escritas dependem de `admitida = 1`, a auditoria de recusa usa o instante devolvido pela classificação e a última instrução limpa a marca. [Contrato SQL](https://github.com/caiolunardi/GRADIP_Plataforma/blob/fb9d6077b6e125e7a6c6544e8e51586762b07a1e/docs/banco/INTEGRIDADE_E_CONCORRENCIA.md#L42-L134) · [Unidade de trabalho no checker](https://github.com/caiolunardi/GRADIP_Plataforma/blob/fb9d6077b6e125e7a6c6544e8e51586762b07a1e/docs/banco/ferramentas/ddl.mjs#L294-L375)

| Critério | Resultado observado |
| --- | --- |
| Prazo da atribuição (C13a) | Atribuição válida na checagem inicial e vencida na decisão de escrita. Recusa `ATRIBUICAO_FORA_DA_VIGENCIA`, com o pedido e a versão preservados. |
| Prazo da sessão (C13b) | Sessão válida na checagem inicial e expirada na decisão. Recusa `SESSAO_INVALIDA`. O cenário de colação também preserva o pedido e a sequência de protocolo. |
| Fronteira e controle positivo (C13c–C13d) | O fim da atribuição e a expiração no instante da decisão são recusados. O início inclusivo, com vencimento 1 ms depois, admite uma única gravação e seus registros de sucesso. |
| Consistência da hora e limpeza (C13e–C13g) | Os cinco caminhos do checker compartilham a referência temporal. A marca é descartada em sucesso, recusa e rollback. Um caso usa o relógio real do SQLite para conferir formato e datas gravadas. |
| Controle da versão anterior e regressões (C13h, C1–C12) | O controle da versão anterior diferencia o efeito da correção. Os casos existentes de revogação, escopo, idempotência, controle de versão e rollback passaram. |

Nos casos de expiração, os motivos de recusa são verificados com a versão esperada e as demais condições válidas. Os testes conferem a ausência de histórico de negócio, eventos de sucesso e tarefas decorrentes da tentativa. O delta de dois commits alterou um dos 18 arquivos do DDL de proposta. A mudança adiciona `admitida` à marca transitória e a documenta no esquema gerado. [Asserções C13](https://github.com/caiolunardi/GRADIP_Plataforma/blob/fb9d6077b6e125e7a6c6544e8e51586762b07a1e/docs/banco/ferramentas/ddl.mjs#L800-L904) · [DDL da marca](https://github.com/caiolunardi/GRADIP_Plataforma/blob/fb9d6077b6e125e7a6c6544e8e51586762b07a1e/docs/banco/ddl/proposta/01_sis.sql#L34-L48)

## B-02 · Reexecução independente

Executei os dois comandos no checkout completo, limpo e verificado de `fb9d607`, com Node `v24.22.1` e SQLite `3.53.4` em memória. Ambos terminaram com código `0` e stderr vazio. O checker contou **51 verificações e 15 planos com índice**. O dicionário e os oito diagramas estão de acordo com o DDL. O stdout de `conferir` coincidiu byte a byte com o publicado pelo Claude. [Proveniência e logs integrais](REEXECUCAO_B02_fb9d607.md)

## Próxima decisão

Confrontar os três desenhos nos commits abaixo usando os mesmos casos de autorização, rollback, idempotência, evolução com dados existentes e extensão por módulo. A escolha da arquitetura-base e as decisões de negócio ficam para o aceite do responsável após o confronto. O ensaio do batch e do relógio no D1 segue nos critérios G-D1-01 e G-D1-03 do P1. [Plano de implementação](https://github.com/caiolunardi/GRADIP_Plataforma/blob/fb9d6077b6e125e7a6c6544e8e51586762b07a1e/docs/banco/PLANO_IMPLEMENTACAO.md)

| Proposta | PR | Commit de referência |
| --- | --- | --- |
| Claude | [#13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13) | `fb9d6077b6e125e7a6c6544e8e51586762b07a1e` |
| Grok | [#1](https://github.com/caiolunardi/GRADIP_Plataforma/pull/1) | `1e6297bf4290071979ab0407c38d3e238af6b0c3` |
| GPT | [#11](https://github.com/caiolunardi/GRADIP_Plataforma/pull/11) | `c0b6e15a73be93c2c6cd3917c0bea8ad70a1f374` |
