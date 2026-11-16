# ADR-B010 — Leitura e composição na direção das dependências; marca no módulo de baixo e reação declarada para o sentido contrário

| Campo | Conteúdo |
|---|---|
| Data e estado | 12/11/2026; APROVADO (16/11/2026, pelo responsável, decisão D-039 do repositório) |

## 1. Contexto

As regras R1 e R2 da [ARQUITETURA.md](../ARQUITETURA.md), seção 4, dizem que a dependência entre módulos só desce ou fica na mesma camada e que dependência entre domínios é declarada e sem ciclo. A ferramenta confere isso nas chaves estrangeiras. Ao escrever os READMEs dos domínios, nesta rodada, apareceram dependências que nenhuma chave estrangeira mostra, porque estão no que o código lê e no que um batch compõe:

| Onde | O que a proposta dizia | Por que contraria R1 ou R2 |
|---|---|---|
| Correção do pedido de colação (COL-R02) | `col` lia a tabela de etapas de `dip` para saber se a conferência começou | `dip` depende de `col` pela chave estrangeira; `col` lendo `dip` fecha um ciclo |
| Encaminhamento automático (DP-19) | no mesmo batch da confirmação da identificação ou do envio | `sol` e `col` comporiam instruções de `dip`, módulo de cima |
| Incorporação de pessoa (DP-26) | `PES.PESSOA.INCORPORAR` geraria as instruções de cada módulo que guarda pessoa | o núcleo dependeria de todos os domínios, e um módulo novo com pessoa obrigaria a mudar o núcleo (o serviço simulado tem um parecerista) |
| Conclusão de tarefa do Google | `INT.TAREFA.CONCLUIR` gravaria o resultado em `doc`, `sol` e `dip` | `int` dependeria dos módulos que pedem tarefas, que dependem de `int` |
| Meus pedidos | as anotações de `dip` citavam "Meus pedidos" entre os consumidores do processo e das etapas | `sol` leria `dip` |
| Rejeição da identificação | a operação de `sol` levava o pedido ao estado REJEITADO_IDENTIFICACAO da colação | `sol` decidiria pelo código de um estado de `col` |

## 2. Problema

Como um fato de um módulo de baixo produz efeito num módulo de cima, e como um módulo de baixo fica sabendo de um fato do módulo de cima, sem que o de baixo dependa do de cima e sem criar um motor de workflow, que o mandato pede para não criar por antecipação (seção 5).

## 3. Alternativas avaliadas

| Alternativa | Avaliação |
|---|---|
| Aceitar a dependência para cima, documentada caso a caso | é o problema: os ciclos voltam, e um módulo novo pode obrigar a mudar o núcleo |
| Fila de eventos persistida, com consumidores | resolve a direção, mas traz tabela, estado, reprocessamento e ordem de entrega: é o início de um motor de workflow, sem processo real que precise dele |
| Página ou API compõem as chamadas aos módulos | serve para leitura de tela, mas não dá atomicidade quando o fato não pode valer sem o efeito (incorporação, conclusão de tarefa) |
| Marca no módulo de baixo e reação declarada, em código, com dois modos | escolhida |

## 4. Decisão

A regra R5 da [ARQUITETURA.md](../ARQUITETURA.md), seção 4: leitura e composição seguem a direção das dependências. O sentido contrário tem duas formas.

1. **Marca no módulo de baixo**: o módulo de cima grava o fato numa coluna do módulo de baixo, pelo repositório do dono, no batch em que o fato acontece (`col_pedidos.conferencia_iniciada_em`, gravada por `DIP.ETAPA.SALVAR`).
2. **Reação declarada**: o módulo de baixo publica o fato no contrato; o módulo de cima declara a reação no próprio contrato e a registra no próprio código, no mesmo batch do fato (quando o fato não pode valer sem o efeito) ou depois dele, numa unidade de trabalho própria com reprocessamento (quando o fato vale sozinho). A semântica de cada modo está na [INTEGRIDADE_E_CONCORRENCIA.md](../INTEGRIDADE_E_CONCORRENCIA.md), seção 3.1, e a lista da proposta no [contratos/README.md](../contratos/README.md), seção 6.6.

E duas correções que decorrem dela: `sol` escolhe o estado pelo papel marcado em `sol_estados` (`inicial`, `identificacao_rejeitada`), nunca pelo código; e o aluno vê o andamento da colação pelo estado do pedido e pela linha do tempo em `sol`, não pelas tabelas de `dip`.

## 5. Justificativa

- Os ciclos somem sem perder nenhuma regra do legado: a correção continua fechada quando a equipe começa a conferir, com as mesmas duas barreiras (COL-R02 e COL-R14).
- Um módulo novo que guarda pessoa ou pede tarefas ao Google acrescenta a sua reação sem mudar o núcleo, o que o teste de extensibilidade exige ([EXTENSIBILIDADE.md](../EXTENSIBILIDADE.md), seção 6, item 5).
- O pedido do aluno e a decisão da equipe de Pessoas não podem ser recusados por defeito do encaminhamento, porque a reação dele vem depois do batch.
- Não há fila, tabela de regras nem estado da reação. A reação é código coberto por teste, e uma reação não publica fato novo, então não existem cadeias.

## 6. Consequências

- `col_pedidos` ganha `conferencia_iniciada_em`; `sol_estados` ganha `identificacao_rejeitada`, com índice único parcial; `aud_eventos` ganha o canal REACAO e `causa_execucao_id`, com índice parcial.
- `DIP.ENCAMINHAMENTO.AUTOMATICO` entra no catálogo como operação de sistema; a operação de chegada do arquivo ao Drive deixa de existir como operação própria e vira a reação de `doc` à conclusão da tarefa.
- O formato do contrato ganha as seções "Fatos publicados" e "Reações"; a política de versão diz como cada uma muda ([contratos/README.md](../contratos/README.md), seções 2 e 3).
- O cenário C11 da ferramenta confere o evento de reação, o papel de identificação rejeitada e a guarda da correção.

## 7. Riscos

- **A reação depois do batch falhar sem ninguém ver.** O pedido fica em RECEBIDO com a identificação confirmada, e a operação do administrador o encaminha na próxima abertura do Gerenciador, como no legado. A falha vira evento FALHA no canal REACAO.
- **Uma reação no mesmo batch recusar o fato por defeito.** Cada instrução da reação leva a própria condição, e a recusa deliberada é conferida antes, por leitura ([INTEGRIDADE_E_CONCORRENCIA.md](../INTEGRIDADE_E_CONCORRENCIA.md), seção 3.1, item 1). Os testes do pacote P2 cobrem as reações de cada módulo.
- **A lista de reações crescer até virar um fluxo escondido.** A proibição de reação que publica fato e a revisão de cada reação nova nos dois contratos são as barreiras; se um caso real precisar de sequência, ele vira operação do módulo de cima.
- **O código ler outro módulo sem passar pelo contrato.** A ferramenta ainda não confere as leituras feitas pelo código; a conferência está proposta para o pacote P2 ([contratos/README.md](../contratos/README.md), seção 4).

## 8. Data e estado de aprovação

Proposto em 12/11/2026, na rodada 1 da arquitetura de dados, como correção encontrada na revisão da própria rodada. Aprovado em 16/11/2026 pelo responsável, que aceitou a recomendação do confronto das três propostas depois da revisão independente (decisão D-039 do repositório). As reações do encaminhamento continuam dependendo da DP-19.

## 9. Critérios para revisão

- Um processo real precisar de uma sequência de reações, o que pediria outro desenho, provavelmente uma operação do módulo de cima.
- O número de reações tornar a lista difícil de revisar nos contratos.
- A medição do pacote P2 mostrar que a reação depois do batch, na mesma requisição, atrasa a resposta além do aceitável.
