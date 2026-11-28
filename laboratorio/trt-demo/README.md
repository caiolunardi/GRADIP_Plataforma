# Piloto BETA com Google — Congregação, 30/11/2026

**Este encaminhamento substitui o acesso por código/personas dos commits d2609bcf e e10957b.** O responsável autorizou o login Google real, a preparação do seu cadastro acadêmico de teste e a operação temporária nos dois portais beta existentes. A mesma conta institucional será aluno de teste e operador da equipe. Não criar outros URLs, não fazer merge para publicar este piloto.

| Área | Link da apresentação |
|---|---|
| Aluno | https://gradip-plataforma-beta.gradip-usp.workers.dev/#/aluno/trancamento-total |
| Equipe | https://gradip-servidores-beta.gradip-usp.workers.dev/#/servidor/gerenciador-trancamento |

A home continua pública. Abrir o trancamento total pede Google; após entrar, nome, número USP, e-mail e ano de ingresso vêm de Pessoas/vínculo de aluno no D1. O nome do perfil Google não preenche o cadastro. O gerenciador usa a mesma conta no outro host, com cookie próprio e permissão de equipe. Outros formulários continuam como prévias.

A conta Google é real; número USP, ingresso e pedidos são de teste. Não altera matrícula, não envia e-mail, não executa Apps Script e não cria acionador. O D1 exclusivo é `gradip-demo-congregacao-20261130`; `gradip-homologacao`, seu Worker e o B5 ficam intocados.

## Interface atual — rodada 137

O requerimento destaca **Trancamento total de matrícula**, sua abrangência e o semestre vigente. Os dados do aluno são exibidos em resumo; a correção da identificação/contato fica recolhida e só abre quando necessária. O motivo é opcional e o botão diz **Enviar pedido de trancamento total**. O backend e a declaração aceita continuam iguais.

29/29 verificações locais passaram, incluindo a jornada de envio/atendimento e a jornada de acessibilidade/reflow. A conta Google e os registros já preparados no piloto são reaproveitados. Para esta atualização visual, o responsável pode executar o mesmo bootstrap com o SHA novo, a conta já conferida e `-Perfil default`, sem `-GuiarLogin`: a configuração privada e o vínculo existentes permanecem. Não recriar o banco ou o cadastro. Ver [rodada 137](../../Contexto/rodadas/2026-11-28-137-clareza-formulario-trancamento.md).

## Atualização de operação — rodada 136

O responsável está em outro PC e já fez `wrangler login` com sucesso na conta institucional. **Não repetir o login e não passar `--profile` a `login` ou `whoami`.** O publicador e a conferência usam `default` por padrão, com conta/UUID fixados e perfil selecionado no ambiente do processo filho. Um perfil nomeado existente pode ser indicado em `--perfil`/`-Perfil`; credenciais não são copiadas nem a seleção global é alterada.

O bootstrap aceita `-ContaEsperada`, `-EmailTeste`, `-NomeTeste` e `-GuiarLogin`. Ele reaproveita a autenticação existente, confere o catálogo D1 por leitura e cria sua prova privada local quando a prova P2 não existe neste PC. Também procura o cliente Web nas variáveis públicas das versões existentes; se estiver oculto/ausente, solicita apenas o ID público do cliente Web existente. Não lê segredos, não inventa cliente ou sujeito Google e não escreve no banco/Worker do B5.

```powershell
& .\laboratorio\trt-demo\PrepararDemonstracao.ps1 -Revisao <SHA_COMPLETO> -Repositorio <clone-existente> -ContaEsperada <conta-ja-conferida> -EmailTeste <conta-google-escolhida> -NomeTeste <nome-do-cadastro> -Perfil default -GuiarLogin
```

O modo guiado publica após o gate, abre o formulário e espera o responsável entrar com Google. Quando os dados aparecerem, ele pressiona Enter no PowerShell; o helper confirma o vínculo de teste e abre o gerenciador. A mesma conta pode então atender o pedido. O ensaio real continua necessário; abrir a página não é prova de login.

**Gate da rodada 136: 28/28 PASS**, incluindo quatro casos novos de perfil/preparo e a jornada Chromium/D1 local. Wrangler remoto do operador continua sem execução pelo GPT; o PowerShell deve rodar no PC já autenticado. Os quatro builds e dois dry-runs da rodada 135 permanecem válidos para o produto inalterado; o bootstrap os repete no PC do responsável. Ver [registro da correção](../../Contexto/rodadas/2026-11-28-136-publicacao-login-padrao.md) e [documentação oficial de perfis](https://developers.cloudflare.com/workers/wrangler/profiles/).

## Execução pelo PowerShell ou operador — uma operação acompanhada

Fazer a preparação, o gate, a publicação e o ensaio abaixo no PC autorizado. A autorização já está dada; resolver os caminhos/configurações existentes sem pedir novas confirmações rotineiras. Pedir intervenção do responsável apenas se o Google exigir seu login/consentimento ou se faltar uma informação que não exista no PC. Não registrar credenciais no chat.

### 1. Preparar cliente e cadastro privados

Usar o cliente OAuth existente do tipo Web, conferindo os recursos privados do projeto. O cliente do Apps Script/adaptador não substitui esse cliente. Conferir as duas origens JavaScript autorizadas, sem fragmento ou caminho:

- `https://gradip-plataforma-beta.gradip-usp.workers.dev`
- `https://gradip-servidores-beta.gradip-usp.workers.dev`

Se faltar uma, acrescentar somente essa origem no cliente correto; preservar as demais. O botão usa apenas identidade Google; não pede escopos Drive/Gmail nem cliente secreto. A verificação de assinatura, público, emissor, prazo e política de domínio reutiliza o núcleo existente.

Copiar `config-google.exemplo.json` para **fora do Git**, em `%LOCALAPPDATA%\GRADIP\Congregacao-20261130\operacao-google-privada\config-google-privada.json`. Preencher o cliente Web real e a conta institucional escolhida pelo responsável na conversa, com seu nome de exibição. Usar número USP fictício `9900003`, ingresso `2024/1`. Não copiar seu número USP verdadeiro. A conta é única; não incluir outras pessoas na allowlist.

Não preencher/inventar `sub`, token ou cookie: a identidade será criada pelo **primeiro login Google real**. O publicador só prepara a pessoa, e-mail, vínculo ALUNO e um perfil TRT de teste. A guarda original mantém as operações da equipe negadas enquanto o vínculo Google for AUTOMATICA.

### 2. Executar o gate antes de publicar

Conferir o SHA recebido e usar checkout separado. Usar a conta institucional já conferida. O login padrão existente é suficiente; a prova P2 pode ser reaproveitada ou preparada por leitura no próprio PC. Com Node 22+ e Chrome/Chromium instalado:

```powershell
& .\laboratorio\trt-demo\PrepararDemonstracao.ps1 -Revisao <SHA_COMPLETO> -Repositorio <clone-existente> -ProvaP2 <prova-privada.json> -ConfigGoogle <config-google-privada.json>
```

Se o navegador estiver em outro caminho, acrescentar `-Chromium <chrome.exe>`. O script cria um worktree separado, instala ferramentas na pasta privada, faz quatro builds Vite, executa os quatro arquivos de teste direcionados (**28 casos previstos**) e dois dry-runs Wrangler. Só publica se tudo passar. Não é preciso repetir a campanha P3, os lotes de auditoria nem criar novos executores.

**Atualização — rodada 135:** o ambiente de execução voltou. Gate anterior da rodada 135 **24/24 PASS**, sem skip, em 27,9 s no Linux; quatro builds Vite, dois dry-runs Wrangler e `node --check` dos 14 arquivos alterados também passaram. O teste do navegador precisava aguardar o aviso de vínculo, pois a presença do aviso inicial de sessão ausente não significava que o login havia terminado; essa sincronização foi corrigida somente no teste. A jornada usa D1 local real e JWKS fictício de teste. A conferência nativa no Windows, a publicação e o ensaio com a conta Google real continuam pendentes; o bootstrap mantém seu gate antes de publicar. Ver [rodada 135](../../Contexto/rodadas/2026-11-28-135-gate-google-e-versao-publicada.md).

O publicador sem `--executar` imprime só o plano. A execução aceita somente os dois Workers e o D1 fixos; confere conta/UUID, preserva as versões ativas antes da primeira escrita, recusa tráfego dividido e publicação concorrente, aplica 15 migrations no D1 do piloto e registra o cadastro. Um D1 anterior só é reutilizado com sua prova privada exata; não é adotado pelo nome. As personas antigas conhecidas são bloqueadas e suas sessões encerradas, preservando o histórico.

A publicação usa o cliente real da config privada, independentemente do cliente fictício usado pelo gate. Retorna `PUBLICADO` com `jornada_google_real=PENDENTE_DO_ENSAIO_NO_NAVEGADOR`; isso é sucesso da publicação, não aprovação da jornada.

### 3. Fazer o login do aluno e confirmar seu vínculo de teste

Abrir o formulário pelo link acima no navegador normal. Home pública; clicar no Google dentro do formulário e entrar com a conta configurada. Conferir visualmente o nome, número USP fictício, e-mail e ingresso preloaded. Não usar Console, copiar tokens nem chamar APIs de login manualmente.

O primeiro login do núcleo cria a identidade com o `sub` verdadeiro e vínculo AUTOMATICA. Antes do atendimento pela equipe, executar uma vez a confirmação explícita no **D1 do piloto**:

```powershell
node laboratorio/trt-demo/conferir-google.mjs --confirmar-vinculo --executar --saida <pasta-operacao-google-privada> --ferramentas <pasta-ferramentas> --prova-p2 <prova-privada.json> --config-google <config-google-privada.json>
```

O helper confere conta, UUID, marcador, hash do cadastro e exatamente uma identidade daquela pessoa/e-mail com login ALUNO bem-sucedido registrado pelo núcleo. Confirma só essa identidade como MANUAL, sem fabricar sessão, sujeito Google ou evento de auditoria do produto. O registro técnico fica em `demo_cadastros`. Uma consulta normal não concede perfil e não confirma vínculos. É preparação do ensaio; não é etapa que o público fará na apresentação.

### 4. Ensaiar a jornada real completa

1. No aluno, conferir os quatro campos do cadastro, preencher justificativa fictícia e enviar. Guardar o protocolo.
2. Em outra aba do mesmo perfil de navegador, abrir o gerenciador e entrar com **a mesma conta Google**. Abrir e concluir aquele pedido.
3. Voltar ao aluno, consultar os pedidos e mostrar a situação atualizada.
4. Concluir os pedidos de ensaio pendentes pelo próprio gerenciador, sem apagar históricos; sair da conta nos dois portais ao terminar a conferência.
5. Rodar a conferência abaixo, **somente leitura por padrão**:

```powershell
node laboratorio/trt-demo/conferir-google.mjs --saida <pasta-operacao-google-privada> --ferramentas <pasta-ferramentas> --prova-p2 <prova-privada.json> --config-google <config-google-privada.json>
```

Ela exige logins ALUNO/EQUIPE, envio, abertura e conclusão reais na trilha após o marco da publicação; cadastro conferente, pedido concluído, FK zero e nenhuma sessão aberta da conta. Emitirá `OK` somente com essas provas. A visualização do preenchimento e da situação no navegador deve constar separadamente do relato. Um resultado pendente/falho não vira PASS.

A coleta não lê token, cookie ou credencial Google. Logs, configs, cadastro nominal, backups e relatórios brutos permanecem privados. Publicar apenas extrato sanitizado, SHA executado, resultado do gate, versões publicadas, tempos e atestado da jornada. Não incluir e-mail, ID do Google ou caminho pessoal no Git.

## Encerramento e reversão

Às **00h de 02/12/2026, horário de Brasília**, as operações temporárias param e os portais passam ao build público de prévia sem API. Os links continuam acessíveis e os registros não são apagados. Não prolongar a janela como se fosse liberação institucional.

Se houver publicação parcial/falha, preservar o estado privado e restaurar somente os Workers beta efetivamente tocados às versões salvas em `backup-beta-*.json`, pelo fluxo normal de versões do Wrangler. Não restaurar D1, não tocar B5 e não sobrescrever uma implantação concorrente. Os assets anteriores são preservados por sete dias. A rotina só pode ser retomada com a prova privada da mesma operação.

## Limites da prova

- A suíte local usa chaves RSA/JWKS fictícias exclusivamente em `tests/` e injeção Playwright. O Worker publicado usa as chaves Google reais; a interface publicada não substitui `globalThis.google`.
- O helper de confirmação é uma preparação nominal de teste, não nova regra de autorização pública.
- O acréscimo em `src/` e `worker/banco/` leva o ano de ingresso do vínculo ativo ao formulário; não muda o verificador/autorizador original.
- N2-C2 na interface do piloto; N3-C2 localizado em identidade, permissão e escrita. Nenhum critério P3 é encerrado por este pacote.
- O vídeo local anterior usa autenticação simulada e serve só como reserva visual, identificado como gravação. Não é prova do Google real.

Referências: [cliente Web e origens](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) e [verificação no servidor](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token). Não criar credenciais novas se o cliente existente atende às duas origens.
