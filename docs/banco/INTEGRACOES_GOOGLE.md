# Integrações com o Google Workspace

> **Estado: PROPOSTO (rodada 1, 12/11/2026); seções 2, 3, 4, 6, 8, 9 e 12 atualizadas em 17/11/2026 pelo mandato 09 (pacote P3, D-045).** A fila, as rotas do adaptador no Worker e o adaptador Apps Script de teste (`adaptador/apps-script/`) estão implementados e testados no D1 local, com o Google simulado ([ensaios/P3.md](ensaios/P3.md)). Nenhum projeto Apps Script foi criado: a homologação com a conta Google de teste segue o [roteiro](ensaios/P3_HOMOLOGACAO.md). Este documento atende à seção 9 do mandato (entregável 13) e descreve o módulo `int` ([05_int.sql](ddl/proposta/05_int.sql)) e o módulo `doc` ([07_doc.sql](ddl/proposta/07_doc.sql)).

## 1. Fronteira

| Fica no D1 | Fica no Google | Por quê |
|---|---|---|
| registro de cada arquivo e pasta: tipo, dono, SHA-256, estado, ID do Drive | o arquivo e a pasta | o Drive institucional é onde os documentos já estão e onde a custódia está resolvida (princípio P17) |
| a mensagem a enviar, os destinatários, o estado do envio | o envio pelo Gmail institucional | o e-mail sai da conta do Serviço, como hoje |
| o pedido de geração do documento e o seu resultado | os modelos do Google Docs e o documento gerado | os modelos (ofício, certificado, lista de formandos) existem no Drive |
| a fila de tarefas e cada tentativa | a execução | só o Apps Script, com a conta institucional, age no Workspace |
| nada | cópias para planilhas durante a transição | algumas ferramentas do legado continuam lendo planilhas até a sua virada (seção 11) |

Regra que atravessa o documento (INT-R01): **nenhuma operação no Google é presumida feita junto com a transação SQL.** O fato de negócio e a tarefa que ele exige nascem no mesmo batch; a execução no Google vem depois, pode falhar e pode ser repetida, e o banco registra cada passo.

## 2. O adaptador

O adaptador é um projeto Apps Script por ambiente (homologação e produção), executado pela conta institucional do ambiente. Ele não tem regra de negócio: recebe tarefas, executa e devolve o resultado.

```mermaid
sequenceDiagram
  participant P as Página
  participant W as Worker
  participant D as D1
  participant A as Adaptador (Apps Script)
  participant G as Drive / Gmail / Docs
  P->>W: operação (ex.: COL.PEDIDO.ENVIAR)
  W->>D: batch: fato + evento de auditoria + tarefas
  W-->>P: resposta (protocolo)
  loop gatilho de tempo
    A->>W: INT.TAREFA.RESERVAR (token de identidade)
    W->>D: reserva tarefas permitidas ao cliente
    W-->>A: tarefas com id e parâmetros
    A->>G: executa (idempotente pelo id da tarefa)
    A->>W: INT.TAREFA.CONCLUIR (resultado)
    W->>D: batch: tarefa + efeito no módulo + evento
  end
```

- **Quem chama quem.** O adaptador chama o Worker; o Worker nunca chama o Google. Assim a Cloudflare não guarda credencial do Google, e o adaptador não guarda credencial da Cloudflare (a exceção possível é a cópia de segurança, DP-25).
- **Identidade do adaptador.** O adaptador apresenta um token de identidade da conta de execução (no Apps Script, `ScriptApp.getIdentityToken`). O Worker confere a assinatura com as chaves públicas do Google, o emissor, o público esperado e o e-mail da conta, que tem de ser o de `int_clientes.conta_execucao` e estar verificado. A alternativa, se o ensaio do pacote P3 mostrar que o token não serve, é uma assinatura HMAC com segredo guardado nas propriedades do script e nos segredos do Worker (RI-15).
- **Como o P3 implementou.** O adaptador manda `Authorization: Bearer <ScriptApp.getIdentityToken()>` e `X-Gradip-Cliente: <código>` a `/api/adaptador/reservar`, `/concluir`, `/bilhetes/usar` e `/bilhetes/concluir`. O Worker confere o token como o do login (`worker/banco/google.mjs`), com o público em `ADAPTADOR_AUDIENCIAS` (o cliente OAuth do projeto do Google Cloud ligado ao script) e sem exigir domínio; a guarda do batch confere que o e-mail do token é o `int_clientes.conta_execucao` do cliente ativo (`CLIENTE_NAO_AUTORIZADO`). A migration 0042 registra o cliente `ADAPTADOR_WORKSPACE` com todos os tipos e a conta NULL: até a equipe preencher a conta do ambiente por `INT.CLIENTE.SALVAR`, toda reserva é recusada.
- **Separado do login das pessoas (mandato 12).** A rota do adaptador só usa a conferência do token (`verificar`), com `ADAPTADOR_AUDIENCIAS`, e nunca a política de entrada dos portais: nem `DOMINIOS_PERMITIDOS`, nem `CONTAS_GMAIL`, nem `ace_admissoes`. Um token de login (público `GOOGLE_CLIENTES`) é recusado com `CLIENTE_INCORRETO`, e um token de conta Gmail com o público do adaptador é recusado na guarda (`CLIENTE_NAO_AUTORIZADO`), porque só vale a conta de execução registrada. A conta de execução continua a conta institucional do ambiente; o projeto OAuth pessoal da homologação (D-047) é só o do login.
- **Projetos do Google separados (mandato 13, achado P3-M12-N-03).** O cliente do login dos portais (`GOOGLE_CLIENTES`) fica no projeto pessoal Externo da D-047, só com `openid`, `email` e `profile`; ele não acessa Drive, Gmail nem planilha. O adaptador é um projeto Apps Script da conta de execução institucional, ligado ao projeto do Google Cloud automático do Apps Script (alternativa da D-047, a provar com o `diagnosticoIdentidade` real) ou a um projeto padrão institucional, se o responsável puder criá-lo; nunca ao projeto pessoal. O `aud` do token do adaptador vem desse projeto e vai em `ADAPTADOR_AUDIENCIAS`, que o Worker exige diferente de `GOOGLE_CLIENTES`. Arquivos, âncoras e e-mails de serviço continuam na conta institucional. Roteiro: P3_HOMOLOGACAO.md, seção 1.1.
- **HMAC.** Não adotado. A suíte local mostra que o token serve ao contrato (assinatura, público, conta e recusa de cada desvio); o que pode reprovar o token é latência ou indisponibilidade em produção, medidas na homologação (roteiro, E-6). Se o ensaio justificar, o segredo entra pelo canal de configuração do Worker e pelas propriedades do script, nunca no Git ([ADR-B006](adr/ADR-B006-google-por-adaptador-e-fila.md)).
- **Menor privilégio.** Cada cliente só reserva os tipos de tarefa listados em `int_cliente_tipos`.
- **Frequência.** Gatilho de tempo do Apps Script, com intervalo a medir (seção 9).

## 3. Ciclo de uma tarefa

```mermaid
stateDiagram-v2
  [*] --> PENDENTE: criada no batch do fato
  PENDENTE --> EM_EXECUCAO: reservada
  EM_EXECUCAO --> CONCLUIDA: sucesso
  EM_EXECUCAO --> FALHA_REPROCESSAVEL: erro temporário
  EM_EXECUCAO --> FALHA_DEFINITIVA: erro permanente ou tentativas esgotadas
  EM_EXECUCAO --> PENDENTE: reserva vencida sem resposta
  FALHA_REPROCESSAVEL --> EM_EXECUCAO: reservada de novo após a espera
  FALHA_DEFINITIVA --> PENDENTE: INT.TAREFA.REPROCESSAR (equipe)
  PENDENTE --> CANCELADA: INT.TAREFA.CANCELAR (equipe)
  FALHA_REPROCESSAVEL --> CANCELADA: INT.TAREFA.CANCELAR (equipe)
  CONCLUIDA --> [*]
  CANCELADA --> [*]
```

| Estado | Significado | Quem muda |
|---|---|---|
| PENDENTE | pode ser reservada a partir de `disponivel_em` | criação; reserva vencida; reprocessamento |
| EM_EXECUCAO | reservada por um cliente até `reservada_ate` | `INT.TAREFA.RESERVAR` |
| CONCLUIDA | efeito feito e resultado gravado | `INT.TAREFA.CONCLUIR` |
| FALHA_REPROCESSAVEL | erro temporário; volta à fila depois de uma espera que cresce a cada tentativa | `INT.TAREFA.CONCLUIR` |
| FALHA_DEFINITIVA | erro que repetir não resolve, ou `max_tentativas` atingido; aparece no painel técnico | `INT.TAREFA.CONCLUIR` ou a reserva vencida da última tentativa |
| CANCELADA | a equipe desistiu da tarefa | `INT.TAREFA.CANCELAR` |

**Reserva sem disputa.** A reserva é um batch em que cada tarefa candidata recebe um `UPDATE … WHERE id = ? AND versao = ? AND estado IN ('PENDENTE', 'FALHA_REPROCESSAVEL') AND disponivel_em <= INSTANTE`, mais a linha da tentativa em `int_tentativas`. `INSTANTE` é o instante da decisão, lido do relógio do banco pela primeira instrução do batch, como em toda unidade de trabalho ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3), e `reservada_ate` é esse instante mais `int_tipos_tarefa.reserva_segundos`, calculado no próprio batch. Uma tarefa que outro ciclo reservou antes não muda (0 linhas), e o Worker não a devolve. Com reserva vencida (estado EM_EXECUCAO e `reservada_ate` igual ou anterior ao instante da decisão), a tentativa fica com resultado RESERVA_VENCIDA e a tarefa volta a PENDENTE, exceto no envio de e-mail (seção 7).

**Reserva por tentativa (I-4, migration 0042).** Cada tarefa reservada recebe um `reserva_id` novo (UUID), gravado em `int_tarefas` e na linha da tentativa; a tarefa só tem `reserva_id` em EM_EXECUCAO (CHECK). O número da tentativa é o maior já usado mais um, também depois de um reprocessamento. Dois ciclos ao mesmo tempo reservam cada tarefa uma vez: a do segundo não muda (0 linhas) e não volta a ele. Uma resposta com a reserva vencida, substituída ou de outra tarefa é CONFLITO (`RESERVA_DIVERGENTE`, ou `RESERVA_VENCIDA` no instante exato do fim ou depois), com evento.

**Conclusão idempotente.** `INT.TAREFA.CONCLUIR` só vale para a tarefa em EM_EXECUCAO com o `reserva_id` ativo e a versão da reserva. A marca da conclusão também exige, no estado da transação, o cliente ativo (`int_clientes.ativo = 1`), com o tipo da tarefa em `int_cliente_tipos`, e a reserva feita por ele (`reservada_por`) e ainda não vencida no instante da decisão (`instante < reservada_ate`: o fim da reserva é exclusivo, como o da atribuição e o da sessão); a conta de execução é conferida pelo Worker no token, antes do batch (ACE-R09; [AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md), seção 3.1). Uma resposta atrasada de uma reserva vencida é recusada, e o efeito no Google é conferido pela próxima tentativa, que acha o resultado já feito (seção 4).

**O efeito no módulo vem na conclusão.** Quando a tarefa conclui, o mesmo batch grava o resultado no módulo que a pediu (`int_tarefas.modulo_codigo`): o ID do arquivo em `doc_documentos`, o ID da pasta em `doc_pastas`, `ENVIADA` em `int_mensagens` e, no recibo, o evento RECIBO_ENVIADO na linha do tempo do pedido. Como `int` fica abaixo dos módulos que pedem tarefas, ele não grava nas tabelas deles: publica o fato `int.TAREFA_CONCLUIDA`, e a reação do módulo que pediu entra no mesmo batch (regra R5 da [ARQUITETURA.md](ARQUITETURA.md), seção 4; [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3.1). Se a reação falhar, a conclusão inteira falha e a tarefa volta à fila; o adaptador, ao repetir, acha o efeito já feito no Google. Assim a tela nunca mostra "arquivo no Drive" antes de o adaptador confirmar.

## 4. Tipos de tarefa e idempotência

Cada tipo declara em `int_tipos_tarefa.idempotencia` como o adaptador evita repetir o efeito. A chave é sempre o `id` da tarefa, que o adaptador grava no próprio objeto do Google quando o Google permite.

| Tipo | O que faz | Como repetir não duplica | Tentativas |
|---|---|---|---|
| `DRIVE.PASTA.CRIAR` | cria pasta dentro de pasta conhecida | antes de criar, procura na pasta de destino uma pasta com a propriedade `gradipTarefa` igual ao id da tarefa | 5 |
| `DRIVE.ARQUIVO.ENVIAR` | copia arquivo da área temporária para o Drive | arquivo criado com `gradipTarefa`; repetição devolve o existente; SHA-256 conferido depois de gravar | 5 |
| `DRIVE.ARQUIVO.MOVER` | move arquivo (moveTo), mantendo o ID | se já está na pasta de destino, conclui sem mover | 5 |
| `GMAIL.MENSAGEM.ENVIAR` | envia uma mensagem de `int_mensagens` | o Gmail não aceita chave de idempotência: o adaptador marca ENVIANDO e ENVIADA nas propriedades do script, por id de mensagem, antes e depois do envio; sem confirmação, vira ENVIO_INCERTO e só a equipe decide reenviar (INT-R05). Os papéis PARA, CC e CCO chegam ao `GmailApp.createDraft` (PARA no primeiro argumento, CC e CCO nas opções `cc` e `bcc`); papel desconhecido e mensagem sem PARA são recusados antes da marca (seção 7) | 3 |
| `DOCS.DOCUMENTO.GERAR` | gera documento a partir de modelo | cópia criada com `gradipTarefa` e `gradipEstado = COPIA`; todo marcador `{{NOME}}` do corpo do modelo é obrigatório (nome de 1 a 60 letras sem acento, algarismos ou `_`; não há literal, escape nem campo opcional), e o adaptador lê o corpo antes de trocar qualquer texto: marcador sem valor em `campos`, mesmo que o payload não o cite, dá FALHA_DEFINITIVA `CAMPOS_AUSENTES`; marcador de outra forma (`{{ NOME }}`, por exemplo) dá `MARCADOR_INVALIDO`; nome ou valor inválido em `campos` (valor que não é texto nem número, ou com `{` ou `}`) dá `CAMPO_INVALIDO`. Nesses casos nada é trocado e a cópia fica COPIA. Com tudo presente, troca os campos, salva, reabre e confere o corpo inteiro de novo; se sobrou qualquer `{{...}}`, FALHA_REPROCESSAVEL `DOCUMENTO_INCOMPLETO`; só sem sobra marca `gradipEstado = PRONTO` e devolve SUCESSO (P3-B-01, mandato 11). A repetição com a cópia PRONTO devolve o mesmo documento sem abrir; com a cópia incompleta, completa a mesma cópia (P3-B-01) | 3 |
| `AUD.ANCORA.EXPORTAR` | grava fora do banco o hash mais recente da auditoria | uma linha por número de evento; repetição não acrescenta | 5 |
| `DRIVE.CONFERENCIA.EXECUTAR` | confere uma página (até 100 itens) do rodízio de pastas e arquivos registrados (seção 8) | só lê | 3 |

No adaptador de teste (`adaptador/apps-script/Nucleo.js`), a propriedade é uma propriedade de app do Drive (`appProperties`, serviço avançado Drive v3); a âncora é acrescentada só se a planilha não tem a linha do mesmo número de evento, e a linha com outro hash no mesmo número devolve `ANCORA_DIVERGENTE`, sem sobrescrever. Os testes `p3_adaptador` executam cada tipo duas vezes com o Google simulado e conferem que o efeito é um só. Cota e erro temporário voltam à fila com espera de 1, 2, 4… minutos (até 64), contada no relógio do banco; esgotadas as tentativas, a tarefa fica FALHA_DEFINITIVA e vira divergência.

Além disso, `int_tarefas.chave_deduplicacao` é única: a mesma intenção (por exemplo, mover o documento X para a pasta Y) não gera duas tarefas, mesmo que a operação de negócio seja repetida.

Um tipo novo entra por linha, numa migration de dados de referência, junto com a versão do adaptador que sabe executá-lo ([EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 3).

## 5. Referências estáveis a arquivos e pastas

- O ID do Drive (`doc_documentos.drive_arquivo_id`, `doc_pastas.drive_pasta_id`) é a referência estável: não muda quando o arquivo é movido com moveTo, que é como o legado já leva os documentos da colação à pasta do aluno. É dado operacional N1: nunca vai ao Git nem ao navegador.
- A plataforma nunca renomeia, sobrescreve nem manda arquivo à lixeira (INT-R06, DOC-R04). Substituir um documento é registrar outro que aponta o anterior (`substitui_documento_id`).
- Pastas: uma por pessoa, compartilhada entre colações (DIP-R03, índice `doc_pastas_pessoa`), e uma provisória por pedido enquanto a pessoa não está confirmada (finalidade PROVISORIA_PEDIDO). As pastas raiz do ambiente são registradas com finalidade RAIZ; os seus IDs reais ficam na configuração do ambiente, como hoje ficam no ID_INDEX, e não no repositório.
- Os nomes seguem os padrões do legado, que podem conter nome e Nº USP (N2): a subpasta do protocolo da colação "`<protocolo> · <8 primeiros do Protocolo ID>`" (decisão de 11/11/2026) e os arquivos "`<Tipo> - <nome> - <AAAAS> - <protocolo> - v<n>.<ext>`".

## 6. Arquivos enviados pela página

O aluno envia RG e certidão (N3); a equipe envia histórico e outros documentos. O Worker confere formato pelo conteúdo, tamanho e quantidade e calcula o SHA-256 (DOC-R01); quem grava no Drive é o adaptador. O intervalo entre um e outro é a decisão DP-08.

| Opção | Caminho do arquivo | Prós | Contras |
|---|---|---|---|
| (a) R2 com expiração curta | página → Worker → R2 → adaptador → Drive | simples; o Worker confere tudo antes de aceitar | documento N3 fica algumas horas na Cloudflare (entra em DP-17) |
| (b) partes no D1 | página → Worker → linhas do D1 → adaptador → Drive | nenhum produto novo | 2 MB por linha; o Time Travel guarda por 7 ou 30 dias o que foi apagado; aumenta escrita e tamanho |
| (c) direto ao adaptador | página → adaptador → Drive, com bilhete de uso único emitido pelo Worker | documento nunca fica na Cloudflare | depende de o Apps Script aceitar o envio (tamanho, tempo, CORS); a conferência de conteúdo passa para o adaptador, com o SHA-256 devolvido ao Worker |

Recomendação (DP-08): (c), com ensaio no pacote P3 usando arquivos fictícios; (a) se o ensaio reprovar; (b) não.

**Ensaio local da opção (c) (P3, migration 0044).** `DOC.BILHETE.EMITIR` registra o documento que a página declara (tipo, nome, formato, tamanho e SHA-256 calculados no navegador) e devolve um bilhete aleatório de 32 bytes, uma vez; o banco guarda só o SHA-256 dele (`doc_bilhetes`), com prazo (`BILHETE_MINUTOS`, proposto 10). A página manda o arquivo e o bilhete ao Web App do adaptador em `text/plain` (sem preflight). O adaptador confere o formato pelos primeiros bytes, apresenta o bilhete (`DOC.BILHETE.USAR`, uso único, dentro do prazo), grava no Drive com a propriedade `gradipDocumento`, calcula o SHA-256 e devolve (`DOC.BILHETE.CONCLUIR`): o documento fica NO_DRIVE se o SHA-256 e o tamanho são os declarados, senão FALHA_TRANSFERENCIA. O documento que fica em AGUARDANDO_TRANSFERENCIA vira divergência na reconciliação. Ficam para a conta Google de teste: CORS do Web App, tamanho máximo, tempo e cota (roteiro, E-4).

**Retomada (P3, mandato 10, migration 0045; achado P3-B-02).** Cada apresentação do bilhete (`DOC.BILHETE.USAR`) abre uma **transferência** curta e exclusiva: `transferencia_id` novo, válido até `BILHETE_TRANSFERENCIA_SEGUNDOS` (proposto 120, de 30 a 600) ou o fim do bilhete, o que vier antes, e conta uma tentativa (até 5 por bilhete). Enquanto a transferência vale, outra apresentação ouve `TRANSFERENCIA_EM_CURSO`; depois dela, a mesma página pode reapresentar o mesmo bilhete, para o mesmo documento, dentro do prazo do bilhete. `DOC.BILHETE.CONCLUIR` só vale com a transferência ativa (`TRANSFERENCIA_DIVERGENTE`, `TRANSFERENCIA_VENCIDA`), e a repetição com o mesmo resultado depois de concluída é SUCESSO sem efeito (outro arquivo: `CONCLUSAO_DIVERGENTE`). Antes de criar, o adaptador procura na pasta de recebidos o arquivo com `gradipDocumento`; o SHA-256 que ele devolve é o do arquivo que está no Drive, e o documento só fica NO_DRIVE com o SHA-256, o tamanho e o formato declarados na emissão (o hash não é trocado). Bilhete já concluído só confirma (`ja_concluido`), sem gravar. O bilhete vencido sem conclusão tem destino explícito: a rotina diária `DOC.BILHETES.ENCERRAR` leva o documento a FALHA_TRANSFERENCIA, com trilha, e a reconciliação abre `TRANSFERENCIA_NAO_CONCLUIDA` (o arquivo, se foi criado, está na pasta de recebidos com `gradipDocumento`; a equipe decide). O `doPost` roda sob `LockService`, e a exclusão que vale entre projetos é a do Worker. Adotar a opção (c) continua sendo a DP-08. Em qualquer opção, o registro passa por `AGUARDANDO_TRANSFERENCIA` → `NO_DRIVE` (ou `FALHA_TRANSFERENCIA`), e `armazenamento_temporario_ref` guarda a referência da área ou do bilhete. Na opção (c), o tipo `DRIVE.ARQUIVO.ENVIAR` muda de descrição numa migration de dados de referência, porque o arquivo não vem de área temporária.

**Busca de pasta legada (SEG-007, rodada 164).** A consulta solicita `nextPageToken`, `incompleteSearch` e os IDs/nomes, percorre até 100 páginas de até 100 itens e não confunde página vazia com fim da busca. IDs repetidos são deduplicados. Incompletude, token repetido ou limite com próxima página devolve `BUSCA_DA_PASTA_INCOMPLETA`, sem criar pasta ou arquivo. A decisão de número exato e ambiguidade continua no núcleo.

**Anexos dos formulários (P4, rodada 163, migration 0060; DOC-R11).** No portal real, o anexo só entra pelo campo do formulário. O envio do pedido leva o resumo de cada arquivo (tipo do campo, formato, tamanho e SHA-256, nunca o nome) e grava, no mesmo batch, o pedido, cada `doc_documentos` com o nome definitivo ("Rótulo do campo - Nome completo - protocolo.ext") e a ligação em `doc_solicitacao_documentos`. Com o pedido gravado, a página pede o bilhete de cada anexo (`DOC.ANEXO.LIBERAR`: só o titular, documento aguardando, até 24 horas do envio; nova chamada troca o bilhete, salvo durante uma transferência) e segue o caminho da opção (c). Anexo sem bilhete depois de 24 horas vira `FALHA_TRANSFERENCIA` pela rotina `DOC.BILHETES.ENCERRAR`. `DOC.BILHETE.EMITIR` (envio avulso) fica só nos ensaios. A equipe vê os anexos na ficha do pedido com "Visualizar". Desde 08/12/2026 o arquivo vem pelo bilhete de leitura (a página leva o bilhete ao adaptador, que lê no Drive, e confere o SHA-256) e abre numa janela do portal com "Baixar"; o arquivo nunca passa pelo Worker. A prévia do Drive num iframe pedia login do Google (o navegador barra o cookie de terceiros) e o link "Abrir no Drive" saiu a pedido do responsável: o portal não leva ao Drive.

**Conferência do Drive na hora do uso e na rodada diária (08/12/2026, migration 0075).** Decisão do responsável: conferir se o arquivo ainda está no Drive quando ele é usado, e numa rodada diária, não a cada login ou ficha aberta. Na leitura por bilhete, o adaptador consulta o arquivo (`Drive.Files.get`) antes de baixar. Se ele não existe ou está na lixeira, avisa o Worker em `POST /api/adaptador/documentos/ausente`, com o mesmo bilhete, e a operação `DOC.LEITURA.AUSENTE` põe o documento em `INDISPONIVEL`, do mesmo jeito que a conferência diária faz. Isso vale só até 5 minutos depois do uso do bilhete, e só para a mesma versão do documento. A página recebe `ARQUIVO_AUSENTE`. Na Colação, a caixa "Reutilizar" daquele arquivo é desmarcada e fica travada, e o arquivo some das sugestões na próxima abertura. Só "não encontrado" (404) conta como ausente; uma falha passageira do Drive não marca nada. A rodada diária (`INT.RECONCILIACAO.EXECUTAR`, uma página de até 100 itens por dia, em rodízio) passa a rodar no portal da equipe sempre que os anexos estiverem abertos (`ENVIO_DIRETO=1`), sem depender de `ROTINAS_INTEGRACAO`, que continua valendo para as âncoras. Nada é apagado (DOC-R04).

**Usuário só com Gmail (P3, mandato 13; achado P3-M12-B-01).** Pela D-048, quem envia pode ter só uma conta `@gmail.com`, sem sessão do Workspace. Com o Web App em `DOMAIN`, o Google só deixa executar contas do domínio de quem implantou, e o envio pararia antes do bilhete. O manifesto passa a `"access": "ANYONE_ANONYMOUS"` com `"executeAs": "USER_DEPLOYING"` (na implantação: "Executar como: eu", a conta de execução, e "Quem tem acesso: Qualquer pessoa"). `ANYONE` ("qualquer pessoa com Conta do Google") não serve: exige o cookie do Google, que um `fetch` entre sites só leva com credenciais, e a resposta do Google traz `Access-Control-Allow-Origin: *`, que o navegador recusa com credenciais. O caminho esperado, a provar no Google (P3_HOMOLOGACAO.md, seção 0.1 e H-51 a H-56): POST `text/plain` sem cookie (`credentials: 'omit'`), sem preflight; o `doPost` roda uma vez nesse POST; o Google responde 302 para `script.googleusercontent.com`, que só serve a saída já gerada, com `Access-Control-Allow-Origin: *`. O Google deixa de filtrar quem chama, então o adaptador filtra antes de gastar: com a propriedade `ENVIO_DIRETO` diferente de `ABERTO`, tudo é `ENVIO_DESLIGADO`; depois, `Nucleo.conferirEnvio` recusa tipo diferente de `text/plain` (`TIPO_DE_CONTEUDO`), corpo maior que o base64 de 10 MiB com folga para as chaves, antes de ler o JSON (`ARQUIVO_GRANDE_DEMAIS`), JSON inválido ou com chaves diferentes de `bilhete` e `conteudo_base64` (`PEDIDO_INVALIDO`), bilhete fora da forma (`BILHETE_INVALIDO`) e base64 malformado, sem trava, Worker, token nem Drive; formato pelos primeiros bytes e tamanho decodificado vêm em seguida, sob a trava e ainda sem Worker. Só então o bilhete vai ao Worker, e o Drive só é escrito com o bilhete aceito e o conteúdo conferido. O Web App não tem `doGet`, não executa tarefa, não lê o Drive para quem chama e devolve só `ok`, `erro`, `documento_id` e `ja_concluido`, sem token, bilhete ou ID do Drive, e sem log. O login pessoal (D-047) não ganha escopo: o cliente Web só faz "Fazer login com o Google". Se a política do Workspace não permitir "Qualquer pessoa", a alternativa é a opção (a) desta seção (R2 com expiração curta e o adaptador buscando pela rota autenticada), que depende da DP-08 e da DP-17 e não está implementada. Provas locais: `p3_envio_gmail` (manifesto e roteiro, envio válido de um Gmail admitido pela fachada real, repetição, recusas sem trava, Worker nem Drive, recusas do Worker sem arquivo, receitas); nenhuma delas prova acesso, redirecionamento ou CORS do Google.

## 7. E-mail

**TRT e destinatários (S-01, rodada 164).** O contato declarado só recebe CC se for contato atual da mesma pessoa no cadastro, com rechecagem no batch do recibo/aviso/indeferimento. A remessa ao adaptador filtra também os CC antigos do TRT sem esse vínculo atual, preservando o histórico e a política dos outros módulos. Não há restrição nova de domínio: contatos alternativos válidos continuam aceitos. A lista estática `DESTINOS_PERMITIDOS` continua sendo proteção da homologação, não cadastro de todos os alunos em produção.

- Cada mensagem é uma linha de `int_mensagens` com os destinatários em `int_mensagem_destinatarios`; o módulo que pediu liga a mensagem ao seu registro (`sol_notificacoes` para pedidos, `dip_comunicacoes` para o processo de diploma). Isso substitui as colunas "E-mail Enviado" e a reserva "ENVIANDO…" do legado.
- Recibo ao aluno sai como "não responder", e nenhum e-mail automático vai à caixa do Serviço (INT-R02). O aviso que a equipe manda (conclusão do trancamento, da habilitação, comunicações do diploma) aceita resposta no endereço institucional do Serviço, como nos gerenciadores do legado (INT-R07); o endereço é configuração do Worker de cada ambiente, para que a homologação não responda para a caixa real.
- Falha no recibo não cancela o protocolo: vira evento (INT-R03). O aluno pode pedir reenvio no máximo a cada 2 minutos, ao e-mail da sessão (INT-R04).
- Envio sem confirmação (reserva vencida durante o envio) vira ENVIO_INCERTO. Nunca há reenvio automático de e-mail: um e-mail em dobro ao aluno é pior do que um atraso, e só a equipe decide reenviar (INT-R05).
- Papéis (P3-B-04): PARA vai no primeiro argumento de `GmailApp.createDraft`, CC e CCO nas opções `cc` e `bcc`; CCO nunca aparece em PARA ou CC. Fora da produção, os três papéis passam pela lista `DESTINOS_PERMITIDOS`. Mensagem sem PARA (`SEM_DESTINATARIO_PARA`), papel desconhecido (`PAPEL_NAO_SUPORTADO`) e destino fora da lista (`DESTINO_NAO_PERMITIDO`) são FALHA_DEFINITIVA antes de qualquer marca ou envio.
- O corpo e o assunto podem ser apagados depois do prazo de guarda, mantendo a linha (DP-11).
- O corpo é classe N2. Texto N3 do aluno (observações, justificativa) não entra no corpo: os recibos dos formulários do legado o repetem, o da colação 2.0 não, e a proposta segue a colação (DP-28).

### 7.1 Conferência de marcas e travas da Frente A (candidata)

Ao reservar, o adaptador só processa uma resposta de sucesso com uma lista de até dez tarefas. Uma reserva inválida dentro dessa lista gera apenas o aviso `RESERVA_INVALIDA`, sem detalhes da tarefa. O adaptador não a executa nem envia conclusão com identificadores não validados. O Worker trata o vencimento dessa reserva. As demais continuam em ordem. A regra vale também para o ensaio de conclusão perdida. A conferência de marcas para exclusão continua exigindo a validação do grupo inteiro.

O gatilho e o ensaio de conclusão perdida usam a trava de usuário da conta de execução por todo o ciclo, com espera de 1 s. Uma única conta deve executar o gatilho. O envio direto continua sob trava de script por arquivo, com espera de 20 s. O ciclo só pede a de script por até 20 s ao localizar ou criar uma pasta. Solta antes de mover, mesmo em erro. O recebimento já detém essa trava e não a pede de novo. O bilhete continua sob controle do Worker.

Uma vez por data UTC, antes de reservar, o adaptador consulta `POST /api/adaptador/marcas/conferir`. No portal real, a rota só existe no Worker da equipe com público do adaptador configurado. Vale a autenticação da seção 2. O cliente deve ser `ADAPTADOR_WORKSPACE`, ativo, ter a conta verificada e o tipo Gmail ativo e autorizado no D1 do ambiente. O portal real corresponde a `producao`. O Worker de homologação e a fixture local aceitam `homologacao`. Divergência impede limpeza, inclusive no ensaio de instalação com a lista fechada contra o Worker real.

| Sentido | Contrato fechado |
|---|---|
| Pedido | `execucao_id` UUID de correlação, `ambiente` e `marcas` com 1 a 500 pares distintos por chave. Cada par contém apenas `chave` no formato `gradip_msg_<UUID>` e `valor` no formato `ENVIADA:<id>`. UUID em minúsculas. ID de 1 a 200 letras ASCII, dígitos, hífen ou sublinhado. |
| Resposta | HTTP 200 com `resposta` igual a `SUCESSO`, mesmo `execucao_id` e `confirmadas` contendo somente pares exatos do pedido, sem repetição. Nenhum texto, contato ou token. |
| Decisão | Um SELECT com três parâmetros, incluindo um JSON expandido por `json_each`. A mensagem deve estar ENVIADA, vinculada à própria tarefa Gmail CONCLUIDA, com o mesmo ID e data de envio anterior ao instante do banco menos 35 dias. O limite é estrito. A rota não grava nem reserva. |

Somente essa rota admite corpo de até 160 × 1024 caracteres. Sem confirmação válida do grupo, nenhuma das suas marcas sai. O adaptador relê cada par sob a trava antes de apagar. Ao atingir 200 exclusões, retoma no próximo ciclo. Só registra a data em `gradip_limpeza_dia` após uma passagem completa. A idade é sempre decidida pelo banco.

O adaptador soma os bytes UTF-8 de todas as chaves e valores. Usa teto de projeto de 480.000 bytes, desconta 64 de controle e 10 × 255 de reserva, mesmo com fila mista. Acima de 477.386 bytes tenta limpar mesmo que já tenha limpo no dia. Se ainda faltar espaço, registra `ARMAZENAMENTO_CHEIO` e não chama `reservar`. O operador deve investigar a indisponibilidade e as pendências. Nunca apagar marcas incertas para recuperar espaço.

A primeira gravação é relida. Falha antes do Gmail devolve `MARCA_NAO_GRAVADA` reprocessável. Depois do aceite com ID, a falha ao gravar ENVIADA conserva o sucesso e o ID no callback. A marca em curso continua protegida. Se o Gmail lançar ou a confirmação não chegar, o Worker mantém a regra INT-R05. A decisão humana de reenviar vale só para a primeira tentativa autorizada. Nela o adaptador grava `ENVIANDO:<reserva_id>` para impedir reapresentação da mesma reserva. Continua reconhecendo `ENVIANDO` do adaptador anterior. Conclusão ou vencimento retiram a autorização do payload. A marca de envio confirmado devolve o mesmo ID sem envio novo. Depois da limpeza a mensagem já enviada não pode voltar à fila.

Ver [evidências, limites e retorno à versão anterior](../../Contexto/rodadas/2026-12-27-229-frente-a-adaptador.md).

## 8. Reconciliação

Rotina agendada no Worker (`INT.RECONCILIACAO.EXECUTAR`), uma vez por dia, fora do horário de uso:

1. Cria uma tarefa `DRIVE.CONFERENCIA.EXECUTAR` por dia com a página seguinte do **rodízio** de pastas e documentos registrados como `NO_DRIVE` (P3-B-03; abaixo).
2. O adaptador confere cada item (existe, fora da lixeira, na pasta esperada) e devolve as diferenças.
3. O Worker registra cada diferença em `int_divergencias` (por exemplo ARQUIVO_AUSENTE, PASTA_FORA_DO_LUGAR) e muda o registro para `INDISPONIVEL`, sem apagar nada. Divergência já aberta para a mesma entidade não é registrada de novo.
4. Também viram divergência: mensagem em ENVIO_INCERTO há mais de um dia, tarefa em FALHA_DEFINITIVA, marca da unidade de trabalho que sobrou (`sis_execucoes_em_curso` com mais de alguns minutos) e referência polimórfica (`entidade_tabela`, `entidade_id`) que não aponta para registro existente ([MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.9).
5. A equipe resolve pela tela (`INT.DIVERGENCIA.RESOLVER`), com registro do que foi feito.

No P3, a rotina diária (`15 9 * * *`, 06:15 em São Paulo) roda a reconciliação uma vez por dia (a chave da tarefa de conferência leva a data), e a divergência da mesma entidade e do mesmo tipo não se repete. A conferência devolve `ARQUIVO_AUSENTE`, `ARQUIVO_NA_LIXEIRA`, `ARQUIVO_FORA_DO_LUGAR` e os equivalentes de pasta; o arquivo movido à mão foi exercitado só com o Drive simulado, e a descoberta dele no Drive de teste é o ensaio E-3 do roteiro.

**Retorno grande da conferência (GRA-2-A1, correção candidata, não publicada).** A página tem até 100 itens e a conferência devolve uma diferença por item divergente; a partir de 38 a 41 diferenças (conforme o código) o retorno passa de 4000 caracteres. Os demais tipos seguem com o limite de 4000. Só o sucesso da conferência aceita até 20000, e a exceção é decidida no batch contra a tarefa gravada no D1: tipo `DRIVE.CONFERENCIA.EXECUTAR`, reserva ativa e vigente do cliente, `conferidos` igual ao tamanho da página do `payload_json` e cada diferença um item dessa página, sem repetição (pré-condição `retorno_no_limite_do_tipo`, motivo `RETORNO_ACIMA_DO_LIMITE`). Todas as diferenças viram `int_divergencias` no mesmo batch; `resultado_json` guarda só o resumo (`conferidos`, `diferencas_total`, `diferencas_em`, `resumido`), dentro do CHECK de 4000 da coluna, sem migration.

**Rodízio (P3, mandato 10; achado P3-B-03).** O universo (documentos e pastas NO_DRIVE, sem a raiz) tem ordem estável por `(quando, tabela, id)`, onde `quando` é `transferido_em` (ou `recebido_em`) do documento e `criada_em` da pasta. A página do dia tem até 100 itens e começa depois do último item da página anterior; o ponteiro fica em `payload.cobertura` da própria tarefa (`ciclo`, `inicio_do_ciclo`, `desde`, `ate`, `fim`, `universo`, `repetida`). A página só avança quando a anterior está CONCLUIDA; se ela não rodou ou falhou, a do dia repete o mesmo trecho (`repetida = 1`). A página que alcança o fim da ordem fecha o ciclo (`fim = 1`), e a do dia seguinte recomeça do início, no ciclo seguinte. O que entra durante o ciclo com `quando` depois do ponteiro é coberto no mesmo ciclo; antes dele, no ciclo seguinte. Um ciclo leva, portanto, `ceil(universo / 100)` dias com o adaptador em dia. Os testes `p3_correcoes_reconciliacao` cobrem empate de datas, pastas e documentos, inclusão no meio do ciclo, repetição sem conclusão e o item que a página única do código auditado nunca alcançava.

A reconciliação não corrige nada sozinha. Ela generaliza o diagnóstico do legado (pedidos parados há mais de 15 minutos, conferência depois de gravar).

## 9. Limites e cotas do Apps Script

O Google publica cotas por tipo de conta. As que importam para o adaptador, como registradas no legado: tempo total diário de execução por gatilhos de 90 minutos em conta de consumidor e de 6 horas em conta Workspace; a política da conta institucional que vai executar o adaptador **não foi confirmada**. Também há limite de tempo por execução e cota diária de destinatários de e-mail, que precisam ser conferidos na documentação vigente do Google no pacote P3.

Consequência para o desenho: um gatilho a cada minuto que gaste 3 segundos por execução consome 72 minutos por dia, perto do limite de uma conta de consumidor. Por isso a frequência é parâmetro do adaptador, medido no pacote P3 com a conta real de execução; as alternativas são intervalo maior quando a fila está vazia e intervalo curto só no horário de trabalho. Se a cota acabar, as tarefas esperam, nada se perde, e o painel técnico mostra a fila crescendo (RI-10).

O P3 não mediu nada disso: o adaptador de teste roda um ciclo por vez (`LockService`), e o intervalo, as cotas e o tempo por ciclo são os ensaios E-1 e E-2 do [roteiro de homologação](ensaios/P3_HOMOLOGACAO.md).

## 10. Segurança das integrações

- O Worker não guarda credencial do Google; o adaptador não guarda credencial da Cloudflare (seção 2).
- `payload_json` não leva segredo; leva IDs do Drive e nomes de arquivo, que podem conter dado pessoal, e por isso tem prazo de guarda (DP-11).
- `erro_mensagem` não leva dado pessoal nem ID completo; a pilha do erro fica no log do Worker ou do Apps Script, fora do banco (separação da [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 7.2).
- A conta de execução de cada ambiente é configuração do ambiente (`int_clientes.conta_execucao`), nunca valor no Git.
- Homologação e produção têm adaptadores, contas e pastas diferentes; o adaptador de homologação nunca recebe tarefa de produção, porque cada Worker só conhece o seu banco.

## 11. Planilhas durante a transição

Enquanto um módulo não vira de vez, ferramentas do legado podem continuar lendo a planilha dele (por exemplo, o Painel dos servidores e o gerenciador da Exclusão leem a planilha A–T por posição). Nesse período, o módulo pode pedir ao adaptador uma cópia de cada registro novo na planilha, sempre só de escrita da plataforma para a planilha, nunca de volta. O tipo de tarefa dessa cópia (acrescentar linha com a chave do registro numa coluna, para que repetir não duplique) é definido no pacote P5, módulo a módulo, porque o formato de cada planilha é diferente ([ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md), seção 6).

## 12. Recuperação

| Situação | O que acontece | O que fazer |
|---|---|---|
| Adaptador parado | tarefas ficam PENDENTE; nada se perde | corrigir e religar; a fila anda sozinha |
| Worker fora do ar | o adaptador não consegue reservar nem concluir | o adaptador tenta no próximo ciclo; a reserva vencida devolve a tarefa à fila |
| Efeito feito, conclusão perdida | a reserva vence; a próxima tentativa acha o efeito pelo id da tarefa e conclui (teste `p3_adaptador`, de ponta a ponta) | nada, exceto e-mail, que fica ENVIO_INCERTO e FALHA_DEFINITIVA para a equipe; o reenvio só sai com `INT.TAREFA.REPROCESSAR` e `confirmar_reenvio` (INT-R05) |
| Arquivo apagado ou movido à mão no Drive | a reconciliação registra divergência e marca INDISPONIVEL | a equipe decide: recuperar da lixeira do Drive, pedir novo envio ou registrar a perda |
| Banco restaurado pelo Time Travel | o Drive não volta junto: pode haver arquivo ou pasta criado depois do ponto restaurado, sem registro no banco | a propriedade `gradipTarefa` do objeto leva à tarefa; a reconciliação das pastas provisórias lista o que não tem registro, e a equipe decide caso a caso (RI-09) |
