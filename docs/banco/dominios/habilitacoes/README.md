# Habilitações: pedido de abertura de habilitação

> **Estado: IMPLEMENTADO no B2 (01/12/2026), migration `0052_hab_abertura_habilitacoes`.** Cobre o módulo `hab`, da camada Domínio: o pedido do aluno para abrir o Bacharelado e/ou a Licenciatura em Psicologia e o atendimento da equipe, no mesmo molde do trancamento total (B1). O que todo pedido tem (envio, identificação, recibo, Meus pedidos) está em [solicitações](../solicitacoes/README.md). Esta página substitui a proposta da rodada 1 (12/11/2026); as diferenças estão na seção 12.

## 1. Estado

No legado, o processo está implantado: formulário 2.0 (05/11/2026) e gerenciador 2.1 (22/10/2026), com autorização pela lista GERENCIADOR_HABILITACOES (LEITOR e ADMINISTRADOR) ([INVENTARIO_LEGADO.md](../../INVENTARIO_LEGADO.md), seção 3.9). No portal novo, o B2 do [cronograma](../../../portal/CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md) traz o formulário e o gerenciador; até a liberação (chave `HAB_LIBERADO=1`, decisão do responsável), a base real fica em ensaio do mestre, como o TT antes do `TRT_LIBERADO`.

O que muda em relação ao legado:

- **Programas pedidos como linhas** (`hab_pedido_programas`), em vez das duas habilitações numa célula separadas por ", ". O relatório conta por programa; um pedido com os dois conta nos dois, e a tela avisa que a soma pode passar do total.
- **Texto do aluno separado da nota da equipe** (HAB-R07): observações do aluno em `sol_textos_restritos` (campo `OBSERVACOES`), notas da equipe em `sol_notas` com autor e data. No legado, os dois dividem a coluna J.
- **Cada conclusão e cada reabertura na linha do tempo**; vale a data da última conclusão (HAB-R05, decidido em 01/12/2026).
- **Indeferido com motivo** (HAB-R10), como no TT (TRT-R10).
- **Pendente é só o estado PENDENTE**, igual no gerenciador, no Painel e nas centrais (HAB-R11, DP-14).

## 2. Módulo e tabelas

| Tabela | O que guarda | Quem mantém |
|---|---|---|
| `hab_programas` | programas que o formulário oferece, em ordem (Bacharelado antes de Licenciatura, HAB-R04); ligação opcional a `ins_habilitacoes` | a migration 0052; mudar a oferta é outra migration |
| `hab_pedidos` | subtipo do pedido: ano de ingresso, se já trancou a matrícula, declaração, ciência de pedido pendente, aba de origem (`origem_planilha`) e ensaio | `HAB.PEDIDO.ENVIAR`; o importador do histórico |
| `hab_pedido_programas` | os programas pedidos | `HAB.PEDIDO.ENVIAR`; o importador do histórico |

DDL: [23_hab.sql](../../ddl/proposta/23_hab.sql). Diagrama: [diagramas/solicitacoes.md](../../diagramas/solicitacoes.md). A 0052 também cadastra o serviço `HAB` em `ins_servicos` (contínuo, ativo), que aparece em **Formulários e períodos** para a equipe configurar o calendário.

## 3. Fluxo

**Envio.** Segue o núcleo, dentro do calendário do serviço (INS-R06). O aluno declara ciência ("Declaro ter lido as informações da página inicial do formulário, e estar ciente das normas e prazos para fazer a solicitação e atendimento do pedido."), confere a identificação vinda do cadastro, informa o ano de ingresso e se realizou trancamento total de matrícula em algum semestre, escolhe um ou os dois programas e, se quiser, escreve observações (até 2.000 caracteres). Os textos orientativos são os do formulário anterior.

**Pedido repetido (HAB-R03).** Se a pessoa já tem pedido PENDENTE de algum dos programas escolhidos, a tela mostra o aviso e pede a confirmação "Sei que já tenho um pedido pendente e quero enviar um novo mesmo assim."; o servidor confere de novo na guarda do batch (`PEDIDO_PENDENTE`). Pendente de outro programa não pede nada.

**Recibo.** "Não responder", ao e-mail do login, fora do ensaio (INT-R02); não repete as observações.

**Atendimento.** O LEITOR consulta a fila (pendentes do mais antigo para o mais novo; concluídos e indeferidos do mais recente), filtra por programa, período e busca (nome, número USP, e-mail ou referência), abre a ficha e gera os relatórios. O ADMINISTRADOR registra a conclusão, reabre (só para corrigir engano, com segundo clique), indefere com motivo, acrescenta notas e avisa o aluno. Avisar é ação separada e não muda a data de conclusão (HAB-R06).

**Aviso de atendimento.** Assunto "Abertura de Habilitação"; corpo no padrão aprovado para o TT, com o texto do gerenciador anterior: "...a habilitação de Licenciatura em Psicologia foi aberta conforme solicitado." (ou "as habilitações de ... e ... foram abertas"), com o link do Jupiterweb.

## 4. Estados e transições

| Estado | Classe | Pendência da equipe | Entra por | Sai por |
|---|---|---|---|---|
| PENDENTE (inicial) | aberta | sim | `HAB.PEDIDO.ENVIAR`, `HAB.PEDIDO.REABRIR` | `HAB.PEDIDO.CONCLUIR`, `HAB.PEDIDO.INDEFERIR` |
| CONCLUIDO | encerrada | não | `HAB.PEDIDO.CONCLUIR` | `HAB.PEDIDO.REABRIR` |
| INDEFERIDO | encerrada | não | `HAB.PEDIDO.INDEFERIR` | `HAB.PEDIDO.REABRIR` |

```mermaid
stateDiagram-v2
  [*] --> PENDENTE: envio (com confirmação, se já havia pendente do mesmo programa)
  PENDENTE --> CONCLUIDO: registrar conclusão (a data vale)
  PENDENTE --> INDEFERIDO: indeferir com motivo (e-mail ao aluno)
  CONCLUIDO --> PENDENTE: reabrir (só para corrigir engano)
  INDEFERIDO --> PENDENTE: reabrir
```

Os pedidos da aba "2021 - 2022" entram só para leitura (HAB-R08), com `origem_planilha = HISTORICO_2021_2022`; toda operação de alteração os recusa com `PEDIDO_SOMENTE_LEITURA`.

## 5. Operações

| Operação | Natureza | Exige | Perfis |
|---|---|---|---|
| `HAB.FORMULARIO.CONSULTAR`, `HAB.PEDIDO.ENVIAR` | leitura / alteração | conta institucional | o próprio aluno |
| `HAB.PEDIDOS.LISTAR` (fila e resumo da central), `HAB.PEDIDO.ABRIR`, `HAB.RELATORIO.GERAR` | leitura | perfil | `hab.LEITOR`, `hab.ADMINISTRADOR`, `hab.PORTAL_GERENCIADO` |
| `HAB.PEDIDO.CONCLUIR`, `HAB.PEDIDO.REABRIR`, `HAB.PEDIDO.INDEFERIR`, `HAB.NOTA.ACRESCENTAR`, `HAB.ALUNO.AVISAR` | alteração | perfil | `hab.ADMINISTRADOR`, `hab.PORTAL_GERENCIADO` (nível de edição do menu `gerenciador-habilitacoes`) |

O aluno acompanha os pedidos em **Meus pedidos** (a mesma leitura do TT, `TRT.FORMULARIO.CONSULTAR` com `acompanhamento`), que passou a reunir os dois serviços.

## 6. Transações, idempotência e concorrência

- **Envio.** Supertipo, subtipo, programas, texto, linha do tempo, auditoria, recibo e tarefa num batch; a chave de envio devolve o mesmo pedido (SOL-R03). A pendência do mesmo programa está na guarda do batch.
- **Concluir, reabrir e indeferir** levam a versão do pedido; versão superada vira `VERSAO_SUPERADA`. Nota não muda a versão.
- **Aviso.** A mensagem e a tarefa nascem no batch da operação; repetir o mesmo modelo pede confirmação; outro aviso nos 2 minutos seguintes é recusado.

## 7. Integrações e falhas

Só e-mail: recibo, aviso e indeferimento, pelo adaptador de produção. Falha no recibo não desfaz o pedido (INT-R03); falha no aviso aparece na ficha e na central ("Não enviado") e a equipe reenvia. Pedido de ensaio não envia e-mail.

## 8. Auditoria

- Envio, conclusão, reabertura, indeferimento, nota e aviso geram evento.
- Listar e abrir são leituras de dado de outra pessoa, auditadas; o termo da busca não é registrado (DP-10).

## 9. Dependências

`hab` depende de `sol` (chave composta do subtipo), `ins` (serviço e calendário) e `int` (mensagens). Nenhum módulo depende de `hab`.

## 10. Migração do histórico (HAB-R11)

Pelo importador do operador, no molde do TT: `ImportarPessoas.ps1 -HistoricoHab <csv>` (aba de respostas) ou `-HistoricoHab <csv> -AbaHistorica` (aba "2021 - 2022"), primeiro com `-Plano`. Código em [historico-hab.mjs](../../../../laboratorio/pessoas-reais/historico-hab.mjs).

- **Identificador.** Registro ID válido e único vira o `id`; senão, ID derivado (HMAC) da linha. Linha sem Nome não é pedido (HAB-R02).
- **Situação.** "conclu"/"atendid"/"aberta" é concluído, "indefer" é indeferido, "pendente" é pendente; outro texto fica de fora como divergência. Em branco: a linha fica de fora como divergência no plano, para o responsável decidir (regra 3 de 01/12/2026); `-SemSituacao Pendente` ou `-SemSituacao Concluido` a inclui assim.
- **Coluna I.** O texto vira linhas em `hab_pedido_programas`; sem programa reconhecível, entra sem programa e aparece no plano e no relatório.
- **Coluna J.** A célula inteira vira o texto restrito do aluno (OBSERVACOES), sem separar autores (HAB-R07).
- **Data de Conclusão e E-mail Enviado.** Viram `encerrado_em` e os eventos da linha do tempo; sem data, usa a do pedido e avisa no plano.
- **Identificação.** Número USP primeiro, depois o e-mail USP e o e-mail do formulário; conflito ou falta de cadastro deixa a identificação pendente.
- Nada entra na fila de e-mail.

## 11. Decisões e lacunas

DP-14 e DP-15 decididas em 01/12/2026. Continuam abertas: DP-05 (protocolo), DP-06, DP-10, DP-11, DP-12, DP-21 e DP-28; lacunas L-03 (títulos reais da aba 2021–2022, o importador lê por palavra-chave) e L-15 (Formulário Google original). Fichas em [RISCOS_E_LACUNAS.md](../../RISCOS_E_LACUNAS.md).

## 12. Diferenças em relação à proposta da rodada 1

- A tabela de oferta editável e a operação de salvar a oferta não foram feitas: a oferta é a tabela `hab_programas`, mudada por migration, porque a base real ainda não tem o cadastro de cursos e habilitações.
- Não há operação própria de busca no histórico: a busca da fila cobre os pedidos importados, e os da aba 2021–2022 aparecem em Concluídos com o selo "Só consulta".
- O "E-mail USP" da planilha vira o e-mail do pedido migrado (`email_envio`), sem coluna própria.
- Entraram o estado INDEFERIDO e `HAB.PEDIDO.INDEFERIR`.
