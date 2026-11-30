# ADR-B002 — Supertipo comum para pedidos de pessoas, tabelas próprias para processos internos, sem motor de workflow

| Campo | Conteúdo |
|---|---|
| Data e estado | 12/11/2026; APROVADO (16/11/2026, pelo responsável, decisão D-039 do repositório) |

## 1. Contexto

O legado tem cinco tipos de pedido feitos por alunos (exclusão de disciplinas, trancamento parcial, trancamento total, abertura de habilitação, colação de grau) e dois processos internos da equipe (processo de diploma e grade horária). Cada pedido repete, na sua planilha, protocolo ou Registro ID, conta que enviou, prazo, situação e observações, com critérios próprios; o Painel dos servidores conta as pendências lendo sete planilhas por posição, com critérios que divergem dos formulários (L-06). O mandato (seção 5) pede comparar processos especializados (A) com um núcleo compartilhado de processos (B) e proíbe criar um motor genérico de workflow só por antecipação.

## 2. Problema

Onde fica o que todos os pedidos têm em comum, onde fica o que é de cada tipo, e como estados e transições são representados, de modo que um serviço novo entre sem redesenhar o banco e as consultas transversais ("Meus pedidos", pendências) não dependam de juntar tabelas de todos os tipos.

## 3. Alternativas avaliadas

| Alternativa | Avaliação |
|---|---|
| A. Tabelas próprias por tipo, sem nada comum | protocolo, chave de envio, identificação pendente e estado implementados cinco vezes; "Meus pedidos" e pendências viram UNION de cinco tabelas |
| B. Núcleo de processos para tudo, inclusive os internos | o processo de diploma e a grade não têm solicitante, protocolo nem identificação pendente; o supertipo ganharia colunas sem sentido para eles |
| C. Tabela genérica de processos com campos livres, ou metadados de formulário | perde tipo, chave e CHECK por campo; rejeitada na [EXTENSIBILIDADE.md](../EXTENSIBILIDADE.md), seção 2 |
| D. Motor configurável de estados e transições | nenhum processo levantado muda transição sem nova versão de código; a regra muda por decisão registrada, que já exige teste |
| E. Híbrido: supertipo `sol_solicitacoes` com subtipos para pedidos de pessoas; tabelas próprias para processos internos; estados como linhas e transições no código | escolhida |

## 4. Decisão

Alternativa E ([ARQUITETURA.md](../ARQUITETURA.md), seção 5):

1. Pedido feito por uma pessoa usa o supertipo `sol_solicitacoes`, com o que todos os tipos têm (protocolo, chave de envio, conta, solicitante ou identificação pendente, semestre, janela, estado, versão). Cada tipo tem a sua tabela de subtipo, presa por chave composta `(id, tipo_codigo)` com o tipo fixo por CHECK.
2. Processo interno tem tabelas próprias no seu módulo (`dip_`, `gh_`).
3. Estados são linhas de `sol_estados`, por tipo, com rótulo público, classe e `requer_acao_equipe`; as transições ficam no código do módulo, com testes. Não há tabela de transições.

## 5. Justificativa

- O comum fica definido uma vez; o específico continua tipado no subtipo.
- O critério de pendência passa a ser um só para todos os tipos (DP-14), calculado pela visão `sol_vw_pendencias`.
- A simulação de um serviço novo entrou sem alterar nenhum objeto existente (cenários C8a, C8b e C8e da [EXTENSIBILIDADE.md](../EXTENSIBILIDADE.md), seção 5).
- A chave composta impede que dados de um tipo se prendam a pedido de outro (cenário C6).

## 6. Consequências

- Um serviço novo acrescenta uma linha em `sol_tipos`, os seus estados e as tabelas do subtipo, e herda protocolo, identificação pendente e "Meus pedidos".
- O supertipo só recebe coluna nova quando todos os tipos precisam dela (regra R4).
- O consumidor nunca decide comparando o código de estado de outro módulo: usa `classe` e `requer_acao_equipe` ([contratos/README.md](../contratos/README.md), seção 4, item 5).

## 7. Riscos

- **Supertipo inchado:** pressão para pôr no núcleo um campo de um tipo só. Mitigação: regra R4 e revisão do PR.
- **Transição só no código:** um agente pode implementar uma transição que o processo não tem. Mitigação: o README do domínio documenta as transições e o registro de regras dá a fonte de cada uma (RI-16).

## 8. Data e estado de aprovação

Proposto em 12/11/2026, na rodada 1 da arquitetura de dados. Aprovado em 16/11/2026 pelo responsável, que aceitou a recomendação do confronto das três propostas depois da revisão independente (decisão D-039 do repositório).

## 9. Critérios para revisão

- Dois ou mais processos reais precisarem mudar estados e transições em tempo de execução, sem nova versão de código, com frequência.
- Um tipo de pedido precisar de algo que contrarie o supertipo (por exemplo, pedido sem solicitante), o que indicaria que ele é processo interno.
- O supertipo começar a receber colunas que só um tipo usa.
