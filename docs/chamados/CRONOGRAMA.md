# Cronograma vigente dos chamados

> **Vigente desde a integração do PR #155 em 29/12/2026.**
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
| Frente A | Limpeza e travas do adaptador de e-mail | Nada | Nada | Worker publicado (#153). Apps Script pendente |
| Frente B | CPF fora do e-mail do BUSP | Nada | Contabilidade no Painel Financeiro | Integrada em 30/12 (#158). Publicação com o responsável |
| Frente C | Remetente noreply | Nada | Frente A em produção | Não autorizada |
| **Frente D** | **Mudança de setor ou cargo na ficha deixa histórico** | É a própria frente. `SA-13` | Nada | Integrada e publicada (#156) |
| 1A | Cargos, configuração e alcance em observação | **Nada. O PR #154 não muda** | Portal estável | Publicada (#154). Chave ligada em observação em 29/12, às 23h06. Semana ainda não contada |
| 1B | Filas, painel, transferência e recusa no servidor | Setor de origem e de destino na movimentação. `SA-01` | 1A e uma semana de observação | [Implementada](etapa-1b/README.md) e desligada (#159). Publicar e ligar dependem do responsável, e ligar, também da semana de observação |
| 2 | Outros assuntos, com prazo | Desfecho em cada ciclo, área aguardada no evento, avaliação, lista da chefia com planilha e página de leitura. Resposta pronta usada, entradas que podem crescer e endereço de cada assunto. `SA-02` a `SA-10`, `SA-14` a `SA-17` e `T-07` | 1B, uma semana de uso e Frente A em produção | Código autorizado em 30/12 ([decisão](../../Contexto/DECISOES.md)). Não iniciada |
| 2B | Pareceres | Nada | 2 | Código autorizado em 30/12 ([decisão](../../Contexto/DECISOES.md)). Não iniciada |
| 3 | Documentos pelo portal | Nada | 2 | Código autorizado em 30/12 ([decisão](../../Contexto/DECISOES.md)). Não iniciada |
| 4 | Prazo nos formulários | A mesma avaliação nos formulários, com convite único para colação e diploma. `SA-11` | 2 | Código autorizado em 30/12 ([decisão](../../Contexto/DECISOES.md)). Não iniciada |
| 5 | Externos com Google | A mesma avaliação, com a conta deles. `SA-12` | 3 | Não autorizada |
| 6 | Externos sem Google | A mesma avaliação. `SA-12` | 5 | Não autorizada |
| ~~7~~ | ~~Rotina e relatórios~~ | Retirada (D-60) | | Retirada |
| 8 | Hermes | Fora deste projeto | Mandato próprio | Não iniciada |

As etapas 2B, 3 e 4 podem trocar de ordem ou correr em paralelo. A Frente D foi publicada em 29/12.

**Sobre janeiro.** A 1A pede uma semana de observação, e a 1B, uma semana de uso, antes da etapa 2. A avaliação depende da etapa 2. Encurtar essas semanas é decisão do responsável.

## Ressalvas na fila de implementação

Em 29/12/2026, o responsável encaminhou a avaliação para a fila dos chamados. Os oito pontos abaixo ficam para a implementação e a verificação de cada etapa, mantendo as decisões D-59 a D-69. A integração futura com o Hermes segue em mandato próprio.

### Frente D · Histórico de lotação (PR #156)

- [ ] **07 · Mudanças no mesmo dia.** Distinguir a correção de um engano de duas mudanças efetivas de setor ou cargo no mesmo dia. Conferir o que se consegue reconstruir se houver atendimento entre as mudanças, preservando a proteção do texto livre.
- [x] **08 · Acesso ao histórico.** Restrição aplicada no [PR #156](../../Contexto/rodadas/2026-12-29-240-historico-de-setor.md). Critério original — Definir quais períodos um leitor do setor atual pode consultar. Conferir a resposta de `PES.PESSOA.ABRIR` e de `PES.FICHA.ABRIR` depois de uma mudança de setor, inclusive para quem só tem acesso à unidade nova.

### Etapa 1B · Movimentações e atribuições

- [ ] **03 · Autoridade exercida.** Garantir que a execução permita identificar o papel que autorizou cada ato. Conferir o caso do mestre que também substitui a chefia e pratica um ato exclusivo de mestre.
- [ ] **06 · Responsável na conclusão.** Preservar a ordem dos movimentos em relação ao encerramento, mesmo com horários iguais. Na etapa 2, conferir que reabrir e transferir mantém a primeira avaliação ligada ao responsável e ao setor da primeira conclusão, inclusive se não havia responsável individual.

### Etapa 2 · Avaliação dos chamados

- [ ] **01 · Oferta e participação (SAT-R09 e SAT-R10).** Definir como contar a oferta pelo portal quando o e-mail falha e a pessoa consegue avaliar. Conferir que a resposta pertence ao conjunto usado como denominador, sem contar a oferta duas vezes nem presumir visualização.
- [ ] **02 · Convite por ciclo.** Conseguir ligar aviso, falha e reenvio à conclusão correta. Conferir um aviso do primeiro ciclo enviado depois da reabertura e uma segunda conclusão com convite próprio.
- [ ] **04 · Origens distintas (§§3.4 e 3.6).** Distinguir o canal de entrada do chamado, como `PORTAL_INTERNO` ou `EQUIPE`, da origem administrativa do registro avaliado, como `CHA` ou `SOL`. Conferir a unicidade por origem administrativa, identificador e ciclo.
- [ ] **05 · Sigilo do resumo individual (§6).** Verificar se a diferença entre dois resumos permite deduzir uma nota isolada, inclusive na passagem de cinco para seis respostas. Refinar a forma de atualização preservando a D-63.

Na etapa 4, aplicar os casos pertinentes aos formulários, inclusive ao convite único de colação e diploma. Nas etapas 5 e 6, conferir a oferta e o sigilo também com contas externas.

## Conferência final: o portal pronto para ser consultado

Ao fim da etapa 6, a entrega é definitiva quando, além dos critérios de cada etapa:

- [ ] as perguntas da seção 10 da CHAMADOS-ARQ-02 têm resposta no banco, com dados de teste, usando só o dicionário e a página de leitura;
- [ ] os números do exemplo da seção 11 são refeitos por alguém que não implementou o sistema;
- [ ] a avaliação funciona em chamados, formulários e externos, com a mesma pergunta e a mesma escala;
- [ ] a mudança de setor de um servidor deixa histórico;
- [ ] o dicionário de dados está em dia com as migrations publicadas;
- [ ] nenhuma média, indicador ou classificação está gravada.

Isso deixa o portal **pronto do lado dos dados**. A ligação com o Hermes, com a porta de consulta, o que cada pessoa pode receber e a decisão institucional sobre o modelo, tem mandato próprio e não segura a entrega.
