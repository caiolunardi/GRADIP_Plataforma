# Achados — auditoria de segurança 02/12/2026

Base `d40dfe4a17aefa8da3ea748d3662c379bb5ed397`. S-01 a S-11 são da primeira passada. S-12 em diante são da segunda (02/12, noite). Prova em `testes/adversarial.test.mjs`, `testes/passada2.test.mjs` e `testes/SAIDA.md`. Dados fictícios. Nada de valor real neste arquivo.

Severidade: crítica, alta, média, baixa, informativa.

## S-01 — CC livre no e-mail da conta institucional

- **Severidade:** alta
- **Prova:** provado
- **Onde:** `worker/banco/modulos/trt.mjs` (o cliente manda `email_contato`; por volta da linha 66 o valor entra no batch); `worker/banco/modulos/int.mjs` `copiaDaMensagem` (linha 26); `worker/banco/trt-aviso.mjs` linhas 53 e 76 (`copiaDaMensagemPor` no indeferimento e no aviso); `adaptador/apps-script/Nucleo.js` linhas 75–81 (a lista `DESTINOS_PERMITIDOS` só vale quando `ambiente !== 'producao'`)
- **Cenário:** aluno autenticado envia o trancamento com `email_contato` de um terceiro. A equipe indefere com motivo. O adaptador em produção entrega PARA o e-mail da sessão e CC o terceiro, com o primeiro nome e o motivo, a partir da conta institucional.
- **Prova executada:** teste “adaptador: em produção o CC…” grava o CC `terceiro@exemplo.invalid` e o corpo com `Motivo:`. O mesmo CC com ambiente de homologação e lista só do aluno volta `DESTINO_NAO_PERMITIDO` e não chama o Gmail. Teste “API: indeferimento copia o motivo…” grava no D1 local o CC e o corpo `TRT.AVISO` com o motivo fictício. A repetição do `execucao_id` por outra conta não devolve esse texto.
- **Impacto:** a conta do Serviço de Graduação escreve para um endereço que o aluno escolheu. O recibo em si não leva a justificativa (o teste de produto `tests/banco/p4_trt.test.mjs` já cobre isso), mas já sai no envio do pedido, não só quando a equipe escreve. O aviso e o indeferimento levam o motivo. Segunda passada: HAB, EXC e TRP não copiam um contato livre; o CC aberto é do TRT. A severidade continua alta. Enquanto o TRT estiver em ENSAIO (`PORTAL_REAL=1` sem `TRT_LIBERADO=1`), `emEnsaio` não enfileira o recibo.
- **Correção proposta:** no Worker, o CC só se o endereço for o e-mail USP ou o alternativo atual da mesma pessoa. No adaptador, aplicar `DESTINOS_PERMITIDOS` também em produção, ou uma lista de domínios fechada, nos três papéis (PARA, CC, CCO). Não colocar o motivo num CC que o aluno digitou livremente.

## S-02 — texto do motor SQL na resposta ao cliente

- **Severidade:** média
- **Prova:** provado
- **Onde:** `worker/banco/d1.mjs` por volta da linha 40 (`erro: String(e.message)`); `worker/banco/unidade.mjs` `decidir`, quando `!res.ok` devolve `motivo: res.erro`; `worker/banco/api.mjs` `resposta` inclui `motivo` no JSON
- **Cenário:** uma escrita estoura um gatilho ou uma restrição. O cliente autenticado recebe o texto cru.
- **Prova executada:** gatilho `BEFORE INSERT ON trt_pedidos` com `RAISE(ABORT, 'falha sintetica do ensaio')`. O HTTP não é 200 e o JSON contém essa frase. O pedido não fica gravado.
- **Impacto:** mensagem interna, e em falhas reais do SQLite o trecho do SQL, sai para quem chamou a API. O ensaio não mostrou dado de outra pessoa dentro dessa frase.
- **Correção proposta:** para o cliente, `FALHA` com um código estável. O detalhe do motor fica só no log do Worker, sem corpo do pedido, sem e-mail e sem token.

## S-03 — HTML do portal sem CSP, sem anti-frame e sem nosniff

- **Severidade:** média
- **Prova:** provado (cabeçalhos). Não há XSS explorado.
- **Onde:** `laboratorio/trt-demo/worker.mjs` linhas 45–48 (só `Cross-Origin-Opener-Policy` e `Referrer-Policy`); `src/ui/google-login.js` carrega `https://accounts.google.com/gsi/client`; `innerHTML` em `src/main.js` e nos módulos de formulário
- **Cenário:** o documento do portal real (`PORTAL_REAL=1`) é servido sem Content-Security-Policy, sem `X-Frame-Options` e sem `X-Content-Type-Options`.
- **Prova executada:** teste “portal: o HTML real não traz CSP…”. Com `PORTAL_REAL=1`, a resposta não tem os três cabeçalhos e tem `Referrer-Policy`.
- **Impacto:** o cookie de sessão é HttpOnly e SameSite=Strict, então um iframe de outro site não leva o cookie. Um XSS na própria origem chamaria a API com `credentials: 'include'`. Nas telas que li, nome, e-mail, protocolo e motivo passam por `esc()` (`src/ui/escape.js`). O helper `btn` em `src/ui/trt-gerenciador.js` linha 4 (e os equivalentes de HAB, EXC e TRP) interpola o rótulo sem `esc`. Os chamados que vi usam texto fixo. Isso é latente, não um XSS demonstrado.
- **Correção proposta:** em toda resposta HTML, `Content-Security-Policy` com `default-src 'self'`, `script-src` explícito incluindo o GIS, `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`; `X-Content-Type-Options: nosniff`. Escapar o rótulo de `btn`.

## S-04 — fallback depois do prazo não copia nem esses cabeçalhos

- **Severidade:** baixa
- **Prova:** provado
- **Onde:** `laboratorio/trt-demo/worker.mjs` linhas 13 e 42–44. `ENCERRA_EM` é `2026-12-02T03:00:00.000Z`. Se não é portal real, o prazo passou, não é equipe e o caminho parece HTML, a função devolve o asset **antes** de montar os cabeçalhos.
- **Cenário:** demonstração antiga, depois do prazo, ainda entrega HTML. A API dessa demonstração responde 410 (`DEMONSTRACAO_ENCERRADA`), mais adiante no mesmo arquivo.
- **Prova executada:** o mesmo teste do S-03, segundo `fetch` sem `PORTAL_REAL`. `Referrer-Policy` vem nulo.
- **Impacto:** limitado à demonstração encerrada, não ao portal com `PORTAL_REAL=1`.
- **Correção proposta:** aplicar os cabeçalhos do S-03 também nesse retorno.

## S-05 — `nbf` do token não é conferido

- **Severidade:** baixa
- **Prova:** provado
- **Onde:** `worker/banco/google.mjs` linhas 75–76. Há checagem de `exp` (com 60 s) e de `iat` no futuro. Não há checagem de `nbf`.
- **Cenário:** token RS256 válido, `iat` no passado, `exp` no futuro e `nbf` um dia à frente.
- **Prova executada:** teste “token: nbf no futuro é aceito…”. `verificar` devolve `ok: true`.
- **Impacto:** um token que o Google marcou para valer só depois seria aceito. O Google Identity Token nem sempre traz `nbf`. Não contorna assinatura, emissor nem público.
- **Correção proposta:** recusar se `nbf` for número e `agora` for menor que `nbf` menos a mesma margem de 60 s.

## S-06 — índice único da migration 0048

- **Severidade:** informativa
- **Prova:** a hipótese de 01/12 não se reproduziu no esquema entregue
- **Onde:** `migrations/0003_pes_cadastro_unico.sql` linha 85 (`endereco` é `PRIMARY KEY`); `migrations/0048_pes_gerenciador.sql` linha 14 (`CREATE UNIQUE INDEX pes_emails_endereco_pessoa ON pes_emails (endereco, pessoa_id)`)
- **O que foi dito:** o índice falharia se já houvesse duplicatas do par.
- **O que o ensaio mostrou:** com a PK, o segundo `INSERT` do mesmo endereço falha antes. O `CREATE UNIQUE INDEX` passa. Ele só falha num tabela **sem** PK já carregada com o par repetido (teste 7). No banco migrado até a 0060, a PK e o índice coexistem (teste 12).
- **Correção proposta:** nenhuma na migration já publicada. Se algum banco foi montado fora dessas migrations, conferir duplicata de `endereco` antes de aplicar a 0048. Não apagar a PK: ela é o que impede o mesmo e-mail em duas pessoas (`ACE-R07`).

## S-07 — e-mail alternativo é credencial, inclusive Workspace de outro domínio

- **Severidade:** informativa (decisão já tomada; efeito registrado)
- **Prova:** a rota está provada; a guarda no batch foi lida, não reexecutada aqui
- **Onde:** `worker/banco/google.mjs` `rotaDeEntrada` linhas 115–125; `worker/banco/unidade.mjs` `CONTA_CADASTRADA` linhas 104–109; `worker/banco/pessoas-regras.mjs` `pessoaDoEmailAtual`
- **Efeito:** com `PORTAL_REAL=1` e `LOGIN_EMAIL_ALTERNATIVO=1`, Gmail sem `hd` e qualquer conta Workspace cujo e-mail termina com `@` + `hd` entram na rota `CADASTRO`. A guarda exige que esse endereço seja o contato USP ou o alternativo atual. Yahoo (sem `hd` e sem ser gmail) continua `DOMINIO_NAO_PERMITIDO` (teste “rota: Workspace fora da lista…”). Sem os dois flags, o mesmo Workspace de fora leva `DOMINIO_NAO_PERMITIDO`.
- **Impacto:** gravar o alternativo na ficha entrega o login a quem controla aquela conta Google. Pontos e o sufixo `+` não são normalizados: isso fecha a variante, e pode impedir o dono legítimo se o cadastro não for o e-mail primário que o Google devolve.
- **Correção proposta:** nenhuma mudança de regra sem decisão nova. Na ficha, deixar explícito que o alternativo passa a ser acesso. O teste de produto `laboratorio/pessoas-reais/login-alternativo.test.mjs` cobre o fluxo; não foi reexecutado nesta rodada.

## S-08 — o worker do banco não repete a lista de operações do portal

- **Severidade:** informativa
- **Prova:** inferido (leitura; os portais publicados não foram consultados)
- **Onde:** `worker/banco/index.mjs` linhas 13–16 entregam `criarApi` sem filtro de código; `laboratorio/trt-demo/worker.mjs` linhas 15–28 e 76 limitam o que o navegador chama; `laboratorio/pessoas-reais/operacao.mjs` aponta `main` para `laboratorio/trt-demo/worker.mjs`
- **Impacto:** se alguém publicar o worker do banco como origem do navegador, a lista do piloto não existe. Sessão, perfil e guarda do batch continuam. A rota do adaptador nesse worker também fica na mesma origem.
- **Correção proposta:** manter o navegador só no worker do portal. Se o worker do banco precisar de URL própria, não colocar `ORIGENS` de navegador nele, ou repetir a lista.

## S-09 — `drive_arquivo_id` sem o mesmo filtro de caracteres da pasta

- **Severidade:** baixa
- **Prova:** inferido
- **Onde:** `worker/banco/modulos/doc.mjs` linha 124 (`DRIVE_ID` para a pasta) e linha 216 (o arquivo só exige tamanho 10–200)
- **Impacto:** o id de arquivo vai para coluna, não para a query do Drive montada com aspas em `adaptador/apps-script/Codigo.js` linha 69 (`acharPorPropriedade`). O id de pasta, que entra nessa query, passa pelo regex. Não demonstrei injeção.
- **Correção proposta:** usar `DRIVE_ID` também em `drive_arquivo_id`.

## S-10 — varredura de segredos no Git

- **Severidade:** informativa
- **Prova:** varredura por padrão, não uma garantia absoluta
- **O que foi procurado** em todo o histórico (`git log --all -G`), sem imprimir valor: chave privada PEM, `AIza`, `AKIA`, `ghp_`, token Slack `xox`, JWT `eyJ…`. **Nenhum commit** casou. `.env.example` só tem `VITE_BANCO_URL` e `VITE_GOOGLE_CLIENT_ID` vazios. `.gitignore` cobre `.env`, `.env.*` e `.dev.vars`.
- **E-mails na árvore:** os que o classificador marcou são placeholder (`gradip@`, `nome@`, `contato@`, `teste@`) ou fixture de teste (`.invalid`, `ensaio`, `ficticio`). Não copio endereço para este relatório.
- **Correção proposta:** nenhuma.

## S-11 — a demonstração sem portal real recusa a API depois de 02/12/2026 03:00 UTC

- **Severidade:** informativa
- **Prova:** provado
- **Onde:** `laboratorio/trt-demo/worker.mjs` linha 13 (`ENCERRA_EM`) e a recusa `DEMONSTRACAO_ENCERRADA` 410 para quem não é `PORTAL_REAL` nem portal de equipe com pessoas ativas
- **Prova executada:** `tests/navigation/browser.test.mjs`, com build local e Chromium, `POST /api/sessao` → 410 em vez de 200
- **Impacto:** a demonstração antiga fechou no relógio, como o código manda. Não é bypass. O portal real não passa por esse prazo. A nota de 01/12 sobre falha dos testes de navegador desde o B2 não foi reencontrada como asserção de tela: em 01/12 o prazo ainda não tinha vencido, e hoje o teste para no 410.
- **Correção proposta:** se a demonstração sem `PORTAL_REAL` ainda precisar abrir, o prazo é decisão do responsável. O teste de navegação precisa de relógio congelado ou de build com `PORTAL_REAL`, senão quebra sozinho a partir dessa data.

## S-12 — ano de ingresso do trancamento é o que o aluno manda

- **Passada:** segunda
- **Severidade:** média
- **Prova:** provado
- **Onde:** `worker/banco/modulos/trt.mjs` por volta da linha 68. A pré-condição só exige ano não nulo e menor ou igual ao ano do relógio do banco. Não compara com `pes_vinculos_aluno`.
- **Cenário:** o vínculo do aluno fictício é 2024. O JSON manda `ingresso_ano: 2000`.
- **Prova executada:** `passada2.test.mjs`, “o ano de ingresso gravado é o do cliente”. HTTP 200 e `trt_pedidos.ingresso_ano_informado = 2000`.
- **Impacto:** a equipe pode decidir com um ano que não é o do cadastro. Nome e Nº USP continuam conferidos, salvo `divergencia: true`, que deixa a identificação pendente.
- **Correção proposta:** gravar o ano do vínculo ativo. Se o aluno discordar, o mesmo caminho de `divergencia`, sem aceitar um inteiro solto.

## S-13 — um login novo não encerra a sessão anterior

- **Passada:** segunda
- **Severidade:** baixa
- **Prova:** provado
- **Onde:** `ACE.SESSAO.INICIAR` em `worker/banco/modulos/ace.mjs` insere outra sessão e não atualiza as abertas do mesmo sujeito. `ACE.SESSAO.ENCERRAR` só fecha o id do cookie.
- **Prova executada:** dois logins do mesmo `sub`. Os dois cookies ainda consultam o formulário (HTTP 200).
- **Impacto:** cookie roubado segue válido até o prazo absoluto (8 h ou 12 h), até bloqueio, ou até a troca de e-mail que revoga. Entrar de novo não corta o outro.
- **Correção proposta:** no mesmo batch do login, encerrar as outras sessões abertas daquela identidade, ou oferecer “sair de todos os lugares”.

## S-14 — a API do banco ainda emite bilhete avulso e aceita nome com caminho

- **Passada:** segunda
- **Severidade:** média
- **Prova:** provado
- **Onde:** `worker/banco/modulos/doc.mjs` `DOC.BILHETE.EMITIR`, validação do nome nas linhas 138–139 (só o tamanho). A lista do portal em `laboratorio/trt-demo/worker.mjs` não contém esse código. O anexo de formulário (`anexosNoEnvio`) monta o nome no servidor e limpa `\ / : * ? " < > |`.
- **Cenário:** conta de aluno na API do banco, sem passar pela lista do portal, pede bilhete para o tipo `RG` com nome `../segredo.pdf`.
- **Prova executada:** HTTP 200, `devolvido.bilhete` presente, e o nome gravado é `../segredo.pdf`. O `validar` também aceita um nome com byte nulo. O fonte do portal não cita `DOC.BILHETE.EMITIR`.
- **Impacto:** o envio avulso que saiu do portal continua na API crua. O arquivo ainda é da pessoa da sessão, não de outra. O nome vai para o Drive se esse bilhete for usado. Quem só entra pelo portal publicado não chama essa operação, porque a lista recusa antes.
- **Correção proposta:** desativar `DOC.BILHETE.EMITIR` e `DOC.ARQUIVO.RECEBER` no catálogo, ou exigir o mesmo nome gerado no servidor. Rejeitar barra, barra invertida e caractere de controle.

## S-15 — Reply-To não entra na lista de destinos

- **Passada:** segunda
- **Severidade:** baixa
- **Prova:** provado
- **Onde:** `adaptador/apps-script/Nucleo.js` linhas 74–85 conferem PARA, CC e CCO. `responder_para` segue para o Gmail sem essa lista. O Worker só checa o formato de `RESPONDER_PARA_GRADUACAO` (`trt-aviso.mjs`).
- **Prova executada:** homologação com lista só `aluno@exemplo.invalid` e `responder_para` `fora@exemplo.invalid`. O envio é `SUCESSO` e o mock recebe esse Reply-To.
- **Impacto:** um valor errado na configuração responde para fora da lista de teste. Não é campo do aluno.
- **Correção proposta:** incluir o Reply-To na mesma conferência de destinos.

## S-16 — exceção do Gmail depois da marca ENVIANDO não reenvia

- **Passada:** segunda
- **Severidade:** baixa
- **Prova:** provado
- **Onde:** `Nucleo.js` linhas 82–88. A propriedade vira `ENVIANDO` antes do envio. Qualquer exceção volta `INCERTO`. A chamada seguinte, sem `reenvio_autorizado`, não chama o Gmail de novo.
- **Prova executada:** o mock lança erro na primeira vez (`n` fica 1). A segunda execução continua `INCERTO` e `n` continua 1.
- **Impacto:** queda antes de o Gmail aceitar a mensagem trava o aviso até a equipe confirmar o reprocesso. Se a equipe confirmar e a primeira mensagem tiver saído, sai outra. É o troca documentado em INT-R05, com o detalhe de que o `catch` não distingue “não chegou a enviar” de “pode ter enviado”.
- **Correção proposta:** se der para saber que o Gmail não aceitou a mensagem, devolver `FALHA_REPROCESSAVEL` em vez de `INCERTO`.

## S-17 — a busca no Drive cola o id da pasta na consulta

- **Passada:** segunda
- **Severidade:** baixa
- **Prova:** a concatenação está provada; o alcance até um id malicioso é inferido
- **Onde:** `adaptador/apps-script/Codigo.js` linha 69. `pastasComTrecho` (linha 76) tira o que não é dígito. Os ids gravados pela ficha e por `DOC.BILHETE.CONCLUIR` para pasta usam `^[A-Za-z0-9_-]{10,200}$`.
- **Prova executada:** o fonte contém `"'" + pasta + "' in parents"`. Com um id fictício que tem aspas, a string da consulta ganha `or name contains`.
- **Impacto:** hoje os escritores que achei não deixam aspas nesse id. Um id gravado por fora desse filtro passaria a busca com a conta institucional.
- **Correção proposta:** recusar id fora do regex antes de montar `q`, nos dois lados.

## S-18 — arquivo com cabeçalho PDF e HTML no resto é aceito como PDF

- **Passada:** segunda
- **Severidade:** baixa
- **Prova:** provado
- **Onde:** `worker/banco/modulos/doc.mjs` `formatoPeloConteudo` e o equivalente em `Nucleo.js` linhas 193–201. Os dois olham só os primeiros bytes.
- **Prova executada:** bytes `%PDF-` seguidos de `<script>` devolvem `PDF` nos dois.
- **Impacto:** o Drive recebe o arquivo como o adaptador gravou. A prévia é do Google, não uma página nossa. Não é execução no portal.
- **Correção proposta:** manter a assinatura e, se a equipe for abrir no navegador fora do Drive, servir com o tipo certo e `nosniff` (já pedido no S-03 para o HTML do portal).

## S-19 — npm audit: três altas só na ferramenta de desenvolvimento

- **Passada:** segunda
- **Severidade:** informativa
- **Prova:** provado no relatório do npm, não no runtime do aluno
- **Onde:** `npm audit` em 02/12/2026. Cadeia `wrangler` (dependência direta de desenvolvimento) → `miniflare` → `ws` 8.0.0–8.22.2, negação de serviço por pong sem limite. 0 críticas. O `package.json` do portal não declara dependência de produção além do que o audit contou como ferramenta.
- **Impacto:** não entra no bundle do aluno. Afeta quem roda o wrangler nesta máquina.
- **Correção proposta:** subir o wrangler quando a pinagem `4.162.0` de `laboratorio/pessoas-reais/operacao.mjs` (linha 47) for revista. Hoje o script recusa outra versão (`VERSAO_WRANGLER_DIVERGENTE`), o que é fechado, não um furo.

## S-20 — a equipe pode decidir disciplina fora da ordem de preferência

- **Passada:** segunda
- **Severidade:** baixa
- **Prova:** inferido
- **Onde:** `worker/banco/modulos/exc.mjs` `EXC.ITEM.DECIDIR` por volta da linha 183, e o equivalente em `trp.mjs`. A condição é “item pendente”, não “é o de menor ordem ainda pendente”. A última decisão conclui o pedido.
- **Impacto:** quem tem perfil de equipe pode concluir pela última disciplina sem ter passado pela primeira da preferência. Não é o aluno. Não medi um HTTP desta operação nesta passada; a leitura do SQL é a evidência.
- **Correção proposta:** se a ordem de preferência for regra, a pré-condição exige que não exista item pendente com `ordem` menor.

## Controles lidos que não viraram achado

- Pedido de outro aluno no TRT, campo extra e janela: testes 8 e 11.
- Reserva da fila: `INT.TAREFA.RESERVAR` só atualiza a linha se `id` e `versao` ainda batem (`worker/banco/modulos/int.mjs` por volta da linha 198). Perda de corrida não devolve a tarefa. Não medi dois processos.
- E-mail incerto não reenvia sozinho (`ENVIO_INCERTO` até `INT.TAREFA.REPROCESSAR` com confirmação).
- `DOC.DOCUMENTOS.CONSULTAR` (`doc.mjs` por volta da linha 411) não seleciona `drive_arquivo_id`. `DOC.ANEXO.LIBERAR` exige `pessoa_id` do ator.
- `doPost` (`Codigo.js` 204 e `Nucleo.js` `conferirEnvio`) só aceita `bilhete` e `conteudo_base64`. Não há `doGet`.
- Busca da fila usa parâmetro e escapa `%`, `_` e `\` (`trt-gerenciador.mjs` `escaparLike`).
- `aud_eventos` e `aud_selos` recusam update e delete; `aud_alteracoes` só aceita o expurgo que zera os valores (`migrations/0006_aud_auditoria.sql` linhas 142–159).
- Impressão do conteúdo é HMAC (`worker/banco/impressao.mjs`), não o texto.
- Contagem de créditos: `RC.CONTAGEM.CONSULTAR` só devolve conjunto `ATIVO`; o cálculo fica no navegador e o validar recusa corpo.
- CSV de pessoas prefixa `=`, `+`, `-`, `@` (`src/ui/pessoas-exportacao.js`).
