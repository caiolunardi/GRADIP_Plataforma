# Cronograma vigente dos chamados

> **Estado: PROPOSTO, em 29/12/2026.** Vale quando o responsável aceitar, com o merge deste documento.
> Atualiza a ordem e as entregas do [cronograma da REV-02](rev-02/CHAMADOS-AUD-01_CRONOGRAMA_DEFINITIVO.md), que fica como foi ratificado. O detalhe de cada etapa, os critérios de aceite e as regras de volta atrás continuam lá, com os acréscimos da [CHAMADOS-ARQ-02](avaliacao/CHAMADOS-ARQ-02_AVALIACAO_E_REGISTROS.md).
> **Nenhuma etapa está autorizada por este documento.** Cada uma é um PR próprio, com autorização própria.

## O que mudou em 29/12/2026

1. A avaliação por estrelas entra nas etapas 2, 4, 5 e 6.
2. A etapa 1B passa a guardar o setor de origem e o de destino em cada movimentação.
3. A etapa 7 (rotina e relatórios) sai.
4. A etapa 4 passa a fazer parte da entrega definitiva.
5. Entra a Frente D, pequena e independente, para não perder o setor antigo de um servidor.
6. A etapa 2 ganha o registro da resposta pronta usada, uma lista de entradas que pode crescer e um endereço próprio para cada assunto.
7. A entrega definitiva ganha uma conferência final dos registros.

## Ordem

```mermaid
flowchart LR
  A[Frente A. Limpeza e travas do adaptador] --> E2
  A --> C[Frente C. Remetente noreply]
  C -.->|não trava| E2
  B[Frente B. E-mail do BUSP]
  D[Frente D. Histórico do setor na ficha]
  E1A[1A. Cargos e alcance em observação] --> E1B[1B. Filas, painel e recusa]
  E1B --> E2[2. Outros assuntos e avaliação]
  E2 --> EB[2B. Pareceres]
  E2 --> E3[3. Documentos]
  E2 --> E4[4. Prazo e avaliação nos formulários]
  E3 --> E5[5. Externos com Google]
  E5 --> E6[6. Externos sem Google]
  EB --> F((Entrega definitiva))
  E4 --> F
  E6 --> F
  D --> F
  F -.-> E8[8. Hermes, outro mandato]
```

## Etapas

| Etapa | Entrega, em uma linha | O que a avaliação acrescenta | Depende de | Situação em 29/12/2026 |
| --- | --- | --- | --- | --- |
| Frente A | Limpeza e travas do adaptador de e-mail | Nada | Nada | Integrada (PR #153), não publicada |
| Frente B | CPF fora do e-mail do BUSP | Nada | Contabilidade no Painel Financeiro | Não autorizada |
| Frente C | Remetente noreply | Nada | Frente A em produção | Não autorizada |
| **Frente D** | **Mudança de setor ou cargo na ficha deixa histórico** | É a própria frente. `SA-13` | Nada | Decidida pelo responsável. PR próprio, em rascunho |
| 1A | Cargos, configuração e alcance em observação | **Nada. O PR #154 não muda** | Portal estável | Em revisão (PR #154) |
| 1B | Filas, painel, transferência e recusa no servidor | Setor de origem e de destino na movimentação. `SA-01` | 1A e uma semana de observação | Não autorizada |
| 2 | Outros assuntos, com prazo | Desfecho em cada ciclo, área aguardada no evento, avaliação, lista da chefia com planilha e página de leitura. Resposta pronta usada, entradas que podem crescer e endereço de cada assunto. `SA-02` a `SA-10`, `SA-14` a `SA-17` e `T-07` | 1B, uma semana de uso e Frente A em produção | Não autorizada |
| 2B | Pareceres | Nada | 2 | Não autorizada |
| 3 | Documentos pelo portal | Nada | 2 | Não autorizada |
| 4 | Prazo nos formulários | A mesma avaliação nos formulários, com convite único para colação e diploma. `SA-11` | 2 | Não autorizada |
| 5 | Externos com Google | A mesma avaliação, com a conta deles. `SA-12` | 3 | Não autorizada |
| 6 | Externos sem Google | A mesma avaliação. `SA-12` | 5 | Não autorizada |
| ~~7~~ | ~~Rotina e relatórios~~ | Retirada (D-60) | | Retirada |
| 8 | Hermes | Fora deste projeto | Mandato próprio | Não iniciada |

As etapas 2B, 3 e 4 podem trocar de ordem ou correr em paralelo. A Frente D pode ser feita a qualquer momento. Quanto antes, menos histórico se perde.

**Sobre janeiro.** A 1A pede uma semana de observação, e a 1B, uma semana de uso, antes da etapa 2. A avaliação depende da etapa 2. Encurtar essas semanas é decisão do responsável.

## Conferência final: o portal pronto para ser consultado

Ao fim da etapa 6, a entrega é definitiva quando, além dos critérios de cada etapa:

- [ ] as perguntas da seção 10 da CHAMADOS-ARQ-02 têm resposta no banco, com dados de teste, usando só o dicionário e a página de leitura;
- [ ] os números do exemplo da seção 11 são refeitos por alguém que não implementou o sistema;
- [ ] a avaliação funciona em chamados, formulários e externos, com a mesma pergunta e a mesma escala;
- [ ] a mudança de setor de um servidor deixa histórico;
- [ ] o dicionário de dados está em dia com as migrations publicadas;
- [ ] nenhuma média, indicador ou classificação está gravada.

Isso deixa o portal **pronto do lado dos dados**. A ligação com o Hermes, com a porta de consulta, o que cada pessoa pode receber e a decisão institucional sobre o modelo, tem mandato próprio e não segura a entrega.
