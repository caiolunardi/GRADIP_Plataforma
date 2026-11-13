# Estratégia de migração das planilhas do legado

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Entregável 14 do mandato (seção 11). Nenhuma planilha foi aberta, nenhum dado real foi lido, importado ou alterado nesta rodada. O módulo `mig` ([40_mig.sql](ddl/proposta/40_mig.sql)) guarda só metadados, contagens e linhagem; os dados brutos ficam fora do banco de destino (DP-18). A migração real é o pacote P5 do [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md), um módulo por vez, depois que o módulo estiver homologado com dados fictícios.

## 1. Regras da migração

| Regra | O que diz | Consequência |
|---|---|---|
| MIG-R01 | Correção silenciosa de histórico é proibida | todo valor mudado na migração é uma divergência com decisão registrada |
| MIG-R02 | Invariante não é comportamento antigo | o que o legado fazia por limitação da planilha (texto em vez de chave, posição de coluna, célula dividida entre aluno e equipe) não vira regra da plataforma |
| MIG-R03 | Todo registro migrado aponta fonte, lote e linha | linhagem em `mig_origens`, sem copiar o conteúdo da linha |
| MIG-R04 | Dado ambíguo vira divergência para decisão humana | a migração nunca adivinha pessoa, disciplina ou estado |
| MIG-R05 | Formatos do legado são aceitos na leitura | "AAAA/S" e "AAAAS", "PSA0101 - Nome" e "PSA0101 Nome"; o banco guarda uma forma só (princípio P12) |
| MIG-R06 | Uma fonte tem no máximo um lote em andamento e uma execução concluída por instantâneo | imposta por dois índices únicos parciais; conferida pelos cenários C10a e C10b |
| MIG-R07 | Registro migrado tem ID estável | importar de novo nunca duplica (seção 5) |

E três regras que valem para toda a plataforma e pesam aqui: um escritor por recurso também na transição (princípio P4, seção 6), nada é apagado (princípio P9, seção 8) e nenhum dado pessoal vai para o Git, para a linhagem ou para a descrição de uma divergência (AUD-R04; `mig_origens.chave_origem` nunca é Nº USP, e-mail ou nome).

## 2. Os mecanismos pedidos pelo mandato

| Mecanismo (mandato, seção 11) | Como | Onde |
|---|---|---|
| Identificação de fontes | uma linha por planilha e aba, pela chave lógica do ID_INDEX (nunca o ID real), com a forma de leitura (título ou posição) e o módulo de destino | `mig_fontes`, a partir das fichas do [INVENTARIO_LEGADO.md](INVENTARIO_LEGADO.md) |
| Extração | exportação da aba para arquivo, feita pela conta institucional; o lote registra o SHA-256 e o instante do arquivo lido, que identificam o instantâneo sem guardá-lo | `mig_lotes.fonte_sha256`, `fonte_exportada_em`; o arquivo fica no ambiente de preparação (DP-18) |
| Transformação | programa de migração do módulo, escrito no pacote P5: lê a linha e produz as instruções pelo repositório do módulo dono, como qualquer operação | código do módulo, com teste por fonte |
| Normalização | formatos canônicos: semestre AAAAS, código de habilitação do Júpiter (DP-07), e-mail em minúsculas, instante em UTC (convertido com a base de fusos horários), texto sem o apóstrofo de neutralização de fórmula | MIG-R05; [MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.4 |
| Validação | as mesmas validações da operação do módulo, mais as restrições do banco; o que falha não é corrigido: vira divergência | MIG-R04; `mig_divergencias` |
| Importação | em batches curtos, cada um uma unidade de trabalho com marca, evento `MIG.LOTE.EXECUTAR` (canal MIGRACAO) e linhagem; o evento `MIGRADA` entra na linha do tempo de cada pedido | [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3 |
| Reconciliação | contagens do lote, comparação com os contadores do legado, amostra conferida pela equipe e conferência dos arquivos no Drive | seção 10 |
| Reprocessamento | lote novo que substitui o anterior (`substitui_lote_id`) e só grava o que falta | seção 5 |
| Relatório de divergências | por lote e por código, com fonte, linha e coluna, sem o valor da célula; decisão por `MIG.DIVERGENCIA.RESOLVER` | seção 10 |
| Preservação histórica | planilhas arquivadas, nunca apagadas; versões, eventos e decisões do legado migrados como histórico | seção 8 |
| Rastreabilidade | `mig_origens (tabela_destino, registro_id)` responde de onde veio um registro; `(lote_id, linha_origem)` responde o que uma linha gerou | índices `mig_origens_registro` e `mig_origens_lote` |

## 3. Modos de um lote

```mermaid
flowchart LR
  F[Fonte cadastrada] --> D[DIAGNOSTICO<br/>só lê e conta]
  D --> E[ENSAIO<br/>grava no banco de ensaio]
  E -->|divergências decididas,<br/>aceite registrado| X[EXECUCAO<br/>grava no banco de destino]
  E -->|equivalência ou programa corrigido| E
  X --> R[Reconciliação e aceite]
```

| Modo | Grava dados de domínio? | Onde | Para quê |
|---|---|---|---|
| DIAGNOSTICO | não (`linhas_gravadas = 0`, imposto por CHECK) | qualquer ambiente | contar linhas, valores distintos de cada coluna, cabeçalhos encontrados, linhas que não são registro; alimentar as equivalências |
| ENSAIO | sim, só no banco de ensaio | banco separado da homologação (DP-18) | rodar o programa inteiro, gerar as divergências reais, medir tempo e linhas escritas |
| EXECUCAO | sim | banco de destino | a carga que vale, uma vez por instantâneo (MIG-R06), depois do aceite do ensaio registrado |

`MIG.LOTE.EXECUTAR` só aceita EXECUCAO de uma fonte que tem ENSAIO concluído e aceito; o aceite é o ok do responsável no relatório do ensaio (seção 10). A homologação nunca recebe dado real (ARQUITETURA, seção 7).

## 4. Equivalências

Valores de texto sem dado pessoal ("Bacharelado em Psicologia", "Concluído", "Segunda-Feira") são traduzidos por `mig_equivalencias`, chaveada pelo domínio e pelo valor normalizado (minúsculas, sem espaço nas pontas). O diagnóstico lista os valores distintos de cada coluna; a equipe define a equivalência de cada um; valor sem equivalência vira divergência `VALOR_FORA_DO_DOMINIO`. Equivalência errada é corrigida e o lote refeito: a equivalência nunca é apagada.

Pessoas não entram em tabela de equivalência. Elas são encontradas pelas regras de "mesma pessoa" (PES-R03) e pelo e-mail único (DP-23), e o que não fecha vira divergência.

## 5. Importar de novo sem duplicar

O mandato pede importações reproduzíveis e sem duplicação. Quatro mecanismos, cada um com o seu lugar:

1. **ID estável (MIG-R07).** O registro migrado recebe o Registro ID, Pedido ID ou Protocolo ID do legado como chave primária, quando existe (Trancamento total, Habilitações, Diplomas, Colação 2.0 e Exclusão; [MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.2). Quando não existe (Trancamento parcial, linhas antigas da Exclusão, aba "2021 - 2022" das Habilitações), o ID é derivado da fonte e de uma chave estável da linha (por exemplo, carimbo e e-mail do envio) por HMAC-SHA-256 com um segredo da migração, formatado como UUID. O segredo fica fora do Git e do banco, como os outros segredos do Worker: sem ele, o ID não revela a chave; com ele, o mesmo instantâneo gera sempre os mesmos IDs.
2. **Inserção guardada.** Cada instrução de inclusão só grava se a chave ainda não existe, no mesmo padrão da [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 4. Repetir um batch não grava nada de novo; a linhagem também só é gravada para registro que ainda não tem origem.
3. **Procura antes de criar nos cadastros compartilhados.** Pessoa, disciplina, habilitação e unidade são procuradas antes de qualquer criação (PES-R03, EC-R01, DP-07). Duas fontes que falam da mesma pessoa ligam o mesmo `pessoa_id`; o caso ambíguo vira divergência `PESSOA_AMBIGUA`, nunca uma segunda pessoa.
4. **Lotes controlados (MIG-R06).** Um lote em andamento por fonte e uma execução concluída por instantâneo, impostos por índice único parcial. Um lote interrompido é retomado por um lote novo que o substitui e, pelos mecanismos 1 e 2, só grava o que faltou. Linhas que chegarem ao legado depois da exportação final entram por um lote complementar, sobre um instantâneo novo.

O ensaio é reproduzível por construção: banco de ensaio limpo, mesmo instantâneo, mesmas equivalências e mesmo programa produzem as mesmas contagens e os mesmos IDs. O critério de aceite inclui rodar o ensaio duas vezes e comparar (seção 10).

## 6. Transição: um escritor por recurso

O risco RI-05 é o legado e a plataforma gravarem o mesmo processo ao mesmo tempo. A regra é a mesma do legado (PCG-DEC-008) aplicada no tempo: em cada momento, cada recurso tem um escritor só.

| Momento | Quem grava | Quem lê |
|---|---|---|
| Antes da virada do módulo | o legado | o legado; a plataforma só tem dados fictícios na homologação |
| Virada | ninguém: a escrita no legado é fechada (prazo encerrado ou formulário substituído por aviso), a exportação final é feita, o lote EXECUCAO roda e a reconciliação é aceita | a equipe, só para conferir |
| Depois da virada | só a plataforma | a plataforma; leitores do legado que ainda não foram substituídos recebem uma cópia de só leitura (abaixo) |

A virada de cada módulo é uma decisão do responsável, com data, e exige autorizações que esta proposta não tem: fechar ou mudar um formulário do legado, mudar o link de um serviço na planilha PERIODOS (que é como o Painel de Solicitações leva o aluno a cada formulário), ler as planilhas reais. Nenhuma delas é feita sem ordem expressa.

**Leitores do legado depois da virada.** O [MAPA_DE_DEPENDENCIAS.md](MAPA_DE_DEPENDENCIAS.md), seção 2.1, lista quem lê cada planilha (por exemplo, o Painel dos servidores conta as pendências de quase todas, por posição). Para cada leitor há três saídas, nesta ordem de preferência: retirá-lo, se a plataforma já faz o que ele fazia; trocá-lo pela tela da plataforma; ou, por um prazo definido, alimentá-lo com uma cópia.

**Regras da cópia de transição:**

- Só da plataforma para a planilha, nunca de volta. A plataforma nunca lê a cópia.
- Feita pelo adaptador, como tarefa (a escrita no Google nunca é síncrona com o banco; [INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 11), com a chave do registro numa coluna, para que repetir a tarefa não duplique a linha.
- No formato que o leitor do legado espera (inclusive as posições de coluna), porque o objetivo é não quebrar o leitor; o formato é definido no pacote P5, módulo a módulo.
- Marcada como cópia e protegida contra edição. Uma edição feita na cópia não vale e aparece na reconciliação como divergência de integração.
- Com data de fim, registrada no README do domínio, e retirada quando o último leitor do legado for desligado.

## 7. Casos que o mandato manda considerar

| Caso | Tratamento | Regra ou decisão |
|---|---|---|
| Números USP | só dígitos, sem zeros acrescentados; vazio é aceito (pessoa externa ou cadastro incompleto); repetido entre linhas não vira duas pessoas: aplica-se a regra de mesma pessoa e o que não fecha é divergência | PES-R03; `pes_pessoas.numero_usp` único e opcional |
| E-mails | minúsculas e sem espaço; o principal e o secundário viram linhas de `pes_emails`; endereço que aparece em duas pessoas é divergência, nunca atribuído a uma delas por ordem de linha; endereço inválido é divergência | DP-23; PES-R02 |
| Registros duplicados | mesmo Registro ID em duas linhas (o "Erro de integridade" do Trancamento total), dois processos da mesma pessoa na mesma colação, a mesma pessoa em dois cadastros com dados diferentes: divergência `DUPLICIDADE`; a incorporação de pessoas é decisão da equipe (`PES.PESSOA.INCORPORAR`) | MIG-R04; COL-R11 |
| Identificadores históricos | Registro ID, Pedido ID, Protocolo ID e `disciplina_id` viram chave primária; protocolo PCG continua o mesmo número; código antigo de disciplina vai para `ec_codigos_anteriores`; `ruleset_id` vira código do conjunto (formato a conferir, L-12) | MIG-R07; EC-R01; L-12 |
| Campos vazios | vazio não é zero (EC-R13): coluna numérica vazia fica NULL; campo obrigatório vazio é divergência, salvo quando a regra do legado diz que a linha não é registro (linha sem Nome nas Habilitações conta como ignorada) | EC-R13; HAB-R02; `mig_lotes.linhas_ignoradas` |
| Datas inconsistentes | carimbo e datas locais convertidos para UTC com o fuso de São Paulo pela base de fusos; data gravada como texto (Exclusão, na PERIODOS) lida pelo formato; data impossível ou fora da faixa da regra é divergência, nunca ajustada | MIG-R01; MIG-R05 |
| Mudanças de cabeçalho | leitura pelo título, com a lista de variações aceitas por fonte (acento, travessão, títulos que mudam por semestre, como a declaração de ciência do Trancamento parcial); duas colunas que são a mesma (a coluna duplicada que a divergência de acento cria na aba Diplomas) são lidas juntas, e valores diferentes nelas são divergência `CONFLITO_ENTRE_FONTES` | MIG-R05; L-02 |
| Abas antigas | cada aba é uma fonte própria; a aba "2021 - 2022" das Habilitações é só leitura, com colunas achadas por palavra-chave e títulos reais ainda não vistos | HAB-R08; L-03 |
| Protocolos | o protocolo PCG é mantido; a sequência de cada tipo e semestre recomeça depois do maior número migrado; tipos sem protocolo no legado não ganham número retroativo | COL-R01; DP-05 |
| Versões | `Versão` do legado vira a versão do registro; as versões da colação 2.0 viram `col_versoes`; a versão do formulário de colação legado, que não conferia a versão esperada, é aceita como está | princípio P8 |
| Registros parcialmente concluídos | Exclusão com parte das disciplinas concluída: cada item com a sua situação e o pedido pendente; e-mail com reserva "ENVIANDO…" sem confirmação: mensagem em envio incerto, para a equipe confirmar; protocolo da colação parado em RECEBENDO: divergência, porque o protocolo nunca foi mostrado ao aluno | EXC-R05; INT-R05; SOL-R05 |
| Documentos vinculados | o arquivo não é copiado nem movido pela migração: o registro (`doc_documentos`, origem MIGRACAO) aponta o ID do Drive, e a conferência (`DRIVE.CONFERENCIA.EXECUTAR`) verifica se ele existe, fora da lixeira e na pasta esperada; o que falta vira divergência de integração | princípio P10; [INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 8 |
| Processos em várias planilhas | a colação está em PEDIDOS_COLACAO, na aba Diplomas, na planilha de alunos, em ANALISE_HISTORICO e nas pastas do Drive: as fontes entram na ordem da seção 9 e são ligadas pelas chaves do legado (Protocolo ID, Registro ID, Nº USP com a colação), nunca por nome; conflito entre fontes é divergência | MIG-R04; COL-R11 |

Pedido migrado cuja pessoa não foi encontrada entra com identificação pendente e o motivo correspondente (os motivos `EMAIL_REPETIDO`, `NUSP_REPETIDO`, `NUSP_VAZIO` e `NOME_VAZIO` existem, inativos, só para isso), e a equipe decide na mesma fila de identificação do portal. Quantos pedidos antigos e já encerrados vale a pena identificar é decisão do responsável, com os números do diagnóstico.

## 8. Preservação histórica

- **Planilhas originais:** arquivadas no Drive institucional, só leitura, nunca apagadas pela migração. A linhagem aponta fonte, instantâneo (SHA-256) e linha, e a equipe abre a planilha arquivada para ver o conteúdo.
- **Arquivo exportado de cada lote de execução:** guardado no ambiente institucional com acesso restrito, pelo prazo que a instituição definir (DP-11). Sem prazo definido, não é apagado.
- **Linhagem:** `mig_origens` só aceita inclusão (gatilhos) e fica enquanto o registro existir. O módulo `mig` é folha ([MAPA_DE_DEPENDENCIAS.md](MAPA_DE_DEPENDENCIAS.md), seção 3): nada depende dele, e ele não precisa ser retirado depois da migração.
- **Auditorias do legado:** arquivadas, não importadas (DP-12). A auditoria da plataforma começa na plataforma.
- **Grades de semestres anteriores:** indexadas como grades encerradas, com a referência da cópia e da auditoria do legado; as linhas só são importadas se a página pública precisar (DP-13).
- **Versões, eventos e decisões:** viram histórico de verdade (`col_versoes`, `sol_eventos`, `sol_decisoes_identificacao` e `dip_encaminhamentos` com origem MIGRACAO), não um texto de observação.
- **Janelas da PERIODOS:** o legado sobrescreve o semestre anterior, então só a configuração atual existe para migrar. A perda é do legado e fica registrada; a plataforma passa a guardar uma linha por janela.

## 9. Ordem por módulo

A ordem segue as dependências ([MAPA_DE_DEPENDENCIAS.md](MAPA_DE_DEPENDENCIAS.md), seção 3): ninguém é migrado antes do que ele referencia. Por isso o primeiro módulo a virar arrasta o núcleo e os cadastros de que depende, qualquer que seja a ordem de desenvolvimento do pacote P4. Se a Grade Horária virar primeiro, por exemplo, unidades, pessoas (docentes) e disciplinas precisam ser migrados antes dela.

| Ordem | Módulo | Fontes | Chave estável da linha | Observações |
|---|---|---|---|---|
| 1 | `ins` | habilitações e cursos (códigos do Júpiter), unidades (siglas da base de disciplinas e linhas TIPO = SETOR de SERVIDORES), PERIODOS | código natural (AAAAS, código do Júpiter, sigla) | DP-07 para o código de habilitação; só a configuração atual das janelas existe |
| 2 | `pes` | PLANILHA_ALUNOS, PLANILHA_DOCENTES, SERVIDORES | Nº USP; sem Nº USP, o e-mail principal | PES-R03 e DP-23; "ID da Pasta" vira `doc_pastas` (finalidade PESSOA); setor não é pessoa (DP-02) |
| 3 | `ace` | abas de PERMISSOES_DE_ACESSO e aba PAINEL_SERVIDORES | e-mail e aba | regras em [AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md), seção 7; conta de setor recebe perfil só depois do primeiro login, por vinculação manual |
| 4 | `ec` | DISCIPLINAS, ESTRUTURA_CURRICULAR | `disciplina_id` (`disc_` + UUID), código do currículo | os IDs da base migram sem mudança (EC-R01); domínios a conferir (L-13, L-14) |
| 5 | `rc` | abas de REGRAS_CURRICULARES | `ruleset_id` e os IDs das abas filhas | formato a conferir (L-12); no máximo um ATIVO por habilitação e currículo (RC-R08): o diagnóstico lista as repetições como divergência antes da carga, porque o índice único as recusa; operadores escritos como símbolo, código ou rótulo, que a contagem do legado aceita (`ContagemCreditos.gs`), são normalizados para `>=`, `>`, `=`, `<=` e `<`, e o que não normalizar vira divergência |
| 6 | `sol` e um tipo de cada vez (`exc`, `trp`, `trt`, `hab`, `col`) | planilha de respostas de cada tipo; abas de PEDIDOS_COLACAO | Pedido ID, Registro ID ou Protocolo ID; sem eles, carimbo e e-mail do envio | gerenciadores fora do repositório (L-01): o diagnóstico precisa confirmar o significado da coluna Situação antes do ensaio |
| 7 | `dip` | aba Diplomas e aba INFOS de EMISSAO_DIPLOMAS; ANALISE_HISTORICO | Registro ID; Nº USP com a colação | um processo por pessoa e colação (COL-R11); colunas de marcação a conferir (L-20); tipos de INFOS (L-04) |
| 8 | `gh` | planilha das secretarias do semestre em preenchimento, se houver; índice das versões anteriores | semestre, aba e código da disciplina | DP-13; semestre lido do nome do arquivo (L-16); docentes ligados a `pes_pessoas` |
| — | `doc` | arquivos citados pelas fontes acima | ID do arquivo no Drive | registrados pelo lote de cada módulo; conferidos no Drive antes do aceite |

## 10. Relatório e aceite

Cada lote de ensaio e de execução produz um relatório, sem dado pessoal, com:

1. **Contagens:** linhas lidas = gravadas + ignoradas + com divergência. Diferença de uma linha que seja reprova o lote.
2. **Divergências:** por código, com fonte, linha e coluna. Toda divergência fica RESOLVIDA (decisão registrada) ou ACEITA (segue como está, com justificativa) antes do aceite. Nenhuma fica ABERTA.
3. **Comparação com o legado:** as contagens por estado batem com os contadores do legado, com as diferenças de critério conhecidas explicadas (por exemplo, o Painel dos servidores conta só "pendente" exato nas Habilitações, e o gerenciador conta o que não contém "conclu"; HAB-R01).
4. **Amostra:** registros sorteados, conferidos campo a campo pela equipe contra a planilha arquivada.
5. **Integridade:** `foreign_key_check` vazio e cenários da ferramenta passando no banco de ensaio.
6. **Arquivos:** conferência do Drive sem arquivo faltando, ou cada falta como divergência decidida.
7. **Reprodutibilidade:** o ensaio rodado duas vezes num banco limpo dá as mesmas contagens e os mesmos IDs.

O aceite é o ok do responsável no relatório do ensaio. Só depois dele a execução roda.

## 11. Ensaios com dados sintéticos

Antes de qualquer dado real, o programa de cada fonte é ensaiado com arquivos sintéticos escritos à mão, no layout exato da ficha do inventário, nunca derivados de linha real (a mesma regra do legado para os CSVs de homologação). Cada arquivo traz, de propósito, os casos difíceis da seção 7: e-mail repetido entre duas pessoas, Nº USP repetido, cabeçalho com acento diferente, coluna duplicada, linha sem Nome, data como texto, reserva "ENVIANDO…" sem confirmação, protocolo parado em RECEBENDO, código de disciplina antigo e desconhecido. O teste do pacote P5 diz, para cada arquivo, quantos registros, quantas linhas ignoradas e quais divergências o lote tem de produzir.

## 12. Dados reais e segurança

- Ler as planilhas reais exige autorização própria, pedida no pacote P5 (DP-18), e só acontece em ambiente institucional.
- Nada da migração vai para o Git: nem arquivo exportado, nem amostra, nem relatório com dado pessoal, nem o segredo da derivação de IDs.
- O programa de migração registra contagens e códigos, nunca o conteúdo de uma linha.
- O banco de ensaio é tratado como produção para fins de acesso (contém dado real) e é descartado depois do aceite, com o registro do descarte.
- Base legal e prazo de guarda dos dados migrados seguem DP-11: A VALIDAR INSTITUCIONALMENTE.

## 13. O que fica para o pacote P5

As lacunas que só a leitura da fonte real resolve (L-02 a L-04, L-08 a L-10, L-12, L-13, L-15 a L-17 e L-20), as decisões DP-12, DP-13 e DP-18, a definição do formato de cada cópia de transição e o programa de migração de cada fonte, com os testes da seção 11. A lista completa, com o que cada lacuna bloqueia, está em [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md), seção 3.
