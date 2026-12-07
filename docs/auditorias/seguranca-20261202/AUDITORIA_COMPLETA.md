# Auditoria de segurança do GRADIP Plataforma — documento integral

**Data:** 02/12/2026. **Base de produto:** `d40dfe4a17aefa8da3ea748d3662c379bb5ed397`. **Árvore:** `dbb7badc25ae415d3cb10f11d925bb0110d9bda7`.

Este arquivo reúne **todo o resultado disponível da auditoria**: parecer, achados S-01 a S-20, segunda passada, mapa de fluxos, mandato de correções e o complemento local com SEG-001 a SEG-007. Dados e credenciais usados nas provas são fictícios. Não contém tokens reais, documentos de alunos ou listagens nominais. Os arquivos anteriores da branch foram preservados.

## Resultado que prevalece nesta consolidação

**Seguro com condições para continuar o ensaio restrito; sem homologação para a virada geral com alunos e e-mail real.** Há controles consistentes de identidade, sessão, autorização no batch, isolamento por pessoa e idempotência. As provas não demonstraram invasão de conta, acesso ao pedido de outro aluno ou leitura arbitrária do Drive.

As prioridades são: restringir o CC livre do TRT antes do envio real (S-01), retirar texto de erro interno da resposta (S-02), impedir conteúdo arbitrário na trilha (SEG-003), definir a execução periódica no caminho publicado (SEG-001), completar a busca de pastas legadas (SEG-007) e limitar o custo anterior à autorização no envio direto (SEG-002). A evidência de configuração é do código gerado, sem consulta à implantação real.

Os registros S-01 a S-20 incluem problemas, hipóteses não confirmadas, decisões aceitas e comportamentos esperados. **Não são vinte vulnerabilidades confirmadas.** Os sete SEG acrescentam observações; SEG-006 trata a mesma ausência de cabeçalhos de S-03. A classificação histórica de S-03 foi média e a avaliação adicional a considera melhoria preventiva baixa, sem XSS provado. Não contar a mesma ausência duas vezes.

### Como interpretar os registros sem exagerar o risco

| Registro | Leitura consolidada |
|---|---|
| S-01 | O envio para CC informado livremente foi reproduzido, inclusive no aviso do TRT com motivo da equipe. O risco é destinação e uso da conta institucional; não se demonstrou leitura do pedido de outro aluno. Resolver a regra de destinatário antes de ligar o envio geral. Não criar bloqueio de domínio que impeça os alunos legítimos com Gmail. |
| S-02 | Texto do motor na resposta foi reproduzido; não se demonstrou extração de dados de outra pessoa. Usar código de erro estável. |
| S-03/S-04 e SEG-006 | Ausência de cabeçalhos provada no Worker local; não houve XSS provado nem consulta aos cabeçalhos publicados. Consolidar em uma correção. |
| S-05 | Aceitação de nbf futuro foi provada com chave fictícia confiável. Não permite forjar assinatura Google. |
| S-06 | A hipótese de problema na migration 0048 não se confirmou no caminho migrado. Não alterar a migration por causa dessa hipótese. |
| S-07 | Login alternativo é decisão aprovada. O cadastro correto é parte da fronteira de confiança. |
| S-08/S-14 | A API direta tem operação avulsa que o portal filtra. Exposição é condicional ao ponto de entrada publicado. Um nome de Drive com ../ não prova travessia de diretório de sistema de arquivos. |
| S-09/S-17 | Validações defensivas de IDs; não houve demonstração de que um cliente não autorizado consiga gravar ID malicioso no caminho protegido. |
| S-10 | O relatório anterior declara uma varredura histórica por padrões. Este complemento não teve todo o histórico e não a reexecutou. A varredura nova é somente do snapshot. Não certificar ausência universal de segredos. |
| S-11 | Prazo da demonstração é comportamento previsto; falha do teste após a data não é invasão nem defeito da tela B2 demonstrado. |
| S-12 | Divergência entre ano do cadastro e ano informado foi reproduzida. Definir se o campo é autodeclarado ou oficial antes de mudar o contrato; não foi provado desvio de acesso com isso. |
| S-13 | Múltiplas sessões são comportamento normal em muitos sistemas. Só tornam-se defeito contratual se houver requisito de sessão única. Oferecer revogação geral pode ser melhoria; não forçar logout em todo login sem decidir o efeito para o usuário. |
| S-15 | Reply-To vem de configuração, não do aluno. O resultado demonstra risco de erro do operador. |
| S-16 | Não reenviar automaticamente após resultado incerto é proteção contra duplicidade. Só distinguir falha reprocessável quando houver prova de que o envio não foi aceito. |
| S-18 | Verificar assinatura de arquivo não é validar o PDF inteiro. Foi o comportamento contratado; a prova não demonstra execução de HTML no portal. |
| S-19 | O npm audit é registro anterior do ambiente de desenvolvimento. Não foi revalidado neste complemento, não há prova de que o bundle do aluno esteja afetado. Não atualizar ferramenta fixada sem verificar compatibilidade. |
| S-20 | Decisão fora da ordem só é erro se a preferência for requisito obrigatório; segue inferência, sem prova HTTP específica. |
| SEG-001 | A falta de cron é deliberada no ensaio, mas deixa uma condição operacional para a virada geral. Sessão ainda expira no uso e a trilha ainda é gravada. |
| SEG-002/003/004/005/007 | Provas locais adicionais, detalhadas no complemento. Impacto medido deve ser distinguido de indisponibilidade ou vazamento real, que não foram observados. |

Essas notas prevalecem sobre a interpretação de trechos históricos como exigência automática de mudar uma decisão do produto. A ordem de correções deve preservar o contrato aprovado. Nenhuma correção foi aplicada por esta auditoria.

## Evidências e execução desta consolidação

| Grupo | Resultado |
|---|---:|
| Interface | 171 passaram |
| Banco, execução completa | 280 passaram |
| Operador e portal real, suites selecionadas | 38 passaram |
| Novas provas de fronteira | 13 passaram, incluindo reprodução deliberada dos defeitos |
| Reteste dos 19 testes das passadas anteriores | 18 passaram; 1 impedido pela ausência de sqlite3 no ambiente |
| Migrations | 147 verificações aprovadas |
| DDL | Conferido, saída zero |
| Snapshot | 899 blobs, zero divergências |

Os quatro primeiros grupos somam **502 testes aprovados**. Com o reteste, são **520 aprovações e uma falha de execução por ambiente**, sem atribuir essa falha ao produto. O teste impedido é a demonstração SQLite mínima de S-06; o restante da conferência de migrations e o teste do esquema D1 migrado passaram. Não foi instalado executável adicional para esconder o impedimento.

O relatório anterior registra 12/12 e 7/7 para as duas baterias, em outro ambiente. O reteste desta consolidação está em `evidencias/reteste-passadas-anteriores.log`; as versões e resultados antigos permanecem separados em `testes/SAIDA.md`. Não somar execuções repetidas como cobertura nova.

## Navegação do documento

O conteúdo abaixo mantém os textos anteriores completos e acrescenta a verificação local. Use a busca do arquivo por S-01, S-12 ou SEG-001 para chegar ao registro correspondente. Os códigos de evidência e referências de linhas sempre se referem ao commit de produto fixado.



---

# Parte I — parecer anterior preservado

## Parecer — auditoria de segurança de ponta a ponta

02/12/2026. Auditor independente. O autor do código não participou desta rodada.

### Veredito

**Seguro com condições.**

Não é seguro liberar a virada para os alunos com o envio real de e-mail ligado do jeito que está. O núcleo de identidade, sessão, autorização no batch e o isolamento do pedido do aluno se sustentam no que foi provado em D1 local. O caminho que falta fechar é o do e-mail institucional e, junto, o de erros do motor e o de cabeçalhos do HTML.

A segunda passada (mesmo dia, à noite) não mudou esse veredito. Confirmou o S-01 e estreitou o alcance: o CC livre é do trancamento total, não de HAB, EXC ou TRP. Acrescentou duas médias: o ano de ingresso do TRT é o inteiro que o aluno manda (S-12), e a API do banco, sem a lista do portal, ainda emite bilhete avulso com nome escolhido pelo cliente, inclusive `../` (S-14). Detalhe em `RELATORIO_COMPLEMENTAR.md`.

Este parecer não homologa produção, Google, Drive, Gmail nem os portais publicados. Nada disso foi acessado.

### Resposta ao objetivo

A pergunta era se a informação dos alunos e da equipe trafega e fica guardada de forma segura em todo o caminho, do navegador ao Worker, ao D1, à fila, ao adaptador e ao Drive/Gmail, e de volta.

No trecho provado:

- Quem não tem conta não abre sessão. O token precisa de assinatura RS256, emissor do Google, público configurado, validade e `email_verified`. `alg: none` é recusado e não vira linha de auditoria.
- O cookie é `__Host-gradip_sessao`, HttpOnly, Secure, SameSite=Strict, sem `Domain`. A origem fora da lista não recebe `Access-Control-Allow-Origin`. O cabeçalho `X-Gradip-Requisicao` é exigido na API do navegador.
- O aluno autenticado grava e lê o próprio pedido. Outra conta, no ensaio local, não vê a lista, não abre o pedido pelo id e recebe 403 na ficha da equipe. Campo `pessoa_id` ou `solicitante_pessoa_id` vindo do cliente é recusado. A janela sazonal fechada recusa no servidor com `confirmou: true`.
- A decisão de autorização volta a ser tomada no batch, com o relógio do banco. Conta bloqueada e sessão encerrada entram nessa guarda. A conta de setor não passa em escrita (`CONTA_PESSOAL`).
- O bilhete de anexo é opaco (32 bytes, só o SHA-256 no banco). A consulta do titular não devolve id do Drive. O Web App anônimo só aceita bilhete mais arquivo; não é um proxy da fila.
- A trilha omite e-mail e texto livre na classe que não é `COPIA`. Gatilhos impedem alterar ou apagar `aud_eventos`.

O trecho que não está seguro para a virada:

- O aluno informa `email_contato`. O recibo e o aviso da equipe, inclusive o motivo do indeferimento, copiam esse endereço em CC. No adaptador com `ambiente === 'producao'`, `DESTINOS_PERMITIDOS` não é consultada. Qualquer endereço que passe no formato recebe o texto, enviado pela conta institucional. Fora de produção a mesma chamada é recusada. Prova nos testes adversariais 1 e 9.
- Uma falha de SQL devolve o texto do motor no JSON (`motivo`). Prova no teste 10.
- O HTML do portal real sai sem Content-Security-Policy, sem `X-Frame-Options` e sem `X-Content-Type-Options`. O script do Google Identity Services é carregado de `accounts.google.com`. Não achei um XSS provado com dado do atacante nas telas lidas; o `esc()` cobre os campos de pessoa que conferi. A ausência de CSP continua sendo condição, porque o desenho usa `innerHTML`.

Quem lê e quem altera, em uma frase por salto: o navegador só fala com a origem do próprio portal; o Worker do portal só deixa passar a lista de operações do piloto; o Worker do banco só grava se a guarda do batch admitir a marca; o adaptador só age com o token de identidade da conta de execução registrada em `int_clientes`; o Drive e o Gmail são dessa conta, não do aluno. O aluno não recebe id de arquivo. A equipe, quando a ficha passar a usar `anexosDoPedido`, recebe o id para abrir no Drive com a própria conta Google.

### Base

| | |
|---|---|
| Repositório | `caiolunardi/GRADIP_Plataforma` |
| Partida | `main` em `d40dfe4a17aefa8da3ea748d3662c379bb5ed397` (01/12/2026 23:36 -0300), árvore `dbb7badc25ae415d3cb10f11d925bb0110d9bda7`, working tree limpa, 0 commits à frente desse SHA |
| Migrations no SHA | 0001–0008 e 0041–0060 (28 arquivos) |
| Commit do parecer | `c15f2de84ba8c79b340730691684f15ce8dc5090`, árvore `5b9997d0acc26683a8fc819e0eb38058bd481ab3` |
| Registro | o commit seguinte nesta branch só grava essa linha; o tip é esse registro |

O runtime informado da homologação P3 (`06949b7`) não foi lido nem comparado. Esta auditoria é do `main` acima, que já passou desse ponto.

#### PRs abertos no início

26 PRs abertos. Nenhum entra no código auditado: a base é o `main`, e esses PRs não estão nele. Não li o diff deles além do título e do head, para não misturar rascunho com o que está entregue.

Fora do escopo, de propósito: **#1** (`grok/arquitetura-banco-independente`) e **#11** (`chatgpt/arquitetura-banco-independente-20261114`). Não foram alterados.

O **#22** (`claude/p3-acesso-adaptador`, head `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`) está **fechado e não marcado como merged** no GitHub (`merged: false`, fechado em 30/11/2026). O commit `5c8376c` **é ancestral** de `d40dfe4` (`git merge-base --is-ancestor` verdadeiro; 0 commits do head fora do `main`). O código do P3 desse PR já está na árvore auditada. Não há escopo extra a puxar do #22.

O #69 (`claude/leia-me-curl-webapp`, aberto, base `main`) é documentação do adaptador e não está em `d40dfe4`. Ficou de fora.

Os demais abertos são pareceres, P5/P6 visuais ou a pilha de auditoria do P3 empilhada fora do `main` (#2–#4, #10, #12, #14–#18, #23–#26, #28–#36).

### O que a nota de 01/12 não se confirmou

A migration `0048` cria `UNIQUE (endereco, pessoa_id)` em `pes_emails`. No esquema aplicado desde a `0003`, `endereco` já é `PRIMARY KEY`. Um segundo par com o mesmo endereço nem chega a existir. O `CREATE UNIQUE INDEX` passa no banco migrado (teste 12) e num SQLite mínimo com a PK (teste 7). O índice só falha se a tabela já tiver pares duplicados, o que a PK impede. Não é defeito da migration no caminho `0001`→`0060`.

### O que segurou, com a prova ao lado

| Controle | Prova |
|---|---|
| Cookie `__Host-`, HttpOnly, Secure, SameSite=Strict, sem Domain | teste adversarial 8 |
| CORS: origem estranha 403, sem reflexo do `Allow-Origin` | teste 8 |
| `alg: none` recusado | teste 3 |
| IDOR do pedido TRT entre duas contas fictícias | teste 8 |
| Campo de pessoa vindo do cliente recusado | teste 8 |
| Repetir `execucao_id` de outro não devolve o motivo | teste 9 |
| Janela sazonal no servidor | teste 11 |
| Lista fechada de destinos fora de produção | teste 2 |
| PK de e-mail e índice 0048 | testes 7 e 12 |
| Suíte de frontend `npm test` | 171/171, ver `testes/SAIDA.md` |

A suíte `tests/banco` rodou no mesmo D1 local: 280/280. Detalhe em `testes/SAIDA.md`.

O teste de navegador `tests/navigation/browser.test.mjs`, depois do build local e do Chromium, falha no login com **410**. É o prazo `ENCERRA_EM` da demonstração sem `PORTAL_REAL`, já vencido em 02/12/2026 03:00 UTC. O portal com `PORTAL_REAL=1` não usa esse prazo. Não confirmei a falha de tela atribuída ao B2 em 01/12: o teste morre antes da tela. `tests/trt/browser.test.mjs` abriu o Chromium e não concluiu; o processo foi interrompido. Isso fica como falha de execução do ensaio, não como defeito de contrato provado.

### Condições (bloqueiam a virada com alunos e e-mail real)

1. **S-01**, antes de `TRT_LIBERADO=1` com adaptador em `producao`: o CC não pode ser um endereço livre, ou a produção precisa da mesma lista fechada da homologação. O modo ENSAIO não enfileira esse e-mail; a condição aparece quando o envio deixa o ensaio.
2. **S-02**, antes da virada: falha interna não devolve texto do motor ao cliente.
3. **S-03**, antes da virada: CSP, `X-Content-Type-Options: nosniff` e proibição de frame no HTML dos dois portais, inclusive no fallback.
4. Não publicar `worker/banco/index.mjs` como origem do navegador. Esse entrypoint não tem a lista de operações do `laboratorio/trt-demo/worker.mjs`. Os scripts de publicação que li apontam o portal para o worker do laboratório. Isso é o desenho atual, não uma homologação de que o deploy real está assim: não consultei a Cloudflare.
5. Operação: com `PORTAL_REAL=1` e `LOGIN_EMAIL_ALTERNATIVO=1`, o e-mail alternativo atual é credencial de login (Gmail ou qualquer Workspace cujo endereço esteja no contato). É a decisão já registrada em 30/11 (A2). Não é achado novo. Quem grava a ficha está emitindo acesso.
6. Segunda passada, antes de confiar no ano escrito no pedido de trancamento: gravar o ano do vínculo (S-12).
7. Segunda passada, se a URL do worker do banco puder ser chamada por um navegador: desligar `DOC.BILHETE.EMITIR` (S-14). No portal que passa pela lista de operações, essa chamada já não entra.

### Decisão, recomendação e prova

- Decisão do responsável, já registrada: e-mails da base são confiáveis e o login pelo alternativo é automático (A2); prazos 480/720 min; Web App `ANYONE_ANONYMOUS` com bilhete como autorização (mandato 13). Este parecer não reabre essas decisões. Registra o efeito: o alternativo é credencial, e o Web App aberto depende do bilhete e de o `doPost` não encaminhar outra rota.
- Recomendação deste auditor: as condições 1 a 3 acima, nesta ordem. Detalhe em `MANDATO_CORRECOES.md`.
- Prova: só o que o teste local ou a leitura com arquivo e linha sustenta. Onde a leitura não virou teste, o achado diz **inferido**.

### O que não foi coberto

- Cloudflare, D1 remoto, `wrangler` remoto, Google real, Apps Script implantado, portais publicados, contas reais, deploy e CI.
- O runtime `06949b7` e o ambiente `homologacao` ao vivo.
- Conclusão de `tests/trt/browser.test.mjs` (Chromium aberto, processo interrompido sem asserção). A falha 410 do teste de navegação está registrada (S-11).
- Leitura linha a linha de cada prévia visual antiga (P5/P6) e dos PRs abertos.
- Corrida real de dois adaptadores no Google. A reserva no batch confere `versao`; isso foi lido em `int.mjs`, não medido com dois processos.



---

# Parte II — achados anteriores completos

## Achados — auditoria de segurança 02/12/2026

Base `d40dfe4a17aefa8da3ea748d3662c379bb5ed397`. S-01 a S-11 são da primeira passada. S-12 em diante são da segunda (02/12, noite). Prova em `testes/adversarial.test.mjs`, `testes/passada2.test.mjs` e `testes/SAIDA.md`. Dados fictícios. Nada de valor real neste arquivo.

Severidade: crítica, alta, média, baixa, informativa.

### S-01 — CC livre no e-mail da conta institucional

- **Severidade:** alta
- **Prova:** provado
- **Onde:** `worker/banco/modulos/trt.mjs` (o cliente manda `email_contato`; por volta da linha 66 o valor entra no batch); `worker/banco/modulos/int.mjs` `copiaDaMensagem` (linha 26); `worker/banco/trt-aviso.mjs` linhas 53 e 76 (`copiaDaMensagemPor` no indeferimento e no aviso); `adaptador/apps-script/Nucleo.js` linhas 75–81 (a lista `DESTINOS_PERMITIDOS` só vale quando `ambiente !== 'producao'`)
- **Cenário:** aluno autenticado envia o trancamento com `email_contato` de um terceiro. A equipe indefere com motivo. O adaptador em produção entrega PARA o e-mail da sessão e CC o terceiro, com o primeiro nome e o motivo, a partir da conta institucional.
- **Prova executada:** teste “adaptador: em produção o CC…” grava o CC `terceiro@exemplo.invalid` e o corpo com `Motivo:`. O mesmo CC com ambiente de homologação e lista só do aluno volta `DESTINO_NAO_PERMITIDO` e não chama o Gmail. Teste “API: indeferimento copia o motivo…” grava no D1 local o CC e o corpo `TRT.AVISO` com o motivo fictício. A repetição do `execucao_id` por outra conta não devolve esse texto.
- **Impacto:** a conta do Serviço de Graduação escreve para um endereço que o aluno escolheu. O recibo em si não leva a justificativa (o teste de produto `tests/banco/p4_trt.test.mjs` já cobre isso), mas já sai no envio do pedido, não só quando a equipe escreve. O aviso e o indeferimento levam o motivo. Segunda passada: HAB, EXC e TRP não copiam um contato livre; o CC aberto é do TRT. A severidade continua alta. Enquanto o TRT estiver em ENSAIO (`PORTAL_REAL=1` sem `TRT_LIBERADO=1`), `emEnsaio` não enfileira o recibo.
- **Correção proposta:** no Worker, o CC só se o endereço for o e-mail USP ou o alternativo atual da mesma pessoa. No adaptador, aplicar `DESTINOS_PERMITIDOS` também em produção, ou uma lista de domínios fechada, nos três papéis (PARA, CC, CCO). Não colocar o motivo num CC que o aluno digitou livremente.

### S-02 — texto do motor SQL na resposta ao cliente

- **Severidade:** média
- **Prova:** provado
- **Onde:** `worker/banco/d1.mjs` por volta da linha 40 (`erro: String(e.message)`); `worker/banco/unidade.mjs` `decidir`, quando `!res.ok` devolve `motivo: res.erro`; `worker/banco/api.mjs` `resposta` inclui `motivo` no JSON
- **Cenário:** uma escrita estoura um gatilho ou uma restrição. O cliente autenticado recebe o texto cru.
- **Prova executada:** gatilho `BEFORE INSERT ON trt_pedidos` com `RAISE(ABORT, 'falha sintetica do ensaio')`. O HTTP não é 200 e o JSON contém essa frase. O pedido não fica gravado.
- **Impacto:** mensagem interna, e em falhas reais do SQLite o trecho do SQL, sai para quem chamou a API. O ensaio não mostrou dado de outra pessoa dentro dessa frase.
- **Correção proposta:** para o cliente, `FALHA` com um código estável. O detalhe do motor fica só no log do Worker, sem corpo do pedido, sem e-mail e sem token.

### S-03 — HTML do portal sem CSP, sem anti-frame e sem nosniff

- **Severidade:** média
- **Prova:** provado (cabeçalhos). Não há XSS explorado.
- **Onde:** `laboratorio/trt-demo/worker.mjs` linhas 45–48 (só `Cross-Origin-Opener-Policy` e `Referrer-Policy`); `src/ui/google-login.js` carrega `https://accounts.google.com/gsi/client`; `innerHTML` em `src/main.js` e nos módulos de formulário
- **Cenário:** o documento do portal real (`PORTAL_REAL=1`) é servido sem Content-Security-Policy, sem `X-Frame-Options` e sem `X-Content-Type-Options`.
- **Prova executada:** teste “portal: o HTML real não traz CSP…”. Com `PORTAL_REAL=1`, a resposta não tem os três cabeçalhos e tem `Referrer-Policy`.
- **Impacto:** o cookie de sessão é HttpOnly e SameSite=Strict, então um iframe de outro site não leva o cookie. Um XSS na própria origem chamaria a API com `credentials: 'include'`. Nas telas que li, nome, e-mail, protocolo e motivo passam por `esc()` (`src/ui/escape.js`). O helper `btn` em `src/ui/trt-gerenciador.js` linha 4 (e os equivalentes de HAB, EXC e TRP) interpola o rótulo sem `esc`. Os chamados que vi usam texto fixo. Isso é latente, não um XSS demonstrado.
- **Correção proposta:** em toda resposta HTML, `Content-Security-Policy` com `default-src 'self'`, `script-src` explícito incluindo o GIS, `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`; `X-Content-Type-Options: nosniff`. Escapar o rótulo de `btn`.

### S-04 — fallback depois do prazo não copia nem esses cabeçalhos

- **Severidade:** baixa
- **Prova:** provado
- **Onde:** `laboratorio/trt-demo/worker.mjs` linhas 13 e 42–44. `ENCERRA_EM` é `2026-12-02T03:00:00.000Z`. Se não é portal real, o prazo passou, não é equipe e o caminho parece HTML, a função devolve o asset **antes** de montar os cabeçalhos.
- **Cenário:** demonstração antiga, depois do prazo, ainda entrega HTML. A API dessa demonstração responde 410 (`DEMONSTRACAO_ENCERRADA`), mais adiante no mesmo arquivo.
- **Prova executada:** o mesmo teste do S-03, segundo `fetch` sem `PORTAL_REAL`. `Referrer-Policy` vem nulo.
- **Impacto:** limitado à demonstração encerrada, não ao portal com `PORTAL_REAL=1`.
- **Correção proposta:** aplicar os cabeçalhos do S-03 também nesse retorno.

### S-05 — `nbf` do token não é conferido

- **Severidade:** baixa
- **Prova:** provado
- **Onde:** `worker/banco/google.mjs` linhas 75–76. Há checagem de `exp` (com 60 s) e de `iat` no futuro. Não há checagem de `nbf`.
- **Cenário:** token RS256 válido, `iat` no passado, `exp` no futuro e `nbf` um dia à frente.
- **Prova executada:** teste “token: nbf no futuro é aceito…”. `verificar` devolve `ok: true`.
- **Impacto:** um token que o Google marcou para valer só depois seria aceito. O Google Identity Token nem sempre traz `nbf`. Não contorna assinatura, emissor nem público.
- **Correção proposta:** recusar se `nbf` for número e `agora` for menor que `nbf` menos a mesma margem de 60 s.

### S-06 — índice único da migration 0048

- **Severidade:** informativa
- **Prova:** a hipótese de 01/12 não se reproduziu no esquema entregue
- **Onde:** `migrations/0003_pes_cadastro_unico.sql` linha 85 (`endereco` é `PRIMARY KEY`); `migrations/0048_pes_gerenciador.sql` linha 14 (`CREATE UNIQUE INDEX pes_emails_endereco_pessoa ON pes_emails (endereco, pessoa_id)`)
- **O que foi dito:** o índice falharia se já houvesse duplicatas do par.
- **O que o ensaio mostrou:** com a PK, o segundo `INSERT` do mesmo endereço falha antes. O `CREATE UNIQUE INDEX` passa. Ele só falha num tabela **sem** PK já carregada com o par repetido (teste 7). No banco migrado até a 0060, a PK e o índice coexistem (teste 12).
- **Correção proposta:** nenhuma na migration já publicada. Se algum banco foi montado fora dessas migrations, conferir duplicata de `endereco` antes de aplicar a 0048. Não apagar a PK: ela é o que impede o mesmo e-mail em duas pessoas (`ACE-R07`).

### S-07 — e-mail alternativo é credencial, inclusive Workspace de outro domínio

- **Severidade:** informativa (decisão já tomada; efeito registrado)
- **Prova:** a rota está provada; a guarda no batch foi lida, não reexecutada aqui
- **Onde:** `worker/banco/google.mjs` `rotaDeEntrada` linhas 115–125; `worker/banco/unidade.mjs` `CONTA_CADASTRADA` linhas 104–109; `worker/banco/pessoas-regras.mjs` `pessoaDoEmailAtual`
- **Efeito:** com `PORTAL_REAL=1` e `LOGIN_EMAIL_ALTERNATIVO=1`, Gmail sem `hd` e qualquer conta Workspace cujo e-mail termina com `@` + `hd` entram na rota `CADASTRO`. A guarda exige que esse endereço seja o contato USP ou o alternativo atual. Yahoo (sem `hd` e sem ser gmail) continua `DOMINIO_NAO_PERMITIDO` (teste “rota: Workspace fora da lista…”). Sem os dois flags, o mesmo Workspace de fora leva `DOMINIO_NAO_PERMITIDO`.
- **Impacto:** gravar o alternativo na ficha entrega o login a quem controla aquela conta Google. Pontos e o sufixo `+` não são normalizados: isso fecha a variante, e pode impedir o dono legítimo se o cadastro não for o e-mail primário que o Google devolve.
- **Correção proposta:** nenhuma mudança de regra sem decisão nova. Na ficha, deixar explícito que o alternativo passa a ser acesso. O teste de produto `laboratorio/pessoas-reais/login-alternativo.test.mjs` cobre o fluxo; não foi reexecutado nesta rodada.

### S-08 — o worker do banco não repete a lista de operações do portal

- **Severidade:** informativa
- **Prova:** inferido (leitura; os portais publicados não foram consultados)
- **Onde:** `worker/banco/index.mjs` linhas 13–16 entregam `criarApi` sem filtro de código; `laboratorio/trt-demo/worker.mjs` linhas 15–28 e 76 limitam o que o navegador chama; `laboratorio/pessoas-reais/operacao.mjs` aponta `main` para `laboratorio/trt-demo/worker.mjs`
- **Impacto:** se alguém publicar o worker do banco como origem do navegador, a lista do piloto não existe. Sessão, perfil e guarda do batch continuam. A rota do adaptador nesse worker também fica na mesma origem.
- **Correção proposta:** manter o navegador só no worker do portal. Se o worker do banco precisar de URL própria, não colocar `ORIGENS` de navegador nele, ou repetir a lista.

### S-09 — `drive_arquivo_id` sem o mesmo filtro de caracteres da pasta

- **Severidade:** baixa
- **Prova:** inferido
- **Onde:** `worker/banco/modulos/doc.mjs` linha 124 (`DRIVE_ID` para a pasta) e linha 216 (o arquivo só exige tamanho 10–200)
- **Impacto:** o id de arquivo vai para coluna, não para a query do Drive montada com aspas em `adaptador/apps-script/Codigo.js` linha 69 (`acharPorPropriedade`). O id de pasta, que entra nessa query, passa pelo regex. Não demonstrei injeção.
- **Correção proposta:** usar `DRIVE_ID` também em `drive_arquivo_id`.

### S-10 — varredura de segredos no Git

- **Severidade:** informativa
- **Prova:** varredura por padrão, não uma garantia absoluta
- **O que foi procurado** em todo o histórico (`git log --all -G`), sem imprimir valor: chave privada PEM, `AIza`, `AKIA`, `ghp_`, token Slack `xox`, JWT `eyJ…`. **Nenhum commit** casou. `.env.example` só tem `VITE_BANCO_URL` e `VITE_GOOGLE_CLIENT_ID` vazios. `.gitignore` cobre `.env`, `.env.*` e `.dev.vars`.
- **E-mails na árvore:** os que o classificador marcou são placeholder (`gradip@`, `nome@`, `contato@`, `teste@`) ou fixture de teste (`.invalid`, `ensaio`, `ficticio`). Não copio endereço para este relatório.
- **Correção proposta:** nenhuma.

### S-11 — a demonstração sem portal real recusa a API depois de 02/12/2026 03:00 UTC

- **Severidade:** informativa
- **Prova:** provado
- **Onde:** `laboratorio/trt-demo/worker.mjs` linha 13 (`ENCERRA_EM`) e a recusa `DEMONSTRACAO_ENCERRADA` 410 para quem não é `PORTAL_REAL` nem portal de equipe com pessoas ativas
- **Prova executada:** `tests/navigation/browser.test.mjs`, com build local e Chromium, `POST /api/sessao` → 410 em vez de 200
- **Impacto:** a demonstração antiga fechou no relógio, como o código manda. Não é bypass. O portal real não passa por esse prazo. A nota de 01/12 sobre falha dos testes de navegador desde o B2 não foi reencontrada como asserção de tela: em 01/12 o prazo ainda não tinha vencido, e hoje o teste para no 410.
- **Correção proposta:** se a demonstração sem `PORTAL_REAL` ainda precisar abrir, o prazo é decisão do responsável. O teste de navegação precisa de relógio congelado ou de build com `PORTAL_REAL`, senão quebra sozinho a partir dessa data.

### S-12 — ano de ingresso do trancamento é o que o aluno manda

- **Passada:** segunda
- **Severidade:** média
- **Prova:** provado
- **Onde:** `worker/banco/modulos/trt.mjs` por volta da linha 68. A pré-condição só exige ano não nulo e menor ou igual ao ano do relógio do banco. Não compara com `pes_vinculos_aluno`.
- **Cenário:** o vínculo do aluno fictício é 2024. O JSON manda `ingresso_ano: 2000`.
- **Prova executada:** `passada2.test.mjs`, “o ano de ingresso gravado é o do cliente”. HTTP 200 e `trt_pedidos.ingresso_ano_informado = 2000`.
- **Impacto:** a equipe pode decidir com um ano que não é o do cadastro. Nome e Nº USP continuam conferidos, salvo `divergencia: true`, que deixa a identificação pendente.
- **Correção proposta:** gravar o ano do vínculo ativo. Se o aluno discordar, o mesmo caminho de `divergencia`, sem aceitar um inteiro solto.

### S-13 — um login novo não encerra a sessão anterior

- **Passada:** segunda
- **Severidade:** baixa
- **Prova:** provado
- **Onde:** `ACE.SESSAO.INICIAR` em `worker/banco/modulos/ace.mjs` insere outra sessão e não atualiza as abertas do mesmo sujeito. `ACE.SESSAO.ENCERRAR` só fecha o id do cookie.
- **Prova executada:** dois logins do mesmo `sub`. Os dois cookies ainda consultam o formulário (HTTP 200).
- **Impacto:** cookie roubado segue válido até o prazo absoluto (8 h ou 12 h), até bloqueio, ou até a troca de e-mail que revoga. Entrar de novo não corta o outro.
- **Correção proposta:** no mesmo batch do login, encerrar as outras sessões abertas daquela identidade, ou oferecer “sair de todos os lugares”.

### S-14 — a API do banco ainda emite bilhete avulso e aceita nome com caminho

- **Passada:** segunda
- **Severidade:** média
- **Prova:** provado
- **Onde:** `worker/banco/modulos/doc.mjs` `DOC.BILHETE.EMITIR`, validação do nome nas linhas 138–139 (só o tamanho). A lista do portal em `laboratorio/trt-demo/worker.mjs` não contém esse código. O anexo de formulário (`anexosNoEnvio`) monta o nome no servidor e limpa `\ / : * ? " < > |`.
- **Cenário:** conta de aluno na API do banco, sem passar pela lista do portal, pede bilhete para o tipo `RG` com nome `../segredo.pdf`.
- **Prova executada:** HTTP 200, `devolvido.bilhete` presente, e o nome gravado é `../segredo.pdf`. O `validar` também aceita um nome com byte nulo. O fonte do portal não cita `DOC.BILHETE.EMITIR`.
- **Impacto:** o envio avulso que saiu do portal continua na API crua. O arquivo ainda é da pessoa da sessão, não de outra. O nome vai para o Drive se esse bilhete for usado. Quem só entra pelo portal publicado não chama essa operação, porque a lista recusa antes.
- **Correção proposta:** desativar `DOC.BILHETE.EMITIR` e `DOC.ARQUIVO.RECEBER` no catálogo, ou exigir o mesmo nome gerado no servidor. Rejeitar barra, barra invertida e caractere de controle.

### S-15 — Reply-To não entra na lista de destinos

- **Passada:** segunda
- **Severidade:** baixa
- **Prova:** provado
- **Onde:** `adaptador/apps-script/Nucleo.js` linhas 74–85 conferem PARA, CC e CCO. `responder_para` segue para o Gmail sem essa lista. O Worker só checa o formato de `RESPONDER_PARA_GRADUACAO` (`trt-aviso.mjs`).
- **Prova executada:** homologação com lista só `aluno@exemplo.invalid` e `responder_para` `fora@exemplo.invalid`. O envio é `SUCESSO` e o mock recebe esse Reply-To.
- **Impacto:** um valor errado na configuração responde para fora da lista de teste. Não é campo do aluno.
- **Correção proposta:** incluir o Reply-To na mesma conferência de destinos.

### S-16 — exceção do Gmail depois da marca ENVIANDO não reenvia

- **Passada:** segunda
- **Severidade:** baixa
- **Prova:** provado
- **Onde:** `Nucleo.js` linhas 82–88. A propriedade vira `ENVIANDO` antes do envio. Qualquer exceção volta `INCERTO`. A chamada seguinte, sem `reenvio_autorizado`, não chama o Gmail de novo.
- **Prova executada:** o mock lança erro na primeira vez (`n` fica 1). A segunda execução continua `INCERTO` e `n` continua 1.
- **Impacto:** queda antes de o Gmail aceitar a mensagem trava o aviso até a equipe confirmar o reprocesso. Se a equipe confirmar e a primeira mensagem tiver saído, sai outra. É o troca documentado em INT-R05, com o detalhe de que o `catch` não distingue “não chegou a enviar” de “pode ter enviado”.
- **Correção proposta:** se der para saber que o Gmail não aceitou a mensagem, devolver `FALHA_REPROCESSAVEL` em vez de `INCERTO`.

### S-17 — a busca no Drive cola o id da pasta na consulta

- **Passada:** segunda
- **Severidade:** baixa
- **Prova:** a concatenação está provada; o alcance até um id malicioso é inferido
- **Onde:** `adaptador/apps-script/Codigo.js` linha 69. `pastasComTrecho` (linha 76) tira o que não é dígito. Os ids gravados pela ficha e por `DOC.BILHETE.CONCLUIR` para pasta usam `^[A-Za-z0-9_-]{10,200}$`.
- **Prova executada:** o fonte contém `"'" + pasta + "' in parents"`. Com um id fictício que tem aspas, a string da consulta ganha `or name contains`.
- **Impacto:** hoje os escritores que achei não deixam aspas nesse id. Um id gravado por fora desse filtro passaria a busca com a conta institucional.
- **Correção proposta:** recusar id fora do regex antes de montar `q`, nos dois lados.

### S-18 — arquivo com cabeçalho PDF e HTML no resto é aceito como PDF

- **Passada:** segunda
- **Severidade:** baixa
- **Prova:** provado
- **Onde:** `worker/banco/modulos/doc.mjs` `formatoPeloConteudo` e o equivalente em `Nucleo.js` linhas 193–201. Os dois olham só os primeiros bytes.
- **Prova executada:** bytes `%PDF-` seguidos de `<script>` devolvem `PDF` nos dois.
- **Impacto:** o Drive recebe o arquivo como o adaptador gravou. A prévia é do Google, não uma página nossa. Não é execução no portal.
- **Correção proposta:** manter a assinatura e, se a equipe for abrir no navegador fora do Drive, servir com o tipo certo e `nosniff` (já pedido no S-03 para o HTML do portal).

### S-19 — npm audit: três altas só na ferramenta de desenvolvimento

- **Passada:** segunda
- **Severidade:** informativa
- **Prova:** provado no relatório do npm, não no runtime do aluno
- **Onde:** `npm audit` em 02/12/2026. Cadeia `wrangler` (dependência direta de desenvolvimento) → `miniflare` → `ws` 8.0.0–8.22.2, negação de serviço por pong sem limite. 0 críticas. O `package.json` do portal não declara dependência de produção além do que o audit contou como ferramenta.
- **Impacto:** não entra no bundle do aluno. Afeta quem roda o wrangler nesta máquina.
- **Correção proposta:** subir o wrangler quando a pinagem `4.162.0` de `laboratorio/pessoas-reais/operacao.mjs` (linha 47) for revista. Hoje o script recusa outra versão (`VERSAO_WRANGLER_DIVERGENTE`), o que é fechado, não um furo.

### S-20 — a equipe pode decidir disciplina fora da ordem de preferência

- **Passada:** segunda
- **Severidade:** baixa
- **Prova:** inferido
- **Onde:** `worker/banco/modulos/exc.mjs` `EXC.ITEM.DECIDIR` por volta da linha 183, e o equivalente em `trp.mjs`. A condição é “item pendente”, não “é o de menor ordem ainda pendente”. A última decisão conclui o pedido.
- **Impacto:** quem tem perfil de equipe pode concluir pela última disciplina sem ter passado pela primeira da preferência. Não é o aluno. Não medi um HTTP desta operação nesta passada; a leitura do SQL é a evidência.
- **Correção proposta:** se a ordem de preferência for regra, a pré-condição exige que não exista item pendente com `ordem` menor.

### Controles lidos que não viraram achado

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



---

# Parte III — segunda passada completa

## Relatório complementar — segunda passada

02/12/2026, noite. Mesma base `d40dfe4a17aefa8da3ea748d3662c379bb5ed397`. Partida desta passada: `a3aec64dfe020b386fce907c4a19fd7ab3fd1e93`. O veredito das duas passadas continua **seguro com condições**.

### Escopo e método

Reli o adaptador (`Nucleo.js` e `Codigo.js` inteiros), as rotas do `worker/banco/api.mjs`, do `index.mjs` (cron) e do `laboratorio/trt-demo/worker.mjs`, os envios e decisões de TRT, HAB, EXC e TRP, o módulo `doc`, a guarda em `unidade.mjs`, o expurgo em `aud.mjs`, o importador `sqlValor` e o operador `operacao.mjs`. Para cada suspeita nova houve teste em `testes/passada2.test.mjs`, salvo onde a nota diz inferido.

Não houve Cloudflare, D1 remoto, Google, portal publicado, segredo, correção de produto nem merge.

### Tabela de rotas

Papel “portal” é a lista em `laboratorio/trt-demo/worker.mjs`. “Banco” é `criarApi` sem essa lista. CSRF é origem permitida + `X-Gradip-Requisicao: 1` + JSON, em `sessao.mjs`.

| Rota | Método | Quem | Autorização | CSRF | Entrada | Lacuna |
|---|---|---|---|---|---|---|
| `/api/sessao` | POST | navegador | token Google, rota, guarda do batch | sim | objeto com `credencial` | `nbf` não entra (S-05) |
| `/api/sessao` | DELETE | sessão | `ACE.SESSAO.ENCERRAR` só dessa sessão | sim | corpo ignorado | não derruba as outras sessões (S-13) |
| `/api/sessao/consultar` | POST | sessão | sessão aberta; o alvo é o cookie | sim | corpo tem de ser `{}` | nenhuma achada |
| `/api/navegacao` | POST | sessão | insert confere sessão, prazo e conta não bloqueada | sim | `limparEventoDeNavegacao` descarta o resto | o portal responde 404; o banco aceita (S-08) |
| `/api/operacoes/CODIGO` | POST | sessão | catálogo, perfil ou conta, guarda no batch | sim | `validar` de cada operação | o banco não tem a lista do portal (S-08, S-14) |
| `/api/*` | OPTIONS | navegador | origem na lista | o preflight injeta o cabeçalho para testar a origem | métodos POST e DELETE | origem estranha fica 403, sem `Allow-Origin` |
| `/api/adaptador/reservar` | POST | adaptador | Bearer, audiência, `int_clientes`, tipo | não; é Bearer | até 10, UUID, versão | aluno com cookie não entra |
| `/api/adaptador/concluir` | POST | adaptador | reserva vigente e do mesmo cliente | não | resultado e retorno com forma | conclusão perdida deixa a tarefa até o fim do prazo |
| `/api/adaptador/bilhetes/usar` | POST | adaptador | cliente com `DRIVE.ARQUIVO.ENVIAR` | não | bilhete de 43 caracteres | no portal, só com `ENVIO_DIRETO=1` |
| `/api/adaptador/bilhetes/concluir` | POST | adaptador | transferência daquele documento | não | SHA-256; pasta com regex; arquivo só tamanho (S-09) | |
| outro `/api/` | * | — | 404 | sim, se passou da origem | | |
| `/api/catalogo/formularios` | GET | anônimo, portal aluno | `FORMULARIOS_ATIVO=1` | não se aplica | recusa query string | não devolve pessoa |
| `/__demo/contexto` | GET | anônimo | marca do banco confere | não se aplica | | devolve a URL do Web App se o envio está aberto; a URL não é senha |
| estático e fallback | GET, HEAD | anônimo | prazo da demonstração | | | sem CSP (S-03); fallback sem os outros cabeçalhos (S-04); API da demonstração 410 depois do prazo (S-11) |
| cron `*/5 * * * *` | relógio | rotina | identidade de rotina, sem HTTP | | | sela e expira sessão |
| cron `15 9 * * *` | relógio | rotina | idem | | | âncora, encerra bilhete vencido, reconcilia, apaga navegação com mais de 30 dias |
| outro cron | relógio | rotina | cai na rotina frequente | | | não eleva privilégio |
| `doPost` do Apps Script | POST | anônimo | bilhete; `ENVIO_DIRETO=ABERTO` | não há cookie | `conferirEnvio` | não encaminha reserva nem conclusão |
| `cicloDoAdaptador` | gatilho | conta de execução | trava de 1 s | | | se a trava falha, o ciclo não roda |
| `ensaioConclusaoPerdida` | editor | só `AMBIENTE=homologacao` | trava | | | não é URL |
| `diagnosticoIdentidade` | editor | | | | | loga `aud`, `iss`, `exp`, `email_verified`; não loga e-mail nem token |

Lacunas que viraram achado estão na coluna da direita. O restante da tabela foi lido e não gerou achado novo.

### Fila e adaptador

O ciclo reserva, executa e conclui uma tarefa por vez (`Nucleo.js` `ciclo`). A reserva no banco só grava se `id` e `versao` ainda batem (`int.mjs`, por volta da linha 198). Duas reservas da mesma linha: uma não muda. Se o adaptador cai depois de executar e antes de concluir, a tarefa fica `EM_EXECUCAO` até `reservada_ate`. Depois disso volta a ser candidata. E-mail com reserva vencida vai a `ENVIO_INCERTO` e `FALHA_DEFINITIVA`, sem segundo envio automático. Arquivo no Drive é achado pela propriedade `gradipTarefa` ou `gradipDocumento` antes de criar outro.

Quem enfileira: o batch de uma operação já autorizada (recibo do aluno, aviso da equipe, âncora da rotina). O adaptador não cria tarefa; só reserva e conclui as do seu cliente. Conta de aluno em `/api/adaptador/reservar` não tem o Bearer e leva 401.

O que a segunda passada mediu de novo está em S-15, S-16, S-17 e S-18.

### Achados novos

Os textos longos estão em `ACHADOS.md`. Aqui, o mínimo para ler sem o outro arquivo.

#### S-12 — ano de ingresso do cliente

- **Severidade:** média. **Prova:** provado.
- **Onde:** `worker/banco/modulos/trt.mjs`, pré-condição `ano_ingresso_valido`, por volta da linha 68.
- **Evidência:** vínculo 2024, JSON com 2000, HTTP 200, coluna `ingresso_ano_informado` = 2000. `passada2.test.mjs`.
- **Impacto:** a equipe vê um ano que não é o do cadastro.
- **Correção:** gravar o ano do vínculo.

#### S-13 — sessão anterior sobrevive ao login novo

- **Severidade:** baixa. **Prova:** provado.
- **Onde:** `ACE.SESSAO.INICIAR` não encerra as outras; `ACE.SESSAO.ENCERRAR` fecha uma.
- **Evidência:** dois cookies do mesmo sujeito, os dois com HTTP 200 em `TRT.FORMULARIO.CONSULTAR`.
- **Impacto:** cookie copiado vale até 8 h ou 12 h, ou até bloqueio.
- **Correção:** encerrar as outras sessões no login, ou “sair de todos”.

#### S-14 — bilhete avulso na API do banco

- **Severidade:** média. **Prova:** provado.
- **Onde:** `doc.mjs` `DOC.BILHETE.EMITIR`, linhas 136–139. O portal não lista o código (`trt-demo/worker.mjs`).
- **Evidência:** aluno fictício recebe HTTP 200, bilhete em `devolvido`, nome gravado `../segredo.pdf`. O validador também aceita byte nulo no nome.
- **Impacto:** o envio avulso que saiu do portal continua na API crua. Não é IDOR: o documento fica na pessoa da sessão. Quem só usa o portal não chega nessa operação.
- **Correção:** desativar a operação ou gerar o nome no servidor e barrar `\`, `/` e controle.

#### S-15 — Reply-To fora da lista

- **Severidade:** baixa. **Prova:** provado.
- **Onde:** `Nucleo.js` linhas 74–85.
- **Evidência:** homologação com lista só do aluno; `responder_para` de outro domínio é enviado.
- **Correção:** conferir o Reply-To junto com PARA, CC e CCO.

#### S-16 — exceção do Gmail vira incerto e não reenvia

- **Severidade:** baixa. **Prova:** provado.
- **Onde:** `Nucleo.js` linhas 82–88.
- **Evidência:** a primeira chamada lança erro; a segunda não chama o Gmail. As duas voltam `INCERTO`.
- **Impacto:** falha antes do aceite trava o aviso. Reprocesso manual pode duplicar se a primeira chegou a sair. O desenho evita o duplo envio automático. Está certo nisso e largo no `catch`.
- **Correção:** `FALHA_REPROCESSAVEL` quando der para saber que não houve aceite.

#### S-17 — consulta do Drive com id colado

- **Severidade:** baixa. **Prova:** concatenação provada; uso com id malicioso inferido.
- **Onde:** `Codigo.js` linha 69.
- **Evidência:** o fonte concatena `pasta` entre aspas. Um id com aspas muda a consulta. Os escritores que li usam regex sem aspas.
- **Correção:** não concatenar; rejeitar id fora do regex.

#### S-18 — PDF com HTML depois do cabeçalho

- **Severidade:** baixa. **Prova:** provado.
- **Onde:** `formatoPeloConteudo` no Worker e no `Nucleo.js`.
- **Evidência:** `%PDF-` + `<script>` devolve `PDF` nos dois.
- **Impacto:** a prévia é do Drive, não do nosso HTML.
- **Correção:** nenhuma além do `nosniff` do S-03.

#### S-19 — npm audit

- **Severidade:** informativa. **Prova:** provado no relatório do npm.
- **Onde:** `ws` via `miniflare` via `wrangler` de desenvolvimento. 3 altas, 0 críticas.
- **Impacto:** não está no bundle do aluno. O operador ainda exige wrangler `4.162.0` e recusa outra versão.
- **Correção:** quando a pinagem for revista, subir o wrangler.

#### S-20 — decisão de disciplina fora de ordem

- **Severidade:** baixa. **Prova:** inferido.
- **Onde:** `exc.mjs` `EXC.ITEM.DECIDIR` por volta da linha 183 e o equivalente do TRP.
- **Evidência:** a pré-condição é “pendente”, não “menor ordem pendente”. Não houve HTTP desta operação nesta passada.
- **Impacto:** a equipe pode fechar o pedido pela última disciplina. O aluno não chama essa operação (perfil + portal EQUIPE). O teste da segunda passada mostrou o aluno levando 403 em `TRT.PEDIDO.CONCLUIR`.
- **Correção:** só se a ordem de preferência for obrigatória.

### Revisão dos achados 1 a 11

| ID | O que a segunda passada fez |
|---|---|
| S-01 | Severidade **alta** mantida. O CC livre é do TRT (recibo no envio e motivo no indeferimento). HAB, EXC e TRP não copiam contato digitado. O mandato antigo pedia o mesmo desenho nos quatro; isso foi corrigido no texto. |
| S-02 | Mantido, média, provado. Nenhuma rota nova devolve menos texto de erro. |
| S-03 | Mantido, média. Não apareceu XSS novo. `link_jupiter` só aceita `https://` (`shared/disciplinas.mjs` linha 34) e na ficha é campo, não link solto. |
| S-04 | Mantido, baixa. |
| S-05 | Mantido, baixa. Emissor, público e `alg: none` continuam como na primeira passada. Não há confusão HMAC/RSA: a chave importada é RSASSA e `alg` tem de ser RS256. |
| S-06 | Mantido. A hipótese da 0048 segue não reproduzida. |
| S-07 | Mantido, informativa. Decisão do responsável. |
| S-08 | Mantido e ficou concreto no S-14: a lista do portal é o que segura o bilhete avulso. |
| S-09 | Mantido, baixa, inferido. O S-17 é a consulta; o S-09 é o id de arquivo sem o regex. |
| S-10 | A varredura por padrão no histórico (PEM, `AIza`, `AKIA`, `ghp_`, Slack, JWT) continua sem commit. Não repeti valor. |
| S-11 | Mantido. O 410 do teste de navegação é esse prazo, não uma falha de tela do B2. |

Nenhuma severidade dos 1–11 subiu ou desceu.

### O que a fila faz se o adaptador cai

| Momento da queda | Efeito |
|---|---|
| Antes de reservar | Nada muda. |
| Depois de reservar, antes de executar | No fim do prazo a tarefa volta. E-mail vira incerto e não reenvia sozinho. |
| Durante o Gmail, com exceção | `INCERTO`, propriedade `ENVIANDO`, segundo ciclo não envia (S-16). |
| Gmail ok, conclusão perdida | Igual à reserva vencida: incerto, sem segundo envio, até a equipe confirmar reprocesso. |
| Drive ok, conclusão perdida | A propriedade `gradipDocumento` / `gradipTarefa` acha o arquivo na tentativa seguinte. |
| `doPost` no meio do upload | A trava solta no `finally`. O bilhete fica em transferência até o prazo curto; a outra apresentação leva `TRANSFERENCIA_EM_CURSO` ou, depois, pode retomar pelo hash. |

### Operação e segredos

`laboratorio/pessoas-reais/operacao.mjs` não escreve no remoto sem `--executar`. Confere conta, nome do banco e UUID antes. Apaga token de API do ambiente do processo. Recusa wrangler que não seja `4.162.0`. `sqlValor` duplica aspas simples. Isso segurou. O risco que sobra é operacional: o alvo está fixo nos nomes `gradip-plataforma-beta` e `gradip-servidores-beta`. Não executei o script.

### O que segue sem cobertura

- Google, Drive, Gmail, D1 remoto, portais no ar, runtime `06949b7`.
- Corrida de dois adaptadores de verdade. A versão no batch foi lida, não medida com dois processos.
- HTTP de `EXC.ITEM.DECIDIR` e `TRP.ITEM.DECIDIR` (S-20 ficou inferido).
- `tests/trt/browser.test.mjs` não terminou na primeira passada e não foi repetido.
- Varredura de segredo é por padrão, não leitura ocular de cada blob do histórico.

### Veredito consolidado

**Seguro com condições.**

As condições da primeira passada continuam. A segunda acrescenta: não tratar o ano de ingresso informado como o do cadastro (S-12); não expor a API do banco ao navegador enquanto `DOC.BILHETE.EMITIR` existir (S-14). O bloqueio principal da virada com e-mail real continua sendo o S-01.



---

# Parte IV — mapa anterior de fluxos

## Mapa de fluxos — auditoria 02/12/2026

Base `d40dfe4`. Classe no sentido do projeto: N1 identificador técnico, N2 pessoal, N3 texto restrito, N4 segredo. “Linha” é o ponto em que o salto foi conferido, não o único.

### Login

| Salto | Dado | Classe | Credencial | Barreira | Onde |
|---|---|---|---|---|---|
| Navegador → GIS | nenhum segredo nosso | — | cliente OAuth público | script em `accounts.google.com` | `src/ui/google-login.js` |
| Navegador → `POST /api/sessao` | JWT de identidade | N4 em trânsito, não gravado | o token | origem na lista, `X-Gradip-Requisicao: 1`, `application/json` | `worker/banco/sessao.mjs` `conferirRequisicao`; o portal repete a origem em `laboratorio/trt-demo/worker.mjs` |
| Worker confere o JWT | `iss`, `aud`, `exp`, `iat`, `email_verified`, `sub`, `email`, `hd` | N4 / N2 | chaves JWKS do Google | RS256, emissor, público, prazo. `nbf` não entra (S-05) | `worker/banco/google.mjs` |
| Rota | Workspace, Gmail ou CADASTRO | N1 | configuração do Worker | domínio ou, no opt-in, contato atual | `rotaDeEntrada`; guarda em `unidade.mjs` `CONTA_CADASTRADA` |
| Worker → D1 | hash SHA-256 do cookie, `sub`, e-mail de login | N4 o hash; N2 o e-mail | sessão nova | batch `ACE.SESSAO.INICIAR`; e-mail não vai para o evento | `worker/banco/modulos/ace.mjs` |
| Resposta | `Set-Cookie` | N4 | cookie `__Host-` | HttpOnly, Secure, SameSite=Strict, Path=/, sem Domain | `sessao.mjs` linhas 36–40 |

Quem lê: o titular, no cookie. Quem altera a sessão: o próprio (`DELETE /api/sessao`) ou a equipe ao bloquear, revogar perfil ou trocar o e-mail que deixou de ser contato (`acessosAposTrocaEmail`).

### Sessão no meio do uso

Cada operação de perfil ou de conta passa de novo por conta não bloqueada, sessão aberta e, na escrita, conta pessoal (`unidade.mjs` `CONTA_ATIVA`, `SESSAO_ABERTA`, `CONTA_PESSOAL`). O prazo é absoluto (`expira_em` na criação); `tocarSessao` não empurra o fim. Portal da origem diferente do portal gravado: `PORTAL_DIVERGENTE`.

### Formulário do aluno (TRT, HAB, EXC, TRP)

| Salto | Dado | Classe | Credencial | Barreira | Onde |
|---|---|---|---|---|---|
| Página → `*.FORMULARIO.CONSULTAR` | a própria ficha | N2 | cookie | portal ALUNO; histórico por `CONTAS_DA_PESSOA` (TRT) ou `DA_PESSOA` (HAB, EXC, TRP) | módulos `trt.mjs`, `hab.mjs`, `exc.mjs`, `trp.mjs` |
| Página → `*.PEDIDO.ENVIAR` | nome, Nº USP, textos, `email_contato` no TRT | N2 / N3 | cookie | validação no Worker; chave de envio; serviço aberto no relógio do banco; pessoa do ator, não do JSON | `sol.mjs` `recebimento`; `janelas-servicos.mjs` `servicoAberto` |
| D1 | pedido, texto restrito, fila de e-mail | N2 / N3 | marca do batch | justificativa em `sol_textos_restritos`; não volta na consulta do aluno | TRT `FORMULARIO.CONSULTAR` |
| Equipe → ficha | justificativa, notas | N3 | perfil + portal EQUIPE | `exige: PERFIL`; escopo do TRT é o portal, não a unidade (`ACE.PERFIL.SALVAR` recusa escopo no módulo `trt`) | `trt.mjs` `PEDIDO.ABRIR` |

Id do pedido é UUID escolhido pelo cliente e recusado se já existe. Não é sequência. IDOR provado no TRT (teste 8). HAB, EXC e TRP usam o mesmo `recebimento` e `DA_PESSOA` na leitura do aluno; a ficha da equipe não filtra por unidade. Inferido: o mesmo isolamento de titular, sem um segundo teste HTTP nesta rodada para HAB/EXC/TRP.

`divergencia: true` impede `CONFIRMADA` e impede concluir até decisão da equipe. O nome informado aparece para a equipe quando não há `solicitante_pessoa_id`. Não é troca de pessoa.

### Gerenciadores e catálogo

| Fluxo | Quem altera | Barreira |
|---|---|---|
| Pessoas, ficha, exportação | perfil no portal EQUIPE, escopo de unidade em `noSetor` | `pes.mjs` `PES.FICHA.SALVAR`; e-mail de outra pessoa recusado; pasta Drive com regex |
| Catálogo EC | perfil EQUIPE | aluno só `EC.CATALOGO.CONSULTAR` com sessão |
| Regras RC | perfil EQUIPE; aluno só conjuntos `ATIVO` | `rc.mjs` `RC.CONTAGEM.CONSULTAR`; corpo extra recusado; cálculo não volta ao servidor |
| Formulários e períodos | perfil, no portal real também a matriz | `INS.SERVICO.SALVAR` |
| Perfis e portal | mestre (`MESTRE_ATOR`) | `ace.mjs` `ACE.PERFIL.SALVAR`, `ACE.PORTAL.CONFIGURAR` |

A matriz de menu (`guardaPortal`) só entra com `PORTAL_REAL=1` (`servico.mjs`). Sem esse flag, o perfil do catálogo basta.

### Anexo

| Salto | Dado | Classe | Credencial | Barreira | Onde |
|---|---|---|---|---|---|
| Página calcula SHA-256 | bytes ficam na página | N3 o arquivo | sessão ainda não | formato pelos magic bytes | `src/modules/anexos.js` |
| Envio do pedido | id, tipo, tamanho, sha | N1 / N2 o nome depois | cookie | `validarAnexos`; nome montado no servidor | `doc.mjs` `anexosNoEnvio` |
| `DOC.ANEXO.LIBERAR` | bilhete cru só na resposta `devolvido` | N4 | cookie do titular | `pessoa_id` do ator; prazo 24 h | `doc.mjs` por volta da linha 373 |
| Página → Web App | bilhete + base64, `text/plain`, sem cookie | N4 + arquivo | o bilhete | `conferirEnvio` recusa outro formato antes do Worker | `Nucleo.js` `conferirEnvio`; `Codigo.js` `doPost` |
| Adaptador → Worker | Bearer da conta de execução | N4 | `ADAPTADOR_AUDIENCIAS` + `int_clientes.conta_execucao` | `DOC.BILHETE.USAR` / `CONCLUIR` | `api.mjs` `adaptador` |
| Drive | arquivo na pasta do aluno | N3 | a conta de execução | id de pasta conferido; aluno não recebe o id na consulta | `CONSULTA_DOCUMENTOS` |

Nenhum formulário B1–B6 chama `anexosNoEnvio` ainda. O mecanismo está no banco e na página; o primeiro uso previsto é o B7. `renderAnexosDoPedido` existe e não está ligado às fichas que li.

### E-mail

| Salto | Dado | Classe | Barreira | Onde |
|---|---|---|---|---|
| Recibo | protocolo e texto fixo | N1 / N2 o destinatário | PARA = e-mail da sessão; CC = `email_contato` | `sol.mjs` `corpoDoRecibo`; `int.mjs` `copiaDaMensagem` |
| Aviso / indeferimento | primeiro nome, motivo ou texto livre | N2 / N3 | PARA = `email_envio`; CC = o mesmo contato | `trt-aviso.mjs` |
| Fila → adaptador | assunto, corpo, destinatários | N2 / N3 | token do adaptador; reserva por versão | `int.mjs` `reservadas` |
| Gmail | a mensagem | N2 / N3 | lista fechada **só fora de produção** (S-01) | `Nucleo.js` 75–81 |

Corpo vai em `corpo_texto`. O `INSERT` de `instrucoesDeMensagem` não preenche `corpo_html`. O mock de produção recebeu texto, não HTML.

### Importação e operação

`laboratorio/pessoas-reais/ImportarPessoas.ps1` é o operador no PC autenticado. Não foi executado (exigiria D1 remoto ou planilha real). A leitura dos modos `-AtualizarPortais` na documentação da rodada 151 diz que não reimporta pessoas. Não conferi o script inteiro linha a linha; não há `envios-privado.json` versionado. Configuração pública do build: `.env.example` vazio. Segredos do Worker (`GOOGLE_CLIENTES`, `DOMINIOS_PERMITIDOS`, `ORIGENS`, `ADAPTADOR_AUDIENCIAS`, `IMPRESSAO_CHAVE`) estão comentados em `wrangler.banco.jsonc` como `wrangler secret`, não como `vars`. As `vars` versionadas são prazos, módulos e `AMBIENTE`.

O worker que os scripts de publicação usam é `laboratorio/trt-demo/worker.mjs`, também com `PORTAL_REAL=1` em `laboratorio/pessoas-reais/operacao.mjs`. Não é um segundo produto esquecido: é o entrypoint do portal. O entrypoint `worker/banco/index.mjs` não tem a lista de operações (S-08).

### Auditoria e navegação

`POST /api/navegacao` grava só módulo, código, tela, instante e um detalhe de três chaves numéricas ou de tema (`aud.mjs` `limparEventoDeNavegacao`). Conta e sessão vêm do cookie, rechecadas no `INSERT`. Termo de busca não entra. O portal real, na lista `OPS` que li, **não** inclui `/api/navegacao`: o worker do piloto responde 404 para essa rota (`OPERACAO_FORA_DO_PILOTO`). O worker do banco aceitaria. Inferido a partir da lista; não houve um HTTP só para essa rota.

Evento de alteração: HMAC do conteúdo, ator, operação. Valores de e-mail e texto livre ficam com `valor_omitido = 1` quando a classe em `campos.mjs` não é `COPIA` (`aud.mjs` `alteracao`).



---

# Parte V — mandato anterior de correções

## Mandato de correções — para o autor do código

02/12/2026. Sai do parecer e dos achados em `docs/auditorias/seguranca-20261202/`. Não altera decisão já tomada (A2, prazos, Web App anônimo). Não inclui merge.

Ordem: o que bloqueia a virada com e-mail real primeiro.

### 1. S-01 — destino do e-mail (alta)

Antes de `TRT_LIBERADO=1` com adaptador em `producao`:

- O CC de recibo, aviso e indeferimento do TRT só pode ser um endereço que já é contato atual daquela pessoa, ou o próprio `email_envio`. Endereço livre digitado no formulário não entra em `int_mensagem_destinatarios`. HAB, EXC e TRP não têm esse CC; não criar um.
- Em `adaptador/apps-script/Nucleo.js`, a checagem de `DESTINOS_PERMITIDOS` (ou uma lista de domínios equivalente, decidida pelo responsável) vale também com `ambiente === 'producao'`, nos papéis PARA, CC, CCO e no Reply-To (S-15).
- Teste: o caso “produção envia CC para `terceiro@exemplo.invalid`” de `testes/adversarial.test.mjs` deve passar a falhar o envio. O caso de homologação continua recusando.

### 2. S-02 — erro do motor (média)

- `decidir` / a API não colocam `e.message` do D1 no JSON do cliente.
- O cliente recebe código estável (`FALHA` / motivo fixo).
- Log do Worker, se houver, sem corpo, sem e-mail, sem token, sem SQL completo se o SQL puder carregar valor ligado.
- Teste: o gatilho “falha sintetica do ensaio” não aparece mais na resposta; o pedido continua desfeito.

### 3. S-03 e S-04 — cabeçalhos do HTML (média e baixa)

No worker que serve os dois portais (`laboratorio/trt-demo/worker.mjs`), em toda resposta de documento, inclusive o fallback depois de `ENCERRA_EM`:

- `Content-Security-Policy` com `default-src 'self'`, `base-uri 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, e `script-src` que permita só o que a página carrega (o GIS em `accounts.google.com`).
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy` e `Cross-Origin-Opener-Policy` também no fallback.
- `btn` em `src/ui/trt-gerenciador.js`, `hab-gerenciador.js`, `exc-gerenciador.js` e `trp-gerenciador.js`: o rótulo passa por `esc`.

Não é pedido trocar o `innerHTML` inteiro nesta correção.

### 4. S-05 — `nbf` (baixa)

Em `worker/banco/google.mjs` `verificar`, recusar o token se `nbf` for finito e o relógio for anterior a `nbf` menos a margem já usada no `exp`. Motivo pode ser o `TOKEN_EXPIRADO` já existente ou um motivo novo, desde que a lista de recusas assinadas e a tabela `ace_entradas_recusadas` aceitem o valor. O teste do `nbf` um dia à frente deve deixar de receber `ok: true`.

### 5. S-09 — id de arquivo (baixa)

`drive_arquivo_id` em `DOC.BILHETE.CONCLUIR` usa o mesmo `DRIVE_ID` da pasta.

### 6. S-12 — ano de ingresso (média, segunda passada)

No envio do TRT, o ano gravado tem de ser o do vínculo de aluno ativo. Ano livre só com o mesmo tratamento de divergência de cadastro, sem gravar o inteiro do JSON como se fosse o oficial. O teste “o ano de ingresso gravado é o do cliente” deve deixar de aceitar 2000 quando o vínculo é 2024.

### 7. S-14 — bilhete avulso (média, segunda passada)

Desativar no catálogo `DOC.BILHETE.EMITIR` e `DOC.ARQUIVO.RECEBER`, ou recusar nome com barra, barra invertida e caractere de controle e usar o nome gerado no servidor, como em `anexosNoEnvio`. O teste que hoje recebe HTTP 200 e grava `../segredo.pdf` deve passar a recusar.

### 8. S-13, S-15, S-16, S-17, S-18, S-20 (baixas, segunda passada)

- Login novo encerra as outras sessões da mesma identidade, ou a tela oferece sair de todas.
- Reply-To entra na lista de destinos do adaptador.
- Exceção do Gmail antes do aceite volta `FALHA_REPROCESSAVEL`, não `INCERTO`.
- A consulta do Drive não concatena o id; rejeita o que não casa com o regex.
- Decisão de disciplina, se a ordem de preferência for obrigatória, exige não haver pendente com ordem menor.
- S-18 (poliglota PDF) não pede mudança de regra além do `nosniff` do item 3.

### 9. S-11 — prazo da demonstração (informativa)

Não é correção de segurança. O teste `tests/navigation/browser.test.mjs` quebra com 410 desde `2026-12-02T03:00:00.000Z` porque a demonstração sem `PORTAL_REAL` encerra a API. Se o teste ainda for usado, congelar o relógio ou apontar para o portal real. Não reabrir a demonstração só para o teste passar.

### Não fazer neste mandato

- Não reabrir a migration 0048 (S-06). A PK de `endereco` fica.
- Não mudar a regra do e-mail alternativo (S-07) sem decisão nova do responsável. Pode, se couber no mesmo PR, um texto na ficha dizendo que o alternativo passa a ser acesso.
- Não publicar nem apontar o navegador para `worker/banco/index.mjs` (S-08). Se for inevitável, a lista de operações do portal tem de existir lá também.
- Não tratar este mandato como homologação de Google, Drive ou dos portais no ar.

### Como saber que fechou

Rodar de novo, só local:

- `node --test docs/auditorias/seguranca-20261202/testes/adversarial.test.mjs docs/auditorias/seguranca-20261202/testes/passada2.test.mjs` com os testes do S-01, S-12 e S-14 ajustados ao comportamento novo (os testes desta pasta documentam o defeito; a correção pode atualizá-los no PR de correção, citando este mandato).
- `npm test` e `npm run test:banco`.

Nada de D1 remoto, `wrangler` remoto, `clasp` ou deploy para fechar o mandato.



---

# Parte VI — saídas anteriores

## Saídas — auditoria 02/12/2026

Nada neste arquivo é dado real. Os testes usam `.invalid` e textos fictícios.

### Partida

```
HEAD  d40dfe4a17aefa8da3ea748d3662c379bb5ed397
árvore dbb7badc25ae415d3cb10f11d925bb0110d9bda7
git status -sb → ## main...origin/main   (limpo)
commits à frente de d40dfe4 → 0
```

PR #22: fechado, `merged: false`, head `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4` ancestral do HEAD.

### Versões

| Ferramenta | Versão |
|---|---|
| Node | v22.23.5 |
| npm | 10.9.9 |
| wrangler (dependência instalada na máquina do ensaio, não publicada) | 4.170.0 |
| SQLite | 3.45.1 |

`npm install` local, sem script de postinstall, só para ter o wrangler que `tests/banco/apoio/d1_local.mjs` já espera. O `package-lock.json` gerado não entra no commit.

### Comandos

Adversarial (D1 local via wrangler `--local`, sem conta Cloudflare):

```
node --test docs/auditorias/seguranca-20261202/testes/adversarial.test.mjs
```

Resultado: **12 testes, 12 passaram**, cerca de 13 s na segunda execução (a primeira aplicação das migrations cabe nesse tempo). Os dois `Error: stepping, UNIQUE constraint failed` no stderr são o teste 7 provocando a PK e o índice de propósito.

Frontend:

```
npm test
```

Resultado: **171 testes, 171 passaram** (`node --test tests/frontend/*.test.mjs`), cerca de 0,6 s.

Banco:

```
npm run test:banco
```

Resultado: **280 testes, 280 passaram, 0 falharam**, cerca de 207 s. D1 local (`wrangler d1` por baixo de `tests/banco/apoio/d1_local.mjs`), sem `--remote`.

Navegador, em duas tentativas:

1. Sem o build e sem o Chromium: `navigation` para em `Execute construir.mjs antes de iniciar.` O `trt` para em `browserType.launch: Executable doesn't exist`. Falha de ambiente.
2. Depois de `VITE_GOOGLE_CLIENT_ID=cliente-ficticio-local.apps.googleusercontent.com node laboratorio/trt-demo/construir.mjs` (cliente fictício, saída em `dist/`, fora do Git) e de `npx playwright install chromium`:

```
node --test --test-concurrency=1 tests/navigation/browser.test.mjs tests/trt/browser.test.mjs
```

`navigation`: **falhou de contrato com o relógio**, não por tela. `POST /api/sessao` devolveu **410**, o teste esperava 200. O worker da demonstração sem `PORTAL_REAL` recusa a API depois de `ENCERRA_EM` (`2026-12-02T03:00:00.000Z`). Hoje, 02/12 à noite UTC, esse prazo já passou. O login nem chega. Isso não reproduz a falha de tela atribuída ao B2 em 01/12: naquela data o prazo ainda não tinha vencido.

`tests/trt/browser.test.mjs`: o Chromium abriu e o teste não terminou dentro de vários minutos, acima do `timeout` de 180 s declarado no arquivo. O processo foi interrompido. Não há asserção de tela para registrar. Não é prova de que o teste “falha desde o B2”.

### O que cada teste adversarial prova

| # | Nome | Achado |
|---|---|---|
| 1 | produção envia o CC livre | S-01 |
| 2 | homologação barra o mesmo CC | controle |
| 3 | `alg: none` recusado | controle |
| 4 | `nbf` no futuro aceito | S-05 |
| 5 | Workspace de fora só com opt-in; Yahoo não | S-07 |
| 6 | HTML real sem CSP; fallback sem referrer | S-03, S-04 |
| 7 | PK impede o par; índice 0048 só quebra sem PK | S-06 |
| 8 | cookie, CORS, campo extra, IDOR | controles |
| 9 | indeferimento grava CC e motivo; replay não vaza | S-01 |
| 10 | texto do `RAISE` volta no JSON | S-02 |
| 11 | janela sazonal fechada | controle |
| 12 | banco migrado tem PK e o índice | S-06 |

### Segunda passada

```
node --test docs/auditorias/seguranca-20261202/testes/passada2.test.mjs
```

Resultado: **7 testes, 7 passaram**, cerca de 12 s, no mesmo D1 local. Cobre S-12 a S-18 (S-17 só a concatenação; S-19 é o `npm audit`, fora deste arquivo de teste).

`npm audit` (registro público de avisos, sem Cloudflare nem Google de produto): 3 altas, 0 críticas, todas na cadeia `wrangler` → `miniflare` → `ws`. Não é dependência do bundle do aluno.

### Fim

| | SHA | Árvore |
|---|---|---|
| Partida (`main`) | `d40dfe4a17aefa8da3ea748d3662c379bb5ed397` | `dbb7badc25ae415d3cb10f11d925bb0110d9bda7` |
| Commit do parecer | `c15f2de84ba8c79b340730691684f15ce8dc5090` | `5b9997d0acc26683a8fc819e0eb38058bd481ab3` |
| Segunda passada | `a58d4b09fe8c6e0c6d1592030761b235f5762312` | o tip seguinte só registra esta linha |

O commit seguinte nesta branch só registra esta tabela. O tip da branch é esse registro. Working tree na partida estava limpa; no fim, fora deste commit, só resta `package-lock.json` local, não versionado.



---

# Parte VII — verificação local adicional

# Complemento local — terceira verificação

**Data:** 02/12/2026, São Paulo. **Autor:** ChatGPT/Codex, revisão independente do código implementado majoritariamente pelo Claude. **Natureza:** auditoria de código e testes locais; sem alteração do produto ou acesso à produção.

Este complemento registra a terceira verificação. Deve ser lido com os achados S-01 a S-20 das passadas anteriores, preservados no documento integral. Os sete itens SEG desta seção não são a contagem de toda a auditoria; SEG-006 se sobrepõe a S-03.

## 1. Parecer e resposta direta

**Parecer: seguro com condições para prosseguir no ensaio restrito; a virada geral para alunos não está homologada por esta auditoria.** A base tem controles efetivos de identidade, sessão, autorização no banco, concorrência e proteção dos pedidos. As verificações realizadas não demonstraram uma forma de um aluno ler o pedido de outro, tomar perfil administrativo ou aceitar uma assinatura de login inválida.

Neste complemento foram identificados **sete achados: um de severidade alta para a operação da futura liberação geral, quatro médios e dois baixos**. Nenhum achado crítico foi demonstrado. A classificação alta não significa comprometimento observado: refere-se à ausência das rotinas periódicas no caminho que o operador usa para publicar os portais reais. O ensaio foi deliberadamente configurado sem cron; essa configuração precisa de uma transição explícita antes da liberação geral.

Os riscos concretos concentram-se em: manutenção e ancoragem fora do ponto de entrada publicado; consumo de recursos da integração por bilhetes inexistentes; cópia de texto arbitrário para a trilha de auditoria; renovação concorrente ou repetida de chaves Google; autenticação inconsistente da fila vazia; ausência de cabeçalhos preventivos no código estático; e busca incompleta de pastas legadas no Drive.

**A resposta à pergunta “o dado está protegido em todo o caminho?” é condicional.** O código e os testes sustentam as barreiras principais no navegador → Worker → D1 → fila → adaptador. O arquivo segue diretamente ao adaptador e ao Drive, com bilhete e conferência de conteúdo. A segurança efetiva no Drive e no Gmail também depende das permissões e da implantação reais, que este mandato proibiu consultar. Portanto, não há fundamento para certificar esse último trecho apenas pelos simuladores.

### Resultado quantitativo

| Verificação concluída | Resultado | Evidência |
|---|---:|---|
| Integridade do snapshot contra os blobs do GitHub | 899/899, sem divergência | `evidencias/integridade-e-varredura.json` |
| Suíte existente da interface | 171/171 | `evidencias/frontend.log` |
| Suíte existente do banco, execução completa | 280/280 | `evidencias/banco-completo.log` |
| Suítes existentes do operador e portal real selecionadas | 38/38 | `evidencias/operador-e-portal-real.log` |
| Testes adversariais novos | 13/13 | `evidencias/adversarial-fronteiras.log` |
| Conferência das migrations | 147/147 verificações | `evidencias/migracoes.log` |
| Conferência do DDL | “tudo conferido”, saída zero | `evidencias/ddl.log` |

Neste complemento são **502 testes concluídos sem falha nas execuções finais**. O reteste adicional das passadas anteriores confirmou 18 testes e teve um impedimento de ambiente por ausência do executável sqlite3; esse resultado é separado no início do documento integral. Os testes novos com `REPRODUZ` passam quando confirmam o problema na revisão congelada. Por isso, esse total verde não equivale a 502 atestados de segurança. Os testes com `CONTROLE` confirmam barreiras que resistiram.

## 2. Base, rastreabilidade e estado do projeto

- Repositório: `caiolunardi/GRADIP_Plataforma`.
- Commit de produto auditado: `d40dfe4a17aefa8da3ea748d3662c379bb5ed397`.
- Árvore de produto: `dbb7badc25ae415d3cb10f11d925bb0110d9bda7`.
- Início registrado: 02/12/2026 às 15h59 de São Paulo, correspondente a `2026-12-02T18:59:16.835Z`.
- Consulta de encerramento: a `main` continuava no mesmo commit e na mesma árvore. A entrega adiciona somente documentação, testes de auditoria e suas evidências em branch própria.
- Foram recuperados e conferidos os 899 blobs do snapshot. **Isso prova a integridade do material usado; não significa leitura manual integral de todos os 899 arquivos.**
- O histórico Git completo não foi recuperado. A varredura de credenciais é do snapshot, não de todos os commits anteriores.

A base inclui B1 (trancamento total), B2 (abertura de habilitação), B3 (catálogo de disciplinas e Pessoas), B4 (exclusão de disciplinas), B5 (trancamento parcial) e B6 (regras curriculares e simulação da contagem). Inclui as rodadas até a 163 e as migrations existentes com numeração até 0060. A numeração das migrations não deve ser confundida com a quantidade de arquivos: o conferidor registra o recorte efetivamente versionado.

A infraestrutura de anexos das rodadas 162/163 está incluída. Na revisão auditada, os componentes estão preparados para o primeiro formulário com anexo, B7; não se deve declarar B7 operacional apenas porque o componente de envio já existe. Colação e diplomas não têm implementação completa de domínio nesta base.

A leitura foi guiada por `Contexto/`, pelas decisões e pendências recentes, pelos contratos do banco e portal e, principalmente, pelo código executável. Foram seguidos os pontos de entrada HTTP, emissão de identidade, unidade de trabalho, módulos B1–B6, anexos, fila, núcleo/fachada Apps Script, publicação e importação. A leitura dirigida e as suítes não equivalem a uma prova formal de todos os caminhos possíveis.

### PR #22 e PRs abertos

A cabeça `5c8376c` do PR #22 é ancestral da revisão auditada. A comparação indicou a `main` 76 commits à frente e zero atrás. O PR estava fechado, sem merge formal registrado no próprio PR, mas seu código está contemplado pela ancestralidade da base. Não foi tratado como uma implementação separada pendente de auditoria.

Havia 26 PRs abertos no início. O critério foi auditar o código incorporado no commit fixado, sem incorporar automaticamente cabeças divergentes. O #69 era uma proposta documental de instrução de operador; não altera o executável congelado. Os demais representam propostas históricas, auditorias e encadeamentos de evidências. Os PRs #1 e #11 não foram alterados. A tabela abaixo registra a fotografia inicial, sem afirmar revisão independente integral de cada branch aberta.

| PR | Cabeça no início | Base | Escopo |
|---|---|---|---|
| [#69](https://github.com/caiolunardi/GRADIP_Plataforma/pull/69) | `89948e2c28cc` | `main` | Proposta documental fora do executável fixado |
| [#36](https://github.com/caiolunardi/GRADIP_Plataforma/pull/36) | `fff2a3ebd31a` | `audit/chatgpt-p3-la-revisao-20261126` | Somente o conteúdo já incorporado à revisão fixada |
| [#35](https://github.com/caiolunardi/GRADIP_Plataforma/pull/35) | `9c89a63ff559` | `audit/p3-la-evidencias-20261126` | Somente o conteúdo já incorporado à revisão fixada |
| [#34](https://github.com/caiolunardi/GRADIP_Plataforma/pull/34) | `69298a2498d9` | `audit/chatgpt-p3-la-20261126` | Somente o conteúdo já incorporado à revisão fixada |
| [#33](https://github.com/caiolunardi/GRADIP_Plataforma/pull/33) | `55c9deec094d` | `audit/chatgpt-p3-pos-t26u-20261126` | Somente o conteúdo já incorporado à revisão fixada |
| [#32](https://github.com/caiolunardi/GRADIP_Plataforma/pull/32) | `38b3aa894b34` | `main` | Somente o conteúdo já incorporado à revisão fixada |
| [#31](https://github.com/caiolunardi/GRADIP_Plataforma/pull/31) | `7ead9e74c964` | `audit/chatgpt-p3-revisao-fechos-20261125` | Somente o conteúdo já incorporado à revisão fixada |
| [#30](https://github.com/caiolunardi/GRADIP_Plataforma/pull/30) | `436c5d61d640` | `audit/grokbot-p3-consolidado-20261125` | Somente o conteúdo já incorporado à revisão fixada |
| [#29](https://github.com/caiolunardi/GRADIP_Plataforma/pull/29) | `c84ce22f3f1c` | `audit/grokbot-p3-resultados-20261125-a1` | Somente o conteúdo já incorporado à revisão fixada |
| [#28](https://github.com/caiolunardi/GRADIP_Plataforma/pull/28) | `cf4196d4a2a6` | `audit/chatgpt-p3-continuidade-20261125` | Somente o conteúdo já incorporado à revisão fixada |
| [#26](https://github.com/caiolunardi/GRADIP_Plataforma/pull/26) | `8ba843835c41` | `audit/grokbot-p3-drivers-20261124-a1` | Somente o conteúdo já incorporado à revisão fixada |
| [#25](https://github.com/caiolunardi/GRADIP_Plataforma/pull/25) | `fd1a872df093` | `audit/grokbot-p3-docker-20261124-a1` | Somente o conteúdo já incorporado à revisão fixada |
| [#24](https://github.com/caiolunardi/GRADIP_Plataforma/pull/24) | `b48f4b7b04fc` | `audit/chatgpt-p3-docker-20261124` | Somente o conteúdo já incorporado à revisão fixada |
| [#23](https://github.com/caiolunardi/GRADIP_Plataforma/pull/23) | `535e29284056` | `audit/chatgpt-p0-banco-claude-20261115` | Somente o conteúdo já incorporado à revisão fixada |
| [#18](https://github.com/caiolunardi/GRADIP_Plataforma/pull/18) | `eef7ec788dac` | `main` | Somente o conteúdo já incorporado à revisão fixada |
| [#17](https://github.com/caiolunardi/GRADIP_Plataforma/pull/17) | `a830a230ddff` | `feat/p6b-cascata-css-20261115` | Somente o conteúdo já incorporado à revisão fixada |
| [#16](https://github.com/caiolunardi/GRADIP_Plataforma/pull/16) | `e83ba8561dcd` | `feat/p6-conteudo-hierarquia-20261115` | Somente o conteúdo já incorporado à revisão fixada |
| [#15](https://github.com/caiolunardi/GRADIP_Plataforma/pull/15) | `495dde0feb16` | `main` | Somente o conteúdo já incorporado à revisão fixada |
| [#14](https://github.com/caiolunardi/GRADIP_Plataforma/pull/14) | `a5a8d4fbd129` | `main` | Somente o conteúdo já incorporado à revisão fixada |
| [#12](https://github.com/caiolunardi/GRADIP_Plataforma/pull/12) | `4eca0ae87386` | `main` | Somente o conteúdo já incorporado à revisão fixada |
| [#11](https://github.com/caiolunardi/GRADIP_Plataforma/pull/11) | `c0b6e15a73be` | `main` | Proposta histórica; sem alteração nesta rodada |
| [#10](https://github.com/caiolunardi/GRADIP_Plataforma/pull/10) | `d7c3b130698c` | `main` | Somente o conteúdo já incorporado à revisão fixada |
| [#4](https://github.com/caiolunardi/GRADIP_Plataforma/pull/4) | `61a0515ebbc5` | `main` | Somente o conteúdo já incorporado à revisão fixada |
| [#3](https://github.com/caiolunardi/GRADIP_Plataforma/pull/3) | `559464804937` | `main` | Somente o conteúdo já incorporado à revisão fixada |
| [#2](https://github.com/caiolunardi/GRADIP_Plataforma/pull/2) | `cbd77113bb57` | `main` | Somente o conteúdo já incorporado à revisão fixada |
| [#1](https://github.com/caiolunardi/GRADIP_Plataforma/pull/1) | `1e6297bf4290` | `main` | Proposta histórica; sem alteração nesta rodada |

## 3. Achados

A severidade considera impacto, pré-condições e o contexto de ensaio. “Bloqueia virada” é recomendação técnica para a liberação geral; não é ordem de interromper o desenvolvimento nem evidência de incidente em produção.

| ID | Severidade | Resultado comprovado | Tratamento recomendado |
|---|---|---|---|
| SEG-001 | Alta na liberação geral | Worker publicado pelo operador não exporta `scheduled`; manifesto desliga todos os crons | Condição antes da virada geral |
| SEG-002 | Média | Bilhete inexistente, mas com forma válida, passa pela trava e encaminhamento autenticado; cada recusa testada grava evento | Corrigir antes de expor o envio em escala |
| SEG-003 | Média | `execucao_id` inválido é copiado literalmente para a trilha | Corrigir antes da virada |
| SEG-004 | Média | Falha de JWKS e cache frio permitem buscas repetidas/concorrentes | Corrigir a limitação e consolidar buscas |
| SEG-005 | Baixa | Cliente com conta de execução errada recebe sucesso quando a fila está vazia | Uniformizar autenticação |
| SEG-006 | Baixa | Caminho estático não acrescenta CSP nem `nosniff` | Endurecimento preventivo, isoladamente não bloqueia |
| SEG-007 | Média | Busca de pasta legada usa só a primeira página; aceita ambiguidade ou cria duplicata | Corrigir antes de ativar anexos com legado |

### SEG-001 — Rotinas periódicas não acompanham o portal publicado pelo operador

**Provado no código e em teste local; impacto operacional futuro inferido a partir desse caminho.**

Fontes: [`worker/banco/index.mjs:17`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/index.mjs#L17); [`worker/banco/rotinas.mjs:59`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/rotinas.mjs#L59); [`laboratorio/trt-demo/worker.mjs:1`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/laboratorio/trt-demo/worker.mjs#L1); [`laboratorio/pessoas-reais/operacao.mjs:91`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/laboratorio/pessoas-reais/operacao.mjs#L91).

O Worker do banco exporta `fetch` e `scheduled`. O Worker usado na publicação do portal real retorna apenas `fetch`. O manifesto produzido pelo operador aponta para esse segundo arquivo e contém `triggers: { crons: [] }`.

Consequência: nesse caminho não há acionamento automático da selagem e ancoragem da trilha, reconciliação, encerramento periódico de bilhetes, expurgo de navegação e manutenção de sessões. Isso deixa contratos operacionais implementados no núcleo sem um acionamento equivalente no portal publicado.

**Prova:** teste `SEG-001 REPRODUZ` em `testes/fronteiras.test.mjs`: compara os dois exports, verifica o caminho do manifesto e a ausência de cron. A prova não depende de Cloudflare real.

**Limites:** as sessões continuam tendo sua expiração absoluta conferida no uso; não foi demonstrada sessão eternamente válida. Os eventos continuam existindo e com proteções de imutabilidade no banco; não se deve dizer que “não há auditoria”. A falta é o processamento periódico e a âncora externa. O ensaio sem cron é uma escolha reconhecida do projeto, mas precisa de um plano explícito de saída.

**Correção:** manter um único contrato de operação entre o ponto de entrada publicado e o núcleo: exportar/agendar as rotinas necessárias ou fornecer um mecanismo equivalente, verificável, com responsável e cadência. Não basta ligar crons em um Worker que não exporta `scheduled`. Acrescentar teste que gere o manifesto real e invoque a rotina em ambiente local.

**Aceite:** execução local do caminho de publicação produz selo, tarefa de âncora, encerramento de bilhete vencido, reconciliação e expurgo esperado; repetição não duplica os efeitos. Configuração de ensaio deve continuar explícita.

### SEG-002 — Bilhete inventado já consome recursos privilegiados da integração

**Provado localmente.** Fontes: [`adaptador/apps-script/Codigo.js:194`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/adaptador/apps-script/Codigo.js#L194); [`adaptador/apps-script/Nucleo.js:277`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/adaptador/apps-script/Nucleo.js#L277); [`adaptador/apps-script/Nucleo.js:233`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/adaptador/apps-script/Nucleo.js#L233); [`worker/banco/api.mjs:148`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/api.mjs#L148).

O Web App anônimo é uma decisão autorizada de arquitetura. Sua validação barata recusa corpo e formato inadequados. Entretanto, um bilhete inventado com a forma de um bilhete válido e um arquivo pequeno com assinatura aceita passa pela validação, disputa a trava global e provoca uma chamada ao Worker com a identidade institucional do adaptador. O Worker recusa corretamente o bilhete inexistente, mas persiste o evento de recusa.

**Prova:** oito chamadas fictícias sem conta resultaram em oito tentativas de trava e oito chamadas autenticadas; nenhum arquivo foi criado. Em uma segunda prova, contra a API e D1 locais, oito bilhetes inexistentes produziram oito novos eventos. São dois testes identificados por SEG-002. Não foi realizado teste de carga no serviço real.

**Impacto:** amplificação de custo e contenção na mesma integração que atende arquivos legítimos. A proporção de recursos foi medida; esgotamento de cotas ou indisponibilidade real não foi demonstrado. Não existe nessa prova uma forma de gravar arquivo arbitrário sem bilhete legítimo ou de ler o Drive.

**Correção:** reduzir o trabalho privilegiado antes de uma comprovação barata da capacidade de envio; restringir a região protegida pela trava ao que exige exclusão; prever orçamento de recusas e telemetria limitada. A solução pode envolver um pré-validador ou um comprovante verificável pelo adaptador, mas não deve introduzir chave fixa no navegador. Reavaliar também a necessidade de gravar uma linha individual por bilhete aleatório recusado, preservando os eventos relevantes e uma métrica agregada.

**Aceite:** uma sequência pequena de bilhetes inexistentes deve manter consumo limitado, sem depender da trava longa e sem crescimento irrestrito da trilha; envios válidos, repetição, perda de resposta e transferências concorrentes devem continuar corretos. Os testes desta auditoria são deliberadamente pequenos e não devem ser convertidos em tráfego contra produção.

### SEG-003 — Identificador de execução inválido vira texto livre persistente na auditoria

**Provado localmente.** Fontes: [`worker/banco/servico.mjs:60`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/servico.mjs#L60); [`worker/banco/unidade.mjs:254`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/unidade.mjs#L254).

O serviço substitui um `execucao_id` inválido por um UUID novo para registrar a recusa, mas conserva o valor inválido em `exec_pedida`. A recusa prévia o serializa em `detalhe_json`, no campo `execucao_pedida`.

**Prova:** uma requisição autenticada enviou um marcador inequivocamente fictício com 2.032 caracteres. A operação respondeu `UUID_INVALIDO`; o teste leu o evento e confirmou igualdade literal entre o marcador enviado e o valor gravado.

**Impacto:** um campo que deveria ser identificador passa a armazenar conteúdo arbitrário em uma trilha duradoura. Um erro de cliente pode copiar informação pessoal ou uma credencial para esse local, mesmo quando a operação é recusada. **Nenhuma credencial real foi encontrada ou usada nessa prova.** Há limite de tamanho no esquema para o detalhe, portanto o achado não é gravação de tamanho ilimitado nem injeção SQL.

**Correção:** só copiar o identificador solicitado quando ele próprio for UUID válido. Para valor inválido, persistir código de erro e, se necessário, tipo/comprimento ou hash não reversível, sem o valor original. Aplicar a mesma política a detalhes derivados de nomes de campos e mensagens de erro.

**Aceite:** o marcador fictício não aparece em nenhuma linha de evento, alteração ou navegação; permanece um evento estruturado de recusa com UUID de auditoria válido.

### SEG-004 — Limitação de renovação JWKS falha em indisponibilidade e cache frio concorrente

**Provado localmente.** Fonte: [`worker/banco/google.mjs:38`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/google.mjs#L38).

A condição de renovação consulta `agora() >= validoAte` antes da limitação para `kid` desconhecido. Quando a busca falha, o cache continua vencido. A próxima tentativa pode iniciar outra busca imediatamente. Também não há uma promessa compartilhada para consolidar chamadas simultâneas durante a primeira renovação.

**Prova:** cinco verificações no mesmo instante fictício, com o serviço de chaves indisponível, fizeram cinco buscas. Cinco verificações concorrentes, com chaves e tokens fictícios válidos e cache frio, também fizeram cinco buscas. O relógio e o serviço Google foram simulados.

**Impacto:** aumento de chamadas externas e piora da disponibilidade durante falha ou partida de instância. A dimensão desse efeito em produção não foi medida. A verificação continua recusando quando não obtém chaves; o achado não demonstra aceitação de token forjado.

**Correção:** consolidar uma renovação em curso por instância e aplicar um intervalo de nova tentativa também após falha/cache vencido. Preservar a recusa segura quando não há chave utilizável. Não transformar a mitigação em autorização para ignorar assinatura ou validade.

**Aceite:** a mesma bateria de cinco chamadas resulta em uma busca em curso; erro respeita o intervalo estabelecido; rotação legítima e expiração do cache continuam funcionando.

### SEG-005 — Fila vazia retorna antes da guarda da conta de execução do cliente

**Provado localmente.** Fonte: [`worker/banco/api.mjs:166`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/api.mjs#L166).

A rota valida assinatura e público do token do adaptador e consulta candidatos. Quando não há tarefas, devolve sucesso antes de executar a operação que confirma cliente ativo e conta de execução autorizada.

**Prova:** um token fictício com público correto, mas e-mail de execução diferente do cadastrado, obteve HTTP 200 e `{ resposta: 'SUCESSO', tarefas: [] }` na fila vazia.

**Impacto:** quebra de uniformidade do contrato de autenticação e diagnóstico falso de integração válida. Quando há tarefas, a guarda posterior existe. Não foi demonstrada entrega de tarefa, dado pessoal, e-mail ou documento para a conta errada.

**Correção e aceite:** conferir cliente ativo e conta de execução antes do retorno antecipado. Conta errada/inativa deve ser recusada com fila vazia e não vazia; cliente correto continua recebendo lista vazia normalmente.

### SEG-006 — Caminho estático do portal não define CSP ou proteção contra interpretação de tipo

**Provado no comportamento local do Worker; configuração do edge não verificada.** Fonte: [`laboratorio/trt-demo/worker.mjs:46`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/laboratorio/trt-demo/worker.mjs#L46).

A resposta estática acrescenta `Cross-Origin-Opener-Policy: same-origin-allow-popups` e `Referrer-Policy: strict-origin-when-cross-origin`, mas o caminho inspecionado não acrescenta `Content-Security-Policy` ou `X-Content-Type-Options: nosniff`.

**Prova:** o Worker real recebeu um asset HTML fictício sem esses cabeçalhos; a resposta continuou sem ambos. Isso não prova que a plataforma publicada deixa de acrescentá-los por outro mecanismo, pois não foi acessada.

**Impacto:** falta de uma camada preventiva no artefato controlado pelo projeto. Não foi encontrada nesta prova uma execução de script injetado. É achado baixo, não justificativa isolada para impedir o ensaio.

**Correção e aceite:** definir a política no ponto de publicação controlado e testá-la. A CSP deve considerar o login GIS e a prévia do Drive autorizados pelo produto; conferir essas integrações em ambiente de homologação antes de aplicar bloqueio. Aplicar `nosniff` e verificar também respostas de erro/JSON. Não usar uma CSP permissiva como mera marcação de checklist.

### SEG-007 — Paginação ausente impede validar unicidade da pasta legada

**Provado localmente com serviço Drive simulado que respeita paginação.** Fontes: [`adaptador/apps-script/Codigo.js:75`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/adaptador/apps-script/Codigo.js#L75); [`adaptador/apps-script/Nucleo.js:215`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/adaptador/apps-script/Nucleo.js#L215).

A fachada pede `pageSize: 10` e apenas `files(id,name)`. Não solicita `nextPageToken` nem percorre páginas. O núcleo filtra os nomes retornados para exigir um número exato e recusa mais de uma pasta. Essa regra de unicidade só é aplicada à primeira página.

**Provas:** duas baterias com onze pastas fictícias compatíveis com a busca por trecho. Na primeira, uma pasta com número exato estava na primeira página e outra na segunda: o envio foi aceito na primeira pasta, embora houvesse ambiguidade. Na segunda, as dez primeiras tinham apenas coincidência parcial de número e a pasta exata estava na segunda: o fluxo criou pasta nova e aceitou o envio, duplicando a pasta existente. O teste original de apoio devolvia todas as pastas, sem aplicar `pageSize`; o teste novo modela esse limite mantendo o núcleo e a fachada originais.

**Impacto:** armazenamento em pasta escolhida sem satisfazer a regra DOC-R10, ou duplicação do acervo. O cenário exige várias correspondências ou legado duplicado e não é uma prova de que um aluno escolhe a pasta de outro. O risco de leitura por terceiros dependeria das ACLs reais, não consultadas.

**Correção:** percorrer páginas até resolver o conjunto completo ou recusar com situação explícita quando um limite operacional impedir decidir. Não interpretar resultado truncado como ausência ou unicidade. Manter a conferência exata do número, sem regressão para busca apenas por trecho.

**Aceite:** as duas provas novas devem passar a recusar a ambiguidade e reutilizar a pasta exata já existente, respectivamente; nenhuma pasta adicional deve ser criada no segundo caso. Incluir resposta paginada no simulador de regressão do produto.

## 4. Controles que resistiram e avaliação proporcional

A execução completa da suíte do banco abrangeu identidade, sessões, concorrência, idempotência, fila, anexos, auditoria e os módulos implementados. A suíte do portal verificou renderização, contratos de interface e escape. As provas novas acrescentaram os seguintes controles independentes:

| Tentativa | Resultado observado |
|---|---|
| Origem adversária em operação autenticada | HTTP 403, sem resultado da ficha |
| Ausência do cabeçalho exigido de requisição | HTTP 403 |
| Cookie usado no portal diferente daquele em que a sessão foi emitida | HTTP 403 |
| Bloqueio da identidade depois do login | Próxima consulta recusada |
| Aluno solicitando operação administrativa de Pessoas para outra pessoa | Recusada, sem resultado |
| Token com público do portal apresentado como credencial do adaptador | HTTP 401 |
| Bilhete inexistente enviado pelo adaptador | Nenhum arquivo criado; recusa, apesar do custo descrito em SEG-002 |

A vinculação automática por endereço de contato cadastrado e a entrada por e-mail alternativo foram decisões autorizadas do produto. A segurança desse vínculo depende da correção do cadastro; não se pode tratar toda utilização do e-mail alternativo como invasão. A obtenção de perfil administrativo exige vínculo e atribuição próprios, com validações no servidor. Importar endereço errado continua sendo um risco operacional a controlar.

As permissões não dependem apenas do menu: o núcleo revalida identidade, sessão, perfil/escopo e condições no batch com o instante do banco. As suites existentes incluem revogação ou mudança entre preparação e execução, chaves de idempotência em contas distintas e conflitos de versão. Esse desenho é uma qualidade real da implementação.

Não foi demonstrada injeção SQL nos caminhos seguidos: os valores de negócio passam por bindings e os fragmentos dinâmicos examinados são construídos pelo código. Essa observação não é prova de ausência universal de injeção em todo arquivo do repositório.

As telas usam `innerHTML` em vários pontos, mas há escape e construção controlada de URLs nos componentes examinados. A prévia e o link do Drive para a equipe são comportamento autorizado; não são, por si, vazamento. Não foi executada nesta rodada uma bateria de navegador real para todos os sinks nem uma revisão de cada versão de dependência.

## 5. Mapa dos fluxos e modelo de ameaça

A classe indicada abaixo é a do conteúdo mais sensível relevante no salto. N1: conteúdo institucional/catálogo; N2: identificação e dados administrativos pessoais; N3: justificativas e conteúdo restrito conforme o contrato; N4: credenciais/capacidades. A classificação definitiva por campo permanece no dicionário do projeto; a tabela não reclassifica colunas.

### 5.1 Login, sessão e autorização comum

| Salto | Dado/classe | Quem lê ou altera e credencial | Barreira e fonte |
|---|---|---|---|
| Navegador → Google GIS → navegador | Token de identidade, N4 | Titular e provedor de identidade | Assinatura Google é validada no servidor, não basta o payload do cliente; [`worker/banco/google.mjs:38`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/google.mjs#L38) |
| Navegador → Worker `/api/entrada` | Credencial Google, N4 | Worker recebe somente para verificação | Origem e cabeçalho de requisição, emissor, RS256, público, expiração e e-mail verificado; [`worker/banco/api.mjs:78`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/api.mjs#L78) |
| Worker → D1 | Identidade, vínculo, hash de sessão; N2/N4 | Serviço interno, via binding D1 | Workspace/domínio e rota Gmail admitida; vínculo automático não substitui autorização de perfil; [`worker/banco/modulos/ace.mjs:59`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/ace.mjs#L59) |
| Worker → navegador | Cookie de sessão, N4 | Navegador transporta; JavaScript não lê o cookie HttpOnly | `__Host-`, Secure, Path=/, sem Domain, SameSite=Strict; 480 min equipe e 720 min aluno na configuração padrão; [`worker/banco/sessao.mjs:11`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/sessao.mjs#L11) |
| Navegador → operação → batch D1 | Operação, execução e dados N1–N3 | Titular ou perfil/escopo autorizado | Cookie, portal da sessão, origem, cabeçalho; guarda revalidada no batch, identidade e sessão revogáveis; [`worker/banco/unidade.mjs:1`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/unidade.mjs#L1) |
| Saída/bloqueio/revogação → D1 | Encerramento e histórico N2 | Titular na saída; gestão autorizada nos demais | Expiração absoluta conferida no uso; encerramento persistente de sessão; [`worker/banco/modulos/ace.mjs:59`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/ace.mjs#L59) |

A emissão de identidade para testes fica em mecanismo interno condicionado ao modo local. Não foi observado um campo HTTP que permita ao cliente substituir essa identidade. O token do portal e o token do adaptador usam públicos distintos; o teste novo confirmou a recusa da troca.

### 5.2 Formulários, acompanhamento e gerenciadores B1–B6

| Fluxo e salto | Dado/classe | Leitura/escrita e credencial | Barreira no servidor e referência |
|---|---|---|---|
| B1 formulário → Worker → `sol`/`trt` | Pedido de trancamento total, contato, ciência, observações N2/N3 | Aluno autenticado envia seu pedido | Titular derivado da identidade; janela/serviço, ciência e ingresso conferidos; batch e idempotência; [`worker/banco/modulos/trt.mjs:43`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/trt.mjs#L43) |
| B1 D1 → acompanhamento | Situação e dados do pedido N2/N3 | Titular autenticado | Condição de pedido próprio/identidades da pessoa na leitura; [`worker/banco/modulos/trt.mjs:43`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/trt.mjs#L43) |
| B1 gerenciador → Worker → D1 → gerenciador | Fila, ficha e conclusão N2/N3 | Equipe com operação/perfil permitido | Guarda no batch, versão e transição de estado; [`worker/banco/modulos/trt.mjs:43`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/trt.mjs#L43) |
| B2 formulário → Worker → `sol`/`hab` | Pedido de habilitação e ciência N2 | Aluno autenticado | Pessoa da sessão, dados validados, janela e condições de ingresso no servidor; [`worker/banco/modulos/hab.mjs:58`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/hab.mjs#L58) |
| B2 D1 → acompanhamento/gerenciador → D1 | Pedidos, decisões e histórico N2/N3 | Titular no acompanhamento; equipe com perfil no gerenciador | Condição da pessoa e operações distintas de gestão; versão na escrita; [`worker/banco/modulos/hab.mjs:58`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/hab.mjs#L58) |
| B3 catálogo → Worker → `ec` → catálogo | Disciplina, carga, links e códigos N1 | Consulta com sessão; edição por perfil | Campos e URL validados, bindings, versão e histórico; [`worker/banco/modulos/ec.mjs:117`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/ec.mjs#L117) |
| B3 Pessoas → Worker → `pes`/`ace` → Pessoas | Cadastro, contatos, vínculos e atribuições N2 | Perfil de gestão; aluno não recebe ficha administrativa arbitrária | Política por operação e rechecagem no batch; importação separada da autorização de perfis; [`worker/banco/modulos/pes.mjs:1`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/pes.mjs#L1) e [`worker/banco/modulos/ace.mjs:59`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/ace.mjs#L59) |
| B4 formulário → Worker → `sol`/`exc` | Disciplinas solicitadas para exclusão, observações N2/N3 | Aluno autenticado | Titular, limite de itens, catálogo, ciência, janela e ingresso; [`worker/banco/modulos/exc.mjs:97`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/exc.mjs#L97) |
| B4 D1 → acompanhamento/gerenciador → D1 | Ficha e decisões por item N2/N3 | Titular no acompanhamento; equipe autorizada na decisão | Condição da pessoa, perfil, versão e estado por item; [`worker/banco/modulos/exc.mjs:97`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/exc.mjs#L97) |
| B5 formulário → Worker → `sol`/`trp` | Disciplinas e justificativa N2/N3 | Aluno autenticado | Lista e quantidade validadas, janela no servidor, titular e ciência; [`worker/banco/modulos/trp.mjs:96`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/trp.mjs#L96) |
| B5 D1 → acompanhamento/gerenciador → D1 | Situação e decisões por item N2/N3 | Titular e equipe conforme operação | Perfil/versão/estado revalidados; conteúdo N3 não é automaticamente copiado para e-mail; [`worker/banco/modulos/trp.mjs:96`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/trp.mjs#L96) |
| B6 gerenciador → Worker → `rc` | Regras, requisitos, cópias e vigência N1/N2 | Perfil de gestão de regras | Rascunho/ativação, validações, versão, histórico de revisão e batch; [`worker/banco/modulos/rc.mjs:221`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/rc.mjs#L221) |
| B6 D1 → consulta → simulador do navegador | Regras e disciplinas; entradas locais de simulação N1/N2 | Sessão consulta; usuário simula | Resultado da simulação não é decisão administrativa gravada; módulo de consulta não autoriza alteração; [`worker/banco/modulos/rc.mjs:221`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/rc.mjs#L221) |

Nos módulos de solicitação, janelas e regras aparecem também na tela para orientar o usuário, mas a decisão de aceitar o envio é do servidor. A suíte final passou nos testes existentes desses contratos. Não foram criados nesta rodada novos testes de troca de identidade específicos para cada operação de cada módulo; o resultado se apoia na guarda comum, na leitura dirigida e nas regressões existentes. Essa é uma limitação de cobertura que não deve ser escondida por uma afirmação de exaustividade.

### 5.3 Anexos e retorno à equipe

| Salto | Dado/classe | Leitura/escrita e credencial | Barreira/fonte |
|---|---|---|---|
| Campo do formulário → preparo local | Bytes do documento N2/N3 | Titular no navegador | Formato/tamanho/hash calculados; a conferência local não substitui a do adaptador; `src/modules/anexos.js` |
| Pedido → D1 | Metadados, tipo, tamanho, hash, ligação N2/N3 | Serviço da operação do pedido | Mesmo batch do pedido; nome definitivo montado pelo servidor; [`worker/banco/modulos/doc.mjs:330`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/doc.mjs#L330) |
| Navegador → Worker → navegador | Bilhete de curta validade N4 | Titular do documento | `DOC.ANEXO.LIBERAR`, titularidade, prazo, tentativas, transferência ativa e hash do bilhete persistido; [`worker/banco/modulos/doc.mjs:373`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/doc.mjs#L373) |
| Navegador → Web App anônimo | Bilhete N4 e bytes N2/N3 | Adaptador executa como conta institucional | Forma/corpo limitados, conferência do bilhete pelo Worker; risco de consumo anterior à autorização em SEG-002; [`adaptador/apps-script/Codigo.js:194`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/adaptador/apps-script/Codigo.js#L194) |
| Adaptador → Worker → D1 | Bilhete/transferência, estado e destino N2/N4 | Identidade Google do cliente adaptador | Público específico e cliente/conta autorizados; transferência exclusiva e prazo; [`worker/banco/api.mjs:148`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/api.mjs#L148) e `modulos/doc.mjs` |
| Adaptador → Drive | Bytes e nome do arquivo N2/N3 | Conta institucional cria; equipe conforme ACL real | Pasta vinda do servidor, propriedades de idempotência e hash dos bytes gravados; falha de paginação SEG-007; [`adaptador/apps-script/Nucleo.js:233`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/adaptador/apps-script/Nucleo.js#L233) |
| Adaptador → Worker → D1 | ID e SHA-256 do arquivo, conclusão N2 | Adaptador autenticado | Transferência vigente e hash esperado; não aceitar apenas afirmação do navegador; [`adaptador/apps-script/Nucleo.js:233`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/adaptador/apps-script/Nucleo.js#L233) |
| D1 → Meus documentos | Nome, tipo e situação N2 | Titular autenticado | Consulta própria, sem ID/link do Drive; apenas leitura; [`worker/banco/modulos/doc.mjs:411`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/doc.mjs#L411) |
| D1 → ficha da equipe → prévia Drive | Metadados e ID do arquivo N2/N3 | Equipe com acesso à ficha; Google aplica ACL ao conteúdo | Operação de ficha autorizada e URL de Drive construída/validada; ACL real não auditada; [`worker/banco/modulos/doc.mjs:357`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/doc.mjs#L357) |

O projeto escolheu guardar bytes somente no Drive, mantendo no D1 metadados e hash. Também escolheu nomes de arquivo com campo, pessoa e protocolo, e prévia do Drive para a equipe. Essas escolhas não foram transformadas artificialmente em vulnerabilidades. O tamanho e as assinaturas PDF/PNG/JPEG são conferidos; isso não equivale a antivírus nem a validação integral de um documento.

### 5.4 E-mail, fila, importação e auditoria

| Salto | Dado/classe | Leitura/escrita e credencial | Barreira/fonte |
|---|---|---|---|
| Pedido/decisão → D1/fila | Mensagem e destinatários N2 | Operação autorizada compõe a mensagem | Tarefa e mensagem no batch; templates conhecidos, separação de conteúdo restrito; [`worker/banco/modulos/int.mjs:169`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/int.mjs#L169) |
| Apps Script → Worker → fila reservada | Tarefas N2/N3 | Token de identidade com público do adaptador | Cliente ativo, conta e tipos permitidos; reserva/prazo/tentativas; ressalva de fila vazia SEG-005; [`worker/banco/api.mjs:148`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/api.mjs#L148) |
| Adaptador → Gmail | Destinatários, assunto, corpo N2 | Conta de envio institucional | Validação de endereços/cabeçalhos e `DESTINOS_PERMITIDOS` quando configurado; conteúdo definido pela tarefa, não pelo navegador; `Nucleo.js` |
| Gmail → conclusão de tarefa → D1 | Estado/retorno de envio N2 | Adaptador autenticado | Reserva vigente; política de envio incerto evita repetição cega; [`worker/banco/modulos/int.mjs:169`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/int.mjs#L169) |
| Planilha local → `ImportarPessoas.ps1`/operador → D1 | Pessoas e contatos N2 | Operador com acesso administrativo local | Validação e conferência de importação; não é endpoint do aluno; arquivos privados não devem entrar no Git; `laboratorio/pessoas-reais/` |
| Configuração privada → manifesto/publicação | IDs/configuração e dados de operação N2/N4 conforme valor | Operador local; autorização de infraestrutura | Separar identificadores públicos de credenciais reais; publicação usa Worker de laboratório, SEG-001; [`laboratorio/pessoas-reais/operacao.mjs:91`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/laboratorio/pessoas-reais/operacao.mjs#L91) |
| Operação → `aud_eventos`/`aud_alteracoes` | Trilha estruturada N2; conteúdo restrito omitido por política | UoW escreve; perfis autorizados consultam | Atomicidade e gatilhos de imutabilidade; exceção de texto arbitrário em SEG-003; [`worker/banco/unidade.mjs:1`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/unidade.mjs#L1) e [`worker/banco/modulos/aud.mjs:25`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/aud.mjs#L25) |
| Rotina → selos → fila → âncora no Drive | Sequência e hashes | Sistema interno e adaptador | Corrente e âncora verificáveis; acionamento ausente no manifesto real, SEG-001; [`worker/banco/rotinas.mjs:59`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/rotinas.mjs#L59) |
| Navegador → navegação D1 → expurgo | Eventos limitados, sem texto livre de formulário | Sessão válida escreve, com campos permitidos | Limpeza/validação dos eventos e retenção prevista de 30 dias; expurgo depende de rotina; [`worker/banco/modulos/aud.mjs:25`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/d40dfe4a17aefa8da3ea748d3662c379bb5ed397/worker/banco/modulos/aud.mjs#L25) |

### 5.5 Ameaças confrontadas

| Ator/cenário | Avaliação desta rodada |
|---|---|
| Pessoa sem conta | Operações de portal dependem de origem, sessão e identidade; Web App permite o consumo limitado demonstrado em SEG-002 |
| Aluno mal-intencionado | Guarda por pessoa/perfil e teste administrativo resistiram; não houve demonstração de IDOR nos caminhos seguidos |
| Pessoa controla endereço alternativo cadastrado em outra ficha | Risco depende de vínculo incorreto no cadastro; autenticar o dono de um e-mail não prova que a associação administrativa estava correta |
| Servidor com perfil adicional | O sistema executa privilégios efetivamente concedidos; revisão das atribuições é responsabilidade de governança. Concessão indevida não é anulada pelo menu |
| Conta de setor | Vínculo e escopo devem corresponder à unidade; não deve ser confundida com pessoa física. Guardas do núcleo são relevantes também para esse caso |
| Pessoa conhece a URL do Web App | A URL não é segredo; o bilhete é a capacidade. Conhecer a URL não permitiu criar arquivo, mas permite o custo de SEG-002 |
| Leitor do repositório | Sem credencial real demonstrada no snapshot pela varredura limitada; metadados/endereços existem. Histórico completo não foi verificado |
| Erro do operador | Caminho de publicação, cron, contatos importados e ACLs do Drive são as principais fronteiras fora do controle do navegador |

## 6. Credenciais, dados no Git e navegador

A varredura do snapshot buscou assinaturas de chave privada, tokens GitHub, tokens OAuth Google com formato reconhecível e JWTs literais. Não encontrou ocorrências desses quatro padrões. Isso **não certifica ausência de todos os segredos possíveis**: valores sem padrão, arquivos não versionados e histórico anterior ficaram fora dessa conclusão.

Foram encontrados 35 arquivos com endereços em sintaxe de e-mail; eles incluem exemplos, contatos institucionais e metadados. O resultado de caminhos/contagens está em `evidencias/enderecos-metadados.json`, sem reproduzir os endereços. Não é correto afirmar “nenhum e-mail ou identificador existe no Git”, nem classificar todo identificador público de configuração como senha.

O `.gitignore` cobre `.env`, `.dev.vars`, dependências e saídas usuais. Não contém uma regra específica para todo arquivo chamado `*-privado.json` ou configuração CLASP. Isso é uma melhoria preventiva para a rotina do operador, **sem prova de que um desses arquivos com segredos foi publicado nesta revisão**. Não foi atribuído um oitavo achado de vazamento apenas por ausência da regra.

No navegador, a análise local contemplou pontos de renderização, escape, links e o fluxo de anexos. Não foi identificada persistência intencional do cookie de sessão em `localStorage`: o cookie é HttpOnly e o protocolo usa envio pelo navegador. Preferências de interface e dados de demonstração devem ser distinguidos de dados reais. A ausência de CSP foi provada no código conforme SEG-006. Não foi feita auditoria de cadeia de suprimentos ou consulta atual a bases de vulnerabilidades das versões de terceiros.

## 7. Reprodutibilidade, falhas de execução e limites

Os testes usaram Node `v24.22.3`, Python `3.12.16`, Wrangler de ferramentas `4.162.0`, D1/Miniflare local e simulações Google do próprio repositório. As dependências foram reaproveitadas de um ambiente de ferramentas já disponível; não houve instalação reproduzida a partir de lockfile nesta rodada. O projeto não tem lockfile no snapshot. Os caminhos absolutos dos temporários do auditor não são requisitos de produto.

Consulte `evidencias/COMANDOS.md` para os comandos. A primeira tentativa da suíte completa do banco foi interrompida antes do resumo final. O arquivo `banco.log` foi mantido como tentativa incompleta; o resultado válido de 280 testes é `banco-completo.log`. A primeira versão de dois testes novos tinha erros no fixture da própria auditoria: contabilizava os três objetos já existentes no Drive simulado e omitia o motivo exigido pelo CHECK de bloqueio. Esses erros foram corrigidos somente nos testes da auditoria. `tentativa01-fixture.log` não representa duas falhas do produto.

**Limites materiais:**

1. Nenhum portal publicado, banco remoto, conta Google, ACL real, secret, deploy, CLASP ou CI foi acessado/executado.
2. Não foram medidas cotas, latência ou capacidade reais. As provas de disponibilidade mostram consumo e encadeamento, não esgotamento em produção.
3. O histórico completo do Git não foi varrido. Não há certificação retroativa de que um segredo jamais foi commitado.
4. Os 899 hashes conferidos não equivalem a 899 arquivos lidos linha a linha. Houve leitura dirigida dos fluxos e execução das suítes indicadas.
5. Não foi executada nova matriz completa de navegador real ou de acessibilidade, nem teste manual de todos os componentes de demonstração.
6. O simulador Google não comprova comportamento real de ACL, compartilhamento herdado, cotas, envio ou armazenamento. A prova de paginação melhora um modelo específico desse simulador.
7. A implantação efetiva pode diferir do código versionado. Cabeçalhos/cron externos não foram inspecionados. As conclusões de configuração descrevem o artefato produzido pelo código auditado.
8. Não há prova formal de ausência de IDOR ou injeção em cada operação. Há evidência positiva da arquitetura de autorização e das regressões executadas.

Essas limitações são pendências de evidência, não vulnerabilidades automaticamente presumidas. O resultado aqui é uma auditoria local substancial e rastreável, sem se apresentar como certificação completa de produção.

## 8. Mandato de correções para o Claude

**Objetivo:** corrigir os sete achados preservando as decisões de produto já aprovadas e a autorização no batch. Trabalhar em branch própria, sem merge automático, sem mexer em banco remoto, Cloudflare, Google real, CLASP ou portais publicados nesta rodada de correção.

### Ordem e entregas

1. **SEG-001 — contrato da publicação real.** Definir a diferença explícita entre ensaio e liberação geral. Conectar o ponto de entrada publicado às rotinas, ou documentar e implementar alternativa equivalente. Testar manifesto gerado e execução local dos efeitos periódicos. Não declarar resolvido apenas por alterar a documentação.
2. **SEG-003 — minimização da trilha.** Remover o valor literal inválido dos detalhes. Procurar a mesma categoria de reflexão em recusas/erros. Testar que o marcador fictício não persiste em nenhuma trilha, mantendo a recusa auditável.
3. **SEG-007 — paginação de pastas.** Percorrer resultados completos ou recusar truncamento. Estender o simulador e inverter as duas provas para exigir os resultados corretos: ambiguidade recusada; pasta exata reutilizada.
4. **SEG-002 — custo anterior à autorização.** Propor solução pequena e verificável, com orçamento limitado e região crítica curta. Testar envio válido, conteúdo divergente, perda de resposta, replay, bilhete vencido e recusas repetidas. Preservar o fluxo autorizado para Gmail e não criar segredo no navegador.
5. **SEG-004 — renovação de chaves.** Compartilhar renovação em curso e limitar retentativa após falha. Testar concorrência, erro, cache vencido e rotação; manter recusa segura.
6. **SEG-005 — fila vazia.** Autenticar cliente/conta antes do retorno antecipado. Testes com conta errada, cliente inativo e cliente correto, com fila vazia e não vazia.
7. **SEG-006 — cabeçalhos.** Definir os cabeçalhos no artefato controlado; validar login GIS e prévia Drive em homologação separada quando autorizada. Não afirmar XSS corrigido sem um XSS demonstrado.

### Critério de fechamento

Para cada ID, entregar: causa, arquivos modificados, teste que falhava ou reproduzia o defeito antes, comportamento correto depois e limite remanescente. Os testes `REPRODUZ` desta pasta preservam a evidência histórica da base congelada; a regressão do produto deve exigir a barreira correta, em teste apropriado, sem apagar a prova original.

Executar a suíte do banco, da interface e as regressões de operador afetadas; conferir migrations/DDL se alterados. Registrar resultados efetivamente obtidos. Não alterar regras de negócio, domínios aceitos, vínculos aprovados, nomes de anexo, conteúdo permitido à equipe ou política de envio sem necessidade demonstrada.

Antes da liberação geral, obter evidência separada e autorizada de: caminho realmente publicado, rotina periódica ativa, acesso real às pastas/arquivos, conta de execução do adaptador e cabeçalhos servidos. A avaliação desses itens pode usar um documento fictício em ambiente de homologação; não exige expor os dados dos alunos no relatório.

## 9. Arquivos desta entrega

- `PARECER.md`: este documento integral.
- `FLUXOS.md`, `ACHADOS.md` e `MANDATO_CORRECOES.md`: atalhos para as seções integrais correspondentes.
- `testes/fronteiras.test.mjs`: treze testes novos, todos com serviços/dados fictícios.
- `evidencias/`: logs, comandos, inventários sem valores de credenciais e comprovação de integridade.
- `evidencias/SHA256SUMS`: hashes dos arquivos da entrega, exceto o próprio manifesto.

A entrega anterior no commit `621fd5f898fb02076c073a97dc4d8fe7f70913bd` foi encontrada durante a publicação deste complemento e está preservada, sem sobrescrita de seus arquivos.

O produto auditado permaneceu intacto. Esta entrega registra problemas e recomendações; não aplica correções, não altera a `main` e não representa homologação da produção.
