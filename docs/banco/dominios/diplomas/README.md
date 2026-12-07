# Diplomas: processo de conferência, colação e emissão

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Nada deste domínio está implementado: o DDL é proposta, nunca aplicada em banco nenhum. Cobre o módulo `dip`, da camada Domínio: o processo interno da equipe, de uma pessoa numa colação, da conferência dos dados à expedição do diploma. O pedido do aluno que dá origem ao processo está em [colações](../colacoes/README.md); o conjunto de regras usado na análise do histórico, em [currículos](../curriculos/README.md).

## 1. Estado

No legado, o processo é o Gerenciador de Colação de Grau e Diplomas: a 4.0.0 está em produção desde 06/11/2026, num projeto próprio, com acesso pela aba EMISSAO_DIPLOMAS da planilha de permissões (LEITOR vê, ADMINISTRADOR grava, decisão de 05/11/2026); a 4.0.1 e a 4.1.0 estão no main, não implantadas ([INVENTARIO_LEGADO.md](../../INVENTARIO_LEGADO.md), seção 3.11). A 4.0.1 impôs uma linha por pessoa e colação e a pasta por pessoa; a 4.1.0 trouxe o encaminhador dos pedidos de colação 2.0.

O processo não é uma solicitação: não tem solicitante, protocolo nem identificação pendente, e por isso tem tabelas próprias, fora do supertipo de `sol` ([ADR-B002](../../adr/ADR-B002-modelo-hibrido-de-solicitacoes.md)). O que é novo em relação ao legado:

- **A aba Diplomas vira tabelas.** As cerca de 40 colunas, com um grupo de cinco colunas repetido por habilitação, viram processo, etapas, habilitações, documentos, comunicações e notas.
- **O nome é o do cadastro.** O processo aponta a pessoa e não guarda nome (COL-R10); o legado copia o nome para a linha.
- **Etapas com situação e observação.** O texto livre das colunas de status vira situação (EM_ANDAMENTO ou OK) e observação.
- **Quem assinava antes fica registrado** (`dip_signatarios`); a aba INFOS guarda só o signatário atual.
- **O resultado da análise do histórico fica no módulo**, e não numa aba da planilha das regras curriculares.

## 2. Módulo e tabelas

| Tabela | O que guarda | Quem escreve |
|---|---|---|
| `dip_etapas` | as três etapas, em ordem: dados pessoais, histórico escolar, colação e encerramento | migration |
| `dip_processos` | o processo de uma pessoa numa colação: dados de trabalho conferidos pela equipe (RG, contatos, procuração, antecipação, matrícula), marcas de ofício, certificado e diploma, cancelamento | `DIP.PROCESSO.ADICIONAR`, `DIP.PROCESSO.SALVAR`, `DIP.PROCESSO.CANCELAR` e o encaminhamento |
| `dip_processo_etapas` | a situação de cada etapa iniciada | `DIP.ETAPA.SALVAR` |
| `dip_habilitacoes` | cada habilitação no processo: declarada concluída ou pendente, ano, requisitos, colação realizada, diploma emitido | o encaminhamento (cópia da versão) e `DIP.HABILITACAO.SALVAR` |
| `dip_encaminhamentos` | cada tentativa de levar uma versão do pedido de colação ao processo, com o resultado e o motivo | o encaminhamento; só inserção |
| `dip_processo_documentos` | os documentos do processo: os do pedido, os enviados pela equipe e os gerados | o encaminhamento, `DIP.DOCUMENTO.ENVIAR`, `DIP.DOCUMENTO.GERAR`, `DIP.DOCUMENTO.DESVINCULAR` |
| `dip_analises_historico` | o resultado da leitura do histórico em PDF, por habilitação e execução | `DIP.HISTORICO.ANALISAR`; confirmação por `DIP.HISTORICO.CONFIRMAR` |
| `dip_comunicacoes` | os e-mails de colação e de diploma enviados ao formando | `DIP.ALUNO.AVISAR` |
| `dip_notas` | notas da equipe, só acrescentadas | `DIP.NOTA.ACRESCENTAR` |
| `dip_signatarios` | quem assina os documentos gerados, com gênero e período | `DIP.SIGNATARIO.SALVAR` |

DDL vigente da B7: [62_dip.sql](../../ddl/proposta/62_dip.sql); migration `0062_dip_processos_diplomas.sql`, junto de `0061_col_pedidos_colacao.sql` e `0063_doc_provisorios_e_leituras.sql`. Usa o B6 (`0058_rc_regras_curriculares.sql`). A antiga proposta 25 está preservada em [histórico](../../ddl/historico/b7/25_dip.sql); não é migration a aplicar. [Plano](../../PLANO_IMPLEMENTACAO.md), seção 7.1, e [diagrama](../../diagramas/colacao-e-diplomas.md).

## 3. Fluxo

### 3.1 Como um processo nasce

| Origem | Como | Regras |
|---|---|---|
| pedido de colação | encaminhamento de uma versão elegível (seção 3.2) | COL-R09, COL-R10, COL-R11 |
| equipe | `DIP.PROCESSO.ADICIONAR` (o `adicionarAluno` do legado), para quem não fez pedido | recusa duplicidade de pessoa e colação (COL-R11) |
| migração | uma linha da aba Diplomas, com o Registro ID preservado como id | MIG-R07 |

Um processo vigente por pessoa e colação é índice único parcial, que ignora os cancelados (COL-R11). A pasta da pessoa é uma só para todas as colações dela, e cancelar o processo não apaga pasta nem arquivo (DIP-R03, DOC-R04).

### 3.2 Encaminhamento do pedido de colação

O encaminhamento leva ao processo a maior versão elegível do pedido (COL-R09). Num batch só, com instruções geradas pelo repositório de cada dono, na direção das dependências ([INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 8):

- **sem processo da pessoa na colação:** cria o processo com o nome do cadastro (COL-R10), copia as habilitações declaradas, liga os documentos do pedido e cria as tarefas que os movem para a pasta da pessoa;
- **com processo criado por esse pedido:** aplica a correção só às colunas que o aluno pode corrigir; se a conferência já começou ou o aluno apontou divergência, retém a correção (COL-R14) e grava o evento CORRECAO_RETIDA na linha do tempo do pedido;
- **com processo da pessoa na colação sem esse pedido:** o pedido fica BLOQUEADO, com o motivo, e a equipe resolve; se não houver solução, é a DP-27;
- **em todos os casos:** o registro em `dip_encaminhamentos` e, quando encaminha, o estado ENCAMINHADO e o evento ENCAMINHADA do pedido, pelo serviço de `sol`.

Bloqueio repetido com o mesmo motivo não gera linha nova. Vários motivos de bloqueio do legado deixam de existir, porque o pedido aponta a pessoa por chave e a unicidade de pessoa e colação é índice: `SEM_CADASTRO_CENTRAL`, `NUSP_REPETIDO_CENTRAL`, `REGISTRO_REPETIDO`, `REGISTRO_DIVERGENTE`, `DUPLICIDADE_DIPLOMAS` e `CABECALHO_AUSENTE`.

**Quando.** No legado, ao abrir a página (D15). A recomendação da DP-19 é que `dip` reaja aos fatos `col.VERSAO_RECEBIDA` e `sol.IDENTIFICACAO_CONFIRMADA` logo depois do batch do fato, com `DIP.ENCAMINHAMENTO.AUTOMATICO`, numa unidade de trabalho própria, no canal REACAO ([INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 3.1). `DIP.ENCAMINHAMENTO.EXECUTAR` continua ao abrir o Gerenciador, e encontra só o que a reação não fez e os bloqueados.

### 3.3 Conferência por etapas

A etapa atual é a primeira ainda não OK: dados pessoais, histórico escolar, colação e encerramento (DIP-R01). Etapa sem linha não começou. `DIP.ETAPA.SALVAR` grava a situação e a observação, conferindo a versão. Desfazer volta a etapa a EM_ANDAMENTO; a linha nunca é apagada.

**A primeira linha de DADOS_PESSOAIS fecha a correção do aluno** (DIP-R02). No mesmo batch, `dip` preenche `col_pedidos.conferencia_iniciada_em` do pedido ligado, pelo repositório de `col`, para que `col` não precise ler as tabelas de `dip` (regra R5 da [ARQUITETURA.md](../../ARQUITETURA.md), seção 4; [colações](../colacoes/README.md), seção 3.3). A marca não volta (L-23).

### 3.4 Habilitações e análise do histórico

Cada habilitação do processo guarda o que foi declarado (concluída, com ano, ou pendente), se cumpre os requisitos, se a colação foi realizada e se o diploma foi emitido. Habilitação pendente não tem colação nem diploma, e diploma emitido exige colação realizada (CHECK).

`DIP.HISTORICO.ANALISAR` lê o histórico em PDF e grava uma linha por habilitação e execução, só acrescentada, com o resultado APTO, NAO_APTO ou CONFERIR; valor ausente nunca vira zero nem cumprido (DIP-R05). O conjunto de regras é escolhido pelo curso do PDF, pela habilitação e pelo estado ATIVO; nenhum ou mais de um ATIVO quer dizer sem decisão automática (DIP-R06, DP-20). A confirmação é manual e única por linha (`DIP.HISTORICO.CONFIRMAR`, DIP-R07). A Licenciatura não tem análise automática no legado (DIP-R10). Motivos e dados extraídos ficam em JSON porque são a saída congelada do leitor, nunca consultada por campo ([MODELO_LOGICO.md](../../MODELO_LOGICO.md), seção 2.10).

### 3.5 Documentos

| Documento | Como entra | Regra |
|---|---|---|
| RG e certidão do pedido | ligados no encaminhamento e movidos para a pasta da pessoa | DOC-R02 nas correções |
| enviado pela equipe | `DIP.DOCUMENTO.ENVIAR` | nunca substitui: cria registro novo que aponta o anterior (DIP-R08); no legado, upload com o mesmo nome manda o antigo à lixeira sem confirmação |
| ofício e certificado | `DIP.DOCUMENTO.GERAR`, pela tarefa `DOCS.DOCUMENTO.GERAR` com o modelo | concordância de gênero do formando e do(a) Secretário(a) Geral (DIP-R09); forma neutra é a DP-04 |

Desvincular um documento do processo não o apaga: ele continua registrado e no Drive (`DIP.DOCUMENTO.DESVINCULAR`, DOC-R04). Abrir um documento é leitura de dado restrito, auditada (`DIP.DOCUMENTO.ABRIR`).

### 3.6 Comunicação com o formando

`DIP.ALUNO.AVISAR` cria o e-mail de colação ou de diploma e a tarefa de envio; o aviso aceita resposta no endereço institucional do Serviço (INT-R07), ao contrário do recibo. Cada envio fica em `dip_comunicacoes`, que substitui as colunas "E-mail Colação Enviado" e "E-mail Diploma Enviado"; a tela mostra se o formando já foi avisado. Envio incerto nunca é repetido sozinho (INT-R05).

## 4. Estados e transições

O processo não tem estado único: o andamento é a etapa atual, e o fim é a expedição do diploma ou o cancelamento.

```mermaid
stateDiagram-v2
  [*] --> SEM_LINHA: processo criado
  SEM_LINHA --> EM_ANDAMENTO: DIP.ETAPA.SALVAR
  SEM_LINHA --> OK: DIP.ETAPA.SALVAR
  EM_ANDAMENTO --> OK: etapa concluída
  OK --> EM_ANDAMENTO: desfazer
```

O diagrama vale para cada etapa. O processo pode ser cancelado em qualquer ponto, com motivo (`DIP.PROCESSO.CANCELAR`); cancelado, sai da unicidade de pessoa e colação, e nada é apagado no Drive.

## 5. Operações

| Operação | Natureza | Exige | Quem |
|---|---|---|---|
| `DIP.PROCESSOS.LISTAR`, `DIP.PROCESSO.ABRIR`, `DIP.DOCUMENTO.ABRIR` | leitura de dado restrito | perfil | `dip.LEITOR`, `dip.ADMINISTRADOR` |
| `COL.PEDIDOS.LISTAR`, `COL.PEDIDO.ABRIR` | leitura de dado restrito (de `col`) | perfil | `dip.LEITOR`, `dip.ADMINISTRADOR` |
| `DIP.PROCESSO.ADICIONAR`, `DIP.PROCESSO.SALVAR`, `DIP.PROCESSO.CANCELAR`, `DIP.ETAPA.SALVAR`, `DIP.HABILITACAO.SALVAR` | alteração | perfil | `dip.ADMINISTRADOR` |
| `DIP.DOCUMENTO.ENVIAR`, `DIP.DOCUMENTO.DESVINCULAR`, `DIP.DOCUMENTO.GERAR`, `DIP.ALUNO.AVISAR` | alteração | perfil | `dip.ADMINISTRADOR` |
| `DIP.HISTORICO.ANALISAR`, `DIP.HISTORICO.CONFIRMAR` | alteração | perfil | `dip.ADMINISTRADOR` |
| `DIP.ENCAMINHAMENTO.EXECUTAR`, `DIP.SIGNATARIO.SALVAR`, `DIP.NOTA.ACRESCENTAR` | alteração | perfil | `dip.ADMINISTRADOR` |
| `DIP.ENCAMINHAMENTO.AUTOMATICO` | alteração | sistema | a reação da DP-19 |

LEITOR vê; ADMINISTRADOR grava, gera, envia e cancela (DIP-R04). Os perfis vêm da aba EMISSAO_DIPLOMAS do legado na migração.

## 6. Transações, idempotência e concorrência

- **Versão.** Processo, etapa e habilitação têm `versao`, o mesmo padrão "Registro ID + Versão" do legado; versão superada é CONFLITO (princípio P8).
- **Encaminhamento.** Cada instrução tem a sua condição (o processo ainda não existe; a versão ainda não foi encaminhada), então repetir não cria dois processos nem duas linhas de resultado; a unicidade de pessoa e colação é a última barreira.
- **Etapa e marca.** A primeira linha de DADOS_PESSOAIS e a marca no pedido vão no mesmo batch; a marca só é gravada se ainda estiver vazia.
- **Signatário.** Encerrar o atual e criar o novo vão no mesmo batch.
- **Análise.** Só inserção; a confirmação muda uma linha uma vez.

## 7. Integrações e falhas

| Efeito no Google | Tarefa | Se falhar |
|---|---|---|
| mover os documentos do pedido para a pasta da pessoa | `DRIVE.ARQUIVO.MOVER` (moveTo, mesmo ID) | o processo existe; o documento fica na pasta provisória até a tarefa concluir |
| salvar documento enviado pela equipe | `DRIVE.ARQUIVO.ENVIAR` | o documento só aparece como "no Drive" depois da conclusão |
| gerar ofício e certificado | `DOCS.DOCUMENTO.GERAR` | o documento gerado só é ligado ao processo, e a marca de ofício ou certificado gerado só muda, quando a tarefa conclui |
| avisar o formando | `GMAIL.MENSAGEM.ENVIAR` | envio incerto é decisão da equipe (INT-R05) |

O efeito de cada conclusão é gravado pela reação de `dip` à conclusão das tarefas que ele pediu, no mesmo batch ([INTEGRACOES_GOOGLE.md](../../INTEGRACOES_GOOGLE.md), seção 3). Nenhuma tarefa renomeia, sobrescreve ou manda arquivo à lixeira (INT-R06).

## 8. Auditoria

Toda alteração é auditada no mesmo batch. Listar e abrir processos e documentos são leituras de dado de outra pessoa, auditadas. A análise do histórico não copia Nº USP nem nome (a anotação de `dip_analises_historico`). Se há eventos do legado do Diplomas para arquivar além da ANALISE_HISTORICO é a lacuna L-10.

## 9. Dependências

- **De quem `dip` depende:** `col` (o pedido e a versão encaminhada) e `rc` (o conjunto de regras da análise), as duas dependências de domínio declaradas pela regra R2; e `pes`, `ins`, `doc`, `int` e `aud`.
- **Quem depende de `dip`:** ninguém. É o topo do grafo.
- **O que `dip` escreve fora dele, pelo repositório do dono:** em `col`, a marca de conferência iniciada; em `sol`, o estado e a linha do tempo do pedido encaminhado; em `doc`, os documentos e a pasta; em `int`, mensagens e tarefas.
- **Reações:** a `col.VERSAO_RECEBIDA` e `sol.IDENTIFICACAO_CONFIRMADA`, depois do batch, se a DP-19 for aprovada; a `int.TAREFA_CONCLUIDA`, no mesmo batch, para as tarefas que pediu; a `pes.PESSOA_INCORPORADA`, no mesmo batch, para reapontar o formando (DP-26). Se a incorporação juntar dois processos vigentes na mesma colação, a reação a recusa ([contratos/README.md](../../contratos/README.md), seção 6.6).

## 10. Compatibilidade com o legado

- **Identificadores.** O Registro ID da aba Diplomas é preservado como id do processo, e a Versão do legado é a versão inicial (MIG-R07).
- **Status.** "OK" vira OK; outro texto vira EM_ANDAMENTO, com o texto na observação; vazio, nenhuma linha. A marca de conferência iniciada do pedido ligado é gravada na migração quando "Status — Dados Pessoais" está preenchido.
- **Grupo por habilitação.** As colunas "concluiu?", ano, "Cumpre Requisitos", "Colação Realizada" e "Diploma Emitido" viram linhas de `dip_habilitacoes`. O formato das colunas de marcação (Sim ou data) é conferido no diagnóstico (L-20).
- **E-mails enviados.** As marcações viram comunicações sem mensagem, com origem MIGRACAO.
- **Signatário.** A linha 2 da aba INFOS vira o signatário vigente; os anteriores não existem no legado. Os tipos de arquivo da aba INFOS ainda não foram vistos (L-04).
- **Análises.** As linhas da ANALISE_HISTORICO, na planilha das regras curriculares, vêm sem Nº USP e sem nome.
- **Documentação da linha de base 3.x** do Diplomas não foi incorporada (L-11).
- **Transição.** A virada do processo de diploma é a mesma da colação (D13 do legado), com um escritor por recurso em cada momento ([ESTRATEGIA_MIGRACAO_LEGADO.md](../../ESTRATEGIA_MIGRACAO_LEGADO.md), seção 6).

## 11. Decisões pendentes e lacunas

DP-04, DP-11, DP-19, DP-20, DP-21, DP-26 e DP-27; lacunas L-04, L-10, L-11, L-20 e L-23. Fichas em [RISCOS_E_LACUNAS.md](../../RISCOS_E_LACUNAS.md).

## 12. Evoluções previstas

- **Análise automática da Licenciatura**, quando houver regras para ela (DIP-R10): é linha de `rc_conjuntos`, sem tabela nova.
- **Mostrar ao aluno a etapa do processo.** Não existe no legado, que só mostra o resultado do encaminhamento. Se o Serviço quiser, entra como leitura de `dip` para a própria pessoa, composta pela página, sem que `sol` leia `dip` (R5), com rótulos validados como os da L-19.
