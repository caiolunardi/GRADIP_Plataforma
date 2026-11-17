# Pacote P3 do banco: roteiro de homologação (identidade Google de teste)

> **Estado: ROTEIRO, 17/11/2026 (mandato 09; D-045).** Nada deste roteiro foi executado. A parte local do P3 está em [P3.md](P3.md). Cada passo remoto é do responsável, depois da revisão independente do PR e da autorização operacional (D-040): quem roda o Wrangler no banco remoto e quem cria cliente OAuth, projeto, pastas e planilha no Google é ele. O Claude prepara, confere a saída e não toca na conta da Cloudflare nem na do Google. Nenhum valor real (ID de cliente, domínio, endereço, ID de pasta ou planilha, e-mail) entra no Git: tudo vai pela configuração do Worker e pelas propriedades do script.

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
| G-10 | **Modelo de documento de teste** (Google Docs com campos `{{campo}}`) na pasta raiz | `DOCS.DOCUMENTO.GERAR` | `modelo` da tarefa de teste |

Propriedades do script (Configurações do projeto > Propriedades do script), todas da homologação: `WORKER_URL`, `CLIENTE` (`ADAPTADOR_WORKSPACE`), `AMBIENTE` (`homologacao`), `PLANILHA_ANCORAS_ID`, `PASTA_RECEBIDOS_ID`, `DESTINOS_PERMITIDOS`. O Web App do envio direto (G-4) é implantado "Executar como: eu" (a conta de execução) e "Quem tem acesso: qualquer pessoa do domínio".

### 1.2 Cloudflare (responsável, pelo canal de configuração do Worker; D-040)

O D1 de homologação e as migrations 0001 a 0008 seguem o [P2.md](P2.md), seção 8. Depois:

| Segredo | Valor (fora do Git) | Conferido por |
|---|---|---|
| `GOOGLE_CLIENTES` | ID do cliente G-3 (lista separada por vírgulas, se houver mais de um) | `google.mjs`, público do login |
| `DOMINIOS_PERMITIDOS` | domínios hospedados (`hd`) das contas de servidor e de aluno; conferir o `hd` real de cada tipo de conta no passo 3.1 | `google.mjs`, domínio do login |
| `ORIGENS` | `https://<origem da equipe>=EQUIPE,https://<origem do aluno>=ALUNO` | `sessao.mjs`, origem, portal e CORS |
| `ADAPTADOR_AUDIENCIAS` | ID do cliente OAuth do projeto G-1 (o público do token do Apps Script) | `google.mjs`, público do adaptador |
| `IMPRESSAO_CHAVE` | chave aleatória de 32 bytes, só da homologação (já prevista no P2) | `impressao.mjs` |

Cada um entra por `wrangler secret put <NOME> --env homologacao --config wrangler.banco.jsonc`, digitado pelo responsável. O teste de arquitetura `P3 configuração` confere que nenhum deles está em `vars`. Os prazos (`SESSAO_EQUIPE_MINUTOS` 480, `SESSAO_ALUNO_MINUTOS` 720, `SESSAO_ULTIMO_USO_MINUTOS` 5, `BILHETE_MINUTOS` 10) ficam em `vars`, com os valores propostos, até a decisão do responsável (seção 5).

## 2. Passos remotos, em ordem

1. **Aplicar 0041 a 0044** no D1 de homologação, com o alvo reconfirmado como no P2: `wrangler d1 migrations apply BANCO --env homologacao --remote --config wrangler.banco.jsonc`. A segunda aplicação deve responder "No migrations to apply". Guardar a saída.
2. **Conferir o catálogo** pela leitura do esquema (`node docs/banco/homologacao/ler_esquema.mjs --remoto <saídas>`): os dois registros com as 12 migrations e os checksums dos arquivos.
3. **Publicar o Worker de homologação** (`wrangler deploy --env homologacao --config wrangler.banco.jsonc`) com os segredos da seção 1.2. Os dois gatilhos (`*/5 * * * *` e `15 9 * * *`, que é 06:15 em São Paulo) entram com a publicação.
4. **Pessoas de teste.** Pelo procedimento de manutenção direta (GOVERNANCA.md, seção 6), com `AUD.MANUTENCAO.REGISTRAR`: as pessoas fictícias das contas G-9 com os e-mails delas em `pes_emails` (é o que vincula o primeiro login, ACE-R07), uma unidade de teste e a primeira atribuição `ace.ADMINISTRADOR` do responsável. As demais atribuições saem da tela, por `ACE.ATRIBUICAO.CONCEDER`.
5. **Cliente do adaptador.** `INT.CLIENTE.SALVAR` com `ADAPTADOR_WORKSPACE` e o e-mail da conta G-5 em `conta_execucao`. Até isso, toda reserva e conclusão é NEGADA (falha fechada da 0042).
6. **Adaptador.** No projeto G-4, executar `cicloDoAdaptador` uma vez à mão (autoriza os escopos com a conta G-5) e criar o gatilho de tempo com o intervalo a medir (seção 4).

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
| Bilhete do envio direto | 10 min, uso único | o tempo do envio de um arquivo grande (E-4) |
| Intervalo do adaptador | a medir (E-1) | cotas |
| HMAC | não adotar agora | E-6 |

## 6. Matriz de resultados (a preencher)

| # | Data e hora (São Paulo) | Esperado | Obtido | Evidência (arquivo em `p3-homologacao/saidas/`) | Aprovado ou pendente |
|---|---|---|---|---|---|
| H-01 | | | | | |
| … | | | | | |

As saídas vão para `docs/banco/ensaios/p3-homologacao/saidas/`, sem e-mail, ID de pasta, ID de cliente nem token: o responsável troca cada valor real por um rótulo (`<conta-servidor>`, `<pasta-raiz>`) antes do commit.
