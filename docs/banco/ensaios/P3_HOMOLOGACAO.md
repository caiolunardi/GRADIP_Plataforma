# Pacote P3 do banco: roteiro de homologação (identidade Google de teste)

> **Estado: ROTEIRO, 18/11/2026 (mandatos 09 a 11; D-045).** Nada deste roteiro foi executado. O mandato 10 (rodada 058) acrescentou o preflight da 0042 (P3-NB-02), a configuração gerada com o alvo e o endereço do Worker, o cliente de ensaio com receitas e a página de login (P3-NB-03), e os cenários H-41 a H-46 das correções; a preparação foi validada no local (`p3_transicao_0042` e `p3_ensaio_homologacao`). O mandato 11 (rodada 060) fez o preflight recusar, com a saída 2, toda leitura inválida (passo 1) e acrescentou o H-47 (marcador do modelo sem valor). A parte local do P3 está em [P3.md](P3.md). Cada passo remoto é do responsável, depois da revisão independente do PR e da autorização operacional (D-040): quem roda o Wrangler no banco remoto e quem cria cliente OAuth, projeto, pastas e planilha no Google é ele. O Claude prepara, confere a saída e não toca na conta da Cloudflare nem na do Google. Nenhum valor real (ID de cliente, domínio, endereço, ID de pasta ou planilha, e-mail) entra no Git: tudo vai pela configuração do Worker e pelas propriedades do script.

## 1. O que precisa existir antes

### 1.1 Google Workspace e Google Cloud (responsável, com a conta institucional)

| # | Item | Para quê | Onde o valor vai |
|---|---|---|---|
| G-1 | **Projeto do Google Cloud de teste**, padrão (não o projeto automático do Apps Script), na organização do Workspace | dono do cliente OAuth e do projeto Apps Script de teste | — |
| G-2 | **Tela de consentimento OAuth do tipo Interno** no projeto G-1 | só contas do Workspace entram; conta de fora é recusada pelo próprio Google antes do Worker (AUTENTICACAO, seção 8) | — |
| G-3 | **Cliente OAuth "Aplicativo da Web"** no projeto G-1, com as duas origens de teste dos portais (equipe e aluno) em "Origens JavaScript autorizadas" | o botão "Fazer login com o Google" da página obtém o token de identidade com este público | `GOOGLE_CLIENTES` (segredo do Worker) |
| G-4 | **Projeto Apps Script de teste** com o nome `GRADIP · Adaptador do banco · HOMOLOGAÇÃO`, ligado ao projeto G-1 (Configurações do projeto > Projeto do Google Cloud), com os três arquivos de `adaptador/apps-script/` | o adaptador; `ScriptApp.getIdentityToken()` sai com o público do cliente OAuth do projeto G-1 | ID do cliente em `ADAPTADOR_AUDIENCIAS` (segredo do Worker); o ID do script fica fora do repo |
| G-5 | **Conta de execução** do adaptador: uma conta institucional de teste, que é quem autoriza os escopos do `appsscript.json` e cria o gatilho | identidade do adaptador; o Worker exige que o e-mail do token seja o de `int_clientes.conta_execucao` | `INT.CLIENTE.SALVAR` (passo 2.5) |
| G-6 | **Pasta raiz de teste** no Drive (de preferência num drive compartilhado de teste) e, dentro dela, a **pasta de recebidos** do envio direto | pastas e documentos criados pela fila; arquivo recebido da página (DP-08 c) | ID da raiz no `payload` das tarefas de teste (pasta pai); `PASTA_RECEBIDOS_ID` (propriedade do script) |
| G-7 | **Planilha das âncoras de teste**, só a conta de execução e o responsável editam; os demais, nenhum acesso | destino de `AUD.ANCORA.EXPORTAR` (DP-09) | `PLANILHA_ANCORAS_ID` (propriedade do script) |
| G-8 | **Destino de e-mail de teste**: uma ou duas caixas institucionais de teste que o responsável lê | recibos `GMAIL.MENSAGEM.ENVIAR` sem atingir pessoa real; fora da produção o adaptador só envia para esta lista | `DESTINOS_PERMITIDOS` (propriedade do script) |
| G-9 | **Contas de teste para o login**: uma de servidor (equipe), uma de aluno, uma conta de setor, e uma conta de outro domínio ou pessoal para a recusa | cenários da seção 3 | as pessoas fictícias correspondentes são cadastradas no passo 2.4 |
| G-10 | **Modelo de documento de teste** (Google Docs com campos `{{NOME}}`, nomes de letras sem acento, algarismos ou `_`; todos são obrigatórios) na pasta raiz | `DOCS.DOCUMENTO.GERAR` | `modelo` da tarefa de teste |

Propriedades do script (Configurações do projeto > Propriedades do script), todas da homologação: `WORKER_URL`, `CLIENTE` (`ADAPTADOR_WORKSPACE`), `AMBIENTE` (`homologacao`), `PLANILHA_ANCORAS_ID`, `PASTA_RECEBIDOS_ID`, `DESTINOS_PERMITIDOS`. O Web App do envio direto (G-4) é implantado "Executar como: eu" (a conta de execução) e "Quem tem acesso: qualquer pessoa do domínio".

### 1.2 Cloudflare (responsável, pelo canal de configuração do Worker; D-040)

O D1 de homologação e as migrations 0001 a 0008 seguem o [P2.md](P2.md), seção 8. Depois:

| Segredo | Valor (fora do Git) | Conferido por |
|---|---|---|
| `GOOGLE_CLIENTES` | ID do cliente G-3 (lista separada por vírgulas, se houver mais de um) | `google.mjs`, público do login |
| `DOMINIOS_PERMITIDOS` | domínios hospedados (`hd`) das contas de servidor e de aluno; conferir o `hd` real de cada tipo de conta no passo 3.1 | `google.mjs`, domínio do login |
| `ORIGENS` | `https://<origem da equipe>=EQUIPE,https://<origem do aluno>=ALUNO` | `sessao.mjs`, origem, portal e CORS |
| `ADAPTADOR_AUDIENCIAS` | o `aud` que o token do Apps Script traz de fato, lido no log de `diagnosticoIdentidade` (passo 2.6); não presumir que é o G-3 nem outro cliente do projeto | `google.mjs`, público do adaptador |
| `IMPRESSAO_CHAVE` | chave aleatória de 32 bytes, só da homologação (já prevista no P2) | `impressao.mjs` |

**Públicos diferentes (P3-NB-03).** `GOOGLE_CLIENTES` é o público do login dos portais (o cliente "Aplicativo da Web" G-3, o da página `login_ensaio.html`); `ADAPTADOR_AUDIENCIAS` é o público do `ScriptApp.getIdentityToken()`, o cliente OAuth que o Apps Script usa no projeto G-1. São clientes diferentes. Se o mesmo valor estiver nas duas listas, o Worker recusa as duas entradas com 500 `CONFIGURACAO_INVALIDA` (teste `p3_ensaio_homologacao`), para que um token do portal não sirva ao adaptador nem o contrário.

Cada um entra por `wrangler secret put <NOME> --env homologacao --config <configuração gerada no passo 2.0>`, digitado pelo responsável. O teste de arquitetura `P3 configuração` confere que nenhum deles está em `vars`. Os prazos (`SESSAO_EQUIPE_MINUTOS` 480, `SESSAO_ALUNO_MINUTOS` 720, `SESSAO_ULTIMO_USO_MINUTOS` 5, `BILHETE_MINUTOS` 10, `BILHETE_TRANSFERENCIA_SEGUNDOS` 120) ficam em `vars`, com os valores propostos, até a decisão do responsável (seção 5).

## 2. Passos remotos, em ordem

0. **Configuração com o alvo e o endereço (P3-NB-03).** A configuração do repositório não publica nada: `workers_dev: false`, sem rota e com o `database_id` fictício. O responsável gera, fora do repositório, a configuração da homologação a partir da prova do `criar_d1.mjs` (conta esperada, nome `gradip-homologacao` e o UUID devolvido pelo Wrangler, como no P2) e do endereço escolhido:

   ```bash
   node docs/banco/homologacao/p3_configuracao.mjs --prova <pasta da prova do criar_d1> --saida <fora do repo>/wrangler.homologacao.jsonc --subdominio <subdomínio workers.dev da conta>
   # ou, com domínio próprio: --dominio <host do Worker>
   ```

   O programa recusa UUID fictício, outro nome de banco, os dois alvos juntos ou nenhum, e saída dentro do repositório. Imprime o `WORKER_URL` (propriedade do script do adaptador) e o comando de conferência local, `wrangler deploy --env homologacao --config <gerada> --dry-run --outdir <pasta temporária>`, que não envia nada e deve listar `env.BANCO (gradip-homologacao)`. Todos os comandos remotos abaixo usam `--config <gerada>`.
1. **Preflight da 0042 (P3-NB-02)**, antes de qualquer migration, com o adaptador do P2 (se houver) parado:

   ```bash
   wrangler d1 execute BANCO --env homologacao --remote --config <gerada> --json --command "$(node docs/banco/homologacao/p3_preflight.mjs --consulta)" > <saídas>/preflight.json
   node docs/banco/homologacao/p3_preflight.mjs --resultado <saídas>/preflight.json
   ```

   O programa lê a saída como o R-05 (`migracoes.mjs`): um envelope só, com `success: true`, e uma linha só, com exatamente os campos da consulta, nos tipos certos e coerentes entre si (total igual a vigentes mais vencidas, e-mails dentro do total, `ultima_reserva_ate` presente só com tarefa EM_EXECUCAO e do lado certo de `agora`). Saída 2 (`RECUSADO`, com o `motivo`): a leitura não vale; não aplicar nada nem rodar o tratamento, repetir a consulta e conferir a saída do Wrangler (arquivo vazio ou ausente, erro do Wrangler, `success` ausente ou falso, mais de um envelope ou linha, campo ausente, a mais ou de outro tipo, contagens ou instantes incoerentes). Saída 0 (`OK` ou `JA_APLICADA`): seguir. Saída 3 (`PARADA`): há reserva vigente; esperar passar `ultima_reserva_ate` e rodar de novo, sem encurtar reserva nem apagar tentativa. Saída 4 (`TRATAR`): só reservas vencidas; rodar `wrangler d1 execute BANCO --env homologacao --remote --config <gerada> --file docs/banco/homologacao/p3_reservas_antigas.sql` e o preflight de novo, que deve dar `OK`. O tratamento leva cada tarefa ao estado que a reserva seguinte do P3 daria a ela (tentativa aberta fecha como `RESERVA_VENCIDA`; e-mail vira `ENVIO_INCERTO`, sem reenvio; abaixo do limite, PENDENTE), grava `AUD.MANUTENCAO.REGISTRAR` com uma linha de `aud_alteracoes` por estado mudado, e recusa (nada muda) com reserva vigente, com a 0042 já registrada ou se já rodou.
2. **Aplicar 0041 a 0045** no D1 de homologação, com o alvo reconfirmado como no P2: `wrangler d1 migrations apply BANCO --env homologacao --remote --config <gerada>`. A segunda aplicação deve responder "No migrations to apply". Guardar a saída.
3. **Conferir o catálogo** pela leitura do esquema (`node docs/banco/homologacao/ler_esquema.mjs --remoto <saídas>`): os dois registros com as 13 migrations e os checksums dos arquivos.
4. **Publicar o Worker de homologação** (`wrangler deploy --env homologacao --config <gerada>`) com os segredos da seção 1.2. Os dois gatilhos (`*/5 * * * *` e `15 9 * * *`, que é 06:15 em São Paulo) entram com a publicação. O `WORKER_URL` é o do passo 2.0.
5. **Pessoas de teste.** Pelo procedimento de manutenção direta (GOVERNANCA.md, seção 6), com `AUD.MANUTENCAO.REGISTRAR`: as pessoas fictícias das contas G-9 com os e-mails delas em `pes_emails` (é o que vincula o primeiro login, ACE-R07), uma unidade de teste e as primeiras atribuições `ace.ADMINISTRADOR` e `int.ADMINISTRADOR` do responsável. As demais atribuições saem pela API, com o cliente de ensaio (abaixo), por `ACE.ATRIBUICAO.CONCEDER`.
6. **Cliente do adaptador.** Receita `docs/banco/homologacao/receitas/p3_cliente_adaptador.json` (`INT.CLIENTE.SALVAR` com `ADAPTADOR_WORKSPACE` e o e-mail da conta G-5 em `conta_execucao`). Até isso, toda reserva e conclusão é NEGADA (falha fechada da 0042).
7. **Adaptador.** No projeto G-4, executar `diagnosticoIdentidade` uma vez à mão (autoriza os escopos com a conta G-5 e mostra no log o `aud`, o emissor, a validade e se o e-mail é verificado, sem o token nem o e-mail): o `aud` é o valor de `ADAPTADOR_AUDIENCIAS`, que deve ser diferente de `GOOGLE_CLIENTES`. Depois, `cicloDoAdaptador` à mão e o gatilho de tempo com o intervalo a medir (seção 4).

### 2.1 Cliente de ensaio (P3-NB-03)

Os cenários de login, autorização e operação são exercidos pela API, sem as telas do protótipo, com `docs/banco/homologacao/cliente_ensaio.mjs`:

1. Servir `docs/banco/homologacao/login_ensaio.html` na origem de teste de cada portal (a que está em `ORIGENS` e nas origens autorizadas do G-3) e abrir com `?cliente=<ID do G-3>`. A página mostra o token de identidade da conta de teste e nada guarda nem envia.
2. Montar, fora do Git, o arquivo de credenciais (`{"gestor": {"origem": "https://<origem da equipe>", "token": "<token>"}, …}`) e o de valores (`{"PESSOA_SERVIDOR": "<uuid>", "CONTA_EXECUCAO": "<e-mail>"}`). O token vale cerca de 1 h.
3. `node docs/banco/homologacao/cliente_ensaio.mjs --base <WORKER_URL> --receita docs/banco/homologacao/receitas/<receita>.json --credenciais <arquivo> --valores <arquivo> --relatorio <saídas>/<receita>.json`. O cliente manda a origem do portal, `X-Gradip-Requisicao` e o cookie da sessão, como a página; o relatório tem só status, resposta, motivo e o esperado de cada passo, sem token nem cookie. Sai com 0 se todos os passos deram o esperado.
4. Apagar os arquivos de credenciais e valores no fim.

As receitas `p3_acesso.json` (H-20, H-21, H-10) e `p3_cliente_adaptador.json` (passo 6) passam no local contra a API com o Google fictício (`p3_ensaio_homologacao`). Os demais cenários da seção 3 seguem o mesmo formato (`entrar`, `operacao`, `sair`, `esperar`; `{{uuid:rótulo}}` e `{{agora+60}}` nos dados).

## 3. Cenários com identidade Google de teste

Para cada linha: o esperado, a saída obtida (status, `resposta`, `motivo`), o evento ou a linha de `ace_entradas_recusadas` lida no D1 remoto, e aprovado ou pendente. Os mesmos cenários passam na suíte local com o Google fictício ([P3.md](P3.md), seção 3).

### 3.1 Login e sessão

| # | Cenário | Esperado |
|---|---|---|
| H-01 | conta de servidor do domínio, e-mail em `pes_emails` | 200; cookie `__Host-gradip_sessao` com HttpOnly, Secure, SameSite=Strict; `vinculacao` AUTOMATICA; `ace_sessoes.token_hash` com 64 hexadecimais e nenhum token no banco nem no log |
| H-02 | conta do domínio sem e-mail cadastrado | 200; `vinculacao` PENDENTE; só operações CONTA_INSTITUCIONAL |
| H-03 | conta de aluno: anotar o `hd` real | 200 se o domínio do aluno está em `DOMINIOS_PERMITIDOS`; registrar o valor do `hd` para a configuração da produção |
| H-04 | conta de fora do domínio (ou pessoal) | o cliente interno já recusa no Google; se chegar ao Worker, 401 `DOMINIO_NAO_PERMITIDO` e uma linha em `ace_entradas_recusadas` |
| H-05 | token emitido para outro cliente (um segundo cliente OAuth de teste no G-1) | 401 `CLIENTE_INCORRETO`, linha em `ace_entradas_recusadas`, sem conta nem sessão |
| H-06 | token vencido (guardado da página por mais de 1 h) | 401 `TOKEN_EXPIRADO` |
| H-07 | token alterado à mão (um byte da assinatura) | 401 `ASSINATURA_INVALIDA`; nada no banco |
| H-08 | requisição de outra origem, sem `X-Gradip-Requisicao` ou com `text/plain` | 403 `ORIGEM_NAO_PERMITIDA`, `CABECALHO_AUSENTE`, `TIPO_DE_CONTEUDO` |
| H-09 | cookie da equipe apresentado no portal do aluno | 403 `PORTAL_DIVERGENTE` |
| H-10 | saída | 200; cookie apagado; o cookie antigo dá NEGADO `SESSAO_INVALIDA`, com evento |
| H-11 | sessão expirada: `SESSAO_EQUIPE_MINUTOS` = 5 só para o ensaio | depois de 5 min, NEGADO `SESSAO_INVALIDA`; a rotina de 5 em 5 min encerra com EXPIRACAO; voltar a 480 depois |
| H-12 | conta bloqueada (`ACE.IDENTIDADE.BLOQUEAR`) | sessões encerradas; novo login NEGADO `CONTA_BLOQUEADA`, com evento |
| H-13 | custo de `ultimo_uso_em` | uma escrita por sessão a cada 5 min no máximo; anotar linhas escritas por hora de uso |

### 3.2 Autorização

| # | Cenário | Esperado |
|---|---|---|
| H-20 | perfil sem a operação | 403 NEGADO `PERFIL_SEM_OPERACAO`; evento `ACE.ACESSO.NEGAR` |
| H-21 | atribuição revogada | sessões encerradas pela revogação; com novo login, NEGADO; evento |
| H-22 | atribuição com `fim_em` passado | NEGADO `ATRIBUICAO_FORA_DA_VIGENCIA` |
| H-23 | escopo: conta de setor abre a ficha de pessoa sem vínculo na unidade | NEGADO `FORA_DO_ESCOPO` |
| H-24 | **DP-02**: conta de setor com atribuição `ins.ADMINISTRADOR` dada por engano tenta `INS.HABILITACAO.SALVAR` | NEGADO `CONTA_DE_SETOR`, com evento; nada muda; a leitura no escopo continua |
| H-25 | **C12**: com a página aberta e a checagem prévia feita, o responsável revoga a atribuição pela segunda conta; a primeira envia a alteração | NEGADO no batch (`ATRIBUICAO_REVOGADA`), o instante do evento é o do banco; nada do negócio muda |
| H-26 | **C13**: atribuição com `fim_em` um minuto à frente; enviar a alteração depois desse minuto, com a página carregada antes | NEGADO `ATRIBUICAO_FORA_DA_VIGENCIA`, com o instante da decisão depois de `fim_em` |

O H-25 e o H-26 dependem do tempo entre a tela e o envio; anotar os horários da checagem prévia (resposta da página) e do evento.

### 3.3 Fila, adaptador e auditoria

| # | Cenário | Esperado |
|---|---|---|
| H-30 | token do adaptador com outro público (script ligado a outro projeto) ou de outra conta (ciclo executado por uma segunda conta) | 401 `CLIENTE_INCORRETO`, ou NEGADO `CLIENTE_NAO_AUTORIZADO` com evento |
| H-31 | uma tarefa de teste de cada tipo de `int_tipos_tarefa`: `DRIVE.PASTA.CRIAR`, `DRIVE.ARQUIVO.ENVIAR`, `DRIVE.ARQUIVO.MOVER`, `DOCS.DOCUMENTO.GERAR`, `GMAIL.MENSAGEM.ENVIAR`, `AUD.ANCORA.EXPORTAR` e `DRIVE.CONFERENCIA.EXECUTAR` | SUCESSO; o efeito no Drive, no Gmail ou na planilha; o retorno no módulo dono |
| H-32 | conclusão perdida: com uma tarefa de cada tipo na fila, executar `ensaioConclusaoPerdida` no editor (reserva e executa sem concluir) e, depois do fim da reserva, deixar o gatilho rodar | a tentativa vencida fecha como `RESERVA_VENCIDA`; a nova acha o efeito pelo id da tarefa: um objeto só no Drive e uma linha só na planilha; o e-mail fica `ENVIO_INCERTO` e não sai de novo |
| H-33 | **INT-R05**: a equipe confere a caixa de teste e decide (`INT.TAREFA.REPROCESSAR` com `confirmar_reenvio: true`) | só então um segundo envio, para o destino de teste; sem a confirmação, `REENVIO_NAO_CONFIRMADO` |
| H-34 | destino fora de `DESTINOS_PERMITIDOS` | a tarefa falha sem envio (`DESTINO_NAO_PERMITIDO`) |
| H-35 | **DP-09**: duas rotinas diárias seguidas (ou o gatilho de 06:15 e uma execução à mão) | uma linha só na planilha G-7 por seq; a segunda exportação acha a mesma âncora |
| H-36 | âncora divergente: editar à mão o hash da última linha da planilha e rodar a exportação de novo | `ANCORA_DIVERGENTE`, sem sobrescrever |
| H-37 | âncora que o banco restaurado não alcança: com a Time Travel do D1 de homologação, restaurar a um ponto anterior à última âncora (só com a autorização da D-040) e rodar a conferência | `INALCANCADA` para a âncora nova; a anterior confere |
| H-38 | **DP-10**: abrir telas e fazer uma busca no portal da equipe | `aud_navegacao` só com módulo, código e sessão; a busca com a forma e a contagem, sem o termo; a abertura da ficha em `aud_eventos` |
| H-39 | expurgo da navegação | só depois de 30 dias da recepção; anotar a data da primeira linha e conferir no 31º dia, ou encerrar como pendente |
| H-40 | reconciliação diária | um `INT.RECONCILIACAO.EXECUTAR` e uma tarefa `DRIVE.CONFERENCIA.EXECUTAR` por dia; divergências sem repetição |

### 3.4 Correções do mandato 10

| # | Cenário | Esperado |
|---|---|---|
| H-41 | **P3-B-01**: tarefa `DOCS.DOCUMENTO.GERAR` com o modelo G-10 e todos os campos; interromper a execução no editor depois da cópia e deixar o gatilho repetir | a cópia fica com `gradipEstado = COPIA` e a tarefa não conclui; a repetição completa a mesma cópia, sem marcadores `{{campo}}`, marca PRONTO e só então conclui; uma cópia só na pasta |
| H-42 | **P3-B-02**: envio direto com a resposta perdida (fechar a aba logo depois de enviar) e nova tentativa da página com o mesmo bilhete | `TRANSFERENCIA_EM_CURSO` até 120 s; depois, conclusão com um arquivo só na pasta de recebidos e o documento NO_DRIVE; repetição depois da conclusão: `ja_concluido` |
| H-43 | **P3-B-02**: bilhete vencido sem conclusão | `BILHETE_VENCIDO`; na rotina diária, documento FALHA_TRANSFERENCIA e divergência `TRANSFERENCIA_NAO_CONCLUIDA` |
| H-44 | **P3-B-04**: mensagem de teste com PARA, CC e CCO (os três em `DESTINOS_PERMITIDOS`) | na caixa de PARA, o CC visível e o CCO ausente dos cabeçalhos; na caixa do CCO, a mensagem; CCO fora da lista: `DESTINO_NAO_PERMITIDO` sem envio |
| H-45 | **P3-B-03**: com mais de 100 itens NO_DRIVE no banco de teste, duas rotinas diárias | a segunda página começa depois do último item da primeira (`payload.cobertura`); o ciclo fecha e recomeça |
| H-46 | **P3-NB-01**: PDF, PNG e JPEG fictícios pelo envio direto | os três aceitos pelo `Utilities.base64Decode` real (Byte[] com sinal); um HTML com nome `.pdf` recusado com `FORMATO_NAO_ACEITO`; anotar o resultado sem conteúdo pessoal |
| H-47 | **P3-B-01, mandato 11**: tarefa `DOCS.DOCUMENTO.GERAR` com o modelo G-10 e `campos` sem um dos marcadores do modelo (e outra com `campos` vazio) | FALHA_DEFINITIVA `CAMPOS_AUSENTES` com os nomes que faltam; uma cópia só, com `gradipEstado = COPIA` e o texto do modelo intacto (nenhuma troca); nenhuma marca PRONTO; o `getText()` real lê os marcadores como o simulador |

## 4. Ensaios que só a conta Google de teste responde

| # | Pergunta | Como medir | Decide |
|---|---|---|---|
| E-1 | Intervalo do gatilho do adaptador | 1, 5 e 10 min durante um dia; tempo de execução por ciclo e por tarefa no painel de execuções | o intervalo de produção e o `LIMITE_RESERVA` |
| E-2 | Cotas do Apps Script (e-mails por dia, tempo de execução, chamadas de URL) | contadores do painel e a mensagem do erro de cota, que o adaptador mapeia para `COTA_EXCEDIDA` | INTEGRACOES, seção 9 |
| E-3 | Arquivo movido à mão | mover para fora da pasta e para a lixeira um arquivo criado pela fila; rodar a conferência | `FORA_DO_LUGAR` e `LIXEIRA` como divergências da reconciliação |
| E-4 | **DP-08 (c)** envio direto | a página de teste manda um PDF fictício de 1, 5 e 20 MB ao Web App com o bilhete (`text/plain`, sem preflight); anotar CORS, o limite de tamanho do `doPost`, o tempo e o SHA-256 conferido | a DP-08 |
| E-5 | `noReply` no recibo (INT-R02) | o caminho `createDraft` + `send` (atual) não tem `noReply`; comparar com `MailApp`/`GmailApp.sendEmail` com `noReply: true` para uma conta do Workspace | se o recibo troca de caminho; o id da mensagem fica sem devolução no `sendEmail` |
| E-6 | **HMAC** no lugar do token de identidade (alternativa do ADR-B006) | só se o E-1 mostrar latência ou falha relevante do `getIdentityToken` ou do JWKS: medir a latência da conferência do token e a taxa de recusas `CHAVES_INDISPONIVEIS` em um dia | manter o token (recomendado) ou ensaiar HMAC com segredo pelo canal de configuração |
| E-7 | Tempo de CPU do Worker por rotina (RI-17) | `wrangler tail` na rotina de 5 min e na diária; conferência do RS256 no login | Free ou Paid (DP-16) |

## 5. Decisões para o responsável

| Item | Proposta | Base |
|---|---|---|
| Prazo da sessão da equipe | 8 h (480 min), absoluto | uma jornada; limita a conta desativada no Google e não bloqueada na plataforma |
| Prazo da sessão do aluno | 12 h (720 min), absoluto | o aluno usa pouco e de vários lugares; nenhuma operação dele é de equipe |
| Gravação do último uso | no máximo a cada 5 min, sem prolongar a sessão | custo de escrita (H-13) |
| Bilhete do envio direto | 10 min, um documento, até 5 transferências | o tempo do envio de um arquivo grande (E-4) |
| Transferência do bilhete | 120 s (de 30 a 600) | o tempo de uma gravação no Drive; a retomada espera esse prazo (H-42) |
| Intervalo do adaptador | a medir (E-1) | cotas |
| HMAC | não adotar agora | E-6 |

## 6. Matriz de resultados (a preencher)

| # | Data e hora (São Paulo) | Esperado | Obtido | Evidência (arquivo em `p3-homologacao/saidas/`) | Aprovado ou pendente |
|---|---|---|---|---|---|
| H-01 | | | | | |
| … | | | | | |

As saídas vão para `docs/banco/ensaios/p3-homologacao/saidas/`, sem e-mail, ID de pasta, ID de cliente nem token: o responsável troca cada valor real por um rótulo (`<conta-servidor>`, `<pasta-raiz>`) antes do commit.
