# Pacote P3 do banco: roteiro de homologação (identidade Google de teste)

> **Estado: ROTEIRO, 22/11/2026 (mandatos 09 a 12; D-045 a D-048).** O mandato 12 (rodada 073) acrescentou a rota das contas Gmail admitidas (D-048): seção 0, G-2, G-9, seção 1.2, passos 2, 3 e 5 e os cenários H-04a a H-04h e H-48 a H-50. Pelo informado na rodada 068, as 13 migrations 0001 a 0008 e 0041 a 0045 já estão aplicadas em `gradip-homologacao`; nenhum outro passo deste roteiro foi executado. O mandato 10 (rodada 058) acrescentou o preflight da 0042 (P3-NB-02), a configuração gerada com o alvo e o endereço do Worker, o cliente de ensaio com receitas e a página de login (P3-NB-03), e os cenários H-41 a H-46 das correções; a preparação foi validada no local (`p3_transicao_0042` e `p3_ensaio_homologacao`). O mandato 11 (rodada 060) fez o preflight recusar, com a saída 2, toda leitura inválida (passo 1) e acrescentou o H-47 (marcador do modelo sem valor). A parte local do P3 está em [P3.md](P3.md). Cada passo remoto é do responsável, depois da revisão independente do PR e da autorização operacional (D-040): quem roda o Wrangler no banco remoto e quem cria cliente OAuth, projeto, pastas e planilha no Google é ele. O Claude prepara, confere a saída e não toca na conta da Cloudflare nem na do Google. Nenhum valor real (ID de cliente, domínio, endereço, ID de pasta ou planilha, e-mail) entra no Git: tudo vai pela configuração do Worker e pelas propriedades do script.

## 0. Mandato 12: o que muda em relação ao preparo fixado em `2a904de`

O preparo da homologação das rodadas 063 a 068 usou o código de `2a904de`, que só aceita contas Workspace com `hd` permitido: com ele, nenhum Gmail entra, admitido ou não. A rota do Gmail está nos commits do mandato 12, ainda sem reauditoria. Por isso:

- **Não publicar `2a904de` para testar Gmail.** O H-04a a H-04h só fazem sentido com o código do mandato 12, depois da reauditoria independente e da autorização operacional (D-040).
- **O que já foi feito continua valendo.** As 13 migrations aplicadas não mudam (os arquivos são iguais, byte a byte, aos de `2a904de`, prova 9), e o preflight da 0042 responde `JA_APLICADA`.
- **O que muda, depois da reauditoria** (em ordem): aplicar só a `0046` (passo 2); conferir o catálogo com 14 migrations (passo 3); publicar o Worker com `CONTAS_GMAIL = "ADMITIDAS"` em `vars` (já na configuração do repositório para `env.homologacao`, seção 1.2); a admissão inicial do responsável pela manutenção gerada por `p3_admissao_inicial.mjs` (passo 5, no lugar do vínculo por `pes_emails`); as receitas `p3_gmail.json` e `p3_gmail_recusas.json` (seção 3.1).
- **Os cinco segredos bastam.** Nenhum segredo novo: `CONTAS_GMAIL` é política, não segredo, e fica em `vars`. `DOMINIOS_PERMITIDOS` continua com os domínios Workspace aceitos (o H-04h usa um domínio de fora); com a lista vazia, só a rota do Gmail fica aberta. `gmail.com` nunca entra em `DOMINIOS_PERMITIDOS`: o Worker recusa essa configuração (500 `CONFIGURACAO_INVALIDA`).
- **Projeto OAuth Externo (D-047).** O tipo Externo e o modo Teste do projeto pessoal só decidem quem consegue obter um token do Google; não abrem o portal. Para os escopos básicos do login (`openid`, `email`, `profile`), a lista de usuários de teste do Google não é barreira (o Google dispensa a lista nesse caso), e o Worker não a lê. A barreira é o Worker: conferência do token, rota de entrada (Workspace permitido ou Gmail admitido em `ace_admissoes`) e autorização por operação no banco. O dono do projeto OAuth não tem nenhuma permissão por ser dono.

## 1. O que precisa existir antes

### 1.1 Google Workspace e Google Cloud (responsável, com a conta institucional)

| # | Item | Para quê | Onde o valor vai |
|---|---|---|---|
| G-1 | **Projeto do Google Cloud de teste**, padrão (não o projeto automático do Apps Script), na organização do Workspace | dono do cliente OAuth e do projeto Apps Script de teste | — |
| G-2 | **Tela de consentimento OAuth.** Pela D-047, o cliente do login fica num projeto pessoal, público **Externo**, em Teste, só com `openid`, `email` e `profile` | o Externo deixa qualquer conta Google obter o token; quem entra é decidido pelo Worker (seção 0). O tipo Interno deixaria fora as contas Gmail da D-048 | — |
| G-3 | **Cliente OAuth "Aplicativo da Web"** no projeto G-1, com as duas origens de teste dos portais (equipe e aluno) em "Origens JavaScript autorizadas" | o botão "Fazer login com o Google" da página obtém o token de identidade com este público | `GOOGLE_CLIENTES` (segredo do Worker) |
| G-4 | **Projeto Apps Script de teste** com o nome `GRADIP · Adaptador do banco · HOMOLOGAÇÃO`, ligado ao projeto G-1 (Configurações do projeto > Projeto do Google Cloud), com os três arquivos de `adaptador/apps-script/` | o adaptador; `ScriptApp.getIdentityToken()` sai com o público do cliente OAuth do projeto G-1 | ID do cliente em `ADAPTADOR_AUDIENCIAS` (segredo do Worker); o ID do script fica fora do repo |
| G-5 | **Conta de execução** do adaptador: uma conta institucional de teste, que é quem autoriza os escopos do `appsscript.json` e cria o gatilho | identidade do adaptador; o Worker exige que o e-mail do token seja o de `int_clientes.conta_execucao` | `INT.CLIENTE.SALVAR` (passo 2.5) |
| G-6 | **Pasta raiz de teste** no Drive (de preferência num drive compartilhado de teste) e, dentro dela, a **pasta de recebidos** do envio direto | pastas e documentos criados pela fila; arquivo recebido da página (DP-08 c) | ID da raiz no `payload` das tarefas de teste (pasta pai); `PASTA_RECEBIDOS_ID` (propriedade do script) |
| G-7 | **Planilha das âncoras de teste**, só a conta de execução e o responsável editam; os demais, nenhum acesso | destino de `AUD.ANCORA.EXPORTAR` (DP-09) | `PLANILHA_ANCORAS_ID` (propriedade do script) |
| G-8 | **Destino de e-mail de teste**: uma ou duas caixas institucionais de teste que o responsável lê | recibos `GMAIL.MENSAGEM.ENVIAR` sem atingir pessoa real; fora da produção o adaptador só envia para esta lista | `DESTINOS_PERMITIDOS` (propriedade do script) |
| G-9 | **Contas de teste para o login**: o Gmail do responsável (admissão inicial, passo 5); uma segunda conta Gmail de teste (admitida e revogada pela receita `p3_gmail.json`); uma conta Gmail sem admissão; e, se houver, uma conta Workspace de servidor, uma de aluno, uma de setor e uma de domínio fora de `DOMINIOS_PERMITIDOS` | cenários da seção 3 | o Gmail do responsável vai só no SQL gerado fora do Git; os outros, só no arquivo de valores do cliente de ensaio |
| G-10 | **Modelo de documento de teste** (Google Docs com campos `{{NOME}}`, nomes de letras sem acento, algarismos ou `_`; todos são obrigatórios) na pasta raiz | `DOCS.DOCUMENTO.GERAR` | `modelo` da tarefa de teste |

Propriedades do script (Configurações do projeto > Propriedades do script), todas da homologação: `WORKER_URL`, `CLIENTE` (`ADAPTADOR_WORKSPACE`), `AMBIENTE` (`homologacao`), `PLANILHA_ANCORAS_ID`, `PASTA_RECEBIDOS_ID`, `DESTINOS_PERMITIDOS`. O Web App do envio direto (G-4) é implantado "Executar como: eu" (a conta de execução) e "Quem tem acesso: qualquer pessoa do domínio".

### 1.2 Cloudflare (responsável, pelo canal de configuração do Worker; D-040)

O D1 de homologação e as migrations 0001 a 0008 seguem o [P2.md](P2.md), seção 8. Depois:

| Segredo | Valor (fora do Git) | Conferido por |
|---|---|---|
| `GOOGLE_CLIENTES` | ID do cliente G-3 (lista separada por vírgulas, se houver mais de um) | `google.mjs`, público do login |
| `DOMINIOS_PERMITIDOS` | domínios hospedados (`hd`) das contas Workspace aceitas (servidor e aluno); conferir o `hd` real de cada tipo de conta no passo 3.1. Nunca `gmail.com` (seção 0) | `google.mjs`, rota Workspace do login |
| `ORIGENS` | `https://<origem da equipe>=EQUIPE,https://<origem do aluno>=ALUNO` | `sessao.mjs`, origem, portal e CORS |
| `ADAPTADOR_AUDIENCIAS` | o `aud` que o token do Apps Script traz de fato, lido no log de `diagnosticoIdentidade` (passo 2.6); não presumir que é o G-3 nem outro cliente do projeto | `google.mjs`, público do adaptador |
| `IMPRESSAO_CHAVE` | chave aleatória de 32 bytes, só da homologação (já prevista no P2) | `impressao.mjs` |

**Públicos diferentes (P3-NB-03).** `GOOGLE_CLIENTES` é o público do login dos portais (o cliente "Aplicativo da Web" G-3, o da página `login_ensaio.html`); `ADAPTADOR_AUDIENCIAS` é o público do `ScriptApp.getIdentityToken()`, o cliente OAuth que o Apps Script usa no projeto G-1. São clientes diferentes. Se o mesmo valor estiver nas duas listas, o Worker recusa as duas entradas com 500 `CONFIGURACAO_INVALIDA` (teste `p3_ensaio_homologacao`), para que um token do portal não sirva ao adaptador nem o contrário.

**Rota do Gmail (mandato 12).** `CONTAS_GMAIL` fica em `vars`, não é segredo: `ADMITIDAS` abre a rota das contas `@gmail.com` admitidas em `ace_admissoes`; ausente ou `RECUSADAS`, ela fica fechada (é o caso do ambiente local padrão); qualquer outro valor recusa todo login com 500 `CONFIGURACAO_INVALIDA`. A configuração do repositório já traz `ADMITIDAS` em `env.homologacao`, e o `p3_configuracao.mjs` a copia.

Cada um entra por `wrangler secret put <NOME> --env homologacao --config <configuração gerada no passo 2.0>`, digitado pelo responsável. O teste de arquitetura `P3 configuração` confere que nenhum deles está em `vars`. Os prazos ficam em `vars`: `SESSAO_EQUIPE_MINUTOS` 480 e `SESSAO_ALUNO_MINUTOS` 720, aprovados (D-046); `SESSAO_ULTIMO_USO_MINUTOS` 5, `BILHETE_MINUTOS` 10 e `BILHETE_TRANSFERENCIA_SEGUNDOS` 120, propostos, até a decisão do responsável (seção 5).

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
2. **Aplicar as migrations pendentes** no D1 de homologação, com o alvo reconfirmado como no P2: `wrangler d1 migrations apply BANCO --env homologacao --remote --config <gerada>`. A segunda aplicação deve responder "No migrations to apply". Guardar a saída. Já feito para 0041 a 0045 (rodada 068). Com o código do mandato 12, depois da reauditoria: `wrangler d1 migrations list BANCO --env homologacao --remote --config <gerada>` deve mostrar só a `0046_ace_admissoes_gmail.sql` pendente; ela só acrescenta (a tabela `ace_admissoes`, duas operações, duas permissões do Gestor de acessos e a descrição nova do login) e não muda nenhuma linha existente (prova 9, `p3_gmail_0046`).
3. **Conferir o catálogo** pela leitura do esquema (`node docs/banco/homologacao/ler_esquema.mjs --remoto <saídas>`): os dois registros com as migrations aplicadas (13, e 14 depois da 0046) e os checksums dos arquivos.
4. **Publicar o Worker de homologação** (`wrangler deploy --env homologacao --config <gerada>`) com os segredos da seção 1.2. Os dois gatilhos (`*/5 * * * *` e `15 9 * * *`, que é 06:15 em São Paulo) entram com a publicação. O `WORKER_URL` é o do passo 2.0.
5. **Admissão inicial do responsável (mandato 12).** A primeira conta com `ace.ADMINISTRADOR` não tem quem a admita pela API. Pelo procedimento de manutenção direta (GOVERNANCA.md, seção 6), o responsável gera fora do repositório o SQL e o aplica uma vez:

   ```bash
   node docs/banco/homologacao/p3_admissao_inicial.mjs --email <gmail do responsável> --nome "<nome>" --saida <fora do repo>/admissao.sql
   wrangler d1 execute BANCO --env homologacao --remote --config <gerada> --file <fora do repo>/admissao.sql
   ```

   O SQL cria a pessoa do responsável (ou usa a de `--pessoa <uuid>`), admite o Gmail dele em `ace_admissoes` sem `admitida_por` (o único caso que a 0046 aceita), dá os perfis `ace.ADMINISTRADOR`, `int.ADMINISTRADOR` e `pes.ADMINISTRADOR` (`--perfis` muda a lista) e grava `AUD.MANUTENCAO.REGISTRAR` com as alterações, o e-mail omitido. O programa recusa e-mail fora da regra da admissão (só `@gmail.com`, em minúsculas, como o Google mostra) e saída dentro do repositório; imprime só os UUIDs. Aplicar de novo é recusado pelo banco sem mudar nada (prova 9). Apagar o arquivo depois. No primeiro login, a conta nasce vinculada (MANUAL) à pessoa da admissão. As outras contas entram pela API: pessoas por `PES.PESSOA.SALVAR`, Gmail por `ACE.ADMISSAO.CONCEDER`, perfis por `ACE.ATRIBUICAO.CONCEDER` (receita `p3_gmail.json`). Conta Workspace vinculada sozinha pelo e-mail institucional (AUTOMATICA) não usa perfil até a equipe confirmar o vínculo por `ACE.IDENTIDADE.VINCULAR` (H-50). Os dados fictícios do P2 (`dados_ficticios.sql`) continuam como antes. Este passo substitui o vínculo por `pes_emails` do preparo de `2a904de`, que com o mandato 12 não daria perfil a ninguém.
6. **Cliente do adaptador.** Receita `docs/banco/homologacao/receitas/p3_cliente_adaptador.json` (`INT.CLIENTE.SALVAR` com `ADAPTADOR_WORKSPACE` e o e-mail da conta G-5 em `conta_execucao`). Até isso, toda reserva e conclusão é NEGADA (falha fechada da 0042).
7. **Adaptador.** No projeto G-4, executar `diagnosticoIdentidade` uma vez à mão (autoriza os escopos com a conta G-5 e mostra no log o `aud`, o emissor, a validade e se o e-mail é verificado, sem o token nem o e-mail): o `aud` é o valor de `ADAPTADOR_AUDIENCIAS`, que deve ser diferente de `GOOGLE_CLIENTES`. Depois, `cicloDoAdaptador` à mão e o gatilho de tempo com o intervalo a medir (seção 4).

### 2.1 Cliente de ensaio (P3-NB-03)

Os cenários de login, autorização e operação são exercidos pela API, sem as telas do protótipo, com `docs/banco/homologacao/cliente_ensaio.mjs`:

1. Servir `docs/banco/homologacao/login_ensaio.html` na origem de teste de cada portal (a que está em `ORIGENS` e nas origens autorizadas do G-3) e abrir com `?cliente=<ID do G-3>`. A página mostra o token de identidade da conta de teste e nada guarda nem envia.
2. Montar, fora do Git, o arquivo de credenciais (`{"gestor": {"origem": "https://<origem da equipe>", "token": "<token>"}, …}`) e o de valores (`{"PESSOA_SERVIDOR": "<uuid>", "CONTA_EXECUCAO": "<e-mail>"}`). O token vale cerca de 1 h.
3. `node docs/banco/homologacao/cliente_ensaio.mjs --base <WORKER_URL> --receita docs/banco/homologacao/receitas/<receita>.json --credenciais <arquivo> --valores <arquivo> --relatorio <saídas>/<receita>.json`. O cliente manda a origem do portal, `X-Gradip-Requisicao` e o cookie da sessão, como a página; o relatório tem só status, resposta, motivo e o esperado de cada passo, sem token nem cookie. Sai com 0 se todos os passos deram o esperado.
4. Apagar os arquivos de credenciais e valores no fim.

As receitas `p3_acesso.json` (H-20, H-21, H-10), `p3_cliente_adaptador.json` (passo 6), `p3_gmail.json` (H-04a a H-04f) e `p3_gmail_recusas.json` (H-04g, H-04h) passam no local contra a API com o Google fictício (`p3_ensaio_homologacao` e `p3_gmail`, com a admissão inicial gerada). Na `p3_gmail.json`, o valor `GMAIL_TESTE` é o e-mail da segunda conta Gmail, só no arquivo de valores; o relatório não tem e-mail, token nem cookie. Os demais cenários da seção 3 seguem o mesmo formato (`entrar`, `operacao`, `sair`, `esperar`; `{{uuid:rótulo}}` e `{{agora+60}}` nos dados).

## 3. Cenários com identidade Google de teste

Para cada linha: o esperado, a saída obtida (status, `resposta`, `motivo`), o evento ou a linha de `ace_entradas_recusadas` lida no D1 remoto, e aprovado ou pendente. Os mesmos cenários passam na suíte local com o Google fictício ([P3.md](P3.md), seção 3).

### 3.1 Login e sessão

| # | Cenário | Esperado |
|---|---|---|
| H-01 | conta de servidor do domínio, e-mail em `pes_emails` | 200; cookie `__Host-gradip_sessao` com HttpOnly, Secure, SameSite=Strict; `vinculacao` AUTOMATICA (só as operações da própria conta até a confirmação, H-50); `ace_sessoes.token_hash` com 64 hexadecimais e nenhum token no banco nem no log |
| H-02 | conta do domínio sem e-mail cadastrado | 200; `vinculacao` PENDENTE; só operações CONTA_INSTITUCIONAL |
| H-03 | conta de aluno: anotar o `hd` real | 200 se o domínio do aluno está em `DOMINIOS_PERMITIDOS`; registrar o valor do `hd` para a configuração da produção |
| H-04a | Gmail sem admissão (receita `p3_gmail.json`) | 403 NEGADO `CONTA_NAO_ADMITIDA`; nenhuma conta, sessão ou evento; uma linha em `ace_entradas_recusadas` com `DOMINIO_NAO_PERMITIDO` e o domínio vazio |
| H-04b | o responsável cria a pessoa fictícia e admite o Gmail de teste (`ACE.ADMISSAO.CONCEDER`) | SUCESSO; `ace_admissoes` com `identidade_id` NULL; na trilha, o e-mail omitido |
| H-04c | primeiro login do Gmail admitido, sem `hd` | 200, `vinculacao` MANUAL; a conta com a pessoa da admissão e `dominio_hospedado` NULL; a admissão com `identidade_id` da conta e `consumida_em` |
| H-04d | o Gmail admitido, sem perfil e depois com `pes.LEITOR` | sem perfil: `PERFIL_SEM_OPERACAO`; com o perfil: lê, e escrever continua `PERFIL_SEM_OPERACAO` |
| H-04e | o responsável revoga a admissão (`ACE.ADMISSAO.REVOGAR`) com a sessão do Gmail aberta | SUCESSO; a conta bloqueada e a sessão encerrada (`BLOQUEIO`), na mesma trilha; a operação seguinte do Gmail: NEGADO `CONTA_BLOQUEADA` |
| H-04f | novo login do Gmail revogado | 403 `CONTA_BLOQUEADA`, com evento |
| H-04g | outro Gmail sem admissão (receita `p3_gmail_recusas.json`) | como o H-04a |
| H-04h | conta Workspace de domínio fora de `DOMINIOS_PERMITIDOS` | 401 `DOMINIO_NAO_PERMITIDO` e uma linha em `ace_entradas_recusadas` com o `hd` (se não houver conta assim, anotar como pendente) |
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

### 3.5 Contas Gmail admitidas (mandato 12)

| # | Cenário | Esperado |
|---|---|---|
| H-48 | **C12 com Gmail**: com a página do Gmail admitido aberta e a checagem prévia feita, o responsável revoga a admissão; o Gmail envia uma alteração que o perfil dele permite | NEGADO no batch (`CONTA_BLOQUEADA`), com evento; nada do negócio muda |
| H-49 | **DP-02 com Gmail**: admissão de uma terceira conta Gmail para a unidade de teste (`unidade_id`), com atribuição de escrita por engano | entra MANUAL com a unidade; a escrita: NEGADO `CONTA_DE_SETOR`; a leitura no escopo continua |
| H-50 | conta Workspace vinculada pelo e-mail institucional (AUTOMATICA), com a pessoa com perfil | operação de perfil: NEGADO `VINCULO_NAO_CONFIRMADO`; depois de `ACE.IDENTIDADE.VINCULAR` pelo responsável, vale |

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
| Prazo da sessão da equipe | **aprovado (D-046)**: 8 h (480 min), absoluto | uma jornada; limita a conta desativada no Google e não bloqueada na plataforma |
| Prazo da sessão do aluno | **aprovado (D-046)**: 12 h (720 min), absoluto | o aluno usa pouco e de vários lugares; nenhuma operação dele é de equipe |
| Gravação do último uso | no máximo a cada 5 min, sem prolongar a sessão | custo de escrita (H-13) |
| Bilhete do envio direto | 10 min, um documento, até 5 transferências | o tempo do envio de um arquivo grande (E-4) |
| Transferência do bilhete | 120 s (de 30 a 600) | o tempo de uma gravação no Drive; a retomada espera esse prazo (H-42) |
| Intervalo do adaptador | a medir (E-1) | cotas |
| HMAC | não adotar agora | E-6 |
| Rota do Gmail (mandato 12, recomendação do autor) | `CONTAS_GMAIL = ADMITIDAS` só onde houver contas Gmail; admissão explícita em `ace_admissoes` | D-048; seção 0 |
| Vínculo confirmado para perfil (mandato 12, recomendação do autor) | operação de PERFIL só com conta MANUAL | H-50; AUTENTICACAO, seção 3 |

## 6. Matriz de resultados (a preencher)

| # | Data e hora (São Paulo) | Esperado | Obtido | Evidência (arquivo em `p3-homologacao/saidas/`) | Aprovado ou pendente |
|---|---|---|---|---|---|
| H-01 | | | | | |
| … | | | | | |

As saídas vão para `docs/banco/ensaios/p3-homologacao/saidas/`, sem e-mail, ID de pasta, ID de cliente nem token: o responsável troca cada valor real por um rótulo (`<conta-servidor>`, `<pasta-raiz>`) antes do commit.
