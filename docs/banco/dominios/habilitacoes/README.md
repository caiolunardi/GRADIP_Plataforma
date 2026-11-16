# Habilitações: pedido de abertura de habilitação

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Nada deste domínio está implementado: o DDL é proposta, nunca aplicada em banco nenhum. Cobre o módulo `hab`, da camada Domínio: o pedido do aluno para abrir o Bacharelado ou a Licenciatura em Psicologia e o atendimento da equipe. O que todo pedido tem (envio, identificação, recibo, Meus pedidos, fila de identificação) está em [solicitações](../solicitacoes/README.md). O cadastro das habilitações em si (código do Júpiter, curso, ordem) é do núcleo Institucional, em [pessoas](../pessoas/README.md).

## 1. Estado

No legado, o processo está implantado e é o mais recente: formulário 2.0 implantado em 05/11/2026 e gerenciador 2.1 implantado em 22/10/2026, com autorização no servidor pela lista GERENCIADOR_HABILITACOES (LEITOR e ADMINISTRADOR) e auditoria completa no modelo comum ([INVENTARIO_LEGADO.md](../../INVENTARIO_LEGADO.md), seção 3.9). Nenhum documento normativo do processo foi fornecido: as regras são comportamento implementado, como o próprio legado registra.

O que é novo em relação ao legado:

- **Habilitações pedidas como linhas** (`hab_pedido_habilitacoes`), em vez das duas numa célula separadas por ", ". O relatório passa a contar por linha, e não pelo texto, que no legado soma mais do que o total.
- **Habilitações oferecidas como cadastro** (`hab_habilitacoes_ofertadas`), mantido pela equipe, em vez de opções escritas no formulário.
- **Texto do aluno separado da nota da equipe** (HAB-R07): no legado, os dois dividem a coluna J.
- **Cada conclusão e cada reabertura na linha do tempo**, com a data mostrada na tela decidida pela DP-15.
- **Registro ID no envio** (HAB-R09): no legado, o formulário só grava o ID quando as colunas do gerenciador já existem, e o gerenciador atribui ID às linhas que não têm.

## 2. Módulo e tabelas

| Tabela | O que guarda | Quem mantém |
|---|---|---|
| `hab_habilitacoes_ofertadas` | quais habilitações o formulário oferece, e em que ordem (Bacharelado antes de Licenciatura, HAB-R04) | a equipe, por `HAB.OFERTA.SALVAR`; dado de cada ambiente, sem linha na migration |
| `hab_pedidos` | subtipo do pedido: ano de ingresso, se já trancou a matrícula, aba de origem e, só em pedido migrado, o "E-mail USP" do legado | `HAB.PEDIDO.ENVIAR`; a migração |
| `hab_pedido_habilitacoes` | as habilitações pedidas | `HAB.PEDIDO.ENVIAR` |

DDL: [23_hab.sql](../../ddl/proposta/23_hab.sql); migration futura `0023_hab_abertura_habilitacoes`, no pacote P4, quarta na ordem sugerida ([PLANO_IMPLEMENTACAO.md](../../PLANO_IMPLEMENTACAO.md), seção 7.1). Diagrama: [diagramas/solicitacoes.md](../../diagramas/solicitacoes.md).

## 3. Fluxo

**Envio.** Segue o núcleo ([solicitações](../solicitacoes/README.md), seção 3.1), dentro da janela do serviço do módulo (INS-R06; no legado, a linha "Pedido de Abertura de Habilitação" da PERIODOS). O aluno declara ciência das normas e prazos, informa o ano de ingresso, se realizou trancamento total de matrícula em algum semestre, as observações (texto N3, até 2.000 caracteres, como no legado, SOL-R09) e escolhe uma ou as duas habilitações oferecidas. O catálogo da proposta aceita o pedido de quem ainda não tem cadastro confirmado, como o formulário do legado; confirmar isso é a DP-06.

**Pedido repetido.** Se a mesma conta já tem um pedido pendente para alguma das habilitações escolhidas, o envio é recusado com a indicação de pedido pendente, e a página pede confirmação; pedido pendente de outra habilitação não pede nada (HAB-R03). O legado confere de novo dentro da trava; na plataforma, a condição vai na guarda do batch ([INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 4).

**Recibo.** "Não responder", ao e-mail do login (INT-R02). O do legado repete as observações; a proposta recomenda não repetir (DP-28).

**Atendimento.** O LEITOR consulta as listas de pendentes e concluídos, abre o pedido, busca no histórico (inclusive nos pedidos da aba "2021 - 2022") e gera o relatório por habilitação. O ADMINISTRADOR conclui e reabre com a versão lida, acrescenta notas e avisa o aluno. O aviso independe de concluir; se o aluno já foi avisado, a operação pede confirmação, e um envio ainda em andamento bloqueia outro (HAB-R06, INT-R05). O aviso vai ao e-mail do pedido e aceita resposta no endereço do Serviço, como no gerenciador do legado (INT-R07).

## 4. Estados e transições

| Estado | Classe | Pendência da equipe | Entra por | Sai por |
|---|---|---|---|---|
| PENDENTE (inicial) | aberta | sim | `HAB.PEDIDO.ENVIAR`, `HAB.PEDIDO.REABRIR` | `HAB.PEDIDO.CONCLUIR` |
| CONCLUIDO | encerrada | não | `HAB.PEDIDO.CONCLUIR` | `HAB.PEDIDO.REABRIR` |

```mermaid
stateDiagram-v2
  [*] --> PENDENTE: envio (com confirmação, se já havia pendente da mesma habilitação)
  PENDENTE --> CONCLUIDO: concluir, com a versão lida
  CONCLUIDO --> PENDENTE: reabrir
```

Cada conclusão e cada reabertura gravam evento com o estado anterior, o novo e a versão. Qual data a tela mostra depois de reabrir e concluir de novo é a DP-15 (HAB-R05): no legado das Habilitações, concluir de novo e reabrir mantêm a data; no do Trancamento total, reabrir a apaga. Os pedidos da aba "2021 - 2022" entram só para leitura (HAB-R08), com `origem_aba = HISTORICO_2021_2022`, e nenhuma operação de alteração os aceita.

## 5. Operações

| Operação | Natureza | Exige | Perfis |
|---|---|---|---|
| `HAB.PEDIDO.ENVIAR` | alteração | conta institucional | o próprio aluno |
| `HAB.PEDIDOS.LISTAR`, `HAB.PEDIDO.ABRIR`, `HAB.HISTORICO.BUSCAR` | leitura de dado restrito | perfil | `hab.LEITOR`, `hab.ADMINISTRADOR` |
| `HAB.RELATORIO.GERAR` | leitura, só contagens | perfil | `hab.LEITOR`, `hab.ADMINISTRADOR` |
| `HAB.PEDIDO.CONCLUIR`, `HAB.PEDIDO.REABRIR`, `HAB.NOTA.ACRESCENTAR`, `HAB.ALUNO.AVISAR` | alteração | perfil | `hab.ADMINISTRADOR` |
| `HAB.OFERTA.SALVAR` | alteração | perfil | `hab.ADMINISTRADOR` |

Os dois perfis são os da aba GERENCIADOR_HABILITACOES do legado, migrados pela regra da [AUTENTICACAO_E_PERMISSOES.md](../../AUTENTICACAO_E_PERMISSOES.md), seção 7. Outros perfis, que o legado deixou como decisão pendente, entram por linha em `ace_perfis`, sem mudar tabela. `HAB.OFERTA.SALVAR` é nova: no legado, mudar as opções é mudar o código do formulário.

## 6. Transações, idempotência e concorrência

- **Envio.** Supertipo, subtipo, habilitações, texto, linha do tempo, auditoria, recibo e tarefa num batch; a chave de envio devolve o mesmo pedido (SOL-R03). A conferência de pedido repetido está na guarda do batch (HAB-R03; [INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 3).
- **No legado, o formulário grava fora da trava do gerenciador**, porque são projetos diferentes, e a trava também não protege contra edição manual da planilha. Na plataforma, toda gravação passa pelo Worker, e o D1 executa um batch de cada vez.
- **Concluir, reabrir e anotar** levam a versão do pedido; versão superada vira CONFLITO, como no contrato de versão do legado.
- **Aviso.** A mensagem e a tarefa nascem no batch da operação; envio incerto só é repetido por decisão da equipe (INT-R05).

## 7. Integrações e falhas

Só e-mail: recibo e aviso, pelo adaptador ([INTEGRACOES_GOOGLE.md](../../INTEGRACOES_GOOGLE.md), seção 7). Falha no recibo não desfaz o pedido (INT-R03); falha no aviso fica registrada e a equipe decide reenviar. Não há arquivo nem pasta no Drive.

## 8. Auditoria

- Envio, conclusão, reabertura, nota, aviso e mudança das habilitações oferecidas geram evento.
- Listar, abrir e buscar são leituras de dado de outra pessoa, sempre auditadas; o termo da busca não é registrado (DP-10). O relatório só tem contagens e não é leitura restrita.
- A nota da equipe vai para a auditoria de alterações, como decidido para as Habilitações em 22/10/2026 (AUD-R05); o texto do aluno, N3, nunca (AUD-R04). Estender essa regra aos outros módulos, e o que fazer com identificação escrita no texto da nota, é a DP-21, decidida antes do P3.
- A planilha de auditoria do legado (AUDITORIA_ABERTURA_HABILITACOES) é arquivada no Drive, sem importação, se a DP-12 for aprovada.

## 9. Dependências

`hab` depende de `sol` (pela chave composta do subtipo) e de `ins` (as habilitações oferecidas apontam `ins_habilitacoes`). Nenhum módulo depende de `hab` ([MAPA_DE_DEPENDENCIAS.md](../../MAPA_DE_DEPENDENCIAS.md), seção 3). Não há permissão entre módulos.

## 10. Compatibilidade com o legado

- **Identificador.** O Registro ID vira o `id` do pedido; linha sem Registro ID recebe um ID derivado da fonte (MIG-R07). Linha sem Nome não é pedido e não migra (HAB-R02).
- **Situação.** Na leitura do legado, "contém conclu" é concluído e o resto é pendente (HAB-R01). O Painel dos servidores conta só "pendente" exato, critério diferente do gerenciador; na plataforma, a pendência é o estado com `requer_acao_equipe = 1` (DP-14, L-06).
- **Coluna J.** Na migração, a célula inteira vira o texto restrito do aluno, sem separar autores, porque pode trazer texto do aluno e da equipe juntos e o texto do aluno é N3 (HAB-R07). Depois da virada, nota nova da equipe é sempre registro próprio.
- **Coluna I.** "Bacharelado, Licenciatura" vira duas linhas em `hab_pedido_habilitacoes`, pela equivalência da migração.
- **Coluna F ("E-mail USP").** O formulário 2.0 grava nela o e-mail do login, e é para ela que o gerenciador manda o aviso. Só o pedido migrado guarda esse valor (`email_aviso`); o pedido novo usa o e-mail do envio.
- **Data de Conclusão e E-mail Enviado.** Viram `encerrado_em` com a linha do tempo, e a ligação do aviso em `sol_notificacoes`; a reserva sem confirmação vira envio incerto.
- **Aba "2021 - 2022".** Só leitura (HAB-R08); os títulos reais das colunas não foram vistos (L-03).
- **Formulário Google original.** Pode ainda estar ligado e gravar por fora do formulário 2.0 (L-15): conferir antes do pacote P5.
- **Nome e Nº USP.** Como nos trancamentos, corrigir o valor pré-preenchido deixa de ir direto para o pedido e passa a ser divergência apontada ([matrículas](../matriculas/README.md), seção 10), dentro da DP-06.
- **Proteger colunas da planilha** (decisão pendente do legado) deixa de ser necessário: ninguém edita o banco por fora da API.
- **Transição.** Cópia de transição para leitores do legado: nenhuma definida ainda; o único leitor conhecido além do gerenciador é o contador do Painel dos servidores ([ESTRATEGIA_MIGRACAO_LEGADO.md](../../ESTRATEGIA_MIGRACAO_LEGADO.md), seção 6).

As decisões que o próprio legado deixou pendentes (perfis, datas, Registro ID, critério de pendência, relatório, base legal, aba antiga, proteção de colunas) e onde cada uma está na proposta estão no [RISCOS_E_LACUNAS.md](../../RISCOS_E_LACUNAS.md), seção 6.

## 11. Decisões pendentes e lacunas

DP-05, DP-06, DP-10, DP-11, DP-12, DP-14, DP-15, DP-21 e DP-28; lacunas L-03, L-06, L-15 e L-19. Fichas em [RISCOS_E_LACUNAS.md](../../RISCOS_E_LACUNAS.md).

## 12. Evoluções previstas

- **Outra habilitação oferecida:** a habilitação no cadastro Institucional e uma linha em `hab_habilitacoes_ofertadas`, pela tela, sem migration.
- **Protocolo:** prefixo do tipo, se a DP-05 for aprovada.
